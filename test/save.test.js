import { test, expect } from 'vitest';
import { load, save, reset } from '../src/core/save.js';
import { fakeStorage } from './storage.js';

test('empty storage starts from the beginning', () => {
  expect(load(fakeStorage())).toEqual({ level: 0 });
});
test('saved progress is loaded back', () => {
  const s = fakeStorage(); save({ level: 4 }, s);
  expect(load(s)).toEqual({ level: 4 });
  reset(s); expect(load(s)).toEqual({ level: 0 });
});
test('broken storage does not crash and starts over', () => {
  const s = fakeStorage();
  s.setItem('attractor2026.progress', 'not json'); expect(load(s)).toEqual({ level: 0 });
  s.setItem('attractor2026.progress', '{"level":"x"}'); expect(load(s)).toEqual({ level: 0 });
  s.setItem('attractor2026.progress', 'null'); expect(load(s)).toEqual({ level: 0 });
});

test('a save past the last level starts over', () => {
  const s = fakeStorage();
  s.setItem('attractor2026.progress', '{"level":99}');
  expect(load(s)).toEqual({ level: 0 });
});

test('storage that throws on access does not crash', () => {
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  expect(load(throwing)).toEqual({ level: 0 });
  expect(() => save({ level: 1 }, throwing)).not.toThrow();
});
