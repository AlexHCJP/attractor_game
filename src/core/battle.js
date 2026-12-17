import { QUESTIONS } from '../data/questions.js';

// Turn-based battle as pure state transitions. Scenes draw it and feed actions.
// state.phase: 'choose' (waiting for the current hero), 'question' (an enemy
// with special: 'questions' asked one; answerQuestion() goes on), 'won', 'lost'.

const alive = (u) => u.hp > 0;
const clamp = (v, max) => Math.max(0, Math.min(max, v));

export function createBattle(def, characters, items, rng = Math.random) {
  const heroes = def.heroes.map((id) => {
    const c = characters[id];
    return { id, name: c.name, color: c.color, attack: c.attack, skill: c.skill, hp: 100, maxHp: 100, shield: 0 };
  });
  const enemies = def.enemies.map((e) => ({ ...e, maxHp: e.hp, stunned: 0, phaseIndex: 0 }));
  return {
    heroes, enemies,
    items: items.map((i) => ({ ...i })),
    turn: { side: 'heroes', index: heroes.findIndex(alive) },
    phase: 'choose',
    log: [],
    questionIndex: 0,
    question: null,
    rng,
  };
}

export function isOver(s) {
  if (s.enemies.every((e) => !alive(e))) return 'won';
  if (s.heroes.every((h) => !alive(h))) return 'lost';
  return null;
}

const settle = (s) => {
  const over = isOver(s);
  return over ? { ...s, phase: over } : s;
};

function hurtEnemy(s, target, amount) {
  let t = target;
  if (!s.enemies[t] || !alive(s.enemies[t])) t = s.enemies.findIndex(alive);
  const log = [...s.log];
  const enemies = s.enemies.map((e, i) => {
    if (i !== t) return e;
    let next = { ...e, hp: clamp(e.hp - amount, e.maxHp) };
    const phase = e.phases?.[e.phaseIndex];
    if (phase && next.hp > 0 && next.hp <= phase.atHp * e.maxHp) {
      next = { ...next, attacks: phase.attacks, phaseIndex: e.phaseIndex + 1 };
      log.push(phase.line);
    }
    return next;
  });
  return { ...s, enemies, log };
}

const mostWounded = (heroes) =>
  heroes.reduce((best, h, i) => (alive(h) && (best < 0 || h.hp < heroes[best].hp) ? i : best), -1);

function heal(s, effect, power) {
  if (effect === 'healAll') return { ...s, heroes: s.heroes.map((h) => (alive(h) ? { ...h, hp: clamp(h.hp + power, h.maxHp) } : h)) };
  const w = mostWounded(s.heroes);
  return { ...s, heroes: s.heroes.map((h, i) => (i === w ? { ...h, hp: clamp(h.hp + power, h.maxHp) } : h)) };
}

function passTurn(s) {
  const next = s.heroes.findIndex((h, i) => i > s.turn.index && alive(h));
  return { ...s, turn: next >= 0 ? { side: 'heroes', index: next } : { side: 'enemies', index: 0 } };
}

