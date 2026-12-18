import Phaser from 'phaser';
import { MAP_DISTANCES, MAP_POINTS, roadPosition, step } from '../core/map.js';
import { load } from '../core/save.js';
import { isAdmin } from '../core/admin.js';
import { startLevel } from '../core/flow.js';
import { LEVELS } from '../data/levels.js';
import { MAP_PARTY } from '../data/characters.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { drawBackdrop } from '../ui/art.js';
import { drawFigure } from '../ui/figure.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const RIVER_Y = 182;
const PARTY_SCALE = 0.78;
const PARTY_SPACING = 26;

/** The world map: walk the road between open levels, confirm to play one. */
export class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }
  init(data) { this.startAt = data?.at; }

  create() {
    this.unlocked = load().level;
    this.admin = isAdmin();
    this.reach = this.admin ? LEVELS.length - 1 : this.unlocked;
    this.at = Math.min(this.startAt ?? this.unlocked, this.reach);
    this.cameras.main.setBackgroundColor(0x5fae4a);
    if (!drawBackdrop(this, 'map')) this.mountains();
    this.river();
    this.road();
    this.bridge();
    this.village();
    this.castle();
    this.cows();

    this.dots = MAP_POINTS.map(([x, y], i) => {
      const open = i <= this.reach;
      const done = i < this.unlocked;
      const dot = this.add.circle(x, y, 6, open ? (done ? C.accent : C.yellow) : 0x555566).setStrokeStyle(2, 0x1a1a1a);
      if (i === this.unlocked && i > 0) this.tweens.add({ targets: dot, scale: 1.4, yoyo: true, repeat: -1, duration: 500 });
      return dot;
    });
    this.travelDirection = this.at === 0 ? -1 : 1;
    this.party = MAP_PARTY.map((id, index) => ({
      figure: drawFigure(this, 0, 0, id, { scale: PARTY_SCALE }),
      distance: this.partyStop(index, this.travelDirection),
    }));
    this.placeParty();

    this.add.rectangle(0, 0, W, 18, 0x000000, 0.78).setOrigin(0).setDepth(20);
    this.title = text(this, 8, 5, '', { depth: 21 });
    hint(this, W - 8, 5, [['right', 'идти'], ['confirm', 'играть']], { origin: [1, 0], depth: 21 });
    this.moving = false;
    this.label();
  }

  partyStop(index, direction) {
    return MAP_DISTANCES[this.at] - direction * index * PARTY_SPACING;
  }

  placeParty(progress = 1) {
    for (const [index, member] of this.party.entries()) {
      const [x, y] = roadPosition(member.distance);
      const [aheadX] = roadPosition(member.distance + this.travelDirection);
      const stride = Math.abs(Math.sin(member.distance / 5 + index)) * Math.sin(progress * Math.PI) * 2;
      member.figure.setPosition(
        Math.round(x - 8 * PARTY_SCALE),
        Math.round(y - 24 * PARTY_SCALE - stride),
      ).setDepth(y / 20);
      const sprite = member.figure.list[0];
      if (sprite?.setFlipX && Math.abs(aheadX - x) > 0.01) sprite.setFlipX(aheadX < x);
    }
  }

  walkTo(next, direction) {
    if (direction !== this.travelDirection) this.party.reverse();
    this.travelDirection = direction;
    this.at = next;
    this.moving = true;
    this.label();
    const starts = this.party.map(({ distance }) => distance);
    const stops = this.party.map((_, index) => this.partyStop(index, direction));
    this.tweens.addCounter({
      from: 0, to: 1,
      duration: Math.max(240, Math.round(Math.abs(stops[0] - starts[0]) * 4.5)),
      onUpdate: (tween) => {
        const progress = tween.getValue();
        this.party.forEach((member, index) => {
          member.distance = Phaser.Math.Linear(starts[index], stops[index], progress);
        });
        this.placeParty(progress);
      },
      onComplete: () => { this.moving = false; },
    });
  }

  label() {
    const done = this.at < this.unlocked ? '  ✓ пройден' : '';
    this.title.setText(`${this.admin ? '[АДМИН] ' : ''}${this.at}. ${LEVELS[this.at].title}${done}`);
  }

  update() {
    if (this.moving) return;
    let dir = 0;
    if (input.justPressed('right') || input.justPressed('up')) dir = 1;
    if (input.justPressed('left') || input.justPressed('down')) dir = -1;
    if (dir) {
      const next = step(this.at, dir, this.reach);
      if (next === this.at) { beep(200, 0.05); return; }
      beep(600, 0.04);
      this.walkTo(next, dir);
      return;
    }
    if (input.justPressed('confirm')) { input.consume(); startLevel(this, this.at); }
    else if (input.justPressed('cancel')) { input.consume(); this.scene.start('Title'); }
  }

  mountains() {
    const g = this.add.graphics();
    for (let x = -20; x < W; x += 46) {
      const h = 22 + ((x * 29) % 18);
      g.fillStyle(0x6a7f9a).fillTriangle(x, 46, x + 30, 46 - h, x + 60, 46);
      g.fillStyle(0xffffff).fillTriangle(x + 22, 46 - h * 0.72, x + 30, 46 - h, x + 38, 46 - h * 0.72);
    }
    g.fillStyle(0x4f9a3e).fillRect(0, 44, W, 6);
  }

  river() {
    const g = this.add.graphics();
    const draw = (off) => {
      g.clear().fillStyle(0x3f8fd9);
      for (let x = 0; x < W; x += 4) g.fillRect(x, RIVER_Y + Math.sin((x + off) / 30) * 5 - 7, 4, 14);
      g.fillStyle(0xbfe3ff);
      for (let x = (off % 40); x < W; x += 40) g.fillRect(x, RIVER_Y + Math.sin((x + off) / 30) * 5 - 1, 8, 2);
    };
    let off = 0;
    this.time.addEvent({ delay: 80, loop: true, callback: () => draw((off += 2)) });
    draw(0);
  }

  bridge() {
    if (this.textures.exists('map_bridge')) {
      this.add.image(416, RIVER_Y, 'map_bridge', 0).setDisplaySize(20, 36).setRotation(0.32);
    } else {
      this.add.rectangle(416, RIVER_Y, 24, 26, 0x8a5a3a).setRotation(0.32).setStrokeStyle(1, 0x4a2a1a);
    }
  }

  village() {
    [[14, 250], [62, 252], [104, 250], [150, 252]].forEach(([x, y], i) => {
      if (this.textures.exists('map_house')) {
        this.add.image(x + 12, y + 16, 'map_house', 0).setOrigin(0.5, 1).setDisplaySize(26, 30).setFlipX(i % 2 === 1);
        return;
      }
      const c = [0xd9b38c, 0xe8d2a0, 0xc9a07a, 0xe0c090][i];
      this.add.rectangle(x, y, 24, 16, c).setOrigin(0);
      this.add.triangle(x + 12, y - 1, 0, 0, 30, 0, 15, -12, 0xa0402a).setOrigin(0.5, 1);
      this.add.rectangle(x + 9, y + 7, 6, 9, 0x5a3a2a).setOrigin(0);
    });
    text(this, 186, 254, 'деревня', { color: 0x1a3a12 });
  }

  castle() {
    const x = 380, y = 22;
    if (this.textures.exists('map_castle')) {
      this.add.image(x + 42, 73, 'map_castle', 0).setOrigin(0.5, 1).setDisplaySize(47, 55);
      text(this, x + 42, y + 55, '2027', { origin: [0.5, 0], color: 0x101018 });
      return;
    }
    const r = (px, py, w, h, c) => this.add.rectangle(x + px, y + px * 0 + py, w, h, c).setOrigin(0);
    r(6, 14, 56, 34, 0x9a9aaa); r(0, 4, 14, 44, 0x8a8a9a); r(54, 4, 14, 44, 0x8a8a9a);
    for (const tx of [0, 54]) for (let k = 0; k < 3; k++) r(tx + k * 5, 0, 3, 5, 0x8a8a9a);
    r(26, 30, 16, 18, 0x3a2a2a);
    r(32, -12, 2, 26, 0x444444);
    this.add.triangle(x + 34, y - 12, 0, 0, 14, 4, 0, 8, C.accent).setOrigin(0);
    text(this, x + 34, y + 52, '2027', { origin: [0.5, 0], color: 0x101018 });
  }

  road() {
    const g = this.add.graphics();
    for (const [width, color] of [[11, 0x8f774e], [8, 0xd8bc82]]) {
      g.lineStyle(width, color);
      g.beginPath();
      MAP_POINTS.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.strokePath();
    }
  }

  cows() {
    for (let i = 0; i < 4; i++) {
      const x = 60 + i * 90, y = 196 + (i % 2) * 10;
      const parts = this.textures.exists('map_cow') ? [
        this.add.image(0, 0, 'map_cow', 0).setDisplaySize(18, 13),
      ] : [
        this.add.rectangle(0, 0, 14, 8, 0xffffff).setOrigin(0),
        this.add.rectangle(3, 1, 4, 3, 0x1a1a1a).setOrigin(0),
        this.add.rectangle(9, 4, 3, 3, 0x1a1a1a).setOrigin(0),
        this.add.rectangle(13, -2, 5, 5, 0xffffff).setOrigin(0),
        this.add.rectangle(1, 8, 2, 3, 0x1a1a1a).setOrigin(0),
        this.add.rectangle(11, 8, 2, 3, 0x1a1a1a).setOrigin(0),
      ];
      const cow = this.add.container(x, y, parts);
      const roam = () => {
        const tx = Phaser.Math.Clamp(cow.x + Phaser.Math.Between(-60, 60), 10, W - 30);
        cow.setScale(tx < cow.x ? -1 : 1, 1);
        this.tweens.add({ targets: cow, x: tx, duration: Phaser.Math.Between(1500, 3000), onComplete: () => this.time.delayedCall(Phaser.Math.Between(300, 1500), roam) });
      };
      roam();
    }
  }
}
