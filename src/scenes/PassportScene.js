import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { RULES, makeVisitor, judge } from '../core/passport.js';
import { LINES, NAMES } from '../data/passport.js';
import { APPLICANTS } from '../data/npcs.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { drawBackdrop } from '../ui/art.js';
import { drawFigure } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const VISITORS = 8;
const MAX_ERRORS = 3;
const APPLICANT_LOOKS = [[1, 3], [0, 2, 4]];

/** Level 7: the admissions desk. Check the papers, stamp yes or no. */
export class PassportScene extends LevelScene {
  constructor() { super('Passport'); }

  async create() {
    this.cameras.main.setBackgroundColor(0x24303a);
    const backdrop = drawBackdrop(this, 'passport');
    this.counterFeet = backdrop ? 206 : 150;
    if (backdrop) {
      drawBackdrop(this, 'passport').setCrop(0, 176, 170, 78).setDepth(2);
    } else {
      this.add.rectangle(0, 0, 170, 170, 0x3a4a5a).setOrigin(0);
      this.add.rectangle(0, 150, 170, 26, 0x6a5040).setOrigin(0);
      this.add.rectangle(170, 0, 4, 176, 0x111111).setOrigin(0);
    }
    text(this, 8, 8, 'Приёмная комиссия', { color: C.accent });

    this.add.rectangle(296, 8, 178, 70, 0xf2ecd8).setOrigin(0);
    text(this, 302, 13, 'Правила дня:', { color: 0x332200 });
    RULES.forEach((r, i) => text(this, 302, 27 + i * 12, `• ${r.text}`, { color: 0x332200, wrap: 170 }));

    this.stats = text(this, 8, 204, '', { depth: 3 });
    this.add.rectangle(0, H - 18, W, 18, 0x11131d, 0.76).setOrigin(0);
    hint(this, 8, H - 14, [['left', 'отказать'], ['right', 'принять']]);
    this.n = 0;
    this.errors = 0;
    this.busy = true;
    await new Dialog(this).lines([
      [null, 'Отдел продаж. Очередь абитуриентов до самого лифта.'],
      [null, 'Сверь документы с правилами дня. Ошибёшься 3 раза — уволят... шутка. Почти.'],
    ]);
    this.next();
  }

  next() {
    this.stats.setText(`Абитуриент ${this.n + 1}/${VISITORS}   Ошибки: ${this.errors}/${MAX_ERRORS}`);
    const v = makeVisitor();
    this.visitor = v;
    const nameIndex = NAMES.indexOf(v.name);
    const options = APPLICANT_LOOKS[nameIndex % 2];
    const look = options[Math.floor(nameIndex / 2) % options.length];
    const who = { ...APPLICANTS[look], name: v.name };
    this.fig = drawFigure(this, -30, this.counterFeet, who, { scale: 2.5 });
    this.tweens.add({ targets: this.fig, x: 85 - 20, duration: 500 });
    this.say = text(this, 8, 40, Phaser.Utils.Array.GetRandom(LINES[v.broken ?? 'valid']), { wrap: 156, color: 0xffffff });
    // Course last: a long fake one wraps onto its own extra line.
    this.card = this.add.container(186, 84, [
      this.add.rectangle(0, 0, 200, 112, 0xe8f0ff).setOrigin(0).setStrokeStyle(2, 0x5a6a8a),
      text(this, 6, 6, 'ЗАЯВЛЕНИЕ', { color: 0x223355 }),
      text(this, 6, 22, `Имя: ${v.name}`, { color: 0x111111 }),
      text(this, 6, 36, `Возраст: ${v.age}`, { color: 0x111111 }),
      text(this, 6, 50, `Договор: ${v.contractSigned ? 'да' : 'нет'}`, { color: 0x111111 }),
      text(this, 6, 64, `Оплата: ${v.paid ? 'да' : 'нет'}`, { color: 0x111111 }),
      text(this, 6, 78, `Курс: ${v.course}`, { color: 0x111111, wrap: 188 }),
    ]);
    this.busy = false;
  }

  update() {
    if (this.busy || this.finished) return;
    if (input.justPressed('left')) this.stamp('deny');
    else if (input.justPressed('right')) this.stamp('approve');
  }

  stamp(kind) {
    this.busy = true;
    const right = judge(this.visitor, kind);
    if (!right) this.errors++;
    const label = kind === 'approve' ? 'ПРИНЯТ' : 'ОТКАЗ';
    const color = kind === 'approve' ? 0x1f9e3a : 0xc0392b;
    const s = text(this, 130, 40, label, { origin: 0.5, size: 16, color }).setAngle(-12).setScale(2).setAlpha(0);
    this.card.add(s);
    this.tweens.add({ targets: s, scale: 1, alpha: 1, duration: 120 });
    beep(right ? 880 : 140, 0.12, { type: right ? 'triangle' : 'sawtooth' });
    if (!right) this.cameras.main.shake(150, 0.006);
    const verdict = text(this, 400, 208, right ? 'Верно' : 'Ошибка!', { origin: 0.5, color: right ? C.accent : C.red });
    this.time.delayedCall(900, () => {
      verdict.destroy();
      this.say.destroy();
      this.tweens.add({
        targets: this.fig, x: kind === 'approve' ? 200 : -60, alpha: 0, duration: 400,
        onComplete: () => { this.fig.destroy(); this.card.destroy(); this.after(); },
      });
    });
  }

  async after() {
    this.n++;
    if (this.errors >= MAX_ERRORS) { this.fail(); return; }
    if (this.n >= VISITORS) {
      await new Dialog(this).lines([[null, `Очередь разобрана! Ошибок: ${this.errors}. План продаж выполнен.`]]);
      this.complete();
      return;
    }
    this.next();
  }
}
