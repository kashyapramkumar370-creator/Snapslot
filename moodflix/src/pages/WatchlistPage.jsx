import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Clock, Trash2, ArrowRight, Sparkles } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOOD_MAP } from '../data/moods';
import MovieCard from '../components/MovieCard';

export default function WatchlistPage() {
  const navigate = useNavigate();
  const { watchlist, moodHistory, restoreHistoryEntry, clearHistory } = useMoodflix();
  const [tab, setTab] = useState('watchlist');

  const handleRevisit = (entry) => {
    restoreHistoryEntry(entry);
    navigate('/recommendations');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            My Watchlist & Mood History
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Saved locally in your browser via <code className="text-purple-300">localStorage</code>.
          </p>
        </div>

        <div className="flex rounded-2xl border border-white/10 bg-white/5 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('watchlist')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 transition ${
              tab === 'watchlist' ? 'bg-purple-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved Movies ({watchlist.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 transition ${
              tab === 'history' ? 'bg-purple-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Mood History ({moodHistory.length})
          </button>
        </div>
      </div>

      {tab === 'watchlist' ? (
        watchlist.length === 0 ? (
          <div className="mt-10 glass-panel rounded-3xl p-12 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-purple-400/70" />
            <h2 className="mt-4 font-display text-xl font-bold text-white">Your Watchlist is Empty</h2>
            <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
              Bookmark any recommended movie or series to save it here for your next movie night.
            </p>
            <Link
              to="/recommendations"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
            >
              Browse Recommendations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {watchlist.map((movie, idx) => (
              <MovieCard key={movie.id} movie={movie} index={idx} />
            ))}
          </div>
        )
      ) : (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Click any past mood detection to revisit its exact movie recommendations.
            </p>
            {moodHistory.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )}
          </div>

          {moodHistory.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-400">
              No mood history recorded yet. Play a track in Discover Music to begin!
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {moodHistory.map((entry) => {
                const m = MOOD_MAP[entry.primaryMood] || MOOD_MAP.romantic;
                return (
                  <div key={entry.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${m.badgeBg}`}>
                          {entry.classifiedLabel || m.name}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-white truncate">
                        {entry.trackTitle}
                      </h3>
                      <p className="text-xs text-slate-400">{entry.artist}</p>
                      <div className="mt-3 flex gap-3 text-[11px] text-slate-300">
                        <span>Energy: {entry.metrics?.energy}%</span>
                        <span>Valence: {entry.metrics?.valence}%</span>
                        <span>Intensity: {entry.metrics?.intensity}%</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRevisit(entry)}
                      className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-purple-600/25 border border-purple-500/35 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-600/40"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Revisit Recommendations
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
