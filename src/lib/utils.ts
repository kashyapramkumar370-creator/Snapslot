import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generatePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'SNP-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function calculateCheckoutTime(startTime: string, durationHours: number): string {
  if (!startTime) return '';
  const [hStr, mStr] = startTime.split(':');
  let h = parseInt(hStr, 10);
  const m = parseInt(mStr || '0', 10);
  h = (h + durationHours) % 24;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function calculateCancellationRefund(
  checkInDateTime: Date,
  totalAmount: number
): {
  tier: 'full_refund' | 'tier_50_pct' | 'tier_final_3h' | 'tier_custom_3_to_6';
  refundCash: number;
  walletCoins: number;
  hotelFee: number;
  platformFee: number;
  description: string;
} {
  const now = new Date();
  const diffHours = (checkInDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (diffHours >= 24) {
    return {
      tier: 'full_refund',
      refundCash: totalAmount,
      walletCoins: 0,
      hotelFee: 0,
      platformFee: 0,
      description: 'Full 100% refund (>24 hrs prior to check-in)',
    };
  } else if (diffHours >= 6 && diffHours < 24) {
    const cash = Math.round(totalAmount * 0.5);
    return {
      tier: 'tier_50_pct',
      refundCash: cash,
      walletCoins: 0,
      hotelFee: Math.round(totalAmount * 0.25),
      platformFee: Math.round(totalAmount * 0.25),
      description: '50% refund applied (between 6 and 24 hrs prior to check-in)',
    };
  } else if (diffHours >= 3 && diffHours < 6) {
    // 3-to-6 hour cancellation window: Configurable tier (flagged per spec)
    const cash = Math.round(totalAmount * 0.4);
    const coins = Math.round(totalAmount * 0.1);
    return {
      tier: 'tier_custom_3_to_6',
      refundCash: cash,
      walletCoins: coins,
      hotelFee: Math.round(totalAmount * 0.25),
      platformFee: Math.round(totalAmount * 0.25),
      description: '40% cash refund + 10% wallet coins (3 to 6 hrs prior to check-in, configurable)',
    };
  } else {
    // Within final 3 hours per rule:
    // 60% of booking amount returned divided into:
    // 15% hotel share kept, 25% customer wallet coins, remaining platform share
    const coins = Math.round(totalAmount * 0.25);
    const hotel = Math.round(totalAmount * 0.15);
    const platform = Math.round(totalAmount * 0.6);
    return {
      tier: 'tier_final_3h',
      refundCash: 0,
      walletCoins: coins,
      hotelFee: hotel,
      platformFee: platform,
      description: 'Final 3 hrs: 25% credited to Wallet Coins (valid 6 mos), 15% hotel share, 60% platform fee.',
    };
  }
}
