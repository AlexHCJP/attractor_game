# Attractor: Победить 2026

Пиксельная JRPG-игра для корпоратива школы Attractor (18.12.2026). Один игрок,
клавиатура или DualSense, экран 480×270 с масштабированием, все тексты на русском.
Сотрудники школы — герои в фэнтези-классах (маг, гном, эльф, гоблин…), враги —
студенты, «Вечный старец», курилка и босс «2026».

## Запуск

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # vitest, чистая логика
npm run build    # dist/
```

## Доска персонажей

В Windows дважды щёлкни [start-board.cmd](start-board.cmd). Скрипт запустит сервер
в консоли и откроет доску в браузере. Чтобы остановить сервер, закрой консоль
или нажми в ней Ctrl+C.

Из терминала также можно выполнить `npm run dev` и открыть [доску](http://127.0.0.1:5173/characters.html).
На доске есть фото, все доступные позы, фигурки без спрайтов и наборы по этапам. Миниатюры этапов показывают кадры из игры. В раскрытой карточке видны крупный кадр, игровые фигурки участников, NPC, фоны, реквизит и тексты.
«Запустить» открывает этап напрямую. Кнопка «Назад к этапу» в игре возвращает
к его карточке. Прогресс такого запуска хранится в памяти до закрытия игры.
Ручка в заголовке карточки и кнопки со стрелками меняют порядок. Браузер запоминает
его локально.

Новые персонажи из `src/data/characters.js` появляются автоматически. Чтобы добавить
референс, положи `photos/<id>.png` (подойдут также JPG и WebP). Как добавить спрайт,
описано в [инструкции](docs/CHATGPT_SPRITES.md). Доска доступна через dev-сервер.
Сборка игры не включает страницу доски и фотографии.

## Управление

| Действие | Клавиатура | DualSense |
|---|---|---|
| Движение / меню | стрелки, WASD | крестовина |
| Выбрать | Enter, Space | ✕ |
| Назад | Esc, Backspace | ○ |
| Пауза | P | Options |

**Админ-режим:** нажать Tab 10 раз подряд — на карте можно ходить на любой уровень,
в заголовке появится `[АДМИН]`. Повторить, чтобы выключить.

Прогресс хранится в `localStorage`: `attractor2026.progress` (`{level: N}`) и
`attractor2026.admin`. Сброс — очистить их в DevTools.

## Устройство

Правило: логика в `src/core` — чистые функции с тестами в `test/`; сцены только рисуют.

```
src/main.js        Phaser-конфиг, BootScene (грузит арт), Tab×10 → админ
src/core/          логика без Phaser
  battle.js        пошаговый бой: атаки, навыки (damage, stun, heal, healAll,
                   shield, damageAll, multi, drain), ход врагов
  flow.js          completeLevel: сохранение, переход на карту / следующий уровень
  map.js           точки карты (MAP_POINTS) и шаг по ним
  save.js, admin.js  localStorage
  input.js         клавиатура + геймпад как единые действия
  runner.js, blackout.js, lunch.js, passport.js, support.js — мини-игры
src/data/
  levels.js        порядок уровней (13 штук) — главный список игры
  characters.js    все персонажи: класс, внешний вид, личная атака и навык
  battles.js       составы боёв, враги, реплики, катсцены
  questions.js     вопросы старца (ЗАГЛУШКИ — нужны настоящие)
src/scenes/        по сцене на тип уровня + MapScene (карта мира) + system.js
                   (Title, Pause, Defeat)
src/ui/
  figure.js        рисует персонажа: спрайт, если есть, иначе костюм из прямоугольников
  art.js           загрузка спрайтов по src/art/manifest.json
src/art/           готовые спрайты (PNG) + manifest.json
```

### Как добавить сотрудника

1. `src/data/characters.js` — строка `c(id, name, color, look, cls, caption, attack, skill)`.
   `look` — один из костюмов в `src/ui/figure.js` (`costume`).
2. Добавить `id` в `CAST` (комната знакомства) и/или в `heroes` боя в `battles.js`.
3. Обновить `test/characters.test.js`, прогнать `npm test`.

### Спрайты

Если в `src/art/manifest.json` есть `anim_<id>` (или `hero_<id>`), персонаж рисуется
спрайтом, иначе — костюмом из прямоугольников. Анимационная полоска — 5 кадров:
`0 idle, 1 замах, 2 атака, 3 удар по нему, 4 победа` (`POSE` в `src/ui/art.js`).

Спрайты сгенерированы в Gemini (веб, Nano Banana) по фото из Telegram-группы
сотрудников, на пурпурном фоне `#FF00FF`, затем порезаны скриптом:

```sh
python3 scripts/cut_sheet.py <картинка> anim_<id> --strip 5 --height 80
```

Скрипт убирает фон, делит полоску на 5 кадров, выравнивает ноги и масштаб и
дописывает запись в `manifest.json`. Нужен Python 3 + Pillow. `scripts/take.sh` —
то же самое для последнего скриншота Chrome (путь к папке скриншотов там захардкожен
под машину автора). Исходники картинок лежат в `art_raw/`, фото сотрудников — в `photos/`.

**Как доделать остальные спрайты через ChatGPT — `docs/CHATGPT_SPRITES.md`.**

Шаблон промпта (без имён людей):

> New character in exactly the same style as the previous ones (16-bit SNES-era JRPG
> chibi pixel art, same pixel scale and proportions). Base the face on the person in
> the attached photo… Costume: …. Create an animation frame strip: one horizontal row
> of 5 frames…, all facing right, same size, feet on the same baseline: 1) idle;
> 2) wind-up: …; 3) attack: …; 4) hurt: recoiling backwards, wincing; 5) victory: ….
> Plain flat solid magenta #FF00FF background, no shadows, no ground, no text, no numbers.

Gemini иногда отказывает на фото женщин — тогда описать внешность словами без фото.
`scripts/gen_art.py` содержит промпты для всех героев, врагов и 14 фонов, но
работает через `gemini-api` CLI, которому на бесплатном тарифе генерация картинок
недоступна.

## Состояние на 17.12.2026

Готово: все 13 уровней, карта мира, админ-режим, личные атаки и классы у всех
16 сотрудников, анимации боя (выход героев, дыхание, замах/атака/урон/победа),
катсцена со шляпой у старца.

Спрайты есть: anton, dinara, timur, oleg, ivan, nurbol, sultan, artem, alexander,
rustam, milana. Остальные пока рисуются костюмами.

### TODO

- Спрайты: nikita (рыцарь), davidlee (маг-полиглот, заклинание `</>`), nurasyl
  (паладин), dasha (эльфийка-торговка, фото нет), irina (жрица света, фото нет);
  дополнительные ruslan, sasha, zhanna, kirill, nastya.
- Враги (student, elder, student_a/b, cigarette, iqos, puma, year2026) и фоны
  уровней — промпты есть в `scripts/gen_art.py`; подключить в сцены.
- Проверить размер спрайтов в бою (`HERO_SCALE` в BattleScene, коэффициент 1.3 в
  `spriteFigure`) и в комнате знакомства.
- Настоящие 5 вопросов старца (Олега) — `src/data/questions.js`.
- Уточнить, кто такие Руслан, Саша, Жанна, Кирилл, Настя (сейчас статисты).

Документы проектирования: `docs/superpowers/specs/` и `docs/superpowers/plans/`.
