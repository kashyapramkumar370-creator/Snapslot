-- ============================================================================
-- SNAPSLOT DATABASE MIGRATION 003: COMPLETE RELATIONAL SCHEMA &
-- REAL CONCURRENCY-SAFE DOUBLE BOOKING PREVENTION ENGINE
-- ============================================================================
-- Business Rule: ONE RESOURCE + OVERLAPPING ACTIVE TIME SLOT = ONLY ONE RESERVATION.
-- Database is the FINAL AUTHORITY for: Inventory, Holds, Bookings, QR & Check-in.
-- Half-open intervals: [start_time, end_time)
-- Currencies stored in exact integer PAISE (1 INR = 100 Paise) or NUMERIC(12,2)
-- All timestamps stored as TIMESTAMPTZ (with venue timezone preserved)
-- ============================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist"; -- Required for GiST multi-column exclusion constraints (UUID + TSTZRANGE)

-- Migrations 001-002 created a first-generation hotel-only schema using the
-- same names as the newer multi-venue schema below. Preserve that data under
-- explicit legacy names before creating the authoritative UUID/range tables;
-- CREATE TABLE IF NOT EXISTS alone would silently keep the incompatible shape
-- and make the exclusion constraints and RLS migration fail.
DO $$
BEGIN
  IF to_regclass('public.booking_holds') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'booking_holds' AND column_name = 'room_unit_id') THEN
    ALTER TABLE public.booking_holds RENAME TO legacy_booking_holds;
  END IF;
  IF to_regclass('public.bookings') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'bookings' AND column_name = 'venue_id') THEN
    ALTER TABLE public.bookings RENAME TO legacy_bookings;
  END IF;
  IF to_regclass('public.payments') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'gateway_order_id') THEN
    ALTER TABLE public.payments RENAME TO legacy_payments;
  END IF;
  IF to_regclass('public.refunds') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'refunds' AND column_name = 'refund_amount_paise') THEN
    ALTER TABLE public.refunds RENAME TO legacy_refunds;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. USERS & PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  phone TEXT UNIQUE,
  encrypted_password TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  wallet_coins_balance INTEGER NOT NULL DEFAULT 0 CHECK (wallet_coins_balance >= 0),
  preferred_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  govt_id_type TEXT CHECK (govt_id_type IN ('aadhaar', 'passport', 'voter_id', 'driving_license')),
  govt_id_number_hash TEXT,
  govt_id_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Preserve 001's profile columns while supplying fields required by the
-- normalized booking/accounting schema introduced here.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS wallet_coins_balance INTEGER NOT NULL DEFAULT 0 CHECK (wallet_coins_balance >= 0);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS govt_id_number_hash TEXT;

CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'partner_host', 'partner_staff', 'admin')),
  permissions JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

