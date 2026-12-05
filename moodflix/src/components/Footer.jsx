import React from 'react';
import { Link } from 'react-router-dom';
import { Disc3, ShieldCheck } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';

export default function Footer() {
  const { isDemoCatalog } = useMoodflix();

  return (
    <footer className="border-t border-white/10 bg-[#05060b] pb-28 pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <Disc3 className="h-5 w-5 text-purple-400" />
              <span className="font-display text-lg font-bold text-white">MOODFLIX</span>
            </div>
            <p className="mt-2 text-sm text-slate-400 max-w-xs">
              Feel the Music. Discover Your Movie. An emotion-first entertainment discovery platform bridging audio mood intelligence with cinema.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <p className="font-semibold text-slate-200">Platform</p>
              <Link to="/discover" className="block text-slate-400 hover:text-purple-300">Discover Music</Link>
              <Link to="/analysis" className="block text-slate-400 hover:text-purple-300">AI Mood Analysis</Link>
              <Link to="/recommendations" className="block text-slate-400 hover:text-purple-300">Recommendations</Link>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-slate-200">Explore</p>
              <Link to="/explore" className="block text-slate-400 hover:text-purple-300">Explore by Mood</Link>
              <Link to="/watchlist" className="block text-slate-400 hover:text-purple-300">My Watchlist</Link>
              <Link to="/about" className="block text-slate-400 hover:text-purple-300">About MOODFLIX</Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Transparency & Data Notice</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {isDemoCatalog
                ? 'Running in Honest Demo Mode: movie metadata & OTT availability use curated demo data. Set VITE_TMDB_API_KEY to enable live TMDB metadata & regional watch providers.'
                : 'Live TMDB API connected for movie metadata & regional watch providers. Audio mood classification runs in modular demo/heuristic mode.'}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/5 pt-6 text-xs text-slate-500 sm:flex-row">
          <span>© {new Date().getFullYear()} MOODFLIX. Built with React, Vite & Framer Motion.</span>
          <span>OTT badges represent Netflix, Prime Video, JioHotstar, Apple TV+ & MUBI.</span>
        </div>
      </div>
    </footer>
  );
}
