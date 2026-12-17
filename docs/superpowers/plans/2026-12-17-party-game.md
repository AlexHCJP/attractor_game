# Attractor «Победить 2026» — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Браузерная пиксельная игра из 13 сцен (знакомство, 11 уровней, финал) к корпоративу 18.12.2026.

**Architecture:** Phaser 3 сцены поверх тонкого ядра на чистом JS: ввод (действия), сохранение, ход уровней, движок боя и логика мини-игр — чистые функции с тестами vitest; сцены только рисуют и вызывают ядро. Весь контент (персонажи, бои, вопросы, тексты) — в `src/data/`, чтобы заказчик правил тексты без кода.

**Tech Stack:** Phaser 3 (последний 3.x), Vite, vitest, JavaScript (ES modules). Без других зависимостей.

**Spec:** `docs/superpowers/specs/2026-12-17-party-game-design.md`

## Global Constraints

- Внутреннее разрешение 480×270, `pixelArt: true`, масштаб `Phaser.Scale.FIT` + `autoCenter`, CSS `image-rendering: pixelated`.
- Все тексты на русском. Шрифт — «Press Start 2P» (OFL, есть кириллица) из npm-пакета `@fontsource/press-start-2p`, Vite кладёт его в сборку; без CDN. Размер 8 px (кратно сетке).
- Ничего не грузится из сети: `npm run build` → `dist/` открывается через `npx vite preview` без интернета.
- Действия ввода: `up, down, left, right, confirm, cancel, pause`. Клавиатура: стрелки/WASD, Enter/Space, Esc/Backspace, P. Геймпад (стандартная раскладка): крестовина/левый стик, кнопка 0 (✕), 1 (○), 9 (Options).
- Подсказки на экране — по последнему использованному устройству: `Enter`/`Esc` или `✕`/`○`.
- Отключение геймпада → пауза.
- Поражение: «Ещё раз» → перезапуск уровня; после 3 поражений подряд на уровне — «Пропустить».
- Сохранение: ключ `localStorage` `attractor2026.progress` = `{ level: number }`.
- Персонажи — заглушки: фигурка 16×24 своего цвета + имя; в диалоге/бою плашка 32×32 с инициалами.
- Секретное меню ведущего: на титуле набрать `2027` — открывается список всех уровней.
- Длительность уровня 1–2 минуты; обед ~10 секунд.
- Коммиты делать только по просьбе пользователя (правило сессии) — шагов «commit» в плане нет.

## Review Focus

1. Геймпад подключён после старта / отключён в бою — подсказки меняются, игра встаёт на паузу, ничего не падает. → тест в Task 1 (`input.test.js`, `lastDevice`).
2. Повторное нажатие confirm во время анимации боя/печати диалога не даёт двойной ход и не пропускает реплику целиком. → тест в Task 3 (`battle.test.js`, ход вне фазы игнорируется).
3. Всё здоровье героя на нуле — герой пропускается в очереди, меню не открывается для мёртвого. → тест в Task 3.
4. Испорченный `localStorage` (не JSON, чужие данные) — игра стартует с начала, не падает. → тест в Task 1.
5. Уровень 9: одновременно много проблем, нажатие на уже сгоревшую/решённую — ничего не ломает и не считается дважды. → тест в Task 8.

---

### Task 1: Каркас, ввод, сохранение, ход уровней, титул

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.js`
- Create: `src/core/input.js`, `src/core/save.js`, `src/core/flow.js`
- Create: `src/scenes/BootScene.js`, `src/scenes/TitleScene.js`, `src/scenes/LevelSelectScene.js`, `src/scenes/DefeatScene.js`, `src/scenes/PauseScene.js`
- Create: `src/data/levels.js`
- Test: `test/input.test.js`, `test/save.test.js`, `test/flow.test.js`

**Interfaces:**
- Produces:
  - `src/data/levels.js`: `export const LEVELS = [{ key: string, scene: string, title: string, data?: object }]` — 13 записей по порядку спеки (0 знакомство … 12 финал); `scene` — ключ сцены Phaser (`'Intro'`, `'Runner'`, `'Battle'`, `'Blackout'`, `'Lunch'`, `'Passport'`, `'Support'`, `'Alley'`, `'Finale'`), `data` — параметры (для боёв `{ battle: 'student' }` и т.п.).
  - `src/core/input.js`: `mapKey(code: string) => Action|null`, `mapButton(index: number) => Action|null`, `class Input { constructor(scene); isDown(a); justPressed(a); lastDevice: 'keyboard'|'gamepad'; label(a) => string; onDisconnect(cb) }`.
  - `src/core/save.js`: `load(storage = localStorage) => { level: number }` (по умолчанию `{level:0}`), `save(progress, storage = localStorage)`, `reset(storage)`.
  - `src/core/flow.js`: `startLevel(scene: Phaser.Scene, index: number)`, `completeLevel(scene, index)` (сохраняет `index+1`, запускает следующий), `failLevel(scene, index)` → сцена `Defeat` с `{ index, canSkip }`; `defeats(index) => number`, `recordDefeat(index) => number`, `clearDefeats(index)` (счётчик в памяти). `canSkip = recordDefeat(index) >= 3`.
  - Каждая сцена уровня получает в `init(data)` поле `data.index` и вызывает `completeLevel(this, data.index)` / `failLevel(this, data.index)`.

- [ ] **Step 1: Scaffold** — `npm create vite@latest` (vanilla), `npm i phaser`, `npm i -D vitest`; скрипт `"test": "vitest run"`. `index.html`: чёрный фон, `#game`, CSS `image-rendering: pixelated`. `npm i @fontsource/press-start-2p`, импорт в `main.js`, дождаться `document.fonts.load('8px "Press Start 2P"')` до старта игры.
- [ ] **Step 2: Failing tests**

