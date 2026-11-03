import React from 'react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { INITIAL_PROFILES } from '@/lib/supabase';

export const AdminBookings: React.FC = () => {
  const { bookings } = useAppStore();

  return (
    <DashboardLayout role="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Platform Master Reservations</h1>
          <p className="text-xs text-slate-400 mt-1">Audit trail of all slot bookings across Lucknow.</p>
        </div>

        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#131B2E] text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E293B]">
              <tr>
                <th className="p-4">Booking Code</th>
                <th className="p-4">Hotel</th>
                <th className="p-4">Slot</th>
                <th className="p-4">Total Paid</th>
                <th className="p-4">PIN</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {bookings.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">No reservations placed yet.</td></tr>
              ) : (
                bookings.map(b => (
                  <tr key={b.id} className="hover:bg-[#131B2E]/50">
                    <td className="p-4 font-mono font-bold text-blue-400">{b.booking_code}</td>
                    <td className="p-4 font-medium text-white">{b.hotel?.name || 'Hotel'}</td>
                    <td className="p-4 text-slate-300">{b.check_in_date} ({b.check_in_time})</td>
                    <td className="p-4 font-bold text-white">{formatCurrency(b.total_amount)}</td>
                    <td className="p-4 font-mono text-amber-400 font-bold">{b.checkin_pin}</td>
                    <td className="p-4">
                      <Badge variant={b.status === 'confirmed' ? 'blue' : b.status === 'checked_in' ? 'emerald' : 'slate'}>
                        {b.status.replace('_', ' ')}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export const AdminUsers: React.FC = () => {
  const { registeredUsers } = useAppStore();
  const usersList = registeredUsers && registeredUsers.length > 0 ? registeredUsers : INITIAL_PROFILES;

  return (
    <DashboardLayout role="admin">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Registered Users & Operators</h1>
          <p className="text-xs text-slate-400 mt-1">Platform role assignment and account verification status.</p>
        </div>

        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl overflow-hidden">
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
                <tr key={u.id} className="hover:bg-[#131B2E]/50">
                  <td className="p-4 font-medium text-white">{u.full_name}</td>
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

export const AdminPayments: React.FC = () => {
  const { bookings } = useAppStore();
  const activeBookings = bookings.filter(b => b.status !== 'cancelled');
  const totalRevenue = activeBookings.reduce((acc, b) => acc + b.total_amount, 0);
  const totalPlatformCommissions = activeBookings.reduce((acc, b) => acc + Math.round(b.room_price * 0.10), 0);
  const totalGatewayCharges = activeBookings.reduce((acc, b) => acc + Math.round(b.room_price * 0.02), 0);
  const totalMarketingFund = activeBookings.reduce((acc, b) => acc + Math.round(b.room_price * 0.03), 0);
  const netPayableToHosts = totalRevenue - (totalPlatformCommissions + totalGatewayCharges + totalMarketingFund);

  return (
    <DashboardLayout role="admin">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Financial Ledger & Payouts</h1>
          <p className="text-xs text-slate-400 mt-1">Payment gateway settlement batches, transparent fee breakdown, and host net payables.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-[#0E1424] border border-[#1E293B] rounded-2xl">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Gross Volume</span>
            <div className="text-2xl font-bold text-white mt-1">{formatCurrency(totalRevenue)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">Active transactions</span>
          </div>

          <div className="p-5 bg-[#0E1424] border border-[#1E293B] rounded-2xl">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Platform Fee (10%)</span>
            <div className="text-2xl font-bold text-violet-400 mt-1">{formatCurrency(totalPlatformCommissions)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">Platform service revenue</span>
          </div>

          <div className="p-5 bg-[#0E1424] border border-[#1E293B] rounded-2xl">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Gateway & Marketing (5%)</span>
            <div className="text-2xl font-bold text-slate-300 mt-1">{formatCurrency(totalGatewayCharges + totalMarketingFund)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">2% gateway + 3% discovery</span>
          </div>

          <div className="p-5 bg-[#0E1424] border border-[#1E293B] rounded-2xl">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Host Net Payable</span>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{formatCurrency(netPayableToHosts)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">Estimated net settlements</span>
          </div>
        </div>

        <div className="p-6 bg-[#0E1424] border border-[#1E293B] rounded-2xl">
          <h3 className="text-sm font-bold text-white mb-2">Automated Settlement Flow</h3>
          <p className="text-xs text-slate-300 leading-relaxed mb-4">
            Customer payment is collected via encrypted payment gateway. Platform deductions (10% platform commission, ~2% payment gateway processing, 3% marketing & discovery fund) are transparently partitioned. Net payable balances are disbursed according to each partner's signed agreement.
          </p>
          <div className="p-3 bg-[#131B2E] rounded-xl text-xs text-amber-300 border border-amber-500/20">
            Note: Platform operates in demo reconciliation mode until live bank settlement integration is completed.
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
