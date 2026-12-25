"""KTX=/path/to/ktx python3 tools/hd-arch/textures.py [zinc grime dust trail cards]   Pictures for the ducts of the realistic mode, all drawn in code: public/hd/arch/*.ktx2, PNGs in $HD_WORK.
zinc  0.4 m: R brightness of the crystal, G gloss, BA tilt.   grime 1.2 m: R white rust, G runs and soot, B scratches, A specks.
dust  0.4 m: R brightness, G height, BA slope.   trail 1 x 4 m: R how much a man crawling has wiped off, G what he pushed aside, B prints of hands.   cards: cobwebs, lint, moth, stencils (colour and opacity)."""
import numpy as np, os, subprocess, sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); OUT = f'{ROOT}/public/hd/arch'; WORK = os.environ.get('HD_WORK', '/tmp'); KTX = os.environ.get('KTX', 'ktx'); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1984); F = np.float32
def noise(h, w, scale, seed, slope=1.7, ay=1.0, ax=1.0):
    """tileable cloud, mean 0, spread 1. scale: size of the largest blobs as a share of the picture"""
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal((h, w))); ky = np.fft.fftfreq(h)[:, None] * h * ay * h / max(h, w); kx = np.fft.rfftfreq(w)[None] * w * ax * w / max(h, w); k = np.hypot(kx, ky); k0 = 1 / scale
    f *= 1 / (1 + (k / k0) ** 2) ** (slope / 2 + .5); f[0, 0] = 0; a = np.fft.irfft2(f, (h, w)); return ((a - a.mean()) / a.std()).astype(F)
sat = lambda x: np.clip(x, 0, 1)
def step(a, b, x): t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t)
def slope(h, k): return sat(.5 - k * (np.roll(h, -1, 1) - np.roll(h, 1, 1))), sat(.5 - k * (np.roll(h, -1, 0) - np.roll(h, 1, 0)))
def blur(a, r):   # tileable
    p = int(r * 3) + 1; b = np.pad(a, p, mode='wrap'); im = Image.fromarray((sat(b) * 65535).astype(np.uint16).astype(np.int32), 'I').convert('F').filter(ImageFilter.GaussianBlur(r)) if False else None
    k = np.exp(-.5 * (np.arange(-p, p + 1) / max(r, .01)) ** 2); k /= k.sum(); f = np.fft.fft2(a); h, w = a.shape; ky = np.zeros(h); kx = np.zeros(w)
    for i, q in zip(range(-p, p + 1), k): ky[i % h] += q; kx[i % w] += q
    return np.fft.ifft2(f * np.fft.fft(ky)[:, None] * np.fft.fft(kx)[None]).real.astype(F)
def lines(n, w, h, f):
    """thin lines that go on at the opposite edge"""
    S = 2; im = Image.new('L', (w * S, h * S)); d = ImageDraw.Draw(im)
    for _ in range(n):
        pts, wd, v = f(); pts = np.array(pts) * [w * S, h * S]
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1):
                q = pts + [ox * w * S, oy * h * S]
                if q[:, 0].max() < 0 or q[:, 1].max() < 0 or q[:, 0].min() > w * S or q[:, 1].min() > h * S: continue
                d.line([tuple(p) for p in q], fill=int(v * 255), width=max(1, round(wd * S)))
    return np.asarray(im.resize((w, h), Image.BOX), F) / 255
# drawn at full size, kept at half: from 50 cm in the game nobody sees the difference, and the player loads a third. Grime stays, its scratches are one point wide
HALF = {'zinc', 'dust', 'trail', 'cards'}
def save(name, ch, srgb=False):
    a = (sat(np.dstack(ch)) * 255 + .5).astype(np.uint8); a = (a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 4).astype(F).mean((1, 3)) + .5).astype(np.uint8) if name in HALF else a; p = f'{WORK}/arch_{name}.png'; Image.fromarray(a[::-1]).save(p)
    fmt = 'R8G8B8A8_' + ('SRGB' if srgb else 'UNORM'); cmd = [KTX, 'create', '--format', fmt, '--assign-tf', 'srgb' if srgb else 'linear', '--assign-primaries', 'bt709', '--generate-mipmap', '--mipmap-wrap', 'wrap', '--threads', '3', '--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', '2.0' if name in HALF else '4.0', '--uastc-rdo-d', '16384', '--zstd', '19', p, f'{OUT}/{name}.ktx2']
    r = subprocess.run(cmd, capture_output=True, text=True); print(name, a.shape, r.stderr[-300:] if r.returncode else f'{os.path.getsize(f"{OUT}/{name}.ktx2") / 1e6:.2f} MB')