```js
// test/input.test.js
expect(mapKey('ArrowUp')).toBe('up'); expect(mapKey('KeyW')).toBe('up');
expect(mapKey('Enter')).toBe('confirm'); expect(mapKey('Space')).toBe('confirm');
expect(mapKey('Escape')).toBe('cancel'); expect(mapKey('KeyP')).toBe('pause');
expect(mapKey('KeyQ')).toBe(null);
expect(mapButton(0)).toBe('confirm'); expect(mapButton(1)).toBe('cancel');
expect(mapButton(9)).toBe('pause'); expect(mapButton(12)).toBe('up');
// test/save.test.js  (fake storage = Map-обёртка с getItem/setItem/removeItem)
expect(load(empty)).toEqual({ level: 0 });
save({ level: 4 }, s); expect(load(s)).toEqual({ level: 4 });
s.setItem('attractor2026.progress', 'not json'); expect(load(s)).toEqual({ level: 0 });
s.setItem('attractor2026.progress', '{"level":"x"}'); expect(load(s)).toEqual({ level: 0 });
// test/flow.test.js
expect(recordDefeat(2)).toBe(1); recordDefeat(2); expect(recordDefeat(2)).toBe(3);
clearDefeats(2); expect(defeats(2)).toBe(0);
```

- [ ] **Step 3: Run** `npm test` — FAIL (модули не найдены).
- [ ] **Step 4: Implement** `input.js`, `save.js`, `flow.js`; `Input` слушает `keydown` и `scene.input.gamepad` (в конфиге `input: { gamepad: true }`), стик — порог 0.5; `lastDevice` меняется на последнее нажатие; `label('confirm')` → `'Enter'` / `'✕'`.
- [ ] **Step 5: Сцены** — `TitleScene`: «Победить 2026», пункты «Продолжить» (если `level>0`), «Новая игра»; набор `2027` → `LevelSelect` (список `LEVELS`). `PauseScene` поверх по `pause` или отключению геймпада: «Продолжить», «Звук вкл/выкл», «В меню». `DefeatScene`: «Ещё раз» / «Пропустить» (если `canSkip`). Пока все уровни в `LEVELS` указывают на временную сцену-заглушку `Stub` с текстом названия и «confirm — пройти».
- [ ] **Step 6: Verify** `npm test` PASS; `npm run dev` — титул, «Новая игра», проход заглушек по `Enter`, перезагрузка → «Продолжить» с того же уровня, `2027` открывает выбор уровня, геймпад: `✕` работает и подсказки меняются.

### Task 2: Заглушки персонажей, диалоги, знакомство (уровень 0)

**Files:**
- Create: `src/data/characters.js`, `src/ui/figure.js`, `src/ui/dialog.js`, `src/ui/menu.js`, `src/scenes/IntroScene.js`
- Test: `test/characters.test.js`

