-- Hotel security records share the existing Supabase Auth identities and
-- sessions; security data stays isolated from the booking schema.
CREATE SCHEMA IF NOT EXISTS hotel_security;
REVOKE ALL ON SCHEMA hotel_security FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA hotel_security TO authenticated, service_role;

CREATE TABLE hotel_security.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'security_guard' CHECK (role IN ('manager', 'security_guard')),
  hotel_id UUID REFERENCES public.hotels(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT manager_must_have_hotel CHECK (role <> 'manager' OR hotel_id IS NOT NULL)
);

CREATE TABLE hotel_security.security_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id UUID NOT NULL REFERENCES public.hotels(id) ON DELETE RESTRICT,
  guard_id UUID NOT NULL DEFAULT auth.uid(),
  action_performed TEXT NOT NULL CHECK (length(trim(action_performed)) BETWEEN 1 AND 160),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT CHECK (notes IS NULL OR length(notes) <= 2000),
  severity TEXT NOT NULL DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high'))
);

CREATE TABLE hotel_security.visitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id UUID NOT NULL REFERENCES public.hotels(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  check_in_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  check_out_time TIMESTAMPTZ,
  room_to_visit TEXT NOT NULL CHECK (length(trim(room_to_visit)) BETWEEN 1 AND 80),
  verified_by_guard_id UUID NOT NULL DEFAULT auth.uid(),
  CONSTRAINT visitor_checkout_after_checkin CHECK (check_out_time IS NULL OR check_out_time >= check_in_time)
);

CREATE INDEX security_logs_hotel_time_idx ON hotel_security.security_logs (hotel_id, occurred_at DESC);
CREATE INDEX security_logs_guard_time_idx ON hotel_security.security_logs (guard_id, occurred_at DESC);
CREATE INDEX visitors_hotel_checkin_idx ON hotel_security.visitors (hotel_id, check_in_time DESC);
CREATE INDEX visitors_guard_checkin_idx ON hotel_security.visitors (verified_by_guard_id, check_in_time DESC);
CREATE INDEX security_profiles_hotel_role_idx ON hotel_security.profiles (hotel_id, role) WHERE is_active;

CREATE OR REPLACE FUNCTION hotel_security.current_user_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = hotel_security, pg_temp
AS $$ SELECT auth.uid() $$;

CREATE OR REPLACE FUNCTION hotel_security.is_manager_for(p_hotel_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = hotel_security, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM hotel_security.profiles p
    WHERE p.id = auth.uid() AND p.hotel_id = p_hotel_id
      AND p.role = 'manager' AND p.is_active
  )
$$;

CREATE OR REPLACE FUNCTION hotel_security.is_assigned_guard_for(p_hotel_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = hotel_security, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM hotel_security.profiles p
    WHERE p.id = auth.uid() AND p.hotel_id = p_hotel_id
      AND p.role = 'security_guard' AND p.is_active
  )
$$;

