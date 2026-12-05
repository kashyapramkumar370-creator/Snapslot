import { supabase } from '@/lib/supabase';

export const PROFILE_AVATAR_BUCKET = 'profile-avatars';

function createAvatarObjectId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return Array.from(bytes, (byte, index) => `${[4, 6, 8, 10].includes(index) ? '-' : ''}${byte.toString(16).padStart(2, '0')}`).join('');
}

export async function uploadProfileAvatar(userId: string, image: Blob): Promise<{ url: string; path: string }> {
  const path = `${userId}/${createAvatarObjectId()}.jpg`;
  const { error } = await supabase.storage.from(PROFILE_AVATAR_BUCKET).upload(path, image, {
    cacheControl: '3600',
    contentType: 'image/jpeg',
    upsert: false,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes('bucket') && (message.includes('not found') || message.includes('does not exist'))) {
      throw new Error('Profile photo storage is not enabled yet. Apply migration 009_profile_avatars.sql and retry.');
    }
    if (error.statusCode === '413' || message.includes('exceed')) {
      throw new Error('The prepared photo is too large. Choose a smaller image and retry.');
    }
    if (error.statusCode === '401' || error.statusCode === '403' || message.includes('row-level security')) {
      throw new Error('Your session cannot upload this photo. Sign in again and retry.');
    }
    throw new Error('The photo could not be uploaded. Check your connection and retry.');
  }

  const { data } = supabase.storage.from(PROFILE_AVATAR_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export async function removeProfileAvatar(userId: string, path: string): Promise<void> {
  if (!path.startsWith(`${userId}/`)) return;
  const { error } = await supabase.storage.from(PROFILE_AVATAR_BUCKET).remove([path]);
  if (error) throw new Error('The old profile photo could not be removed.');
}

export function getProfileAvatarPathFromUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${PROFILE_AVATAR_BUCKET}/`;
  const markerIndex = url.indexOf(marker);
  if (markerIndex < 0) return null;
  try {
    return decodeURIComponent(url.slice(markerIndex + marker.length).split('?')[0]);
  } catch {
    return null;
  }
}