**Interfaces:**
- Consumes: `Input` (Task 1), `completeLevel`.
- Produces:
  - `CHARACTERS: Record<id, { id, name, color: number, caption: string, skill: { name, effect: 'damage'|'heal'|'healAll'|'shield'|'stun', power: number, line: string } }>` — Олег, Динара, Тимур, Рустам, Руслан, Иван, Даша, Саша, Александр, Жанна, Кирилл, Настя; подписи и умения — черновые, помечены `// TODO заказчик`.
  - `initials(name) => string` (`'Саша' → 'С'`, `'Анна Ли' → 'АЛ'`).
  - `drawFigure(scene, x, y, character) => Phaser.GameObjects.Container` (16×24 + имя под ним), `drawPortrait(scene, x, y, character)` (32×32 плашка с инициалами).
  - `class Dialog { constructor(scene, input); async say(characterId|null, text): Promise<void> }` — печать по буквам ~40 симв/с; confirm во время печати допечатывает, второй — закрывает.
  - `class Menu { constructor(scene, input, x, y, items: string[]); async choose(): Promise<number> }` (cancel → `-1`).
- [ ] **Step 1: Failing test** — `initials('Саша')==='С'`, `initials('Анна Ли')==='АЛ'`; у каждого персонажа есть `name`, `color`, `skill.effect` из допустимого набора.
- [ ] **Step 2:** `npm test` — FAIL. **Step 3:** реализовать. **Step 4:** `npm test` — PASS.
- [ ] **Step 5: IntroScene** — комната (пол/стены прямоугольниками), фигурки в ряд; стрелками выбирать, confirm — персонаж представляется (`Dialog.say`). Кнопка «Дальше» активна сразу (можно пролистать). Без проигрыша.
- [ ] **Step 6: Verify** вручную: печать допечатывается по confirm, двойное нажатие не пропускает следующую реплику.

### Task 3: Движок боя и бои 2, 5, 8, 11

**Files:**
- Create: `src/core/battle.js`, `src/data/battles.js`, `src/data/items.js`, `src/scenes/BattleScene.js`
- Test: `test/battle.test.js`

**Interfaces:**
- Consumes: `CHARACTERS`, `Menu`, `Dialog`, `drawFigure`, `completeLevel/failLevel`.
- Produces:
  - `BATTLES: Record<key, { title, heroes: id[], enemies: [{ id, name, color, hp, attacks: [{ name, power, line }], special?: 'questions' }], intro: string[], phases?: [{ atHp: number, line: string, attacks: [...] }] }>` — ключи `student`, `elder`, `twoStudents`, `smoking`, `boss2026`.
  - `ITEMS: [{ id, name, effect: 'heal'|'healAll', power, count }]` — Кофе (heal 30, 3), Пончик (healAll 15, 2).
  - `createBattle(def, characters, items, rng = Math.random) => state` где `state = { heroes:[{id,name,hp,maxHp:100,shield:0,stunnedTurns:0}], enemies:[{...,hp,maxHp}], items, turn: { side:'heroes'|'enemies', index }, phase: 'choose'|'resolving'|'won'|'lost', log: string[] }`.
  - `act(state, action) => state` (иммутабельно), `action = { type: 'attack'|'skill'|'item', target?: number, item?: string }`; действует текущий живой герой; удар 10–14 урона; после последнего героя — ход врагов. `enemyTurn(state) => state`. В неверной фазе `act` возвращает state без изменений.
  - `isOver(state) => 'won'|'lost'|null`.
- [ ] **Step 1: Failing tests**

```js
const s0 = createBattle(BATTLES.student, CHARACTERS, ITEMS, () => 0);
expect(s0.heroes).toHaveLength(4); expect(s0.phase).toBe('choose');
const s1 = act(s0, { type: 'attack', target: 0 });
expect(s1.enemies[0].hp).toBe(s0.enemies[0].hp - 10);       // rng 0 → минимальный урон
expect(act({ ...s1, phase: 'resolving' }, { type: 'attack', target: 0 })).toEqual({ ...s1, phase: 'resolving' });
// мёртвый герой пропускается
const dead = { ...s0, heroes: s0.heroes.map((h, i) => i === 1 ? { ...h, hp: 0 } : h) };
expect(act(dead, { type: 'attack', target: 0 }).turn.index).toBe(2);
// предмет
const healed = act({ ...s0, heroes: s0.heroes.map(h => ({ ...h, hp: 50 })) }, { type: 'item', item: 'coffee' });
expect(healed.heroes[0].hp).toBe(80); expect(healed.items.find(i => i.id === 'coffee').count).toBe(2);
// shield поглощает урон врага, stun пропускает ход врага
// победа и поражение
expect(isOver({ ...s0, enemies: s0.enemies.map(e => ({ ...e, hp: 0 })) })).toBe('won');
expect(isOver({ ...s0, heroes: s0.heroes.map(h => ({ ...h, hp: 0 })) })).toBe('lost');
// фазы босса: при hp <= atHp меняются attacks и пишется line в log
```

