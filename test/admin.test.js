import { describe, it, expect } from 'vitest';
import { tapCounter, isAdmin, setAdmin } from '../src/core/admin.js';
import { fakeStorage } from './storage.js';

describe('admin', () => {
  it('fires on the 10th tap in a row', () => {
    const tap = tapCounter(10, 3000);
    for (let i = 0; i < 9; i++) expect(tap(i * 100)).toBe(false);
    expect(tap(900)).toBe(true);
    expect(tap(1000)).toBe(false); // starts over
  });
  it('a pause longer than the window starts over', () => {
    const tap = tapCounter(10, 3000);
    for (let i = 0; i < 9; i++) tap(i * 100);
    expect(tap(10000)).toBe(false);
  });
  it('is remembered', () => {
    const s = fakeStorage();
    expect(isAdmin(s)).toBe(false);
    setAdmin(true, s);
    expect(isAdmin(s)).toBe(true);
  });
});
