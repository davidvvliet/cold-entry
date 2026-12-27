"""Who wears what. Heights are Blender heights of the unscaled body (floor about -0.82)."""
import math, random
import numpy as np
from mathutils import Vector
import mh, kit
from build import *

M = dict(sex='male', age=0.25, muscle=.55, weight=.52); SKM = 'packs/sys/skins/middleage_caucasian_male'; SKF = 'packs/sys/skins/young_caucasian_female'
leather = dict(fab='leather_black', size=.4, mul=(1.5, 1.45, 1.4)); brown = dict(fab='leather_brown', size=.4, mul=(1.25, 1.2, 1.15)); web = dict(fab='canvas_olive', size=.4, mul=(.75, .72, .62)); webw = dict(fab='uniform_winter', size=.6, mul=(.72, .73, .72))
brass = dict(fab='brass', size=.3, mul=(1.3, 1.25, 1.1)); steel = dict(mul=(.6, .6, .6)); gold = dict(mul=(.80, .62, .28), fn=lambda g, x, y: g * (.75 + .5 * ((x + y) % 3 == 0))[..., None])
HEAD = mh.BONES.index('head')
def wt(b): w = np.zeros(len(mh.BONES)); w[mh.BONES.index(b)] = 1; return w
WH = wt('head')

def below(p, z, eps=0): return lambda c: c.z < z
def belt(b, z, h, sw, n=18, off=.012, buckle='brass', tilt=.25):
    lo = b.surf.ring(z, n, off, xmax=.2, tilt=tilt); hi = b.surf.ring(z + h, n, off * .8, xmax=.2, tilt=tilt); b.acc.band(lo, hi, sw)
    if buckle: p = (lo[0] + hi[0]) / 2; b.acc.box(p + Vector((0, -.004, 0)), (1, 0, 0), (0, -1, 0), (0, 0, 1), (.05, .014, h * 1.15), buckle)
def pouch(b, z, a, size, sw, off=0.0):
    """On the belt, `a` degrees round from the buckle towards his left."""
    r = math.radians(a); d = Vector((math.sin(r), -math.cos(r), 0)); q = b.surf.ray(Vector((0, 0, z)) + d * .5, -d); p = q[0] + d * (size[1] / 2 + off); b.acc.box(p, (d.y, -d.x, 0), d, (0, 0, 1), size, sw, taper=.94)
def holster(b, z, sw):
    a = math.radians(-82); d = Vector((math.sin(a), -math.cos(a), 0)); q = b.surf.ray(Vector((0, 0, z)) + d * .5, -d); p = q[0] + d * .024; w = b.surf.weight(q[0] - Vector((0, 0, .1))); b.acc.box(p - Vector((0, 0, .065)), (d.y, -d.x, 0), d, (0, 0.12, 1), (.075, .045, .17), sw, w)
def boards(b, sw, w=.05, l=.115):
    """Shoulder boards."""
    z = b.z('neck01')
    for s in (1, -1): b.acc.ribbon([(s * (.082 + l * t), .006 - .004 * t, z - .015 - .03 * t) for t in (0, .5, 1)], w, sw, .006)
def fill(b, spec=None, rect=SKIN2, lo=.17, wide=.055):
    """What shows in an open collar: skin, a vest or a buttoned shirt."""
    z = b.z('neck01'); y = float(b.J['neck01____head'][1]); b.skinpart(lambda p, w: z - lo < p[2] < z + .012 and p[1] < y - .01 and abs(p[0]) < wide + max(0, p[2] - z + .06) * .6, rect, 36, spec, off=-.003)
def medal(b, p, r, sw, off=.012):
    q = b.surf.near(p); n = q[1]; x = Vector((0, 0, 1)).cross(n).normalized(); z = n.cross(x); c = q[0] + n * off; w = b.surf.weight(p); P = [(math.sin(k * math.pi / 4), math.cos(k * math.pi / 4)) for k in range(8)]; i = [b.acc.pt(c + (x * a + z * h) * r, w) for a, h in P]; uv = [(.5 + a / 2, .5 + h / 2) for a, h in P]
    v = b.acc.v; f = (v[i[1]] - v[i[0]]).cross(v[i[2]] - v[i[0]]).dot(n) > 0; b.acc.face(i if f else i[::-1], sw, uv if f else uv[::-1])
def patch(b, p, size, sw, off=.004):
    r = b.surf.near(p); n = r[1]; x = Vector((0, 0, 1)).cross(n).normalized(); z = n.cross(x); c = r[0] + n * off; a, h = size[0] / 2, size[1] / 2; b.acc.quad(c - x * a - z * h, c + x * a - z * h, c + x * a + z * h, c - x * a + z * h, sw, b.surf.weight(p), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], out=n)

# ---- soft hats and caps
import headgear as hg
from headgear import WH, wt, skull, ell as _ell
def ell(b, z, rx, ry, cy, n=12, lift=None, dz=0): return _ell(z, rx, ry, cy, n, lift)
def peaked(b, cloth, band, visor, badge='brass', lift=.018):
    z, y = skull(b); h = b.hat; f = lambda k: lambda a: math.cos(a) * k
    r0 = ell(b, z, .086, .110, y, lift=f(-.004)); H = b.crown - z; r1 = ell(b, z + .038, .089, .112, y, lift=f(.002)); r2 = ell(b, z + H * .92, .118, .140, y, lift=f(lift)); r3 = ell(b, z + H * 1.08, .112, .134, y, lift=f(lift + .003))
    h.band(r0, r1, band, w=WH); h.dome([r1, r2, r3], cloth, WH, cap=(0, y, z + H * 1.08 + .008))
    n = 7; a = [math.radians(-62 + 124 * k / (n - 1)) for k in range(n)]; top = [Vector((math.sin(t) * .088, y - math.cos(t) * .112, z + .008)) for t in a]; tip = [Vector((math.sin(t) * .092, y - math.cos(t) * (.112 + .052 * max(0, math.cos(t * 1.3))), z + .006 - .030 * max(0, math.cos(t * 1.3)))) for t in a]
    h.band(tip, top, visor, closed=False, w=WH)
    h.box(Vector((0, y - .121, z + .024)), (1, 0, 0), (0, -1, 0), (0, 0, 1), (.03, .008, .03), badge, WH); h.box(Vector((0, y - .139, z + H * .88 + lift * .6)), (1, 0, 0), (0, -1, .25), (0, .25, 1), (.026, .006, .024), badge, WH)
