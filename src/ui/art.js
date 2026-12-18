import manifest from '../art/manifest.json';

// Generated art (scripts/cut_sheet.py → src/art). Missing files simply fall back to drawn figures.
const urls = import.meta.glob('../art/*.png', { eager: true, query: '?url', import: 'default' });

/** Queue every known image as a spritesheet; call from a scene's preload(). */
export function loadArt(scene) {
  for (const [name, m] of Object.entries(manifest)) {
    const url = artUrl(name);
    if (url) scene.load.spritesheet(name, url, { frameWidth: m.frameWidth, frameHeight: m.frameHeight });
  }
}

export const artUrl = (id) => urls[`../art/${id}.png`];

export const BACKDROPS = import.meta.glob('../art/backgrounds/*.png', {
  eager: true, query: '?url', import: 'default',
});

export function loadBackdrops(scene) {
  for (const [path, url] of Object.entries(BACKDROPS)) {
    const name = path.split('/').at(-1).replace('.png', '');
    scene.load.image('bg_' + name, url);
  }
}

export function drawBackdrop(scene, id) {
  const key = 'bg_' + id;
  if (!scene.textures.exists(key)) return null;
  return scene.add.image(0, 0, key).setOrigin(0);
}

export function figureArtKey(scene, id) {
  return ['anim_', 'hero_', 'npc_'].map((prefix) => prefix + id).find((key) => scene.textures.exists(key));
}

/** Mirror a horizontal tile so the scenery joins cleanly when it repeats. */
export function scrollBackdrop(scene, id, width, height) {
  const key = 'bg_' + id;
  if (!scene.textures.exists(key)) return null;
  const tile = key + '_tile';
  if (!scene.textures.exists(tile)) {
    const image = scene.textures.get(key).getSourceImage();
    const { width: w, height: h } = image;
    const texture = scene.textures.createCanvas(tile, w * 2, h);
    const ctx = texture.context;
    ctx.drawImage(image, 0, 0);
    ctx.save();
    ctx.translate(w * 2, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
    texture.refresh();
  }
  return scene.add.tileSprite(0, 0, width, height, tile).setOrigin(0);
}

const enemyAssetIds = { twinA: 'student_a', twinB: 'student_b', cig: 'cigarette', year: 'year2026' };
export const enemyArtKey = (id) => 'enemy_' + (enemyAssetIds[id] ?? id);

/** Height of a typical frame's figure, in texture pixels (frames may be taller). */
export const bodyHeight = (key) => manifest[key]?.body ?? manifest[key]?.frameHeight;

/** Frames in an animation strip: idle, wind-up, attack, hurt, victory. */
export const POSE = { idle: 0, windup: 1, attack: 2, hurt: 3, win: 4 };
