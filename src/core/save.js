import { LEVELS } from '../data/levels.js';

const KEY = 'attractor2026.progress';
// Read lazily, inside try: some browsers throw on touching localStorage.
const store = (s) => s ?? globalThis.localStorage;

export function load(storage) {
  try {
    const p = JSON.parse(store(storage).getItem(KEY));
    if (p && Number.isInteger(p.level) && p.level >= 0 && p.level < LEVELS.length) return { level: p.level };
  } catch { /* broken storage: start over */ }
  return { level: 0 };
}

export function save(progress, storage) {
  try { store(storage).setItem(KEY, JSON.stringify({ level: progress.level })); } catch { /* private mode */ }
}

export function reset(storage) {
  try { store(storage).removeItem(KEY); } catch { /* ignore */ }
}
