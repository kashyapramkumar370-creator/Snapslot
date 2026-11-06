import type { SupabaseClient } from '@supabase/supabase-js';
import { SecurityLog, SecurityProfile, Severity, VisitorRecord } from './securityTypes';

type SupabaseIdentity = {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string | null };
};
type SecurityClient = SupabaseClient<any, any, any, any, any>;

export async function syncSecurityProfile(client: SecurityClient, user: SupabaseIdentity): Promise<SecurityProfile> {
  const { data, error } = await client.schema('hotel_security').from('profiles').upsert({
    id: user.id,
    email: user.email ?? null,
    full_name: user.user_metadata?.full_name ?? '',
  }, { onConflict: 'id' }).select('id,email,full_name,role,hotel_id,is_active').single();
  if (error) throw error;
  return data as SecurityProfile;
}

export async function fetchRecentSecurityLogs(client: SecurityClient, limit = 50): Promise<SecurityLog[]> {
  const { data, error } = await client.schema('hotel_security').from('security_logs').select('*')
    .order('occurred_at', { ascending: false }).limit(Math.min(Math.max(limit, 1), 100));
  if (error) throw error;
  return (data ?? []) as SecurityLog[];
}

export async function fetchRecentVisitors(client: SecurityClient, limit = 50): Promise<VisitorRecord[]> {
  const { data, error } = await client.schema('hotel_security').from('visitors').select('*')
    .order('check_in_time', { ascending: false }).limit(Math.min(Math.max(limit, 1), 100));
  if (error) throw error;
  return (data ?? []) as VisitorRecord[];
}

export async function insertVisitorRecord(
  client: SecurityClient,
  visitor: Pick<VisitorRecord, 'hotel_id' | 'name' | 'room_to_visit'>,
): Promise<void> {
  const { error } = await client.schema('hotel_security').from('visitors').insert(visitor);
  if (error) throw error;
}

export async function insertSecurityLog(
  client: SecurityClient,
  log: { hotel_id: string; action_performed: string; notes?: string; severity: Severity },
): Promise<void> {
  const { error } = await client.schema('hotel_security').from('security_logs').insert(log);
  if (error) throw error;
}

export async function recordVisitorCheckout(client: SecurityClient, visitorId: string): Promise<void> {
  const { error } = await client.schema('hotel_security').from('visitors').update({ check_out_time: new Date().toISOString() })
    .eq('id', visitorId).is('check_out_time', null).select('id').single();
  if (error) throw error;
}

export async function assignSecurityGuard(client: SecurityClient, guardUserId: string): Promise<void> {
  const { error } = await client.schema('hotel_security').rpc('assign_guard', { p_guard_id: guardUserId });
  if (error) throw error;
}
