"""KTX=/path/to/ktx python3 tools/hd-arch/stencils.py   Lettering sprayed through a stencil: public/hd/tex/rig_stencils.ktx2 (white) and rig_stencils_b.ktx2 (black), with opacity, 1024 x 1024, in 16 rows of 64.
Rows from the top as in ROWS; the arrow stands alone in the last row, figures 0 to 9 in the row before, 64 wide each, then FR and BHD. Placed by src/missions/m9/hdrooms.ts."""
import sys; sys.dont_write_bytecode = True
import numpy as np, os, subprocess, importlib.util
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('arch_textures', f'{H}/textures.py'); T = importlib.util.module_from_spec(sp); sp.loader.exec_module(T)
noise, sat, step, blur, F = T.noise, T.sat, T.step, T.blur, np.float32; N, R, Q = 1024, 64, 4
ROWS = ['WATERTIGHT DOOR   KEEP CLOSED AT SEA', 'MUD DISCHARGE   5000 PSI', 'SEA WATER', 'FIRE MAIN', 'DIESEL OIL', 'INSTRUMENT AIR', 'MIND YOUR HEAD', 'DO NOT OBSTRUCT', 'HIGH VOLTAGE   440 V', 'SWL 2 TONNES', 'EAR PROTECTION MUST BE WORN', 'MUD PIT 1', 'MUD PIT 2', 'WASH DOWN AFTER USE']
m = Image.new('L', (N * Q, N * Q)); d = ImageDraw.Draw(m); f = ImageFont.truetype('/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf', 62 * Q)
def word(t, x, w, r, bridge=True):
    b = d.textbbox((0, 0), t, font=f); l = Image.new('L', (b[2] + 8, R * Q)); e = ImageDraw.Draw(l); e.text((4 - b[0], (R * Q - b[3] - b[1]) / 2), t, font=f, fill=255); k = min(1, (w - 12) * Q / l.width)
    if bridge:                                                      # the webs that hold the inside of a letter in the sheet
        X = 4
        for c in t: a = d.textlength(c, font=f); (c in 'ABDOPQR04689' and e.rectangle([X + a / 2 - 1.7 * Q, 0, X + a / 2 + 1.0 * Q, R * Q], fill=0)); X += a
    l = l.resize((int(l.width * k), R * Q)); m.paste(l, (int((x + w / 2) * Q - l.width / 2), r * R * Q)); return l.width / Q
W = [word(t, 0, N, i) for i, t in enumerate(ROWS)]
for i in range(10): word(str(i), i * 64, 64, 14)
word('FR', 640, 128, 14); word('BHD', 768, 160, 14)
y0 = 15 * R * Q; d.polygon([(10 * Q, y0 + 22 * Q), (150 * Q, y0 + 22 * Q), (150 * Q, y0 + 6 * Q), (214 * Q, y0 + 32 * Q), (150 * Q, y0 + 58 * Q), (150 * Q, y0 + 42 * Q), (10 * Q, y0 + 42 * Q)], fill=255); d.rectangle([82 * Q, y0, 86 * Q, y0 + R * Q], fill=0)
a = np.asarray(m.resize((N, N), Image.LANCZOS), F) / 255; g, s = noise(N, N, .05, 95, 1.0), noise(N, N, .012, 96, .9); worn = step(1.25, 2.1, s + .35 * g)
a = sat(a * sat(1.02 + .10 * g - .85 * worn) + sat(blur(a, 4) - a) * .10 * step(-.5, 1.5, g)); 
for name, v in (('rig_stencils', .80), ('rig_stencils_b', .13)):   # what is laid over a wall takes no tint in the game, so the black has a sheet of its own
    O = np.dstack([np.full((N, N, 3), v, F), a * .94]); p = os.environ.get('HD_WORK', '/tmp') + f'/{name}.png'; im = Image.fromarray((sat(O) * 255 + .5).astype(np.uint8)); im.transpose(Image.FLIP_TOP_BOTTOM).save(p); q = f'{T.ROOT}/public/hd/tex/{name}.ktx2'
    r = subprocess.run([T.KTX, 'create', '--format', 'R8G8B8A8_SRGB', '--assign-tf', 'srgb', '--assign-primaries', 'bt709', '--generate-mipmap', '--threads', '3', '--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', '2.0', '--uastc-rdo-d', '16384', '--zstd', '19', p, q], capture_output=True, text=True); print(name, r.stderr[-300:] if r.returncode else f'{os.path.getsize(q) / 1e6:.2f} MB')
print([round(w) for w in W])
