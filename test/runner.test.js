import { test, expect } from 'vitest';
import { FINISH, RUNNER_OBSTACLES, hitsObstacle, jumpHeight, nextObstacle, runnerClock, speedAt } from '../src/core/runner.js';

const seq = (n = 400) => { let x = 7; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };

test.each([20, 30, 60, 144])('a bus can be cleared at %i FPS across the full speed range', fps => {
  const dt = 1 / fps;
  for (const distance of [0, FINISH / 2, FINISH]) {
    const speed = speedAt(distance);
    // The bus front is 28–44 px ahead when the jump starts.
    for (const lead of [28, 36, 44]) {
      let x = lead;
      for (let time = dt; x + RUNNER_OBSTACLES.bus.w >= -9; time += dt) {
        x -= speed * dt;
        expect(hitsObstacle('bus', x, 0, jumpHeight(time), 36)).toBe(false);
      }
    }
  }
});

test('a bus still hits a standing runner and ducking clears the low-flying pigeon', () => {
  expect(hitsObstacle('bus', -20, 0, 0, 36)).toBe(true);
  expect(hitsObstacle('pigeon', -12, 0, 0, 45)).toBe(true);
  expect(hitsObstacle('pigeon', -12, 0, 0, 33)).toBe(false);
});

test('the runner arrives just before the 13:00 shift', () => {
  expect(runnerClock(0)).toBe('12:40');
  expect(runnerClock(FINISH)).toBe('12:59');
  expect(runnerClock(FINISH + 500)).toBe('12:59');
});

test('no randomly spawned pigeons in the first 20% of the way', () => {
  const rng = seq();
  for (let d = 0; d < FINISH * 0.2; d += 20) expect(nextObstacle(d, rng).kind).not.toBe('pigeon');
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
  expect([...kinds].sort()).toEqual(['bus', 'car', 'pigeon']);
});
