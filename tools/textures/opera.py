"""The Third Act: an opera house of about 1790, and what stands behind its stage. All drawn, no photographs."""
from lib import *

GOLD, GOLD_D, GOLD_L = '#a97f36', '#4d3412', '#f0d48a'
def rect(im, x0, y0, x1, y1, col, a=1.0, r=0): return lerp(im, C(col), mask(im.shape[0], lambda p: p.rrect([(x0, y0), (x1, y1)], r) if r else p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), im.shape[1]) * a)
def worn(im, seed, k=.1): h, w = im.shape[:2]; return clip(mul(im, 1 + k * noise(h, 1, 9, 1.1, f'w{seed}', w) + k * .5 * noise(h, 30, 160, .3, f'x{seed}', w)))
def gild(im, hm, m, k=2.2, seed=1):
    """gold leaf over the parts of a height map that m covers: bright on the edges that look up, brown in the hollows, rubbed"""
    h, w = hm.shape; s = relief(hm, k); g = lerp(flat(GOLD_D, h, w), C(GOLD), ss(.45, 1.0, s)); g = lerp(g, C(GOLD_L), ss(1.12, 1.75, s) * .9); g = mul(g, 1 + .12 * noise(h, 6, 70, .5, f'g{seed}', w)); return lerp(im, g, m)
def frame_h(h, w, boxes, r=5):
    """height map of rounded mouldings along the outlines of boxes (x0, y0, x1, y1)"""
    o = np.zeros((h, w)); Y, Xx = np.mgrid[0:h, 0:w]
    for x0, y0, x1, y1 in boxes:
        d = np.maximum(np.maximum(x0 - Xx, Xx - x1), np.maximum(y0 - Y, Y - y1)); o = np.maximum(o, np.sqrt(clip(1 - (d / r) ** 2)) * r)
    return o
def scroll(p, x, y, s, f=1, v=1.):
    """an acanthus scroll: two spirals and leaves"""
    t = np.linspace(0, 1, 40); a = t * 5.2; q = s * (1 - t) ** .9
    p.line([(x + f * (s * 1.5 * u + 0) - f * q_ * np.sin(b), y - q_ * np.cos(b) * .8) for u, b, q_ in zip(t, a, q)], v, s * .16)
    for i in range(5): u = i / 5; p.ell(x + f * s * (1.35 * u), y - s * (.85 - .5 * u), s * .16, s * .1, v)

def stucco():
    n = 1024; k = n / 2.6; X, Y = grid(n); im = flat('#cdbf9d', n); im = mul(im, 1 + .05 * noise(n, 1, 8, 1.2, 'st') + .035 * noise(n, 20, 200, .4, 'st2')); y = lambda m: n - m * k
    im = lerp(im, C('#b5a17a'), (Y * n > y(.92)) * .55); hm = np.zeros((n, n)); m = np.zeros((n, n))
    for x0, x1 in ((.12, 1.18), (1.42, 2.48)):
        for a, b in ((.24, .78), (1.08, 2.44)): f = frame_h(n, n, [(x0 * k, y(b), x1 * k, y(a))], 8 if b > 1 else 6); hm = np.maximum(hm, f); m = np.maximum(m, (f > .5) * 1.)
        im = lerp(im, C('#d8ccae'), mask(n, lambda p: p.rect([(x0 * k + 12, y(2.44) + 12), (x1 * k - 12, y(1.08) - 12)])) * .6)
        for cx, f in ((x0, 1), (x1, -1)): s = mask(n, lambda p: (scroll(p, cx * k + f * 22, y(2.36), 26, f), scroll(p, cx * k + f * 22, y(1.2), 26, f)), soft=1.4); hm += s * 5; m = np.maximum(m, ss(.2, .6, s))
    for a, r in ((.92, 11), (.08, 7), (2.56, 7)): d = np.abs(Y * n - y(a)); f = np.sqrt(clip(1 - (d / r) ** 2)) * r; hm = np.maximum(hm, f); m = np.maximum(m, (f > .5) * 1.)
    im = mul(im, 1 - .45 * clip(blur(m, 9) - m)); im = gild(im, hm, m, .55, 'stu'); im = grime(im, .18, 'sg'); save('opera_stucco', im, 'stone', 2.6, 256, colors=64)
    # the foyer lies 1.2 m under the zero line: the same wall, moved so that its skirting meets that floor
    save('opera_stucco_low', roll(im, 1.2 / 2.6, 0), 'stone', 2.6, 256, colors=64)

