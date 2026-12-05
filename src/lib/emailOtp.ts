/** Supabase Auth permits email OTP lengths from 6 through 10 digits. */
export function isValidEmailOtp(value: string): boolean {
  return /^\d{6,10}$/.test(value);
}
