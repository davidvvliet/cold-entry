"""Cloth, skin and hair for people, and six invented faces modelled as height fields and lit in code."""
from lib import *
from castle import cloth
W = 512
def wrinkle(im, seed, k=.25, amp=1.0, lo=2, hi=14):
    """soft worn-cloth creases"""
    h = noise(W, 1, 7, 2.0, seed, ay=.7); r = 1 - np.abs(noise(W, 1, 5, 1.8, seed + 'r', ax=.8)); m = ss(-.6, 1.4, noise(W, 1, 4, 1, seed + 'm')); s = relief(blur(h * 20 + r * 26 * m, 5) * amp, k * .8); return mul(im, np.clip(s, .68, 1.35))
def seams(im, xs=(), ys=()):
    X, Y = grid(W)
    for d in [np.abs(X - x) for x in xs] + [np.abs(Y - y) for y in ys]: im = mul(im, 1 - .45 * np.exp(-(d / .006) ** 2) + .15 * np.exp(-((d - .013) / .005) ** 2))
    return im
def flecks(cols, seed, n):
    """fleck camouflage: small blobs of each colour stacked"""
    im = flat(cols[0], W)
    for i, c in enumerate(cols[1:]): m = noise(W, 5, 60, .75, f'{seed}{i}', ax=1.1); im = lerp(im, C(c), ss(n[i], n[i] + .10, m))
    return im
def fabrics():
    X, Y = grid(W); S = lambda name, im, m=.6, **k: save(name, im, 'fabric', m, **k)
    S('uniform_office_guard', wrinkle(cloth('#2c3650', .16, con=.022), 'uog'))
    S('shirt_white', wrinkle(cloth('#a9acac', .47, 'rough_linen', .015), 'sw', .2)); S('shirt_blue', wrinkle(cloth('#7d90a6', .42, 'rough_linen', .015), 'sbl', .2))
    wv = luma(photo('hessian_380', W, light=1.2)); wv = wv / wv.mean(); tex = lambda im, k=1.: mul(im, wv ** k)
    S('uniform_soldier', wrinkle(tex(flecks(['#5b5a3e', '#39452c', '#4a3826', '#1f221c'], 'fk', [.1, .7, 1.05])), 'us', .22))
    im = tex(flat('#9ea09a', W), .8); st = ss(1.35, 1.5, noise(W, 5, 50, .7, 'win', ay=2.6)); im = lerp(im, C('#5e6658'), st * .8); im = wrinkle(im, 'uw', .28); S('uniform_winter', grime(im, .5, 'uw', col='#4a4236'))
    S('uniform_castle', wrinkle(cloth('#36432f', .17, con=.022), 'uc', .2))
    for name, t, l in (('suit_black', '#26272b', .10), ('suit_grey', '#5a5c60', .25), ('suit_brown', '#5a4838', .21)):
        im = cloth(t, l, con=.02); im = mul(im, 1 + (.10 if name != 'suit_black' else .05) * (np.abs(((X * 24) % 1) - .5) > .46)); S(name, wrinkle(im, name, .16))
    im = cloth('#1e2022', .10, 'cotton_jersey', .02); im = mul(im, 1 + .14 * np.sin(X * 6.2832 * 40) + .08 * np.sin(Y * 6.2832 * 60 + np.sin(X * 6.2832 * 40))); S('balaclava', wrinkle(im, 'bal', .14), .3)
    S('wool_olive', wrinkle(cloth('#4a4c36', .20, con=.022), 'wo', .2))
    im = grade(photo('Leather030', W, light=1.2, ao=1.2, flatten=.6), .09, .25, '#222224', .8, con=.03); im = wrinkle(im, 'glove_black', .24, .8, 3, 24); im = lerp(im, C('#4e4a42'), ss(.9, 2.2, noise(W, 3, 70, .9, 'glw')) * .4); S('glove_black', im, .4)
    im = cloth('#565840', .24, 'hessian_380', .03); v = (Y * 4) % 1; e = np.minimum(v, 1 - v); im = mul(im, 1 + .10 * np.sin((X * 40 + np.abs(v - .5) * 6) * 6.2832)); im = mul(im, 1 - .7 * (e < .035) + .25 * (np.abs(e - .10) < .018) * (np.sin(X * 6.2832 * 32) > 0)); S('webbing', grime(im, .4, 'web'), .2, px=64)
    S('skin_base', skin(W, 'sk'), .3, px=64, cool=.05)
    for name, a, b in (('hair_dark', '#14110f', '#3c3028'), ('hair_grey', '#3c3a38', '#8c8880'), ('hair_blond', '#4a3820', '#9c8054')):
        n = .6 * noise(W, 12, 200, .3, name, ay=12) + .5 * noise(W, 3, 30, .8, name + 'b', ay=6); im = lerp(C(a), C(b), ss(-1.6, 2.4, n)); im = mul(im, 1 + .14 * noise(W, 1, 5, 1, name + 'c')); S(name, im, .2, px=64, colors=24)
