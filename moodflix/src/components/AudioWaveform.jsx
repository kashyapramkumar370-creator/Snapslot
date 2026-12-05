import React, { useEffect, useState } from 'react';
import { useMoodflix } from '../context/MoodflixContext';

export default function AudioWaveform({ bars = 32, height = 56, color = '#a855f7', active = null }) {
  const { isPlaying, analyserRef } = useMoodflix();
  const shouldAnimate = active !== null ? active : isPlaying;
  const [levels, setLevels] = useState(() =>
    Array.from({ length: bars }, (_, i) => 0.22 + 0.35 * Math.abs(Math.sin(i * 0.45)))
  );

  useEffect(() => {
    let rafId;
    let tick = 0;

    const update = () => {
      tick += 0.08;
      const analyser = analyserRef?.current;

      if (shouldAnimate && analyser) {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const hasSignal = data.some((v) => v > 4);
        if (hasSignal) {
          const next = Array.from({ length: bars }, (_, idx) => {
            const bin = Math.floor((idx / bars) * data.length);
            return Math.max(0.14, Math.min(1, data[bin] / 220));
          });
          setLevels(next);
          rafId = requestAnimationFrame(update);
          return;
        }
      }

      if (shouldAnimate) {
        const next = Array.from({ length: bars }, (_, i) => {
          const wave = Math.sin(tick * 2.2 + i * 0.42) * 0.32 + Math.cos(tick * 1.4 - i * 0.25) * 0.22;
          return Math.max(0.16, Math.min(0.95, 0.48 + wave));
        });
        setLevels(next);
        rafId = requestAnimationFrame(update);
      } else {
        setLevels(Array.from({ length: bars }, (_, i) => 0.18 + 0.22 * Math.abs(Math.sin(i * 0.5))));
      }
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [shouldAnimate, bars, analyserRef]);

  return (
    <div
      className="flex items-center justify-center gap-[3px] w-full"
      style={{ height: `${height}px` }}
      aria-hidden="true"
    >
      {levels.map((lvl, idx) => (
        <div
          key={idx}
          className="flex-1 max-w-[6px] rounded-full transition-[height] duration-75"
          style={{
            height: `${Math.round(lvl * 100)}%`,
            background: `linear-gradient(to top, ${color}, #38bdf8, #f472b6)`,
            opacity: shouldAnimate ? 0.92 : 0.45,
          }}
        />
      ))}
    </div>
  );
}
