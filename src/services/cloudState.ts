export type CloudAppState = Record<string, unknown>;
const saveQueues = new Map<string, Promise<void>>();

const API_BASE = typeof window !== 'undefined'
  ? (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
  : '';

/** Wait for this account's queued state writes before closing its Auth session. */
export async function flushCloudState(userId: string): Promise<void> {
  await (saveQueues.get(userId) ?? Promise.resolve()).catch(() => undefined);
}

export async function loadCloudState(stateKey: string): Promise<CloudAppState | null> {
  if (typeof window === 'undefined' || !stateKey) return null;
  try {
    const resp = await fetch(`${API_BASE}/cloud-state?key=${encodeURIComponent(stateKey)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return null;
    const json = await resp.json() as { success?: boolean; data?: { payload?: unknown } };
    const payload = json?.data?.payload;
    return payload && typeof payload === 'object' ? payload as CloudAppState : null;
  } catch {
    return null;
  }
}

export function saveCloudState(stateKey: string, payload: CloudAppState): Promise<void> {
  if (typeof window === 'undefined' || !stateKey) return Promise.resolve();
  const previous = saveQueues.get(stateKey) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(async () => {
    try {
      await fetch(`${API_BASE}/cloud-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ key: stateKey, payload }),
      });
    } catch {
      // Keep localStorage as resilient fallback when offline
    }
  });
  saveQueues.set(stateKey, current);
  return current;
}

export function watchCloudState(_userId: string, _onChange: (payload: CloudAppState) => void): () => void {
  // Periodic/on-focus cloud refresh can be wired here if needed; no-op cleanup
  return () => undefined;
}
