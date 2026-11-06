import React, { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/services/store';
import { toProfile } from '@/services/authProfiles';

export const SupabaseSessionSync: React.FC = () => {
  const setCurrentUser = useAppStore(state => state.setCurrentUser);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer DB work until after the auth callback releases its internal lock.
      window.setTimeout(() => {
        if (!session && useAppStore.getState().currentUser?.is_demo) return;
        setCurrentUser(session?.user ? toProfile(session.user) : null);
      }, 0);
    });
    return () => subscription.unsubscribe();
  }, [setCurrentUser]);

  return null;
};
