import { Profile } from '@/types';

/** Build the app profile from a Supabase Auth user; only server-managed app_metadata grants roles. */
export function toProfile(user: any): Profile {
  const trustedRole = user.app_metadata?.snapslot_role;
  return {
    id: user.id,
    email: user.email || '',
    full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
    phone: user.phone || user.user_metadata?.phone || '',
    role: trustedRole === 'admin' ? 'admin'
      : trustedRole === 'partner_host' ? 'host'
      : trustedRole === 'partner_staff' ? 'staff'
      : 'customer',
    city: user.user_metadata?.city || 'Lucknow',
    wallet_balance: 0,
    created_at: user.created_at || new Date().toISOString()
  };
}
