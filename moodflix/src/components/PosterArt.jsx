import React from 'react';
import { Film, Tv } from 'lucide-react';

export default function PosterArt({ movie, className = '' }) {
  if (movie.posterUrl) {
    return (
      <img
        src={movie.posterUrl}
        alt={`${movie.title} poster`}
        className={`h-full w-full object-cover ${className}`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br ${
        movie.posterPalette || 'from-purple-900 via-slate-900 to-blue-950'
      } p-4 ${className}`}
    >
      {/* Subtle cinematic spotlight & grain */}
      <div className="pointer-events-none absolute inset-0 film-grain opacity-60" />
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl" />

      <div className="relative z-10 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">
        <span className="flex items-center gap-1">
          {movie.type === 'Series' ? <Tv className="h-3 w-3" /> : <Film className="h-3 w-3" />}
          {movie.type}
        </span>
        <span>{movie.year}</span>
      </div>

      <div className="relative z-10 my-auto py-3">
        <p className="text-[9px] font-medium uppercase tracking-[0.25em] text-purple-200/80 mb-1.5">
          {movie.posterTagline || movie.genres?.join(' • ')}
        </p>
        <h4 className="font-display text-lg font-bold leading-tight text-white drop-shadow-md line-clamp-3">
          {movie.title}
        </h4>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-2 text-[10px] text-white/75">
        <span className="truncate">{movie.genres?.slice(0, 2).join(' · ')}</span>
        <span className="font-semibold text-amber-300">★ {movie.rating}</span>
      </div>
    </div>
  );
}