def zinc():
    n = 1024; G = 34; pts = (np.stack(np.meshgrid(np.arange(G), np.arange(G)), -1).reshape(-1, 2) + rng.uniform(-.08, 1.08, (G * G, 2))) / G; keep = rng.random(len(pts)) > .22; size = rng.lognormal(0, .22, len(pts)); ang = rng.uniform(0, 6.283, len(pts))
    y, x = np.mgrid[0:n, 0:n].astype(F) / n; x = x + noise(n, n, .05, 1) * .0055 + noise(n, n, .016, 2, 1.2) * .0024; y = y + noise(n, n, .05, 3) * .0055 + noise(n, n, .016, 4, 1.2) * .0024
    best = np.full((n, n), 9, F); second = best.copy(); who = np.zeros((n, n), int); cx, cy = (x * G).astype(int), (y * G).astype(int)
    for oy in range(-2, 3):
        for ox in range(-2, 3):
            gx, gy = np.floor(x * G).astype(int) + ox, np.floor(y * G).astype(int) + oy; i = (gy % G) * G + gx % G; dx, dy = x - (pts[i, 0] + (gx - gx % G) / G), y - (pts[i, 1] + (gy - gy % G) / G)
            c, s = np.cos(ang[i]), np.sin(ang[i]); u, v = dx * c + dy * s, -dx * s + dy * c; d = (np.abs(u) ** 1.5 + np.abs(v * 1.35) ** 1.5) ** (1 / 1.5) / size[i] + np.where(keep[i], 0, 9); near = d < best; second = np.where(near, best, np.minimum(second, d)); who = np.where(near, i, who); best = np.where(near, d, best)
    i = who; dx = (x - pts[i, 0] + .5) % 1 - .5; dy = (y - pts[i, 1] + .5) % 1 - .5; th = np.arctan2(dy, dx) - ang[i]; r = np.hypot(dx, dy) * G; edge = second - best
    tone = rng.beta(1.6, 1.9, len(pts))[i]; fern = np.abs(np.cos(3 * th + noise(n, n, .03, 5) * .5)) ** 3; grain = np.sin((dx * np.cos(ang[i] * 2) + dy * np.sin(ang[i] * 2)) * n * .42 + noise(n, n, .02, 6) * 2.2)
    a = .22 + .56 * tone + .13 * fern * sat(1 - r * .7) * (tone > .3) + .035 * grain * (rng.random(len(pts))[i] > .45) + noise(n, n, .3, 7) * .035 + noise(n, n, .006, 8, .6) * .022; a += .16 * step(.006, 0, edge) * (rng.random(len(pts))[i] > .5); a -= .10 * step(.0035, 0, edge) * (rng.random(len(pts))[i] > .6)
    creases = lines(170, n, n, lambda: (lambda p, q, l: ([[p[0], p[1]], [p[0] + math.cos(q) * l, p[1] + math.sin(q) * l]], rng.uniform(.4, .9), rng.uniform(.25, .9)))(rng.random(2), rng.uniform(0, 6.283), rng.uniform(.004, .03))); a = a + creases * .3
    flecks = lines(260, n, n, lambda: (lambda p: ([p, p + rng.uniform(-.002, .002, 2)], rng.uniform(.8, 2.0), 1))(rng.random(2))); a = a * (1 - .55 * flecks)
    tilt = rng.normal(0, 1, (len(pts), 2)); h = noise(n, n, .02, 9, 1.2) * .6 + grain * .12; sx, sy = slope(h, .10); rough = .5 + .28 * (rng.random(len(pts))[i] - .5) + noise(n, n, .08, 10) * .06 + creases * -.2
    save('zinc', [a, rough, sx + tilt[i, 0] * .042, sy + tilt[i, 1] * .042])
