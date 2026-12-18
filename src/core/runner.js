// Runner level: distances in pixels.
export const FINISH = 15000;          // ≈ 70 s at 180→260 px/s
export const speedAt = (d) => 180 + 80 * Math.min(1, d / FINISH);

const WORK_START = 13 * 60;
const RUN_START = WORK_START - 20;

export function runnerClock(distance) {
  const progress = Math.max(0, Math.min(1, distance / FINISH));
  const minutes = RUN_START + Math.floor(progress * (WORK_START - RUN_START - 1));
  return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0');
}

const TAKEOFF = 430; // px/s
const GRAVITY = 1200; // px/s²
const JUMP_DURATION = 2 * TAKEOFF / GRAVITY;
const PLAYER_HALF_WIDTH = 9;

export const RUNNER_OBSTACLES = {
  car: { w: 40, h: 16, lift: 0 },
  bus: { w: 66, h: 21, lift: 0 },
  pigeon: { w: 34, h: 22, lift: 35 },
};

export function jumpHeight(time) {
  return Math.max(0, time * (TAKEOFF - GRAVITY * time / 2));
}

/** Compare the player's body and the solid part of an obstacle above the road. */
export function hitsObstacle(kind, obstacleX, playerX, heightAboveRoad, playerHeight) {
  const { w, h, lift } = RUNNER_OBSTACLES[kind];
  const obstacleLeft = obstacleX + 3;
  const obstacleRight = obstacleX + w - 3;
  const obstacleTop = lift + h - 2;
  const obstacleBottom = lift + 2;
  return playerX - PLAYER_HALF_WIDTH < obstacleRight && playerX + PLAYER_HALF_WIDTH > obstacleLeft
    && heightAboveRoad < obstacleTop && heightAboveRoad + playerHeight - 3 > obstacleBottom;
}

/** The next obstacle and the gap before it, denser towards the finish. */
export function nextObstacle(distance, rng = Math.random) {
  const p = Math.min(1, distance / FINISH);
  const gap = Math.round(260 - 80 * p - rng() * 20);
  const r = rng();
  let kind;
  if (p < 0.2) kind = r < 0.65 ? 'car' : 'bus';
  else kind = r < 0.5 ? 'car' : r < 0.75 ? 'bus' : 'pigeon';
  // Leave time to land before the next obstacle even at the fastest pace.
  const recoveryGap = Math.ceil(speedAt(distance + gap) * (JUMP_DURATION + 0.065));
  return { kind, gap: kind === 'pigeon' ? gap : Math.max(gap, recoveryGap) };
}