def fieldcap(b, cloth):
    """Mountain cap: soft crown, long peak, folded ear flaps."""
    z, y = skull(b); h = b.hat; f = lambda k: lambda a: math.cos(a) * k
    h.band(ell(b, z - .006, .091, .115, y, lift=f(-.004)), ell(b, z + .040, .093, .117, y, lift=f(-.010)), cloth, w=WH); hg.dome(b, cloth, .026, .088, .111, y, .016, ((0, 1), (.55, 1.0), (.88, .84)))
    n = 7; a = [math.radians(-54 + 108 * k / (n - 1)) for k in range(n)]; top = [Vector((math.sin(t) * .090, y - math.cos(t) * .115, z + .004)) for t in a]; tip = [Vector((math.sin(t) * .088, y - math.cos(t) * (.115 + .062 * max(0, math.cos(t * 1.5))), z + .002 - .022 * max(0, math.cos(t * 1.5)))) for t in a]; h.band(tip, top, cloth, closed=False, w=WH)
def furhat(b, fur, cloth):
    z, y = skull(b); back = lambda a: -.045 * max(0, -math.cos(a) + .25); hg.dome(b, fur, -.006, .097, .121, y, .022, ((0, 1), (.30, 1.10), (.68, 1.06), (.92, .84)), back)
def beanie(b, sw):
    z, y = skull(b); hg.dome(b, sw, -.010, .087, .111, y, .014, ((0, 1), (.14, 1.04), (.45, .97), (.72, .78), (.90, .48)))

def skirt(b, z0, z1, sw, flare=1.25, n=16, rows=4, gap=.035, off=.012, back=None):
    """Coat tails: hang from the waist, follow both thighs, open at the front."""
    J = b.J; base = b.surf.ring(z0, n * 2, off, xmax=.2); hip = [mh.BONES.index(k) for k in ('hips', 'thighL', 'thighR', 'shinL', 'shinR')]; R = []
    top = [Vector((math.sin(2 * math.pi * (k + .5) / n + 0) * 1, 0, 0)) for k in range(n)]; zk = float(J['lowerleg01.L____head'][2]); zh = float(J['upperleg01.L____head'][2])
    for r in range(rows + 1):
        t = r / rows; z = z0 + (z1 - z0) * t; row = []
        for k in range(n + 1):
            a = math.radians(4) + (2 * math.pi - math.radians(8)) * k / n; i = a / (2 * math.pi) * (n * 2); i0 = int(i) % (n * 2); p = base[i0].lerp(base[(i0 + 1) % (n * 2)], i % 1); d = Vector((p.x, p.y, 0))
            q = b.surf.ray(Vector((0, 0, max(z, z0 - .22))) + d.normalized() * .6, -d.normalized()); rr = max(d.length, (q[0] - Vector((0, 0, q[0].z))).length + .012 if q and q[0].length < 9 else 0) if t > 0 else d.length
            fold = 1 + .035 * math.sin(k * 2.4) * t; f = rr * (1 + (flare - 1) * t) * fold; row.append(Vector((d.x / d.length * f, d.y / d.length * f, z)))
        R.append(row)
    def w(p):
        W = np.zeros(len(mh.BONES)); t = max(0, min(1, (z0 - p.z) / (z0 - zh + .12))); side = max(-1, min(1, p.x / .13)); l = (side + 1) / 2; leg = .82 * t; W[hip[0]] = 1 - leg; s = max(0, min(.35, (zk + .1 - p.z) * 1.2)); W[hip[1]] += leg * l * (1 - s); W[hip[3]] += leg * l * s; W[hip[2]] += leg * (1 - l) * (1 - s); W[hip[4]] += leg * (1 - l) * s; return W
    for r in range(rows): b.acc.band(R[r + 1], R[r], sw, closed=False, wfn=w, v=(1 - (r + 1) / rows, 1 - r / rows))
    if back:
        for r in range(rows): b.acc.band(R[r][::-1], R[r + 1][::-1], back, closed=False, wfn=w) if False else b.acc.band([q * 1 for q in R[r]], [q * 1 for q in R[r + 1]], back, closed=False, wfn=w)

def shoes(b, spec=dict(fab='leather_black', size=.4, g=.45, mul=(1.5, 1.45, 1.4)), kind=SY + 'shoes02', tris=130): b.add(kindp(b, kind), FEET, tris, spec)
def kindp(b, kind): return mh.cloth(kind, b.v)
def boots(b, spec, top, tris=130, leg=60):
    """Boots: an ankle boot plus a shaft grown from the calf."""
    b.add(kindp(b, 'shoes01/clothes/toigo_ankle_boots_male'), FEET, tris, spec); lo = -.818 + .15; hi = -.818 + top
    b.skinpart(lambda p, w: lo < p[2] < hi + .02, SKIN2, leg, dict(fab=spec['fab'], mul=spec.get('mul', (1, 1, 1)), size=.4, g=0), off=.013)
def cutbelow(z, blouse=0.0, zt=None):
    """Trousers tucked into boots: cut the hem and let the cloth hang over."""
    def f(o):
        import bmesh; bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts:
            k = max(0, 1 - abs(v.co.z - z - .035) / .06)
            if k: s = 1 if v.co.x > 0 else -1; c = Vector((s * .185, .0, v.co.z)); v.co += (v.co - c).normalized() * k * blouse
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, -1), clear_outer=True); bm.to_mesh(o.data); bm.free()
    return f
def puff(d, z0=-9, z1=9):
    def f(o):
        o.data.update(); N = [v.normal.copy() for v in o.data.vertices]
        for v, n in zip(o.data.vertices, N):
            if z0 < v.co.z < z1: v.co += n * d
    return f
def both(*f): return lambda o: [g(o) for g in f]

def split01(b, shirt, trousers, st=430, tt=300, edit=None, tedit=None):
    """casualsuit01 is one mesh: tucked shirt above the belt line, trousers below."""
    p = mh.cloth(SY + 'male_casualsuit01', b.v); z = mh.to_bl(p.v)[:, 2]; W = b.z('spine04') - .035
    up = [i for i, q in enumerate(p.f) if z[q].mean() > W]; dn = [i for i, q in enumerate(p.f) if z[q].mean() <= W]; b.waist = W
    a = b.add(sub(p, up, 'shirt'), CL, st, shirt, edit=edit); c = b.add(sub(p, dn, 'trousers'), CL, tt, trousers, edit=both(*[e for e in (edit, tedit) if e])); return a, c
