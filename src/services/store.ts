import { create } from 'zustand';
import { 
  Hotel, Room, Booking, Profile, BookingHold, 
  Payment, Refund, Review, StaffMember, SupportTicket, GuestIssueFlag,
  SearchFilters, StudySpace, GamingVenue, LuggageFacility, ScanLog,
  BookingDuration 
} from '@/types';
import { validateProfileBasics } from '@/lib/profileValidation';
import { 
  INITIAL_HOTELS, INITIAL_ROOMS, INITIAL_PROFILES, isLiveSupabase, supabase,
  INITIAL_STUDY_SPACES, INITIAL_GAMING_VENUES, INITIAL_LUGGAGE_FACILITIES
} from '@/lib/supabase';
import { 
  calculateCheckoutTime, 
  calculateCancellationRefund, 
  generateBookingCode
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
  setCurrentUserProfileFromDatabase: (userId: string, profile: Partial<Profile>) => void;
  updateCurrentUserProfile: (updates: Partial<Profile>) => Promise<{ success: boolean; error?: string }>;
  registeredUsers: Profile[];
  loginUser: (email: string, password: string, role: 'customer' | 'host' | 'admin') => { success: boolean; error?: string; notFound?: boolean };
  registerUser: (params: { name: string; username: string; email: string; phone: string; role: 'customer' | 'host'; hotelName?: string }) => { success: boolean; user?: Profile; error?: string };
  logout: (lastPath?: string) => void;
  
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
  guestIssueFlags: GuestIssueFlag[];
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
    useWalletCredits?: boolean;
    walletCreditsToUse?: number;
  }) => {
    success: boolean;
    booking?: Booking;
    walletDebited?: number;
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
  raiseGuestIssueFlag: (params: {
    hotelId: string;
    hotelName?: string;
    bookingId?: string;
    bookingCode?: string;
    issueType: GuestIssueFlag['issue_type'];
    message: string;
    priority?: GuestIssueFlag['priority'];
  }) => GuestIssueFlag;
  updateGuestIssueFlagStatus: (flagId: string, status: GuestIssueFlag['status'], partnerNote?: string) => void;
  
  // Demo Reset
  resetDemoData: () => void;
}

// LocalStorage Persistence Keys
const STORAGE_KEY = 'snapslot_state_v3';
const LIVE_FLAGS_STORAGE_KEY = 'snapslot_live_issue_flags_v1';
const ACCOUNT_STATE_PREFIX = `${STORAGE_KEY}:account:`;
const RESUME_PATH_PREFIX = `${STORAGE_KEY}:resume:`;

function readLiveIssueFlags(): GuestIssueFlag[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(LIVE_FLAGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [
    {
      id: 'flag-demo-001',
      hotel_id: 'htl-lko-001',
      hotel_name: 'The Heritage Residency Hazratganj',
      booking_code: 'BK-DEMO-102',
      user_id: 'usr-customer-001',
      customer_name: 'Aditya Verma',
      customer_phone: '+91 98765 43210',
      issue_type: 'ac_cooling',
      message: 'Room AC is cooling slowly — please send housekeeping or technician to check the thermostat.',
      priority: 'urgent',
      status: 'live_flag',
      created_at: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    }
  ];
}

function saveLiveIssueFlags(flags: GuestIssueFlag[]): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(LIVE_FLAGS_STORAGE_KEY, JSON.stringify(flags));
    }
  } catch {
    // ignore storage errors
  }
}
let stopWatchingCloudState: (() => void) | null = null;
let activeCloudOwnerId: string | null = null;

const editableProfileFields = [
  'username', 'full_name', 'phone', 'city', 'address', 'emergency_contact',
  'govt_id_type', 'avatar_url'
] as const;

