-- SnapSlot migration 006: explicit partner ownership, venue-scoped staff, and
-- server-only execution of the legacy SECURITY DEFINER mutation functions.
-- Existing partners are intentionally NOT assigned to arbitrary users. A
-- trusted admin must establish ownership through partner_memberships.

CREATE TABLE IF NOT EXISTS public.partner_memberships (
  partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (partner_id, user_id)
);

-- Keep the application's relational identity in sync with Supabase Auth. Roles
-- remain customer by default; only explicit admin/member workflows can grant
-- partner or staff access.
CREATE OR REPLACE FUNCTION public.sync_auth_user_to_snapslot()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.users (id, email, phone)
  VALUES (NEW.id, COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'), NEW.phone)
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    updated_at = now();

  INSERT INTO public.profiles (id, email, full_name, phone)
  VALUES (NEW.id, COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'),
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), split_part(COALESCE(NEW.email, ''), '@', 1), 'SnapSlot User'), NEW.phone)
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    full_name = COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), public.profiles.full_name),
    updated_at = now();

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_auth_user_to_snapslot ON auth.users;
CREATE TRIGGER sync_auth_user_to_snapslot
  AFTER INSERT OR UPDATE OF email, phone, raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_auth_user_to_snapslot();

-- Backfill existing Auth identities without assigning host/staff privileges.
INSERT INTO public.users (id, email, phone)
SELECT id, COALESCE(email, phone || '@phone.invalid', id::TEXT || '@invalid.local'), phone
FROM auth.users
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, phone = EXCLUDED.phone, updated_at = now();

INSERT INTO public.profiles (id, email, full_name, phone)
SELECT id, COALESCE(email, phone || '@phone.invalid', id::TEXT || '@invalid.local'),
  COALESCE(NULLIF(raw_user_meta_data ->> 'full_name', ''), split_part(COALESCE(email, ''), '@', 1), 'SnapSlot User'), phone
FROM auth.users
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, phone = EXCLUDED.phone;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'customer' FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

CREATE UNIQUE INDEX IF NOT EXISTS partner_memberships_one_owner
  ON public.partner_memberships(partner_id) WHERE role = 'owner';
CREATE INDEX IF NOT EXISTS partner_memberships_user_idx
  ON public.partner_memberships(user_id, partner_id);
CREATE INDEX IF NOT EXISTS partner_staff_user_venue_active_idx
  ON public.partner_staff(user_id, venue_id) WHERE is_active;

ALTER TABLE public.partner_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_status_history ENABLE ROW LEVEL SECURITY;

-- Tighten the legacy hotel schema too; migration 002 exposed all profile rows
-- to every signed-in user and allowed public reads of inactive room inventory.
DROP POLICY IF EXISTS "Profiles visible to self and admins" ON public.profiles;
DROP POLICY IF EXISTS "Profiles update safe fields only" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are readable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Profiles visible to self and admins"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_snapslot_admin());
CREATE POLICY "Profiles update safe fields only"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_snapslot_admin())
  WITH CHECK (id = auth.uid() OR public.is_snapslot_admin());
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, avatar_url, phone) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Approved hotels visible to public" ON public.hotels;
DROP POLICY IF EXISTS "Partner hosts submit own hotels" ON public.hotels;
DROP POLICY IF EXISTS "Partner hosts update own hotels" ON public.hotels;
DROP POLICY IF EXISTS "Hosts can insert own hotels" ON public.hotels;
DROP POLICY IF EXISTS "Hosts can update own hotels" ON public.hotels;
CREATE POLICY "Approved hotels visible to public"
  ON public.hotels FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR host_id = auth.uid() OR public.is_snapslot_admin());
CREATE POLICY "Partner hosts submit own hotels"
  ON public.hotels FOR INSERT TO authenticated
  WITH CHECK (host_id = auth.uid() AND status = 'pending' AND EXISTS (
    SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'partner_host'
  ));
CREATE POLICY "Partner hosts update own hotels"
  ON public.hotels FOR UPDATE TO authenticated
  USING (host_id = auth.uid() OR public.is_snapslot_admin())
  WITH CHECK (host_id = auth.uid() OR public.is_snapslot_admin());