def skin(n, seed, tone='#a87c62', w=None):
    im = flat(tone, n, w); a = noise(n, 1, 8, 1, seed, w); b = noise(n, 8, 60, .7, seed + 'b', w); p = noise(n, 60, 200, .1, seed + 'p', w); im = im * (1 + .035 * a + .03 * b + .025 * p)[..., None]; return im * (1 + np.stack([.02 * b, -.025 * b, -.03 * b], -1))

# ------------------------------------------------------------------ faces
FACES = {
 'face_a': dict(tone='#a67a60', jaw=1.0, nose=1.0, nw=1.0, brow=1.0, age=.55, hair='#1e1814', hl=-78, stub=.55, eye='#4a4030', mou=0, thin=0, cheek=1.0, seed=1),
 'face_b': dict(tone='#b08a72', jaw=1.12, nose=.9, nw=1.2, brow=1.3, age=.75, hair='#4a4642', hl=-88, stub=.4, eye='#54646c', mou=.95, thin=.4, cheek=.7, seed=2),
 'face_c': dict(tone='#a98268', jaw=.90, nose=1.2, nw=.9, brow=.8, age=.35, hair='#5a4630', hl=-72, stub=.3, eye='#5a6a58', mou=0, thin=0, cheek=1.5, seed=3),
 'face_d': dict(tone='#94694e', jaw=1.05, nose=1.15, nw=1.1, brow=1.2, age=.6, hair='#120f0d', hl=-74, stub=.95, eye='#30241a', mou=.8, thin=0, cheek=1.1, seed=4),
 'face_e': dict(tone='#b28c78', jaw=.97, nose=1.05, nw=1.0, brow=1.0, age=1.1, hair='#8a867e', hl=-98, stub=.35, eye='#5c6a72', mou=0, thin=.8, cheek=1.3, seed=5),
 'face_f': dict(tone='#a87e66', jaw=1.08, nose=.95, nw=1.05, brow=1.1, age=.45, hair='#33261a', hl=-70, stub=.65, eye='#4a5240', mou=0, thin=0, cheek=.8, seed=6),
}
def face(name, tone, jaw, nose, nw, brow, age, hair, hl, stub, eye, mou, thin, cheek, seed):
    """frame is 200 mm wide, 260 mm high, eyes at 45 % of the height"""
    N = 640; r = rng(name); u, v = grid(N); X0 = (u - .5) * 200; Y0 = (v - .45) * 260
    X = X0 + 1.6 * noise(N, 1, 3, 1, name + 'wx') + .8 * r.normal(); Y = Y0 + 1.3 * noise(N, 1, 3, 1, name + 'wy') + X0 * .012 * r.normal(); A = np.abs(X)   # slight asymmetry
    G = lambda x, y, sx, sy, a=1.: a * np.exp(-((A - x) / sx) ** 2 - ((Y - y) / sy) ** 2)
    G1 = lambda x, y, sx, sy, a=1.: a * np.exp(-((X - x) / sx) ** 2 - ((Y - y) / sy) ** 2)
    # --- height field
    w = np.interp(Y0[:, 0], [-117, -80, -20, 25, 55, 80, 100, 118, 143], [66, 78, 79, 76, 71 * (.5 + .5 * jaw), 64 * jaw, 55 * jaw, 48 * jaw, 46]); k_ = np.exp(-np.linspace(-3, 3, 61) ** 2); w = np.convolve(np.pad(w, 30, 'edge'), k_ / k_.sum(), 'valid')[:, None]
    z = 88 * np.sqrt(np.clip(1.04 - (A / (w * 1.12)) ** 2.3, 0, 1)) - np.clip(-60 - Y, 0, 99) ** 1.6 * .05 - np.clip(Y - 100, 0, 99) ** 2 * .012; fl = 34 - .10 * np.clip(Y - 40, -20, 99); z = fl + 9 * np.logaddexp(0, (z - fl) / 9) 
    z += G(24, -19, 24, 8, 5.5 * brow) + G1(0, -16, 10, 9, 2.5) - G(31, 1, 17, 12, 10) - G(13, -3, 6, 10, 4) + G(50, 27, 18, 13, 4.5 * cheek) - G(47, 58, 17, 22, 3.5 * cheek) - G(72, -30, 12, 22, 3)
    ny = np.clip((Y + 14) / 58, 0, 1); z += np.exp(-(A / (6.5 + 6 * ny * nw)) ** 2) * (4 + 15 * ny ** 1.4 * nose) * ss(-26, -6, Y) * ss(62, 40, Y)
    z += G1(0, 40, 10 * nw, 9, 4.5 * nose) + G(13 * nw, 42, 6, 7, 6) - G(7.5 * nw, 50, 4, 2.6, 3)
    my = 72; z += G1(0, my + 2, 34, 17, 4) - G1(0, 60, 3.2, 7, 1.6) + G(6.5, my - 4.5, 13, 3.6, 2.6 * (1 - .3 * age)) + G1(0, my + 6, 18, 5.5, 2.6 * (1 - .25 * age))
    crease = np.exp(-((Y - my - .7 * np.sin(np.clip(A / 9, 0, 3)) - (A / 27) ** 3 * 1.6) / 1.15) ** 2) * ss(29, 24, A); z -= 3.2 * crease + G(28, my + 1, 4, 4, 1.8)
    z += G1(0, 101, 17, 10, 6 * jaw) - G1(0, 86, 15, 4.5, 3)
    nl = 17 * nw + (Y - 40) * .52; z -= (1.5 + 2.6 * age) * np.exp(-((A - nl) / 2.4) ** 2) * ss(38, 48, Y) * ss(88, 66, Y); z += 1.8 * np.exp(-((A - nl - 7) / 6) ** 2) * ss(38, 48, Y) * ss(88, 60, Y)
    bag = 11 + 3.5 * (1 - ((A - 31) / 19) ** 2); z += (1.0 + 1.6 * age) * np.exp(-((Y - bag + 3.5) / 3) ** 2) * ss(18, 11, np.abs(A - 31)); z -= (.9 + 1.9 * age) * np.exp(-((Y - bag - 1.5) / 1.5) ** 2) * ss(20, 12, np.abs(A - 30))
    z -= (1.0 + 1.3 * age) * np.exp(-((A - 5.5) / 1.3) ** 2) * ss(-30, -22, Y) * ss(-8, -14, Y); fw = noise(N, 1, 4, 1, name + 'fw') * 2
    for k in range(4): z -= .75 * age * np.exp(-((Y + 36 + k * 9.5 + fw + .0025 * A ** 2) / 1.3) ** 2) * ss(56, 36, A)
    for k in range(3): z -= .8 * age * np.exp(-((Y - 2 - (k - 1) * (A - 50) * .5) / 1.1) ** 2) * ss(50, 53, A) * ss(68, 58, A)
    z += .11 * noise(N, 30, 160, .3, name + 'po') + .22 * noise(N, 4, 22, 1.2, name + 'lu')
    ear = np.hypot((A - 84) / 9, (Y - 14) / 30); z = np.where(ear < 1, np.maximum(z, 42 + 5 * np.sqrt(np.clip(1 - ear ** 2, 0, 1)) - 1.4 * np.exp(-((ear - .55) / .16) ** 2)), z)
    ex, hw = 32., 15.2; t = np.clip((A - ex) / hw, -1, 1); droop = 1.1 + .9 * age; top = -5.0 * (1 - np.abs(t) ** 2.2) ** .9 + .6 * t + droop * .6; bot = 4.3 * (1 - np.abs(t) ** 2.4) + .4 * t
    open_ = ss(-.5, .5, Y - top) * ss(-.5, .5, bot - Y) * (np.abs(A - ex) < hw); near = np.abs(A - ex)
    z -= 2.2 * np.exp(-((Y - top + 5.2 + .4 * t) / 1.3) ** 2) * ss(hw + 3, hw - 3, near); z += 2.0 * np.exp(-((Y - top + 1.8) / 2.0) ** 2) * ss(hw + 1, hw - 4, near) + 1.4 * np.exp(-((Y - bot - 1.6) / 1.5) ** 2) * ss(hw, hw - 4, near)
    # --- light: broad overhead softbox plus fill
    zx = blur(z, 2.4); gx = np.gradient(zx, axis=1) / (200 / N); gy = np.gradient(zx, axis=0) / (260 / N); nz = 1 / np.sqrt(1 + gx ** 2 + gy ** 2); nx, ny_ = -gx * nz, -gy * nz
    key = np.clip(nx * -.28 + ny_ * -.62 + nz * .73, 0, 1); fill = np.clip(nx * .4 + ny_ * -.1 + nz * .9, 0, 1); amb = .5 - .5 * ny_; ao = np.ones_like(z)
    for s, k in ((4, .030), (12, .020), (30, .010)): ao *= np.clip(1 - k * np.clip(blur(z, s) - z, 0, 30), .45, 1)
    sh = (.52 * key + .32 * fill + .26 * amb) * ao ** 1.3; sh = .30 + .72 * sh ** 1.05 + .0 * z
    # --- colour
    al = skin(N, name, tone); red = G(46, 34, 18, 14, .8) + G1(0, 42, 13, 9, .9) + (ear < 1) * .7 + G1(0, 101, 14, 8, .35) + G(31, 10, 16, 5, .45); red = .7 * red * (1 + .35 * noise(N, 6, 60, .6, name + 'v')); al = al * (1 + np.stack([.07 * red, -.13 * red, -.12 * red], -1))
    al = al * (1 - .13 * G(31, 9, 17, 6)[..., None] * np.array([.8, 1, .85]) * (1 + age))
    up = my - 8 + .0045 * A ** 2 + 1.6 * np.exp(-(A / 4) ** 2); lipm = ss(28, 22, A) * ss(up - 1, up + 1, Y) * ss(my + 11.5 - .011 * A ** 2, my + 9 - .011 * A ** 2, Y); al = lerp(al, al * np.array([.86, .60, .60]), lipm * .85); al = mul(al, 1 - .55 * crease)
    beard = ss(50, 64, Y + .10 * A) * (1 - .8 * G1(0, 85, 9, 3)) + .8 * ss(60, 70, A) * ss(20, 45, Y); beard = clip(np.maximum(beard * ss(36, 52, Y), ss(51, 55, Y) * ss(my - 6, my - 9, Y - .004 * A ** 2) * ss(36, 26, A))) * (1 - lipm)
    al = lerp(al, al * np.array([.60, .66, .74]), clip(beard * stub * .75 * (1 + .12 * noise(N, 80, 220, 0, name + 'st')))); al = mul(al, 1 - .10 * stub * beard * ss(.3, 1.4, noise(N, 90, 240, 0, name + 'st2')))
    def strokes(n, gen, wd):
        q = lambda x, y: ((x / 200 + .5) * N, (y / 260 + .45) * N); L = [(gen(), .5 + .5 * r.random(), wd * (.6 + .8 * r.random())) for _ in range(n)]; return mask(N, lambda p: [p.line([q(*a) for a in l], b, c) for l, b, c in L])
    def brows():
        s = 1 if r.random() < .5 else -1; t = r.random(); x = 11 + 41 * t; y = -18.5 - 6.5 * np.sin(t * 2.3) + 4 * t ** 3 + r.normal() * (2.1 * (1.15 - t)); a = -1.0 + 1.15 * t + r.normal() * .25; return [(s * x, y), (s * (x + np.cos(a) * 5.5), y + np.sin(a) * 5.5)]
    hc = C(hair); bm = strokes(int(330 * (.8 + .4 * brow)), brows, 1.5); al = lerp(al, hc * .8 + .02, clip(blur(bm, 1.2) * .9)); sh = sh * (1 - .15 * blur(bm, 2))
    if mou:
        def ms(): s = 1 if r.random() < .5 else -1; x = 33 * r.random() ** .8; y = 55 + 10 * r.random() * (1 - x / 60) + .0054 * x * x; a = 1.57 - x / 36 + r.normal() * .2; return [(s * x, y), (s * (x + np.cos(a) * 6), y + np.sin(a) * 6)]
        m = strokes(900, ms, 1.5); al = lerp(al, hc * (.9 + .25 * noise(N, 20, 90, .2, name + 'mh')[..., None]), clip(m * mou)); sh = sh * (1 - .25 * np.roll(blur(m, 3), 6, 0) * (1 - m))
    # --- eyes
    sx = np.sign(X) * ex; iris = np.hypot(X - sx - np.sign(X) * .4, Y + .6); shade = 1 - .55 * ss(3.5, -1.0, Y - top); scl = C('#a89a8c') * shade[..., None]; scl = scl * (1 - .18 * ss(6, 15, near)[..., None] * np.array([.3, 1, 1])); ir = lerp(C(eye) * .85, C('#0d0b0a'), ss(4.6, 5.8, iris) * .8); ir = ir * (1 + .12 * np.sin(np.arctan2(Y, X - sx) * 17))[..., None]; ir = lerp(ir, C('#080707'), ss(2.7, 2.2, iris))
    ey = lerp(scl, ir * (.5 + .5 * shade)[..., None], ss(6.2, 5.5, iris)); ey = ey + (np.exp(-((X - sx + 1.8) ** 2 + (Y + 2.6) ** 2)) * .75)[..., None]; ey = lerp(ey, C('#9a6a5c') * .8, ss(hw - 3.6, hw - 1.4, ex - A) * .9)
    im = al * (sh ** 1.12)[..., None] * 1.28; im = im + (np.clip(nx * -.25 + ny_ * -.45 + nz * .86, 0, 1) ** 26 * .10 * (1 - beard * .6))[..., None]; im = lerp(im, ey, open_)
    im = mul(im, 1 - .80 * np.exp(-((Y - top) / .85) ** 2) * ss(hw + 1.2, hw - 2, near)); im = mul(im, 1 - .30 * np.exp(-((Y - bot) / .7) ** 2) * ss(hw, hw - 3, near) * (t > -.2)); im = mul(im, 1 - .70 * G(7.5 * nw, 50.5, 4.2, 1.9))
    # --- hair: parted cap, short back and sides
    side = .30 * X0 / 100 * (1 if seed % 2 else -1); jag = 3.0 * noise(N, 3, 30, .8, name + 'hl')[N // 3][None, :]; line = hl + 26 * side + 34 * ss(44, 74, A) - thin * 17 * np.exp(-((A - 34) / 14) ** 2) + jag; cap = ss(line + 5, line - 4, Y); sb = ss(63, 69, A) * ss(30 - 8 * (seed % 3), 0, Y) * ss(line - 9, line - 3, Y) * (ear > 1.02); hm = clip(np.maximum(cap * (1 - .35 * thin * ss(60, 20, A)), sb))
    st = noise(N, 10, 220, .35, name + 'hs', ay=8) * .6 + noise(N, 8, 180, .5, name + 'hs2', ay=4, ax=.8) * .5; shift = (X0 * .25 * ss(-60, -117, Y)).astype(int); yy, xx = np.mgrid[:N, :N]; st = st[yy, (xx + shift) % N]; hcol = hc * (1.0 + .38 * st)[..., None] * (1.0 + .55 * np.exp(-((Y + 100 + 6 * noise(N, 1, 3, 1, name + 'ha')) / 9) ** 2))[..., None] * (.55 + .5 * ss(0, 60, 95 - A))[..., None]
    im = mul(im, 1 - .28 * clip(np.roll(blur(cap, 6), 9, 0) - cap)); im = lerp(im, hcol, clip(hm + .25 * st * (hm > .02) * (hm < .98)))
    im = mul(im, 1 - .30 * ss(66, 98, A) * ss(-45, 0, Y)); im = mul(im, 1 - .40 * ss(104, 140, Y)); im = grade(clip(im), .30, .82); im = im * (1 + .018 * noise(N, 100, 300, 0, name + 'gr'))[..., None]
    save(name, im, 'fabric', .2, 128, colors=64, dither=.7, sharp=.7, cool=.10, fit=(.20, .26), tile=False); return im
def build():
    fabrics()
    for k, p in FACES.items(): face(k, **p)
