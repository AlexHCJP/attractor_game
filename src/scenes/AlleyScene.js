import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { ALLEY } from '../data/alley.js';
import { CHARACTERS } from '../data/characters.js';
import { input } from '../core/input.js';
import { drawFigure, drawPortrait } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const GROUND = 200;
const STEP = 170;

/** Level 10: a warm walk past plaques of those who were with us in 2026. */
export class AlleyScene extends LevelScene {
  constructor() { super('Alley'); }

  async create() {
    const length = 200 + ALLEY.length * STEP + 160;
    this.cameras.main.setBackgroundColor(0x1c1430);
    this.cameras.main.setBounds(0, 0, length, H);
    this.add.rectangle(0, GROUND, length, H - GROUND, 0x2e2438).setOrigin(0);
    this.add.rectangle(0, GROUND, length, 3, 0x5a4a6a).setOrigin(0);
    for (let x = 60; x < length; x += 120) {   // lamps
      this.add.rectangle(x, GROUND - 70, 3, 70, 0x555566).setOrigin(0.5, 0);
      this.add.circle(x, GROUND - 72, 5, 0xffd98a);
      this.add.circle(x, GROUND - 72, 16, 0xffd98a, 0.12);
    }
    ALLEY.forEach((a, i) => {
      const x = 260 + i * STEP;
      const ch = CHARACTERS[a.characterId];
      this.add.rectangle(x, GROUND - 4, 4, 30, 0x6a5040).setOrigin(0.5, 1);
      this.add.rectangle(x, GROUND - 98, 150, 100, 0x2a2140).setStrokeStyle(2, 0xffd98a);
      if (['anim_', 'hero_'].some(prefix => this.textures.exists(prefix + ch.id))) {
        this.add.rectangle(x - 54, GROUND - 126, 32, 32, 0x191620).setStrokeStyle(1, 0xffd98a);
        drawFigure(this, x - 54, GROUND - 112, ch, { scale: 0.85 });
      } else {
        drawPortrait(this, x - 70, GROUND - 142, ch);
      }
      text(this, x - 32, GROUND - 134, ch.name, { color: 0xffd98a });
      text(this, x - 70, GROUND - 104, a.text, { wrap: 140, color: 0xffffff });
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
    text(this, 8, 8, 'Аллея славы', { color: 0xffd98a }).setScrollFactor(0);
    hint(this, 8, H - 14, [['right', 'идти']]).setScrollFactor(0);
    await new Dialog(this).lines([[null, 'Не все дошли с нами до 2027. Но каждый оставил след.']]);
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
