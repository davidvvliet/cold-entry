"""Flashpoint: steel, paint, signs and the gas board of a drilling rig, about 1975 to 1982. All drawn, no photographs."""
from lib import *

N_ = 512
def rect(im, x0, y0, x1, y1, col, a=1.0, r=0): return lerp(im, C(col), mask(im.shape[0], lambda p: p.rrect([(x0, y0), (x1, y1)], r) if r else p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), im.shape[1]) * a)
def fit_(t, size, w, font='sans'): return min(size, size * w / max(1, fnt(font, 200).getlength(t) * size / 200))
def rust(h, seed, w=None):
    """colour of old rust, brown to orange"""
    a = clip(.5 + .22 * noise(h, 3, 90, .8, f'r{seed}', w)); return mul(lerp(lerp(flat('#2c1a12', h, w), C('#6b3417'), ss(.2, .6, a)), C('#a2571f'), ss(.6, .95, a) * .8), 1 + .1 * noise(h, 60, 240, .2, f'q{seed}', w))
def worn_paint(col, seed, th, h=N_, w=None, lo=2, dark=.35):
    """paint that has come off in patches with a rusty rim; returns picture and the amount of bare metal"""
    n = noise(h, lo, 60, 1.05, f'p{seed}', w) + .22 * noise(h, 60, 220, .3, f'pp{seed}', w); bare = ss(th, th + .22, n); rim = ss(th - .4, th, n) * (1 - bare)
    im = mul(flat(col, h, w), 1 + .05 * noise(h, 1, 8, 1.1, f'pc{seed}', w) + .03 * noise(h, 50, 200, .2, f'pd{seed}', w)); im = lerp(im, C('#5b3018'), rim * .55); im = lerp(im, rust(h, seed, w), bare); return mul(im, 1 - dark * .35 * ss(.2, 1.6, noise(h, 1, 7, 1.2, f'pg{seed}', w))), bare

def deck():
    """2.4 m: non-slip deck paint, even, grit in it, chipped along the weld seams only; the walkways have plates of their own"""
    for name, col in (('rig_deck', '#3f5146'), ('rig_deck_b', '#6e2f22')):
        seam = mask(N_, lambda p: [p.line([(0, 0), (N_, 0)], 1, 5), p.line([(N_ / 2, 0), (N_ / 2, N_)], 1, 4)], wrap=True, soft=.8); near = clip(blur(seam, 9) * 6); n = noise(N_, 9, 110, .75, name + 'c')
        im = mul(flat(col, N_), (1 + .015 * noise(N_, 1, 5, 1.1, name + 'l')) * (1 + .13 * noise(N_, 90, 250, .1, name + 'g'))); im = lerp(im, C(col) * 1.35, .18 * ss(1.2, 2.2, noise(N_, 6, 90, .6, name + 's', ax=1, ay=5)))
        ch = ss(1.35, 1.6, n) * near + ss(3.1, 3.3, n); im = lerp(im, C('#5b3018'), .5 * ss(1.0, 1.35, n) * near); im = lerp(im, rust(N_, name), clip(ch)); im = mul(im, 1 - .25 * seam)
        if name == 'rig_deck_b':  # the walkway by the mud pits: trodden through to the primer in patches, and mud carried on by boots, dried pale at its edges
            w = noise(N_, 2, 40, .9, 'dbw') + .5 * noise(N_, 30, 200, .3, 'dbx'); im = lerp(im, C('#7d6a5c') * (1 + .1 * noise(N_, 60, 250, .1, 'dby'))[..., None], .55 * ss(.75, 1.5, w)); im = lerp(im, C('#4a4b4a'), .7 * ss(1.55, 2.0, w))
            m = noise(N_, 3, 90, .75, 'dbm'); im = lerp(im, C('#8b7f6c'), .45 * ss(.75, 1.0, m) * (1 - ss(1.0, 1.25, m))); im = lerp(im, C('#4b4032') * (1 + .12 * noise(N_, 80, 250, .1, 'dbn'))[..., None], .82 * ss(1.0, 1.3, m)); im = mul(im, 1 - .28 * clip(scratches(N_, 90, 'dbs', length=.12, width=1.6)))
        save(name, im, 'metal', 2.4, 256, colors=48, dither=.5)
