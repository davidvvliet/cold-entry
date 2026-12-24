"""Plain prop materials and small fitted images asked for by the props work."""
from lib import *
W = 512
def plain(name, src, tint, lum, surf, m, sat=.1, con=.018, tk=.9, g=.15, wear=0, px=64, light=.9, colors=32, **k):
    im = grade(photo(src, W, light=light, ao=1.2, flatten=.8, **k), lum, sat, tint, tk, con=con)
    if wear: im = lerp(im, C('#8a857a'), scratches(W, 40, name, length=.15, width=1.6) * wear)
    save(name, grime(im, g * .5, name, hi=30), surf, m, px, colors=colors, sharp=.25)
def plains():
    X, Y = grid(W)
    plain('plastic_white', 'plastered_wall', '#b9b9b2', .50, 'metal', .4, con=.012); plain('plastic_cream', 'plastered_wall', '#b8a67c', .45, 'metal', .4, con=.014, g=.25)
    plain('plastic_black', 'Leather030', '#26272a', .10, 'metal', .4, con=.012, wear=.10); plain('enamel_white', 'Paper003', '#bcbeb8', .53, 'tile', .6, con=.014, g=.18)
    plain('leather_black', 'fabric_leather_01', '#26241f', .10, 'fabric', .4, con=.022, wear=.10, crop=(.35, .1, .5)); plain('leather_brown', 'brown_leather', '#5a3a22', .19, 'fabric', .4, con=.025, wear=.10)
    plain('cardboard', 'Paper005', '#94754c', .36, 'fabric', .6, con=.02); plain('terracotta', 'plastered_wall', '#8f5238', .32, 'stone', .5, con=.03, g=.3)
    # chrome: horizontal bands of reflected room, soft
    b = noise(W, 1, 12, 1.1, 'chr', ax=.05, ay=1) if 0 else np.repeat(noise(W, 1, 14, 1.0, 'chr')[:, :1], W, 1); im = lerp(C('#4c5358'), C('#ccd1d2'), ss(-2.6, 2.6, b)); im = mul(im, 1 + .03 * noise(W, 2, 60, .6, 'chr2', ay=.2)); save('chrome', grade(blur(im, 1, 9), .56, .7), 'metal', .4, 64, colors=32)
    # 1970s upholstery: coarse two-tone basket weave
    n = 16; k = ((X * n).astype(int) + (Y * n).astype(int)) % 2; u = np.where(k, (X * n * 4) % 1, (Y * n * 4) % 1); r = rng('up').random((n, n))[(Y * n).astype(int), (X * n).astype(int)]; im = lerp(C('#6d3f22'), C('#a5622c'), k * .75 + .25 * r); im = mul(im, .62 + .55 * np.sin(u * 3.1416)); im = mul(im, 1 + .10 * noise(W, 10, 150, .3, 'up')); save('upholstery', grime(grade(im, .27, .8), .35, 'up'), 'fabric', .25, 64)
    im = lerp(C('#07090d'), C('#26313f'), ss(-1.2, 2.4, noise(W, 1, 5, 1.4, 'gd') + .4 * np.sin((X + Y) * 6.2832))); save('glass_dark', speck(im, .03, 'gd'), 'glass', 1, 64, colors=24, cool=.05)
    im = lerp(C('#0c1a10'), C('#33502c'), clip(.42 + .12 * noise(W, 1, 6, 1.3, 'bg') + .36 * np.cos((X - .28) * 6.2832))); im = im + (np.exp(-((X - .28) / .03) ** 2) * .22)[..., None] * C('#b8d0b0'); save('bottle_glass', im, 'glass', .25, 64, colors=24)
    for name, t, l in (('car_paint_silver', '#8c9092', .44), ('car_paint_blue', '#2e4056', .20)):
        im = flat(t, W); im = mul(im, 1 + .05 * noise(W, 1, 5, 1.3, name) + .035 * noise(W, 60, 220, 0, name + 'f')); im = lerp(im, im * C('#6a6252') * 1.3, ss(-.5, 3, noise(W, 2, 20, 1.1, name + 'd')) * .22); save(name, grade(im, l, .9), 'metal', 1, 64, colors=32)
