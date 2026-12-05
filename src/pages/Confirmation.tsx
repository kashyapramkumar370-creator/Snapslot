import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Phone, Navigation, Printer, ArrowRight, Flag } from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { GuestIssueFlag } from '@/types';

export const Confirmation: React.FC = () => {
  const { bookingId, id } = useParams<{ bookingId?: string; id?: string }>();
  const activeId = bookingId || id;
  const { bookings, hotels, rooms, raiseGuestIssueFlag } = useAppStore();
  const [issueType, setIssueType] = useState<GuestIssueFlag['issue_type']>('checkin_delay');
  const [issueText, setIssueText] = useState('');
  const [flagSent, setFlagSent] = useState(false);

  const booking = bookings.find(b => b.id === activeId || b.booking_code === activeId) || bookings[0];
  const hotel = hotels.find(h => h.id === booking?.hotel_id) || booking?.hotel;
  const room = rooms.find(r => r.id === booking?.room_id) || booking?.room;

  if (!booking || !hotel || !room) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-900 p-4">
        <h2 className="text-xl font-bold mb-2">Reservation Not Found</h2>
        <Link to="/my-bookings"><Button variant="primary">Go to My Bookings</Button></Link>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header Toast */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 rounded-full bg-emerald-100 text-emerald-800 mb-2 shadow-xs">
            <CheckCircle2 className="w-9 h-9 text-emerald-600" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-serif text-slate-900">
            Reservation Created
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-md mx-auto">
            {booking.payment_status === 'pending'
              ? 'No online payment was collected. Pay at the property only if the venue confirms that option.'
              : 'Review the booking details below. Contact the property if anything needs correction.'}
          </p>
        </div>

        {/* Booking reference card; entry credentials are deferred. */}
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-md">
          
          {/* Card Top Banner */}
          <div className="bg-slate-900 text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400 block mb-1">
                Booking reference · not a check-in credential
              </span>
              <span className="text-2xl sm:text-3xl font-mono font-black text-white tracking-widest">
                {booking.booking_code}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1.5 bg-blue-600/30 text-blue-200 rounded-full text-xs font-bold uppercase tracking-wider border border-blue-400/40 flex items-center gap-1.5">
                {booking.payment_status === 'pending' ? 'Payment due at property' : 'Payment status on record'}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Reservation reference</div>
              <div className="text-2xl font-mono font-black text-slate-900 tracking-widest">{booking.booking_code}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                SecurePass QR and check-in PIN are currently disabled. This reference does not verify payment or authorize entry; contact the property for check-in instructions.
              </p>
            </div>

            {/* Venue & Room Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Property</span>
                <h3 className="text-lg font-bold text-slate-900 font-serif">{hotel.name}</h3>
                <p className="text-xs text-slate-600 flex items-center gap-1 mt-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  {hotel.address}, {hotel.area}, {hotel.city}
                </p>
                {hotel.phone && (
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-1 font-medium">
                    <Phone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <a href={`tel:${hotel.phone}`} className="text-blue-700 font-bold hover:underline">{hotel.phone}</a>
                  </p>
                )}
                {hotel.latitude && hotel.longitude && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${hotel.latitude},${hotel.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 mt-2"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Get Directions →
                  </a>
                )}
              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Unit Reserved</span>
                <h4 className="text-base font-bold text-slate-900">{room.name}</h4>
                <p className="text-xs text-slate-500 mt-1 font-medium">{room.bed_type} • Up to {room.capacity} Guests</p>
              </div>
            </div>

            {/* Timings */}
            <div className="p-4 bg-slate-50 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs border border-slate-200">
              <div>
                <span className="text-slate-500 block font-medium">Check-in Slot</span>
                <span className="text-slate-900 font-bold text-sm">{booking.check_in_date}</span>
                <span className="text-blue-600 font-bold block mt-0.5">{booking.check_in_time}</span>
              </div>

              <div>
                <span className="text-slate-500 block font-medium">Check-out Slot</span>
                <span className="text-slate-900 font-bold text-sm">{booking.check_in_date}</span>
                <span className="text-blue-600 font-bold block mt-0.5">{booking.check_out_time}</span>
              </div>

              <div>
                <span className="text-slate-500 block font-medium">Duration</span>
                <span className="text-slate-900 font-black text-sm block mt-0.5">
                  {booking.duration_hours} Hours
                </span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs font-medium border-t border-slate-200">
              <span className="text-slate-500">
                {booking.payment_status === 'pending' ? 'Amount due at property:' : 'Payment amount on record:'}
              </span>
              <span className="text-xl font-bold font-serif text-slate-900">{formatCurrency(booking.total_amount)}</span>
            </div>

          </div>
        </div>

        {/* Live Customer Problem Flag Box */}
        <div className="bg-rose-50/70 border border-rose-200 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Flag className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Facing any problem at the property?</h3>
              <p className="text-xs text-slate-600">Write it below — it will immediately raise a live flag on the Hotel Partner&apos;s dashboard.</p>
            </div>
          </div>
          {flagSent ? (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Live flag sent to {hotel.name}! The hotel partner desk has been alerted.</span>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!issueText.trim()) return;
                raiseGuestIssueFlag({
                  hotelId: hotel.id,
                  hotelName: hotel.name,
                  bookingId: booking.id,
                  bookingCode: booking.booking_code,
                  issueType,
                  message: issueText,
                });
                setIssueText('');
                setFlagSent(true);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value as GuestIssueFlag['issue_type'])}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="checkin_delay">Check-in Delay</option>
                  <option value="ac_cooling">AC / Cooling Issue</option>
                  <option value="cleanliness">Room Cleanliness</option>
                  <option value="wifi_power">Wi-Fi / Power</option>
                  <option value="water_amenities">Water / Amenities</option>
                  <option value="other">Other Problem</option>
                </select>
                <input
                  type="text"
                  required
                  value={issueText}
                  onChange={(e) => setIssueText(e.target.value)}
                  placeholder="Write your problem (e.g., reception delay, room AC issue)..."
                  className="sm:col-span-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-400"
                />
              </div>
              <Button type="submit" variant="danger" size="sm" className="font-bold">
                Send Live Flag to Hotel Partner
              </Button>
            </form>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button 
            variant="secondary" 
            onClick={handlePrint} 
            className="w-full sm:w-auto bg-white border-slate-200 text-slate-900 font-bold hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" />
            <span>Print reservation</span>
          </Button>

          <Link to="/my-bookings" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold">
              <span>View All Reservations</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

      </div>
    </div>
  );
};
