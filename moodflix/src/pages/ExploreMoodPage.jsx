import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowRight } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOODS, MOOD_MAP } from '../data/moods';
import MoodSpectrum from '../components/MoodSpectrum';
import MovieCard from '../components/MovieCard';

export default function ExploreMoodPage() {
  const { analysisResult, selectManualMood, rankedRecommendations } = useMoodflix();
  const activeMood = MOOD_MAP[analysisResult?.primaryMood] || MOOD_MAP.romantic;

  const topMatches = rankedRecommendations.slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1 text-xs font-medium text-purple-200">
            <Compass className="h-3.5 w-3.5" />
            <span>Explore by Emotion</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            Discover Cinema Without Music
          </h1>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">
            Select any of the 10 emotional atmospheres below to immediately curate movies and series that fit how you feel right now.
          </p>
        </div>

        <Link
          to="/recommendations"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
        >
          Open Full Recommendations
          <ArrowRight className="h-4 w-4 text-purple-400" />
        </Link>
      </div>

      {/* Interactive Mood Spectrum */}
      <div className="mt-8">
        <MoodSpectrum selectedMoodId={activeMood.id} onSelectMood={selectManualMood} />
      </div>

      {/* All 10 Mood Cards */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {MOODS.map((m) => {
          const selected = m.id === activeMood.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => selectManualMood(m.id)}
              className={`glass-card rounded-2xl p-4 text-left transition ${
                selected ? 'border-purple-400 ring-1 ring-purple-400/40 bg-purple-500/10' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: m.color, boxShadow: `0 0 12px ${m.color}` }}
                />
                <span className="text-[10px] text-slate-400">{m.defaultMetrics.tempo} BPM</span>
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-white">{m.name}</h3>
              <p className="text-[11px] font-medium text-purple-300/80">{m.label}</p>
              <p className="mt-1.5 text-[11px] text-slate-400 line-clamp-2">{m.description}</p>
            </button>
          );
        })}
      </div>

      {/* Instant Matched Results */}
      <div className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">
            Top Picks for <span className="text-purple-300">{activeMood.name}</span>
          </h2>
          <span className="text-xs text-slate-400">{activeMood.genres.join(' • ')}</span>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {topMatches.map((movie, idx) => (
            <MovieCard key={movie.id} movie={movie} index={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}
