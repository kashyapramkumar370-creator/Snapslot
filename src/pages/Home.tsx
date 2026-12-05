import React from 'react';
import { Link } from 'react-router-dom';
import {
  Clock, ShieldCheck, Building2, CheckCircle2,
  MapPin, ChevronRight, HelpCircle, ArrowRight,
  CreditCard, Heart, Sparkles
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { SearchBar } from '@/components/booking/SearchBar';
import { HotelCard } from '@/components/booking/HotelCard';

const POPULAR_CITIES = [
  {
    name: 'Lucknow',
    stays: '24+ Stays',
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=300&auto=format&fit=crop&q=80',
  },
  {
    name: 'Delhi NCR',
    stays: '45+ Stays',
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=300&auto=format&fit=crop&q=80',
  },
  {
    name: 'Mumbai',
    stays: '38+ Stays',
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=300&auto=format&fit=crop&q=80',
  },
  {
    name: 'Bengaluru',
    stays: '32+ Stays',
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=300&auto=format&fit=crop&q=80',
  },
  {
    name: 'Ayodhya',
    stays: '18+ Stays',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&auto=format&fit=crop&q=80',
  },
  {
    name: 'Varanasi',
    stays: '20+ Stays',
    image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=300&auto=format&fit=crop&q=80',
  },
  {
    name: 'Jaipur',
    stays: '16+ Stays',
    image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=300&auto=format&fit=crop&q=80',
  },
  {
    name: 'Agra',
    stays: '14+ Stays',
    image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=300&auto=format&fit=crop&q=80',
  }
];

export const Home: React.FC = () => {
  const { hotels } = useAppStore();
  const approvedHotels = hotels.filter(h => h.status === 'approved');
  const recommendedStays = approvedHotels.slice(0, 4);

  return (
    <div className="min-h-screen bg-white text-slate-900">

      {/* ── BREVISTAY-STYLE HERO BANNER + FLOATING SEARCH ── */}
      <section className="relative bg-[#0F172A] text-white pt-12 pb-16 sm:pt-16 sm:pb-20 overflow-hidden">
        {/* Subtle Hotel Background Image */}
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1600&auto=format&fit=crop&q=80"
            alt="Luxury hourly hotel room"
            className="w-full h-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/85 via-[#0F172A]/75 to-[#0F172A]/95" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-blue-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>India&apos;s Smart Hourly Hotel Platform</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Pay Only For The <span className="text-blue-400">Hours You Stay</span>
            </h1>

            <p className="text-xs sm:text-base text-slate-300 font-medium max-w-xl mx-auto">
              Book verified rooms for 3, 6, 12, or 24 hours. 100% couple-friendly, local ID accepted, and Pay at Hotel available.
            </p>
          </div>

          {/* Floating Search Panel */}
          <div id="search-panel" className="max-w-5xl mx-auto">
            <SearchBar defaultCategory="stays" />
          </div>

          {/* Quick Trust & Filter Strip */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs font-semibold text-slate-200 pt-1">
            <span className="flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              100% Couple Friendly
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Local ID Accepted
            </span>
            <span className="flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-amber-400" />
              Pay at Hotel Available
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              24x7 Flexible Check-in
            </span>
          </div>
        </div>
      </section>

      {/* ── POPULAR CITIES BAR (CIRCULAR BREVISTAY STYLE) ── */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Explore Hourly Hotels by City
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Select a city to check hourly room slots starting ₹199</p>
          </div>
          <Link to="/search" className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
            <span>All Cities</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex items-center justify-start md:justify-between gap-5 overflow-x-auto pb-2 no-scrollbar">
          {POPULAR_CITIES.map((city, idx) => (
            <Link
              key={idx}
              to={`/search?location=${encodeURIComponent(city.name)}`}
              className="group flex flex-col items-center shrink-0 transition-transform hover:-translate-y-1"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full p-0.5 bg-white border-2 border-slate-200 group-hover:border-blue-600 shadow-xs transition-all">
                <img
                  src={city.image}
                  alt={city.name}
                  className="w-full h-full rounded-full object-cover"
                />
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 bg-slate-900 text-[9px] font-bold text-white rounded-full shadow-xs">
                  {city.stays}
                </span>
              </div>
              <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600 mt-3 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-blue-500" />
                {city.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── RECOMMENDED HOURLY HOTELS IN LUCKNOW ── */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-7 gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-600">
              Verified Properties
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
              Top Hourly Stays in Lucknow
            </h2>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors self-start sm:self-auto"
          >
            <span>View All Stays</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex flex-col gap-5">
          {recommendedStays.map(hotel => (
            <HotelCard key={hotel.id} hotel={hotel} />
          ))}
        </div>
      </section>

      {/* ── WHY CHOOSE SNAPSLOT (4 CLEAN CARDS) ── */}
      <section className="py-14 bg-slate-50/70 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-600">
              Why SnapSlot
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              Smart Hourly Stays. Zero Full-Day Lock-in.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: 'Pay Only For Hours Used',
                desc: 'Choose 1h, 3h, 6h, 12h or 24h slots and save up to 60% vs full-day tariffs.',
                icon: Clock,
                color: 'bg-blue-50 text-blue-600 border-blue-200',
              },
              {
                title: '100% Couple Friendly',
                desc: 'Verified safe hotels welcoming unmarried couples with valid local or govt ID.',
                icon: Heart,
                color: 'bg-rose-50 text-rose-600 border-rose-200',
              },
              {
                title: 'Pay at Hotel Option',
                desc: 'Book online with zero upfront anxiety and pay directly at hotel reception.',
                icon: CreditCard,
                color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
              },
              {
                title: 'Instant Confirmation',
                desc: 'Fast booking code & priority front-desk check-in at your exact arrival hour.',
                icon: CheckCircle2,
                color: 'bg-amber-50 text-amber-600 border-amber-200',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── EXPLORE MORE SPACES (PG, STUDY, GAMING) ── */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-600">
              Beyond Hotels
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-0.5">
              Also Book PG Stays, Study Libraries &amp; Gaming Arenas
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/search?category=pg" className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col">
            <div className="h-44 overflow-hidden">
              <img src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=600&auto=format&fit=crop&q=80" alt="PG & Co-Living" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="p-5 space-y-1.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">PG &amp; Co-Living</span>
              <h3 className="text-base font-extrabold text-slate-900">Student &amp; Executive PG</h3>
              <p className="text-xs text-slate-600">Hourly &amp; monthly furnished stays near coaching hubs and IT parks.</p>
            </div>
          </Link>

          <Link to="/study" className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col">
            <div className="h-44 overflow-hidden">
              <img src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=600&auto=format&fit=crop&q=80" alt="Study Library" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="p-5 space-y-1.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600">Study Libraries</span>
              <h3 className="text-base font-extrabold text-slate-900">Silent Study Pods</h3>
              <p className="text-xs text-slate-600">Quiet AC reading cabins, ergonomic desks &amp; 1 Gbps Wi-Fi from ₹39/hr.</p>
            </div>
          </Link>

          <Link to="/gaming" className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col">
            <div className="h-44 overflow-hidden">
              <img src="https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80" alt="Gaming Studio" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div className="p-5 space-y-1.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">Gaming Arenas</span>
              <h3 className="text-base font-extrabold text-slate-900">RTX 4080 &amp; PS5 Studios</h3>
              <p className="text-xs text-slate-600">High-FPS eSports PCs, PS5 4K OLED lounges &amp; racing cockpits by the hour.</p>
            </div>
          </Link>
        </div>
      </section>

      {/* ── HOTEL PARTNER CTA BANNER ── */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="bg-gradient-to-r from-[#0F172A] to-[#1E293B] text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold uppercase tracking-wider text-blue-300">
              <Building2 className="w-3.5 h-3.5" />
              Partner With SnapSlot
            </span>
            <h3 className="text-2xl sm:text-3xl font-black">
              Own a Hotel or PG? Monetize Idle Daytime Rooms.
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              List your property in 5 minutes, track Pay-at-Hotel commissions transparently, and get live guest issue alerts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/partner-register"
              className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md transition-colors flex items-center gap-2"
            >
              <span>List Your Property</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login?role=host"
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
            >
              Partner Demo Login
            </Link>
          </div>
        </div>
      </section>

      {/* ── COMPACT FAQ ── */}
      <section id="how-it-works" className="py-14 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <HelpCircle className="w-7 h-7 text-blue-600 mx-auto mb-2" />
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Frequently Asked Questions</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              q: 'Can I check in at any hour of the day or night?',
              a: 'Yes! Choose your exact start time (e.g. 6 AM or 11 PM) for 1, 3, 6, 12, or 24 hours without fixed 12 PM rules.'
            },
            {
              q: 'Are unmarried couples & local IDs allowed?',
              a: 'Yes, all properties marked Couple-Friendly & Local ID Accepted welcome adult guests with valid Government ID.'
            },
            {
              q: 'Can I pay directly at the hotel?',
              a: 'Yes! Select "Pay at Hotel" at checkout on eligible properties and pay at reception upon arrival.'
            },
            {
              q: 'What if I face any issue during my stay?',
              a: 'You can flag any problem directly from My Bookings — it immediately alerts the Hotel Partner dashboard in real time.'
            }
          ].map((faq, idx) => (
            <div key={idx} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-2xs">
              <h3 className="text-sm font-bold text-slate-900 mb-1.5">{faq.q}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
