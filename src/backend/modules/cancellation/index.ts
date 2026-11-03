/**
 * MODULE 12: CANCELLATION AND REFUND MODULE
 * 
 * Responsibilities:
 * - Transparent tiered cancellation policy calculation:
 *   - > 24 hours prior: 100% full cash refund
 *   - 6 to 24 hours prior: 50% cash refund + 50% wallet coin credit
 *   - 3 to 6 hours prior: 25% cash refund + 75% wallet coin credit
 *   - < 3 hours prior: 0% cash + 50% wallet coin goodwill credit
 * - Instant automated room inventory release back into available pool
 * - Gateway refund API dispatch
 */

export interface CancellationRefundCalculation {
  hoursBeforeCheckIn: number;
  cashRefundAmount: number;
  walletCoinsCredit: number;
  refundPolicyTier: 'full_refund' | 'tier_50_pct' | 'tier_custom_3_to_6' | 'tier_final_3h';
  explanation: string;
}

export class CancellationModule {
  public calculateRefund(checkInDateTime: Date, totalPaid: number): CancellationRefundCalculation {
    const now = new Date();
    const diffMs = checkInDateTime.getTime() - now.getTime();
    const hoursBefore = diffMs / (1000 * 60 * 60);

    if (hoursBefore >= 24) {
      return {
        hoursBeforeCheckIn: Math.round(hoursBefore),
        cashRefundAmount: totalPaid,
        walletCoinsCredit: 0,
        refundPolicyTier: 'full_refund',
        explanation: '100% full cash refund processed to original payment method (>24h policy).'
      };
    } else if (hoursBefore >= 6) {
      const cash = Math.round(totalPaid * 0.5);
      const coins = Math.round(totalPaid * 0.5);
      return {
        hoursBeforeCheckIn: Math.round(hoursBefore),
        cashRefundAmount: cash,
        walletCoinsCredit: coins,
        refundPolicyTier: 'tier_50_pct',
        explanation: '50% cash refund to bank + 50% credited as SnapCash coins (6h–24h policy).'
      };
    } else if (hoursBefore >= 3) {
      const cash = Math.round(totalPaid * 0.25);
      const coins = Math.round(totalPaid * 0.75);
      return {
        hoursBeforeCheckIn: Math.round(hoursBefore),
        cashRefundAmount: cash,
        walletCoinsCredit: coins,
        refundPolicyTier: 'tier_custom_3_to_6',
        explanation: '25% cash refund to bank + 75% credited as SnapCash coins (3h–6h policy).'
      };
    } else {
      const coins = Math.round(totalPaid * 0.5);
      return {
        hoursBeforeCheckIn: Math.max(0, Math.round(hoursBefore)),
        cashRefundAmount: 0,
        walletCoinsCredit: coins,
        refundPolicyTier: 'tier_final_3h',
        explanation: '0% cash refund (<3h). 50% credited as courtesy SnapCash wallet coins.'
      };
    }
  }
}

export const cancellationModule = new CancellationModule();
