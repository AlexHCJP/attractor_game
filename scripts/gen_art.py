#!/usr/bin/env python3
"""Generate the game's sprites and backgrounds with Gemini.

Runs the gemini-api CLI; log in once with: gemini-api auth login
Model: GEMINI_IMAGE_MODEL, else the CLI default.

  python3 scripts/gen_art.py --list          # what would be made
  python3 scripts/gen_art.py                 # make everything missing
  python3 scripts/gen_art.py hero_anton bg_map --force   # remake some

Raw answers go to art_raw/, finished files to src/art/<id>.png.
Prompts describe roles and looks only: no real names leave this machine.
"""
import os, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / 'art_raw', ROOT / 'public' / 'art'
MODEL = os.environ.get('GEMINI_IMAGE_MODEL')   # None: the CLI's default image model
KEY_COLOR = (255, 0, 255)

SPRITE = ('16-bit SNES-era JRPG pixel art sprite, one single character, full body, standing idle, '
          'three-quarter view facing {face}, crisp pixels, limited palette, bold dark outline, '
          'centered, transparent background (if not possible: plain flat solid magenta #FF00FF), no shadow, no ground, no text, no border. ')
BG = ('16-bit SNES-era JRPG pixel art background, wide 16:9 scene, rich but readable, '
      'no people, no characters, no text, no UI. ')

def hero(look, extra):
    return SPRITE.format(face='right') + look + ' ' + extra

HEROES = {
    'dinara':   hero('Sorceress in a pink robe and pointed pink witch hat, holding a staff with a pink crystal.', 'Confident office manager vibe, holds a tiny scroll with a deadline.'),
    'anton':    hero('Fire mage in a yellow robe and tall pointed hat, staff with a flame, curly braces { } glowing as runes.', 'Young programming teacher.'),
    'timur':    hero('Stocky dwarf blacksmith with big brown beard, horned steel helmet, orange tunic, forge hammer.', 'Tech-support hero.'),
    'oleg':     hero('Wise old wizard with long white beard, grey pointed hat, blue robe, tall wooden staff with white glowing orb.', ''),
    'ivan':     hero('Young king with golden crown, green tunic, red royal cape, longsword.', 'Calm, decisive leader.'),
    'nurbol':   hero('Elf archer with blond hair, pointed ears, green tunic, longbow.', ''),
    'sultan':   hero('Dwarf warrior with brown beard, horned helmet, amber armor, throwing axe.', ''),
    'artem':    hero('Druid in a green hood and dark blue robe, staff with leaves, a friendly blue-yellow python snake around his shoulders.', ''),
    'dasha':    hero('Elf merchant woman with blond hair, coral red dress, a satchel of scrolls and a price tag.', 'Cheerful saleswoman.'),
    'irina':    hero('Priestess of light in white hood and lilac robe, small golden halo, healing glow in hands.', ''),
    'alexander':hero('Ranger in a dark green hooded cloak over a silver-grey tunic, dagger.', ''),
    'rustam':   hero('Friendly green goblin engineer with big ears, teal overalls, goggles, holding a small round bomb.', ''),
    'milana':   hero('Fairy girl with translucent wings, pink dress, sparkling pollen.', ''),
    'nikita':   hero('Knight in steel full helm with visor and blue tabard, sword and shield.', ''),
    'davidlee': hero('Battle mage in a teal robe and pointed teal hat, glowing </> symbol floating over his palm.', ''),
    'nurasyl':  hero('Enthusiastic paladin in steel helm and light-green tabard, glowing sword raised.', ''),
    'ruslan':   hero('Orc rogue with grey-green skin, small tusks, purple leather armor, wooden club.', ''),
    'sasha':    hero('Halfling courier with curly brown hair, big bare feet, light-blue tunic, running pose.', ''),
    'zhanna':   hero('Village wise woman in white hood and pink shawl holding a charm.', ''),
    'kirill':   hero('Small goblin messenger with light-green skin, big ears, satchel full of letters.', ''),
    'nastya':   hero('Elf scout woman with golden hair, yellow cloak, longbow.', ''),
}
ENEMIES = {
    'student':     SPRITE.format(face='left') + 'Evil grumpy college student in a red hoodie, laptop under arm, dark aura, smirking.',
    'elder':       SPRITE.format(face='left') + 'Eternal elder: old wise man in a blue robe and a black top hat with a red band, ancient book of questions, mysterious.',
    'student_a':   SPRITE.format(face='left') + 'Mischievous student twin in an orange sweater with a big letter A on it.',
    'student_b':   SPRITE.format(face='left') + 'Mischievous student twin in a mustard yellow sweater with a big letter B on it, same face as his twin.',
    'cigarette':   SPRITE.format(face='left') + 'Monster made of a giant anthropomorphic cigarette with angry face, smoke curling from its burning tip.',
    'iqos':        SPRITE.format(face='left') + 'Monster made of a sleek white electronic heat-stick device with glowing eyes and tiny arms.',
    'puma':        SPRITE.format(face='left') + 'Monster made of a giant cigarette pack with a fierce panther on it coming alive, glowing eyes.',
    'year2026':    SPRITE.format(face='left') + 'Final boss: giant glowing number 2026 made of cracked dark stone and red runes, with angry eyes, menacing aura.',
}
BACKGROUNDS = {
    'map':      'Top-down overworld map: short snowy mountains along the top edge, a small stone castle top-right, green meadows, a blue river across the lower third, a little village with red roofs bottom-left. Leave plain grass where paths would go.',
    'intro':    'Interior of a cozy modern programming school classroom at night, whiteboard, desks with laptops, plants, warm lamps.',
    'runner':   'Side-scrolling city street of Almaty in the morning, Tian Shan snowy mountains far behind, apartment blocks, trees, road with lane markings. Must tile horizontally.',
    'student':  'Battle background: university corridor with lockers and a notice board, dramatic evening light.',
    'elder':    'Battle background: empty lecture hall with a giant chalkboard full of code, mystical blue glow.',
    'blackout': 'Dark office during a power outage, only monitors and emergency lights glow, server rack, moonlight from window.',
    'twins':    'Battle background: computer lab with rows of PCs, two identical desks in the middle, green tint.',
    'lunch':    'Office kitchen at lunch time: long table, microwave, fridge with stickers, window with mountains.',
    'passport': 'Admission office desk of a programming school: counter, stamp, stacks of papers, queue rope, posters about courses.',
    'smoking':  'Battle background: outdoor smoking area behind an office building, brick wall, bench, haze of smoke, grey sky.',
    'support':  'Dark support room with four security-camera monitors on the wall, desk with headset, coffee cups, night.',
    'alley':    'Alley of fame at night: stone path lined with lanterns and plaques on pedestals, stars in the sky, wide side view.',
    'boss':     'Final battle arena: dark cosmic void with giant clock gears and falling calendar pages, red and purple glow.',
    'finale':   'Night sky full of fireworks over snowy mountains, festive New Year mood, sparkles.',
}

