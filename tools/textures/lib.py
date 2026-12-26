"""Shared helpers: periodic noise, photo loading with baked light, grading, palette reduction.
Images are float arrays (h, w, 3) in 0..1 sRGB. Everything wraps at the edges unless noted."""
import json, os, zlib
import numpy as np
np.seterr(all='ignore')
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'public', 'tex')
RAW = os.environ.get('TEX_RAW', ''); ONLY = os.environ.get('TEX_ONLY', '').split()   # TEX_ONLY="name name": only these pictures of a module
MATERIALS = {}   # name -> entry, filled by save()
ORIGIN = {}      # name -> list of source ids ([] = generated in code)
_used = []

# ---------------------------------------------------------------- maths
def rng(seed): return np.random.default_rng(zlib.crc32(str(seed).encode()))
def clip(a): return np.clip(a, 0, 1)
def ss(a, b, x): t = clip((x - a) / (b - a)); return t * t * (3 - 2 * t)
def lerp(a, b, t):
    t = np.asarray(t)
    if t.ndim == 2 and (np.ndim(a) == 3 or np.ndim(b) == 3 or np.shape(a) == (3,) or np.shape(b) == (3,)): t = t[..., None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t
def C(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def flat(c, h, w=None): return np.ones((h, w or h, 3)) * (C(c) if isinstance(c, str) else c)
def luma(a): return a @ np.array([.299, .587, .114])
def grid(h, w=None): w = w or h; return np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)

def _freq(h, w): return np.fft.fftfreq(w)[None, :] * w, np.fft.fftfreq(h)[:, None] * h
def blur(a, sx, sy=None):
    """periodic gaussian blur, sigma in pixels"""
    sy = sx if sy is None else sy
    if a.ndim == 3: return np.stack([blur(a[..., i], sx, sy) for i in range(a.shape[2])], -1)
    h, w = a.shape; fx, fy = _freq(h, w)
    g = np.exp(-2 * np.pi ** 2 * ((fx / w * sx) ** 2 + (fy / h * sy) ** 2))
    return np.fft.ifft2(np.fft.fft2(a) * g).real
def noise(h, lo, hi, beta=1.0, seed=0, w=None, ax=1.0, ay=1.0):
    """periodic band-limited noise, lo..hi cycles per tile, unit std. ax>1 stretches along x, ay>1 along y"""
    w = w or h; fx, fy = _freq(h, w)
    f = np.sqrt((fx * ax) ** 2 + (fy * ay) ** 2); f[0, 0] = 1e9
    amp = f ** -beta * (f >= lo) * (f <= hi)
    n = np.fft.ifft2(np.fft.fft2(rng(seed).standard_normal((h, w))) * amp).real
    return (n - n.mean()) / (n.std() + 1e-9)
def cells(h, k, seed, w=None, jitter=1.0):
    """periodic Worley: returns (f1, f2, id) with distance in cell units"""
    w = w or h; r = rng(seed); kx = k; ky = max(1, round(k * h / w))
    gx, gy = np.meshgrid(np.arange(kx), np.arange(ky))
    px = (gx + .5 + (r.random((ky, kx)) - .5) * jitter); py = (gy + .5 + (r.random((ky, kx)) - .5) * jitter)
    X, Y = grid(h, w); X = X * kx; Y = Y * ky
    f1 = np.full((h, w), 9.); f2 = f1.copy(); ids = np.zeros((h, w), int)
    for dy in range(-1, 2):
        for dx in range(-1, 2):
            cx = np.floor(X).astype(int) + dx; cy = np.floor(Y).astype(int) + dy
            ox = np.floor(cx / kx) * kx; oy = np.floor(cy / ky) * ky
            qx = px[cy % ky, cx % kx] + ox; qy = py[cy % ky, cx % kx] + oy
            d = np.hypot(X - qx, Y - qy); i = (cy % ky) * kx + cx % kx
            n1 = d < f1; f2 = np.where(n1, f1, np.minimum(f2, d)); ids = np.where(n1, i, ids); f1 = np.where(n1, d, f1)
    return f1, f2, ids
def relief(hm, k=1.0):
    """multiplicative shading for a height map in pixels, lit from the upper left"""
    gx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) / 2; gy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) / 2
    return np.clip(1 + k * (gx * .55 + gy * .8), .25, 1.9)
def cavity(hm, r, k=1.0): return np.clip(1 - k * np.maximum(blur(hm, r) - hm, 0) + .35 * k * np.maximum(hm - blur(hm, r), 0), .2, 1.5)
def mul(img, m): return img * (m[..., None] if m.ndim == 2 else m)
def tile(a, ny, nx): return np.tile(a, (ny, nx) + (1,) * (a.ndim - 2))
def roll(a, fy, fx): return np.roll(a, (int(fy * a.shape[0]), int(fx * a.shape[1])), (0, 1))

