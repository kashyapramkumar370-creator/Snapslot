-- Run after `supabase db reset` with `supabase test db`.
-- All auth/profile fixtures are synthetic and rolled back.
BEGIN;

INSERT INTO auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES
  ('12000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'username-a@snapslot.invalid', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"username":"traveler_2026","full_name":"Test A","phone":"9876543210"}'::jsonb, now(), now()),
  ('12000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'username-b@snapslot.invalid', '', now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"username":"traveler_2027","full_name":"Test B","phone":"9876543211"}'::jsonb, now(), now());

DO $$
BEGIN
  BEGIN
    INSERT INTO auth.users (
      id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      '12000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
      'username-missing@snapslot.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
    );
    RAISE EXCEPTION 'signup without a username was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO auth.users (
      id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      '12000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated',
      'name-missing@snapslot.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"validnamecheck","phone":"9876543213"}'::jsonb,
      now(), now()
    );
    RAISE EXCEPTION 'signup without a full name was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO auth.users (
      id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      '12000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated',
      'phone-missing@snapslot.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"validphonecheck","full_name":"Phone Required"}'::jsonb,
      now(), now()
    );
    RAISE EXCEPTION 'signup without a phone was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  IF (SELECT username FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> 'traveler_2026' THEN
    RAISE EXCEPTION 'signup trigger did not persist the selected username';
  END IF;

  -- Profile changes must survive subsequent Auth updates that carry stale
  -- signup metadata, and a metadata clear must not erase required fields.
  UPDATE public.profiles
  SET username = 'editedtraveler', full_name = 'Saved Profile Name', phone = '9876543999'
  WHERE id = '12000000-0000-4000-8000-000000000001';

  UPDATE auth.users
  SET raw_user_meta_data = '{"username":"traveler_2026","full_name":"Test A","phone":"9876543210","theme":"dark"}'::jsonb,
      last_sign_in_at = now()
  WHERE id = '12000000-0000-4000-8000-000000000001';

  IF (SELECT username FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> 'editedtraveler' THEN
    RAISE EXCEPTION 'auth update overwrote the profile username with stale signup metadata';
  END IF;
  IF (SELECT full_name FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> 'Saved Profile Name' THEN
    RAISE EXCEPTION 'auth update overwrote the profile name with stale signup metadata';
  END IF;
  IF (SELECT phone FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> '9876543999' THEN
    RAISE EXCEPTION 'auth update overwrote the profile phone with stale signup metadata';
  END IF;

  UPDATE auth.users
  SET raw_user_meta_data = '{}'::jsonb, last_sign_in_at = now()
  WHERE id = '12000000-0000-4000-8000-000000000001';

  IF (SELECT username FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> 'editedtraveler'
     OR (SELECT full_name FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> 'Saved Profile Name'
     OR (SELECT phone FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> '9876543999' THEN
    RAISE EXCEPTION 'clearing Auth metadata erased required profile fields';
  END IF;

  UPDATE auth.users
  SET raw_user_meta_data = '{"username":"authupdated_88","full_name":"Auth Updated Name","phone":"9876543219"}'::jsonb,
      last_sign_in_at = now()
  WHERE id = '12000000-0000-4000-8000-000000000001';

  IF (SELECT username FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> 'authupdated_88'
     OR (SELECT full_name FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> 'Auth Updated Name'
     OR (SELECT phone FROM public.profiles WHERE id = '12000000-0000-4000-8000-000000000001') <> '9876543219' THEN
    RAISE EXCEPTION 'changed Auth metadata did not synchronize to the profile';
  END IF;

  UPDATE public.profiles SET username = 'traveler1234' WHERE id = '12000000-0000-4000-8000-000000000001';

  BEGIN
    UPDATE public.profiles SET username = 'traveler1234' WHERE id = '12000000-0000-4000-8000-000000000002';
    RAISE EXCEPTION 'duplicate username was accepted';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE public.profiles SET username = 'traveler12345' WHERE id = '12000000-0000-4000-8000-000000000002';
    RAISE EXCEPTION 'username with more than four digits was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE public.profiles SET username = '12traveler' WHERE id = '12000000-0000-4000-8000-000000000002';
    RAISE EXCEPTION 'username not starting with a letter was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END $$;

ROLLBACK;
