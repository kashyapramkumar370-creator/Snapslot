import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, CalendarCheck, CreditCard, 
  BedDouble, Users, Plus, CheckCircle2, Clock, 
  AlertCircle, ArrowUpRight, DollarSign, QrCode, Phone, Flag, BellRing, MessageSquareWarning
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export const HostDashboard: React.FC = () => {
  const {
    hotels, rooms, bookings, currentUser,
    guestIssueFlags, raiseGuestIssueFlag, updateGuestIssueFlagStatus,
    updateBookingStatus, markCashCollected
  } = useAppStore();
  const [filterTab, setFilterTab] = useState<'all' | 'pay_at_hotel' | 'prepaid' | 'checked_in'>('all');
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [settledSuccess, setSettledSuccess] = useState(false);
  const [flagFilter, setFlagFilter] = useState<'active' | 'resolved'>('active');

  const hostHotels = hotels.filter(h => h.host_id === currentUser?.id || currentUser?.role === 'admin');
  const hotelIds = hostHotels.map(h => h.id);
  const hostRooms = rooms.filter(r => hotelIds.includes(r.hotel_id));
  const hostBookings = bookings.filter(b => hotelIds.includes(b.hotel_id));

  const hostFlags = guestIssueFlags.filter(f => hotelIds.includes(f.hotel_id) || currentUser?.role === 'admin');
  const liveOpenFlags = hostFlags.filter(f => f.status === 'live_flag');
  const activeFlags = hostFlags.filter(f => f.status !== 'resolved');
  const resolvedFlags = hostFlags.filter(f => f.status === 'resolved');
  const displayedFlags = flagFilter === 'active' ? activeFlags : resolvedFlags;

  const issueTypeLabel: Record<string, string> = {
    ac_cooling: 'AC / Cooling',
    cleanliness: 'Room Cleanliness',
    checkin_delay: 'Check-in Delay',
    wifi_power: 'Wi-Fi / Power',
    water_amenities: 'Water / Amenities',
    other: 'Guest Request',
  };

  const formatTimeAgo = (iso: string) => {
    const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const activeBookings = hostBookings.filter(b => b.status === 'checked_in').length;
  const upcomingBookings = hostBookings.filter(b => b.status === 'confirmed').length;
  
  // Pay at Hotel Deliveries & Commission calculation
  const payAtHotelBookings = hostBookings.filter(b => b.status !== 'cancelled' && (b.payment_id?.startsWith('pay_at_hotel') || b.payment_method === 'pay_at_hotel'));
  const totalPayAtHotelCollected = payAtHotelBookings.reduce((acc, b) => acc + b.room_price, 0);
  const commissionOwedToSnapSlot = Math.round(totalPayAtHotelCollected * 0.15);

  const totalEarnings = hostBookings
    .filter(b => b.status !== 'cancelled')
    .reduce((acc, b) => acc + (b.room_price * 0.85), 0);

  // Filtered reservations list
  const filteredBookings = hostBookings.filter(b => {
    if (filterTab === 'pay_at_hotel') {
      return b.payment_id?.startsWith('pay_at_hotel') || b.payment_method === 'pay_at_hotel';
    }
    if (filterTab === 'prepaid') {
      return !b.payment_id?.startsWith('pay_at_hotel') && b.payment_method !== 'pay_at_hotel';
    }
    if (filterTab === 'checked_in') {
      return b.status === 'checked_in';
    }
    return true;
  });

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

        {/* ── LIVE ON-TIME CUSTOMER PROBLEM FLAGS ── */}
        <div className={`rounded-3xl border p-5 sm:p-6 shadow-sm transition-all ${
          liveOpenFlags.length > 0
            ? 'bg-rose-50/70 border-rose-300 ring-2 ring-rose-200/70'
            : 'bg-white border-slate-200'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                liveOpenFlags.length > 0 ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-100 text-slate-600'
              }`}>
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Live Customer Problem Flags
                  </h2>
                  {liveOpenFlags.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-600 text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      {liveOpenFlags.length} LIVE FLAG{liveOpenFlags.length > 1 ? 'S' : ''}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" /> All Clear
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Instant real-time alerts whenever a guest writes or reports any issue at your property.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex bg-white border border-slate-200 rounded-xl p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setFlagFilter('active')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    flagFilter === 'active' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Active ({activeFlags.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFlagFilter('resolved')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    flagFilter === 'resolved' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Resolved ({resolvedFlags.length})
                </button>
              </div>

              {hostHotels.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const targetHotel = hostHotels[0];
                    raiseGuestIssueFlag({
                      hotelId: targetHotel.id,
                      hotelName: targetHotel.name,
                      bookingCode: 'BK-LIVE-' + Math.floor(100 + Math.random() * 900),
                      issueType: 'checkin_delay',
                      message: 'Guest arrived at reception — requesting immediate express check-in assistance.',
                      priority: 'urgent',
                    });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-xs"
                >
                  <Flag className="w-3.5 h-3.5 text-rose-600" />
                  <span>Simulate Live Flag</span>
                </button>
              )}
            </div>
          </div>

          <div className="pt-4 space-y-3">
            {displayedFlags.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500 font-medium">
                {flagFilter === 'active'
                  ? 'No active customer problem flags right now. Any new issue written by a guest will appear here immediately.'
                  : 'No resolved issue flags yet.'}
              </div>
            ) : (
              displayedFlags.map((flag) => (
                <div
                  key={flag.id}
                  className={`rounded-2xl border p-4 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs ${
                    flag.status === 'live_flag'
                      ? 'border-rose-300'
                      : flag.status === 'acknowledged'
                        ? 'border-amber-300'
                        : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {flag.status === 'live_flag' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-600 text-white">
                          <Flag className="w-2.5 h-2.5" /> Live Flag
                        </span>
                      )}
                      {flag.status === 'acknowledged' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200">
                          <Clock className="w-2.5 h-2.5" /> Acknowledged
                        </span>
                      )}
                      {flag.status === 'resolved' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-2.5 h-2.5" /> Resolved
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {issueTypeLabel[flag.issue_type] || 'Guest Issue'}
                      </span>
                      {flag.booking_code && (
                        <span className="font-mono text-[11px] font-bold text-blue-600">
                          {flag.booking_code}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 font-medium">
                        • {formatTimeAgo(flag.created_at)}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900 flex items-start gap-2">
                      <MessageSquareWarning className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>“{flag.message}”</span>
                    </p>

                    <div className="flex items-center gap-3 flex-wrap text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{flag.customer_name}</span>
                      {flag.customer_phone && (
                        <a href={`tel:${flag.customer_phone}`} className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline">
                          <Phone className="w-3 h-3" /> {flag.customer_phone}
                        </a>
                      )}
                      {flag.hotel_name && (
                        <span className="text-slate-500">• {flag.hotel_name}</span>
                      )}
                    </div>
                  </div>

                  {flag.status !== 'resolved' && (
                    <div className="flex items-center gap-2 shrink-0">
                      {flag.status === 'live_flag' && (
                        <button
                          type="button"
                          onClick={() => updateGuestIssueFlagStatus(flag.id, 'acknowledged')}
                          className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors shadow-xs"
                        >
                          Acknowledge (On It)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => updateGuestIssueFlagStatus(flag.id, 'resolved')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-xs"
                      >
                        Mark Resolved
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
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

        {/* Reservation Management & Commission Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left: Active Reservation Management (2 Cols) */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Reservation Management</h3>
                <p className="text-xs text-slate-500">Track guest arrivals, hourly slots, cash receipts, and check-in status.</p>
              </div>

              <Link to="/host/bookings" className="text-xs font-bold text-blue-600 hover:underline">
                All Bookings & Statement →
              </Link>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2 pt-1 border-b border-slate-100 pb-3">
              <button
                onClick={() => setFilterTab('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  filterTab === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({hostBookings.length})
              </button>
              <button
                onClick={() => setFilterTab('pay_at_hotel')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  filterTab === 'pay_at_hotel' ? 'bg-rose-600 text-white shadow-xs' : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/60'
                }`}
              >
                🏨 Pay at Hotel ({payAtHotelBookings.length})
              </button>
              <button
                onClick={() => setFilterTab('prepaid')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  filterTab === 'prepaid' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/60'
                }`}
              >
                💳 Prepaid Online ({hostBookings.length - payAtHotelBookings.length})
              </button>
              <button
                onClick={() => setFilterTab('checked_in')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  filterTab === 'checked_in' ? 'bg-blue-600 text-white shadow-xs' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/60'
                }`}
              >
                🟢 Currently In Room ({activeBookings})
              </button>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="text-center py-10 text-slate-400 space-y-2">
                <CalendarCheck className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-medium">No reservations match this filter.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBookings.slice(0, 10).map(b => {
                  const isPayAtHotel = b.payment_id?.startsWith('pay_at_hotel') || b.payment_method === 'pay_at_hotel';
                  const commission = b.commission_amount || Math.round(b.room_price * 0.15);

                  return (
                    <div 
                      key={b.id} 
                      className={`p-4 rounded-2xl border transition-all ${
                        isPayAtHotel 
                          ? 'border-amber-200 bg-amber-50/20 hover:bg-amber-50/40' 
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              {b.booking_code}
                            </span>
                            <span className="text-xs font-extrabold text-slate-900">
                              {b.guest_name || 'Guest'}
                            </span>
                            {b.guest_phone && (
                              <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                {b.guest_phone}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-600">
                            <strong>{b.room?.name || 'Deluxe Room'}</strong> • {b.duration_hours}h Slot ({b.check_in_time} – {b.check_out_time}) on {b.check_in_date}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge 
                            variant={b.status === 'confirmed' ? 'blue' : b.status === 'checked_in' ? 'emerald' : 'slate'}
                            size="sm"
                          >
                            {b.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>

                      {/* Payment & Commission Highlight Bar */}
                      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-3 flex-wrap">
                          {isPayAtHotel ? (
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                🏨 Pay at Hotel
                              </span>
                              <span className="text-xs font-black text-slate-900">
                                Collect {formatCurrency(b.total_amount)}
                              </span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                b.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {b.payment_status === 'paid' ? '✓ Cash Collected' : 'Pending at Desk'}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                💳 Online Paid
                              </span>
                              <span className="text-xs font-black text-slate-900">
                                {formatCurrency(b.room_price)}
                              </span>
                            </div>
                          )}

                          {/* Commission Owed Indicator */}
                          {isPayAtHotel && (
                            <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                              SnapSlot 15% Commission: {formatCurrency(commission)} Due
                            </span>
                          )}
                        </div>

                        {/* Direct Action Controls */}
                        <div className="flex items-center gap-1.5">
                          {b.status === 'confirmed' && (
                            <button
                              onClick={() => updateBookingStatus(b.id, 'checked_in')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                            >
                              Check In
                            </button>
                          )}

                          {isPayAtHotel && b.payment_status !== 'paid' && (
                            <button
                              onClick={() => markCashCollected(b.id)}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                            >
                              Mark Cash Paid
                            </button>
                          )}

                          {b.status === 'checked_in' && (
                            <button
                              onClick={() => updateBookingStatus(b.id, 'checked_out')}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors"
                            >
                              Check Out
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: SnapSlot Commission Ledger & Settlement (1 Col) */}
          <div className="space-y-6">
            
            {/* Pay at Hotel Commission Card */}
            <div className="bg-white border-2 border-rose-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4" /> SnapSlot Commission Ledger
                </span>
                <span className="text-[10px] font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full">
                  15% Fixed
                </span>
              </div>

              <div className="p-4 bg-rose-50/60 rounded-2xl border border-rose-100 space-y-2">
                <span className="text-[11px] font-semibold text-rose-900 block">Total Due to SnapSlot:</span>
                <div className="text-3xl font-black text-rose-600">{formatCurrency(commissionOwedToSnapSlot)}</div>
                <p className="text-[11px] text-rose-700 leading-relaxed">
                  Calculated from <strong>{payAtHotelBookings.length}</strong> Pay at Hotel deliveries ({formatCurrency(totalPayAtHotelCollected)} cash collected by your reception desk).
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span>Gross Cash Collected:</span>
                  <strong className="text-slate-900">{formatCurrency(totalPayAtHotelCollected)}</strong>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span>Your Hotel Keeps:</span>
                  <strong className="text-emerald-700 font-bold">{formatCurrency(totalPayAtHotelCollected - commissionOwedToSnapSlot)} (85%)</strong>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span>SnapSlot Platform Share:</span>
                  <strong className="text-rose-600 font-bold">{formatCurrency(commissionOwedToSnapSlot)} (15%)</strong>
                </div>
              </div>

              <Button 
                variant="primary" 
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5 shadow-sm"
                onClick={() => setShowSettleModal(true)}
              >
                Settle Commission / Pay SnapSlot
              </Button>
            </div>

            {/* Properties Summary */}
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

        {/* Modal: Settle SnapSlot Commission */}
        {showSettleModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-lg font-bold text-slate-900">SnapSlot Partner Commission Settlement</h3>
                <button 
                  onClick={() => setShowSettleModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold"
                >
                  ✕
                </button>
              </div>

              {settledSuccess ? (
                <div className="py-6 text-center space-y-3">
                  <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
                  <h4 className="text-base font-bold text-slate-900">Settlement Request Submitted!</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Thank you! Your UTR/reference has been recorded. Our finance desk will verify and issue an invoice receipt within 2 hours.
                  </p>
                  <Button variant="primary" onClick={() => { setSettledSuccess(false); setShowSettleModal(false); }}>
                    Done
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-1">
                    <span className="text-xs font-bold uppercase text-rose-800">Amount Due to SnapSlot</span>
                    <div className="text-3xl font-black text-rose-600">{formatCurrency(commissionOwedToSnapSlot)}</div>
                    <span className="text-[11px] text-rose-700 block">15% Commission on Pay at Hotel bookings</span>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">SnapSlot UPI ID:</span>
                      <strong className="font-mono text-slate-900">snapslot.partner@icici</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bank Account:</span>
                      <strong className="font-mono text-slate-900">SnapSlot Technologies Pvt Ltd</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">IFSC Code:</span>
                      <strong className="font-mono text-slate-900">ICIC0000021</strong>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                      Bank Transfer Reference / UPI UTR No.
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 431289102451"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono"
                    />
                  </div>

                  <div className="pt-2 flex gap-3">
                    <Button variant="secondary" onClick={() => setShowSettleModal(false)} className="flex-1">
                      Cancel
                    </Button>
                    <Button 
                      variant="primary" 
                      className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold"
                      onClick={() => setSettledSuccess(true)}
                    >
                      Confirm Payment
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