def cladding():
    """2.4 m, tiles: corrugated sheet, dull grey. Rust begins at the screws, at the laps and nowhere else, and runs down from there"""
    X, Y = grid(N_); W = 24; c = .5 + .5 * np.cos(X * W * 2 * np.pi); im = mul(flat('#8d938f', N_), (1 + .02 * noise(N_, 40, 200, .3, 'cl1')) * (1 + .02 * noise(N_, 2, 60, .5, 'cl2', ax=1, ay=12))); r = rng('clad'); src = np.zeros((N_, N_)); heads = np.zeros((N_, N_)); k = N_ / W
    laps = (.18,); rows = (.165, .5, .83); vert = [i / 3 + .5 / W for i in range(3)]
    for y in rows:
        for i in range(0, W, 2):
            q = r.random(); x, yy = i * k, y * N_; h_ = mask(N_, lambda p: p.ell(x, yy, 3.6), wrap=True); heads += h_; src += h_ * (1.0 if q > .72 else .35 if q > .4 else .08)
    lap = mask(N_, lambda p: [p.line([(0, y * N_), (N_, y * N_)], 1, 3) for y in laps], wrap=True); vl = mask(N_, lambda p: [p.line([(x * N_, 0), (x * N_, N_)], 1, 2.5) for x in vert], wrap=True); src = src + lap * .55 * ss(.5, 1.4, noise(N_, 3, 60, .7, 'cl3')) + vl * .22 * ss(1.0, 1.8, noise(N_, 3, 60, .7, 'cl4'))
    acc = np.zeros(N_); run = np.zeros((N_, N_)); fade = .985 + .012 * noise(8, 1, 3, .5, 'cl5', N_)[0] * .5
    for y in range(N_ * 2): acc = np.maximum(acc * np.clip(fade, .97, .994), src[y % N_]); run[y % N_] = acc
    run = clip(blur(run, 1.3, 4)); im = lerp(im, C('#8a5230'), .55 * run); im = lerp(im, rust(N_, 'cl'), clip(blur(src, 1.6)) * .9); im = mul(im, .66 + .46 * c); im = mul(im, 1 - .45 * blur(lap, 1.2)); im = mul(im, 1 - .3 * blur(vl, 1)); im = lerp(im, C('#4b4a47'), clip(heads) * .8); save('rig_cladding', im, 'metal', 2.4, 256, colors=48, dither=.5)
def grating():
    """1 m: bar grating, bearing bars every 33 mm, twisted cross rods every 100 mm"""
    n = 30; k = N_ / n; bars = mask(N_, lambda p: [p.rect([(i * k, 0), (i * k + k * .3, N_)]) for i in range(n)]); rods = mask(N_, lambda p: [p.rect([(0, j * N_ / 10), (N_, j * N_ / 10 + k * .34)]) for j in range(10)]); a = clip(bars + rods)
    im = lerp(mul(flat('#6f736f', N_), 1 + .1 * noise(N_, 2, 60, .8, 'gr')), rust(N_, 'gr'), ss(.1, .9, noise(N_, 2, 40, 1, 'gr2')) * .8); im = mul(im, 1 + .28 * bars * (1 - rods) * np.sin(grid(N_)[0] * n * 2 * np.pi)); save('rig_grating', im, 'metal', 1, 256, alpha=a, colors=32, alevels=2)
def chequer():
    """1 m: five-bar plate full of drilling mud and oil"""
    n = 16; k = N_ / n
    def f(p):
        for j in range(n):
            for i in range(n):
                x, y = (i + .5) * k, (j + .5) * k; d = k * .34; s = 1 if (i + j) % 2 else -1; p.line([(x - d, y - d * s), (x + d, y + d * s)], 1, 5)
    t = mask(N_, f, wrap=True, soft=.7); im, bare = worn_paint('#3c3f3e', 'cq', 1.1); im = mul(im, relief(t * 5, .16)); im = lerp(im, C('#8d9088'), .4 * t * ss(-.2, 1, noise(N_, 1, 9, 1.1, 'cq2'))); im = lerp(im, C('#4a3f30'), .55 * (1 - t) * ss(0, 1.4, noise(N_, 1, 12, 1.1, 'cq3'))); save('rig_chequer', im, 'metal', 1, 256, colors=40)
