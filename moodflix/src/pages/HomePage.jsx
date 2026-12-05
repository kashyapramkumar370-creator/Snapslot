import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Disc3, Music2, Sparkles, Activity, Film, Play } from 'lucide-react';
import { useMoodflix } from '../context/MoodflixContext';
import { MOODS } from '../data/moods';
import AudioWaveform from '../components/AudioWaveform';
import PosterArt from '../components/PosterArt';
import MovieCard from '../components/MovieCard';

export default function HomePage() {
  const navigate = useNavigate();
  const { rankedRecommendations, selectManualMood, currentTrack, isPlaying, togglePlay } = useMoodflix();

  const floatingPosters = rankedRecommendations.slice(0, 3);
  const trendingMovies = rankedRecommendations.slice(0, 6);
  const featuredMoods = MOODS.slice(0, 6);

  const handleMoodQuickExplore = (moodId) => {
    selectManualMood(moodId);
    navigate('/recommendations');
  };

  return (
    <div className="cinematic-glow">
      {/* Hero Section */}
      <section className="relative overflow-hidden pb-20 pt-14 sm:pt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3.5 py-1.5 text-xs font-medium text-purple-200">
                <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                <span>Feel the Music. Discover Your Movie.</span>
              </div>

              <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                Your Music Knows What You{' '}
                <span className="text-gradient">Should Watch.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Every song tells a story. Let AI discover the perfect movie that matches your emotions—across Netflix, Prime Video, JioHotstar, and Apple TV+.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/discover"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-pink-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 transition hover:brightness-110"
                >
                  Discover My Movie
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-slate-100 backdrop-blur-md transition hover:bg-white/10"
                >
                  <Compass className="h-4 w-4 text-purple-300" />
                  Explore Moods
                </Link>
              </div>

              {/* Live Waveform Preview Card */}
              <div className="mt-10 glass-panel rounded-2xl p-4 max-w-lg">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-500/25 border border-purple-400/40 text-purple-200 hover:bg-purple-500/40"
                      aria-label="Play demo track"
                    >
                      <Play className={`h-4 w-4 ${isPlaying ? 'text-pink-300' : ''}`} />
                    </button>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {currentTrack?.title} — {currentTrack?.artist}
                      </p>
                      <p className="text-[11px] text-purple-300">
                        {isPlaying ? 'Playing & Visualizing Live Audio' : 'Click play to hear demo audio'}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/analysis"
                    className="shrink-0 text-[11px] font-medium text-blue-300 hover:text-blue-200"
                  >
                    View Analysis →
                  </Link>
                </div>
                <AudioWaveform bars={38} height={42} active={isPlaying || true} />
              </div>
            </motion.div>

            {/* Right Floating Movie Poster Previews */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="relative lg:col-span-5 hidden sm:block"
            >
              <div className="relative mx-auto h-[420px] max-w-md">
                <div className="pointer-events-none absolute inset-0 rounded-full bg-purple-600/20 blur-[90px]" />

                {floatingPosters[0] && (
                  <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute left-2 top-4 z-20 w-48 aspect-[3/4] overflow-hidden rounded-2xl border border-white/20 shadow-2xl"
                  >
                    <PosterArt movie={floatingPosters[0]} />
                  </motion.div>
                )}

                {floatingPosters[1] && (
                  <motion.div
                    animate={{ y: [0, 12, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute right-2 top-14 z-10 w-48 aspect-[3/4] overflow-hidden rounded-2xl border border-white/15 shadow-2xl opacity-90"
                  >
                    <PosterArt movie={floatingPosters[1]} />
                  </motion.div>
                )}

                {floatingPosters[2] && (
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute bottom-2 left-24 z-30 w-52 aspect-[16/10] overflow-hidden rounded-2xl border border-purple-400/40 shadow-2xl"
                  >
                    <PosterArt movie={floatingPosters[2]} />
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How MOODFLIX Works */}
      <section className="border-t border-white/5 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              How MOODFLIX Works
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Three seamless steps from soundwaves to cinema.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Choose Your Music',
                desc: 'Play a curated demo track, search by artist, or upload your own audio file directly in the browser.',
                icon: Music2,
                color: 'text-purple-400',
              },
              {
                step: '02',
                title: 'AI Understands Your Mood',
                desc: 'Our modular mood engine maps valence, energy, tempo, and intensity into an emotional signature.',
                icon: Activity,
                color: 'text-blue-400',
              },
              {
                step: '03',
                title: 'Discover Your Perfect Movie',
                desc: 'Get ranked films and series with compatibility scores, emotional reasoning, and OTT availability.',
                icon: Film,
                color: 'text-pink-400',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="glass-card rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 border border-white/10">
                      <Icon className={`h-5 w-5 ${item.color}`} />
                    </div>
                    <span className="font-display text-2xl font-bold text-white/15">{item.step}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Moods */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Featured Moods</h2>
              <p className="mt-1 text-sm text-slate-400">Jump straight into an emotional atmosphere.</p>
            </div>
            <Link to="/explore" className="text-sm font-medium text-purple-300 hover:text-purple-200">
              View All 10 Moods →
            </Link>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredMoods.map((mood) => (
              <button
                key={mood.id}
                type="button"
                onClick={() => handleMoodQuickExplore(mood.id)}
                className="glass-card group flex items-start gap-4 rounded-2xl p-5 text-left"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${mood.accent} shadow-lg`}
                >
                  <Disc3 className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white group-hover:text-purple-200">
                    {mood.name}
                  </h3>
                  <p className="text-xs font-medium text-purple-300/80">{mood.label}</p>
                  <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">{mood.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Movie Recommendations */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Matched to Your Current Vibe
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Top-ranked movies & series for your active audio mood.
              </p>
            </div>
            <Link to="/recommendations" className="text-sm font-medium text-purple-300 hover:text-purple-200">
              See Full Rankings →
            </Link>
          </div>

          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trendingMovies.map((movie, idx) => (
              <MovieCard key={movie.id} movie={movie} index={idx} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
