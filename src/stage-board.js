import { LEVELS, RUNNER_HERO } from './data/levels.js';
import { BATTLES } from './data/battles.js';
import { ALLEY, ALLEY_WALKER, FAREWELL_ARROW, FAREWELL_LINES } from './data/alley.js';
import { CAST, CHARACTERS, MAP_PARTY } from './data/characters.js';
import { APPLICANTS, CLASSROOM_POSE, CLASSROOM_STUDENT, TEACHERS } from './data/npcs.js';
import { MAP_ART } from './data/map-art.js';
import { ITEMS } from './data/items.js';
import { COURSES, FAKE_COURSES, NAMES, RULES_TEXT } from './data/passport.js';
import { QUESTIONS } from './data/questions.js';
import { BACKDROPS, artUrl, enemyArtKey } from './ui/art.js';
import runnerMotion from './art/runner_sultan.png?url';
import runnerPigeon from './art/runner_pigeon.png?url';
import sageHat from './art/prop_sage_hat.png?url';

const screenshots = import.meta.glob('../stage-previews/*.png', {
  eager: true, query: '?url', import: 'default',
});

const statueImages = import.meta.glob('./art/statue_*.png', {
  eager: true, query: '?url', import: 'default',
});

const inventory = ITEMS.map(({ name, count }) => `${name} ×${count}`);
const battleParts = ['Шкалы здоровья', 'Меню действий', 'Эффекты атак', ...inventory];
const sceneKits = {
  map: { backdrop: 'Вымышленный Алматы', heroes: MAP_PARTY, props: ['Красная линия метро', 'Станции этапов', 'Кок-Тобе', 'Гостиница «Казахстан»', 'Горный барельеф'] },
  intro: { backdrop: 'Класс школы', heroes: CAST, props: ['Доска', 'Метки знакомства', 'Счётчик встреч'] },
  runner: { backdrop: 'Улица Алматы', heroes: [RUNNER_HERO], props: ['Машины', 'Автобусы', 'Низко летящие голуби', 'Дорога', 'Вход в школу', 'Счётчик пути'] },
  student: { backdrop: 'Коридор школы' },
  elder: { backdrop: 'Пустая аудитория', props: ['Шляпа Старца в катсцене и в бою', 'Превращение Олега', 'Панель вопросов'], copy: [`Вопросы старца в коде: ${QUESTIONS.length} (черновик)`] },
  blackout: { backdrop: 'Офис без света', screenshotCaption: 'Комната после включения света', heroes: ['oleg', 'dasha', 'ivan', 'sultan'], props: ['Столы', 'Фонарь', 'Счётчик', 'Записки', 'Панель с комбинацией'] },
  twoStudents: { backdrop: 'Компьютерный класс', backgroundId: 'twins' },
  lunch: { backdrop: 'Офисная кухня', heroes: ['oleg', 'dinara', 'timur', 'rustam', 'anton', 'ivan', 'dasha', 'artem'], props: ['Стол', 'Бургеры', 'Ритм-дорожка', 'Метки попадания'] },
  passport: {
    backdrop: 'Приёмная комиссия',
    npcs: APPLICANTS,
    props: ['Стойка', 'Стеклянная перегородка', 'Паспорт', 'Кнопки «Принять» и «Отклонить»'],
    copy: [`Имена абитуриентов: ${NAMES.join(', ')}`, `Курсы: ${COURSES.join(', ')}`, `Ложные курсы: ${FAKE_COURSES.join(', ')}`, ...RULES_TEXT],
  },
  smoking: { backdrop: 'Курилка за зданием', props: ['Эффекты дыма'] },
  support: {
    backdrop: 'Комната саппорта',
    npcs: [...TEACHERS, CLASSROOM_STUDENT, { ...CLASSROOM_STUDENT, pose: CLASSROOM_POSE.hand, name: 'Студент поднял руку' }],
    props: ['Четыре аудитории', 'Экраны', 'Парты', 'Поднятые руки', 'Проблемы с трансляцией', 'Таймер смены'],
  },
  alley: {
    backdrop: 'Аллея ночью', heroes: [ALLEY_WALKER],
    props: ['Дорожка', 'Фонари', 'Статуи на постаментах', 'Таблички', 'Прощальная доска', 'Финальная анимация Динары'],
  },
  boss: { backdrop: 'Арена 2026', props: ['Фазы босса', 'Реплики переходов'] },
  finale: { backdrop: 'Новогоднее небо', heroes: CAST, props: ['Конфетти', 'Групповой выход', 'Титры'] },
};

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function list(parent, title, values) {
  if (!values?.length) return;
  if (title) parent.append(node('h4', title));
  const ul = node('ul');
  for (const value of values) ul.append(node('li', value));
  parent.append(ul);
}

