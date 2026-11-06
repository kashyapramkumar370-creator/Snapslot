-- Run after the migrations in a disposable Supabase/PostgreSQL test database.
-- Verifies the database constraints that underpin overlap and webhook dedupe.
BEGIN;

INSERT INTO public.users (id, email)
VALUES ('11000000-0000-4000-8000-000000000001', 'constraint-test@snapslot.invalid');
INSERT INTO public.partners (id, legal_business_name, brand_trade_name)
VALUES ('21000000-0000-4000-8000-000000000001', 'Constraint Test Partner', 'Constraint Test');
INSERT INTO public.partner_venues (id, partner_id, venue_type, name, description, address_line1, area, pincode, status)
VALUES ('31000000-0000-4000-8000-000000000001', '21000000-0000-4000-8000-000000000001', 'hotel', 'Constraint Test Venue',
  'Synthetic fixture used for database constraint checks.', '1 Test Road', 'Test Area', '123456', 'approved');
INSERT INTO public.resources (id, venue_id, resource_type_id, name, rate_2_hours_paise, rate_4_hours_paise,
  rate_6_hours_paise, rate_12_hours_paise)
VALUES ('41000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'hotel_room',
  'Constraint Test Room', 10000, 18000, 25000, 40000);
INSERT INTO public.room_units (id, resource_id, venue_id, unit_number)
VALUES ('51000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001',
  '31000000-0000-4000-8000-000000000001', 'TEST-1');
INSERT INTO public.bookings (id, booking_code, user_id, venue_id, resource_id, booking_type, booking_interval,
  duration_hours, status, base_price_paise, taxes_paise, total_amount_paise, checkin_pin, guest_full_name, guest_phone)
VALUES ('61000000-0000-4000-8000-000000000001', 'SS-CONSTRAINT-1', '11000000-0000-4000-8000-000000000001',
  '31000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', 'hotel',
  tstzrange('2026-12-20 10:00:00+00', '2026-12-20 14:00:00+00', '[)'), 4, 'confirmed', 10000, 1200, 16100,
  '123456', 'Constraint Guest', '+910000000001');
INSERT INTO public.booking_resources (booking_id, room_unit_id, reservation_interval, status)
VALUES ('61000000-0000-4000-8000-000000000001', '51000000-0000-4000-8000-000000000001',
  tstzrange('2026-12-20 10:00:00+00', '2026-12-20 14:00:00+00', '[)'), 'confirmed');

DO $$
BEGIN
  BEGIN
    INSERT INTO public.booking_resources (booking_id, room_unit_id, reservation_interval, status)
    VALUES ('61000000-0000-4000-8000-000000000001', '51000000-0000-4000-8000-000000000001',
      tstzrange('2026-12-20 13:00:00+00', '2026-12-20 15:00:00+00', '[)'), 'confirmed');
    RAISE EXCEPTION 'overlapping active reservation was accepted';
  EXCEPTION WHEN exclusion_violation THEN
    NULL;
  END;
END $$;

INSERT INTO public.payments (booking_id, gateway_name, gateway_order_id, amount_paise, idempotency_key, status)
VALUES ('61000000-0000-4000-8000-000000000001', 'mock_gateway', 'order-constraint-test', 16100,
  'idempotency-constraint-test', 'failed');
INSERT INTO public.payments (booking_id, gateway_name, gateway_order_id, amount_paise, idempotency_key, status)
VALUES ('61000000-0000-4000-8000-000000000001', 'mock_gateway', 'order-refund-test', 16100,
  'idempotency-refund-test', 'captured');
INSERT INTO public.refunds (booking_id, payment_id, refund_amount_paise, policy_tier, status)
SELECT booking_id, id, 16100, 'full_refund', 'pending'
FROM public.payments WHERE idempotency_key = 'idempotency-refund-test';
UPDATE public.refunds SET status = 'processed', processed_at = now(), gateway_refund_id = 'refund-constraint-test'
WHERE payment_id = (SELECT id FROM public.payments WHERE idempotency_key = 'idempotency-refund-test');
INSERT INTO public.payment_webhook_inbox (gateway_event_id, event_type, payload)
VALUES ('event-constraint-test', 'payment.failed', '{"synthetic":true}'::jsonb)
ON CONFLICT (gateway_event_id) DO NOTHING;
INSERT INTO public.payment_webhook_inbox (gateway_event_id, event_type, payload)
VALUES ('event-constraint-test', 'payment.failed', '{"synthetic":true}'::jsonb)
ON CONFLICT (gateway_event_id) DO NOTHING;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.payment_webhook_inbox WHERE gateway_event_id = 'event-constraint-test') <> 1 THEN
    RAISE EXCEPTION 'duplicate webhook event was stored more than once';
  END IF;
  IF (SELECT count(*) FROM public.payments WHERE idempotency_key = 'idempotency-constraint-test') <> 1 THEN
    RAISE EXCEPTION 'payment idempotency key did not remain unique';
  END IF;
  IF (SELECT status FROM public.payments WHERE idempotency_key = 'idempotency-constraint-test') <> 'failed' THEN
    RAISE EXCEPTION 'failed payment status was not persisted';
  END IF;
  IF (SELECT count(*) FROM public.refunds WHERE gateway_refund_id = 'refund-constraint-test' AND status = 'processed') <> 1 THEN
    RAISE EXCEPTION 'processed refund status was not persisted';
  END IF;
END $$;

ROLLBACK;
