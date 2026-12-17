import { test, expect } from 'vitest';
import { mapKey, mapButton } from '../src/core/input.js';

test('keyboard keys map to actions', () => {
  expect(mapKey('ArrowUp')).toBe('up'); expect(mapKey('KeyW')).toBe('up');
  expect(mapKey('ArrowDown')).toBe('down'); expect(mapKey('KeyS')).toBe('down');
  expect(mapKey('ArrowLeft')).toBe('left'); expect(mapKey('KeyD')).toBe('right');
  expect(mapKey('Enter')).toBe('confirm'); expect(mapKey('Space')).toBe('confirm');
  expect(mapKey('Escape')).toBe('cancel'); expect(mapKey('Backspace')).toBe('cancel');
  expect(mapKey('KeyP')).toBe('pause'); expect(mapKey('KeyQ')).toBe(null);
});

test('gamepad buttons map to actions (standard layout)', () => {
  expect(mapButton(0)).toBe('confirm'); expect(mapButton(1)).toBe('cancel');
  expect(mapButton(9)).toBe('pause');
  expect(mapButton(12)).toBe('up'); expect(mapButton(13)).toBe('down');
  expect(mapButton(14)).toBe('left'); expect(mapButton(15)).toBe('right');
  expect(mapButton(5)).toBe(null);
});
