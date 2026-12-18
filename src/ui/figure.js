import { CHARACTERS, initials } from '../data/characters.js';
import { text } from './text.js';
import { C } from './theme.js';
import { bodyHeight, enemyArtKey, figureArtKey } from './art.js';

const SKIN = 0xf1c27d;
const LEGS = 0x2a2a3a;
const darker = (c, k = 0.6) => {
  const r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, b = (c & 255) * k;
  return (r << 16) | (g << 8) | b;
};

export function footShadow(scene, x, y, width = 21) {
  return scene.add.ellipse(x, y, width, 5, 0x110c18).setAlpha(0.42);
}

const WOOD = 0x8a5a3a, STEEL = 0xb8b8c8, GOLD = 0xffd700;

/** Fantasy costume by look: parts drawn behind the body, in front of it, and skin colour. */
function costume(look, color) {
  const dark = darker(color, 0.7);
  const hat = (c) => [[2, -1, 12, 2, c], [4, -4, 8, 3, c], [5, -7, 6, 3, c], [7, -10, 3, 3, c]];
  const staff = (orb) => [[14, 1, 1, 23, WOOD], [13, -2, 3, 3, orb]];
  switch (look) {
    case 'mage': return { front: [...hat(dark), ...staff(color)] };
    case 'wizard': return { front: [[4, 5, 8, 8, 0xe8e8e8], [6, 13, 4, 3, 0xe8e8e8], ...hat(0x9090a8), ...staff(0xffffff)] };
    case 'dwarf': return { front: [[3, 4, 10, 9, 0xa0522d], [5, 13, 6, 2, 0xa0522d], [3, -1, 10, 3, STEEL], [1, -4, 2, 4, 0xeeeeee], [13, -4, 2, 4, 0xeeeeee]] };
    case 'elf': return { back: [[3, 0, 2, 12, 0xf5e08a], [11, 0, 2, 12, 0xf5e08a]], front: [[2, 2, 2, 2, SKIN], [12, 2, 2, 2, SKIN], [4, 0, 8, 2, 0xf5e08a], [-1, 5, 1, 14, WOOD], [0, 5, 1, 1, WOOD], [0, 18, 1, 1, WOOD]] };
    case 'goblin': return { skin: 0x7cb342, front: [[0, 2, 4, 3, 0x7cb342], [12, 2, 4, 3, 0x7cb342]] };
    case 'orc': return { skin: 0x7a8f5a, front: [[5, 6, 1, 2, 0xffffff], [10, 6, 1, 2, 0xffffff], [14, 4, 3, 10, WOOD]] };
    case 'knight': return { front: [[3, -1, 10, 9, STEEL], [5, 3, 6, 1, 0x1a1a1a], [7, -3, 2, 2, color], [14, 5, 2, 13, 0xe8e8e8], [13, 12, 4, 1, WOOD]] };
    case 'king': return { back: [[1, 8, 14, 15, 0xa01c2c]], front: [[4, -3, 8, 3, GOLD], [4, -5, 2, 2, GOLD], [7, -5, 2, 2, GOLD], [10, -5, 2, 2, GOLD], [14, 5, 2, 13, 0xe8e8e8], [13, 12, 4, 1, GOLD]] };
    case 'druid': return { front: [[3, -1, 10, 4, 0x2e7d32], [3, 0, 2, 9, 0x2e7d32], [11, 0, 2, 9, 0x2e7d32], ...staff(0x7cfc00), [12, -3, 2, 2, 0x2e7d32]] };
    case 'healer': return { front: [[3, -1, 10, 4, 0xffffff], [3, 0, 2, 9, 0xffffff], [11, 0, 2, 9, 0xffffff], [4, -4, 8, 1, 0xfff6a0]] };
    case 'ranger': return { back: [[2, 8, 12, 14, 0x3b5b3b]], front: [[3, -1, 10, 4, 0x3b5b3b], [3, 0, 2, 8, 0x3b5b3b], [11, 0, 2, 8, 0x3b5b3b]] };
    case 'fairy': return { back: [[-3, 7, 6, 9, 0xd0f0ff], [13, 7, 6, 9, 0xd0f0ff]], front: [[4, 0, 8, 3, color], [7, -3, 2, 2, 0xfff6a0]] };
    case 'halfling': return { front: [[3, -1, 10, 4, 0x8b5a2b], [2, 0, 2, 4, 0x8b5a2b], [12, 0, 2, 4, 0x8b5a2b], [2, 23, 5, 2, SKIN], [9, 23, 5, 2, SKIN]] };
    default: return {};
  }
}

/**
 * A stand-in person, 16×24, standing with its feet at (x, y), dressed by its
 * fantasy look (mage, dwarf, elf...); swap for real sprites later.
 */
