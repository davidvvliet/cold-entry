"""Office tower: drawn in code over photographed base materials."""
from lib import *
W = 512

def wall_lower():
    # image bottom = floor. 2 m tile, skirting board 10 cm, scuffs up to about 50 cm
    for name, src, tint, wood in (('office_wall_lower', 'plastered_wall', '#d8d0b8', '#4a4238'), ('office_wall_lower_b', 'painted_plaster_wall', '#d6d2c0', '#2f3133')):
        im = grade(photo(src, W, ao=1.6, light=1, flatten=.5), .48, .5, tint, con=.045); Y = grid(W)[1]
        im = mul(im, 1 - .28 * ss(.55, 1, Y) * (1 + .3 * noise(W, 2, 40, .8, name + 'a')))
        sc = scratches(W, 60, name, length=.12, width=2.2, ang=0) * ss(.62, .8, Y); im = lerp(im, C('#2a2723'), sc * .55)
        k = Y > .945; sk = grade(photo('dark_wood', W), .22, .3, wood, .7); sk = mul(sk, 1 + .5 * np.exp(-((Y - .95) / .006) ** 2) - .4 * ss(.985, 1, Y))
        im = np.where(k[..., None], sk, im); im = mul(im, 1 - .55 * np.exp(-((Y - .941) / .006) ** 2))
        save(name, im, 'concrete', 2, 256)
def panel():
    for name, src, lum, rot in (('office_panel', 'european_walnut_veneer_04', .30, 1), ('office_panel_b', 'teak_veneer', .33, 1)):
        im = grade(photo(src, W, crop=(0, 0, 1), rot=rot), lum, .8, '#7a4a2a', .55, con=.045); X, Y = grid(W); r = rng(name)
        for i in range(2):  # two 60 cm boards, book-matched, with a dark reveal
            m = (X * 2).astype(int) == i; im = np.where(m[..., None], im * (1 + (i - .5) * .14), im)
        d = np.abs(((X * 2 + .5) % 1) - .5); im = mul(im, 1 - .75 * (d < .012)); im = mul(im, 1 + .3 * ((d > .012) & (d < .022)))
        save(name, grime(im, .25, name, ay=3), 'wood', 1.2)
def ceiling():
    for name, stain in (('ceiling_tile', 0), ('ceiling_tile_b', 1)):
        im = flat('#a8a698', W); im = speck(im, .035, name, 30, 200); X, Y = grid(W)
        fis = ss(1.5, 2.2, noise(W, 20, 110, .3, name + 'f', ax=2.2)); im = mul(im, 1 - .45 * fis)
        r = rng(name); pts = r.random((900, 3)); im = mul(im, 1 - .6 * mask(W, lambda p: [p.ell(a * W, b * W, 1 + c * 1.2) for a, b, c in pts], wrap=True))
        for i in range(2):
            for j in range(2): im = np.where((((X * 2).astype(int) == i) & ((Y * 2).astype(int) == j))[..., None], im * (1 + (r.random() - .5) * .10), im)
        if stain:
            q = np.hypot(X - .3, (Y - .68) * 1.2) + .05 * noise(W, 2, 20, 1, 5); im = lerp(im, im * C('#b09060') * 1.05, ss(.17, .10, q) * .5); im = lerp(im, im * C('#6b4a26') * 1.2, np.exp(-((q - .16) / .012) ** 2) * .7)
        dx = np.abs(((X * 2 + .5) % 1) - .5) / 2 * W; dy = np.abs(((Y * 2 + .5) % 1) - .5) / 2 * W; g = np.minimum(dx, dy)
        im = np.where((g < 5)[..., None], C('#b9b8b0') * (1 - .1 * (g[..., None] > 3)), im); im = mul(im, 1 - .5 * np.exp(-((g - 6.5) / 1.6) ** 2))
        save(name, grime(im, .3, name), 'tile', 1.2)
    # diffuser, one 0.6 m unit
    X, Y = grid(W); q = np.maximum(np.abs(X - .5), np.abs(Y - .5)); im = flat('#8f9290', W); t = (q * 2 * 5.2) % 1
    side = np.where(np.abs(X - .5) > np.abs(Y - .5), np.where(X < .5, .85, 1.12), np.where(Y < .5, .75, 1.2))
    im = mul(im, np.where(q < .46, side * (.35 + .85 * t), 1.05)); im = mul(im, 1 - .8 * (q < .045)); im = mul(im, 1 - .5 * np.exp(-((q - .463) / .005) ** 2))
    im = lerp(im, C('#4b463c'), ss(.3, 2.2, noise(W, 2, 40, 1, 'cv')) * .5); save('ceiling_vent', im, 'metal', .6)