def gilt():
    h, w = 512, 1024; im = flat('#cabb95', h, w); im = mul(im, 1 + .05 * noise(h, 1, 9, 1, 'gi', w)); hm = np.zeros((h, w)); Y = np.mgrid[0:h, 0:w][0]
    def orn(p):
        for i in range(4): x = 128 + i * 256; f = 1 if i % 2 else -1; scroll(p, x - 78, 268, 58, 1); scroll(p, x + 78, 268, 58, -1); p.ell(x, 250, 24, 34); p.ell(x, 205, 13, 16); p.ell(x, 306, 13, 16); [p.ell(x + a, 250 + b, 10, 15) for a, b in ((-34, -22), (34, -22), (-34, 24), (34, 24))]
        for i in range(32): p.ell(16 + i * 32, 420, 11, 11); p.ell(16 + i * 32, 82, 12, 17)
    s = mask(h, orn, w, wrap=True, soft=1.6); hm += s * 9; m = ss(.15, .5, s)
    for a, r in ((24, 16), (120, 7), (384, 7), (486, 18)): d = np.abs(Y - a); f = np.sqrt(clip(1 - (d / r) ** 2)) * r; hm = np.maximum(hm, f); m = np.maximum(m, (f > .5) * 1.)
    im = mul(im, 1 - .6 * clip(blur(m, 8) - m)); im = gild(im, hm, m, .5, 'gi'); save('opera_gilt', im, 'wood', 1, 256, 128, colors=56)

def cloths():
    n = 512; v = flat('#6d1019', n); v = mul(v, 1 + .16 * noise(n, 2, 14, .8, 'v1', ay=.5) + .16 * noise(n, 60, 250, .1, 'v2')); save('opera_velvet', v, 'fabric', 1, 128, colors=32)
    im = flat('#5c1118', n); m = np.zeros((n, n))
    def pat(p):
        for ox, oy in ((0, 0), (256, 256)):
            x, y = ox + 128, oy + 128
            for s in (-1, 1):
                p.line([(x + s * 118 * np.sin(t) * (1 - .1 * t), y + 124 - 240 * t / 3.1) for t in np.linspace(.0, 3.1, 40)], 1, 9)
                scroll(p, x + s * 14, y + 34, 34, s); p.poly([(x, y - 78), (x + s * 34, y - 24), (x + s * 20, y + 30), (x, y + 58)], .8)
            p.ell(x, y - 8, 14, 24, 0.); p.ell(x, y - 92, 11, 11)
    m = mask(n, pat, wrap=True, soft=.8); im = lerp(im, C('#8d2a2a'), m * .85); im = mul(im, 1 + .10 * noise(n, 90, 250, 0, 'd1', ay=8) + .05 * noise(n, 1, 6, 1, 'd2')); save('opera_damask', tile(resize(im, 256), 2, 2), 'fabric', 1, 256, colors=32)

