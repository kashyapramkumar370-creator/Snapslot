import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MapPin, Users, Check, Clock, ChevronRight, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency, calculateCheckoutTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { BookingDuration } from '@/types';
import { AuthRequiredModal } from '@/components/auth/AuthRequiredModal';

export const RoomDetail: React.FC = () => {
  const { id, roomId } = useParams<{ id: string; roomId: string }>();
  const navigate = useNavigate();
  const { hotels, rooms, currentUser, searchFilters, setSearchFilters, createBookingHold } = useAppStore();

  const hotel = hotels.find(h => h.id === id);
  const room = rooms.find(r => r.id === roomId);

  const [duration, setDuration] = useState<BookingDuration>(searchFilters.duration || 4);
  const [date, setDate] = useState(searchFilters.date || new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(searchFilters.time || '12:00');
  const [error, setError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    setSearchFilters({ date, time, duration });
  }, [date, time, duration, setSearchFilters]);

  if (!hotel || !room) {
    return (
      <div className="min-h-screen bg-[#080C14] flex flex-col items-center justify-center text-white p-4">
        <h2 className="text-xl font-bold mb-4">Room or Hotel Not Found</h2>
        <Link to="/search"><Button variant="primary">Back to Search</Button></Link>
      </div>
    );
  }

  const rateKey = `hours_${duration}` as keyof typeof room.hourly_rates;
  const price = room.hourly_rates[rateKey] || 999;
  const checkoutTime = calculateCheckoutTime(time, duration);

  const executeBook = () => {
    setError(null);
    const res = createBookingHold(room.id, date, time, duration);
    if (!res.success) {
      setError(res.error || 'This slot is no longer available.');
      return;
    }
    navigate(`/checkout/${res.hold?.id}`);
  };

  const handleBook = () => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }
    executeBook();
  };

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
          <Link to={`/hotel/${hotel.id}`} className="hover:text-white flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to {hotel.name}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-[#0E1424] border border-[#1E293B] rounded-3xl p-6 sm:p-8">
          {/* Room Photos */}
          <div className="space-y-3">
            <div className="h-72 sm:h-96 rounded-2xl overflow-hidden bg-[#131B2E]">
              <img src={room.images[0] || hotel.images[0]} alt={room.name} className="w-full h-full object-cover" />
            </div>
          </div>

          {/* Details & Slot Picker */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">{hotel.name}</span>
                <span className="px-2.5 py-1 bg-[#131B2E] border border-[#1E293B] rounded-lg text-xs font-semibold text-slate-300">
                  {room.bed_type}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">{room.name}</h1>
              <p className="text-xs text-slate-400 flex items-center gap-2 mb-6">
                <Users className="w-4 h-4 text-slate-500" /> Up to {room.capacity} Guests
                <span>•</span>
                <Clock className="w-4 h-4 text-slate-500" /> Hourly Slot Reservation
              </p>

              {/* Duration Buttons */}
              <div className="mb-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Select Stay Duration
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {([1, 2, 3, 4, 6, 12, 24] as const).map(d => (
                    <button
                      key={d}
                      onClick={() => setDuration(d)}
                      className={`p-2 rounded-xl text-center border transition-all ${
                        duration === d
                          ? 'bg-blue-600 border-blue-500 text-white font-bold'
                          : 'bg-[#131B2E] border-[#1E293B] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-xs">{d === 24 ? '24h Full' : `${d}h`}</div>
                      <div className="text-[10px] opacity-75">₹{room.hourly_rates[`hours_${d}`] || (d * 300)}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Slot DateTime Pickers */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Check-in Date</label>
                  <input
                    type="date"
                    value={date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-[#131B2E] border border-[#1E293B] rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-[#131B2E] border border-[#1E293B] rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Amenities */}
              <div className="space-y-2 mb-6">
                <p className="text-xs font-semibold uppercase text-slate-400">Included Amenities</p>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
                  {room.amenities.map((a, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{a}</span>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center gap-2 mb-4">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Bottom Bar: Price & Book */}
            <div className="pt-6 border-t border-[#1E293B] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400">
                  {date} ({time} – {checkoutTime})
                </div>
                <div className="text-2xl font-bold text-white">
                  {formatCurrency(price)}
                  <span className="text-xs font-normal text-slate-400 ml-1">+ taxes</span>
                </div>
              </div>

              <Button variant="primary" size="lg" onClick={handleBook}>
                Book Room Slot
              </Button>
            </div>
          </div>
        </div>

        <AuthRequiredModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => {
            setIsAuthModalOpen(false);
            executeBook();
          }}
          title="Sign in to Lock Your Room"
          subtitle={`Please log in or create an account to reserve ${room.name} at ${hotel.name}.`}
        />
      </div>
    </div>
  );
};
