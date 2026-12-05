export type UserRole = 'customer' | 'host' | 'staff' | 'admin';

export interface Profile {
  id: string;
  email: string;
  /** Required for persisted customer/partner accounts; optional only for legacy/demo fixtures. */
  username?: string;
  full_name: string;
  phone: string;
  role: UserRole;
  avatar_url?: string;
  city?: string;
  address?: string;
  id_verified?: boolean;
  govt_id_type?: 'aadhaar' | 'passport' | 'voter_id' | 'driving_license' | string;
  govt_id_number?: string;
  emergency_contact?: string;
  wallet_balance: number;
  created_at: string;
  /** Local showcase identity. Never use this flag as authorization for real data. */
  is_demo?: boolean;
}

export type PropertyType = 'hotel' | 'pg' | 'boutique' | 'guesthouse' | 'transit_hub';
export type HotelStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface Hotel {
  id: string;
  host_id: string;
  property_type?: PropertyType;
  name: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  area: string; // Hazratganj, Charbagh, Gomti Nagar, Alambagh, Aliganj
  pincode: string;
  latitude?: number;
  longitude?: number;
  status: HotelStatus;
  images: string[];
  amenities: string[];
  monthly_rate?: number; // Dedicated monthly charge for PG & Co-Living
  check_in_instructions?: string;
  hotel_policies?: string[];
  rules?: string[];
  phone?: string;
  cancellation_policy: string;
  is_demo?: boolean;
  rating: number;
  review_count: number;
  distance_from_center?: string;
  is_couple_friendly?: boolean;
  accepts_local_id?: boolean;
  pay_at_hotel_available?: boolean;
  created_at: string;
}

export interface Room {
  id: string;
  hotel_id: string;
  name: string;
  room_type: string;
  capacity?: number;
  capacity_adults?: number;
  capacity_children?: number;
  bed_type?: string;
  images: string[];
  amenities: string[];
  hourly_rates: {
    hours_1?: number;
    hours_2?: number;
    hours_3?: number;
    hours_4?: number;
    hours_6?: number;
    hours_9?: number;
    hours_12?: number;
    hours_24?: number; // Full day
    [key: string]: number | undefined;
  };
  total_inventory: number;
  description?: string;
  is_active: boolean;
  monthly_rate?: number; // Monthly rental rate for PG accommodations
  extra_guest_charge?: number; // Supplementary fee per guest beyond standard base (default: ₹300)
  created_at: string;
}

export type BookingDuration = 1 | 2 | 3 | 4 | 6 | 12 | 24;

export type BookingStatus = 'held' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'expired';

export interface Booking {
  id: string;
  booking_code: string;
  user_id: string;
  hotel_id: string;
  room_id: string;
  check_in_date: string;
  check_in_time: string;
  duration_hours: BookingDuration;
  check_out_time: string;
  guests_count: number;
  status: BookingStatus;
  room_price: number;
  taxes: number;
  platform_fee: number;
  discount: number;
  total_amount: number;
  qr_code_data: string;
  checkin_pin: string;
  payment_id?: string;
  payment_method?: 'pay_at_hotel' | 'upi' | 'card' | 'netbanking' | 'wallet_credits';
  commission_rate?: number; // e.g. 0.15 (15%)
  commission_amount?: number; // SnapSlot commission e.g. 15% of room_price
  payment_status: 'pending' | 'paid' | 'refunded' | 'failed';
  check_in_timestamp?: string;
  check_out_timestamp?: string;
  cancellation_reason?: string;
  refund_amount?: number;
  wallet_coins_credited?: number;
  booking_type?: 'hotel' | 'study' | 'gaming';
  qr_token?: string;
  qr_token_redeemed?: boolean;
  guest_name?: string;
  guest_phone?: string;
  guest_id_verified?: boolean;
  created_at: string;
  
  hotel?: Hotel;
  room?: Room;
  profile?: Profile;
}

export interface BookingHold {
  id: string;
  room_id: string;
  user_id: string;
  check_in_date: string;
  check_in_time: string;
  duration_hours: BookingDuration;
  expires_at: string;
  created_at: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  razorpay_order_id: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  amount: number;
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
  created_at: string;
}

export interface Refund {
  id: string;
  booking_id: string;
  amount: number;
  wallet_coins: number;
  policy_tier: 'full_refund' | 'tier_50_pct' | 'tier_custom_3_to_6' | 'tier_final_3h';
  status: 'pending' | 'processed' | 'rejected';
  processed_at?: string;
  created_at: string;
}

