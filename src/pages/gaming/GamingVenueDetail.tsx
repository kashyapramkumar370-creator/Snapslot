import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ChevronRight, MapPin, Star, Cpu, ShieldCheck, 
  Gamepad2, Tv, Zap, Clock, AlertCircle, Check 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency, calculateCheckoutTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { AuthRequiredModal } from '@/components/auth/AuthRequiredModal';

export const GamingVenueDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { gamingVenues, rooms, currentUser, createBookingHold } = useAppStore();

  const venue = gamingVenues.find(v => v.id === id) || gamingVenues[0];

  const [selectedStationId, setSelectedStationId] = useState<string>(venue.stations[0]?.id || 'stn-01');
  const [selectedDuration, setSelectedDuration] = useState<number>(2);
  const [gameDate, setGameDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState<string>('14:00');
  const [activeImgIdx, setActiveImgIdx] = useState<number>(0);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const selectedStation = venue.stations.find(s => s.id === selectedStationId) || venue.stations[0];
  const totalPrice = (selectedStation?.hourlyRate || 99) * selectedDuration;
  const checkoutTime = calculateCheckoutTime(startTime, selectedDuration as any);

  const executeBookGaming = () => {
    const demoRoomId = rooms[0]?.id || 'rm-001';
    const res = createBookingHold(demoRoomId, gameDate, startTime, (selectedDuration <= 2 ? 2 : selectedDuration <= 4 ? 4 : selectedDuration <= 6 ? 6 : 12) as any);
    if (res.success && res.hold) {
      navigate(`/checkout/${res.hold.id}`);
    } else {
      setHoldError(res.error || 'Station unavailable for selected time slot.');
    }
  };

  const handleBookGaming = () => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }
    executeBookGaming();
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#70736B] font-medium">
          <Link to="/" className="hover:text-[#252923]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/gaming" className="hover:text-[#252923]">Gaming Zones</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#252923] font-bold truncate">{venue.name}</span>
        </div>

        {/* Venue Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#C47759]/15 text-[#C47759] text-xs font-bold border border-[#C47759]/30">
                {venue.area}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#252923] text-xs font-bold border border-[#E8E5DD] flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#78816B]" /> Verified eSports Hub
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black font-serif text-[#252923]">{venue.name}</h1>
            <p className="text-xs sm:text-sm text-[#70736B] flex items-center gap-1.5 mt-1 font-medium">
              <MapPin className="w-4 h-4 text-[#78816B] shrink-0" />
              {venue.address}, {venue.city} · {venue.opening_hours}
            </p>
          </div>

          <div className="px-4 py-2.5 bg-white rounded-2xl border border-[#E8E5DD] shadow-xs flex items-center gap-3 shrink-0">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            <div>
              <span className="text-base font-extrabold text-[#252923] block leading-none">{venue.rating} / 5.0</span>
              <span className="text-[10px] text-[#70736B]">{venue.review_count} gamer reviews</span>
            </div>
          </div>
        </div>

        {/* Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 h-[340px] sm:h-[400px] rounded-3xl overflow-hidden bg-[#252923] border border-[#E8E5DD]">
            <img src={venue.images[activeImgIdx] || venue.images[0]} alt="" className="w-full h-full object-cover" />
          </div>
          <div className="flex md:flex-col gap-3 overflow-x-auto">
            {venue.images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImgIdx(idx)}
                className={`relative h-28 md:h-30 shrink-0 md:w-full rounded-2xl overflow-hidden border-2 transition-all ${
                  activeImgIdx === idx ? 'border-[#C47759] ring-2 ring-[#C47759]/30' : 'border-transparent opacity-80'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* ── 2-COLUMN HARDWARE STATION PICKER ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Station Selector (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E8E5DD] p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h2 className="text-xl font-bold font-serif text-[#252923]">Select Hardware & Battle Station</h2>
              <p className="text-xs text-[#70736B] mt-0.5">
                Every station is sanitized, preloaded with latest game updates, and equipped with mechanical keyboards & 240Hz/120Hz displays.
              </p>
            </div>

            <div className="space-y-4">
              {venue.stations.map(station => {
                const isSelected = selectedStationId === station.id;
                return (
                  <div
                    key={station.id}
                    onClick={() => setSelectedStationId(station.id)}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                      isSelected 
                        ? 'border-[#C47759] bg-[#C47759]/5 shadow-sm' 
                        : 'border-[#E8E5DD] bg-white hover:border-[#C47759]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
                          isSelected ? 'bg-[#C47759] text-white' : 'bg-[#F4F1E9] text-[#70736B]'
                        }`}>
                          <Gamepad2 className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-[#252923]">{station.name}</h4>
                          <span className="text-[11px] text-[#70736B] block font-mono">{station.specs}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-base font-extrabold text-[#C47759] font-mono">{formatCurrency(station.hourlyRate)}</span>
                        <span className="text-[10px] text-[#70736B] block">/ hour</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#E8E5DD] flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="text-[#70736B] font-bold">Preloaded:</span>
                      {station.popularGames.map((g, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-md bg-[#F4F1E9] text-[#252923] font-medium">
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Time Slot & Checkout (5 Cols) */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E8E5DD] p-6 shadow-sm space-y-6 sticky top-28">
            <h3 className="text-base font-bold text-[#252923] border-b border-[#E8E5DD] pb-3 font-serif">
              Session Configuration
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                  Gaming Date
                </label>
                <input
                  type="date"
                  value={gameDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setGameDate(e.target.value)}
                  className="w-full bg-[#F4F1E9]/60 border border-[#E8E5DD] rounded-xl px-3 py-2 text-sm font-bold text-[#252923]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-[#F4F1E9]/60 border border-[#E8E5DD] rounded-xl px-3 py-2 text-sm font-bold text-[#252923]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1.5">
                  Play Duration
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 5].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDuration(d)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-colors ${
                        selectedDuration === d 
                          ? 'bg-[#C47759] border-[#C47759] text-white shadow-xs' 
                          : 'bg-[#F4F1E9]/50 border-[#E8E5DD] text-[#252923] hover:border-[#C47759]'
                      }`}
                    >
                      {d}h
                    </button>
                  ))}
                </div>
              </div>

              {/* Slot Summary */}
              <div className="p-4 bg-[#F4F1E9]/60 rounded-2xl border border-[#E8E5DD] text-xs text-[#252923] space-y-1.5 font-medium">
                <div className="flex justify-between">
                  <span className="text-[#70736B]">Hardware:</span>
                  <span className="font-bold">{selectedStation.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#70736B]">Time Window:</span>
                  <span className="font-bold">{startTime} – {checkoutTime} ({selectedDuration}h)</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#E8E5DD] font-bold">
                  <span>Payable Total:</span>
                  <span className="text-base text-[#252923] font-serif">{formatCurrency(totalPrice)}</span>
                </div>
              </div>

              {holdError && (
                <div className="p-3 bg-rose-50 text-rose-800 text-xs rounded-xl font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{holdError}</span>
                </div>
              )}

              <Button
                variant="primary"
                size="lg"
                onClick={handleBookGaming}
                className="w-full bg-[#252923] hover:bg-black text-white font-bold text-sm shadow-md"
              >
                Hold {selectedStation.name} & Checkout
              </Button>
            </div>
          </div>

        </div>

        <AuthRequiredModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => {
            setIsAuthModalOpen(false);
            executeBookGaming();
          }}
          title="Sign in to Book Gaming Station"
          subtitle={`Please log in or create an account to reserve ${selectedStation.name} at ${venue.name}.`}
        />
      </div>
    </div>
  );
};
