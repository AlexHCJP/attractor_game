import { test, expect, describe, it } from 'vitest';
import { createBattle, act, enemyTurn, isOver } from '../src/core/battle.js';
import { CHARACTERS } from '../src/data/characters.js';
import { ITEMS } from '../src/data/items.js';

const DEF = {
  heroes: ['oleg', 'dinara', 'timur', 'ivan'],
  enemies: [{ id: 'st', name: 'Студент', color: 1, hp: 100, attacks: [{ name: 'Вопрос', power: 20, line: 'А это будет на экзамене?' }] }],
};
const zero = () => 0;
const fresh = () => createBattle(DEF, CHARACTERS, ITEMS, zero);
const withHeroes = (s, f) => ({ ...s, heroes: s.heroes.map(f) });

test('a battle starts with the heroes choosing', () => {
  const s = fresh();
  expect(s.heroes).toHaveLength(4);
  expect(s.heroes[0]).toMatchObject({ id: 'oleg', hp: 100, maxHp: 100 });
  expect(s.turn).toEqual({ side: 'heroes', index: 0 });
  expect(s.phase).toBe('choose');
});

test('a plain attack deals 10–14 damage and passes the turn', () => {
  const s = act(fresh(), { type: 'attack', target: 0 });
  expect(s.enemies[0].hp).toBe(90);
  expect(s.turn).toEqual({ side: 'heroes', index: 1 });
  const hi = act(createBattle(DEF, CHARACTERS, ITEMS, () => 0.999), { type: 'attack', target: 0 });
  expect(hi.enemies[0].hp).toBe(86);
});

test('an action outside the choose phase is ignored (no double turn)', () => {
  const s = { ...fresh(), phase: 'resolving' };
  expect(act(s, { type: 'attack', target: 0 })).toBe(s);
});

test('a knocked-out hero is skipped', () => {
  const s = withHeroes(fresh(), (h, i) => (i === 1 ? { ...h, hp: 0 } : h));
  expect(act(s, { type: 'attack', target: 0 }).turn).toEqual({ side: 'heroes', index: 2 });
});

test('after the last hero the enemies move, then the first living hero again', () => {
  let s = fresh();
  for (let i = 0; i < 4; i++) s = act(s, { type: 'attack', target: 0 });
  expect(s.turn.side).toBe('enemies');
  s = enemyTurn(s);
  expect(s.heroes[0].hp).toBe(80);
  expect(s.turn).toEqual({ side: 'heroes', index: 0 });
});

test('items heal the most wounded hero and run out', () => {
  const s = withHeroes(fresh(), (h, i) => ({ ...h, hp: i === 2 ? 40 : 50 }));
  const healed = act(s, { type: 'item', item: 'coffee' });
  expect(healed.heroes[2].hp).toBe(70);
  expect(healed.items.find((i) => i.id === 'coffee').count).toBe(2);
  const full = act(fresh(), { type: 'item', item: 'coffee' });
  expect(full.heroes.every((h) => h.hp === 100)).toBe(true);
});

test('an item with none left does nothing', () => {
  const s = { ...fresh(), items: ITEMS.map((i) => ({ ...i, count: 0 })) };
  expect(act(s, { type: 'item', item: 'coffee' })).toBe(s);
});

test('skills: damage, stun, heal, shield', () => {
  const dmg = act(fresh(), { type: 'skill', target: 0 }); // Олег: damage 26
  expect(dmg.enemies[0].hp).toBe(74);
  let s = act(dmg, { type: 'skill', target: 0 }); // Динара: stun
  expect(s.enemies[0].stunned).toBe(1);
  s = act(withHeroes(s, (h) => ({ ...h, hp: 50 })), { type: 'skill' }); // Тимур: heal 35
  expect(s.heroes[0].hp).toBe(85);
  s = act(s, { type: 'skill' }); // Иван: shield 14
  expect(s.heroes.every((h) => h.shield === 14)).toBe(true);
  const after = enemyTurn(s); // stunned: no damage, stun wears off
  expect(after.heroes[0].hp).toBe(85);
  expect(after.enemies[0].stunned).toBe(0);
  expect(after.heroes.every((h) => h.shield === 0)).toBe(true);
});

