import { supabase, isLiveSupabase } from '@/lib/supabase';

export type CloudAppState = Record<string, unknown>;
const saveQueues = new Map<string, Promise<void>>();

export async function loadCloudState(userId: string): Promise<CloudAppState | null> {
  if (!isLiveSupabase) return null;
  const { data, error } = await supabase
    .from('user_app_state')
    .select('payload')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.warn('Could not load cloud app state:', error.message);
    return null;
  }
  return data?.payload && typeof data.payload === 'object' ? data.payload as CloudAppState : null;
}

export function saveCloudState(userId: string, payload: CloudAppState): Promise<void> {
  if (!isLiveSupabase) return Promise.resolve();
  const previous = saveQueues.get(userId) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    // Prevent local/demo identities from being written under another signed-in account.
    if (!session || session.user.id !== userId) return;
    const { error } = await supabase.from('user_app_state').upsert({
      user_id: userId,
      payload,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    if (error) console.warn('Could not save cloud app state:', error.message);
  });
  saveQueues.set(userId, current);
  return current;
}

export function watchCloudState(userId: string, onChange: (payload: CloudAppState) => void): () => void {
  if (!isLiveSupabase) return () => undefined;
  const channel = supabase.channel(`user-app-state:${userId}`)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'user_app_state', filter: `user_id=eq.${userId}`
    }, (change) => {
      const payload = (change.new as { payload?: unknown } | null)?.payload;
      if (payload && typeof payload === 'object') onChange(payload as CloudAppState);
    })
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}
