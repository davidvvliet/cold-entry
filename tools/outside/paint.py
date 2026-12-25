"""KTX=/path/to/ktx python3 tools/outside/paint.py [marks ru de en es rail]   Pictures for the outside of buildings, all drawn in code (src/world/outside, docs/BUILDINGS.md):
wall_marks: water, rust, lime, moss, mud, soot, cracks. wall_signs_ru/de/en/es: painted names, slogans, plates and stencilled figures. Classic 256 px in public/tex, realistic 1024 px in public/hd/tex.
The fields are named in src/world/outside/fields.ts."""
import sys; sys.dont_write_bytecode = True
import os, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); WORK = os.environ.get('HD_WORK', '/tmp'); KTX = os.environ.get('KTX', 'ktx'); F = np.float32; N = 1024
sat = lambda x: np.clip(x, 0, 1); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(sat((x - a) / (b - a)))
def noise(h, w, scale, seed, slope=1.6, ay=1.0, wrap=True):
    r = np.random.default_rng(seed); fy, fx = np.fft.fftfreq(h)[:, None] * h * ay, np.fft.rfftfreq(w)[None] * w; f = np.hypot(fx, fy); f[0, 0] = 1; k = np.exp(-(f * scale) ** 2 * .5) if slope == 0 else 1 / (1 + (f * scale) ** 2) ** slope
    a = np.fft.irfft2(np.fft.rfft2(r.normal(0, 1, (h, w))) * k, (h, w)); return ((a - a.mean()) / a.std()).astype(F)
