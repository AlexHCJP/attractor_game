import Phaser from 'phaser';
import { drawFigure } from './figure.js';
import { text } from './text.js';
import { enemyArtKey } from './art.js';

/** Draws a battle enemy with its feet at (x, y). Returns { box, height }. */
export function drawEnemy(scene, x, y, e, { maxWidth = Infinity } = {}) {
  const key = enemyArtKey(e.id);
  if (scene.textures.exists(key)) {
    const isBoss = e.look === 'year';
    const sprite = scene.add.image(0, 0, key, 0).setOrigin(0.5, 1);
    const widthLimit = Math.min(maxWidth, isBoss ? 124 : 64);
    const scale = Math.min((isBoss ? 70 : 64) / sprite.height, widthLimit / sprite.width);
    sprite.setScale(scale);
    const box = scene.add.container(x, y, [sprite]);
    const height = Math.ceil(sprite.displayHeight);
    if (isBoss) {
      scene.tweens.add({ targets: sprite, scale: scale * 1.06, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
    }
    if (e.look === 'cigarette' || e.look === 'puma') smoke(scene, x, y - height);
    return { box, height };
  }
  const r = (px, py, w, h, c) => scene.add.rectangle(px, py, w, h, c).setOrigin(0);
  if (e.look === 'cigarette') {
    const parts = [r(0, 0, 12, 58, 0xf2f2f2), r(0, 44, 12, 14, 0xe0a050), r(0, -4, 12, 5, 0xff6a2a)];
    const box = scene.add.container(x - 6, y - 58, parts);
    smoke(scene, x, y - 66);
    return { box, height: 70 };
  }
  if (e.look === 'iqos') {
    const parts = [r(0, 0, 16, 56, 0x4a4a58), r(2, 2, 12, 52, 0x6a6a7a), r(6, 10, 4, 4, 0x3fa9ff)];
    return { box: scene.add.container(x - 8, y - 56, parts), height: 60 };
  }
  if (e.look === 'puma') {
    const parts = [r(0, 0, 26, 46, 0xd04ad9), r(3, 3, 20, 14, 0xff9de8), r(9, -6, 8, 7, 0x333344)];
    const box = scene.add.container(x - 13, y - 46, parts);
    box.add(text(scene, 13, 30, 'ПУМА', { origin: 0.5, color: 0xffffff }));
    smoke(scene, x, y - 54);
    return { box, height: 56 };
  }
  if (e.look === 'year') {
    const t = text(scene, x, y - 30, '2026', { origin: 0.5, size: 32, color: 0xff4d4d });
    scene.tweens.add({ targets: t, scale: 1.08, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
    const box = scene.add.container(0, 0, [t]);
    return { box, height: 60 };
  }
  const hasHat = e.hat && scene.textures.exists(e.hat);
  const box = drawFigure(scene, x, y, e, { scale: hasHat ? 2 : 2.5, flip: true });
  if (hasHat) {
    if (box.pose) {
      const [sprite] = box.list;
      // Hide the crown of the hair behind the lowered brim.
      sprite.setCrop(0, 14, sprite.width, sprite.height - 14);
    }
    const hat = scene.add.image(8, 0.5, e.hat, 0).setOrigin(0.5, 1).setScale(0.36, 0.31).setFlipX(true);
    box.add(hat);
    return { box, height: 80 };
  }
  return { box, height: box.pose ? 80 : 64 };
}

function smoke(scene, x, y) {
  scene.time.addEvent({
    delay: 450, loop: true,
    callback: () => {
      const p = scene.add.rectangle(x + Phaser.Math.Between(-3, 3), y, 4, 4, 0xbbbbbb, 0.6);
      scene.tweens.add({ targets: p, y: y - 30, alpha: 0, duration: 1600, onComplete: () => p.destroy() });
    },
  });
}
