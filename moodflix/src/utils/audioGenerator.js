// Generates a valid in-memory WAV Blob URL for demo tracks so HTML <audio> plays
// real, copyright-free ambient/melodic music without external network dependencies.

const generatedCache = new Map();

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i += 1) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export function getDemoTrackAudioUrl(track) {
  if (!track) return '';
  if (track.audioUrl) return track.audioUrl;
  if (generatedCache.has(track.id)) {
    return generatedCache.get(track.id);
  }

  const sampleRate = 22050;
  const durationSec = track.duration || 24;
  const numSamples = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // RIFF / WAVE header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const profile = track.synthProfile || {
    notes: [220, 261.63, 329.63, 392],
    tempoMs: 500,
    waveform: 'sine',
    padFreq: 110,
  };

  const stepSamples = Math.floor((profile.tempoMs / 1000) * sampleRate);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const stepIdx = Math.floor(i / stepSamples) % profile.notes.length;
    const notePos = (i % stepSamples) / stepSamples;
    const freq = profile.notes[stepIdx];

    // Smooth percussive/plucked envelope per note
    const attack = Math.min(1, notePos * 12);
    const decay = Math.exp(-notePos * 3.4);
    const env = attack * decay;

    // Master fade in/out
    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, (durationSec - t) / 1.5);
    const masterEnv = fadeIn * fadeOut;

    let lead = 0;
    const phase = 2 * Math.PI * freq * t;
    if (profile.waveform === 'triangle') {
      lead = (2 / Math.PI) * Math.asin(Math.sin(phase));
    } else if (profile.waveform === 'sawtooth') {
      lead = 2 * ((freq * t) % 1) - 1;
      lead *= 0.65;
    } else {
      lead = Math.sin(phase) + 0.25 * Math.sin(phase * 2);
    }

    // Warm sub-pad + subtle fifth harmonic
    const pad =
      0.32 * Math.sin(2 * Math.PI * profile.padFreq * t) +
      0.14 * Math.sin(2 * Math.PI * (profile.padFreq * 1.5) * t);

    const sample = Math.max(-0.92, Math.min(0.92, (lead * env * 0.42 + pad * 0.45) * masterEnv));
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  generatedCache.set(track.id, url);
  return url;
}
