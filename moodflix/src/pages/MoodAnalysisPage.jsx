import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, ArrowRight, Cpu, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOOD_MAP } from '../data/moods';
import MoodSpectrum from '../components/MoodSpectrum';

export default function MoodAnalysisPage() {
  const { analysisResult, selectManualMood, moodHistory, restoreHistoryEntry } = useMoodflix();

  const mood = MOOD_MAP[analysisResult?.primaryMood] || MOOD_MAP.romantic;
  const metrics = analysisResult?.metrics || mood.defaultMetrics;

  const gauges = [
    { label: 'Energy', value: metrics.energy, color: 'from-purple-500 to-fuchsia-500' },
    { label: 'Positivity (Valence)', value: metrics.valence, color: 'from-blue-400 to-cyan-400' },
    { label: 'Musical Intensity', value: metrics.intensity, color: 'from-pink-500 to-rose-500' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
            <Cpu className="h-3.5 w-3.5" />
            <span>{analysisResult?.sourceLabel || 'Demo Audio Profile'}</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            AI Mood Analysis Dashboard
          </h1>
        </div>

        <Link
          to="/recommendations"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 hover:brightness-110"
        >
          View Matched Movies
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Main Analysis Card */}
      <motion.div
        key={analysisResult?.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-8 glass-panel rounded-3xl p-6 sm:p-8"
      >
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-300">
              Mood Detected
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl uppercase tracking-tight">
              {analysisResult?.classifiedLabel || mood.name}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Source: <span className="font-semibold text-white">{analysisResult?.trackTitle}</span>
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Atmosphere</p>
                <p className="mt-1 font-display text-lg font-bold text-purple-200">
                  {metrics.atmosphere}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Tempo</p>
                <p className="mt-1 font-display text-lg font-bold text-blue-200">
                  {metrics.tempo} BPM
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5 text-xs text-amber-100/90">
              <ShieldCheck className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
              <span>{analysisResult?.confidenceNote}</span>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            {gauges.map((g) => (
              <div key={g.label}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-200">{g.label}</span>
                  <span className="font-display font-bold text-white">{g.value}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${g.value}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className={`h-full rounded-full bg-gradient-to-r ${g.color}`}
                  />
                </div>
              </div>
            ))}

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                Mapped Cinematic Genres
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {mood.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-purple-400/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-200"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Interactive Mood Spectrum */}
      <div className="mt-8">
        <MoodSpectrum selectedMoodId={analysisResult?.primaryMood} onSelectMood={selectManualMood} />
      </div>

      {/* Recent Mood History */}
      {moodHistory.length > 0 && (
        <div className="mt-8 glass-panel rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-400" />
              Recent Mood History
            </h3>
            <Link to="/watchlist" className="text-xs text-purple-300 hover:text-purple-200">
              Manage History →
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {moodHistory.slice(0, 6).map((entry) => {
              const entryMood = MOOD_MAP[entry.primaryMood] || MOOD_MAP.romantic;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => restoreHistoryEntry(entry)}
                  className="glass-card rounded-2xl p-3.5 text-left"
                >
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${entryMood.badgeBg}`}>
                      {entryMood.name}
                    </span>
                    <Activity className="h-3.5 w-3.5 text-slate-500" />
                  </div>
                  <p className="mt-2 truncate text-sm font-semibold text-white">{entry.trackTitle}</p>
                  <p className="text-[11px] text-slate-400">
                    Energy {entry.metrics?.energy}% • Intensity {entry.metrics?.intensity}%
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
