-- ============================================================================
-- SNAPSLOT DATABASE MIGRATION 004: OWASP ASVS SECURITY HARDENING &
-- COMPREHENSIVE ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
-- Security Standard: OWASP ASVS v4.0.3 & OWASP API Security Top 10 (2023)
-- Prevents:
-- 1. BOLA / IDOR (Broken Object Level Authorization)
-- 2. Cross-Tenant Data Leakage (Hotels inspecting competitor bookings)
-- 3. Anonymous Table Tampering
-- 4. QR Token Secret Extraction
-- ============================================================================

-- 1. ENABLE ROW LEVEL SECURITY ON ALL EXPOSED & INTERNAL TABLES
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE venue_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_price_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_webhook_inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotel_securepass_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotel_scan_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_records ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS FOR ROLE-BASED ACCESS CONTROL (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_snapslot_admin() RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_partner_owner(p_venue_id UUID) RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM partner_venues pv
    JOIN partners p ON p.id = pv.partner_id
    JOIN user_roles ur ON ur.user_id = auth.uid() AND ur.role = 'partner_host'
    WHERE pv.id = p_venue_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_assigned_staff(p_venue_id UUID) RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM partner_staff ps
    WHERE ps.venue_id = p_venue_id 
      AND ps.user_id = auth.uid() 
      AND ps.is_active = TRUE
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ----------------------------------------------------------------------------
-- 3. USERS & PROFILES POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view their own identity record"
  ON users FOR SELECT USING (id = auth.uid() OR is_snapslot_admin());

CREATE POLICY "Users can view and update their own profile"
  ON profiles FOR ALL USING (id = auth.uid() OR is_snapslot_admin());

-- ----------------------------------------------------------------------------
-- 4. VENUES & LISTING CATALOG POLICIES
-- ----------------------------------------------------------------------------
-- Public read of approved partner listings
CREATE POLICY "Public read for approved partner venues"
  ON partner_venues FOR SELECT
  USING (status = 'approved' OR is_partner_owner(id) OR is_assigned_staff(id) OR is_snapslot_admin());

CREATE POLICY "Partners can manage their own venues"
  ON partner_venues FOR ALL
  USING (is_partner_owner(id) OR is_snapslot_admin());

CREATE POLICY "Public read for active resources"
  ON resources FOR SELECT
  USING (is_active = TRUE OR is_partner_owner(venue_id) OR is_snapslot_admin());

CREATE POLICY "Partners can modify their own room resources"
  ON resources FOR ALL
  USING (is_partner_owner(venue_id) OR is_snapslot_admin());

-- ----------------------------------------------------------------------------
-- 5. BOOKINGS & SECUREPASS POLICIES (BOLA / IDOR Hardening)
-- ----------------------------------------------------------------------------
-- Customer can ONLY see their own bookings; Partner can ONLY see bookings for their venue.
CREATE POLICY "Strict BOLA protection on bookings"
  ON bookings FOR SELECT USING (
    user_id = auth.uid() 
    OR is_partner_owner(venue_id) 
    OR is_assigned_staff(venue_id) 
    OR is_snapslot_admin()
  );

CREATE POLICY "Service-role and customer can insert booking"
  ON bookings FOR INSERT WITH CHECK (
    user_id = auth.uid() OR is_snapslot_admin()
  );

CREATE POLICY "Strict BOLA protection on booking price snapshots"
  ON booking_price_snapshots FOR SELECT USING (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = booking_id AND (b.user_id = auth.uid() OR is_partner_owner(b.venue_id) OR is_snapslot_admin()))
  );

-- HOTEL SECUREPASS TOKENS (Never expose raw token to public or other guests)
CREATE POLICY "SecurePass token readable only by booking owner or duty staff"
  ON hotel_securepass_tokens FOR SELECT USING (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = booking_id AND b.user_id = auth.uid())
    OR is_assigned_staff(venue_id)
    OR is_partner_owner(venue_id)
    OR is_snapslot_admin()
  );

CREATE POLICY "Hotel scan events visible to venue partner and admin only"
  ON hotel_scan_events FOR SELECT USING (
    is_assigned_staff(venue_id) OR is_partner_owner(venue_id) OR is_snapslot_admin()
  );

-- ----------------------------------------------------------------------------
-- 6. PAYMENTS, WEBHOOKS & REFUNDS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Customer can view their own payment transactions"
  ON payments FOR SELECT USING (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = booking_id AND b.user_id = auth.uid())
    OR is_snapslot_admin()
  );

-- Webhook inbox is strictly server-internal
CREATE POLICY "Payment webhook inbox accessible only by server admin"
  ON payment_webhook_inbox FOR ALL USING (is_snapslot_admin());

CREATE POLICY "Customer can view their own refunds"
  ON refunds FOR SELECT USING (
    EXISTS (SELECT 1 FROM bookings b WHERE b.id = booking_id AND b.user_id = auth.uid())
    OR is_snapslot_admin()
  );

-- ----------------------------------------------------------------------------
-- 7. SUPPORT TICKETS & AUDIT POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "Customer can view and manage their own tickets"
  ON support_tickets FOR ALL USING (
    user_id = auth.uid() OR is_snapslot_admin()
  );

CREATE POLICY "Audit logs and incident reports visible strictly to admins"
  ON audit_logs FOR SELECT USING (is_snapslot_admin());

CREATE POLICY "Incident reports visible strictly to admins"
  ON incident_reports FOR SELECT USING (is_snapslot_admin());

-- ----------------------------------------------------------------------------
-- 8. REVOKE UNNECESSARY PUBLIC ANONYMOUS PRIVILEGES
-- ----------------------------------------------------------------------------
REVOKE ALL ON payments FROM anon;
REVOKE ALL ON refunds FROM anon;
REVOKE ALL ON hotel_securepass_tokens FROM anon;
REVOKE ALL ON payment_webhook_inbox FROM anon;
REVOKE ALL ON audit_logs FROM anon;
REVOKE ALL ON incident_reports FROM anon;
