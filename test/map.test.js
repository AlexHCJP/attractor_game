import { test, expect } from 'vitest';
import { step, MAP_DISTANCES, MAP_POINTS, routePosition } from '../src/core/map.js';
import { MAP_SCENERY } from '../src/data/map-art.js';
import manifest from '../src/art/manifest.json';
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

test('the formation follows the metro route around a bend', () => {
  const bend = MAP_DISTANCES[5];
  expect(routePosition(bend)).toEqual(MAP_POINTS[5]);
  const [beforeX, beforeY] = routePosition(bend - 26);
  expect(beforeX).toBeGreaterThan(365);
  expect(beforeY).toBeGreaterThan(184);
  expect(routePosition(bend + 26)).toEqual([339, 184]);
});

test('city scenery leaves a clear corridor around the metro line and stations', () => {
  // The pulsing station and outlined metro line fit inside this margin.
  const margin = 10;
  const route = Array.from({ length: Math.ceil(MAP_DISTANCES.at(-1)) + 1 }, (_, distance) => routePosition(distance));
  for (const [key, x, y, height, width] of MAP_SCENERY) {
    const { frameWidth, frameHeight } = manifest[key];
    const scale = Math.min(height / frameHeight, width / frameWidth);
    const halfWidth = frameWidth * scale / 2 + margin;
    const top = y - frameHeight * scale - margin;
    const crosses = route.some(([rx, ry]) => Math.abs(rx - x) < halfWidth && ry > top && ry < y + margin);
    expect(crosses, [key, x, y].join(' ')).toBe(false);
  }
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
