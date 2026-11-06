import { supabase, isLiveSupabase } from '@/lib/supabase';
import { 
  auth as firebaseAuth, 
  isLiveFirebase, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendEmailVerification, 
  sendPasswordResetEmail,
  signInWithPopup,
  googleProvider 
} from '@/lib/firebase';
import { Profile } from '@/types';
import { toProfile } from '@/services/authProfiles';
import { PasskeyRole, sendPasskeyEnrollmentLink, signInWithPasskey } from '@/services/passkeyAuth';

export const authService = {
  signInWithPasskey,

  async requestPasskeyEnrollment(email: string, role: PasskeyRole, data?: Record<string, string>, shouldCreateUser = false) {
    if (!isLiveSupabase) return { success: false, error: 'Live Supabase Auth is not configured. You can still explore the clearly labeled demo accounts.' };
    return sendPasskeyEnrollmentLink({ email, role, data, shouldCreateUser });
  },

  async signOut(): Promise<void> {
    if (isLiveSupabase) await supabase.auth.signOut({ scope: 'local' });
  },

  /**
   * Firebase Email & Password Registration with Google Automated Verification Email
   */
  async registerWithFirebase(
    email: string, 
    password: string, 
    role: 'customer' | 'host' = 'customer', 
    userData?: Partial<Profile>
  ): Promise<{ success: boolean; user?: Profile; error?: string }> {
    if (!isLiveFirebase) {
      return { success: false, error: 'Firebase is not yet configured in .env' };
    }

    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      // Automatically send Google verification email
      await sendEmailVerification(cred.user);

      const profile: Profile = {
        id: cred.user.uid,
        email: cred.user.email || email.trim(),
        full_name: userData?.full_name || email.split('@')[0],
        phone: userData?.phone || '+91 98765 00000',
        // Client may request host onboarding intent, never admin/staff.
        role: role === 'host' ? 'host' : 'customer',
        city: userData?.city || 'Lucknow',
        govt_id_type: userData?.govt_id_type,
        govt_id_number: userData?.govt_id_number,
        id_verified: false,
        wallet_balance: 0,
        created_at: new Date().toISOString()
      };

      return { success: true, user: profile };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Firebase registration failed.' };
    }
  },

  /**
   * Firebase Email & Password Sign In
   */
  async loginWithFirebase(
    email: string, 
    password: string, 
    role: 'customer' | 'host' = 'customer'
  ): Promise<{ success: boolean; user?: Profile; error?: string }> {
    if (!isLiveFirebase) {
      return { success: false, error: 'Firebase is not yet configured in .env' };
    }

    try {
      const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      const profile: Profile = {
        id: cred.user.uid,
        email: cred.user.email || email.trim(),
        full_name: cred.user.displayName || email.split('@')[0],
        phone: '+91 98765 00000',
        role: role,
        city: 'Lucknow',
        id_verified: false,
        wallet_balance: 0,
        created_at: new Date().toISOString()
      };

      return { success: true, user: profile };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Invalid email or password.' };
    }
  },

  /**
   * 1-Click Google Sign-In with Firebase
   */
  async loginWithGoogle(
    role: 'customer' | 'host' = 'customer'
  ): Promise<{ success: boolean; user?: Profile; error?: string }> {
    if (!isLiveFirebase) {
      return { success: false, error: 'Firebase is not yet configured in .env' };
    }

    try {
      const result = await signInWithPopup(firebaseAuth, googleProvider);
      const profile: Profile = {
        id: result.user.uid,
        email: result.user.email || '',
        full_name: result.user.displayName || 'Google User',
        avatar_url: result.user.photoURL || undefined,
        phone: result.user.phoneNumber || '+91 98765 00000',
        role: role,
        city: 'Lucknow',
        id_verified: true, // Google accounts have pre-verified email
        wallet_balance: 0,
        created_at: new Date().toISOString()
      };

      return { success: true, user: profile };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Google sign-in was cancelled or failed.' };
    }
  },

  /**
   * Send Password Reset Email via Firebase
   */
  async resetPasswordWithFirebase(email: string): Promise<{ success: boolean; error?: string }> {
    if (!isLiveFirebase) {
      return { success: false, error: 'Firebase is not yet configured in .env' };
    }

    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to send password reset email.' };
    }
  }
};