def jacket05(b, jac, shirt, trou, jt=460, tt=230, jedit=None, tedit=None):
    p = mh.cloth(SY + 'male_casualsuit05', b.v); c = comps(p); z = mh.to_bl(p.v); names = {}
    for q in c[:4]:
        vs = np.unique(np.concatenate([p.f[i] for i in q])); lo, hi = z[vs, 2].min(), z[vs, 2].max(); k = 'trousers' if lo < -.5 else 'jacket' if len(q) > 1000 else 'shirt' if len(q) > 270 else 'collar'; names.setdefault(k, []).extend(q)
    b.add(sub(p, names['jacket'], 'jacket'), CL, jt, jac, edit=jedit); b.add(sub(p, names['trousers'], 'trousers'), CL, tt, trou, edit=tedit); b.add(sub(p, names['shirt'], 'under'), CL, 50, shirt, edit=puff(-.003)); 
    if 'collar' in names: b.add(sub(p, names['collar'], 'collar'), CL, 40, jac, edit=jedit)
def suit(b, folder, spec=None, tris=760, mat=None, drop=90, spec2=None):
    p = mh.cloth(folder, b.v, mat); c = comps(p); print('comps', b.name, [len(q) for q in c if len(q) >= drop]); k = [i for q in c if len(q) >= drop for i in q]; big = [q for q in c if len(q) >= drop]; total = sum(math.sqrt(len(q)) for q in big); z = mh.to_bl(p.v)
    for q in big:
        vs = np.unique(np.concatenate([p.f[i] for i in q])); hi = z[vs, 2]; ext = np.ptp(z[vs], axis=0).max(); n = 420 if ext > .8 and np.ptp(z[vs][:, 0]) > .8 else 250 if ext > .8 else 60 if ext > .15 else 14; b.add(sub(p, q, 'suit'), CL, n, spec(z[vs], len(q)) if callable(spec) else spec)

# ---------------------------------------------------------------------------------------------
VEST = (0, 0, 0, 0)
black = dict(mul=(.075, .075, .08)); rubber = dict(mul=(.10, .10, .095), fn=lambda g, x, y: g * (.8 + .6 * (y / 32))[..., None]); can = dict(fab='canvas_olive', size=.3, mul=(.55, .57, .48), fn=lambda g, x, y: g * (1 + .35 * (y % 6 < 2))[..., None])
glint = lambda g, x, y: g * (.5 + .9 * y / 32)[..., None] + (np.clip(1 - np.abs(x * .7 + y - 30) / 3.5, 0, 1) * .34)[..., None] * np.array([.85, .95, 1.0])
visor = dict(abs=True, mul=(.055, .062, .070), fn=lambda g, x, y: g * (.7 + 1.5 * (y / 32) ** 2)[..., None] + (np.exp(-((y - 22 + (x - 16) ** 2 * .02) / 1.8) ** 2) * .34 * np.exp(-((x - 12) / 6.0) ** 2) + .16 * np.exp(-((x - 24) / 1.6) ** 2) * (y > 6))[..., None] * np.array([.85, .95, 1.0]))
def shut(g, x, y): # pulled down before a face: a pale rim below and the eyes behind it, so that a man's front is told from his back at two metres
    out = visor['fn'](g, x, y); d = np.abs(x - 15.5); lid = np.clip(1 - np.abs(y - 18.5) / 3.2, 0, 1) ** .5 * np.clip((7.2 - d) / 1.5, 0, 1); eye = np.exp(-((d - 3.1) / 1.25) ** 2 - ((y - 18.3) / 1.0) ** 2)
    out = out * (1 - lid[..., None]) + lid[..., None] * np.array([.66, .50, .39]) * (1 - .85 * eye)[..., None]; return np.where((y < 2)[..., None], np.array([.46, .47, .46]), out)
visor_down = dict(visor, fn=shut)
steel = lambda c, s=.20: dict(abs=True, mul=c, fn=lambda g, x, y: g * (.60 + .75 * (y / 32))[..., None] * (1 + .10 * (np.random.default_rng(6).random(x.shape) - .5))[..., None] + (np.exp(-((x - 5) / 2.6) ** 2 - ((y - 19) / 5) ** 2) * s + np.exp(-((x - 27) / 2.0) ** 2 - ((y - 17) / 5) ** 2) * s * .6)[..., None])
PLATES = lambda g, u, v: g * (1 - .45 * ((np.abs(v - .30) < .012) | (np.abs(v - .60) < .012)) - .35 * ((np.abs(u % .5 - .09) < .008) | (np.abs(u % .5 - .41) < .008)))[..., None] * (.78 + .40 * v)[..., None] * (1 + .12 * (((v - .30) % .30) < .04))[..., None]
lens = dict(mul=(.05, .065, .06), fn=glint); LENS = ([.10, .095, .085], [.10, .075, .045]); AMBER = ([.12, .12, .11], [.24, .13, .045])
def sws(b, **k): [b.swatch(n, v) for n, v in k.items()]; [b.swimg[n].__setitem__('full', True) for n in ('lens', 'visor', 'visor_down') if n in b.swimg]
def ammo(b, z, sw, w=.034): # chest pouches in a row
    y = float(b.J['spine01____head'][1])
    for x in (-.105, -.035, .035, .105): r = b.surf.ray((x, -.6, z), (0, 1, 0)); b.acc.box(r[0] + Vector((0, -.022, 0)), (1, 0, 0), (x * .8, -1, 0), (0, 0, 1), (.062, .046, .155), sw, b.surf.weight(r[0]), taper=.94)

def office_guard(b):
    """The bank's hired ex-soldiers: dark coveralls, ballistic vest, police helmets."""
    s = dict(fab='uniform_office_guard', g=.8, mul=(.40, .42, .47)); split01(b, s, s, 330, 270, edit=puff(.007), tedit=cutbelow(-.60, .03)); fill(b, dict(fab='balaclava', size=.3, mul=(1.3, 1.3, 1.3)), (160, 64, 32, 32)); boots(b, leather, .27); b.hands(dict(fab='leather_black', mul=(1.5, 1.45, 1.4)), .002); b.surface()
    sws(b, leather=leather, brass=dict(mul=(.35, .35, .33)), shell=steel((.115, .135, .125), .26), trim=black, visor=visor, black=dict(mul=(.07, .07, .075)), badge=dict(mul=(.62, .63, .62), fn=lambda g, x, y: np.where(((y > 12) & (y < 20))[..., None], g, g * .13)), edge=dict(fab='canvas_olive', size=.4, mul=(.22, .24, .26)), visor_down=visor_down)
    hg.vest(b, b.sheet(dict(fab='canvas_olive', mul=(.36, .39, .42), fn=PLATES)), 'edge', b.waist + .075, b.z('spine01') + .015); belt(b, b.waist - .012, .05, 'leather', buckle='brass'); pouch(b, b.waist - .01, 118, (.05, .035, .13), 'black'); pouch(b, b.waist - .01, 58, (.08, .04, .10), 'leather'); pouch(b, b.waist - .01, -40, (.07, .035, .08), 'leather'); holster(b, b.waist, 'leather'); pouch(b, b.z('spine01') + .02, 30, (.05, .03, .10), 'black', .032)
    for d in (True, False): b.kit(); hg.police_helmet(b, 'shell', 'trim', 'visor_down' if d else 'visor', d); hg.chinstrap(b, 'trim')
    b.kit(); hg.respirator(b, b.mask(hg.resp_paint), 'trim', 'black'); hg.police_helmet(b, 'shell', 'trim', 'visor', False)

