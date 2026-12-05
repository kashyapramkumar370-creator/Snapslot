import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shuffle, Sparkles, SlidersHorizontal, ShieldAlert, Search } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOOD_MAP } from '../data/moods';
import { OTT_PLATFORMS } from '../data/movies';
import MovieCard from '../components/MovieCard';

export default function RecommendationsPage() {
  const {
    analysisResult,
    filteredRecommendations,
    selectedPlatform,
    setSelectedPlatform,
    triggerSurpriseMe,
    isDemoCatalog,
    isLoadingCatalog,
    catalogRegion,
  } = useMoodflix();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const mood = MOOD_MAP[analysisResult?.primaryMood] || MOOD_MAP.romantic;

  const displayedMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return filteredRecommendations.filter((m) => {
      const matchesType = typeFilter === 'all' || m.type === typeFilter;
      const matchesQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    });
  }, [filteredRecommendations, searchQuery, typeFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${mood.badgeBg}`}>
                Active Mood: {analysisResult?.classifiedLabel || mood.name}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                {isDemoCatalog ? 'Demo Catalog Data' : `Live TMDB (${catalogRegion})`}
              </span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
              Movie & Series Recommendations
            </h1>
            <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
              Ranked deterministically for <span className="text-white font-medium">{analysisResult?.trackTitle}</span> using emotional vector proximity, genre affinity, and mood alignment.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={triggerSurpriseMe}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 transition hover:brightness-110"
            >
              <Shuffle className="h-4 w-4" />
              Surprise Me
            </button>
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              <Sparkles className="h-4 w-4 text-purple-400" />
              Change Music
            </Link>
          </div>
        </div>

        {isDemoCatalog && (
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-amber-400/20 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100/90">
            <ShieldAlert className="h-4 w-4 text-amber-300 shrink-0" />
            <span>
              Honest Demo Mode: Match scores & OTT availability are computed from curated demo catalog data. Add <code className="text-amber-200">VITE_TMDB_API_KEY</code> in <code className="text-amber-200">.env</code> for live TMDB posters and regional watch links.
            </span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* OTT Platform Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            OTT:
          </span>
          {OTT_PLATFORMS.map((plat) => (
            <button
              key={plat.id}
              type="button"
              onClick={() => setSelectedPlatform(plat.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                selectedPlatform === plat.id
                  ? 'border-purple-400 bg-purple-600 text-white shadow-md shadow-purple-500/25'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {plat.name}
            </button>
          ))}
        </div>

        {/* Search + Type Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter titles or genres..."
              className="rounded-xl border border-white/15 bg-white/5 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="flex rounded-xl border border-white/10 bg-white/5 p-0.5 text-xs">
            {['all', 'Movie', 'Series'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  typeFilter === t ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t === 'all' ? 'All' : t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Movie Grid */}
      {isLoadingCatalog ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-96 animate-pulse rounded-2xl bg-white/5 border border-white/10" />
          ))}
        </div>
      ) : displayedMovies.length === 0 ? (
        <div className="mt-12 glass-panel rounded-3xl p-10 text-center">
          <p className="font-display text-lg font-bold text-white">No matching titles for this filter</p>
          <p className="mt-1 text-sm text-slate-400">
            Try switching OTT platform filter back to "All Platforms" or clearing your search.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedPlatform('all');
              setSearchQuery('');
              setTypeFilter('all');
            }}
            className="mt-4 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayedMovies.map((movie, idx) => (
            <MovieCard key={movie.id} movie={movie} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
