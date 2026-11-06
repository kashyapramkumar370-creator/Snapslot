-- Run after `supabase db reset` with `supabase test db`.
-- All fixture writes are inside this transaction and are rolled back.
BEGIN;

INSERT INTO public.users (id, email) VALUES
  ('10000000-0000-4000-8000-000000000001', 'test-owner-a@snapslot.invalid'),
  ('10000000-0000-4000-8000-000000000002', 'test-owner-b@snapslot.invalid'),
  ('10000000-0000-4000-8000-000000000003', 'test-staff-a@snapslot.invalid'),
  ('10000000-0000-4000-8000-000000000004', 'test-host-without-membership@snapslot.invalid')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role) VALUES
  ('10000000-0000-4000-8000-000000000001', 'partner_host'),
  ('10000000-0000-4000-8000-000000000002', 'partner_host'),
  ('10000000-0000-4000-8000-000000000003', 'partner_staff'),
  ('10000000-0000-4000-8000-000000000004', 'partner_host')
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.partners (id, legal_business_name, brand_trade_name) VALUES
  ('20000000-0000-4000-8000-000000000001', 'Test Partner A', 'Partner A'),
  ('20000000-0000-4000-8000-000000000002', 'Test Partner B', 'Partner B');
INSERT INTO public.partner_memberships (partner_id, user_id, role) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'owner'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'owner');
INSERT INTO public.partner_venues (id, partner_id, venue_type, name, description, address_line1, area, pincode, status) VALUES
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'hotel', 'Private Venue A', 'Synthetic test listing with sufficient description.', '1 Test Road', 'Test Area', '123456', 'pending_approval'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'hotel', 'Private Venue B', 'Synthetic test listing with sufficient description.', '2 Test Road', 'Test Area', '123456', 'pending_approval');
INSERT INTO public.partner_staff (venue_id, user_id, staff_role) VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', 'front_desk');
INSERT INTO public.resources (
  id, venue_id, resource_type_id, name, rate_2_hours_paise, rate_4_hours_paise,
  rate_6_hours_paise, rate_12_hours_paise
) VALUES
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'hotel_room', 'Private Resource A', 10000, 18000, 25000, 40000),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 'hotel_room', 'Private Resource B', 10000, 18000, 25000, 40000);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', TRUE);
DO $$
BEGIN
  IF NOT public.is_partner_owner('30000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'owner cannot access own venue';
  END IF;
  IF public.is_partner_owner('30000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'owner A gained access to partner B venue';
  END IF;
  IF (SELECT count(*) FROM public.partner_venues WHERE id = '30000000-0000-4000-8000-000000000002') <> 0 THEN
    RAISE EXCEPTION 'owner A can read partner B venue';
  END IF;
  IF (SELECT count(*) FROM public.resources WHERE id = '40000000-0000-4000-8000-000000000002') <> 0 THEN
    RAISE EXCEPTION 'owner A can read partner B resource';
  END IF;
  IF has_function_privilege(current_user, 'public.acquire_booking_hold(uuid,uuid,timestamptz,timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated user can execute privileged hold function';
  END IF;
  IF has_function_privilege('service_role', 'public.confirm_booking_transaction(uuid,text,text,text,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'unverified legacy booking confirmation is still executable by the API service role';
  END IF;
  IF has_function_privilege('service_role', 'public.verify_and_redeem_securepass(text,uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'unverified legacy SecurePass function is still executable by the API service role';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', TRUE);
DO $$
BEGIN
  IF NOT public.is_assigned_staff('30000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'assigned staff cannot access assigned venue';
  END IF;
  IF public.is_assigned_staff('30000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'staff gained access to unassigned venue';
  END IF;
  IF (SELECT count(*) FROM public.partner_venues WHERE id = '30000000-0000-4000-8000-000000000002') <> 0 THEN
    RAISE EXCEPTION 'staff can read another venue';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', TRUE);
DO $$
BEGIN
  IF public.is_partner_owner('30000000-0000-4000-8000-000000000001') THEN
    RAISE EXCEPTION 'global partner_host role incorrectly grants venue ownership';
  END IF;
END $$;

RESET ROLE;
ROLLBACK;