def floors():
    X, Y = grid(W); r = rng('lino')
    for name, a, b in (('linoleum', '#8b8a76', '#6a6f62'), ('linoleum_b', '#93806a', '#6d5a48')):
        im = np.where((((X * 4).astype(int) + (Y * 4).astype(int)) % 2)[..., None] == 1, C(a), C(b)); id = (X * 4).astype(int) * 4 + (Y * 4).astype(int)
        im = mul(im, 1 + (r.random(16)[id] - .5) * .12); im = mul(im, 1 + .045 * noise(W, 4, 40, .8, name, ax=2)); im = mul(im, luma(photo('linoleum_brown', W, ao=1.4, light=1.2)) / .5)
        g = np.minimum(np.abs(((X * 4 + .5) % 1) - .5), np.abs(((Y * 4 + .5) % 1) - .5)); im = mul(im, 1 - .45 * (g < .012))
        im = mul(im, 1 - .25 * scratches(W, 40, name, length=.2, width=1.6)); save(name, grade(grime(im, .6, name), .36, .8), 'tile', 1.2)
    A = grade(photo('Marble012', W), .46, .5, '#cfc6b4', .5, con=.09); B = grade(photo('Marble016', W), .17, .5); D_ = grade(photo('Marble020', W), .42, .7, con=.06)
    for name, p, q in (('marble_floor', D_, A), ('marble_floor_b', A, B)):
        k = ((X * 2).astype(int) + (Y * 2).astype(int)) % 2; im = np.where(k[..., None] == 1, p, roll(q, .3, .2))
        g = np.minimum(np.abs(((X * 2 + .5) % 1) - .5), np.abs(((Y * 2 + .5) % 1) - .5)); im = mul(im, 1 - .5 * (g < .005))
        save(name, grime(im, .3, name), 'tile', 1.6)
    im = flat('#a5a99f', W); r = rng('bt'); n = 6; id = (X * n).astype(int) * n + (Y * n).astype(int); im = mul(im, 1 + (r.random(n * n)[id] - .5) * .10)
    dx = np.abs(((X * n + .5) % 1) - .5); dy = np.abs(((Y * n + .5) % 1) - .5); g = np.minimum(dx, dy); u, v = (X * n) % 1, (Y * n) % 1
    im = mul(im, 1 + .16 * (1 - v) * ss(.03, .10, g) + .25 * np.exp(-(((u - .25) ** 2 + (v - .22) ** 2) / .012)) - .22 * ss(.10, .03, g) * (v > .5))
    gr = ss(.035, .02, g); im = lerp(im, C('#4a4438') * (1 + .25 * noise(W, 3, 60, .8, 'gr')[..., None]), gr); im = lerp(im, im * C('#8a7a55'), ss(.10, 0, g) * ss(-.5, 1.5, noise(W, 2, 20, 1, 'bz')) * .7)
    save('bathroom_tile', grime(im, .3, 'bt'), 'tile', .9); 
    green = grade(im, .36, .9, '#6f8a78', .7); save('bathroom_tile_green', green, 'tile', .9)
def doors():
    # full leaves: width x height given in "fit"
    def metal(tint, lum, seed, src='painted_metal_grey_src'):
        return grade(photo('rusty_metal_sheet', W, light=.4), lum, .15, tint, .8, con=.03)
    # elevator: two brushed leaves
    b = grade(photo('Metal009', W, rot=1), .42, .3, '#a8a69e', .6, con=.03); X, Y = grid(W); b = mul(b, 1 + .12 * noise(W, 1, 6, 1, 'el', ax=1, ay=6) + .10 * np.cos((X * 2 % 1 - .4) * 6.28))
    b = mul(b, 1 - .75 * (np.abs(X - .5) < .006)); b = mul(b, 1 + .35 * (np.abs(np.abs(X - .5) - .012) < .004)); b = mul(b, 1 - .6 * ((X < .012) | (X > .988)))
    b = lerp(b, b * C('#6b6350'), ss(.75, 1, Y) * .6); b = lerp(b, C('#d0d0c8'), scratches(W, 50, 'els', length=.2, width=1) * .35 * ss(.3, .9, Y)); b = mul(b, 1 - .25 * ss(.8, 2.4, noise(W, 3, 30, .8, 'hand')) * ss(.35, .5, Y) * ss(.75, .5, Y))
    save('elevator_door', b, 'metal', 1.1, 128, 256, fit=(1.1, 2.1), tile=False)
    # office door: veneer leaf, vent grille low, push marks round the handle
    d = grade(photo('teak_veneer', W, rot=1), .33, .7, '#7a5232', .5, con=.05); d = mul(d, 1 + .10 * noise(W, 1, 5, 1, 'od', ay=5)); e = np.minimum(np.minimum(X, 1 - X) * .9, np.minimum(Y, 1 - Y) * 2.1)
    d = mul(d, .45 + .55 * ss(.0, .012, e)); d = mul(d, 1 - .3 * np.exp(-(((X - .9) / .07) ** 2 + ((Y - .5) / .05) ** 2)))
    gm = (X > .2) & (X < .8) & (Y > .80) & (Y < .91); sl = ((Y - .80) / .11 * 7) % 1; d = np.where(gm[..., None], C('#5a5a54') * (.35 + 1.0 * sl[..., None]), d)
    d = lerp(d, C('#1d1a16'), scratches(W, 30, 'od', length=.1, width=2, ang=0) * ss(.88, .95, Y) * .5); save('door_office', grime(d, .3, 'od', ay=2), 'wood', .9, 128, 256, fit=(.9, 2.1), tile=False)
    # painted fire door with small wired window, painted in thick institutional gloss
    for name, tint, lum in (('painted_door', '#6d7a6a', .34), ('painted_door_b', '#7d7462', .38), ('painted_door_c', '#4c5a66', .30)):
        p = metal(tint, lum, name); p = mul(p, 1 + .015 * noise(W, 20, 90, .2, name)); hm = blur(mask(W, lambda q: q.rrect([(70, 40), (442, 230)], 6)) - mask(W, lambda q: q.rrect([(84, 48), (428, 222)], 6)) + mask(W, lambda q: q.rrect([(70, 270), (442, 480)], 6)) - mask(W, lambda q: q.rrect([(84, 278), (428, 472)], 6)), 2)
        p = mul(p, relief(hm * 4, .5)); p = mul(p, .4 + .6 * ss(0, .012, e)); chip = ss(2.1, 2.4, noise(W, 5, 90, .7, name + 'c') + 1.5 * ss(.04, 0, e) + .7 * ss(.88, 1, Y)); p = lerp(p, C('#3b2f27'), chip * .8)
        p = lerp(p, p * C('#5c5040'), np.exp(-(((X - .9) / .08) ** 2 + ((Y - .5) / .07) ** 2)) * .6); p = lerp(p, C('#22201d'), scratches(W, 30, name, length=.12, width=2, ang=0) * ss(.82, .95, Y) * .6)
        save(name, grime(p, .28, name, hi=20), 'metal', .9, 128, 256, fit=(.9, 2.1), tile=False)
    s = metal('#7c8488', .36, 's'); hm = blur(mask(W, lambda q: [q.rect([(0, y), (W, y + 26)]) for y in (24, 244, 462)]), 1.5); s = mul(s, relief(hm * 5, .5)); riv = mask(W, lambda q: [q.ell(x, y + 13, 6, 3.4) for y in (24, 244, 462) for x in range(30, 500, 50)]); s = mul(s, relief(blur(riv, 1) * 5, .5))
    s = mul(s, .35 + .65 * ss(0, .015, e)); rust = ss(.9, 1.8, noise(W, 3, 80, 1, 'dsr') + 1.0 * ss(.8, 1, Y) + .8 * ss(.05, 0, e)); s = lerp(s, grade(photo('rust_coarse_01', W), .22, .9), rust * .85); s = lerp(s, s * C('#6a4a35'), streaks(W, 'ds', th=.9) * .5)
    save('door_steel', s, 'metal', .95, 128, 256, fit=(.95, 2.1), tile=False)
    s2 = lerp(s, grade(s, .25, .4, '#5a5248', .7), .7); s2 = np.where((np.abs(((X * .95 + Y * 2.1) * 6) % 1 - .5) < .25)[..., None] & (Y > .90)[..., None], lerp(s2, C('#8a7430'), .6), s2); save('door_steel_b', s2, 'metal', .95, 128, 256, fit=(.95, 2.1), tile=False)
