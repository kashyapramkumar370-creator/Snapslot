import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shuffle, Sparkles, X, Bookmark, Info } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import PosterArt from './PosterArt';

export default function SurpriseModal() {
  const {
    surpriseMovie,
    setSurpriseMovie,
    triggerSurpriseMe,
    setWhyModalMovie,
    isInWatchlist,
    toggleWatchlist,
  } = useMoodflix();

  if (!surpriseMovie) return null;
  const saved = isInWatchlist(surpriseMovie.id);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
          animate={{ opacity: 1, scale: 1, rotateX: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="glass-panel relative w-full max-w-md overflow-hidden rounded-3xl p-6 text-center"
        >
          <button
            type="button"
            onClick={() => setSurpriseMovie(null)}
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15"
            aria-label="Close surprise modal"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-pink-500/30 bg-pink-500/15 px-3 py-1 text-xs font-semibold text-pink-200">
            <Sparkles className="h-3.5 w-3.5" />
            Surprise Mood Pick • {surpriseMovie.matchScore}% Match
          </div>

          <div className="mx-auto mt-4 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15">
            <PosterArt movie={surpriseMovie} />
          </div>

          <h3 className="mt-4 font-display text-2xl font-bold text-white">{surpriseMovie.title}</h3>
          <p className="mt-1 text-xs text-purple-300">
            {surpriseMovie.year} • {surpriseMovie.genres?.join(' · ')}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            {surpriseMovie.whyMatches}
          </p>

          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={triggerSurpriseMe}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <Shuffle className="h-3.5 w-3.5 text-purple-400" />
              Spin Again
            </button>
            <button
              type="button"
              onClick={() => toggleWatchlist(surpriseMovie)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                saved
                  ? 'border-pink-400/50 bg-pink-500/20 text-pink-200'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
              {saved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => {
                const m = surpriseMovie;
                setSurpriseMovie(null);
                setWhyModalMovie(m);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Info className="h-3.5 w-3.5" />
              Details
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
