// Tiny synthesized sounds: no audio files, works offline.
let ctx = null;
let muted = false;

export const isMuted = () => muted;
export const setMuted = (m) => { muted = m; };

export function audio() {
  if (!ctx && typeof window !== 'undefined') ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx?.state === 'suspended') ctx.resume();
  return ctx;
}

export function beep(freq = 440, dur = 0.08, { type = 'square', vol = 0.04, at = 0 } = {}) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
