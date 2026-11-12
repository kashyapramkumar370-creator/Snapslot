import React, { useEffect } from 'react';
import { supabase, isLiveSupabase } from '@/lib/supabase';
import { useAppStore } from '@/services/store';

export const SupabaseAuthSync: React.FC = () => {
  const { setCurrentUser, currentUser } = useAppStore();

  useEffect(() => {
    if (!isLiveSupabase) return;

    // 1. Check existing session on initial load
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user && (!currentUser || currentUser.id !== session.user.id)) {
        const u = session.user;
        const email = u.email || '';
        const fullName = u.user_metadata?.full_name || email.split('@')[0];
        const role = u.user_metadata?.role || (email.toLowerCase().includes('admin') ? 'admin' : 'customer');
        setCurrentUser({
          id: u.id,
          email,
          full_name: fullName,
          phone: u.phone || u.user_metadata?.phone || '+91 98765 00000',
          role: role as any,
          city: u.user_metadata?.city || 'Lucknow',
          wallet_balance: 0,
          id_verified: false,
          created_at: u.created_at || new Date().toISOString()
        });
      }
    });

    // 2. Listen to real-time auth changes (Magic Link clicked, OTP verified, token refreshed)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session?.user) {
        const u = session.user;
        const email = u.email || '';
        const fullName = u.user_metadata?.full_name || email.split('@')[0];
        const role = u.user_metadata?.role || (email.toLowerCase().includes('admin') ? 'admin' : 'customer');
        setCurrentUser({
          id: u.id,
          email,
          full_name: fullName,
          phone: u.phone || u.user_metadata?.phone || '+91 98765 00000',
          role: role as any,
          city: u.user_metadata?.city || 'Lucknow',
          wallet_balance: 0,
          id_verified: false,
          created_at: u.created_at || new Date().toISOString()
        });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return null;
};
