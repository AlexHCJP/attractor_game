# Инструкция для ChatGPT: спрайты сотрудников

Задача: по фото сотрудника нарисовать анимационную полоску пиксель-арт персонажа
для игры «Attractor: Победить 2026». Готовые полоски кладутся в `art_raw/`, режутся
скриптом и сразу появляются в игре.

## Что где лежит

- `photos/<id>.png` — фото сотрудников (из Telegram-группы). Сейчас есть: dinara, anton,
  timur, oleg (на аватарке фэнтези-арт, не фото), ivan, nurbol, sultan, artem, alexander,
  rustam. Фото остальных положить сюда же с именем `<id>.png`.
- `art_raw/anim_<id>.png` — исходные полоски из генератора (образец стиля).
  **Перед генерацией приложи 1–2 из них как образец стиля**, например
  `art_raw/anim_anton.png` и `art_raw/anim_rustam.png`.
- `src/art/` — нарезанные спрайты, которые грузит игра. Руками не трогать.

## Формат картинки (строго)

- Стиль: 16-bit SNES JRPG, chibi pixel art, как в образцах.
- Одна горизонтальная строка из **5 кадров** одного персонажа, кадры с широкими
  промежутками, все смотрят **вправо**, одинакового размера, ноги на одной линии.
- Порядок кадров: 1) стоит; 2) замах; 3) атака; 4) получил удар — отшатнулся,
  морщится; 5) победа.
- Фон — **сплошной пурпурный #FF00FF**: без теней, земли, текста и цифр.
  Розовые и фиолетовые детали костюма делать заметно темнее или светлее фона,
  иначе скрипт их вырежет.
- Ширина около 1300–1400 px, соотношение примерно 16:9.

## Шаблон промпта

> New character in exactly the same style as the attached reference sprites (16-bit
> SNES-era JRPG chibi pixel art, same pixel scale and proportions). Base the face on the
> person in the attached photo, keeping a recognizable likeness: face shape, hairstyle and
> hair color, skin tone, glasses/beard if any. Costume: **{КОСТЮМ}**. Create an animation
> frame strip: one horizontal row of 5 frames of this same character, evenly spaced with
> wide gaps, all facing right, same size, feet on the same baseline: 1) idle standing;
> 2) wind-up: **{ЗАМАХ}**; 3) attack: **{АТАКА}**; 4) hurt: recoiling backwards, wincing;
> 5) victory: **{ПОБЕДА}**. Plain flat solid magenta #FF00FF background, no shadows, no
> ground, no text, no numbers.

Если фото нет, убрать предложение «Base the face…» и описать внешность словами.
Если генератор отказывается работать с фото, тоже описать внешность словами.

## Кого осталось сделать

| id | Кто | Класс | {КОСТЮМ} | {ЗАМАХ} | {АТАКА} | {ПОБЕДА} |
|---|---|---|---|---|---|---|
| nikita | Никита, преподаватель | Рыцарь | knight in steel helm with open visor, blue tabard, sword and round shield | sword raised behind shield | sword thrust forward with a white slash | sword raised high |
| davidlee | David Lee, преподаватель | Маг-полиглот | battle mage in a teal robe and pointed teal hat | palm raised, a glowing teal `</>` symbol forming | casting the glowing `</>` symbol forward | both arms up, sparkles |
| nurasyl | Нурасыл, преподаватель | Паладин | enthusiastic paladin, steel helm with open face, light-green tabard, glowing sword | glowing sword held overhead with both hands | holy overhead strike with golden light | fist pumped, cheering |
| dasha | Дарья, продажи (фото нет) | Эльфийка-торговка | elf merchant woman, pointed ears, coral-red dress, satchel of scrolls | holding up a spinning price tag with a `%` | throwing the spinning `%` price tag | waving happily, coins sparkling |
| irina | Ирина, саппорт (фото нет) | Жрица света | priestess of light in white hood and lilac robe, small golden halo | hands glowing with golden light | beam of light shooting forward | hands together, glowing halo |
| ruslan | Руслан | Орк-разбойник | orc rogue, grey-green skin, small tusks, purple leather armor, wooden club | club swung back | club smash forward | club on shoulder, grin |
| sasha | Саша | Полурослик-гонец | halfling courier, curly brown hair, big bare feet, light-blue tunic, sling | loading the sling | sling shot with a flying pebble | jumping happily |
| zhanna | Жанна | Ведунья | village wise woman in white hood and pink shawl holding a charm | charm raised, glowing | charm throwing a pink spark | arms open, hearts |
| kirill | Кирилл | Гоблин-гонец | small goblin messenger, light-green skin, big ears, satchel full of letters | pulling back a pebble | throwing the pebble fast | waving a letter |
| nastya | Настя | Эльфийка-разведчица | elf scout woman, golden hair, yellow cloak, longbow | drawing the bow | arrow released with a streak | bow raised high |

Уже готовы, переделывать не нужно: anton, dinara, timur, oleg, ivan, nurbol, sultan,
artem, alexander, rustam, milana.

## Враги и фоны (по желанию)

Промпты для 8 врагов и 14 фонов уровней есть в `scripts/gen_art.py` (словари `ENEMIES`
и `BACKGROUNDS`). Враги смотрят **влево**. Подключать их в сцены придётся вручную:
сейчас игра автоматически подхватывает только спрайты героев.

## Как положить результат в игру

1. Сохранить картинку как `art_raw/anim_<id>.png`.
2. Из корня проекта (нужны Python 3 и Pillow: `pip install pillow`):
   ```sh
   python3 scripts/cut_sheet.py art_raw/anim_<id>.png anim_<id> --strip 5 --height 80
   ```
   Скрипт выведет `anim_<id> frame (W, 80) x 5`. Если кадров не 5 или в кадр попал
   кусок соседнего, перегенерировать с бо́льшими промежутками.
3. `npm run dev` → Tab ×10 (админ-режим) → на карте выбрать бой с этим персонажем
   и проверить все позы.