def ceiling():
    n = 1024; X, Y = grid(n); x, y = X * 2 - 1, Y * 2 - 1; R = np.hypot(x, y); A = np.arctan2(y, x)
    sky = lerp(flat('#7f97a6', n), C('#e2c795'), ss(.95, .25, R + .18 * noise(n, 1, 4, 1, 'sk'))); cl = ss(-.1, 1.4, noise(n, 2, 24, 1.35, 'cl') + 1.1 * ss(.55, .9, R) - .2); sky = lerp(sky, C('#d9c7a8'), cl * .85); cl2 = ss(.2, 1.6, noise(n, 3, 30, 1.3, 'cl2') + .9 * ss(.6, .92, R)); sky = lerp(sky, C('#80664e'), cl2 * .55)
    r = rng('fig')
    def figure(im, a, d, s, robe):
        """a draped figure sitting on a cloud, feet outward"""
        c, si = np.cos(a), np.sin(a); P = lambda u, v: ((.5 + .5 * ((d + v * s) * c - u * s * si)) * n, (.5 + .5 * ((d + v * s) * si + u * s * c)) * n); f = 1 if r.random() < .5 else -1
        def blob(col, pts, k=.95, soft=1.5): nonlocal im; im = lerp(im, C(col), mask(n, lambda p: p.poly([P(f * u, v) for u, v in pts]), soft=soft) * k)
        blob('#5b4633', [(-1, .5), (-.5, .15), (.6, .1), (1.1, .5), (.7, .8), (-.7, .85)], .55, 5); blob(robe, [(-.3, -.1), (.3, -.12), (.62, .35), (.85, .62), (.2, .72), (-.42, .55)]); blob('#d0a883', [(-.24, -.42), (.22, -.44), (.3, -.05), (-.27, -.04)]); blob('#d0a883', [(.2, -.4), (.7, -.62), (.74, -.54), (.26, -.24)]); blob('#c89c78', [(-.22, -.38), (-.62, -.12), (-.55, -.04), (-.2, -.22)])
        blob('#d5ae8a', [(-.1, -.72), (.1, -.73), (.12, -.47), (-.1, -.46)]); blob('#54361f', [(-.14, -.7), (-.05, -.82), (.1, -.8), (.14, -.66), (.02, -.7), (-.1, -.55)]); blob('#2c2018', [(.0, .1), (.5, .5), (.44, .56), (-.05, .2)], .35, 2); blob('#f1e2c0', [(-.2, 0), (.1, .1), (.3, .5), (.2, .5), (-.05, .2)], .35, 2); return im
    robes = ['#8f2f2b', '#38506b', '#b98a35', '#5d6d46', '#a4583a', '#6d4468', '#d5c6a2', '#2f5a5c']
    for i in range(13): sky = figure(sky, i * 2 * np.pi / 13 + r.uniform(-.08, .08), .69 + r.uniform(-.03, .05), .15 + r.uniform(-.015, .025), robes[i % 8])
    for i in range(7): sky = figure(sky, i * 2 * np.pi / 7 + .3, .42 + r.uniform(-.03, .03), .1, robes[(i * 3 + 2) % 8])
    st = flat('#cdbf9d', n); im = lerp(st, sky, (R < .93) * 1.); hm = np.zeros((n, n)); m = np.zeros((n, n))
    for a, w in ((.94, .022), (.985, .010), (.90, .008), (.135, .016), (.105, .010)): f = np.sqrt(clip(1 - ((R - a) / w) ** 2)) * w * n / 2; hm = np.maximum(hm, f); m = np.maximum(m, (f > .4) * 1.)
    be = np.cos(A * 90) * .5 + .5; f = np.sqrt(clip(1 - ((R - .963) / .012) ** 2)) * 6 * be; hm = np.maximum(hm, f); m = np.maximum(m, (f > 1.5) * 1.)
    ro = np.sqrt(clip(1 - ((R - .2) / .055) ** 2)) * 7 * (np.abs(np.cos(A * 12)) ** .6); hm = np.maximum(hm, ro); m = np.maximum(m, (ro > 1.4) * 1.); im = lerp(im, C('#17120d'), (R < .095) * 1.); im = gild(im, hm, m, .55, 'ce'); im = mul(im, 1 + .04 * noise(n, 30, 200, .4, 'cr')); im = grime(im, .22, 'cg', '#3a2c1c'); save('opera_ceiling', im, 'stone', 15, 512, fit=(15, 15), tile=False, colors=128)