export interface Review {
  id: string;
  booking_id: string;
  hotel_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface StaffMember {
  id: string;
  hotel_id: string;
  user_id: string;
  name: string;
  email: string;
  role: 'front_desk' | 'manager';
  is_active: boolean;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  ticket_number: string;
  user_id: string;
  booking_id?: string;
  subject: string;
  category: 'booking' | 'payment' | 'cancellation' | 'checkin' | 'other';
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
}

export interface GuestIssueFlag {
  id: string;
  hotel_id: string;
  hotel_name?: string;
  booking_id?: string;
  booking_code?: string;
  user_id: string;
  customer_name: string;
  customer_phone?: string;
  issue_type: 'ac_cooling' | 'cleanliness' | 'checkin_delay' | 'wifi_power' | 'water_amenities' | 'other';
  message: string;
  priority: 'urgent' | 'normal';
  status: 'live_flag' | 'acknowledged' | 'resolved';
  partner_note?: string;
  created_at: string;
  acknowledged_at?: string;
  resolved_at?: string;
}

export interface SearchFilters {
  location: string;
  date: string;
  time: string;
  duration: BookingDuration;
  guests: number;
  priceMin?: number;
  priceMax?: number;
  rating?: number;
  amenities?: string[];
  sortBy?: 'recommended' | 'price_asc' | 'price_desc' | 'rating';
  category?: 'stays' | 'pg' | 'study' | 'gaming' | 'luggage';
}

// ── Study Space Types ──
export type StudySeatType = 'individual_desk' | 'silent_cabin' | 'library_pod' | 'group_room';

export interface StudySeat {
  id: string;
  number: string;
  type: StudySeatType;
  row: string;
  hasPower: boolean;
  hasErgoChair: boolean;
  hasMonitor?: boolean;
  status: 'available' | 'held' | 'booked' | 'blocked';
}

export interface StudySpace {
  id: string;
  name: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  area: string;
  rating: number;
  review_count: number;
  hourly_rate: number; // e.g. ₹49/hr
  images: string[];
  amenities: string[];
  seats: StudySeat[];
  opening_hours: string;
  quiet_level: 'Absolute Silence' | 'Quiet Study' | 'Discussion Allowed';
  is_verified: boolean;
}

// ── Gaming Venue Types ──
export type GamingDeviceType = 'pc_rtx4080' | 'pc_rtx4070' | 'ps5' | 'xbox_series_x' | 'vr_quest3' | 'racing_sim';

export interface GamingStation {
  id: string;
  name: string;
  deviceType: GamingDeviceType;
  specs: string;
  popularGames: string[];
  hourlyRate: number; // e.g. ₹99/hr
  status: 'available' | 'held' | 'booked' | 'maintenance';
}

export interface GamingVenue {
  id: string;
  name: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  area: string;
  rating: number;
  review_count: number;
  images: string[];
  amenities: string[];
  stations: GamingStation[];
  opening_hours: string;
  is_verified: boolean;
}

// ── Luggage Storage Types ──
export type BagSize = 'small_backpack' | 'cabin_bag' | 'large_suitcase' | 'oversized_box';

export interface LuggageFacility {
  id: string;
  name: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  area: string;
  proximityToTransit: string; // e.g. "50m from Charbagh Platform 1"
  rating: number;
  review_count: number;
  images: string[];
  features: string[];
  ratesPerDay: {
    small_backpack: number;
    cabin_bag: number;
    large_suitcase: number;
    oversized_box: number;
  };
  total_capacity: number;
  available_capacity: number;
  security_features: string[]; // CCTV 24/7, Tamper-evident Seal, Insurance cover up to ₹10,000
  opening_hours: string;
  is_verified: boolean;
}

// ── SecurePass & Scan Log Types ──
export interface ScanLog {
  id: string;
  booking_code: string;
  scanned_at: string;
  action: 'check_in' | 'check_out';
  result: 'success' | 'already_checked_in' | 'expired' | 'invalid_token' | 'wrong_venue';
  staff_name: string;
  venue_name: string;
  guest_name: string;
}

// ── Membership & Loyalty Tier Program Types ──
export type MembershipTierId = 'registered' | 'insider' | 'elite' | 'premium' | 'true_believer';

export interface MembershipPlan {
  id: MembershipTierId;
  name: string;
  badge?: string;
  pricePerYear: number;
  originalPrice?: number;
  description: string;
  isPopular?: boolean;
  features: string[];
  creditPointsPer200: { app: number; web: number };
  pointValue: number;
  pointsExpiryMonths: number | 'never';
  bookingDiscount: string;
  freeCancellationPolicy: string;
  surpriseOffers: boolean;
  welcomeGift: boolean;
  freeCreditPoints: number;
  supportLevel: 'Standard Customer Support' | 'Priority Customer Support' | 'Dedicated Account Manager';
}

// ── Vendor Property Registration Form Types ──
export interface VendorPropertyForm {
  propertyName: string;
  propertyType: 'hotel' | 'home' | 'apartment' | 'resort' | 'villa';
  ownerName: string;
  ownerMobile: string;
  receptionMobile: string;
  email: string;
  landline?: string;
  city: string;
  locality: string;
  fullAddress: string;
  pincode: string;
  landmark: string;
  googleBusinessLink?: string;
  gstNumber?: string;
  panNumber: string;
  gstCertificateFile?: string;
  panCardFile?: string;
  propertyImages: string[];
  overnightRate: number;
  hourlyRates: {
    hours_3: number;
    hours_6: number;
    hours_9: number;
    hours_12: number;
    hours_24: number;
  };
  addons: {
    roomDecoration: boolean;
    candleLightDinner: boolean;
    welcomeDrink: boolean;
    breakfast: boolean;
    buffet: boolean;
    spa: boolean;
  };
}
