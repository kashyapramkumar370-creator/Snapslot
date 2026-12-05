import React from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Sparkles, Star, ExternalLink, Info } from 'lucide-react';
import PosterArt from './PosterArt';
import { OTT_PLATFORMS } from '../data/movies';
import { useMoodflix } from '../context/MoodflixContext';

export default function MovieCard({ movie, index = 0 }) {
  const { isInWatchlist, toggleWatchlist, setWhyModalMovie, isDemoCatalog } = useMoodflix();
  const saved = isInWatchlist(movie.id);

  const getPlatformBadge = (platformName) => {
    const found = OTT_PLATFORMS.find((p) => p.id === platformName);
    return found?.badge || 'bg-white/10 text-slate-200 border-white/15';
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3) }}
      className="glass-card group flex flex-col overflow-hidden rounded-2xl"
    >
      {/* Poster + Match Score */}
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <PosterArt movie={movie} className="transition-transform duration-500 group-hover:scale-105" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090b16] via-transparent to-black/30" />

        {/* Mood Match Score Pill */}
        {typeof movie.matchScore === 'number' && (
          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-[#090b16]/85 px-2.5 py-1 text-xs font-semibold text-purple-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-purple-400" />
            <span>{movie.matchScore}% Match</span>
          </div>
        )}

        {/* Watchlist Button */}
        <button
          type="button"
          onClick={() => toggleWatchlist(movie)}
          aria-label={saved ? `Remove ${movie.title} from watchlist` : `Save ${movie.title} to watchlist`}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
            saved
              ? 'border-pink-400/60 bg-pink-500/30 text-pink-200'
              : 'border-white/20 bg-black/50 text-slate-200 hover:bg-white/15'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Rating & Year */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs">
          <span className="rounded-md bg-black/60 px-2 py-0.5 font-medium text-slate-200 backdrop-blur">
            {movie.year} • {movie.type}
          </span>
          <span className="flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 font-semibold text-amber-300 backdrop-blur">
            <Star className="h-3 w-3 fill-amber-300" />
            {movie.rating}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-bold text-white group-hover:text-purple-200 transition-colors">
          {movie.title}
        </h3>
        <p className="mt-1 text-xs font-medium text-purple-300/80">
          {movie.genres?.join(' • ')}
        </p>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-300 line-clamp-2">
          {movie.synopsis}
        </p>

        {/* Why This Movie snippet */}
        {movie.whyMatches && (
          <div className="mt-3 rounded-xl border border-purple-500/20 bg-purple-500/[0.07] p-2.5">
            <p className="text-[11px] leading-relaxed text-purple-100/90 line-clamp-2">
              <span className="font-semibold text-purple-300">Why it fits: </span>
              {movie.whyMatches}
            </p>
          </div>
        )}

        {/* OTT Platforms */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {movie.platforms?.map((plat) => (
            <span
              key={plat}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getPlatformBadge(plat)}`}
            >
              {plat}
            </span>
          ))}
          {isDemoCatalog && (
            <span className="text-[10px] text-slate-500 ml-auto">Demo OTT</span>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => setWhyModalMovie(movie)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <Info className="h-3.5 w-3.5 text-purple-400" />
            Why This Movie?
          </button>

          {movie.verifiedWatchLink ? (
            <a
              href={movie.verifiedWatchLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
            >
              Watch
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setWhyModalMovie(movie)}
              className="flex items-center justify-center gap-1 rounded-xl bg-purple-600/25 border border-purple-500/35 px-3 py-2 text-xs font-medium text-purple-200 transition hover:bg-purple-600/40"
              title="Demo catalog mode — connect TMDB API for verified watch links"
            >
              OTT Info
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
