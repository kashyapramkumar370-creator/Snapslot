import React from 'react';
import { Shield, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const CancellationPolicy: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="mb-10 text-center">
          <div className="inline-flex p-3 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-3">
            <Clock className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Hourly Cancellation & Refund Policy</h1>
          <p className="text-xs text-slate-400">
            Fair, transparent, and automated cancellation rules for short-duration stays.
          </p>
        </div>

        <div className="bg-[#0E1424] border border-[#1E293B] rounded-3xl p-6 sm:p-10 space-y-8">
          <div>
            <h2 className="text-xl font-bold text-white mb-2">Overview</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Because SnapSlot operates on real-time, time-sensitive hourly inventory, rooms held for you cannot easily be rebooked at the last minute. Our tiered policy is carefully engineered to protect both travellers needing flexibility and hotel partners who reserve rooms exclusively.
            </p>
          </div>

          {/* Policy Tiers Grid */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Official Cancellation Tiers</h3>

            {/* Tier 1 */}
            <div className="p-5 bg-[#131B2E] border border-emerald-500/30 rounded-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Tier 1: Early Notice</span>
                <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 rounded-lg text-xs font-bold">100% Cash Refund</span>
              </div>
              <h4 className="text-base font-bold text-white mb-1">More than 24 hours prior to slot check-in</h4>
              <p className="text-xs text-slate-300">
                Full 100% refund of the total booking amount returned to your original payment method (UPI / Card / NetBanking). Zero deduction.
              </p>
            </div>

            {/* Tier 2 */}
            <div className="p-5 bg-[#131B2E] border border-blue-500/30 rounded-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Tier 2: Mid Notice</span>
                <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 rounded-lg text-xs font-bold">50% Cash Refund</span>
              </div>
              <h4 className="text-base font-bold text-white mb-1">Between 24 hours and 6 hours prior to check-in</h4>
              <p className="text-xs text-slate-300">
                A 50% charge applies to compensate the property for reserved daytime inventory. 50% of the total amount is refunded directly to your payment source.
              </p>
            </div>

            {/* Tier 3: Configurable 3 to 6 hr */}
            <div className="p-5 bg-[#131B2E] border border-amber-500/30 rounded-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Tier 3: Short Notice</span>
                <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 rounded-lg text-xs font-bold">40% Cash + 10% Coins</span>
              </div>
              <h4 className="text-base font-bold text-white mb-1">Between 6 hours and 3 hours prior to check-in</h4>
              <p className="text-xs text-slate-300">
                Configurable short-window tier: 40% returned as cash refund, and 10% credited as SnapSlot Wallet Coins (valid for 6 months).
              </p>
            </div>

            {/* Tier 4: Final 3 hours */}
            <div className="p-5 bg-[#131B2E] border border-rose-500/30 rounded-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-400">Tier 4: Final 3 Hours</span>
                <span className="px-2.5 py-1 bg-rose-500/20 text-rose-300 rounded-lg text-xs font-bold">25% Wallet Coins Credit</span>
              </div>
              <h4 className="text-base font-bold text-white mb-1">Within the final 3 hours before check-in</h4>
              <p className="text-xs text-slate-300">
                In strict adherence to SnapSlot specifications: 60% of the booking amount is returned, divided into:
              </p>
              <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc list-inside">
                <li><strong className="text-white">25%</strong> credited immediately to customer as SnapSlot Wallet Coins (valid 6 months).</li>
                <li><strong className="text-white">15%</strong> retained as compensation for the partner hotel.</li>
                <li><strong className="text-white">60%</strong> platform service fee.</li>
              </ul>
            </div>
          </div>

          <div className="p-4 bg-[#080C14] rounded-2xl border border-[#1E293B] text-xs text-slate-400">
            <h4 className="text-white font-semibold mb-1">Refund Processing Timeline</h4>
            <p>
              UPI refunds typically reflect within 1–4 hours. Card refunds depend on your issuing bank and take 2–5 business days. Wallet coins are credited instantly to your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
