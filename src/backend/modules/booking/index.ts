/**
 * MODULE 7: BOOKING MODULE
 * 
 * CORE ARCHITECTURE AUTHORITY:
 * Enforces the booking state machine:
 * [HELD (10m)] -> [CONFIRMED (Paid)] -> [CHECKED_IN (QR Redeemed)] -> [CHECKED_OUT]
 *                                   \-> [CANCELLED (Refunded)]
 * 
 * RULE: Neither frontend state, local storage, browser cache, nor Redis cache
 * may independently confirm a booking. Confirmation requires database transaction.
 */

import { Booking, BookingHold, BookingStatus, Hotel, Room } from '@/types';

export class BookingModule {
  public generateBookingCode(): string {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const numbers = '23456789';
    let code = 'SS-';
    for (let i = 0; i < 3; i++) code += letters.charAt(Math.floor(Math.random() * letters.length));
    code += '-';
    for (let i = 0; i < 4; i++) code += numbers.charAt(Math.floor(Math.random() * numbers.length));
    return code;
  }

  public generateCheckinPin(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  public validateTransition(currentStatus: BookingStatus, nextStatus: BookingStatus): { allowed: boolean; reason?: string } {
    const allowedTransitions: Record<BookingStatus, BookingStatus[]> = {
      held: ['confirmed', 'expired'],
      confirmed: ['checked_in', 'cancelled'],
      checked_in: ['checked_out'],
      checked_out: [],
      cancelled: [],
      expired: []
    };

    const validNextStates = allowedTransitions[currentStatus] || [];
    if (!validNextStates.includes(nextStatus)) {
      return {
        allowed: false,
        reason: `Illegal transition from ${currentStatus} to ${nextStatus}`
      };
    }

    return { allowed: true };
  }
}

export const bookingModule = new BookingModule();
