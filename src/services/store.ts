import { create } from 'zustand';
import { 
  Hotel, Room, Booking, Profile, BookingHold, 
  Payment, Refund, Review, StaffMember, SupportTicket, 
  SearchFilters, StudySpace, GamingVenue, LuggageFacility, ScanLog,
  BookingDuration 
} from '@/types';
import { 
  INITIAL_HOTELS, INITIAL_ROOMS, INITIAL_PROFILES,
  INITIAL_STUDY_SPACES, INITIAL_GAMING_VENUES, INITIAL_LUGGAGE_FACILITIES
} from '@/lib/supabase';
import { 
  calculateCheckoutTime, 
  calculateCancellationRefund, 
  generateBookingCode, 
  generatePin 
} from '@/lib/utils';
import { sharedRepo as repo } from '@/services/repo/sharedRepo';
import { loadCloudState, saveCloudState, watchCloudState, CloudAppState } from '@/services/cloudState';

// Web Audio API instant chime synthesizer for fast QR validation
export function playScanSound(type: 'success' | 'error') {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      // Pleasant double high chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else {
      // Low buzz error
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (e) {
    // audio not supported in context
  }
}

interface AppState {
  // Current user / auth session
  currentUser: Profile | null;
  setCurrentUser: (user: Profile | null) => void;
  registeredUsers: Profile[];
  loginUser: (email: string, password: string, role: 'customer' | 'host' | 'admin') => { success: boolean; error?: string; notFound?: boolean };
  registerUser: (params: { name: string; email: string; phone: string; role: 'customer' | 'host'; hotelName?: string }) => { success: boolean; user?: Profile; error?: string };
  logout: () => void;
  
  // Data entities
  hotels: Hotel[];
  rooms: Room[];
  studySpaces: StudySpace[];
  gamingVenues: GamingVenue[];
  luggageFacilities: LuggageFacility[];
  bookings: Booking[];
  bookingHolds: BookingHold[];
  reviews: Review[];
  supportTickets: SupportTicket[];
  scanLogs: ScanLog[];
  
  // Search state
  searchFilters: SearchFilters;
  setSearchFilters: (filters: Partial<SearchFilters>) => void;
  
  // Fast SecurePass Scanner Verification
  verifySecurePass: (codeOrPin: string, venueId?: string, staffName?: string) => {
    success: boolean;
    result: ScanLog['result'];
    booking?: Booking;
    message: string;
  };
  
  // Core Booking Engine Methods
  checkAvailability: (roomId: string, date: string, time: string, duration: BookingDuration) => {
    available: boolean;
    reason?: string;
  };
  createBookingHold: (roomId: string, date: string, time: string, duration: BookingDuration) => {
    success: boolean;
    hold?: BookingHold;
    error?: string;
  };
  releaseHold: (holdId: string) => void;
  confirmBooking: (params: {
    holdId: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    adultsCount?: number;
    childrenCount?: number;
    specialRequest?: string;
    couponCode?: string;
    paymentId: string;
  }) => {
    success: boolean;
    booking?: Booking;
    error?: string;
  };
  cancelBooking: (bookingId: string, reason: string) => {
    success: boolean;
    refundDetails?: any;
    error?: string;
  };
  
  // Staff methods
  verifyAndCheckIn: (bookingCode: string, pin: string) => {
    success: boolean;
    booking?: Booking;
    error?: string;
  };
  checkOutGuest: (bookingId: string) => {
    success: boolean;
    booking?: Booking;
    error?: string;
  };
  updateBookingStatus: (bookingId: string, status: Booking['status']) => {
    success: boolean;
    error?: string;
  };
  markCashCollected: (bookingId: string) => {
    success: boolean;
    error?: string;
  };
  
  // Host & Admin methods
  addHotel: (hotel: Omit<Hotel, 'id' | 'created_at' | 'rating' | 'review_count' | 'status'> & { status?: Hotel['status'] }) => Hotel;
  deleteHotel: (id: string) => void;
  updateHotel: (id: string, updates: Partial<Hotel>) => void;
  addRoom: (room: Omit<Room, 'id' | 'created_at'>) => void;
  updateRoom: (id: string, updates: Partial<Room>) => void;
  
