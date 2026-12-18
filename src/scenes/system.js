import Phaser from 'phaser';
import { input } from '../core/input.js';
import { load, reset } from '../core/save.js';
import { startLevel, completeLevel } from '../core/flow.js';
import { LEVELS } from '../data/levels.js';
import { isMuted, setMuted } from '../core/sfx.js';
import { Menu } from '../ui/menu.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  async create() {
    this.cameras.main.setBackgroundColor(C.bg);
    // Falling year digits behind the title.
    for (let i = 0; i < 24; i++) {
      const t = text(this, Phaser.Math.Between(0, W), Phaser.Math.Between(-H, H), Phaser.Utils.Array.GetRandom(['2026', '2027', '{ }', '</>']), { color: C.line });
      this.tweens.add({ targets: t, y: t.y + H * 2, duration: Phaser.Math.Between(9000, 16000), repeat: -1 });
    }
    text(this, W / 2, 54, 'ATTRACTOR', { origin: 0.5, size: 24, color: C.accent });
    text(this, W / 2, 86, 'Победить 2026', { origin: 0.5, size: 16 });
    hint(this, W / 2, H - 16, [['confirm', 'выбрать']], { origin: 0.5 });
    const progress = load();
    const items = progress.level > 0 ? ['Продолжить', 'Новая игра'] : ['Новая игра'];
    this.menu = new Menu(this, W / 2 - 60, 130, items);
    const i = await this.menu.choose();
    if (items[i] === 'Продолжить') this.scene.start('Map');
    else { reset(); startLevel(this, 0); }
  }
  update() {
    // Host's secret: type 2027 on the title to pick any level.
    if (input.typedEndsWith('2027')) this.scene.start('LevelSelect');
  }
}

export class LevelSelectScene extends Phaser.Scene {
  constructor() { super('LevelSelect'); }
  async create() {
    this.cameras.main.setBackgroundColor(C.bg);
    text(this, 16, 10, 'Выбор уровня (для ведущего)', { color: C.accent });
    const menu = new Menu(this, 20, 30, LEVELS.map((l, i) => `${i}. ${l.title}`), { cancelable: true, gap: 17 });
    const i = await menu.choose();
    if (i < 0) this.scene.start('Title'); else startLevel(this, i);
  }
}

export class DefeatScene extends Phaser.Scene {
  constructor() { super('Defeat'); }
  init(data) { this.data_ = data; }
  async create() {
    const { index, canSkip } = this.data_;
    this.cameras.main.setBackgroundColor(0x1a0b0b);
    text(this, W / 2, 70, 'Не вышло', { origin: 0.5, size: 16, color: C.red });
    text(this, W / 2, 96, LEVELS[index].title, { origin: 0.5, color: C.gray });
    const items = ['Ещё раз', ...(canSkip ? ['Пропустить уровень'] : []), 'На карту'];
    const i = await new Menu(this, W / 2 - 70, 130, items, { cancelable: true }).choose();
    if (items[i] === 'Ещё раз') startLevel(this, index);
    else if (items[i] === 'Пропустить уровень') completeLevel(this, index);
    else this.scene.start('Map', { at: index }); // «На карту» or Esc
  }
}

export class PauseScene extends Phaser.Scene {
  constructor() { super('Pause'); }
  init(data) { this.target = data.target; }
  async create() {
    this.add.rectangle(0, 0, W, H, 0x000000, 0.7).setOrigin(0);
    text(this, W / 2, 70, 'Пауза', { origin: 0.5, size: 16 });
    const items = () => ['Продолжить', isMuted() ? 'Звук: выкл' : 'Звук: вкл', 'На карту'];
    for (;;) {
      const menu = new Menu(this, W / 2 - 60, 110, items(), { cancelable: true });
      const i = await menu.choose();
      menu.destroy();
      if (i === 1) { setMuted(!isMuted()); continue; }
      if (i === 2) { this.scene.stop(this.target); this.scene.start('Map'); return; }
      this.scene.resume(this.target);
      this.scene.stop();
      return;
    }
  }
}

/** Always running: opens the pause over the current level. */
export class WatchScene extends Phaser.Scene {
  constructor() { super('Watch'); }
  create() {
    input.onDisconnect(() => this.pause());
    // Esc / ○ that no level used this frame (they consume() theirs) opens the pause, with «На карту».
    this.game.events.on('poststep', () => { if (input.justPressed('cancel')) this.pause(); });
  }
  update() { if (input.justPressed('pause')) this.pause(); }
  pause() {
    if (this.scene.isActive('Pause')) return;
    const level = this.scene.manager.getScenes(true).find((s) => s.levelIndex !== undefined && s.scene.key !== 'Watch');
    if (!level) return;
    input.consume();
    this.scene.pause(level.scene.key);
    this.scene.launch('Pause', { target: level.scene.key });
    this.scene.bringToTop('Pause');
  }
}
