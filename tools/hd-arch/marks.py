"""KTX=/path/to/ktx python3 tools/hd-arch/marks.py   What people leave behind in rooms, drawn in code: public/hd/tex/room_marks.ktx2 (colour and opacity, 1024 x 1024). Placed by src/core/hd/rooms.ts, which knows the fields:
edge 0,0 1024x192: dirt along a skirting, thick below   track 0,192 1024x256: floor walked dull, along x   heels 0,448 512x512: black marks of soles   hands 512,448 256x256   chips 512,704 256x256: paint knocked off down to the plaster   run 768,448 256x512: rusty water down a wall   kicks 0,960 1024x64"""
import sys; sys.dont_write_bytecode = True
import numpy as np, os, subprocess, importlib.util
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('arch_textures', f'{H}/textures.py'); T = importlib.util.module_from_spec(sp); sp.loader.exec_module(T)
noise, sat, step, lines, F = T.noise, T.sat, T.step, T.lines, np.float32; rng = np.random.default_rng(29); O = np.zeros((1024, 1024, 4), F)
def put(x, y, w, h, rgb, a, rgb2=None, k=None):
    c = np.broadcast_to(np.array(rgb, F), (h, w, 3)).copy()
    if rgb2 is not None: c = c * (1 - k[..., None]) + np.array(rgb2, F) * k[..., None]
    O[y:y + h, x:x + w, :3] = c; O[y:y + h, x:x + w, 3] = sat(a)
def band(h, scale, seed, slope=1.7): return noise(1024, 1024, scale, seed, slope)[:h]      # cut from a square cloud: in a flat picture noise() stretches them
def rim(h, w, m=.12):
    y, x = np.mgrid[0:h, 0:w]; u, v = (x + .5) / w, (y + .5) / h; return step(0, m, np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)))
# dirt that the mop pushes to the wall
h, w = 192, 1024; y = 1 - (np.mgrid[0:h, 0:w][0] + .5) / h; n = band(h, .05, 3, 1.4); n2 = band(h, .010, 4, 1.0); reach = .36 + .07 * band(1, .16, 5); a = np.exp(-(y / np.maximum(reach, .1)) ** 1.5) * sat(.62 + .20 * n + .10 * n2) * step(1, .8, y); put(0, 0, w, h, (.085, .075, .060), a * .85)
# where everybody walks: polish gone, fine grey scratches along the way
h, w = 256, 1024; v = (np.mgrid[0:h, 0:w][0] + .5) / h * 2 - 1; edge = .60 + .07 * band(1, .2, 7) + .07 * band(h, .05, 8); a = step(edge + .22, edge - .22, np.abs(v)) * step(1, .86, np.abs(v)); fine = lines(260, w, h, lambda: ((lambda x, y, l, q: [(x, y), (x + l, y + q)])(rng.random(), rng.uniform(.12, .88), rng.uniform(.02, .10), rng.uniform(-.05, .05)), .5, rng.uniform(.2, .7)))
put(0, 192, w, h, (.40, .385, .35), a * sat(.30 + .11 * band(h, .07, 9) + .05 * band(h, .01, 10, 1.0) + .22 * fine))
# rubber soles: short curved streaks that thin out
S = 2; im = Image.new('L', (512 * S, 512 * S))
for _ in range(34):
    x, y, t, l, b = rng.uniform(50, 462), rng.uniform(50, 462), rng.normal(0, .5), rng.uniform(14, 74), rng.uniform(-.5, .5); k = rng.uniform(.25, .95); wd = rng.uniform(1.2, 5); P = [(x + np.cos(t + b * q) * l * q, y + np.sin(t + b * q) * l * q) for q in np.linspace(0, 1, 14)]; lay = Image.new('L', im.size); d = ImageDraw.Draw(lay)
    for i in range(13): d.line([tuple(np.array(P[i]) * S), tuple(np.array(P[i + 1]) * S)], fill=int(255 * k * (1 - i / 13) ** .7), width=max(1, int(wd * S * (1 - .6 * i / 13))))
    im = Image.fromarray(np.maximum(np.asarray(im), np.asarray(lay)))
