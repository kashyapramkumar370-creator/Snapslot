import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Pause, Volume2, Activity, Film } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOOD_MAP } from '../data/moods';
import AudioWaveform from './AudioWaveform';

function formatTime(sec) {
  if (!sec || !Number.isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function MiniPlayer() {
  const {
    currentTrack,
    isPlaying,
    togglePlay,
    currentTime,
    duration,
    seekTo,
    volume,
    setVolume,
    analysisResult,
  } = useMoodflix();

  if (!currentTrack) return null;
  const mood = MOOD_MAP[analysisResult?.primaryMood] || MOOD_MAP.romantic;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#080a14]/90 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        {/* Track Info */}
        <div className="flex min-w-0 items-center gap-3 sm:w-64">
          <div
            className={`h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br ${currentTrack.coverGradient} p-2 flex items-center justify-center shadow-md`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-white/90" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{currentTrack.title}</p>
            <p className="truncate text-xs text-slate-400">
              {currentTrack.artist} • <span className="text-purple-300">{mood.name}</span>
            </p>
          </div>
        </div>

        {/* Center Controls + Progress */}
        <div className="flex flex-1 max-w-md flex-col items-center gap-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/25 transition hover:scale-105"
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
            <div className="hidden sm:block w-28">
              <AudioWaveform bars={16} height={22} color={mood.color} />
            </div>
          </div>

          <div className="flex w-full items-center gap-2 text-[10px] text-slate-400">
            <span className="w-8 text-right">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 24}
              step={0.5}
              value={Math.min(currentTime, duration || 24)}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-purple-500"
              aria-label="Seek audio position"
            />
            <span className="w-8">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right Volume & Quick Links */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Volume2 className="h-4 w-4 text-slate-400" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="h-1 w-16 cursor-pointer appearance-none rounded-full bg-white/15 accent-purple-400"
              aria-label="Volume"
            />
          </div>

          <Link
            to="/analysis"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <Activity className="h-3.5 w-3.5 text-purple-400" />
            Mood
          </Link>
          <Link
            to="/recommendations"
            className="inline-flex items-center gap-1 rounded-lg bg-purple-600/25 border border-purple-500/30 px-2.5 py-1.5 text-xs font-medium text-purple-200 hover:bg-purple-600/40"
          >
            <Film className="h-3.5 w-3.5" />
            Movies
          </Link>
        </div>
      </div>
    </div>
  );
}
