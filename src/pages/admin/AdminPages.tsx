import React, { useState } from 'react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { INITIAL_PROFILES } from '@/lib/supabase';
import { 
  DollarSign, TrendingUp, Building2, CalendarCheck, 
  ShieldCheck, AlertCircle, CheckCircle2, Clock, 
  CreditCard, QrCode, HelpCircle, ArrowDownRight, ArrowUpRight,
  Info, Users
} from 'lucide-react';

/**
 * 1. ADMIN BOOKINGS — WITH FULL FINANCIAL COMMISSION BREAKDOWN
 */
export const AdminBookings: React.FC = () => {
  const { bookings, hotels } = useAppStore();
  const [filterMode, setFilterMode] = useState<'all' | 'upi' | 'pay_at_hotel'>('all');

  const filteredBookings = bookings.filter(b => {
    if (filterMode === 'all') return true;
    if (filterMode === 'upi') return b.payment_method === 'upi';
    if (filterMode === 'pay_at_hotel') return b.payment_method === 'pay_at_hotel';
    return true;
  });

  const activeBookings = bookings.filter(b => b.status !== 'cancelled');
  const totalCustomerPaid = activeBookings.reduce((sum, b) => sum + (b.total_amount || 0), 0);
  const totalRoomPrice = activeBookings.reduce((sum, b) => sum + (b.room_price || 0), 0);
  const totalCommission = activeBookings.reduce((sum, b) => sum + (b.commission_amount || Math.round((b.room_price || 0) * 0.15)), 0);
  const totalPlatformFees = activeBookings.reduce((sum, b) => sum + (b.platform_fee || 49), 0);
  const totalSnapSlotEarned = totalCommission + totalPlatformFees;
  const totalHotelPayout = totalRoomPrice - totalCommission;

  return (
    <DashboardLayout role="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <CalendarCheck className="w-6 h-6 text-blue-400" />
              Platform Bookings & Commission Ledger
            </h1>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              Real-time audit of every reservation placed through SNAPSlot with 15% commission and hotel payout breakdown.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#0E1424] border border-[#1E293B] p-1.5 rounded-2xl">
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filterMode === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({bookings.length})
            </button>
            <button
              onClick={() => setFilterMode('upi')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filterMode === 'upi' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Direct UPI QR
            </button>
            <button
              onClick={() => setFilterMode('pay_at_hotel')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filterMode === 'pay_at_hotel' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Pay at Hotel
            </button>
          </div>
        </div>

        {/* Financial KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Total Customer Paid */}
          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Customer Price</span>
              <CreditCard className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-white">{formatCurrency(totalCustomerPaid)}</div>
            <span className="text-[11px] text-slate-400 mt-1 block font-medium">
              From <strong className="text-white font-bold">{activeBookings.length}</strong> active reservations
            </span>
          </div>

          {/* Card 2: SnapSlot 15% Commission */}
          <div className="bg-[#0E1424] border border-violet-500/30 rounded-2xl p-5 shadow-sm bg-gradient-to-br from-violet-950/20 to-transparent">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-400">SnapSlot Commission (15%)</span>
              <TrendingUp className="w-4 h-4 text-violet-400" />
            </div>
            <div className="text-2xl font-black text-violet-400">{formatCurrency(totalCommission)}</div>
            <span className="text-[11px] text-violet-300 mt-1 block font-medium">
              Fixed 15% on room base tariff
            </span>
          </div>

          {/* Card 3: Platform Convenience Fees */}
          <div className="bg-[#0E1424] border border-blue-500/30 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Platform Fees (₹49/stay)</span>
              <ShieldCheck className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-blue-400">{formatCurrency(totalPlatformFees)}</div>
            <span className="text-[11px] text-blue-300 mt-1 block font-medium">
              Technology & SecurePass pass fee
            </span>
          </div>

          {/* Card 4: Hotel Net Payout (85%) */}
          <div className="bg-[#0E1424] border border-emerald-500/30 rounded-2xl p-5 shadow-sm bg-gradient-to-br from-emerald-950/20 to-transparent">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Hotels Share (85%)</span>
              <Building2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-400">{formatCurrency(totalHotelPayout)}</div>
            <span className="text-[11px] text-emerald-300 mt-1 block font-medium">
              Net room amount to be paid to hotels
            </span>
          </div>
        </div>

        {/* Master Bookings Ledger Table */}
        <div className="bg-[#0E1424] border border-[#1E293B] rounded-3xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                Live Bookings & Revenue Split Table
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Shows exact customer price, SNAPSlot 15% cut, hotel 85% cut, and payment mode for each guest.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-400 bg-[#131B2E] px-3 py-1.5 rounded-xl border border-[#1E293B]">
              Showing {filteredBookings.length} Bookings
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#131B2E] text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-3 px-4">Booking & Pass</th>
                  <th className="py-3 px-4">Guest Details</th>
                  <th className="py-3 px-4">Hotel & Slot</th>
                  <th className="py-3 px-4">Customer Price</th>
                  <th className="py-3 px-4 text-violet-400">SnapSlot Cut (15% + ₹49)</th>
                  <th className="py-3 px-4 text-emerald-400">Hotel Cut (85%)</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500 font-medium">
                      No reservations found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => {
                    const roomPrice = b.room_price || Math.round(b.total_amount * 0.85);
                    const commission = b.commission_amount || Math.round(roomPrice * 0.15);
                    const platformFee = b.platform_fee || 49;
                    const snapSlotShare = commission + platformFee;
                    const hotelShare = roomPrice - commission;
                    const hotelName = b.hotel?.name || hotels.find(h => h.id === b.hotel_id)?.name || 'Partner Hotel';

                    return (
                      <tr key={b.id} className="hover:bg-[#131B2E]/50 transition-colors">
                        
                        {/* 1. Booking Code & SecurePass PIN */}
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-blue-400 text-sm">{b.booking_code}</div>
                          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-amber-400 font-mono font-semibold">
                            <QrCode className="w-3.5 h-3.5" />
                            <span>PIN: {b.checkin_pin}</span>
                          </div>
                        </td>

                        {/* 2. Guest Details */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white text-xs">{b.guest_name || 'Guest User'}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{b.guest_phone || 'Phone verified'}</div>
                        </td>

                        {/* 3. Hotel & Slot */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-200 truncate max-w-[180px]">{hotelName}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-500" />
                            <span>{b.check_in_date} ({b.check_in_time}) • {b.duration_hours}h</span>
                          </div>
                        </td>

                        {/* 4. Customer Paid */}
                        <td className="py-3.5 px-4">
                          <div className="font-black text-white text-sm">{formatCurrency(b.total_amount)}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Room: {formatCurrency(roomPrice)} + Tax: {formatCurrency(b.taxes || 0)}
                          </div>
                        </td>

                        {/* 5. SnapSlot Cut */}
                        <td className="py-3.5 px-4">
                          <div className="font-black text-violet-400 text-sm">{formatCurrency(snapSlotShare)}</div>
                          <div className="text-[10px] text-violet-300/70 mt-0.5">
                            ₹{commission} comm + ₹{platformFee} fee
                          </div>
                        </td>

                        {/* 6. Hotel Cut */}
                        <td className="py-3.5 px-4">
                          <div className="font-black text-emerald-400 text-sm">{formatCurrency(hotelShare)}</div>
                          <div className="text-[10px] text-emerald-300/70 mt-0.5">
                            85% net of room
                          </div>
                        </td>

                        {/* 7. Payment Method */}
                        <td className="py-3.5 px-4">
                          {b.payment_method === 'upi' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>PhonePe UPI (You Hold Money)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                              <AlertCircle className="w-3 h-3" />
                              <span>Pay at Hotel (Hotel owes 15%)</span>
                            </span>
                          )}
                        </td>

                        {/* 8. Status */}
                        <td className="py-3.5 px-4">
                          <Badge variant={b.status === 'confirmed' ? 'blue' : b.status === 'checked_in' ? 'emerald' : b.status === 'checked_out' ? 'cyan' : 'rose'}>
                            {b.status.replace('_', ' ')}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

/**
 * 2. ADMIN USERS & OPERATORS
 */
export const AdminUsers: React.FC = () => {
  const { registeredUsers } = useAppStore();
  const usersList = registeredUsers && registeredUsers.length > 0 ? registeredUsers : INITIAL_PROFILES;

  return (
    <DashboardLayout role="admin">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-400" />
            Registered Users & Operators
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Platform role assignment, verified credentials, and account profiles across SNAPSlot.
          </p>
        </div>

        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl overflow-hidden shadow-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#131B2E] text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E293B]">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Role</th>
                <th className="p-4">Wallet Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {usersList.map(u => (
                <tr key={u.id} className="hover:bg-[#131B2E]/50 transition-colors">
                  <td className="p-4 font-bold text-white">{u.full_name}</td>
                  <td className="p-4 text-slate-300">{u.email}</td>
                  <td className="p-4 text-slate-400">{u.phone}</td>
                  <td className="p-4">
                    <Badge variant={u.role === 'admin' ? 'violet' : u.role === 'host' ? 'cyan' : u.role === 'staff' ? 'amber' : 'blue'}>
                      {u.role}
                    </Badge>
                  </td>
                  <td className="p-4 font-bold text-amber-400">{u.wallet_balance} Coins</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

/**
 * 3. ADMIN PAYMENTS & FINANCIAL SETTLEMENTS
 */
export const AdminPayments: React.FC = () => {
  const { bookings, hotels } = useAppStore();
  const activeBookings = bookings.filter(b => b.status !== 'cancelled');

  const totalRevenue = activeBookings.reduce((acc, b) => acc + (b.total_amount || 0), 0);
  const totalRoomPrice = activeBookings.reduce((acc, b) => acc + (b.room_price || 0), 0);
  const totalCommission = activeBookings.reduce((acc, b) => acc + (b.commission_amount || Math.round((b.room_price || 0) * 0.15)), 0);
  const totalPlatformFees = activeBookings.reduce((acc, b) => acc + (b.platform_fee || 49), 0);
  const totalAdminEarnings = totalCommission + totalPlatformFees;
  const netPayableToHosts = totalRoomPrice - totalCommission;

  // Breakdown by payment collection
  const upiBookings = activeBookings.filter(b => b.payment_method === 'upi');
  const payAtHotelBookings = activeBookings.filter(b => b.payment_method === 'pay_at_hotel');

  const totalCollectedByAdmin = upiBookings.reduce((acc, b) => acc + (b.total_amount || 0), 0);
  const totalCollectedByHotels = payAtHotelBookings.reduce((acc, b) => acc + (b.total_amount || 0), 0);
  const commissionOwedByHotels = payAtHotelBookings.reduce((acc, b) => acc + (b.commission_amount || Math.round((b.room_price || 0) * 0.15)), 0);

  return (
    <DashboardLayout role="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-400" />
            Financial Settlement & Commission Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Complete financial audit trail: How much cash was collected, your exact 15% cut, and weekly hotel settlements.
          </p>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-[#0E1424] border border-[#1E293B] rounded-2xl">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Gross Booking Value</span>
            <div className="text-2xl font-black text-white mt-1">{formatCurrency(totalRevenue)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">Total customer transactions</span>
          </div>

          <div className="p-5 bg-[#0E1424] border border-violet-500/30 rounded-2xl bg-gradient-to-br from-violet-950/20 to-transparent">
            <span className="text-[10px] text-violet-400 uppercase font-bold tracking-wider">SnapSlot Total Profit</span>
            <div className="text-2xl font-black text-violet-400 mt-1">{formatCurrency(totalAdminEarnings)}</div>
            <span className="text-[10px] text-violet-300 mt-1 block">15% Commission + ₹49 Platform Fee</span>
          </div>

          <div className="p-5 bg-[#0E1424] border border-emerald-500/30 rounded-2xl">
            <span className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider">In Admin Account (UPI QR)</span>
            <div className="text-2xl font-black text-emerald-400 mt-1">{formatCurrency(totalCollectedByAdmin)}</div>
            <span className="text-[10px] text-emerald-300 mt-1 block">Paid directly to 8115620663@ibl</span>
          </div>

          <div className="p-5 bg-[#0E1424] border border-amber-500/30 rounded-2xl">
            <span className="text-[10px] text-amber-400 uppercase font-bold tracking-wider">Commission Due from Hotels</span>
            <div className="text-2xl font-black text-amber-400 mt-1">{formatCurrency(commissionOwedByHotels)}</div>
            <span className="text-[10px] text-amber-300 mt-1 block">From cash collected at front desks</span>
          </div>
        </div>

        {/* Per-Hotel Settlement Ledger */}
        <div className="bg-[#0E1424] border border-[#1E293B] rounded-3xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-[#1E293B]">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              Hotel Partner Settlement Breakdown
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Current ledger status for all partnered properties in Lucknow.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#131B2E] text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-3 px-4">Hotel Property</th>
                  <th className="py-3 px-4">Total Stays</th>
                  <th className="py-3 px-4">Gross Revenue</th>
                  <th className="py-3 px-4 text-violet-400">SnapSlot 15% Commission</th>
                  <th className="py-3 px-4 text-emerald-400">Hotel 85% Net</th>
                  <th className="py-3 px-4">Ledger Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {hotels.map(h => {
                  const hotelBookings = activeBookings.filter(b => b.hotel_id === h.id);
                  const gross = hotelBookings.reduce((sum, b) => sum + (b.total_amount || 0), 0);
                  const roomGross = hotelBookings.reduce((sum, b) => sum + (b.room_price || 0), 0);
                  const comm = Math.round(roomGross * 0.15);
                  const hotelNet = roomGross - comm;

                  return (
                    <tr key={h.id} className="hover:bg-[#131B2E]/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-xs">{h.name}</div>
                        <div className="text-[10px] text-slate-400">{h.address}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-200">
                        {hotelBookings.length} stays
                      </td>
                      <td className="py-3.5 px-4 font-bold text-white">
                        {formatCurrency(gross)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-violet-400">
                        {formatCurrency(comm)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-400">
                        {formatCurrency(hotelNet)}
                      </td>
                      <td className="py-3.5 px-4">
                        {comm > 0 ? (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                            Active Ledger
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500">No active bookings</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};
