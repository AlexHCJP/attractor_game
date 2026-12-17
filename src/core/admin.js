const KEY = 'attractor2026.admin';
const store = (s) => s ?? globalThis.localStorage;

/** Returns tap(now) → true on the n-th tap, each within windowMs of the previous one. */
export function tapCounter(n, windowMs) {
  let count = 0, last = -Infinity;
  return (now) => {
    count = now - last > windowMs ? 1 : count + 1;
    last = now;
    if (count < n) return false;
    count = 0;
    return true;
  };
}

export function isAdmin(s) {
  try { return store(s).getItem(KEY) === '1'; } catch { return false; }
}

export function setAdmin(on, s) {
  try { on ? store(s).setItem(KEY, '1') : store(s).removeItem(KEY); } catch { /* no storage: session only */ }
}
