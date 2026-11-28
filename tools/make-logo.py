"""Level Up logo: draws the REAL Gemmy sprite (read from index.html) onto a muted, professional palette.
Usage: python tools/make-logo.py [outdir]   ->  logo-1024.png, logo-mark-1024.png (no text), icon-preview.ico
"""
import re, sys, os
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'build', 'logo-preview')
os.makedirs(OUT, exist_ok=True)

# --- Gemmy sprite, straight from the app (neon theme tokens) ---
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
m = re.search(r'<svg viewBox="0 0 32 32" aria-hidden="true">.*?</svg>', html, re.S)
svg = m.group(0).replace(' aria-hidden="true"', '')
tok = {'o':'#140a3a','l':'#7fe0ff','m':'#4f8cff','d':'#9a52f0','w':'#ffffff','e':'#140a38','r':'#ff3df2',
       'rd':'#a81cbc','s':'#2ee6ff','sd':'#9a52f0','b':'#2e9cf0','bd':'#1f5fc0','k':'#2ee6ff','g':'#a040f0'}
HIDE = {'gm-ey-c', 'gm-ey-h', 'gm-zz'}

def sprite():
    img = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    px = img.load()
    def walk(el, color):
        cls = (el.get('class') or '').split()
        if any(c in HIDE for c in cls): return
        for c in cls:
            if c.startswith('gm-') and c[3:] in tok: color = tok[c[3:]]
        if el.tag.endswith('rect') and color:
            x, y, w, h = (int(el.get(a, 1)) if a in 'wh' else int(el.get(a)) for a in ('x', 'y', 'width', 'height'))
            for i in range(x, x + w):
                for j in range(y, y + h):
                    px[i, j] = tuple(int(color[k:k+2], 16) for k in (1, 3, 5)) + (255,)
        for ch in el: walk(ch, color)
    walk(ET.fromstring(svg), None)
    return img

def hexc(h, a=255): return tuple(int(h[k:k+2], 16) for k in (1, 3, 5)) + (a,)

# --- muted palette (same hues as the app, lower saturation / brightness) ---
BG1, BG2 = hexc('#0c0f22'), hexc('#1d1a3f')
RIM = hexc('#3b3a70'); GOLD = hexc('#d4a64a'); GOLD_D = hexc('#8a6422'); INK = hexc('#080a18')
PARCH = hexc('#cdbf9b'); PARCH_D = hexc('#8f8362'); TEAL = hexc('#4fb3b0'); STAR = hexc('#e0b95a')

U = 1024 // 64  # 16px grid unit for supporting art

FONT = {  # 5x7 pixel capitals
 'L':["X....","X....","X....","X....","X....","X....","XXXXX"],
 'E':["XXXXX","X....","X....","XXXX.","X....","X....","XXXXX"],
 'V':["X...X","X...X","X...X","X...X","X...X",".X.X.",
      "..X.."],
 'U':["X...X","X...X","X...X","X...X","X...X","X...X",".XXX."],
 'P':["XXXX.","X...X","X...X","XXXX.","X....","X....","X...."]}

def blocks(d, rows, ox, oy, u, fill, shadow=None, outline=None):
    cells = [(ox + c * u, oy + r * u) for r, row in enumerate(rows) for c, ch in enumerate(row) if ch == 'X']
    if outline:
        for (x, y) in cells:
            for dx in (-u, 0, u):
                for dy in (-u, 0, u):
                    d.rectangle([x + dx, y + dy, x + dx + u - 1, y + dy + u - 1], fill=outline)
    if shadow:
        for (x, y) in cells: d.rectangle([x, y + u, x + u - 1, y + 2 * u - 1], fill=shadow)
    for (x, y) in cells: d.rectangle([x, y, x + u - 1, y + u - 1], fill=fill)

def text_rows(s):
    rows = [''] * 7
    for ch in s:
        if ch == ' ':
            rows = [r + '.' * 3 for r in rows]
        else:
            rows = [r + FONT[ch][i] + '.' for i, r in enumerate(rows)]
    return [r[:-1] if r.endswith('.') else r for r in rows]

