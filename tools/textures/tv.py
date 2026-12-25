"""Dead Air: signs, front plates and paper of a television station, about 1975 to 1988. All drawn, no photographs."""
from lib import *

def canvas(w, h, col): return flat(col, h, w)
def rect(im, x0, y0, x1, y1, col, a=1.0, r=0): return lerp(im, C(col), mask(im.shape[0], lambda p: p.rrect([(x0, y0), (x1, y1)], r) if r else p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), im.shape[1]) * a)
def ring_(im, x, y, r, w, col, a=1.0): return lerp(im, C(col), clip(mask(im.shape[0], lambda p: p.ell(x, y, r), im.shape[1]) - mask(im.shape[0], lambda p: p.ell(x, y, r - w), im.shape[1])) * a)
def disc(im, x, y, r, col, a=1.0): return lerp(im, C(col), mask(im.shape[0], lambda p: p.ell(x, y, r), im.shape[1]) * a)
def fit_(t, size, w, font='sans'): return min(size, size * w / max(1, fnt(font, 200).getlength(t) * size / 200))
def worn(im, seed, k=.12): h, w = im.shape[:2]; return clip(mul(im, 1 + k * noise(h, 1, 12, 1.1, f'w{seed}', w) + k * .5 * noise(h, 30, 160, .3, f'x{seed}', w)))

SIGNS = ['STUDIO 2', 'REŽIE', 'ARCHIV', 'VYSÍLAČ', 'APARÁTNA', 'STROJOVNA', 'MASKÉRNA', 'SALÓNEK', 'STRÁŽ', 'VRÁTNICE', 'WC', 'RESTAURACE', 'SCHODIŠTĚ', 'VÝTAH', '!STOP|VSTUP ZAKÁZÁN', '!NEKOUŘIT', '*TICHO|VYSÍLÁME', '!POZOR|VYSOKÉ NAPĚTÍ',
         '#T', '#S', '#R', '#P', '!LÁVKA|JEN SE ZÁVĚSEM', 'ŘEDITEL', '=1 SEVER T', '=2 VÝCHOD T', '=3 JIH T', '=4 VESTIBUL S', '=5 JIH S', '=6 ZÁPAD S', 'KABELY', '!KLEC|KLÍČ U SLUŽBY']
