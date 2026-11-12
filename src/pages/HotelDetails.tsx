import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  MapPin, Star, Shield, Clock, Check, 
  AlertCircle, ChevronRight, ArrowLeft 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency, calculateCheckoutTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { BookingDuration } from '@/types';
import { AuthRequiredModal } from '@/components/auth/AuthRequiredModal';
import { OpenStreetMap } from '@/components/common/OpenStreetMap';

export const HotelDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hotels, rooms, bookings, currentUser, searchFilters, createBookingHold } = useAppStore();

  const hotel = hotels.find(h => h.id === id);
  const isPg = hotel?.property_type === 'pg' || hotel?.id.startsWith('pg-');
  const hotelRooms = rooms.filter(r => r.hotel_id === id && r.is_active);
  const safeImages = hotel?.images && hotel.images.length > 0 
    ? hotel.images 
    : ['https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=900&auto=format&fit=crop&q=80'];

  // Check if the current user has a confirmed/checked_in booking for this hotel
  const hasConfirmedBooking = currentUser && bookings.some(
    b => b.hotel_id === id && b.user_id === currentUser.id && 
    (b.status === 'confirmed' || b.status === 'checked_in')
  );

  const [selectedDuration, setSelectedDuration] = useState<BookingDuration>(searchFilters.duration || 4);
  const [selectedMonths, setSelectedMonths] = useState<number>(1);
  const [checkInDate, setCheckInDate] = useState(searchFilters.date || new Date().toISOString().split('T')[0]);
  const [checkInTime, setCheckInTime] = useState(searchFilters.time || '12:00');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pendingRoomId, setPendingRoomId] = useState<string | null>(null);

  if (!hotel) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center text-slate-900 p-4">
        <h2 className="text-2xl font-bold mb-2">Hotel Not Found</h2>
        <p className="text-slate-500 mb-6">The requested hotel property does not exist or has been unlisted.</p>
        <Link to="/search">
          <Button variant="primary">Return to Search</Button>
        </Link>
      </div>
    );
  }

  const executeBooking = (roomId: string) => {
    setHoldError(null);
    const result = createBookingHold(roomId, checkInDate, checkInTime, selectedDuration);
    if (!result.success) {
      setHoldError(result.error || 'Room slot unavailable.');
      return;
    }

    navigate(`/checkout/${result.hold?.id}`);
  };

  const handleBookRoom = (roomId: string) => {
    // Top-tier feature: If user is not logged in, show "Login First" modal before booking!
    if (!currentUser) {
      setPendingRoomId(roomId);
      setIsAuthModalOpen(true);
      return;
    }

    executeBooking(roomId);
  };

  const handleAuthSuccess = () => {
    setIsAuthModalOpen(false);
    if (pendingRoomId) {
      executeBooking(pendingRoomId);
      setPendingRoomId(null);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-6 font-medium">
          <Link to="/" className="hover:text-slate-900">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/search" className="hover:text-slate-900">Lucknow Stays</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-900 font-bold truncate">{hotel.name}</span>
        </div>

        {/* Title Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="blue">{hotel.area}</Badge>
              {isPg ? (
                <span className="text-xs text-indigo-700 font-bold flex items-center gap-1 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                  🏠 Verified Student PG & Co-Living (Monthly)
                </span>
              ) : (
                <span className="text-xs text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <Shield className="w-3.5 h-3.5" /> Verified Hourly Partner
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-2">{hotel.name}</h1>
            {hasConfirmedBooking ? (
              <p className="text-sm text-slate-600 flex items-center gap-1.5 font-medium">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                {hotel.address}, {hotel.city} - {hotel.pincode}
                {hotel.phone && (
                  <span className="ml-3 text-slate-500">📞 {hotel.phone}</span>
                )}
              </p>
            ) : (
              <p className="text-sm text-slate-500 flex items-center gap-1.5 font-medium italic">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span>📍 {hotel.area}, {hotel.city}</span>
                <span className="ml-2 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-200 font-bold not-italic">
                  🔒 Book to unlock full address & contact
                </span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 self-start">
            <div className="px-4 py-2 bg-white border border-slate-200 rounded-2xl flex items-center gap-2 shadow-sm">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              <div>
                <span className="text-lg font-bold text-slate-900">{hotel.rating.toFixed(1)}</span>
                <span className="text-xs text-slate-500 block font-medium">{hotel.review_count} Reviews</span>
              </div>
            </div>
          </div>
        </div>

        {/* Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="md:col-span-2 h-[340px] sm:h-[440px] rounded-3xl overflow-hidden bg-slate-100 shadow-sm border border-slate-200">
            <img 
              src={safeImages[activeImageIdx] || safeImages[0]} 
              alt={hotel.name} 
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto max-h-[440px]">
            {safeImages.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setActiveImageIdx(idx)}
                className={`relative w-28 md:w-full h-24 md:h-32 shrink-0 rounded-2xl overflow-hidden border-2 transition-all shadow-sm ${
                  activeImageIdx === idx ? 'border-blue-600 scale-[0.98]' : 'border-transparent opacity-80 hover:opacity-100'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {holdError && (
          <div className="mb-8 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800 text-sm font-semibold">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            <span>{holdError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-10">
            <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-3">About This Property</h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4 font-medium">
                {hotel.description}
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 flex items-center gap-2 font-medium">
                <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  Check-in instructions: <span className="text-slate-900 font-bold">{hotel.check_in_instructions}</span>
                </span>
              </div>
            </section>

            {/* Amenities */}
            <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Property Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {hotel.amenities.map((amenity, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-slate-700 font-semibold">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Location & Live Directions: Smoothly appears once booking is confirmed */}
            {hasConfirmedBooking && (
              <OpenStreetMap
                latitude={hotel.latitude}
                longitude={hotel.longitude}
                name={hotel.name}
                address={hotel.address}
                unlocked={true}
              />
            )}

            {/* Rooms or PG Accommodations */}
            <section className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {isPg ? 'Available PG Accommodations & Sharing' : 'Available Room Types'}
                </h2>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  {isPg 
                    ? 'Select your monthly accommodation. Rent includes 300 Mbps Wi-Fi, electricity backup & daily housekeeping.' 
                    : 'Select your room. Inventory is verified in real-time before slot reservation.'}
                </p>
              </div>

              {hotelRooms.length === 0 ? (
                <div className="p-8 text-center bg-white border border-slate-200 rounded-2xl text-slate-500 text-sm">
                  {isPg ? 'No PG accommodations currently listed.' : 'No rooms currently active for this property.'}
                </div>
              ) : (
                hotelRooms.map(room => {
                  const rateKey = `hours_${selectedDuration}` as keyof typeof room.hourly_rates;
                  const currentRate = room.hourly_rates[rateKey] || 999;
                  const checkoutCalc = calculateCheckoutTime(checkInTime, selectedDuration);
                  const pgRent = room.monthly_rate || hotel.monthly_rate || 6500;

                  return (
                    <div 
                      key={room.id}
                      className="bg-white border border-slate-200 hover:border-slate-300 rounded-3xl overflow-hidden transition-all duration-200 flex flex-col sm:flex-row shadow-sm"
                    >
                      <div className="sm:w-64 h-48 sm:h-auto shrink-0 bg-slate-100">
                        <img 
                          src={room.images[0] || hotel.images[0]} 
                          alt={room.name}
                          className="w-full h-full object-cover" 
                        />
                      </div>

                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <h3 className="text-lg font-bold text-slate-900">{room.name}</h3>
                            <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-slate-700">
                              {room.bed_type}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-4 font-medium">
                            <span>Max {room.capacity} {room.capacity === 1 ? 'Resident' : 'Residents'}</span>
                            <span>•</span>
                            <span>Attached Bathroom</span>
                            <span>•</span>
                            <span>Study Table & Chair</span>
                          </div>

                          {/* Rate matrix: Only for hourly hotels, NOT for monthly PGs */}
                          {!isPg && (
                            <div className="grid grid-cols-4 gap-2 mb-4 bg-slate-50 p-2 rounded-2xl border border-slate-100">
                              {([2, 4, 6, 12] as const).map(d => {
                                const slotPrice = room.hourly_rates[`hours_${d}`] || Math.round((currentRate / selectedDuration) * d);
                                return (
                                  <button
                                    key={d}
                                    onClick={() => setSelectedDuration(d)}
                                    className={`text-center py-2 px-2 rounded-xl text-xs font-bold transition-all ${
                                      selectedDuration === d 
                                        ? 'bg-blue-600 text-white shadow-sm' 
                                        : 'text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    <div>{d}h</div>
                                    <div className="text-[10px] opacity-80 mt-0.5">
                                      ₹{slotPrice}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {isPg && (
                            <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 mb-4 text-xs space-y-1">
                              <div className="text-indigo-900 font-bold flex items-center gap-1.5">
                                <span>📋 Fixed Monthly Charge:</span>
                                <span>{formatCurrency(pgRent)} / month</span>
                              </div>
                              <p className="text-indigo-700 text-[11px]">
                                Includes purified RO water, 300 Mbps Wi-Fi, electricity backup & CCTV security.
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                          <div>
                            {isPg ? (
                              <>
                                <div className="text-xs text-slate-500 font-medium">
                                  Monthly Stay Rate
                                </div>
                                <div className="text-xl font-extrabold text-slate-900">
                                  {formatCurrency(pgRent)}
                                  <span className="text-xs font-normal text-slate-500 ml-1">/ month</span>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="text-xs text-slate-500 font-medium">
                                  Total for {selectedDuration} Hours ({checkInTime} to {checkoutCalc})
                                </div>
                                <div className="text-xl font-extrabold text-slate-900">
                                  {formatCurrency(currentRate)}
                                  <span className="text-xs font-normal text-slate-500 ml-1">+ taxes</span>
                                </div>
                              </>
                            )}
                          </div>

                          <Button
                            variant="primary"
                            onClick={() => handleBookRoom(room.id)}
                            className="px-6 shadow-sm"
                          >
                            {isPg ? 'Reserve PG Bed' : 'Select & Hold'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>

          {/* Right Column: Slot Selection or Monthly Tenure Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sticky top-28 space-y-6 shadow-sm">
              <h3 className="font-bold text-slate-900 text-base">
                {isPg ? 'Monthly PG Admission' : 'Your Reservation Slot'}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                    {isPg ? 'Move-in Start Date' : 'Check-in Date'}
                  </label>
                  <input
                    type="date"
                    value={checkInDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
                  />
                </div>

                {!isPg && (
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                      Slot Start Time
                    </label>
                    <input
                      type="time"
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
                    />
                  </div>
                )}

                {isPg ? (
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                      Stay Tenure (Months)
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 3, 6, 11].map(m => (
                        <button
                          key={m}
                          onClick={() => setSelectedMonths(m)}
                          className={`py-2 px-1 rounded-xl text-xs font-bold border text-center transition-all ${
                            selectedMonths === m
                              ? 'bg-blue-600 border-blue-600 text-white shadow-sm scale-[1.02]'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {m} {m === 1 ? 'Month' : 'Mos'}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                      Stay Duration
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {([1, 2, 3, 4, 6, 12, 24] as const).map(d => (
                        <button
                          key={d}
                          onClick={() => setSelectedDuration(d)}
                          className={`py-2 px-1 rounded-xl text-xs font-bold border text-center transition-all ${
                            selectedDuration === d
                              ? 'bg-blue-600 border-blue-600 text-white shadow-sm scale-[1.02]'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {d === 24 ? '24h Full' : `${d}h`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-4 bg-slate-50 rounded-2xl text-xs space-y-1.5 border border-slate-100">
                  {isPg ? (
                    <>
                      <div className="flex justify-between text-slate-500 font-medium">
                        <span>Move-in Date:</span>
                        <span className="text-slate-900 font-bold">{checkInDate}</span>
                      </div>
                      <div className="flex justify-between text-slate-500 font-medium">
                        <span>Tenure Duration:</span>
                        <span className="text-slate-900 font-bold">{selectedMonths} Month(s)</span>
                      </div>
                      <div className="flex justify-between text-slate-500 font-medium">
                        <span>Deposit:</span>
                        <span className="text-emerald-700 font-bold">₹2,000 (Refundable)</span>
                      </div>
                      <div className="flex justify-between text-slate-500 pt-1 border-t border-slate-200 font-medium">
                        <span>Billing Cycle:</span>
                        <span className="text-blue-600 font-black">Monthly</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between text-slate-500 font-medium">
                        <span>Check-in:</span>
                        <span className="text-slate-900 font-bold">{checkInDate} at {checkInTime}</span>
                      </div>
                      <div className="flex justify-between text-slate-500 font-medium">
                        <span>Check-out:</span>
                        <span className="text-slate-900 font-bold">
                          {checkInDate} at {calculateCheckoutTime(checkInTime, selectedDuration)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-500 pt-1 border-t border-slate-200 font-medium">
                        <span>Total Duration:</span>
                        <span className="text-blue-600 font-black">{selectedDuration} Hours</span>
                      </div>
                    </>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed text-center font-medium">
                  {isPg 
                    ? 'Select your sharing option on the left to confirm your bed and schedule a visit.' 
                    : 'Select any room on the left to lock your 10-minute hold and proceed to checkout.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Required Modal - "Login First" like top travel portals */}
        <AuthRequiredModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
          title="Sign in to Lock Your Room"
          subtitle={`Please log in or create an account to reserve your room at ${hotel.name}.`}
        />
      </div>
    </div>
  );
};
