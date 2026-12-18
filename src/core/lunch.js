// Lunch level: bites on the beat. Times in seconds.
// A note is { t, len }: len 0 is a tap, len > 0 a hold to keep pressed until t + len.
// A press is { down, up }; up is Infinity while the button is still held.
const EPS = 1e-9;

/** How many notes were hit: pressed within ±window and, for holds, kept down to the end. A press counts for one note only. */
export function score(notes, presses, window = 0.12) {
  const free = [...presses];
  let hits = 0;
  for (const n of notes) {
    const k = free.findIndex((p) => Math.abs(p.down - n.t) <= window + EPS);
    if (k < 0) continue;
    const [p] = free.splice(k, 1);
    if (!n.len || p.up >= n.t + n.len - window - EPS) hits++;
  }
  return hits;
}
