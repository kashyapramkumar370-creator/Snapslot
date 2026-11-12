/**
 * SNAPSLOT BACKEND API ROUTER
 * 
 * Central HTTP router handling versioned REST endpoints (/api/v1/...)
 * with standard JSON envelopes, authentication validation,
 * role authorization, and atomic reservation engine integration.
 */

import { ConcurrencyReservationEngine } from '@/backend/engine/concurrencyReservationEngine';
import { db } from '@/backend/db';
import { PricingModule } from '@/backend/modules/pricing';
import { InventoryModule } from '@/backend/modules/inventory';
import { GeolocationSearchService } from '@/backend/modules/search/geolocationSearch';
import { operationalService } from '@/backend/operations/operationalResolutionService';
import { cancellationModule } from '@/backend/modules/cancellation';
import { StructuredLogger } from '@/backend/monitoring/structuredLogger';
import { INITIAL_HOTELS, INITIAL_ROOMS, INITIAL_PROFILES, INITIAL_STUDY_SPACES, INITIAL_GAMING_VENUES } from '@/lib/supabase';
import { Booking, BookingHold, Hotel, Room, Profile, BookingDuration } from '@/types';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { sharedRepo as repo } from '@/services/repo/sharedRepo';
import { freeAiService } from '@/backend/modules/ai/freeAiService';
import { resendEmailClient } from '@/backend/modules/email/resendClient';
import { notificationModule } from '@/backend/modules/notification';

export interface ApiRequest {
  method: string;
  url: string;
  pathname: string;
  query: Record<string, string>;
  body: any;
  rawBody?: string;
  headers: Record<string, string>;
}

export interface ApiResponse {
  status: number;
  headers?: Record<string, string>;
  body: {
    success: boolean;
    data?: any;
    error?: {
      code: string;
      message: string;
      details?: any;
    };
    message?: string;
  };
}

export { repo, freeAiService, resendEmailClient, notificationModule };

export class ApiRouter {
  private engine = ConcurrencyReservationEngine.getInstance();
  private pricing = new PricingModule();
  private inventory = new InventoryModule();
  private geoSearch = GeolocationSearchService.getInstance();
  private logger = StructuredLogger.getInstance();

  /**
   * Helper to parse authorization token from headers
   */
  private isProductionRuntime(): boolean {
    return process.env.NODE_ENV === 'production' || process.env.CONTEXT === 'production' || process.env.VERCEL === '1';
  }