def wall():
    """2.6 m, floor at the bottom: white plate, weld seams, stiffeners, rust that runs"""
    im = mul(flat('#b9b9ac', N_), 1 + .035 * noise(N_, 1, 8, 1.1, 'wl') + .02 * noise(N_, 60, 200, .2, 'wl2')); X, Y = grid(N_); se = mask(N_, lambda p: [p.line([(0, N_ * .5), (N_, N_ * .5)], 1, 4), p.line([(N_ * .25, 0), (N_ * .25, N_)], 1, 3), p.line([(N_ * .75, 0), (N_ * .75, N_)], 1, 3)], wrap=True, soft=1); im = mul(im, relief(se * 3, .14)); sp = ss(2.35, 2.7, noise(N_, 6, 70, .7, 'wl3') + .9 * blur(se, 1.5))
    run = np.zeros((N_, N_)); acc = np.zeros(N_)
    for y in range(N_ * 2): acc = np.maximum(acc * .985, sp[y % N_]); run[y % N_] = acc
    run = blur(run, 1.4, 3); im = lerp(im, C('#8a4a20'), clip(run) * .45); im = lerp(im, rust(N_, 'wl'), sp); low = ss(.72, 1, Y); im = lerp(im, C('#4d4334'), low * .5 * clip(.6 + .4 * noise(N_, 2, 40, .9, 'wl4'))); save('rig_wall', im, 'metal', 2.6, 256, colors=56)
def enamel():
    """1 m, tiles: the kept paint of machines and cabinets: one even colour with orange peel and a few small chips, no clouds"""
    for name, col, sd, chips in (('rig_blue', '#30536f', 'eb', 3.1), ('rig_green', '#53704f', 'eg', 3.1), ('rig_red', '#a62b20', 'er', 3.1), ('rig_cabinet', '#9aa898', 'ec', 9), ('rig_grey', '#959a96', 'ey', 9), ('rig_iron', '#3d3f40', 'ei', 2.9), ('rig_duct', '#7f888a', 'ed', 9), ('rig_orange', '#cf5a1e', 'eo', 3.6)):
        im = mul(flat(col, N_), 1 + .014 * noise(N_, 80, 220, .2, sd + '2')); br = noise(N_, 24, 120, .3, sd + '3', ax=1, ay=10); im = mul(im, 1 + .014 * br); ch = noise(N_, 14, 120, .7, sd + '4'); c = ss(chips, chips + .25, ch); rim = ss(chips - .3, chips, ch) * (1 - c)
        im = lerp(im, C('#d2cdbd'), .25 * rim); im = lerp(im, C('#5a3a26'), .8 * c); save(name, im, 'plastic' if name == 'rig_orange' else 'metal', 2 if name == 'rig_orange' else 1, 128, colors=32, dither=.4)
def door():
    """0.95 x 2.1 m, one whole leaf: painted steel door with a pressed panel, six dogs, two hinges, a kick plate and its notice"""
    h, w = 1024, 464; m = h / 2.1; R_ = lambda x0, y0, x1, y1, r=0: mask(h, lambda p: p.rrect([(x0 * m, y0 * m), (x1 * m, y1 * m)], r * m), w)
    im = mul(flat('#5f747b', h, w), 1 + .015 * noise(h, 60, 200, .2, 'rd2', w)); edge = 1 - R_(.03, .03, .92, 2.07, .06); pan = R_(.13, .16, .82, 1.72, .09) - .6 * R_(.13, .93, .82, .97)
    im = mul(im, relief(blur(pan + edge * .8, 2.2) * 9, .22)); im = lerp(im, C('#23282a'), .3 * clip(blur(edge, 1.5)))
    dogs = sum(R_(x, y - .016, x + .115, y + .016, .012) for x in (.015, .82) for y in (.3, 1.05, 1.8)); boss = mask(h, lambda p: [p.ell(x * m, y * m, .032 * m) for x in (.04, .91) for y in (.3, 1.05, 1.8)], w); hin = sum(R_(0, y - .07, .03, y + .07, .008) for y in (.55, 1.5))
    it = clip(dogs + boss + hin); im = lerp(im, C('#8e9594'), it * .85); im = mul(im, relief(blur(it, 1.2) * 7, .3)); im = mul(im, 1 - .35 * clip(blur(it, 7) - it))
    kick = R_(.1, 1.8, .85, 2.02, .02); im = lerp(im, mul(flat('#90969a', h, w), 1 + .05 * noise(h, 8, 160, .4, 'rd3', w, ax=1, ay=10)), kick * (1 - it)); im = mul(im, relief(blur(kick, 1) * 3, .2))
    pl = R_(.27, .42, .68, .56, .01); im = lerp(im, C('#d8d3c2'), pl); im = text(im, .475 * m, .465 * m, 'KEEP SHUT', .055 * m, '#9c2219', 'narrow'); im = text(im, .475 * m, .525 * m, 'FIRE DOOR', .036 * m, '#23262a', 'narrow')
    ch = clip(blur(it + edge * .4, 5)) * ss(1.5, 2.1, noise(h, 10, 90, .8, 'rd5', w)); im = lerp(im, C('#6a4027'), .6 * ch); save('rig_door', im, 'metal', .95, 128, 256, fit=(.95, 2.1), tile=False, colors=48)
