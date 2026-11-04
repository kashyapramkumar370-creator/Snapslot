import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, CalendarCheck, CreditCard, 
  BedDouble, Users, Plus 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export const HostDashboard: React.FC = () => {
  const { hotels, rooms, bookings, currentUser } = useAppStore();

  const hostHotels = hotels.filter(h => h.host_id === currentUser?.id || currentUser?.role === 'host');
  const hotelIds = hostHotels.map(h => h.id);
  const hostRooms = rooms.filter(r => hotelIds.includes(r.hotel_id));
  const hostBookings = bookings.filter(b => hotelIds.includes(b.hotel_id));

  const activeBookings = hostBookings.filter(b => b.status === 'checked_in').length;
  const upcomingBookings = hostBookings.filter(b => b.status === 'confirmed').length;
  
  // Pay at Hotel Deliveries & Commission calculation
  const payAtHotelBookings = hostBookings.filter(b => b.status !== 'cancelled' && (b.payment_id?.startsWith('pay_at_hotel') || b.payment_method === 'pay_at_hotel'));
  const totalPayAtHotelCollected = payAtHotelBookings.reduce((acc, b) => acc + b.room_price, 0);
  const commissionOwedToSnapSlot = Math.round(totalPayAtHotelCollected * 0.15);

  const totalEarnings = hostBookings
    .filter(b => b.status !== 'cancelled')
    .reduce((acc, b) => acc + (b.room_price * 0.85), 0);

  if (!currentUser || currentUser.role !== 'host') {
    return (
      <DashboardLayout role="host">
        <div className="max-w-md mx-auto my-12 bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Building2 className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Hotel Partner Access Required</h2>
          <p className="text-xs text-slate-500 font-medium">
            Please sign in with your registered Hotel Partner account to manage your room inventory, view reservations, and track payouts.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <Link to="/login?role=host">
              <Button variant="primary" className="w-full font-bold">
                Log In as Hotel Partner
              </Button>
            </Link>
            <Link to="/register?role=host">
              <Button variant="secondary" className="w-full font-bold">
                Register New Property
              </Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="host">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">List Your Hotel — Partner Portal</h1>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Real-time property metrics, upcoming hourly check-ins, and daytime room revenue.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/host/properties/add">
              <Button variant="primary" size="sm" className="gap-1.5 shadow-sm">
                <Plus className="w-4 h-4" />
                Add New Property
              </Button>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Net Earnings</span>
              <CreditCard className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{formatCurrency(totalEarnings)}</div>
            <span className="text-[10px] text-emerald-700 font-bold mt-1 block">85% Host Payout Share</span>
          </div>

          <div className="bg-white border border-rose-200 rounded-3xl p-6 shadow-sm bg-rose-50/30">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600">SnapSlot Commission Owed</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold">Pay at Hotel</span>
            </div>
            <div className="text-2xl font-black text-rose-600">{formatCurrency(commissionOwedToSnapSlot)}</div>
            <span className="text-[10px] text-rose-600/80 font-medium mt-1 block">15% on {formatCurrency(totalPayAtHotelCollected)} cash collected</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Bookings</span>
              <CalendarCheck className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{hostBookings.length}</div>
            <span className="text-[10px] text-blue-700 font-bold mt-1 block">{upcomingBookings} Upcoming slots</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Configured Rooms</span>
              <BedDouble className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{hostRooms.length}</div>
            <span className="text-[10px] text-slate-500 font-medium mt-1 block">Across {hostHotels.length} properties</span>
          </div>
        </div>

        {/* Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Recent & Upcoming Reservations</h3>
              <Link to="/host/bookings" className="text-xs font-bold text-blue-600 hover:underline">
                View All
              </Link>
            </div>

            {hostBookings.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center font-medium">No reservations received yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-medium">
                  <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="py-2.5">Code</th>
                      <th className="py-2.5">Room</th>
                      <th className="py-2.5">Slot Timing</th>
                      <th className="py-2.5">Duration</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hostBookings.slice(0, 5).map(b => (
                      <tr key={b.id}>
                        <td className="py-3 font-mono font-bold text-blue-600">{b.booking_code}</td>
                        <td className="py-3 text-slate-900 font-bold">{b.room?.name || 'Room'}</td>
                        <td className="py-3 text-slate-600">{b.check_in_date} ({b.check_in_time})</td>
                        <td className="py-3 text-blue-600 font-bold">{b.duration_hours}h</td>
                        <td className="py-3">
                          <Badge 
                            variant={b.status === 'confirmed' ? 'blue' : b.status === 'checked_in' ? 'emerald' : 'slate'}
                            size="sm"
                          >
                            {b.status.replace('_', ' ')}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Your Properties</h3>
              <Link to="/host/properties" className="text-xs font-bold text-blue-600 hover:underline">
                Manage
              </Link>
            </div>

            <div className="space-y-3">
              {hostHotels.map(h => (
                <div key={h.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 truncate max-w-[160px]">{h.name}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{h.area}, {h.city}</p>
                  </div>
                  <Badge variant={h.status === 'approved' ? 'emerald' : 'amber'} size="sm">
                    {h.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
