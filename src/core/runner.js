// Runner level: distances in pixels.
export const FINISH = 15000;          // ≈ 70 s at 180→260 px/s
export const speedAt = (d) => 180 + 80 * Math.min(1, d / FINISH);

/** The next obstacle and the gap before it, denser towards the finish. */
export function nextObstacle(distance, rng = Math.random) {
  const p = Math.min(1, distance / FINISH);
  const gap = Math.round(260 - 80 * p - rng() * 20);
  const r = rng();
  let kind;
  if (p < 0.2) kind = r < 0.65 ? 'car' : 'bus';
  else kind = r < 0.5 ? 'car' : r < 0.75 ? 'bus' : 'flyer';
  return { kind, gap };
}