REVOKE INSERT, UPDATE ON public.hotels FROM anon, authenticated;
GRANT INSERT (host_id, name, tagline, description, address, city, area, pincode, latitude, longitude,
  images, check_in_instructions, hotel_policies, cancellation_policy) ON public.hotels TO authenticated;
GRANT UPDATE (name, tagline, description, address, city, area, pincode, latitude, longitude,
  images, check_in_instructions, hotel_policies, cancellation_policy, updated_at) ON public.hotels TO authenticated;

DROP POLICY IF EXISTS "Active rooms visible to public" ON public.rooms;
DROP POLICY IF EXISTS "Active rooms visible only for approved hotels" ON public.rooms;
CREATE POLICY "Active rooms visible only for approved hotels"
  ON public.rooms FOR SELECT TO anon, authenticated
  USING (
    (is_active AND EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND h.status = 'approved'))
    OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin()))
  );
DROP POLICY IF EXISTS "Hotel owners manage rooms" ON public.rooms;
CREATE POLICY "Hotel owners manage rooms"
  ON public.rooms FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin())));

ALTER TABLE public.legacy_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legacy_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legacy_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legacy_booking_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkin_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkout_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Legacy customer identity and operational records are read-only to clients;
-- all mutations remain behind the trusted API/service role.
REVOKE ALL ON public.legacy_booking_holds, public.booking_guests, public.hotel_documents,
  public.staff_members, public.checkin_records, public.checkout_records,
  public.hotel_payouts, public.platform_commissions, public.wallet_transactions,
  public.notifications FROM anon, authenticated;
GRANT SELECT ON public.legacy_booking_holds, public.booking_guests, public.hotel_documents,
  public.staff_members, public.checkin_records, public.checkout_records,
  public.hotel_payouts, public.platform_commissions, public.wallet_transactions,
  public.notifications TO authenticated;

DROP POLICY IF EXISTS "Legacy bookings visible only to customer or assigned venue" ON public.legacy_bookings;
DROP POLICY IF EXISTS "Users can view own bookings" ON public.legacy_bookings;
CREATE POLICY "Legacy bookings visible only to customer or assigned venue"
  ON public.legacy_bookings FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin()))
    OR EXISTS (SELECT 1 FROM public.staff_members sm WHERE sm.hotel_id = hotel_id AND sm.user_id = auth.uid() AND sm.is_active)
  );

DROP POLICY IF EXISTS "Legacy booking holds visible only to customer or assigned venue" ON public.legacy_booking_holds;
CREATE POLICY "Legacy booking holds visible only to customer or assigned venue"
  ON public.legacy_booking_holds FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.rooms r JOIN public.hotels h ON h.id = r.hotel_id
    WHERE r.id = room_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin()
      OR EXISTS (SELECT 1 FROM public.staff_members sm WHERE sm.hotel_id = h.id AND sm.user_id = auth.uid() AND sm.is_active))
  ));

DROP POLICY IF EXISTS "Booking guest identity visible to customer or assigned venue" ON public.booking_guests;
CREATE POLICY "Booking guest identity visible to customer or assigned venue"
  ON public.booking_guests FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.legacy_bookings b WHERE b.id = booking_id AND (
    b.user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = b.hotel_id AND h.host_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.staff_members sm WHERE sm.hotel_id = b.hotel_id AND sm.user_id = auth.uid() AND sm.is_active)
    OR public.is_snapslot_admin()
  )));

DROP POLICY IF EXISTS "Hotel documents visible only to owner and admin" ON public.hotel_documents;
CREATE POLICY "Hotel documents visible only to owner and admin"
  ON public.hotel_documents FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin())));

DROP POLICY IF EXISTS "Venue staff records visible to self owner and admin" ON public.staff_members;
CREATE POLICY "Venue staff records visible to self owner and admin"
  ON public.staff_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND h.host_id = auth.uid())
    OR public.is_snapslot_admin());

