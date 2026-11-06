import React, { createContext, useContext } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

type SecurityClient = SupabaseClient<any, any, any, any, any>;
const SecuritySupabaseContext = createContext<SecurityClient | null>(null);

export const SecuritySupabaseProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  return <SecuritySupabaseContext.Provider value={supabase}>{children}</SecuritySupabaseContext.Provider>;
};

export function useSecuritySupabase(): SecurityClient {
  const client = useContext(SecuritySupabaseContext);
  if (!client) throw new Error('SecuritySupabaseProvider is missing');
  return client;
}