def windows():
    # dirty glass: alpha carries the dirt
    X, Y = grid(W); a = .10 + .10 * ss(-1, 2, noise(W, 1, 20, 1.2, 'gl')) + .28 * streaks(W, 'gl', th=.6) + .3 * ss(.42, .5, np.maximum(np.abs(X - .5), np.abs(Y - .5)) + .01 * noise(W, 3, 40, .8, 'ge'))
    save('glass_dirty', speck(flat('#7d8078', W), .06, 'gl'), 'glass', 1.2, alpha=a, colors=16, sharp=0)
    d = mask(W, lambda p: [p.ell(x * W, y * W, 1 + 3 * s * s, 1 + 3.6 * s * s, .5 + .5 * s) for x, y, s in rng('rd').random((420, 3))], wrap=True); dh = blur(d, 1)
    run = np.zeros((W, W)); 
    run = mask(W, lambda p: [p.line([(x * W + 3 * np.sin(k * 1.3 + x * 9), (y + l * .5 * k / 9) * W) for k in range(10)], .5, 1.6) for x, y, l in rng('rr').random((40, 3))], wrap=True)
    save('glass_rain', mul(flat('#8f98a4', W), np.clip(relief(dh * 5, .6), .4, 1.8)), 'glass', 1.0, alpha=.07 + .55 * d + .25 * run, colors=16, sharp=0)
    # night skyline: 256, repeats horizontally
    N = 1024; X, Y = grid(N); r = rng('city'); im = lerp(C('#0a0d16'), C('#33241c'), ss(.05, .62, Y) ** 1.3); im = im + (C('#2a1c10')) * (.5 * ss(-1, 2, noise(N, 1, 14, 1.4, 'cl', ax=.5, ay=2.5)) * ss(.0, .5, Y))[..., None]
    lights = np.zeros((N, N, 3)); cols = [C('#ffcf7a'), C('#ffe2ac'), C('#cfe0ff'), C('#ffb050'), C('#e8f0d8')]
    for layer, (n, hmin, hmax, base, wx, wy, pl) in enumerate(((16, .30, .52, '#121520', 5, 6, .22), (11, .18, .62, '#0b0d14', 8, 10, .26), (9, .08, .34, '#06070b', 11, 13, .20))):
        x = r.random() * 60
        for i in range(n):
            w = N / n * (.6 + .7 * r.random()); x0 = x; x += N / n; hh = hmin + (hmax - hmin) * r.random() ** 1.6; y0 = int(N * (.86 - hh)); xs = np.arange(int(x0), int(x0 + w)) % N
            im[y0:, xs] = C(base) * (1 + .5 * layer * 0); mode = r.random(); c0 = cols[r.integers(len(cols))]
            for yy in range(y0 + wy, N, wy * 2):
                fl = r.random() < .10
                for xx in range(int(x0) + wx, int(x0 + w) - wx, int(wx * 1.8)):
                    if r.random() < (pl * (.15 + mode) if not fl else .85):
                        q = np.arange(xx, xx + wx) % N; v = (.25 + .75 * r.random()) * (1 if layer else .6); lights[yy:yy + int(wy * .9), q] = (c0 if r.random() < .8 else cols[r.integers(5)]) * v
            lights[y0:, xs] *= 1
            if r.random() < .35 and layer < 2: q = np.arange(int(x0 + w / 2) - 3, int(x0 + w / 2) + 3) % N; lights[y0 - 24:y0 - 18, q] = C('#ff2a18')
            if layer == 1 and i == 4: lights[y0 + 14:y0 + 40, xs[8:-8]] = C('#c23a30') * .8
    low = r.random((110, 4)); st = mask(N, lambda p: [p.ell(a * N, N * (.86 + .13 * b), 2 + 3 * c) for a, b, c, _ in low], wrap=True); lights = np.maximum(lights, st[..., None] * C('#ffa040') * .9)
    glow = blur(lights, 14) * 2.2 + blur(lights, 4) * 1.0; fadey = 1 - .45 * ss(.70, 1.0, Y)[..., None]; im = im + (lights * .70 + glow * .55) * fadey
    # refraction through rain: runs of water smear and shift what is behind them
    wx = noise(N, 6, 60, .4, 'rx', ay=8); shift = (ss(.7, 1.6, wx) * 26).astype(int); yy, xx = np.mgrid[:N, :N]; im = im[np.clip(yy - shift * 2, 0, N - 1), (xx + shift) % N]
    im = im * .80 + blur(im, 1, 10) * .30; dr = r.random((700, 3)); dm = mask(N, lambda p: [p.ell(a * N, b * N, 1.5 + 5 * c ** 3, 2 + 6 * c ** 3) for a, b, c in dr], wrap=True)
    flip = blur(im, 16) * 1.5 + .02; im = lerp(im, mul(flip, np.clip(relief(blur(dm, 1.5) * 8, .5), .4, 2)), dm * .85); save('window_city_night', im, 'glass', 4, 256, colors=64, cool=0, sharp=.8, dither=1)
    # blinds
    n = 16; Xs, Ys = grid(W); t = (Ys * n) % 1; bl = mul(flat('#8f8b7c', W), .55 + .75 * np.sin(np.clip(t / .74, 0, 1) * 3.0) ** .8); bl = mul(bl, 1 + (rng('bl').random(n)[(Ys * n).astype(int)] - .5) * .14)
    cord = np.minimum(np.abs(Xs - .2), np.abs(Xs - .8)) < .006; bl = np.where(cord[..., None], C('#5a564c'), bl); al = np.where(cord, 1, ss(.80, .74, t)); save('blinds', grime(bl, .4, 'bl'), 'metal', .6, alpha=al, alevels=4)
    t2 = (Ys * n) % 1; bc = mul(flat('#8f8b7c', W), .45 + .75 * (1 - t2) ** .6); bc = np.where(cord[..., None], C('#5a564c'), bc); save('blinds_shut', grime(bc, .4, 'bl'), 'metal', .6)
