/**
 * MODULE 8: PRICING MODULE
 * 
 * Responsibilities:
 * - Transparent hourly fee calculation based on duration tier
 * - 12% GST taxation calculation
 * - Platform convenience fee (₹49)
 * - Coupon validation & discount application (e.g., SNAPFIRST, WELCOME50)
 * - Wallet coin redemptions
 */

import { Room, BookingDuration } from '@/types';

export interface PriceBreakdown {
  basePrice: number;
  taxes: number; // 12% GST
  platformFee: number;
  discount: number;
  walletCoinsRedeemed: number;
  totalAmount: number;
}

export class PricingModule {
  public calculatePrice(
    room: Room,
    durationHours: BookingDuration,
    couponCode?: string,
    walletCoinsToRedeem: number = 0
  ): PriceBreakdown {
    const rateKey = `hours_${durationHours}` as keyof typeof room.hourly_rates;
    const basePrice = room.hourly_rates[rateKey] || 999;

    const taxes = Math.round(basePrice * 0.12); // 12% GST
    const platformFee = 49;

    let discount = 0;
    if (couponCode) {
      const codeClean = couponCode.trim().toUpperCase();
      if (codeClean === 'SNAPFIRST') discount = 100;
      else if (codeClean === 'WELCOME50') discount = 50;
      else if (codeClean === 'SNAPVIP') discount = 150;
    }

    const coinDiscount = Math.min(walletCoinsToRedeem * 1, Math.floor(basePrice * 0.2)); // Up to 20% max with coins
    discount += coinDiscount;

    const totalAmount = Math.max(0, basePrice + taxes + platformFee - discount);

    return {
      basePrice,
      taxes,
      platformFee,
      discount,
      walletCoinsRedeemed: coinDiscount,
      totalAmount
    };
  }
}

export const pricingModule = new PricingModule();
