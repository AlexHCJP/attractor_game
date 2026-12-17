import { test, expect } from 'vitest';
import { CHARACTERS, initials } from '../src/data/characters.js';

test('initials take the first letter of each word, max two', () => {
  expect(initials('Саша')).toBe('С');
  expect(initials('Анна Ли')).toBe('АЛ');
  expect(initials('Вечный старец Олег')).toBe('ВС');
});

test('every character has a name, a colour and a valid skill', () => {
  const effects = ['damage', 'damageAll', 'multi', 'drain', 'heal', 'healAll', 'shield', 'stun'];
  const looks = ['mage', 'wizard', 'dwarf', 'elf', 'goblin', 'knight', 'king', 'druid', 'healer', 'ranger', 'fairy', 'orc', 'halfling'];
  const fx = ['shot', 'slash', 'bolt', 'rain', 'aura'];
  for (const [id, c] of Object.entries(CHARACTERS)) {
    expect(c.id).toBe(id);
    expect(c.name.length).toBeGreaterThan(0);
    expect(Number.isInteger(c.color)).toBe(true);
    expect(effects).toContain(c.skill.effect);
    expect(c.skill.power).toBeGreaterThan(0);
    expect(looks).toContain(c.look);
    expect(c.cls.length).toBeGreaterThan(0);
    expect(c.attack.name.length).toBeGreaterThan(0);
    expect(fx).toContain(c.attack.fx.kind);
    expect(fx).toContain(c.skill.fx.kind);
  }
  for (const n of ['Динара', 'Антон', 'Тимур', 'Олег', 'Иван', 'Нурбол', 'Султан', 'Артём', 'Дарья', 'Ирина', 'Александр', 'Рустам', 'Милана', 'Никита', 'David Lee', 'Нурасыл'])
    expect(Object.values(CHARACTERS).map((c) => c.name)).toContain(n);
});