def assets():
    for k, p in HEROES.items(): yield f'hero_{k}', p, '1:1', 'sprite', 72
    for k, p in ENEMIES.items(): yield f'enemy_{k}', p, '1:1', 'sprite', 96 if k == 'year2026' else 72
    for k, p in BACKGROUNDS.items(): yield f'bg_{k}', BG + p, '16:9', 'bg', None

def generate(prompt, aspect, transparent, raw):
    """One image through the gemini-api CLI (it keeps the key: gemini-api auth login)."""
    cmd = ['gemini-api', 'image', prompt, '--aspect-ratio', aspect, '--output-mime-type', 'image/png', '--out', str(raw)]
    if MODEL: cmd += ['--model', MODEL]
    if transparent: cmd += ['--background', 'transparent']
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    if r.returncode == 3: sys.exit('gemini-api не авторизован: выполни gemini-api auth login')
    if r.returncode != 0 or not raw.exists(): raise RuntimeError((r.stderr or r.stdout)[-300:])

def key_out(img):
    """Magenta background → transparent; anything close to it counts (JPEG-ish fringes)."""
    img = img.convert('RGBA')
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if r > 180 and b > 180 and g < 110 and abs(r - b) < 70: px[x, y] = (0, 0, 0, 0)
    return img

def finish(raw_path, kind, height):
    img = Image.open(raw_path)
    if kind == 'bg':   # cover 480×270, keep pixels hard
        w, h = img.size
        s = max(480 / w, 270 / h)
        img = img.resize((round(w * s), round(h * s)), Image.LANCZOS)
        l, t = (img.width - 480) // 2, (img.height - 270) // 2
        return img.crop((l, t, l + 480, t + 270)).convert('RGB')
    img = key_out(img)
    img = img.crop(img.getbbox())
    w = max(1, round(img.width * height / img.height))
    return img.resize((w, height), Image.NEAREST)

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    todo = [a for a in assets() if not args or a[0] in args]
    if '--list' in sys.argv:
        for a in todo: print(a[0], '✓' if (OUT / f'{a[0]}.png').exists() else '')
        return
    RAW.mkdir(exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
    failed = []
    for aid, prompt, aspect, kind, height in todo:
        out = OUT / f'{aid}.png'
        if out.exists() and '--force' not in sys.argv: continue
        print('→', aid, flush=True)
        try:
            raw = RAW / f'{aid}.png'
            raw.unlink(missing_ok=True)
            generate(prompt, aspect, kind == 'sprite', raw)
            finish(raw, kind, height).save(out)
        except Exception as e:
            failed.append(aid); print('  ✗', e, flush=True)
    print('готово' if not failed else f'не вышло: {" ".join(failed)}')

if __name__ == '__main__':
    main()
