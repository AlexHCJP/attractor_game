import { LevelScene } from './LevelScene.js';
import { score } from '../core/lunch.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { drawBackdrop } from '../ui/art.js';
import { drawFigure, footShadow } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const BPM = 100;
const BEAT = 60 / BPM;
const COUNT_IN = 4;
const BEATS = 16;
const TRAVEL = 1.4; // seconds a note takes to reach the line
const HIT_X = 120;
const LANE_Y = 40;
const EATERS = ['oleg', 'dinara', 'timur', 'rustam', 'anton', 'ivan', 'dasha', 'artem'];

/** Level 6: everyone bites a sandwich on the beat. ~10 s, no losing. */
export class LunchScene extends LevelScene {
  constructor() { super('Lunch'); }

  async create() {
    this.cameras.main.setBackgroundColor(0x2a2233);
    if (!drawBackdrop(this, 'lunch')) this.add.rectangle(0, 170, W, 100, 0x4a3426).setOrigin(0);
    const diners = EATERS.map((id, i) => {
      const x = 44 + i * 56;
      footShadow(this, x, 207);
      return { x, fig: drawFigure(this, x, 206, id, { scale: 1.5 }) };
    });
    for (const x of [29, W - 36]) {
      this.add.rectangle(x, 205, 7, 9, 0x64402d).setOrigin(0);
    }
    this.add.rectangle(20, 190, W - 40, 18, 0x7c5035).setOrigin(0);
    this.add.rectangle(20, 190, W - 40, 5, 0xb58053).setOrigin(0);
    this.add.rectangle(22, 204, W - 44, 3, 0x64402d).setOrigin(0);
    this.eaters = diners.map(({ x, fig }) => {
      const bread = this.add.rectangle(x + 10, 186, 18, 8, 0xe8c27a).setOrigin(0.5);
      const fill = this.add.rectangle(x + 10, 186, 18, 3, 0x7ad46a).setOrigin(0.5);
      return { fig, bread, fill, baseY: fig.y };
    });
    text(this, 8, 8, 'Обед', { color: C.accent });
    this.add.rectangle(0, LANE_Y - 10, W, 20, 0x000000, 0.35).setOrigin(0);
    this.add.rectangle(HIT_X, LANE_Y, 4, 24, C.accent);
    this.status = text(this, W / 2, 76, '', { origin: 0.5, size: 16 });
    this.counter = text(this, W - 8, 8, '', { origin: [1, 0] });
    hint(this, 8, H - 14, [['confirm', 'кусь!']]);

    await new Dialog(this).lines([
      ['dasha', 'Обед! Бутерброды на всех.'],
      [null, 'Кусайте в такт: жми, когда кружок дойдёт до зелёной линии.'],
    ]);

    this.taps = [];
    this.beats = Array.from({ length: BEATS }, (_, i) => (COUNT_IN + i) * BEAT);
    this.notes = this.beats.map((b) => ({ t: b, dot: this.add.circle(W + 10, LANE_Y, 6, C.yellow) }));
    // The clock runs only while the scene updates, so a pause stops the music too.
    this.elapsed = 0;
    this.ticked = -1;
    this.bites = 0;
    this.running = true;
  }

  update(_, dtMs) {
    if (!this.running || this.finished) return;
    this.elapsed += Math.min(dtMs, 50) / 1000;
    const t = this.elapsed;
    const beat = Math.floor(t / BEAT);
    if (beat > this.ticked && beat < COUNT_IN + BEATS) { this.ticked = beat; beep(beat < COUNT_IN ? 440 : 660, 0.05, { vol: 0.05 }); }
    if (t < COUNT_IN * BEAT) this.status.setText(String(COUNT_IN - Math.floor(t / BEAT)));
    else this.status.setText('');
    for (const n of this.notes) {
      const x = HIT_X + ((n.t - t) / TRAVEL) * (W - HIT_X);
      n.dot.setX(x).setVisible(x < W + 10 && x > -10);
    }
    if (input.justPressed('confirm')) this.bite(t);
    this.counter.setText(`${score(this.beats, this.taps)}/${BEATS}`);
    if (t > this.beats[BEATS - 1] + 0.8) this.end();
  }

  bite(t) {
    this.taps.push(t);
    const onBeat = this.beats.some((b) => Math.abs(b - t) <= 0.12);
    beep(onBeat ? 990 : 300, 0.05, { type: 'triangle' });
    this.bites = Math.min(BEATS, this.bites + 1);
    const left = 1 - this.bites / BEATS;
    this.eaters.forEach((e) => {
      e.bread.width = 18 * left; e.fill.width = 18 * left;
      this.tweens.add({ targets: e.fig, y: e.baseY + 2, yoyo: true, duration: 70 });
    });
    const mark = text(this, HIT_X, LANE_Y - 22, onBeat ? 'в такт!' : 'мимо', { origin: 0.5, color: onBeat ? C.accent : C.gray });
    this.tweens.add({ targets: mark, y: mark.y - 10, alpha: 0, duration: 500, onComplete: () => mark.destroy() });
  }

  async end() {
    this.running = false;
    const n = score(this.beats, this.taps);
    const verdict = n >= 12 ? 'Идеальный обед!' : n >= 6 ? 'Сытно и почти в ритм.' : 'Главное — поели.';
    await new Dialog(this).lines([[null, `${n} из ${BEATS} укусов в такт. ${verdict}`]]);
    this.complete();
  }
}
