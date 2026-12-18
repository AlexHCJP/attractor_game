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
const METER = { x: 30, y: 96, w: 64, h: 78 };
const NOTE_SPOTS = [[170, 60], [380, 54], [260, 190], [420, 170], [150, 150], [330, 110]];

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
    if (!drawBackdrop(this, 'blackout')) this.add.rectangle(0, 200, W, 70, 0x3b3340).setOrigin(0);
    [[120, 160], [220, 160], [320, 160]].forEach(([x, y]) => this.add.rectangle(x, y, 70, 8, 0x8a6a4a).setOrigin(0));
    ['oleg', 'dasha', 'ivan', 'sultan'].forEach((id, i) => {
      const x = 150 + i * 70;
      footShadow(this, x, 201, 14);
      drawFigure(this, x, 200, id);
    });
    this.add.rectangle(METER.x, METER.y, METER.w, METER.h, 0x777788).setOrigin(0).setStrokeStyle(2, 0xcccccc);
    this.add.rectangle(METER.x + 8, METER.y + 18, METER.w - 16, 16, 0x111111).setOrigin(0);
    text(this, METER.x + METER.w / 2, METER.y + 6, 'ЩИТОК', { origin: [0.5, 0], color: 0x111111 });
    text(this, METER.x + METER.w / 2, METER.y + 22, '- - - -', { origin: [0.5, 0], color: C.red });
    const spots = Phaser.Utils.Array.Shuffle([...NOTE_SPOTS]).slice(0, 4);
    spots.forEach(([x, y], i) => {
      this.add.rectangle(x, y, 52, 22, 0xfff3b0).setOrigin(0.5).setAngle(Phaser.Math.Between(-8, 8));
      text(this, x, y, `${i + 1}-я: ${this.code[i]}`, { origin: 0.5, color: 0x332200 });
    });

    this.make.graphics({ x: 0, y: 0 }, false).fillStyle(0xffffff).fillCircle(R, R, R).generateTexture('torch', R * 2, R * 2);
    this.dark = this.add.renderTexture(0, 0, W, H).setOrigin(0).setDepth(10);
    this.torch = { x: W / 2, y: H / 2 };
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
    this.dark.erase('torch', this.torch.x - R, this.torch.y - R);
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
      this.add.rectangle(W / 2, H / 2, 300, 170, 0x1a1a22).setStrokeStyle(2, 0x9999aa),
      text(this, W / 2, H / 2 - 74, 'Код щитка', { origin: [0.5, 0], color: C.accent }),
      text(this, W / 2, H / 2 + 72, `${input.label('up')}${input.label('down')} цифра  ${input.label('confirm')} проверить  ${input.label('cancel')} назад`, { origin: [0.5, 1], color: C.gray }),
    ];
    this.digits = [0, 1, 2, 3].map((i) => text(this, W / 2 - 1.5 * d + i * d, H / 2 - 40, '0', { origin: 0.5, size: 16 }));
    this.slotMark = this.add.rectangle(0, H / 2 - 40, 22, 26).setStrokeStyle(2, C.accent);
    this.result = text(this, W / 2, H / 2 - 14, '', { origin: [0.5, 0], align: 'center' });
    this.hist = text(this, W / 2, H / 2 + 8, '', { origin: [0.5, 0], color: C.gray, align: 'center' });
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
