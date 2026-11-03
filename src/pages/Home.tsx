import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Clock, Shield, Building2, Sparkles, CheckCircle2, 
  MapPin, Train, GraduationCap, ChevronRight, HelpCircle,
  BookOpen, Gamepad2, ArrowRight,
  ShieldCheck, VolumeX, Cpu, Lock
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { SearchBar } from '@/components/booking/SearchBar';
import { HotelCard } from '@/components/booking/HotelCard';
import { Button } from '@/components/ui/Button';

// Circular City Icons Data
const POPULAR_CITIES = [
  {
    name: 'Lucknow',
    tag: 'Active Launch',
    stays: '24+ Stays',
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-blue-50 text-blue-600 border-blue-200'
  },
  {
    name: 'Delhi NCR',
    tag: 'Transit Hub',
    stays: '45+ Stays',
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-slate-100 text-slate-800 border-slate-300'
  },
  {
    name: 'Mumbai',
    tag: 'Metro & Airport',
    stays: '38+ Stays',
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  {
    name: 'Bengaluru',
    tag: 'Tech Parks',
    stays: '32+ Stays',
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-blue-50 text-blue-600 border-blue-200'
  },
  {
    name: 'Ayodhya',
    tag: 'Pilgrimage',
    stays: '18+ Stays',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  {
    name: 'Varanasi',
    tag: 'Ghats & Cantt',
    stays: '20+ Stays',
    image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-slate-100 text-slate-800 border-slate-300'
  },
  {
    name: 'Jaipur',
    tag: 'Pink City',
    stays: '16+ Stays',
    image: 'https://images.unsplash.com/photo-1603258849063-fb56e26710b8?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-blue-50 text-blue-600 border-blue-200'
  },
  {
    name: 'Agra',
    tag: 'Near Cantt',
    stays: '14+ Stays',
    image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=300&auto=format&fit=crop&q=80',
    iconColor: 'bg-amber-50 text-amber-700 border-amber-200'
  }
];

export const Home: React.FC = () => {
  const { hotels } = useAppStore();
  const approvedHotels = hotels.filter(h => h.status === 'approved');
  const recommendedStays = approvedHotels.slice(0, 3);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      
      {/* ── SECTION 1 & 2: PREMIUM CLEAN WHITE HERO ── */}
      <section className="relative pt-10 pb-16 md:pt-16 md:pb-20 overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center mb-12">
            
            {/* Left Column (45% width) */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Eyebrow */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-extrabold uppercase tracking-widest text-blue-700 shadow-2xs">
                <span>Flexible Stays & Spaces</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-black font-serif text-slate-900 leading-[1.12] tracking-tight">
                A place to pause, <br />
                focus or play — <br />
                <span className="text-blue-600 italic font-normal">by the hour.</span>
              </h1>

              {/* Supporting Text */}
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium max-w-lg">
                Discover affordable hourly hotel rooms, peaceful study libraries, and high-performance gaming studios. Book only the time you actually need.
              </p>

              {/* CTA Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a 
                  href="#search-panel" 
                  className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-md transition-all hover:scale-[1.02] flex items-center gap-2"
                >
                  <span>Find Your Space</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </a>

                <a 
                  href="#how-it-works" 
                  className="px-4 py-3 text-xs sm:text-sm font-bold text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5"
                >
                  <span>How it works</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </a>
              </div>

              {/* Supporting Line */}
              <div className="pt-3 border-t border-slate-200 text-[11px] font-semibold text-slate-500 flex items-center gap-2">
                <span>Hourly Hotels</span>
                <span className="text-slate-300">·</span>
                <span>Study Libraries</span>
                <span className="text-slate-300">·</span>
                <span>Gaming Studios</span>
                <span className="text-slate-300">·</span>
                <span>Membership Plans</span>
              </div>
            </div>

            {/* Right Column: Photography with Previews (55% width) */}
            <div className="lg:col-span-7 relative">
              <div className="relative rounded-3xl overflow-hidden bg-slate-100 border border-slate-200 shadow-lg group">
                <img 
                  src="https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&auto=format&fit=crop&q=85" 
                  alt="SnapSlot verified hourly hotel room interior" 
                  className="w-full h-[380px] sm:h-[460px] object-cover group-hover:scale-[1.02] transition-transform duration-700"
                />

                {/* Verified badge */}
                <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-slate-900 text-xs font-bold shadow-sm flex items-center gap-1.5 border border-slate-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Verified Partner Hotel</span>
                </div>

                {/* Bottom Previews for Study & Gaming */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3">
                  <Link 
                    to="/study" 
                    className="flex-1 p-2.5 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3 hover:bg-white transition-all hover:scale-102"
                  >
                    <img 
                      src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=160&auto=format&fit=crop&q=80" 
                      alt="Modern study library desk" 
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div className="truncate">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">Study Libraries</span>
                      <span className="text-xs font-bold text-slate-900 truncate block">Quiet Desks & Pods</span>
                    </div>
                  </Link>

                  <Link 
                    to="/gaming" 
                    className="flex-1 p-2.5 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3 hover:bg-white transition-all hover:scale-102"
                  >
                    <img 
                      src="https://images.unsplash.com/photo-1542751371-adc38448a05e?w=160&auto=format&fit=crop&q=80" 
                      alt="Gaming studio setup" 
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div className="truncate">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block">Gaming Studios</span>
                      <span className="text-xs font-bold text-slate-900 truncate block">RTX 4080 & PS5 Rigs</span>
                    </div>
                  </Link>
                </div>
              </div>
            </div>

          </div>

          {/* ── SECTION 3: MAIN SEARCH PANEL ── */}
          <div id="search-panel" className="max-w-5xl mx-auto pt-4">
            <SearchBar defaultCategory="stays" />
          </div>

        </div>
      </section>

      {/* ── POPULAR DESTINATIONS: CIRCULAR CITY ICONS ── */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="text-center mb-8">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-600 block mb-1">
            Explore By City
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-slate-900">
            Hourly Stays & Spaces Across India
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">Select a launch city to discover verified hotels, study libraries, and gaming studios</p>
        </div>

        <div className="flex items-center justify-start md:justify-center gap-5 sm:gap-7 overflow-x-auto pb-4 pt-1 px-2 no-scrollbar scroll-smooth">
          {POPULAR_CITIES.map((city, idx) => (
            <Link
              key={idx}
              to={`/search?location=${encodeURIComponent(city.name)}`}
              className="group flex flex-col items-center shrink-0 transition-transform duration-200 hover:-translate-y-1 focus:outline-none"
            >
              <div className={`w-8 h-8 rounded-full border flex items-center justify-center shadow-2xs transition-colors duration-200 group-hover:scale-110 mb-1.5 ${city.iconColor}`}>
                <MapPin className="w-4 h-4" />
              </div>

              <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors duration-150 mb-2">
                {city.name}
              </span>

              <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-1 bg-white border-2 border-slate-200 shadow-xs group-hover:border-blue-600 group-hover:shadow-md transition-all duration-200">
                <img
                  src={city.image}
                  alt={city.name}
                  className="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 bg-slate-900 text-[9px] font-extrabold text-white rounded-full shadow-2xs">
                  {city.stays}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── 3 SERVICE CATEGORIES (LUGGAGE REMOVED) ── */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100 bg-slate-50/50">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Universal Platform</span>
            <h2 className="text-2xl sm:text-3xl font-black font-serif text-slate-900 mt-1">
              Three Flexible Services. Zero Full-Day Lock-in.
            </h2>
          </div>
          <Link to="/search" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
            <span>Explore all services</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Stays */}
          <Link to="/search" className="group bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col">
            <div className="h-48 overflow-hidden bg-slate-900">
              <img src="https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&auto=format&fit=crop&q=80" alt="Hourly hotel room for flexible short stays" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Hourly Hotels</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Flexible Hotel Stays</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">Book 1h, 2h, 4h, 6h, 12h, or 24h slots for quick freshening up, transit rest, or business stops.</p>
              </div>
              <span className="text-xs font-bold text-blue-600 group-hover:text-blue-800 flex items-center gap-1 pt-2">
                Browse Hourly Stays <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          {/* Card 2: Study Libraries */}
          <Link to="/study" className="group bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col">
            <div className="h-48 overflow-hidden bg-slate-900">
              <img src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=600&auto=format&fit=crop&q=80" alt="Silent study library pod with ergonomic desk" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Study Libraries</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Silent Study Pods & Libraries</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">Sound-insulated individual cabins, dual monitor coding pods, and 1 Gbps fiber Wi-Fi across city libraries.</p>
              </div>
              <span className="text-xs font-bold text-emerald-600 group-hover:text-emerald-800 flex items-center gap-1 pt-2">
                View Library Seat Maps <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          {/* Card 3: Gaming Studios */}
          <Link to="/gaming" className="group bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col">
            <div className="h-48 overflow-hidden bg-slate-900">
              <img src="https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80" alt="High-performance eSports gaming station with RTX graphics" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">eSports & VR</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Gaming Studios & Arenas</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">RTX 4080 rigs, 240Hz monitors, PlayStation 5 4K OLED lounges, and force-feedback sim racing cockpits.</p>
              </div>
              <span className="text-xs font-bold text-indigo-600 group-hover:text-indigo-800 flex items-center gap-1 pt-2">
                Choose Battle Station <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* ── RECOMMENDED STAYS SECTION ── */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Verified Properties</span>
            <h2 className="text-2xl sm:text-3xl font-black font-serif text-slate-900 mt-1">
              Popular Short-Stay Hotels in Lucknow
            </h2>
          </div>
          <Link to="/search" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
            <span>View all stays</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex flex-col gap-5">
          {recommendedStays.map(hotel => (
            <HotelCard key={hotel.id} hotel={hotel} />
          ))}
        </div>
      </section>

      {/* ── PROMO CARDS: FULL DAY & MEMBERSHIP OFFERS ── */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Full Day Bookings */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden shadow-xs hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <span className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider rounded-full border border-blue-200">
                New Feature
              </span>
              <span className="text-2xl">🌅</span>
            </div>
            <div className="space-y-2 mb-6">
              <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                Introducing Full Day Bookings 🥳
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Need to extend your stay? You can now book uninterrupted 24-hour full day stays across all verified partner hotels in India with free cancellation options.
              </p>
            </div>
            <div>
              <Link
                to="/search"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                <span>Explore Stays</span>
                <ArrowRight className="w-3.5 h-3.5 text-blue-400" />
              </Link>
            </div>
          </div>

          {/* Card 2: Special Offers */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden shadow-xs hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <span className="px-3 py-1 bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wider rounded-full border border-amber-200">
                Special Offers
              </span>
              <span className="text-2xl">🎁</span>
            </div>
            <div className="space-y-2 mb-6">
              <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                Exciting Stay Discounts ✨
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Enjoy instant discounts on daytime stays, cashback with SnapSlot wallet coins, and flexible check-in times on verified hotels.
              </p>
            </div>
            <div>
              <Link
                to="/search"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                <span>View Discounted Stays</span>
                <ArrowRight className="w-3.5 h-3.5 text-white" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── BENEFITS OF SNAPSLOT (4 VISUAL TILES) ── */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100 bg-slate-50/50">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600 block mb-2">
            Why Choose Us
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-slate-900">
            Benefits of SnapSlot Hourly Stays
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Smart, dignified, flexible short-stays engineered around your real schedule
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              title: 'Freedom of anytime check-in',
              subtitle: 'Check in at 6 AM or 11 PM without paying for unlived hours.',
              image: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=600&auto=format&fit=crop&q=80'
            },
            {
              title: 'Hourly hotels across all major cities',
              subtitle: 'Prime locations near transit hubs, tech corridors, and exam centers.',
              image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&auto=format&fit=crop&q=80'
            },
            {
              title: 'Budget, premium and luxury properties',
              subtitle: 'From quick shower lounges to 4-star executive suites.',
              image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&auto=format&fit=crop&q=80'
            },
            {
              title: 'Couple friendly properties',
              subtitle: 'Verified safe, local ID accepted with 100% privacy and zero judgment.',
              image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80'
            }
          ].map((benefit, idx) => (
            <div 
              key={idx}
              className="group relative h-72 rounded-3xl overflow-hidden border border-slate-200 shadow-xs hover:shadow-lg transition-all"
            >
              <img
                src={benefit.image}
                alt={benefit.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/40 to-transparent flex flex-col justify-end p-5 text-white">
                <h3 className="text-base font-bold font-serif leading-snug mb-1 text-white">
                  {benefit.title}
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {benefit.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW SNAPSLOT WORKS ── */}
      <section id="how-it-works" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600 block mb-2">Simplicity & Speed</span>
          <h2 className="text-3xl font-black font-serif text-slate-900">How SnapSlot Works</h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">Book your space in 60 seconds with instant front-desk check-in.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { step: '01', title: 'Choose Your Service', desc: 'Select from verified hotel rooms, quiet study libraries, or gaming studios.' },
            { step: '02', title: 'Pick Exact Hours', desc: 'Book strictly 1h, 2h, 4h, 6h, 12h, or 24h slots starting at any time you choose.' },
            { step: '03', title: 'Instant Confirmation', desc: 'Instant booking voucher & 6-digit confirmation PIN generated upon checkout.' },
            { step: '04', title: 'Smooth Check-in', desc: 'Present your booking ID to front-desk reception to receive your keys immediately.' }
          ].map((item, idx) => (
            <div key={idx} className="p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
              <span className="font-serif text-3xl font-black text-blue-600 block">{item.step}</span>
              <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── APP DOWNLOAD BANNER ── */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8 shadow-xs">
          <div className="space-y-3 max-w-xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 border border-blue-200 flex items-center justify-center text-2xl">
                📲
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-black font-serif text-slate-900">
                  Mobile App Coming Soon
                </h3>
                <p className="text-xs text-blue-600 font-bold">Native iOS & Android Experiences in Development 🚀</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Fast hourly discovery, dynamic SecurePass QR check-in, and exclusive hourly micro-stay offers right on your phone.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600">
              <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-medium">✓ Instant booking</span>
              <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-medium">✓ Secure QR Check-in</span>
              <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-medium">✓ 24/7 in-app support</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
            <div className="w-20 h-20 bg-slate-50 p-2 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-center">
              <img src="/logo.jpg" alt="SnapSlot App Preview" className="w-full h-full object-cover rounded-lg" />
            </div>
            <div className="text-left space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block">Early Access</span>
              <span className="text-xs font-bold text-slate-900 block">iOS & Android</span>
              <span className="text-[10px] text-blue-600 font-semibold block">Launching Soon</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ACCORDION ── */}
      <section className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <HelpCircle className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <h2 className="text-3xl font-black font-serif text-slate-900">Frequently Asked Questions</h2>
          <p className="text-sm text-slate-500 mt-1 font-medium">Everything you need to know about universal hourly bookings</p>
        </div>

        <div className="space-y-4">
          {[
            {
              q: 'Can I check in at any hour of the day or night?',
              a: 'Yes! Unlike traditional hotels with fixed 12:00 PM check-in times, SnapSlot lets you choose your exact slot start time (e.g. 06:30 AM or 11:00 PM) for 1, 2, 4, 6, 12, or 24 hours.'
            },
            {
              q: 'How does the express QR check-in work?',
              a: 'Once your booking is confirmed, you receive a dynamic SecurePass QR and 6-digit backup PIN. The hotel front-desk or venue manager scans it with their SnapSlot terminal, releasing your room key or desk pod in under 2 seconds.'
            },
            {
              q: 'Is Government ID required for hourly check-in?',
              a: 'Yes. In strict accordance with hospitality regulations and local authority guidelines, all adult guests must present valid Government-issued ID (Aadhaar, Passport, Driving License, or Voter ID) at check-in.'
            },
            {
              q: 'What if my train, bus, or exam schedule gets delayed?',
              a: 'SnapSlot has a transparent cancellation policy. Cancelling more than 24 hours prior gives you a 100% full cash refund. Tiered cash and wallet coin refunds apply within 24 hours.'
            }
          ].map((faq, idx) => (
            <div key={idx} className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-2">{faq.q}</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