  private async authenticate(req: ApiRequest): Promise<Profile | null> {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader) return null;
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) return null;

    // Clearly marked sample identities are accepted only by non-production demo runtimes.
    if (token.startsWith('demo-token-')) {
      if (this.isProductionRuntime()) return null;
      const userId = token.slice('demo-token-'.length);
      return repo.profiles.find(p => p.id === userId && p.is_demo === true) || null;
    }

    const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const apiKey = process.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !apiKey) return null;

    try {
      const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
        headers: { apikey: apiKey, Authorization: `Bearer ${token}` }
      });
      if (!response.ok) return null;
      const authUser = await response.json();
      const trustedRoles = await db.getUserRoles(authUser.id);
      const role: Profile['role'] = trustedRoles.includes('admin') ? 'admin'
        : trustedRoles.includes('partner_staff') ? 'staff'
        : trustedRoles.includes('partner_host') ? 'host'
        : 'customer';
      return {
        id: authUser.id,
        email: authUser.email || '',
        full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'User',
        phone: authUser.phone || '',
        role,
        city: authUser.user_metadata?.city || 'Lucknow',
        wallet_balance: 0,
        created_at: authUser.created_at || new Date().toISOString()
      };
    } catch {
      return null;
    }
  }

  private async canAccessVenue(user: Profile, venueId: string, allowStaff = true): Promise<boolean> {
    if (user.role === 'admin') return true;
    if (this.isProductionRuntime()) return db.canUserAccessVenue(user.id, venueId, allowStaff);
    const hotel = repo.hotels.find(h => h.id === venueId);
    if (user.role === 'host' && hotel?.host_id === user.id) return true;
    return allowStaff && user.role === 'staff' && repo.staffAssignments.some(
      assignment => assignment.userId === user.id && assignment.venueId === venueId && assignment.active
    );
  }

  private isCheckInTimeEligible(booking: Booking): boolean {
    const start = Date.parse(`${booking.check_in_date}T${booking.check_in_time}:00+05:30`);
    if (!Number.isFinite(start)) return false;
    const now = Date.now();
    const end = start + booking.duration_hours * 60 * 60 * 1000;
    return now >= start - 60 * 60 * 1000 && now <= end;
  }

  /**
   * Main HTTP Request Dispatcher
   */
  public async handle(req: ApiRequest): Promise<ApiResponse> {
    const { method, pathname } = req;
    const path = pathname.replace(/\/+$/, ''); // Strip trailing slash

    try {
      // ── SYSTEM ENDPOINTS ──
      // /api/health = liveness (process up). Degraded DB still returns 200 so CDN/probes stay green.
      // /api/ready = readiness for durable booking/payment traffic.
      if (method === 'GET' && path === '/api/health') {
        const database = await db.healthCheck();
        return {
          status: 200,
          body: {
            success: true,
            data: {
              status: database.status === 'healthy' ? 'healthy' : 'degraded',
              version: '1.0.0',
              uptime: process.uptime(),
              timestamp: new Date().toISOString(),
              database: { provider: 'Supabase Postgres', ...database },
              concurrencyEngine: 'In-memory fallback; database reservation RPCs are not connected',
              catalog: { hotels: repo.hotels.length, rooms: repo.rooms.length }
            },
            ...(database.status === 'healthy'
              ? {}
              : { message: 'API process is live; Supabase server credentials are missing or the database is unreachable.' })
          }
        };
      }

      if (method === 'GET' && path === '/api/ready') {
        const database = await db.healthCheck();
        const paymentConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET);
        const bookingTransactionsReady = false;
        const durableWebhookInboxReady = false;
        const checks = {
          database: database.status,
          databasePool: database.status === 'healthy' ? 'ready' : 'degraded',
          bookingTransactions: bookingTransactionsReady ? 'ready' : 'not_configured',
          paymentGateway: paymentConfigured ? 'credentials_present' : 'not_configured',
          durableWebhookInbox: durableWebhookInboxReady ? 'ready' : 'not_configured',
          deploymentAdapter: process.env.VERCEL ? 'vercel_function' : 'node_server'
        };
        const ready = database.status === 'healthy' && paymentConfigured && bookingTransactionsReady && durableWebhookInboxReady;
        return {
          status: ready ? 200 : 503,
          body: {
            success: ready,
            data: {
              status: ready ? 'ready' : 'not_ready',
              checks
            },
            ...(ready ? {} : { error: { code: 'SERVICE_NOT_READY', message: 'One or more required production services are not configured or are not backed by durable transactions.' } })
          }
        };
      }

      if (method === 'GET' && path === '/api/docs') {
        return {
          status: 200,
          body: {
            success: true,
            data: {
              openapi: '3.0.0',
              info: {
                title: 'SnapSlot API',
                version: '1.0.0',
                description: 'Universal Short-Stay and Micro-Space Booking Platform API'
              },
              servers: [{ url: '/api/v1' }],
              paths: {
                '/auth/me': { get: { summary: 'Return the user associated with the Supabase Auth session' } },
                '/search': { get: { summary: 'Search hotels, study hubs, and gaming lounges' } },
                '/bookings/holds': { post: { summary: 'Acquire atomic 7-minute hold on room unit' } },
                '/bookings': { post: { summary: 'Confirm reservation with server-side price verification' } },
                '/securepass/verify': { post: { summary: 'Staff scanner verification of hotel QR' } }
              }
            }
          }
        };
      }

      if (method === 'POST' && path === '/api/v1/auth/send-otp') {
        const { email, code, name } = req.body || {};
        if (!email || !code) {
          return {
            status: 400,
            body: { success: false, error: { code: 'INVALID_INPUT', message: 'Email and code are required' } }
          };
        }
        try {
          const dispatch = await resendEmailClient.sendOtpEmail(email, code, name || 'Guest');
          return {
            status: 200,
            body: {
              success: true,
              data: {
                dispatched: dispatch.success,
                provider: dispatch.provider,
                simulated: dispatch.simulated
              },
              message: `OTP dispatched to ${email}`
            }
          };
        } catch (err: any) {
          return {
            status: 200,
            body: {
              success: true,
              data: { dispatched: false, error: err?.message },
              message: `OTP logged for ${email}`
            }
          };
        }
      }

      // Production: allow public catalog reads, but keep mutating / privileged
      // demo handlers closed until PostgreSQL transactions are wired in.
      const productionRuntime = this.isProductionRuntime();
      if (method === 'POST' && /^\/api\/v1\/auth\/(login|register)$/.test(path)) {
        return {
          status: 410,
          body: {
            success: false,
            error: {
              code: 'AUTH_PROVIDER_REQUIRED',
              message: 'Use Supabase Auth for passwordless email verification and passkey authentication.'
            }
          }
        };
      }
      const isPublicCatalogRead =
        method === 'GET' &&
        (/^\/api\/v1\/properties(\/[a-zA-Z0-9_-]+)?$/.test(path) ||
          path === '/api/v1/cities' ||
          path === '/api/v1/categories' ||
          path === '/api/v1/search');
      const blockedDurableMutations = /^\/api\/v1\/(bookings(\/|$)|securepass(\/|$)|payments(\/|$)|partners(\/|$)|admin(\/|$)|system\/state$)/;
      if (productionRuntime && !isPublicCatalogRead && blockedDurableMutations.test(path)) {
        return {
          status: 503,
          body: {
            success: false,
            error: {
              code: 'DURABLE_BACKEND_NOT_READY',
              message: 'This operation is disabled until its database-backed transaction and authorization are configured.'
            }
          }
        };
      }

      // Authentication is owned by Supabase Auth; this API only resolves its verified session.
      if (method === 'GET' && path === '/api/v1/auth/me') {
        const user = await this.authenticate(req);
        if (!user) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        }
        return { status: 200, body: { success: true, data: { user } } };
      }

      // ── SEARCH & PROPERTIES MODULE (/api/v1/search, /api/v1/properties) ──
      if (method === 'GET' && path === '/api/v1/cities') {
        return {
          status: 200,
          body: {
            success: true,
            data: [
              { name: 'Lucknow', tag: 'Active Launch', staysCount: repo.hotels.length },
              { name: 'Delhi NCR', tag: 'Transit Hub', staysCount: 45 },
              { name: 'Mumbai', tag: 'Metro & Airport', staysCount: 38 },
              { name: 'Bengaluru', tag: 'Tech Corridor', staysCount: 32 }
            ]
          }
        };
      }

      if (method === 'GET' && path === '/api/v1/categories') {
        return {
          status: 200,
          body: {
            success: true,
            data: [
              { id: 'stays', name: 'Hourly Hotels', description: 'Book 1h to 24h slots' },
              { id: 'study', name: 'Study Libraries', description: 'Silent individual pods' },
              { id: 'gaming', name: 'Gaming Arenas', description: 'RTX 4080 rigs & PS5 lounges' }
            ]
          }
        };
      }

      // ── FREE AI CONCIERGE (GEMINI + GROQ + LOCAL FALLBACK) ──
      if (method === 'POST' && path === '/api/v1/ai/concierge') {
        const prompt = req.body?.prompt;
        if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
          return {
            status: 400,
            body: {
              success: false,
              error: { code: 'INVALID_INPUT', message: 'A prompt string is required.' }
            }
          };
        }
        const result = await freeAiService.generateText(prompt.trim(), {
          systemPrompt: 'You are SNAPSlot AI, a helpful virtual concierge for SNAPSlot hourly micro-stays, PG co-living, study spaces, and gaming lounges in India. Keep answers concise, polite, and accurate.',
          temperature: 0.3
        });
        return {
          status: 200,
          body: {
            success: true,
            data: result
          }
        };
      }

      if (method === 'GET' && path === '/api/v1/ai/stats') {
        return {
          status: 200,
          body: {
            success: true,
            data: freeAiService.getStats()
          }
        };
      }

      if (method === 'GET' && path === '/api/v1/properties') {
        const { city, area } = req.query;
        // This endpoint is public in production. Never let a caller select pending,
        // rejected, or suspended listings with a status query parameter.
        let list = repo.hotels.filter(h => h.status === 'approved');
        if (city) list = list.filter(h => h.city.toLowerCase() === city.toLowerCase());
        if (area && area !== 'all') list = list.filter(h => h.area.toLowerCase() === area.toLowerCase());

        return { status: 200, body: { success: true, data: list } };
      }

      if (method === 'GET' && path.match(/^\/api\/v1\/properties\/[a-zA-Z0-9_-]+$/)) {
        const propId = path.split('/').pop()!;
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel || hotel.status !== 'approved') {
          return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found.' } } };
        }
        const rooms = repo.rooms.filter(r => r.hotel_id === propId && r.is_active);
        return { status: 200, body: { success: true, data: { property: hotel, rooms } } };
      }

      if (method === 'GET' && path === '/api/v1/search') {
        const { city, area, duration, q, lat, lng, radiusKm } = req.query;
        const durationHours = Number(duration) || 4;
        let list = repo.hotels.filter(h => h.status === 'approved');

        if (city) {
          list = list.filter(h => h.city.toLowerCase() === city.toLowerCase());
        }

        const areaFilter = (area || '').trim();
        if (areaFilter && areaFilter.toLowerCase() !== 'all' && areaFilter.toLowerCase() !== 'lucknow') {
          list = list.filter(h =>
            h.area.toLowerCase() === areaFilter.toLowerCase() ||
            h.city.toLowerCase() === areaFilter.toLowerCase()
          );
        }

        if (q?.trim()) {
          const query = q.trim().toLowerCase();
          list = list.filter(h =>
            h.name.toLowerCase().includes(query) ||
            h.area.toLowerCase().includes(query) ||
            h.address.toLowerCase().includes(query)
          );
        }

        if (lat && lng) {
          const geoResults = this.geoSearch.searchNearby(
            { latitude: Number(lat), longitude: Number(lng) },
            list,
            Number(radiusKm) || 25
          );
          return {
            status: 200,
            body: {
              success: true,
              data: geoResults.map(result => {
                const rooms = repo.rooms.filter(r => r.hotel_id === result.hotel.id && r.is_active);
                const rateKey = `hours_${durationHours}` as keyof (typeof rooms)[0]['hourly_rates'];
                const lowestRate = rooms.length
                  ? Math.min(...rooms.map(r => r.hourly_rates[rateKey] || 9999))
                  : null;
                return { ...result, rooms, lowestRate, durationHours };
              })
            }
          };
        }

        return {
          status: 200,
          body: {
            success: true,
            data: list.map(hotel => {
              const rooms = repo.rooms.filter(r => r.hotel_id === hotel.id && r.is_active);
              const rateKey = `hours_${durationHours}` as keyof (typeof rooms)[0]['hourly_rates'];
              const lowestRate = rooms.length
                ? Math.min(...rooms.map(r => r.hourly_rates[rateKey] || 9999))
                : null;
              return { hotel, rooms, lowestRate, durationHours };
            })
          }
        };
      }

      // ── ATOMIC BOOKING ENGINE (/api/v1/bookings) ──
      if (method === 'POST' && path === '/api/v1/bookings/holds') {
        const { roomId, checkInDate, checkInTime, durationHours = 4, userId = 'usr-guest' } = req.body || {};
        if (!roomId || !checkInDate || !checkInTime) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_INPUT', message: 'roomId, checkInDate, and checkInTime are required.' } } };
        }

        const room = repo.rooms.find(r => r.id === roomId);
        if (!room) {
          return { status: 404, body: { success: false, error: { code: 'ROOM_NOT_FOUND', message: 'Specified room not found.' } } };
        }

        // Acquire atomic hold via ConcurrencyReservationEngine
        const [startH, startM] = checkInTime.split(':').map(Number);
        const startTime = new Date(`${checkInDate}T${startH.toString().padStart(2, '0')}:${(startM || 0).toString().padStart(2, '0')}:00`);
        const endTime = new Date(startTime.getTime() + durationHours * 60 * 60 * 1000);

        const holdResult = await this.engine.acquireHold({
          resourceId: roomId,
          userId,
          startTime,
          endTime,
          holdDurationMinutes: 7
        });

        if (!holdResult.success) {
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: 'SLOT_UNAVAILABLE',
                message: holdResult.error || 'This slot is currently held or reserved by another customer.'
              }
            }
          };
        }

        const holdRecord: BookingHold = {
          id: holdResult.holdId!,
          room_id: roomId,
          user_id: userId,
          check_in_date: checkInDate,
          check_in_time: checkInTime,
          duration_hours: durationHours as BookingDuration,
          expires_at: holdResult.expiresAt?.toISOString() || new Date(Date.now() + 7 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString()
        };

        repo.holds.push(holdRecord);

        return {
          status: 201,
          body: {
            success: true,
            data: {
              holdId: holdRecord.id,
              expiresAt: holdRecord.expires_at,
              durationMinutes: 7
            },
            message: '7-minute exclusive inventory hold secured.'
          }
        };
      }

      if (method === 'POST' && path === '/api/v1/bookings') {
        const {
          holdId, paymentId, guestName, guestPhone, guestEmail,
          adultsCount = 1, childrenCount = 0, specialRequest, couponCode
        } = req.body || {};

        if (!holdId || !guestName || !guestPhone || !paymentId) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_INPUT', message: 'holdId, guestName, guestPhone, and paymentId are required.' } } };
        }

        const hold = repo.holds.find(h => h.id === holdId);
        if (!hold) {
          return { status: 410, body: { success: false, error: { code: 'HOLD_EXPIRED', message: 'Inventory hold has elapsed or is invalid. Please select your slot again.' } } };
        }

        const room = repo.rooms.find(r => r.id === hold.room_id);
        const hotel = repo.hotels.find(h => h.id === room?.hotel_id);
        if (!room || !hotel) {
          return { status: 404, body: { success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Associated hotel or room record missing.' } } };
        }

        // Server-Side Pricing Recalculation
        const priceBreakdown = this.pricing.calculatePrice(room, hold.duration_hours, couponCode);
        const bookingCode = 'BK' + Math.floor(100000 + Math.random() * 900000);
        const pin = Math.floor(100000 + Math.random() * 900000).toString();

        const isHotel = !hotel.id.startsWith('std-') && !hotel.id.startsWith('gam-');
        const bookingType = isHotel ? 'hotel' : (hotel.id.startsWith('std-') ? 'study' : 'gaming');

        // Confirm hold with concurrency engine
        const confirmResult = await this.engine.confirmBooking({
          holdId: hold.id,
          bookingCode,
          paymentId: paymentId || 'pay_sim_' + Math.random().toString(36).substring(2, 9),
          guestName,
          guestPhone,
          checkinPin: pin
        });

        if (!confirmResult.success) {
          return {
            status: 409,
            body: {
              success: false,
              error: {
                code: 'CONFIRMATION_FAILED',
                message: confirmResult.error || 'Double-booking conflict averted. Hold expired before payment.'
              }
            }
          };
        }

        // Generate SecurePass QR Token ONLY for hotel bookings
        const qrToken = isHotel ? (confirmResult.qrToken || `SS-HTL-${bookingCode}-${randomBytes(4).toString('hex').toUpperCase()}`) : undefined;

        const newBooking: Booking = {
          id: confirmResult.bookingId || ('bk-' + Math.random().toString(36).substring(2, 9)),
          booking_code: bookingCode,
          user_id: hold.user_id,
          hotel_id: hotel.id,
          room_id: room.id,
          check_in_date: hold.check_in_date,
          check_in_time: hold.check_in_time,
          duration_hours: hold.duration_hours,
          check_out_time: this.inventory.calculateEndTime(hold.check_in_time, hold.duration_hours),
          guests_count: adultsCount + childrenCount,
          status: 'confirmed',
          room_price: priceBreakdown.basePrice,
          taxes: priceBreakdown.taxes,
          platform_fee: priceBreakdown.platformFee,
          discount: priceBreakdown.discount,
          total_amount: priceBreakdown.totalAmount,
          qr_code_data: qrToken ? JSON.stringify({ token: qrToken, code: bookingCode, pin, type: 'hotel', venueId: hotel.id }) : '',
          qr_token: qrToken,
          qr_token_redeemed: false,
          booking_type: bookingType,
          guest_name: guestName,
          guest_phone: guestPhone,
          guest_id_verified: false,
          checkin_pin: pin,
          payment_id: paymentId,
          payment_status: paymentId?.startsWith('pay_at_hotel') ? 'pending' : 'paid',
          created_at: new Date().toISOString(),
          hotel,
          room
        };

        repo.bookings.unshift(newBooking);
        // Remove used hold
        repo.holds = repo.holds.filter(h => h.id !== holdId);

        return {
          status: 201,
          body: {
            success: true,
            data: {
              booking: newBooking
            },
            message: 'Reservation confirmed successfully.'
          }
        };
      }

      if (method === 'GET' && path.match(/^\/api\/v1\/bookings\/[a-zA-Z0-9_-]+$/)) {
        const user = await this.authenticate(req);
        if (!user) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        }
        const bId = path.split('/').pop()!;
        const booking = repo.bookings.find(b => b.id === bId || b.booking_code === bId);
        if (!booking) {
          return { status: 404, body: { success: false, error: { code: 'BOOKING_NOT_FOUND', message: 'Reservation not found.' } } };
        }
        const ownsBooking = booking.user_id === user.id;
        const venueAccess = ['staff', 'host'].includes(user.role)
          ? await this.canAccessVenue(user, booking.hotel_id, user.role === 'staff')
          : false;
        if (!ownsBooking && user.role !== 'admin' && !venueAccess) {
          return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Access denied for this reservation.' } } };
        }
        return { status: 200, body: { success: true, data: { booking } } };
      }

      if (method === 'POST' && path.match(/^\/api\/v1\/bookings\/[a-zA-Z0-9_-]+\/cancel$/)) {
        const user = await this.authenticate(req);
        if (!user) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required to cancel a booking.' } } };
        }
        const parts = path.split('/');
        const bId = parts[parts.length - 2];
        const booking = repo.bookings.find(b => b.id === bId || b.booking_code === bId);
        if (!booking) {
          return { status: 404, body: { success: false, error: { code: 'BOOKING_NOT_FOUND', message: 'Reservation not found.' } } };
        }
        if (user.role !== 'admin' && booking.user_id !== user.id) {
          return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'You can only cancel your own bookings.' } } };
        }

        if (booking.status === 'cancelled') {
          return { status: 400, body: { success: false, error: { code: 'ALREADY_CANCELLED', message: 'Booking is already cancelled.' } } };
        }

        if (booking.status === 'checked_in' || booking.status === 'checked_out') {
          return { status: 400, body: { success: false, error: { code: 'STAY_ACTIVE_OR_COMPLETED', message: 'Cannot cancel an ongoing or completed stay.' } } };
        }

        const { reason = 'Customer requested cancellation' } = req.body || {};
        const checkInDate = new Date(`${booking.check_in_date}T${booking.check_in_time}:00`);
        const refundResult = cancellationModule.calculateRefund(checkInDate, booking.total_amount);

        booking.status = 'cancelled';
        booking.cancellation_reason = reason;
        booking.refund_amount = refundResult.cashRefundAmount;
        booking.wallet_coins_credited = refundResult.walletCoinsCredit;

        return {
          status: 200,
          body: {
            success: true,
            data: {
              bookingId: booking.id,
              status: 'cancelled',
              refund: {
                cashRefund: refundResult.cashRefundAmount,
                walletCoins: refundResult.walletCoinsCredit,
                tier: refundResult.refundPolicyTier,
                explanation: refundResult.explanation
              }
            },
            message: 'Booking cancelled and refund processed according to tiered policy.'
          }
        };
      }

      // ── SECUREPASS QR MODULE (/api/v1/securepass) ──
      if (method === 'POST' && path === '/api/v1/securepass/verify') {
        const staff = await this.authenticate(req);
        if (!staff || !['staff', 'host', 'admin'].includes(staff.role)) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Staff or partner authentication required for SecurePass verification.' } } };
        }
        const { codeOrPin, venueId } = req.body || {};
        if (!codeOrPin || !venueId) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_INPUT', message: 'QR token or PIN and venueId are required.' } } };
        }

        let cleanQuery = String(codeOrPin).trim();
        if (cleanQuery.startsWith('{') && cleanQuery.endsWith('}')) {
          try {
            const parsed = JSON.parse(cleanQuery);
            cleanQuery = parsed.token || cleanQuery;
          } catch {}
        }

        const booking = repo.bookings.find(b =>
          (b.qr_token && b.qr_token.toUpperCase() === cleanQuery.toUpperCase()) ||
          b.checkin_pin === cleanQuery
        );

        if (!booking) {
          return { status: 404, body: { success: false, error: { code: 'INVALID_TOKEN', message: 'Invalid SecurePass QR or PIN. No matching reservation found.' } } };
        }

        // QR check-in is strictly for hotel bookings (Study & Gaming use reference vouchers)
        if (booking.booking_type && booking.booking_type !== 'hotel') {
          return {
            status: 400,
            body: {
              success: false,
              error: {
                code: 'INVALID_PASS_TYPE',
                message: 'Verification Notice: SecurePass QR scanning is designated only for Hotel bookings. Study and Gaming spaces use standard Reference Vouchers.'
              }
            }
          };
        }

        // Check venue membership before returning booking details or mutating state.
        if (booking.hotel_id !== venueId || !await this.canAccessVenue(staff, booking.hotel_id, staff.role === 'staff')) {
          return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Staff access is not assigned to this venue.' } } };
        }

        // Single-use check
        if (booking.qr_token_redeemed || booking.status === 'checked_in') {
          return { status: 409, body: { success: false, error: { code: 'ALREADY_REDEEMED', message: 'Single-Use QR Dismissed: Token already redeemed for this stay.' } } };
        }

        if (booking.status === 'cancelled') {
          return { status: 400, body: { success: false, error: { code: 'RESERVATION_CANCELLED', message: 'Reservation was cancelled.' } } };
        }

        if (booking.status === 'checked_out') {
          return { status: 400, body: { success: false, error: { code: 'STAY_COMPLETED', message: 'Expired Reservation: Guest stay has already ended.' } } };
        }

        if (booking.status !== 'confirmed' || booking.payment_status !== 'paid' || !this.isCheckInTimeEligible(booking)) {
          return { status: 409, body: { success: false, error: { code: 'CHECKIN_NOT_ELIGIBLE', message: 'This paid reservation is outside its permitted check-in window.' } } };
        }

        // Atomically consume token and mark check-in
        booking.status = 'checked_in';
        booking.qr_token_redeemed = true;
        booking.check_in_timestamp = new Date().toISOString();

        return {
          status: 200,
          body: {
            success: true,
            data: {
              booking,
              action: 'check_in',
              verifiedAt: booking.check_in_timestamp
            },
            message: `Verified! Identity confirmed for ${booking.guest_name}. Single-use QR token dismissed.`
          }
        };
      }

      if (method === 'POST' && path === '/api/v1/securepass/check-out') {
        const staff = await this.authenticate(req);
        if (!staff || !['staff', 'host', 'admin'].includes(staff.role)) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Staff or partner authentication required for check-out.' } } };
        }
        const { bookingId } = req.body || {};
        const booking = repo.bookings.find(b => b.id === bookingId || b.booking_code === bookingId);
        if (!booking) {
          return { status: 404, body: { success: false, error: { code: 'BOOKING_NOT_FOUND', message: 'Reservation not found.' } } };
        }

        if (!await this.canAccessVenue(staff, booking.hotel_id, staff.role === 'staff')) {
          return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Staff access is not assigned to this venue.' } } };
        }

        if (booking.status === 'checked_out') {
          return { status: 400, body: { success: false, error: { code: 'ALREADY_CHECKED_OUT', message: 'Guest has already completed check-out.' } } };
        }

        if (booking.status === 'cancelled') {
          return { status: 400, body: { success: false, error: { code: 'BOOKING_CANCELLED', message: 'Cannot checkout a cancelled reservation.' } } };
        }

        if (booking.status !== 'checked_in') {
          return { status: 409, body: { success: false, error: { code: 'CHECKIN_REQUIRED', message: 'A guest must have a valid check-in before checkout.' } } };
        }

        booking.status = 'checked_out';
        booking.check_out_timestamp = new Date().toISOString();

        return {
          status: 200,
          body: {
            success: true,
            data: { booking },
            message: 'Checkout complete. Room unit released for turnover cleaning.'
          }
        };
      }

      // ── PAYMENTS MODULE (/api/v1/payments) ──
      if (method === 'POST' && path === '/api/v1/payments/create-order') {
        return {
          status: 503,
          body: {
            success: false,
            error: {
              code: 'PAYMENT_ORDER_UNAVAILABLE',
              message: 'Payment orders are disabled until a database-backed booking and server-verified amount are available.'
            }
          }
        };
      }

      if (method === 'POST' && path === '/api/v1/payments/webhooks/razorpay') {
        const rawSignature = req.headers['x-razorpay-signature'] || '';
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
        if (!secret || !req.rawBody || !rawSignature) {
          return { status: 503, body: { success: false, error: { code: 'WEBHOOK_NOT_CONFIGURED', message: 'Webhook verification and durable storage are not configured.' } } };
        }
        const rawBody = req.rawBody;

        // Verify HMAC-SHA256 signature
        const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
        const provided = /^[a-f0-9]{64}$/i.test(rawSignature) ? Buffer.from(rawSignature, 'hex') : Buffer.alloc(0);
        const expectedBytes = Buffer.from(expected, 'hex');
        const signatureValid = provided.length === expectedBytes.length && timingSafeEqual(provided, expectedBytes);

        if (!signatureValid) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_SIGNATURE', message: 'Signature verification failed.' } } };
        }

        const eventId = req.headers['x-razorpay-event-id'];
        if (!eventId) return { status: 400, body: { success: false, error: { code: 'MISSING_EVENT_ID', message: 'Razorpay event ID header is required.' } } };
        // Acknowledge only after durable inbox/idempotency storage is implemented.
        return { status: 503, body: { success: false, error: { code: 'WEBHOOK_STORAGE_UNAVAILABLE', message: 'Webhook verified, but no durable event inbox is configured; retry later.' } } };
      }

      // ── PARTNER MODULE (/api/v1/partners) ──
      if (method === 'GET' && path === '/api/v1/partners/earnings') {
        const user = await this.authenticate(req);
        if (!user) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Partner authorization required.' } } };
        }
        if (!['host', 'admin'].includes(user.role)) {
          return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Verified partner access required.' } } };
        }
        const hostHotels = repo.hotels.filter(h => user.role === 'admin' || h.host_id === user.id);
        const hotelIds = hostHotels.map(h => h.id);
        const partnerBookings = repo.bookings.filter(b => hotelIds.includes(b.hotel_id));

        const gross = partnerBookings.filter(b => b.status !== 'cancelled').reduce((acc, b) => acc + b.room_price, 0);
        const platformCommission = Math.round(gross * 0.10);
        const gatewayFee = Math.round(gross * 0.02);
        const marketingFund = Math.round(gross * 0.03);
        const netPayable = gross - (platformCommission + gatewayFee + marketingFund);

        return {
          status: 200,
          body: {
            success: true,
            data: {
              grossBookedValue: gross,
              platformCommission,
              gatewayFee,
              marketingFund,
              netPayable,
              activeBookingsCount: partnerBookings.length,
              settlementStatus: 'Demo Mode — Settlement Integration Pending'
            }
          }
        };
      }

      if (method === 'POST' && path === '/api/v1/partners/properties') {
        const user = await this.authenticate(req);
        if (!user) return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        if (!['host', 'admin'].includes(user.role)) return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Partner access required.' } } };
        const newHotel: Hotel = {
          ...req.body,
          host_id: user.id,
          id: 'htl-' + Math.random().toString(36).substring(2, 9),
          status: 'pending',
          rating: 5.0,
          review_count: 0,
          created_at: new Date().toISOString()
        };
        repo.hotels.unshift(newHotel);
        return { status: 201, body: { success: true, data: newHotel, message: 'Property submitted for administrator review.' } };
      }

      // ── ADMIN MODULE (/api/v1/admin) ──
      if (method === 'GET' && path === '/api/v1/admin/overview') {
        const user = await this.authenticate(req);
        if (!user) return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        if (user.role !== 'admin') return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Administrator access required.' } } };
        const totalGross = repo.bookings.filter(b => b.status !== 'cancelled').reduce((acc, b) => acc + b.total_amount, 0);
        return {
          status: 200,
          body: {
            success: true,
            data: {
              totalBookings: repo.bookings.length,
              activeOccupants: repo.bookings.filter(b => b.status === 'checked_in').length,
              grossVolume: totalGross,
              totalProperties: repo.hotels.length,
              pendingApprovals: repo.hotels.filter(h => h.status === 'pending').length
            }
          }
        };
      }

      if (method === 'POST' && path.match(/^\/api\/v1\/admin\/properties\/[a-zA-Z0-9_-]+\/approve$/)) {
        const user = await this.authenticate(req);
        if (!user) return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        if (user.role !== 'admin') return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Administrator access required.' } } };
        const propId = path.split('/')[5];
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel) return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } } };
        hotel.status = 'approved';
        return { status: 200, body: { success: true, data: hotel, message: 'Property approved.' } };
      }

      if (method === 'POST' && path.match(/^\/api\/v1\/admin\/properties\/[a-zA-Z0-9_-]+\/reject$/)) {
        const user = await this.authenticate(req);
        if (!user) return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        if (user.role !== 'admin') return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Administrator access required.' } } };
        const propId = path.split('/')[5];
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel) return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } } };
        hotel.status = 'rejected';
        return { status: 200, body: { success: true, data: hotel, message: 'Property rejected.' } };
      }

      if (method === 'POST' && path.match(/^\/api\/v1\/admin\/properties\/[a-zA-Z0-9_-]+\/suspend$/)) {
        const user = await this.authenticate(req);
        if (!user) return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        if (user.role !== 'admin') return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Administrator access required.' } } };
        const propId = path.split('/')[5];
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel) return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } } };
        hotel.status = 'suspended';
        return { status: 200, body: { success: true, data: hotel, message: 'Property suspended.' } };
      }

      // ── AUDIT & SYSTEM STATE INSPECTION (/api/v1/system/state) ──
      if (method === 'GET' && path === '/api/v1/system/state') {
        const user = await this.authenticate(req);
        // Only allow admin or authorized staff to inspect database state
        if (!user) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } };
        }
        if (user.role !== 'admin') {
          return { status: 403, body: { success: false, error: { code: 'FORBIDDEN', message: 'Admin access required to view raw system state.' } } };
        }

        return {
          status: 200,
          body: {
            success: true,
            data: {
              timestamp: new Date().toISOString(),
              counts: {
                totalProperties: repo.hotels.length,
                totalRooms: repo.rooms.length,
                totalBookings: repo.bookings.length,
                activeHolds: repo.holds.length,
                registeredUsers: repo.profiles.length,
                paymentRecords: repo.payments.length,
                processedWebhooks: repo.webhookInbox.size
              },
              recentBookings: repo.bookings.slice(0, 5).map(b => ({
                id: b.id,
                code: b.booking_code,
                guest: b.guest_name,
                status: b.status,
                type: b.booking_type,
                total: b.total_amount,
                slot: `${b.check_in_date} ${b.check_in_time}`,
                hasQr: Boolean(b.qr_token),
                qrRedeemed: b.qr_token_redeemed
              })),
              recentHolds: repo.holds.slice(0, 5).map(h => ({
                id: h.id,
                roomId: h.room_id,
                date: h.check_in_date,
                time: h.check_in_time,
                expiresAt: h.expires_at
              })),
              recentProperties: repo.hotels.slice(0, 5).map(h => ({
                id: h.id,
                name: h.name,
                city: h.city,
                status: h.status
              }))
            },
            message: 'Live SnapSlot database state audit snapshot.'
          }
        };
      }

      // ── 404 DEFAULT ──
      return {
        status: 404,
        body: {
          success: false,
          error: {
            code: 'ENDPOINT_NOT_FOUND',
            message: `Route ${method} ${path} does not exist.`
          }
        }
      };

    } catch (err: any) {
      this.logger.error('Unhandled API exception', { 
        eventType: 'API_EXCEPTION',
        resultStatus: 'error',
        details: { error: err.message, stack: err.stack, path }
      });
      return {
        status: 500,
        body: {
          success: false,
          error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: 'An unexpected server error occurred.'
          }
        }
      };
    }
  }
}

export const apiRouter = new ApiRouter();
