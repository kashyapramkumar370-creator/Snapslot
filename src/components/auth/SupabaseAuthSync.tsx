import React, { useEffect } from 'react';
import { supabase, isLiveSupabase } from '@/lib/supabase';
import { useAppStore } from '@/services/store';
import { Profile } from '@/types';

function roleFromApi(value: unknown): Profile['role'] | null {
  return value === 'customer' || value === 'host' || value === 'staff' || value === 'admin'
    ? value
    : null;
}

export const SupabaseAuthSync: React.FC = () => {
  const setCurrentUser = useAppStore(state => state.setCurrentUser);

  useEffect(() => {
    if (!isLiveSupabase) return;

    let disposed = false;
    const applySession = (session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']) => {
      if (!session?.user) {
        setCurrentUser(null);
        return;
      }

      const user = session.user;
      const email = user.email || '';
      const existing = useAppStore.getState().currentUser;
      const profile: Profile = {
        id: user.id,
        email,
        username: user.user_metadata?.username || existing?.username,
        full_name: user.user_metadata?.full_name || email.split('@')[0] || 'SnapSlot User',
        phone: user.phone || user.user_metadata?.phone || '',
        // Privileged roles come only from the authenticated API, never user metadata or email text.
        role: existing?.id === user.id ? existing.role : 'customer',
        city: user.user_metadata?.city || existing?.city || 'Lucknow',
        wallet_balance: existing?.id === user.id ? existing.wallet_balance : 0,
        id_verified: existing?.id === user.id ? existing.id_verified : false,
        created_at: user.created_at || new Date().toISOString(),
      };

      setCurrentUser(profile);

      // Auth listeners run while Supabase holds its internal auth lock. Defer
      // follow-up requests so verification/session refresh cannot deadlock.
      window.setTimeout(() => {
        if (disposed) return;
        void supabase.from('profiles')
          .select('username, full_name, phone, city, address, emergency_contact, govt_id_type, avatar_url')
          .eq('id', user.id)
          .maybeSingle()
          .then(({ data, error }) => {
            if (error) return;
            if (!data || disposed) return;
            const current = useAppStore.getState().currentUser;
            if (current?.id !== user.id) return;
            useAppStore.getState().setCurrentUserProfileFromDatabase(user.id, {
              username: data.username ?? undefined,
              full_name: data.full_name ?? undefined,
              phone: data.phone ?? undefined,
              city: data.city ?? undefined,
              address: data.address,
              emergency_contact: data.emergency_contact,
              govt_id_type: data.govt_id_type,
              avatar_url: data.avatar_url,
            });
          }, () => {
            // Profiles may not have the username migration until it is deployed.
          });
        void fetch('/api/v1/auth/me', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }).then(async response => {
          if (!response.ok || disposed) return;
          const payload = await response.json();
          const trustedRole = roleFromApi(payload?.data?.user?.role);
          if (!trustedRole || disposed) return;
          const current = useAppStore.getState().currentUser;
          if (current?.id === user.id && current.role !== trustedRole) {
            setCurrentUser({ ...current, role: trustedRole });
          }
        }).catch(() => {
          // Auth remains valid; inaccessible role lookup keeps the safe customer role.
        });
      }, 0);
    };

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!disposed && session) applySession(session);
    }).catch(() => {
      // Auth state listener will retry when Supabase emits the next session event.
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        window.setTimeout(() => {
          if (!disposed) setCurrentUser(null);
        }, 0);
        return;
      }
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session) {
        window.setTimeout(() => {
          if (!disposed) applySession(session);
        }, 0);
      }
    });

    return () => {
      disposed = true;
      subscription.unsubscribe();
    };
  }, [setCurrentUser]);

  return null;
};
