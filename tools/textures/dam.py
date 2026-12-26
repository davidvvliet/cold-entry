"""High Water (m8): the dam, the drowned church, the jungle, the villa. Drawn entirely in code."""
import numpy as np
from lib import *

def boards(h, seed, n=8):
    """board-marked concrete: n planks per tile, each with its own tone and grain"""
    x, y = grid(h); r = rng(seed); k = np.floor(y * n).astype(int) % n; f = (y * n) % 1; tone = r.uniform(-.07, .07, n)[k]
    seam = ss(.05, 0, np.minimum(f, 1 - f)); off = r.uniform(0, 1, n)[k]; but = ss(.006, 0, np.abs(((x + off) % 1) - .5))
    return tone, np.clip(seam + but * .8, 0, 1), noise(h, 2, 120, .5, f'{seed}g', ay=9)
def concrete(h, seed, a='#6d6c62', b='#8a887b', n=8):
    t, s, g = boards(h, seed, n); m = clip(.5 + t * 2 + g * .10 + noise(h, 1, 10, 1.2, f'{seed}m') * .22); im = lerp(C(a), C(b), m); im = mul(im, 1 - s * .33); pit = ss(1.9, 2.4, noise(h, 30, 180, .1, f'{seed}p')); return mul(im, 1 - pit * .4)
def weep(im, seed, k=.5, col='#c9c6b4'):
    h = im.shape[0]; st = streaks(h, f'{seed}s', lo=5, hi=60, th=.7); return lerp(im, C(col), clip(st * k))
def moss(h, seed): m = noise(h, 2, 90, .8, f'{seed}a'); return lerp(C('#1f2a16'), C('#566331'), clip(.45 + m * .22 + noise(h, 60, 250, .1, f'{seed}b') * .14))

