#!/usr/bin/env python3
"""Cut a row of sprites on a magenta background into src/art/<name>.png.

  python3 scripts/cut_sheet.py sheet.jpg hero_a hero_b ... [--height 72]
  python3 scripts/cut_sheet.py strip.png anim_anton --strip 5   # N frames of one character:
      one shared scale (tallest frame = height), feet on one line, equal frame width,
      saved side by side as src/art/anim_anton.png (a Phaser spritesheet).
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'src' / 'art'

def note(name, fw, fh, frames, body=None):
    """src/art/manifest.json: frame size and count of every image, for the game's loader."""
    path = OUT / 'manifest.json'
    m = json.loads(path.read_text()) if path.exists() else {}
    m[name] = {'frameWidth': fw, 'frameHeight': fh, 'frames': frames, 'body': body or fh}
    path.write_text(json.dumps(m, indent=1, sort_keys=True))

def is_bg(r, g, b):
    # Near pure #FF00FF only: pink and purple clothes must survive.
    return (255 - r) ** 2 + g ** 2 + (255 - b) ** 2 < 110 ** 2

def figures(mask, n, k=3, span=None):
    """Split the mask into n figures, left to right: the n biggest connected blobs
    (found on a k× smaller grid), each small blob joined to the nearest big one."""
    small = mask.resize((mask.width // k, mask.height // k), Image.BOX)
    w, h = small.size
    on = [v > 60 for v in small.getdata()]
    label = [0] * (w * h)
    blobs = []
    for i in range(w * h):
        if not on[i] or label[i]: continue
        stack, pts = [i], []
        label[i] = len(blobs) + 1
        while stack:
            j = stack.pop(); pts.append(j)
            x, y = j % w, j // w
            for q in (j - 1 if x else -1, j + 1 if x < w - 1 else -1, j - w, j + w):
                if 0 <= q < w * h and on[q] and not label[q]:
                    label[q] = len(blobs) + 1; stack.append(q)
        xs = [j % w for j in pts]; ys = [j // w for j in pts]
        blobs.append({'id': len(blobs) + 1, 'n': len(pts), 'cx': sum(xs) / len(xs), 'top': min(ys), 'bot': max(ys), 'l': min(xs), 'r': max(xs)})
    big = sorted(sorted(blobs, key=lambda b: -b['n'])[:n], key=lambda b: b['cx'])
    owner = {}
    for b in blobs:
        if b['n'] < 4: continue
        t = min(range(len(big)), key=lambda t: abs(big[t]['cx'] - b['cx']))
        if b['bot'] < big[t]['top'] or b['top'] > big[t]['bot']: continue   # stray (a cursor, a speck)
        if span and b is not big[t] and (b['l'] <= span[0] // k + 1 or b['r'] >= span[1] // k - 2): continue  # a neighbour's piece
        owner[b['id']] = t
    out = []
    for t in range(len(big)):
        lm = Image.new('L', (w, h), 0)
        lm.putdata([255 if owner.get(l) == t else 0 for l in label])
        lm = lm.resize(mask.size, Image.NEAREST).filter(ImageFilter.MaxFilter(3))
        out.append(Image.composite(mask, Image.new('L', mask.size, 0), lm))
    return out

def columns(mask, n):
    """n column ranges: cut at the emptiest column near each evenly spaced boundary,
    so a thin bolt or staff crossing into the next frame does not glue them."""
    w, h = mask.size
    px = mask.load()
    cols = [sum(1 for y in range(0, h, 2) if px[x, y]) for x in range(w)]
    filled = [x for x, c in enumerate(cols) if c > 1]
    a, b = filled[0], filled[-1]
    step = (b - a) / n
    cuts = [a]
    for i in range(1, n):
        mid = round(a + i * step); r = round(step / 3)
        cuts.append(min(range(mid - r, mid + r), key=lambda x: (cols[x], abs(x - mid))))
    cuts.append(b + 1)
    return list(zip(cuts, cuts[1:]))

def frames_of(mask, n):
    out = []
    for a, b in columns(mask, n):
        sub = Image.new('L', mask.size, 0)
        sub.paste(mask.crop((a, 0, b, mask.height)), (a, 0))
        out.append(figures(sub, 1, span=(a, b))[0])
    return out

def cut(path, names, height=72, strip=0):
    img = Image.open(path).convert('RGBA')
    W, H = img.size
    px = img.load()
    mask = Image.new('L', (W, H), 0)
    m = mask.load()
    for y in range(H):
        for x in range(W):
            r, g, b, _ = px[x, y]
            if not is_bg(r, g, b): m[x, y] = 255
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))  # drop specks
    want = strip or len(names)
    frames = frames_of(mask, want)
    if len(frames) != want: sys.exit(f'нашёл {len(frames)} фигур, ждал {want}')
    OUT.mkdir(parents=True, exist_ok=True)
    def part(fm):
        p = img.copy(); p.putalpha(fm)
        return p.crop(fm.getbbox())
    if strip:
        parts = [part(fm) for fm in frames]
        # Gemini drifts in scale between frames: size by the median frame, not the tallest.
        k = height / sorted(p.height for p in parts)[len(parts) // 2]
        parts = [p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS) for p in parts]
        fw, fh = max(p.width for p in parts), max(p.height for p in parts)
        sheet = Image.new('RGBA', (fw * len(parts), fh), (0, 0, 0, 0))
        for i, p in enumerate(parts): sheet.alpha_composite(p, (i * fw + (fw - p.width) // 2, fh - p.height))
        sheet.save(OUT / f'{names[0]}.png')
        note(names[0], fw, fh, len(parts), height)
        print(names[0], 'frame', (fw, height), 'x', len(parts))
        return
    for fm, name in zip(frames, names):
        pt = part(fm)
        w = max(1, round(pt.width * height / pt.height))
        pt.resize((w, height), Image.LANCZOS).save(OUT / f'{name}.png')
        note(name, w, height, 1)
        print(name, (w, height))

if __name__ == '__main__':
    args = sys.argv[1:]
    h = 72
    if '--height' in args:
        i = args.index('--height'); h = int(args[i + 1]); del args[i:i + 2]
    n = 0
    if '--strip' in args:
        i = args.index('--strip'); n = int(args[i + 1]); del args[i:i + 2]
    cut(args[0], args[1:], h, n)