def concrete():
    X, Y = grid(W); im = grade(photo('concrete_wall_007', W, ao=1.4, light=1), .40, .5, con=.06)
    lk = streaks(W, 'cs', th=.0, width=1.8); im = lerp(im, im * C('#6a5a44') * 1.1, lk * .8); im = lerp(im, C('#a8a496'), ss(1.3, 2.3, noise(W, 3, 50, 1, 'eff', ay=3)) * .35)
    save('concrete_stained', im, 'concrete', 2.2, 256)
    im2 = grade(photo('dirty_concrete', W, light=.9), .38, .6, con=.08); save('concrete_stained_b', im2, 'concrete', 3, 256)
    # garage wall: bottom = floor, faded band at 1.0-1.25 m on a 2.2 m tile
    for name, c1 in (('garage_wall_stripe', '#8f3a2c'), ('garage_wall_stripe_b', '#b08a34')):
        g = grade(photo('concrete_wall_007', W, ao=1.4, light=1), .42, .4, con=.055); keep = ss(-1.5, -.7, noise(W, 5, 90, .6, name)) * .85; band = ((Y > .43) & (Y < .55)); low = Y >= .55
        g = lerp(g, mul(flat('#6f746c', W), luma(g) / .42), low * keep); g = lerp(g, mul(flat(c1, W), luma(g) / .42), band * keep); g = mul(g, 1 - .3 * ss(.8, 1, Y)); g = lerp(g, C('#1e1c1a'), scratches(W, 40, name, length=.25, width=2, ang=0) * ss(.55, .75, Y) * .45)
        save(name, grime(g, .35, name, ay=3), 'concrete', 2.2, 256)
