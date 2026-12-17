// Support level: problems pop up in classrooms; one press solves one.
export const LOSE_AT = 5;

export const createShift = ({ rooms = 4, duration = 90, life = 6 } = {}) => ({
  rooms, duration, life, time: 0, nextSpawn: 1.5, nextId: 1, problems: [], solved: 0,
});

export function result(s) {
  if (s.problems.filter((p) => p.burned).length >= LOSE_AT) return 'lost';
  if (s.time >= s.duration) return 'won';
  return 'running';
}

export function tick(s, dt, rng = Math.random) {
  if (result(s) !== 'running') return s;
  const time = s.time + dt;
  let { nextSpawn, nextId } = s;
  const problems = s.problems.map((p) => (!p.solved && !p.burned && time - p.born >= s.life ? { ...p, burned: true } : p));
  while (time >= nextSpawn && nextSpawn < s.duration) {
    problems.push({
      id: nextId++, room: Math.floor(rng() * s.rooms) % s.rooms, kind: rng() < 0.5 ? 'hand' : 'stream',
      born: nextSpawn, solved: false, burned: false,
    });
    const interval = 3 - 1.5 * (nextSpawn / s.duration);   // busier towards the end
    nextSpawn += interval * (0.6 + 0.8 * rng());
  }
  return { ...s, time, nextSpawn, nextId, problems };
}

/** Solves an active problem; a solved or burned one is left as it is. */
export function solve(s, id) {
  const p = s.problems.find((x) => x.id === id);
  if (!p || p.solved || p.burned) return s;
  return { ...s, solved: s.solved + 1, problems: s.problems.map((x) => (x.id === id ? { ...x, solved: true } : x)) };
}
