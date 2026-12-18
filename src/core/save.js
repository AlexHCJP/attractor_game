import { LEVELS } from '../data/levels.js';

const KEY = 'attractor2026.progress';
// Read lazily, inside try: some browsers throw on touching localStorage.
let temporary;
const store = (s) => s ?? temporary ?? globalThis.localStorage;

export function useTemporaryProgress(level) {
  const entries = new Map();
  temporary = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
  save({ level });
}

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