def gear(b, w, z=None, cross=True):
    z = z or b.z('spine04') - .05; b.swatch('webbing', w); b.swatch('brass', dict(mul=(.3, .3, .26))); b.swatch('pouch', dict(w, mul=tuple(np.array(w.get('mul', (1, 1, 1))) * .88), fn=lambda g, x, y: g * np.where((y > 19) & (y < 22), .55, 1)[..., None] * np.where((abs(x - 16) < 2) & (y < 21) & (y > 14), 1.5, 1)[..., None])); belt(b, z, .052, 'webbing', off=.014)
    for a in (38, -38): pouch(b, z + .0, a, (.085, .05, .15), 'pouch')
    for a in (100, 180, 212, 148): pouch(b, z + .01, a, (.10, .055, .11), 'pouch')
    holster(b, z + .02, 'pouch'); nk = b.z('neck01')
    if cross:
        for s in (1, -1): b.acc.ribbon([(s * .085, -.3, z + .05), (s * .09, -.3, z + .19), (s * .095, -.2, nk - .13), (s * .10, -.06, nk - .03), (s * .09, .06, nk - .04), (s * .06, .3, nk - .16), (s * .03, .3, z + .22), (s * .05, .3, z + .05)], .036, 'webbing', .011)
def greatcoat(b, cloth, hem, trou, boot, z, tr=170, jt=400):
    p = mh.cloth(SU + 'toigo_male_double-breasted_suit', b.v); c = comps(p); b.add(sub(p, c[1], 'coat'), CL, jt, cloth, edit=puff(.012)); b.add(sub(p, c[0], 'trousers'), CL, tr, trou, edit=cutbelow(-.52, .01)); boots(b, boot, .36)
def soldier(b):
    """The mountain garrison in the rain: greatcoat, shoulder cape, steel helmet under the hood, gas masks."""
    co = dict(fab='wool_olive', g=.85, mul=(.92, .95, .88)); greatcoat(b, co, 0, dict(fab='wool_olive', g=.7, mul=(.6, .62, .58)), dict(leather, mul=(1.2, 1.2, 1.2)), 0, 150, 330); b.hands(dict(fab='glove_black', mul=(1.4, 1.35, 1.3)), .002); a = b.surface(); z = b.z('spine04') - .03
    wet = lambda g, x, y: g * (1 + .10 * np.sin(x * .39 + 1))[..., None] + (np.exp(-((x + y * .35) % 16 - 6) ** 2 / 2.5) * .10)[..., None]; oil = dict(fab='canvas_olive', rep=2.5, mul=(.40, .45, .38), fn=lambda g, u, v: g * (1 + .22 * np.sin(u * 40 + np.sin(v * 5) * 1.5) * (1 - v * .6) - .18 * (v < .05))[..., None] + (np.clip(np.sin(u * 57 + v * 9), .75, 1) - .75)[..., None] * .5 * np.array([.8, .9, .9]))
    sws(b, coat=dict(fab='wool_olive', size=.6, mul=(.86, .89, .82), fn=fold), lining=dict(fab='wool_olive', mul=(.35, .36, .33)), edge=dict(oil, fn=None, size=.6), dark=dict(mul=(.05, .055, .05)), steel=steel((.20, .225, .18)), rubber=rubber, lens=lens, can=can)
    skirt(b, z + .01, -.47, b.sheet(dict(COAT, mul=tuple(b.swimg['coat']['mul']), fab=b.swimg['coat']['fab'])), back='lining'); gear(b, dict(brown, mul=(.9, .85, .8)), z, False); K = b.sheet(oil); hg.cape(b, K, 'dark')
    b.kit(); hg.steel_helmet(b, 'steel', 'dark'); hg.hood(b, K, 'edge', 1.16, opening=(40, 52, 44)); hg.wrap(b, 'lining', -.062)
    b.kit(); hg.steel_helmet(b, 'steel', 'dark'); hg.gasmask(b, b.mask(hg.gas_paint), 'rubber', 'lens', 'can', 1)
    b.kit(); hg.hood(b, K, 'edge', 1.04); hg.gasmask(b, 'mask0', 'rubber', 'lens', 'can', 0)
    b.kit(); hg.steel_helmet(b, 'steel', 'dark'); hg.chinstrap(b, 'dark'); hg.goggles(b, b.mask(hg.lens_paint(*LENS)), 'dark', up=True); hg.wrap(b, 'lining')
def winter(b):
    """Snow smocks."""
    wh = dict(fab='uniform_winter', g=.6, mul=(1.0, 1.0, 1.0)); jacket05(b, wh, dict(fab='wool_olive', g=.5, mul=(.8, .8, .8)), wh, 340, 200, jedit=puff(.017), tedit=both(puff(.012), cutbelow(-.56, .035))); boots(b, dict(leather, mul=(1.2, 1.1, 1.0)), .32); b.hands(dict(fab='glove_black', mul=(1.4, 1.4, 1.4)), .004); b.surface()
    sws(b, cover=dict(abs=True, fab='uniform_winter', zoom=3.0, mul=(.92, .92, .95), fn=lambda g, x, y: g * (.72 + .34 * y / 32 + .06 * np.sin(x * 1.6))[..., None] * np.where(np.abs(y - 5) < 1, .7, 1)[..., None]), white=dict(fab='uniform_winter', size=.8, mul=(.95, .95, .97)), fur=dict(fab='fur', size=.6, mul=(.62, .6, .58)), dark=dict(mul=(.06, .06, .06)), scarf=dict(fab='wool_olive', size=.4, mul=(.72, .70, .62), fn=lambda g, x, y: g * (.75 + .5 * (y % 8 < 5))[..., None]))
    gear(b, webw); K = b.sheet(dict(fab='uniform_winter', rep=1.6, mul=(.92, .92, .95), fn=lambda g, u, v: g * (1 + .10 * np.sin(u * 40 + v * 4))[..., None])); furcollar(b, 'white', .045)
    m = b.mask(hg.lens_paint(*AMBER)); b.kit(); hg.hood(b, K, 'fur', 1.04); hg.goggles(b, m, 'dark')
    b.kit(); hg.steel_helmet(b, 'cover', 'dark'); hg.goggles(b, m, 'dark'); hg.wrap(b, 'scarf')
    b.kit(); furhat(b, 'fur', 'white'); hg.goggles(b, m, 'dark'); hg.wrap(b, 'scarf')
    b.kit(); hg.steel_helmet(b, 'cover', 'dark'); hg.goggles(b, m, 'dark', up=True); hg.chinstrap(b, 'dark')