def gauge():
    W, H = 512, 1600; im = flat('#d9d6c6', H, W); im = mul(im, .97 + .04 * noise(H, 2, 40, 1, 'gg', W)); cw, ch = W // 4, H // 4
    def f(p):
        for n in range(16):
            x, y = (n % 4) * cw, (n // 4) * ch
            for k in range(10):
                yy = y + ch - k * ch / 10; w = 62 if k == 0 else 44 if k == 5 else 28; p.rect([(x + 3, yy - (8 if k == 0 else 5)), (x + 3 + w, yy)])
                if k % 2 == 0 and k: p.rect([(x + 3, yy - ch / 10), (x + 16, yy)])
            p.text(x + cw * .66, y + ch - 62, str(n), 92 if n < 10 else 74)
    im = lerp(im, C('#15140f'), mask(H, f, W) * .92); x, y = 0, ch
    im[2 * ch - 44:2 * ch - 10, 0:cw] = C('#9c2016'); im = text(im, cw // 2, 2 * ch - 27, 'CELDAS', 30, '#e9e4d2')
    for n in range(1, 4): im[:, n * cw - 2:n * cw + 2] *= .5
    rust = ss(1.1, 2.0, noise(H, 3, 60, .7, 'gr', W)); im = lerp(im, C('#5b3a20'), rust * .8); im = lerp(im, C('#6d6b4c'), ss(.2, 2.2, noise(H, 1, 18, 1.2, 'gd', W, ay=3)) * .45)
    save('m8_gauge', im, 'metal', 1.28, 256, 800, fit=[1.28, 4], tile=False, colors=40, cool=.05)
def frond():
    W, H = 128, 512; im = lerp(C('#1f3216'), C('#4f6b2b'), clip(.5 + .25 * noise(H, 3, 80, .6, 'fr', W))); r = rng('fr2')
    def f(p):
        p.rect([(0, 0), (7, H)])
        for k in range(30):
            y = H - 10 - k * 17; L = W * (.5 + .5 * np.sin(min(1, (k + 3) / 16) * 1.57)) * (1 - max(0, k - 18) / 14) * r.uniform(.8, 1); up = 34 + k * 1.6; p.poly([(2, y), (L * .5, y - up * .62 - 6), (L, y - up), (L * .5, y - up * .45 + 5), (2, y + 9)])
    a = mask(H, f, W); rib = mask(H, lambda p: p.rect([(0, 0), (4, H)]), W); im = lerp(im, C('#8a8a4c'), rib * .8); x, y = grid(H, W); im = mul(im, .75 + .5 * x); save('m8_frond', im, 'grass', .45, 64, 256, alpha=a, alevels=2, fit=[.45, 2.6], tile=False, colors=24)
def board():
    W, H = 768, 192; im = flat('#5a6a58', H, W); im = mul(im, 1 + .05 * noise(H, 2, 60, .8, 'bo', W)); names = ['LAGO', 'POZO', 'GALERIA', 'SALA']; sw = ['COMPUERTA', 'DESAGUE', 'TOMA BAJA', 'TOMA ALTA', 'BOMBA 1', 'BOMBA 2', 'RED', 'BATERIA', 'ALARMA', 'LUCES', 'SIRENA', 'PRUEBA']
    for i, n in enumerate(names):
        x = 96 + i * 192; im = lerp(im, C('#16150f'), mask(H, lambda p: p.rrect([(x - 66, 12), (x + 66, 44)], 3), W)); im = text(im, x, 28, n, 24, '#d8d2bb', 'narrow')
    for i, n in enumerate(sw):
        x = 32 + i * 64; im = lerp(im, C('#23241f'), mask(H, lambda p: [p.ell(x, 96, 17), p.rect([(x - 27, 126), (x + 27, 142)])], W)); im = lerp(im, C('#a9a693'), mask(H, lambda p: p.line([(x, 96), (x + (9 if i % 3 else -9), 82)], 1, 6), W)); im = text(im, x, 134, n, 9.5, '#d6d0ba', 'narrow'); c = ['#b03024', '#3f8a46', '#c09a35'][i % 3]; im = lerp(im, C(c), mask(H, lambda p: p.ell(x, 164, 7), W))
    im = grime(im, .3, 'bod') if im.shape[0] == im.shape[1] else im; save('m8_board', im, 'metal', 2.4, 384, 96, fit=[2.4, .6], tile=False, colors=40)
def jungle():
    W, H = 1536, 512; x, y = grid(H, W); r = rng('ju'); top = .62 + .09 * noise(H, 1, 5, 1, 'jt', W)[0] + .05 * noise(H, 5, 30, .5, 'ju2', W)[0]; a = (1 - y < top[None, :]).astype(float)
    crown = noise(H, 6, 40, .9, 'jc', W, ay=1.3); im = lerp(C('#05090a'), C('#16221a'), clip(.35 + crown * .3 + (.7 - y) * .3)); im = mul(im, clip(1.25 - y))
    def f(p):
        for k in range(16):
            px = r.uniform(0, W); py = H * (1 - r.uniform(.72, .95)); p.line([(px, H), (px + r.uniform(-20, 20), py)], 1, 5)
            for j in range(11): t = j / 11 * 6.28 + r.uniform(0, .4); q = r.uniform(34, 52); p.poly([(px, py), (px + np.cos(t) * q * .55, py + np.sin(t) * q * .3 - 12), (px + np.cos(t) * q, py + np.sin(t) * q * .4 + 12), (px + np.cos(t) * q * .5, py + np.sin(t) * q * .3 - 4)])
    a = np.maximum(a, mask(H, f, W, wrap=False)); save('m8_jungle', im, 'grass', 24, 768, 256, alpha=a, alevels=2, fit=[24, 8], tile=False, colors=24)
def crack(h, seed, n, w=.006): f1, f2, _ = cells(h, n, seed); return ss(w, 0, f2 - f1) * ss(.2, 1.2, noise(h, 1, 8, 1, seed + 'k'))
def lime(N):
    im = lerp(C('#a9a596'), C('#c6c2b3'), clip(.5 + .13 * noise(N, 1, 16, 1.3, 'li') + .05 * noise(N, 8, 90, .6, 'lj'))); im = mul(im, 1 - .28 * crack(N, 'lc', 3)); ring = ss(.9, 2.0, noise(N, 1, 5, 1.2, 'lw')); im = lerp(im, C('#8d8263'), ring * .14 + .08 * ss(.12, .0, np.abs(noise(N, 1, 5, 1.2, 'lw') - .9))); save('villa_ceiling', im, 'concrete', 3.0, 256)
def render(N):
    im = lerp(C('#6b6a5f'), C('#918f81'), clip(.5 + .16 * noise(N, 1, 20, 1.1, 're') + .05 * noise(N, 30, 200, .2, 'rf'))); st = streaks(N, 'res', lo=6, hi=70, th=.45); im = lerp(im, C('#34352b'), clip(st * .5)); st = streaks(N, 'ret', lo=4, hi=30, th=.8); im = lerp(im, C('#b3b0a0'), clip(st * .3)); im = mul(im, 1 - .3 * crack(N, 'rec', 3, .008)); im = lerp(im, moss(N, 'rem'), ss(1.1, 2.2, noise(N, 1, 30, .9, 'ren', ay=.5)) * .6); save('m8_render', im, 'concrete', 3.0, 256)
def rubble(N, seed, rows=26, per=17):
    """field stones laid in rough courses, the way a village mason lays them: long ones, short ones, a joint of lime between. Tone and joint (0 to 1)"""
    x, y = grid(N); r = rng(seed); y = y + .010 * noise(N, 2, 9, 1, seed + 'c'); x = x + .006 * noise(N, 8, 40, .8, seed + 'd'); h = r.uniform(.7, 1.35, rows); e = np.concatenate([[0], np.cumsum(h)]) / h.sum(); v = y % 1; k = np.clip(np.searchsorted(e, v.ravel(), side='right').reshape(v.shape) - 1, 0, rows - 1); dy = np.minimum(v - e[k], e[k + 1] - v); tone = np.zeros_like(x); dx = np.ones_like(x)
    for j in range(rows):
        w = r.uniform(.5, 1.7, per); c = np.concatenate([[0], np.cumsum(w)]) / w.sum(); u = (x + r.uniform()) % 1; q = np.clip(np.searchsorted(c, u.ravel(), side='right').reshape(u.shape) - 1, 0, per - 1); m = k == j; tone = np.where(m, r.uniform(-1, 1, per)[q], tone); dx = np.where(m, np.minimum(u - c[q], c[q + 1] - u), dx)
    return tone, ss(.0055, .0015, np.minimum(dx, dy) + .0012 * noise(N, 30, 120, .4, seed + 'j'))
def church(N):
    # 5.6 m of wall, its foot at y 5 of the map: lime render over rubble stone, mud up to a man's chest from forty years in the lake. The render has let go low down, where the wall drew water, and hardly anywhere else
    x, y = grid(N); tone, jo = rubble(N, 'chq'); st = lerp(C('#625b4a'), C('#8d8570'), clip(.5 + .34 * tone + .10 * noise(N, 20, 120, .5, 'chs'))); st = lerp(st, C('#474133'), jo * .75); re = lerp(C('#8f8871'), C('#aaa28a'), clip(.5 + .2 * noise(N, 1, 30, 1, 'chr') + .06 * noise(N, 40, 200, .3, 'chg')))
    d = .55 * noise(N, 2, 40, 1.25, 'chf') + (y - .70) * 9; fallen = ss(.0, .10, d); lip = ss(-.42, -.02, d) * (1 - fallen); im = lerp(mul(re, 1 - .16 * lip), st, fallen); im = mul(im, 1 - .4 * ss(.0, .06, d) * ss(.30, .08, d)); im = mul(im, 1 - .30 * ss(.006, .0, np.abs(noise(N, 2, 14, 1, 'chk')) / 14) * ss(.9, 1.7, noise(N, 2, 7, 1, 'chkm')) * (1 - fallen))
    k = streaks(N, 'chw', lo=5, hi=50, th=.5); im = lerp(im, C('#3a3a2c'), clip(k * .45)); line = y + .02 * noise(N, 2, 30, .8, 'chl'); im = lerp(im, C('#4a3c28'), ss(.80, .83, line) * .8); im = lerp(im, C('#8b7a58'), ss(.012, 0, np.abs(line - .79)) * .5); im = lerp(im, C('#7d7050'), ss(.01, 0, np.abs(line - .70)) * .35)
    save('m8_church_wall', np.roll(im, -int(round(N * (5 / 5.6 % 1))), axis=0), 'stone', 5.6, 256)
def plate():
    W, H = 512, 256; im = flat('#7d6a3c', H, W); im = mul(im, 1 + .08 * noise(H, 2, 80, .8, 'pl', W)); im = lerp(im, C('#20190c'), mask(H, lambda p: p.rrect([(14, 14), (W - 14, H - 14)], 10), W) * .82)
    for t, y, z in (('HALDER Y CIA', 62, 44), ('TURBINA No 2', 118, 40), ('4 200 kW    1941', 168, 34), ('AGUA HONDA', 212, 28)): im = text(im, W // 2, y, t, z, '#c9b476', 'narrow')
    save('m8_plate', im, 'metal', .9, 128, 64, fit=[.9, .45], tile=False, colors=24)
def hall():
    N = 512; x, y = grid(N); Q = lambda a, h, y0: np.roll(a, -int(round(N * (y0 / h % 1))), axis=0)
    # dado of the turbine hall, 2.6 m from its floor at y 4: cream tiles, a green course, lime wash above; the black foot of forty years of mopping
    r = 13; ty = ((1 - y) * r).astype(int); u, v = (x * r) % 1, (y * r) % 1; jt = ss(.075, .02, np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))); k = rng('ht').uniform(.93, 1.05, (r, r))[(y * r).astype(int), (x * r).astype(int)]
    im = mul(flat('#b9b69d', N), k); im = lerp(im, C('#2c4a3a'), (ty == 9) * 1.); im = lerp(im, C('#51534a'), (ty == 0) * 1.); im = mul(im, 1 + .16 * ss(.3, .0, np.hypot(u - .35, v - .3))); im = lerp(im, C('#4f4a3b'), jt * .75)
    gone = rng('hg').uniform(0, 1, (r, r)); g = ((gone < .035) & (np.arange(r)[:, None] > 3))[(y * r).astype(int), (x * r).astype(int)]; im = lerp(im, C('#7d7564'), g * .9); im = mul(im, 1 - .45 * crack(N, 'htc', 2, .004))
    wa = lerp(C('#8f8d7c'), C('#aaa795'), clip(.5 + .2 * noise(N, 1, 30, 1, 'hw'))); im = lerp(im, wa, (ty >= 10) * 1.); st = streaks(N, 'hts', lo=4, hi=40, th=.75); im = lerp(im, C('#5a4326'), clip(st * .35)); im = lerp(im, C('#2b271d'), ss(.80, 1.0, y + .05 * noise(N, 2, 30, .9, 'htf')) * .55); save('m8_tile', Q(im, 2.6, 4), 'tile', 2.6, 256)
    # floor: red quarry tiles worn pale on the ways, oil soaked in
    r = 16; u, v = (x * r) % 1, (y * r) % 1; jt = ss(.07, .02, np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))); k = rng('hq').uniform(.82, 1.1, (r, r))[(y * r).astype(int), (x * r).astype(int)]; im = mul(lerp(C('#6b3a2c'), C('#85513d'), clip(.5 + .22 * noise(N, 1, 30, 1, 'hqa'))), k); im = lerp(im, C('#2e2822'), jt * .8)
    im = lerp(im, C('#a08a72'), ss(.6, 1.8, noise(N, 1, 8, 1.1, 'hqw')) * .3); im = lerp(im, C('#2a211a'), ss(.6, 2.2, noise(N, 1, 5, 1.2, 'hqo')) * .3); im = mul(im, 1 + .05 * noise(N, 20, 200, .3, 'hqg')); save('m8_quarry', im, 'tile', 2.4, 256)
    M = 256; X, Y = grid(M); a = ss(1.0, .55, np.hypot(X - .5, Y - .5) * 2 + .22 * noise(M, 1, 9, 1, 'oi')); im = lerp(C('#0b0907'), C('#1f1a14'), clip(.4 + .2 * noise(M, 1, 12, 1, 'oi2'))); save('m8_oil', im, 'concrete', 1.6, 64, alpha=a * .8, alevels=8, tile=False, colors=12)
    # what runs out of a joint or a drain: lime white, a rusty heart, algae along its edges. 0.9 m by 3.6 m
    H, W = 1024, 256; X, Y = grid(H, W); wob = .5 + .05 * noise(H, 1, 7, 1, 'll', W, ax=.2); wide = .06 + .30 * Y ** .7; q = np.abs(X - wob) / wide; fine = .5 + .5 * clip(.5 + .4 * noise(H, 3, 70, .6, 'lm', W, ay=.12)); a = ss(1.0, .35, q + .25 * (1 - fine)) * ss(1.0, .55, Y + .08 * noise(H, 2, 20, .8, 'ln', W)) * ss(0, .01, Y)
    im = lerp(C('#8f8d7e'), C('#c4c1b2'), fine); im = lerp(im, C('#7a4a25'), ss(.42, .1, q) * ss(.75, .1, Y) * .8); im = lerp(im, C('#39431f'), ss(.55, .95, q) * .8); save('m8_lime', im, 'concrete', .9, 64, 256, alpha=a * .85, alevels=12, fit=[.9, 3.6], tile=False, colors=24)
    # brass labels of the switchboard, two by four
    W, H = 512, 512; im = flat('#8a733c', H); im = mul(im, 1 + .10 * noise(H, 2, 90, .8, 'lb'))
    for i, t in enumerate(['GENERADOR 1', 'GENERADOR 2', 'LINEA NORTE', 'LINEA SUR', 'TRAFO 6 kV', 'BOMBAS', 'ALUMBRADO', 'RESERVA']):
        cx, cy = 128 + 256 * (i % 2), 64 + 128 * (i // 2); im = lerp(im, C('#3a2d12'), (mask(H, lambda p: p.rrect([(cx - 122, cy - 58), (cx + 122, cy + 58)], 8)) - mask(H, lambda p: p.rrect([(cx - 114, cy - 50), (cx + 114, cy + 50)], 6))) * .8); im = text(im, cx, cy, t, 38, '#1d1608', 'narrow')
        for sx in (-1, 1): im = lerp(im, C('#3a2d12'), mask(H, lambda p: p.ell(cx + sx * 104, cy, 6, 6) if hasattr(p, 'ell') else p.rrect([(cx + sx * 104 - 5, cy - 5), (cx + sx * 104 + 5, cy + 5)], 5)))
    save('m8_label', im, 'metal', .44, 128, 128, fit=[.44, .44], tile=False, colors=24)
def face():
    # the great outside faces, 6.0 m: three pours of 2.0 m, so that the joints lie at every even height and meet the floors at 0, 4, 8 and 12; planks standing upright, no two pours of one tone; tie holes 30 cm above and below each joint, every 75 cm
    N = 1024; x, y = grid(N); n = 3; k = np.floor(y * n).astype(int) % n; f = (y * n) % 1; tone = np.array([.04, -.05, .02])[k]; np_ = 33; off = k / 3; q = x * np_ + off; pl = np.floor(q).astype(int) % np_; pt = rng('fp').uniform(-.05, .05, (n, np_))[k, pl]; ps = ss(.05, 0, np.minimum(q % 1, 1 - q % 1))
    im = lerp(C('#5c5b52'), C('#83816f'), clip(.5 + tone * 1.6 + pt * 1.3 + .16 * noise(N, 1, 14, 1.2, 'fm') + .07 * noise(N, 3, 160, .5, 'fg', ay=.15))); im = mul(im, 1 - ps * .16); jo = ss(.012, .003, np.minimum(f, 1 - f)); im = mul(im, 1 - jo * .5)
    dx = ((x * 8 + .5) % 1 - .5) * .75; dy = np.minimum(np.abs(f * 2 - .3), np.abs(f * 2 - 1.7)); tie = ss(.028, .016, np.hypot(dx, dy)); im = mul(im, 1 - tie * .5)
    st = clip(streaks(N, 'fs', lo=5, hi=60, th=.62)) * ss(1.0, .1, f); im = lerp(im, C('#b9b6a3'), clip(st * .4)); dk = clip(streaks(N, 'fd', lo=3, hi=26, th=.55)); im = lerp(im, C('#2a2b24'), clip(dk * .4)); al = ss(.55, 1.5, noise(N, 1, 26, 1.0, 'fa', ay=.45) + .35 * jo); im = lerp(im, moss(N, 'fal'), al * .4); im = mul(im, 1 - .35 * crack(N, 'fc', 2, .003)); save('m8_dam', im, 'concrete', 6.0, 512)
def road(N):
    x, y = grid(N)
    im = lerp(C('#33342f'), C('#4d4d46'), clip(.5 + .2 * noise(N, 2, 200, .4, 'ro'))); im = lerp(im, C('#262825'), ss(-.6, 1.8, noise(N, 1, 4, 1.3, 'rop')) * .35); im = lerp(im, C('#121210'), ss(.010, .004, np.minimum(np.abs(x - .5), np.abs(y - .5)))); save('m8_road', im, 'concrete', 2.0, 128)
def section():
    # enamelled section of the dam over the first wheel, 1.2 by 0.8 m: one vessel, its wheels, the marks 0 3 7 11, the red line at 4 where the cells are full. Looking north, x -26 to 20 and y -2.6 to 17 of the map, rooms moved a little apart so that it reads
    W, H = 1536, 1024; X = lambda v: (v + 26) / 46 * W; Y = lambda v: H - (v + 2.6) / 19.6 * H; box = lambda p, a, c, b, d: p.rect([(X(a), Y(d)), (X(b), Y(c))])
    im = flat('#dcd8c4', H, W); ink = '#1b2a3c'; rooms = [(-23, 2, -11.5, 4.6), (-9.6, 0, -8.2, 12), (-13.5, 0, 15, 2.1), (-7.2, 4, 3.2, 13.6), (4.6, 4, 7.6, 6.6), (4.6, 8, 7.6, 10.6), (9, 0, 11.4, 12), (3, 4.2, 9.2, 5.2), (3, 8.2, 9.2, 9.2), (-11.6, 2.2, -8.2, 3.6)]
    body = mask(H, lambda p: box(p, -25, -.8, 14.6, 12), W); x, y = grid(H, W); hat = ss(.12, .04, np.abs(((x * W + y * H) / 26) % 1 - .5)); im = lerp(im, C('#a9a797'), body * .9); im = mul(im, 1 - body * hat * .22)
    grow = mask(H, lambda p: [p.rect([(X(a) - 6, Y(d) - 6), (X(b) + 6, Y(c) + 6)]) for a, c, b, d in rooms], W); hole = mask(H, lambda p: [box(p, *r) for r in rooms], W); im = lerp(im, C(ink), grow); im = lerp(im, C('#ece9d9'), hole); im = lerp(im, C('#7fa9b8'), hole * (y > Y(3) / H))
    tops = [(-23.5, 12, -12.5, 14.6), (8, 12, 14.2, 14.8)]; im = lerp(im, C(ink), mask(H, lambda p: [p.rect([(X(a) - 5, Y(d) - 5), (X(b) + 5, Y(c))]) for a, c, b, d in tops] + [p.poly([(X(-24.4), Y(14.6)), (X(-18), Y(16)), (X(-11.6), Y(14.6))])], W)); im = lerp(im, C('#ece9d9'), mask(H, lambda p: [box(p, *r) for r in tops], W))
    for v in (0, 3, 7, 11):
        dash = (((x * W) / 34) % 1 < .62) * 1.; im = lerp(im, C('#1f5f86'), mask(H, lambda p: p.rect([(X(-25.6), Y(v) - 2.5), (X(16.2), Y(v) + 2.5)]), W) * dash); im = lerp(im, C('#1f5f86'), mask(H, lambda p: p.ell(X(17.7), Y(v), 37), W)); im = text(im, X(17.7), Y(v), str(v), 54, '#f1eee0', 'narrow')
    im = lerp(im, C('#b3261b'), mask(H, lambda p: p.rect([(X(-23), Y(4) - 5), (X(-11.5), Y(4) + 5)]), W))
    def wheel(cx, cy, q=25): # the same sign as on the plates: ring, hub, four spokes
        nonlocal im; im = lerp(im, C('#b3261b'), mask(H, lambda p: p.ell(cx, cy, q), W)); im = lerp(im, C('#ece9d9'), mask(H, lambda p: p.ell(cx, cy, q - 6), W)); im = lerp(im, C('#b3261b'), mask(H, lambda p: [p.line([(cx - q + 3, cy), (cx + q - 3, cy)], 1, 5), p.line([(cx, cy - q + 3), (cx, cy + q - 3)], 1, 5), p.ell(cx, cy, 7)], W))
    for a, c in ((15.7, 1.2), (7.5, 1.1), (6.1, 5.4), (6.1, 9.4), (12.8, 13.4)): wheel(X(a), Y(c))
    im = lerp(im, C('#1f5f86'), mask(H, lambda p: [p.line([(X(10.2), Y(4.6)), (X(10.2), Y(9.6))], 1, 11), p.poly([(X(10.2) - 24, Y(9.4)), (X(10.2), Y(10.6)), (X(10.2) + 24, Y(9.4))])], W))
    for t, a, c, z in (('CELDAS', -17.2, 5.35, 46), ('GALERIA', -1, 1.0, 44), ('SALA', -2, 9.2, 52), ('COMPUERTAS', 11.1, 15.6, 40), ('VILLA', -18, 13.2, 44)): im = text(im, X(a), Y(c), t, z, ink, 'narrow')
    im = text(im, W * .5, 40, 'PRESA DE AGUA HONDA', 50, ink, 'narrow'); im = text(im, W * .5, H - 34, 'SECCION LONGITUDINAL   1941', 32, ink, 'narrow')
    chip = ss(1.9, 2.3, noise(H, 2, 40, .7, 'sec', W)); im = lerp(im, C('#3d2415'), chip); im = mul(im, .96 + .05 * noise(H, 1, 12, 1.2, 'sed', W)); im = lerp(im, C('#6b5231'), ss(1.0, 2.4, noise(H, 1, 24, 1, 'see', W, ay=.4)) * .4); e = np.minimum(np.minimum(x * W, W - x * W), np.minimum(y * H, H - y * H)); im = lerp(im, C('#22303d'), ss(16, 11, e))
    save('m8_section', im, 'metal', 1.2, 384, 256, fit=[1.2, .8], tile=False, colors=40)
def flood():
    # the body of the water, seen through its own mirror: brown and green from the rains, nearly even
    N = 256; im = lerp(C('#12180f'), C('#1f261a'), clip(.5 + .5 * noise(N, 1, 6, 1.4, 'wa') + .15 * noise(N, 4, 40, .8, 'wb'))); save('m8_water', im, 'water', 4, 256)
def build():
    N = 512; x, y = grid(N)
    im = weep(concrete(N, 'dc'), 'dc', .55); im = lerp(im, C('#2b2f25'), ss(.4, 2.2, noise(N, 1, 14, 1.2, 'dcd', ay=.4)) * .55); save('dam_concrete', im, 'concrete', 2.6, 256)
    im = weep(concrete(N, 'dt', '#5b5b50', '#7b7a6c'), 'dt', .35); band = sum(np.exp(-((y - c + .012 * noise(N, 1, 12, 1, f'b{i}')) / w) ** 2) * k for i, (c, w, k) in enumerate([(.18, .012, .5), (.42, .02, .6), (.66, .015, .5), (.82, .03, .4)])); im = lerp(im, C('#c2bda5'), clip(band) * .35); m = clip(ss(.35, 1.05, y + .16 * noise(N, 2, 60, .8, 'dtm'))); im = lerp(im, moss(N, 'dtx'), m * .8); wrap = ss(.93, 1, y); im = lerp(im, weep(concrete(N, 'dt', '#5b5b50', '#7b7a6c'), 'dt', .35), wrap); save('dam_tide', im, 'concrete', 2.6, 256)
    im = concrete(N, 'dm', '#4b4d40', '#66675a', 5); im = lerp(im, moss(N, 'dmx'), ss(-.8, .7, noise(N, 1, 50, .9, 'dmm'))); save('dam_moss', im, 'concrete', 1.5, 128)
    hm = blur(noise(N, 2, 60, .9, 'rm'), 1); im = lerp(C('#2e271c'), C('#5d5140'), clip(.5 + hm * .22)); f1, f2, _ = cells(N, 9, 'rmc'); im = mul(im, 1 - .3 * ss(.09, .0, f2 - f1) * ss(-.5, .8, noise(N, 1, 8, 1, 'rmk'))); im = mul(im, relief(hm * 6, .5)); im = mul(im, 1 + .07 * noise(N, 40, 250, .1, 'rmg')); save('river_mud', im, 'dirt', 2.0, 128)
    hm = noise(N, 3, 120, .6, 'jg'); im = lerp(C('#1c1a10'), C('#454126'), clip(.45 + hm * .2)); lf = ss(.9, 1.5, noise(N, 14, 60, .3, 'jgl')); im = lerp(im, C('#5a4a26'), lf * .7); im = lerp(im, C('#2f4419'), ss(.7, 1.6, noise(N, 5, 90, .5, 'jgm')) * .85); save('jungle_ground', im, 'grass', 3.0, 128)
    im = lerp(C('#a8803f'), C('#c79c58'), clip(.5 + .22 * noise(N, 1, 30, 1.1, 'vp'))); pe = ss(1.35, 1.6, noise(N, 1, 60, .9, 'vpp')); im = lerp(im, C('#b9b09a'), pe * .85); im = weep(im, 'vp', .25, '#5a4a30'); save('villa_plaster', im, 'concrete', 2.6, 128)
    r = 6; u, w2 = (x * r) % 1 - .5, (y * r) % 1 - .5; q = np.hypot(np.abs(u) - .5, np.abs(w2) - .5); s = np.abs(np.abs(u) + np.abs(w2)); im = flat('#c9bfa3', N); im = lerp(im, C('#7c2f22'), ss(.02, 0, np.abs(q - .33) - .035)); im = lerp(im, C('#27433f'), ss(.02, 0, q - .22)); im = lerp(im, C('#27433f'), ss(.015, 0, s - .15)); im = lerp(im, C('#c9bfa3'), ss(.015, 0, s - .07)); jt = ss(.012, .004, .5 - np.maximum(np.abs(u), np.abs(w2))); im = lerp(im, C('#3a352b'), jt); k = rng('vt').uniform(.86, 1.06, (r, r))[(y * r).astype(int), (x * r).astype(int)]; im = mul(im, k * (1 + .05 * noise(N, 2, 60, .8, 'vtn'))); save('villa_tiles', im, 'tile', 1.2, 192)
    im = flat('#39423b', N); im = mul(im, 1 + .08 * noise(N, 2, 60, .8, 'ds')); ru = ss(.0, 1.2, noise(N, 1, 70, .8, 'dsr')); im = lerp(im, lerp(C('#3a2012'), C('#7a4522'), clip(.5 + .25 * noise(N, 20, 200, .3, 'dsq'))), ru * .9); im = weep(im, 'ds', .5, '#6b3a1c'); im = lerp(im, moss(N, 'dsm'), ss(.8, 1.9, noise(N, 1, 20, 1, 'dsl')) * .7); save('dam_steel', im, 'metal', 2.0, 128)
    im = lerp(C('#8c8672'), C('#b1a98f'), clip(.5 + .22 * noise(N, 1, 40, 1, 'cp'))); im = lerp(im, C('#4c4434'), ss(-.4, 1.8, noise(N, 1, 12, 1.2, 'cps', ay=.5)) * .65); fr = ss(.012, .004, np.abs(np.abs(y - .46) - .055)) + ss(.02, .008, np.abs(y - .46 - .03 * np.sin(x * 6.283 * 6))); im = lerp(im, C('#6a2d22'), clip(fr) * ss(-1.2, .6, noise(N, 3, 60, .7, 'cpf')) * .6); br = ss(1.2, 1.4, noise(N, 1, 40, .9, 'cpb')); im = lerp(im, C('#57483a'), br); im = weep(im, 'cp', .4, '#3a3426'); save('m8_church_plaster', im, 'stone', 2.6, 256)
    road(N)
    lime(N); render(N); church(N); plate(); hall(); face(); flood(); section()
    M = 256; X, Y = grid(M); a = ss(1.0, .72, np.hypot(X - .5, Y - .5) * 2 + .16 * noise(M, 1, 9, 1, 'pu')); im = lerp(C('#0c100f'), C('#1d2422'), clip(.4 + .2 * noise(M, 1, 12, 1, 'pu2'))); save('m8_puddle', im, 'water', 1.5, 64, alpha=a * .85, alevels=8, tile=False, colors=12)
    gauge(); frond(); board(); jungle()
