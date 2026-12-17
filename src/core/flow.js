import { LEVELS } from '../data/levels.js';
import { load, save } from './save.js';

// Defeats in a row per level, for this run only.
const counts = new Map();
export const defeats = (index) => counts.get(index) ?? 0;
export const recordDefeat = (index) => { const n = defeats(index) + 1; counts.set(index, n); return n; };
export const clearDefeats = (index) => counts.delete(index);

export function startLevel(scene, index) {
  const level = LEVELS[index];
  if (!level) { scene.scene.start('Title'); return; }
  scene.scene.start(level.scene, { index, ...level.data });
}

/** Saves progress and goes back to the map; the boss leads straight into the finale. */
export function completeLevel(scene, index, storage) {
  clearDefeats(index);
  const next = Math.min(index + 1, LEVELS.length - 1);
  if (next > load(storage).level) save({ level: next }, storage);
  if (index + 1 >= LEVELS.length) scene.scene.start('Title');
  else if (LEVELS[index].key === 'boss') startLevel(scene, index + 1);
  else scene.scene.start('Map', { at: next });
}

export function failLevel(scene, index) {
  scene.scene.start('Defeat', { index, canSkip: recordDefeat(index) >= 3 });
}
