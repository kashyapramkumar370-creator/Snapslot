import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ChevronRight, MapPin, Star, VolumeX, ShieldCheck, 
  Wifi, Coffee, Check, Clock, AlertCircle, ArrowLeft, 
  Monitor, Zap, User 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency, calculateCheckoutTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { AuthRequiredModal } from '@/components/auth/AuthRequiredModal';

export const StudySpaceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { studySpaces, rooms, currentUser, createBookingHold } = useAppStore();

  const space = studySpaces.find(s => s.id === id) || studySpaces[0];

  const [selectedSeatId, setSelectedSeatId] = useState<string>(space.seats.find(s => s.status === 'available')?.id || 'st-01');
  const [selectedDuration, setSelectedDuration] = useState<number>(4);
  const [studyDate, setStudyDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState<string>('10:00');
  const [activeImgIdx, setActiveImgIdx] = useState<number>(0);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const selectedSeat = space.seats.find(s => s.id === selectedSeatId);
  const totalPrice = space.hourly_rate * selectedDuration;
  const checkoutTime = calculateCheckoutTime(startTime, selectedDuration as any);

  const executeReserveSeat = () => {
    // Map to first available demo room hold so checkout pipeline works seamlessly
    const demoRoomId = rooms[0]?.id || 'rm-001';
    const res = createBookingHold(demoRoomId, studyDate, startTime, (selectedDuration <= 2 ? 2 : selectedDuration <= 4 ? 4 : selectedDuration <= 6 ? 6 : 12) as any);
    if (res.success && res.hold) {
      navigate(`/checkout/${res.hold.id}`);
    } else {
      setHoldError(res.error || 'Seat unavailable for this slot.');
    }
  };

  const handleReserveSeat = () => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }
    executeReserveSeat();
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#70736B] font-medium">
          <Link to="/" className="hover:text-[#252923]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/study" className="hover:text-[#252923]">Study Spaces</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#252923] font-bold truncate">{space.name}</span>
        </div>

        {/* Venue Title & Badges */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#78816B]/15 text-[#78816B] text-xs font-bold border border-[#78816B]/30">
                {space.area}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#252923] text-xs font-bold border border-[#E8E5DD] flex items-center gap-1">
                <VolumeX className="w-3.5 h-3.5 text-[#C47759]" /> {space.quiet_level}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black font-serif text-[#252923]">{space.name}</h1>
            <p className="text-xs sm:text-sm text-[#70736B] flex items-center gap-1.5 mt-1 font-medium">
              <MapPin className="w-4 h-4 text-[#78816B] shrink-0" />
              {space.address}, {space.city} · {space.opening_hours}
            </p>
          </div>

          <div className="px-4 py-2.5 bg-white rounded-2xl border border-[#E8E5DD] shadow-xs flex items-center gap-3 shrink-0">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
            <div>
              <span className="text-base font-extrabold text-[#252923] block leading-none">{space.rating} / 5.0</span>
              <span className="text-[10px] text-[#70736B]">{space.review_count} verified reviews</span>
            </div>
          </div>
        </div>

        {/* Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 h-[340px] sm:h-[400px] rounded-3xl overflow-hidden bg-[#252923] border border-[#E8E5DD]">
            <img src={space.images[activeImgIdx] || space.images[0]} alt="" className="w-full h-full object-cover" />
          </div>
          <div className="flex md:flex-col gap-3 overflow-x-auto">
            {space.images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImgIdx(idx)}
                className={`relative h-28 md:h-30 shrink-0 md:w-full rounded-2xl overflow-hidden border-2 transition-all ${
                  activeImgIdx === idx ? 'border-[#78816B] ring-2 ring-[#78816B]/30' : 'border-transparent opacity-80'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* ── 2-COLUMN BOOKING & SEAT MAP ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Visual Seat Selection Map (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E8E5DD] p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <h2 className="text-xl font-bold font-serif text-[#252923]">Interactive Seat & Cabin Layout</h2>
              <p className="text-xs text-[#70736B] mt-0.5">
                Click any available green seat below to select your specific study pod.
              </p>
            </div>

            {/* Seat Map Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#70736B] pt-2 pb-4 border-b border-[#E8E5DD]">
              <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-md bg-emerald-100 border border-emerald-400" /> Available</span>
              <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-md bg-[#252923] text-white" /> Selected</span>
              <span className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-md bg-[#E8E5DD] border border-slate-300" /> Reserved / Occupied</span>
            </div>

            {/* Visual Floor Grid */}
            <div className="p-6 bg-[#F4F1E9]/70 rounded-2xl border border-[#E8E5DD] space-y-6">
              
              {/* Silent Cabins Row */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#70736B] block mb-3">
                  Acoustic Private Cabins (Silent Zone)
                </span>
                <div className="grid grid-cols-3 gap-3">
                  {space.seats.filter(s => s.type === 'silent_cabin').map(seat => {
                    const isSelected = selectedSeatId === seat.id;
                    const isBooked = seat.status === 'booked';
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setSelectedSeatId(seat.id)}
                        className={`p-3.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-between gap-2 ${
                          isBooked 
                            ? 'bg-slate-200/80 border-slate-300 text-slate-400 cursor-not-allowed opacity-60' 
                            : isSelected 
                              ? 'bg-[#252923] border-[#252923] text-white shadow-md scale-102' 
                              : 'bg-white border-emerald-300 hover:border-emerald-500 text-[#252923] shadow-xs'
                        }`}
                      >
                        <span className="text-xs font-mono font-bold">{seat.number}</span>
                        <div className="flex items-center gap-1 text-[10px]">
                          {seat.hasMonitor && <Monitor className="w-3 h-3 text-[#C47759]" />}
                          <Zap className="w-3 h-3 text-amber-500" />
                        </div>
                        <span className="text-[9px] uppercase font-bold opacity-80">
                          {isBooked ? 'Occupied' : isSelected ? 'Selected' : 'Cabin'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Individual Library Desks */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#70736B] block mb-3">
                  Individual Work Desks & Reading Pods
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {space.seats.filter(s => s.type === 'individual_desk' || s.type === 'library_pod').map(seat => {
                    const isSelected = selectedSeatId === seat.id;
                    const isBooked = seat.status === 'booked';
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setSelectedSeatId(seat.id)}
                        className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-between gap-1.5 ${
                          isBooked 
                            ? 'bg-slate-200/80 border-slate-300 text-slate-400 cursor-not-allowed opacity-60' 
                            : isSelected 
                              ? 'bg-[#252923] border-[#252923] text-white shadow-md scale-102' 
                              : 'bg-white border-emerald-300 hover:border-emerald-500 text-[#252923] shadow-xs'
                        }`}
                      >
                        <span className="text-xs font-mono font-bold">{seat.number}</span>
                        <Zap className="w-3 h-3 text-amber-500" />
                        <span className="text-[9px] uppercase font-bold opacity-80">
                          {isBooked ? 'Booked' : isSelected ? 'Selected' : 'Desk'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Selected Seat Details Banner */}
            {selectedSeat && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-950 font-medium">
                <div>
                  <span className="font-bold text-sm block">Selected Pod: {selectedSeat.number}</span>
                  <span className="text-[11px] text-emerald-800">
                    {selectedSeat.type === 'silent_cabin' ? 'Sound-Insulated Private Cabin' : 'Individual Library Desk'} · Power & Wi-Fi Ready
                  </span>
                </div>
                <span className="px-2.5 py-1 bg-emerald-600 text-white font-bold rounded-lg text-xs">
                  Ready to Book
                </span>
              </div>
            )}
          </div>

          {/* Right Column: Time Slot & Price Checkout (5 Cols) */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E8E5DD] p-6 shadow-sm space-y-6 sticky top-28">
            <h3 className="text-base font-bold text-[#252923] border-b border-[#E8E5DD] pb-3 font-serif">
              Configure Your Study Session
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#70736B] mb-1">
                  Session Date
                </label>
                <input
                  type="date"
                  value={studyDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setStudyDate(e.target.value)}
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
                  Study Duration
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 4, 6, 8].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDuration(d)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-colors ${
                        selectedDuration === d 
                          ? 'bg-[#78816B] border-[#78816B] text-white shadow-xs' 
                          : 'bg-[#F4F1E9]/50 border-[#E8E5DD] text-[#252923] hover:border-[#78816B]'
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
                  <span className="text-[#70736B]">Time Window:</span>
                  <span className="font-bold">{startTime} – {checkoutTime} ({selectedDuration}h)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#70736B]">Hourly Rate:</span>
                  <span className="font-bold">{formatCurrency(space.hourly_rate)} / hr</span>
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
                onClick={handleReserveSeat}
                className="w-full bg-[#252923] hover:bg-black text-white font-bold text-sm shadow-md"
              >
                Hold Pod {selectedSeat?.number || ''} & Checkout
              </Button>
            </div>
          </div>

        </div>

        <AuthRequiredModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => {
            setIsAuthModalOpen(false);
            executeReserveSeat();
          }}
          title="Sign in to Reserve Study Space"
          subtitle={`Please log in or create an account to hold your study pod at ${space.name}.`}
        />
      </div>
    </div>
  );
};