def save(name, O):
    a = (sat(O) * 255 + .5).astype(np.uint8); im = Image.fromarray(a); s = 4; b = O.reshape(N // s, s, N // s, s, 4); al = b[..., 3:].mean((1, 3)); rgb = (b[..., :3] * b[..., 3:]).mean((1, 3)) / np.maximum(al, 1e-3); rgb = np.where(al > .004, rgb, b[..., :3].mean((1, 3)))
    q = np.dstack([np.round(sat(rgb) * 31) / 31, np.round(sat(al) * 15) / 15]); Image.fromarray((q * 255 + .5).astype(np.uint8)).save(f'{ROOT}/public/tex/{name}.png', optimize=True)
    p = f'{WORK}/{name}.png'; im.transpose(Image.FLIP_TOP_BOTTOM).save(p); out = f'{ROOT}/public/hd/tex/{name}.ktx2'
    r = subprocess.run([KTX, 'create', '--format', 'R8G8B8A8_SRGB', '--assign-tf', 'srgb', '--assign-primaries', 'bt709', '--generate-mipmap', '--threads', '3', '--encode', 'uastc', '--uastc-quality', '1', '--uastc-rdo', '--uastc-rdo-l', '3.0', '--uastc-rdo-d', '16384', '--zstd', '19', p, out], capture_output=True, text=True)
    print(name, r.stderr[-300:] if r.returncode else f'{os.path.getsize(out) / 1e6:.2f} MB'); bg = Image.new('RGB', im.size, (128, 124, 116)); bg.paste(im, (0, 0), im); bg.save(p.replace('.png', '_look.png'))

def marks():
    O = np.zeros((N, N, 4), F); rng = np.random.default_rng(5)
    def put(x, y, w, h, c0, a, c1=None, k=None):
        c = np.broadcast_to(np.array(c0, F), (h, w, 3)).copy()
        if c1 is not None: c = c * (1 - k[..., None]) + np.array(c1, F) * k[..., None]
        O[y:y + h, x:x + w, :3] = c; O[y:y + h, x:x + w, 3] = sat(a)
    def runs(w, h, n, seed, wide=(.01, .05), long=(.3, .95), side=.08):
        r = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w].astype(F); y /= h; x /= w; a = np.zeros((h, w), F); wob = noise(h, w, .06, seed + 1, 1.4, .3) * .006
        for _ in range(n):
            cx, l, s, k = r.uniform(side, 1 - side), r.uniform(*long), r.uniform(*wide) * 256 / w, r.uniform(.2, .8); a = np.maximum(a, k * np.exp(-((x - cx - wob) / (s * (1.1 - .55 * y / l))) ** 2) * step(l, l * .25, y))
        return a * (.78 + .22 * noise(h, w, .004, seed + 2, 1.0, .25)) * step(0, .012, y) * step(0, .04, x) * step(1, .96, x)
    # rain water carrying soot down from a sill or a coping: a broad veil with fingers
    w, h = 384, 512; y = (np.mgrid[0:h, 0:w][0] / h).astype(F); x = (np.mgrid[0:h, 0:w][1] / w).astype(F); veil = step(.75, .02, y + .10 * noise(h, w, .09, 3, 1.4, .25)) * step(0, .10, x) * step(1, .90, x) * .34; put(0, 0, w, h, (.075, .075, .062), sat(veil * (.8 + .25 * noise(h, w, .03, 4, 1.2, .2)) + .72 * runs(w, h, 26, 7)), (.10, .115, .07), step(.2, 1.4, noise(h, w, .1, 8)))
    # rust from an iron part above
    w, h = 256, 512; put(384, 0, w, h, (.24, .105, .042), .92 * runs(w, h, 9, 17, (.012, .05), (.35, .95), .3), (.36, .19, .08), step(-.5, 1.3, noise(h, w, .03, 19)))
    # lime washed out of joints
    w, h = 192, 512; put(640, 0, w, h, (.62, .61, .56), .62 * runs(w, h, 8, 27, (.01, .035), (.2, .8), .2))
    # a crack that comes down in steps, with a repair that did not hold
    im = Image.new('L', (192 * 4, 512 * 4)); d = ImageDraw.Draw(im); im2 = Image.new('L', im.size); d2 = ImageDraw.Draw(im2)
    def crack(px, py, t, l, wd):
        P = [(px, py)]
        while l > 0 and 10 < px < 758: s = rng.uniform(10, 34); px += np.sin(t) * s; py += np.cos(t) * s; t = t * .78 + rng.normal(0, .55); P.append((px, py)); l -= s; (rng.random() < .07 and wd > 5) and crack(px, py, t + rng.choice([-1, 1]) * rng.uniform(.6, 1.1), l * rng.uniform(.15, .4), wd * .55)
        for i in range(len(P) - 1): k = 1 - i / len(P); d.line([P[i], P[i + 1]], fill=235, width=max(3, int(wd * (.35 + k)))); d2.line([P[i], P[i + 1]], fill=120, width=int(wd * 4))
    crack(390, 0, .05, 1950, 9); a = np.asarray(im.resize((192, 512), Image.BOX), F) / 255; s2 = np.asarray(im2.resize((192, 512), Image.BOX).filter(__import__('PIL.ImageFilter').ImageFilter.GaussianBlur(4)), F) / 255; put(832, 0, 192, 512, (.035, .033, .03), sat(a * .95 + s2 * .45), (.10, .092, .075), step(.5, .05, a))
    # mud and rain thrown up from the ground, along x
    w, h = 1024, 192; y = 1 - (np.mgrid[0:h, 0:w][0] + .5) / h; n1 = noise(1024, w, .10, 31, 1.5)[:h]; n2 = noise(1024, w, .012, 32, 1.0)[:h]; top = noise(1024, w, .05, 33, 1.4)[0][None]; a = np.exp(-(y / (.30 + .07 * top)) ** 1.35) * sat(.78 + .16 * n1 + .16 * n2); spots = step(1.7, 2.6, noise(1024, w, .0035, 34, .9)[:h]) * step(1.0, .2, y) * .5; put(0, 512, w, h, (.105, .088, .062), np.maximum(a * .9, spots) * step(1, .82, y), (.075, .085, .045), step(.1, 1.5, n1))
    # moss and algae sitting on a ledge, along x
    h = 128; y = 1 - (np.mgrid[0:h, 0:w][0] + .5) / h; n1 = noise(1024, w, .035, 41, 1.3)[:h]; n2 = noise(1024, w, .006, 42, 1.0)[:h]; c = noise(1024, w, .07, 43, 1.2)[0][None]; a = step(.05, .55, .52 + .30 * n1 + .22 * n2 + .32 * c - y * .95) * step(1, .85, y); put(0, 704, w, h, (.055, .070, .028), a * .9, (.13, .145, .055), step(-.3, 1.6, n2 + .5 * n1))
    # soot, a damp field rising from the ground, a smear of new mortar, chips
    y, x = np.mgrid[0:192, 0:192].astype(F) / 192; r = np.hypot(x - .5, y - .5) * 2; put(0, 832, 192, 192, (.022, .02, .018), step(1, .15, r + .16 * noise(192, 192, .1, 51)) * .8)
    w, h = 384, 192; y, x = np.mgrid[0:h, 0:w].astype(F); y = 1 - y / h; x = x / w; e = step(0, .22, np.minimum(x, 1 - x)) * .8 + .13 * noise(h, w, .06, 52); k = step(.03, -.05, y - e * .85); rim = np.exp(-((y - e * .85) / .035) ** 2); put(192, 832, w, h, (.09, .085, .07), sat(k * .42 + rim * .35) * step(0, .04, x) * step(1, .96, x), (.55, .54, .50), sat(rim * .55))
    w, h = 224, 192; y, x = np.mgrid[0:h, 0:w].astype(F); d3 = np.maximum(abs(x / w - .5) * 2, abs(y / h - .5) * 2) + .09 * noise(h, w, .09, 53) + .03 * noise(h, w, .012, 54); put(576, 832, w, h, (.40, .385, .35), step(.86, .80, d3) * .93, (.29, .28, .255), step(-.8, 1.6, noise(h, w, .03, 55, 1.2) + .6 * np.sin((x * .4 + y) * .22)))
    w, h = 224, 192; d3 = np.full((h, w), 9, F)
    for _ in range(10): cx, cy, r0 = rng.uniform(.15, .85), rng.uniform(.15, .85), rng.uniform(.03, .13); d3 = np.minimum(d3, np.hypot(x / w - cx, (y / h - cy) * .85) / r0)
    d3 = d3 + .30 * noise(h, w, .06, 56); put(800, 832, w, h, (.05, .045, .04), sat(step(1.12, 1.0, d3) * .85), (.27, .19, .135), step(1.0, .93, d3)); save('wall_marks', O)

