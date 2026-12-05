import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Disc3, Sparkles, Menu, X, Bookmark, Compass, Activity, Film, Info, Music2 } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOOD_MAP } from '../data/moods';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Sparkles },
  { to: '/discover', label: 'Discover Music', icon: Music2 },
  { to: '/analysis', label: 'AI Mood Analysis', icon: Activity },
  { to: '/recommendations', label: 'Recommendations', icon: Film },
  { to: '/explore', label: 'Explore Moods', icon: Compass },
  { to: '/watchlist', label: 'Watchlist', icon: Bookmark },
  { to: '/about', label: 'About', icon: Info },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { analysisResult, watchlist, isPlaying } = useMoodflix();
  const activeMood = MOOD_MAP[analysisResult?.primaryMood] || MOOD_MAP.romantic;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06070d]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 via-blue-500 to-pink-500 p-[1px] shadow-lg shadow-purple-500/20">
            <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#090b16]">
              <Disc3 className={`h-5 w-5 text-purple-300 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '5s' }} />
            </div>
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              MOOD<span className="text-purple-400">FLIX</span>
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-slate-400">
              Audio-to-Cinema AI
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative z-10 flex items-center gap-1.5">
                    {label}
                    {to === '/watchlist' && watchlist.length > 0 && (
                      <span className="rounded-full bg-purple-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200 border border-purple-400/30">
                        {watchlist.length}
                      </span>
                    )}
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-lg bg-white/10 border border-white/15"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Active Mood Pill + Mobile Toggle */}
        <div className="flex items-center gap-3">
          <Link
            to="/analysis"
            className={`hidden sm:inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:brightness-110 ${activeMood.badgeBg}`}
            title="View AI Mood Analysis"
          >
            <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: activeMood.color }} />
            <span>Mood: {activeMood.name}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-white/10 bg-[#090b16]/95 backdrop-blur-xl overflow-hidden"
          >
            <div className="space-y-1 px-4 py-3">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-purple-500/20 text-white border border-purple-500/30'
                        : 'text-slate-300 hover:bg-white/5'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-purple-400" />
                    {label}
                  </span>
                  {to === '/watchlist' && watchlist.length > 0 && (
                    <span className="rounded-full bg-purple-500/30 px-2 py-0.5 text-xs text-purple-200">
                      {watchlist.length}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
