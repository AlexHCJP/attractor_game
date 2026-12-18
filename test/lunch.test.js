import { test, expect } from 'vitest';
import { score } from '../src/core/lunch.js';

const taps = (...ts) => ts.map((t) => ({ down: t, up: t + 0.05 }));
const notes = (...ts) => ts.map((t) => ({ t, len: 0 }));

test('taps inside the window count, one press per note', () => {
  expect(score(notes(1, 2, 3), taps(1.05, 2.5, 3.1, 3.11))).toBe(2);
});
test('a press counts for one note only', () => {
  expect(score(notes(1, 1.2), taps(1.1))).toBe(1);
});
test('no presses, no points; window is inclusive', () => {
  expect(score(notes(1, 2), [])).toBe(0);
  expect(score(notes(1), taps(1.12))).toBe(1);
  expect(score(notes(1), taps(1.13))).toBe(0);
});
test('a hold counts only if kept down to its end', () => {
  const hold = [{ t: 1, len: 1 }];
  expect(score(hold, [{ down: 1, up: 2 }])).toBe(1);
  expect(score(hold, [{ down: 1, up: 1.88 }])).toBe(1);
  expect(score(hold, [{ down: 1, up: 1.5 }])).toBe(0);
  expect(score(hold, [{ down: 1.05, up: Infinity }])).toBe(1);
});
