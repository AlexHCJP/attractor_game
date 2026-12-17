// Blackout level: guess the 4-digit code on the meter.
export const makeCode = (rng = Math.random) => Array.from({ length: 4 }, (_, i) => Math.floor(((rng() + i * 0.37) % 1) * 10));

/** exact: right digit in the right place; near: right digit elsewhere (each digit counted once). */
export function checkCode(code, guess) {
  let exact = 0;
  const restCode = [];
  const restGuess = [];
  code.forEach((d, i) => { if (guess[i] === d) exact++; else { restCode.push(d); restGuess.push(guess[i]); } });
  let near = 0;
  for (const g of restGuess) {
    const k = restCode.indexOf(g);
    if (k >= 0) { near++; restCode.splice(k, 1); }
  }
  return { exact, near };
}

export const solved = (code, guess) => checkCode(code, guess).exact === code.length;