DROP POLICY IF EXISTS "Checkin records visible to customer or assigned venue" ON public.checkin_records;
CREATE POLICY "Checkin records visible to customer or assigned venue"
  ON public.checkin_records FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.legacy_bookings b WHERE b.id = booking_id AND (
    b.user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = b.hotel_id AND h.host_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.staff_members sm WHERE sm.hotel_id = b.hotel_id AND sm.user_id = auth.uid() AND sm.is_active)
    OR public.is_snapslot_admin()
  )));
DROP POLICY IF EXISTS "Checkout records visible to customer or assigned venue" ON public.checkout_records;
CREATE POLICY "Checkout records visible to customer or assigned venue"
  ON public.checkout_records FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.legacy_bookings b WHERE b.id = booking_id AND (
    b.user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = b.hotel_id AND h.host_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.staff_members sm WHERE sm.hotel_id = b.hotel_id AND sm.user_id = auth.uid() AND sm.is_active)
    OR public.is_snapslot_admin()
  )));

DROP POLICY IF EXISTS "Hotel payouts visible only to owner and admin" ON public.hotel_payouts;
CREATE POLICY "Hotel payouts visible only to owner and admin"
  ON public.hotel_payouts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hotel_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin())));
DROP POLICY IF EXISTS "Platform commission owner scope" ON public.platform_commissions;
CREATE POLICY "Platform commission owner scope"
  ON public.platform_commissions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.legacy_bookings b JOIN public.hotels h ON h.id = b.hotel_id
    WHERE b.id = booking_id AND (h.host_id = auth.uid() OR public.is_snapslot_admin())));

DROP POLICY IF EXISTS "Wallet transactions visible only to account owner and admin" ON public.wallet_transactions;
CREATE POLICY "Wallet transactions visible only to account owner and admin"
  ON public.wallet_transactions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_snapslot_admin());
DROP POLICY IF EXISTS "Notifications visible only to account owner and admin" ON public.notifications;
CREATE POLICY "Notifications visible only to account owner and admin"
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_snapslot_admin());

CREATE OR REPLACE FUNCTION public.is_partner_member(p_partner_id UUID, p_roles TEXT[] DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.partner_memberships pm
    WHERE pm.partner_id = p_partner_id
      AND pm.user_id = auth.uid()
      AND (p_roles IS NULL OR pm.role = ANY(p_roles))
  );
$$;