SUP = '/System/Library/Fonts/Supplemental/'
def font(cyr, size): return ImageFont.truetype(SUP + ('Arial Narrow Bold.ttf' if cyr else 'DIN Condensed Bold.ttf'), size)
T = {
 'ru': dict(slogan='БДИТЕЛЬНОСТЬ - НАШЕ ОРУЖИЕ', a='ЭЛЕКТРОСТАНЦИЯ', b='УЗЕЛ СВЯЗИ', hv=('ВЫСОКОЕ НАПРЯЖЕНИЕ', 'ОПАСНО ДЛЯ ЖИЗНИ'), smoke=('ОГНЕОПАСНО', 'НЕ КУРИТЬ'), post='ПОСТ 1', house='КАЗАРМА', fire='ПОЖАРНЫЙ ЩИТ', pipe=('ПГ', '2,5', '1,2'), ghost=('ШАХТА № 7', 'УТРЕННЯЯ ЗВЕЗДА')),
 'de': dict(slogan='ZUFAHRT TAG UND NACHT FREIHALTEN', a='KESSELHAUS', b='WIRTSCHAFTSHOF', hv=('HOCHSPANNUNG', 'LEBENSGEFAHR'), smoke=('FEUERGEFAHR', 'RAUCHEN VERBOTEN'), post='TOR 1', house='REMISE', fire='FEUERLÖSCHER', pipe=('H', '2,5', '1,2'), ghost=('KOHLEN - HOLZ', 'HARTWIG & SÖHNE')),
 'en': dict(slogan='NO PARKING IN FRONT OF THIS GATE', a='TRADESMEN', b='GOODS ENTRANCE', hv=('DANGER', 'HIGH VOLTAGE'), smoke=('PETROLEUM SPIRIT', 'NO SMOKING'), post='No 1', house='ALDER MEWS W', fire='FIRE POINT', pipe=('H', '4', '6'), ghost=('HOLLIS & SONS', 'COAL MERCHANTS')),
 'es': dict(slogan='SOLO PERSONAL AUTORIZADO', a='SALA DE TURBINAS', b='COMPUERTAS', hv=('ALTA TENSIÓN', 'PELIGRO DE MUERTE'), smoke=('MATERIAL INFLAMABLE', 'PROHIBIDO FUMAR'), post='PUERTA 1', house='CASA DE COMPUERTAS', fire='EXTINTOR', pipe=('H', '4', '6'), ghost=('HALDER Y CÍA', 'AGUA HONDA 1941')),
}
def signs(l):
    t, cyr = T[l], l == 'ru'; S = 2; rgb = Image.new('RGB', (N * S, N * S), (225, 220, 205)); al = Image.new('L', rgb.size, 0); dc, da = ImageDraw.Draw(rgb), ImageDraw.Draw(al)
    def words(s, box, ink, stencil=False, plate=False, pad=.10, size=None):
        x, y, w, h = [v * S for v in box]; k = size or 1.25; f = font(cyr, int(h * (1 - 2 * pad) * k)); L, Tt, R, B = f.getbbox(s); m = Image.new('L', (R - L + 8, B - Tt + 8)); ImageDraw.Draw(m).text((4 - L, 4 - Tt), s, font=f, fill=255)
        q = min(w * (1 - pad * .6) / m.width, h * (1 - 2 * pad) / m.height); m = m.resize((int(m.width * min(q, h * (1 - 2 * pad) / m.height)), int(m.height * q))); ox, oy = x + (w - m.width) // 2, y + (h - m.height) // 2; rgb.paste(ink, (ox, oy), m)
        if not plate: al.paste(m, (ox, oy))
    def plate(box, paint, edge, r=10): x, y, w, h = [v * S for v in box]; dc.rounded_rectangle((x + 4, y + 4, x + w - 5, y + h - 5), r * S, fill=edge); dc.rounded_rectangle((x + 16, y + 16, x + w - 17, y + h - 17), r * S * .6, fill=paint); da.rounded_rectangle((x + 4, y + 4, x + w - 5, y + h - 5), r * S, fill=255)
    W = (222, 218, 204); words(t['slogan'], (0, 0, 1024, 128), W); words(t['a'], (0, 128, 768, 112), W); words(t['b'], (0, 240, 768, 112), W)
    for i in range(10): words(str(i), (i * 102, 352, 102, 128), W, pad=.06); x = int((i * 102 + 51) * S); da.rectangle((x - 5, 352 * S, x + 5, 480 * S), fill=0)                 # bridges of the stencil
    c = [(96, 492), (186, 660), (6, 660)]; dc.polygon([(a * S, b * S) for a, b in c], fill=(22, 20, 18)); da.polygon([(a * S, b * S) for a, b in c], fill=255); dc.polygon([(a * S, b * S) for a, b in [(96, 514), (168, 649), (24, 649)]], fill=(214, 160, 26)); dc.polygon([(a * S, b * S) for a, b in [(104, 540), (80, 594), (96, 594), (84, 640), (116, 582), (99, 582), (112, 540)]], fill=(22, 20, 18))
    plate((192, 480, 320, 192), (226, 220, 204), (150, 26, 20)); words(t['hv'][0], (204, 496, 296, 80), (150, 26, 20), plate=True); words(t['hv'][1], (204, 578, 296, 76), (26, 24, 22), plate=True)
    plate((512, 480, 320, 192), (158, 30, 22), (226, 220, 204)); words(t['smoke'][0], (524, 496, 296, 80), W, plate=True); words(t['smoke'][1], (524, 578, 296, 76), W, plate=True)
    plate((832, 480, 192, 192), (30, 52, 92), (226, 220, 204)); words(t['post'], (842, 524, 172, 104), W, plate=True)
    plate((0, 672, 384, 128), (226, 224, 212) if l == 'en' else (30, 52, 92), (24, 24, 24) if l == 'en' else (226, 220, 204)); words(t['house'], (14, 690, 356, 92), (24, 24, 24) if l == 'en' else W, plate=True)
    plate((384, 672, 384, 128), (158, 30, 22), (158, 30, 22), 4); words(t['fire'], (398, 690, 356, 92), W, plate=True)
    plate((768, 672, 128, 128), (226, 220, 204) if l != 'en' else (214, 170, 40), (150, 26, 20) if l != 'en' else (24, 24, 24), 5); [words(s, b, (24, 24, 24), plate=True, pad=.04) for s, b in zip(t['pipe'], ((784, 684, 96, 50), (776, 736, 54, 48), (836, 736, 54, 48)))]
    words(t['ghost'][0], (0, 804, 1024, 116), (206, 196, 172)); words(t['ghost'][1], (0, 916, 1024, 104), (206, 196, 172))
    A = np.asarray(al.resize((N, N), Image.BOX), F) / 255; C = np.asarray(rgb.resize((N, N), Image.BOX), F) / 255; n1, n2 = noise(N, N, .02, 61, 1.3), noise(N, N, .004, 62, .9); run = noise(N, N, .02, 63, 1.2, .08)
    wear = np.ones((N, N), F); painted = np.zeros((N, N), bool); painted[:480] = True; wear[painted] = step(-2.1, -.7, n1 * .8 + n2 * .7 + run * .4)[painted] * (.80 + .08 * run[painted]); wear[804:] = (step(-1.0, 1.3, n1 + .6 * n2 + .5 * run) * .55)[804:]                # paint on brick goes in flakes, an old one is a ghost
    pl = np.zeros((N, N), bool); pl[480:800] = True; rust = (step(1.25, 1.9, n1 + .35 * n2) * pl)[..., None]; C = C * (1 - rust) + np.array((.20, .09, .04), F) * rust; C = C * (1 - .16 * sat(run)[..., None] * pl[..., None]) * (1 - .10 * sat(n1)[..., None])
    save(f'wall_signs_{l}', np.dstack([C, A * wear]))