- [ ] **Step 2:** FAIL. **Step 3:** реализовать `battle.js`. **Step 4:** PASS.
- [ ] **Step 5: BattleScene** (`init({ index, battle })`) — герои слева, враги справа, полоски HP, меню «Удар / Умение / Предмет», выбор цели стрелками; во время анимации (`phase:'resolving'`) ввод игнорируется; фразы умений и атак — через `Dialog`. Победа → `completeLevel`, поражение → `failLevel`.
- [ ] **Step 6: Data** — `student` (злой студент, hp ~120), `twoStudents` (2 × ~80, 4 других героя), `smoking` (Руслан, Тимур, Александр против Сигареты, Айкоса, «Пумы»), `boss2026` (все, ~300 hp, 3 фазы: 66% и 33%, атаки с отсылками к прошлым уровням: «Автобус», «Отключение света», «Паспорт не тот»). Подобрать числа так, чтобы бой шёл 1–2 минуты.
- [ ] **Step 7: Verify** — пройти каждый бой вручную; проиграть специально → «Ещё раз», 3 раза → «Пропустить».

### Task 4: Вечный старец (уровень 3)

**Files:**
- Create: `src/data/questions.js`
- Modify: `src/core/battle.js`, `src/scenes/BattleScene.js`
- Test: `test/battle.test.js`

**Interfaces:**
- Consumes: Task 3.
- Produces: `QUESTIONS: [{ q: string, answers: string[], correct: number }]` (5 черновых вопросов по программированию, `// TODO заказчик`); `answerQuestion(state, correct: boolean) => state` — верно: Олегу 30 урона, неверно: каждому герою 15. Враг с `special:'questions'` в свой ход задаёт следующий вопрос вместо атаки; BattleScene показывает вопрос и `Menu` с вариантами.
- [ ] **Step 1: Failing test** — `answerQuestion(s, true)` снижает hp Олега на 30; `answerQuestion(s, false)` снижает hp каждого живого героя на 15; после 5 вопросов Олег атакует обычными атаками.
- [ ] **Step 2–4:** FAIL → реализовать → PASS.
- [ ] **Step 5: Verify** вручную: Олег «надевает шляпу» (реплика + шляпа-прямоугольник на фигурке), вопросы идут по одному.

### Task 5: Раннер «Опоздание» (уровень 1)

**Files:**
- Create: `src/scenes/RunnerScene.js`, `src/core/runner.js`
- Test: `test/runner.test.js`

**Interfaces:**
- Produces: `nextObstacle(distance: number, rng) => { kind: 'car'|'bus'|'flyer', gap: number }` — gap в пикселях между препятствиями 160–260, уменьшается с дистанцией; `flyer` не раньше 20% пути. `FINISH = 4000` px (≈ 70 с при скорости, растущей 180→260 px/с).
- [ ] **Step 1: Failing test** — для `distance < 800` никогда не `flyer`; все `gap` в [160, 260]; gap при `distance=3500` в среднем меньше, чем при `0`.
- [ ] **Step 2–4:** FAIL → реализовать → PASS.
- [ ] **Step 5: Scene** — Arcade physics; Саша-фигурка, прыжок (`up`/`confirm`), пригнуться (`down`, высота 12); машины/автобусы на земле, летящие «пшечки» на высоте головы (заглушка-птичка, `// TODO уточнить у заказчика`); параллакс: горы (2 слоя силуэтов) и город; полоса прогресса до школы. Столкновение → `failLevel`; финиш → школа, `completeLevel`.
- [ ] **Step 6: Verify** — пробежка проходится за ~70 с, пригнуться спасает от летящих.

### Task 6: Отключение света (уровень 4) и Обед (уровень 6)

**Files:**
- Create: `src/core/blackout.js`, `src/scenes/BlackoutScene.js`, `src/core/lunch.js`, `src/scenes/LunchScene.js`
- Test: `test/blackout.test.js`, `test/lunch.test.js`

**Interfaces:**
- Produces:
  - `makeCode(rng) => number[]` — 4 цифры 0–9; `checkCode(code, guess) => { exact: number, near: number }` (как «быки и коровы»); `solved(code, guess) => boolean`.
  - `score(beats: number[], taps: number[], window = 0.12) => number` — сколько нажатий попали в окно ±window сек от доли; одно нажатие засчитывается максимум одной доле.