CREATE OR REPLACE FUNCTION public.is_partner_owner(p_venue_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.partner_venues pv
    JOIN public.partner_memberships pm ON pm.partner_id = pv.partner_id
    WHERE pv.id = p_venue_id
      AND pm.user_id = auth.uid()
      AND pm.role = 'owner'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_staff(p_venue_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.partner_staff ps
    JOIN public.user_roles ur ON ur.user_id = ps.user_id AND ur.role = 'partner_staff'
    WHERE ps.venue_id = p_venue_id
      AND ps.user_id = auth.uid()
      AND ps.is_active
  );
$$;

-- Server-side equivalent for API handlers that have already validated the
-- Supabase access token and call PostgreSQL using the server-only API key.
CREATE OR REPLACE FUNCTION public.can_user_access_venue(
  p_user_id UUID,
  p_venue_id UUID,
  p_allow_staff BOOLEAN DEFAULT TRUE
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p_user_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.partner_venues pv
    WHERE pv.id = p_venue_id
      AND (
        EXISTS (
          SELECT 1 FROM public.partner_memberships pm
          WHERE pm.partner_id = pv.partner_id
            AND pm.user_id = p_user_id
            AND pm.role = 'owner'
        )
        OR (p_allow_staff AND EXISTS (
          SELECT 1 FROM public.partner_staff ps
          JOIN public.user_roles ur ON ur.user_id = ps.user_id AND ur.role = 'partner_staff'
          WHERE ps.venue_id = pv.id AND ps.user_id = p_user_id AND ps.is_active
        ))
        OR EXISTS (
          SELECT 1 FROM public.user_roles ur
          WHERE ur.user_id = p_user_id AND ur.role = 'admin'
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.get_user_roles_for_api(p_user_id UUID)
RETURNS TEXT[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(array_agg(ur.role ORDER BY CASE ur.role
    WHEN 'admin' THEN 1 WHEN 'partner_staff' THEN 2 WHEN 'partner_host' THEN 3 ELSE 4 END), ARRAY[]::TEXT[])
  FROM public.user_roles ur
  JOIN public.users u ON u.id = ur.user_id AND u.is_active AND u.deleted_at IS NULL
  WHERE ur.user_id = p_user_id;
$$;

CREATE OR REPLACE FUNCTION public.register_partner(
  p_legal_business_name TEXT,
  p_brand_trade_name TEXT,
  p_gstin TEXT DEFAULT NULL,
  p_pan_number TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_partner_id UUID;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_user_id AND is_active AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'Authenticated active user required';
  END IF;
  IF length(trim(COALESCE(p_legal_business_name, ''))) NOT BETWEEN 2 AND 200
     OR length(trim(COALESCE(p_brand_trade_name, ''))) NOT BETWEEN 2 AND 200 THEN
    RAISE EXCEPTION 'Valid legal and trade names are required';
  END IF;

  INSERT INTO public.partners (legal_business_name, brand_trade_name, gstin, pan_number)
  VALUES (trim(p_legal_business_name), trim(p_brand_trade_name), NULLIF(trim(p_gstin), ''), NULLIF(trim(p_pan_number), ''))
  RETURNING id INTO v_partner_id;

  INSERT INTO public.partner_memberships (partner_id, user_id, role)
  VALUES (v_partner_id, v_user_id, 'owner');
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'partner_host') ON CONFLICT (user_id, role) DO NOTHING;
  UPDATE auth.users SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::JSONB) || '{"snapslot_role":"partner_host"}'::JSONB
  WHERE id = v_user_id;
  RETURN v_partner_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_venue_staff(
  p_venue_id UUID,
  p_staff_user_id UUID,
  p_staff_role TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_staff_id UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_partner_owner(p_venue_id) THEN
    RAISE EXCEPTION 'Only the venue partner owner may assign staff';
  END IF;
  IF p_staff_role NOT IN ('duty_manager', 'front_desk', 'housekeeping') THEN
    RAISE EXCEPTION 'Invalid venue staff role';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = p_staff_user_id AND is_active AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'Active SnapSlot user required';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (p_staff_user_id, 'partner_staff') ON CONFLICT (user_id, role) DO NOTHING;
  UPDATE auth.users SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::JSONB)
    || jsonb_build_object('snapslot_role', CASE
      WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_staff_user_id AND role = 'partner_host') THEN 'partner_host'
      ELSE 'partner_staff' END)
  WHERE id = p_staff_user_id;
  INSERT INTO public.partner_staff (venue_id, user_id, staff_role, is_active)
  VALUES (p_venue_id, p_staff_user_id, p_staff_role, TRUE)
  ON CONFLICT (venue_id, user_id) DO UPDATE SET staff_role = EXCLUDED.staff_role, is_active = TRUE
  RETURNING id INTO v_staff_id;
  RETURN v_staff_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_venue_staff(p_venue_id UUID, p_staff_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_partner_owner(p_venue_id) THEN
    RAISE EXCEPTION 'Only the venue partner owner may revoke staff';
  END IF;
  UPDATE public.partner_staff SET is_active = FALSE
  WHERE venue_id = p_venue_id AND user_id = p_staff_user_id AND is_active;
  IF NOT EXISTS (SELECT 1 FROM public.partner_staff WHERE user_id = p_staff_user_id AND is_active) THEN
    UPDATE auth.users SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::JSONB)
      || jsonb_build_object('snapslot_role', CASE
        WHEN EXISTS (SELECT 1 FROM public.partner_memberships WHERE user_id = p_staff_user_id AND role = 'owner') THEN 'partner_host'
        ELSE 'customer' END)
    WHERE id = p_staff_user_id;
  END IF;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_partner_venue(
  p_partner_id UUID,
  p_venue_type TEXT,
  p_name TEXT,
  p_description TEXT,
  p_address_line1 TEXT,
  p_city TEXT,
  p_area TEXT,
  p_pincode TEXT,
  p_tagline TEXT DEFAULT NULL,
  p_address_line2 TEXT DEFAULT NULL,
  p_latitude NUMERIC DEFAULT NULL,
  p_longitude NUMERIC DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_venue_id UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_partner_member(p_partner_id, ARRAY['owner']::TEXT[]) THEN
    RAISE EXCEPTION 'Partner owner membership required';
  END IF;
  IF p_venue_type NOT IN ('hotel', 'study_library', 'gaming_studio')
     OR length(trim(COALESCE(p_name, ''))) NOT BETWEEN 2 AND 200
     OR length(trim(COALESCE(p_description, ''))) < 10
     OR length(trim(COALESCE(p_address_line1, ''))) < 4
     OR length(trim(COALESCE(p_area, ''))) < 2
     OR p_pincode !~ '^[0-9]{5,10}$'
     OR (p_latitude IS NOT NULL AND p_latitude NOT BETWEEN -90 AND 90)
     OR (p_longitude IS NOT NULL AND p_longitude NOT BETWEEN -180 AND 180) THEN
    RAISE EXCEPTION 'Venue details are invalid';
  END IF;

  INSERT INTO public.partner_venues (
    partner_id, venue_type, name, tagline, description, address_line1,
    address_line2, city, area, pincode, latitude, longitude, status
  ) VALUES (
    p_partner_id, p_venue_type, trim(p_name), NULLIF(trim(p_tagline), ''), trim(p_description),
    trim(p_address_line1), NULLIF(trim(p_address_line2), ''), COALESCE(NULLIF(trim(p_city), ''), 'Lucknow'),
    trim(p_area), trim(p_pincode), p_latitude, p_longitude, 'pending_approval'
  ) RETURNING id INTO v_venue_id;
  RETURN v_venue_id;
END;
$$;

DROP POLICY IF EXISTS "Legacy payment visibility" ON public.legacy_payments;
DROP POLICY IF EXISTS "Legacy payment rows visible only through owned booking" ON public.legacy_payments;
CREATE POLICY "Legacy payment rows visible only through owned booking"
  ON public.legacy_payments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.legacy_bookings b WHERE b.id = booking_id AND (
    b.user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = b.hotel_id AND h.host_id = auth.uid())
    OR public.is_snapslot_admin()
  )));
DROP POLICY IF EXISTS "Legacy refund visibility" ON public.legacy_refunds;
DROP POLICY IF EXISTS "Legacy refund rows visible only through owned booking" ON public.legacy_refunds;
CREATE POLICY "Legacy refund rows visible only through owned booking"
  ON public.legacy_refunds FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.legacy_bookings b WHERE b.id = booking_id AND (
    b.user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = b.hotel_id AND h.host_id = auth.uid())
    OR public.is_snapslot_admin()
  )));