function normalizeGovtIdType(value?: string): Profile['govt_id_type'] {
  const normalized = (value || '').toLowerCase().replace(/[^a-z]/g, '');
  if (normalized === 'passport') return 'passport';
  if (normalized === 'voterid') return 'voter_id';
  if (normalized === 'drivinglicense') return 'driving_license';
  if (normalized === 'aadhaar' || normalized === 'aadhaarcard') return 'aadhaar';
  return undefined;
}

function accountStorageKey(userId: string) {
  return `${ACCOUNT_STATE_PREFIX}${userId}`;
}

function readAccountState(userId: string): any | null {
  try {
    const raw = localStorage.getItem(accountStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.currentUser?.id === userId) return parsed;
    }
  } catch {
    // A damaged account cache must not block authentication.
  }

  // Migrate this user's own entries from the previous unscoped local snapshot.
  if (saved?.bookings?.some((booking: Booking) => booking.user_id === userId) || saved?.currentUser?.id === userId) {
    const legacy = {
      currentUser: saved.currentUser?.id === userId ? saved.currentUser : null,
      bookings: (saved.bookings || []).filter((booking: Booking) => booking.user_id === userId),
      bookingHolds: (saved.bookingHolds || []).filter((hold: BookingHold) => hold.user_id === userId),
      reviews: (saved.reviews || []).filter((review: Review) => review.user_id === userId),
      supportTickets: (saved.supportTickets || []).filter((ticket: SupportTicket) => ticket.user_id === userId),
      searchFilters: saved.searchFilters,
      savedAt: 0,
    };
    try {
      localStorage.setItem(accountStorageKey(userId), JSON.stringify(legacy));
    } catch {
      // Keep going with the in-memory legacy snapshot.
    }
    return legacy;
  }
  return null;
}

function mergeEditableProfile(authenticated: Profile, candidate: unknown): Profile {
  if (!candidate || typeof candidate !== 'object' || (candidate as Profile).id !== authenticated.id) return authenticated;
  const savedProfile = candidate as Partial<Profile>;
  const merged = { ...authenticated } as Profile;
  for (const field of editableProfileFields) {
    const value = savedProfile[field];
    if (typeof value === 'string') (merged as any)[field] = value;
  }
  return merged;
}

function customerResumePath(userId: string, role: Profile['role']): string {
  let savedPath = '';
  try {
    savedPath = localStorage.getItem(`${RESUME_PATH_PREFIX}${userId}`) || '';
  } catch {
    return role === 'host' ? '/host/dashboard' : role === 'admin' ? '/admin' : '/search';
  }
  if (role === 'admin' && /^\/admin(?:\/|$)/.test(savedPath)) return savedPath;
  if (role === 'host' && /^\/(?:host|partner)\/(?:dashboard|properties|rooms|bookings|earnings)(?:\/|$)/.test(savedPath)) return savedPath;
  if (role === 'staff' && /^\/(?:staff|partner)\/(?:dashboard|bookings|scanner)(?:\/|$)/.test(savedPath)) return savedPath;
  if (role === 'customer') {
    const customerRoutes = /^\/(?:profile|my-bookings|search|explore|stays|membership|hotel\/[^/]+(?:\/room\/[^/]+)?|booking\/[^/]+(?:\/securepass)?|confirmation\/[^/]+)(?:\?.*)?$/;
    if (customerRoutes.test(savedPath)) return savedPath;
    const checkoutMatch = savedPath.match(/^\/checkout\/([^/?]+)$/);
    if (checkoutMatch) {
      const account = readAccountState(userId);
      const validHold = account?.bookingHolds?.some((hold: BookingHold) =>
        hold.id === checkoutMatch[1] && hold.user_id === userId && Date.parse(hold.expires_at) > Date.now()
      );
      if (validHold) return savedPath;
    }
  }
  return role === 'host' ? '/host/dashboard' : role === 'admin' ? '/admin' : role === 'staff' ? '/staff/dashboard' : '/search';
}

export function getResumePath(userId: string, role: Profile['role']): string {
  return customerResumePath(userId, role);
}

