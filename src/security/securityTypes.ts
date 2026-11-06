export type SecurityRole = 'manager' | 'security_guard';
export type Severity = 'low' | 'medium' | 'high';

export interface SecurityProfile {
  id: string;
  email: string | null;
  full_name: string;
  role: SecurityRole;
  hotel_id: string | null;
  is_active: boolean;
}

export interface SecurityLog {
  id: string;
  hotel_id: string;
  guard_id: string;
  action_performed: string;
  occurred_at: string;
  notes: string | null;
  severity: Severity;
}

export interface VisitorRecord {
  id: string;
  hotel_id: string;
  name: string;
  check_in_time: string;
  check_out_time: string | null;
  room_to_visit: string;
  verified_by_guard_id: string;
}
