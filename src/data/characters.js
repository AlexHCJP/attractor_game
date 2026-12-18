// Люди школы в фэнтези-образах. Подписи, классы, удары и фразы — ЧЕРНОВИКИ: TODO заказчик.
// look — костюм на фигурке (ui/figure.js). attack — обычный удар, fx — его анимация.
// skill.effect: damage — урон врагу, damageAll — урон всем врагам, multi — hits ударов по power,
// drain — урон и лечит себя на половину, heal — лечит самого раненого, healAll — лечит всех,
// shield — щит всей команде на ход врагов, stun — враг пропускает ход.
// fx.kind: shot — снаряд (glyph — ASCII-текст, иначе шарик), slash — рывок с ударом,
// bolt — молния сверху, rain — дождь снарядов на всех врагов, aura — сияние над командой.
const c = (id, name, color, look, cls, caption, attack, skill) => ({ id, name, color, look, cls, caption, attack, skill });
const shot = (color, glyph, spin = false) => ({ kind: 'shot', color, glyph, spin });
const slash = (color = 0xffffff) => ({ kind: 'slash', color });
const bolt = (color) => ({ kind: 'bolt', color });
const rain = (color, glyph) => ({ kind: 'rain', color, glyph });
const aura = (color) => ({ kind: 'aura', color });