def castle(b):
    """The castle's own men: loden greatcoats."""
    lod = dict(fab='uniform_castle', g=.8, mul=(1.05, 1.02, .95)); greatcoat(b, lod, 0, dict(fab='wool_olive', g=.7, mul=(.7, .7, .7)), leather, 0); b.hands(dict(fab='glove_black', mul=(1.5, 1.4, 1.3)), .003); b.surface(); z = b.z('spine04') - .03
    sws(b, leather=brown, brass=brass, coat=dict(fab='uniform_castle', size=.6, mul=(1.02, .99, .92), fn=fold), lining=dict(fab='uniform_castle', mul=(.40, .40, .38)), collar=dict(fab='fur', size=.6, mul=(.55, .48, .42)), cap=dict(fab='uniform_castle', size=.6, mul=(.92, .90, .84)), pouch=dict(brown, mul=(1.0, .95, .9)), grey=dict(fab='suit_grey', mul=(.8, .85, .8)), steel=steel((.20, .21, .20)), dark=dict(mul=(.06, .055, .05)), scarf=dict(fab='wool_olive', size=.4, mul=(.75, .55, .45), fn=lambda g, x, y: g * (.75 + .5 * (y % 8 < 5))[..., None]))
    skirt(b, z + .01, -.47, b.sheet(dict(COAT, mul=tuple(b.swimg['coat']['mul']), fab=b.swimg['coat']['fab'])), back='lining'); belt(b, z, .05, 'leather', off=.016); nk = b.z('neck01')
    for t in (40, -40): pouch(b, z, t, (.08, .05, .12), 'pouch', .008)
    holster(b, z + .03, 'pouch'); furcollar(b, 'collar'); b.acc.ribbon([(-.10, -.3, z + .05), (-.03, -.3, z + .2), (.05, -.3, nk - .11), (.095, -.06, nk - .03), (.09, .1, nk - .05), (.02, .3, z + .25), (-.08, .3, z + .06)], .034, 'leather', .018)
    m = b.mask(hg.lens_paint(*AMBER)); b.kit(); fieldcap(b, 'cap'); hg.goggles(b, m, 'dark')
    b.kit(); hg.steel_helmet(b, 'steel', 'dark'); hg.goggles(b, m, 'dark', up=True); hg.wrap(b, 'scarf')
    b.kit(); furhat(b, 'collar', 'cap'); hg.wrap(b, 'scarf')
    b.kit(); hg.steel_helmet(b, 'steel', 'dark'); hg.goggles(b, m, 'dark'); hg.chinstrap(b, 'dark')
COAT = dict(rep=2.2, fn=lambda g, u, v: g * (1 + .14 * np.sin(u * 44 + np.sin(v * 4)) * (1.15 - v) - .25 * (v < .035) - .12 * (np.abs(v - .06) < .012))[..., None] * (.80 + .25 * v)[..., None])
def fold(g, x, y): return g * (1 + .05 * np.sin(x * .39) + .03 * np.sin(x * .8 + 1))[..., None]
def furcollar(b, sw, h=.05):
    a = b.acc; nk = b.z('neck01'); y = float(b.J['neck01____head'][1]); f = lambda k: lambda t: -k * max(0, math.cos(t)); r0 = ell(b, nk - .02, .105, .11, y + .012, 12, f(.055)); r1 = ell(b, nk + .02, .112, .125, y + .02, 12, f(.06)); r2 = ell(b, nk + h, .082, .092, y + .02, 12, f(.05)); r3 = ell(b, nk + h * .4, .068, .075, y + .012, 12, f(.05)); a.dome([r0, r1, r2, r3], sw, wt(('chest', 1)))
