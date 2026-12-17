// Lunch level: bites on the beat. Times in seconds.
const EPS = 1e-9;

/** How many beats got a tap within ±window; a tap counts for one beat only. */
export function score(beats, taps, window = 0.12) {
  const free = [...taps];
  let hits = 0;
  for (const b of beats) {
    const k = free.findIndex((t) => Math.abs(t - b) <= window + EPS);
    if (k >= 0) { hits++; free.splice(k, 1); }
  }
  return hits;
}