def inox():
    """1 m: brushed stainless sheet of the galley, wiped, faint finger marks"""
    im = mul(flat('#a3a7a6', N_), 1 + .05 * noise(N_, 2, 200, .35, 'ix', ax=1, ay=18) + .08 * noise(N_, 1, 5, 1.2, 'ix2')); im = lerp(im, C('#6d706c'), .25 * ss(1, 2, noise(N_, 4, 40, .9, 'ix3'))); save('rig_inox', im, 'metal', 1, 128, colors=32)
def plain():
    im, _ = worn_paint('#c3931c', 'yl', 1.95); save('rig_yellow', im, 'metal', 1.2, 128, colors=40)
    im, _ = worn_paint('#8b8f8c', 'dr', 1.8); im = mul(im, 1 + .06 * noise(N_, 2, 200, .3, 'dr2', ax=1, ay=14)); save('rig_derrick', im, 'metal', 1, 128, colors=40)
    im, b = worn_paint('#33363a', 'pp', 1.15, 512, 128); X, _ = grid(512, 128); im = mul(im, 1 + .1 * noise(512, 2, 120, .4, 'pp3', 128, ay=20)); save('rig_pipe', im, 'metal', .5, 64, 256, colors=40, fit=(.5, 2))
def inner():
    """2.4 m, tiles both ways: welded plate of the machine rooms, cream (upper band) and grey-green (lower band, with scuffs and oil); the dark line between is geometry"""
    for name, col, sd, dirt in (('rig_inner', '#bdb9a4', 'in', 0), ('rig_inner_low', '#5f7365', 'il', 1)):
        im = mul(flat(col, N_), 1 + .015 * noise(N_, 1, 8, 1.1, sd) + .02 * noise(N_, 60, 200, .2, sd + '3')); se = mask(N_, lambda p: [p.line([(N_ * .25, 0), (N_ * .25, N_)], 1, 4), p.line([(N_ * .75, 0), (N_ * .75, N_)], 1, 4), p.line([(0, N_ * .4), (N_, N_ * .4)], 1, 4)], wrap=True, soft=1)
        im = mul(im, relief(se * 4, .2)); near = clip(blur(se, 5) * 5); sp = near * ss(1.1, 1.8, noise(N_, 5, 70, .8, sd + '4')); run = np.zeros((N_, N_)); acc = np.zeros(N_)
        for y in range(N_ * 2): acc = np.maximum(acc * .97, sp[y % N_]); run[y % N_] = acc
        im = lerp(im, C('#7c4a26'), clip(blur(run, 1.2, 3)) * .12); im = lerp(im, rust(N_, sd), sp * .3)
        if dirt: im = lerp(im, C('#2c2a24'), .2 * ss(.9, 2.2, noise(N_, 3, 60, .9, 'in6', ax=1, ay=3))); im = lerp(im, C('#8f9a8c'), .2 * ss(1.6, 2.2, noise(N_, 8, 120, .6, 'in7', ax=4, ay=1)))
        save(name, im, 'metal', 2.4, 256, colors=48)
def steel():
    """2.4 m: grey hull paint of legs and braces, weld seams, rust only at the welds and in runs below them"""
    im = mul(flat('#7f8986', N_), 1 + .05 * noise(N_, 1, 8, 1.1, 'sl') + .03 * noise(N_, 60, 200, .2, 'sl2')); X, Y = grid(N_); se = mask(N_, lambda p: [p.line([(0, N_ * .3), (N_, N_ * .3)], 1, 4), p.line([(0, N_ * .8), (N_, N_ * .8)], 1, 4), p.line([(N_ * .6, N_ * .3), (N_ * .6, N_ * .8)], 1, 4)]); im = mul(im, relief(blur(se, 1.2) * 4, .2))
    near = clip(blur(se, 7) * 6); sp = near * ss(.8, 1.6, noise(N_, 4, 70, .9, 'sl3')); run = np.zeros((N_, N_)); acc = np.zeros(N_)
    for y in range(N_ * 2): acc = np.maximum(acc * .982, sp[y % N_]); run[y % N_] = acc
    im = lerp(im, C('#7c4523'), clip(blur(run, 1.2, 3)) * .5); im = lerp(im, rust(N_, 'sl'), sp * .9); save('rig_steel', im, 'metal', 2.4, 128, colors=40)
