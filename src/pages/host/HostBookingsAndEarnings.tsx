import React from 'react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { AlertCircle, Info } from 'lucide-react';

/**
 * Platform commission rate — configurable per partner agreement.
 * In production, this value will be fetched from the partner's
 * signed agreement record in the database.
 */
const PLATFORM_COMMISSION_RATE = 0.15;
const GATEWAY_FEE_RATE = 0.02;       // ~2% payment gateway charges
const MARKETING_FUND_RATE = 0.03;     // 3% marketing contribution
const PLATFORM_SERVICE_RATE = PLATFORM_COMMISSION_RATE - GATEWAY_FEE_RATE - MARKETING_FUND_RATE; // 10%

export const HostBookings: React.FC = () => {
  const { hotels, bookings, currentUser, updateBookingStatus, markCashCollected } = useAppStore();
  const hostHotels = hotels.filter(h => h.host_id === currentUser?.id || currentUser?.role === 'admin');
  const hotelIds = hostHotels.map(h => h.id);
  const hostBookings = bookings.filter(b => hotelIds.includes(b.hotel_id));

  return (
    <DashboardLayout role="host">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">All Property Reservations</h1>
          <p className="text-xs text-slate-400 mt-1">Review guest arrivals, assigned slot timings, manage check-in/out, and track SnapSlot commission.</p>
        </div>

        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#131B2E] text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E293B]">
              <tr>
                <th className="p-4">Code</th>
                <th className="p-4">Hotel & Room</th>
                <th className="p-4">Date & Slot</th>
                <th className="p-4">Duration</th>
                <th className="p-4">Payment Method</th>
                <th className="p-4">Commission (SnapSlot 15%)</th>
                <th className="p-4">Net Hotel Payout</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Reservation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {hostBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">No bookings on record yet.</td>
                </tr>
              ) : (
                hostBookings.map(b => {
                  const isPayAtHotel = b.payment_id?.startsWith('pay_at_hotel') || b.payment_method === 'pay_at_hotel';
                  const commission = b.commission_amount || Math.round(b.room_price * PLATFORM_COMMISSION_RATE);
                  const netPayout = b.room_price - commission;

                  return (
                    <tr key={b.id} className="hover:bg-[#131B2E]/50">
                      <td className="p-4 font-mono font-bold text-blue-400">{b.booking_code}</td>
                      <td className="p-4">
                        <div className="font-semibold text-white">{b.hotel?.name}</div>
                        <div className="text-[10px] text-slate-400">{b.room?.name}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-slate-200">{b.check_in_date}</div>
                        <div className="text-[10px] text-blue-400">{b.check_in_time} – {b.check_out_time}</div>
                      </td>
                      <td className="p-4 font-semibold text-cyan-400">{b.duration_hours}h</td>
                      <td className="p-4">
                        {isPayAtHotel ? (
                          <div>
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              🏨 Pay at Hotel
                            </span>
                            <span className="block text-[9px] text-amber-400/80 mt-0.5">Collect Cash at Desk</span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            💳 Prepaid Online
                          </span>
                        )}
                      </td>
                      <td className="p-4 font-bold text-rose-400">
                        {isPayAtHotel ? (
                          <div>
                            <span>{formatCurrency(commission)} (15%)</span>
                            <span className="block text-[9px] text-rose-300 font-normal">Hotel owes to SnapSlot</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">Pre-deducted</span>
                        )}
                      </td>
                      <td className="p-4 font-bold text-emerald-400">
                        {isPayAtHotel ? (
                          <div>
                            <span>{formatCurrency(b.room_price)} (Retained)</span>
                            <span className="block text-[9px] text-slate-400 font-normal">Guest pays full to hotel</span>
                          </div>
                        ) : (
                          formatCurrency(netPayout)
                        )}
                      </td>
                      <td className="p-4">
                        <Badge variant={b.status === 'confirmed' ? 'blue' : b.status === 'checked_in' ? 'emerald' : 'slate'}>
                          {b.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {b.status === 'confirmed' && (
                            <button
                              onClick={() => updateBookingStatus(b.id, 'checked_in')}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold shadow-xs"
                            >
                              Check In
                            </button>
                          )}
                          {isPayAtHotel && b.payment_status !== 'paid' && (
                            <button
                              onClick={() => markCashCollected(b.id)}
                              className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold shadow-xs"
                            >
                              Mark Cash Paid
                            </button>
                          )}
                          {b.status === 'checked_in' && (
                            <button
                              onClick={() => updateBookingStatus(b.id, 'checked_out')}
                              className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white text-[10px] font-bold shadow-xs"
                            >
                              Check Out
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export const HostEarnings: React.FC = () => {
  const { hotels, bookings, currentUser } = useAppStore();
  const hostHotels = hotels.filter(h => h.host_id === currentUser?.id || currentUser?.role === 'admin');
  const hotelIds = hostHotels.map(h => h.id);
  const hostBookings = bookings.filter(b => hotelIds.includes(b.hotel_id));

  const completedBookings = hostBookings.filter(b => b.status === 'checked_out');
  const activeBookings = hostBookings.filter(b => b.status !== 'cancelled' && b.status !== 'expired');

  const totalGross = activeBookings.reduce((acc, b) => acc + b.room_price, 0);
  
  // Separate Pay At Hotel vs Prepaid Online
  const payAtHotelBookings = activeBookings.filter(b => b.payment_id?.startsWith('pay_at_hotel') || b.payment_method === 'pay_at_hotel');
  const onlinePrepaidBookings = activeBookings.filter(b => !b.payment_id?.startsWith('pay_at_hotel') && b.payment_method !== 'pay_at_hotel');

  const totalPayAtHotelGross = payAtHotelBookings.reduce((acc, b) => acc + b.room_price, 0);
  const totalOnlineGross = onlinePrepaidBookings.reduce((acc, b) => acc + b.room_price, 0);

  // Commission owed by hotel to SnapSlot for cash collected directly at hotel reception
  const commissionOwedToSnapSlot = Math.round(totalPayAtHotelGross * PLATFORM_COMMISSION_RATE);

  const platformCommission = Math.round(totalGross * PLATFORM_SERVICE_RATE);
  const gatewayCharges = Math.round(totalGross * GATEWAY_FEE_RATE);
  const marketingFund = Math.round(totalGross * MARKETING_FUND_RATE);
  const totalDeductions = platformCommission + gatewayCharges + marketingFund;
  const netPayable = totalGross - totalDeductions;

  const cancelledBookings = hostBookings.filter(b => b.status === 'cancelled');
  const totalRefunds = cancelledBookings.reduce((acc, b) => acc + (b.refund_amount || 0), 0);

  return (
    <DashboardLayout role="host">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* DEMO MODE BANNER */}
        <div className="p-4 bg-amber-900/30 border border-amber-600/40 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-300">Demo Mode — Settlement Integration Pending</p>
            <p className="text-xs text-amber-400/80 mt-0.5 leading-relaxed">
              Commission rates, fee breakdowns, and payout schedules shown below are illustrative 
              and will be defined by your signed partner agreement. Actual bank settlements are not 
              yet configured. No real payouts will be processed until integration is complete.
            </p>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">Earnings & Settlement Account</h1>
          <p className="text-xs text-slate-400 mt-1">
            Transparent breakdown of gross revenue, platform deductions, and net payable amounts.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Gross Booked Value</span>
            <div className="text-2xl font-bold text-white mt-1.5">{formatCurrency(totalGross)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">{activeBookings.length} active booking(s)</span>
          </div>

          <div className="bg-[#0E1424] border border-rose-500/30 bg-rose-950/10 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-rose-300 uppercase font-bold tracking-wider">SnapSlot Commission Owed</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">Pay at Hotel</span>
            </div>
            <div className="text-2xl font-bold text-rose-400 mt-1.5">{formatCurrency(commissionOwedToSnapSlot)}</div>
            <span className="text-[10px] text-rose-300/70 mt-1 block">{payAtHotelBookings.length} cash deliveries ({formatCurrency(totalPayAtHotelGross)} collected)</span>
          </div>

          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Net Payable from Online</span>
            <div className="text-2xl font-bold text-emerald-400 mt-1.5">{formatCurrency(Math.max(0, netPayable - totalPayAtHotelGross))}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">From prepaid online bookings</span>
          </div>

          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Completed Stays</span>
            <div className="text-2xl font-bold text-cyan-400 mt-1.5">{completedBookings.length}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">Checked-out guests</span>
          </div>
        </div>

        {/* Detailed Fee Breakdown Table */}
        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#1E293B]">
            <h2 className="text-sm font-bold text-white">Transparent Fee Breakdown</h2>
            <p className="text-[10px] text-slate-500 mt-0.5">Illustrative rates — actual rates per your partner agreement</p>
          </div>

          <table className="w-full text-xs">
            <tbody className="divide-y divide-[#1E293B]">
              <tr>
                <td className="px-5 py-3.5 text-slate-400 font-medium">Gross Booked Value</td>
                <td className="px-5 py-3.5 text-right font-bold text-white">{formatCurrency(totalGross)}</td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 text-slate-400 font-medium">
                  Platform Service Commission
                  <span className="ml-2 text-[10px] text-slate-500">({(PLATFORM_SERVICE_RATE * 100).toFixed(0)}%)</span>
                </td>
                <td className="px-5 py-3.5 text-right font-bold text-rose-400">-{formatCurrency(platformCommission)}</td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 text-slate-400 font-medium">
                  Payment Gateway Charges
                  <span className="ml-2 text-[10px] text-slate-500">({(GATEWAY_FEE_RATE * 100).toFixed(0)}%)</span>
                </td>
                <td className="px-5 py-3.5 text-right font-bold text-rose-400">-{formatCurrency(gatewayCharges)}</td>
              </tr>
              <tr>
                <td className="px-5 py-3.5 text-slate-400 font-medium">
                  Marketing & Discovery Fund
                  <span className="ml-2 text-[10px] text-slate-500">({(MARKETING_FUND_RATE * 100).toFixed(0)}%)</span>
                </td>
                <td className="px-5 py-3.5 text-right font-bold text-rose-400">-{formatCurrency(marketingFund)}</td>
              </tr>
              {totalRefunds > 0 && (
                <tr>
                  <td className="px-5 py-3.5 text-slate-400 font-medium">
                    Refunds & Reversals
                    <span className="ml-2 text-[10px] text-slate-500">({cancelledBookings.length} cancellation(s))</span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-amber-400">-{formatCurrency(totalRefunds)}</td>
                </tr>
              )}
              <tr className="bg-[#131B2E]">
                <td className="px-5 py-4 text-white font-bold">Net Payable Amount</td>
                <td className="px-5 py-4 text-right text-lg font-black text-emerald-400">{formatCurrency(netPayable)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Payout Status */}
        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-white">Payout Status</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3 bg-[#131B2E] rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Settlement Status</span>
              <span className="text-xs font-bold text-amber-400 mt-1 block">Integration Pending — Demo Mode</span>
            </div>
            <div className="p-3 bg-[#131B2E] rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Payout Schedule</span>
              <span className="text-xs font-bold text-slate-400 mt-1 block">Not configured — Awaiting partner agreement</span>
            </div>
            <div className="p-3 bg-[#131B2E] rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Bank Account</span>
              <span className="text-xs font-bold text-slate-400 mt-1 block">Not linked</span>
            </div>
            <div className="p-3 bg-[#131B2E] rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Downloadable Statement</span>
              <span className="text-xs font-bold text-slate-400 mt-1 block">Available after first settled payout</span>
            </div>
          </div>
        </div>

        {/* Legal Disclaimer */}
        <div className="flex items-start gap-2.5 p-4 bg-[#131B2E] border border-[#1E293B] rounded-xl">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Commission rates and payout schedules shown are illustrative and will be finalised 
            in your signed SnapSlot Partner Agreement. Actual settlement amounts will be calculated 
            from completed booking transactions, verified payment captures, and applicable refund 
            adjustments. No real bank transfers will occur until settlement integration is complete.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
};