/** The current hero acts. Anything but the heroes' 'choose' phase is ignored. */
export function act(s, action) {
  if (s.phase !== 'choose' || s.turn.side !== 'heroes') return s;
  const hero = s.heroes[s.turn.index];
  let next;
  if (action.type === 'attack') {
    const dmg = 10 + Math.floor(s.rng() * 5);
    next = hurtEnemy(s, action.target, dmg);
    next.log.push(`${hero.name}: ${hero.attack?.name ?? 'удар'}! −${dmg}`);
  } else if (action.type === 'skill') {
    const { effect, power, name } = hero.skill;
    if (effect === 'damage') next = hurtEnemy(s, action.target, power);
    else if (effect === 'damageAll') next = s.enemies.reduce((acc, e, i) => (alive(e) ? hurtEnemy(acc, i, power) : acc), s);
    else if (effect === 'multi') {
      next = s;
      for (let k = 0; k < (hero.skill.hits ?? 1); k++) next = hurtEnemy(next, action.target, power);
    } else if (effect === 'drain') {
      next = hurtEnemy(s, action.target, power);
      const me = s.turn.index;
      next = { ...next, heroes: next.heroes.map((h, i) => (i === me ? { ...h, hp: clamp(h.hp + Math.floor(power / 2), h.maxHp) } : h)) };
    }
    else if (effect === 'stun') {
      let t = action.target ?? 0;
      if (!s.enemies[t] || !alive(s.enemies[t])) t = s.enemies.findIndex(alive);
      next = { ...s, enemies: s.enemies.map((e, i) => (i === t ? { ...e, stunned: 1 } : e)) };
    } else if (effect === 'shield') next = { ...s, heroes: s.heroes.map((h) => ({ ...h, shield: power })) };
    else next = heal(s, effect, power);
    next = { ...next, log: [...next.log, `${hero.name}: ${name}! «${hero.skill.line}»`] };
  } else if (action.type === 'item') {
    const item = s.items.find((i) => i.id === action.item);
    if (!item || item.count <= 0) return s;
    next = heal(s, item.effect, item.power);
    next = {
      ...next,
      items: next.items.map((i) => (i.id === item.id ? { ...i, count: i.count - 1 } : i)),
      log: [...next.log, `${hero.name}: ${item.name}!`],
    };
  } else return s;
  return settle(passTurn(next));
}

/** Every living enemy acts once; shields then fall and the heroes move again. */
export function enemyTurn(s) {
  if (s.phase !== 'choose' || s.turn.side !== 'enemies') return s;
  let next = { ...s, log: [...s.log] };
  next.enemies.forEach((e, ei) => {
    if (!alive(e) || isOver(next)) return;
    if (next.question) return;
    if (e.special === 'questions' && next.questionIndex < QUESTIONS.length) {
      next.question = { enemy: ei, index: next.questionIndex };
      next.log.push(`${e.name} задаёт вопрос!`);
      return;
    }
    if (e.stunned > 0) {
      next.enemies = next.enemies.map((x, i) => (i === ei ? { ...x, stunned: x.stunned - 1 } : x));
      next.log.push(`${e.name} пропускает ход`);
      return;
    }
    const attack = e.attacks[Math.floor(next.rng() * e.attacks.length)];
    const living = next.heroes.map((h, i) => (alive(h) ? i : -1)).filter((i) => i >= 0);
    const t = living[Math.floor(next.rng() * living.length)];
    next.heroes = next.heroes.map((h, i) => (i === t ? { ...h, hp: clamp(h.hp - Math.max(0, attack.power - h.shield), h.maxHp) } : h));
    next.log.push(`${e.name}: ${attack.name}! ${attack.line}`);
  });
  if (next.question) return { ...next, phase: 'question' };
  return endEnemyTurn(next);
}

function endEnemyTurn(s) {
  return settle({
    ...s,
    heroes: s.heroes.map((h) => ({ ...h, shield: 0 })),
    turn: { side: 'heroes', index: s.heroes.findIndex(alive) },
  });
}

/** Right: the asker takes 30. Wrong: every hero takes 15. Then the heroes move. */
export function answerQuestion(s, correct) {
  if (s.phase !== 'question') return s;
  const { enemy } = s.question;
  let next = { ...s, phase: 'choose', question: null, questionIndex: s.questionIndex + 1, log: [...s.log] };
  if (correct) {
    next = hurtEnemy(next, enemy, 30);
    next.log.push('Верно! Старец пошатнулся.');
  } else {
    next.heroes = next.heroes.map((h) => (alive(h) ? { ...h, hp: clamp(h.hp - 15, h.maxHp) } : h));
    next.log.push('Неверно! Старец качает головой.');
  }
  return endEnemyTurn(next);
}
