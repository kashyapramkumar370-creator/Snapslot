/**
 * MODULE 2: CUSTOMER MODULE
 * 
 * Responsibilities:
 * - Customer profile lifecycle & identity metadata
 * - Wallet coins management (SnapCash coin credits & redemptions)
 * - Government ID verification status (Aadhaar, Passport, Voter ID)
 * - Saved customer preferences & stay history
 */

import { Profile } from '@/types';

export class CustomerModule {
  public calculateWalletCoinCredit(bookingAmount: number, tier: 'registered' | 'insider' | 'elite' | 'premium' | 'true_believer' = 'registered'): number {
    // 1 coin per ₹200 spent on base tier, escalating to 12 coins on True Believer
    const ratePer200: Record<string, number> = {
      registered: 1,
      insider: 2,
      elite: 4,
      premium: 8,
      true_believer: 12
    };
    const multiplier = ratePer200[tier] || 1;
    return Math.floor((bookingAmount / 200) * multiplier);
  }

  public verifyGovtId(profile: Profile, idType: 'aadhaar' | 'passport' | 'voter_id' | 'dl', idNumber: string): { verified: boolean; message: string } {
    if (!idNumber || idNumber.trim().length < 4) {
      return { verified: false, message: 'Invalid ID proof number. Minimum 4 characters required.' };
    }
    return { verified: true, message: `${idType.toUpperCase()} pre-cleared for express hotel check-in.` };
  }
}

export const customerModule = new CustomerModule();