def props():
    X, Y = grid(W); r = rng('props')
    cb = grade(photo('Cork003', W, ao=1), .33, .6, '#8a6238', .4, con=.06); notes = []
    for i in range(13): notes.append((r.random() * 380 + 30, r.random() * 380 + 30, 46 + r.random() * 60, 50 + r.random() * 70, ['#b9b5a2', '#c2bda6', '#a9a99a', '#b7a860', '#9fb0a8'][r.integers(5)], r.normal() * .06))
    sh = np.zeros((W, W))
    for x, y, w, h, c, a in notes:
        R = lambda px, py: (x + px * np.cos(a) - py * np.sin(a), y + px * np.sin(a) + py * np.cos(a)); m = mask(W, lambda p: p.poly([R(0, 0), R(w, 0), R(w, h), R(0, h)])); s_ = blur(np.roll(m, (5, 4), (0, 1)), 3); cb = mul(cb, 1 - .5 * s_); cb = lerp(cb, C(c) * (.92 + .08 * r.random()), m)
        ln = mask(W, lambda p: [p.line([R(6, k), R(6 + (w - 12) * (.5 + .5 * r.random()), k)], 1, 1.5) for k in np.arange(12, h - 6, 6)]); cb = lerp(cb, C('#3a3a3c'), ln * .6); pin = mask(W, lambda p: p.ell(*R(w / 2, 5), 4)); cb = lerp(cb, C(['#8f2f25', '#2f4a7a', '#c0a040'][r.integers(3)]), pin)
    e = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); cb = np.where((e < .028)[..., None], grade(photo('teak_veneer', W), .28, .8), cb); cb = mul(cb, 1 - .5 * np.exp(-((e - .032) / .006) ** 2)); save('cork_board', cb, 'wood', 1.2, 128, fit=(1.2, 1.2), tile=False)
    # 1980s terminal
    im = grade(photo('plastered_wall', W, ao=1, light=.5), .47, .5, '#b8aa86', .85, con=.02); hm = blur(mask(W, lambda p: p.rrect([(12, 12), (500, 500)], 26)), 3) - .8 * blur(mask(W, lambda p: p.rrect([(56, 46), (456, 356)], 30)), 4); im = mul(im, relief(hm * 10, .45)); im = mul(im, .4 + .6 * ss(0, .03, e))
    scr = mask(W, lambda p: p.rrect([(78, 66), (434, 338)], 34)); im = lerp(im, C('#0b120d') + .05 * np.dstack([ss(.9, .1, Y)] * 3) * C('#9fb0a8'), scr); lines = ['SECURITY LOG  12.11.84', '', '21:04 F3 PATROL OK', '21:09 F2 PATROL OK', '21:14 LOBBY    OK', '21:19 F3 --', '', '> CALL F3_']
    tx = mask(W, lambda p: [p.text(96, 92 + i * 30, t, 26, 1, 'mono', 'lm') for i, t in enumerate(lines)]); g = clip(tx * 1.1 + blur(tx, 7) * .9) * scr; im = im + g[..., None] * C('#4fe07a') * .85
    im = lerp(im, C('#1f1e1a'), mask(W, lambda p: [p.rect([(70 + i * 11, 392), (74 + i * 11, 440)]) for i in range(14)]) * .8); im = lerp(im, C('#24231f'), mask(W, lambda p: [p.rrect([(270, 390), (440, 400)], 2), p.rrect([(270, 424), (440, 434)], 2)])); im = lerp(im, C('#c8452a') * 1.2, mask(W, lambda p: p.ell(254, 396, 6))); im = lerp(im, C('#6a6250'), mask(W, lambda p: p.rrect([(270, 458), (340, 474)], 2)))
    save('computer_front', grime(im, .3, 'cf'), 'metal', .42, 128, fit=(.42, .38), tile=False)
    # keyboard 2:1
    kb = grade(photo('plastered_wall', W), .42, .5, '#b0a482', .85, con=.02); H = 256; kb = kb[:H]; ks = []
    for row, off in enumerate((0, 8, 14, 22)): ks += [(16 + off + i * 27, 44 + row * 40, 16 + off + i * 27 + 23, 44 + row * 40 + 34) for i in range(13)]
    ks += [(110, 204, 330, 238)] + [(400 + i * 31, 44 + j * 40, 426 + i * 31, 78 + j * 40) for i in range(3) for j in range(5)]; m = mask(H, lambda p: [p.rrect([(a, b), (c, d)], 4) for a, b, c, d in ks], W); top = mask(H, lambda p: [p.rrect([(a + 4, b + 3), (c - 4, d - 9)], 3) for a, b, c, d in ks], W)
    kb = lerp(kb, C('#1c1a17'), blur(m, 2.5) * .8); kb = lerp(kb, C('#7c7562'), m); kb = lerp(kb, C('#a89f86'), top); kb = lerp(kb, C('#3a372f'), mask(H, lambda p: [p.rect([(a + 9, b + 9), (a + 13, b + 14)]) for a, b, c, d in ks[:-15]], W) * .8); save('keyboard', kb, 'metal', .48, 128, 64, fit=(.48, .2), tile=False)
    st = .30 + .22 * noise(128, 20, 64, 0, 'crt', ax=.5); Y1 = grid(128)[1]; st = st * (.75 + .5 * (np.arange(128)[:, None] % 2)) * (1 + .5 * np.exp(-((Y1 - .4) / .05) ** 2)); save('crt_static', np.dstack([st * .9, st, st * 1.1]), 'glass', .3, colors=16, sharp=0, cool=0)
    # steel desk, filing cabinet
    dm = grade(photo('rusty_metal_sheet', W), .33, .2, '#6b7064', .8, con=.035); dm = lerp(dm, C('#a0a098'), scratches(W, 60, 'dm', length=.2) * .3); save('desk_metal', grime(dm, .35, 'dm'), 'metal', 1)
    for name, tint, lum in (('file_cabinet', '#6f7568', .34), ('file_cabinet_b', '#8a8268', .38)):
        f = grade(photo('rusty_metal_sheet', W), lum, .2, tint, .85, con=.03); fr = blur(mask(W, lambda p: [p.rrect([(22, 10 + i * 125), (490, 128 + i * 125 - 8)], 5) for i in range(4)]), 1.6); f = mul(f, relief(fr * 6, .5)); f = mul(f, 1 - .65 * (np.abs(((Y * 512 - 5) % 125)) < 4) * (Y < .99))
        lab = mask(W, lambda p: [p.rect([(196, 34 + i * 125), (316, 62 + i * 125)]) for i in range(4)]); f = lerp(f, C('#2a2a26'), blur(mask(W, lambda p: [p.rect([(190, 28 + i * 125), (322, 68 + i * 125)]) for i in range(4)]), 1) * .8); f = lerp(f, C('#b3ad94'), lab); f = lerp(f, C('#33312c'), mask(W, lambda p: [p.text(256, 48 + i * 125, t, 20, 1, 'mono') for i, t in enumerate(('A-F', 'G-L', 'M-R', 'S-Z'))]))
        h = blur(mask(W, lambda p: [p.rrect([(206, 82 + i * 125), (306, 100 + i * 125)], 6) for i in range(4)]), 1.4); f = mul(f, relief(h * 9, .5)); f = mul(f, 1 - .5 * blur(np.roll(h, 10, 0), 3)); f = mul(f, .5 + .5 * ss(0, .02, np.minimum(X, 1 - X))); f = lerp(f, C('#33291f'), ss(1.8, 2.3, noise(W, 5, 80, .7, name) + ss(.06, 0, np.minimum(X, 1 - X))) * .7)
        save(name, grime(f, .35, name, ay=2), 'metal', .47, 128, 256, fit=(.47, 1.32), tile=False)
    books_and_paper(); wallthings()