export function drawFigure(scene, x, y, who, { label = false, scale = 1, flip = false } = {}) {
  const ch = typeof who === 'string' ? CHARACTERS[who] : who;
  const art = figureArtKey(scene, ch.id);
  if (art) return spriteFigure(scene, x, y, ch, art, { label, scale, flip });
  const r = (px, py, w, h, color) => scene.add.rectangle(px, py, w, h, color).setOrigin(0);
  const dress = costume(ch.look, ch.color);
  const skin = dress.skin ?? SKIN;
  const parts = [
    ...(dress.back ?? []).map((p) => r(...p)),
    r(4, 18, 3, 6, LEGS), r(9, 18, 3, 6, LEGS),
    r(3, 8, 10, 11, ch.color),
    r(1, 9, 2, 7, ch.color), r(13, 9, 2, 7, ch.color),
    r(4, 0, 8, 8, skin),
    r(4, 0, 8, 3, darker(ch.color, 0.45)),
    r(flip ? 5 : 9, 4, 2, 2, 0x1a1a1a),
    ...(dress.front ?? []).map((p) => r(...p)),
  ];
  if (ch.look === 'fairy') parts.slice(0, 2).forEach((w) => w.setAlpha(0.7));
  const box = scene.add.container(x - 8 * scale, y - 24 * scale, parts).setScale(scale);
  if (label) {
    const t = text(scene, 8, 28, ch.name, { origin: [0.5, 0], color: C.white });
    t.setScale(1 / scale);
    box.add(t);
  }
  box.character = ch;
  return box;
}

/** Same box as the drawn figure (16×24 units, feet at the bottom), holding a generated sprite. */
function spriteFigure(scene, x, y, ch, key, { label, scale, flip }) {
  const tex = scene.textures.get(key);
  const k = (24 * 1.3) / (bodyHeight(key) ?? tex.get(0).height);
  const spr = scene.add.sprite(8, 24, key, 0).setOrigin(0.5, 1).setScale(flip ? -k : k, k);
  const box = scene.add.container(x - 8 * scale, y - 24 * scale, [spr]).setScale(scale);
  const frames = tex.frameTotal - 1;   // Phaser counts a __BASE frame
  box.pose = (i) => { if (i < frames && spr.active) spr.setFrame(i); };
  if (label) {
    const t = text(scene, 8, 28, ch.name, { origin: [0.5, 0], color: C.white });
    t.setScale(1 / scale);
    box.add(t);
  }
  box.character = ch;
  return box;
}

// Bounds around each face in the standing frame (x, y, side).
const HEADS = {
  alexander: [31, 8, 36], anton: [29, 18, 37], artem: [32, 15, 38],
  dasha: [25, 5, 41], davidlee: [23, 2, 36], dinara: [27, 11, 39],
  irina: [22, 1, 42], ivan: [25, 14, 40], milana: [34, 9, 42],
  nikita: [30, 8, 41], nurasyl: [33, 23, 37], nurbol: [34, 13, 37],
  oleg: [30, 2, 39], ruslan: [12, 0, 41], rustam: [22, 4, 45],
  sultan: [12, 0, 43], timur: [11, 1, 47], zhanna: [22, 6, 44],
  student: [1, 0, 34], elder: [0, 0, 37],
};

/** A close-up of the standing sprite in the dialog's 32×32 portrait plate. */
export function drawPortrait(scene, x, y, who) {
  const ch = typeof who === 'string' ? CHARACTERS[who] : who;
  const frame = scene.add.rectangle(0, 0, 32, 32, ch.color).setOrigin(0).setStrokeStyle(2, C.white);
  const key = figureArtKey(scene, ch.id) ?? enemyArtKey(ch.id);
  if (scene.textures.exists(key)) {
    const texture = scene.textures.get(key);
    const source = texture.get(0);
    const crop = HEADS[ch.id];
    if (crop && !texture.has('dialog-face')) {
      const [sx, sy, side] = crop;
      texture.add('dialog-face', source.sourceIndex, source.cutX + sx, source.cutY + sy,
        Math.min(source.cutWidth - sx, side), Math.min(source.cutHeight - sy, side));
    }
    const face = scene.add.image(16, 16, key, crop ? 'dialog-face' : 0);
    face.setScale(Math.min(28 / face.width, 28 / face.height));
    return scene.add.container(x, y, [frame, face]);
  }
  const ini = initials(ch.name);
  const label = text(scene, 16, 16, ini, { origin: 0.5, size: ini.length > 1 ? 8 : 16, color: 0x101018 });
  return scene.add.container(x, y, [frame, label]);
}
