import manifest from '../art/manifest.json';

// Generated art (scripts/cut_sheet.py → src/art). Missing files simply fall back to drawn figures.
const urls = import.meta.glob('../art/*.png', { eager: true, query: '?url', import: 'default' });

/** Queue every known image as a spritesheet; call from a scene's preload(). */
export function loadArt(scene) {
  for (const [name, m] of Object.entries(manifest)) {
    const url = urls[`../art/${name}.png`];
    if (url) scene.load.spritesheet(name, url, { frameWidth: m.frameWidth, frameHeight: m.frameHeight });
  }
}

const enemyAssetIds = { twinA: 'student_a', twinB: 'student_b', cig: 'cigarette', year: 'year2026' };
export const enemyArtKey = (id) => 'enemy_' + (enemyAssetIds[id] ?? id);

/** Height of a typical frame's figure, in texture pixels (frames may be taller). */
export const bodyHeight = (key) => manifest[key]?.body ?? manifest[key]?.frameHeight;

/** Frames in an animation strip: idle, wind-up, attack, hurt, victory. */
export const POSE = { idle: 0, windup: 1, attack: 2, hurt: 3, win: 4 };
