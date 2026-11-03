import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Clock, ArrowRight, ChevronLeft, ChevronRight, Heart, Users, CreditCard, Shield } from 'lucide-react';
import { Hotel } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useAppStore } from '@/services/store';

export interface HotelCardProps {
  hotel: Hotel;
}

const SLOT_OPTIONS = [
  { key: 'hours_1', label: '1h', hours: 1 },
  { key: 'hours_2', label: '2h', hours: 2 },
  { key: 'hours_3', label: '3h', hours: 3 },
  { key: 'hours_4', label: '4h', hours: 4 },
  { key: 'hours_6', label: '6h', hours: 6 },
  { key: 'hours_12', label: '12h', hours: 12 },
  { key: 'hours_24', label: '24h', hours: 24 },
];

export const HotelCard: React.FC<HotelCardProps> = ({ hotel }) => {
  const { rooms, searchFilters } = useAppStore();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<string>(
    `hours_${searchFilters.duration || 4}`
  );
  const [isImageHovered, setIsImageHovered] = useState(false);

  const hotelRooms = rooms.filter(r => r.hotel_id === hotel.id && r.is_active);
  const images = hotel.images.length > 0 ? hotel.images : [
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=900&auto=format&fit=crop&q=80'
  ];

  // Calculate price for selected slot
  const getLowestRate = useCallback((slotKey: string) => {
    if (hotelRooms.length === 0) return 0;
    const rates = hotelRooms.map(r => r.hourly_rates[slotKey] || 0).filter(r => r > 0);
    return rates.length > 0 ? Math.min(...rates) : 0;
  }, [hotelRooms]);

  const currentPrice = getLowestRate(selectedSlot);
  const selectedHours = SLOT_OPTIONS.find(s => s.key === selectedSlot)?.hours || 4;

  // Image navigation
  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(i => (i === 0 ? images.length - 1 : i - 1));
  };
  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(i => (i === images.length - 1 ? 0 : i + 1));
  };

  return (
    <div className="group bg-white border border-slate-200 hover:border-blue-400 rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-xl flex flex-col md:flex-row shadow-xs">
      {/* ── Image Gallery ── */}
      <div
        className="relative md:w-80 h-56 md:h-auto shrink-0 overflow-hidden bg-slate-100"
        onMouseEnter={() => setIsImageHovered(true)}
        onMouseLeave={() => setIsImageHovered(false)}
      >
        <img
          src={images[currentImageIndex]}
          alt={`${hotel.name} - Photo ${currentImageIndex + 1}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          loading="lazy"
        />

        {/* Image Nav Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className={`absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md transition-opacity duration-200 hover:bg-white ${isImageHovered ? 'opacity-100' : 'opacity-0'}`}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-4 h-4 text-slate-800" />
            </button>
            <button
              onClick={nextImage}
              className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md transition-opacity duration-200 hover:bg-white ${isImageHovered ? 'opacity-100' : 'opacity-0'}`}
              aria-label="Next image"
            >
              <ChevronRight className="w-4 h-4 text-slate-800" />
            </button>
          </>
        )}

        {/* Dot Indicators */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {images.slice(0, 5).map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentImageIndex(idx); }}
                className={`rounded-full transition-all duration-200 ${
                  idx === currentImageIndex
                    ? 'w-5 h-1.5 bg-white'
                    : 'w-1.5 h-1.5 bg-white/60 hover:bg-white/80'
                }`}
                aria-label={`Go to image ${idx + 1}`}
              />
            ))}
          </div>
        )}

        {/* Top Badges Row */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
          <div className="flex flex-wrap gap-1.5">
            {hotel.is_couple_friendly && (
              <span className="px-2.5 py-1 bg-rose-600/90 backdrop-blur-sm rounded-lg text-[10px] font-bold uppercase tracking-wider text-white flex items-center gap-1 shadow-xs">
                <Heart className="w-3 h-3 fill-white" />
                Couple Friendly
              </span>
            )}
            {hotel.accepts_local_id && (
              <span className="px-2.5 py-1 bg-blue-600/90 backdrop-blur-sm rounded-lg text-[10px] font-bold uppercase tracking-wider text-white flex items-center gap-1 shadow-xs">
                <Shield className="w-3 h-3" />
                Local ID OK
              </span>
            )}
          </div>
          {hotel.is_demo && (
            <span className="px-2.5 py-1 bg-white/95 backdrop-blur-md border border-slate-200 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-900 shadow-xs">
              Verified
            </span>
          )}
        </div>

        {/* Bottom Row: Rating + Payment Badge */}
        <div className="absolute bottom-10 md:bottom-3 left-3 right-3 flex items-center justify-between">
          <span className="px-2.5 py-1 bg-slate-900/85 backdrop-blur-md rounded-lg flex items-center gap-1 text-xs font-bold text-white shadow-xs">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{hotel.rating.toFixed(1)}</span>
            <span className="text-slate-300 text-[10px]">({hotel.review_count}+)</span>
          </span>
          {hotel.pay_at_hotel_available ? (
            <span className="px-2.5 py-1 bg-emerald-600/90 backdrop-blur-sm rounded-lg text-[10px] font-bold text-white flex items-center gap-1 shadow-xs">
              <CreditCard className="w-3 h-3" />
              Pay at Hotel
            </span>
          ) : (
            <span className="px-2.5 py-1 bg-amber-600/90 backdrop-blur-sm rounded-lg text-[10px] font-bold text-white shadow-xs">
              Prepaid Only
            </span>
          )}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="p-5 md:p-6 flex-1 flex flex-col justify-between">
        <div>
          {/* Hotel Info */}
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="px-2.5 py-0.5 bg-blue-50 border border-blue-200 text-blue-700 rounded-md text-[10px] font-bold uppercase tracking-wider">
                  {hotel.area}
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {hotel.city}
                </span>
                {hotel.distance_from_center && (
                  <span className="text-[11px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    📍 {hotel.distance_from_center}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors font-serif">
                {hotel.name}
              </h3>
            </div>
          </div>

          <p className="text-xs text-slate-600 line-clamp-2 mt-1 mb-3.5 leading-relaxed">
            {hotel.description}
          </p>

          {/* Amenities Pills */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {hotel.amenities.slice(0, 5).map((amenity, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 font-medium"
              >
                {amenity}
              </span>
            ))}
            {hotel.amenities.length > 5 && (
              <span className="px-2 py-1 text-[11px] text-slate-400 font-medium">
                +{hotel.amenities.length - 5} more
              </span>
            )}
          </div>

          {/* ── Interactive Hourly Slot Selector ── */}
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Select Stay Duration
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SLOT_OPTIONS.map(slot => {
                const rate = getLowestRate(slot.key);
                const isAvailable = rate > 0;
                const isActive = selectedSlot === slot.key;
                return (
                  <button
                    key={slot.key}
                    onClick={() => isAvailable && setSelectedSlot(slot.key)}
                    disabled={!isAvailable}
                    className={`relative px-3 py-1.5 rounded-xl text-xs font-bold border transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm scale-[1.02]'
                        : isAvailable
                        ? 'bg-white border-slate-200 text-slate-800 hover:border-blue-400 hover:bg-blue-50/50'
                        : 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <span className="block">{slot.label}</span>
                    {isAvailable && (
                      <span className={`block text-[9px] font-semibold mt-0.5 ${
                        isActive ? 'text-blue-100' : 'text-slate-500'
                      }`}>
                        {formatCurrency(rate)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Pricing & CTA ── */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <div>
            <div className="text-[10px] text-slate-500 font-medium">
              Tariff for · <span className="font-bold text-slate-900">{selectedHours}h stay</span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 flex items-baseline gap-1 font-serif">
              {currentPrice > 0 ? formatCurrency(currentPrice) : '—'}
              <span className="text-[10px] font-normal text-slate-500 font-sans">+ taxes</span>
            </div>
          </div>

          <Link
            to={`/hotel/${hotel.id}`}
            className="inline-flex items-center gap-1.5 px-5 py-3 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-md active:scale-95"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Book {selectedHours}h Stay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