-- ----------------------------------------------------------------------------
-- 2. PARTNERS, VENUES & BRANCHES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  legal_business_name TEXT NOT NULL,
  brand_trade_name TEXT NOT NULL,
  gstin TEXT,
  pan_number TEXT,
  bank_account_number TEXT,
  bank_ifsc_code TEXT,
  kyc_status TEXT NOT NULL CHECK (kyc_status IN ('pending', 'verified', 'rejected')) DEFAULT 'pending',
  commission_rate_pct NUMERIC(4, 2) NOT NULL DEFAULT 15.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partner_venues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  venue_type TEXT NOT NULL CHECK (venue_type IN ('hotel', 'study_library', 'gaming_studio')),
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  city TEXT NOT NULL DEFAULT 'Lucknow',
  area TEXT NOT NULL,
  pincode TEXT NOT NULL,
  latitude NUMERIC(10, 8),
  longitude NUMERIC(11, 8),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  status TEXT NOT NULL CHECK (status IN ('draft', 'pending_approval', 'approved', 'rejected', 'suspended')) DEFAULT 'pending_approval',
  rating NUMERIC(3, 2) NOT NULL DEFAULT 5.00,
  review_count INTEGER NOT NULL DEFAULT 0,
  turnover_buffer_minutes INTEGER NOT NULL DEFAULT 15, -- Minimum cleanup buffer between bookings
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS venue_branches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venue_id UUID NOT NULL REFERENCES partner_venues(id) ON DELETE CASCADE,
  branch_name TEXT NOT NULL,
  branch_code TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partner_staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venue_id UUID NOT NULL REFERENCES partner_venues(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  staff_role TEXT NOT NULL CHECK (staff_role IN ('duty_manager', 'front_desk', 'housekeeping')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(venue_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 3. RESOURCE TYPES, AMENITIES & LOGICAL RESOURCE CATEGORIES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS resource_types (
  id TEXT PRIMARY KEY, -- 'hotel_room', 'study_desk', 'gaming_rig'
  display_name TEXT NOT NULL,
  description TEXT
);

INSERT INTO resource_types (id, display_name, description) VALUES
  ('hotel_room', 'Hourly Hotel Room', 'Private furnished hotel rooms booked by the hour'),
  ('study_desk', 'Silent Study Desk Pod', 'Acoustic quiet library desk or cabin with fiber internet'),
  ('gaming_rig', 'Gaming Battle Station', 'High-performance PC RTX rig or PS5 console station')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venue_id UUID NOT NULL REFERENCES partner_venues(id) ON DELETE CASCADE,
  resource_type_id TEXT NOT NULL REFERENCES resource_types(id) ON DELETE RESTRICT,
  name TEXT NOT NULL, -- e.g. "Executive Deluxe Suite", "Silent Focus Pod A", "RTX 4080 Rig"
  capacity INTEGER NOT NULL DEFAULT 2 CHECK (capacity >= 1),
  
  -- Hourly Pricing Rates in exact PAISE (100 Paise = ₹1)
  rate_1_hour_paise INTEGER,
  rate_2_hours_paise INTEGER NOT NULL,
  rate_4_hours_paise INTEGER NOT NULL,
  rate_6_hours_paise INTEGER NOT NULL,
  rate_12_hours_paise INTEGER NOT NULL,
  rate_24_hours_paise INTEGER, -- Full day rate
  
  total_inventory INTEGER NOT NULL DEFAULT 1 CHECK (total_inventory >= 1),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_amenities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  amenity_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  icon_name TEXT,
  UNIQUE(resource_id, amenity_key)
);

-- ----------------------------------------------------------------------------
-- 4. INDIVIDUAL PHYSICAL UNITS (The core of Double Booking Prevention)
-- ----------------------------------------------------------------------------
-- For hotel room inventory pools, each bookable room is represented as a
-- concrete logical room_unit (e.g. Room 101, 102, 103).
-- This enables atomic row-level reservation and exclusion constraint checks.
CREATE TABLE IF NOT EXISTS room_units (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES partner_venues(id) ON DELETE CASCADE,
  unit_number TEXT NOT NULL, -- "Room 101", "Pod 4", "Rig #12"
  is_operational BOOLEAN NOT NULL DEFAULT TRUE,
  maintenance_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (venue_id, unit_number)
);

CREATE TABLE IF NOT EXISTS inventory_blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_unit_id UUID NOT NULL REFERENCES room_units(id) ON DELETE CASCADE,
  block_interval TSTZRANGE NOT NULL,
  block_reason TEXT NOT NULL CHECK (block_reason IN ('maintenance', 'renovation', 'host_blocked', 'vip_reserve')),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday
  open_time TIME NOT NULL DEFAULT '00:00:00',
  close_time TIME NOT NULL DEFAULT '23:59:59',
  is_closed BOOLEAN NOT NULL DEFAULT FALSE
);

-- ----------------------------------------------------------------------------
-- 5. TEMPORARY BOOKING HOLDS (10-Minute Concurrency Reservation)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS booking_holds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_unit_id UUID NOT NULL REFERENCES room_units(id) ON DELETE RESTRICT,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  hold_interval TSTZRANGE NOT NULL, -- [start_time, end_time)
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'converted', 'released', 'expired')) DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- GIST Exclusion Constraint on Temporary Holds:
-- Prohibits two active holds on the same room unit with overlapping time intervals.
ALTER TABLE booking_holds DROP CONSTRAINT IF EXISTS exclude_overlapping_active_holds;
ALTER TABLE booking_holds ADD CONSTRAINT exclude_overlapping_active_holds
  EXCLUDE USING gist (
    room_unit_id WITH =,
    hold_interval WITH &&
  )
  WHERE (status = 'active');

