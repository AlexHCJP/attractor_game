// Бои. Реплики — ЧЕРНОВИКИ: TODO заказчик.
// look: person | cigarette | iqos | puma | year. Говорящий в intro/outro:
// id персонажа, объект { name, color } или null (рассказчик).
const STUDENT = { name: 'Злой студент', color: 0xd94a4a };
const ELDER = { name: 'Вечный старец', color: 0x6c8cff };
const YEAR = { name: '2026', color: 0xff4d4d };

export const BATTLES = {
  student: {
    bg: 0x1b2433,
    heroes: ['timur', 'sultan', 'irina', 'milana'],
    enemies: [{
      id: 'student', ...STUDENT, look: 'person', hp: 170,
      attacks: [
        { name: 'Чужой код', power: 18, line: 'Это я сам написал, честно!' },
        { name: 'Перенос дедлайна', power: 14, line: 'А можно сдать в следующем году?' },
        { name: 'Всё сломалось', power: 16, line: 'У меня ничего не работает!!!' },
      ],
    }],
    intro: [[STUDENT, 'Я не сдам этот проект. И вы меня не заставите!'], ['milana', 'Заставим. С любовью.']],
    outro: [[STUDENT, 'Ладно... я перепишу. Сам.'], [null, 'Студент побеждён. Проект сдан!']],
  },
  elder: {
    bg: 0x1f1b2e,
    // Олег заходит вместе с командой, находит шляпу и становится Старцем (сцена 'hat').
    guest: 'oleg',
    cutscene: 'hat',
    heroes: ['dinara', 'rustam', 'artem'],
    enemies: [{
      id: 'elder', ...ELDER, color: 0x6c8cff, look: 'person', hat: 'prop_sage_hat', hp: 180, special: 'questions',
      attacks: [{ name: 'Разряд мудрости', power: 16, line: 'Учите матчасть!' }],
    }],
    intro: [
      [null, 'Четверо заходят в пустую аудиторию.'],
      ['oleg', 'Тихо как-то... Стоп. Это что, шляпа?!'],
    ],
    afterCutscene: [
      [ELDER, 'Я — Вечный старец. Ответьте на мои вопросы — и пройдёте.'],
      ['artem', 'Олег, это же ты.'],
      [ELDER, 'Олега здесь нет. Есть только вопросы.'],
    ],
    outro: [[ELDER, 'Вы достойны. Шляпа возвращается на полку.'], ['oleg', 'Ну что, по кофе?']],
  },
  twoStudents: {
    bg: 0x1b2b26,
    heroes: ['anton', 'nurbol', 'nikita', 'davidlee'],
    enemies: [
      { id: 'twinA', name: 'Студент «А»', color: 0xd9894a, look: 'person', hp: 110,
        attacks: [{ name: 'Списал', power: 15, line: 'У нас одинаковый код случайно!' }, { name: 'Опоздал', power: 12, line: 'Пробки!' }] },
      { id: 'twinB', name: 'Студент «Б»', color: 0xd9c84a, look: 'person', hp: 110,
        attacks: [{ name: 'Дал списать', power: 15, line: 'Это он у меня!' }, { name: 'Ушёл в чат', power: 12, line: 'Я в телеграме спросил' }] },
    ],
    intro: [[null, 'Двое из ларца, одинаковых с лица. И код у них тоже одинаковый.'], ['nikita', 'Сейчас разберёмся, кто у кого.']],
    outro: [[null, 'Оба студента пересдают. Каждый — свой код.']],
  },
  smoking: {
    bg: 0x2a2a2e,
    heroes: ['ruslan', 'timur', 'alexander'],
    enemies: [
      { id: 'cig', name: 'Сигарета', color: 0xf2f2f2, look: 'cigarette', hp: 80,
        attacks: [{ name: 'Дым', power: 14, line: 'Ещё одну, и работать...' }] },
      { id: 'iqos', name: 'Айкос', color: 0x6a6a7a, look: 'iqos', hp: 80,
        attacks: [{ name: 'Стик', power: 13, line: 'Я же не дым, я пар!' }] },
      // TODO заказчик: что такое «Пума»?
      { id: 'puma', name: 'Пума', color: 0xd04ad9, look: 'puma', hp: 80,
        attacks: [{ name: 'Затяжка', power: 15, line: 'Арбуз-мята, 6000 затяжек!' }] },
    ],
    intro: [['ruslan', 'Пять минут перерыва...'], ['timur', 'Ребята, вас окружили.'], ['alexander', 'Пора бросать. Прямо сейчас.']],
    outro: [[null, 'Курилка свободна. Лёгкие говорят спасибо.']],
  },
  boss2026: {
    bg: 0x170b14,
    heroes: ['ivan', 'dinara', 'oleg', 'dasha'],
    enemies: [{
      id: 'year', ...YEAR, look: 'year', hp: 380,
      attacks: [
        { name: 'Понедельник', power: 18, line: 'Опять понедельник!' },
        { name: 'Дедлайн', power: 22, line: 'Сдать нужно вчера!' },
      ],
      phases: [
        { atHp: 0.66, line: '2026 злится! «Вспомните автобусы и пробки!»',
          attacks: [{ name: 'Автобус', power: 24, line: 'Би-бип! Опоздали!' }, { name: 'Отключение света', power: 20, line: 'Темнота!' }] },
        { atHp: 0.33, line: '2026 в ярости! «Все документы — не те!»',
          attacks: [{ name: 'Не тот паспорт', power: 26, line: 'ОТКАЗАНО!' }, { name: 'Тысяча тикетов', power: 28, line: 'У всех подняты руки!' }] },
      ],
    }],
    intro: [
      [null, 'Весь год команда шла к этому моменту.'],
      [YEAR, 'Я — 2026! Вы не уйдёте в 2027!'],
      ['oleg', 'Все вместе. На счёт три.'],
    ],
    outro: [[YEAR, 'Нет... мои 365 дней...'], [null, '2026 побеждён!']],
  },
};
