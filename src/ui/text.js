import { FONT, C, hex } from './theme.js';
import { input } from '../core/input.js';

/** Pixel text: 8px grid, crisp when scaled. */
export function text(scene, x, y, str, { size = 8, color = C.white, origin = 0, wrap, align = 'left', depth } = {}) {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT, fontSize: `${size}px`, color: hex(color), align, lineSpacing: 4,
    wordWrap: wrap ? { width: wrap, useAdvancedWrap: true } : undefined,
  });
  if (Array.isArray(origin)) t.setOrigin(origin[0], origin[1]); else t.setOrigin(origin);
  if (depth !== undefined) t.setDepth(depth);
  return t;
}

/** A hint that follows the last device: hint(scene, x, y, [['confirm', 'дальше'], ['cancel', 'назад']]). */
export function hint(scene, x, y, pairs, opts = {}) {
  const render = () => pairs.map(([a, what]) => `${input.label(a)} — ${what}`).join('   ');
  const t = text(scene, x, y, render(), { color: C.gray, ...opts });
  const refresh = () => { const s = render(); if (t.text !== s) t.setText(s); };
  scene.events.on('update', refresh);
  scene.events.once('shutdown', () => scene.events.off('update', refresh));
  return t;
}
