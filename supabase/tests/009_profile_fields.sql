-- Run after `supabase db reset` with `supabase test db`.
-- Uses a synthetic Auth user and rolls back every change.
BEGIN;

INSERT INTO auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES (
  '14000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
  'profile-fields@snapslot.invalid', '', now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"username":"profilecheck_123","full_name":"Profile Test","phone":"9876543212"}'::jsonb,
  now(), now()
);

DO $$
BEGIN
  BEGIN
    INSERT INTO auth.users (
      id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      '14000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
      'profile-no-phone@snapslot.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"nophoneprofile","full_name":"No Phone"}'::jsonb,
      now(), now()
    );
    RAISE EXCEPTION 'signup without a required phone was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  IF (SELECT city FROM public.profiles WHERE id = '14000000-0000-4000-8000-000000000001') <> 'Lucknow' THEN
    RAISE EXCEPTION 'profile city default was not applied';
  END IF;

  UPDATE public.profiles
  SET city = 'Delhi', address = '12 Test Road', emergency_contact = 'Test Contact +919876543210'
  WHERE id = '14000000-0000-4000-8000-000000000001';

  IF (SELECT city FROM public.profiles WHERE id = '14000000-0000-4000-8000-000000000001') <> 'Delhi' THEN
    RAISE EXCEPTION 'profile city did not persist';
  END IF;

  UPDATE public.profiles SET address = NULL, emergency_contact = NULL
  WHERE id = '14000000-0000-4000-8000-000000000001';

  BEGIN
    UPDATE public.profiles SET phone = NULL WHERE id = '14000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'missing required phone was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE public.profiles SET city = ' ' WHERE id = '14000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'blank city was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE public.profiles SET address = repeat('x', 251) WHERE id = '14000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'overlong address was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE public.profiles SET emergency_contact = repeat('x', 121) WHERE id = '14000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'overlong emergency contact was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END $$;

ROLLBACK;
