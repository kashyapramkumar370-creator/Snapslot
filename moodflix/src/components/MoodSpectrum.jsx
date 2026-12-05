import React from 'react';
import { motion } from 'framer-motion';
import { MOODS } from '../data/moods';

export default function MoodSpectrum({ selectedMoodId, onSelectMood }) {
  return (
    <div className="glass-panel relative overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-white">Interactive Mood Spectrum</h3>
          <p className="text-xs text-slate-400">
            Click any emotional bubble to shift your cinematic recommendations instantly.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
          10 Emotional Coordinates
        </span>
      </div>

      {/* Desktop Bubble Canvas */}
      <div className="relative hidden md:block h-[300px] w-full rounded-2xl border border-white/10 bg-[#070912]/90 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 30%, rgba(139,92,246,0.14), transparent 45%), radial-gradient(circle at 75% 70%, rgba(59,130,246,0.12), transparent 45%)',
          }}
        />
        {/* Axis Hints */}
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[10px] uppercase tracking-widest text-slate-600">
          Melancholic / Dark
        </span>
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px] uppercase tracking-widest text-slate-600">
          Radiant / High Energy
        </span>

        {MOODS.map((mood, idx) => {
          const isSelected = mood.id === selectedMoodId;
          return (
            <motion.button
              key={mood.id}
              type="button"
              onClick={() => onSelectMood(mood.id)}
              animate={{
                y: [0, idx % 2 === 0 ? -6 : 6, 0],
                scale: isSelected ? 1.14 : 1,
              }}
              transition={{
                y: { duration: 3.5 + (idx % 3), repeat: Infinity, ease: 'easeInOut' },
                scale: { type: 'spring', stiffness: 300, damping: 20 },
              }}
              whileHover={{ scale: 1.18 }}
              style={{
                left: `${mood.bubblePos.x}%`,
                top: `${mood.bubblePos.y}%`,
                width: `${mood.bubblePos.size}px`,
                height: `${mood.bubblePos.size}px`,
                boxShadow: isSelected
                  ? `0 0 32px ${mood.glow}, inset 0 0 18px rgba(255,255,255,0.25)`
                  : `0 0 16px ${mood.glow}`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center rounded-full border text-center transition-colors cursor-pointer bg-gradient-to-br ${mood.accent} ${
                isSelected ? 'border-white ring-2 ring-white/40 z-20' : 'border-white/25 opacity-85 hover:opacity-100 z-10'
              }`}
            >
              <span className="font-display text-xs font-bold text-white drop-shadow">
                {mood.name}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Mobile / Tablet Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 md:hidden">
        {MOODS.map((mood) => {
          const isSelected = mood.id === selectedMoodId;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => onSelectMood(mood.id)}
              className={`rounded-2xl border p-3 text-left transition ${
                isSelected
                  ? `bg-gradient-to-br ${mood.accent} border-white text-white shadow-lg`
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <div className="font-display text-sm font-bold">{mood.name}</div>
              <div className="mt-0.5 text-[10px] opacity-80 line-clamp-1">{mood.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