CREATE OR REPLACE FUNCTION hotel_security.assign_guard(p_guard_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER
SET search_path = hotel_security, pg_temp
AS $$
DECLARE manager_hotel UUID;
BEGIN
  SELECT p.hotel_id INTO manager_hotel
  FROM hotel_security.profiles p
  WHERE p.id = auth.uid() AND p.role = 'manager' AND p.is_active;
  IF manager_hotel IS NULL THEN
    RAISE EXCEPTION 'active hotel manager required' USING ERRCODE = '42501';
  END IF;
  UPDATE hotel_security.profiles
  SET hotel_id = manager_hotel, updated_at = now()
  WHERE id = p_guard_id AND role = 'security_guard' AND hotel_id IS NULL AND is_active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'guard not found, inactive, or already assigned' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION hotel_security.prevent_log_mutation()
RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = hotel_security, pg_temp
AS $$ BEGIN RAISE EXCEPTION 'security logs are append-only'; END $$;

CREATE OR REPLACE FUNCTION hotel_security.prevent_visitor_checkout_rewrite()
RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = hotel_security, pg_temp
AS $$
BEGIN
  IF OLD.check_out_time IS NOT NULL AND NEW.check_out_time IS DISTINCT FROM OLD.check_out_time THEN
    RAISE EXCEPTION 'visitor checkout is immutable once recorded';
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.hotel_id IS DISTINCT FROM OLD.hotel_id
    OR NEW.name IS DISTINCT FROM OLD.name OR NEW.check_in_time IS DISTINCT FROM OLD.check_in_time
    OR NEW.room_to_visit IS DISTINCT FROM OLD.room_to_visit
    OR NEW.verified_by_guard_id IS DISTINCT FROM OLD.verified_by_guard_id THEN
    RAISE EXCEPTION 'visitor identity and check-in fields are immutable';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION hotel_security.audit_visitor_event()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = hotel_security, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO hotel_security.security_logs (hotel_id, guard_id, action_performed, notes, severity)
    VALUES (NEW.hotel_id, NEW.verified_by_guard_id, 'Visitor checked in',
      'Visitor record ' || NEW.id::text || ' created for room ' || NEW.room_to_visit, 'low');
  ELSIF TG_OP = 'UPDATE' AND OLD.check_out_time IS NULL AND NEW.check_out_time IS NOT NULL THEN
    INSERT INTO hotel_security.security_logs (hotel_id, guard_id, action_performed, notes, severity)
    VALUES (NEW.hotel_id, NEW.verified_by_guard_id, 'Visitor checked out',
      'Visitor record ' || NEW.id::text || ' checked out', 'low');
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER security_logs_append_only
BEFORE UPDATE OR DELETE ON hotel_security.security_logs
FOR EACH ROW EXECUTE FUNCTION hotel_security.prevent_log_mutation();
CREATE TRIGGER visitors_checkout_immutable
BEFORE UPDATE ON hotel_security.visitors
FOR EACH ROW EXECUTE FUNCTION hotel_security.prevent_visitor_checkout_rewrite();
CREATE TRIGGER visitor_events_audit
AFTER INSERT OR UPDATE OF check_out_time ON hotel_security.visitors
FOR EACH ROW EXECUTE FUNCTION hotel_security.audit_visitor_event();

ALTER TABLE hotel_security.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotel_security.security_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotel_security.visitors ENABLE ROW LEVEL SECURITY;

CREATE POLICY security_profile_read_self_or_manager
ON hotel_security.profiles FOR SELECT TO authenticated
USING (id = auth.uid() OR hotel_security.is_manager_for(hotel_id));
CREATE POLICY security_profile_insert_self_as_guard
ON hotel_security.profiles FOR INSERT TO authenticated
WITH CHECK (id = auth.uid() AND role = 'security_guard' AND hotel_id IS NULL);
CREATE POLICY security_profile_update_self
ON hotel_security.profiles FOR UPDATE TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY security_logs_read_hotel
ON hotel_security.security_logs FOR SELECT TO authenticated
USING (hotel_security.is_manager_for(hotel_id));
CREATE POLICY security_logs_insert_assigned_guard
ON hotel_security.security_logs FOR INSERT TO authenticated
WITH CHECK (guard_id = auth.uid() AND hotel_security.is_assigned_guard_for(hotel_id));

CREATE POLICY security_visitors_read_hotel
ON hotel_security.visitors FOR SELECT TO authenticated
USING (hotel_security.is_manager_for(hotel_id));
CREATE POLICY security_visitors_insert_assigned_guard
ON hotel_security.visitors FOR INSERT TO authenticated
WITH CHECK (verified_by_guard_id = auth.uid() AND hotel_security.is_assigned_guard_for(hotel_id));
CREATE POLICY security_visitors_checkout_manager
ON hotel_security.visitors FOR UPDATE TO authenticated
USING (hotel_security.is_manager_for(hotel_id) AND check_out_time IS NULL)
WITH CHECK (hotel_security.is_manager_for(hotel_id) AND check_out_time IS NOT NULL);

REVOKE ALL ON ALL TABLES IN SCHEMA hotel_security FROM PUBLIC, anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA hotel_security FROM PUBLIC, anon;
GRANT SELECT ON hotel_security.profiles, hotel_security.security_logs, hotel_security.visitors TO authenticated;
GRANT INSERT (id, email, full_name) ON hotel_security.profiles TO authenticated;
GRANT UPDATE (id, email, full_name, updated_at) ON hotel_security.profiles TO authenticated;
GRANT INSERT (hotel_id, action_performed, notes, severity) ON hotel_security.security_logs TO authenticated;
GRANT INSERT (hotel_id, name, room_to_visit) ON hotel_security.visitors TO authenticated;
GRANT UPDATE (check_out_time) ON hotel_security.visitors TO authenticated;
GRANT EXECUTE ON FUNCTION hotel_security.current_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION hotel_security.is_manager_for(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION hotel_security.is_assigned_guard_for(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION hotel_security.assign_guard(UUID) TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA hotel_security TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA hotel_security TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA hotel_security TO service_role;

-- Expose hotel_security in Supabase Dashboard > API > Exposed schemas before
-- using the module. The same Supabase Auth JWT is used by its RLS policies.
