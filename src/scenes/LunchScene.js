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
// Chart in beats after the count-in: [at, holdLen]. Gaps vary on purpose:
// quick half-beat pairs, pauses, and holds (len > 0) to keep pressed.
const CHART = [
  [0], [1], [2], [3], [4, 2], [7], [7.5], [8], [10, 1.5], [12.5], [13], [14],
  [15, 3], [19], [19.5], [20], [21.5], [22, 2], [25], [26], [26.5], [27], [28, 3],
];
const BEATS = 32; // metronome length, covers the last hold
const WINDOW = 0.12;
const TRAVEL = 1.4; // seconds a note takes to reach the line
const HIT_X = 120;
const LANE_Y = 40;
const xAt = (dt) => HIT_X + (dt / TRAVEL) * (W - HIT_X);
const EATERS = ['oleg', 'dinara', 'timur', 'rustam', 'anton', 'ivan', 'dasha', 'artem'];

/** Level 6: everyone bites a sandwich on the beat. ~22 s, no losing. */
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
      [null, 'Длинную полоску — зажми и держи до конца. Красные идут парой, быстро!'],
    ]);

    this.presses = [];
    this.notes = CHART.map(([at, len = 0], i) => {
      const t = (COUNT_IN + at) * BEAT;
      const quick = CHART.some(([o], j) => j !== i && Math.abs(o - at) === 0.5);
      const color = len ? C.blue : quick ? C.red : C.yellow;
      const bar = len ? this.add.rectangle(0, LANE_Y, 1, 8, color, 0.7).setOrigin(0, 0.5) : null;
      const dot = this.add.circle(W + 10, LANE_Y, quick ? 5 : 6, color);
      return { t, len: len * BEAT, dot, bar };
    });
    this.hold = null;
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
      const held = this.hold?.note === n;
      const x = held ? HIT_X : xAt(n.t - t);
      n.dot.setX(x).setVisible(x < W + 10 && x > -10);
      if (n.bar) {
        const end = xAt(n.t + n.len - t);
        n.bar.setX(x).setSize(Math.max(0, end - x), 8).setVisible(end > -10 && x < W + 10);
        if (held && end <= HIT_X) n.dot.setVisible(false);
      }
    }
    if (input.justPressed('confirm')) this.bite(t);
    const last = this.presses[this.presses.length - 1];
    if (last && last.up === Infinity && !input.isDown('confirm')) { last.up = t; this.release(t); }
    if (this.hold && t >= this.hold.note.t + this.hold.note.len) this.holdDone();
    this.counter.setText(`${this.hits()}/${this.notes.length}`);
    const end = this.notes[this.notes.length - 1];
    if (t > end.t + end.len + 0.8) this.end();
  }

  hits() { return score(this.notes, this.presses, WINDOW); }

  bite(t) {
    this.presses.push({ down: t, up: Infinity });
    const note = this.notes.find((n) => Math.abs(n.t - t) <= WINDOW);
    beep(note ? 990 : 300, 0.05, { type: 'triangle' });
    if (note?.len) this.hold = { note };
    this.chew();
    this.mark(note ? (note.len ? 'держи!' : 'в такт!') : 'мимо', note ? C.accent : C.gray);
  }

  release(t) {
    if (!this.hold) return;
    const { note } = this.hold;
    this.hold = null;
    if (t < note.t + note.len - WINDOW) this.mark('рано!', C.red);
    else this.holdDone(note);
  }

  holdDone(note = this.hold.note) {
    this.hold = null;
    note.dot.setVisible(false);
    beep(1320, 0.06, { type: 'triangle' });
    this.chew();
    this.mark('ам!', C.accent);
  }

  chew() {
    const total = this.notes.length;
    this.bites = Math.min(total, this.bites + 1);
    const left = 1 - this.bites / total;
    this.eaters.forEach((e) => {
      e.bread.width = 18 * left; e.fill.width = 18 * left;
      this.tweens.add({ targets: e.fig, y: e.baseY + 2, yoyo: true, duration: 70 });
    });
  }

  mark(msg, color) {
    const m = text(this, HIT_X, LANE_Y - 22, msg, { origin: 0.5, color });
    this.tweens.add({ targets: m, y: m.y - 10, alpha: 0, duration: 500, onComplete: () => m.destroy() });
  }

  async end() {
    this.running = false;
    const n = this.hits();
    const total = this.notes.length;
    const verdict = n >= total * 0.75 ? 'Идеальный обед!' : n >= total * 0.4 ? 'Сытно и почти в ритм.' : 'Главное — поели.';
    await new Dialog(this).lines([[null, `${n} из ${total} укусов в такт. ${verdict}`]]);
    this.complete();
  }
}