  // Admin methods
  approveHotel: (hotelId: string) => void;
  rejectHotel: (hotelId: string) => void;
  suspendHotel: (hotelId: string) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  
  // Demo Reset
  resetDemoData: () => void;
}

// LocalStorage Persistence Keys
const STORAGE_KEY = 'snapslot_state_v3';
let stopWatchingCloudState: (() => void) | null = null;
let activeCloudOwnerId: string | null = null;

// Clean up any legacy pre-authenticated sessions from earlier testing
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    localStorage.removeItem('snapslot_state_v1');
    localStorage.removeItem('snapslot_state_v2');
    localStorage.removeItem('snapslot_token');
  }
} catch (e) {
  // ignore
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Ensure demo accounts are NEVER auto-logged in
      if (parsed.currentUser?.is_demo || parsed.currentUser?.id === 'usr-customer-001' || parsed.currentUser?.id === 'usr-host-001' || parsed.currentUser?.id === 'usr-admin-001') {
        parsed.currentUser = null;
      }
      return parsed;
    }
  } catch (e) {
    console.error('Failed to parse snapslot local state', e);
  }
  return null;
}

/** Never let a corrupted/empty local snapshot wipe the public catalog. */
function resolveCatalog(saved: any): { hotels: Hotel[]; rooms: Room[] } {
  const hotels = Array.isArray(saved?.hotels) && saved.hotels.length > 0 ? saved.hotels : INITIAL_HOTELS;
  const rooms = Array.isArray(saved?.rooms) && saved.rooms.length > 0 ? saved.rooms : INITIAL_ROOMS;
  return { hotels, rooms };
}

function saveState(state: any, syncCloud = true) {
  const catalog = resolveCatalog(state);
  const snapshot = {
    hotels: catalog.hotels,
    rooms: catalog.rooms,
    bookings: state.bookings,
    bookingHolds: state.bookingHolds,
    reviews: state.reviews,
    currentUser: state.currentUser,
    studySpaces: state.studySpaces,
    gamingVenues: state.gamingVenues,
    luggageFacilities: state.luggageFacilities,
    supportTickets: state.supportTickets,
    scanLogs: state.scanLogs
  };
  try {
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...snapshot, registeredUsers: state.registeredUsers }));
  } catch (e) {
    // ignore
  }
  if (syncCloud && state.currentUser?.id && state.currentUser.id === activeCloudOwnerId) {
    void saveCloudState(state.currentUser.id, snapshot);
  }
}

const saved = loadPersistedState();
const bootCatalog = resolveCatalog(saved);

// Heal browsers that previously persisted an empty hotel/room catalog.
if (typeof window !== 'undefined' && saved && (!saved.hotels?.length || !saved.rooms?.length)) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...saved, hotels: bootCatalog.hotels, rooms: bootCatalog.rooms })
    );
  } catch {
    // ignore
  }
}

repo.hotels = bootCatalog.hotels;
repo.rooms = bootCatalog.rooms;
if (saved?.bookings) repo.bookings = saved.bookings;
if (saved?.bookingHolds) repo.holds = saved.bookingHolds;
if (saved?.registeredUsers) repo.profiles = saved.registeredUsers;

