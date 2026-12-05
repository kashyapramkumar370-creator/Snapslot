import { createClient } from '@supabase/supabase-js';
import { 
  Hotel, Room, Booking, Profile, Review, StaffMember, SupportTicket, 
  StudySpace, GamingVenue, LuggageFacility, MembershipPlan 
} from '@/types';

let viteEnv: Record<string, string> = {};
try {
  const getEnv = new Function('return typeof import.meta !== "undefined" ? import.meta.env : undefined');
  const env = getEnv();
  if (env) viteEnv = env;
} catch {
  // ignore
}
const metaEnv = typeof process !== 'undefined' && process.env
  ? { ...viteEnv, ...process.env } as any
  : { ...((globalThis as any).importMetaEnv || {}), ...viteEnv } as any;

const supabaseUrl = metaEnv.VITE_SUPABASE_URL || 'https://lvmobsuiggnbchohawpo.supabase.co';
const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ia6UDnAhgabpsOKX2KSWog_Ueb7rdGt';

// Supabase client — used ONLY for database operations (profiles, bookings, etc.)
// All authentication is handled by Clerk. Supabase auth is disabled.
const isBrowser = typeof window !== 'undefined';
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  realtime: isBrowser ? undefined : { transport: class DummySocket {} as any }
});

// Database is live but auth is now Clerk-only. Keep this flag for database operations.
export const isLiveSupabase = true;