DROP POLICY IF EXISTS "partner_memberships_read_scope" ON public.partner_memberships;
CREATE POLICY "partner_memberships_read_scope"
  ON public.partner_memberships FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_partner_member(partner_id, ARRAY['owner']::TEXT[])
    OR public.is_snapslot_admin()
  );

-- Membership changes are server/admin controlled; owners cannot add themselves
-- to another partner or grant another owner role through direct table writes.
DROP POLICY IF EXISTS "partner_memberships_admin_manage" ON public.partner_memberships;
CREATE POLICY "partner_memberships_admin_manage"
  ON public.partner_memberships FOR ALL TO authenticated
  USING (public.is_snapslot_admin())
  WITH CHECK (public.is_snapslot_admin());

DROP POLICY IF EXISTS "partners_read_scope" ON public.partners;
CREATE POLICY "partners_read_scope"
  ON public.partners FOR SELECT TO authenticated
  USING (public.is_partner_member(id) OR public.is_snapslot_admin());
DROP POLICY IF EXISTS "partners_admin_manage" ON public.partners;
CREATE POLICY "partners_admin_manage"
  ON public.partners FOR ALL TO authenticated
  USING (public.is_snapslot_admin()) WITH CHECK (public.is_snapslot_admin());

DROP POLICY IF EXISTS "Public read for approved partner venues" ON public.partner_venues;
DROP POLICY IF EXISTS "Partners can manage their own venues" ON public.partner_venues;
CREATE POLICY "Public read for approved partner venues"
  ON public.partner_venues FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR public.is_partner_owner(id) OR public.is_assigned_staff(id) OR public.is_snapslot_admin());
