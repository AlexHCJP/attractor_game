import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { ALLEY, ALLEY_WALKER, FAREWELL_ARROW, FAREWELL_LINES } from '../data/alley.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { bodyHeight, scrollBackdrop } from '../ui/art.js';
import { drawFigure } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const GROUND = 200;
const FIRST_STATUE_X = 146;
const STATUE_STEP = 138;
const STATUE_FEET = 142;
const WALKER_SCALE = 1.5;
const KICK = 'alley_dinara_kick';

/** Level 10: a walk past the statues of the sales and support teams. */
export class AlleyScene extends LevelScene {
  constructor() { super('Alley'); }

  async create() {
    const lastStatueX = FIRST_STATUE_X + (ALLEY.length - 1) * STATUE_STEP;
    const length = lastStatueX + 302;
    this.walking = false;
    this.agabi = null;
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
    ALLEY.forEach(({ id, name, team, note }, i) => {
      const x = FIRST_STATUE_X + i * STATUE_STEP;
      this.add.rectangle(x, GROUND - 54, 74, 8, 0x88818f).setStrokeStyle(1, 0xb0a6ad);
      this.add.rectangle(x, GROUND - 30, 60, 40, 0x544d62).setStrokeStyle(1, 0x393346);
      this.add.rectangle(x, GROUND - 9, 76, 6, 0x6d6478);
      this.add.rectangle(x, GROUND - 29, 70, 28, 0x30283c).setStrokeStyle(1, 0xa78956);
      const key = 'statue_' + id;
      if (id === 'agabi') this.agabiX = x;
      if (this.textures.exists(key)) {
        const statue = this.add.image(x, STATUE_FEET, key, 0).setOrigin(0.5, 1);
        if (id === 'agabi') this.agabi = statue;
      }
      const caption = note ?? team;
      text(this, x, GROUND - (caption ? 37 : 30), name, { origin: 0.5, color: 0xffd98a });
      if (caption) {
        text(this, x, GROUND - 23, caption, { origin: 0.5, align: 'center', wrap: 68, color: 0xd8c8c8, size: note ? 6 : 7 });
      }
    });
    this.farewellBoard(lastStatueX + 174, GROUND - 77);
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
    this.walker = drawFigure(this, 60, GROUND, ALLEY_WALKER, { scale: WALKER_SCALE }).setDepth(2);
    [this.walkerSprite] = this.walker.list;
    this.cameras.main.startFollow(this.walker, true, 0.1, 0.1, -60, 0);
    text(this, 8, 8, 'Аллея героев', { color: 0xffd98a }).setScrollFactor(0);
    hint(this, 8, H - 14, [['right', 'идти']]).setScrollFactor(0);
    await new Dialog(this).lines([[null, 'Аллея героев. Здесь команда продаж и саппорта.']]);
    this.walking = true;
  }

  farewellBoard(x, y) {
    for (const offset of [-62, 62]) {
      this.add.rectangle(x + offset, y + 57, 5, 20, 0x666275).setOrigin(0.5, 0);
    }
    this.add.rectangle(x, y, 166, 120, 0xaca9b5).setStrokeStyle(2, 0x4c465a);
    this.add.rectangle(x, y, 156, 110, 0xe9e4dc);
    this.add.rectangle(x, y + 57, 152, 4, 0x98939e);
    this.add.rectangle(x - 38, y + 54, 12, 3, 0xb03b3e);
    const ink = 0xac323d;
    FAREWELL_LINES.forEach((line, index) => {
      text(this, x - 69, y - 31 + index * 14, line, { color: ink, size: index === 0 ? 12 : 10 });
    });
    text(this, x + 36, y - 34, FAREWELL_ARROW, { origin: 0.5, color: ink, size: 7 }).setAngle(-27);
    const doodles = this.add.graphics().lineStyle(1, ink);
    doodles.lineBetween(x - 64, y - 42, x - 48, y - 52);
    doodles.lineBetween(x - 48, y - 52, x - 34, y - 44);
    doodles.lineBetween(x - 34, y - 44, x - 24, y - 49);
    doodles.lineBetween(x - 24, y - 49, x - 13, y - 43);
    doodles.lineBetween(x + 6, y - 27, x - 5, y - 19);
    doodles.lineBetween(x - 5, y - 19, x - 3, y - 24);
    doodles.lineBetween(x - 5, y - 19, x, y - 19);
    doodles.lineStyle(1, 0x46415b).strokeCircle(x + 47, y + 6, 12);
    doodles.lineBetween(x + 40, y + 3, x + 43, y + 3);
    doodles.lineBetween(x + 50, y + 3, x + 53, y + 3);
    doodles.lineBetween(x + 44, y + 11, x + 48, y + 8);
    doodles.lineBetween(x + 48, y + 8, x + 51, y + 11);
    doodles.fillStyle(0x4286cf).fillRect(x + 52, y + 6, 2, 4);
  }

  update(_, dtMs) {
    if (!this.walking || this.finished) return;
    const direction = Number(input.isDown('right')) - Number(input.isDown('left'));
    if (direction) {
      this.walkerSprite.setFlipX?.(direction < 0);
      const distance = direction * 92 * (Math.min(dtMs, 50) / 1000);
      this.walker.x = Math.max(0, this.walker.x + distance);
    }
    if (this.walker.x >= this.length - 76) this.finishWalk();
  }

  finishWalk() {
    this.walking = false;
    input.consume();
    const stanceX = this.agabiX + 57;
    this.walkerSprite.setFlipX?.(true);
    this.tweens.add({
      targets: this.walker,
      x: stanceX - 8 * WALKER_SCALE,
      duration: 1320,
      ease: 'Sine.inOut',
      onComplete: () => this.kickAgabi(stanceX),
    });
  }

  kickAgabi(x) {
    const pose = this.add.image(x, GROUND + 1, KICK, 0).setOrigin(0.5, 1)
      .setScale(24 * 1.3 * WALKER_SCALE / bodyHeight(KICK)).setDepth(3);
    this.walker.setVisible(false);
    const impactX = this.agabiX + 34;
    beep(115, 0.12, { type: 'triangle' });
    if (this.agabi) this.tweens.add({ targets: this.agabi, x: this.agabiX - 2, duration: 42, yoyo: true, repeat: 2 });
    for (let i = 0; i < 4; i++) {
      const dust = this.add.rectangle(impactX, GROUND - 15, 3, 3, 0xc2b3a8).setDepth(4);
      this.tweens.add({
        targets: dust, x: impactX - i * 4, y: GROUND - 20 - i * 4, alpha: 0,
        duration: 350, onComplete: () => dust.destroy(),
      });
    }
    this.time.delayedCall(450, () => {
      pose.destroy();
      this.walker.setVisible(true);
    });
    this.time.delayedCall(1150, () => this.complete());
  }
}
