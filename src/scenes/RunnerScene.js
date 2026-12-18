import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { FINISH, RUNNER_OBSTACLES, hitsObstacle, jumpHeight, nextObstacle, runnerClock, speedAt } from '../core/runner.js';
import { RUNNER_HERO } from '../data/levels.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { scrollBackdrop } from '../ui/art.js';
import { drawFigure, footShadow } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const GROUND = 228;
const PX = 70;
const PLAYER_SCALE = 1.5;
const RUN_HEIGHT = 45;
const DUCK_HEIGHT = 33;
const PLAYER_MOTION = 'runner_' + RUNNER_HERO;
const DUCK_FRAME = 2;
const PIGEON_FLAP = 'runner-pigeon-flap';

/** Level 1: Sultan runs to work. Jump over cars and buses, duck under low-flying pigeons. */
export class RunnerScene extends LevelScene {
  constructor() { super('Runner'); }

  async create() {
    this.cameras.main.setBackgroundColor(0x8ec9ff);
    this.skyline = scrollBackdrop(this, 'runner', W, H);
    if (!this.skyline) {
      this.add.rectangle(0, 0, W, 90, 0x6fb6ff).setOrigin(0);
    }
    this.layers = this.skyline ? [] : [
      this.mountains(0x7a8fb8, 0xffffff, 150, 70, 0.15),
      this.mountains(0x4c6a8a, 0xe8f0ff, 175, 55, 0.3),
      this.buildings(),
    ];
    this.add.rectangle(0, GROUND, W, H - GROUND, 0x3a3a44).setOrigin(0);
    this.add.rectangle(0, GROUND, W, 3, 0x9a9aa8).setOrigin(0);
    this.dashes = Array.from({ length: 9 }, (_, i) => this.add.rectangle(i * 60, GROUND + 20, 30, 3, 0xffffff).setOrigin(0));

    this.shadow = footShadow(this, PX, GROUND + 1, 21);
    this.player = drawFigure(this, PX, GROUND, RUNNER_HERO, { scale: PLAYER_SCALE });
    [this.playerSprite] = this.player.list;
    this.jumpTime = null;
    this.distance = 0;
    this.nextAt = 300;
    this.obstacles = [];
    this.running = false;
    this.school = null;
    if (!this.anims.exists(PIGEON_FLAP)) {
      this.anims.create({
        key: PIGEON_FLAP,
        frames: this.anims.generateFrameNumbers('runner_pigeon', { start: 0, end: 1 }),
        frameRate: 8,
        repeat: -1,
      });
    }

    this.bar = this.add.rectangle(120, 12, 0, 6, C.accent).setOrigin(0).setDepth(20);
    this.add.rectangle(120, 12, 240, 6, 0x000000, 0.4).setOrigin(0).setStrokeStyle(1, 0xffffff);
    text(this, 8, 10, 'Опоздание', { color: 0x101018 });
    this.clock = text(this, W - 8, 10, runnerClock(0), { origin: [1, 0], color: 0x101018 });
    hint(this, 8, H - 14, [['up', 'прыжок'], ['down', 'пригнуться']], { color: 0xffffff });

    await new Dialog(this).lines([[RUNNER_HERO, '12:40! Работа начинается в 13:00. Машины перепрыгиваю, под голубями пригибаюсь. Бегу!']]);
    this.spawn('pigeon');
    this.running = true;
  }

  mountains(color, snow, base, height, speed) {
    const g = this.add.graphics();
    const draw = (ox) => {
      for (let x = -40; x < W + 80; x += 70) {
        const h = height * (0.6 + ((x * 37) % 40) / 100);
        g.fillStyle(color).fillTriangle(ox + x, base, ox + x + 50, base - h, ox + x + 100, base);
        g.fillStyle(snow).fillTriangle(ox + x + 38, base - h * 0.76, ox + x + 50, base - h, ox + x + 62, base - h * 0.76);
      }
    };
    draw(0); draw(W);
    g.fillStyle(color).fillRect(0, base, W * 2, GROUND - base);
    return { g, speed };
  }

  buildings() {
    const g = this.add.graphics();
    for (let ox = 0; ox < W * 2; ox += W) {
      for (let x = 0; x < W; x += 34) {
        const h = 24 + ((x * 13) % 30);
        g.fillStyle(0x2e3f55).fillRect(ox + x, GROUND - h, 30, h);
        for (let wy = GROUND - h + 4; wy < GROUND - 6; wy += 8) g.fillStyle(0xffe08a).fillRect(ox + x + 5, wy, 4, 3).fillRect(ox + x + 18, wy, 4, 3);
      }
    }
    return { g, speed: 0.6 };
  }

