import Phaser from 'phaser';
import '@fontsource/press-start-2p/400.css';
import { input } from './core/input.js';
import { tapCounter, isAdmin, setAdmin } from './core/admin.js';
import { loadArt, loadBackdrops } from './ui/art.js';
import { LEVELS } from './data/levels.js';
import { startLevel } from './core/flow.js';
import { useTemporaryProgress } from './core/save.js';
import { IntroScene } from './scenes/IntroScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { RunnerScene } from './scenes/RunnerScene.js';
import { BlackoutScene } from './scenes/BlackoutScene.js';
import { LunchScene } from './scenes/LunchScene.js';
import { PassportScene } from './scenes/PassportScene.js';
import { SupportScene } from './scenes/SupportScene.js';
import { AlleyScene } from './scenes/AlleyScene.js';
import { FinaleScene } from './scenes/FinaleScene.js';
import { MapScene } from './scenes/MapScene.js';
import { TitleScene, LevelSelectScene, DefeatScene, PauseScene, WatchScene } from './scenes/system.js';
import { W, H, C } from './ui/theme.js';

const LEVEL_SCENES = { Intro: IntroScene, Battle: BattleScene, Runner: RunnerScene, Blackout: BlackoutScene, Lunch: LunchScene, Passport: PassportScene, Support: SupportScene, Alley: AlleyScene, Finale: FinaleScene };

const levelScenes = [...new Set(LEVELS.map((l) => l.scene))].map((key) => LEVEL_SCENES[key]);

const requestedStage = import.meta.env.DEV ? new URLSearchParams(location.search).get('testStage') : null;
const stageIndex = LEVELS.findIndex(({ key }) => key === requestedStage);
const testRun = requestedStage === 'map' || stageIndex >= 0;

if (testRun) {
  useTemporaryProgress(Math.max(0, stageIndex));
  const toolbar = document.querySelector('#test-stage-toolbar');
  const back = toolbar.querySelector('a');
  const key = encodeURIComponent(requestedStage);
  back.href = './characters.html?fromStage=' + key + '#stage-' + key;
  back.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    back.click();
  });
  toolbar.querySelector('span').textContent = requestedStage === 'map' ? 'Карта мира' : LEVELS[stageIndex].title;
  toolbar.hidden = false;
}

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() { loadArt(this); loadBackdrops(this); }
  create() {
    this.scene.launch('Watch');
    if (requestedStage === 'map') this.scene.start('Map', { at: 0 });
    else if (stageIndex >= 0) startLevel(this, stageIndex);
    else this.scene.start('Title');
  }
}

await document.fonts.load('8px "Press Start 2P"', 'Attractor Победить');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  pixelArt: true,
  backgroundColor: C.bg,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  scene: [BootScene, WatchScene, TitleScene, LevelSelectScene, DefeatScene, PauseScene, MapScene, ...levelScenes],
});
game.events.on('prestep', () => input.update());

// Host mode: Tab ×10 in a row toggles walking to any level on the map.
const adminTap = tapCounter(10, 3000);
const flash = (msg) => {
  const el = Object.assign(document.createElement('div'), { textContent: msg });
  el.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);padding:8px 14px;background:#000c;color:#3ddc84;font:12px "Press Start 2P";z-index:10;border:2px solid #3ddc84';
  document.body.append(el);
  setTimeout(() => el.remove(), 1800);
};
window.addEventListener('keydown', (e) => {
  if (testRun || e.key !== 'Tab') return;
  e.preventDefault();
  if (e.repeat || !adminTap(performance.now())) return;
  setAdmin(!isAdmin());
  flash(isAdmin() ? 'Режим админа: все уровни открыты' : 'Режим админа выключен');
  const map = game.scene.getScene('Map');
  if (game.scene.isActive('Map')) map.scene.restart({ at: map.at });
});