export const CHARACTERS = Object.fromEntries([
  // Команда Attractor — в порядке знакомства (CAST ниже).
  c('dinara', 'Динара', 0xff7ab8, 'mage', 'Чародейка', 'Менеджер. Держит всё под контролем. Даже то, что не держится.',
    { name: 'Искра', fx: shot(0xff7ab8) },
    { name: 'Дедлайн', effect: 'stun', power: 1, line: 'Сдать нужно было вчера.', fx: bolt(0xff7ab8) }),
  c('anton', 'Антон', 0xf7df1e, 'mage', 'Огненный маг', 'Преподаватель JavaScript. undefined его не пугает.',
    { name: 'Огненные скобки', fx: shot(0xffa020, '{}', true) },
    { name: 'Цепочка промисов', effect: 'multi', power: 9, hits: 3, line: '.then().then().then()!', fx: shot(0xf7df1e, '=>') }),
  c('timur', 'Тимур', 0xffb23f, 'dwarf', 'Гном-кузнец', 'Саппорт. Чинит всё. Иногда даже то, что работало.',
    { name: 'Молот', fx: slash(0xffb23f) },
    { name: 'Перезагрузка', effect: 'heal', power: 35, line: 'А ты пробовал выключить и включить?', fx: aura(0xffb23f) }),
  c('oleg', 'Олег', 0x6c8cff, 'wizard', 'Мудрый волшебник', 'Саппорт. Знает ответ на любой вопрос. И задаст его тебе.',
    { name: 'Разряд знаний', fx: bolt(0xbfd0ff) },
    { name: 'Код-ревью', effect: 'damage', power: 26, line: 'Давай-ка посмотрим, что ты тут написал...', fx: bolt(0xffffff) }),
  c('ivan', 'Иван', 0x7ad46a, 'king', 'Король', 'Директор. Одним взглядом превращает хаос в план.',
    { name: 'Королевский меч', fx: slash(0xffe066) },
    { name: 'Приказ', effect: 'shield', power: 14, line: 'Спокойно. Работаем по плану.', fx: aura(0xffe066) }),
  c('nurbol', 'Нурбол', 0x5fd38a, 'elf', 'Эльф-лучник', 'Преподаватель. Объяснит рекурсию, объясняя рекурсию.',
    { name: 'Стрела', fx: shot(0xd8c08a, '->') },
    { name: 'Рекурсия', effect: 'multi', power: 6, hits: 4, line: 'Чтобы понять рекурсию, надо понять рекурсию.', fx: shot(0x5fd38a, '->') }),
  c('sultan', 'Султан', 0xe0a050, 'dwarf', 'Гном-воин', 'Саппорт. Отвечает раньше, чем ты нажал «отправить».',
    { name: 'Клубника', fx: shot(0xe04453) },
    { name: 'Тикет закрыт', effect: 'heal', power: 30, line: 'Решено. Следующий!', fx: aura(0xe0a050) }),
  c('artem', 'Артём', 0x3776ab, 'druid', 'Друид-змеезаклинатель', 'Преподаватель AI и Python. Нейросеть уже спросила у него совета.',
    { name: 'Укус питона', fx: shot(0x4fd04f, 'py') },
    { name: 'Нейросеть', effect: 'damageAll', power: 18, line: 'Модель обучена. Предсказываю ваше поражение.', fx: rain(0x7fd4ff, '01') }),
  c('dasha', 'Дарья', 0xff6f61, 'elf', 'Эльфийка-торговка', 'Продажи. Продаст курс даже тому, кто зашёл спросить дорогу.',
    { name: 'Прайс-лист', fx: shot(0xffffff, '%', true) },
    { name: 'Скидка', effect: 'healAll', power: 18, line: 'Только сегодня — здоровье всем со скидкой!', fx: aura(0xff6f61) }),
  c('irina', 'Ирина', 0xd88cff, 'healer', 'Жрица света', 'Саппорт. Найдёт любой пароль, кроме своего.',
    { name: 'Луч света', fx: bolt(0xfff6a0) },
    { name: 'Сброс пароля', effect: 'heal', power: 32, line: 'Новый пароль на почте. Не теряй.', fx: aura(0xfff6a0) }),
  c('alexander', 'Александр', 0xc0c0d8, 'ranger', 'Следопыт', 'Преподаватель. Всегда на связи. Особенно в курилке.',
    { name: 'Кинжал', fx: shot(0xdddddd, '-', true) },
    { name: 'Мозговой штурм', effect: 'stun', power: 1, line: 'Есть идея. Слушайте все.', fx: bolt(0xc0c0ff) }),
  c('rustam', 'Рустам', 0x3fd0c9, 'goblin', 'Гоблин-инженер', 'Саппорт. Спокоен, как продакшн в пятницу вечером.',
    { name: 'Бомбочка', fx: shot(0x333333, null, true) },
    { name: 'Удалёнка', effect: 'drain', power: 24, line: 'Подключаюсь к тебе удалённо. Не шевелись.', fx: bolt(0x3fd0c9) }),
  c('milana', 'Милана', 0xff9ec7, 'fairy', 'Фея', 'Саппорт. Разговорит даже студента, который «просто смотрит».',
    { name: 'Пыльца', fx: rain(0xffd0f0, '*') },
    { name: 'Поддержка', effect: 'healAll', power: 15, line: 'Ребята, всё получится, я рядом!', fx: aura(0xff9ec7) }),
  c('nikita', 'Никита', 0x8ab4ff, 'knight', 'Рыцарь', 'Преподаватель. Домашку проверяет быстрее, чем её списывают.',
    { name: 'Меч', fx: slash() },
    { name: 'Контрольная', effect: 'stun', power: 1, line: 'Убрали телефоны. Контрольная.', fx: bolt(0x8ab4ff) }),
  c('davidlee', 'David Lee', 0x60e0e0, 'mage', 'Маг-полиглот', 'Преподаватель. Говорит на трёх языках и пяти языках программирования.',
    { name: 'Заклинание', fx: shot(0x60e0e0, '</>') },
    { name: 'Live coding', effect: 'damageAll', power: 16, line: 'Смотрите, пишу без подготовки.', fx: rain(0x60e0e0, ';') }),
  c('nurasyl', 'Нурасыл', 0xa0e060, 'knight', 'Паладин', 'Преподаватель! Именно с восклицательным знаком!',
    { name: 'Священный удар', fx: slash(0xfff6a0) },
    { name: 'Энтузиазм', effect: 'shield', power: 12, line: 'Мы это сделаем!', fx: aura(0xa0e060) }),

  // Не в списке команды, но есть в уровнях: TODO заказчик — кто они.
  c('ruslan', 'Руслан', 0xb06cff, 'orc', 'Орк-разбойник', 'Знает, где лежит любой файл. И любой ключ.',
    { name: 'Дубина', fx: slash(0xb06cff) },
    { name: 'Деплой', effect: 'drain', power: 26, line: 'Выкатываю в прод. Держитесь.', fx: bolt(0xb06cff) }),
  c('sasha', 'Саша', 0x4fc3ff, 'halfling', 'Полурослик-гонец', 'Никогда не опаздывает. Почти никогда.',
    { name: 'Праща', fx: shot(0x999999) },
    { name: 'Спринт', effect: 'multi', power: 9, hits: 3, line: 'Я уже бегу!', fx: slash(0x4fc3ff) }),
  c('zhanna', 'Жанна', 0xf2a2e8, 'healer', 'Ведунья', 'Помнит каждого студента по имени.',
    { name: 'Оберег', fx: shot(0xf2a2e8) },
    { name: 'Мотивация', effect: 'healAll', power: 15, line: 'Вы справитесь, я в вас верю!', fx: aura(0xf2a2e8) }),
  c('kirill', 'Кирилл', 0x9be15d, 'goblin', 'Гоблин-гонец', 'Отвечает в чате быстрее, чем ты допишешь вопрос.',
    { name: 'Камешек', fx: shot(0x9be15d) },
    { name: 'Быстрый ответ', effect: 'damage', power: 22, line: 'Уже ответил в чате.', fx: shot(0x9be15d, '>>') }),
  c('nastya', 'Настя', 0xffd23f, 'elf', 'Эльфийка-разведчица', 'Найдёт выход из любой ситуации. И вход тоже.',
    { name: 'Стрела', fx: shot(0xd8c08a, '->') },
    { name: 'План Б', effect: 'shield', power: 14, line: 'У меня есть запасной план.', fx: aura(0xffd23f) }),
].map((x) => [x.id, x]));

/** First letters of the first two words: «Анна Ли» → «АЛ». */
export const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

/** The people met in the intro, in order. */
export const MAP_PARTY = ['timur', 'dinara', 'sultan', 'ivan'];

export const CAST = ['dinara', 'anton', 'timur', 'oleg', 'ivan', 'nurbol', 'sultan', 'artem', 'dasha', 'irina', 'alexander', 'rustam', 'milana', 'nikita', 'davidlee', 'nurasyl'];
