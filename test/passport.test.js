import { test, expect } from 'vitest';
import { RULES, makeVisitor, judge } from '../src/core/passport.js';

const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

test('a visitor breaking any rule is not valid', () => {
  const ok = { name: 'Тест', age: 20, course: 'Frontend', contractSigned: true, paid: true };
  expect(RULES.every((r) => r.check(ok))).toBe(true);
  expect(RULES.some((r) => !r.check({ ...ok, age: 14 }))).toBe(true);
  expect(RULES.some((r) => !r.check({ ...ok, paid: false }))).toBe(true);
  expect(RULES.some((r) => !r.check({ ...ok, contractSigned: false }))).toBe(true);
  expect(RULES.some((r) => !r.check({ ...ok, course: 'Магия и волшебство' }))).toBe(true);
});

test('makeVisitor marks validity by the rules', () => {
  for (let i = 0; i < 50; i++) {
    const v = makeVisitor(Math.random);
    expect(v.valid).toBe(RULES.every((r) => r.check(v)));
  }
});

test('both valid and invalid visitors come up', () => {
  const rng = seq([0.1, 0.9, 0.3, 0.7, 0.5, 0.2, 0.8, 0.4, 0.6, 0.05]);
  const vs = Array.from({ length: 20 }, () => makeVisitor(rng));
  expect(vs.some((v) => v.valid)).toBe(true);
  expect(vs.some((v) => !v.valid)).toBe(true);
});

test('judge: approve is right only for a valid visitor', () => {
  const v = makeVisitor(() => 0.1);
  expect(judge(v, 'approve')).toBe(v.valid);
  expect(judge(v, 'deny')).toBe(!v.valid);
});
