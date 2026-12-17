import { COURSES, FAKE_COURSES, NAMES, RULES_TEXT } from '../data/passport.js';

// Passport control: each visitor either fits all the rules of the day or breaks exactly one.
export const RULES = [
  { id: 'age', text: RULES_TEXT[0], check: (v) => v.age >= 16 },
  { id: 'paid', text: RULES_TEXT[1], check: (v) => v.paid },
  { id: 'contract', text: RULES_TEXT[2], check: (v) => v.contractSigned },
  { id: 'course', text: RULES_TEXT[3], check: (v) => COURSES.includes(v.course) },
];

const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];

export function makeVisitor(rng = Math.random) {
  const breakRoll = rng();
  const v = {
    name: pick(NAMES, rng),
    age: 16 + Math.floor(rng() * 20),
    course: pick(COURSES, rng),
    contractSigned: true,
    paid: true,
    broken: null,
  };
  if (breakRoll >= 0.5) {
    const rule = RULES[Math.floor(((breakRoll - 0.5) / 0.5) * RULES.length) % RULES.length].id;
    v.broken = rule;
    if (rule === 'age') v.age = 13 + Math.floor(rng() * 3);
    if (rule === 'paid') v.paid = false;
    if (rule === 'contract') v.contractSigned = false;
    if (rule === 'course') v.course = pick(FAKE_COURSES, rng);
  }
  v.valid = RULES.every((r) => r.check(v));
  return v;
}

export const judge = (visitor, stamp) => (stamp === 'approve') === visitor.valid;
