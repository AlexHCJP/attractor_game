import { text } from './text.js';
import { C } from './theme.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';

/**
 * A vertical list: up/down to move, confirm to pick. `choose()` resolves the
 * index, or -1 on cancel when `cancelable`.
 */
export class Menu {
  constructor(scene, x, y, items, { cancelable = false, gap = 14, color = C.white, depth = 10 } = {}) {
    this.scene = scene;
    this.items = items;
    this.cancelable = cancelable;
    this.index = 0;
    this.color = color;
    this.cursor = text(scene, x, y, '▶', { color: C.accent, depth });
    this.labels = items.map((s, i) => text(scene, x + 12, y + i * gap, s, { color, depth }));
    this.gap = gap;
    this.y = y;
    this.render();
  }

  render() {
    this.cursor.setY(this.y + this.index * this.gap);
    this.labels.forEach((t, i) => t.setColor(i === this.index ? '#00ff36' : '#' + this.color.toString(16).padStart(6, '0')));
  }

  choose() {
    return new Promise((resolve) => {
      const step = () => {
        if (input.justPressed('up')) { this.index = (this.index + this.items.length - 1) % this.items.length; beep(660, 0.03); this.render(); }
        if (input.justPressed('down')) { this.index = (this.index + 1) % this.items.length; beep(660, 0.03); this.render(); }
        if (input.justPressed('confirm')) { input.consume(); beep(880, 0.05); done(this.index); }
        else if (this.cancelable && input.justPressed('cancel')) { input.consume(); done(-1); }
      };
      const done = (i) => { this.scene.events.off('update', step); resolve(i); };
      this.scene.events.on('update', step);
      this.scene.events.once('shutdown', () => this.scene.events.off('update', step));
    });
  }

  destroy() { this.cursor.destroy(); this.labels.forEach((t) => t.destroy()); }
}
