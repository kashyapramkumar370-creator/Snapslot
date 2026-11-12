import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Filter, SlidersHorizontal, MapPin, Star, 
  RotateCcw, AlertCircle, Heart, Shield, CreditCard, Sparkles, Crown
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { HotelCard } from '@/components/booking/HotelCard';
import { SearchBar } from '@/components/booking/SearchBar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

// Quick filter chip definitions
const QUICK_FILTERS = [
  { id: 'couple_friendly', label: 'Couple Friendly', icon: Heart, color: 'rose' },
  { id: 'local_id', label: 'Local ID Accepted', icon: Shield, color: 'blue' },
  { id: 'pay_at_hotel', label: 'Pay at Hotel', icon: CreditCard, color: 'emerald' },
  { id: 'budget', label: 'Budget (< ₹1,000)', icon: Sparkles, color: 'amber' },
  { id: 'premium', label: 'Premium (> ₹2,000)', icon: Crown, color: 'purple' },
] as const;

type QuickFilterId = typeof QUICK_FILTERS[number]['id'];

export const Search: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { hotels, rooms, searchFilters, setSearchFilters } = useAppStore();

  const areaParam = searchParams.get('area') || searchParams.get('location') || '';
  const categoryParam = searchParams.get('category');

  const [selectedCategory, setSelectedCategory] = useState<'all' | 'stays' | 'pg'>(
    categoryParam === 'pg' ? 'pg' : (categoryParam === 'stays' ? 'stays' : 'all')
  );
  const [selectedArea, setSelectedArea] = useState<string>(areaParam || 'all');
  const [selectedDuration, setSelectedDuration] = useState<number>(searchFilters.duration || 4);
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [minRating, setMinRating] = useState<number>(0);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [activeQuickFilters, setActiveQuickFilters] = useState<Set<QuickFilterId>>(new Set());
  const [localitySearch, setLocalitySearch] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'price_desc' | 'rating'>('recommended');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Sync state when URL params change.
  // City-wide links use ?location=Lucknow — treat that as all areas in Lucknow, not a missing locality.
  useEffect(() => {
    const loc = searchParams.get('area') || searchParams.get('location');
    if (loc) {
      const normalized = loc.trim().toLowerCase();
      if (normalized === 'lucknow' || normalized === 'all lucknow' || normalized === 'all') {
        setSelectedArea('all');
      } else {
        setSelectedArea(loc);
      }
    }
    const cat = searchParams.get('category');
    if (cat === 'pg') setSelectedCategory('pg');
    else if (cat === 'stays') setSelectedCategory('stays');
  }, [searchParams]);

  const areas = ['all', 'Hazratganj', 'Charbagh', 'Gomti Nagar', 'Alambagh', 'Aliganj'];

  const allAmenities = useMemo(() => {
    const set = new Set<string>();
    hotels.forEach(h => h.amenities.forEach(a => set.add(a)));
    return Array.from(set);
  }, [hotels]);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities(prev => 
      prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]
    );
  };

  const toggleQuickFilter = (filterId: QuickFilterId) => {
    setActiveQuickFilters(prev => {
      const next = new Set(prev);
      if (next.has(filterId)) {
        next.delete(filterId);
      } else {
        if (filterId === 'budget') next.delete('premium');
        if (filterId === 'premium') next.delete('budget');
        next.add(filterId);
      }
      return next;
    });
  };

  const resetFilters = () => {
    setSelectedArea('all');
    setSelectedDuration(4);
    setMaxPrice(5000);
    setMinRating(0);
    setSelectedAmenities([]);
    setActiveQuickFilters(new Set());
    setLocalitySearch('');
    setSortBy('recommended');
  };

  const activeFilterCount = activeQuickFilters.size + (selectedArea !== 'all' ? 1 : 0) +
    (minRating > 0 ? 1 : 0) + selectedAmenities.length + (localitySearch ? 1 : 0);

  const filteredHotels = useMemo(() => {
    return hotels
      .filter(h => h.status === 'approved')
      .filter(h => {
        // Category filter (Hotels vs PG)
        if (selectedCategory === 'pg' && h.property_type !== 'pg') return false;
        if (selectedCategory === 'stays' && h.property_type === 'pg') return false;

        // Area filter
        if (selectedArea !== 'all' && selectedArea.toLowerCase() !== 'lucknow') {
          const matchArea = h.area.toLowerCase() === selectedArea.toLowerCase();
          const matchCity = h.city.toLowerCase() === selectedArea.toLowerCase();
          if (!matchArea && !matchCity) {
            return false;
          }
        }

        // Locality text search
        if (localitySearch) {
          const q = localitySearch.toLowerCase();
          const matchName = h.name.toLowerCase().includes(q);
          const matchArea = h.area.toLowerCase().includes(q);
          const matchAddr = h.address.toLowerCase().includes(q);
          if (!matchName && !matchArea && !matchAddr) return false;
        }

        // Rating filter
        if (minRating > 0 && h.rating < minRating) {
          return false;
        }

        // Amenities filter
        if (selectedAmenities.length > 0) {
          const hasAll = selectedAmenities.every(a => h.amenities.includes(a));
          if (!hasAll) return false;
        }

        // Quick filters
        if (activeQuickFilters.has('couple_friendly') && !h.is_couple_friendly) return false;
        if (activeQuickFilters.has('local_id') && !h.accepts_local_id) return false;
        if (activeQuickFilters.has('pay_at_hotel') && !h.pay_at_hotel_available) return false;

        // Price-based quick filters & max price
        if (selectedCategory === 'pg') {
          const pgPrice = h.monthly_rate || 6500;
          if (pgPrice > maxPrice * 3) return false;
          return true;
        }

        const hotelRooms = rooms.filter(r => r.hotel_id === h.id && r.is_active);
        const rateKey = `hours_${selectedDuration}` as keyof (typeof hotelRooms)[0]['hourly_rates'];
        const lowestRate = hotelRooms.length > 0 
          ? Math.min(...hotelRooms.map(r => r.hourly_rates[rateKey] || 9999))
          : 9999;

        if (lowestRate > maxPrice) return false;
        if (activeQuickFilters.has('budget') && lowestRate >= 1000) return false;
        if (activeQuickFilters.has('premium') && lowestRate <= 2000) return false;

        return true;
      })
      .sort((a, b) => {
        if (selectedCategory === 'pg') {
          const aPrice = a.monthly_rate || 6500;
          const bPrice = b.monthly_rate || 6500;
          if (sortBy === 'price_asc') return aPrice - bPrice;
          if (sortBy === 'price_desc') return bPrice - aPrice;
          if (sortBy === 'rating') return b.rating - a.rating;
          return b.review_count - a.review_count;
        }

        const aRooms = rooms.filter(r => r.hotel_id === a.id);
        const bRooms = rooms.filter(r => r.hotel_id === b.id);
        const rateKey = `hours_${selectedDuration}` as keyof (typeof aRooms)[0]['hourly_rates'];

        const aRate = aRooms.length > 0 ? Math.min(...aRooms.map(r => r.hourly_rates[rateKey] || 9999)) : 9999;
        const bRate = bRooms.length > 0 ? Math.min(...bRooms.map(r => r.hourly_rates[rateKey] || 9999)) : 9999;

        if (sortBy === 'price_asc') return aRate - bRate;
        if (sortBy === 'price_desc') return bRate - aRate;
        if (sortBy === 'rating') return b.rating - a.rating;
        return b.review_count - a.review_count;
      });
  }, [hotels, rooms, selectedArea, selectedDuration, maxPrice, minRating, selectedAmenities, sortBy, activeQuickFilters, localitySearch]);

  return (
    <div className="min-h-screen bg-white text-slate-900 py-8 md:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Search Bar */}
        <div className="mb-6">
          <SearchBar />
        </div>

        {/* ── Quick Filter Chips ── */}
        <div className="mb-6 overflow-x-auto scrollbar-hide">
          <div className="flex items-center gap-2 pb-2 min-w-max">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mr-1 shrink-0">Popular:</span>
            {QUICK_FILTERS.map(filter => {
              const Icon = filter.icon;
              const isActive = activeQuickFilters.has(filter.id);
              return (
                <button
                  key={filter.id}
                  onClick={() => toggleQuickFilter(filter.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-bold border transition-all duration-200 whitespace-nowrap ${
                    isActive
                      ? filter.color === 'rose' ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-xs'
                      : filter.color === 'blue' ? 'bg-blue-50 border-blue-300 text-blue-700 shadow-xs'
                      : filter.color === 'emerald' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-xs'
                      : filter.color === 'amber' ? 'bg-amber-50 border-amber-300 text-amber-700 shadow-xs'
                      : 'bg-purple-50 border-purple-300 text-purple-700 shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? '' : 'text-slate-400'}`} />
                  <span>{filter.label}</span>
                </button>
              );
            })}
            {activeFilterCount > 0 && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 text-[11px] font-bold text-rose-600 hover:text-rose-800 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                Clear All ({activeFilterCount})
              </button>
            )}
          </div>
        </div>

        {/* Category Switcher: All vs Hotels vs PG & Hostels */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Stays & PG' },
            { id: 'stays', label: '🏨 Hourly Hotels' },
            { id: 'pg', label: '🏠 PG & Co-Living' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 mb-6 border-b border-slate-200 gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 flex items-center gap-2 flex-wrap font-serif">
              <span>{selectedCategory === 'pg' ? 'PG & Co-Living in Lucknow' : 'Hourly Stays in Lucknow'}</span>
              <span className="text-sm font-semibold text-slate-500 font-sans">
                ({filteredHotels.length} {filteredHotels.length === 1 ? 'property' : 'properties'})
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              {selectedCategory === 'pg' ? (
                <span>Showing verified student PGs & co-living with <strong className="text-blue-600">monthly charges</strong></span>
              ) : (
                <span>Showing stays for <span className="text-blue-600 font-bold">{selectedDuration} Hours</span> slot</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="text-slate-500">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white border border-slate-200 text-slate-900 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-blue-600 shadow-xs"
              >
                <option value="recommended">Recommended</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="rating">Highest Rating</option>
              </select>
            </div>

            <button
              onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
              className="lg:hidden p-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 shadow-xs relative"
            >
              <Filter className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-600 rounded-full text-[9px] text-white font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* ── Filters Sidebar ── */}
          <div className={`lg:block ${isMobileFilterOpen ? 'block' : 'hidden'} lg:col-span-1`}>
            <div className="bg-slate-50/70 border border-slate-200 rounded-3xl p-5 sticky top-28 space-y-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                  Filters
                </h3>
                <button
                  onClick={resetFilters}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>

              {/* Locality Search */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                  Search Locality
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-blue-600" />
                  <input
                    type="text"
                    placeholder="Type area or hotel name..."
                    value={localitySearch}
                    onChange={(e) => setLocalitySearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 text-slate-900 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-600 placeholder-slate-400"
                  />
                </div>
              </div>

              {/* Area Filter */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                  Area
                </label>
                <div className="space-y-0.5">
                  {areas.map(area => (
                    <button
                      key={area}
                      onClick={() => setSelectedArea(area)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                        selectedArea === area 
                          ? 'bg-blue-600 text-white shadow-xs' 
                          : 'text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      {area === 'all' ? 'All Areas' : area}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration Filter - for hourly stays only */}
              {selectedCategory !== 'pg' && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                    Duration Slot
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1, 2, 3, 4, 6, 12, 24].map(dur => (
                      <button
                        key={dur}
                        onClick={() => {
                          setSelectedDuration(dur);
                          setSearchFilters({ duration: dur as any });
                        }}
                        className={`px-2 py-2 rounded-xl text-xs font-bold text-center transition-colors border ${
                          selectedDuration === dur
                            ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {dur === 24 ? '24h' : `${dur}h`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Max Price Slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Max Price
                  </label>
                  <span className="text-xs font-extrabold text-slate-900">₹{maxPrice.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={5000}
                  step={100}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-blue-600 bg-slate-200 rounded-lg h-1.5 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-slate-400 font-medium mt-1">
                  <span>₹200</span>
                  <span>₹5,000</span>
                </div>
              </div>

              {/* Guest Rating */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                  Guest Rating
                </label>
                <div className="flex gap-1.5">
                  {[0, 3.5, 4.0, 4.5].map(rating => (
                    <button
                      key={rating}
                      onClick={() => setMinRating(rating)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold border text-center transition-colors ${
                        minRating === rating
                          ? 'bg-amber-50 border-amber-400 text-amber-800'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {rating === 0 ? 'Any' : `${rating}+`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amenities */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                  Amenities
                </label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {allAmenities.map(amenity => (
                    <label key={amenity} className="flex items-center gap-2 text-xs text-slate-600 font-medium cursor-pointer hover:text-slate-900 transition-colors">
                      <input
                        type="checkbox"
                        checked={selectedAmenities.includes(amenity)}
                        onChange={() => toggleAmenity(amenity)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer w-3.5 h-3.5"
                      />
                      <span>{amenity}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Hotel List ── */}
          <div className="lg:col-span-3 space-y-5">
            {filteredHotels.length === 0 ? (
              <EmptyState
                icon={<AlertCircle className="w-8 h-8 text-amber-500" />}
                title="No Stays Found"
                description="Try expanding your price range, clearing some filters, or switching to 'All Areas'."
                actionLabel="Reset All Filters"
                onAction={resetFilters}
              />
            ) : (
              filteredHotels.map(hotel => (
                <HotelCard key={hotel.id} hotel={hotel} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