# ---------------------------------------------------------------- PIL bridge
def pil(a): return Image.fromarray((clip(a) * 255 + .5).astype(np.uint8))
def arr(im): return np.asarray(im, float) / 255
def resize(a, h, w=None):
    w = w or h
    if a.shape[:2] == (h, w): return a
    if a.ndim == 2: return arr(pil(a).resize((w, h), Image.LANCZOS))
    # periodic pad so that the filter does not break the seam
    H, W = a.shape[:2]; py, px = max(8, H // 8), max(8, W // 8)
    p = np.pad(a, ((py, py), (px, px), (0, 0)), 'wrap')
    sy, sx = h / H, w / W
    return arr(pil(p).resize((w, h), Image.LANCZOS, box=(px, py, px + W, py + H)))
def draw(img, fn):
    """fn(d) draws with alpha onto img"""
    base = pil(img).convert('RGBA'); ov = Image.new('RGBA', base.size, (0, 0, 0, 0)); fn(ImageDraw.Draw(ov))
    return arr(Image.alpha_composite(base, ov).convert('RGB'))
def mask(h, fn, w=None, wrap=False, soft=0):
    """white-on-black mask drawn at 2x; wrap repeats the drawing so it tiles"""
    w = w or h; S = 2
    im = Image.new('L', (w * S, h * S), 0); d = ImageDraw.Draw(im)
    class P:  # scaled proxy
        def __init__(s, ox, oy): s.ox, s.oy = ox, oy
        def q(s, pts):
            pts = np.asarray(pts, float).reshape(-1, 2); return [((x + s.ox) * S, (y + s.oy) * S) for x, y in pts]
        def line(s, p, v=1., width=1): d.line(s.q(p), fill=int(v * 255), width=max(1, round(width * S)), joint='curve')
        def rect(s, p, v=1.): d.rectangle([c for q in s.q(p) for c in q], fill=int(v * 255))
        def rrect(s, p, r, v=1.): d.rounded_rectangle([c for q in s.q(p) for c in q], r * S, fill=int(v * 255))
        def ell(s, x, y, rx, ry=None, v=1.): ry = ry or rx; d.ellipse([c for q in s.q([(x - rx, y - ry), (x + rx, y + ry)]) for c in q], fill=int(v * 255))
        def poly(s, p, v=1.): d.polygon(s.q(p), fill=int(v * 255))
        def text(s, x, y, t, size, v=1., font='sans', anchor='mm'): d.text(s.q([(x, y)])[0], t, fill=int(v * 255), font=fnt(font, size * S), anchor=anchor)
    for oy in ((-h, 0, h) if wrap else (0,)):
        for ox in ((-w, 0, w) if wrap else (0,)): fn(P(ox, oy))
    a = arr(im.resize((w, h), Image.LANCZOS))
    return blur(a, soft) if soft else a
FONTS = {'sans': ['/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'],
         'narrow': ['/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'],
         'serif': ['/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'],
         'mono': ['/System/Library/Fonts/Supplemental/Courier New Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'],
         'stencil': ['/System/Library/Fonts/Supplemental/Stencil.ttf', '/System/Library/Fonts/Supplemental/Arial Black.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']}
for _d in ('C:/Windows/Fonts', '/mnt/c/Windows/Fonts'):          # the same faces on a PC
    for _k, _f in (('sans', 'arialbd'), ('narrow', 'ARIALNB'), ('serif', 'timesbd'), ('mono', 'courbd'), ('stencil', 'STENCIL'), ('stencil', 'ariblk'), ('narrow', 'arialbd')): FONTS[_k].insert(-1 if _k != 'stencil' else len(FONTS[_k]), f'{_d}/{_f}{".TTF" if _f.isupper() else ".ttf"}')
def fnt(name, size):
    for p in FONTS[name]:
        if os.path.exists(p): return ImageFont.truetype(p, int(size))
    return ImageFont.load_default(int(size))
def text(img, x, y, t, size, col='#111111', font='sans', anchor='mm', a=1.0, rot=0, wear=0, seed=1):
    m = mask(img.shape[0], lambda p: p.text(x, y, t, size, 1, font, anchor), img.shape[1])
    if rot: m = arr(pil(m).rotate(rot, center=(x, y), resample=Image.BICUBIC))
    if wear: m = m * ss(-wear, -wear + .8, noise(img.shape[0], 8, 90, .4, seed, img.shape[1]) + 1.2 - wear)
    return lerp(img, C(col), m * a)

# ---------------------------------------------------------------- photos
def raw(i, kind='color'):
    for e in ('.jpg', '.png'):
        p = f'{RAW}/{i}/{kind}{e}'
        if os.path.exists(p):
            if i not in _used: _used.append(i)
            im = Image.open(p)
            if kind in ('ao', 'height', 'opacity', 'rough', 'metal'):
                a = np.asarray(im, float); a = a[..., 0] if a.ndim == 3 else a
                return a / (65535 if a.max() > 256 else 255)
            return arr(im.convert('RGB'))
    return None
def photo(i, n=512, ao=.8, light=.55, crop=None, rot=0, flatten=0.0):
    """photo colour x ambient occlusion x directional light from its normal map, resized to n.
    crop=(x, y, size) in 0..1 of the source; a crop is made tileable by cross-fading"""
    c = raw(i)
    if c is None: raise FileNotFoundError(f'{i}: run fetch.py first')
    a = raw(i, 'ao'); nm = raw(i, 'normal'); H, W = c.shape[:2]
    if a is not None: c = mul(c, a ** ao)
    if nm is not None and light:
        v = nm * 2 - 1; c = mul(c, np.clip(1 + light * (v[..., 0] * -.55 + v[..., 1] * .75), .3, 1.8))
    if rot: c = np.rot90(c, rot).copy()
    if crop:
        x, y, s = crop; k = int(s * W); c = np.roll(c, (-int(y * H), -int(x * W)), (0, 1)); m = int(min(k * .22, W - k)) if s < 1 else 0
        if m:
            d = c[:k + m, :k + m].copy(); t = np.linspace(0, 1, m); t = t * t * (3 - 2 * t)
            d[:m] = d[:m] * t[:, None, None] + d[k:k + m] * (1 - t[:, None, None]); d = d[:k]
            d[:, :m] = d[:, :m] * t[None, :, None] + d[:, k:k + m] * (1 - t[None, :, None]); c = d[:, :k]
        else: c = c[:k, :k]
    c = resize(clip(c), n)
    if flatten:
        l = blur(luma(c), n / 7); c = clip(mul(c, (l.mean() / np.maximum(l, .02)) ** flatten))
    return c

# ---------------------------------------------------------------- grading and grime
def grade(img, lum=None, sat=1.0, tint=None, tk=.5, con=None, gain=1.0):
    """lum: target mean luma 0..1. con: target std of luma. tint: colour whose hue is mixed in by tk"""
    l = luma(img)[..., None]; img = l + (img - l) * sat
    if tint is not None:
        t = C(tint) if isinstance(tint, str) else tint; t = t / (luma(t) + 1e-6); img = img * (1 - tk) + l * t * tk
    if con is not None:
        l = luma(img); m, s = l.mean(), l.std() + 1e-6; img = mul(img, np.clip((m + (l - m) * min(con / s, 4)), .01, None) / np.maximum(l, .01))
    if lum is not None:
        for _ in range(3): img = clip(img * (lum / max(luma(clip(img)).mean(), .01)))
    return clip(img * gain)
def grime(img, k=.35, seed=1, col='#3a3128', lo=2, hi=70, th=-.6, ay=1.0):
    """soft uneven dirt: broad patches broken up by fine grain, never hard-edged blobs"""
    h, w = img.shape[:2]; n = noise(h, lo, 9, .9, f'g{seed}', w, ay=ay) * .75 + noise(h, 8, hi, .7, f'gf{seed}', w, ay=ay) * .65
    m = ss(th, 3.0, n) * k
    return img * (1 - m[..., None]) + img * C(col) * 1.6 * m[..., None]
def speck(img, k=.05, seed=1, lo=40, hi=200): h, w = img.shape[:2]; return clip(mul(img, 1 + k * noise(h, lo, hi, .2, f's{seed}', w)))
def streaks(h, seed, w=None, lo=3, hi=60, th=.4, width=1.0):
    """run-off mask: many soft drips that start sharply and fade downwards. higher th = fewer"""
    w = w or h; r = rng(f'k{seed}'); n = int(170 / (.35 + max(th, 0) * 1.6)); acc = np.zeros((h, w)); xs = np.arange(w); ys = np.arange(h)
    clusters = r.random(7)
    for _ in range(n):
        x = (clusters[r.integers(7)] + r.normal() * .06 if r.random() < .55 else r.random()) * w; y = r.random() * h; L = (.12 + .75 * r.random() ** 1.7) * h; s = (.5 + 2.2 * r.random() ** 3) * h / 512 * 1.6 * width
        d = (xs - x + w / 2) % w - w / 2; t = ((ys - y) % h) / L
        acc += np.outer(np.where(t < 1, ss(0, .03, t) * (1 - t) ** 1.3, 0), np.exp(-(d / s) ** 2 / 2)) * (.25 + .5 * r.random())
    return clip(1 - np.exp(-acc * 1.3)) * clip(.85 + .22 * noise(h, 10, 120, .5, f'kn{seed}', w, ay=3))
def scratches(h, n, seed, w=None, length=.35, width=1.0, ang=None, spread=3.2):
    w = w or h; r = rng(f'c{seed}'); L = []
    for _ in range(n):
        x, y = r.random() * w, r.random() * h; a = (r.random() * spread if ang is None else ang + r.normal() * .12); l = r.random() ** 2 * length * h
        c = r.normal() * .4; pts = [(x + np.cos(a + c * t) * l * t, y + np.sin(a + c * t) * l * t) for t in np.linspace(0, 1, 7)]
        L.append((pts, .3 + .7 * r.random(), width * (.5 + r.random())))
    return mask(h, lambda p: [p.line(q, v, z) for q, v, z in L], w, wrap=True)
def spangle(h, k, seed, w=None):
    """galvanised zinc flakes"""
    f1, f2, i = cells(h, k, seed, w); r = rng(f'{seed}i').random(i.max() + 1)
    X, Y = grid(h, w); th = rng(f'{seed}a').random(i.max() + 1)[i] * 6.28
    return (r[i] - .5) * .8 + .25 * np.sin((X * np.cos(th) + Y * np.sin(th)) * k * 9) * (f2 - f1) + .25 * (ss(0, .12, f2 - f1) - 1)
def bevel_rects(h, rects, w=None, r=2, soft=1.0): return blur(mask(h, lambda p: [p.rrect([(a, b), (c, d)], r) for a, b, c, d in rects], w), soft)

# ---------------------------------------------------------------- output
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 15 / 32
def quantise(rgb, colors, dither):
    im = pil(rgb); q = im.quantize(colors, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE)
    pal = np.asarray(q.getpalette()[:colors * 3], float).reshape(-1, 3); n = len(np.unique(np.asarray(q))); pal = pal[:max(n, 1)]
    h, w = rgb.shape[:2]; px = np.asarray(im, float)
    # ordered dither amplitude follows the spacing of the palette
    d2 = ((pal[:, None] - pal[None]) ** 2).sum(-1) + np.eye(len(pal)) * 1e9; gap = np.sqrt(d2.min(1)).mean() if len(pal) > 1 else 0
    px = px + (np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w] * min(gap, 14) * dither)[..., None]
    out = np.empty((h, w), int)
    for y in range(h): out[y] = ((px[y][:, None] - pal[None]) ** 2).sum(-1).argmin(1)
    return out.astype(np.uint8), pal
