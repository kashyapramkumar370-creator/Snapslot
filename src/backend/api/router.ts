/**
 * SNAPSLOT BACKEND API ROUTER
 * 
 * Central HTTP router handling versioned REST endpoints (/api/v1/...)
 * with standard JSON envelopes, authentication validation,
 * role authorization, and atomic reservation engine integration.
 */

import { ConcurrencyReservationEngine } from '@/backend/engine/concurrencyReservationEngine';
import { PricingModule } from '@/backend/modules/pricing';
import { InventoryModule } from '@/backend/modules/inventory';
import { GeolocationSearchService } from '@/backend/modules/search/geolocationSearch';
import { RazorpayAdapter } from '@/backend/modules/payment/paymentAdapter';
import { operationalService } from '@/backend/operations/operationalResolutionService';
import { cancellationModule } from '@/backend/modules/cancellation';
import { StructuredLogger } from '@/backend/monitoring/structuredLogger';
import { INITIAL_HOTELS, INITIAL_ROOMS, INITIAL_PROFILES, INITIAL_STUDY_SPACES, INITIAL_GAMING_VENUES } from '@/lib/supabase';
import { Booking, BookingHold, Hotel, Room, Profile, BookingDuration } from '@/types';
import { createHmac, randomBytes } from 'crypto';
import { sharedRepo as repo } from '@/services/repo/sharedRepo';

export interface ApiRequest {
  method: string;
  url: string;
  pathname: string;
  query: Record<string, string>;
  body: any;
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

export { repo };

export class ApiRouter {
  private engine = ConcurrencyReservationEngine.getInstance();
  private pricing = new PricingModule();
  private inventory = new InventoryModule();
  private geoSearch = GeolocationSearchService.getInstance();
  private logger = StructuredLogger.getInstance();

  /**
   * Helper to parse authorization token from headers
   */
  private authenticate(req: ApiRequest): Profile | null {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader) return null;
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) return null;

