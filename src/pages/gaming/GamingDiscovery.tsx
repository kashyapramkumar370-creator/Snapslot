import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Gamepad2, MapPin, Star, ShieldCheck, Cpu, 
  Tv, Zap, ChevronRight, Sparkles 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { formatCurrency } from '@/lib/utils';
import { SearchBar } from '@/components/booking/SearchBar';

export const GamingDiscovery: React.FC = () => {
  const { gamingVenues } = useAppStore();
  const [selectedArea, setSelectedArea] = useState<string>('all');

  const filtered = gamingVenues.filter(v => {
    if (selectedArea !== 'all' && v.area.toLowerCase() !== selectedArea.toLowerCase()) {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-white text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* Header Banner */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700 mb-3">
            <Gamepad2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>High-End PC Rigs & Console Lounges by the Hour</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black font-serif tracking-tight text-slate-900 leading-tight">
            Gaming Studios & Arenas, <br />
            <span className="text-blue-600">Ready on Demand.</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-medium mt-3 leading-relaxed">
            Experience liquid-cooled RTX 4080 rigs, 240Hz/280Hz esports monitors, PS5 4K OLED lounges, and direct-drive Fanatec racing simulators across verified studios in Lucknow. Zero lag, preloaded titles, instant book.
          </p>
        </div>

        {/* Embedded Search Panel */}
        <SearchBar defaultCategory="gaming" />

        {/* Quick Area Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2">Gaming Arenas:</span>
          {['all', 'Hazratganj', 'Gomti Nagar', 'Aliganj'].map(area => (
            <button
              key={area}
              onClick={() => setSelectedArea(area)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
                selectedArea === area 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              {area === 'all' ? 'All Studios' : area}
            </button>
          ))}
        </div>

        {/* Gaming Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filtered.map(venue => (
            <div 
              key={venue.id} 
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all group flex flex-col"
            >
              <div className="relative h-64 overflow-hidden bg-slate-900">
                <img 
                  src={venue.images[0]} 
                  alt={venue.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                />
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-slate-900/90 text-white text-[11px] font-bold backdrop-blur-md flex items-center gap-1 shadow-xs">
                    <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                    RTX 4080 & PS5
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/95 text-blue-700 text-[11px] font-bold backdrop-blur-md flex items-center gap-1 shadow-xs border border-slate-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Verified Studio
                  </span>
                </div>

                <div className="absolute bottom-4 right-4 px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 font-bold text-xs shadow-md border border-slate-200">
                  From {formatCurrency(venue.stations[0]?.hourlyRate || 99)}<span className="text-[10px] text-slate-500 font-normal"> / hr</span>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="text-xl font-bold font-serif text-slate-900 group-hover:text-blue-600 transition-colors">
                      {venue.name}
                    </h3>
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-900 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{venue.rating}</span>
                      <span className="text-slate-500 font-normal">({venue.review_count})</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 flex items-center gap-1 font-medium mb-2">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    {venue.area}, {venue.city} · {venue.opening_hours}
                  </p>
                </div>

                {/* Footer Action */}
                <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Hourly Rate</span>
                    <div className="text-lg font-black text-slate-900">
                      {formatCurrency(venue.stations[0]?.hourlyRate || 99)}
                      <span className="text-xs font-normal text-slate-500"> / hour</span>
                    </div>
                  </div>

                  <Link to={`/gaming/${venue.id}`}>
                    <button className="px-4 py-2 bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs group-hover:translate-x-0.5">
                      <span>View & Book</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
};