def save(name, img, surface, metres, px=128, py=None, alpha=None, colors=48, dither=.8, sharp=.6, cool=.12, fit=None, tile=True, alevels=16):
    """px = width, py = height of the final texture"""
    global _used
    if ONLY and name not in ONLY: _used = []; return
    py = py or px; img = resize(clip(img), py, px) if tile else arr(pil(img).resize((px, py), Image.LANCZOS))
    if sharp: img = clip(img + sharp * (img - blur(img, .8)) * 1.0)
    if cool:  # one shared grade: cold shadows, slightly sour highlights, a touch less colour
        l = luma(img)[..., None]; img = l + (img - l) * .9
        img = clip(img * ((1 - cool) + cool * lerp(np.array([.86, 1.0, 1.14]), np.array([1.03, 1.01, .92]), np.repeat(ss(.05, .75, l), 3, 2))))
    os.makedirs(OUT, exist_ok=True); f = f'{OUT}/{name}.png'
    if alpha is None:
        q, pal = quantise(img, colors, dither); im = Image.fromarray(q, 'P'); im.putpalette(pal.astype(np.uint8).tobytes()); im.save(f, optimize=True)
    else:
        a = arr(pil(alpha).resize((px, py), Image.LANCZOS)) if alpha.shape != (py, px) else clip(alpha)
        t = np.tile(BAYER, (py // 4 + 1, px // 4 + 1))[:py, :px]
        a = np.clip(np.round(a * (alevels - 1) + t * .9), 0, alevels - 1) / (alevels - 1) if alevels > 2 else (a > .45) * 1.
        q, pal = quantise(img, colors, dither); rgb = pal[q].astype(np.uint8)
        Image.fromarray(np.dstack([rgb, (a * 255 + .5).astype(np.uint8)]), 'RGBA').save(f, optimize=True)
    e = {'size': metres, 'surface': surface, 'alpha': alpha is not None}
    if fit: e['fit'] = list(fit)
    MATERIALS[name] = e; ORIGIN[name] = list(_used); _used = []