def spines(H, seed, cols, tmin=20, tmax=52, gilt=False):
    r = rng(seed); im = flat('#0c0b0a', H, W); x = 0
    while x < W - 4:
        w = min(tmin + r.random() * (tmax - tmin), W - x); w = W - x if W - x - w < tmin * .7 else w; top = int(H * (.05 + .16 * r.random())); c = C(cols[r.integers(len(cols))]) * (.8 + .4 * r.random()); xs = np.arange(int(x), int(x + w)); u = (xs - x) / w
        sh = .45 + .75 * np.sin(np.clip(u * 3.14159, .12, 3.02)) ** .7; im[top:, xs] = c * sh[None, :, None] * (1 + .06 * r.normal(size=(H - top, 1, 1)))
        lab = r.random(); a, b = int(H * (.25 + .1 * r.random())), int(H * (.42 + .16 * r.random())); q = xs[int(len(xs) * .16):int(len(xs) * .86)]
        if gilt:
            for k in (.18, .3, .5, .72, .9): im[int(H * k):int(H * k) + 5, xs] = (C('#8a6a2c') * sh[None, :, None]) if r.random() < .8 else im[int(H * k):int(H * k) + 5, xs]
        elif lab < .55: im[a:b, q] = C('#b0a88e') * (.8 + .2 * r.random()); im[a + 6:b - 6:5, q[3:-3]] = C('#3a3630')
        elif lab < .8: im[a:a + 6, xs] = im[b:b + 6, xs] = C('#a89868') * sh[None, :, None]
        x += w
    return im
