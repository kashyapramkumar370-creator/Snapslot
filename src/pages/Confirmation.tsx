import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { 
  CheckCircle2, MapPin, KeyRound, ArrowRight, Printer, 
  QrCode, Copy, Check, ShieldCheck, Sparkles, User, Phone,
  Wifi, Monitor, BookOpen, Gamepad2, Info, Navigation
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export const Confirmation: React.FC = () => {
  const { bookingId, id } = useParams<{ bookingId?: string; id?: string }>();
  const activeId = bookingId || id;
  const { bookings, hotels, rooms } = useAppStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedPin, setCopiedPin] = useState(false);

  const booking = bookings.find(b => b.id === activeId || b.booking_code === activeId) || bookings[0];
  const hotel = hotels.find(h => h.id === booking?.hotel_id) || booking?.hotel;
  const room = rooms.find(r => r.id === booking?.room_id) || booking?.room;

  const isHotel = !booking?.booking_type || booking?.booking_type === 'hotel';
  const isCheckedIn = booking?.status === 'checked_in' || booking?.qr_token_redeemed;

  useEffect(() => {
    if (isHotel && !isCheckedIn && canvasRef.current) {
      // 256-bit Opaque Token verification URL — ZERO PII stored in QR payload
      const opaquePayload = booking.qr_token 
        ? `https://snapslot.com/express-pass/verify?token=${booking.qr_token}`
        : `https://snapslot.com/express-pass/verify?token=${booking.booking_code}`;

      QRCode.toCanvas(canvasRef.current, opaquePayload, {
        width: 190,
        margin: 1,
        color: {
          dark: '#0f172a',
          light: '#FFFFFF'
        }
      }, (err) => {
        if (err) console.error('Failed to render QR', err);
      });
    }
  }, [booking, isHotel, isCheckedIn]);

  if (!booking || !hotel || !room) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-900 p-4">
        <h2 className="text-xl font-bold mb-2">Reservation Not Found</h2>
        <Link to="/my-bookings"><Button variant="primary">Go to My Bookings</Button></Link>
      </div>
    );
  }

  const copyPin = () => {
    navigator.clipboard.writeText(booking.checkin_pin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2000);
  };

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
            Reservation Confirmed!
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-md mx-auto">
            Payment verified. Your {isHotel ? 'hourly hotel room' : (booking.booking_type === 'study' ? 'study library pod' : 'gaming battle station')} is locked and ready.
          </p>
        </div>

        {/* ── BOARDING-PASS STYLE SECUREPASS CARD ── */}
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-md">
          
          {/* Card Top Banner */}
          <div className="bg-slate-900 text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400 block mb-1">
                {isHotel ? 'SnapSlot SecurePass · Single-Use Hotel QR' : 'SnapSlot Space Access Pass · Reference Voucher'}
              </span>
              <span className="text-2xl sm:text-3xl font-mono font-black text-white tracking-widest">
                {booking.booking_code}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1.5 bg-blue-600/30 text-blue-200 rounded-full text-xs font-bold uppercase tracking-wider border border-blue-400/40 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                {booking.payment_status === 'pending' ? 'Pay at Hotel' : 'Verified & Paid'}
              </span>
              {isCheckedIn && (
                <span className="px-3.5 py-1.5 bg-emerald-500/20 text-emerald-300 rounded-full text-xs font-bold uppercase tracking-wider border border-emerald-400/40 flex items-center gap-1.5">
                  Checked In
                </span>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            
            {/* ── CONDITIONAL SECTION: HOTEL QR VS REDEEMED VS STUDY/GAMING ── */}
            {isHotel ? (
              isCheckedIn ? (
                /* REDEEMED / DISMISSED STATE */
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
                  <div className="w-24 h-24 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-700 flex flex-col items-center justify-center shrink-0">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mb-1" />
                    <span className="text-[9px] font-black uppercase tracking-wider">Redeemed</span>
                  </div>

                  <div className="space-y-2 text-center sm:text-left flex-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      Single-Use QR Token Dismissed
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Guest Checked In Successfully
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      This QR code was verified by hotel front-desk staff and permanently dismissed. Your room key has been handed over.
                    </p>
                    {booking.check_in_timestamp && (
                      <p className="text-[11px] text-slate-500 font-mono">
                        Check-in Time: {new Date(booking.check_in_timestamp).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                /* ACTIVE HOTEL QR CODE & PIN ROW */
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
                  <div className="p-3 bg-white border border-slate-200 rounded-2xl shrink-0 shadow-xs">
                    <canvas ref={canvasRef} className="w-44 h-44 rounded-xl" />
                  </div>

                  <div className="space-y-4 text-center sm:text-left flex-1">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Front-Desk Check-in PIN
                      </span>
                      <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-xs">
                        <KeyRound className="w-5 h-5 text-blue-600" />
                        <span className="text-2xl font-mono font-black text-slate-900 tracking-widest">
                          {booking.checkin_pin}
                        </span>
                        <button
                          type="button"
                          onClick={copyPin}
                          className="p-1 text-slate-400 hover:text-slate-900 rounded-md hover:bg-slate-100"
                          title="Copy PIN"
                        >
                          {copiedPin ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Guest Identity Card in QR */}
                    <div className="p-3 bg-white rounded-xl border border-slate-200 text-left space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-blue-600" /> Guest:
                        </span>
                        <span className="font-bold text-slate-900">{booking.guest_name || 'SnapSlot Guest'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Govt ID:
                        </span>
                        <span className="font-bold text-blue-700">To be verified at check-in</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                      Show this dynamic QR to hotel reception. The token is single-use and will be automatically dismissed upon check-in.
                    </p>

                    {/* Fast Reception Scanner Trigger for testing */}
                    <div className="pt-1">
                      <Link 
                        to="/partner/scanner"
                        className="inline-flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-800 underline"
                      >
                        <QrCode className="w-3.5 h-3.5 text-blue-600" />
                        <span>Hotel Reception: Scan & Check-in Guest →</span>
                      </Link>
                    </div>
                  </div>
                </div>
              )
            ) : (
              /* ── STUDY OR GAMING PASS (ZERO QR CODE) ── */
              <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
                <div className="w-24 h-24 rounded-2xl bg-blue-100 border border-blue-200 text-blue-700 flex flex-col items-center justify-center shrink-0">
                  {booking.booking_type === 'study' ? (
                    <BookOpen className="w-10 h-10 text-blue-600 mb-1" />
                  ) : (
                    <Gamepad2 className="w-10 h-10 text-indigo-600 mb-1" />
                  )}
                  <span className="text-[9px] font-black uppercase tracking-wider">
                    {booking.booking_type === 'study' ? 'Study Pod' : 'Rig Pass'}
                  </span>
                </div>

                <div className="space-y-3 text-center sm:text-left flex-1">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                      Station Access Code
                    </span>
                    <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-xs">
                      <KeyRound className="w-5 h-5 text-blue-600" />
                      <span className="text-2xl font-mono font-black text-slate-900 tracking-widest">
                        {booking.checkin_pin}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-left">
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-xs">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Assigned Space</span>
                      <span className="font-bold text-slate-900">{room.name}</span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-xs">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">High-Speed Wi-Fi</span>
                      <span className="font-mono font-bold text-blue-600">SnapSlot_Fiber_1G</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 font-medium">
                    Show your booking code <span className="font-mono font-bold text-slate-900">{booking.booking_code}</span> to the floor manager upon entry. No QR scanning required.
                  </p>
                </div>
              </div>
            )}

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
                {booking.payment_status === 'pending' ? 'Amount to Pay at Hotel Reception:' : 'Total Amount Paid via QR:'}
              </span>
              <span className="text-xl font-bold font-serif text-slate-900">{formatCurrency(booking.total_amount)}</span>
            </div>

          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button 
            variant="secondary" 
            onClick={handlePrint} 
            className="w-full sm:w-auto bg-white border-slate-200 text-slate-900 font-bold hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save Pass</span>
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