  spawn(kind) {
    const r = (x, y, w, h, c) => this.add.rectangle(x, y, w, h, c).setOrigin(0);
    const { w, h, lift } = RUNNER_OBSTACLES[kind];
    let parts;
    if (kind === 'car') {
      const color = Phaser.Utils.Array.GetRandom([0xd94a4a, 0xffffff, 0x3fa9ff, 0x333333]);
      parts = [r(0, 4, w, 9, color), r(7, 0, 18, 6, color), r(9, 1, 6, 4, 0xbfe6ff), r(17, 1, 6, 4, 0xbfe6ff), r(4, 12, 6, 5, 0x111111), r(24, 12, 6, 5, 0x111111)];
    } else if (kind === 'bus') {
      parts = [r(0, 0, w, 26, 0xffc928), r(0, 18, w, 3, 0x2a7a3a), ...[3, 15, 27, 39].map((x) => r(x, 4, 9, 8, 0xbfe6ff)), r(49, 4, 7, 14, 0xbfe6ff), r(6, 25, 9, 5, 0x111111), r(42, 25, 9, 5, 0x111111)];
    } else {
      const pigeon = this.add.sprite(w / 2, h, 'runner_pigeon', 0)
        .setOrigin(0.5, 1).setDisplaySize(w, h).play(PIGEON_FLAP);
      parts = [pigeon, text(this, w / 2, -8, input.label('down'), { origin: 0.5, color: C.yellow })];
    }
    const box = this.add.container(W + 10, GROUND - h - lift, parts);
    this.obstacles.push({ box, kind });
  }

  update(_, dtMs) {
    if (!this.running || this.finished) return;
    const dt = Math.min(dtMs, 50) / 1000;
    const speed = speedAt(this.distance);
    this.distance += speed * dt;

    // Parallax and road.
    if (this.skyline) this.skyline.tilePositionX += speed * 0.3 * dt;
    for (const layer of this.layers) {
      layer.g.x -= speed * layer.speed * dt;
      if (layer.g.x <= -W) layer.g.x += W;
    }
    this.dashes.forEach((d) => { d.x -= speed * dt; if (d.x < -30) d.x += 540; });

    // Evaluate the same jump arc regardless of how often frames are drawn.
    if (this.jumpTime === null && (input.justPressed('up') || input.justPressed('confirm'))) {
      this.jumpTime = 0;
      beep(700, 0.06, { type: 'triangle' });
    }
    let lift = 0;
    if (this.jumpTime !== null) {
      this.jumpTime += dt;
      lift = jumpHeight(this.jumpTime);
      if (lift === 0) this.jumpTime = null;
    }
    const ducking = this.jumpTime === null && input.isDown('down');
    const playerHeight = ducking ? DUCK_HEIGHT : RUN_HEIGHT;
    const frame = ducking ? DUCK_FRAME : lift > 0 ? 0 : Math.floor(this.distance / 27) % 2;
    if (this.playerSprite.texture.key !== PLAYER_MOTION || this.playerSprite.frame.name !== frame) {
      this.playerSprite.setTexture(PLAYER_MOTION, frame);
    }
    this.player.setY(GROUND - lift - 24 * PLAYER_SCALE);
    this.shadow.setAlpha(0.42 - lift / 320);

    // Obstacles.
    if (this.distance < FINISH - 400 && this.distance >= this.nextAt) {
      const o = nextObstacle(this.distance);
      this.spawn(o.kind);
      this.nextAt = this.distance + o.gap;
    }
    for (const o of this.obstacles) {
      o.box.x -= speed * dt;
      if (hitsObstacle(o.kind, o.box.x, PX, lift, playerHeight)) {
        this.crash();
        return;
      }
    }
    this.obstacles = this.obstacles.filter((o) => (o.box.x > -80 ? true : (o.box.destroy(), false)));

    // Progress from 12:40 to the last minute before the shift.
    const p = Math.min(1, this.distance / FINISH);
    this.bar.width = 240 * p;
    this.clock.setText(runnerClock(this.distance));

    if (this.distance >= FINISH - 300 && !this.school) {
      this.school = this.add.container(W + 10, GROUND - 80, [
        this.add.rectangle(0, 0, 110, 80, 0xe8e8f0).setOrigin(0),
        this.add.rectangle(42, 46, 26, 34, 0x3a3a5c).setOrigin(0),
        text(this, 55, 14, 'ATTRACTOR', { origin: [0.5, 0], color: 0x00a030 }),
      ]);
    }
    if (this.school) {
      this.school.x -= speed * dt;
      if (this.school.x < PX + 10) this.arrive();
    }
  }

  async crash() {
    this.running = false;
    beep(110, 0.3, { type: 'sawtooth' });
    this.cameras.main.shake(250, 0.01);
    text(this, W / 2, 100, 'Опоздал!', { origin: 0.5, size: 16, color: C.red, depth: 30 });
    this.time.delayedCall(900, () => this.fail());
  }

  async arrive() {
    this.running = false;
    beep(880, 0.1); beep(1320, 0.15, { at: 0.1 });
    await new Dialog(this).lines([[RUNNER_HERO, '12:59. Успел к началу работы!']]);
    this.complete();
  }
}
