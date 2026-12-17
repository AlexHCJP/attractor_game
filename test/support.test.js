import { test, expect } from 'vitest';
import { createShift, tick, solve, result } from '../src/core/support.js';

const always = () => 0;   // problems as early as possible
const run = (s, seconds, rng = always) => { for (let t = 0; t < seconds; t += 0.1) s = tick(s, 0.1, rng); return s; };

test('problems appear over time in the rooms', () => {
  const s = run(createShift({ rooms: 4, duration: 90, life: 6 }), 10);
  expect(s.problems.length).toBeGreaterThan(1);
  for (const p of s.problems) { expect(p.room).toBeGreaterThanOrEqual(0); expect(p.room).toBeLessThan(4); expect(['hand', 'stream']).toContain(p.kind); }
});

test('a problem left alone burns out after its life', () => {
  let s = run(createShift({ rooms: 4, duration: 90, life: 6 }), 4);
  const first = s.problems[0];
  s = run(s, 7);
  expect(s.problems.find((p) => p.id === first.id).burned).toBe(true);
});

test('solving works once, and not on a burned problem', () => {
  let s = run(createShift({ rooms: 4, duration: 90, life: 6 }), 4);
  const id = s.problems[0].id;
  s = solve(s, id);
  expect(s.solved).toBe(1);
  expect(solve(s, id)).toBe(s);
  let b = run(createShift({ rooms: 4, duration: 90, life: 6 }), 4);
  const bid = b.problems[0].id;
  b = run(b, 7);
  expect(solve(b, bid)).toBe(b);
});

test('five burned problems lose the shift', () => {
  const s = run(createShift({ rooms: 4, duration: 90, life: 6 }), 40);
  expect(s.problems.filter((p) => p.burned).length).toBeGreaterThanOrEqual(5);
  expect(result(s)).toBe('lost');
});

test('the shift is won at the end if fewer than five burned', () => {
  let s = createShift({ rooms: 4, duration: 90, life: 6 });
  for (let t = 0; t < 91; t += 0.1) {
    s = tick(s, 0.1, always);
    for (const p of s.problems) if (!p.solved && !p.burned) s = solve(s, p.id);
  }
  expect(result(s)).toBe('won');
});

test('many problems at once do not break the tick', () => {
  let s = createShift({ rooms: 4, duration: 90, life: 30 });
  s = run(s, 60);
  expect(s.problems.filter((p) => !p.solved && !p.burned).length).toBeGreaterThanOrEqual(10);
  expect(() => tick(s, 0.1, always)).not.toThrow();
});