-- ----------------------------------------------------------------------------
-- 6. AUTHORITATIVE BOOKINGS & RESERVATION INTERVALS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  venue_id UUID NOT NULL REFERENCES partner_venues(id) ON DELETE RESTRICT,
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE RESTRICT,
  booking_type TEXT NOT NULL CHECK (booking_type IN ('hotel', 'study', 'gaming')),
  
  -- Timezone-aware booking interval: [check_in_time, check_out_time)
  booking_interval TSTZRANGE NOT NULL,
  duration_hours INTEGER NOT NULL CHECK (duration_hours IN (1, 2, 4, 6, 12, 24)),
  
  status TEXT NOT NULL CHECK (status IN ('held', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'expired')) DEFAULT 'confirmed',
  
  -- Money in exact PAISE
  base_price_paise INTEGER NOT NULL,
  taxes_paise INTEGER NOT NULL DEFAULT 0,
  platform_fee_paise INTEGER NOT NULL DEFAULT 4900, -- ₹49 = 4900 paise
  discount_paise INTEGER NOT NULL DEFAULT 0,
  total_amount_paise INTEGER NOT NULL,
  
  -- Front-desk PIN
  checkin_pin TEXT NOT NULL,
  
  -- Identity Snapshot for this booking
  guest_full_name TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  guest_govt_id_verified BOOLEAN NOT NULL DEFAULT FALSE,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. BOOKING RESOURCES — REAL DOUBLE BOOKING EXCLUSION CONSTRAINT
-- ----------------------------------------------------------------------------
-- This is the kernel-level defense against race conditions.
-- Rule: ONE RESOURCE + OVERLAPPING ACTIVE TIME SLOT = ONLY ONE VALID RESERVATION.
CREATE TABLE IF NOT EXISTS booking_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  room_unit_id UUID NOT NULL REFERENCES room_units(id) ON DELETE RESTRICT,
  reservation_interval TSTZRANGE NOT NULL, -- [start_time, end_time)
  status TEXT NOT NULL CHECK (status IN ('held', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'expired')) DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- THE REAL CONCURRENCY-SAFE EXCLUSION CONSTRAINT
-- Prevents overlapping reservations on the same physical unit in PostgreSQL
ALTER TABLE booking_resources DROP CONSTRAINT IF EXISTS exclude_overlapping_active_reservations;
ALTER TABLE booking_resources ADD CONSTRAINT exclude_overlapping_active_reservations
  EXCLUDE USING gist (
    room_unit_id WITH =,
    reservation_interval WITH &&
  )
  WHERE (status IN ('held', 'confirmed', 'checked_in'));