- [ ] **Step 1: Failing tests** — `checkCode([1,2,3,4],[1,3,2,9])` → `{exact:1, near:2}`; `solved` только при полном совпадении; повторяющиеся цифры не дают лишних `near`. `score([1,2,3],[1.05,2.5,3.1,3.11])===2`.
- [ ] **Step 2–4:** FAIL → реализовать → PASS.
- [ ] **Blackout scene:** экран гаснет, щиток со счётчиком на 4 цифры (вверх/вниз меняют цифру, влево/вправо — разряд, confirm — проверить), после проверки — лампочки exact/near; фонарик (круглая маска) по комнате освещает записки с подсказками (одна из цифр на каждой). Лимит 120 с → `failLevel`; решено → свет включается, `completeLevel`.
- [ ] **Lunch scene:** все персонажи за столом с бутербродами; метроном 100 BPM синтезируется WebAudio (без файлов), 16 долей ≈ 10 с; confirm — укус (бутерброд уменьшается); итог «N из 16 в такт», всегда `completeLevel`.
- [ ] **Verify** вручную обе сцены.

### Task 7: Паспортный контроль (уровень 7)

**Files:**
- Create: `src/core/passport.js`, `src/data/passport.js`, `src/scenes/PassportScene.js`
- Test: `test/passport.test.js`

**Interfaces:**
- Produces: `RULES: [{ id, text: string, check(visitor) => boolean }]` (правила дня, напр. «Договор подписан», «Оплата внесена», «Возраст от 16», «Курс существует»); `makeVisitor(rng, rules) => { name, age, course, contractSigned, paid, valid: boolean }` (≈50% корректных); `judge(visitor, stamp: 'approve'|'deny') => boolean`.
- [ ] **Step 1: Failing test** — визитор, нарушающий любое правило, `valid===false`; `judge(v,'approve')===v.valid`; при `rng` из фиксированной последовательности генерируются и корректные, и нет.
- [ ] **Step 2–4:** FAIL → реализовать → PASS.
- [ ] **Scene:** окошко, абитуриент подходит, документы (карточка с полями), правила дня на листке сбоку; влево — «Отказать», вправо — «Пропустить» + анимация штампа. 8 посетителей; ≥3 ошибки → `failLevel`, иначе `completeLevel`. Шутки в репликах — черновые, `// TODO заказчик`.

### Task 8: Саппорт (уровень 9)

**Files:**
- Create: `src/core/support.js`, `src/scenes/SupportScene.js`
- Test: `test/support.test.js`

**Interfaces:**
- Produces: `createShift({ rooms: 4, duration: 90, life: 6 }) => state`; `tick(state, dt, rng) => state` — порождает проблемы (`{ id, room, kind: 'hand'|'stream', born, solved:false, burned:false }`) примерно раз в 3 с, ускоряясь; проблема старше `life` сек → `burned`; `solve(state, problemId) => state` — только для активной (не решённой и не сгоревшей); `result(state) => 'running'|'won'|'lost'` — `lost` при `burned >= 5`, `won` при `time >= duration`.
- [ ] **Step 1: Failing tests** — решённую нельзя решить повторно (счётчик решённых не растёт); сгоревшую нельзя решить; после 5 сгоревших `result==='lost'`; через 90 с с <5 сгоревшими `'won'`; при 10 активных проблемах `tick` работает.
- [ ] **Step 2–4:** FAIL → реализовать → PASS.
- [ ] **Scene:** 4 аудитории сеткой 2×2 (парты, студенты-фигурки, преподаватель с экраном трансляции); проблема: студент поднимает руку / экран преподавателя гаснет + таймер-кольцо. Курсор-рамка стрелками перескакивает между активными проблемами, confirm — решить одним нажатием. Счётчик сгоревших и время смены вверху.

### Task 9: Аллея славы (10), Финал (12), сборка всей игры

**Files:**
- Create: `src/scenes/AlleyScene.js`, `src/scenes/FinaleScene.js`, `src/data/alley.js`
- Modify: `src/data/levels.js` (заменить `Stub` на настоящие сцены), `src/main.js` (регистрация сцен)

**Interfaces:**
- Produces: `ALLEY: [{ characterId, text }]` — Александр, Жанна, Кирилл, Настя + `// TODO заказчик`.
- [ ] **Alley:** вправо идёт фигурка, на аллее таблички (рамка + имя + текст), тёплая палитра, падающие огоньки; в конце — `completeLevel`. Без проигрыша.
- [ ] **Finale:** после победы над 2026 цифра «2026» раскалывается, появляется «2027», титры (все персонажи), затем «To be continued…» и «В меню».
- [ ] **Wire:** все 13 записей `LEVELS` указывают на свои сцены, `Stub` удалён.
- [ ] **Verify:** `npm test` PASS; `npm run build` без ошибок; отключить сеть, `npx vite preview` — игра полностью проходится от титула до «To be continued» клавиатурой и геймпадом; в DevTools → Network нет запросов вне `localhost`.