def foil():
    """1.2 m: insulation blankets under a deck, foil with taped seams every 0.6 m, welded pins with washers every 0.3 m, creases"""
    im = mul(flat('#9a9d9b', N_), 1 + .07 * noise(N_, 1, 7, 1.1, 'fo')); q = np.zeros((N_, N_)); X, Y = grid(N_); q = np.maximum(np.abs(np.cos(X * 4 * np.pi)), np.abs(np.cos(Y * 4 * np.pi))) ** .6; cr = noise(N_, 8, 60, .7, 'fo2'); im = mul(im, relief(blur(q * 9 + cr * 1.1, 1.2), .2))
    tape = mask(N_, lambda p: [p.rect([(N_ * .25 - 11, 0), (N_ * .25 + 11, N_)]), p.rect([(N_ * .75 - 11, 0), (N_ * .75 + 11, N_)]), p.rect([(0, N_ * .5 - 11), (N_, N_ * .5 + 11)])]); im = lerp(im, C('#b4b6b2'), .55 * tape); im = mul(im, relief(blur(tape, 1) * 2, .2))
    pin = mask(N_, lambda p: [p.ell((i + .5) * N_ / 4, (j + .5) * N_ / 4, 8) for i in range(4) for j in range(4)]); im = mul(im, relief(blur(pin, 1) * 4, .3)); im = lerp(im, C('#6b675e'), .5 * pin); im = lerp(im, C('#5b5142'), .4 * ss(.9, 2, noise(N_, 2, 24, 1, 'fo3'))); save('rig_foil', im, 'metal', 1.2, 128, colors=32)
def module():
    """2.4 m: white box-profile sheet of the quarters, ribs every 0.2 m"""
    X, Y = grid(N_); u = (X * 12) % 1; prof = ss(.08, .2, u) * (1 - ss(.55, .67, u)); im = mul(flat('#c2c2b6', N_), 1 + .035 * noise(N_, 1, 8, 1.1, 'mo')); im = mul(im, .74 + .3 * prof); edge = np.exp(-((u - .14) / .035) ** 2) - np.exp(-((u - .61) / .035) ** 2); im = mul(im, 1 + .2 * edge)
    sc = mask(N_, lambda p: [p.ell((i + .37) * N_ / 12, N_ * q, 3) for i in range(12) for q in (.08, .5, .92)]); run = np.zeros((N_, N_)); acc = np.zeros(N_)
    for y in range(N_ * 2): acc = np.maximum(acc * .97, sc[y % N_] * .9); run[y % N_] = acc
    im = lerp(im, C('#80481f'), clip(blur(run, 1, 2)) * .5 * ss(-.2, .8, noise(N_, 2, 20, 1, 'mo2'))); im = lerp(im, C('#3a3a38'), sc); save('rig_module', im, 'metal', 2.4, 128, colors=40)
def mud():
    """2 m: grey-brown drilling mud, thick, with slow rings and a skin"""
    a = noise(N_, 1, 9, 1.4, 'mu'); b = noise(N_, 5, 50, 1, 'mu2'); im = lerp(flat('#4b4438', N_), C('#6f6552'), ss(-1, 1.4, a + .3 * b)); im = mul(im, relief(blur(a * 6 + b * 2, 1.5), .22)); im = lerp(im, C('#97907e'), .5 * ss(1.4, 1.9, noise(N_, 4, 40, .7, 'mu3'))); save('rig_mud', im, 'concrete', 2, 128, colors=32)
