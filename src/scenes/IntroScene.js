import { LevelScene } from './LevelScene.js';
import { CHARACTERS, CAST } from '../data/characters.js';
import { drawBackdrop } from '../ui/art.js';
import { drawFigure, footShadow } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { input } from '../core/input.js';
import { W, H, C } from '../ui/theme.js';

const PER_ROW = 8;

/** Level 0: meet everyone. Walk the cursor over people, confirm to say hello. */
export class IntroScene extends LevelScene {
  constructor() { super('Intro'); }

  async create() {
    this.cameras.main.setBackgroundColor(0x1d1d33);
    if (!drawBackdrop(this, 'intro')) this.add.rectangle(0, 150, W, H - 150, 0x2b2238).setOrigin(0);           // floor
    this.add.rectangle(150, 18, 180, 44, 0xe8e8f0).setOrigin(0).setStrokeStyle(3, 0x777799); // whiteboard
    text(this, 240, 32, 'ATTRACTOR', { origin: 0.5, color: 0x101018 });
    text(this, 240, 46, 'кабинет 2026', { origin: 0.5, color: 0x55557a });
    text(this, 8, 8, 'Знакомство', { color: C.accent });

    this.index = 0;
    this.met = new Set();
    this.people = CAST.map((id, i) => {
      const x = 52 + (i % PER_ROW) * 54;
      const y = 146 + Math.floor(i / PER_ROW) * 73;
      footShadow(this, x, y + 1);
      const fig = drawFigure(this, x, y, id, { label: true, scale: 1.4 });
      if (i % 2) fig.list.at(-1).y += 9;   // stagger names so long ones don't touch
      return fig;
    });
    this.marks = CAST.map(() => null);
    this.cursor = text(this, 0, 0, '▼', { origin: 0.5, color: C.accent });
    this.tweens.add({ targets: this.cursor, alpha: 0.3, yoyo: true, repeat: -1, duration: 400 });
    this.counter = text(this, W - 8, 8, '', { origin: [1, 0] });
    hint(this, 8, H - 14, [['confirm', 'познакомиться'], ['cancel', 'дальше']]);
    this.dialog = new Dialog(this);
    this.busy = true;
    this.moveCursor();
    await this.dialog.lines([
      [null, '2026 год. Школа программирования Attractor.'],
      [null, 'Чтобы дойти до 2027, нужна команда. Знакомься!'],
    ]);
    this.busy = false;
  }

  moveCursor() {
    const p = this.people[this.index];
    this.cursor.setPosition(p.x + 12, p.y - 10);
    this.counter.setText(`${this.met.size}/${CAST.length}`);
  }

  async update() {
    if (this.busy || this.finished) return;
    const n = CAST.length;
    if (input.justPressed('left')) this.index = (this.index + n - 1) % n;
    if (input.justPressed('right')) this.index = (this.index + 1) % n;
    if (input.justPressed('up') || input.justPressed('down')) this.index = (this.index + PER_ROW) % n;
    this.moveCursor();
    if (input.justPressed('cancel')) { input.consume(); this.busy = true; await this.finish(); return; }
    if (!input.justPressed('confirm')) return;
    this.busy = true;
    const id = CAST[this.index];
    const ch = CHARACTERS[id];
    await this.dialog.say(id, `${ch.cls}. ${ch.caption}`);
    if (!this.met.has(id)) {
      this.met.add(id);
      const p = this.people[this.index];
      text(this, p.x + 24, p.y - 4, '✓', { color: C.accent });
    }
    this.moveCursor();
    if (this.met.size === n) { await this.finish(); return; }
    this.busy = false;
  }

  async finish() {
    await this.dialog.say(null, 'Команда в сборе. Вперёд — побеждать 2026!');
    this.complete();
  }
}