def floors():
    n = 512; f, a, b = cells(n, 26, 'te')[:3] if isinstance(cells(n, 26, 'te'), tuple) else (cells(n, 26, 'te'), None, None); g = noise(n, 14, 80, .3, 'te1'); im = flat('#b8a88c', n); im = lerp(im, C('#d2c6ab'), ss(.1, .8, g) * .8); im = lerp(im, C('#8d6a54'), ss(1.3, 1.7, noise(n, 18, 60, .3, 'te2')) * .8); im = lerp(im, C('#6a665f'), ss(1.4, 1.8, noise(n, 20, 60, .3, 'te3')) * .8); im = mul(im, 1 + .07 * noise(n, 2, 8, 1, 'te5')); im = mul(im, 1 + .06 * noise(n, 1, 6, 1, 'te4')); save('opera_terrazzo', im, 'stone', 1.2, 128, colors=40)
    n = 1024; X, Y = grid(n); k = 16; im = flat('#3a2e22', n); r = rng('bo'); col = np.floor(X * k).astype(int) % k; tone = r.uniform(.72, 1.25, k); off = r.uniform(0, 1, k); im = mul(im, tone[col]); im = mul(im, 1 + .2 * noise(n, 3, 200, .7, 'b1', ay=.06) + .12 * noise(n, 1, 6, 1, 'b2')); gap = np.abs((X * k) % 1 - .5) > .465; im = mul(im, 1 - .75 * gap)
    ends = np.abs(((Y + off[col]) * 1.0) % 1 - .5) < .0022; im = mul(im, 1 - .7 * ends); sc = scratches(n, 90, 'bs', length=.12); im = lerp(im, C('#7d6a53'), clip(sc) * .5); im = lerp(im, C('#c9c2ad'), mask(n, lambda p: (p.poly([(220, 300), (300, 300), (300, 312), (220, 312)]), p.poly([(254, 266), (266, 266), (266, 346), (254, 346)]))) * .7); im = lerp(im, C('#a8842d'), mask(n, lambda p: p.poly([(700, 720), (770, 760), (764, 770), (694, 730)])) * .7); save('stage_boards', im, 'wood', 2.4, 256, colors=48)
    n = 512; X, Y = grid(n); row = np.floor(Y * 32); u = (X * 10 + .5 * (row % 2)) % 1; v = (Y * 32) % 1; j = np.maximum(ss(.06, .02, np.minimum(u, 1 - u) * .24 / .075 * .33), ss(.14, .05, np.minimum(v, 1 - v))); im = flat('#232325', n); im = mul(im, 1 + .16 * noise(n, 10, 60, .4, 'k1') + .14 * noise(n, 1, 6, 1, 'k2')); im = mul(im, 1 - .4 * j); im = lerp(im, C('#56504a'), ss(1.3, 2.1, noise(n, 10, 90, .6, 'k3')) * .5); save('stage_black', im, 'stone', 2.4, 128, colors=24)
    X, Y = grid(n); im = flat('#4b3a27', n); s = (X * 6) % 1; im = mul(im, (1 + .22 * noise(n, 3, 120, .6, 'gr', ay=.08)) * (.85 + .2 * (np.floor(X * 6) % 2))); im = lerp(im, C('#050506'), ss(.36, .33, np.abs(s - .5)) * 0 + (np.abs(s - .5) > .34) * .96); im = mul(im, 1 - .5 * (np.abs((Y * 2) % 1 - .5) < .02)); save('gridiron', im, 'wood', 1.2, 128, colors=24)

def canal():
    n = 1024; X, Y = grid(n); k = n / 2.6; row = np.floor(Y * 38); u = (X * 10 + .5 * (row % 2)) % 1; v = (Y * 38) % 1; j = np.maximum((np.minimum(u, 1 - u) < .03) * 1., (np.minimum(v, 1 - v) < .1) * 1.); t = np.random.default_rng(5).uniform(.75, 1.2, (38, 11)); im = flat('#7a4330', n); im = mul(im, t[row.astype(int) % 38, np.floor(X * 10 + .5 * (row % 2)).astype(int) % 10]); im = lerp(im, C('#8f8069'), j * .8); im = mul(im, 1 + .14 * noise(n, 20, 200, .4, 'cb'))
    pl = noise(n, 1, 30, 1.25, 'cp') + 1.7 * (.55 - Y) ; m = ss(-.02, .06, pl); e = clip(m - blur(m, 3)); plc = mul(flat('#a8977b', n), 1 + .10 * noise(n, 1, 10, 1, 'cq') + .05 * noise(n, 40, 200, .3, 'cr')); im = mul(im, 1 - .45 * clip(blur(m, 7) - m)); im = lerp(im, plc, m); im = clip(im + .2 * e[..., None])
    im = mul(im, 1 - .35 * streaks(n, 'cs', th=.3)); up = (1 - Y) * 2.6; al = ss(.5, .1, up + .16 * noise(n, 2, 30, .9, 'al')); im = lerp(im, C('#2c3320'), al * .22); im = mul(im, 1 - .08 * ss(.95, .4, up)); save('canal_brick', roll(im, 1.2 / 2.6, 0), 'stone', 2.6, 256, colors=64)
    n = 512; X, Y = grid(n); r = np.floor(Y * 4); u = (X * 2 + .5 * (r % 2)) % 1; v = (Y * 4) % 1; j = np.maximum((np.minimum(u, 1 - u) < .008) * 1., (np.minimum(v, 1 - v) < .016) * 1.); im = flat('#9a917f', n); im = mul(im, 1 + .1 * noise(n, 1, 9, 1, 'q1') + .1 * noise(n, 40, 240, .3, 'q2')); im = mul(im, 1 - .16 * ss(.9, 1.7, noise(n, 30, 120, .5, 'q3'))); im = lerp(im, C('#3c3a30'), j * .85); im = lerp(im, C('#4d5238'), ss(.5, 1.8, noise(n, 2, 24, 1, 'q4')) * .45); save('canal_steps', im, 'stone', 2, 128, colors=40)