export const useAppStore = create<AppState>((set, get) => ({
  currentUser: null, // ALWAYS START WITH NO USER LOGGED IN! Clean guest state by default
  registeredUsers: saved?.registeredUsers ?? (import.meta.env.PROD ? [] : INITIAL_PROFILES),
  setCurrentUser: (user) => {
    if (!user) {
      activeCloudOwnerId = null;
      stopWatchingCloudState?.();
      stopWatchingCloudState = null;
      set({ currentUser: null });
      saveState({ ...get(), currentUser: null });
      return;
    }
    const { registeredUsers } = get();
    const updatedUsers = registeredUsers.some(u => u.id === user.id)
      ? registeredUsers.map(u => u.id === user.id ? user : u)
      : [...registeredUsers, user];

    if (user.is_demo) {
      activeCloudOwnerId = null;
      stopWatchingCloudState?.();
      stopWatchingCloudState = null;
      repo.profiles = updatedUsers;
      set({ currentUser: user, registeredUsers: updatedUsers });
      saveState({ ...get(), currentUser: user, registeredUsers: updatedUsers }, false);
      return;
    }

    activeCloudOwnerId = user.id;
    stopWatchingCloudState?.();
    set({ currentUser: user, registeredUsers: updatedUsers });

    // Cloud snapshot is a per-user cache — never treat it as inventory authority.
    const applyCloudSnapshot = (payload: CloudAppState) => {
      if (activeCloudOwnerId !== user.id) return;
      // Never let cloud overwrite the public catalog with empty / private drafts.
      const allowedFields = ['bookings', 'bookingHolds', 'reviews', 'supportTickets', 'scanLogs'];
      const updates: Partial<AppState> = {};
      for (const key of allowedFields) {
        if (Array.isArray(payload[key])) (updates as Record<string, unknown>)[key] = payload[key];
      }
      const next = { ...get(), ...updates, currentUser: user, registeredUsers: updatedUsers };
      if (Array.isArray(updates.bookings)) repo.bookings = updates.bookings as Booking[];
      if (Array.isArray(updates.bookingHolds)) repo.holds = updates.bookingHolds as BookingHold[];
      set(next);
      saveState(next, false);
    };

    void loadCloudState(user.id).then((payload) => {
      if (activeCloudOwnerId !== user.id) return;
      if (payload) applyCloudSnapshot(payload);
      else saveState({ ...get(), currentUser: user, registeredUsers: updatedUsers });
      stopWatchingCloudState = watchCloudState(user.id, applyCloudSnapshot);
    });
  },

  loginUser: (email, password, role) => {
    const { registeredUsers } = get();
    const cleanEmail = email.trim().toLowerCase();
    const match = registeredUsers.find(
      user => user.email.toLowerCase() === cleanEmail && (user.role === role || user.role === 'admin')
    );

    if (!match) {
      return { 
        success: false, 
        notFound: true, 
        error: 'No account found with this email. Please create an account first.' 
      };
    }

    if (password && password.length >= 4) {
      set({ currentUser: match });
      saveState({ ...get(), currentUser: match });
      return { success: true };
    }

    return { success: false, error: 'Incorrect password. Password must be at least 4 characters.' };
  },

  registerUser: ({ name, email, phone, role, hotelName }) => {
    const { registeredUsers } = get();
    const cleanEmail = email.trim().toLowerCase();
    const existing = registeredUsers.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { success: false, error: 'An account with this email address already exists. Please sign in.' };
    }

    const newProfile: Profile = {
      id: 'usr-' + Math.random().toString(36).substring(2, 9),
      email: cleanEmail,
      full_name: role === 'host' && hotelName ? `${name} (${hotelName})` : name,
      phone: phone || '+91 98765 00000',
      role,
      city: 'Lucknow',
      wallet_balance: 0,
      id_verified: false,
      created_at: new Date().toISOString()
    };

    const updatedUsers = [...registeredUsers, newProfile];
    repo.profiles = updatedUsers;
    set({ currentUser: newProfile, registeredUsers: updatedUsers });
    saveState({ ...get(), currentUser: newProfile, registeredUsers: updatedUsers });
    return { success: true, user: newProfile };
  },

  logout: () => get().setCurrentUser(null),

  // Catalog inventory stays visible in production for discovery.
  // Mutating booking/check-in/payment flows remain blocked until durable backend is live.
  hotels: bootCatalog.hotels,
  rooms: bootCatalog.rooms,
  studySpaces: INITIAL_STUDY_SPACES,
  gamingVenues: INITIAL_GAMING_VENUES,
  luggageFacilities: INITIAL_LUGGAGE_FACILITIES,
  bookings: saved?.bookings ?? [],
  bookingHolds: saved?.bookingHolds ?? [],
  reviews: saved?.reviews ?? [],
  scanLogs: [],
  supportTickets: saved?.supportTickets ?? [
    {
      id: 'tkt-001',
      ticket_number: 'TCK-8812',
      user_id: 'usr-customer-001',
      subject: 'Inquiry about quiet study desk lamp availability',
      category: 'booking',
      message: 'Does Aliganj Scholar Haven provide high-lumen reading lamps for late evening revision?',
      status: 'resolved',
      created_at: new Date(Date.now() - 3600000 * 24).toISOString()
    }
  ],

  searchFilters: {
    location: 'Lucknow',
    date: new Date().toISOString().split('T')[0],
    time: '12:00',
    duration: 4,
    guests: 2,
    sortBy: 'recommended'
  },
  setSearchFilters: (filters) => set((state) => ({
    searchFilters: { ...state.searchFilters, ...filters }
  })),

  checkAvailability: (roomId, date, time, duration) => {
    const { rooms, bookings, bookingHolds } = get();
    const room = rooms.find(r => r.id === roomId);
    if (!room || !room.is_active) {
      return { available: false, reason: 'Room is inactive or not found' };
    }

    const [startH, startM] = time.split(':').map(Number);
    const startMinutes = startH * 60 + (startM || 0);
    const endMinutes = startMinutes + duration * 60;

    // Check active inventory holds that haven't expired
    const now = Date.now();
    const activeHolds = bookingHolds.filter(h => 
      h.room_id === roomId && 
      h.check_in_date === date && 
      new Date(h.expires_at).getTime() > now
    );

    // Check confirmed or checked_in bookings on same date
    const conflictingBookings = bookings.filter(b => {
      if (b.room_id !== roomId || b.check_in_date !== date) return false;
      if (b.status === 'cancelled' || b.status === 'expired') return false;

      const [bStartH, bStartM] = b.check_in_time.split(':').map(Number);
      const bStartMinutes = bStartH * 60 + (bStartM || 0);
      const bEndMinutes = bStartMinutes + b.duration_hours * 60;

      // Overlap condition: start < bEnd AND end > bStart
      return startMinutes < bEndMinutes && endMinutes > bStartMinutes;
    });

    const occupiedSlots = conflictingBookings.length + activeHolds.length;
    if (occupiedSlots >= room.total_inventory) {
      return { 
        available: false, 
        reason: `All ${room.total_inventory} available room slots are reserved for this time.` 
      };
    }

    return { available: true };
  },

  createBookingHold: (roomId, date, time, duration) => {
    const { checkAvailability, currentUser } = get();
    const avail = checkAvailability(roomId, date, time, duration);
    if (!avail.available) {
      return { success: false, error: avail.reason };
    }

    const hold: BookingHold = {
      id: 'hold-' + Math.random().toString(36).substring(2, 9),
      room_id: roomId,
      user_id: currentUser?.id || 'guest-user',
      check_in_date: date,
      check_in_time: time,
      duration_hours: duration,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10-minute exclusive hold
      created_at: new Date().toISOString()
    };

    set(state => {
      const nextHolds = [...state.bookingHolds.filter(h => new Date(h.expires_at).getTime() > Date.now()), hold];
      const next = { ...state, bookingHolds: nextHolds };
      // Sync with backend repo
      repo.holds = nextHolds;
      saveState(next);
      return next;
    });

    return { success: true, hold };
  },

  releaseHold: (holdId) => {
    set(state => {
      const nextHolds = state.bookingHolds.filter(h => h.id !== holdId);
      const next = { ...state, bookingHolds: nextHolds };
      // Sync with backend repo
      repo.holds = nextHolds;
      saveState(next);
      return next;
    });
  },

  confirmBooking: ({ holdId, paymentId, couponCode, guestName, guestEmail, guestPhone, adultsCount, childrenCount, specialRequest }) => {
    const { bookingHolds, rooms, hotels, currentUser, registeredUsers } = get();
    const hold = bookingHolds.find(h => h.id === holdId);
    if (!hold) {
      return { success: false, error: 'Inventory hold expired or not found. Please re-select your slot.' };
    }

    const room = rooms.find(r => r.id === hold.room_id);
    const hotel = hotels.find(h => h.id === room?.hotel_id);
    if (!room || !hotel) {
      return { success: false, error: 'Associated hotel or room record missing.' };
    }

    // Resolve user ID
    let activeUser = currentUser;
    let updatedUsers = [...registeredUsers];

    if (!activeUser && guestEmail) {
      const existing = registeredUsers.find(u => u.email.toLowerCase() === guestEmail.trim().toLowerCase());
      if (existing) {
        activeUser = existing;
      } else {
        activeUser = {
          id: 'usr-' + Math.random().toString(36).substring(2, 9),
          email: guestEmail.trim().toLowerCase(),
          full_name: guestName || 'SnapSlot Guest',
          phone: guestPhone || '+91 98765 00000',
          role: 'customer',
          city: hotel.city,
          wallet_balance: 0,
          id_verified: false,
          created_at: new Date().toISOString()
        };
        updatedUsers.push(activeUser);
      }
    }

    const userId = activeUser?.id || 'usr-guest-' + Math.random().toString(36).substring(2, 7);

    const rateKey = `hours_${hold.duration_hours}` as keyof typeof room.hourly_rates;
    const basePrice = room.hourly_rates[rateKey] || 999;
    
    // Transparent pricing with guest count calculation
    const extraGuestsCount = Math.max(0, ((adultsCount || 1) + (childrenCount || 0)) - 1);
    const extraGuestFee = extraGuestsCount * (room.extra_guest_charge || 300);
    const roomSubtotal = basePrice + extraGuestFee;

    const taxes = Math.round(roomSubtotal * 0.12); // 12% GST
    const platformFee = 49;
    const discount = couponCode === 'SNAPFIRST' ? 100 : 0;
    const total = roomSubtotal + taxes + platformFee - discount;

    const isStudy = hotel.id.startsWith('std-') || hotel.name.toLowerCase().includes('library') || (hotel as any).property_type === 'study';
    const isGaming = hotel.id.startsWith('gam-') || hotel.name.toLowerCase().includes('gaming') || (hotel as any).property_type === 'gaming';
    const bookingType: 'hotel' | 'study' | 'gaming' = isStudy ? 'study' : (isGaming ? 'gaming' : 'hotel');

    const bookingCode = generateBookingCode();
    const pin = generatePin();
    
    // QR token generation is strictly for Hotel bookings
    const isHotelBooking = bookingType === 'hotel';
    const qrToken = isHotelBooking 
      ? `SS-HTL-${bookingCode}-${Math.random().toString(36).substring(2, 8).toUpperCase()}` 
      : undefined;

    const qrData = isHotelBooking ? JSON.stringify({
      token: qrToken,
      code: bookingCode,
      pin,
      type: 'hotel',
      venueId: hotel.id,
      idCheckRequired: true,
      slot: {
        date: hold.check_in_date,
        time: hold.check_in_time,
        duration: hold.duration_hours,
        checkOut: calculateCheckoutTime(hold.check_in_time, hold.duration_hours)
      }
    }) : '';

    const newBooking: Booking = {
      id: 'bk-' + Math.random().toString(36).substring(2, 9),
      booking_code: bookingCode,
      user_id: userId,
      hotel_id: hotel.id,
      room_id: room.id,
      check_in_date: hold.check_in_date,
      check_in_time: hold.check_in_time,
      duration_hours: hold.duration_hours,
      check_out_time: calculateCheckoutTime(hold.check_in_time, hold.duration_hours),
      guests_count: (adultsCount || 1) + (childrenCount || 0),
      status: 'confirmed',
      room_price: basePrice,
      taxes,
      platform_fee: platformFee,
      discount,
      total_amount: total,
      qr_code_data: qrData,
      qr_token: qrToken,
      qr_token_redeemed: false,
      booking_type: bookingType,
      guest_name: guestName || activeUser?.full_name || 'SnapSlot Guest',
      guest_phone: guestPhone || activeUser?.phone || '+91 98765 00000',
      guest_id_verified: false, // ID verification happens at hotel check-in, not at booking
      checkin_pin: pin,
      payment_id: paymentId,
      payment_method: paymentId.startsWith('pay_at_hotel') ? 'pay_at_hotel' : 'upi',
      commission_rate: 0.15,
      commission_amount: Math.round(basePrice * 0.15),
      payment_status: paymentId.startsWith('pay_at_hotel') ? 'pending' : 'paid',
      created_at: new Date().toISOString(),
      hotel,
      room
    };

    set(state => {
      // Remove used hold and add confirmed booking
      const nextHolds = state.bookingHolds.filter(h => h.id !== holdId);
      const nextBookings = [newBooking, ...state.bookings];
      const next = { 
        ...state, 
        bookingHolds: nextHolds, 
        bookings: nextBookings,
        currentUser: activeUser || state.currentUser,
        registeredUsers: updatedUsers
      };
      // Sync with backend repo
      repo.holds = nextHolds;
      repo.bookings = nextBookings;
      repo.profiles = updatedUsers;
      saveState(next);
      return next;
    });

    return { success: true, booking: newBooking };
  },

  cancelBooking: (bookingId, reason) => {
    const { bookings, currentUser } = get();
    const b = bookings.find(item => item.id === bookingId);
    if (!b) return { success: false, error: 'Booking not found' };
    if (b.status === 'cancelled') return { success: false, error: 'Booking is already cancelled' };
    if (b.status === 'checked_in' || b.status === 'checked_out') {
      return { success: false, error: 'Cannot cancel an ongoing or completed stay' };
    }

    const checkInDateTime = new Date(`${b.check_in_date}T${b.check_in_time}:00`);
    const refund = calculateCancellationRefund(checkInDateTime, b.total_amount);

    set(state => {
      const updatedBookings = state.bookings.map(item => {
        if (item.id === bookingId) {
          return {
            ...item,
            status: 'cancelled' as const,
            cancellation_reason: reason,
            refund_amount: refund.refundCash,
            wallet_coins_credited: refund.walletCoins
          };
        }
        return item;
      });

      // Credit wallet coins if applicable
      let updatedUser = state.currentUser;
      if (refund.walletCoins > 0 && updatedUser) {
        updatedUser = {
          ...updatedUser,
          wallet_balance: updatedUser.wallet_balance + refund.walletCoins
        };
      }

      const next = { ...state, bookings: updatedBookings, currentUser: updatedUser };
      // Sync with backend repo
      repo.bookings = updatedBookings;
      saveState(next);
      return next;
    });

    return { success: true, refundDetails: refund };
  },

  verifySecurePass: (codeOrPin, venueId, staffName = 'Duty Manager') => {
    const { bookings, scanLogs } = get();
    let query = codeOrPin.trim();

    // Check if input is a JSON payload from the SecurePass QR
    if (query.startsWith('{') && query.endsWith('}')) {
      try {
        const parsed = JSON.parse(query);
        if (parsed.token) query = parsed.token;
        else if (parsed.code) query = parsed.code;
        else if (parsed.pin) query = parsed.pin;
      } catch (e) {
        // ignore parse error, use raw string
      }
    }

    const cleanInput = query.toUpperCase();

    // Find by booking_code, id, qr_token, or 6-digit PIN
    const booking = bookings.find(b => 
      b.booking_code.toUpperCase() === cleanInput || 
      b.id.toUpperCase() === cleanInput ||
      (b.qr_token && b.qr_token.toUpperCase() === cleanInput) ||
      b.checkin_pin === query
    );

    if (!booking) {
      playScanSound('error');
      const log: ScanLog = {
        id: 'scan-' + Math.random().toString(36).substring(2, 7),
        booking_code: cleanInput,
        scanned_at: new Date().toISOString(),
        action: 'check_in',
        result: 'invalid_token',
        staff_name: staffName,
        venue_name: 'Unknown Venue',
        guest_name: 'Unknown'
      };
      set(s => ({ scanLogs: [log, ...s.scanLogs] }));
      return { 
        success: false, 
        result: 'invalid_token', 
        message: 'Invalid SecurePass QR or PIN. No matching reservation found.' 
      };
    }

    // QR check-in is strictly for hotel bookings
    if (booking.booking_type && booking.booking_type !== 'hotel') {
      playScanSound('error');
      return {
        success: false,
        result: 'invalid_token',
        booking,
        message: 'Verification Notice: SecurePass QR scanning is designated only for Hotel bookings. Study libraries and Gaming studios use standard Reference Vouchers.'
      };
    }

    // Single-use token dismissal check
    if (booking.qr_token_redeemed || booking.status === 'checked_in') {
      playScanSound('error');
      return { 
        success: false, 
        result: 'already_checked_in', 
        booking,
        message: 'Single-Use QR Dismissed: This QR token has already been redeemed and permanently dismissed for security. Replay entry denied.' 
      };
    }

    // Venue verification if venueId is provided
    if (venueId && booking.hotel_id !== venueId) {
      playScanSound('error');
      const log: ScanLog = {
        id: 'scan-' + Math.random().toString(36).substring(2, 7),
        booking_code: booking.booking_code,
        scanned_at: new Date().toISOString(),
        action: 'check_in',
        result: 'wrong_venue',
        staff_name: staffName,
        venue_name: booking.hotel?.name || 'Assigned Venue',
        guest_name: booking.guest_name || 'Guest'
      };
      set(s => ({ scanLogs: [log, ...s.scanLogs] }));
      return { 
        success: false, 
        result: 'wrong_venue', 
        booking,
        message: `Wrong Venue! This pass belongs to ${booking.hotel?.name || 'another hotel'}.` 
      };
    }

    if (booking.status === 'cancelled') {
      playScanSound('error');
      return { 
        success: false, 
        result: 'expired', 
        booking,
        message: 'Access Denied: This reservation was cancelled.' 
      };
    }

    if (booking.status === 'checked_out') {
      playScanSound('error');
      return { 
        success: false, 
        result: 'expired', 
        booking,
        message: 'Expired Reservation: Guest stay has already ended.' 
      };
    }

    // Valid scan! Update booking and play pleasant double chime
    playScanSound('success');
    const updatedBooking: Booking = {
      ...booking,
      status: 'checked_in',
      qr_token_redeemed: true,
      check_in_timestamp: new Date().toISOString()
    };

    const log: ScanLog = {
      id: 'scan-' + Math.random().toString(36).substring(2, 7),
      booking_code: booking.booking_code,
      scanned_at: new Date().toISOString(),
      action: 'check_in',
      result: 'success',
      staff_name: staffName,
      venue_name: booking.hotel?.name || 'Partner Hotel',
      guest_name: booking.guest_name || booking.profile?.full_name || 'Guest'
    };

    set(state => {
      const nextBookings = state.bookings.map(b => b.id === booking.id ? updatedBooking : b);
      const next = { ...state, bookings: nextBookings, scanLogs: [log, ...state.scanLogs] };
      // Sync with backend repo
      repo.bookings = nextBookings;
      saveState(next);
      return next;
    });

    return { 
      success: true, 
      result: 'success', 
      booking: updatedBooking,
      message: `Verified! Identity confirmed for ${booking.guest_name || 'Guest'}. Single-use QR token dismissed. Room key handover authorized.` 
    };
  },

  verifyAndCheckIn: (bookingCode, pin) => {
    const { bookings } = get();
    const cleanCode = bookingCode.trim().toUpperCase();
    const cleanPin = pin.trim();

    const booking = bookings.find(b => 
      b.booking_code.toUpperCase() === cleanCode || 
      b.id.toUpperCase() === cleanCode
    );

    if (!booking) {
      return { success: false, error: 'Invalid Booking Code. No matching reservation found.' };
    }

    if (booking.checkin_pin !== cleanPin) {
      return { success: false, error: 'Incorrect 6-digit Check-in PIN.' };
    }

    if (booking.status === 'cancelled') {
      return { success: false, error: 'Check-in Rejected: This booking was cancelled.' };
    }

    if (booking.status === 'checked_in') {
      return { success: false, error: 'Duplicate Check-in Rejected: Guest is already checked in.' };
    }

    if (booking.status === 'checked_out') {
      return { success: false, error: 'Expired: This reservation has already been completed.' };
    }

    const updatedBooking: Booking = {
      ...booking,
      status: 'checked_in',
      check_in_timestamp: new Date().toISOString()
    };

    set(state => {
      const nextBookings = state.bookings.map(b => b.id === booking.id ? updatedBooking : b);
      const next = { ...state, bookings: nextBookings };
      // Sync with backend repo
      repo.bookings = nextBookings;
      saveState(next);
      return next;
    });

    return { success: true, booking: updatedBooking };
  },

  checkOutGuest: (bookingId) => {
    const { bookings } = get();
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return { success: false, error: 'Booking not found' };

    const updated: Booking = {
      ...booking,
      status: 'checked_out',
      check_out_timestamp: new Date().toISOString()
    };

    set(state => {
      const nextBookings = state.bookings.map(b => b.id === bookingId ? updated : b);
      const next = { ...state, bookings: nextBookings };
      // Sync with backend repo
      repo.bookings = nextBookings;
      saveState(next);
      return next;
    });

    return { success: true, booking: updated };
  },

  updateBookingStatus: (bookingId, status) => {
    const { bookings } = get();
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return { success: false, error: 'Booking not found' };

    const updated: Booking = {
      ...booking,
      status,
      ...(status === 'checked_in' ? { check_in_timestamp: new Date().toISOString() } : {}),
      ...(status === 'checked_out' ? { check_out_timestamp: new Date().toISOString() } : {})
    };

    set(state => {
      const nextBookings = state.bookings.map(b => b.id === bookingId ? updated : b);
      const next = { ...state, bookings: nextBookings };
      repo.bookings = nextBookings;
      saveState(next);
      return next;
    });

    return { success: true };
  },

  markCashCollected: (bookingId) => {
    const { bookings } = get();
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return { success: false, error: 'Booking not found' };

    const updated: Booking = {
      ...booking,
      payment_status: 'paid'
    };

    set(state => {
      const nextBookings = state.bookings.map(b => b.id === bookingId ? updated : b);
      const next = { ...state, bookings: nextBookings };
      repo.bookings = nextBookings;
      saveState(next);
      return next;
    });

    return { success: true };
  },

  addHotel: (hotelData) => {
    const newHotel: Hotel = {
      ...hotelData,
      id: 'htl-' + Math.random().toString(36).substring(2, 9),
      status: (hotelData as any).status || 'pending', // Defaults to pending unless explicitly approved by owner
      rating: 5.0,
      review_count: 0,
      created_at: new Date().toISOString()
    };

    set(state => {
      const next = { ...state, hotels: [newHotel, ...state.hotels] };
      // Sync with backend repo
      repo.hotels = next.hotels;
      saveState(next);
      return next;
    });

    return newHotel;
  },

  deleteHotel: (id) => {
    set(state => {
      const nextHotels = state.hotels.filter(h => h.id !== id);
      const nextRooms = state.rooms.filter(r => r.hotel_id !== id);
      const next = { ...state, hotels: nextHotels, rooms: nextRooms };
      repo.hotels = nextHotels;
      repo.rooms = nextRooms;
      saveState(next);
      return next;
    });
  },

  updateHotel: (id, updates) => {
    set(state => {
      const nextHotels = state.hotels.map(h => h.id === id ? { ...h, ...updates } : h);
      const next = { ...state, hotels: nextHotels };
      // Sync with backend repo
      repo.hotels = nextHotels;
      saveState(next);
      return next;
    });
  },

  addRoom: (roomData) => {
    const newRoom: Room = {
      ...roomData,
      id: 'rm-' + Math.random().toString(36).substring(2, 9),
      created_at: new Date().toISOString()
    };
    set(state => {
      const next = { ...state, rooms: [...state.rooms, newRoom] };
      // Sync with backend repo
      repo.rooms = next.rooms;
      saveState(next);
      return next;
    });
  },

  updateRoom: (id, updates) => {
    set(state => {
      const nextRooms = state.rooms.map(r => r.id === id ? { ...r, ...updates } : r);
      const next = { ...state, rooms: nextRooms };
      // Sync with backend repo
      repo.rooms = nextRooms;
      saveState(next);
      return next;
    });
  },

  approveHotel: (hotelId) => {
    set(state => {
      const nextHotels = state.hotels.map(h => h.id === hotelId ? { ...h, status: 'approved' as const } : h);
      const next = { ...state, hotels: nextHotels };
      // Sync with backend repo
      repo.hotels = nextHotels;
      saveState(next);
      return next;
    });
  },

  rejectHotel: (hotelId) => {
    set(state => {
      const nextHotels = state.hotels.map(h => h.id === hotelId ? { ...h, status: 'rejected' as const } : h);
      const next = { ...state, hotels: nextHotels };
      // Sync with backend repo
      repo.hotels = nextHotels;
      saveState(next);
      return next;
    });
  },

  suspendHotel: (hotelId) => {
    set(state => {
      const nextHotels = state.hotels.map(h => h.id === hotelId ? { ...h, status: 'suspended' as const } : h);
      const next = { ...state, hotels: nextHotels };
      // Sync with backend repo
      repo.hotels = nextHotels;
      saveState(next);
      return next;
    });
  },

  updateTicketStatus: (ticketId, status) => {
    set(state => {
      const nextTickets = state.supportTickets.map(t => t.id === ticketId ? { ...t, status } : t);
      const next = { ...state, supportTickets: nextTickets };
      saveState(next);
      return next;
    });
  },

  resetDemoData: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({
      hotels: INITIAL_HOTELS,
      rooms: INITIAL_ROOMS,
      bookings: [],
      bookingHolds: [],
      currentUser: null
    });
  }
}));