def rail():
    S = 2; rgb = Image.new('RGB', (N * S, N * S), (225, 220, 205)); al = Image.new('L', rgb.size, 0); dc, da = ImageDraw.Draw(rgb), ImageDraw.Draw(al); B, W, K = (24, 44, 86), (226, 222, 208), (26, 24, 22)
    def plate(x, y, w, h, ground, edge, r=8):
        x, y, w, h = [v * S for v in (x, y, w, h)]; dc.rounded_rectangle((x + 4, y + 4, x + w - 5, y + h - 5), r * S, fill=ground); dc.rounded_rectangle((x + 14, y + 14, x + w - 15, y + h - 15), r * S * .7, outline=edge, width=5); da.rounded_rectangle((x + 4, y + 4, x + w - 5, y + h - 5), r * S, fill=255)
        for a in (x + 30, x + w - 30): dc.ellipse((a - 7, y + h // 2 - 7, a + 7, y + h // 2 + 7), fill=(120, 112, 100))
    def words(s, x, y, w, h, ink):
        x, y, w, h = [v * S for v in (x, y, w, h)]; f = font(False, int(h)); L, T0, R, Q = f.getbbox(s); _, ct, _, cb = f.getbbox('H'); q = min(1, w / (R - L)); m = Image.new('L', (R - L + 8, Q - T0 + 8)); ImageDraw.Draw(m).text((4 - L, 4 - T0), s, font=f, fill=255); m = m.resize((int(m.width * q), int(m.height * q)))
        rgb.paste(ink, (x + (w - m.width) // 2, int(y + h / 2 - ((ct + cb) / 2 - T0 + 4) * q)), m)
    for i, s in enumerate(['Andersruh', 'Hinterwald', 'Obersee', 'Passhöhe', 'Sankt Veit', 'Letzi']): plate(0, i * 128, 1024, 128, B, W); words(s, 60, i * 128 + 14, 904, 96, W)
    for x, y, s in ((0, 768, 'Wartesaal'), (512, 768, 'Fahrkarten'), (0, 853, 'Güter'), (512, 853, 'Dienstraum')): plate(x, y, 512, 85, W, K, 6); words(s, x + 36, y + 11, 440, 62, K)
    plate(0, 938, 128, 86, W, K, 2); dc.rectangle((14 * S, 950 * S, 114 * S, 960 * S), fill=(150, 26, 20)); r = np.random.default_rng(4)
    for c in range(4):
        for j in range(11): x, y = 14 + c * 26, 965 + j * 4.3; dc.rectangle((x * S, y * S, (x + r.uniform(12, 21)) * S, (y + 1.7) * S), fill=(70, 66, 60))
    for n in (1, 2): plate(128 + (n - 1) * 86, 938, 86, 86, B, W, 6); words(str(n), 128 + (n - 1) * 86 + 16, 946, 54, 70, W)
    A = np.asarray(al.resize((N, N), Image.BOX), F) / 255; C = np.asarray(rgb.resize((N, N), Image.BOX), F) / 255; n1, run = noise(N, N, .02, 71, 1.3), noise(N, N, .02, 73, 1.2, .08); n2 = noise(N, N, .004, 72, .9)
    chip = step(2.0, 2.3, n1 + .4 * n2)[..., None]; C = C * (1 - chip) + np.array((.17, .08, .04), F) * chip; C = C * (1 - .10 * sat(run)[..., None]) * (1 - .06 * sat(n1)[..., None]); save('rail_signs', np.dstack([C, A]))
for k in sys.argv[1:] or ['marks', 'ru', 'de', 'en', 'es', 'rail']: marks() if k == 'marks' else rail() if k == 'rail' else signs(k)
