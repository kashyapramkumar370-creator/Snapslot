-- Persist editable profile contact fields in the owner-scoped profiles row.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS emergency_contact TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS govt_id_type TEXT;

-- Recover contact numbers for legacy accounts where the old profile row was
-- nullable, then require a usable phone on all new/updated profile rows.
UPDATE public.profiles AS profile
SET phone = COALESCE(
  NULLIF(btrim(profile.phone), ''),
  NULLIF(btrim(auth_user.raw_user_meta_data ->> 'phone'), ''),
  NULLIF(btrim(app_user.phone), '')
)
FROM auth.users AS auth_user
LEFT JOIN public.users AS app_user ON app_user.id = auth_user.id
WHERE profile.id = auth_user.id
  AND (profile.phone IS NULL OR length(btrim(profile.phone)) = 0);

UPDATE public.profiles
SET city = 'Lucknow'
WHERE city IS NULL OR length(btrim(city)) = 0;

ALTER TABLE public.profiles ALTER COLUMN city SET DEFAULT 'Lucknow';
ALTER TABLE public.profiles ALTER COLUMN city SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_phone_required_format_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_phone_required_format_check
      CHECK (
        phone IS NOT NULL
        AND phone ~ '^\+?[0-9 ()-]+$'
        AND length(regexp_replace(phone, '[^0-9]', '', 'g')) BETWEEN 10 AND 15
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_city_length_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_city_length_check
      CHECK (length(btrim(city)) BETWEEN 2 AND 80);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_govt_id_type_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_govt_id_type_check
      CHECK (govt_id_type IS NULL OR govt_id_type IN ('aadhaar', 'passport', 'voter_id', 'driving_license'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_address_length_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_address_length_check
      CHECK (address IS NULL OR length(address) <= 250);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_emergency_contact_length_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_emergency_contact_length_check
      CHECK (emergency_contact IS NULL OR length(emergency_contact) <= 120);
  END IF;
END $$;

-- Migration 006 grants only explicitly safe, owner-RLS-protected profile fields.
GRANT UPDATE (city, address, emergency_contact, govt_id_type) ON public.profiles TO authenticated;
