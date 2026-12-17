import Phaser from 'phaser';
import Sortable from 'sortablejs';
import { CHARACTERS } from './data/characters.js';
import { loadArt, POSE } from './ui/art.js';
import { drawFigure } from './ui/figure.js';

const references = import.meta.glob('../photos/*.{png,jpg,jpeg,webp}', {
  eager: true, query: '?url', import: 'default',
});
const photos = new Map(Object.entries(references).map(([path, url]) => [
  path.split('/').at(-1).replace(/\.[^.]+$/, ''), url,
]));
const storageKey = 'attractor.character-board.order';
const tile = 64;
const characters = Object.values(CHARACTERS);
const board = document.querySelector('#board');
const template = document.querySelector('#character-card');
const selectPose = document.querySelector('#pose');
const filter = document.querySelector('#filter');
const empty = document.querySelector('#empty');
const summary = document.querySelector('#summary');

const cards = new Map(characters.map((character, row) => {
  const { id, name, cls } = character;
  const element = template.content.firstElementChild.cloneNode(true);
  const photo = photos.get(id);
  const hasPhoto = Boolean(photo) && id !== 'oleg';
  const link = element.querySelector('.reference a');
  const image = link.querySelector('img');
  element.dataset.id = id;
  element.querySelector('h2').textContent = name;
  element.querySelector('.role').textContent = cls;
  element.querySelector('.reorder').setAttribute('aria-label', `Порядок карточки: ${name}`);
  if (photo) {
    const caption = hasPhoto ? 'Фото' : 'Аватар · нет фото';
    link.href = photo;
    link.hidden = false;
    image.src = photo;
    image.alt = `${caption}: ${name}`;
    element.querySelector('.missing-photo').hidden = true;
    const label = element.querySelector('.reference-caption');
    label.textContent = caption;
    label.dataset.missing = String(!hasPhoto);
  }
  const canvas = element.querySelector('canvas');
  canvas.width = tile;
  canvas.height = tile;
  canvas.setAttribute('aria-label', `${name} в игре`);
  return [id, { element, row, hasPhoto, canvas, hasSprite: false }];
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

function visibleCards() {
  return [...board.children].filter((card) => !card.hidden);
}

function updateMoveButtons() {
  const visible = visibleCards();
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

function applyFilter() {
  for (const { element, hasPhoto, hasSprite } of cards.values()) {
    element.hidden = (filter.value === 'photo' && hasPhoto) || (filter.value === 'sprite' && hasSprite);
  }
  empty.hidden = visibleCards().length > 0;
  updateMoveButtons();
}

Sortable.create(board, {
  draggable: '.character:not([hidden])',
  handle: '.grab',
  ghostClass: 'is-moving',
  animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 140,
  onEnd: saveOrder,
});

board.addEventListener('click', (event) => {
  const button = event.target.closest('[data-move]');
  if (!button) return;
  const card = button.closest('.character');
  const visible = visibleCards();
  const offset = Number(button.dataset.move);
  const neighbor = visible[visible.indexOf(card) + offset];
  if (!neighbor) return;
  neighbor.insertAdjacentElement(offset < 0 ? 'beforebegin' : 'afterend', card);
  saveOrder();
  (button.disabled ? card.querySelector('[data-move]:enabled') : button)?.focus();
});

filter.addEventListener('change', applyFilter);
applyFilter();

class PreviewScene extends Phaser.Scene {
  preload() { loadArt(this); }

  create() {
    for (const [row, character] of characters.entries()) {
      const card = cards.get(character.id);
      card.hasSprite = ['anim_', 'hero_'].some((prefix) => this.textures.exists(prefix + character.id));
      const label = card.element.querySelector('.sprite-caption');
      label.textContent = card.hasSprite ? 'Спрайт в игре' : 'Нет спрайта · фигурка в игре';
      label.dataset.missing = String(!card.hasSprite);
      for (const frame of Object.values(POSE)) {
        const figure = drawFigure(this, frame * tile + tile / 2, row * tile + 56, character, { scale: 1.35 });
        figure.pose?.(frame);
      }
    }

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      // Copy the live renderer before stopping the offscreen game.
      const atlas = document.createElement('canvas');
      const source = this.game.canvas;
      atlas.width = source.width;
      atlas.height = source.height;
      atlas.getContext('2d').drawImage(source, 0, 0);
      const paint = () => {
        const x = POSE[selectPose.value] * tile;
        for (const { row, canvas } of cards.values()) {
          const context = canvas.getContext('2d');
          context.clearRect(0, 0, tile, tile);
          context.drawImage(atlas, x, row * tile, tile, tile, 0, 0, tile, tile);
        }
      };
      paint();
      selectPose.addEventListener('change', paint);
      const all = [...cards.values()];
      summary.textContent = [
        `Персонажей: ${all.length}`,
        `без фото: ${all.filter((card) => !card.hasPhoto).length}`,
        `без спрайта: ${all.filter((card) => !card.hasSprite).length}`,
      ].join(' · ');
      applyFilter();
      this.game.destroy(true);
    });
  }
}

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'preview-engine',
  width: Object.keys(POSE).length * tile,
  height: characters.length * tile,
  transparent: true,
  pixelArt: true,
  audio: { noAudio: true },
  scene: [PreviewScene],
});