a = np.asarray(im.resize((512, 512), Image.BOX), F) / 255 * sat(.75 + .35 * noise(512, 512, .01, 12, .8)); put(0, 448, 512, 512, (.045, .042, .04), a * .8 * rim(512, 512, .05))
# hands on a wall: grease where the palm went, a few fingers
y, x = np.mgrid[0:256, 0:256].astype(F) / 256; a = np.zeros((256, 256), F)
for _ in range(26):
    cx, cy, t, k = .5 + rng.normal(0, .13), .5 + rng.normal(0, .16), rng.normal(1.45, .3), rng.uniform(.05, .16); u, v = (x - cx) * np.cos(t) + (y - cy) * np.sin(t), -(x - cx) * np.sin(t) + (y - cy) * np.cos(t); a = a + k * np.exp(-(u / .15) ** 2 - (v / .035) ** 2)
a = a + .32 * np.exp(-((x - .5) / .22) ** 2 - ((y - .5) / .26) ** 2); put(512, 448, 256, 256, (.13, .105, .075), a * sat(.8 + .22 * noise(256, 256, .08, 14)) * rim(256, 256, .16) * .8)
# paint knocked off: pale plaster, a dark broken rim
d = np.full((256, 256), 9, F)
for _ in range(9): cx, cy, r0 = rng.uniform(.2, .8), rng.uniform(.2, .8), rng.uniform(.025, .10); d = np.minimum(d, np.hypot(x - cx, (y - cy) * rng.uniform(.7, 1.4)) / r0)
d = d + .34 * noise(256, 256, .16, 15, 2.2) + .10 * noise(256, 256, .05, 16, 1.8); core = step(1.0, .95, d); put(512, 704, 256, 256, (.10, .095, .08), sat(core + step(1.10, 1.0, d) * .7) * rim(256, 256, .06), (.60, .57, .50), core * sat(.86 + .1 * noise(256, 256, .02, 17)))
# rusty water
y, x = np.mgrid[0:512, 0:256].astype(F); y /= 512; x /= 256; a = np.zeros((512, 256), F)
for _ in range(11): cx, l, wd, k = .5 + rng.normal(0, .12), rng.uniform(.3, .95), rng.uniform(.012, .05), rng.uniform(.18, .5); a = np.maximum(a, k * np.exp(-((x - cx - .012 * np.sin(y * 9 + cx * 40)) / (wd * (1 - .4 * y))) ** 2) * step(l, l * .45, y))
put(768, 448, 256, 512, (.17, .118, .072), .72 * (a + .14 * np.exp(-((x - .5) / .2) ** 2) * step(.8, .1, y)) * sat(.85 + .3 * noise(512, 256, .03, 18, 1.0)) * step(0, .03, y) * rim(512, 256, .10) ** .5)
# toes and crates along the foot of a wall
h, w = 64, 1024; a = lines(130, w, h, lambda: ((lambda x, y, l, q: [(x, y), (x + l, y + q)])(rng.random(), rng.beta(3, 2), rng.uniform(.004, .05), rng.uniform(-.10, .10)), rng.uniform(.6, 2.2), rng.uniform(.2, .9))); put(0, 960, w, h, (.05, .047, .043), a * .7 * rim(h, w, .08))
# colour runs on under the clear parts, or edges would turn dark when it is drawn small
im = Image.fromarray((sat(O) * 255 + .5).astype(np.uint8)); p = os.environ.get('HD_WORK', '/tmp') + '/room_marks.png'; im.transpose(Image.FLIP_TOP_BOTTOM).save(p)      # the game counts v from below
q = f'{T.ROOT}/public/hd/tex/room_marks.ktx2'
r = subprocess.run([T.KTX, 'create', '--format', 'R8G8B8A8_SRGB', '--assign-tf', 'srgb', '--assign-primaries', 'bt709', '--generate-mipmap', '--threads', '3', '--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', '2.0', '--uastc-rdo-d', '16384', '--zstd', '19', p, q], capture_output=True, text=True); print(r.stderr[-300:] if r.returncode else f'{os.path.getsize(q) / 1e6:.2f} MB')
bg = Image.new('RGB', im.size, (120, 135, 110)); bg.paste(im, (0, 0), im); bg.save(p.replace('.png', '_look.png'))
