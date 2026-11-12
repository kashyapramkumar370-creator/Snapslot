import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, ArrowRight, ChevronLeft, ChevronRight, Heart, Shield, Sparkles } from 'lucide-react';
import { Hotel } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useAppStore } from '@/services/store';

export interface HotelCardProps {
  hotel: Hotel;
}

export const HotelCard: React.FC<HotelCardProps> = ({ hotel }) => {
  const { rooms } = useAppStore();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isImageHovered, setIsImageHovered] = useState(false);

  const isPg = hotel.property_type === 'pg' || hotel.id.startsWith('pg-');
  const hotelRooms = rooms.filter(r => r.hotel_id === hotel.id && r.is_active);
  const images = hotel.images.length > 0 ? hotel.images : [
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=900&auto=format&fit=crop&q=80'
  ];

  // Lowest starting hourly rate for the property (for hotels)
  const startingRate = useCallback(() => {
    if (hotelRooms.length === 0) return 0;
    const allRates = hotelRooms
      .flatMap(r => Object.values(r.hourly_rates || {}))
      .filter((r): r is number => typeof r === 'number' && r > 0);
    return allRates.length > 0 ? Math.min(...allRates) : 0;
  }, [hotelRooms])();

  // Monthly rate for PG properties
  const pgMonthlyRate = hotel.monthly_rate || (hotelRooms.find(r => r.monthly_rate)?.monthly_rate) || 6500;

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
    <Link
      to={`/hotel/${hotel.id}`}
      className="group bg-white border border-slate-200/90 hover:border-blue-500/80 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg flex flex-col md:flex-row shadow-xs cursor-pointer block"
    >
      {/* ── Image Gallery ── */}
      <div
        className="relative md:w-72 h-52 md:h-auto shrink-0 overflow-hidden bg-slate-100"
        onMouseEnter={() => setIsImageHovered(true)}
        onMouseLeave={() => setIsImageHovered(false)}
      >
        <img
          src={images[currentImageIndex]}
          alt={`${hotel.name} - Photo ${currentImageIndex + 1}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Image Nav Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className={`absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md transition-opacity duration-200 hover:bg-white ${isImageHovered ? 'opacity-100' : 'opacity-0'}`}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-4 h-4 text-slate-800" />
            </button>
            <button
              onClick={nextImage}
              className={`absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md transition-opacity duration-200 hover:bg-white ${isImageHovered ? 'opacity-100' : 'opacity-0'}`}
              aria-label="Next image"
            >
              <ChevronRight className="w-4 h-4 text-slate-800" />
            </button>
          </>
        )}

        {/* Dot Indicators */}
        {images.length > 1 && (
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {images.slice(0, 5).map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentImageIndex(idx); }}
                className={`rounded-full transition-all duration-200 ${
                  idx === currentImageIndex
                    ? 'w-4 h-1 bg-white'
                    : 'w-1 h-1 bg-white/60 hover:bg-white/80'
                }`}
                aria-label={`Go to image ${idx + 1}`}
              />
            ))}
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between">
          <div className="flex flex-wrap gap-1">
            {isPg ? (
              <span className="px-2 py-0.5 bg-indigo-600/95 backdrop-blur-sm rounded-md text-[10px] font-bold text-white shadow-xs">
                🏠 Verified PG
              </span>
            ) : (
              <>
                {hotel.is_couple_friendly && (
                  <span className="px-2 py-0.5 bg-rose-600/90 backdrop-blur-sm rounded-md text-[10px] font-semibold text-white flex items-center gap-1 shadow-xs">
                    <Heart className="w-2.5 h-2.5 fill-white" />
                    Couple Friendly
                  </span>
                )}
                {hotel.accepts_local_id && (
                  <span className="px-2 py-0.5 bg-blue-600/90 backdrop-blur-sm rounded-md text-[10px] font-semibold text-white flex items-center gap-1 shadow-xs">
                    <Shield className="w-2.5 h-2.5" />
                    Local ID
                  </span>
                )}
              </>
            )}
          </div>
          {hotel.pay_at_hotel_available && !isPg && (
            <span className="px-2 py-0.5 bg-emerald-600/90 backdrop-blur-sm rounded-md text-[10px] font-semibold text-white shadow-xs">
              Pay at Hotel
            </span>
          )}
        </div>
      </div>

      {/* ── Minimal Card Content ── */}
      <div className="p-4 md:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Location & Tags */}
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              {hotel.area}, {hotel.city}
            </span>
            {hotel.distance_from_center && (
              <span className="text-[11px] text-slate-500 font-medium">
                • {hotel.distance_from_center}
              </span>
            )}
          </div>

          {/* Hotel Name */}
          <h3 className="text-base md:text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
            {hotel.name}
          </h3>

          {/* Rating & Review Count */}
          <div className="flex items-center gap-2.5 mt-1.5 mb-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-600 text-white rounded-md text-xs font-bold">
              <Star className="w-3 h-3 fill-white" />
              {hotel.rating.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              ({hotel.review_count}+ reviews)
            </span>
            {isPg && (
              <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                Monthly Stay
              </span>
            )}
          </div>

          {/* Minimal Key Amenities (Max 3) */}
          {hotel.amenities && hotel.amenities.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
              <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
              <span>{hotel.amenities.slice(0, 3).join(' • ')}</span>
            </div>
          )}
        </div>

        {/* ── Price & Clean View Details CTA ── */}
        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-medium block">
              {isPg ? 'Monthly Rent' : 'Starting from'}
            </span>
            <div className="text-xl font-black text-slate-900 flex items-baseline gap-1">
              {isPg ? (
                <>
                  {formatCurrency(pgMonthlyRate)}
                  <span className="text-[11px] font-normal text-slate-500">/ month</span>
                </>
              ) : (
                <>
                  {startingRate > 0 ? formatCurrency(startingRate) : '—'}
                  <span className="text-[11px] font-normal text-slate-500">/ hour</span>
                </>
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-4 py-2 bg-slate-900 group-hover:bg-blue-600 text-white rounded-xl text-xs font-semibold transition-all shadow-xs group-hover:translate-x-0.5">
            <span>{isPg ? 'View PG Details' : 'View Details'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};