def leg():
    """3 m, the sea at one third from the bottom: red lead above, a bare tide line, weed and barnacles below"""
    im, _ = worn_paint('#8a4a22', 'lg', .5); Y = 1 - grid(N_)[1] + .025 * noise(N_, 1, 9, 1, 'lg2'); weed = lerp(flat('#1d2a1a', N_), C('#3c4a22'), ss(-.5, 1.2, noise(N_, 6, 120, .5, 'lg3', ay=5))); f1, _, _ = cells(N_, 40, 'lg4'); barn = lerp(weed, C('#8f8b7a'), ss(.42, .2, f1) * ss(-.1, .5, noise(N_, 2, 12, 1, 'lg5'))); im = lerp(im, rust(N_, 'lg'), ss(.62, .42, Y)); im = lerp(im, barn, ss(.4, .3, Y)); im = lerp(im, C('#c9c9bd'), .4 * ss(.03, 0, np.abs(Y - .42))); save('rig_leg', im, 'metal', 3, 256, colors=56)
def helideck():
    """16 x 16 m, whole deck in one picture"""
    n = 1024; im, _ = worn_paint('#2c4034', 'hd', 2.5, n, lo=9, dark=.05); m = n / 16; ring = clip(mask(n, lambda p: p.ell(n / 2, n / 2, 4.5 * m)) - mask(n, lambda p: p.ell(n / 2, n / 2, 4.15 * m))); H_ = mask(n, lambda p: [p.rect([(n / 2 - 1.3 * m, n / 2 - 1.7 * m), (n / 2 - .85 * m, n / 2 + 1.7 * m)]), p.rect([(n / 2 + .85 * m, n / 2 - 1.7 * m), (n / 2 + 1.3 * m, n / 2 + 1.7 * m)]), p.rect([(n / 2 - 1 * m, n / 2 - .22 * m), (n / 2 + 1 * m, n / 2 + .22 * m)])]); X, Y = grid(n); X, Y = np.abs(X - .5) * 16, np.abs(Y - .5) * 16; edge = ss(.17, .14, np.abs(np.maximum(np.maximum(X, Y), (X + Y) / 2 ** .5) - 7.35))
    wear = clip(1.05 - .5 * ss(.6, 1.6, noise(n, 3, 120, .8, 'hd2'))); im = lerp(im, C('#cfccbd'), clip(ring + H_) * wear); im = lerp(im, C('#b98a20'), edge * wear * .9); im = text(im, n / 2, n / 2 + 5.85 * m, 'HARROW DEEP', 1.15 * m, '#cfccbd', 'narrow', a=.9, wear=.3); im = lerp(im, C('#15120f'), .3 * ss(1.5, 2.4, noise(n, 4, 40, 1, 'hd3', ax=5, ay=1))); im = np.roll(im, (-4 * n // 16, -6 * n // 16), (0, 1)); # the picture lies from the zero of the world and the deck round 34, 4: ring, H and edge line come to the middle of the deck
    save('rig_helideck', im, 'metal', 16, 512, tile=False, colors=40, fit=(16, 16))

# ---------------------------------------------------------------- signs: 4 across, 0.36 x 0.18 m each unless the prop says otherwise
SIGNS = ['CONTROL ROOM', 'RADIO ROOM', 'MESS', 'CINEMA', 'FAN ROOM', 'MUD PUMPS', 'MUD PITS', 'SHALE SHAKERS', 'GENERATORS', 'MOON POOL', 'DRILL FLOOR', 'HELIDECK', '>LIFEBOAT', '>MUSTER STATION', 'DRYING ROOM', 'STORE',
         '!NO SMOKING|NO NAKED LIGHTS', '!DANGER|GAS', '!KEEP CLEAR|ROTATING TABLE', '!HARD HATS|BEYOND THIS DOOR', '*EXTRACT|FAN', '*AIR INTAKE|SEA / PITS', '*DAMPER|QUARTERS / CONTROL', '*DEGASSER|VALVE', '*FLARE LINE|VALVE', '=IF THE FLAME BURNS BLUE|LEAVE THE ROOM', '=TONIGHT 20:00|THE LONG WATCH', '#1', '#2', '#3', '#4', '>LADDER']
def signs():
    cw, ch = 512, 256; im = flat('#1b1d1f', ch * 8, cw * 4)
    for i, s in enumerate(SIGNS):
        x, y = (i % 4) * cw, (i // 4) * ch; k = s[0]; t = s[1:] if k in '!*#=>' else s; a, _, c = t.partition('|')
        two = lambda im, col, f='sans', z=78: text(text(im, x + cw / 2, y + ch * (.35 if c else .5), a, fit_(a, z, cw - 80, f), col, f), x + cw / 2, y + ch * .7, c, fit_(c, z * .72, cw - 80, f), col, f) if c else text(im, x + cw / 2, y + ch / 2, a, fit_(a, z, cw - 80, f), col, f)
        if k == '!': im = rect(im, x, y, x + cw, y + ch, '#d9d4c4'); im = rect(im, x + 12, y + 12, x + cw - 12, y + ch - 12, '#9c2219'); im = two(im, '#ece7d8')
        elif k == '*': im = rect(im, x, y, x + cw, y + ch, '#c69a1e'); im = rect(im, x + 12, y + 12, x + cw - 12, y + ch - 12, '#17181a'); im = rect(im, x + 18, y + 18, x + cw - 18, y + ch - 18, '#c69a1e'); im = two(im, '#17181a')
        elif k == '=': im = rect(im, x, y, x + cw, y + ch, '#d8d0b4'); im = two(im, '#23211d', 'serif', 62)
        elif k == '>': im = rect(im, x, y, x + cw, y + ch, '#1f5c3a'); im = text(im, x + 40, y + ch / 2, a, fit_(a, 78, cw - 180), '#e8e6d8', 'sans', 'lm'); im = lerp(im, C('#e8e6d8'), mask(ch * 8, lambda p: p.poly([(x + cw - 110, y + 78), (x + cw - 40, y + ch / 2), (x + cw - 110, y + ch - 78)]), cw * 4))
        elif k == '#': im = rect(im, x, y, x + cw, y + ch, '#c69a1e'); im = text(im, x + cw / 2, y + ch / 2, a, 200, '#17181a', 'stencil')
        else: im = rect(im, x, y, x + cw, y + ch, '#20324a'); im = rect(im, x + 14, y + 14, x + cw - 14, y + ch - 14, '#d6d3c5'); im = rect(im, x + 20, y + 20, x + cw - 20, y + ch - 20, '#20324a'); im = two(im, '#e6e3d5')
    h, w = im.shape[:2]; im = mul(im, 1 + .06 * noise(h, 1, 12, 1.1, 'sg', w)); im = lerp(im, C('#6a3a1c'), .5 * ss(1.7, 2.4, noise(h, 6, 90, .8, 'sg2', w))); save('m9_signs', im, 'metal', 1, 768, 768, tile=False, colors=48)
# rooms on the board: middle and half size in metres from the middle of the picture; the lamps are in src/missions/m9/signs.ts DOTS
ROOMS = {'CONTROL': (.36, .3, .1, .055), 'RADIO': (.58, .3, .09, .055), 'DRILL FLOOR': (-.36, .2, .14, .06), 'CORRIDOR': (.22, .08, .085, .05), 'MESS': (.42, .08, .085, .05), 'CINEMA': (.62, .08, .085, .05), 'SHAKERS': (-.6, -.16, .1, .055), 'MOON POOL': (-.36, -.16, .11, .1), 'PITS': (-.06, -.16, .085, .055), 'PUMPS': (.14, -.16, .085, .055), 'FANS': (.4, -.16, .085, .055), 'GENERATORS': (.62, -.16, .1, .055), 'MACHINE CORRIDOR': (.02, -.33, .3, .035)}
def board():
    s = 800; w, h = 1216, 704; P = lambda x, y: (w / 2 + x * s, h / 2 - y * s); im = mul(flat('#cfc9b2', h, w), 1 + .03 * noise(h, 1, 9, 1.1, 'bd', w)); ink = '#23303a'
    def pipe(im, pts, col='#3b6a8c', wd=9): return lerp(im, C(col), mask(h, lambda p: p.line([P(*q) for q in pts], 1, wd), w))
    im = pipe(im, [(-.6, -.105), (-.6, -.05), (.4, -.05), (.4, -.105)], '#a8661c'); im = pipe(im, [(-.06, -.05), (-.06, -.105)], '#a8661c'); im = pipe(im, [(.4, -.105), (.4, .19), (.22, .19), (.22, .13)]); im = pipe(im, [(.4, .19), (.62, .19), (.62, .13)]); im = pipe(im, [(.42, .19), (.42, .13)]); im = pipe(im, [(.36, .19), (.36, .245)]); im = pipe(im, [(-.6, -.05), (-.68, .1), (-.72, .36)], '#9c2219', 7)
    for t, (x, y, a, b) in ROOMS.items(): p, q = P(x - a, y + b), P(x + a, y - b); im = rect(im, p[0], p[1], q[0], q[1], ink); im = rect(im, p[0] + 4, p[1] + 4, q[0] - 4, q[1] - 4, '#e6e1cd'); im = text(im, P(x, y)[0], P(0, y - b + .018)[1], t, fit_(t, 21, a * 2 * s - 16, 'narrow'), ink, 'narrow')
    im = text(im, P(-.72, 0)[0], P(0, .4)[1], 'HARROW DEEP   GAS AND AIR', 34, ink, 'sans', 'lm'); im = text(im, P(-.68, 0)[0], P(0, .33)[1], 'FLARE', 21, '#9c2219', 'narrow', 'lm'); im = text(im, P(.432, 0)[0], P(0, .165)[1], 'DAMPER', 19, '#3b6a8c', 'narrow', 'lm'); im = text(im, P(-.72, 0)[0], P(0, -.41)[1], 'GREEN CLEAN     AMBER SMELL     RED BURNS', 21, ink, 'narrow', 'lm'); save('m9_board', im, 'metal', 1.52, 760, 440, tile=False, colors=48, fit=(1.52, .88))
def panel():
    """2.4 m: walls of the quarters, melamine on steel in panels of 1.2 m with a screwed aluminium strip over every joint; smooth, a little yellowed, wiped, scuffed"""
    im = mul(flat('#cbc6b2', N_), 1 + .02 * noise(N_, 1, 7, 1.1, 'pn1') + .008 * noise(N_, 90, 250, .1, 'pn2')); im = lerp(im, C('#a99c78'), .16 * ss(.6, 2.2, noise(N_, 2, 30, 1.0, 'pn3', ax=1, ay=4)))
    im = mul(im, 1 - .10 * clip(scratches(N_, 60, 'pn4', length=.10, width=1.2))); w = .022 * N_
    for x in (.25 * N_, .75 * N_):
        sh = mask(N_, lambda p: p.rrect([(x - w * 1.5, -8), (x + w * 1.5, N_ + 8)], 0), soft=2.5); im = mul(im, 1 - .20 * sh); s_ = mask(N_, lambda p: p.rrect([(x - w, -8), (x + w, N_ + 8)], 0), soft=.6)
        im = lerp(im, C('#a3a6a3') * (1 + .06 * noise(N_, 2, 200, .3, 'pn5', ax=8, ay=1))[..., None], s_); im = mul(im, 1 + .35 * mask(N_, lambda p: p.line([(x - w * .62, 0), (x - w * .62, N_)], 1, 3), wrap=True) - .3 * mask(N_, lambda p: p.line([(x + w * .8, 0), (x + w * .8, N_)], 1, 3), wrap=True))
        for i in range(8): im = lerp(im, C('#5a5d5c'), .8 * mask(N_, lambda p: p.ell(x, (i + .5) * N_ / 8, w * .3), wrap=True))
    save('rig_panel_quarter', im, 'metal', 2.4, 256, colors=48)
def lampplate():
    """0.22 x 0.11 m: engraved brass, screwed up beside every flame lamp by the tool pusher, who was a miner once"""
    h, w = 512, 1024; im = mul(flat('#a8803a', h, w), 1 + .07 * noise(h, 2, 160, .4, 'lp1', w, ax=6, ay=1)); im = lerp(im, C('#5d4a24'), .35 * ss(.6, 1.8, noise(h, 2, 40, .9, 'lp2', w))); b = mask(h, lambda p: [p.line([(30, 30), (w - 30, 30), (w - 30, h - 30), (30, h - 30), (30, 30)], 1, 6)], w); im = lerp(im, C('#33260f'), .8 * b)
    for t, y, z in (("HARLE'S LAMP", 130, 118), ('WEARBY COLLIERY 1934', 245, 66), ('BLUE CAP: GET OUT', 385, 104)): im = text(im, w / 2, y, t, fit_(t, z, w - 130, 'serif'), '#2a1f0c', 'serif')
    for x in (52, w - 52):
        for y in (52, h - 52): im = lerp(im, C('#d8b668'), mask(h, lambda p: p.ell(x, y, 13), w)); im = lerp(im, C('#3a2c12'), mask(h, lambda p: p.line([(x - 9, y), (x + 9, y)], 1, 4), w))
    save('m9_lampplate', im, 'metal', 1, 256, 128, tile=False, colors=32)
def build():
    for f in (panel, lampplate, enamel, inox, door, deck, cladding, grating, chequer, wall, plain, steel, inner, foil, module, mud, leg, helideck, signs, board): f()
