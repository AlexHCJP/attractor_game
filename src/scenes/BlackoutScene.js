import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { makeCode, checkCode, solved } from '../core/blackout.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { drawBackdrop } from '../ui/art.js';
import { drawFigure, footShadow } from '../ui/figure.js';
import { W, H, C } from '../ui/theme.js';

const LIMIT = 120;
const R = 44;
// The panel follows the cabinet painted on the left wall of the office.
const METER = { x: 14, y: 73, w: 32, h: 42 };
const NOTE_SPOTS = [[66, 91], [142, 115], [225, 104], [325, 117], [387, 89], [446, 104], [165, 206], [356, 228]];
const TEAM_SPOTS = [
  ['oleg', 116, 185, 1.18],
  ['ivan', 314, 177, 1.14],
  ['dasha', 218, 212, 1.35],
  ['sultan', 397, 213, 1.34],
];

/** Level 4: lights out. Find the hints with a torch, dial the code on the meter. */
export class BlackoutScene extends LevelScene {
  constructor() { super('Blackout'); }

  async create() {
    this.code = makeCode();
    this.guess = [0, 0, 0, 0];
    this.slot = 0;
    this.history = [];
    this.mode = 'intro';
    this.timeLeft = LIMIT;

    // The room, drawn lit; darkness goes over it.
    this.cameras.main.setBackgroundColor(0x2b2f3a);
    if (!drawBackdrop(this, 'blackout')) {
      this.add.rectangle(0, 154, W, 116, 0x3b3340).setOrigin(0);
      this.add.rectangle(METER.x, METER.y, METER.w, METER.h, 0x626e88).setOrigin(0).setStrokeStyle(1, 0x9aabc2);
    }
    for (const [id, x, y, scale] of TEAM_SPOTS) {
      footShadow(this, x, y + 1, Math.round(scale * 16));
      drawFigure(this, x, y, id, { scale });
    }
    this.add.circle(METER.x + 22, METER.y + 22, 1.5, C.yellow);
    const spots = Phaser.Utils.Array.Shuffle([...NOTE_SPOTS]).slice(0, 4);
    spots.forEach(([x, y], i) => {
      const paper = this.add.rectangle(0, 0, 28, 14, 0xfff3b0).setStrokeStyle(1, 0x957348);
      const tape = this.add.rectangle(0, -6, 9, 3, 0xd8b783);
      const clue = text(this, 0, 1, `${i + 1}: ${this.code[i]}`, { origin: 0.5, size: 6, color: 0x332200 });
      this.add.container(x, y, [paper, tape, clue]).setAngle(Phaser.Math.Between(-6, 6));
    });

    if (!this.textures.exists('blackout_torch')) {
      const mask = this.make.graphics({ x: 0, y: 0, add: false });
      mask.fillStyle(0xffffff).fillCircle(R, R, R).generateTexture('blackout_torch', R * 2, R * 2);
      mask.destroy();
    }
    this.dark = this.add.renderTexture(0, 0, W, H).setOrigin(0).setDepth(10);
    this.torch = { x: W / 2, y: 158 };
    this.timer = text(this, W - 8, 8, '', { origin: [1, 0], depth: 20 });
    text(this, 8, 8, 'Отключение света', { color: C.accent, depth: 20 });
    this.help = hint(this, 8, H - 14, [['confirm', 'щиток (подойди фонариком)']], { depth: 20 });
    this.drawDark();

    await new Dialog(this).lines([
      ['dasha', 'Ой! Свет погас. И интернет!'],
      ['ivan', 'На щитке кодовый замок. Где-то тут были записки с цифрами...'],
      [null, 'Ищи записки фонариком и набери код на щитке. 2 минуты!'],
    ]);
    this.mode = 'torch';
  }

  drawDark() {
    this.dark.clear();
    this.dark.fill(0x000000, 0.96);
    this.dark.erase('blackout_torch', this.torch.x - R, this.torch.y - R);
  }

  nearMeter() {
    const { x, y } = this.torch;
    return x > METER.x - 20 && x < METER.x + METER.w + 20 && y > METER.y - 20 && y < METER.y + METER.h + 20;
  }

