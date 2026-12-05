-- Required, unique public usernames for customer and partner profiles.
-- The database owns uniqueness; client-side checks are only format feedback.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username TEXT;

-- Give existing users deterministic, valid handles. Alphabetically encoded
-- row numbers keep the generated suffix unique without exceeding the digit cap.
WITH numbered_profiles AS (
  SELECT
    id,
    COALESCE(NULLIF(regexp_replace(lower(split_part(COALESCE(email, ''), '@', 1)), '[^a-z]', '', 'g'), ''), 'member') AS name_prefix,
    translate(to_hex(row_number() OVER (ORDER BY created_at, id)), '0123456789abcdef', 'abcdefghijklmnop') AS suffix
  FROM public.profiles
  WHERE username IS NULL
), generated AS (
  SELECT
    id,
    left(name_prefix, greatest(1, 19 - char_length(suffix))) || '_' || suffix AS username
  FROM numbered_profiles
)
UPDATE public.profiles AS profile
SET username = generated.username
FROM generated
WHERE profile.id = generated.id;

ALTER TABLE public.profiles ALTER COLUMN username SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_username_format_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_username_format_check CHECK (
        username = lower(username)
        AND username ~ '^[a-z][a-z0-9_]{2,19}$'
        AND username !~ '__'
        AND username !~ '_$'
        AND length(regexp_replace(username, '[^0-9]', '', 'g')) <= 4
        AND username NOT IN ('admin', 'administrator', 'help', 'official', 'root', 'security', 'snapslot', 'support', 'system')
      );
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique_idx
  ON public.profiles (lower(username));

GRANT UPDATE (username) ON public.profiles TO authenticated;

-- Enforce the same username policy for every auth signup path, including direct
-- Supabase Auth API calls that bypass the application forms.
CREATE OR REPLACE FUNCTION public.sync_auth_user_to_snapslot()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_username TEXT;
  v_full_name TEXT;
  v_phone TEXT;
BEGIN
  v_username := lower(btrim(COALESCE(NEW.raw_user_meta_data ->> 'username', '')));
  v_full_name := NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), '');
  v_phone := NULLIF(btrim(NEW.phone), '');

  -- Profile edits are authoritative. Auth may update auth.users later with
  -- unchanged user_metadata, so only copy fields that actually changed there.
  IF TG_OP = 'UPDATE' THEN
    SELECT username, full_name
    INTO v_username, v_full_name
    FROM public.profiles
    WHERE id = NEW.id;

    IF NEW.raw_user_meta_data ->> 'username' IS DISTINCT FROM OLD.raw_user_meta_data ->> 'username'
       AND NULLIF(btrim(NEW.raw_user_meta_data ->> 'username'), '') IS NOT NULL THEN
      v_username := lower(btrim(NEW.raw_user_meta_data ->> 'username'));
    END IF;
    IF NEW.raw_user_meta_data ->> 'full_name' IS DISTINCT FROM OLD.raw_user_meta_data ->> 'full_name'
       AND NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), '') IS NOT NULL THEN
      v_full_name := btrim(NEW.raw_user_meta_data ->> 'full_name');
      IF length(v_full_name) NOT BETWEEN 2 AND 100 THEN
        RAISE EXCEPTION 'A valid full name is required.' USING ERRCODE = '23514';
      END IF;
    END IF;

    -- Preserve a user-edited profile phone when stale Auth phone/metadata is
    -- replayed during sign-in. Accept only an actual phone change from Auth.
    IF NEW.phone IS NOT DISTINCT FROM OLD.phone THEN
      v_phone := NULL;
    END IF;
    IF v_phone IS NULL
       AND NEW.raw_user_meta_data ->> 'phone' IS DISTINCT FROM OLD.raw_user_meta_data ->> 'phone' THEN
      v_phone := NULLIF(btrim(NEW.raw_user_meta_data ->> 'phone'), '');
    END IF;
  ELSE
    v_phone := COALESCE(v_phone, NULLIF(btrim(NEW.raw_user_meta_data ->> 'phone'), ''));
    IF v_full_name IS NULL OR length(v_full_name) NOT BETWEEN 2 AND 100 THEN
      RAISE EXCEPTION 'A valid full name is required.' USING ERRCODE = '23514';
    END IF;
    IF v_phone IS NULL
      OR v_phone !~ '^\+?[0-9 ()-]+$'
      OR length(regexp_replace(v_phone, '[^0-9]', '', 'g')) NOT BETWEEN 10 AND 15 THEN
      RAISE EXCEPTION 'A valid phone number is required.' USING ERRCODE = '23514';
    END IF;
  END IF;

  -- Existing profile values may be absent only for a broken legacy row. New
  -- auth users must provide a real name rather than falling back to their email.
  IF v_full_name IS NULL AND TG_OP = 'UPDATE' THEN
    SELECT full_name INTO v_full_name FROM public.profiles WHERE id = NEW.id;
  END IF;

  IF v_username IS NULL
    OR v_username = ''
    OR v_username !~ '^[a-z][a-z0-9_]{2,19}$'
    OR v_username ~ '__'
    OR v_username ~ '_$'
    OR length(regexp_replace(v_username, '[^0-9]', '', 'g')) > 4
    OR v_username IN ('admin', 'administrator', 'help', 'official', 'root', 'security', 'snapslot', 'support', 'system')
  THEN
    RAISE EXCEPTION 'A valid username is required.' USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    UPDATE public.users AS app_user
    SET email = COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'),
        phone = COALESCE(v_phone, app_user.phone),
        updated_at = now()
    WHERE app_user.id = NEW.id;

    IF NOT FOUND THEN
      INSERT INTO public.users (id, email, phone)
      VALUES (
        NEW.id,
        COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'),
        v_phone
      );
    END IF;

    UPDATE public.profiles AS profile
    SET email = COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'),
        phone = COALESCE(v_phone, profile.phone),
        full_name = COALESCE(v_full_name, profile.full_name),
        username = v_username,
        updated_at = now()
    WHERE profile.id = NEW.id;

    IF NOT FOUND THEN
      INSERT INTO public.profiles (id, email, full_name, phone, username)
      VALUES (
        NEW.id,
        COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'),
        v_full_name,
        v_phone,
        v_username
      );
    END IF;
  ELSE
    INSERT INTO public.users (id, email, phone)
    VALUES (
      NEW.id,
      COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'),
      v_phone
    );

    INSERT INTO public.profiles (id, email, full_name, phone, username)
    VALUES (
      NEW.id,
      COALESCE(NEW.email, NEW.phone || '@phone.invalid', NEW.id::TEXT || '@invalid.local'),
      v_full_name,
      v_phone,
      v_username
    );
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

COMMENT ON COLUMN public.profiles.username IS
  'Required, lowercase public handle. Unique across profiles; max 20 characters and four digits.';