export function rememberResumePath(userId: string, path: string): void {
  if (!userId || !path.startsWith('/') || path.startsWith('//') || /^\/(?:login|register|signup|forgot-password|snapslot-master-hq|master-hq|ops-console)(?:\/|$)/.test(path)) return;
  try {
    localStorage.setItem(`${RESUME_PATH_PREFIX}${userId}`, path);
  } catch {
    // Resume navigation is a convenience; storage errors must not block logout.
  }
}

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
    scanLogs: state.scanLogs,
    searchFilters: state.searchFilters
  };
  try {
    if (typeof window !== 'undefined') {
      const owner = state.currentUser && !state.currentUser.is_demo ? state.currentUser : null;
      if (owner) {
        const accountSnapshot = {
          currentUser: owner,
          bookings: (state.bookings || []).filter((booking: Booking) => booking.user_id === owner.id),
          bookingHolds: (state.bookingHolds || []).filter((hold: BookingHold) => hold.user_id === owner.id),
          reviews: (state.reviews || []).filter((review: Review) => review.user_id === owner.id),
          supportTickets: (state.supportTickets || []).filter((ticket: SupportTicket) => ticket.user_id === owner.id),
          scanLogs: [],
          searchFilters: state.searchFilters,
          savedAt: Date.now(),
        };
        localStorage.setItem(accountStorageKey(owner.id), JSON.stringify(accountSnapshot));

        // Keep the shared snapshot free of authenticated users' private activity.
        const publicSnapshot = {
          ...snapshot,
          bookings: [],
          bookingHolds: [],
          reviews: [],
          currentUser: null,
          supportTickets: [],
          scanLogs: [],
          registeredUsers: [],
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(publicSnapshot));
        if (syncCloud && owner.id === activeCloudOwnerId) {
          const cloudProfile = {
            id: owner.id,
            username: owner.username,
            full_name: owner.full_name,
            phone: owner.phone,
            city: owner.city,
            address: owner.address,
            emergency_contact: owner.emergency_contact,
            govt_id_type: owner.govt_id_type,
            avatar_url: owner.avatar_url,
            wallet_balance: owner.wallet_balance || 0,
          };
          void saveCloudState(owner.id, { ...accountSnapshot, currentUser: cloudProfile });
        }
      } else {
        const demoProfiles = (state.registeredUsers || []).filter((profile: Profile) => profile.is_demo);
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...snapshot, currentUser: null, registeredUsers: demoProfiles }));
      }

      if (syncCloud) {
        void saveCloudState('global_marketplace', {
          hotels: catalog.hotels,
          rooms: catalog.rooms,
          guestIssueFlags: state.guestIssueFlags || readLiveIssueFlags(),
          savedAt: Date.now(),
        });
      }
    }
  } catch (e) {
    // ignore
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
  registeredUsers: saved?.registeredUsers ?? INITIAL_PROFILES,
  setCurrentUser: (user) => {
    if (!user) {
      const previousUser = get().currentUser;
      if (previousUser && !previousUser.is_demo) {
        // Save the final account snapshot while the Supabase session is still active.
        saveState({ ...get(), currentUser: previousUser }, true);
      }
      activeCloudOwnerId = null;
      stopWatchingCloudState?.();
      stopWatchingCloudState = null;
      if (previousUser && !previousUser.is_demo) {
        const next = {
          ...get(),
          currentUser: null,
          bookings: [],
          bookingHolds: [],
          reviews: [],
          supportTickets: [],
          scanLogs: [],
          searchFilters: { ...get().searchFilters, date: new Date().toISOString().slice(0, 10) },
        };
        repo.bookings = [];
        repo.holds = [];
        set(next);
        saveState(next, false);
      } else {
        set({ currentUser: null });
        saveState({ ...get(), currentUser: null });
      }
      return;
    }

    if (user.is_demo) {
      const { registeredUsers } = get();
      const updatedUsers = registeredUsers.some(u => u.id === user.id)
        ? registeredUsers.map(u => u.id === user.id ? user : u)
        : [...registeredUsers, user];
      activeCloudOwnerId = null;
      stopWatchingCloudState?.();
      stopWatchingCloudState = null;
      repo.profiles = updatedUsers;
      set({ currentUser: user, registeredUsers: updatedUsers });
      saveState({ ...get(), currentUser: user, registeredUsers: updatedUsers }, false);
      return;
    }

    const localAccount = readAccountState(user.id);
    const authenticatedUser = mergeEditableProfile(user, localAccount?.currentUser);
    const { registeredUsers } = get();
    const updatedUsers = registeredUsers.some(u => u.id === user.id)
      ? registeredUsers.map(u => u.id === user.id ? authenticatedUser : u)
      : [...registeredUsers, authenticatedUser];
    const sameAccount = activeCloudOwnerId === user.id;

    if (sameAccount) {
      const next = { ...get(), currentUser: authenticatedUser, registeredUsers: updatedUsers };
      set(next);
      saveState(next, true);
      return;
    }

    activeCloudOwnerId = user.id;
    stopWatchingCloudState?.();
    const localBookings = (localAccount?.bookings || []).filter((booking: Booking) => booking.user_id === user.id);
    const localHolds = (localAccount?.bookingHolds || []).filter((hold: BookingHold) =>
      hold.user_id === user.id && Date.parse(hold.expires_at) > Date.now()
    );
    const nextLocal = {
      ...get(),
      currentUser: authenticatedUser,
      registeredUsers: updatedUsers,
      bookings: localBookings,
      bookingHolds: localHolds,
      reviews: (localAccount?.reviews || []).filter((review: Review) => review.user_id === user.id),
      supportTickets: (localAccount?.supportTickets || []).filter((ticket: SupportTicket) => ticket.user_id === user.id),
      scanLogs: [],
      searchFilters: localAccount?.searchFilters || get().searchFilters,
    };
    const localSavedAt = Number(localAccount?.savedAt || 0);
    repo.bookings = nextLocal.bookings;
    repo.holds = nextLocal.bookingHolds;
    set(nextLocal);
    saveState(nextLocal, false);

    // Cloud snapshot is a per-user cache — never treat it as inventory authority.
    const applyCloudSnapshot = (payload: CloudAppState) => {
      if (activeCloudOwnerId !== user.id) return;
      const latestLocalSavedAt = Number(readAccountState(user.id)?.savedAt || localSavedAt);
      if (Number(payload.savedAt || 0) < latestLocalSavedAt) {
        const currentUser = get().currentUser?.id === user.id ? get().currentUser : authenticatedUser;
        saveState({ ...get(), currentUser }, true);
        return;
      }
      // The profile table is authoritative for profile details; this payload
      // restores only account activity and must not roll back profile edits.
      const cloudUser = get().currentUser?.id === user.id ? get().currentUser! : authenticatedUser;
      const next = {
        ...get(),
        currentUser: cloudUser,
        registeredUsers: get().registeredUsers.map(profile => profile.id === user.id ? cloudUser : profile),
        bookings: Array.isArray(payload.bookings) ? payload.bookings.filter((booking: Booking) => booking.user_id === user.id) : get().bookings,
        bookingHolds: Array.isArray(payload.bookingHolds) ? payload.bookingHolds.filter((hold: BookingHold) => hold.user_id === user.id && Date.parse(hold.expires_at) > Date.now()) : get().bookingHolds,
        reviews: Array.isArray(payload.reviews) ? payload.reviews.filter((review: Review) => review.user_id === user.id) : get().reviews,
        supportTickets: Array.isArray(payload.supportTickets) ? payload.supportTickets.filter((ticket: SupportTicket) => ticket.user_id === user.id) : get().supportTickets,
        searchFilters: payload.searchFilters && typeof payload.searchFilters === 'object' ? payload.searchFilters as SearchFilters : get().searchFilters,
        scanLogs: [],
      };
      repo.bookings = next.bookings;
      repo.holds = next.bookingHolds;
      set(next);
      saveState(next, false);
    };

    void loadCloudState(user.id).then((payload) => {
      if (activeCloudOwnerId !== user.id) return;
      if (payload) applyCloudSnapshot(payload);
      else {
        const currentUser = get().currentUser?.id === user.id ? get().currentUser : authenticatedUser;
        saveState({ ...get(), currentUser }, true);
      }
      stopWatchingCloudState = watchCloudState(user.id, applyCloudSnapshot);
    }).catch((error) => {
      if (activeCloudOwnerId !== user.id) return;
      console.warn('Could not restore account state; preserving local data without overwriting cloud data:', error);
      stopWatchingCloudState = watchCloudState(user.id, applyCloudSnapshot);
    });
  },
  setCurrentUserProfileFromDatabase: (userId, profile) => {
    const current = get().currentUser;
    if (!current || current.id !== userId || current.is_demo) return;

    const updatedUser = { ...current };
    for (const field of editableProfileFields) {
      if (!(field in profile)) continue;
      const value = profile[field];
      if (typeof value === 'string') (updatedUser as any)[field] = value;
      else if (value === null && ['address', 'emergency_contact', 'govt_id_type', 'avatar_url'].includes(field)) {
        (updatedUser as any)[field] = undefined;
      }
    }
    const registeredUsers = get().registeredUsers.map(candidate => candidate.id === userId ? updatedUser : candidate);
    const next = { ...get(), currentUser: updatedUser, registeredUsers };
    set({ currentUser: updatedUser, registeredUsers });
    saveState(next, false);
  },
  updateCurrentUserProfile: async (updates) => {
    const current = get().currentUser;
    if (!current) return { success: false, error: 'Sign in again before updating your profile.' };

    const validation = validateProfileBasics({
      fullName: updates.full_name ?? current.full_name,
      username: updates.username ?? current.username ?? '',
      phone: updates.phone ?? current.phone,
      city: updates.city ?? current.city ?? 'Lucknow',
    });
    if (!validation.success) return { success: false, error: validation.error };
    const { full_name, username, phone, city } = validation.values;
    const address = typeof updates.address === 'string' ? updates.address.trim() : current.address || '';
    const emergencyContact = typeof updates.emergency_contact === 'string'
      ? updates.emergency_contact.trim()
      : current.emergency_contact || '';
    if (address.length > 250) return { success: false, error: 'Address cannot exceed 250 characters.' };
    if (emergencyContact.length > 120) return { success: false, error: 'Emergency contact cannot exceed 120 characters.' };

    const duplicateLocalUsername = get().registeredUsers.some(profile =>
      profile.id !== current.id && (current.is_demo ? profile.is_demo : !profile.is_demo) && profile.username?.toLowerCase() === username
    );
    if (duplicateLocalUsername) return { success: false, error: 'That username is already taken. Choose another one.' };

    // Only profile fields are accepted here; auth identity, role, wallet and
    // verification state must remain controlled by their trusted services.
    const safeUpdates: Partial<Profile> = {
      username,
      full_name,
      phone,
      city,
      address,
      emergency_contact: emergencyContact,
      govt_id_type: normalizeGovtIdType(updates.govt_id_type ?? current.govt_id_type),
    };
    for (const field of editableProfileFields) {
      if (['username', 'full_name', 'phone', 'city', 'address', 'emergency_contact', 'govt_id_type'].includes(field)) continue;
      const value = updates[field];
      if (typeof value === 'string') (safeUpdates as any)[field] = value;
    }

    // Supabase database profile sync is disabled until migrations are applied.
    // Profile data is saved locally. When database tables exist, re-enable this block.
    // if (!current.is_demo && isLiveSupabase) { ... }

    const updatedUser = { ...current, ...safeUpdates };
    const registeredUsers = get().registeredUsers.map(profile =>
      profile.id === current.id ? updatedUser : profile
    );
    const next = { ...get(), currentUser: updatedUser, registeredUsers };
    set({ currentUser: updatedUser, registeredUsers });
    saveState(next);
    return { success: true };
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

  registerUser: ({ name, username, email, phone, role, hotelName }) => {
    const { registeredUsers } = get();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'Enter a valid email address.' };
    }
    const validation = validateProfileBasics({ fullName: name, username, phone, city: 'Lucknow' });
    if (!validation.success) return { success: false, error: validation.error };
    const { full_name, username: cleanUsername, phone: cleanPhone } = validation.values;
    if (role === 'host' && !hotelName?.trim()) return { success: false, error: 'Enter the hotel or property name.' };
    const existing = registeredUsers.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { success: false, error: 'An account with this email address already exists. Please sign in.' };
    }
    if (registeredUsers.some(u => u.username?.toLowerCase() === cleanUsername)) {
      return { success: false, error: 'That username is already taken. Choose another one.' };
    }

    const newProfile: Profile = {
      id: 'usr-' + Math.random().toString(36).substring(2, 9),
      email: cleanEmail,
      username: cleanUsername,
      full_name: role === 'host' && hotelName ? `${full_name} (${hotelName.trim()})` : full_name,
      phone: cleanPhone,
      role,
      city: 'Lucknow',
      wallet_balance: 0,
      id_verified: false,
      created_at: new Date().toISOString(),
      is_demo: true
    };

    const updatedUsers = [...registeredUsers, newProfile];
    repo.profiles = updatedUsers;
    set({ currentUser: newProfile, registeredUsers: updatedUsers });
    saveState({ ...get(), currentUser: newProfile, registeredUsers: updatedUsers });
    return { success: true, user: newProfile };
  },

  logout: (lastPath) => {
    const currentUser = get().currentUser;
    if (currentUser && !currentUser.is_demo && lastPath) rememberResumePath(currentUser.id, lastPath);
    get().setCurrentUser(null);
  },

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
  guestIssueFlags: readLiveIssueFlags(),

  searchFilters: {
    location: 'Lucknow',
    date: new Date().toISOString().split('T')[0],
    time: '12:00',
    duration: 4,
    guests: 2,
    sortBy: 'recommended'
  },
  setSearchFilters: (filters) => {
    const next = { ...get(), searchFilters: { ...get().searchFilters, ...filters } };
    set({ searchFilters: next.searchFilters });
    saveState(next);
  },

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

  confirmBooking: ({ holdId, paymentId, couponCode, guestName, guestEmail, guestPhone, adultsCount, childrenCount, specialRequest, useWalletCredits, walletCreditsToUse }) => {
    const { bookingHolds, rooms, hotels, currentUser, registeredUsers } = get();
    if (!currentUser) {
      return { success: false, error: 'Sign in with your verified account before creating a reservation.' };
    }
    // Allow wallet-only payment when user has sufficient balance
    const isWalletOnlyPayment = paymentId === 'wallet_credits';
    if (!isWalletOnlyPayment && !paymentId.startsWith('pay_at_hotel')) {
      return { success: false, error: 'Online payment is unavailable until a payment gateway can verify the transaction.' };
    }
    const hold = bookingHolds.find(h => h.id === holdId);
    if (!hold) {
      return { success: false, error: 'Inventory hold expired or not found. Please re-select your slot.' };
    }

    const room = rooms.find(r => r.id === hold.room_id);
    const hotel = hotels.find(h => h.id === room?.hotel_id);
    if (!room || !hotel) {
      return { success: false, error: 'Associated hotel or room record missing.' };
    }

    const activeUser = currentUser;
    const updatedUsers = registeredUsers;
    const userId = currentUser.id;

    const rateKey = `hours_${hold.duration_hours}` as keyof typeof room.hourly_rates;
    const basePrice = room.hourly_rates[rateKey] || 999;
    
    // Transparent pricing with guest count calculation
    const extraGuestsCount = Math.max(0, ((adultsCount || 1) + (childrenCount || 0)) - 1);
    const extraGuestFee = extraGuestsCount * (room.extra_guest_charge || 300);
    const roomSubtotal = basePrice + extraGuestFee;

    const taxes = Math.round(roomSubtotal * 0.12); // 12% GST
    const platformFee = 49;
    const couponDiscount = couponCode === 'SNAPFIRST' ? 100 : 0;

    // Wallet/SnapCoins: 1 coin = ₹1; cap at max 50% of total or available balance
    const preWalletTotal = roomSubtotal + taxes + platformFee - couponDiscount;
    const availableWallet = currentUser.wallet_balance || 0;
    const walletDeduction = (useWalletCredits && availableWallet > 0)
      ? Math.min(walletCreditsToUse || availableWallet, availableWallet, Math.floor(preWalletTotal * 0.5))
      : 0;

    const discount = couponDiscount + walletDeduction;
    const total = preWalletTotal - walletDeduction;

    const isStudy = hotel.id.startsWith('std-') || hotel.name.toLowerCase().includes('library') || (hotel as any).property_type === 'study';
    const isGaming = hotel.id.startsWith('gam-') || hotel.name.toLowerCase().includes('gaming') || (hotel as any).property_type === 'gaming';
    const bookingType: 'hotel' | 'study' | 'gaming' = isStudy ? 'study' : (isGaming ? 'gaming' : 'hotel');

    const bookingCode = generateBookingCode();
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
      qr_code_data: '',
      qr_token: undefined,
      qr_token_redeemed: false,
      booking_type: bookingType,
      guest_name: guestName || activeUser?.full_name || 'SnapSlot Guest',
      guest_phone: guestPhone || activeUser?.phone || '+91 98765 00000',
      guest_id_verified: false, // ID verification happens at hotel check-in, not at booking
      checkin_pin: '',
      payment_id: paymentId,
      payment_method: isWalletOnlyPayment ? 'wallet_credits' : 'pay_at_hotel',
      commission_rate: 0.15,
      commission_amount: Math.round(basePrice * 0.15),
      payment_status: isWalletOnlyPayment ? 'paid' : 'pending',
      created_at: new Date().toISOString(),
      hotel,
      room
    };

    // Deduct wallet credits from user balance if used
    const updatedActiveUser: typeof activeUser = walletDeduction > 0 && activeUser
      ? { ...activeUser, wallet_balance: Math.max(0, (activeUser.wallet_balance || 0) - walletDeduction) }
      : activeUser;
    const finalUsers = walletDeduction > 0
      ? updatedUsers.map(u => u.id === userId ? updatedActiveUser : u)
      : updatedUsers;

    set(state => {
      // Remove used hold and add confirmed booking
      const nextHolds = state.bookingHolds.filter(h => h.id !== holdId);
      const nextBookings = [newBooking, ...state.bookings];
      const next = { 
        ...state, 
        bookingHolds: nextHolds, 
        bookings: nextBookings,
        currentUser: updatedActiveUser || state.currentUser,
        registeredUsers: finalUsers
      };
      // Sync with backend repo
      repo.holds = nextHolds;
      repo.bookings = nextBookings;
      repo.profiles = finalUsers;
      saveState(next);
      return next;
    });

    return { success: true, booking: newBooking, walletDebited: walletDeduction };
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

  verifySecurePass: (_codeOrPin, _venueId, _staffName = 'Duty Manager') => ({
    success: false,
    result: 'invalid_token',
    message: 'SecurePass check-in is deferred until the database-backed staff authorization and audit flow is available.'
  }),

  verifyAndCheckIn: (_bookingCode, _pin) => ({
    success: false,
    error: 'Check-in OTP/PIN verification is deferred until a database-backed staff authorization and audit flow is available.'
  }),

  checkOutGuest: (_bookingId) => ({
    success: false,
    error: 'Check-out is deferred until the database-backed staff authorization and audit flow is available.'
  }),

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

  raiseGuestIssueFlag: ({ hotelId, hotelName, bookingId, bookingCode, issueType, message, priority }) => {
    const state = get();
    const user = state.currentUser;
    const hotel = state.hotels.find(h => h.id === hotelId);
    const newFlag: GuestIssueFlag = {
      id: 'flag-' + Math.random().toString(36).substring(2, 9),
      hotel_id: hotelId,
      hotel_name: hotelName || hotel?.name || 'SnapSlot Partner Property',
      booking_id: bookingId,
      booking_code: bookingCode,
      user_id: user?.id || 'guest',
      customer_name: user?.full_name || 'Guest Customer',
      customer_phone: user?.phone,
      issue_type: issueType,
      message: message.trim(),
      priority: priority || (issueType === 'checkin_delay' || issueType === 'ac_cooling' ? 'urgent' : 'normal'),
      status: 'live_flag',
      created_at: new Date().toISOString(),
    };
    const nextFlags = [newFlag, ...state.guestIssueFlags];
    saveLiveIssueFlags(nextFlags);
    set({ guestIssueFlags: nextFlags });
    saveState({ ...state, guestIssueFlags: nextFlags }, true);
    return newFlag;
  },

  updateGuestIssueFlagStatus: (flagId, status, partnerNote) => {
    const state = get();
    const now = new Date().toISOString();
    const nextFlags = state.guestIssueFlags.map(flag => {
      if (flag.id !== flagId) return flag;
      return {
        ...flag,
        status,
        partner_note: partnerNote !== undefined ? partnerNote : flag.partner_note,
        acknowledged_at: status === 'acknowledged' && !flag.acknowledged_at ? now : flag.acknowledged_at,
        resolved_at: status === 'resolved' ? now : flag.resolved_at,
      };
    });
    saveLiveIssueFlags(nextFlags);
    set({ guestIssueFlags: nextFlags });
    saveState({ ...state, guestIssueFlags: nextFlags }, true);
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

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === LIVE_FLAGS_STORAGE_KEY && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        if (Array.isArray(parsed)) {
          useAppStore.setState({ guestIssueFlags: parsed });
        }
      } catch {
        // ignore invalid storage payload
      }
    }
  });

  // Hydrate shared marketplace catalog & live flags from Supabase if configured
  void loadCloudState('global_marketplace').then((payload) => {
    if (!payload) return;
    const current = useAppStore.getState();
    const cloudHotels = Array.isArray(payload.hotels) && payload.hotels.length > 0 ? payload.hotels as Hotel[] : null;
    const cloudRooms = Array.isArray(payload.rooms) && payload.rooms.length > 0 ? payload.rooms as Room[] : null;
    const cloudFlags = Array.isArray(payload.guestIssueFlags) ? payload.guestIssueFlags as GuestIssueFlag[] : null;

    if (cloudHotels || cloudRooms || cloudFlags) {
      const mergedHotels = cloudHotels && cloudHotels.length >= current.hotels.length ? cloudHotels : current.hotels;
      const mergedRooms = cloudRooms && cloudRooms.length >= current.rooms.length ? cloudRooms : current.rooms;
      const existingFlagIds = new Set(current.guestIssueFlags.map(f => f.id));
      const mergedFlags = cloudFlags
        ? [...current.guestIssueFlags, ...cloudFlags.filter(f => !existingFlagIds.has(f.id))]
        : current.guestIssueFlags;

      repo.hotels = mergedHotels;
      repo.rooms = mergedRooms;
      useAppStore.setState({
        hotels: mergedHotels,
        rooms: mergedRooms,
        guestIssueFlags: mergedFlags,
      });
    }
  });
}
