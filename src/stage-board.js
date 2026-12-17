import { LEVELS } from './data/levels.js';
import { BATTLES } from './data/battles.js';
import { ALLEY } from './data/alley.js';
import { CAST, CHARACTERS } from './data/characters.js';
import { ITEMS } from './data/items.js';
import { COURSES, FAKE_COURSES, NAMES, RULES_TEXT } from './data/passport.js';
import { QUESTIONS } from './data/questions.js';

const inventory = ITEMS.map(({ name, count }) => `${name} ×${count}`);
const battleParts = ['Шкалы здоровья', 'Меню действий', 'Эффекты атак', ...inventory];
const assetIds = { twinA: 'student_a', twinB: 'student_b', cig: 'cigarette', year: 'year2026' };
const sceneKits = {
  map: { backdrop: 'Карта мира', heroes: ['sasha'], props: ['Точки этапов', 'Дороги', 'Река и мост', 'Замок', 'Дома', 'Иконки этапов'] },
  intro: { backdrop: 'Класс школы', heroes: CAST, props: ['Доска', 'Метки знакомства', 'Счётчик встреч'] },
  runner: { backdrop: 'Улица Алматы', heroes: ['sasha'], props: ['Машины', 'Автобусы', 'Листовки', 'Дорога', 'Вход в школу', 'Счётчик пути'] },
  student: { backdrop: 'Коридор школы' },
  elder: { backdrop: 'Пустая аудитория', props: ['Шляпа старца', 'Превращение Олега', 'Панель вопросов'], copy: [`Вопросы старца в коде: ${QUESTIONS.length} (черновик)`] },
  blackout: { backdrop: 'Офис без света', heroes: ['oleg', 'dasha', 'ivan', 'sultan'], props: ['Столы', 'Фонарь', 'Счётчик', 'Записки', 'Панель с комбинацией'] },
  twoStudents: { backdrop: 'Компьютерный класс', backgroundId: 'twins' },
  lunch: { backdrop: 'Офисная кухня', heroes: ['oleg', 'dinara', 'timur', 'rustam', 'anton', 'ivan', 'dasha', 'artem'], props: ['Стол', 'Бутерброды', 'Ритм-дорожка', 'Метки попадания'] },
  passport: {
    backdrop: 'Приёмная комиссия',
    npcs: [{ name: 'Абитуриент', color: 0xd94a4a }],
    props: ['Стойка', 'Стеклянная перегородка', 'Паспорт', 'Кнопки «Принять» и «Отклонить»'],
    copy: [`Имена абитуриентов: ${NAMES.join(', ')}`, `Курсы: ${COURSES.join(', ')}`, `Ложные курсы: ${FAKE_COURSES.join(', ')}`, ...RULES_TEXT],
  },
  smoking: { backdrop: 'Курилка за зданием', props: ['Эффекты дыма'] },
  support: {
    backdrop: 'Комната саппорта',
    npcs: [{ name: 'Преподаватель', color: 0x444466 }, { name: 'Студент', color: 0x4fc3ff }],
    props: ['Четыре аудитории', 'Экраны', 'Парты', 'Поднятые руки', 'Проблемы с трансляцией', 'Таймер смены'],
  },
  alley: {
    backdrop: 'Аллея ночью', heroes: ['dasha'],
    props: ['Дорожка', 'Фонари', 'Таблички', 'Портреты с инициалами'],
    copy: ALLEY.map(({ characterId, text }) => `${CHARACTERS[characterId].name} · ${text}`),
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
  const levels = [{ key: 'map', title: 'Карта мира' }, ...LEVELS];
  for (const [position, level] of levels.entries()) {
    const kit = sceneKits[level.key] ?? {};
    const battle = BATTLES[level.data?.battle];
    const heading = position ? `${position}. ${level.title}` : level.title;
    const details = node('details', null, 'stage-kit');
    details.id = `stage-${level.key}`;
    details.append(node('summary', heading));
    details.open = position === 1 || location.hash === `#${details.id}`;

    const link = node('a', heading);
    link.href = `#${details.id}`;
    link.addEventListener('click', () => { details.open = true; });
    index.append(link);

    const content = node('div', null, 'stage-content');
    const cast = node('div');
    const heroes = battle ? [...battle.heroes, ...(battle.guest ? [battle.guest] : [])] : kit.heroes;
    if (heroes?.length) {
      cast.append(node('h4', battle?.guest ? 'Команда и участники сцены' : 'Персонажи'));
      const team = node('div', null, 'stage-links');
      for (const id of heroes) {
        const character = node('a', CHARACTERS[id].name);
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
      if (battle) list(cast, 'Отдельные спрайты для подготовки', npcs.map(({ id }) => `enemy_${assetIds[id] ?? id}`));
    }

    const assets = node('div');
    list(assets, 'Фон', kit.backdrop && [`${kit.backdrop} · bg_${kit.backgroundId ?? level.key} · отрисовка в сцене`]);
    list(assets, 'Реквизит и интерфейс', battle ? [...battleParts, ...(kit.props ?? [])] : kit.props);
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
    if (cast.childElementCount) content.append(cast);
    content.append(assets);
    details.append(content);
    stages.append(details);
  }
  return previews;
}
