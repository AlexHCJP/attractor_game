import { test, expect } from 'vitest';
import { createBattle, act, enemyTurn, answerQuestion } from '../src/core/battle.js';
import { CHARACTERS } from '../src/data/characters.js';
import { ITEMS } from '../src/data/items.js';
import { QUESTIONS } from '../src/data/questions.js';

const DEF = {
  heroes: ['dinara', 'timur', 'ivan', 'dasha'],
  enemies: [{ id: 'elder', name: 'Вечный старец', color: 1, hp: 200, special: 'questions', attacks: [{ name: 'Посох', power: 10, line: 'Тук!' }] }],
};
const toEnemies = (s) => { for (let i = 0; i < 4; i++) s = act(s, { type: 'attack', target: 0 }); return s; };

test('there are five questions with a valid correct answer', () => {
  expect(QUESTIONS).toHaveLength(5);
  for (const q of QUESTIONS) expect(q.answers[q.correct]).toBeDefined();
});

test('the elder asks instead of attacking', () => {
  const s = enemyTurn(toEnemies(createBattle(DEF, CHARACTERS, ITEMS, () => 0)));
  expect(s.phase).toBe('question');
  expect(s.question).toEqual({ enemy: 0, index: 0 });
  expect(s.heroes.every((h) => h.hp === 100)).toBe(true);
});

test('a right answer hurts the elder, a wrong one hurts every hero', () => {
  const asked = enemyTurn(toEnemies(createBattle(DEF, CHARACTERS, ITEMS, () => 0)));
  const right = answerQuestion(asked, true);
  expect(right.enemies[0].hp).toBe(asked.enemies[0].hp - 30);
  expect(right.phase).toBe('choose');
  expect(right.turn).toEqual({ side: 'heroes', index: 0 });
  expect(right.questionIndex).toBe(1);
  const wrong = answerQuestion(asked, false);
  expect(wrong.heroes.every((h) => h.hp === 85)).toBe(true);
});

test('after five questions the elder attacks normally', () => {
  let s = createBattle(DEF, CHARACTERS, ITEMS, () => 0);
  s = { ...s, questionIndex: 5 };
  s = enemyTurn(toEnemies(s));
  expect(s.phase).toBe('choose');
  expect(s.heroes[0].hp).toBe(90);
});
