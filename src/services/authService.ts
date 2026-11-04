import { supabase, isLiveSupabase } from '@/lib/supabase';
import { Profile } from '@/types';

// In-memory / session storage for mock OTP fallback when Supabase keys are not yet provided
const OTP_STORAGE_KEY = 'snapslot_pending_otp';

interface StoredOtp {
  email: string;
  code: string;
  expiresAt: number;
}

export const authService = {
  /**
   * Request a 6-digit Email OTP for Passwordless Sign In / Verification
   */
  async sendEmailOtp(email: string): Promise<{ success: boolean; error?: string; devOtp?: string; message: string }> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.', message: '' };
    }

    if (isLiveSupabase) {
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            shouldCreateUser: true
          }
        });

        if (error) {
          return { success: false, error: error.message, message: '' };
        }

        return {
          success: true,
          message: `A 6-digit verification code has been sent to ${cleanEmail}. Please check your inbox.`
        };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to send verification email.', message: '' };
      }
    }

    // Dev / Local Sandbox fallback mode: Generates 6-digit code
    const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpData: StoredOtp = {
      email: cleanEmail,
      code: generatedCode,
      expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes validity
    };

    try {
      sessionStorage.setItem(OTP_STORAGE_KEY, JSON.stringify(otpData));
    } catch {}

    return {
      success: true,
      devOtp: generatedCode,
      message: `Verification code sent to ${cleanEmail}! (Test OTP: ${generatedCode})`
    };
  },

  /**
   * Verify the 6-digit Email OTP
   */
  async verifyEmailOtp(
    email: string, 
    token: string, 
    role: 'customer' | 'host' = 'customer',
    userData?: Partial<Profile>
  ): Promise<{ success: boolean; user?: Profile; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim();

    if (!cleanToken || cleanToken.length < 6) {
      return { success: false, error: 'Please enter a valid 6-digit code.' };
    }

    if (isLiveSupabase) {
      try {
        const { data, error } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: cleanToken,
          type: 'email'
        });

        if (error || !data.user) {
          return { success: false, error: error?.message || 'Invalid or expired verification code.' };
        }

        const profile: Profile = {
          id: data.user.id,
          email: data.user.email || cleanEmail,
          full_name: (userData?.full_name || data.user.user_metadata?.full_name || cleanEmail.split('@')[0]),
          phone: userData?.phone || data.user.user_metadata?.phone || '+91 98765 00000',
          role: role,
          city: userData?.city || 'Lucknow',
          govt_id_type: userData?.govt_id_type,
          govt_id_number: userData?.govt_id_number,
          id_verified: false,
          wallet_balance: 0,
          created_at: new Date().toISOString()
        };

        return { success: true, user: profile };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Verification failed.' };
      }
    }

    // If running in production build without Supabase configured, strictly reject mock fallback
    if (typeof import.meta !== 'undefined' && import.meta.env?.PROD && !isLiveSupabase) {
      return { 
        success: false, 
        error: 'Authentication service not configured. Please contact the administrator to configure Supabase SMTP.' 
      };
    }

    // Dev fallback verification (Local development only): strictly verify against session-stored code
    let stored: StoredOtp | null = null;
    try {
      const raw = sessionStorage.getItem(OTP_STORAGE_KEY);
      if (raw) stored = JSON.parse(raw);
    } catch {}

    const isMatch = stored && stored.email === cleanEmail && stored.code === cleanToken && Date.now() < stored.expiresAt;

    if (!isMatch) {
      return { 
        success: false, 
        error: 'Incorrect or expired verification code. Please enter the valid 6-digit OTP sent to your email.' 
      };
    }

    // Clean up used OTP
    try {
      sessionStorage.removeItem(OTP_STORAGE_KEY);
    } catch {}

    const profile: Profile = {
      id: 'usr-' + Math.random().toString(36).substring(2, 9),
      email: cleanEmail,
      full_name: userData?.full_name || cleanEmail.split('@')[0].replace('.', ' '),
      phone: userData?.phone || '+91 98765 00000',
      role: role,
      city: userData?.city || 'Lucknow',
      govt_id_type: userData?.govt_id_type,
      govt_id_number: userData?.govt_id_number,
      id_verified: false,
      wallet_balance: 0,
      created_at: new Date().toISOString()
    };

    return { success: true, user: profile };
  }
};
