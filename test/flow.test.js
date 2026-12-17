import { test, expect } from 'vitest';
import { defeats, recordDefeat, clearDefeats } from '../src/core/flow.js';

test('skip becomes available on the third defeat in a row', () => {
  expect(recordDefeat(2)).toBe(1);
  recordDefeat(2);
  expect(recordDefeat(2)).toBe(3);
  expect(defeats(5)).toBe(0);
  clearDefeats(2); expect(defeats(2)).toBe(0);
});