def officer(b):
    gr = dict(fab='wool_olive', g=.75, mul=(1.05, 1.08, 1.1)); suit(b, SU + 'toigo_male_double-breasted_suit', lambda z, n: gr if n > 1000 else dict(mul=(.45, .45, .38)) if n > 460 else dict(mul=(.12, .12, .11)) if n > 400 else gr); shoes(b); b.hands(dict(fab='leather_black', mul=(1.5, 1.4, 1.3)), .002); b.surface(); z = b.z('spine04') - .03; nk = b.z('neck01')
    sws(b, leather=brown, brass=brass, cloth=dict(fab='wool_olive', size=.6, mul=(1.0, 1.03, 1.05)), band=dict(mul=(.36, .05, .06)), peak=dict(fab='leather_black', mul=(1.1, 1.1, 1.2), fn=lambda g, x, y: g + (abs(y - 20) < 3)[..., None] * .25), gold=gold, ribbons=dict(fn=lambda g, x, y: np.stack([np.where((x // 4) % 3 == 0, .6, .2), np.where((x // 4) % 3 == 1, .5, .15), np.where((x // 4) % 3 == 2, .5, .12)], -1) * np.where(y % 11 < 1, .4, 1)[..., None]), rubber=rubber, lens=lens, can=can, dark=black)
    b.swimg['ribbons']['full'] = True; belt(b, z, .05, 'leather', off=.014); holster(b, z + .03, 'leather'); boards(b, 'gold'); b.acc.ribbon([(-.10, -.3, z + .05), (-.03, -.3, z + .2), (.06, -.3, nk - .11), (.095, -.06, nk - .03), (.09, .1, nk - .05), (.02, .3, z + .25), (-.08, .3, z + .06)], .03, 'leather', .014); patch(b, (.09, -.2, b.z('spine01') + .05), (.085, .035), 'ribbons', .006)
    m = b.mask(hg.lens_paint([.05, .05, .05], [.05, .05, .055], False)); b.kit(); peaked(b, 'cloth', 'band', 'peak', 'gold', .026); hg.face_plate(b, m, 52, -.058, -.012, .010, 9, 3, .9)
    b.kit(); peaked(b, 'cloth', 'band', 'peak', 'gold', .026); hg.gasmask(b, b.mask(hg.gas_paint), 'rubber', 'lens', 'can', 1)
def suit_b(b): suit(b, SY + 'male_elegantsuit01'); shoes(b); b.hands(); b.surface()
def suit_g(b): suit(b, SU + 'toigo_male_suit_tie_and_jacket', lambda z, n: dict(fab='suit_grey', g=.6, mul=(1.05, 1.03, 1.0)) if n > 900 else None); shoes(b); b.hands(); b.surface(); sws(b, band=black); b.kit(); hg.domino(b, b.mask(hg.domino_paint(b, [.055, .055, .06], [.10, .10, .11])), 'band'); b.kit(); hg.domino(b, b.mask(hg.domino_paint(b, [.42, .035, .04], [.20, .02, .025])), 'band') # guards at a masked ball: black, and dark red for the one to remember
def king(b):
    suit(b, SU + 'toigo_suit_with_jacket_and_bowtie', lambda z, n: dict(fab='suit_black', g=.8, mul=(1.1, 1.0, 1.35)) if n > 1000 else dict(sat=.0, mul=(1.0, 1.0, 1.0)), drop=300); shoes(b); b.hands(dict(fab='shirt_white', mul=(1.2, 1.2, 1.15)), .001); b.surface(); nk = b.z('neck01'); z = b.z('spine04') - .02
    sws(b, sash=dict(fab='velvet_red', size=.5, mul=(1.5, 1.2, 1.2), fn=lambda g, x, y: np.where(((x < 5) | (x > 27))[..., None], np.array([.62, .5, .24]), g * 1.1)), gold=gold, star=dict(mul=(.85, .72, .36), fn=lambda g, x, y: np.where((np.hypot(x - 16, y - 16) < 6 + 7 * abs(np.cos(np.arctan2(y - 16, x - 16) * 4)))[..., None], g * np.where(np.hypot(x - 16, y - 16) < 5, .6, 1.1)[..., None], .05)), band=black, collar=dict(fab='fur', size=.5, mul=(.95, .9, .82)))
    b.swimg['sash']['full'] = True; b.swimg['star']['full'] = True
    b.acc.ribbon([(.105, .0, nk - .025), (.09, -.2, nk - .1), (.03, -.3, nk - .2), (-.04, -.3, z + .16), (-.11, -.3, z + .06), (-.15, -.15, z)], .07, 'sash', .020); b.acc.ribbon([(-.16, .06, z), (-.08, .3, z + .08), (.02, .3, z + .24), (.085, .2, nk - .08), (.105, .0, nk - .025)], .07, 'sash', .020)
    medal(b, (.115, -.2, b.z('spine01') - .03), .036, 'star'); medal(b, (.125, -.2, b.z('spine01') + .035), .024, 'star'); boards(b, 'gold', .055, .10)
    b.kit(); hg.volto(b, b.mask(hg.volto_paint(b, [.70, .55, .22], [.30, .05, .06], 1)), 'band')
def waiter(b):
    suit(b, SU + 'toigo_suit_with_dinner_jacket', lambda z, n: dict(mul=(.92, .91, .88)) if n > 1000 else None, drop=270); shoes(b); b.hands(dict(fab='shirt_white', mul=(1.25, 1.25, 1.2)), .001); b.surface(); sws(b, band=black)
    b.kit(); hg.domino(b, b.mask(hg.domino_paint(b, [.07, .07, .075], [.12, .12, .13])), 'band')
def gunman(b):
    jacket05(b, dict(mul=(.80, .76, .68)), dict(fab='wool_olive', g=.5, mul=(.4, .37, .34)), dict(sat=.45, mul=(.62, .62, .66)), 340, 200, jedit=puff(.004)); shoes(b, dict(sat=.25, mul=(.34, .31, .29)), SY + 'shoes01'); b.hands(dict(fab='glove_black', mul=(1.4, 1.35, 1.3)), .002); b.surface(); z = b.z('spine04') - .06
    sws(b, webbing=web, leather=brown, pouch=dict(web, fn=lambda g, x, y: g * np.where((y > 19) & (y < 22), .55, 1)[..., None]), trim=black, black=dict(mul=(.07, .07, .075)), rubber=rubber, lens=lens, can=can, edge=dict(fab='canvas_olive', size=.6, mul=(.50, .50, .42))); K = b.sheet(dict(fab='canvas_olive', mul=(.66, .64, .52), fn=lambda g, u, v: g * (1 + .12 * np.sin(u * 40 + v * 5))[..., None]))
    ammo(b, b.z('spine02') + .035, 'pouch'); b.acc.band(b.surf.ring(b.z('spine02') + .02, 14, .010, xmax=.19), b.surf.ring(b.z('spine02') + .055, 14, .010, xmax=.19), 'webbing'); nk = b.z('neck01')
    for s in (1, -1): b.acc.ribbon([(s * .10, -.3, b.z('spine02') + .10), (s * .10, -.2, nk - .12), (s * .10, -.05, nk - .03), (s * .085, .08, nk - .05), (-s * .02, .3, nk - .20), (-s * .09, .3, b.z('spine02') + .05)], .032, 'webbing', .012)
    pouch(b, z + .02, 100, (.17, .06, .15), 'webbing'); holster(b, z + .06, 'pouch')
    b.kit(); beanie(b, 'black')
    b.kit(); hg.respirator(b, b.mask(hg.resp_paint), 'trim', 'black')
    b.kit(); hg.gasmask(b, b.mask(hg.gas_paint), 'rubber', 'lens', 'can', -1)
    b.kit(); hg.hood(b, K, 'edge', 1.0); hg.respirator(b, 'mask0', 'trim', 'black')
def engineer(b):
    """Dock hands: oily coveralls, gauntlets, welding masks, hard hats."""
    s = dict(fab='shirt_blue', g=.8, mul=(.40, .43, .47), dirt=.35); split01(b, s, s, edit=puff(.008), tedit=puff(.020, z1=-.68)); fill(b, dict(fab='wool_olive', size=.6, mul=(.45, .43, .42)), (160, 64, 32, 32)); shoes(b, dict(brown, g=.5, mul=(.8, .75, .7)), 'shoes01/clothes/toigo_ankle_boots_male'); b.hands(dict(fab='leather_brown', mul=(1.5, 1.4, 1.2)), .005); b.surface()
    sws(b, leather=brown, brass=brass, wool=dict(fab='balaclava', size=.3, mul=(2.2, 1.6, 1.3)), rag=dict(fab='shirt_white', mul=(.6, .5, .42)), hat=dict(mul=(.70, .50, .10), fn=lambda g, x, y: g * (.6 + .5 * y / 32 - .35 * (np.random.default_rng(2).random(x.shape) > .93))[..., None]), trim=black, black=dict(mul=(.08, .08, .08)), dark=dict(mul=(.07, .06, .05)))
    belt(b, b.waist - .01, .042, 'leather'); pouch(b, b.waist - .01, 75, (.10, .05, .12), 'leather'); pouch(b, b.waist - .06, -100, (.05, .03, .16), 'rag')
    b.kit(); hg.weldmask(b, b.mask(hg.weld_paint), 'dark'); beanie(b, 'wool')
    b.kit(); hg.hard_hat(b, 'hat', 'dark'); hg.respirator(b, b.mask(hg.resp_paint), 'trim', 'black')
    b.kit(); beanie(b, 'wool'); hg.wrap(b, 'rag')
def naval(b):
    """Naval guards of the submarine pen: padded jacket, life vest, helmet, goggles, scarf."""
    nv = dict(fab='uniform_office_guard', g=.8, mul=(.62, .66, .70)); jacket05(b, nv, dict(fab='wool_olive', g=.5, mul=(.5, .5, .5)), dict(nv, mul=(.42, .44, .47)), 330, 200, jedit=puff(.018), tedit=both(puff(.010), cutbelow(-.56, .03))); boots(b, leather, .32); b.hands(dict(fab='glove_black', mul=(1.4, 1.4, 1.4)), .004); b.surface(); z = b.z('spine04') - .04
    sws(b, webbing=webw, brass=brass, pouch=dict(leather), steel=steel((.23, .25, .27)), dark=dict(mul=(.06, .06, .06)), scarf=dict(fab='wool_olive', size=.4, mul=(.62, .62, .66), fn=lambda g, x, y: g * (.75 + .5 * (y % 8 < 5))[..., None]), edge=dict(fab='canvas_olive', size=.6, mul=(.95, .46, .18)), oedge=dict(fab='canvas_olive', size=.6, mul=(.75, .62, .24))); hg.vest(b, b.sheet(dict(fab='canvas_olive', mul=(1.25, .60, .22), fn=PLATES)), 'edge', z + .10, b.z('spine01') + .015, .044); K = b.sheet(dict(fab='canvas_olive', mul=(.85, .70, .28), fn=lambda g, u, v: g * (1 + .14 * np.sin(u * 40 + v * 5))[..., None]))
    belt(b, z, .05, 'webbing', off=.014); holster(b, z + .03, 'pouch')
    for a in (40, -36): pouch(b, z, a, (.08, .05, .13), 'pouch')
    m = b.mask(hg.lens_paint(*LENS)); b.kit(); hg.steel_helmet(b, 'steel', 'dark'); hg.goggles(b, m, 'dark'); hg.wrap(b, 'scarf')
    b.kit(); hg.steel_helmet(b, 'steel', 'dark'); hg.goggles(b, m, 'dark', up=True); hg.wrap(b, 'scarf'); hg.chinstrap(b, 'dark')
    b.kit(); hg.hood(b, K, 'oedge', 1.04); hg.goggles(b, m, 'dark'); hg.wrap(b, 'scarf', -.080)
def hostage_m(b): split01(b, dict(fab='shirt_white', g=.55, mul=(1.05, 1.03, .98), dirt=.12), dict(fab='suit_grey', g=.7, mul=(.75, .73, .7)), tedit=puff(.024, z1=-.70)); fill(b); shoes(b); b.hands(); b.surface(); sws(b, leather=leather, brass=brass, rope=dict(fab='canvas_olive', size=.2, mul=(1.3, 1.15, .9))); belt(b, b.waist - .012, .032, 'leather'); b.kit(); hg.sack(b, b.sheet(SACK), 'rope')
SACK = dict(fab='canvas_olive', rep=2.4, mul=(.92, .80, .62), fn=lambda g, u, v: g * (1 + .13 * np.sin(u * 38 + np.sin(v * 9) * 2) + .10 * np.sin(v * 21 + u * 9))[..., None] * (1 - .5 * np.exp(-((v - .12) / .035) ** 2))[..., None])
F = dict(sex='female', age=.2, muscle=.45, weight=.45); LEGS = (160, 32, 48, 64); ARMS = (208, 32, 112, 64)
def hostage_f(b): p = mh.cloth(SY + 'female_elegantsuit01', b.v); c = comps(p); fill(b, None, ARMS, .13, .035); b.add(sub(p, c[0], 'blouse'), CL, 420, dict(mul=(1.0, .95, .9), sat=.7)); b.add(sub(p, c[1], 'skirt'), CL, 120, dict(mul=(1.1, 1.1, 1.1))); b.skinpart(lambda q, w: q[2] < b.z('lowerleg01.L') + .16, LEGS, 170, dict(mul=(.86, .78, .72))); b.add(mh.cloth('shoes01/clothes/toigo_flats', b.v), FEET, 90, dict(mul=(.3, .25, .25), sat=.3)); b.hands(); b.surface(); sws(b, rope=dict(fab='canvas_olive', size=.2, mul=(1.3, 1.15, .9))); b.kit(); hg.sack(b, b.sheet(SACK), 'rope')
def guest_f(b):
    b.add(mh.cloth('dress01/clothes/toigo_halter_dress_midi', b.v), CL, 420, dict(sat=.9, mul=(.55, .5, .55)), edit=longer); b.skinpart(lambda q, w: q[2] < b.z('lowerleg01.L') + .05, LEGS, 130, dict(mul=(.9, .82, .76))); b.add(mh.cloth('shoes01/clothes/toigo_flats', b.v), FEET, 90, dict(mul=(.25, .2, .2), sat=.2)); b.hands()
    b.skinpart(lambda q, w: (q[2] > b.z('spine02') - (.30 if q[1] > .02 else -.02) or abs(q[0]) > .24) and q[2] < b.z('neck01') + .03 and abs(q[0]) < b.J['wrist.L____head'][0] + .004, (384, 0, 64, 96), 330, dict(mul=(.84, .78, .74)), off=-.001); b.surface(); sws(b, pearl=dict(mul=(.85, .82, .76), fn=lambda g, x, y: g * (.7 + .4 * (x % 4 < 2))[..., None]), band=black); nk = b.z('neck01'); y = float(b.J['neck01____head'][1]); r = lambda z, k: ell(b, z, .055 + k, .060 + k, y + .004, 12, lambda t: -.030 * math.cos(t)); b.acc.band(r(nk + .012, .004), r(nk + .022, .003), 'pearl', w=wt(('neck', 1)))
    b.kit(); hg.domino(b, b.mask(hg.domino_paint(b, [.10, .06, .07], [.62, .50, .24], 'gold')), 'band'); b.kit(); hg.volto(b, b.mask(hg.volto_paint(b, [.80, .77, .72], [.50, .06, .08], 0)), 'band')
def longer(o):
    lo = min(v.co.z for v in o.data.vertices); z = lo + .35
    for v in o.data.vertices:
        if v.co.z < z: v.co.z = z + (v.co.z - z) * 1.75; v.co.x *= 1 + (z - v.co.z) * .25; v.co.y = v.co.y * (1 + (z - v.co.z) * .35)
def guest_m(b):
    suit(b, SU + 'toigo_suit_with_jacket_and_bowtie', lambda z, n: dict(fab='suit_black', g=.8, mul=(1.2, 1.2, 1.25)) if n > 1000 else dict(sat=.0, mul=(1.0, 1.0, 1.0)), drop=300); shoes(b); b.hands(dict(fab='shirt_white', mul=(1.2, 1.2, 1.15)), .001); b.surface(); sws(b, band=black, star=dict(mul=(.75, .74, .70), fn=lambda g, x, y: np.where((np.hypot(x - 16, y - 16) < 6 + 7 * abs(np.cos(np.arctan2(y - 16, x - 16) * 2.5)))[..., None], g, .05))); b.swimg['star']['full'] = True; medal(b, (.115, -.2, b.z('spine01') + .02), .022, 'star')
    b.kit(); hg.volto(b, b.mask(hg.volto_paint(b, [.82, .80, .76], [.55, .44, .20], 2)), 'band'); b.kit(); hg.domino(b, b.mask(hg.domino_paint(b, [.07, .07, .08], [.55, .45, .20])), 'band')
def priest(b):
    p = mh.cloth('suits02/clothes/donitz_monk_robe', b.v); c = comps(p); s = dict(fab='suit_black', g=.8, mul=(1.5, 1.4, 1.35))
    for q, n in zip(c[:4], (330, 190, 90, 90)): b.add(sub(p, q, 'robe'), CL, n, s)
    shoes(b); b.hands(); a = b.surface(); sws(b, cover=dict(abs=True, fab='uniform_winter', zoom=3.0, mul=(.92, .92, .95), fn=lambda g, x, y: g * (.72 + .34 * y / 32 + .06 * np.sin(x * 1.6))[..., None] * np.where(np.abs(y - 5) < 1, .7, 1)[..., None]), white=dict(fab='shirt_white', size=.6, mul=(1.25, 1.25, 1.2)), sash=dict(fab='suit_black', mul=(2.2, 1.0, 2.0)), gold=gold, edge=dict(fab='suit_black', size=.8, mul=(1.0, .95, .92))); K = b.sheet(dict(fab='suit_black', mul=(1.2, 1.12, 1.08), fn=lambda g, u, v: g * (1 + .16 * np.sin(u * 40 + v * 5))[..., None]))
    nk = b.z('neck01'); y = float(b.J['neck01____head'][1]); a.band(ell(b, nk + .012, .068, .076, y + .006, 10, lambda t: -.025 * math.cos(t)), ell(b, nk + .042, .064, .072, y + .004, 10, lambda t: -.022 * math.cos(t)), 'white', w=wt(('neck', 1))); belt(b, b.z('spine04') - .02, .06, 'sash', buckle=None); q = b.surf.ray((0, -.6, b.z('spine01') - .06), (0, 1, 0))[0] + Vector((0, -.01, 0)); a.box(q, (1, 0, 0), (0, -1, 0), (0, 0, 1), (.012, .006, .075), 'gold'); a.box(q + Vector((0, 0, .015)), (1, 0, 0), (0, -1, 0), (0, 0, 1), (.045, .006, .012), 'gold')
    b.kit(); hg.hood(b, K, 'edge', 1.04, opening=(36, 46, 38), droop=.012)

O = lambda make, hd, **k: dict(make=make, heads=hd, body={**M, **k.pop('body', {})}, skin=k.pop('skin', SKM), **k)
BM = ['m8', 'm9'] # balaclavas
def kits(n, heads, seq=None): return [f'{heads[i % len(heads)]}:{k}' for i, k in enumerate(seq or range(n))]
# 'head:kit' for face = 0, 1, 2 ...
OUTFITS = dict(
    office_guard=O(office_guard, kits(3, BM, [0, 1, 0, 1, 2, 0])), soldier=O(soldier, kits(4, BM)), winter=O(winter, kits(4, BM)), castle=O(castle, kits(4, BM)), naval=O(naval, kits(3, BM)), officer=O(officer, ['m8:0', 'm9:1', 'm9:0'], body=dict(weight=.6, age=.5)),
    suit=O(suit_b, ['m0', 'm7', 'm1', 'm2', 'm4']), suit_grey=O(suit_g, ['m2', 'm1', 'm7', 'm3'], body=dict(weight=.6, age=.45)), king=O(king, ['m6:0'], body=dict(weight=.64, age=.6)), waiter=O(waiter, ['m4', 'm0', 'm1', 'm4:0', 'm0:0', 'm3:0']),
    gunman=O(gunman, ['m8:0', 'm9:1', 'm8:2', 'm9', 'm8:3']), engineer=O(engineer, ['m8:0', 'm3:1', 'm9:2', 'm1:1']), hostage_m=O(hostage_m, ['m8:0', 'm3', 'm8:0', 'm0', 'm8:0']), hostage_f=O(hostage_f, ['m8:0', 'f1', 'f2', 'f0', 'm8:0'], body=F, skin=SKF, height=1.69),
    guest_m=O(guest_m, ['m2:0', 'm7:1', 'm1:0', 'm3:1', 'm0:0'], body=dict(weight=.58, age=.45)), guest_f=O(guest_f, ['f1:0', 'f2:1', 'f0:0', 'f1:1'], body=F, skin=SKF, height=1.70), priest=O(priest, ['m2:0', 'm7:0'], body=dict(age=.6)))