def flats():
    w, h = 256, 512; im = mul(flat('#a08e6c', h, w), 1 + .08 * noise(h, 1, 9, 1, 'sc', w) + .07 * noise(h, 60, 250, .2, 'sd', w))
    for b in ((0, 0, 26, h), (w - 26, 0, w, h), (0, 0, w, 26), (0, h - 26, w, h), (0, h // 2 - 13, w, h // 2 + 13)): im = mul(im, 1 - .35 * clip(blur(mask(h, lambda p: p.rect([(b[0], b[1]), (b[2], b[3])]), w), 5))); im = rect(im, *b, '#83653c')
    im = worn(im, 'fl'); im = text(im, 128, 130, 'III · 4', 40, '#2a2723', 'serif', rot=3, a=.8); save('scene_canvas', im, 'fabric', 1.3, 64, 128, fit=(1.3, 2.6), tile=False, colors=24)
    im = flat('#3d4a3c', h, w); X, Y = grid(h, w); im = mul(im, 1 + .22 * noise(h, 3, 150, .7, 'wg', w, ay=.08)); im = mul(im, 1 - .7 * (np.abs((X * 6) % 1 - .5) > .475)); im = lerp(im, C('#7a6a50'), ss(.9, 1.8, noise(h, 10, 100, .6, 'wh', w)) * .7)
    for y in (90, 420): im = rect(im, 0, y, w, y + 30, '#2a2523'); im = lerp(im, C('#6d4426'), mask(h, lambda p: [p.ell(20 + i * 43, y + 15, 7) for i in range(6)], w))
    im = lerp(im, C('#20281a'), ss(.82, 1, Y)[..., None][..., 0] * .8); save('water_gate', im, 'wood', 1.2, 64, 128, fit=(1.2, 2.6), tile=False, colors=32)
    w, h = 512, 1132; im = flat('#d2c5a4', h, w); im = mul(im, 1 + .04 * noise(h, 1, 8, 1, 'bd', w)); hm = frame_h(h, w, [(60, 90, w - 60, 440), (60, 560, w - 60, 700), (60, 800, w - 60, h - 80)], 13); m = (hm > .6) * 1.; o = mask(h, lambda p: (p.ell(w / 2, 268, 58, 74), p.ell(w / 2, 268, 44, 60, 0.)), w, soft=1); im = lerp(im, C('#e9e1cb'), mask(h, lambda p: p.ell(w / 2, 268, 44, 60), w)); hm += o * 8; m = np.maximum(m, ss(.3, .7, o)); im = mul(im, 1 - .5 * clip(blur(m, 8) - m)); im = gild(im, hm, m, .5, 'bd')
    im = lerp(im, C('#8d6a2b'), mask(h, lambda p: (p.ell(w - 46, 626, 17), p.rrect([(w - 58, 560), (w - 34, 700)], 8)), w)); im = lerp(im, C('#f3d995'), mask(h, lambda p: p.ell(w - 50, 621, 7), w)); save('box_door', worn(im, 'bo', .05), 'wood', .95, 96, 212, fit=(.95, 2.1), tile=False, colors=40)

def scenery():
    w, h = 1536, 832; X, Y = grid(h, w); im = lerp(flat('#23304a', h, w), C('#b98a4a'), ss(.15, .75, Y)); im = mul(im, 1 + .2 * noise(h, 2, 40, .9, 'bb', w)); hor = .62 * h
    im = lerp(im, C('#6b4327'), (Y * h > hor) * 1.); 
    def floor(p):
        for i in range(-14, 15): p.line([(w / 2 + i * 60, hor), (w / 2 + i * 260, h)], 1, 3)
        for i in range(9): y = hor + (h - hor) * (i / 9) ** 1.8; p.line([(0, y), (w, y)], 1, 3)
    im = lerp(im, C('#d8b06a'), mask(h, floor, w) * .55)
    for d, c in ((4, '#7f6139'), (3, '#96713f'), (2, '#b08a4e'), (1, '#c9a462')):
        s = (5 - d) / 4; 
        for sd in (-1, 1):
            x = w / 2 + sd * (w * (.06 + .42 * s ** 1.5)); cw = 14 + 44 * s ** 1.4; top = hor - 130 - 390 * s ** 1.2; bot = hor + (h - hor) * .9 * s ** 2.4
            im = rect(im, x - cw / 2, top, x + cw / 2, bot, c); im = rect(im, x - cw / 2 + cw * .68, top, x + cw / 2, bot, '#4a3018', .55); im = rect(im, x - cw / 2 + cw * .1, top, x - cw / 2 + cw * .26, bot, '#f0dca6', .6); im = rect(im, x - cw * .8, top - cw * .5, x + cw * .8, top, c); im = rect(im, x - cw * .75, bot - cw * .4, x + cw * .75, bot, c)
        x0, x1 = w / 2 - w * (.06 + .42 * s ** 1.5), w / 2 + w * (.06 + .42 * s ** 1.5); top = hor - 150 - 400 * s ** 1.2
        im = lerp(im, C(c), mask(h, lambda p: p.line([(x0 + (x1 - x0) * t, top - np.sin(np.pi * t) * 34 * s) for t in np.linspace(0, 1, 30)], 1, 9 + 16 * s), w))
    im = lerp(im, C('#1d2944'), mask(h, lambda p: (p.rect([(w / 2 - 62, hor - 170), (w / 2 + 62, hor - 6)]), p.ell(w / 2, hor - 170, 62)), w)); im = lerp(im, C('#f2e4b8'), mask(h, lambda p: p.ell(w / 2 + 18, hor - 158, 16), w))
    r = rng('mk')
    for i in range(46): x = r.uniform(.1, .9) * w; z = r.uniform(0, 1) ** 1.6; y = hor + 14 + z * (h - hor) * .42; s = 26 + 54 * z; c = ['#1a1410', '#5d1a1a', '#22324a', '#6b5220', '#2c3a28'][i % 5]; im = lerp(im, C(c), mask(h, lambda p: (p.poly([(x - s * .32, y), (x + s * .32, y), (x + s * .12, y - s), (x - s * .12, y - s)]), p.ell(x, y - s * 1.12, s * .13)), w) * .9); im = lerp(im, C('#e8dcc0'), mask(h, lambda p: p.ell(x + s * .03, y - s * 1.13, s * .08, s * .06), w) * .9)
    for cx, cy, s in ((w / 2, 150, 1.), (w * .3, 220, .6), (w * .7, 220, .6)):
        im = lerp(im, C('#e9c878'), mask(h, lambda p: [p.line([(cx - 110 * s + 220 * s * t, cy + 46 * s * np.sin(np.pi * t)) for t in np.linspace(0, 1, 20)], 1, 6 * s)], w)); g = np.zeros((h, w))
        for i in range(9): x = cx + (i - 4) * 26 * s; y = cy + 40 * s * np.sin(np.pi * (i + .5) / 9) - 16 * s; g += np.exp(-(((X * w - x) ** 2 + (Y * h - y) ** 2) / (2 * (13 * s) ** 2)))
        im = lerp(im, C('#ffe9b4'), clip(g))
    im = lerp(im, blur(im, 2.5), .6); br = noise(h, 30, 220, .2, 'br', w, ay=2.5); im = clip(mul(im, 1 + .12 * br)); save('backdrop_ball', im, 'fabric', 13, 416, 224, fit=(13, 7), tile=False, colors=96)
    w, h = 1024, 592; X, Y = grid(h, w); f = np.sin(X * 2 * np.pi * 13 + 1.2 * np.sin(X * 9)) * .5 + .3 * np.sin(X * 2 * np.pi * 29); im = mul(flat('#741019', h, w), .72 + .38 * f + .06 * noise(h, 40, 250, .2, 'hc', w)); im = mul(im, .75 + .3 * Y)
    fr = Y > .92; im = lerp(im, mul(flat('#b48a3c', h, w), .8 + .35 * np.sin(X * w * .9) * .5 + .3 * f), fr * 1.); save('house_curtain', im, 'fabric', 10.4, 256, 148, fit=(10.4, 6), tile=False, colors=48)
    w, h = 840, 600; im = mul(flat('#e2d6b4', h, w), 1 + .05 * noise(h, 1, 9, 1, 'sp', w)); im = mul(im, 1 - .3 * np.exp(-((grid(h, w)[0] - .5) / .02) ** 2)); r = rng('no')
    def staves(p):
        for pg in (0, 1):
            for s in range(7):
                y = 46 + s * 76; x0 = 34 + pg * 420
                for i in range(5): p.line([(x0, y + i * 8), (x0 + 350, y + i * 8)], .75, 1)
                for i in range(22): x = x0 + 22 + i * 15; q = y + int(r.integers(-1, 10)) * 4; p.ell(x, q, 4.4, 3.4); p.line([(x + 4, q), (x + 4, q - 24)], 1, 1.4)
    im = lerp(im, C('#26211c'), mask(h, staves, w) * .85)
    for t, x, y, c in (('TUONO 1', 150, 120, '#a3231b'), ('TUONO 2', 300, 350, '#a3231b'), ('buio!', 560, 196, '#2b3f8c'), ('BOTOLA', 660, 430, '#a3231b'), ('sparo', 600, 350, '#2b3f8c')): im = text(im, x, y, t, 34, c, 'serif', rot=6, a=.9)
    save('score_page', im, 'fabric', .42, 126, 90, fit=(.42, .3), tile=False, colors=32)

def crowd():
    """4 x 4 fields for the seated figures (crowd.ts has the same numbers): black cloth, shirt, skin, dark hair | red, green, blue, cream silk | grey hair, blond hair, gold, white mask | seat velvet, grey suit, lips and eyes, black"""
    n = 512; q = n // 4; im = flat('#141416', n); cols = ['#17171b', '#c9c5b8', '#c39a78', '#2a1c12', '#6f1a20', '#2c4a3a', '#263a5c', '#c7b48c', '#8d8a84', '#9a7a42', '#b48a3c', '#ddd8ca', '#5a0f16', '#4a4a4d', '#a4604c', '#0a0a0b']
    for i, c in enumerate(cols): x, y = (i % 4) * q, (i // 4) * q; im[y:y + q, x:x + q] = C(c)
    im = mul(im, 1 + .13 * noise(n, 6, 30, .8, 'cw') + .03 * noise(n, 60, 250, .2, 'cx')); save('opera_people', im, 'fabric', 1, 128, tile=False, colors=96, dither=.12)

def venice():
    # plaster of the houses on the canal: colour washed out from below by salt, brick showing where it fell
    n = 1024; k = n / 3.2; X, Y = grid(n)
    for name, col, sd in (('canal_red', '#9a4a36', 1), ('canal_ochre', '#b98d4c', 2), ('canal_rose', '#b48471', 3)):
        im = flat(col, n); im = mul(im, 1 + .10 * noise(n, 1, 9, 1.1, f've{sd}') + .06 * noise(n, 40, 240, .3, f'vf{sd}')); im = lerp(im, C('#cbb89a'), ss(.5, 1.7, noise(n, 1, 22, 1.1, f'vg{sd}')) * .5); im = mul(im, 1 - .3 * streaks(n, f'vs{sd}', th=.5))
        fall = noise(n, 1, 26, 1.25, f'vh{sd}'); m = ss(1.25, 1.33, fall); row = np.floor(Y * 46); u = (X * 12 + .5 * (row % 2)) % 1; v = (Y * 46) % 1; j = np.maximum((np.minimum(u, 1 - u) < .03) * 1., (np.minimum(v, 1 - v) < .1) * 1.); br = lerp(mul(flat('#7a4330', n), 1 + .2 * noise(n, 20, 120, .5, f'vb{sd}')), C('#8f8069'), j * .8)
        im = mul(im, 1 - .4 * clip(blur(m, 5) - m)); im = lerp(im, br, m); save(name, im, 'stone', 3.2, 256, colors=56)
    # Istrian stone: white, grey where the rain does not wash it
    n = 512; X, Y = grid(n); im = flat('#c9c3b3', n); im = mul(im, 1 + .06 * noise(n, 1, 9, 1, 'is1') + .06 * noise(n, 30, 220, .3, 'is2')); im = lerp(im, C('#4d4b45'), ss(.7, 1.9, noise(n, 2, 40, .9, 'is3', ay=.4)) * .6); j = np.maximum((np.abs((Y * 3) % 1 - .5) > .49) * 1., (np.abs((X * 1.5 + .5 * (np.floor(Y * 3) % 2)) % 1 - .5) > .4955) * 1.); save('istria', mul(im, 1 - .5 * j), 'stone', 1.8, 128, colors=32)
    # windows: round panes in lead, once with light behind them and once without; and green shutters
    w, h = 384, 768; X, Y = grid(h, w)
    for name, lit in (('canal_window_lit', 1), ('canal_window', 0)):
        im = lerp(flat('#e9a24a' if lit else '#10141a', h, w), C('#ffd48a' if lit else '#1d2630'), ss(.2, .9, np.exp(-((X - .5) ** 2 / .09 + (Y - .55) ** 2 / .12)))); im = mul(im, 1 + .12 * noise(h, 3, 40, .7, name, w))
        q = w / 6; row = np.floor(Y * h / (q * .87)); cx = ((X * w / q + .5 * (row % 2)) % 1 - .5) * q; cy = ((Y * h / (q * .87)) % 1 - .5) * q * .87; r = np.hypot(cx, cy); im = mul(im, 1 - .62 * (np.abs(r - q * .46) < 3)); im = clip(im + (.10 if lit else .05) * (np.hypot(cx + 8, cy + 9) < 6)[..., None])
        if lit: im = lerp(im, C('#7d3020'), (np.abs(X - .5) > .36 + .05 * np.sin(Y * 9)) * .75)
        im = rect(im, 0, 0, 16, h, '#2f2418'); im = rect(im, w - 16, 0, w, h, '#2f2418'); im = rect(im, w / 2 - 9, 0, w / 2 + 9, h, '#2f2418'); im = rect(im, 0, h * .36, w, h * .36 + 14, '#2f2418'); im = rect(im, 0, 0, w, 14, '#2f2418'); im = rect(im, 0, h - 18, w, h, '#2f2418'); save(name, im, 'glass', 1.1, 64, 128, fit=(1.1, 2.2), tile=False, colors=32)
    w, h = 256, 768; X, Y = grid(h, w); im = flat('#2f4a3a', h, w); im = mul(im, .8 + .4 * ((Y * 44) % 1)); f = (np.abs(X - .5) > .42) | (np.abs(Y - .5) > .475) | (np.abs(Y - .5) < .016); im = lerp(im, C('#35533f'), f * 1.); im = lerp(im, C('#8a8470'), ss(1.0, 1.9, noise(h, 8, 120, .6, 'sh', w)) * .6); save('canal_shutter', im, 'wood', .55, 32, 96, fit=(.55, 2.2), tile=False, colors=24)

def water():
    """a canal on a still night: long low swell, hardly any crests; the light on it comes from shine.ts"""
    n = 512; a = noise(n, 1, 4, 1.0, 'cw1', ax=.6, ay=2.0); b = noise(n, 3, 26, 1.1, 'cw2', ax=.6, ay=2.2); s = .75 * a + .45 * b
    im = lerp(flat('#0c1517', n), C('#1a2a2b'), ss(-1.2, 1.4, s)); im = lerp(im, C('#33474a'), ss(1.0, 2.1, s) * .55); im = lerp(im, C('#070c0e'), ss(.6, 2.0, -s) * .6); save('canal_water', im, 'water', 7, 256, colors=32)

def build(): water(); venice(); stucco(); gilt(); cloths(); ceiling(); floors(); canal(); flats(); scenery(); crowd()
