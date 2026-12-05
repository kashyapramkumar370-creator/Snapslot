import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  KeyRound, ArrowRight, MapPin, Phone, Navigation, Flag, CheckCircle2, AlertCircle
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { GuestIssueFlag } from '@/types';
import { formatCurrency, calculateCancellationRefund } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';

export const MyBookings: React.FC = () => {
  const { bookings, hotels, currentUser, cancelBooking, guestIssueFlags, raiseGuestIssueFlag } = useAppStore();
  const [activeTab, setActiveTab] = useState<'all' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled'>('all');

  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('Change of schedule / travel delay');
  const [refundPreview, setRefundPreview] = useState<any>(null);

  const [flaggingBooking, setFlaggingBooking] = useState<{
    hotelId: string;
    hotelName: string;
    bookingId?: string;
    bookingCode?: string;
  } | null>(null);
  const [issueType, setIssueType] = useState<GuestIssueFlag['issue_type']>('ac_cooling');
  const [issueMessage, setIssueMessage] = useState('');
  const [flagSuccessToast, setFlagSuccessToast] = useState<string | null>(null);

  const userBookings = bookings.filter(b => 
    currentUser && b.user_id === currentUser.id
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F4F1E9] flex flex-col items-center justify-center text-[#252923] p-4">
        <div className="max-w-md w-full bg-white border border-[#E8E5DD] rounded-3xl p-8 text-center shadow-xs space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#78816B]/15 text-[#78816B] flex items-center justify-center mx-auto">
            <KeyRound className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold font-serif text-[#252923]">Sign in to View Bookings</h2>
          <p className="text-xs text-[#70736B] font-medium leading-relaxed">
            Please log in with your customer account to access your digital QR passes, PINs, and booking history.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <Link to="/login">
              <Button variant="primary" className="w-full font-bold bg-[#252923] text-white">
                Log In to Account
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="secondary" className="w-full font-bold bg-white border-[#E8E5DD] text-[#252923]">
                Create New Account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredBookings = userBookings.filter(b => {
    if (activeTab === 'all') return true;
    if (activeTab === 'confirmed') return b.status === 'confirmed';
    if (activeTab === 'checked_in') return b.status === 'checked_in';
    if (activeTab === 'completed') return b.status === 'checked_out';
    if (activeTab === 'cancelled') return b.status === 'cancelled';
    return true;
  });

  const openCancelModal = (bookingId: string) => {
    const b = bookings.find(item => item.id === bookingId);
    if (!b) return;
    const checkInDateTime = new Date(`${b.check_in_date}T${b.check_in_time}:00`);
    const preview = calculateCancellationRefund(checkInDateTime, b.total_amount);
    setRefundPreview(preview);
    setCancellingBookingId(bookingId);
  };

  const handleConfirmCancel = () => {
    if (!cancellingBookingId) return;
    cancelBooking(cancellingBookingId, cancelReason);
    setCancellingBookingId(null);
  };

  const handleSubmitFlag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flaggingBooking || !issueMessage.trim()) return;
    raiseGuestIssueFlag({
      hotelId: flaggingBooking.hotelId,
      hotelName: flaggingBooking.hotelName,
      bookingId: flaggingBooking.bookingId,
      bookingCode: flaggingBooking.bookingCode,
      issueType,
      message: issueMessage,
    });
    setFlagSuccessToast(`Live flag sent to ${flaggingBooking.hotelName}! Hotel Partner sees it immediately.`);
    setIssueMessage('');
    setFlaggingBooking(null);
    window.setTimeout(() => setFlagSuccessToast(null), 5000);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {flagSuccessToast && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2.5 shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{flagSuccessToast}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black font-serif text-[#252923]">My Reservations & SecurePasses</h1>
            <p className="text-xs text-[#70736B] mt-1 font-medium">
              Access your digital check-in QR passes, PINs, or flag any stay issue live to the Hotel Partner.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {hotels.length > 0 && (
              <button
                type="button"
                onClick={() => setFlaggingBooking({
                  hotelId: hotels[0].id,
                  hotelName: hotels[0].name,
                })}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report Stay Problem (Live Flag)</span>
              </button>
            )}
            <Link to="/search">
              <Button variant="primary" size="sm" className="bg-[#252923] text-white font-bold">
                Book Another Space
              </Button>
            </Link>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-slate-200">
          {[
            { id: 'all', label: 'All Bookings' },
            { id: 'confirmed', label: 'Upcoming' },
            { id: 'checked_in', label: 'Currently Active' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <EmptyState
            title="No Bookings Found"
            description="You don't have any bookings matching the selected status."
            actionLabel="Explore Lucknow Stays"
            onAction={() => window.location.href = '/search'}
          />
        ) : (
          <div className="space-y-6">
            {filteredBookings.map(b => {
              const statusVariant = 
                b.status === 'confirmed' ? 'blue' :
                b.status === 'checked_in' ? 'emerald' :
                b.status === 'checked_out' ? 'slate' : 'rose';

              return (
                <div 
                  key={b.id}
                  className="bg-white border border-slate-200 rounded-3xl p-6 transition-all hover:border-slate-300 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-blue-600 tracking-wider">
                          {b.booking_code}
                        </span>
                        <Badge variant={statusVariant as any} size="sm">
                          {b.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{b.hotel?.name || 'SnapSlot Verified Stay'}</h3>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-slate-500 block font-medium">Total Amount</span>
                      <span className="text-base font-extrabold text-slate-900">{formatCurrency(b.total_amount)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-medium">
                    <div>
                      <span className="text-slate-400 block mb-0.5">Room & Capacity</span>
                      <span className="text-slate-800 font-bold">{b.room?.name || 'Deluxe Room'}</span>
                      <span className="text-slate-500 block">{b.guests_count} Guests</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block mb-0.5">Date & Time Slot</span>
                      <span className="text-slate-800 font-bold">{b.check_in_date}</span>
                      <span className="text-blue-600 font-bold block">{b.check_in_time} – {b.check_out_time} ({b.duration_hours}h)</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block mb-0.5">Check-in PIN</span>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-amber-700 text-sm">
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>{b.checkin_pin}</span>
                      </div>
                    </div>
                  </div>

                  {/* Hotel Contact & Directions — visible only after booking */}
                  {(b.status === 'confirmed' || b.status === 'checked_in') && b.hotel && (
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                        🔓 Hotel Contact & Directions (Unlocked)
                      </span>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>{b.hotel.address}, {b.hotel.area}, {b.hotel.city} - {b.hotel.pincode}</span>
                        </div>
                        {b.hotel.phone && (
                          <a href={`tel:${b.hotel.phone}`} className="flex items-center gap-1.5 text-blue-700 font-bold hover:underline">
                            <Phone className="w-3.5 h-3.5" />
                            <span>{b.hotel.phone}</span>
                          </a>
                        )}
                      </div>
                      {b.hotel.latitude && b.hotel.longitude && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${b.hotel.latitude},${b.hotel.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          Get Directions on Google Maps →
                        </a>
                      )}
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <Link to={`/confirmation/${b.id}`} className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1">
                        <span>
                          {b.booking_type === 'study' 
                            ? 'View Study Pod Voucher' 
                            : b.booking_type === 'gaming' 
                            ? 'View Gaming Station Pass' 
                            : 'Open SecurePass QR'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      {(!b.booking_type || b.booking_type === 'hotel') && (
                        <Link 
                          to="/partner/scanner" 
                          className="text-xs text-amber-700 hover:text-amber-900 font-bold flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200"
                          title="Simulate hotel front desk scanning this reservation"
                        >
                          <span>Reception Scan Test →</span>
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {(b.status === 'confirmed' || b.status === 'checked_in') && (
                        <button
                          type="button"
                          onClick={() => setFlaggingBooking({
                            hotelId: b.hotel_id,
                            hotelName: b.hotel?.name || 'SnapSlot Hotel',
                            bookingId: b.id,
                            bookingCode: b.booking_code,
                          })}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Report Problem (Live Flag)</span>
                        </button>
                      )}

                      {b.status === 'confirmed' && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => openCancelModal(b.id)}
                        >
                          Cancel Stay
                        </Button>
                      )}
                    </div>

                    {guestIssueFlags.filter(f => f.booking_id === b.id).map(flag => (
                      <div key={flag.id} className="w-full mt-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span className="font-semibold text-slate-700 truncate">Your Flag: “{flag.message}”</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                          flag.status === 'resolved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : flag.status === 'acknowledged'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                        }`}>
                          {flag.status === 'live_flag' ? 'Live Flagged' : flag.status}
                        </span>
                      </div>
                    ))}

                    {b.status === 'cancelled' && (
                      <div className="text-xs text-slate-600 font-medium">
                        Refund: <span className="text-emerald-600 font-bold">{formatCurrency(b.refund_amount || 0)}</span>
                        {b.wallet_coins_credited ? (
                          <span className="text-amber-700 ml-2 font-bold">+{b.wallet_coins_credited} Wallet Coins</span>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Live Issue Flag Modal */}
        <Modal
          isOpen={!!flaggingBooking}
          onClose={() => setFlaggingBooking(null)}
          title="Report Live Problem to Hotel Partner"
          description="Whatever you write here will immediately flag the Hotel Partner's live dashboard."
        >
          {flaggingBooking && (
            <form onSubmit={handleSubmitFlag} className="space-y-4">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-900 font-semibold">
                Property: <strong>{flaggingBooking.hotelName}</strong>
                {flaggingBooking.bookingCode && (
                  <span className="ml-2 font-mono text-rose-700">({flaggingBooking.bookingCode})</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Select Problem Type
                </label>
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value as GuestIssueFlag['issue_type'])}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold"
                >
                  <option value="ac_cooling">AC / Cooling Issue (Urgent)</option>
                  <option value="checkin_delay">Check-in / Reception Delay (Urgent)</option>
                  <option value="cleanliness">Room / Washroom Cleanliness</option>
                  <option value="wifi_power">Wi-Fi / Power Backup</option>
                  <option value="water_amenities">Water / Towels / Amenities</option>
                  <option value="other">Other Problem</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Describe Your Problem
                </label>
                <textarea
                  required
                  rows={3}
                  value={issueMessage}
                  onChange={(e) => setIssueMessage(e.target.value)}
                  placeholder="Write what happened (e.g. Room 204 AC is not cooling, need quick help)..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-200"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Button type="button" variant="secondary" onClick={() => setFlaggingBooking(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" className="font-bold">
                  Send Live Flag Now
                </Button>
              </div>
            </form>
          )}
        </Modal>

        {/* Modal */}
        <Modal
          isOpen={!!cancellingBookingId}
          onClose={() => setCancellingBookingId(null)}
          title="Cancel Hourly Reservation"
          description="Review your refund tier before confirming cancellation."
        >
          {refundPreview && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-2 font-medium">
                <div className="text-slate-900 font-bold text-sm">SnapSlot Refund Tier Applied:</div>
                <p className="text-slate-600">{refundPreview.description}</p>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold">
                  <span>Cash Refund:</span>
                  <span className="text-emerald-600 text-sm">{formatCurrency(refundPreview.refundCash)}</span>
                </div>
                {refundPreview.walletCoins > 0 && (
                  <div className="flex justify-between font-bold">
                    <span>Wallet Coins Credited:</span>
                    <span className="text-amber-700 text-sm">+{refundPreview.walletCoins} Coins (valid 6 mos)</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Reason for Cancellation
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-medium"
                >
                  <option value="Train / Bus delayed">Train / Bus delayed or rescheduled</option>
                  <option value="Exam centre changed">Exam centre changed or cancelled</option>
                  <option value="Change of plans">Change of travel itinerary</option>
                  <option value="Other">Other reason</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button variant="secondary" onClick={() => setCancellingBookingId(null)}>
                  Keep Booking
                </Button>
                <Button variant="danger" onClick={handleConfirmCancel}>
                  Confirm Cancellation
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};
