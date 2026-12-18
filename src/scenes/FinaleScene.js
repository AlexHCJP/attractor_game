import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { CAST, CHARACTERS } from '../data/characters.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { reset } from '../core/save.js';
import { drawBackdrop } from '../ui/art.js';
import { drawFigure } from '../ui/figure.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

/** Level 12: 2026 cracks, 2027 rises, credits, To be continued. */
export class FinaleScene extends LevelScene {
  constructor() { super('Finale'); }

  create() {
    this.cameras.main.setBackgroundColor(0x05050a);
    drawBackdrop(this, 'finale');
    this.ready = false;
    const old = text(this, W / 2, H / 2 - 20, '2026', { origin: 0.5, size: 32, color: C.red });
    this.tweens.add({ targets: old, x: old.x + 2, yoyo: true, repeat: 10, duration: 50 });
    this.time.delayedCall(800, () => {
      beep(90, 0.5, { type: 'sawtooth', vol: 0.06 });
      this.cameras.main.shake(400, 0.02);
      this.tweens.add({ targets: old, alpha: 0, scale: 2, angle: 15, duration: 700 });
    });
    this.time.delayedCall(1700, () => {
      const year = text(this, W / 2, H / 2 - 20, '2027', { origin: 0.5, size: 32, color: C.accent }).setAlpha(0).setScale(0.3);
      this.tweens.add({ targets: year, alpha: 1, scale: 1, duration: 900, ease: 'Back.out' });
      [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.25, { type: 'triangle', at: i * 0.15 }));
      this.cameras.main.flash(500, 0, 255, 54);
    });
    this.time.delayedCall(3200, () => this.credits());
  }

  credits() {
    const step = (W - 40) / (CAST.length - 1); // whole team fits the screen width
    CAST.forEach((id, i) => {
      const fig = drawFigure(this, -20 - i * 30, H - 30, id, { scale: 1.2 });
      this.tweens.add({ targets: fig, x: 12 + i * step, duration: 1500 + i * 80, ease: 'Sine.out' });
    });
    const names = CAST.map((id) => CHARACTERS[id].name).join(' · ');
    this.add.rectangle(W / 2, H / 2 + 42, W - 16, 62, 0x04091b, 0.76);
    text(this, W / 2, H / 2 + 20, 'Команда Attractor', { origin: 0.5, color: C.white });
    text(this, W / 2, H / 2 + 36, names, { origin: [0.5, 0], wrap: W - 40, align: 'center', color: C.white });
    this.time.delayedCall(2500, () => {
      const tbc = text(this, W - 12, 12, 'To be continued...', { origin: [1, 0], color: C.yellow }).setAlpha(0);
      this.tweens.add({ targets: tbc, alpha: 1, duration: 800 });
      hint(this, 12, 12, [['confirm', 'в меню']]);
      this.ready = true;
    });
    this.time.addEvent({
      delay: 300, loop: true,
      callback: () => {
        const p = this.add.rectangle(Phaser.Math.Between(0, W), -4, 3, 3, Phaser.Utils.Array.GetRandom([C.accent, C.yellow, C.blue, 0xff7ab8]));
        this.tweens.add({ targets: p, y: H + 4, angle: 360, duration: 3000, onComplete: () => p.destroy() });
      },
    });
  }

  update() {
    if (this.ready && input.justPressed('confirm')) { reset(); this.scene.start('Title'); }
  }
}