def signs():
    cw, ch = 512, 256; im = canvas(cw * 4, ch * 8, '#1b1d1f')
    for i, s in enumerate(SIGNS):
        x, y = (i % 4) * cw, (i // 4) * ch; k = s[0]; t = s[1:] if k in '!*#=' else s; a, _, c = t.partition('|')
        if k == '!': im = rect(im, x, y, x + cw, y + ch, '#e2ddcf'); im = rect(im, x + 14, y + 14, x + cw - 14, y + ch - 14, '#a3231b'); im = rect(im, x + 24, y + 24, x + cw - 24, y + ch - 24, '#e2ddcf'); im = text(im, x + cw / 2, y + ch * (.38 if c else .5), a, fit_(a, 84 if c else 78, cw - 90, 'narrow'), '#a3231b', 'narrow'); im = text(im, x + cw / 2, y + ch * .7, c, fit_(c, 46, cw - 90, 'narrow'), '#22201c', 'narrow') if c else im
        elif k == '*': im = rect(im, x, y, x + cw, y + ch, '#7a1510'); im = text(im, x + cw / 2, y + ch * .34, a, 92, '#ffe9c4', 'sans'); im = text(im, x + cw / 2, y + ch * .72, c, 58, '#ffd9a0', 'sans')
        elif k == '#': im = rect(im, x, y, x + cw, y + ch, '#26425e'); im = disc(im, x + cw / 2, y + ch / 2, 104, '#e8e4d6'); im = text(im, x + cw / 2, y + ch / 2 + 4, a, 150, '#26425e', 'sans')
        elif k == '=': im = rect(im, x, y, x + cw, y + ch, '#d9d4c0'); im = text(im, x + cw / 2, y + ch / 2, a, 66, '#1c1c1c', 'narrow')
        else: im = rect(im, x, y, x + cw, y + ch, '#2b2f33'); im = rect(im, x + 12, y + 12, x + cw - 12, y + ch - 12, '#d6d1bf'); im = rect(im, x + 17, y + 17, x + cw - 17, y + ch - 17, '#2b2f33'); im = text(im, x + cw / 2, y + ch / 2, a, fit_(a, 86, cw - 84), '#e6e1cf', 'sans')
    save('m7_signs', worn(im, 1, .06), 'metal', 1, 768, 768, tile=False, colors=40)

def bay():
    """1.58 x 1.10 m; sockets where kit.ts JACK has them"""
    w, h = 1264, 880; P = lambda x, y: (w / 2 + x * 800, h / 2 - y * 800); im = worn(canvas(w, h, '#8f979a'), 2, .05)
    def group(im, x0, x1, y, col, title): a, b = P(x0, y + .125), P(x1, y - .075); im = rect(im, a[0], a[1], b[0], b[1], col, 1, 10); return text(im, a[0] + 12, a[1] + 17, title, 25, '#efeadb', 'sans', 'lm')
    im = group(im, -.74, .5, .33, '#2d4a63', 'KAMERY   OUT'); im = group(im, -.74, -.1, .01, '#6d2a22', 'ZÁZNAM   IN'); im = group(im, .06, .7, .01, '#2f5a3b', 'ZÁZNAM   OUT'); im = group(im, -.74, .5, -.31, '#4a4438', 'PULTY STRÁŽE   IN'); im = group(im, .52, .74, -.31, '#a3231b', 'VYSÍLAČ')
    def jack(im, x, y, t, sub=''):
        X, Y = P(x, y); im = disc(im, X, Y, 27, '#d8d4c6'); im = disc(im, X, Y, 22, '#1a1b1c'); im = rect(im, X - 62, Y - 72, X + 62, Y - 33, '#ece7d6', 1, 4); im = text(im, X, Y - 52, t, 27, '#15161a', 'sans'); return text(im, X, Y + 42, sub, 19, '#efeadb', 'narrow') if sub else im
    for i in range(6):
        x = -.62 + i * .2; im = jack(im, x, .33, f'KAM {i + 1}', ['T SEVER', 'T VÝCHOD', 'T JIH', 'VESTIBUL', 'S JIH', 'S ZÁPAD'][i]); im = jack(im, x, -.31, f'PULT {i + 1}')
        a, b = P(x, .23), P(x, -.17)
        if i > 2 and i < 5 or i < 3: im = rect(im, a[0] - 2, P(0, .205)[1], a[0] + 2, P(0, .14)[1], '#2a2c2e', .5)
    for i in range(3): im = jack(im, -.62 + i * .2, .01, f'VTR {i + 1}'); im = jack(im, .18 + i * .2, .01, f'VTR {i + 1}')
    im = jack(im, .62, -.31, 'TX', 'ANTÉNA'); im = text(im, P(.62, .47)[0], P(0, .47)[1], 'PROPOJOVACÍ POLE', 23, '#22262a', 'sans')
    a = P(.53, .43); im = rect(im, a[0], a[1], a[0] + 150, a[1] + 190, '#efe6b4'); 
    for i, t in enumerate(['bez šňůry', 'KAM n = PULT', 'páska jede', 'dokola!  K.']): im = text(im, a[0] + 75, a[1] + 34 + i * 42, t, 21, '#28345e', 'serif', rot=2)
    save('m7_bay', im, 'metal', 1.58, 640, 448, tile=False, colors=56)

def vtr():
    w = 1024; im = canvas(w, w, '#3a3f43'); im = worn(im, 3, .05)
    # y from the top of the picture: 0-.2 meters, .2-.84 deck, .84-1 keys
    im = rect(im, 0, 0, w, .2 * w, '#23272a'); 
    for i in range(3): x = 170 + i * 190; im = rect(im, x - 80, 30, x + 80, 128, '#e9e2c6', 1, 6); im = text(im, x, 100, ['VIDEO', 'AUDIO 1', 'AUDIO 2'][i], 20, '#22242a', 'narrow'); im = lerp(im, C('#a3231b'), mask(w, lambda p, x=x: p.poly([(x + 30, 46), (x + 34, 48), (x + 2, 122), (x - 2, 120)]), w)) ; im = rect(im, x + 34, 42, x + 74, 50, '#b8281e')
    for i in range(9): im = disc(im, 100 + i * 60, 168, 13, '#0f1011'); im = disc(im, 100 + i * 60, 166, 9, '#8d9296')
    im = rect(im, 690, 26, 980, 178, '#0f1a14', 1, 8); X, Y = np.meshgrid(np.arange(w), np.arange(w)); g = np.exp(-((Y - 110 + 34 * np.sin((X - 690) / 9.0) * (np.sin((X - 690) / 41.0) > -.2)) / 3.5) ** 2) * ((X > 700) & (X < 970)); im = lerp(im, C('#6bff9a'), clip(g))
    im = rect(im, 22, .215 * w, w - 22, .83 * w, '#aab0b2', 1, 18); im = worn(im, 4, .05)
    for x in (.258, .742): im = disc(im, x * w, .5 * w, 172, '#8b9194'); im = ring_(im, x * w, .5 * w, 172, 4, '#5f6568')
    im = lerp(im, C('#3c2418'), mask(w, lambda p: p.line([(.20 * w, .66 * w), (.36 * w, .77 * w), (.5 * w, .70 * w), (.64 * w, .77 * w), (.80 * w, .66 * w)], 9) if hasattr(p, 'line') else p.poly([(.2 * w, .66 * w), (.36 * w, .77 * w), (.36 * w, .78 * w), (.2 * w, .67 * w)]), w))
    im = text(im, .5 * w, .26 * w, 'TESLON  ZM-28', 34, '#2a2d30', 'sans'); im = text(im, .5 * w, .8 * w, 'NAVÍJENÍ     ◄◄   ►►', 20, '#2a2d30', 'narrow')
    im = rect(im, 0, .84 * w, w, w, '#1d2022')
    for i, (t, c) in enumerate([('◄◄', '#d8d4c6'), ('►►', '#d8d4c6'), ('STOP', '#d8d4c6'), ('PŘEHRÁVÁNÍ', '#5aa36a'), ('ZÁZNAM', '#b8281e')]): x = 200 + i * 164; im = rect(im, x - 66, .875 * w, x + 66, .955 * w, c, 1, 6); im = text(im, x, .915 * w, t, 25 if len(t) < 7 else 20, '#15161a', 'narrow')
    save('m7_vtr', im, 'metal', 1.24, 512, 512, tile=False, colors=56)

def cyc():
    """studio backdrop: blue-grey cloth lit from below, faint folds"""
    n = 512; X, Y = grid(n); im = flat('#5d7488', n) * 1.0; f = noise(n, 2, 14, .9, 'cyc', ay=.12); im = mul(im, .92 + .1 * f + .05 * noise(n, 40, 200, .2, 'cyw')); save('m7_cyc', im, 'fabric', 2.4, 128, colors=24)
def spines():
    w, h = 1024, 128 * 2; im = canvas(w, h, '#1c1d1f'); r = rng('spines'); x = 0; col = ['#d9d3bd', '#c9b98a', '#b7c4bd', '#c98f7a', '#e4dfce', '#9fb0c0']
    n = 32
    for i in range(n):
        a = i * w / n; im = rect(im, a + 1, 2, a + w / n - 2, h, ['#24262a', '#34383d', '#4a2d28', '#2b3b34'][int(r.random() * 4)]); y = 30 + r.random() * 10; im = rect(im, a + 5, y, a + w / n - 6, y + 128, col[int(r.random() * 6)]); im = rect(im, a + 5, y + 20 + r.random() * 60, a + w / n - 6, y + 34 + r.random() * 70, '#33363c', .7); im = disc(im, a + w / n / 2, 214, 8, col[int(r.random() * 6)])
    save('m7_spines', im, 'wood', 1, 512, 128, colors=40, tile=True)
def label():
    w, h = 512, 256; im = canvas(w, h, '#ece6d2'); im = rect(im, 0, 0, w, 54, '#a3231b'); im = text(im, w / 2, 28, 'MORAVSKÁ TELEVIZE', 32, '#f3eddb', 'sans'); im = text(im, 24, 96, 'ZKOUŠKA', 48, '#1d2a55', 'serif', 'lm', rot=1); im = text(im, 24, 150, 'studio 2  -  04:20', 38, '#1d2a55', 'serif', 'lm', rot=1); im = text(im, 24, 204, 'NEVYSÍLAT !', 46, '#a3231b', 'serif', 'lm', rot=1); im = rect(im, 380, 80, 490, 236, '#d6cfb6'); im = text(im, 435, 158, '3\'10"', 40, '#1d2a55', 'serif'); save('m7_label', im, 'wood', .26, 128, 64, tile=False)
def emblem():
    n = 512; im = flat('#5a3d27', n); im = worn(im, 6, .07); im = disc(im, n / 2, n / 2, 236, '#c9a34a'); im = disc(im, n / 2, n / 2, 222, '#26425e')
    im = lerp(im, C('#e8dfc4'), mask(n, lambda p: p.poly([(256, 70), (276, 250), (330, 420), (182, 420), (236, 250)]), n)); im = disc(im, 256, 235, 46, '#e8dfc4')
    for r in (110, 150, 190): im = lerp(im, C('#c9a34a'), clip(mask(n, lambda p, r=r: p.ell(256, 200, r), n) - mask(n, lambda p, r=r: p.ell(256, 200, r - 10), n)) * (np.abs(np.arange(n)[None, :] - 256) > 84) * (np.arange(n)[:, None] < 300))
    im = rect(im, 60, 350, 452, 402, '#a3231b'); im = text(im, 256, 377, 'MORAVSKÁ TELEVIZE', 37, '#f0e6c8', 'narrow'); save('m7_emblem', im, 'wood', .56, 192, 192, tile=False)
def card():
    """test card of the station, shown on every tube without a camera"""
    w, h = 768, 576; im = canvas(w, h, '#7d8286')
    for i in range(0, 17): im = rect(im, i * 48 - 1, 0, i * 48 + 1, h, '#d8dcd8')
    for i in range(0, 13): im = rect(im, 0, i * 48 - 1, w, i * 48 + 1, '#d8dcd8')
    c = mask(h, lambda p: p.ell(w / 2, h / 2, 250), w); inner = canvas(w, h, '#9aa0a0'); bars = ['#e6e6e0', '#d8c83a', '#3ac0c8', '#38b050', '#b040a8', '#b83028', '#2f3fa8', '#101214']
    for i, q in enumerate(bars): inner = rect(inner, 134 + i * 62.5, 150, 134 + (i + 1) * 62.5, 270, q)
    for i in range(6): inner = rect(inner, 134 + i * 83.3, 330, 134 + (i + 1) * 83.3, 400, ['#0c0d0e', '#33373a', '#5e6467', '#8f9596', '#c1c5c2', '#f1f2ec'][i])
    inner = rect(inner, 134, 270, 634, 330, '#101214'); inner = text(inner, w / 2, 300, 'MORAVSKÁ TELEVIZE  2', 34, '#f1f2ec', 'sans'); inner = rect(inner, 254, 60, 514, 128, '#101214'); inner = text(inner, w / 2, 95, 'VĚŽ', 50, '#f1f2ec', 'sans'); inner = rect(inner, w / 2 - 2, 400, w / 2 + 2, 540, '#101214'); im = lerp(im, inner, c); save('m7_card', im, 'glass', .4, 256, 192, tile=False, colors=40)
def poster():
    w, h = 384, 512; im = canvas(w, h, '#d9cfae'); im = lerp(im, C('#b8412c'), mask(h, lambda p: p.ell(192, 210, 120), w)); im = lerp(im, C('#26425e'), mask(h, lambda p: p.poly([(192, 60), (204, 210), (236, 400), (148, 400), (180, 210)]), w)); im = disc(im, 192, 200, 34, '#26425e'); im = text(im, 192, 438, 'DEN TELEVIZE', 44, '#26425e', 'narrow'); im = text(im, 192, 480, '1. KVĚTNA 1988', 30, '#26425e', 'narrow'); save('m7_poster', worn(im, 9, .08), 'wood', .6, 144, 192, tile=False)
def rota():
    """typed sheet on the notice boards: who sits where"""
    w, h = 420, 594; im = canvas(w, h, '#e9e4d3'); im = text(im, w / 2, 40, 'SLUŽBA  9. 3. 1989', 32, '#22242a', 'mono')
    r = rng('rota')
    for i in range(13): im = rect(im, 34, 80 + i * 37, 34 + 90 + r.random() * 60, 90 + i * 37, '#3a3c42', .8); im = rect(im, 210, 80 + i * 37, 210 + 60 + r.random() * 120, 90 + i * 37, '#3a3c42', .6)
    im = ring_(im, 330, 520, 44, 6, '#3a4f9a', .6); save('m7_rota', im, 'wood', .21, 96, 136, tile=False, colors=16)

# ---------------------------------------------------------------- the house itself: a showpiece of 1969
N_ = 512
def joints(im, xs, ys, col='#8f9194', w=5, a=.9):
    h, W_ = im.shape[:2]; m = mask(h, lambda p: [p.line([(x, 0), (x, h)], 1, w) for x in xs] + [p.line([(0, y), (W_, y)], 1, w) for y in ys], W_); return lerp(mul(im, 1 - .35 * blur(m, 5)), C(col), m * a)
def terrazzo():
    """1.2 m: cast floor with marble chips between brass strips"""
    im = mul(flat('#a79d8a', N_), 1 + .05 * noise(N_, 1, 6, 1, 'tz0'))
    for k, j, th, cols in ((30, 1, .34, ('#d8cfba', '#6d4a33', '#c9b28a', '#4a4540')), (54, 2, .3, ('#e3dcc8', '#8d5f3e', '#3b3835', '#b9a98c')), (90, 3, .27, ('#d9d2c0', '#5a4132', '#9c8c74', '#2f2d2b'))):
        f1, f2, ids = cells(N_, k, f'tz{j}'); r = rng(f'tzc{j}'); pick = r.integers(0, len(cols), ids.max() + 1); keep = r.random(ids.max() + 1) < .6; pal = np.stack([C(c) for c in cols]); im = np.where(((f1 < th) & keep[ids])[..., None], pal[pick[ids]], im)
    im = joints(im, [0, N_], [0, N_], '#a98a4c', 6); save('m7_terrazzo', mul(im, 1 + .04 * noise(N_, 40, 200, .2, 'tz9')), 'stone', 1.2, 256)
def veneer():
    """1.2 m: teak panels 0.6 wide, book-matched, thin dark joint"""
    g = noise(N_, 2, 180, .9, 'vn', w=N_ // 2, ay=14); g = np.concatenate([g, g[:, ::-1]], 1); f = noise(N_, 60, 250, .2, 'vf', ay=20); im = lerp(flat('#6b4024', N_), C('#a06a3c'), clip(.5 + g * .24)); im = mul(im, 1 + .05 * f); im = joints(im, [0, N_ // 2, N_], [], '#2c1a10', 3, .85); save('m7_veneer', im, 'wood', 1.2, 256)
def slats():
    """0.6 m: upright wooden laths before black felt"""
    x = (np.arange(N_) + .5) / N_ * 10; u = x % 1; g = noise(N_, 2, 160, .8, 'sl', ay=16); im = lerp(flat('#5d3820', N_), C('#93613a'), clip(.5 + g * .22)); r = rng('slt').random(10); im = mul(im, (.88 + .24 * r[(x // 1).astype(int)])[None, :].repeat(N_, 0)); sh = np.where(u < .7, .82 + .3 * np.sin(np.clip(u / .7, 0, 1) * np.pi), .1)[None, :].repeat(N_, 0); save('m7_slats', mul(im, sh), 'wood', .6, 128)
def acoustic():
    """0.6 m: white perforated panel with a bevelled joint"""
    im = mul(flat('#d3cfc3', N_), 1 + .03 * noise(N_, 1, 8, 1, 'ac')); X, Y = grid(N_); k = 18; d = np.hypot((X * k) % 1 - .5, (Y * k) % 1 - .5); edge = (np.minimum(X, 1 - X) > .06) & (np.minimum(Y, 1 - Y) > .06); im = mul(im, np.where((d < .24) & edge, .3, 1)); im = joints(im, [0, N_], [0, N_], '#7f7b70', 7); save('m7_acoustic', im, 'fabric', .6, 128)
def rounds():
    """0.9 m: wall panel of moulded plastic, rings in orange and brown"""
    X, Y = grid(N_); im = flat('#c65f22', N_)
    for ox, oy, a in ((.25, .25, 0), (.75, .75, 0), (.75, .25, 1), (.25, .75, 1)):
        d = np.hypot(X - ox, Y - oy) / .25
        for r0, r1, c in ((0, .28, '#e7a548'), (.28, .52, '#7a3517'), (.52, .74, '#d9782c'), (.74, .93, '#5b2a14')) if a == 0 else ((0, .3, '#5b2a14'), (.3, .55, '#e0933a'), (.55, .78, '#8c3f1a'), (.78, .93, '#e7a548')): im = lerp(im, C(c), ((d >= r0) & (d < r1)).astype(float))
        h = np.where(d < .93, np.sin(np.clip(d, 0, 1) * 13) * 1.6, 0); im = mul(im, relief(blur(h, 2), .16))
    save('m7_rounds', worn(im, 'rd', .04), 'wood', .9, 192)
def enamel():
    """1.2 m: enamelled steel panels of the transmitter hall, aluminium cover strips"""
    im = mul(flat('#9fb0a6', N_), 1 + .035 * noise(N_, 1, 5, 1.2, 'en') + .015 * noise(N_, 30, 200, .2, 'en2')); im = joints(im, [0, N_], [0, N_], '#b9bdbb', 12)
    for x in (0, N_):
        for y in (64, 192, 320, 448): im = disc(im, x + (4 if x == 0 else -4), y, 4, '#6e7371')
    save('m7_enamel', im, 'metal', 1.2, 192)
def laminate():
    """1.2 m: cream laminate panels between aluminium strips, for the technical corridors"""
    im = mul(flat('#c9bfa2', N_), 1 + .03 * noise(N_, 1, 6, 1.1, 'lm') + .02 * noise(N_, 60, 240, .1, 'lm2')); im = joints(im, [0, N_], [], '#a9acab', 11); im = lerp(im, C('#7d6f55'), .16 * ss(.9, 2.4, noise(N_, 2, 40, .9, 'lm3'))); save('m7_laminate', im, 'wood', 1.2, 192)
def louvre():
    """0.6 m: aluminium strip ceiling"""
    y = (np.arange(N_) + .5) / N_ * 6; u = y % 1; s = np.where(u < .86, .9 + .14 * np.cos((u - .43) * 3), .16)[:, None].repeat(N_, 1); im = mul(flat('#b4b6b3', N_), s * (1 + .03 * noise(N_, 2, 200, .4, 'lv', ax=30))); save('m7_louvre', im, 'metal', .6, 128)
def carpet():
    """1 m: restaurant carpet, woven, brown with ochre and orange"""
    X, Y = grid(N_); im = flat('#4a2716', N_)
    for ox, oy in ((0, 0), (1, 0), (0, 1), (1, 1), (.5, .5)):
        d = np.hypot(X - ox, Y - oy); im = lerp(im, C('#b0602a'), ((d < .3) & (d > .22)).astype(float)); im = lerp(im, C('#8a6a2c'), (d < .12).astype(float))
    im = mul(im, 1 + .16 * noise(N_, 60, 256, 0, 'cp') + .06 * noise(N_, 1, 8, 1, 'cp2')); save('m7_carpet', im, 'carpet', 1.0, 192)
def leatherette():
    """0.5 m: orange leatherette of the benches, ribbed"""
    x = (np.arange(N_) + .5) / N_ * 6; sh = (.72 + .36 * np.abs(np.sin(x * np.pi)))[None, :].repeat(N_, 0); im = mul(flat('#b04a1a', N_), sh * (1 + .05 * noise(N_, 8, 200, .4, 'lt'))); save('m7_leatherette', im, 'fabric', .5, 96)

def hammer():
    """0.8 m: hammered enamel of studio equipment, light grey green, clean with worn edges only where hands go"""
    f1, f2, _ = cells(N_, 34, 'hm'); im = mul(flat('#a3aaa0', N_), relief(blur(f1, 1.2) * 5, .1) * (1 + .03 * noise(N_, 1, 5, 1.2, 'hm2'))); save('m7_hammer', im, 'metal', .8, 128)
def alu():
    """0.6 m: brushed aluminium"""
    im = mul(flat('#a9acab', N_), 1 + .05 * noise(N_, 2, 250, .15, 'al', ax=40) + .03 * noise(N_, 1, 6, 1.1, 'al2')); save('m7_alu', im, 'metal', .6, 96)
def door_():
    """leaves 0.97 x 2.09: teak with a kick plate for the studio floor, sage enamel for the technical floor"""
    w, h = 388, 836; g = noise(h, 2, 220, .85, 'dr', w, ay=16); im = lerp(flat('#5f3820', h, w), C('#99653a'), clip(.5 + g * .24)); e = mask(h, lambda q: q.rect([(0, 0), (w, h)]) or q.rect([(7, 7), (w - 7, h - 7)], 0), w); im = lerp(im, C('#3a2113'), .7 * e)
    k = flat('#a9acab', h, w) * (1 + .05 * noise(h, 2, 200, .2, 'dk', w, ax=30))[..., None]; pl = mask(h, lambda q: q.rect([(14, h - 118), (w - 14, h - 14)]), w); im = lerp(mul(im, 1 - .3 * blur(pl, 4) * (1 - pl)), k, pl); im = lerp(im, C('#8d9190'), .5 * mask(h, lambda q: [q.ell(x, y, 3) for x in (28, w // 2, w - 28) for y in (h - 104, h - 28)], w)); im = mul(im, 1 - .16 * ss(.8, 2.2, noise(h, 2, 30, 1, 'dw', w)) * ss(h * .5, h, np.arange(h))[:, None]); save('m7_door', im, 'wood', .97, 128, 256, tile=False)
    im = mul(flat('#7f9488', h, w), 1 + .03 * noise(h, 1, 6, 1.1, 'dt', w) + .015 * noise(h, 40, 200, .1, 'dt2', w)); fr = mask(h, lambda q: q.rrect([(34, 40), (w - 34, 380)], 10), w) - mask(h, lambda q: q.rrect([(38, 44), (w - 38, 376)], 8), w); fr2 = mask(h, lambda q: q.rrect([(34, 430), (w - 34, h - 60)], 10), w) - mask(h, lambda q: q.rrect([(38, 434), (w - 38, h - 64)], 8), w); im = mul(im, 1 - .35 * clip(fr + fr2)); im = lerp(im, k, mask(h, lambda q: q.rect([(0, h - 40), (w, h)]), w)); im = mul(im, 1 - .22 * ss(.9, 2.3, noise(h, 2, 30, 1, 'dv', w)) * ss(h * .45, h, np.arange(h))[:, None]); save('m7_door_t', im, 'metal', .97, 128, 256, tile=False)
def floorgrid():
    # look-through panel of a raised floor: flat bars on edge every ten centimetres, two rods across
    n = 256; X, Y = grid(n); k = 9; u, v = (X * k) % 1, (Y * 3) % 1; bar = np.abs(u - .5); rod = np.abs(v - .5); im = mul(flat('#a4a9a8', n), 1 + .06 * noise(n, 2, 160, .3, 'fg', ay=20)); im = mul(im, .55 + .6 * ss(.05, -.04, u - .5)); im = lerp(im, C('#6b5a48'), .3 * ss(1.0, 2.2, noise(n, 3, 50, .9, 'fg2')))
    save('m7_floorgrid', im, 'metal', .9, 256, colors=20, alpha=np.maximum(ss(.075, .055, bar), ss(.03, .02, rod)), alevels=2)

def build():
    for f in (signs, bay, vtr, cyc, spines, label, emblem, card, poster, rota, terrazzo, veneer, slats, acoustic, rounds, enamel, laminate, louvre, carpet, leatherette, hammer, alu, door_, floorgrid): f()
