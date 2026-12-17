#!/usr/bin/env python3
"""WeQuote home page imagery: original procedural renders (no stock photos, no third-party licence).

    python3 -I site-build/images/gen_images.py      # writes the .jpg files next to this script

Deterministic (fixed seeds). build_v8.py copies the .jpg files into site/assets/img/.
Scenes: hero (steel frame + tower crane at dusk), concrete (off-form wall in raking light),
plans (floor plan drawing on warm paper), night (frame at night, for the closing band)."""
import math, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = pathlib.Path(__file__).resolve().parent


def noise(h, w, scale, rng, octaves=5):
    """Fractal value noise in 0..1."""
    acc = np.zeros((h, w), np.float32); amp = 1.0; tot = 0.0
    for o in range(octaves):
        gh, gw = max(2, int(h / scale) + 2), max(2, int(w / scale) + 2)
        g = rng.random((gh, gw)).astype(np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        acc += np.asarray(im, np.float32) / 255 * amp
        tot += amp; amp *= 0.5; scale /= 2
    return acc / tot


def grain(a, rng, s=6.0):
    return a + rng.normal(0, s, a.shape[:2])[..., None]


def vignette(a, k=0.55):
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    return a * (1 - k * np.clip(d - 0.35, 0, 1) ** 1.6)[..., None]


def save(a, name, q=84):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT / name, quality=q, optimize=True, progressive=True)
    print('wrote', name)


def lerp(c1, c2, t):
    return [c1[i] + (c2[i] - c1[i]) * t for i in range(3)]