def star(d, cx, cy, u, col):
    for dx, dy in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]: d.rectangle([cx+dx*u, cy+dy*u, cx+dx*u+u-1, cy+dy*u+u-1], fill=col)
    for dx, dy in [(2,0),(-2,0),(0,2),(0,-2)]: d.rectangle([cx+dx*u+u//4, cy+dy*u+u//4, cx+dx*u+3*u//4, cy+dy*u+3*u//4], fill=col)

def render(with_text):
    S = 1024
    bg = Image.new('RGBA', (S, S))
    gp = bg.load()
    for y in range(S):
        t = y / S
        c = tuple(int(BG1[i] + (BG2[i] - BG1[i]) * t) for i in range(3)) + (255,)
        for x in range(S): gp[x, y] = c
    # soft spotlight behind Gemmy
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([212, 120, 812, 700], fill=(79, 140, 255, 55))
    bg = Image.alpha_composite(bg, glow.filter(ImageFilter.GaussianBlur(90)))
    d = ImageDraw.Draw(bg)
    ty = 0 if with_text else -40

    # quest scroll (pixel parchment with checkmark + task lines)
    sx0, sx1, sy0, sy1 = 14 * U, 50 * U, (39 if with_text else 48) * U, (46 if with_text else 57) * U
    d.rectangle([sx0 + U, sy0 + U, sx1 - U, sy1 - U + 2*U // 2 + U], fill=INK)  # drop shadow
    d.rectangle([sx0 + 2*U, sy0, sx1 - 2*U, sy1], fill=PARCH)
    d.rectangle([sx0 + 2*U, sy1 - U, sx1 - 2*U, sy1], fill=PARCH_D)
    d.rectangle([sx0, sy0 - U, sx0 + 3*U, sy1 + U], fill=GOLD); d.rectangle([sx0, sy1, sx0 + 3*U, sy1 + U], fill=GOLD_D)
    d.rectangle([sx1 - 3*U, sy0 - U, sx1, sy1 + U], fill=GOLD); d.rectangle([sx1 - 3*U, sy1, sx1, sy1 + U], fill=GOLD_D)
    # --- textures: paper grain, fibres, aged edges, dithered stains, wood-grain rollers ---
    import random
    rnd = random.Random(7); h = U // 2
    px0, px1 = sx0 + 2*U, sx1 - 2*U
    LIGHT, MID, DARK = hexc('#ddd0ad'), hexc('#bfb08a'), hexc('#a99b74')
    for x in range(px0, px1, h):
        for y in range(sy0, sy1 - U, h):
            r = rnd.random()
            if r < 0.14: d.rectangle([x, y, x + h - 1, y + h - 1], fill=LIGHT)
            elif r < 0.26: d.rectangle([x, y, x + h - 1, y + h - 1], fill=MID)
    for _ in range(26):  # short horizontal fibres
        x = rnd.randrange(px0, px1 - 3*U, h); y = rnd.randrange(sy0, sy1 - U, h)
        d.rectangle([x, y, x + rnd.choice((2, 3, 4)) * h - 1, y + h - 1], fill=DARK)
    for x in range(px0, px1, h):  # aged edge: dithered dark band top and bottom
        if (x // h) % 2 == 0: d.rectangle([x, sy0, x + h - 1, sy0 + h - 1], fill=DARK)
        else: d.rectangle([x, sy0 + h, x + h - 1, sy0 + 2*h - 1], fill=MID)
        if (x // h) % 2 == 1: d.rectangle([x, sy1 - U - h, x + h - 1, sy1 - U - 1], fill=MID)
    for (cx_, cy_, rr) in ((px1 - 5*U, sy1 - 3*U, 2), (px0 + 4*U, sy0 + 2*U, 1)):  # coffee-stain dither
        for i in range(-rr, rr + 1):
            for j in range(-rr, rr + 1):
                if (i + j) % 2 == 0 and abs(i) + abs(j) <= rr + 1:
                    d.rectangle([cx_ + i*h, cy_ + j*h, cx_ + i*h + h - 1, cy_ + j*h + h - 1], fill=MID)
    for rx0, rx1 in ((sx0, sx0 + 3*U), (sx1 - 3*U, sx1)):  # roller wood grain + highlight + caps
        for x in range(rx0, rx1, h):
            if (x // h) % 3 == 0: d.rectangle([x, sy0 - U, x + h - 1, sy1 + U - 1], fill=hexc('#e6bd62'))
            if (x // h) % 3 == 1:
                for y in range(sy0 - U, sy1 + U, U):
                    if rnd.random() < 0.5: d.rectangle([x, y, x + h - 1, y + h - 1], fill=GOLD_D)
        d.rectangle([rx0, sy0 - U, rx1 - 1, sy0 - U + h - 1], fill=hexc('#f0d58c'))
        d.rectangle([rx0, sy1 + U - h, rx1 - 1, sy1 + U - 1], fill=GOLD_D)
        d.rectangle([rx0, sy0 - U, rx0 + h - 1, sy1 + U - 1], fill=GOLD_D)
        d.rectangle([rx1 - h, sy0 - U, rx1 - 1, sy1 + U - 1], fill=GOLD_D)
    # checkmark (left) and task lines (right)
    ck = [(0,2),(1,3),(2,4),(3,3),(4,2),(5,1),(6,0)]
    cx0, cy0 = sx0 + 5*U, sy0 + U//2
    for (a, b) in ck: d.rectangle([cx0 + a*U, cy0 + b*U, cx0 + a*U + 2*U - 1, cy0 + b*U + U + U//2 - 1], fill=TEAL)
    for i, w in enumerate((10, 7)):
        d.rectangle([sx1 - 5*U - w*U, sy0 + (2 + 3*i)*U, sx1 - 5*U, sy0 + (3 + 3*i)*U - 1], fill=PARCH_D)

    # Gemmy, as is (nearest-neighbour upscale, 14px per sprite pixel)
    G = 18 if with_text else 20
    spr = sprite().resize((32 * G, 32 * G), Image.NEAREST)
    gx, gy = (S - 32 * G) // 2, (4 if with_text else 6) * U - 2 * G * 0
    bg.alpha_composite(spr, (gx, gy + (0 if with_text else 0)))
    d = ImageDraw.Draw(bg)

    # XP stars
    star(d, 13 * U, 22 * U, U, STAR); star(d, 52 * U, 30 * U, U, STAR)
    d.rectangle([52*U, 12*U, 53*U-1, 13*U-1], fill=TEAL); d.rectangle([11*U, 24*U, 12*U-1, 25*U-1], fill=TEAL)

    if with_text:
        rows = text_rows('LEVEL UP'); u = 14
        w = len(rows[0]) * u; ox = (S - w) // 2; oy = 50 * U
        blocks(d, rows, ox, oy, u, GOLD, shadow=GOLD_D, outline=INK)
        # XP bar
        bx0, bx1, by = 20 * U, 44 * U, 59 * U
        d.rectangle([bx0 - 4, by - 4, bx1 + 4, by + U + 4], fill=INK)
        d.rectangle([bx0, by, bx1, by + U], fill=hexc('#262457'))
        d.rectangle([bx0, by, bx0 + (bx1 - bx0) * 62 // 100, by + U], fill=TEAL)
        for k in range(1, 8): d.rectangle([bx0 + (bx1 - bx0) * k // 8 - 1, by, bx0 + (bx1 - bx0) * k // 8, by + U], fill=INK)

    # rounded-square mask + inner rim
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], 210, fill=255)
    rim = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(rim).rounded_rectangle([10, 10, S - 11, S - 11], 200, outline=RIM, width=6)
    bg = Image.alpha_composite(bg, rim)
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); out.paste(bg, (0, 0), mask)
    return out

full = render(True); full.save(os.path.join(OUT, 'logo-1024.png'))
mark = render(False); mark.save(os.path.join(OUT, 'logo-mark-1024.png'))
mark.save(os.path.join(OUT, 'icon-preview.ico'), sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
print('ok', OUT)




sprite().resize((512, 512), Image.NEAREST).save(os.path.join(OUT, 'gemmy-512.png'))
