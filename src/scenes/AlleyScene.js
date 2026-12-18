import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { ALLEY } from '../data/alley.js';
import { input } from '../core/input.js';
import { scrollBackdrop } from '../ui/art.js';
import { drawFigure } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const GROUND = 200;
const FIRST_STATUE_X = 146;
const STATUE_STEP = 138;
const STATUE_FEET = 142;

/** Level 10: a walk past the statues of the sales and support teams. */
export class AlleyScene extends LevelScene {
  constructor() { super('Alley'); }

  async create() {
    const length = FIRST_STATUE_X + (ALLEY.length - 1) * STATUE_STEP + 204;
    this.cameras.main.setBackgroundColor(0x1c1430);
    this.cameras.main.setBounds(0, 0, length, H);
    if (!scrollBackdrop(this, 'alley', length, H)) {
      this.add.rectangle(0, GROUND, length, H - GROUND, 0x2e2438).setOrigin(0);
    }
    this.add.rectangle(0, GROUND, length, 3, 0x5a4a6a).setOrigin(0);
    for (let x = 60; x < length; x += 120) {   // lamps
      this.add.rectangle(x, GROUND - 70, 3, 70, 0x555566).setOrigin(0.5, 0);
      this.add.circle(x, GROUND - 72, 5, 0xffd98a);
      this.add.circle(x, GROUND - 72, 16, 0xffd98a, 0.12);
    }
    ALLEY.forEach(({ id, name, team }, i) => {
      const x = FIRST_STATUE_X + i * STATUE_STEP;
      this.add.rectangle(x, GROUND - 54, 74, 8, 0x88818f).setStrokeStyle(1, 0xb0a6ad);
      this.add.rectangle(x, GROUND - 30, 60, 40, 0x544d62).setStrokeStyle(1, 0x393346);
      this.add.rectangle(x, GROUND - 9, 76, 6, 0x6d6478);
      this.add.rectangle(x, GROUND - 29, 70, 28, 0x30283c).setStrokeStyle(1, 0xa78956);
      const key = 'statue_' + id;
      if (this.textures.exists(key)) {
        this.add.image(x, STATUE_FEET, key, 0).setOrigin(0.5, 1);
      }
      text(this, x, GROUND - 37, name, { origin: 0.5, color: 0xffd98a });
      text(this, x, GROUND - 23, team, { origin: 0.5, color: 0xd8c8c8, size: 7 });
    });
    // Falling lights.
    this.time.addEvent({
      delay: 260, loop: true,
      callback: () => {
        const cam = this.cameras.main;
        const p = this.add.circle(cam.scrollX + Phaser.Math.Between(0, W), -4, 1.5, 0xffe9a8, 0.9);
        this.tweens.add({ targets: p, y: GROUND, x: p.x + Phaser.Math.Between(-20, 20), alpha: 0.2, duration: 4000, onComplete: () => p.destroy() });
      },
    });
    this.length = length;
    this.walker = drawFigure(this, 60, GROUND, 'dasha', { scale: 1.5 });
    this.cameras.main.startFollow(this.walker, true, 0.1, 0.1, -60, 0);
    text(this, 8, 8, 'Аллея героев', { color: 0xffd98a }).setScrollFactor(0);
    hint(this, 8, H - 14, [['right', 'идти']]).setScrollFactor(0);
    await new Dialog(this).lines([[null, 'Аллея героев. Здесь команда продаж и саппорта.']]);
    this.walking = true;
  }

  async update(_, dtMs) {
    if (!this.walking || this.finished) return;
    const v = 70 * (Math.min(dtMs, 50) / 1000);
    if (input.isDown('right')) this.walker.x += v;
    if (input.isDown('left')) this.walker.x = Math.max(0, this.walker.x - v);
    if (this.walker.x > this.length - 120) {
      this.walking = false;
      await new Dialog(this).lines([[null, 'Спасибо вам. Идём дальше — 2026 ждёт последнего боя.']]);
      this.complete();
    }
  }
}