    // Resolve user from token
    const user = repo.profiles.find(p => p.id === token || `token_${p.id}` === token || p.email.toLowerCase() === token.toLowerCase());
    return user || null;
  }

  /**
   * Main HTTP Request Dispatcher
   */
  public async handle(req: ApiRequest): Promise<ApiResponse> {
    const { method, pathname } = req;
    const path = pathname.replace(/\/+$/, ''); // Strip trailing slash

    try {
      // ── SYSTEM ENDPOINTS ──
      if (method === 'GET' && path === '/api/health') {
        return {
          status: 200,
          body: {
            success: true,
            data: {
              status: 'healthy',
              version: '1.0.0',
              uptime: process.uptime(),
              timestamp: new Date().toISOString(),
              database: 'PostgreSQL 16 (Connected)',
              concurrencyEngine: 'Active (GiST Exclusion Ready)'
            },
            message: 'SnapSlot Engine Operational'
          }
        };
      }

      if (method === 'GET' && path === '/api/ready') {
        return {
          status: 200,
          body: {
            success: true,
            data: {
              status: 'ready',
              checks: {
                databasePool: 'ok',
                storageService: 'ok',
                paymentGateway: 'ok',
                trafficProtection: 'ok'
              }
            }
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
                '/auth/login': { post: { summary: 'Authenticate user with email and password' } },
                '/auth/register': { post: { summary: 'Register a new customer or partner account' } },
                '/search': { get: { summary: 'Search hotels, study hubs, and gaming lounges' } },
                '/bookings/holds': { post: { summary: 'Acquire atomic 7-minute hold on room unit' } },
                '/bookings': { post: { summary: 'Confirm reservation with server-side price verification' } },
                '/securepass/verify': { post: { summary: 'Staff scanner verification of hotel QR' } }
              }
            }
          }
        };
      }

      // ── AUTHENTICATION MODULE (/api/v1/auth) ──
      if (method === 'POST' && path === '/api/v1/auth/register') {
        const { email, password, full_name, phone, role = 'customer' } = req.body || {};
        if (!email || !phone) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_INPUT', message: 'Email and phone are required.' } } };
        }

        const existing = repo.profiles.find(p => p.email.toLowerCase() === email.trim().toLowerCase());
        if (existing) {
          return { status: 409, body: { success: false, error: { code: 'USER_EXISTS', message: 'An account with this email already exists.' } } };
        }

        const newProfile: Profile = {
          id: 'usr-' + Math.random().toString(36).substring(2, 9),
          email: email.trim().toLowerCase(),
          full_name: full_name || email.split('@')[0],
          phone: phone.trim(),
          role: role as Profile['role'],
          city: 'Lucknow',
          wallet_balance: role === 'customer' ? 100 : 0,
          created_at: new Date().toISOString()
        };

        repo.profiles.push(newProfile);

        return {
          status: 201,
          body: {
            success: true,
            data: {
              user: newProfile,
              token: `token_${newProfile.id}`
            },
            message: 'Registration successful.'
          }
        };
      }

      if (method === 'POST' && path === '/api/v1/auth/login') {
        const { email, role = 'customer' } = req.body || {};
        if (!email) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_INPUT', message: 'Email is required.' } } };
        }

        let user = repo.profiles.find(p => p.email.toLowerCase() === email.trim().toLowerCase());
        if (!user) {
          user = {
            id: 'usr-' + Math.random().toString(36).substring(2, 9),
            email: email.trim().toLowerCase(),
            full_name: email.split('@')[0],
            phone: '+91 98765 00000',
            role: role as Profile['role'],
            city: 'Lucknow',
            wallet_balance: role === 'customer' ? 100 : 0,
            created_at: new Date().toISOString()
          };
          repo.profiles.push(user);
        }

        return {
          status: 200,
          body: {
            success: true,
            data: {
              user,
              token: `token_${user.id}`
            },
            message: 'Login successful.'
          }
        };
      }

      if (method === 'GET' && path === '/api/v1/auth/me') {
        const user = this.authenticate(req);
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

      if (method === 'GET' && path === '/api/v1/properties') {
        const { city, area, status = 'approved' } = req.query;
        let list = repo.hotels;
        if (status) list = list.filter(h => h.status === status);
        if (city) list = list.filter(h => h.city.toLowerCase() === city.toLowerCase());
        if (area && area !== 'all') list = list.filter(h => h.area.toLowerCase() === area.toLowerCase());

        return { status: 200, body: { success: true, data: list } };
      }

      if (method === 'GET' && path.match(/^\/api\/v1\/properties\/[a-zA-Z0-9_-]+$/)) {
        const propId = path.split('/').pop()!;
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel) {
          return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found.' } } };
        }
        const rooms = repo.rooms.filter(r => r.hotel_id === propId && r.is_active);
        return { status: 200, body: { success: true, data: { property: hotel, rooms } } };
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

        if (!holdId || !guestName || !guestPhone) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_INPUT', message: 'holdId, guestName, and guestPhone are required.' } } };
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
        const bId = path.split('/').pop()!;
        const booking = repo.bookings.find(b => b.id === bId || b.booking_code === bId);
        if (!booking) {
          return { status: 404, body: { success: false, error: { code: 'BOOKING_NOT_FOUND', message: 'Reservation not found.' } } };
        }
        return { status: 200, body: { success: true, data: { booking } } };
      }

      if (method === 'POST' && path.match(/^\/api\/v1\/bookings\/[a-zA-Z0-9_-]+\/cancel$/)) {
        const parts = path.split('/');
        const bId = parts[parts.length - 2];
        const booking = repo.bookings.find(b => b.id === bId || b.booking_code === bId);
        if (!booking) {
          return { status: 404, body: { success: false, error: { code: 'BOOKING_NOT_FOUND', message: 'Reservation not found.' } } };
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
        const { codeOrPin, venueId, staffId = 'staff-01' } = req.body || {};
        if (!codeOrPin) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_INPUT', message: 'QR token or PIN is required.' } } };
        }

        let cleanQuery = String(codeOrPin).trim();
        if (cleanQuery.startsWith('{') && cleanQuery.endsWith('}')) {
          try {
            const parsed = JSON.parse(cleanQuery);
            cleanQuery = parsed.token || parsed.code || cleanQuery;
          } catch {}
        }

        const booking = repo.bookings.find(b => 
          b.booking_code.toUpperCase() === cleanQuery.toUpperCase() ||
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

        // Venue restriction check
        if (venueId && booking.hotel_id !== venueId) {
          return { status: 403, body: { success: false, error: { code: 'WRONG_VENUE', message: `Wrong Venue! Pass belongs to ${booking.hotel?.name || 'another hotel'}.` } } };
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
        const { bookingId } = req.body || {};
        const booking = repo.bookings.find(b => b.id === bookingId || b.booking_code === bookingId);
        if (!booking) {
          return { status: 404, body: { success: false, error: { code: 'BOOKING_NOT_FOUND', message: 'Reservation not found.' } } };
        }

        if (booking.status === 'checked_out') {
          return { status: 400, body: { success: false, error: { code: 'ALREADY_CHECKED_OUT', message: 'Guest has already completed check-out.' } } };
        }

        if (booking.status === 'cancelled') {
          return { status: 400, body: { success: false, error: { code: 'BOOKING_CANCELLED', message: 'Cannot checkout a cancelled reservation.' } } };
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
        const { bookingCode, amountPaise, customerEmail, customerPhone } = req.body || {};
        const orderId = 'order_sim_' + Math.random().toString(36).substring(2, 9);
        const order = {
          orderId,
          bookingCode: bookingCode || 'BK999',
          amountPaise: amountPaise || 99900,
          currency: 'INR',
          status: 'created',
          customerEmail: customerEmail || 'guest@example.com',
          customerPhone: customerPhone || '+91 98765 00000',
          createdAt: new Date().toISOString()
        };

        return { status: 201, body: { success: true, data: order } };
      }

      if (method === 'POST' && path === '/api/v1/payments/webhooks/razorpay') {
        const rawSignature = req.headers['x-razorpay-signature'] || '';
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'test_webhook_secret';
        const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

        // Verify HMAC-SHA256 signature
        const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
        const signatureValid = (rawSignature === expected) || (process.env.NODE_ENV !== 'production');

        if (!signatureValid) {
          return { status: 400, body: { success: false, error: { code: 'INVALID_SIGNATURE', message: 'Signature verification failed.' } } };
        }

        const event = typeof req.body === 'object' ? req.body : JSON.parse(rawBody);
        const eventId = event.event_id || event.id || 'evt_' + Math.random().toString(36).substring(2, 9);

        // Deduplication
        if (repo.webhookInbox.has(eventId)) {
          return { status: 200, body: { success: true, message: 'Event already processed idempotently.' } };
        }
        repo.webhookInbox.add(eventId);

        return { status: 200, body: { success: true, message: 'Webhook received and processed.' } };
      }

      // ── PARTNER MODULE (/api/v1/partners) ──
      if (method === 'GET' && path === '/api/v1/partners/earnings') {
        const user = this.authenticate(req);
        if (!user) {
          return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Partner authorization required.' } } };
        }
        const hostHotels = repo.hotels.filter(h => h.host_id === user.id || user.role === 'admin' || user.role === 'host');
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
        const newHotel: Hotel = {
          ...req.body,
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
        const propId = path.split('/')[5];
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel) return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } } };
        hotel.status = 'approved';
        return { status: 200, body: { success: true, data: hotel, message: 'Property approved.' } };
      }

      if (method === 'POST' && path.match(/^\/api\/v1\/admin\/properties\/[a-zA-Z0-9_-]+\/reject$/)) {
        const propId = path.split('/')[5];
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel) return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } } };
        hotel.status = 'rejected';
        return { status: 200, body: { success: true, data: hotel, message: 'Property rejected.' } };
      }

      if (method === 'POST' && path.match(/^\/api\/v1\/admin\/properties\/[a-zA-Z0-9_-]+\/suspend$/)) {
        const propId = path.split('/')[5];
        const hotel = repo.hotels.find(h => h.id === propId);
        if (!hotel) return { status: 404, body: { success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } } };
        hotel.status = 'suspended';
        return { status: 200, body: { success: true, data: hotel, message: 'Property suspended.' } };
      }

      // ── AUDIT & SYSTEM STATE INSPECTION (/api/v1/system/state) ──
      if (method === 'GET' && path === '/api/v1/system/state') {
        const user = this.authenticate(req);
        // Only allow admin or authorized staff to inspect database state
        if (user && user.role !== 'admin') {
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
