import { test, expect } from 'vitest';
import { step, MAP_POINTS } from '../src/core/map.js';
import { LEVELS } from '../src/data/levels.js';
import { completeLevel } from '../src/core/flow.js';

test('every level has a point on the map', () => {
  expect(MAP_POINTS).toHaveLength(LEVELS.length);
});

test('walking stays within the open levels', () => {
  expect(step(0, +1, 3)).toBe(1);
  expect(step(3, +1, 3)).toBe(3);   // the next one is locked
  expect(step(0, -1, 3)).toBe(0);
  expect(step(2, -1, 3)).toBe(1);
});

const fakeScene = () => { const calls = []; return { calls, scene: { start: (key, data) => calls.push([key, data]) } }; };

test('after a level the player goes back to the map, standing on the next point', () => {
  const s = fakeScene();
  completeLevel(s, 2, { getItem: () => null, setItem() {}, removeItem() {} });
  expect(s.calls).toEqual([['Map', { at: 3 }]]);
});

test('beating the boss goes straight to the finale', () => {
  const s = fakeScene();
  const boss = LEVELS.findIndex((l) => l.key === 'boss');
  completeLevel(s, boss, { getItem: () => null, setItem() {}, removeItem() {} });
  expect(s.calls[0][0]).toBe('Finale');
});