def fitted():
    r = rng('np'); H, w = 640, 448; X, Y = grid(H, w); im = flat('#a8a08a', H, w); im = mul(im, 1 + .04 * noise(H, 2, 80, .6, 'np', w)); cols = [(24 + i * 102, 24 + i * 102 + 92) for i in range(4)]
    def ink(p):
        p.text(w / 2, 40, 'DER ABENDBOTE', 46, 1, 'serif'); p.line([(20, 72), (w - 20, 72)], 1, 2.5); p.text(w / 2, 108, 'STURM LEGT', 46, 1, 'narrow'); p.text(w / 2, 152, 'STADT LAHM', 46, 1, 'narrow')
        for i, (a, b) in enumerate(cols):
            for y in range(186, 620, 9):
                if i in (1, 2) and y < 356: continue
                p.line([(a, y), (a + (b - a) * (1 if r.random() < .85 else .55), y)], .62, 3.6)
    im = lerp(im, C('#24221f'), mask(H, ink, w) * .85); ph = (Y > 186 / H) & (Y < 346 / H) & (X > 126 / w) & (X < 320 / w); sc = .42 + .2 * noise(H, 2, 30, 1.2, 'nph', w) - .3 * (Y > .46) * (noise(H, 2, 14, .8, 'nq', w) > .2); im = np.where(ph[..., None], C('#a8a08a') * clip(sc + .1)[..., None] * 1.2, im)
    fold = np.exp(-((Y - .5) / .006) ** 2) * .3 + np.exp(-((X - .5) / .006) ** 2) * .1; im = mul(im, 1 - fold); save('newspaper', im, 'fabric', .3, 128, 192 if 0 else 128, fit=(.3, .42), tile=False, colors=32)
    X, Y = grid(W); mid = .5 + .05 * np.sin(Y * 3.0 + .4); hw = .17 * np.sin(np.clip(Y, 0, 1) ** .8 * 3.1416) ** .75; d = (X - mid) / np.maximum(hw, .004); vein = np.abs(((np.abs(d) * .55 + Y * 9) % 1) - .5) < .07; im = lerp(C('#2f4a28'), C('#5c7440'), ss(-1, 1, d)); im = mul(im, 1 + .14 * vein + .06 * noise(W, 3, 60, .8, 'lf')); im = lerp(im, C('#8a9460'), np.exp(-((X - mid) / .008) ** 2) * .8); im = lerp(im, C('#6a5a34'), ss(.7, 1.0, np.abs(d) + .3 * ss(.75, 1, Y) * 0 + .12 * noise(W, 3, 40, .8, 'lfe')) * .5); save('leaf', im, 'grass', .12, 64, 128, alpha=(np.abs(d) < 1) * 1., alevels=2, fit=(.12, .4), tile=False, colors=24)
    def crt(im, name, tint=None): im = mul(im, .82 + .18 * np.cos(Y * 6.2832 * 64)); im = mul(im, 1 - .45 * ss(.38, .75, np.hypot(X - .5, Y - .5))); save(name, im, 'glass', .3, 128, fit=(.3, .24), tile=False, cool=0, colors=40, sharp=.4)
    ls = ['LEITSTELLE   21:19', '------------------', 'POSTEN 1  LOBBY  OK', 'POSTEN 2  GARAGE OK', 'POSTEN 3  ETAGE  --', 'TUER 14   OFFEN', '', '> RUF POSTEN 3', '> _']; tx = mask(W, lambda p: [p.text(34, 58 + i * 48, t, 38, 1, 'mono', 'lm') for i, t in enumerate(ls)]); g = clip(tx + blur(tx, 6) * 1.0); crt(flat('#08100b', W) + g[..., None] * C('#4fe07a') * .9, 'crt_text')
    # CCTV views: one-point perspective drawn as depth-shaded planes
    vx, vy = .5, .42; dx, dy = X - vx, Y - vy
    def room(wl, hh_up, hh_dn): # returns depth and which plane is hit first
        t = np.stack([wl / np.maximum(np.abs(dx), 1e-4), hh_up / np.maximum(-dy, 1e-4), hh_dn / np.maximum(dy, 1e-4)]); return t.min(0), t.argmin(0)
    def view(name, v, seed, label):
        n = noise(W, 60, 250, 0, seed); v = clip(v + .035 * n + .03 * np.sin(Y * 40)); v = blur(clip(v * 1.7) ** .85, 1.4, .6); im = v[..., None] * C('#9fb2c0'); m = mask(W, lambda p: (p.text(26, 480, label, 34, 1, 'mono', 'lm'), p.text(486, 34, '21:19:07', 34, 1, 'mono', 'rm'))); crt(lerp(im, C('#d6dee2'), m), name)
    z, pl = room(.30, .26, .36); f = np.exp(-z * .13); v = np.choose(pl, [.42, .34, .30]) * f; door = (pl == 0) & ((z * .55) % 1 < .36) & (dy * z > -.12); v = np.where(door, v * .5, v); lamp = (pl == 1) & (np.abs(dx * z) < .07) & ((z * .5) % 1 < .5); v = np.where(lamp, .95 * f + .1, v); v = v + (pl == 2) * .16 * np.exp(-((dx * z) / .16) ** 2) * f; v = np.where(z > 14, .10, v); view('crt_cam_a', v, 'ca', 'CAM 3 ETAGE')
    z, pl = room(.95, .20, .30); f = np.exp(-z * .16); v = np.choose(pl, [.34, .22, .30]) * f; v = np.where((pl == 2) & (np.abs(((dx * z * 2.6) % 1) - .5) > .465) & (np.abs(dx * z) > .2), .6 * f, v); col = mask(W, lambda p: [p.rect([(256 + s * a - k, 512 * vy - h1), (256 + s * a + k, 512 * vy + h2)], b) for s in (-1, 1) for a, k, h1, h2, b in ((52, 6, 26, 40, .35), (92, 11, 46, 70, .5), (170, 22, 88, 132, .75))]); v = np.where(col > .05, col * .5, v)
    car = lambda cx, cy, s: mask(W, lambda p: [p.rrect([(cx - 60 * s, cy - 16 * s), (cx + 60 * s, cy + 14 * s)], 6), p.poly([(cx - 36 * s, cy - 16 * s), (cx - 24 * s, cy - 36 * s), (cx + 28 * s, cy - 36 * s), (cx + 42 * s, cy - 16 * s)]), ]); wh = lambda cx, cy, s: mask(W, lambda p: [p.ell(cx + q * s, cy + 13 * s, 11 * s) for q in (-36, 36)])
    for cx, cy, s, b in ((120, 320, 1.0, .30), (408, 340, 1.25, .46)): v = np.where(wh(cx, cy, s) > .5, .04, lerp(v, b * (1.1 - .5 * ss(cy / 512 - .06, cy / 512 + .05, Y)), car(cx, cy, s)))
    v = v + .5 * np.exp(-((dx / .30) ** 2 + ((Y - .27) / .012) ** 2)); view('crt_cam_b', v, 'cb', 'CAM 1 GARAGE')
    z, pl = room(.62, .42, .36); f = np.exp(-z * .20); v = np.choose(pl, [.40, .26, .36]) * f; chk = (((dx * z * 5).astype(int) + (z * 3).astype(int)) % 2 == 0) & (pl == 2); v = np.where(chk, v * .72, v); back = z > 4.2; v = np.where(back, .16, v); v = np.where(back & (np.abs(((X * 26) % 1) - .5) < .40) & (Y > vy - .06), .52, v); desk = mask(W, lambda p: [p.poly([(300, 290), (470, 316), (470, 400), (300, 350)]), p.poly([(300, 290), (330, 276), (490, 300), (470, 316)], .7)]); v = lerp(v, .18 + .22 * (desk < .8), ss(.1, .4, desk)); pl_ = mask(W, lambda p: [p.ell(96 + q, 300 - abs(q) * .4, 9, 34) for q in range(-36, 40, 12)] + [p.rect([(80, 320), (112, 372)])]); v = lerp(v, .10, pl_); view('crt_cam_c', v, 'cc', 'CAM 2 LOBBY')
