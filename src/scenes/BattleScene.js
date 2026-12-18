import Phaser from 'phaser';
import { LevelScene } from './LevelScene.js';
import { BATTLES } from '../data/battles.js';
import { CHARACTERS } from '../data/characters.js';
import { ITEMS } from '../data/items.js';
import { QUESTIONS } from '../data/questions.js';
import { createBattle, act, enemyTurn, answerQuestion } from '../core/battle.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { drawFigure, footShadow } from '../ui/figure.js';
import { drawEnemy } from '../ui/enemy.js';
import { Dialog } from '../ui/dialog.js';
import { Menu } from '../ui/menu.js';
import { text, hint } from '../ui/text.js';
import { LEVELS } from '../data/levels.js';
import { W, H, C } from '../ui/theme.js';
import { drawBackdrop, POSE } from '../ui/art.js';

const PANEL_Y = 196;
const FEET = 176;
const HERO_SPOTS = [[55, 156], [120, 157], [30, 187], [96, 186]];
const HERO_SCALE = 1.5;
const TARGETED = ['damage', 'stun', 'multi', 'drain'];
const ON_HEROES = ['heal', 'healAll', 'shield'];

/** Every turn-based fight: data from BATTLES[levelData.battle]. */
export class BattleScene extends LevelScene {
  constructor() { super('Battle'); }

  async create() {
    this.def = BATTLES[this.levelData.battle];
    this.state = createBattle(this.def, CHARACTERS, ITEMS);
    // One token per run: a loop left over from a restarted scene sees its own
    // token closed and stops, instead of driving the new fight.
    const run = { over: false };
    this.run = run;
    this.events.once('shutdown', () => { run.over = true; });
    this.cameras.main.setBackgroundColor(this.def.bg);
    const backdrop = LEVELS[this.levelIndex].key;
    drawBackdrop(this, backdrop === 'twoStudents' ? 'twins' : backdrop);
    this.add.rectangle(0, 120, W, PANEL_Y - 120, 0x000000, 0.18).setOrigin(0);
    text(this, 8, 6, LEVELS[this.levelIndex].title, { color: C.accent });

    // Heroes; a guest (Oleg before the hat) stands first and later leaves the team.
    const guest = this.def.guest;
    const offset = guest ? 1 : 0;
    this.heroBoxes = this.state.heroes.map((h, i) => this.hero(h.id, i + offset));
    this.guestBox = guest ? this.hero(guest, 0) : null;

    const n = this.state.enemies.length;
    this.enemyViews = this.state.enemies.map((e, i) => {
      const x = n === 1 ? 370 : 290 + i * (140 / (n - 1));
      const view = drawEnemy(this, x, FEET, e);
      const top = FEET - view.height - 18;
      const name = text(this, x, top, e.name, { origin: [0.5, 0] });
      const bg = this.add.rectangle(x - 30, top + 11, 60, 4, 0x000000).setOrigin(0);
      const bar = this.add.rectangle(x - 30, top + 11, 60, 4, C.red).setOrigin(0);
      [name, bg, bar].forEach((o) => o.setAlpha(0));
      if (guest) view.box.setAlpha(0);   // the Elder appears in the cutscene
      return { ...view, x, top, name, bg, bar, homeX: view.box.x, homeY: view.box.y };
    });

    this.add.rectangle(0, PANEL_Y, W, H - PANEL_Y, C.panel).setOrigin(0).setStrokeStyle(2, C.line);
    this.heroRows = this.state.heroes.map((h, i) => {
      const y = PANEL_Y + 8 + i * 15;
      return {
        arrow: text(this, 6, y, '▶', { color: C.accent }),
        name: text(this, 18, y, h.name),
        bg: this.add.rectangle(110, y + 2, 70, 5, 0x000000).setOrigin(0),
        bar: this.add.rectangle(110, y + 2, 70, 5, C.accent).setOrigin(0),
        hp: text(this, 186, y, ''),
      };
    });
    this.add.rectangle(276, PANEL_Y + 4, 2, H - PANEL_Y - 8, C.line).setOrigin(0);
    hint(this, W - 8, H - 12, [['confirm', 'выбрать'], ['cancel', 'назад']], { origin: [1, 0] });
    this.turnMark = text(this, 0, 0, '▼', { origin: 0.5, color: C.yellow, depth: 25 }).setVisible(false);
    this.markBob = 0;
    this.dialog = new Dialog(this);
    this.refresh();

    await this.entrance(!guest);
    if (run.over) return;
    await this.dialog.lines(this.def.intro);
    if (this.def.cutscene === 'hat') {
      await this.hatScene();
      if (run.over) return;
      await this.dialog.lines(this.def.afterCutscene ?? []);
    }
    if (!run.over) this.loop(run);
  }

