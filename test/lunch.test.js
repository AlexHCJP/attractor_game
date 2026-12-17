import { test, expect } from 'vitest';
import { score } from '../src/core/lunch.js';

test('taps inside the window count, one tap per beat', () => {
  expect(score([1, 2, 3], [1.05, 2.5, 3.1, 3.11])).toBe(2);
});
test('a tap counts for one beat only', () => {
  expect(score([1, 1.2], [1.1])).toBe(1);
});
test('no taps, no points; window is inclusive', () => {
  expect(score([1, 2], [])).toBe(0);
  expect(score([1], [1.12])).toBe(1);
  expect(score([1], [1.13])).toBe(0);
});