CREATE POLICY "Partners can update their own venues"
  ON public.partner_venues FOR UPDATE TO authenticated
  USING (public.is_partner_owner(id) OR public.is_snapslot_admin())
  WITH CHECK (public.is_partner_owner(id) OR public.is_snapslot_admin());
REVOKE UPDATE ON public.partner_venues FROM anon, authenticated;
GRANT UPDATE (name, tagline, description, address_line1, address_line2, city, area, pincode,
  latitude, longitude, timezone, updated_at) ON public.partner_venues TO authenticated;
CREATE POLICY "Admins can create partner venues"
  ON public.partner_venues FOR INSERT TO authenticated
  WITH CHECK (public.is_snapslot_admin());
CREATE POLICY "Admins can delete partner venues"
  ON public.partner_venues FOR DELETE TO authenticated
  USING (public.is_snapslot_admin());

DROP POLICY IF EXISTS "venue_branches_read_scope" ON public.venue_branches;
CREATE POLICY "venue_branches_read_scope"
  ON public.venue_branches FOR SELECT TO anon, authenticated
  USING (
    is_active AND EXISTS (SELECT 1 FROM public.partner_venues pv WHERE pv.id = venue_id AND pv.status = 'approved')
    OR public.is_partner_owner(venue_id) OR public.is_assigned_staff(venue_id) OR public.is_snapslot_admin()
  );
DROP POLICY IF EXISTS "venue_branches_owner_manage" ON public.venue_branches;
CREATE POLICY "venue_branches_owner_manage"
  ON public.venue_branches FOR ALL TO authenticated
  USING (public.is_partner_owner(venue_id) OR public.is_snapslot_admin())
  WITH CHECK (public.is_partner_owner(venue_id) OR public.is_snapslot_admin());

DROP POLICY IF EXISTS "Public read for active resources" ON public.resources;
DROP POLICY IF EXISTS "Partners can modify their own room resources" ON public.resources;
CREATE POLICY "Public read for active resources"
  ON public.resources FOR SELECT TO anon, authenticated
  USING (is_active AND EXISTS (SELECT 1 FROM public.partner_venues pv WHERE pv.id = venue_id AND pv.status = 'approved')
    OR public.is_partner_owner(venue_id) OR public.is_assigned_staff(venue_id) OR public.is_snapslot_admin());
CREATE POLICY "Owners and admins manage resources"
  ON public.resources FOR ALL TO authenticated
  USING (public.is_partner_owner(venue_id) OR public.is_snapslot_admin())
  WITH CHECK (public.is_partner_owner(venue_id) OR public.is_snapslot_admin());

DROP POLICY IF EXISTS "resource_amenities_public_read" ON public.resource_amenities;
CREATE POLICY "resource_amenities_public_read"
  ON public.resource_amenities FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.resources r
    JOIN public.partner_venues pv ON pv.id = r.venue_id
    WHERE r.id = resource_id AND r.is_active AND pv.status = 'approved'
  ) OR EXISTS (SELECT 1 FROM public.resources r WHERE r.id = resource_id
    AND (public.is_partner_owner(r.venue_id) OR public.is_assigned_staff(r.venue_id) OR public.is_snapslot_admin())));
DROP POLICY IF EXISTS "resource_amenities_owner_manage" ON public.resource_amenities;
CREATE POLICY "resource_amenities_owner_manage"
  ON public.resource_amenities FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.resources r WHERE r.id = resource_id
    AND (public.is_partner_owner(r.venue_id) OR public.is_snapslot_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.resources r WHERE r.id = resource_id
    AND (public.is_partner_owner(r.venue_id) OR public.is_snapslot_admin())));