  update(time) {
    // The turn arrow bobs over whoever moves now.
    if (this.turnMark?.visible && this.turnMark.home) this.turnMark.setY(this.turnMark.home + Math.round(Math.sin(time / 120) * 2));
  }

  // ——— Animation helpers ———

  tween(cfg) { return new Promise((resolve) => this.tweens.add({ ...cfg, onComplete: resolve })); }
  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }

  hero(id, spot) {
    const [x, y] = HERO_SPOTS[spot];
    const box = drawFigure(this, x, y, id, { scale: HERO_SCALE });
    box.addAt(footShadow(this, 8, 24.5, 14), 0);
    box.home = { x: box.x, y: box.y };
    box.h = 24 * HERO_SCALE;
    box.setX(-40 - spot * 26);   // off screen until the entrance
    return box;
  }

  /** Idle: rises a little and settles, like breathing. Feet stay on the ground. */
  breathe(box, h) {
    box.breath?.stop();
    const sy = box.scaleY;
    box.setY(box.home.y);
    box.breath = this.tweens.add({
      targets: box, scaleY: sy * 1.05, y: box.home.y - h * 0.05,
      duration: Phaser.Math.Between(800, 1100), delay: Phaser.Math.Between(0, 400),
      yoyo: true, repeat: -1, ease: 'Sine.inOut',
    });
  }

  stopBreath(box) {
    if (!box.breath) return;
    box.breath.stop();
    box.breath = null;
    box.setScale(box.scaleX, box.scaleX).setY(box.home.y);
  }

  /** Heroes run in from the left, enemies come in from the right. */
  async entrance(withEnemies) {
    const team = [this.guestBox, ...this.heroBoxes].filter(Boolean);
    const runs = team.map((box, i) => {
      const hop = this.tweens.add({ targets: box, y: box.home.y - 4, yoyo: true, repeat: -1, duration: 110 });
      return this.tween({ targets: box, x: box.home.x, duration: 700, delay: i * 140, ease: 'Quad.out' })
        .then(() => { hop.stop(); box.setY(box.home.y); this.breathe(box, box.h); });
    });
    if (withEnemies) runs.push(this.enemiesEnter());
    for (let i = 0; i < team.length; i++) this.time.delayedCall(i * 140, () => beep(330 + i * 60, 0.04));
    await Promise.all(runs);
  }

  enemiesEnter() {
    return Promise.all(this.enemyViews.map((v, i) => {
      v.box.x = v.homeX + 220;
      return this.tween({ targets: v.box, x: v.homeX, duration: 800, delay: 300 + i * 160, ease: 'Back.out' })
        .then(() => this.showEnemy(v));
    }));
  }

  showEnemy(v) {
    this.tweens.add({ targets: [v.name, v.bg, v.bar], alpha: 1, duration: 250 });
    // The year pulses on its own; everyone else breathes.
    if (v.box.pose || v.box.list.length > 1) { v.box.home = { x: v.homeX, y: v.homeY }; this.breathe(v.box, v.height); }
  }

  /** Oleg spots a hat, runs to it, puts it on and becomes the Eternal Elder. */
  async hatScene() {
    const oleg = this.guestBox;
    const v = this.enemyViews[0];
    const hat = this.add.image(v.x, -20, this.def.enemies[0].hat, 0).setOrigin(0.5, 1).setDepth(5);
    await this.tween({ targets: hat, y: FEET, duration: 600, ease: 'Bounce.out' });
    beep(220, 0.08);
    await this.dialog.say('oleg', 'Шляпа! Моя шляпа!');

    // Run for it.
    this.stopBreath(oleg);
    oleg.home = { x: v.x - 8 * HERO_SCALE - 14, y: FEET - 24 * HERO_SCALE };
    const hop = this.tweens.add({ targets: oleg, scaleY: HERO_SCALE * 0.92, yoyo: true, repeat: -1, duration: 90 });
    await this.tween({ targets: oleg, x: oleg.home.x, y: oleg.home.y, duration: 900, ease: 'Quad.inOut' });
    hop.stop();
    oleg.setScale(HERO_SCALE);

    // Hat on.
    await this.tween({ targets: hat, x: oleg.x + 8 * HERO_SCALE, y: oleg.y - 2, scaleX: 0.72, scaleY: 0.62, duration: 350, ease: 'Quad.out' });
    beep(660, 0.1, { type: 'triangle' }); beep(880, 0.15, { type: 'triangle', at: 0.1 });
    this.cameras.main.flash(300, 108, 140, 255);
    await this.tween({ targets: [oleg, hat], alpha: 0, duration: 250 });
    oleg.destroy(); hat.destroy();
    this.guestBox = null;

    // The Elder stands where Oleg was.
    await this.tween({ targets: v.box, alpha: 1, duration: 300 });
    this.showEnemy(v);

    // The three close ranks.
    await Promise.all(this.heroBoxes.map((box, i) => {
      this.stopBreath(box);
      const [x, y] = HERO_SPOTS[i];
      box.home = { x: x - 8 * HERO_SCALE, y: y - 24 * HERO_SCALE };
      return this.tween({ targets: box, x: box.home.x, y: box.home.y, duration: 500, ease: 'Quad.out' })
        .then(() => this.breathe(box, box.h));
    }));
    this.refresh();
  }

  // ——— Move effects: every hero's attack and skill has its own look (data: fx) ———

  enemyPoint(v) { return { x: v.x, y: FEET - v.height / 2 }; }
  heroPoint(box) { return { x: box.home.x + 12, y: box.home.y + 18 }; }

  /** Plays the move's animation before its numbers land. */
  async performFx(action) {
    const s = this.state;
    const hero = s.heroes[s.turn.index];
    const box = this.heroBoxes[s.turn.index];
    const living = this.enemyViews.filter((v, i) => s.enemies[i].hp > 0);
    const pick = (t) => (s.enemies[t]?.hp > 0 ? this.enemyViews[t] : living[0]);
    if (action.type === 'item') return this.fxAura([box], C.accent);
    const skill = action.type === 'skill';
    const fx = (skill ? hero.skill.fx : hero.attack?.fx) ?? { kind: 'slash', color: 0xffffff };
    const effect = skill ? hero.skill.effect : 'damage';
    if (skill) { beep(520, 0.08, { type: 'triangle' }); beep(780, 0.1, { type: 'triangle', at: 0.08 }); }
    box.pose?.(POSE.windup);
    await this.tween({ targets: box, y: box.home.y - 6, duration: 90, yoyo: true });   // wind-up hop
    await this.wait(120);
    box.pose?.(POSE.attack);
    if (ON_HEROES.includes(effect)) {
      const who = effect === 'heal' ? [box] : this.heroBoxes.filter((b, i) => s.heroes[i].hp > 0);
      return this.fxAura(who, fx.color);
    }
    const targets = effect === 'damageAll' ? living : [pick(action.target)];
    const hits = effect === 'multi' ? hero.skill.hits ?? 1 : 1;
    if (fx.kind === 'aura') return this.fxAura([box], fx.color);
    if (fx.kind === 'rain' || effect === 'damageAll') return this.fxRain(targets, fx);
    for (let k = 0; k < hits; k++) {
      const t = targets[0];
      if (fx.kind === 'slash') await this.fxSlash(box, t, fx);
      else if (fx.kind === 'bolt') await this.fxBolt(t, fx);
      else await this.fxShot(box, t, fx);
    }
  }

  burst(x, y, color) {
    const ring = this.add.circle(x, y, 4, color, 0.9).setDepth(32);
    this.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
  }

  async fxShot(box, v, fx) {
    const from = this.heroPoint(box), to = this.enemyPoint(v);
    const p = fx.glyph
      ? text(this, from.x, from.y, fx.glyph, { origin: 0.5, color: fx.color, depth: 31 })
      : this.add.circle(from.x, from.y, 3, fx.color).setStrokeStyle(1, 0xffffff).setDepth(31);
    beep(900, 0.04);
    await this.tween({ targets: p, x: to.x, y: to.y, angle: fx.spin ? 720 : 0, duration: 260, ease: 'Quad.in' });
    p.destroy();
    this.burst(to.x, to.y, fx.color);
  }

  async fxSlash(box, v, fx) {
    const to = this.enemyPoint(v);
    this.stopBreath(box);
    await this.tween({ targets: box, x: to.x - 40, duration: 160, ease: 'Quad.in' });
    const g = this.add.graphics().setDepth(32).lineStyle(2, fx.color);
    for (let k = -1; k <= 1; k++) g.lineBetween(to.x - 12 + k * 6, to.y - 14, to.x + 12 + k * 6, to.y + 14);
    beep(300, 0.06, { type: 'sawtooth' });
    this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
    await this.tween({ targets: box, x: box.home.x, duration: 220, ease: 'Quad.out' });
    this.breathe(box, box.h);
  }

  async fxBolt(v, fx) {
    const to = this.enemyPoint(v);
    const g = this.add.graphics().setDepth(32).lineStyle(3, fx.color);
    let x = to.x, y = 0;
    g.beginPath(); g.moveTo(x, y);
    while (y < to.y) { y += 14; x = to.x + (Math.random() * 16 - 8); g.lineTo(x, Math.min(y, to.y)); }
    g.strokePath();
    this.cameras.main.flash(120, (fx.color >> 16) & 255, (fx.color >> 8) & 255, fx.color & 255);
    beep(1400, 0.05, { type: 'square' });
    this.burst(to.x, to.y, fx.color);
    await this.tween({ targets: g, alpha: 0, duration: 300 });
    g.destroy();
  }

  async fxRain(targets, fx) {
    const drops = [];
    targets.forEach((v) => {
      const to = this.enemyPoint(v);
      for (let k = 0; k < 6; k++) {
        const x = to.x + Phaser.Math.Between(-18, 18);
        const d = fx.glyph
          ? text(this, x, -10, fx.glyph, { origin: 0.5, color: fx.color, depth: 31 })
          : this.add.circle(x, -10, 2, fx.color).setDepth(31);
        drops.push(this.tween({ targets: d, y: to.y + Phaser.Math.Between(-10, 10), duration: 380, delay: k * 70, ease: 'Quad.in' })
          .then(() => { this.burst(d.x, d.y, fx.color); d.destroy(); }));
      }
    });
    beep(700, 0.2, { type: 'triangle' });
    await Promise.all(drops);
  }

  async fxAura(boxes, color) {
    const sparks = [];
    boxes.forEach((box) => {
      const p = this.heroPoint(box);
      const glow = this.add.circle(p.x, p.y, 16, color, 0.35).setDepth(30);
      this.tweens.add({ targets: glow, scale: 1.6, alpha: 0, duration: 600, onComplete: () => glow.destroy() });
      for (let k = 0; k < 6; k++) {
        const sp = this.add.rectangle(p.x + Phaser.Math.Between(-12, 12), p.y + 14, 2, 2, color).setDepth(31);
        sparks.push(this.tween({ targets: sp, y: p.y - 26, alpha: 0, duration: 600, delay: k * 50 }).then(() => sp.destroy()));
      }
    });
    beep(880, 0.15, { type: 'triangle' });
    await Promise.all(sparks);
  }

  lunge(box, dx) {
    return this.tween({ targets: box, x: box.x + dx, duration: 110, yoyo: true, ease: 'Quad.out' });
  }

  popup(x, y, value) {
    const t = text(this, x, y, value > 0 ? `+${value}` : String(value), { origin: 0.5, color: value > 0 ? C.accent : C.yellow, depth: 35 });
    this.tweens.add({ targets: t, y: y - 18, alpha: 0, duration: 900, ease: 'Quad.out', onComplete: () => t.destroy() });
  }

  // ——— Battle ———

  refresh() {
    const s = this.state;
    s.heroes.forEach((h, i) => {
      const row = this.heroRows[i];
      row.bar.width = 70 * (h.hp / h.maxHp);
      row.hp.setText(`${h.hp}${h.shield ? ' ⛨' : ''}`);
      row.arrow.setVisible(s.phase === 'choose' && s.turn.side === 'heroes' && s.turn.index === i);
    });
    s.enemies.forEach((e, i) => { this.enemyViews[i].bar.width = 60 * (e.hp / e.maxHp); });
    const box = s.phase === 'choose' && s.turn.side === 'heroes' ? this.heroBoxes[s.turn.index] : null;
    this.turnMark.setVisible(Boolean(box) && this.fighting);
    if (box) { this.turnMark.setX(box.home.x + 12); this.turnMark.home = box.home.y - 22; }
  }

  async toast(line) {
    const bg = this.add.rectangle(W / 2, 30, W - 40, 30, 0x000000, 0.8).setStrokeStyle(1, C.line).setDepth(40);
    const t = text(this, W / 2, 30, line, { origin: 0.5, wrap: W - 60, align: 'center', depth: 41 });
    bg.height = Math.max(30, t.height + 12);
    bg.setY(30);
    await this.wait(Math.min(2600, 900 + line.length * 25));
    bg.destroy(); t.destroy();
  }

  async apply(next, run) {
    if (run.over) return;
    const prev = this.state;
    const lines = next.log.slice(prev.log.length);
    this.state = next;
    next.enemies.forEach((e, i) => {
      const v = this.enemyViews[i];
      const d = e.hp - prev.enemies[i].hp;
      if (!d) return;
      this.popup(v.x, v.top + 26, d);
      if (d < 0) {
        beep(180, 0.12, { type: 'sawtooth' });
        this.tweens.add({ targets: v.box, alpha: 0.2, yoyo: true, repeat: 2, duration: 70 });
      }
      if (e.hp === 0 && prev.enemies[i].hp > 0) {
        v.box.breath?.stop();
        this.tweens.add({ targets: [v.box, v.name, v.bg, v.bar], alpha: 0, y: '+=10', duration: 700, delay: 300 });
      }
    });
    let hurt = false;
    next.heroes.forEach((h, i) => {
      const box = this.heroBoxes[i];
      const d = h.hp - prev.heroes[i].hp;
      if (!d) return;
      this.popup(box.home.x + 12, box.home.y - 4, d);
      if (d > 0) beep(990, 0.12, { type: 'triangle' });
      else {
        hurt = true;
        box.pose?.(POSE.hurt);
        if (h.hp > 0) this.time.delayedCall(600, () => box.pose?.(POSE.idle));
      }
      if (h.hp === 0 && prev.heroes[i].hp > 0) {
        // Knocked out: sinks down and greys out.
        this.stopBreath(box);
        this.tweens.add({ targets: box, scaleY: HERO_SCALE * 0.5, y: box.home.y + box.h * 0.5, alpha: 0.35, duration: 400 });
      }
    });
    if (hurt) { beep(120, 0.15, { type: 'square' }); this.cameras.main.shake(180, 0.008); }
    this.refresh();
    for (const l of lines) { if (run.over) return; await this.toast(l); }
    this.refresh();
  }

  async victory() {
    this.turnMark.setVisible(false);
    this.state.heroes.forEach((h, i) => {
      if (h.hp <= 0) return;
      const box = this.heroBoxes[i];
      this.stopBreath(box);
      box.pose?.(POSE.win);
      this.tweens.add({ targets: box, y: box.home.y - 12, yoyo: true, repeat: 2, duration: 180, delay: i * 90, ease: 'Quad.out' });
    });
    [523, 659, 784].forEach((f, i) => beep(f, 0.15, { type: 'triangle', at: i * 0.12 }));
    await this.wait(1100);
  }

  async loop(run) {
    this.fighting = true;
    this.refresh();
    while (!run.over && !this.finished) {
      const s = this.state;
      if (s.phase === 'won') { await this.victory(); await this.dialog.lines(this.def.outro); if (!run.over) this.complete(); return; }
      if (s.phase === 'lost') { await this.toast('Команда без сил...'); if (!run.over) this.fail(); return; }
      if (s.phase === 'question') { await this.ask(run); continue; }
      if (s.turn.side === 'enemies') {
        await this.wait(300);
        const attackers = this.enemyViews.filter((v, i) => s.enemies[i].hp > 0 && !s.enemies[i].stunned);
        await Promise.all(attackers.map((v) => this.lunge(v.box, -26)));
        await this.apply(enemyTurn(s), run);
        continue;
      }
      const action = await this.chooseAction(run);
      if (run.over || !action) return;
      const actor = this.heroBoxes[this.state.turn.index];
      await this.performFx(action);
      if (run.over) return;
      this.time.delayedCall(250, () => actor.pose?.(POSE.idle));
      await this.apply(act(this.state, action), run);
    }
  }

  async ask(run) {
    const q = QUESTIONS[this.state.question.index];
    const items = [
      this.add.rectangle(W / 2, 92, W - 40, 150, 0x0b0b12, 0.95).setStrokeStyle(2, C.accent).setDepth(60),
      text(this, 36, 24, `Вопрос ${this.state.question.index + 1} из ${QUESTIONS.length}`, { color: C.accent, depth: 61 }),
      text(this, 36, 40, q.q, { wrap: W - 72, depth: 61 }),
    ];
    this.turnMark.setVisible(false);
    const menu = new Menu(this, 44, 90, q.answers, { gap: 16, depth: 61 });
    const i = await menu.choose();
    if (run.over) return;
    menu.destroy(); items.forEach((o) => o.destroy());
    await this.apply(answerQuestion(this.state, i === q.correct), run);
  }

  async chooseAction(run) {
    for (;;) {
      const hero = this.state.heroes[this.state.turn.index];
      const menu = new Menu(this, 288, PANEL_Y + 10, [hero.attack?.name ?? 'Удар', hero.skill.name, 'Предмет'], { gap: 18 });
      const i = await menu.choose();
      if (run.over) return null;
      menu.destroy();
      if (i === 0) { const t = await this.pickTarget(); if (run.over) return null; if (t >= 0) return { type: 'attack', target: t }; continue; }
      if (i === 1) {
        if (!TARGETED.includes(hero.skill.effect)) return { type: 'skill' };
        const t = await this.pickTarget(); if (run.over) return null; if (t >= 0) return { type: 'skill', target: t }; continue;
      }
      const items = this.state.items;
      const sub = new Menu(this, 288, PANEL_Y + 10, items.map((it) => `${it.name} ×${it.count}`), { gap: 18, cancelable: true });
      const j = await sub.choose();
      if (run.over) return null;
      sub.destroy();
      if (j >= 0 && items[j].count > 0) return { type: 'item', item: items[j].id };
    }
  }

  /** Index of a living enemy, or -1 on cancel. One left: no question. */
  pickTarget() {
    const living = this.state.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
    if (living.length === 1) return Promise.resolve(living[0]);
    let k = 0;
    const arrow = text(this, 0, 0, '▼', { origin: 0.5, color: C.yellow, depth: 30 });
    const place = () => { const v = this.enemyViews[living[k]]; arrow.setPosition(v.x, v.top - 10); };
    place();
    return new Promise((resolve) => {
      const step = () => {
        if (input.justPressed('left') || input.justPressed('up')) { k = (k + living.length - 1) % living.length; place(); }
        if (input.justPressed('right') || input.justPressed('down')) { k = (k + 1) % living.length; place(); }
        if (input.justPressed('confirm')) { input.consume(); done(living[k]); }
        else if (input.justPressed('cancel')) { input.consume(); done(-1); }
      };
      const done = (v) => { this.events.off('update', step); arrow.destroy(); resolve(v); };
      this.events.on('update', step);
      this.events.once('shutdown', () => this.events.off('update', step));
    });
  }
}
