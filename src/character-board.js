import Phaser from 'phaser';
import Sortable from 'sortablejs';
import { ALLEY } from './data/alley.js';
import { CHARACTERS } from './data/characters.js';
import { figureArtKey, loadArt, POSE } from './ui/art.js';
import { drawFigure } from './ui/figure.js';
import { drawEnemy } from './ui/enemy.js';
import { renderStages } from './stage-board.js';

const references = import.meta.glob('../photos/*.{png,jpg,jpeg,webp}', {
  eager: true, query: '?url', import: 'default',
});
const photos = new Map(Object.entries(references).map(([path, url]) => [
  path.split('/').at(-1).replace(/\.[^.]+$/, ''), url,
]));
const nonPortraitReferences = {
  oleg: 'Аватар · нет фото',
  davidlee: 'Референс гитары · нет портрета',
};
const storageKey = 'attractor.character-board.order';
const tile = 96;
const poseNames = {
  idle: 'Стойка',
  windup: 'Замах',
  attack: 'Атака',
  hurt: 'Урон',
  win: 'Победа',
};
const characters = Object.values(CHARACTERS);
const statues = new Map(ALLEY.map((person) => [person.id, person]));
const board = document.querySelector('#board');
const template = document.querySelector('#character-card');
const { npcPreviews, heroPreviews } = renderStages();
const summary = document.querySelector('#summary');

const cards = new Map(characters.map((character, row) => {
  const { id, name, cls } = character;
  const element = template.content.firstElementChild.cloneNode(true);
  const photo = photos.get(id);
  const hasPhoto = Boolean(photo) && !Object.hasOwn(nonPortraitReferences, id);
  const link = element.querySelector('.reference a');
  const image = link.querySelector('img');
  element.dataset.id = id;
  element.id = 'character-' + id;
  element.querySelector('h2').textContent = name;
  element.querySelector('.role').textContent = cls;
  element.querySelector('.reorder').setAttribute('aria-label', `Порядок карточки: ${name}`);
  if (photo) {
    const caption = nonPortraitReferences[id] ?? 'Фото';
    link.href = photo;
    link.hidden = false;
    image.src = photo;
    image.alt = `${caption}: ${name}`;
    element.querySelector('.missing-photo').hidden = true;
    const label = element.querySelector('.reference-caption');
    label.textContent = caption;
    label.dataset.missing = String(!hasPhoto);
  }
  return [id, { element, row, hasPhoto, previews: [], hasSprite: false }];
}));

function savedOrder() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

const initialOrder = new Set([...savedOrder(), ...cards.keys()]);
for (const id of initialOrder) if (cards.has(id)) board.append(cards.get(id).element);


function updateMoveButtons() {
  const visible = [...board.children];
  visible.forEach((card, index) => {
    card.querySelector('[data-move="-1"]').disabled = index === 0;
    card.querySelector('[data-move="1"]').disabled = index === visible.length - 1;
  });
}

function saveOrder() {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...board.children].map((card) => card.dataset.id)));
  } catch {
    // The board still works in browsers that block local storage.
  }
  updateMoveButtons();
}


Sortable.create(board, {
  draggable: '.character',
  handle: '.grab',
  ghostClass: 'is-moving',
  animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 140,
  onEnd: saveOrder,
});

board.addEventListener('click', (event) => {
  const button = event.target.closest('[data-move]');
  if (!button) return;
  const card = button.closest('.character');
  const visible = [...board.children];
  const offset = Number(button.dataset.move);
  const neighbor = visible[visible.indexOf(card) + offset];
  if (!neighbor) return;
  neighbor.insertAdjacentElement(offset < 0 ? 'beforebegin' : 'afterend', card);
  saveOrder();
  (button.disabled ? card.querySelector('[data-move]:enabled') : button)?.focus();
});

updateMoveButtons();

function addPose(card, character, caption, frame) {
  const figure = document.createElement('figure');
  const surface = document.createElement('div');
  const canvas = document.createElement('canvas');
  const label = document.createElement('figcaption');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', character.name + ' · ' + caption);
  surface.className = 'media game-look';
  label.textContent = caption;
  label.dataset.missing = String(!card.hasSprite);
  surface.append(canvas);
  figure.append(surface, label);
  card.element.querySelector('.poses').append(figure);
  card.previews.push({ canvas, frame });
}

class PreviewScene extends Phaser.Scene {
  preload() { loadArt(this); }

  create() {
    for (const [row, character] of characters.entries()) {
      const card = cards.get(character.id);
      const texture = figureArtKey(this, character.id);
      const statue = statues.get(character.id);
      const statueKey = 'statue_' + character.id;
      if (!texture && statue && this.textures.exists(statueKey)) {
        card.hasSprite = true;
        card.element.querySelector('.role').textContent = statue.team + ' · Аллея героев';
        this.add.image(tile / 2, row * tile + 90, statueKey, 0).setOrigin(0.5, 1).setScale(0.9);
        addPose(card, character, 'Статуя в игре', POSE.idle);
        continue;
      }
      card.hasSprite = Boolean(texture);
      const count = texture ? this.textures.get(texture).frameTotal - 1 : 1;
      card.element.classList.toggle('has-poses', count > 1);
      for (const [pose, frame] of Object.entries(POSE).slice(0, count)) {
        const figure = drawFigure(this, frame * tile + tile / 2, row * tile + 79, character, { scale: 1.85 });
        figure.pose?.(frame);
        const caption = count > 1 ? poseNames[pose] : card.hasSprite ? 'Спрайт в игре' : 'Нет спрайта · фигурка';
        addPose(card, character, caption, frame);
      }
    }

    npcPreviews.forEach(({ npc, isEnemy }, index) => {
      const feet = (characters.length + index) * tile + 82;
      if (isEnemy) drawEnemy(this, tile / 2, feet, npc, { maxWidth: tile - 12 });
      else drawFigure(this, tile / 2, feet, npc, { scale: 2.4 }).pose?.(npc.pose ?? POSE.idle);
    });

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      // Copy the live renderer before stopping the offscreen game.
      const atlas = document.createElement('canvas');
      const source = this.game.canvas;
      atlas.width = source.width;
      atlas.height = source.height;
      atlas.getContext('2d').drawImage(source, 0, 0);
      const paint = (canvas, row, frame) => {
        canvas.width = tile;
        canvas.height = tile;
        const context = canvas.getContext('2d');
        context.drawImage(atlas, frame * tile, row * tile, tile, tile, 0, 0, tile, tile);
      };
      for (const { row, previews } of cards.values()) {
        for (const { canvas, frame } of previews) paint(canvas, row, frame);
      }
      npcPreviews.forEach(({ canvas }, index) => paint(canvas, characters.length + index, 0));
      for (const { canvas, id } of heroPreviews) paint(canvas, cards.get(id).row, POSE.idle);
      const all = [...cards.values()];
      summary.textContent = [
        `Персонажей: ${all.length}`,
        `без фото: ${all.filter((card) => !card.hasPhoto).length}`,
        `без спрайта: ${all.filter((card) => !card.hasSprite).length}`,
      ].join(' · ');
      this.game.destroy(true);
    });
  }
}

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'preview-engine',
  width: Object.keys(POSE).length * tile,
  height: (characters.length + npcPreviews.length) * tile,
  transparent: true,
  pixelArt: true,
  audio: { noAudio: true },
  scene: [PreviewScene],
});