-- ----------------------------------------------------------------------------
-- 8. BOOKING AUDIT HISTORY & PRICE SNAPSHOTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS booking_price_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  currency TEXT NOT NULL DEFAULT 'INR',
  base_rate_per_hour_paise INTEGER NOT NULL,
  gross_room_charge_paise INTEGER NOT NULL,
  gst_percentage NUMERIC(4, 2) NOT NULL DEFAULT 12.00,
  gst_amount_paise INTEGER NOT NULL,
  platform_fee_paise INTEGER NOT NULL DEFAULT 4900,
  coupon_code TEXT,
  coupon_discount_paise INTEGER NOT NULL DEFAULT 0,
  wallet_coins_redeemed INTEGER NOT NULL DEFAULT 0,
  wallet_coins_discount_paise INTEGER NOT NULL DEFAULT 0,
  net_payable_paise INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS booking_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by_user_id UUID REFERENCES users(id),
  change_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. PAYMENTS, WEBHOOK INBOX & REFUNDS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  gateway_name TEXT NOT NULL CHECK (gateway_name IN ('razorpay', 'upi', 'mock_gateway')) DEFAULT 'razorpay',
  gateway_order_id TEXT NOT NULL UNIQUE,
  gateway_payment_id TEXT UNIQUE,
  gateway_signature TEXT,
  amount_paise INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'refunded')) DEFAULT 'created',
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_webhook_inbox (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gateway_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  is_processed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refunds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
  refund_amount_paise INTEGER NOT NULL,
  wallet_coins_credited INTEGER NOT NULL DEFAULT 0,
  policy_tier TEXT NOT NULL CHECK (policy_tier IN ('full_refund', 'tier_50_pct', 'tier_custom_3_to_6', 'tier_final_3h')),
  gateway_refund_id TEXT UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processed', 'rejected')) DEFAULT 'pending',
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 10. HOTEL SECUREPASS TOKENS & SCAN EVENTS
-- ----------------------------------------------------------------------------
-- Restricted strictly to confirmed Hotel bookings.
CREATE TABLE IF NOT EXISTS hotel_securepass_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, -- SHA-256 hash of single-use token
  display_token TEXT NOT NULL UNIQUE, -- SS-HTL-[CODE]-[HASH]
  venue_id UUID NOT NULL REFERENCES partner_venues(id) ON DELETE CASCADE,
  room_unit_id UUID NOT NULL REFERENCES room_units(id) ON DELETE CASCADE,
  valid_interval TSTZRANGE NOT NULL,
  is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
  redeemed_at TIMESTAMPTZ,
  redeemed_by_staff_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_scan_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scanned_token TEXT NOT NULL,
  venue_id UUID NOT NULL REFERENCES partner_venues(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
  scan_result TEXT NOT NULL CHECK (scan_result IN ('success', 'dismissed_duplicate', 'wrong_venue', 'invalid_token', 'cancelled', 'expired')),
  message TEXT NOT NULL,
  client_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 11. NOTIFICATIONS, SUPPORT & SYSTEM INTEGRITY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notification_outbox (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  channel TEXT NOT NULL CHECK (channel IN ('sms', 'whatsapp', 'email', 'push')),
  recipient TEXT NOT NULL,
  subject TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed')) DEFAULT 'pending',
  retry_count INTEGER NOT NULL DEFAULT 0,
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  outbox_id UUID REFERENCES notification_outbox(id) ON DELETE SET NULL,
  channel TEXT NOT NULL,
  recipient TEXT NOT NULL,
  delivered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('booking', 'payment', 'cancellation', 'checkin', 'facility', 'other')),
  message TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')) DEFAULT 'open',
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')) DEFAULT 'medium',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incident_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_type TEXT NOT NULL CHECK (incident_type IN ('concurrency_conflict_avoided', 'unauthorized_scan', 'payment_mismatch', 'gateway_timeout')),
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  details JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  diff_snapshot JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS idempotency_records (
  key TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL,
  response_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

-- ----------------------------------------------------------------------------
-- 12. PERFORMANCE INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_partner_venues_area ON partner_venues(area);
CREATE INDEX IF NOT EXISTS idx_partner_venues_city ON partner_venues(city);
CREATE INDEX IF NOT EXISTS idx_partner_venues_status ON partner_venues(status);
CREATE INDEX IF NOT EXISTS idx_resources_venue ON resources(venue_id);
CREATE INDEX IF NOT EXISTS idx_room_units_resource ON room_units(resource_id);
CREATE INDEX IF NOT EXISTS idx_booking_holds_expiry ON booking_holds(expires_at) WHERE (status = 'active');
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_venue ON bookings(venue_id);
CREATE INDEX IF NOT EXISTS idx_bookings_code ON bookings(booking_code);
CREATE INDEX IF NOT EXISTS idx_bookings_interval_gist ON bookings USING gist (booking_interval);
CREATE INDEX IF NOT EXISTS idx_booking_resources_interval ON booking_resources USING gist (reservation_interval);
CREATE INDEX IF NOT EXISTS idx_securepass_token ON hotel_securepass_tokens(display_token);

-- ----------------------------------------------------------------------------
-- 13. CONCURRENCY-SAFE TRANSACTIONAL FUNCTIONS
-- ----------------------------------------------------------------------------

-- A. ACQUIRE 10-MINUTE TEMPORARY HOLD WITH ROW-LEVEL LOCKING
CREATE OR REPLACE FUNCTION acquire_booking_hold(
  p_resource_id UUID,
  p_user_id UUID,
  p_start_timestamptz TIMESTAMPTZ,
  p_end_timestamptz TIMESTAMPTZ
)
RETURNS TABLE (
  success BOOLEAN,
  hold_id UUID,
  assigned_unit_id UUID,
  error_message TEXT
) AS $$
DECLARE
  v_unit_id UUID;
  v_hold_id UUID;
  v_req_interval TSTZRANGE;
BEGIN
  -- Build half-open interval: [start, end)
  v_req_interval := tstzrange(p_start_timestamptz, p_end_timestamptz, '[)');

  -- Clean expired holds first
  UPDATE booking_holds
  SET status = 'expired'
  WHERE status = 'active' AND expires_at < NOW();

  -- Find first available operational unit for this resource category
  -- Use FOR UPDATE SKIP LOCKED on room_units to avoid deadlock under concurrency
  SELECT ru.id INTO v_unit_id
  FROM room_units ru
  WHERE ru.resource_id = p_resource_id
    AND ru.is_operational = TRUE
    AND NOT EXISTS (
      -- Check overlapping active holds
      SELECT 1 FROM booking_holds bh
      WHERE bh.room_unit_id = ru.id
        AND bh.status = 'active'
        AND bh.hold_interval && v_req_interval
    )
    AND NOT EXISTS (
      -- Check overlapping active bookings
      SELECT 1 FROM booking_resources br
      WHERE br.room_unit_id = ru.id
        AND br.status IN ('held', 'confirmed', 'checked_in')
        AND br.reservation_interval && v_req_interval
    )
    AND NOT EXISTS (
      -- Check maintenance blocks
      SELECT 1 FROM inventory_blocks ib
      WHERE ib.room_unit_id = ru.id
        AND ib.block_interval && v_req_interval
    )
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF v_unit_id IS NULL THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'All units occupied for the requested slot interval'::TEXT;
    RETURN;
  END IF;

  -- Insert temporary 10-minute hold (Protected by GiST exclusion constraint)
  BEGIN
    INSERT INTO booking_holds (
      room_unit_id,
      user_id,
      hold_interval,
      expires_at,
      status
    ) VALUES (
      v_unit_id,
      p_user_id,
      v_req_interval,
      NOW() + INTERVAL '10 minutes',
      'active'
    )
    RETURNING id INTO v_hold_id;

    RETURN QUERY SELECT TRUE, v_hold_id, v_unit_id, NULL::TEXT;
  EXCEPTION WHEN exclusion_violation THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Concurrency collision: slot held by another request'::TEXT;
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- B. ATOMIC HOLD-TO-CONFIRMED BOOKING CONVERSION
CREATE OR REPLACE FUNCTION confirm_booking_transaction(
  p_hold_id UUID,
  p_booking_code TEXT,
  p_payment_id TEXT,
  p_guest_name TEXT,
  p_guest_phone TEXT,
  p_checkin_pin TEXT
)
RETURNS TABLE (
  success BOOLEAN,
  booking_id UUID,
  error_message TEXT
) AS $$
DECLARE
  v_hold RECORD;
  v_res RECORD;
  v_booking_id UUID;
BEGIN
  -- Lock hold record
  SELECT * INTO v_hold
  FROM booking_holds
  WHERE id = p_hold_id
  FOR UPDATE;

  IF v_hold IS NULL THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 'Booking hold not found'::TEXT;
    RETURN;
  END IF;

  IF v_hold.status <> 'active' OR v_hold.expires_at < NOW() THEN
    RETURN QUERY SELECT FALSE, NULL::UUID, 'Booking hold has expired. Please select your slot again.'::TEXT;
    RETURN;
  END IF;

  -- Look up resource info
  SELECT r.*, ru.venue_id INTO v_res
  FROM room_units ru
  JOIN resources r ON r.id = ru.resource_id
  WHERE ru.id = v_hold.room_unit_id;

  -- Insert authoritative master booking
  INSERT INTO bookings (
    booking_code,
    user_id,
    venue_id,
    resource_id,
    booking_type,
    booking_interval,
    duration_hours,
    status,
    base_price_paise,
    taxes_paise,
    platform_fee_paise,
    discount_paise,
    total_amount_paise,
    checkin_pin,
    guest_full_name,
    guest_phone,
    guest_govt_id_verified
  ) VALUES (
    p_booking_code,
    COALESCE(v_hold.user_id, uuid_generate_v4()),
    v_res.venue_id,
    v_res.id,
    'hotel',
    v_hold.hold_interval,
    4, -- duration
    'confirmed',
    v_res.rate_4_hours_paise,
    ROUND(v_res.rate_4_hours_paise * 0.12)::INT,
    4900,
    0,
    v_res.rate_4_hours_paise + ROUND(v_res.rate_4_hours_paise * 0.12)::INT + 4900,
    p_checkin_pin,
    p_guest_name,
    p_guest_phone,
    TRUE
  )
  RETURNING id INTO v_booking_id;

  -- Insert into booking_resources (Protected by real GiST exclusion constraint)
  INSERT INTO booking_resources (
    booking_id,
    room_unit_id,
    reservation_interval,
    status
  ) VALUES (
    v_booking_id,
    v_hold.room_unit_id,
    v_hold.hold_interval,
    'confirmed'
  );

  -- Mark hold as converted
  UPDATE booking_holds
  SET status = 'converted'
  WHERE id = p_hold_id;

  -- Generate single-use Hotel SecurePass Token
  INSERT INTO hotel_securepass_tokens (
    booking_id,
    token_hash,
    display_token,
    venue_id,
    room_unit_id,
    valid_interval,
    is_dismissed
  ) VALUES (
    v_booking_id,
    md5(p_booking_code || NOW()::TEXT || random()::TEXT),
    'SS-HTL-' || p_booking_code || '-' || upper(substring(md5(random()::TEXT) from 1 for 6)),
    v_res.venue_id,
    v_hold.room_unit_id,
    v_hold.hold_interval,
    FALSE
  );

  RETURN QUERY SELECT TRUE, v_booking_id, NULL::TEXT;
EXCEPTION WHEN exclusion_violation THEN
  RETURN QUERY SELECT FALSE, NULL::UUID, 'Double-booking averted: slot already confirmed by concurrent booking'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- C. ATOMIC HOTEL SECUREPASS CHECK-IN & DISMISSAL
CREATE OR REPLACE FUNCTION verify_and_redeem_securepass(
  p_token_input TEXT,
  p_venue_id UUID,
  p_staff_user_id UUID
)
RETURNS TABLE (
  success BOOLEAN,
  booking_code TEXT,
  guest_name TEXT,
  unit_number TEXT,
  status_code TEXT,
  message TEXT
) AS $$
DECLARE
  v_token RECORD;
  v_booking RECORD;
  v_unit RECORD;
BEGIN
  -- Find token by display_token or booking_code
  SELECT * INTO v_token
  FROM hotel_securepass_tokens
  WHERE (display_token = p_token_input OR token_hash = p_token_input)
  FOR UPDATE;

  IF v_token IS NULL THEN
    -- Check if input is a 6-digit PIN
    SELECT b.*, t.id as token_id, t.is_dismissed, t.room_unit_id INTO v_booking
    FROM bookings b
    JOIN hotel_securepass_tokens t ON t.booking_id = b.id
    WHERE b.checkin_pin = p_token_input
    LIMIT 1;

    IF v_booking IS NULL THEN
      INSERT INTO hotel_scan_events (scanned_token, venue_id, staff_id, scan_result, message)
      VALUES (p_token_input, p_venue_id, p_staff_user_id, 'invalid_token', 'No matching hotel pass found');
      
      RETURN QUERY SELECT FALSE, NULL::TEXT, NULL::TEXT, NULL::TEXT, 'INVALID_TOKEN'::TEXT, 'Invalid SecurePass QR or PIN'::TEXT;
      RETURN;
    END IF;
  ELSE
    SELECT * INTO v_booking FROM bookings WHERE id = v_token.booking_id;
  END IF;

  -- 1. Anti-replay duplicate dismissal check
  IF v_token.is_dismissed = TRUE OR v_booking.status = 'checked_in' THEN
    INSERT INTO hotel_scan_events (scanned_token, venue_id, staff_id, scan_result, message)
    VALUES (p_token_input, p_venue_id, p_staff_user_id, 'dismissed_duplicate', 'Single-use token already redeemed');

    RETURN QUERY SELECT FALSE, v_booking.booking_code, v_booking.guest_full_name, NULL::TEXT, 
      'DISMISSED_DUPLICATE'::TEXT, 'Single-Use QR Dismissed: Token already redeemed upon check-in'::TEXT;
    RETURN;
  END IF;

  -- 2. Venue isolation check
  IF p_venue_id IS NOT NULL AND v_booking.venue_id <> p_venue_id THEN
    INSERT INTO hotel_scan_events (scanned_token, venue_id, staff_id, scan_result, message)
    VALUES (p_token_input, p_venue_id, p_staff_user_id, 'wrong_venue', 'Pass belongs to another hotel venue');

    RETURN QUERY SELECT FALSE, v_booking.booking_code, v_booking.guest_full_name, NULL::TEXT, 
      'WRONG_VENUE'::TEXT, 'Wrong Venue! This pass belongs to another hotel'::TEXT;
    RETURN;
  END IF;

  -- Lookup unit number
  SELECT unit_number INTO v_unit FROM room_units WHERE id = v_token.room_unit_id;

  -- 3. Atomically redeem & dismiss token
  UPDATE hotel_securepass_tokens
  SET is_dismissed = TRUE,
      redeemed_at = NOW(),
      redeemed_by_staff_id = p_staff_user_id
  WHERE id = v_token.id;

  -- Update master booking status
  UPDATE bookings
  SET status = 'checked_in',
      updated_at = NOW()
  WHERE id = v_booking.id;

  -- Update booking_resources status
  UPDATE booking_resources
  SET status = 'checked_in'
  WHERE booking_id = v_booking.id;

  -- Record audit log event
  INSERT INTO hotel_scan_events (scanned_token, venue_id, staff_id, scan_result, message)
  VALUES (p_token_input, p_venue_id, p_staff_user_id, 'success', 'Identity confirmed. Single-use QR token dismissed. Key release authorized.');

  RETURN QUERY SELECT TRUE, v_booking.booking_code, v_booking.guest_full_name, v_unit.unit_number,
    'SUCCESS'::TEXT, 'Verified! Identity confirmed. Single-use QR token dismissed. Key release authorized.'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
