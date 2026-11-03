import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, Users, CalendarCheck, CreditCard, 
  ShieldCheck, AlertCircle, Check, X, Ban 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export const AdminDashboard: React.FC = () => {
  const { hotels, rooms, bookings, approveHotel, rejectHotel, suspendHotel } = useAppStore();

  const totalBookings = bookings.length;
  const activeBookings = bookings.filter(b => b.status === 'checked_in').length;
  const pendingHotels = hotels.filter(h => h.status === 'pending');
  const approvedHotels = hotels.filter(h => h.status === 'approved');

  // Revenue metrics
  const totalRevenue = bookings.filter(b => b.status !== 'cancelled').reduce((acc, b) => acc + b.total_amount, 0);
  const platformCommissions = bookings.filter(b => b.status !== 'cancelled').reduce((acc, b) => acc + b.platform_fee + (b.room_price * 0.15), 0);

  return (
    <DashboardLayout role="admin">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Platform Administration</h1>
          <p className="text-xs text-slate-400 mt-1">
            System metrics, pending Lucknow hotel partner approvals, and booking revenue logs.
          </p>
        </div>

        {/* ── KPI METRICS CARDS ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Bookings</span>
              <CalendarCheck className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-white">{totalBookings}</div>
            <span className="text-[10px] text-blue-400 mt-1 block">{activeBookings} actively occupying</span>
          </div>

          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Gross Booking Value</span>
              <CreditCard className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white">{formatCurrency(totalRevenue)}</div>
            <span className="text-[10px] text-emerald-400 mt-1 block">Processed via Razorpay</span>
          </div>

          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Platform Commission</span>
              <ShieldCheck className="w-4 h-4 text-violet-400" />
            </div>
            <div className="text-2xl font-bold text-white">{formatCurrency(platformCommissions)}</div>
            <span className="text-[10px] text-violet-400 mt-1 block">15% commission + ₹49 platform fee</span>
          </div>

          <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Partner Hotels</span>
              <Building2 className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white">{hotels.length}</div>
            <span className="text-[10px] text-amber-400 mt-1 block">{pendingHotels.length} pending review</span>
          </div>
        </div>

        {/* ── PENDING HOTEL APPROVALS ── */}
        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              Pending Hotel Approvals ({pendingHotels.length})
            </h2>
          </div>

          {pendingHotels.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              All submitted hotel partner listings are currently reviewed and approved.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingHotels.map(h => (
                <div 
                  key={h.id}
                  className="p-4 bg-[#131B2E] border border-[#1E293B] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white">{h.name}</h3>
                    <p className="text-xs text-slate-400">{h.address}, {h.area}, {h.city}</p>
                    <p className="text-xs text-slate-300 mt-1">{h.tagline}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button 
                      variant="primary" 
                      size="sm"
                      onClick={() => approveHotel(h.id)}
                    >
                      <Check className="w-4 h-4" />
                      Approve Listing
                    </Button>
                    <Button 
                      variant="danger" 
                      size="sm"
                      onClick={() => rejectHotel(h.id)}
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── ALL PROPERTIES MANAGEMENT ── */}
        <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">All Platform Hotels</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E293B]">
                <tr>
                  <th className="py-2.5">Hotel Name</th>
                  <th className="py-2.5">Area</th>
                  <th className="py-2.5">Rating</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {hotels.map(h => (
                  <tr key={h.id}>
                    <td className="py-3 font-medium text-white">{h.name}</td>
                    <td className="py-3 text-slate-300">{h.area}</td>
                    <td className="py-3 text-amber-400 font-bold">{h.rating.toFixed(1)} ★</td>
                    <td className="py-3">
                      <Badge 
                        variant={h.status === 'approved' ? 'emerald' : h.status === 'pending' ? 'amber' : 'rose'}
                        size="sm"
                      >
                        {h.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      {h.status === 'approved' ? (
                        <button
                          onClick={() => suspendHotel(h.id)}
                          className="text-xs text-rose-400 hover:text-rose-300"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          onClick={() => approveHotel(h.id)}
                          className="text-xs text-emerald-400 hover:text-emerald-300"
                        >
                          Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
