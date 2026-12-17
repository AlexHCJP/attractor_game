import { test, expect } from 'vitest';
import { nextObstacle, FINISH } from '../src/core/runner.js';

const seq = (n = 400) => { let x = 7; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };

test('no flyers in the first 20% of the way', () => {
  const rng = seq();
  for (let d = 0; d < FINISH * 0.2; d += 20) expect(nextObstacle(d, rng).kind).not.toBe('flyer');
});

test('gaps stay between 160 and 260 px', () => {
  const rng = seq();
  for (let d = 0; d < FINISH; d += 10) {
    const { gap } = nextObstacle(d, rng);
    expect(gap).toBeGreaterThanOrEqual(160);
    expect(gap).toBeLessThanOrEqual(260);
  }
});

test('the road gets denser towards the end', () => {
  const avg = (d) => { const rng = seq(); let sum = 0; for (let i = 0; i < 200; i++) sum += nextObstacle(d, rng).gap; return sum / 200; };
  expect(avg(FINISH * 0.9)).toBeLessThan(avg(0));
});

test('all three kinds appear later on', () => {
  const rng = seq();
  const kinds = new Set();
  for (let i = 0; i < 300; i++) kinds.add(nextObstacle(FINISH * 0.6, rng).kind);
  expect([...kinds].sort()).toEqual(['bus', 'car', 'flyer']);
});