def lamps():
    """things that can be shot out or switched off"""
    X, Y = grid(W); e = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); pr = .5 + .5 * np.cos(X * 6.2832 * 32) * np.cos(Y * 6.2832 * 32); tube = np.exp(-((X - .3) / .07) ** 2) + np.exp(-((X - .7) / .07) ** 2); fly = mask(W, lambda p: [p.ell(a * W, 440 + 50 * b, 3) for a, b in rng('fly').random((16, 2))])
    for name, on in (('lamp_panel_on', 1), ('lamp_panel_off', 0)):
        im = lerp(C('#c9d2c8'), C('#fbfdf4'), clip(tube * .9)) if on else lerp(C('#63665f'), C('#7d8077'), clip(tube * .5)); im = mul(im, .90 + .12 * pr); im = mul(im, 1 - .5 * fly); im = lerp(im, im * C('#8a7c5a'), ss(.10, .03, e) * .5); im = np.where((e < .03)[..., None], C('#8a8b84') * (1.0 - .3 * (e > .024))[..., None], im); save(name, im, 'glass', .6, 128, fit=(.6, .6), tile=False, cool=.04)
    im = grade(photo('plastered_wall', W), .46, .3, '#b8ae90', .8, con=.012); sw = blur(mask(W, lambda p: p.rrect([(150, 120), (362, 392)], 10)), 2); im = mul(im, relief(blur(mask(W, lambda p: p.rrect([(14, 14), (498, 498)], 20)), 3) * 9, .4)); im = mul(im, relief(sw * 12, .4)); im = mul(im, 1 + .16 * sw * np.where(Y > .5, 1, -1.4)); im = lerp(im, C('#5a4c38'), np.exp(-(((X - .5) / .3) ** 2 + ((Y - .55) / .3) ** 2)) * .22 * ss(-1, 1, noise(W, 3, 40, .8, 'lsw'))); im = mul(im, .45 + .55 * ss(0, .02, e)); save('light_switch', im, 'metal', .08, 64, fit=(.08, .08), tile=False, colors=32)
def build(): plains(); fitted(); lamps()