def books_and_paper():
    H = 512; im = spines(H, 'bk', ['#6b2f28', '#2f4238', '#2c3648', '#5a4a34', '#3a3632', '#7a6a4a', '#4a5a58', '#8a8068']); save('books', grime(im, .3, 'bk'), 'wood', .8, 128, 64, fit=(.8, .3), colors=56)
    im = spines(H, 'bd', ['#3a4038', '#4a4a48', '#2e3338', '#6a6654', '#5a3a30'], 40, 60); save('binders', grime(im, .3, 'bd'), 'wood', .8, 128, 64, fit=(.8, .33), colors=48)
    r = rng('ps'); y = 0; im = np.zeros((W, W, 3)); X, Y = grid(W)
    while y < W:
        h = int(r.integers(2, 7)); folder = r.random() < .10; im[y:y + h] = (C(['#8a6f42', '#5f6f5a', '#7a4038'][r.integers(3)]) if folder else C('#aaa592') * (.72 + .4 * r.random())); im[y] *= .5; y += h
    im = mul(im, 1 + .05 * noise(W, 4, 60, .5, 'ps', ay=.2)); save('paper_stack', im, 'fabric', .3)
    pf = grade(photo('Paper003', W), .55, .4, '#c8c0a4', .7, con=.02); pf = lerp(pf, C('#2f2f33'), mask(W, lambda p: [p.text(60, 60, 'BETRIEBSSCHUTZ', 34, 1, 'mono', 'lm')] + [p.line([(60, y), (60 + (380 if (y // 24) % 5 else 200) * (.7 + .3 * r.random()), y)], .8, 5) for y in range(110, 440, 24)]) * .75); pf = lerp(pf, C('#7a2a24'), mask(W, lambda p: p.rrect([(300, 420), (450, 470)], 5)) * .45); save('paper_form', pf, 'fabric', .21, 64, 64, fit=(.21, .297), tile=False)
def terrain_map(N, seed):
    h = noise(N, 1, 40, 1.9, seed); X, Y = grid(N); im = lerp(C('#a9ab86'), C('#a08a62'), ss(-.2, 1.6, h)); im = lerp(im, C('#7f9a9c'), ss(-.75, -.8, h)); im = lerp(im, C('#7d9470'), ss(.3, 1.2, noise(N, 3, 40, 1, seed + 'w')) * (h > -.75) * .8)
    c = np.abs(((h * 5) % 1) - .5) > .455; return np.where((c & (h > -.75))[..., None], im * .72, im), h
def wallthings():
    N = 1024; X, Y = grid(N); im, h = terrain_map(N, 'mapB'); r = rng('mp'); g = np.minimum(np.abs(((X * 8 + .5) % 1) - .5), np.abs(((Y * 8 + .5) % 1) - .5)); im = np.where((g < .010)[..., None], im * .6, im)
    pts = []
    while len(pts) < 9:
        c_ = (r.random() * .70 + .09, r.random() * .80 + .12)
        if all(abs(c_[0] - q_[0]) > .26 or abs(c_[1] - q_[1]) > .075 for q_ in pts): pts.append(c_); links = [(p_, min(pts[:i], key=lambda q_: (q_[0] - p_[0]) ** 2 + (q_[1] - p_[1]) ** 2)) for i, p_ in enumerate(pts) if i]; names = ['VARDEN', 'KOLSK', 'HARROW', 'ST. ALBIN', 'ORLOW', 'TERN', 'BRUCKAU', 'MIRA', 'LINDHOF']
    road = mask(N, lambda p: [p.line([(a[0] * N, a[1] * N), ((a[0] + b[0]) / 2 * N + 40, (a[1] + b[1]) / 2 * N - 30), (b[0] * N, b[1] * N)], 1, 6) for a, b in links]); im = lerp(im, C('#7a3a30'), road * .85)
    im = lerp(im, C('#211f1c'), mask(N, lambda p: [p.ell(a * N, b * N, 9) for a, b in pts] + [p.text(a * N + 16, b * N - 16, t, 34, 1, 'narrow', 'lm') for (a, b), t in zip(pts, names)])); bd = noise(N, 1, 5, 1.5, 'bord'); im = lerp(im, C('#6a2a5a'), (np.abs(bd - .25) < .035) * .55)
    im = lerp(im, C('#a02a20'), mask(N, lambda p: p.ell(pts[3][0] * N, pts[3][1] * N, 62)) - mask(N, lambda p: p.ell(pts[3][0] * N, pts[3][1] * N, 52))); e = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); im = np.where((e < .03)[..., None], C('#b5ae94'), im); im = np.where((np.abs(e - .03) < .003)[..., None], C('#2c2a26'), im)
    fold = np.minimum(np.abs(((X * 4 + .5) % 1) - .5), np.abs(((Y * 3 + .5) % 1) - .5)); im = mul(im, 1 - .18 * np.exp(-(fold / .012) ** 2)); save('map_wall', grade(grime(im, .3, 'mp'), .46, .75), 'fabric', 1.6, 256, colors=64, fit=(1.6, 1.6), tile=False)
    X, Y = grid(W); q = np.hypot(X - .5, Y - .5); a = np.arctan2(Y - .5, X - .5); im = flat('#24231f', W); im = np.where((q < .45)[..., None], C('#b8b39f') * (1 - .25 * ss(.3, .46, q))[..., None], im); im = mul(im, 1 + .5 * np.exp(-((q - .475) / .012) ** 2) * (1 - (X + Y - .4)))
    im = lerp(im, C('#1b1a18'), mask(W, lambda p: [p.line([(256 + 212 * np.cos(t), 256 + 212 * np.sin(t)), (256 + (170 if i % 5 == 0 else 196) * np.cos(t), 256 + (170 if i % 5 == 0 else 196) * np.sin(t))], 1, 12 if i % 5 == 0 else 4) for i in range(60) for t in [i / 60 * 6.28318]] + [p.line([(256, 256), (256 - 118, 256 - 60)], 1, 17), p.line([(256, 256), (256 + 30, 256 + 178)], 1, 11), p.ell(256, 256, 15)])); im = lerp(im, C('#8a2a20'), mask(W, lambda p: p.line([(230, 300), (330, 110)], 1, 4))); save('clock_face', im, 'glass', .32, 64, fit=(.32, .32), tile=False, alpha=(q < .497) * 1., alevels=2)
    exit_sign('sign_exit', [(190, 'AUSGANG', 100), (350, 'EXIT', 84)]); exit_sign('sign_exit_cs', [(256, 'VÝCHOD', 112)])   # the second one: the tower of Dead Air
    im = flat('#b3ab92', W); im = np.where(((Y > .06) & (Y < .36) & (X > .06) & (X < .94))[..., None], C('#8f2a20'), im); im = text(im, 256, 108, 'ZUTRITT', 74, '#d8d0b8', 'sans'); im = text(im, 256, 240, 'VERBOTEN', 72, '#24211c', 'sans'); im = text(im, 256, 318, 'NO ENTRY', 58, '#24211c', 'sans'); im = text(im, 256, 390, 'AUTHORISED', 40, '#24211c', 'narrow'); im = text(im, 256, 436, 'PERSONNEL ONLY', 40, '#24211c', 'narrow'); im = lerp(im, C('#5a3a28'), ss(1.6, 2.1, noise(W, 4, 90, .8, 'sr') + 1.2 * ss(.07, 0, e))); save('sign_restricted', grime(im, .4, 'sr', ay=3), 'metal', .4, 128, fit=(.4, .4), tile=False)
    # whiteboard
    im = grade(photo('Paper001', W), .55, .2, '#c8ccc8', .7, con=.012); sm = ss(.3, 2, noise(W, 2, 30, 1, 'wb', ax=3)); im = mul(im, 1 - .05 * blur(sm, 4)); r = rng('wb'); L = lambda c, f: lerp(im, C(c), mask(W, f) * .8)
    im = L('#24344f', lambda p: [p.line([(60, 90), (440, 90)], 1, 3), p.line([(60, 420), (60, 90)], 1, 3)] + [p.line([(60 + i * 38, 420 - 200 * (i / 10) ** 1.4 - r.random() * 40), (98 + i * 38, 420 - 200 * ((i + 1) / 10) ** 1.4 - r.random() * 40)], 1, 4) for i in range(9)]); im = L('#8a2f28', lambda p: [p.ell(360, 180, 46, 26), p.line([(220, 300), (330, 200)], 1, 4)] + [p.text(140, 130, '3. STOCK ?', 44, 1, 'mono', 'lm')]); im = lerp(im, C('#9c9f9d'), mask(W, lambda p: p.ell(360, 180, 41, 22))); im = L('#26302c', lambda p: [p.line([(290, 260 + i * 26), (290 + 60 + r.random() * 110, 262 + i * 26)], 1, 5) for i in range(6)] + [p.text(360, 180, '21:30', 32, 1, 'mono')])
    im = np.where((e < .022)[..., None], C('#7f8484') * (.7 + .6 * (Y < X))[..., None], im); save('whiteboard', im, 'metal', 1.5, 128, fit=(1.5, 1.0), tile=False)
    posters()
def posters():
    N = 512; X, Y = grid(N); fin = lambda name, im: save(name, grade(grime(mul(im, 1 - .10 * np.exp(-(((Y * 2 + .5) % 1 - .5) / .008) ** 2) - .08 * np.exp(-((X - .5) / .005) ** 2)), .25, name), None, .8), 'fabric', .6, 128, 192 if 0 else 256, colors=56, fit=(.6, .85), tile=False)
    # a: winter travel
    im = lerp(C('#c98f58'), C('#54728a'), ss(.55, .05, Y)); ridge = .42 + .10 * np.interp(X[0], np.linspace(0, 1, 9), [.8, .1, .9, -.9, -1.6, -.2, .6, -.3, .7]) + .012 * noise(N, 4, 60, 1, 'pa')[0]; im = np.where((Y > ridge)[..., None], lerp(C('#dcdcd2'), C('#5a7086'), ss(-.3, .8, noise(N, 3, 60, 1.1, 'pb', ay=.6) + (X - .5) * 2)), im); im = np.where((Y > .66 + .03 * np.sin(X * 7))[..., None], C('#24403c') * (1 - .3 * noise(N, 20, 80, .3, 'pt', ay=3)[..., None] * .3), im); im = np.where((Y > .76)[..., None], C('#2a4a5e') * (1.0 + .3 * ss(.8, 1.8, noise(N, 4, 60, .4, 'pw', ax=6)))[..., None], im)
    im = text(im, 256, 52, 'VALDORRA', 88, '#ecdfc0', 'serif'); im = text(im, 256, 470, 'WINTER', 46, '#ecdfc0', 'narrow'); fin('poster_a', im)
    # b: safety
    im = flat('#b99a3a', N); im = np.where((Y > .74)[..., None], C('#22211e'), im); im = lerp(im, C('#22211e'), mask(N, lambda p: [p.poly([(150, 90), (330, 60), (330, 370), (150, 350)]), ])); im = lerp(im, C('#cfc5a0'), mask(N, lambda p: [p.poly([(330, 60), (362, 80), (362, 352), (330, 370)]), p.ell(310, 220, 8)])); im = lerp(im, C('#a03426'), mask(N, lambda p: [p.poly([(60, 330), (110, 230), (130, 270), (150, 190), (150, 350), (70, 350)])])); im = text(im, 256, 420, 'SHUT THAT DOOR', 56, '#d8cfac', 'narrow'); im = text(im, 256, 470, 'FIRE SPREADS IN 90 SECONDS', 30, '#c2a040', 'narrow'); fin('poster_b', im)
    # c: careless talk
    im = lerp(C('#6e2620'), C('#2a1210'), ss(.1, .8, np.hypot(X - .5, (Y - .4)))); hs = mask(N, lambda p: [p.line([(120 + 272 * t, 150 - 62 * np.sin(t * 3.1416)) for t in np.linspace(0, 1, 24)], 1, 50), p.rrect([(84, 140), (178, 226)], 24), p.rrect([(334, 140), (428, 226)], 24), p.rrect([(96, 214), (166, 246)], 8), p.rrect([(346, 214), (416, 246)], 8)]); cd = mask(N, lambda p: p.line([(381 + 13 * np.sin(k * .9) - 34 * np.sin(k / 26), 246 + k * 1.45) for k in range(84)], 1, 6)); im = mul(im, 1 - .6 * blur(np.roll(hs, (12, 9), (0, 1)), 6)); im = lerp(im, C('#141212'), clip(hs + cd)); im = lerp(im, C('#5a504a'), clip(hs - np.roll(hs, (6, 4), (0, 1))) * .8); wv = sum((np.abs(np.hypot(X - .258, (Y - .50) * .9) - k) < .005) * (Y > .52) * (np.abs(X - .258) < (Y - .46) * .9) for k in (.09, .13, .17, .21)); im = lerp(im, C('#c8a070'), wv * .8); im = text(im, 256, 414, 'WHO ELSE', 78, '#e0d4b4', 'narrow'); im = text(im, 256, 474, 'IS LISTENING?', 62, '#e0d4b4', 'narrow'); fin('poster_c', im)
    # d: trade fair
    im = flat('#1c2a3c', N); gl = ((np.abs(((X - .5) / (Y - .28 + 1e-3) * 1.6) % 1 - .5) > .46) | (np.abs((.25 / (Y - .28 + 1e-3)) % 1 - .5) > .44)) & (Y > .33); im = lerp(im, C('#4fa0a0'), gl * .85); q = np.hypot(X - .5, Y - .33); im = np.where(((q < .2) & (Y < .345) & ((Y * 40 % 1 < .7) | (Y < .22)))[..., None], lerp(C('#d8a040'), C('#c04a50'), ss(.14, .34, Y)), im); im = text(im, 256, 40, 'INTERKOM', 70, '#dcd8c8', 'sans'); im = text(im, 256, 430, 'HALLE 7', 58, '#dcd8c8', 'narrow'); im = text(im, 256, 480, '14-18 NOVEMBER', 42, '#d8a040', 'narrow'); fin('poster_d', im)
def exit_sign(name, lines):
    W = 512; X, Y = grid(W); im = flat('#1f5a3a', W, W); im = mul(im, 1.0 + .35 * np.exp(-(((X - .5) / .4) ** 2 + ((Y - .5) / .5) ** 2)) + .02 * noise(W, 5, 50, .5, 'ex'))
    for y, t, size in lines: im = text(im, 256, y, t, size, '#dfe6cc', 'narrow')
    e = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); im = np.where((e < .02)[..., None], C('#8a8c80'), im); save(name, im, 'glass', .4, 128, 64, fit=(.4, .2), tile=False, colors=32)
def build():
    for f in (wall_lower, panel, ceiling, floors, doors, windows, concrete, props): f()