export function renderStages() {
  const stages = document.querySelector('#stage-kits');
  const index = document.querySelector('#stage-index');
  const previews = [];
  const heroPreviews = [];
  const url = new URL(location.href);
  const fromStage = url.searchParams.get('fromStage');
  const levels = [{ key: 'map', title: 'Карта мира' }, ...LEVELS];
  for (const [position, level] of levels.entries()) {
    const kit = sceneKits[level.key] ?? {};
    const battle = BATTLES[level.data?.battle];
    const heading = position ? `${position}. ${level.title}` : level.title;
    const details = node('details', null, 'stage-kit');
    details.id = `stage-${level.key}`;
    const summary = node('summary');
    const screenshot = screenshots['../stage-previews/' + level.key + '.png'];
    if (screenshot) {
      const thumbnail = node('img', null, 'stage-thumbnail');
      thumbnail.src = screenshot;
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      summary.append(thumbnail);
    }
    summary.append(node('span', heading));
    details.append(summary);

    const link = node('a', heading);
    link.href = `#${details.id}`;
    link.addEventListener('click', () => { details.open = true; });
    index.append(link);

    const content = node('div', null, 'stage-content');
    if (screenshot) {
      const photo = node('figure', null, 'stage-screenshot');
      const image = node('img');
      image.src = screenshot;
      image.alt = 'Кадр игры · ' + level.title;
      image.loading = 'lazy';
      photo.append(image, node('figcaption', kit.screenshotCaption ?? 'Сцена в игре: фон, персонажи и интерфейс'));
      details.append(photo);
    }
    const cast = node('div');
    const heroes = battle ? [...battle.heroes, ...(battle.guest ? [battle.guest] : [])] : kit.heroes;
    if (heroes?.length) {
      cast.append(node('h4', battle?.guest ? 'Команда и участники сцены' : 'Персонажи'));
      const team = node('div', null, 'stage-team');
      for (const id of heroes) {
        const character = node('a');
        const surface = node('span', null, 'media game-look');
        const canvas = node('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        surface.append(canvas);
        character.append(surface, node('span', CHARACTERS[id].name));
        heroPreviews.push({ canvas, id });
        character.href = `#character-${id}`;
        team.append(character);
      }
      cast.append(team);
    }

    const npcs = battle?.enemies ?? kit.npcs;
    if (npcs?.length) {
      cast.append(node('h4', battle ? 'Противники' : 'NPC'));
      const figures = node('div', null, 'stage-npcs');
      for (const npc of npcs) {
        const figure = node('figure');
        const surface = node('div', null, 'media game-look');
        const canvas = node('canvas');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', npc.name);
        surface.append(canvas);
        const caption = battle ? `${npc.name} · ${npc.hp} HP` : npc.name;
        figure.append(surface, node('figcaption', caption));
        figures.append(figure);
        previews.push({ canvas, npc, isEnemy: Boolean(battle) });
      }
      cast.append(figures);
      if (battle) list(cast, 'Спрайты противников', npcs.map(({ id }) => id === 'elder' ? 'hero_elder' : enemyArtKey(id)));
    }

    const assets = node('div');
    const background = BACKDROPS[`../art/backgrounds/${kit.backgroundId ?? level.key}.png`];
    if (background) {
      const figure = node('figure', null, 'stage-backdrop');
      const image = node('img');
      image.src = background;
      image.alt = kit.backdrop;
      image.loading = 'lazy';
      figure.append(image, node('figcaption', kit.backdrop));
      assets.append(node('h4', 'Фон'), figure);
    } else {
      list(assets, 'Фон', kit.backdrop && [kit.backdrop]);
    }
    list(assets, 'Реквизит и интерфейс', battle ? [...battleParts, ...(kit.props ?? [])] : kit.props);
    if (level.key === 'elder') {
      const prop = node('figure', null, 'stage-prop');
      const image = node('img');
      image.src = sageHat;
      image.alt = 'Остроконечная шляпа Старца';
      prop.append(image, node('figcaption', 'Шляпа Старца в катсцене и в бою'));
      assets.append(prop);
    }
    if (level.key === 'map') {
      assets.append(node('h4', 'Объекты карты'));
      const gallery = node('div', null, 'map-assets');
      for (const [id, caption] of Object.entries(MAP_ART)) {
        const src = artUrl(id);
        if (!src) continue;
        const figure = node('figure');
        const tile = node('div', null, 'media game-look');
        const image = node('img');
        image.src = src;
        image.alt = caption;
        image.loading = 'lazy';
        tile.append(image);
        figure.append(tile, node('figcaption', caption));
        gallery.append(figure);
      }
      assets.append(gallery);
    }
    if (level.key === 'runner') {
      const runnerAssets = [
        [runnerMotion, 'Два шага бега и пригибание Султана'],
        [runnerPigeon, 'Взмах крыльев голубя'],
        [artUrl('runner_bus'), 'Городской автобус'],
        [artUrl('runner_car'), 'Легковая машина'],
      ];
      for (const [url, caption] of runnerAssets) {
        if (!url) continue;
        const figure = node('figure', null, 'stage-strip');
        const image = node('img');
        image.src = url;
        image.alt = caption;
        image.loading = 'lazy';
        figure.append(image, node('figcaption', caption));
        assets.append(figure);
      }
    }
    list(assets, 'Тексты и данные', kit.copy);
    if (battle) {
      const dialogue = [battle.intro, battle.afterCutscene, battle.outro].flatMap((lines) => lines ?? []);
      const script = node('details', null, 'stage-script');
      script.append(node('summary', 'Реплики сцены'));
      list(script, null, dialogue.map(([speaker, line]) => {
        const name = typeof speaker === 'string' ? CHARACTERS[speaker]?.name : speaker?.name;
        return name ? `${name} · ${line}` : line;
      }));
      assets.append(script);
    }
    if (level.key === 'lunch') {
      const figure = node('figure', null, 'stage-strip');
      const image = node('img');
      image.src = artUrl('prop_lunch_burger');
      image.alt = 'Бургер в трёх состояниях';
      image.loading = 'lazy';
      figure.append(image, node('figcaption', 'Целый бургер и два укуса'));
      assets.append(figure);
    }
    if (level.key === 'alley') {
      list(assets, 'Надписи на доске', [...FAREWELL_LINES, FAREWELL_ARROW]);
      const gallery = node('section', null, 'stage-statues');
      gallery.append(node('h4', 'Статуи Аллеи героев'));
      const figures = node('div', null, 'statue-grid');
      for (const { id, name, team, note } of ALLEY) {
        const figure = node('figure');
        figure.dataset.statue = id;
        const surface = node('div', null, 'media game-look');
        const url = statueImages['./art/statue_' + id + '.png'];
        if (url) {
          const image = node('img');
          image.src = url;
          image.alt = 'Статуя · ' + name;
          image.loading = 'lazy';
          surface.append(image);
        } else {
          surface.append(node('span', 'Нет спрайта'));
        }
        const caption = node('figcaption');
        caption.append(node('strong', name));
        if (note || team) caption.append(node('span', note ?? team));
        figure.append(surface, caption);
        figures.append(figure);
      }
      gallery.append(figures);
      details.append(gallery);
    }
    if (cast.childElementCount) content.append(cast);
    content.append(assets);
    details.append(content);
    const entry = node('article', null, 'stage-entry');
    const launch = node('a', 'Запустить', 'stage-launch');
    launch.href = './?testStage=' + encodeURIComponent(level.key);
    launch.setAttribute('aria-label', 'Запустить · ' + level.title);
    entry.append(details, launch);
    stages.append(entry);
    if (level.key === fromStage) {
      details.open = true;
      requestAnimationFrame(() => {
        entry.scrollIntoView({ block: 'start' });
        launch.focus({ preventScroll: true });
      });
    }
  }
  if (fromStage !== null) {
    url.searchParams.delete('fromStage');
    requestAnimationFrame(() => history.replaceState(history.state, '', url.href));
  }
  return { npcPreviews: previews, heroPreviews };
}