def grime():
    n = 1024; c = noise(n, n, .28, 21, 1.5); e = noise(n, n, .03, 22, 1.0); rust = step(.75, 1.5, c + e * .42) * (.55 + .45 * step(-.5, 1., noise(n, n, .012, 23, .8))); rust = np.maximum(rust, step(2.3, 3.0, noise(n, n, .012, 24, 1.0) + c * .35) * .8)
    runs = noise(n, n, .5, 25, 1.4, ay=.07) * .6 + noise(n, n, .12, 26, 1.2, ay=.05) * .6 + c * .3; runs = step(-.4, 2.2, runs)
    def scr():
        p = rng.random(2); q = rng.normal(0, .5) if rng.random() < .7 else rng.uniform(0, 6.28); l = rng.lognormal(-3, .9); b = rng.normal(0, .15); return [[p[0] + math.cos(q + b * t) * l * t, p[1] + math.sin(q + b * t) * l * t] for t in np.linspace(0, 1, 6)], rng.uniform(.35, .9), rng.uniform(.15, .9)
    s = lines(420, n, n, scr); specks = sat(lines(5200, n, n, lambda: (lambda p: ([p, p + rng.uniform(-.0015, .0015, 2)], rng.uniform(.5, 1.6), rng.uniform(.3, 1)))(rng.random(2))) + step(1.6, 3.2, noise(n, n, .008, 27, .9)) * .6)
    save('grime', [rust, runs, s, specks])
def dust():
    n = 1024
    def fib():
        p = rng.random(2); a = rng.uniform(0, 6.28); l = rng.lognormal(-3.6, .7); q = [p]; b = rng.normal(0, 1.6)
        for _ in range(9): a += b * .3 + rng.normal(0, .35); q.append(q[-1] + np.array([math.cos(a), math.sin(a)]) * l / 9)
        return q, rng.uniform(.4, 1.1), rng.uniform(.25, 1)
    f = lines(2600, n, n, fib); f2 = lines(420, n, n, fib); clump = noise(n, n, .09, 41, 1.3); fine = noise(n, n, .010, 42, .9); grit = lines(900, n, n, lambda: (lambda p: ([p, p + rng.uniform(-.0015, .0015, 2)], rng.uniform(1, 3), 1))(rng.random(2)))
    h = sat(.42 + clump * .11 + fine * .045 + f * .16 + f2 * .2 + grit * .3); sx, sy = slope(blur(h, .7), 1.5); a = .5 + clump * .022 + fine * .05 + f * .20 + f2 * .30 - grit * .22 * (rng.random((n, n)) > .3); save('dust', [a, h, sx, sy])
def trail():
    W, H = 512, 2048; y, x = np.mgrid[0:H, 0:W].astype(F); u, v = x / W, y / H; wob = lambda s, k, p: k * np.sin(v * 6.283 * s + p)
    side = lambda c, w, s, p: np.exp(-((u - c - wob(s, .022, p) - wob(s * 3, .009, p * 2)) / w) ** 2)
    streak = noise(H, W, .5, 61, 1.0, ay=.035); fine = noise(H, W, .1, 62, .7, ay=.03); blot = noise(H, W, .12, 63, 1.3)
    knees = np.maximum(side(.33, .060, 2, .4), side(.66, .064, 2, 2.1)); belly = np.exp(-((u - .5 - wob(1, .03, 1)) / .20) ** 4) * .8
    beat = .72 + .28 * np.sin(v * 6.283 * 9 + 1.5 * np.sin(v * 6.283 * 2)); alt = .72 + .28 * np.sin(v * 6.283 * 9 + math.pi + 1.5 * np.sin(v * 6.283 * 2)); knees = np.maximum(side(.33, .060, 2, .4) * beat, side(.66, .064, 2, 2.1) * alt)
    r = np.maximum(knees * 1.05, belly) + streak * .075 + fine * .05 + blot * .05; r = step(.12, .95, r) * sat(.92 + fine * .08); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
    def hand(cx, cy, a, left):
        q = Image.new('L', (150, 170)); e = ImageDraw.Draw(q); e.ellipse([45, 80, 108, 150], fill=205); e.ellipse([58, 98, 92, 132], fill=120); s = -1 if left else 1
        for k, (fx, fy, fa, fl) in enumerate([(54, 84, -14, 44), (68, 78, -4, 52), (83, 78, 5, 48), (98, 85, 16, 38), (106, 118, 58, 36)]):
            t = math.radians(fa); n = np.array([math.sin(t), -math.cos(t)])
            for j, (g, w) in enumerate([(.18, 8), (.55, 7.4), (.95, 7)]): p = np.array([fx, fy]) + n * fl * g; e.ellipse([p[0] - w, p[1] - w * 1.35, p[0] + w, p[1] + w * 1.35], fill=int(rng.uniform(170, 245)))
        if left: q = q.transpose(Image.FLIP_LEFT_RIGHT)
        q = q.resize((108, 122)).rotate(a, resample=Image.BICUBIC, expand=True); im.paste(255, (int(cx * W - q.width / 2), int(cy * H - q.height / 2)), q)
    for k in range(9): hand(.20 + rng.normal(0, .018), (k + .3) / 9.3 + .02, rng.uniform(-6, 22), True); hand(.80 + rng.normal(0, .018), (k + .75) / 9.3, rng.uniform(-22, 6), False)
    pr = np.asarray(im.filter(ImageFilter.GaussianBlur(1.1)), F) / 255; pr *= sat(.86 + blot * .16 + noise(H, W, .01, 64, .7) * .16); push = blur(r, 9) * (1 - r) * 1.6 * sat(.7 + blot * .3) + (blur(pr, 3) - pr).clip(0) * .8
    save('trail', [r, push, pr, sat(.5 + blot * .16 + fine * .1)])