# ---------- HERO: steel frame + crane at dusk ----------
def scene_frame(W, H, seed, sky, horizon_glow, ink, name, lights=False):
    rng = np.random.default_rng(seed); r = random.Random(seed)
    S = 2  # supersample for clean lines
    w, h = W * S, H * S
    y = np.linspace(0, 1, h)[:, None]
    top, mid, low = sky
    col = np.where(y < 0.70, 0, 1)
    t1 = np.clip(y / 0.70, 0, 1); t2 = np.clip((y - 0.70) / 0.30, 0, 1)
    a = np.zeros((h, w, 3), np.float32)
    for i in range(3):
        a[..., i] = np.where(col == 0, top[i] + (mid[i] - top[i]) * t1 ** 1.3, mid[i] + (low[i] - mid[i]) * t2)
    # soft clouds
    cl = noise(h // 4, w // 4, 260, rng)
    cl = np.asarray(Image.fromarray((cl * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
    band = np.exp(-((y - 0.38) / 0.16) ** 2)
    a += ((cl - 0.5) * 38 * band)[..., None] * np.array([1, 0.95, 0.9])
    # horizon glow
    xg = np.linspace(-1, 1, w)[None, :]
    glow = np.exp(-((y - 0.74) / 0.10) ** 2) * np.exp(-((xg + 0.25) / 0.9) ** 2)
    a += glow[..., None] * np.array(horizon_glow, np.float32)
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img, 'RGBA')
    hz = int(h * 0.76)
    # distant skyline in haze, two layers
    for layer, (alpha, hmax, c) in enumerate([(70, 0.07, lerp(mid, ink, 0.25)), (130, 0.11, lerp(mid, ink, 0.45))]):
        x = 0
        while x < w:
            bw = r.randint(int(18 * S), int(70 * S)); bh = r.uniform(0.015, hmax) * h
            if r.random() < 0.05: bh *= 1.5
            d.rectangle([x, hz - bh + layer * 10 * S, x + bw, h], fill=tuple(int(v) for v in c) + (alpha,))
            if lights and r.random() < 0.6:
                for _ in range(r.randint(2, 10)):
                    lx = x + r.randint(2, max(3, bw - 4)); ly = hz - bh + r.randint(4, max(5, int(bh) - 4))
                    d.rectangle([lx, ly, lx + 2 * S, ly + 2 * S], fill=(255, 214, 150, r.randint(60, 170)))
            x += bw + r.randint(0, 10 * S)
    # ground
    for k in range(0, h - hz - 20 * S, 2):
        t = k / max(1, h - hz - 20 * S)
        c = lerp(lerp(ink, mid, 0.18), ink, min(1, t * 2.2))
        d.line([0, hz + 20 * S + k, w, hz + 20 * S + k], fill=tuple(int(v) for v in c) + (255,), width=2)
    inkc = tuple(int(v) for v in ink)
    # steel frame: front face frontal, side face receding to a vanishing point on the horizon (one-point perspective)
    bx0, bx1 = int(w * 0.52), int(w * 0.84)
    base = hz + 24 * S
    floors = 10; fh = int(h * 0.052)
    cols = 8
    vpx, vpy = w * 1.9, hz - 30 * S
    dep = 0.10
    def tovp(x, y):
        return x + (vpx - x) * dep, y + (vpy - y) * dep
    top = base - floors * fh
    # side face first (lighter, behind)
    for f in range(floors + 1):
        yb = base - f * fh; x2, y2 = tovp(bx1, yb)
        d.line([bx1, yb, x2, y2], fill=inkc + (215,), width=3 * S)
    for k in range(1, 4):
        t = dep * k / 3
        xa, ya = bx1 + (vpx - bx1) * t, base + (vpy - base) * t
        xb, yb2 = bx1 + (vpx - bx1) * t, top + (vpy - top) * t
        d.line([xa, ya, xb, yb2], fill=inkc + (215,), width=3 * S)
    for f in range(floors + 1):
        yb = base - f * fh
        d.line([bx0, yb, bx1, yb], fill=inkc + (255,), width=5 * S if f % 3 == 0 else 3 * S)
    for c in range(cols + 1):
        x = bx0 + (bx1 - bx0) * c / cols
        d.line([x, base, x, top], fill=inkc + (255,), width=4 * S)
        if c < cols and r.random() < 0.45:
            f0 = r.randint(3, floors - 1); x2 = bx0 + (bx1 - bx0) * (c + 1) / cols
            d.line([x, base - f0 * fh, x2, base - (f0 + 1) * fh], fill=inkc + (190,), width=2 * S)
    # lower floors closed in
    clad = 3
    d.rectangle([bx0, base - clad * fh, bx1, base], fill=inkc + (240,))
    sb = tovp(bx1, base); st = tovp(bx1, base - clad * fh)
    d.polygon([(bx1, base), sb, st, (bx1, base - clad * fh)], fill=tuple(int(v * 1.25) for v in inkc) + (240,))
    if lights:
        for f in range(clad):
            for c in range(cols):
                if r.random() < 0.55:
                    x = bx0 + (bx1 - bx0) * (c + 0.18) / cols; x2 = bx0 + (bx1 - bx0) * (c + 0.82) / cols
                    yb = base - f * fh
                    d.rectangle([x, yb - fh * 0.78, x2, yb - fh * 0.22], fill=(255, 196, 120, r.randint(90, 190)))
    # tower crane
    mx = int(w * 0.40); mtop = int(h * 0.12)
    mwid = 14 * S
    d.line([mx, base, mx, mtop], fill=inkc + (255,), width=3 * S)
    d.line([mx + mwid, base, mx + mwid, mtop], fill=inkc + (255,), width=3 * S)
    yy = base; flip = False
    while yy > mtop + 10:
        y2 = max(mtop, yy - mwid * 1.4)
        d.line([mx, yy, mx + mwid, y2] if not flip else [mx + mwid, yy, mx, y2], fill=inkc + (220,), width=2 * S)
        yy = y2; flip = not flip
    jy = mtop; jl = int(w * 0.40); jr = int(w * 0.11)
    for off in (0, 10 * S):
        d.line([mx - jr, jy + off, mx + mwid + jl, jy + off], fill=inkc + (255,), width=3 * S)
    x = mx - jr; flip = False
    while x < mx + mwid + jl:
        d.line([x, jy + (0 if flip else 10 * S), x + 12 * S, jy + (10 * S if flip else 0)], fill=inkc + (200,), width=S * 2)
        x += 12 * S; flip = not flip
    apex = (mx + mwid // 2, mtop - 46 * S)
    d.line([apex[0], apex[1], mx - jr, jy], fill=inkc + (230,), width=2 * S)
    d.line([apex[0], apex[1], mx + mwid + int(jl * 0.62), jy], fill=inkc + (230,), width=2 * S)
    d.line([mx, mtop, apex[0], apex[1], mx + mwid, mtop], fill=inkc + (255,), width=3 * S)
    d.rectangle([mx - jr, jy - 4 * S, mx - jr + 46 * S, jy + 22 * S], fill=inkc + (255,))  # counterweight
    d.rectangle([mx - 6 * S, jy + 10 * S, mx + mwid + 6 * S, jy + 34 * S], fill=inkc + (255,))  # cab
    hx = mx + mwid + int(jl * 0.48)
    d.line([hx, jy + 10 * S, hx, int(h * 0.40)], fill=inkc + (210,), width=S)
    d.rectangle([hx - 5 * S, int(h * 0.40), hx + 5 * S, int(h * 0.40) + 9 * S], fill=inkc + (255,))
    if lights:
        d.ellipse([apex[0] - 5 * S, apex[1] - 5 * S, apex[0] + 5 * S, apex[1] + 5 * S], fill=(255, 70, 60, 255))
    img = img.resize((W, H), Image.LANCZOS)
    a = np.asarray(img, np.float32)
    # atmospheric bloom
    bl = np.asarray(img.filter(ImageFilter.GaussianBlur(28)), np.float32)
    a = a * 0.86 + np.maximum(a, bl) * 0.14
    a = vignette(a, 0.5)
    a = grain(a, rng, 5.0)
    save(a, name)


def hero():
    scene_frame(2400, 1350, 7, sky=([46, 55, 68], [176, 160, 146], [214, 170, 128]), horizon_glow=[60, 34, 10], ink=[24, 24, 26], name='hero.jpg')


def night():
    scene_frame(2400, 1100, 11, sky=([10, 13, 20], [38, 44, 58], [74, 66, 64]), horizon_glow=[40, 22, 8], ink=[8, 9, 11], name='night.jpg', lights=True)


# ---------- CONCRETE: off-form wall, tie holes, raking light ----------
def concrete():
    W, H = 1400, 1800
    rng = np.random.default_rng(3)
    base = np.array([182, 176, 168], np.float32)
    n1 = noise(H, W, 380, rng); n2 = noise(H, W, 40, rng, 4); n3 = rng.random((H, W)).astype(np.float32)
    t = (n1 - 0.5) * 26 + (n2 - 0.5) * 16 + (n3 - 0.5) * 10
    a = base[None, None, :] + t[..., None]
    # pinholes
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(img, 'RGBA')
    r = random.Random(5)
    for _ in range(1600):
        x, y = r.randint(0, W), r.randint(0, H); s = r.choice([1, 1, 2, 2, 3])
        d.ellipse([x, y, x + s, y + s], fill=(90, 86, 80, r.randint(60, 140)))
    # panel joints 1200 x 2400 scaled: vertical joints every 700, horizontal at 1200
    for x in (0, 700, 1400):
        d.line([x, 0, x, H], fill=(120, 114, 106, 150), width=3); d.line([x + 3, 0, x + 3, H], fill=(214, 208, 200, 90), width=1)
    for y in (600, 1500):
        d.line([0, y, W, y], fill=(120, 114, 106, 140), width=3); d.line([0, y + 3, W, y + 3], fill=(214, 208, 200, 80), width=1)
    # tie holes grid
    for x in (175, 525, 875, 1225):
        for y in (150, 450, 900, 1200, 1650):
            d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=(150, 144, 136, 255))
            d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=(98, 92, 86, 255))
            d.ellipse([x - 7, y - 7, x + 5, y + 5], fill=(70, 66, 62, 255))
    a = np.asarray(img, np.float32)
    # raking sunlight through a window: a soft parallelogram of light, everything else in shade
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx + yy * 0.55
    v = yy - xx * 0.12
    win = ((u > 520) & (u < 1380) & (v > 380) & (v < 1320)).astype(np.float32)
    mull = ((np.abs(u - 950) < 22) | (np.abs(v - 850) < 18)).astype(np.float32)
    win = win * (1 - mull)
    win = np.asarray(Image.fromarray((win * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14)), np.float32) / 255
    light = 0.62 + 0.52 * win
    warm = np.stack([1 + 0.07 * win, 1 + 0.02 * win, 1 - 0.06 * win], -1)
    a = a * light[..., None] * warm
    gy = np.linspace(0, 1, H)[:, None, None]
    a *= 1 - 0.18 * gy
    a = vignette(a, 0.45)
    a = grain(a, rng, 4.0)
    save(a, 'concrete.jpg')


# ---------- PLANS: floor plan on warm paper ----------
def plans():
    W, H = 2400, 1200
    S = 2; w, h = W * S, H * S
    rng = np.random.default_rng(9); r = random.Random(9)
    paper = np.array([233, 229, 220], np.float32)
    n = noise(h // 2, w // 2, 300, rng)
    n = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
    a = paper[None, None, :] + ((n - 0.5) * 10)[..., None]
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(img, 'RGBA')
    ink = (44, 44, 46)
    ox, oy, sc = 260 * S, 170 * S, 1.0 * S
    # grid lines + bubbles
    gx = [0, 380, 760, 1140, 1520, 1900]; gy = [0, 300, 600, 860]
    for i, x in enumerate(gx):
        X = ox + x * sc
        for yy in range(int(oy - 90 * S), int(oy + 960 * S), 22 * S):
            d.line([X, yy, X, yy + 12 * S], fill=ink + (90,), width=S)
        d.ellipse([X - 22 * S, oy - 140 * S, X + 22 * S, oy - 96 * S], outline=ink + (200,), width=2 * S)
    for j, y in enumerate(gy):
        Y = oy + y * sc
        for xx in range(int(ox - 90 * S), int(ox + 1990 * S), 22 * S):
            d.line([xx, Y, xx + 12 * S, Y], fill=ink + (90,), width=S)
        d.ellipse([ox - 140 * S, Y - 22 * S, ox - 96 * S, Y + 22 * S], outline=ink + (200,), width=2 * S)

    def wall(x1, y1, x2, y2, t=14):
        X1, Y1, X2, Y2 = ox + x1 * sc, oy + y1 * sc, ox + x2 * sc, oy + y2 * sc
        if X1 == X2:
            d.rectangle([X1 - t * S / 2, Y1, X1 + t * S / 2, Y2], fill=ink + (255,))
        else:
            d.rectangle([X1, Y1 - t * S / 2, X2, Y1 + t * S / 2], fill=ink + (255,))

    def door(x, y, rad, ang0):
        X, Y, R = ox + x * sc, oy + y * sc, rad * sc
        d.arc([X - R, Y - R, X + R, Y + R], ang0, ang0 + 90, fill=ink + (170,), width=S)
        a0 = math.radians(ang0)
        d.line([X, Y, X + R * math.cos(a0), Y + R * math.sin(a0)], fill=ink + (220,), width=2 * S)
    # external walls
    wall(0, 0, 1900, 0, 24); wall(0, 860, 1900, 860, 24); wall(0, 0, 0, 860, 24); wall(1900, 0, 1900, 860, 24)
    # internal partitions
    wall(380, 0, 380, 300); wall(760, 0, 760, 300); wall(0, 300, 1140, 300)
    wall(1140, 0, 1140, 520); wall(1140, 520, 1900, 520); wall(1520, 520, 1520, 860)
    wall(380, 600, 380, 860); wall(0, 600, 300, 600)
    for (x, y, rr, ang) in [(290, 300, 80, 270), (670, 300, 80, 270), (1140, 380, 80, 0), (1430, 520, 80, 90), (380, 690, 80, 0), (1520, 640, 80, 180)]:
        d.rectangle([ox + x * sc - 2, oy + y * sc - 9 * S, ox + (x + 80) * sc if ang in (270, 90) else ox + x * sc + 9 * S, oy + y * sc + 9 * S], fill=(233, 229, 220, 255))
        door(x, y, rr, ang)
    # windows on north wall
    for x in range(60, 1880, 120):
        X = ox + x * sc
        d.rectangle([X, oy - 12 * S, X + 90 * S, oy + 12 * S], fill=(233, 229, 220, 255))
        d.line([X, oy - 4 * S, X + 90 * S, oy - 4 * S], fill=ink + (200,), width=S)
        d.line([X, oy + 4 * S, X + 90 * S, oy + 4 * S], fill=ink + (200,), width=S)
    # joinery, desks, stairs
    for i in range(5):
        x0 = 420 + i * 130
        d.rectangle([ox + x0 * sc, oy + 400 * sc, ox + (x0 + 100) * sc, oy + 470 * sc], outline=ink + (150,), width=S)
        d.rectangle([ox + x0 * sc, oy + 500 * sc, ox + (x0 + 100) * sc, oy + 570 * sc], outline=ink + (150,), width=S)
    for k in range(12):
        Y = oy + (560 + k * 25) * sc
        d.line([ox + 1560 * sc, Y, ox + 1860 * sc, Y], fill=ink + (140,), width=S)
    d.line([ox + 1710 * sc, oy + 560 * sc, ox + 1710 * sc, oy + 860 * sc], fill=ink + (140,), width=S)
    d.ellipse([ox + 1230 * sc, oy + 120 * sc, ox + 1430 * sc, oy + 320 * sc], outline=ink + (150,), width=S)
    # hatching in wet area
    for k in range(-300, 380, 18):
        d.line([ox + max(0, k) * sc, oy + (600 + max(0, -k)) * sc, ox + min(380, k + 260) * sc, oy + (600 + min(260, 260 - (k + 260 - min(380, k + 260)))) * sc], fill=ink + (60,), width=S)
    # dimension string
    Yd = oy + 960 * sc
    d.line([ox, Yd, ox + 1900 * sc, Yd], fill=ink + (180,), width=S)
    for x in gx:
        X = ox + x * sc
        d.line([X - 8 * S, Yd + 8 * S, X + 8 * S, Yd - 8 * S], fill=ink + (220,), width=2 * S)
    img = img.resize((W, H), Image.LANCZOS)
    a = np.asarray(img, np.float32)
    # soft window shadow across the sheet
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    band = ((np.sin((xx * 0.8 + yy) / 170.0) > 0.35)).astype(np.float32)
    band = np.asarray(Image.fromarray((band * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(30)), np.float32) / 255
    a *= (1 - 0.10 * band)[..., None]
    a *= (0.92 + 0.08 * (xx / W))[..., None]
    a = vignette(a, 0.35)
    a = grain(a, rng, 3.5)
    save(a, 'plans.jpg')


if __name__ == '__main__':
    hero(); concrete(); plans(); night()