DROP POLICY IF EXISTS "room_units_read_scope" ON public.room_units;
CREATE POLICY "room_units_read_scope"
  ON public.room_units FOR SELECT TO authenticated
  USING (public.is_partner_owner(venue_id) OR public.is_assigned_staff(venue_id) OR public.is_snapslot_admin());
DROP POLICY IF EXISTS "room_units_owner_manage" ON public.room_units;
CREATE POLICY "room_units_owner_manage"
  ON public.room_units FOR ALL TO authenticated
  USING (public.is_partner_owner(venue_id) OR public.is_snapslot_admin())
  WITH CHECK (public.is_partner_owner(venue_id) OR public.is_snapslot_admin());

DROP POLICY IF EXISTS "inventory_blocks_read_scope" ON public.inventory_blocks;
CREATE POLICY "inventory_blocks_read_scope"
  ON public.inventory_blocks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.room_units ru WHERE ru.id = room_unit_id
    AND (public.is_partner_owner(ru.venue_id) OR public.is_assigned_staff(ru.venue_id) OR public.is_snapslot_admin())));
DROP POLICY IF EXISTS "inventory_blocks_owner_manage" ON public.inventory_blocks;
CREATE POLICY "inventory_blocks_owner_manage"
  ON public.inventory_blocks FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.room_units ru WHERE ru.id = room_unit_id
    AND (public.is_partner_owner(ru.venue_id) OR public.is_snapslot_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.room_units ru WHERE ru.id = room_unit_id
    AND (public.is_partner_owner(ru.venue_id) OR public.is_snapslot_admin())));

DROP POLICY IF EXISTS "resource_availability_read_scope" ON public.resource_availability;
CREATE POLICY "resource_availability_read_scope"
  ON public.resource_availability FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.resources r JOIN public.partner_venues pv ON pv.id = r.venue_id
    WHERE r.id = resource_id AND r.is_active AND pv.status = 'approved')
    OR EXISTS (SELECT 1 FROM public.resources r WHERE r.id = resource_id
      AND (public.is_partner_owner(r.venue_id) OR public.is_assigned_staff(r.venue_id) OR public.is_snapslot_admin())));
DROP POLICY IF EXISTS "resource_availability_owner_manage" ON public.resource_availability;
CREATE POLICY "resource_availability_owner_manage"
  ON public.resource_availability FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.resources r WHERE r.id = resource_id
    AND (public.is_partner_owner(r.venue_id) OR public.is_snapslot_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.resources r WHERE r.id = resource_id
    AND (public.is_partner_owner(r.venue_id) OR public.is_snapslot_admin())));

DROP POLICY IF EXISTS "Strict BOLA protection on bookings" ON public.bookings;
CREATE POLICY "Strict BOLA protection on bookings"
  ON public.bookings FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_partner_owner(venue_id)
    OR public.is_assigned_staff(venue_id) OR public.is_snapslot_admin());
DROP POLICY IF EXISTS "Service-role and customer can insert booking" ON public.bookings;
CREATE POLICY "Only admins can directly insert bookings"
  ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (public.is_snapslot_admin());
DROP POLICY IF EXISTS "Only admins can directly update bookings" ON public.bookings;
CREATE POLICY "Only admins can directly update bookings"
  ON public.bookings FOR UPDATE TO authenticated
  USING (public.is_snapslot_admin())
  WITH CHECK (public.is_snapslot_admin());

DROP POLICY IF EXISTS "booking_holds_read_scope" ON public.booking_holds;
CREATE POLICY "booking_holds_read_scope"
  ON public.booking_holds FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.room_units ru WHERE ru.id = room_unit_id
      AND (public.is_partner_owner(ru.venue_id) OR public.is_assigned_staff(ru.venue_id) OR public.is_snapslot_admin())
  ));
DROP POLICY IF EXISTS "booking_resources_read_scope" ON public.booking_resources;
CREATE POLICY "booking_resources_read_scope"
  ON public.booking_resources FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (
    b.user_id = auth.uid() OR public.is_partner_owner(b.venue_id)
    OR public.is_assigned_staff(b.venue_id) OR public.is_snapslot_admin()
  )));
