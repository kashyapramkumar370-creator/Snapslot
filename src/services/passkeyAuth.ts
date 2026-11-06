import { isLiveSupabase, supabase } from '@/lib/supabase';
import { Profile } from '@/types';
import { toProfile } from '@/services/authProfiles';

export type PasskeyRole = 'customer' | 'host';

export function isWebAuthnSupported(): boolean {
  return typeof window !== 'undefined'
    && window.isSecureContext
    && 'PublicKeyCredential' in window
    && typeof navigator !== 'undefined'
    && !!navigator.credentials;
}

export function passkeyErrorMessage(error: { message?: string; code?: string; status?: number }): string {
  const code = error.code || '';
  const message = (error.message || '').toLowerCase();
  if (code === 'passkey_disabled') return 'Passkey sign-in is not enabled for this Supabase project yet.';
  if (code === 'webauthn_credential_not_found') return 'No passkey was found. Register one first, or use the email setup link.';
  if (code === 'webauthn_challenge_expired') return 'That scan expired. Start again and approve the prompt promptly.';
  if (code === 'webauthn_credential_exists') return 'This passkey is already registered to your account. Try signing in with it.';
  if (code === 'email_not_confirmed') return 'Confirm your email from the verification message before registering a passkey.';
  if (error.status === 429 || message.includes('rate limit') || message.includes('too many requests')) return 'Too many attempts. Wait a little, then try again.';
  if (message.includes('cancel') || message.includes('abort')) return 'Biometric sign-in was cancelled. Tap the button to try again.';
  if (message.includes('not support') || message.includes('secure context')) return 'Passkeys need a supported browser and a secure connection (HTTPS or localhost).';
  return 'Passkey authentication did not complete. Try again or use the email setup link.';
}

export async function signInWithPasskey(): Promise<{ success: boolean; user?: Profile; error?: string }> {
  if (!isLiveSupabase) return { success: false, error: 'Live Supabase Auth is not configured. You can still use the clearly labeled demo accounts.' };
  if (!isWebAuthnSupported()) return { success: false, error: 'This browser or connection does not support passkeys. Use a recent browser over HTTPS, or localhost while developing.' };
  try {
    const { data, error } = await supabase.auth.signInWithPasskey();
    if (error) return { success: false, error: passkeyErrorMessage(error) };
    if (!data.user) return { success: false, error: 'Passkey was verified, but no account was returned. Please try again.' };
    return { success: true, user: toProfile(data.user) };
  } catch {
    return { success: false, error: 'Passkey authentication could not reach Supabase. Check your connection and try again.' };
  }
}

export async function sendPasskeyEnrollmentLink(input: {
  email: string;
  role: PasskeyRole;
  shouldCreateUser: boolean;
  data?: Record<string, string>;
}): Promise<{ success: boolean; error?: string }> {
  const callback = new URL('/auth/callback', window.location.origin);
  callback.searchParams.set('flow', 'passkey-enroll');
  callback.searchParams.set('requested_role', input.role);
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: input.email.trim().toLowerCase(),
      options: {
        shouldCreateUser: input.shouldCreateUser,
        emailRedirectTo: callback.toString(),
        ...(input.data ? { data: input.data } : {}),
      },
    });
    return error ? { success: false, error: passkeyErrorMessage(error) } : { success: true };
  } catch {
    return { success: false, error: 'Could not request the secure setup email. Check your connection and try again.' };
  }
}

export async function registerCurrentPasskey(): Promise<{ success: boolean; error?: string }> {
  if (!isLiveSupabase) return { success: false, error: 'Live Supabase Auth is not configured.' };
  if (!isWebAuthnSupported()) return { success: false, error: 'This browser or connection does not support passkeys. Use a recent browser over HTTPS, or localhost while developing.' };
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return { success: false, error: 'Your email verification session expired. Request a new setup link.' };
    const { error } = await supabase.auth.registerPasskey();
    return error ? { success: false, error: passkeyErrorMessage(error) } : { success: true };
  } catch {
    return { success: false, error: 'Passkey registration did not complete. Please try again.' };
  }
}
