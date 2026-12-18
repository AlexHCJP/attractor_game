import Phaser from 'phaser';
import { MAP_DISTANCES, MAP_POINTS, routePosition, step } from '../core/map.js';
import { load } from '../core/save.js';
import { isAdmin } from '../core/admin.js';
import { startLevel } from '../core/flow.js';
import { LEVELS } from '../data/levels.js';
import { MAP_SCENERY } from '../data/map-art.js';
import { MAP_PARTY } from '../data/characters.js';
import { input } from '../core/input.js';
import { beep } from '../core/sfx.js';
import { drawBackdrop } from '../ui/art.js';
import { drawFigure } from '../ui/figure.js';
import { text, hint } from '../ui/text.js';
import { W, H, C } from '../ui/theme.js';

const METRO_RED = 0xd82f4d;
const PARTY_SCALE = 0.74;
const PARTY_SPACING = 26;

/** World map: follow the metro route between open levels, confirm to play one. */
export class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }
  init(data) { this.startAt = data?.at; }

  create() {
    this.unlocked = load().level;
    this.admin = isAdmin();
    this.reach = this.admin ? LEVELS.length - 1 : this.unlocked;
    this.at = Math.min(this.startAt ?? this.unlocked, this.reach);
    this.cameras.main.setBackgroundColor(0x2f4752);
    drawBackdrop(this, 'map');
    for (const [key, x, y, height, width] of MAP_SCENERY) {
      if (!this.textures.exists(key)) continue;
      const image = this.add.image(x, y, key, 0).setOrigin(0.5, 1);
      image.setScale(Math.min(height / image.height, width / image.width));
    }
    this.metroLine();

    MAP_POINTS.forEach(([x, y], i) => {
      const open = i <= this.reach;
      const current = i === this.unlocked;
      const fill = !open ? 0x8e7e8b : current ? C.yellow : 0xffeee5;
      const station = this.add.circle(x, y, 5, fill).setStrokeStyle(2, 0x6b1530);
      if (current && i > 0) {
        this.tweens.add({ targets: station, scale: 1.3, yoyo: true, repeat: -1, duration: 500 });
      }
    });
    this.travelDirection = this.at === 0 ? -1 : 1;
    this.party = MAP_PARTY.map((id, index) => ({
      figure: drawFigure(this, 0, 0, id, { scale: PARTY_SCALE }),
      distance: this.partyStop(index, this.travelDirection),
    }));
    this.placeParty();

    this.add.rectangle(0, 0, W, 18, 0x000000, 0.78).setOrigin(0).setDepth(20);
    this.add.rectangle(7, H - 20, 122, 15, 0x291825, 0.88).setOrigin(0).setDepth(20);
    this.add.circle(17, H - 12, 5, METRO_RED).setDepth(21);
    text(this, 26, H - 15, 'Метро Алматы', { depth: 21 });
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
      const [x, y] = routePosition(member.distance);
      const [aheadX] = routePosition(member.distance + this.travelDirection);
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

  metroLine() {
    const route = this.add.graphics();
    for (const [width, color] of [[11, 0x51182d], [8, 0xffebd8], [5, METRO_RED]]) {
      route.lineStyle(width, color);
      route.beginPath();
      MAP_POINTS.forEach(([x, y], i) => (i ? route.lineTo(x, y) : route.moveTo(x, y)));
      route.strokePath();
      route.fillStyle(color);
      for (const [x, y] of MAP_POINTS) route.fillCircle(x, y, width / 2);
    }
  }
}
