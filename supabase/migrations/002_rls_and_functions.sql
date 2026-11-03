-- SNAPSLOT MIGRATION 002: ROW LEVEL SECURITY & CORE FUNCTIONS

-- Enable RLS on core tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotels ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

-- 1. Profiles Policies
CREATE POLICY "Public profiles are readable by authenticated users" 
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" 
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- 2. Hotels Policies
CREATE POLICY "Approved hotels visible to public" 
  ON hotels FOR SELECT USING (status = 'approved' OR auth.uid() = host_id);

CREATE POLICY "Hosts can insert own hotels" 
  ON hotels FOR INSERT WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts can update own hotels" 
  ON hotels FOR UPDATE USING (auth.uid() = host_id);

-- 3. Rooms Policies
CREATE POLICY "Active rooms visible to public" 
  ON rooms FOR SELECT USING (true);

-- 4. Bookings Policies
CREATE POLICY "Users can view own bookings" 
  ON bookings FOR SELECT USING (
    auth.uid() = user_id OR 
    EXISTS (SELECT 1 FROM hotels WHERE hotels.id = bookings.hotel_id AND hotels.host_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM staff_members WHERE staff_members.hotel_id = bookings.hotel_id AND staff_members.user_id = auth.uid())
  );

-- DATABASE FUNCTION: Check Room Overlap Concurrency
CREATE OR REPLACE FUNCTION check_room_availability(
  p_room_id UUID,
  p_date DATE,
  p_start_time TIME,
  p_duration_hours INT
) RETURNS BOOLEAN AS $$
DECLARE
  v_total_inventory INT;
  v_occupied INT;
  v_end_time TIME;
BEGIN
  SELECT total_inventory INTO v_total_inventory FROM rooms WHERE id = p_room_id AND is_active = TRUE;
  IF v_total_inventory IS NULL THEN
    RETURN FALSE;
  END IF;

  v_end_time := p_start_time + (p_duration_hours || ' hours')::INTERVAL;

  -- Count overlapping confirmed bookings
  SELECT COUNT(*) INTO v_occupied
  FROM bookings
  WHERE room_id = p_room_id
    AND check_in_date = p_date
    AND status IN ('confirmed', 'checked_in')
    AND (
      (p_start_time < check_out_time) AND (v_end_time > check_in_time)
    );

  RETURN (v_occupied < v_total_inventory);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- DATABASE FUNCTION: Clean Expired Holds
CREATE OR REPLACE FUNCTION expire_stale_holds() RETURNS VOID AS $$
BEGIN
  DELETE FROM booking_holds WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