test('a shield absorbs enemy damage', () => {
  let s = fresh();
  s = act(s, { type: 'attack', target: 0 });
  s = act(s, { type: 'attack', target: 0 });
  s = act(s, { type: 'attack', target: 0 });
  s = act(s, { type: 'skill' }); // Иван shield 14
  expect(enemyTurn(s).heroes[0].hp).toBe(94);
});

test('won and lost', () => {
  const s = fresh();
  expect(isOver(s)).toBe(null);
  expect(isOver({ ...s, enemies: s.enemies.map((e) => ({ ...e, hp: 0 })) })).toBe('won');
  expect(isOver(withHeroes(s, (h) => ({ ...h, hp: 0 })))).toBe('lost');
  const killed = act({ ...s, enemies: s.enemies.map((e) => ({ ...e, hp: 5 })) }, { type: 'attack', target: 0 });
  expect(killed.phase).toBe('won');
});

test('an attack on a defeated enemy goes to a living one', () => {
  const two = createBattle({ ...DEF, enemies: [DEF.enemies[0], { ...DEF.enemies[0], id: 'b' }] }, CHARACTERS, ITEMS, zero);
  const s = { ...two, enemies: two.enemies.map((e, i) => (i === 0 ? { ...e, hp: 0 } : e)) };
  expect(act(s, { type: 'attack', target: 0 }).enemies[1].hp).toBe(90);
});

test('the boss changes its attacks when its health crosses a phase line', () => {
  const def = {
    ...DEF,
    enemies: [{ ...DEF.enemies[0], hp: 100, phases: [{ atHp: 0.66, line: 'Фаза два!', attacks: [{ name: 'Автобус', power: 30, line: 'Би-бип!' }] }] }],
  };
  let s = createBattle(def, CHARACTERS, ITEMS, zero);
  s = { ...s, enemies: s.enemies.map((e) => ({ ...e, hp: 70 })) };
  s = act(s, { type: 'attack', target: 0 }); // 70 → 60, below 66
  expect(s.enemies[0].attacks[0].name).toBe('Автобус');
  expect(s.log).toContain('Фаза два!');
  s = act(s, { type: 'attack', target: 0 });
  expect(s.log.filter((l) => l === 'Фаза два!')).toHaveLength(1);
});

describe('individual moves', () => {
  const ch = (id, attack, skill) => ({ id, name: id, color: 1, attack, skill });
  const CH = {
    a: ch('a', { name: 'console.log' }, { name: 'Все', effect: 'damageAll', power: 20, line: '' }),
    b: ch('b', undefined, { name: 'Серия', effect: 'multi', power: 8, hits: 3, line: '' }),
    c: ch('c', undefined, { name: 'Вампир', effect: 'drain', power: 20, line: '' }),
  };
  const two = { heroes: ['a', 'b', 'c'], enemies: [0, 1].map((i) => ({ id: `e${i}`, name: `E${i}`, color: 1, hp: 100, attacks: [{ name: 'x', power: 1, line: '' }] })) };
  const start = () => createBattle(two, CH, [], zero);

  it('the plain attack carries the hero’s own name for it', () => {
    expect(act(start(), { type: 'attack', target: 0 }).log.at(-1)).toBe('a: console.log! −10');
  });
  it('damageAll hits every living enemy', () => {
    const s = act(start(), { type: 'skill' });
    expect(s.enemies.map((e) => e.hp)).toEqual([80, 80]);
  });
  it('multi hits one target several times', () => {
    let s = act(start(), { type: 'attack', target: 1 });
    s = act(s, { type: 'skill', target: 0 });
    expect(s.enemies[0].hp).toBe(76);
  });
  it('drain hurts the target and heals the hero by half', () => {
    let s = act(start(), { type: 'attack', target: 1 });
    s = act(s, { type: 'attack', target: 1 });
    s = { ...s, heroes: s.heroes.map((h) => ({ ...h, hp: 50 })) };
    s = act(s, { type: 'skill', target: 0 });
    expect(s.enemies[0].hp).toBe(80);
    expect(s.heroes[2].hp).toBe(60);
  });
});
