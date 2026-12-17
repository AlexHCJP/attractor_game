import { CHARACTERS } from '../data/characters.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { drawPortrait } from './figure.js';
import { text, hint } from './text.js';
import { W, H, C } from './theme.js';

const CPS = 40; // letters per second

/**
 * Bottom dialog box. `say(who, line)` types the line; confirm finishes it,
 * the next confirm closes it. `who`: a character id, a {name, color} object, or null.
 */
export class Dialog {
  constructor(scene, { depth = 50 } = {}) {
    this.scene = scene;
    this.depth = depth;
  }

  say(who, line) {
    const s = this.scene;
    const ch = typeof who === 'string' ? CHARACTERS[who] : who;
    const y = H - 74;
    const items = [s.add.rectangle(8, y, W - 16, 66, C.panel).setOrigin(0).setStrokeStyle(2, C.line)];
    let x = 18;
    if (ch) {
      items.push(drawPortrait(s, 16, y + 8, ch));
      items.push(text(s, 56, y + 8, ch.name, { color: C.accent }));
      x = 56;
    }
    const body = text(s, x, y + (ch ? 22 : 10), '', { wrap: W - x - 20 });
    items.push(body, hint(s, W - 16, y + 54, [['confirm', 'дальше']], { origin: [1, 0] }));
    items.forEach((o) => o.setDepth(this.depth).setScrollFactor(0)); // stays on screen in scrolling levels
    input.consume();

    return new Promise((resolve) => {
      let shown = 0;
      let t = 0;
      const step = (_, dt) => {
        if (shown < line.length) {
          t += dt / 1000;
          const n = Math.min(line.length, Math.floor(t * CPS));
          if (n > shown) { shown = n; body.setText(line.slice(0, n)); if (n % 3 === 0) beep(520, 0.02, { vol: 0.02 }); }
          if (input.justPressed('confirm')) { input.consume(); shown = line.length; body.setText(line); }
          return;
        }
        if (input.justPressed('confirm')) {
          input.consume();
          s.events.off('update', step);
          items.forEach((o) => o.destroy());
          resolve();
        }
      };
      s.events.on('update', step);
      s.events.once('shutdown', () => s.events.off('update', step));
    });
  }

  /** Several lines in a row: [[who, line], ...]. */
  async lines(list) { for (const [who, line] of list) await this.say(who, line); }
}
