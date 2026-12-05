import React from 'react';
import { Cpu, Database, Layers, Music, ShieldCheck, Sparkles } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3.5 py-1 text-xs font-medium text-purple-200">
          <Sparkles className="h-3.5 w-3.5" />
          <span>About MOODFLIX</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-5xl">
          Feel the Music. Discover Your Movie.
        </h1>
        <p className="mt-4 text-base text-slate-300 max-w-2xl mx-auto">
          MOODFLIX is an AI-inspired music-to-movie discovery platform engineered to bridge emotional audio characteristics with cinema across major OTT streaming platforms.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="glass-panel rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 border border-purple-400/30">
              <Music className="h-5 w-5 text-purple-300" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">HTML Audio & Web Audio API</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Demo tracks are synthesized in real time into lossless WAV buffers so playback works reliably offline without copyright issues. Uploaded tracks (MP3, WAV, OGG) play locally via the HTML Audio API and are analyzed using Web Audio API RMS energy and zero-crossing heuristics.
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 border border-blue-400/30">
              <Cpu className="h-5 w-5 text-blue-300" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">Deterministic Mood Scoring</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Match percentages are never randomized. Our <code className="text-blue-300">recommendationEngine</code> computes a weighted similarity score across Mood Tag Alignment (45 pts), Emotional Vector Distance across Valence/Energy/Intensity (35 pts), Genre Affinity (15 pts), and Rating Quality (4 pts).
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">Honest Demo Mode & TMDB</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            When <code className="text-emerald-300">VITE_TMDB_API_KEY</code> is not set, MOODFLIX clearly labels its movie & OTT availability as Demo Catalog Data and never invents fake watch links. Adding a TMDB API key enables live posters, ratings, and regional watch-provider links.
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/15 border border-pink-400/30">
              <Layers className="h-5 w-5 text-pink-300" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">Technology Stack</h2>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
            <li>• React 18 + Vite + JavaScript</li>
            <li>• Tailwind CSS + Custom Glassmorphism</li>
            <li>• Framer Motion + Lucide React</li>
            <li>• HTML Audio API + Web Audio AnalyserNode</li>
            <li>• localStorage for Watchlist & Mood History</li>
            <li>• Optional TMDB API v3 Watch Providers</li>
          </ul>
        </div>
      </div>

      <div className="mt-8 glass-card rounded-3xl p-6 flex items-start gap-4">
        <Database className="h-6 w-6 text-purple-400 shrink-0 mt-1" />
        <div>
          <h3 className="font-display text-base font-bold text-white">Modular ML Integration Ready</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            The mood detection service in <code className="text-purple-300">src/services/moodEngine.js</code> is decoupled from the UI and recommendation engine, allowing a future Python/FastAPI audio-analysis model (e.g., Librosa or Essentia) to be plugged in with zero UI rewrites.
          </p>
        </div>
      </div>
    </div>
  );
}
