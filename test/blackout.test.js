import { test, expect } from 'vitest';
import { makeCode, checkCode, solved } from '../src/core/blackout.js';

test('a code is four digits 0–9', () => {
  const code = makeCode(() => 0.55);
  expect(code).toHaveLength(4);
  code.forEach((d) => { expect(Number.isInteger(d)).toBe(true); expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThanOrEqual(9); });
});

test('exact and near counts', () => {
  expect(checkCode([1, 2, 3, 4], [1, 3, 2, 9])).toEqual({ exact: 1, near: 2 });
  expect(checkCode([1, 2, 3, 4], [5, 6, 7, 8])).toEqual({ exact: 0, near: 0 });
  expect(checkCode([1, 2, 3, 4], [1, 2, 3, 4])).toEqual({ exact: 4, near: 0 });
});

test('repeated digits are not counted twice', () => {
  expect(checkCode([1, 1, 2, 3], [1, 4, 1, 1])).toEqual({ exact: 1, near: 1 });
  expect(checkCode([7, 2, 3, 4], [7, 7, 7, 7])).toEqual({ exact: 1, near: 0 });
});

test('solved only on a full match', () => {
  expect(solved([1, 2, 3, 4], [1, 2, 3, 4])).toBe(true);
  expect(solved([1, 2, 3, 4], [1, 2, 3, 5])).toBe(false);
});
