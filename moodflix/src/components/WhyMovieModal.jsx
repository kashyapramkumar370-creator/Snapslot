import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Star, Bookmark, ExternalLink, ShieldAlert } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import PosterArt from './PosterArt';
import { MOOD_MAP } from '../data/moods';

export default function WhyMovieModal() {
  const { whyModalMovie, setWhyModalMovie, analysisResult, isInWatchlist, toggleWatchlist, isDemoCatalog } =
    useMoodflix();

  if (!whyModalMovie) return null;

  const saved = isInWatchlist(whyModalMovie.id);
  const moodObj = MOOD_MAP[analysisResult?.primaryMood] || MOOD_MAP.romantic;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="glass-panel relative w-full max-w-2xl overflow-hidden rounded-3xl"
        >
          <button
            type="button"
            onClick={() => setWhyModalMovie(null)}
            className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-slate-200 hover:bg-white/15"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="grid md:grid-cols-5">
            <div className="md:col-span-2 aspect-[3/4] md:aspect-auto">
              <PosterArt movie={whyModalMovie} />
            </div>

            <div className="md:col-span-3 p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/20 border border-purple-400/30 px-2.5 py-0.5 text-xs font-semibold text-purple-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    {whyModalMovie.matchScore}% Mood Match
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-300" />
                    {whyModalMovie.rating}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-bold text-white">
                  {whyModalMovie.title}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {whyModalMovie.year} • {whyModalMovie.type} • {whyModalMovie.genres?.join(', ')}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {whyModalMovie.synopsis}
                </p>

                {/* Emotional Connection */}
                <div className="mt-4 rounded-2xl border border-purple-500/25 bg-purple-500/10 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                    Why This Movie Matches "{analysisResult?.trackTitle}"
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {whyModalMovie.whyMatches}
                  </p>

                  {whyModalMovie.scoreBreakdown && (
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                      <div>
                        <div className="text-xs font-bold text-white">
                          {whyModalMovie.scoreBreakdown.moodAlignment}%
                        </div>
                        <div className="text-[10px] text-slate-400">Mood Fit</div>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">
                          {whyModalMovie.scoreBreakdown.energySync}%
                        </div>
                        <div className="text-[10px] text-slate-400">Energy Sync</div>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">
                          {whyModalMovie.scoreBreakdown.emotionalDepth}%
                        </div>
                        <div className="text-[10px] text-slate-400">Depth Match</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* OTT Availability */}
                <div className="mt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Available Platforms ({moodObj.name} Match)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {whyModalMovie.platforms?.map((p) => (
                      <span
                        key={p}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-200"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                  {isDemoCatalog && !whyModalMovie.verifiedWatchLink && (
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      Demo OTT availability shown. Add VITE_TMDB_API_KEY for live regional watch links.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleWatchlist(whyModalMovie)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                    saved
                      ? 'border-pink-400/50 bg-pink-500/20 text-pink-200'
                      : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                  {saved ? 'Saved in Watchlist' : 'Add to Watchlist'}
                </button>

                {whyModalMovie.verifiedWatchLink && (
                  <a
                    href={whyModalMovie.verifiedWatchLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110"
                  >
                    Watch Now
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