  update(_, dtMs) {
    if (this.finished || this.mode === 'intro' || this.mode === 'done') return;
    const dt = dtMs / 1000;
    this.timeLeft -= dt;
    this.timer.setText(`${Math.max(0, Math.ceil(this.timeLeft))} с`);
    if (this.timeLeft <= 0) { this.mode = 'done'; this.fail(); return; }

    if (this.mode === 'torch') {
      const v = 150 * dt;
      if (input.isDown('left')) this.torch.x -= v;
      if (input.isDown('right')) this.torch.x += v;
      if (input.isDown('up')) this.torch.y -= v;
      if (input.isDown('down')) this.torch.y += v;
      this.torch.x = Phaser.Math.Clamp(this.torch.x, 0, W);
      this.torch.y = Phaser.Math.Clamp(this.torch.y, 0, H);
      this.drawDark();
      if (input.justPressed('confirm') && this.nearMeter()) this.openPanel();
      return;
    }
    // Panel.
    if (input.justPressed('left')) this.slot = (this.slot + 3) % 4;
    if (input.justPressed('right')) this.slot = (this.slot + 1) % 4;
    if (input.justPressed('up')) this.guess[this.slot] = (this.guess[this.slot] + 1) % 10;
    if (input.justPressed('down')) this.guess[this.slot] = (this.guess[this.slot] + 9) % 10;
    if (input.justPressed('cancel')) { input.consume(); this.closePanel(); return; }
    if (input.justPressed('confirm')) { this.check(); return; }
    this.renderPanel();
  }

  openPanel() {
    this.mode = 'panel';
    input.consume();
    beep(440, 0.05);
    const d = 30;
    this.panel = [
      this.add.rectangle(W / 2, H / 2, 286, 128, 0x1a1a22).setStrokeStyle(2, 0x9999aa),
      text(this, W / 2, H / 2 - 53, 'Код щитка', { origin: [0.5, 0], color: C.accent }),
      text(this, W / 2, H / 2 + 54, `${input.label('up')}${input.label('down')} цифра  ${input.label('confirm')} проверить  ${input.label('cancel')} назад`, { origin: [0.5, 1], size: 7, color: C.gray }),
    ];
    this.digits = [0, 1, 2, 3].map((i) => text(this, W / 2 - 1.5 * d + i * d, H / 2 - 24, '0', { origin: 0.5, size: 16 }));
    this.slotMark = this.add.rectangle(0, H / 2 - 24, 22, 26).setStrokeStyle(2, C.accent);
    this.result = text(this, W / 2, H / 2 + 2, '', { origin: [0.5, 0], align: 'center' });
    this.hist = text(this, W / 2, H / 2 + 14, '', { origin: [0.5, 0], color: C.gray, align: 'center' });
    [...this.panel, ...this.digits, this.slotMark, this.result, this.hist].forEach((o) => o.setDepth(30));
    this.renderPanel();
  }

  renderPanel() {
    this.digits.forEach((t, i) => t.setText(String(this.guess[i])));
    this.slotMark.setX(this.digits[this.slot].x);
    this.hist.setText(this.history.slice(-3).join('\n'));
  }

  closePanel() {
    input.consume();
    [...this.panel, ...this.digits, this.slotMark, this.result, this.hist].forEach((o) => o.destroy());
    this.mode = 'torch';
  }

  async check() {
    input.consume();
    if (solved(this.code, this.guess)) {
      this.mode = 'done';
      beep(660, 0.1); beep(990, 0.2, { at: 0.1 });
      this.closePanel();
      this.mode = 'done';
      this.dark.destroy();
      this.cameras.main.flash(400, 255, 255, 220);
      await new Dialog(this).lines([['oleg', 'Да будет свет! И интернет. Продолжаем занятие.']]);
      this.complete();
      return;
    }
    beep(160, 0.15, { type: 'sawtooth' });
    const { exact, near } = checkCode(this.code, this.guess);
    this.result.setText(`На месте: ${exact}   Не на месте: ${near}`);
    this.history.push(`${this.guess.join('')} → ${exact}/${near}`);
    this.renderPanel();
  }
}