DROP POLICY IF EXISTS "booking_status_history_read_scope" ON public.booking_status_history;
CREATE POLICY "booking_status_history_read_scope"
  ON public.booking_status_history FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (
    b.user_id = auth.uid() OR public.is_partner_owner(b.venue_id)
    OR public.is_assigned_staff(b.venue_id) OR public.is_snapslot_admin()
  )));

DROP POLICY IF EXISTS "SecurePass token readable only by booking owner or duty staff" ON public.hotel_securepass_tokens;
DROP POLICY IF EXISTS "SecurePass token read scope" ON public.hotel_securepass_tokens;
CREATE POLICY "SecurePass token read scope"
  ON public.hotel_securepass_tokens FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.user_id = auth.uid())
    OR public.is_assigned_staff(venue_id)
    OR public.is_partner_owner(venue_id)
    OR public.is_snapslot_admin()
  );
DROP POLICY IF EXISTS "Hotel scan events visible to venue partner and admin only" ON public.hotel_scan_events;
CREATE POLICY "Hotel scan events visible only to assigned venue staff"
  ON public.hotel_scan_events FOR SELECT TO authenticated
  USING (public.is_assigned_staff(venue_id) OR public.is_partner_owner(venue_id) OR public.is_snapslot_admin());

DROP POLICY IF EXISTS "Payment webhook inbox accessible only by server admin" ON public.payment_webhook_inbox;
CREATE POLICY "Payment webhook inbox accessible only by service role"
  ON public.payment_webhook_inbox FOR ALL TO service_role USING (TRUE) WITH CHECK (TRUE);

-- Venue ownership/staff management is explicit and constrained to the same
-- tenant. Staff cannot grant their own access or modify assignments.
DROP POLICY IF EXISTS "partner_staff_read_scope" ON public.partner_staff;
CREATE POLICY "partner_staff_read_scope"
  ON public.partner_staff FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_partner_owner(venue_id) OR public.is_snapslot_admin());
DROP POLICY IF EXISTS "partner_staff_owner_manage" ON public.partner_staff;
CREATE POLICY "partner_staff_owner_manage"
  ON public.partner_staff FOR ALL TO authenticated
  USING (public.is_partner_owner(venue_id) OR public.is_snapslot_admin())
  WITH CHECK (public.is_partner_owner(venue_id) OR public.is_snapslot_admin());

-- Lock privileged legacy mutation functions to the trusted backend. PostgREST
-- These legacy functions are not yet wired to a trusted transaction handler.
-- Keep them unavailable even to service_role until payment, user binding, and
-- staff assignment checks are implemented inside the database transaction.
REVOKE ALL ON FUNCTION public.acquire_booking_hold(UUID, UUID, TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.confirm_booking_transaction(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.verify_and_redeem_securepass(TEXT, UUID, UUID) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.expire_stale_holds() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_user_access_venue(UUID, UUID, BOOLEAN) TO service_role;

-- Every privileged helper is callable only by the API server (or internally by
-- RLS policies). Do not expose these existence checks as public RPC endpoints.
REVOKE ALL ON FUNCTION public.can_user_access_venue(UUID, UUID, BOOLEAN) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_user_roles_for_api(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_partner_member(UUID, TEXT[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_partner_member(UUID, TEXT[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_user_access_venue(UUID, UUID, BOOLEAN) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_user_roles_for_api(UUID) TO service_role;
REVOKE ALL ON FUNCTION public.register_partner(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.assign_venue_staff(UUID, UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_venue_staff(UUID, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_partner_venue(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_partner(TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_venue_staff(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_venue_staff(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_partner_venue(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC) TO authenticated;

COMMENT ON TABLE public.partner_memberships IS 'Explicit partner membership and ownership. No ownership is inferred from a global role.';
COMMENT ON FUNCTION public.is_partner_owner(UUID) IS 'True only when the authenticated user has an explicit owner membership for the venue partner.';