def cards():
    n = 2048; col = np.zeros((n, n, 3), F); al = np.zeros((n, n), F)
    def put(x, y, im):   # premultiplied nothing: colour runs on under the clear part
        a = np.asarray(im, F) / 255; h, w = a.shape[:2]; col[y:y + h, x:x + w] = a[..., :3]; al[y:y + h, x:x + w] = a[..., 3]
    def web(w, kind, seed):
        r = np.random.default_rng(seed); S = 2; m = Image.new('F', (w * S, w * S)); d = ImageDraw.Draw(m); W = w * S; sag = lambda p, q, k: [tuple(np.array(p) * (1 - t) + np.array(q) * t + np.array([0, k * 4 * t * (1 - t)])) for t in np.linspace(0, 1, 14)]
        if kind == 0:
            N = 15; an = np.sort(r.uniform(.02, 1.55, N)); an[0], an[-1] = .0, 1.5707; L = r.uniform(.72, .97, N) * W; L[0] = L[-1] = .98 * W
            for a, l in zip(an, L): d.line(sag((0, 0), (math.cos(a) * l, math.sin(a) * l), 10), fill=.5, width=3)
            for q in np.linspace(.10, .95, 24):
                if r.random() < .22: continue
                for k in range(N - 1):
                    if r.random() < .16: continue
                    a, b = min(q * W * r.uniform(.97, 1.03), L[k]), min(q * W * r.uniform(.97, 1.03), L[k + 1]); p0, p1 = (math.cos(an[k]) * a, math.sin(an[k]) * a), (math.cos(an[k + 1]) * b, math.sin(an[k + 1]) * b); d.line(sag(p0, p1, -.05 * a if False else r.uniform(2, 16)), fill=r.uniform(.2, .45), width=2)
        for _ in range(170 if kind else 60):
            p, q = r.uniform(0, W, 2), r.uniform(0, W, 2)
            if kind == 0: p, q = np.array([r.uniform(0, .5) * W, 0]), np.array([0, r.uniform(0, .5) * W])
            else: p, q = np.array([r.uniform(0, W), 0]), np.array([r.uniform(.15, .85) * W, r.uniform(.2, .98) * W]); 
            d.line(sag(p, q, r.uniform(5, 90)), fill=r.uniform(.08, .32), width=int(r.integers(1, 4)))
        a = np.asarray(m.resize((w, w), Image.BOX), F); y, x = np.mgrid[0:w, 0:w] / w; haze = sat(noise(w, w, .2, seed + 5, 1.3) * .12 + .12); fall = sat(1.15 - np.hypot(x, y)) if kind == 0 else sat(1.05 - y) * sat(4 * x) * sat(4 * (1 - x)); clots = step(1.2, 2.4, noise(w, w, .03, seed + 6, 1.1)) * sat(a * 3 + blur(a, 5) * 6)
        a = sat((a * 1.15 + haze * fall * .8 + clots * .8) * sat(fall * 3)); c = np.full((w, w, 3), [.62, .60, .56], F) * (1 + noise(w, w, .05, seed + 7)[..., None] * .08); return Image.fromarray((sat(np.dstack([c, a])) * 255).astype(np.uint8))
    put(0, 0, web(1024, 0, 71)); put(1024, 0, web(1024, 1, 72))
    def lint(seed, w=512):
        r = np.random.default_rng(seed); S = 2; m = Image.new('F', (w * S, w * S)); t = Image.new('F', (w * S, w * S), .5); d, e = ImageDraw.Draw(m), ImageDraw.Draw(t); W = w * S
        for _ in range(620):
            p = np.array([W / 2, W / 2]) + r.normal(0, .115, 2) * W * [1.25, .8]; a = r.uniform(0, 6.28); b = r.normal(0, .5); l = r.lognormal(-3.7, .55) * W; q = [tuple(p)]
            for _ in range(10): a += b + r.normal(0, .3); p = p + np.array([math.cos(a), math.sin(a)]) * l; q.append(tuple(p))
            wd = int(r.integers(1, 4)); d.line(q, fill=r.uniform(.4, .95), width=wd); e.line(q, fill=r.uniform(.25, .95), width=wd)
        a, k = (np.asarray(z.resize((w, w), Image.BOX), F) for z in (m, t)); y, x = np.mgrid[0:w, 0:w] / w - .5; core = step(.25, .05, np.hypot(x / 1.3, y / .85) + noise(w, w, .12, seed + 1) * .035); a = sat(a + core * .9) * step(.5, .42, np.maximum(abs(x), abs(y))); c = (np.array([.33, .30, .265]) * (.55 + .9 * k + noise(w, w, .05, seed + 2) * .12)[..., None]).astype(F); return Image.fromarray((sat(np.dstack([c, a])) * 255).astype(np.uint8))
    put(0, 1024, lint(81)); put(512, 1024, lint(82))
    def moth(w=512):
        S = 3; W = w * S; im = Image.new('RGBA', (W, W), (96, 82, 62, 0)); d = ImageDraw.Draw(im); c = W / 2; P = lambda l: [(c + s * x * W, y * W) for x, y in l]
        for s in (1, -1):
            d.polygon(P([(.03, .42), (.12, .50), (.26, .60), (.31, .71), (.24, .79), (.12, .76), (.03, .62)]), fill=(150, 134, 106, 255)); d.polygon(P([(.02, .36), (.10, .30), (.30, .22), (.45, .23), (.44, .34), (.36, .47), (.24, .56), (.10, .53), (.02, .46)]), fill=(116, 99, 74, 255))
            for t in np.linspace(0, 1, 9): d.line(P([(.04, .40), (.44 - .16 * t, .25 + .30 * t)]), fill=(84, 70, 52, 255), width=4)
            for y0, q, k in [(0, .60, (72, 59, 43, 255)), (0, .80, (164, 146, 114, 255)), (0, .87, (76, 62, 46, 255))]: d.line(P([(.05 + (.42 * q), .235 + .02 * math.sin(3)), (.40 * q, .40), (.26 * q + .02, .53)]), fill=k, width=16)
            d.ellipse([c + s * .25 * W - 26, .35 * W - 26, c + s * .25 * W + 26, .35 * W + 26], fill=(54, 43, 32, 255)); d.ellipse([c + s * .25 * W - 11, .35 * W - 11, c + s * .25 * W + 11, .35 * W + 11], fill=(170, 150, 116, 255)); d.line(P([(.01, .27), (.05, .17), (.12, .12)]), fill=(70, 58, 44, 255), width=6)
        d.ellipse([c - .035 * W, .28 * W, c + .035 * W, .46 * W], fill=(104, 88, 66, 255)); d.ellipse([c - .028 * W, .42 * W, c + .028 * W, .70 * W], fill=(122, 105, 80, 255)); d.ellipse([c - .022 * W, .245 * W, c + .022 * W, .30 * W], fill=(60, 48, 36, 255))
        for y in np.linspace(.47, .67, 7): d.line([(c - .026 * W, y * W), (c + .026 * W, y * W)], fill=(84, 70, 52, 255), width=5)
        a = np.asarray(im.resize((w, w), Image.LANCZOS), F) / 255; a = a.copy(); a[..., :3] *= (1 + noise(w, w, .02, 91, .8) * .10 + noise(w, w, .10, 92) * .07)[..., None]; a[..., 3] *= step(-2.6, -1.9, noise(w, w, .06, 93)); return Image.fromarray((sat(a) * 255).astype(np.uint8))
    put(1024, 1024, moth())
    def needles(w=512):
        S = 2; im = Image.new('RGBA', (w * S, w * S), (92, 74, 46, 0)); d = ImageDraw.Draw(im)
        for _ in range(46):
            p = np.random.default_rng(_ + 5).uniform(.14, .86, 2) * w * S; a = rng.uniform(0, 6.28); l = rng.uniform(.10, .19) * w; b = rng.normal(0, .25); q = [tuple(p + l * S * t * np.array([math.cos(a + b * t), math.sin(a + b * t)])) for t in np.linspace(-.5, .5, 7)]; k = rng.uniform(.55, 1.2); d.line(q, fill=(int(118 * k), int(88 * k), int(50 * k), 255), width=int(rng.integers(5, 9)))
        return im.resize((w, w), Image.LANCZOS)
    put(1536, 1024, needles())
    font = lambda s: ImageFont.truetype('/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf', s)
    def stencil(text, w, h, size, colr, bridge=True):
        S = 2; m = Image.new('L', (w * S, h * S)); d = ImageDraw.Draw(m); f = font(size * S); b = d.textbbox((0, 0), text, font=f); d.text(((w * S - b[2] - b[0]) / 2, (h * S - b[3] - b[1]) / 2), text, font=f, fill=255); 
        if '→' in text: pass
        if bridge:
            for x in range(int((w * S - b[2] + b[0]) / 2), int((w * S + b[2] - b[0]) / 2), int(size * S * .37)): d.line([(x + size * S * .17, 0), (x + size * S * .17, h * S)], fill=0, width=int(size * S * .028))
        a = np.asarray(m.resize((w, h), Image.LANCZOS), F) / 255; q = np.zeros((max(w, h),) * 2, F); q[:h, :w] = a; over = blur(q, 5) * .22; g = noise(*q.shape, .05, 95, 1.0); a = sat((q * sat(1.02 + g * .13 - step(1.3, 2.2, noise(*q.shape, .02, 96, .9)) * .8) + over * step(-.5, 1.5, g)))[:h, :w]; c = np.ones((h, w, 3), F) * np.array(colr, F); return Image.fromarray((sat(np.dstack([c, a])) * 255).astype(np.uint8))
    put(0, 1536, stencil('В-2   ПРИТОК', 1024, 220, 190, (.60, .10, .07))); put(0, 1760, stencil('ЛЮК ОЧИСТКИ', 640, 130, 110, (.055, .055, .06))); put(0, 1892, stencil('ОЦ 0,7   1 СОРТ   82-1107', 640, 70, 44, (.10, .12, .28), False))
    im = Image.new('RGBA', (360, 220 * 1), (153, 26, 18, 0)); d = ImageDraw.Draw(im); d.polygon([(30, 85), (215, 85), (215, 40), (330, 110), (215, 180), (215, 135), (30, 135)], fill=(153, 26, 18, 235)); d.line([(120, 0), (120, 220)], fill=(153, 26, 18, 0), width=9); put(640, 1760, im)
    # cloth tape with frayed ends
    w, h = 512, 160; y, x = np.mgrid[0:h, 0:w]; q = noise(w, w, .02, 97, .8)[:h, :w]; weave = .5 + .5 * np.sin(x * 1.57) * np.sin(y * 1.57); a = step(0, 5, x - 22 - q * 7) * step(0, 5, w - 24 - x - q * 7) * step(0, 2, y - 14) * step(0, 2, h - 14 - y); k = .055 * (.8 + .35 * weave + .12 * noise(w, w, .2, 98)[:h, :w]); put(1024, 1536, Image.fromarray((sat(np.dstack([k * 2.3, k * 2.25, k * 2.2, a])) * 255).astype(np.uint8)))
    # a cigarette end pressed flat on the sheet is a thing; its ash is a stain
    w = 256; y, x = np.mgrid[0:w, 0:w] / w - .5; r = np.hypot(x, y) + noise(w, w, .1, 99) * .03; a = step(.42, .05, r) * sat(.6 + noise(w, w, .03, 100) * .3); put(1536, 1536, Image.fromarray((sat(np.dstack([np.full((w, w), .08)] * 3 + [a])) * 255).astype(np.uint8)))
    im = [col[..., k] for k in range(3)] + [al]; save('cards', im, True)
if __name__ == '__main__':
    for k in sys.argv[1:] or ['zinc', 'grime', 'dust', 'trail', 'cards']: globals()[k]()