// ── Realistic Pre-Seeded Inventory: Hotels ──
export const INITIAL_HOTELS: Hotel[] = [
  {
    id: 'htl-lko-001',
    host_id: 'usr-host-001',
    name: 'The Heritage Residency Hazratganj',
    tagline: 'Quiet luxury minutes from Hazratganj Metro & St. Francis',
    description: 'A distinguished boutique property offering sound-insulated, serene suites for exam candidates, professionals, and travellers needing quiet focus by the hour. Features high-speed fiber internet and ergonomic work desks.',
    address: '42/1 Mahatma Gandhi Marg, Hazratganj',
    city: 'Lucknow',
    area: 'Hazratganj',
    pincode: '226001',
    latitude: 26.8505,
    longitude: 80.9462,
    status: 'approved',
    distance_from_center: '0.6 km from Hazratganj Metro',
    is_couple_friendly: true,
    accepts_local_id: true,
    pay_at_hotel_available: true,
    images: [
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['High-speed Wi-Fi', 'Work Desk', 'Power Backup', 'Air Conditioning', 'Room Service', 'Elevator', 'Complimentary Water'],
    check_in_instructions: 'Present your booking QR code or 6-digit PIN at the front desk. Government ID required.',
    hotel_policies: ['Couples allowed with valid ID', 'Quiet hours observed 22:00-07:00', 'No smoking in rooms'],
    cancellation_policy: 'Full refund up to 24 hrs prior to check-in. Tiered policy applies within 24 hrs.',
    phone: '+91 522-400-1001',
    is_demo: true,
    rating: 4.8,
    review_count: 34,
    created_at: new Date().toISOString()
  },
  {
    id: 'htl-lko-002',
    host_id: 'usr-host-001',
    name: 'Transit Inn & Suites Charbagh',
    tagline: '400m from Lucknow Charbagh Railway Station',
    description: 'Designed specifically for transit travellers, early morning arrivals, and candidates with afternoon exam slots. Clean showers, pristine linen, and express hourly check-in.',
    address: '18 Station Road, Opposite Northern Railway Terminal, Charbagh',
    city: 'Lucknow',
    area: 'Charbagh',
    pincode: '226004',
    latitude: 26.8322,
    longitude: 80.9216,
    status: 'approved',
    distance_from_center: '350m from Charbagh Station Platform 1',
    is_couple_friendly: true,
    accepts_local_id: true,
    pay_at_hotel_available: true,
    images: [
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['24/7 Front Desk', 'Luggage Storage', 'Power Backup', 'Hot Water', 'Wi-Fi', 'Tea/Coffee Maker'],
    check_in_instructions: 'Express check-in via SnapSlot QR code. Show PIN to duty manager.',
    hotel_policies: ['Valid Government ID mandatory', 'Visitors not permitted in rooms'],
    cancellation_policy: 'Flexible hourly cancellation as per standard SnapSlot terms.',
    phone: '+91 522-400-1002',
    is_demo: true,
    rating: 4.6,
    review_count: 52,
    created_at: new Date().toISOString()
  },
  {
    id: 'htl-lko-003',
    host_id: 'usr-host-002',
    name: 'Vibhuti Comfort Suites Gomti Nagar',
    tagline: 'Corporate comfort near TCS, High Court & Vibhuti Khand',
    description: 'Modern minimalist business hotel ideal for professionals between meetings, remote work sessions, and tech professionals in Vibhuti Khand.',
    address: 'Plot B-4, Near Indira Gandhi Pratishthan, Vibhuti Khand, Gomti Nagar',
    city: 'Lucknow',
    area: 'Gomti Nagar',
    pincode: '226010',
    latitude: 26.863,
    longitude: 81.007,
    status: 'approved',
    distance_from_center: '1.2 km from Vibhuti Khand Hub',
    is_couple_friendly: true,
    accepts_local_id: false,
    pay_at_hotel_available: false,
    images: [
      'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Fiber Wi-Fi (200 Mbps)', 'Ergonomic Chair', 'Cafeteria', 'Parking', 'Smart TV', 'Air Conditioning'],
    check_in_instructions: 'Self check-in kiosk available in lobby with your SnapSlot PIN.',
    hotel_policies: ['No smoking in rooms', 'Quiet environment for work and study'],
    cancellation_policy: 'Standard SnapSlot hourly cancellation rules.',
    phone: '+91 522-400-1003',
    is_demo: true,
    rating: 4.9,
    review_count: 28,
    created_at: new Date().toISOString()
  },
  {
    id: 'htl-lko-004',
    host_id: 'usr-host-002',
    name: 'Alambagh Gateway Hotel',
    tagline: '2 mins walk from Alambagh Inter-State Bus Terminal',
    description: 'Perfect transit stop for intercity bus passengers and exam candidates travelling from Kanpur, Raebareli, and nearby districts.',
    address: 'Near Alambagh Metro Station, Kanpur Road, Alambagh',
    city: 'Lucknow',
    area: 'Alambagh',
    pincode: '226005',
    latitude: 26.812,
    longitude: 80.904,
    status: 'approved',
    distance_from_center: '200m from Alambagh Bus Terminal',
    is_couple_friendly: true,
    accepts_local_id: true,
    pay_at_hotel_available: true,
    images: [
      'https://images.unsplash.com/photo-1590490359683-658d3d23f972?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Attached Bathroom', 'Quick Showers', 'Wi-Fi', '24/7 Check-in', 'Security'],
    check_in_instructions: 'Proceed to desk and verify PIN.',
    hotel_policies: ['Government ID required'],
    cancellation_policy: 'Standard policy.',
    phone: '+91 522-400-1004',
    is_demo: true,
    rating: 4.4,
    review_count: 19,
    created_at: new Date().toISOString()
  },
  {
    id: 'htl-lko-005',
    host_id: 'usr-host-003',
    name: 'Aliganj Scholar Haven',
    tagline: 'Peaceful stay near major coaching institutes & exam centres',
    description: 'Specially outfitted for students appearing for UPSC, NEET, or JEE exams in Aliganj / Kapoorthala zone. Double-glazed quiet windows and study illumination.',
    address: 'Sector B, Kapoorthala Crossing, Aliganj',
    city: 'Lucknow',
    area: 'Aliganj',
    pincode: '226024',
    latitude: 26.89,
    longitude: 80.943,
    status: 'approved',
    distance_from_center: '150m from Kapoorthala Market',
    is_couple_friendly: false,
    accepts_local_id: true,
    pay_at_hotel_available: true,
    images: [
      'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Study Lamp', 'Ergonomic Desk', 'Tea Station', 'Sound Isolation', 'High Speed Wi-Fi'],
    check_in_instructions: 'Present booking code and student ID if applying discount.',
    hotel_policies: ['Strict silence zone', 'No smoking'],
    cancellation_policy: 'Standard SnapSlot cancellation.',
    phone: '+91 522-400-1005',
    is_demo: true,
    rating: 4.7,
    review_count: 41,
    created_at: new Date().toISOString()
  },
  {
    id: 'pg-lko-001',
    host_id: 'usr-host-003',
    property_type: 'pg',
    name: 'Scholar Elite PG & Student Co-Living',
    monthly_rate: 6500,
    tagline: 'Quiet, hygienic study stay in Kapoorthala & Aliganj coaching hub',
    description: 'Premier student PG and hourly study accommodation designed for UPSC, NEET, and JEE candidates. Features high-speed fiber internet, ergonomic study desks, mess dining, power backup, and single or shared rooms.',
    address: 'B-12 Sector C, Near Kapoorthala Crossing, Aliganj',
    city: 'Lucknow',
    area: 'Aliganj',
    pincode: '226024',
    latitude: 26.892,
    longitude: 80.945,
    status: 'approved',
    distance_from_center: '100m from Kapoorthala Coaching Hub',
    is_couple_friendly: false,
    accepts_local_id: true,
    pay_at_hotel_available: true,
    images: [
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['High-speed Wi-Fi (300 Mbps)', 'Dedicated Study Desk', 'Power Backup', 'Air Conditioning', 'Purified RO Water', 'Mess Meal Options', 'CCTV Security'],
    check_in_instructions: 'Show your SnapSlot booking code or PIN at reception. Valid Student or Govt ID required.',
    hotel_policies: ['Strict quiet hours after 22:00', 'No loud music', 'Visitors allowed in lobby only'],
    cancellation_policy: 'Flexible cancellation as per standard SnapSlot terms.',
    phone: '+91 522-400-2001',
    is_demo: true,
    rating: 4.8,
    review_count: 67,
    created_at: new Date().toISOString()
  },
  {
    id: 'pg-lko-002',
    host_id: 'usr-host-002',
    property_type: 'pg',
    name: 'Vibhuti Executive PG & Co-Living Suites',
    monthly_rate: 8500,
    tagline: 'Modern corporate co-living near TCS, High Court & Vibhuti Khand',
    description: 'Fully furnished, tech-enabled PG stay for IT professionals, consultants, and remote workers. Daily housekeeping, high-speed Wi-Fi, laundry facilities, cafeteria, and private AC rooms.',
    address: 'Plot C-18, Vibhuti Khand, Near TCS Awadh Campus, Gomti Nagar',
    city: 'Lucknow',
    area: 'Gomti Nagar',
    pincode: '226010',
    latitude: 26.865,
    longitude: 81.010,
    status: 'approved',
    distance_from_center: '400m from TCS Awadh Park',
    is_couple_friendly: true,
    accepts_local_id: true,
    pay_at_hotel_available: true,
    images: [
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['High-Speed Fiber Wi-Fi', 'AC & Geyser', 'Work Station', 'Daily Cleaning', 'Washing Machine', 'Cafeteria', '24/7 Security'],
    check_in_instructions: 'Self check-in kiosk available with your 6-digit SnapSlot PIN.',
    hotel_policies: ['Professional conduct expected', 'No smoking in rooms'],
    cancellation_policy: 'Full refund up to 24 hrs prior to check-in.',
    phone: '+91 522-400-2002',
    is_demo: true,
    rating: 4.9,
    review_count: 48,
    created_at: new Date().toISOString()
  },
  {
    id: 'pg-lko-003',
    host_id: 'usr-host-001',
    property_type: 'pg',
    name: 'Hazratganj Heritage PG & Transit Rooms',
    monthly_rate: 5999,
    tagline: 'Centrally located safe stay for exams, job interviews & transit',
    description: 'Safe, gated accommodation in central Hazratganj. Perfect for interview candidates and exam travellers wanting a sound-proof room for 4 to 24 hours.',
    address: '14 Park Road, Behind Hazratganj Metro Station',
    city: 'Lucknow',
    area: 'Hazratganj',
    pincode: '226001',
    latitude: 26.848,
    longitude: 80.944,
    status: 'approved',
    distance_from_center: '250m from Hazratganj Metro Gate 2',
    is_couple_friendly: true,
    accepts_local_id: true,
    pay_at_hotel_available: true,
    images: [
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Wi-Fi', 'Hot Water', 'Study Desk', 'Power Backup', 'CCTV Security', 'Filtered Water'],
    check_in_instructions: 'Show booking PIN at the front gate.',
    hotel_policies: ['Valid Govt ID required', 'Quiet environment'],
    cancellation_policy: 'Standard policy.',
    phone: '+91 522-400-2003',
    is_demo: true,
    rating: 4.7,
    review_count: 36,
    created_at: new Date().toISOString()
  }
];

export const INITIAL_ROOMS: Room[] = [
  {
    id: 'rm-001',
    hotel_id: 'htl-lko-001',
    name: 'Executive Quiet Suite',
    room_type: 'Executive Suite',
    capacity: 2,
    bed_type: 'King Bed',
    images: [
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Air Conditioning', 'Dedicated Desk', 'En-suite Rain Shower', 'Tea/Coffee', 'High-Speed Wi-Fi', 'Smart TV'],
    hourly_rates: {
      hours_1: 499,
      hours_2: 699,
      hours_3: 899,
      hours_4: 1199,
      hours_6: 1599,
      hours_12: 2499,
      hours_24: 3899
    },
    total_inventory: 4,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-002',
    hotel_id: 'htl-lko-001',
    name: 'Deluxe Study Room',
    room_type: 'Deluxe',
    capacity: 2,
    bed_type: 'Queen Bed',
    images: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Work Desk', 'Attached Bath', 'Wi-Fi', 'Electric Kettle', 'Air Conditioning'],
    hourly_rates: {
      hours_1: 349,
      hours_2: 499,
      hours_3: 699,
      hours_4: 899,
      hours_6: 1299,
      hours_12: 1999,
      hours_24: 2999
    },
    total_inventory: 6,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-003',
    hotel_id: 'htl-lko-002',
    name: 'Express Transit Room',
    room_type: 'Standard Double',
    capacity: 2,
    bed_type: 'Double Bed',
    images: [
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Power Shower', 'Clean Towels', 'Tea Maker', 'Charging Sockets'],
    hourly_rates: {
      hours_1: 299,
      hours_2: 399,
      hours_3: 549,
      hours_4: 699,
      hours_6: 999,
      hours_12: 1599,
      hours_24: 2399
    },
    total_inventory: 8,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-004',
    hotel_id: 'htl-lko-003',
    name: 'Business Class Studio',
    room_type: 'Studio Apartment',
    capacity: 2,
    bed_type: 'King Bed',
    images: [
      'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Fiber Wi-Fi', 'Coffee Machine', 'Ergonomic Desk', 'Kitchenette'],
    hourly_rates: {
      hours_1: 599,
      hours_2: 799,
      hours_3: 1099,
      hours_4: 1399,
      hours_6: 1899,
      hours_12: 2999,
      hours_24: 4499
    },
    total_inventory: 5,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-005',
    hotel_id: 'htl-lko-004',
    name: 'Traveller Rest Capsule Room',
    room_type: 'Comfort Double',
    capacity: 2,
    bed_type: 'Double Bed',
    images: [
      'https://images.unsplash.com/photo-1590490359683-658d3d23f972?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Attached Shower', 'Fan & AC', 'Water Bottle', 'Charging Hub'],
    hourly_rates: {
      hours_1: 249,
      hours_2: 349,
      hours_3: 479,
      hours_4: 599,
      hours_6: 849,
      hours_12: 1399,
      hours_24: 1999
    },
    total_inventory: 6,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-006',
    hotel_id: 'htl-lko-005',
    name: 'Scholar Quiet Pod',
    room_type: 'Study Studio',
    capacity: 1,
    bed_type: 'Single Bed',
    images: [
      'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Heavy Oak Study Desk', 'Reading Lamp', 'Silent AC', 'Hot Water Kettle', 'Fiber Wi-Fi'],
    hourly_rates: {
      hours_1: 199,
      hours_2: 299,
      hours_3: 399,
      hours_4: 499,
      hours_6: 749,
      hours_12: 1199,
      hours_24: 1799
    },
    total_inventory: 10,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-pg-001',
    hotel_id: 'pg-lko-001',
    name: 'Single Study Pod Room (AC)',
    room_type: 'Single PG Room',
    monthly_rate: 6500,
    capacity: 1,
    bed_type: 'Single Bed',
    images: [
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Ergonomic Study Desk', 'Book Rack', 'Split AC', 'Attached Washroom', 'Wi-Fi 300 Mbps'],
    hourly_rates: {
      hours_1: 149,
      hours_2: 199,
      hours_3: 279,
      hours_4: 349,
      hours_6: 499,
      hours_12: 799,
      hours_24: 1199
    },
    total_inventory: 8,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-pg-002',
    hotel_id: 'pg-lko-002',
    name: 'Executive Studio PG Suite',
    room_type: 'Executive Studio',
    monthly_rate: 8500,
    capacity: 2,
    bed_type: 'Queen Bed',
    images: [
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Workstation with Monitor Desk', 'High-Speed Wi-Fi', 'AC & Geyser', 'Tea Maker', 'Daily Cleaning'],
    hourly_rates: {
      hours_1: 199,
      hours_2: 299,
      hours_3: 399,
      hours_4: 499,
      hours_6: 699,
      hours_12: 1099,
      hours_24: 1699
    },
    total_inventory: 6,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'rm-pg-003',
    hotel_id: 'pg-lko-003',
    name: 'Standard Private Transit Room',
    room_type: 'Standard Single',
    monthly_rate: 5999,
    capacity: 1,
    bed_type: 'Single Bed',
    images: [
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Quiet Room', 'Hot Water', 'Clean Towels', 'Wi-Fi', 'Lockable Wardrobe'],
    hourly_rates: {
      hours_1: 129,
      hours_2: 179,
      hours_3: 249,
      hours_4: 299,
      hours_6: 429,
      hours_12: 699,
      hours_24: 999
    },
    total_inventory: 10,
    is_active: true,
    created_at: new Date().toISOString()
  }
];

// ── Exclusive Loyalty & Membership Program Plans (Bag2Bag Model) ──
export const INITIAL_MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: 'elite',
    name: 'Elite Plan',
    badge: 'Starter Tier',
    pricePerYear: 0,
    description: 'We are committed to our customers for them to get extra for their spending. Enjoy instant points on every stay.',
    features: [
      'Free cancellation as per hotel policy',
      'Priority Customer Support',
      'Earn 2 Credit Points on every ₹200 spent (Web)',
      'Earn 4 Credit Points on every ₹200 spent (App)',
      'Credit points valid for 6 Months'
    ],
    creditPointsPer200: { app: 4, web: 2 },
    pointValue: 0.25,
    pointsExpiryMonths: 6,
    bookingDiscount: 'Standard Member Rates',
    freeCancellationPolicy: 'As per hotel policy',
    surpriseOffers: false,
    welcomeGift: false,
    freeCreditPoints: 0,
    supportLevel: 'Standard Customer Support'
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    badge: 'Most Popular',
    pricePerYear: 699,
    originalPrice: 999,
    isPopular: true,
    description: 'Special access for frequent travellers, exam candidates & business guests. Unlocks free cancellation up to 12 hours.',
    features: [
      'Free Cancellation up to 12 hrs before check-in',
      '500 Free Credit Points (Worth ₹125) on joining',
      '5% Instant OFF on your first 10 bookings (up to ₹80)',
      'Earn 8 Credit Points on every ₹200 spent (App)',
      'Earn 4 Credit Points on every ₹200 spent (Web)',
      'Surprise anniversary & festival offers',
      'Credit points valid for 9 Months',
      'Dedicated Priority Customer Support'
    ],
    creditPointsPer200: { app: 8, web: 4 },
    pointValue: 0.25,
    pointsExpiryMonths: 9,
    bookingDiscount: '5% Off (Upto ₹80)',
    freeCancellationPolicy: '12hr before check-in',
    surpriseOffers: true,
    welcomeGift: false,
    freeCreditPoints: 500,
    supportLevel: 'Priority Customer Support'
  },
  {
    id: 'true_believer',
    name: 'True Believer VIP',
    badge: 'Recommended VIP',
    pricePerYear: 1499,
    originalPrice: 1899,
    description: 'Our top-tier executive membership. Unlimited free cancellations, maximum credit points with lifetime validity, and welcome gifts.',
    features: [
      '100% Free Booking Cancellation anytime (T&Cs Apply)',
      '1,200 Free Credit Points (Worth ₹300) on activation',
      '8% Instant OFF on first 10 bookings (up to ₹125)',
      'Highest Earn Rate: 12 Credit Points per ₹200 spent (App)',
      'Lifetime Credit Points (Points NEVER Expire)',
      'Physical Welcome Gift Hamper delivered to your address',
      'Surprise luxury upgrade offers',
      'Personal Dedicated Account Manager'
    ],
    creditPointsPer200: { app: 12, web: 6 },
    pointValue: 0.25,
    pointsExpiryMonths: 'never',
    bookingDiscount: '8% Off (Upto ₹125)',
    freeCancellationPolicy: '100% Free anytime',
    surpriseOffers: true,
    welcomeGift: true,
    freeCreditPoints: 1200,
    supportLevel: 'Dedicated Account Manager'
  }
];

// ── Realistic Pre-Seeded Inventory: Study Spaces ──
export const INITIAL_STUDY_SPACES: StudySpace[] = [
  {
    id: 'std-lko-001',
    name: 'The ThinkTank Quiet Study & Library',
    tagline: 'Sound-insulated library pods & fiber Wi-Fi in Hazratganj',
    description: 'Designed exclusively for UPSC aspirants, medical students, and remote professionals who require uninterrupted focus. Ergonomic chairs, personal charging pods, and silent acoustic partitions.',
    address: '14 Park Road, Behind Civil Hospital, Hazratganj',
    city: 'Lucknow',
    area: 'Hazratganj',
    rating: 4.9,
    review_count: 86,
    hourly_rate: 49,
    images: [
      'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['1 Gbps Fiber Wi-Fi', 'Silent AC Zone', 'Ergonomic Desk', 'Dual Monitors Available', 'Printing / Scanning', 'Locker Cubbies', 'Cafeteria'],
    opening_hours: '24 Hours (Access anytime)',
    quiet_level: 'Absolute Silence',
    is_verified: true,
    seats: [
      { id: 'st-01', number: 'A-01', type: 'silent_cabin', row: 'A', hasPower: true, hasErgoChair: true, hasMonitor: true, status: 'available' },
      { id: 'st-02', number: 'A-02', type: 'silent_cabin', row: 'A', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'booked' },
      { id: 'st-03', number: 'A-03', type: 'silent_cabin', row: 'A', hasPower: true, hasErgoChair: true, hasMonitor: true, status: 'available' },
      { id: 'st-04', number: 'B-01', type: 'individual_desk', row: 'B', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'st-05', number: 'B-02', type: 'individual_desk', row: 'B', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'st-06', number: 'B-03', type: 'individual_desk', row: 'B', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'booked' },
      { id: 'st-07', number: 'C-01', type: 'library_pod', row: 'C', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'st-08', number: 'C-02', type: 'library_pod', row: 'C', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'st-09', number: 'GRP-1', type: 'group_room', row: 'D', hasPower: true, hasErgoChair: true, hasMonitor: true, status: 'available' }
    ]
  },
  {
    id: 'std-lko-002',
    name: 'FocusZone Co-Study & Private Pods',
    tagline: 'Modern study hub near Vibhuti Khand & Indira Gandhi Pratishthan',
    description: 'Quiet work pods equipped with natural daylight illumination, warm oak desks, and sound masking systems. Popular among exam candidates and remote researchers.',
    address: 'Vibhuti Khand, Near TCS Awadh Park, Gomti Nagar',
    city: 'Lucknow',
    area: 'Gomti Nagar',
    rating: 4.8,
    review_count: 54,
    hourly_rate: 59,
    images: [
      'https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Ergonomic Seating', 'High Speed Wi-Fi (300 Mbps)', 'Power Outlets at Each Desk', 'Meeting Booths', 'RO Purified Water'],
    opening_hours: '06:00 AM – 11:30 PM',
    quiet_level: 'Quiet Study',
    is_verified: true,
    seats: [
      { id: 'fz-01', number: 'P-101', type: 'silent_cabin', row: '1', hasPower: true, hasErgoChair: true, hasMonitor: true, status: 'available' },
      { id: 'fz-02', number: 'P-102', type: 'silent_cabin', row: '1', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'fz-03', number: 'D-201', type: 'individual_desk', row: '2', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'fz-04', number: 'D-202', type: 'individual_desk', row: '2', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'fz-05', number: 'D-203', type: 'individual_desk', row: '2', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'booked' }
    ]
  },
  {
    id: 'std-lko-003',
    name: 'Kalam Central Digital Library & Reading Room',
    tagline: '24/7 AC Study Carrels & UPSC/GATE Reference Hub in Aliganj',
    description: 'Premier academic study hall equipped with individual cubicles, high-speed fiber internet, private locker spaces, and power sockets at every desk. Perfect for intensive exam preparation.',
    address: 'Sector B, Kapoorthala Commercial Complex, Aliganj',
    city: 'Lucknow',
    area: 'Aliganj',
    rating: 4.9,
    review_count: 94,
    hourly_rate: 39,
    images: [
      'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['1 Gbps Fiber Wi-Fi', 'Silent Zone', 'Ergonomic Mesh Chairs', 'Private Lockers', 'RO Water Dispenser', 'Tea & Coffee Lounge'],
    opening_hours: '24 Hours Open',
    quiet_level: 'Absolute Silence',
    is_verified: true,
    seats: [
      { id: 'kl-01', number: 'K-01', type: 'silent_cabin', row: 'A', hasPower: true, hasErgoChair: true, hasMonitor: true, status: 'available' },
      { id: 'kl-02', number: 'K-02', type: 'silent_cabin', row: 'A', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'kl-03', number: 'K-10', type: 'individual_desk', row: 'B', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'kl-04', number: 'K-11', type: 'individual_desk', row: 'B', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'kl-05', number: 'K-12', type: 'library_pod', row: 'C', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' }
    ]
  },
  {
    id: 'std-lko-004',
    name: 'Oxford Haven Transit Study Pods & Work Lounge',
    tagline: 'Quiet focus desks 3 mins from Charbagh Railway Terminal',
    description: 'Designed for transit students, exam travellers, and digital nomads arriving at Lucknow station who need clean, quiet, air-conditioned study and workspace for a few hours.',
    address: 'Near Charbagh Metro Station Gate 1, Station Road',
    city: 'Lucknow',
    area: 'Charbagh',
    rating: 4.7,
    review_count: 62,
    hourly_rate: 45,
    images: [
      'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['High Speed Wi-Fi', 'Air Conditioned', 'Charging Stations', 'Luggage Cubbies', 'Clean Restrooms'],
    opening_hours: '05:00 AM – Midnight',
    quiet_level: 'Quiet Study',
    is_verified: true,
    seats: [
      { id: 'ox-01', number: 'OX-1', type: 'silent_cabin', row: '1', hasPower: true, hasErgoChair: true, hasMonitor: true, status: 'available' },
      { id: 'ox-02', number: 'OX-2', type: 'individual_desk', row: '1', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' },
      { id: 'ox-03', number: 'OX-3', type: 'individual_desk', row: '2', hasPower: true, hasErgoChair: true, hasMonitor: false, status: 'available' }
    ]
  }
];

// ── Realistic Pre-Seeded Inventory: Gaming Zones ──
export const INITIAL_GAMING_VENUES: GamingVenue[] = [
  {
    id: 'gam-lko-001',
    name: 'Nexus Arena eSports & Sim Lounge',
    tagline: 'RTX 4080 Rigs, 240Hz Monitors & Racing Cockpits in Hazratganj',
    description: 'Premier hourly gaming center featuring custom liquid-cooled rigs with RTX 4080 GPUs, BenQ 240Hz ZOWIE esports monitors, Secretlab chairs, and dedicated PS5 4K OLED stations.',
    address: 'Naval Kishore Road, Off Hazratganj Metro Station',
    city: 'Lucknow',
    area: 'Hazratganj',
    rating: 4.9,
    review_count: 112,
    images: [
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['RTX 4080 16GB GPUs', '240Hz Gaming Monitors', 'HyperX Cloud III Headsets', 'Steam / Riot / Epic Preloaded', 'Air Conditioned Arena', 'Snack Bar'],
    opening_hours: '10:00 AM – 02:00 AM',
    is_verified: true,
    stations: [
      { id: 'stn-01', name: 'Titan Rig #01', deviceType: 'pc_rtx4080', specs: 'i9 14900K, RTX 4080, 32GB DDR5, 240Hz 2K', popularGames: ['Valorant', 'CS2', 'Apex', 'Cyberpunk 2077'], hourlyRate: 119, status: 'available' },
      { id: 'stn-02', name: 'Titan Rig #02', deviceType: 'pc_rtx4080', specs: 'i9 14900K, RTX 4080, 32GB DDR5, 240Hz 2K', popularGames: ['Valorant', 'CS2', 'GTA V', 'Warzone'], hourlyRate: 119, status: 'available' },
      { id: 'stn-03', name: 'PlayStation 5 Suite A', deviceType: 'ps5', specs: 'PS5 Digital + DualSense + 55" LG OLED 120Hz', popularGames: ['FC 24 / FIFA', 'Spider-Man 2', 'Mortal Kombat 1', 'Tekken 8'], hourlyRate: 149, status: 'available' },
      { id: 'stn-04', name: 'Logitech G29 Racing Cockpit', deviceType: 'racing_sim', specs: 'Force Feedback Wheel + Pedals + Curved Tri-Monitor', popularGames: ['F1 23', 'Forza Horizon 5', 'Assetto Corsa'], hourlyRate: 199, status: 'available' }
    ]
  },
  {
    id: 'gam-lko-002',
    name: 'Overdrive Gaming Lounge Gomti Nagar',
    tagline: 'Casual multiplayer, PS5 sofas & VR Meta Quest 3 pods',
    description: 'Chilled community gaming hub with couch co-op PS5 stations, competitive esports PCs, and Meta Quest 3 VR headsets for hourly rental.',
    address: 'Patrakarpuram Crossing, Gomti Nagar',
    city: 'Lucknow',
    area: 'Gomti Nagar',
    rating: 4.7,
    review_count: 67,
    images: [
      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1560253023-3ec5d502959f?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['PlayStation 5 Consoles', 'Meta Quest 3 VR', 'High-Speed LAN (Low Ping)', 'Comfortable Recliners'],
    opening_hours: '11:00 AM – Midnight',
    is_verified: true,
    stations: [
      { id: 'od-01', name: 'PS5 Couch Lounge #1', deviceType: 'ps5', specs: 'PS5 + 4x Controllers + 65" 4K HDR', popularGames: ['FC 24', 'WWE 2K24', 'It Takes Two'], hourlyRate: 139, status: 'available' },
      { id: 'od-02', name: 'Meta Quest 3 VR Pod', deviceType: 'vr_quest3', specs: 'Meta Quest 3 512GB + Elite Strap + Haptic Controllers', popularGames: ['Beat Saber', 'Superhot VR', 'Resident Evil 4 VR'], hourlyRate: 179, status: 'available' }
    ]
  },
  {
    id: 'gam-lko-003',
    name: 'PixelStrike Esports Boot Camp & Arena',
    tagline: '280Hz ROG Monitors, RTX 4070 Ti Super & 5v5 Tournament Pods',
    description: 'Competitive gaming studio featuring sound-dampened 5v5 team booths, ultra-low ping leased line internet, Razer peripherals, and dedicated stream-ready setups in Aliganj.',
    address: 'Kapoorthala Road, Sector C, Aliganj',
    city: 'Lucknow',
    area: 'Aliganj',
    rating: 4.8,
    review_count: 88,
    images: [
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['RTX 4070 Ti Super', '280Hz ASUS ROG Monitors', '5v5 Private Booths', 'Razer Mechanical Keyboards', 'Fibre 1Gbps Dedicated LAN'],
    opening_hours: '10:00 AM – 03:00 AM',
    is_verified: true,
    stations: [
      { id: 'ps-01', name: 'Apex Rig #1', deviceType: 'pc_rtx4080', specs: 'Ryzen 7 7800X3D, RTX 4070 Ti Super, 32GB RAM, 280Hz', popularGames: ['Valorant', 'CS2', 'Apex Legends'], hourlyRate: 109, status: 'available' },
      { id: 'ps-02', name: 'Apex Rig #2', deviceType: 'pc_rtx4080', specs: 'Ryzen 7 7800X3D, RTX 4070 Ti Super, 32GB RAM, 280Hz', popularGames: ['Valorant', 'CS2', 'Rainbow Six Siege'], hourlyRate: 109, status: 'available' },
      { id: 'ps-03', name: 'Console Studio Duo', deviceType: 'ps5', specs: 'PS5 + 2x DualSense + 55" OLED', popularGames: ['FC 24', 'Tekken 8', 'Mortal Kombat 1'], hourlyRate: 139, status: 'available' }
    ]
  },
  {
    id: 'gam-lko-004',
    name: 'Apex Horizon Sim Racing & Console Studio',
    tagline: 'Direct-Drive Fanatec Racing Rigs & PS5 Pro Lounge in Hazratganj',
    description: 'Immersive simulator and console gaming lounge with multi-screen racing rigs, tactile transducers, motion cockpits, and private sofa gaming suites.',
    address: 'Near Sapru Marg Crossing, Hazratganj',
    city: 'Lucknow',
    area: 'Hazratganj',
    rating: 4.9,
    review_count: 73,
    images: [
      'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=900&auto=format&fit=crop&q=80'
    ],
    amenities: ['Fanatec Direct Drive Wheels', 'Triple 4K Curved Displays', 'Load-Cell Pedals', 'PS5 Pro Suites', 'Dolby Atmos Audio'],
    opening_hours: '11:00 AM – 01:00 AM',
    is_verified: true,
    stations: [
      { id: 'ah-01', name: 'Pro Sim Cockpit #1', deviceType: 'racing_sim', specs: 'Fanatec DD Pro 8Nm + Triple 32" 2K 165Hz Curved', popularGames: ['Assetto Corsa Competizione', 'F1 24', 'iRacing'], hourlyRate: 189, status: 'available' },
      { id: 'ah-02', name: 'PS5 VIP Lounge', deviceType: 'ps5', specs: 'PS5 + 75" Mini-LED 144Hz + Bose Soundbar', popularGames: ['FC 24', 'Gran Turismo 7', 'Spider-Man 2'], hourlyRate: 169, status: 'available' }
    ]
  }
];

// ── Realistic Pre-Seeded Inventory: Luggage Storage Facilities ──
export const INITIAL_LUGGAGE_FACILITIES: LuggageFacility[] = [
  {
    id: 'lug-lko-001',
    name: 'SafeDrop Express Cloakroom Charbagh',
    tagline: '2 mins from Platform 1, Lucknow Charbagh Railway Terminal',
    description: 'Secure, CCTV-monitored luggage lockers and baggage counter. Instant QR drop-off and tamper-evident cable seals provided with every bag.',
    address: 'Shop 4, Railway Station Exit Gate, Station Road, Charbagh',
    city: 'Lucknow',
    area: 'Charbagh',
    proximityToTransit: '80m from Charbagh Railway Main Porch',
    rating: 4.9,
    review_count: 143,
    images: [
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&auto=format&fit=crop&q=80'
    ],
    features: ['24/7 Monitored Storage', 'Digital Luggage Tags', 'Insurance up to ₹10,000 Included', 'Zero Delay Instant Collection'],
    ratesPerDay: {
      small_backpack: 59,
      cabin_bag: 99,
      large_suitcase: 149,
      oversized_box: 199
    },
    total_capacity: 80,
    available_capacity: 54,
    security_features: ['Tamper-evident QR Barcode Seal', 'Round-the-clock CCTV with HD recording', 'Inspected Baggage Protocol', 'OTP / QR Collection Safeguard'],
    opening_hours: '24 Hours Open',
    is_verified: true
  },
  {
    id: 'lug-lko-002',
    name: 'AirTransit Baggage Safehouse Alambagh',
    tagline: 'Convenient bag drop near Alambagh Inter-State Bus Terminal & Metro',
    description: 'Ideal for passengers arriving by road or transit travellers catching evening trains. Clean, dry, air-conditioned storage rooms.',
    address: 'Near Alambagh Metro Gate 2, Kanpur Road',
    city: 'Lucknow',
    area: 'Alambagh',
    proximityToTransit: '150m from Alambagh Metro & Bus Terminal',
    rating: 4.7,
    review_count: 78,
    images: [
      'https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?w=900&auto=format&fit=crop&q=80'
    ],
    features: ['Air-Conditioned Lockers', 'Express 30-sec drop-off', 'Tamper Seals'],
    ratesPerDay: {
      small_backpack: 49,
      cabin_bag: 89,
      large_suitcase: 139,
      oversized_box: 179
    },
    total_capacity: 50,
    available_capacity: 38,
    security_features: ['Continuous Surveillance', 'Staffed front counter', 'Digital Receipt Verification'],
    opening_hours: '05:00 AM – Midnight',
    is_verified: true
  }
];

export const INITIAL_PROFILES: Profile[] = [
  {
    id: 'usr-customer-001',
    email: 'aditya.verma@gmail.com',
    username: 'adityaverma',
    full_name: 'Aditya Verma',
    phone: '+91 98765 43210',
    role: 'customer',
    city: 'Lucknow',
    address: 'B-14, Sector B, Aliganj, Lucknow',
    govt_id_type: 'aadhaar',
    govt_id_number: '•••• •••• 4321',
    id_verified: true,
    emergency_contact: '+91 94150 11223 (Father)',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    wallet_balance: 0,
    created_at: new Date().toISOString(),
    is_demo: true
  },
  {
    id: 'usr-host-001',
    email: 'rajesh.heritage@gmail.com',
    username: 'rajeshheritage',
    full_name: 'Rajesh Khanna (Heritage Hotels)',
    phone: '+91 98111 22334',
    role: 'host',
    city: 'Lucknow',
    address: '42/1 MG Marg, Hazratganj, Lucknow',
    id_verified: true,
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
    wallet_balance: 0,
    created_at: new Date().toISOString(),
    is_demo: true
  },
  {
    id: 'usr-admin-001',
    email: 'admin@snapslot.in',
    username: 'snapslotadmin',
    full_name: 'SnapSlot Super Admin',
    phone: '+91 99999 00001',
    role: 'admin',
    city: 'Lucknow',
    address: 'Vibhuti Khand, Gomti Nagar, Lucknow',
    id_verified: true,
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80',
    wallet_balance: 5000,
    created_at: new Date().toISOString(),
    is_demo: true
  }
];
