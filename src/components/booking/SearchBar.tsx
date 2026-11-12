import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MapPin, Calendar, Clock, Timer, Users, Search as SearchIcon, 
  Bed, BookOpen, Gamepad2, Sparkles, ShieldCheck, Home as HomeIcon 
} from 'lucide-react';
import { useAppStore } from '@/services/store';

export interface SearchBarProps {
  className?: string;
  defaultCategory?: 'stays' | 'pg' | 'study' | 'gaming';
}

export const SearchBar: React.FC<SearchBarProps> = ({ 
  className = '', 
  defaultCategory = 'stays' 
}) => {
  const navigate = useNavigate();
  const { searchFilters, setSearchFilters } = useAppStore();

  const [activeTab, setActiveTab] = useState<'stays' | 'pg' | 'study' | 'gaming'>(
    defaultCategory === 'stays' || defaultCategory === 'pg' || defaultCategory === 'study' || defaultCategory === 'gaming' 
      ? defaultCategory 
      : 'stays'
  );

  // Common & Stays state
  const [location, setLocation] = useState(searchFilters.location || 'Lucknow');
  const [date, setDate] = useState(searchFilters.date || new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(searchFilters.time || '12:00');
  const [stayDuration, setStayDuration] = useState<number>(searchFilters.duration || 4);
  const [guests, setGuests] = useState(searchFilters.guests || 2);

  // Study state
  const [studyDuration, setStudyDuration] = useState<number>(4);
  const [seatCount, setSeatCount] = useState<number>(1);
  const [quietPref, setQuietPref] = useState<string>('silent');

  // Gaming state
  const [gamingDevice, setGamingDevice] = useState<string>('pc_rtx4080');
  const [gamingDuration, setGamingDuration] = useState<number>(2);
  const [stationCount, setStationCount] = useState<number>(1);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === 'stays') {
      setSearchFilters({ location, date, time, duration: stayDuration as any, guests, category: 'stays' });
      navigate(`/search?category=stays&location=${encodeURIComponent(location)}&duration=${stayDuration}&date=${date}&time=${time}`);
    } else if (activeTab === 'pg') {
      setSearchFilters({ location, date, time, duration: stayDuration as any, guests, category: 'pg' });
      navigate(`/search?category=pg&location=${encodeURIComponent(location)}&duration=${stayDuration}&date=${date}&time=${time}`);
    } else if (activeTab === 'study') {
      setSearchFilters({ location, date, time, duration: studyDuration as any, guests: seatCount, category: 'study' });
      navigate(`/study?location=${encodeURIComponent(location)}&duration=${studyDuration}&date=${date}&time=${time}&quiet=${quietPref}`);
    } else if (activeTab === 'gaming') {
      setSearchFilters({ location, date, time, duration: gamingDuration as any, category: 'gaming' });
      navigate(`/gaming?location=${encodeURIComponent(location)}&device=${gamingDevice}&duration=${gamingDuration}&date=${date}`);
    }
  };

  return (
    <div className={`bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden ${className}`}>
      
      {/* ── 4 CATEGORY TABS (Stays, PG & Co-Living, Study Libraries, Gaming Studios) ── */}
      <div className="flex items-center border-b border-slate-200 bg-slate-50/80 overflow-x-auto no-scrollbar">
        {[
          { id: 'stays', label: 'Hourly Stays', icon: Bed, desc: 'Hotels & Rooms' },
          { id: 'pg', label: 'PG & Co-Living', icon: HomeIcon, desc: 'Student & Working Hostels' },
          { id: 'study', label: 'Study Libraries', icon: BookOpen, desc: 'Quiet Desks & Cabins' },
          { id: 'gaming', label: 'Gaming Studios', icon: Gamepad2, desc: 'RTX 4080 & PS5 Rigs' }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 min-w-[160px] py-4 px-5 text-left transition-all duration-200 border-b-2 flex items-center gap-3 ${
                isActive
                  ? 'border-blue-600 bg-white text-slate-900 shadow-xs'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                isActive ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-200 text-slate-600'
              }`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className={`text-xs sm:text-sm font-bold tracking-tight ${isActive ? 'text-slate-900' : 'text-slate-600'}`}>
                  {tab.label}
                </span>
                <span className="text-[10px] text-slate-500 hidden sm:inline font-medium">
                  {tab.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* ── SEARCH FORM PANEL ── */}
      <form onSubmit={handleSearch} className="p-3 sm:p-5">
        
        {/* TAB 1: STAYS FIELDS */}
        {activeTab === 'stays' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 divide-y sm:divide-y-0 lg:divide-x divide-slate-100">
            {/* Location */}
            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                Destination / Area
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="Lucknow">All Lucknow (Launch City)</option>
                <option value="Hazratganj">Hazratganj (Metro & Central)</option>
                <option value="Charbagh">Charbagh (Railway Station)</option>
                <option value="Gomti Nagar">Gomti Nagar (Vibhuti Tech Hub)</option>
                <option value="Alambagh">Alambagh (Bus Terminal)</option>
                <option value="Aliganj">Aliganj (Exam Centres)</option>
              </select>
            </div>

            {/* Check-In Date */}
            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                Check-in Date
              </label>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              />
            </div>

            {/* Check-In Time */}
            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                Start Time
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              />
            </div>

            {/* Stay Duration */}
            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Timer className="w-3.5 h-3.5 text-blue-600" />
                Duration Slot
              </label>
              <select
                value={stayDuration}
                onChange={(e) => setStayDuration(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value={1}>1 Hour (Quick Freshen-up)</option>
                <option value={2}>2 Hours (Power Rest)</option>
                <option value={3}>3 Hours (Short Stay)</option>
                <option value={4}>4 Hours (Recommended)</option>
                <option value={6}>6 Hours (Work & Rest)</option>
                <option value={12}>12 Hours (Half Day)</option>
                <option value={24}>24 Hours (Full Day)</option>
              </select>
            </div>

            {/* Guests & Submit Button */}
            <div className="p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex-1">
                <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Guests
                </label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value={1}>1 Adult</option>
                  <option value={2}>2 Adults</option>
                  <option value={3}>3 Adults</option>
                  <option value={4}>4+ Adults</option>
                </select>
              </div>

              <button
                type="submit"
                className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.02] shrink-0"
              >
                <SearchIcon className="w-4 h-4" />
                <span>Search Stays</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: STUDY SPACES FIELDS */}
        {activeTab === 'study' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 divide-y sm:divide-y-0 lg:divide-x divide-slate-100">
            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                Library Locality
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="Lucknow">All Quiet Zones</option>
                <option value="Hazratganj">Hazratganj Central Library</option>
                <option value="Gomti Nagar">Gomti Nagar Tech Hub</option>
                <option value="Aliganj">Aliganj Exam Hub</option>
              </select>
            </div>

            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                Workstation Style
              </label>
              <select
                value={quietPref}
                onChange={(e) => setQuietPref(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="silent">Sound-Insulated Private Cabin</option>
                <option value="desk">Ergonomic Library Desk</option>
                <option value="monitor">Dual-Monitor Coding Pod</option>
                <option value="group">Discussion / Team Room</option>
              </select>
            </div>

            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                Study Date
              </label>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              />
            </div>

            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Timer className="w-3.5 h-3.5 text-blue-600" />
                Study Hours
              </label>
              <select
                value={studyDuration}
                onChange={(e) => setStudyDuration(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value={2}>2 Hours (Focus Sprint)</option>
                <option value={4}>4 Hours (Exam Prep Block)</option>
                <option value={8}>8 Hours (Full Day Shift)</option>
                <option value={12}>12 Hours (Night Marathon)</option>
              </select>
            </div>

            <div className="p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex-1">
                <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Seats
                </label>
                <select
                  value={seatCount}
                  onChange={(e) => setSeatCount(Number(e.target.value))}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value={1}>1 Learner</option>
                  <option value={2}>2 Study Partners</option>
                  <option value={4}>4 Group Cabins</option>
                </select>
              </div>

              <button
                type="submit"
                className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.02] shrink-0"
              >
                <SearchIcon className="w-4 h-4" />
                <span>Find Desks</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: GAMING ZONES FIELDS */}
        {activeTab === 'gaming' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 divide-y sm:divide-y-0 lg:divide-x divide-slate-100">
            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                Gaming Arena Area
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="Lucknow">All Gaming Arenas</option>
                <option value="Hazratganj">Hazratganj (Nexus Arena)</option>
                <option value="Gomti Nagar">Gomti Nagar (Overdrive Lounge)</option>
                <option value="Aliganj">Aliganj (PixelStrike Cafe)</option>
              </select>
            </div>

            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Gamepad2 className="w-3.5 h-3.5 text-blue-600" />
                Hardware Battle Station
              </label>
              <select
                value={gamingDevice}
                onChange={(e) => setGamingDevice(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="pc_rtx4080">PC: RTX 4080 (240Hz Esports)</option>
                <option value="ps5">PlayStation 5 (4K 120Hz OLED)</option>
                <option value="racing_sim">Logitech G29 Racing Sim Cockpit</option>
                <option value="vr_quest3">Meta Quest 3 VR Pod</option>
              </select>
            </div>

            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                Play Date
              </label>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              />
            </div>

            <div className="p-2 sm:p-2.5">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                <Timer className="w-3.5 h-3.5 text-blue-600" />
                Play Session
              </label>
              <select
                value={gamingDuration}
                onChange={(e) => setGamingDuration(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value={1}>1 Hour (Quick Warmup)</option>
                <option value={2}>2 Hours (Competitive Ranked)</option>
                <option value={4}>4 Hours (LAN Tournament Block)</option>
                <option value={6}>6 Hours (All-Nighter)</option>
              </select>
            </div>

            <div className="p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex-1">
                <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Stations
                </label>
                <select
                  value={stationCount}
                  onChange={(e) => setStationCount(Number(e.target.value))}
                  className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value={1}>Solo Player (1 Station)</option>
                  <option value={2}>Duo (2 Stations)</option>
                  <option value={5}>Full Squad (5 Stations)</option>
                </select>
              </div>

              <button
                type="submit"
                className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.02] shrink-0"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Find Studios</span>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
