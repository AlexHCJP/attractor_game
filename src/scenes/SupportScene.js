import { LevelScene } from './LevelScene.js';
import { createShift, tick, solve, result, LOSE_AT } from '../core/support.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { drawBackdrop } from '../ui/art.js';
import { CLASSROOM_POSE, CLASSROOM_STUDENT, TEACHERS } from '../data/npcs.js';
import { drawFigure } from '../ui/figure.js';
import { Dialog } from '../ui/dialog.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const ROOM_W = 232;
const ROOM_H = 106;
const TOP = 26;

const roomXY = (r) => [8 + (r % 2) * (ROOM_W + 8), TOP + Math.floor(r / 2) * (ROOM_H + 8)];

/** Level 9: watch four classrooms; one press fixes a raised hand or a dead stream. */
export class SupportScene extends LevelScene {
  constructor() { super('Support'); }

  async create() {
    this.cameras.main.setBackgroundColor(0x11131a);
    const backdrop = drawBackdrop(this, 'support');
    text(this, 8, 8, 'Саппорт', { color: C.accent });
    this.hud = text(this, W - 8, 8, '', { origin: [1, 0] });
    hint(this, 8, H - 14, [['up', 'выбрать аудиторию'], ['confirm', 'помочь']]);
    this.rooms = [0, 1, 2, 3].map((r) => this.drawRoom(r, backdrop ? 0.80 : 1));
    this.cursor = this.add.rectangle(0, 0, ROOM_W, ROOM_H).setOrigin(0).setStrokeStyle(3, C.accent).setDepth(20);
    this.room = 0;
    this.views = new Map();
    this.state = createShift({ rooms: 4, duration: 90, life: 6 });
    this.placeCursor();
    await new Dialog(this).lines([
      [null, 'Смена саппорта. Четыре аудитории, все онлайн.'],
      [null, 'Студент поднял руку или у преподавателя пропала трансляция — выбери аудиторию и жми. Пропустишь 5 — смена провалена.'],
    ]);
    this.running = true;
  }

  drawRoom(r, opacity) {
    const [x, y] = roomXY(r);
    this.add.rectangle(x, y, ROOM_W, ROOM_H, 0x232838, opacity).setOrigin(0).setStrokeStyle(1, C.line);
    text(this, x + 4, y + 4, `Ауд. ${r + 1}`, { color: C.gray });
    const screen = this.add.rectangle(x + 14, y + 22, 50, 30, 0x2f6fb0).setOrigin(0);
    const live = text(this, x + 39, y + 37, 'LIVE', { origin: 0.5, color: 0xffffff });
    drawFigure(this, x + 39, y + 96, TEACHERS[r % TEACHERS.length]);
    const students = Array.from({ length: 6 }, (_, i) => {
      const sx = x + 92 + (i % 3) * 46;
      const sy = y + 56 + Math.floor(i / 3) * 44;
      const fig = drawFigure(this, sx, sy, CLASSROOM_STUDENT, { scale: 0.88 });
      this.add.rectangle(sx - 12, sy - 7, 24, 5, 0xa58359).setOrigin(0);
      this.add.rectangle(sx - 10, sy - 2, 20, 5, 0x654b37).setOrigin(0);
      for (const x of [sx - 9, sx + 7]) {
        this.add.rectangle(x, sy + 3, 2, 3, 0x49382d).setOrigin(0);
      }
      return { x: sx, y: sy, fig, raised: 0 };
    });
    return { x, y, screen, live, students };
  }

  placeCursor() { const [x, y] = roomXY(this.room); this.cursor.setPosition(x, y); }

  update(_, dtMs) {
    if (!this.running || this.finished) return;
    if (input.justPressed('left') || input.justPressed('right')) this.room ^= 1;
    if (input.justPressed('up') || input.justPressed('down')) this.room ^= 2;
    this.placeCursor();
    if (input.justPressed('confirm')) {
      const p = this.state.problems.find((x) => x.room === this.room && !x.solved && !x.burned);
      if (p) { this.state = solve(this.state, p.id); beep(880, 0.08, { type: 'triangle' }); }
      else beep(200, 0.05);
    }
    this.state = tick(this.state, Math.min(dtMs, 50) / 1000);
    this.draw();
    const r = result(this.state);
    if (r !== 'running') this.end(r);
  }

  draw() {
    const s = this.state;
    for (const p of s.problems) {
      let v = this.views.get(p.id);
      const active = !p.solved && !p.burned;
      if (!v && active) v = this.spawnView(p);
      if (!v) continue;
      if (active) {
        const left = 1 - (s.time - p.born) / s.life;
        v.ring.clear().lineStyle(3, left > 0.35 ? C.yellow : C.red).beginPath()
          .arc(v.x, v.y, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left).strokePath();
      } else if (!v.gone) {
        v.gone = true;
        v.ring.destroy(); v.mark.destroy();
        if (v.student && --v.student.raised === 0) v.student.fig.pose?.(CLASSROOM_POSE.idle);
        const otherStream = s.problems.some((q) => q !== p && q.room === p.room && q.kind === 'stream' && !q.solved && !q.burned);
        if (p.kind === 'stream' && !otherStream) { v.room.screen.setFillStyle(0x2f6fb0); v.room.live.setText('LIVE'); }
        if (p.burned) {
          beep(130, 0.2, { type: 'sawtooth' });
          const x = text(this, v.x, v.y, 'X', { origin: 0.5, size: 16, color: C.red, depth: 15 });
          this.tweens.add({ targets: x, alpha: 0, duration: 800, onComplete: () => x.destroy() });
        } else {
          const ok = text(this, v.x, v.y, '+1', { origin: 0.5, color: C.accent, depth: 15 });
          this.tweens.add({ targets: ok, y: v.y - 14, alpha: 0, duration: 600, onComplete: () => ok.destroy() });
        }
      }
    }
    const burned = s.problems.filter((p) => p.burned).length;
    this.hud.setText(`${Math.max(0, Math.ceil(s.duration - s.time))} с   Помог: ${s.solved}   Пропущено: ${burned}/${LOSE_AT}`);
  }

  spawnView(p) {
    const room = this.rooms[p.room];
    let x, y, mark, student;
    if (p.kind === 'stream') {
      x = room.x + 39; y = room.y + 37;
      room.screen.setFillStyle(0x000000);
      room.live.setText('');
      mark = text(this, x, y, 'НЕТ\nСИГНАЛА', { origin: 0.5, color: C.red, align: 'center', depth: 14 });
    } else {
      student = room.students[p.id % room.students.length];
      student.raised++;
      student.fig.pose?.(CLASSROOM_POSE.hand);
      x = student.x; y = student.y - 46;
      mark = text(this, x, y + 14, '!', { origin: 0.5, size: 16, color: C.yellow, depth: 14 });
    }
    beep(p.kind === 'stream' ? 300 : 600, 0.06);
    const v = { x, y, mark, ring: this.add.graphics().setDepth(14), room, student, gone: false };
    this.views.set(p.id, v);
    return v;
  }

  async end(r) {
    this.running = false;
    if (r === 'lost') { this.fail(); return; }
    await new Dialog(this).lines([[null, `Смена закрыта! Помог студентам и преподавателям: ${this.state.solved}.`]]);
    this.complete();
  }
}
