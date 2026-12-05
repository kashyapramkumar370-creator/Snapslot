/**
 * SNAPSLOT AUTH SERVICE — Clerk-Based Authentication
 * 
 * All authentication (Email OTP, Google Login, Password) is handled by Clerk.
 * This file is now a lightweight compatibility shim. The <SignIn> and <SignUp>
 * Clerk components handle login/registration UI directly.
 * 
 * Supabase is kept ONLY for database operations (future: profiles, bookings).
 */

import { Profile } from '@/types';

export const authService = {
  /**
   * @deprecated — Clerk handles OTP sending automatically through its UI.
   * This stub exists only so that old callers don't crash at import time.
   */
  async sendEmailOtp(
    _email: string,
    _captchaToken?: string,
    _shouldCreateUser = false,
    _userData?: { username?: string; full_name?: string; phone?: string }
  ): Promise<{ success: boolean; error?: string; devOtp?: string; message: string }> {
    return {
      success: false,
      error: 'Authentication is now handled by Clerk. Use the Sign In page.',
      message: ''
    };
  },

  /**
   * @deprecated — Clerk handles OTP verification automatically through its UI.
   */
  async verifyEmailOtp(
    _email: string,
    _token: string,
    _requestedRole: 'customer' | 'host' | 'admin' = 'customer',
    _userData?: Partial<Profile>
  ): Promise<{ success: boolean; user?: Profile; error?: string }> {
    return {
      success: false,
      error: 'Authentication is now handled by Clerk. Use the Sign In page.'
    };
  }
};
