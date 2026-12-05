import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  Upload,
  Play,
  Pause,
  Volume2,
  Sparkles,
  Music,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOODS, MOOD_MAP } from '../data/moods';
import AudioWaveform from '../components/AudioWaveform';

export default function DiscoverMusicPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const {
    tracks,
    currentTrack,
    isPlaying,
    togglePlay,
    currentTime,
    duration,
    seekTo,
    volume,
    setVolume,
    selectTrack,
    uploadAudioFile,
    selectManualMood,
    analysisResult,
    isAnalyzing,
  } = useMoodflix();

  const [query, setQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState('all');
  const [dragActive, setDragActive] = useState(false);

  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchesMood = moodFilter === 'all' || t.primaryMood === moodFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q);
      return matchesMood && matchesQuery;
    });
  }, [tracks, query, moodFilter]);

  const handleFileChange = async (file) => {
    if (!file) return;
    await uploadAudioFile(file);
  };

  const activeMoodObj = MOOD_MAP[analysisResult?.primaryMood] || MOOD_MAP.romantic;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Discover Music
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Play a synthesized demo track, upload your own audio, or select a mood manually.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/analysis')}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-purple-500/20 hover:brightness-110"
        >
          Go to AI Mood Dashboard
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Main Player + Upload Grid */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Premium Music Player */}
        <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div
              className={`relative h-28 w-28 shrink-0 rounded-2xl bg-gradient-to-br ${
                currentTrack?.coverGradient || 'from-purple-600 to-blue-700'
              } p-4 flex items-end shadow-xl`}
            >
              <Music className="h-8 w-8 text-white/90" />
              {isPlaying && (
                <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${activeMoodObj.badgeBg}`}>
                  {isAnalyzing ? 'Analyzing Mood...' : `Detected: ${analysisResult?.classifiedLabel}`}
                </span>
                <span className="text-xs text-slate-400">{currentTrack?.genre}</span>
              </div>

              <h2 className="mt-2 font-display text-2xl font-bold text-white truncate">
                {currentTrack?.title}
              </h2>
              <p className="text-sm text-slate-300">
                {currentTrack?.artist} • <span className="text-slate-400">{currentTrack?.album}</span>
              </p>

              {/* Controls */}
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/30 transition hover:scale-105"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                </button>

                <div className="flex-1 min-w-[140px]">
                  <input
                    type="range"
                    min={0}
                    max={duration || 24}
                    step={0.5}
                    value={Math.min(currentTime, duration || 24)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-purple-500"
                    aria-label="Playback progress"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                    <span>{Math.floor(currentTime)}s</span>
                    <span>{Math.floor(duration || 0)}s</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-slate-400" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="h-1.5 w-20 cursor-pointer appearance-none rounded-full bg-white/15 accent-purple-400"
                    aria-label="Volume control"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-[#070912]/80 p-4">
            <AudioWaveform bars={48} height={64} color={activeMoodObj.color} />
          </div>
        </div>

        {/* Upload Audio + Manual Mood */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Upload Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileChange(file);
            }}
            className={`glass-card flex flex-1 flex-col items-center justify-center rounded-3xl border-2 border-dashed p-6 text-center transition ${
              dragActive ? 'border-purple-400 bg-purple-500/15' : 'border-white/15'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/15 border border-purple-400/30">
              <Upload className="h-6 w-6 text-purple-300" />
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-white">
              Upload Your Own Audio
            </h3>
            <p className="mt-1 text-xs text-slate-400 max-w-xs">
              Drop an MP3, WAV, or OGG file. Plays locally via HTML Audio API with client-side Web Audio signal heuristics.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
            >
              Choose Audio File
            </button>
          </div>

          {/* Manual Mood Override */}
          <div className="glass-panel rounded-3xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <SlidersHorizontal className="h-3.5 w-3.5 text-purple-400" />
              <span>Or Select Mood Manually</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectManualMood(m.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    analysisResult?.primaryMood === m.id
                      ? `${m.badgeBg} ring-1 ring-white/30`
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Search & Sample Tracks */}
      <div className="mt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, artists, or genres..."
              className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setMoodFilter('all')}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                moodFilter === 'all'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              All Tracks
            </button>
            {MOODS.slice(0, 6).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMoodFilter(m.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  moodFilter === m.id
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTracks.map((track) => {
            const active = currentTrack?.id === track.id;
            const mood = MOOD_MAP[track.primaryMood] || MOOD_MAP.romantic;
            return (
              <motion.button
                key={track.id}
                type="button"
                whileHover={{ y: -2 }}
                onClick={() => selectTrack(track, true)}
                className={`glass-card flex items-center gap-4 rounded-2xl p-4 text-left ${
                  active ? 'border-purple-400/60 ring-1 ring-purple-400/30' : ''
                }`}
              >
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${track.coverGradient} shadow-md`}
                >
                  {active && isPlaying ? (
                    <Pause className="h-5 w-5 text-white" />
                  ) : (
                    <Play className="h-5 w-5 text-white ml-0.5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-white">{track.title}</p>
                  <p className="truncate text-xs text-slate-400">{track.artist}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${mood.badgeBg}`}>
                      {mood.name}
                    </span>
                    <span className="text-[10px] text-slate-500">{track.metrics.tempo} BPM</span>
                  </div>
                </div>

                <Sparkles className={`h-4 w-4 shrink-0 ${active ? 'text-purple-300' : 'text-slate-600'}`} />
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
