"""Helmets, hoods, masks, goggles: parametric pieces that go on a head. Each takes the outfit builder `b` and adds to the current kit `b.hat`.
Angles run round the head: 0 = face, positive = his left. Heights are relative to the brow line."""
import math
import numpy as np
from mathutils import Vector
import mh
HEAD = mh.BONES.index('head'); NECK = mh.BONES.index('neck'); CHEST = mh.BONES.index('chest')
def wt(*p): w = np.zeros(len(mh.BONES)); [w.__setitem__(mh.BONES.index(k), v) for k, v in p]; return w
WH = wt(('head', 1.0))
def skull(b): return b.z('eye.L') + .030, float(b.J['head____head'][1]) + .003
def dome(b, sw, z0, rx, ry, y, clear, prof=((0, 1), (.36, 1.0), (.66, .86), (.88, .55)), lift=None, n=14, w=WH):
    """A rounded shell from height z0 (relative to the brow) to `clear` above the top of the skull. prof: (height, radius) pairs."""
    z, _ = skull(b); H = b.crown + clear - z - z0; R = [ell(z + z0 + H * t, rx * r, ry * r, y, n, (lambda a, t=t: lift(a) * (1 - t) ** 2) if lift else None) for t, r in prof]; abs_ = b.swimg.get(sw, {}).get('abs') or sw.startswith('sheet'); h = b.hat
    for i in range(len(R) - 1): h.band(R[i], R[i + 1], sw, w=w, v=(prof[i][0], prof[i + 1][0]) if abs_ else None)
    c = h.pt((0, y, z + z0 + H), w); ii = [h.pt(p, w) for p in R[-1]]
    for k in range(n): j = (k + 1) % n; h.face((ii[k], ii[j], c), sw, [(k / n, prof[-1][0]), ((k + 1) / n, prof[-1][0]), ((k + .5) / n, 1)] if abs_ else [(R[-1][k].x + .1, R[-1][k].y + .1), (R[-1][j].x + .1, R[-1][j].y + .1), (.1, .1 + y)])
    return R, H
def ell(z, rx, ry, cy, n=14, lift=None, a0=0.0, a1=2 * math.pi, closed=True):
    P = []
    for k in range(n): a = a0 + (a1 - a0) * k / (n if closed else n - 1); P.append(Vector((math.sin(a) * rx, cy - math.cos(a) * ry, z + (lift(a) if lift else 0))))
    return P
def neckw(b):
    zh = b.z('head'); zn = b.z('neck01')
    def f(p):
        t = max(0, min(1, (p.z - zn - .02) / (zh + .02 - zn - .02))); return wt(('chest', max(0, 1 - 2 * t)), ('neck', 1 - abs(2 * t - 1)), ('head', max(0, 2 * t - 1)))
    return f

def tube(b, c, axis, r, h, side, cap, n=8, w=WH, r2=None, both=False):
    ax = Vector(axis).normalized(); x = ax.orthogonal().normalized(); y = ax.cross(x); c = Vector(c); q = lambda k, rr, t: c + (x * math.cos(2 * math.pi * k / n) + y * math.sin(2 * math.pi * k / n)) * rr + ax * t; a = b.hat
    lo = [q(k, r, 0) for k in range(n)]; hi = [q(k, r2 or r, h) for k in range(n)]; a.band(lo, hi, side, w=w); m = a.pt(c + ax * h, w); i = [a.pt(p, w) for p in hi]; u = [(.5 + .5 * math.cos(2 * math.pi * k / n), .5 + .5 * math.sin(2 * math.pi * k / n)) for k in range(n)]
    for k in range(n): j = (k + 1) % n; a.face((i[k], i[j], m), cap, [u[k], u[j], (.5, .5)])

def face_plate(b, sw, az, lo, hi, off=.008, nu=9, nv=5, smooth=0.0, bulge=None, taper=0.0, w=WH, flat=0.0):
    """A sheet over the face. az: half width in degrees. smooth 0..1: from skin-tight to a plain oval shell."""
    zb, y = skull(b); G = []; rx, ry = .078 + off, .100 + off
    for j in range(nv):
        t = j / (nv - 1); row = []
        for i in range(nu):
            u = i / (nu - 1) * 2 - 1; z = zb + lo + (hi - lo) * t; a = math.radians(az * (1 - taper * (1 - t))) * u; d = Vector((math.sin(a), -math.cos(a), 0)); r = b.hs.ray(Vector((0, y, z)) + d * .3, -d); e = 1 / math.sqrt((math.sin(a) / rx) ** 2 + (math.cos(a) / ry) ** 2); s = (Vector((r[0].x, r[0].y - y, 0)).length + off) if r else e; s = s * (1 - smooth) + max(s, e) * smooth
            if bulge: s += bulge(u, t)
            row.append(Vector((0, y, z)) + d * s)
        G.append(row)
    h = b.hat; I = [[h.pt(p, w) for p in row] for row in G]
    for j in range(nv - 1):
        for i in range(nu - 1): h.face((I[j][i], I[j][i + 1], I[j + 1][i + 1], I[j + 1][i]), sw, [(i / (nu - 1), j / (nv - 1)), ((i + 1) / (nu - 1), j / (nv - 1)), ((i + 1) / (nu - 1), (j + 1) / (nv - 1)), (i / (nu - 1), (j + 1) / (nv - 1))])
    return G
def strap(b, z, h, sw, off=.007, a0=55, n=9, grow=0.0):
    """Elastic round the back of the head, from cheek to cheek."""
    zb, y = skull(b); lo, hi = [], []
    for k in range(n):
        a = math.radians(a0 + (360 - 2 * a0) * k / (n - 1)); d = Vector((math.sin(a), -math.cos(a), 0))
        for L, zz in ((lo, z), (hi, z + h)): r = b.hs.ray(Vector((0, y, zb + zz)) + d * .3, -d); s = (Vector((r[0].x, r[0].y - y, 0)).length if r else .09) + off + grow; L.append(Vector((0, y, zb + zz)) + d * s)
    b.hat.band(lo, hi, sw, closed=False, w=WH)

# ---- hard shells
def police_helmet(b, shell, trim, visor, down=True):
    """Round 1970s police helmet: leather neck guard, hinged smoked visor."""
    z, y = skull(b); h = b.hat; y += .006; L = lambda a: -.058 * (.5 - .5 * math.cos(a)) ** .8; P = ((0, .97), (.34, 1.0), (.64, .90), (.87, .62)); R, H = dome(b, shell, .006, .107, .130, y, .026, P, L)
    h.band(ell(z - .004, .1055, .128, y, lift=L), ell(z + .011, .1055, .128, y, lift=L), trim, w=WH)
    g = lambda dz, k: ell(z + dz, .100 + k, .122 + k, y, 7, None, math.radians(105), math.radians(255), False); h.band(g(-.104, -.014), g(-.040, .002), trim, closed=False, w=WH) # neck guard
    n = 9; A = math.radians(80); arc = lambda zz, rx, ry, oy=0, k=1.0: ell(zz, rx, ry, y + oy, n, None, -A * k, A * k, False)
    if down: V = [arc(z - .128, .104, .136, -.012), arc(z - .062, .114, .150, -.008), arc(z + .024, .1125, .139)]
    else: V = [arc(z + .006 + H * t, .107 * r + .009, .130 * r + .012, -.002) for t, r in ((.30, 1.0), (.60, .92), (.86, .68))]
    h.band(V[0], V[1], visor, closed=False, w=WH, v=(0, .5)); h.band(V[1], V[2], visor, closed=False, w=WH, v=(.5, 1))
    if not down: h.band(ell(z + .006 + H * .27, .118, .144, y, n, None, -A, A, False), ell(z + .006 + H * .32, .118, .144, y, n, None, -A, A, False), trim, closed=False, w=WH)
    for s in (1, -1): tube(b, (s * .106, y - .006, z + .026), (s, 0, 0), .016, .009, trim, trim, 6)
def chinstrap(b, sw, wide=.098):
    z, y = skull(b); w = Vector((0, .008, 0)); lo = b.z('head') - .062
    for s in (1, -1): a, c = Vector((s * wide, y - .012, z - .02)), Vector((s * .024, y - .088, lo)); m = Vector((s * .078, y - .045, z - .105)); b.hat.quad(a - w, a + w, m + w, m - w, sw, WH, out=Vector((s, -.3, 0))); b.hat.quad(m - w, m + w, c + w, c - w, sw, WH, out=Vector((s, -.5, 0)))
def steel_helmet(b, shell, dark, k=1.0):
    """A plain steel pot with a flared skirt."""
    z, y = skull(b); h = b.hat; y += .006; L = lambda a: .004 * math.cos(a) - .022 * (.5 - .5 * math.cos(2 * a)) - .010 * (.5 - .5 * math.cos(a)); X, Y = .110 * k, .134 * k
    dome(b, shell, -.004, X, Y, y, .024, ((0, 1.16), (.17, 1.04), (.45, .98), (.70, .83), (.89, .54)), L); h.band(ell(z + .010, X * .96, Y * .96, y, lift=L), ell(z - .004, X * 1.16, Y * 1.16, y, lift=L), dark, w=WH)
def hard_hat(b, shell, dark):
    z, y = skull(b); h = b.hat; dome(b, shell, .006, .101, .125, y, .026, ((0, 1), (.36, .99), (.68, .84), (.88, .54))); P = lambda a: .010 + .032 * max(0, math.cos(a)) ** 2; A = [2 * math.pi * k / 14 for k in range(14)]
    out = [Vector((math.sin(a) * (.100 + P(a)), y - math.cos(a) * (.124 + P(a)), z - .002 - .010 * max(0, math.cos(a)))) for a in A]; h.band(out, ell(z + .008, .101, .125, y), shell, w=WH); h.box((0, y, b.crown + .026), (1, 0, 0), (0, 0, 1), (0, 1, 0), (.024, .010, .15), shell, WH)

# ---- cloth
def hood(b, sw, rim=None, k=1.0, opening=(44, 56, 50), hem=-.185, droop=.0):
    """A hood that is up. k > 1 clears a helmet. `sw` is a sheet."""
    z, y = skull(b); h = b.hat; n = 13; y += .010 * k; f = neckw(b); rows = []; H = b.crown + .020 * k + (.016 if k > 1.08 else 0) - z
    for zz, rx, ry, op in ((hem, .130, .138, 26), (-.115, .108 * k, .126 * k, opening[0]), (-.045, .113 * k, .134 * k, opening[1]), (H * .22, .113 * k, .137 * k, opening[2])): a = math.radians(op); rows.append(ell(z + zz, rx, ry, y, n, (lambda t: -.045 * max(0, math.cos(t))) if zz == hem else None, a, 2 * math.pi - a, False))
    rows.append(ell(z + H * .50, .107 * k, .139 * k, y - .004, n, lambda t: .012 * max(0, math.cos(t)) - droop * max(0, math.cos(t)), 0, 2 * math.pi, False)); rows.append(ell(z + H * .80, .086 * k, .112 * k, y, n, None, 0, 2 * math.pi, False)); V = [0, .16, .38, .62, .78, .92]
    for i in range(5): h.band(rows[i], rows[i + 1], sw, closed=False, wfn=f, v=(V[i], V[i + 1]))
    c = h.pt((0, y + .006, z + H), WH); i = [h.pt(p, WH) for p in rows[-1]]
    for q in range(n - 1): h.face((i[q], i[q + 1], c), sw, [(q / (n - 1), .92), ((q + 1) / (n - 1), .92), ((q + .5) / (n - 1), 1)])
    if rim: # fur or a rolled edge round the opening
        a = math.radians(24); P = [r[0] for r in rows[1:4]] + [Vector((math.sin(a) * .110 * k, y - math.cos(a) * .142 * k, z + H * .43)), Vector((0, y - .146 * k, z + H * .50 + .008 - droop))]; P = P + [Vector((-p.x, p.y, p.z)) for p in P[-2::-1]]; out, inn = [], []
        for p in P: d = Vector((p.x, 0, (p.z - z + .03))).normalized(); out.append(p + d * .017 + Vector((0, .012, 0))); inn.append(p - d * .014 + Vector((0, -.012, 0)))
        m = [(a_ + c_) / 2 + Vector((0, -.022, 0)) for a_, c_ in zip(out, inn)]; h.band(out, m, rim, closed=False, w=WH); h.band(m, inn, rim, closed=False, w=WH)
def wrap(b, sw, top=-.062, bulk=.0):
    """Scarf wound over the nose and round the neck."""
    z, y = skull(b); n = 13; f = neckw(b); ring = lambda dz, off: [Vector((p.x, p.y, p.z)) for p in b.hs.ring(z + dz, n, off, cy=y, far=.3)]; zn = b.z('neck01')
    lo = ell(zn + .000, .094 + bulk, .100 + bulk, y + .012, n, lambda t: -.045 * max(0, math.cos(t))); m1 = ell(zn + .045, .092 + bulk, .108 + bulk, y + .004, n, lambda t: -.018 * max(0, math.cos(t))); mx = lambda P, rx, ry: [p if ((p.x / rx) ** 2 + ((p.y - y) / ry) ** 2) > 1 else e for p, e in zip(P, ell(P[0].z, rx, ry, y, n))]; m2 = mx(ring(-.118, .016), .080, .112); hi = mx(ring(top, .011), .074, .100)
    for q in hi: q.z -= .030 * max(0, (q.y - y) / .1)
    h = b.hat; h.band(lo, m1, sw, wfn=f); h.band(m1, m2, sw, wfn=f); h.band(m2, hi, sw, w=WH)
def sack(b, sw, rope):
    """A cloth bag over the head, tied at the neck. `sw` is a sheet."""
    z, y = skull(b); n = 14; f = neckw(b); H = b.crown + .016 - z; cr = lambda k, p: (lambda a: k * math.sin(a * 5 + p)); wob = lambda P, k, p: [Vector((q.x * (1 + k * math.sin(i * 2.1 + p)), y + (q.y - y) * (1 + k * math.sin(i * 2.1 + p)), q.z)) for i, q in enumerate(P)]
    r = [wob(ell(z - .222, .122, .128, y + .014, n, cr(.012, 0)), .06, 0), ell(z - .172, .070, .078, y + .014, n), wob(ell(z - .128, .102, .130, y - .008, n, cr(.008, 1)), .04, 1), wob(ell(z - .040, .102, .138, y - .012, n), .03, 2), wob(ell(z + H * .42, .097, .126, y - .006, n), .03, 3), wob(ell(z + H * .84, .062, .084, y + .004, n, cr(.008, 2)), .05, 4)]; V = [0, .12, .26, .52, .74, .92]
    for i in range(5): b.hat.band(r[i], r[i + 1], sw, wfn=f, v=(V[i], V[i + 1]))
    c = b.hat.pt((.014, y + .010, z + H * .98), WH); i = [b.hat.pt(p, WH) for p in r[-1]]
    for k in range(n): b.hat.face((i[k], i[(k + 1) % n], c), sw, [(k / n, .92), ((k + 1) / n, .92), ((k + .5) / n, 1)])
    b.hat.band(ell(z - .181, .075, .083, y + .014, n), ell(z - .163, .075, .083, y + .014, n), rope, wfn=f)

# ---- things worn on the face
def lens_paint(col, glass, wide=True):
    def f(u, v):
        e = np.abs(u - .5) * 2; w = np.where(wide, .86, .8); r = ((e / .90) ** 4 + (np.abs(v - .52) / .36) ** 4) if wide else np.minimum((np.hypot((e - .46) / .36, (v - .52) / .40)) ** 2, 9); g = r < 1; edge = (r >= 1) & (r < 1.45); notch = (np.abs(u - .5) < .10) & (v < .34)
        c = np.ones(u.shape + (3,)) * np.array(col); sh = .75 + .5 * v; c *= sh[..., None]; c[edge] *= .55; hi = np.clip(1 - np.abs((u * 1.6 + v * .55) % .8 - .42) / .10, 0, 1) * (v > .45); G = np.array(glass) * (.55 + .9 * v[..., None]) + np.array([.42, .46, .50]) * hi[..., None] * .8; c = np.where((g & ~notch)[..., None], G, c); return np.concatenate([c, np.where(notch & (v < .2), 0, 1)[..., None]], -1)
    return f
def goggles(b, m, band, up=False, grow=.0):
    if up: # pushed up on a helmet
        z, y = skull(b); y += .006; n = 8; A = math.radians(58); g = lambda zz, k: ell(z + zz, .110 + k, .134 + k, y, n, None, -A, A, False); lo, hi = g(.024, .018), g(.070, .010); h = b.hat; I = [[h.pt(p, WH) for p in lo], [h.pt(p, WH) for p in hi]]
        for i in range(n - 1): h.face((I[0][i], I[0][i + 1], I[1][i + 1], I[1][i]), m, [(i / (n - 1), 0), ((i + 1) / (n - 1), 0), ((i + 1) / (n - 1), 1), (i / (n - 1), 1)])
        B = lambda zz: ell(z + zz, .1165, .1405, y, 9, None, A, 2 * math.pi - A, False); h.band(B(.032), B(.054), band, closed=False, w=WH)
    else: face_plate(b, m, 62, -.066, .004, .013 + grow, 9, 3, 1.0, lambda u, t: .010 * (1 - u ** 4) - (.004 if t in (0, 1) else 0)); strap(b, -.050, .026, band, .006 + grow)
def gasmask(b, m, rubber, lens, can, side=0):
    """Full-face rubber mask with two round lenses and a screw-on filter."""
    B = lambda u, t: .020 * math.exp(-(u / .34) ** 2) * math.exp(-((t - .22) / .22) ** 2)
    G = face_plate(b, m, 76, -.150, .022, .010, 11, 7, .55, B, .22); z, y = skull(b)
    for s in (1, -1): e = b.J['eye.%s____head' % ('L' if s > 0 else 'R')]; tube(b, (e[0] * 1.10, e[1] - .020, e[2] + .000), (s * .28, -1, -.04), .0275, .016, rubber, lens, 10)
    if side: tube(b, (side * .050, y - .094, z - .112), (side * .72, -.68, -.16), .040, .050, can, can, 10, r2=.040)
    else: tube(b, (0, y - .118, z - .112), (0, -1, -.35), .030, .016, rubber, rubber, 8); tube(b, (0, y - .133, z - .118), (0, -1, -.35), .043, .052, can, can, 10)
    strap(b, -.055, .018, rubber, .005, 70); strap(b, .008, .018, rubber, .005, 70)
def gas_paint(u, v):
    e = np.abs(u - .5) * 2; c = np.ones(u.shape + (3,)) * np.array([.105, .110, .095]); c *= (.72 + .55 * v)[..., None]; r = np.minimum((np.hypot((u - .5) * 6.0, (v - .22) * 4.0)), 2); c *= (1 + .55 * np.exp(-((r - .75) / .12) ** 2))[..., None]; c *= (1 - .45 * np.exp(-((e - .93) / .03) ** 2))[..., None]; rib = np.exp(-((np.abs(e - .62) - .0) / .03) ** 2) * (v < .5); c *= (1 + .5 * rib)[..., None]; c += (.10 * np.exp(-((u - .42) / .05) ** 2 - ((v - .86) / .06) ** 2))[..., None]; return np.concatenate([c, np.ones(u.shape + (1,))], -1)
def respirator(b, m, rubber, can):
    face_plate(b, m, 44, -.142, -.030, .012, 7, 5, .5, lambda u, t: .018 * math.exp(-(u / .5) ** 2) * math.exp(-((t - .35) / .3) ** 2), .10); z, y = skull(b)
    for s in (1, -1): tube(b, (s * .040, y - .094, z - .098), (s * .85, -.52, -.12), .030, .024, can, can, 9)
    strap(b, -.090, .016, rubber, .006, 45); strap(b, -.010, .016, rubber, .006, 60)
def resp_paint(u, v): c = np.ones(u.shape + (3,)) * np.array([.13, .13, .13]); c *= (.7 + .6 * v)[..., None]; r = np.hypot((u - .5) * 3, (v - .42) * 2.4); c *= (1 + .6 * np.exp(-((r - .42) / .07) ** 2))[..., None]; c = np.where((np.abs(v - .42) < .16)[..., None] & (np.abs(u - .5) < .1)[..., None] & ((v * 40).astype(int) % 2 == 0)[..., None], c * .5, c); lo = v > .97 - 1.1 * np.abs(u - .5); return np.concatenate([c, np.where(lo, 0, 1)[..., None]], -1)
def weldmask(b, m, band):
    """Fibre shield, down."""
    z, y = skull(b); n = 9; A = math.radians(88); R = [ell(z - .175, .088, .128, y - .010, n, lambda a: -.018 * math.cos(a), -A, A, False), ell(z - .080, .104, .152, y - .008, n, None, -A, A, False), ell(z + .040, .106, .150, y - .006, n, None, -A, A, False), ell(z + .080, .092, .124, y - .004, n, lambda a: .012 * math.cos(a), -A, A, False)]; h = b.hat; I = [[h.pt(p, WH) for p in r] for r in R]; V = [0, .36, .80, 1]
    for j in range(3):
        for i in range(n - 1): h.face((I[j][i], I[j][i + 1], I[j + 1][i + 1], I[j + 1][i]), m, [(i / (n - 1), V[j]), ((i + 1) / (n - 1), V[j]), ((i + 1) / (n - 1), V[j + 1]), (i / (n - 1), V[j + 1])])
    strap(b, -.005, .030, band, .008, 85)
def weld_paint(u, v):
    rng = np.random.default_rng(4); e = np.abs(u - .5) * 2; c = np.ones(u.shape + (3,)) * np.array([.17, .125, .085]); c *= (.75 + .4 * v + .10 * (rng.random(u.shape) - .5))[..., None]; win = (e < .36) & (np.abs(v - .60) < .095); fr = (e < .46) & (np.abs(v - .60) < .145); c[fr] = [.20, .20, .19]; c[win] = [.015, .03, .02]; c[win & (np.abs((u + v * .4) - .70) < .03)] = [.12, .22, .16]; c *= (1 - .35 * (rng.random(u.shape) > .97))[..., None]
    for sx in (.24, .76): c[np.hypot(u - sx, (v - .60)) < .02] = [.35, .33, .28]
    return np.concatenate([c, np.ones(u.shape + (1,))], -1)

# ---- the masked banquet
def eyeholes(b, az, lo, hi, w=.25, h=.0125, slant=.25):
    z, y = skull(b); e = b.J['eye.L____head']; a = math.degrees(math.atan2(e[0], -(e[1] - .010 - y))); uc = a / az / 2; vc = (e[2] - z - lo) / (hi - lo); hw = 14.5 / az / 2; hh = h / (hi - lo)
    def f(u, v): d = np.abs(u - .5) - uc; q = (d / hw); vv = (v - vc - slant * hh * q) / hh; return (np.abs(q) < 1) & (np.abs(vv) < (1 - q * q) ** .5 if True else 0), np.hypot(q, vv)
    def g(u, v):
        d = np.abs(u - .5) - uc; q = d / hw; vv = (v - vc - slant * hh * q) / hh; r = np.hypot(q, vv); return r < 1, r
    return g
def domino_paint(b, col, trim, pattern=None, az=66, lo=-.080, hi=.026):
    E = eyeholes(b, az, lo, hi); trim = np.array(trim)
    def f(u, v):
        e = np.abs(u - .5) * 2; hole, r = E(u, v); low = .06 + .30 * np.clip((e - .16) / .22, 0, 1) ** .7 + .12 * np.clip((e - .6) / .4, 0, 1); top = .97 - .16 * np.clip((.22 - e) / .22, 0, 1) - .10 * np.clip((e - .8) / .2, 0, 1); inside = (v > low) & (v < top); d = np.minimum(np.minimum(v - low, top - v), 1); c = np.ones(u.shape + (3,)) * np.array(col); c *= (.72 + .5 * v)[..., None]
        if pattern == 'gold': s = np.sin(e * 22 + np.sin(v * 13) * 2.4) * np.cos(v * 17 + e * 5); c = np.where((s > .45)[..., None], trim * .85, c)
        if pattern == 'split': c = np.where((u > .5)[..., None], c, c * np.array([.25, .22, .25]))
        c = np.where(((d < .075) | ((r > 1) & (r < 1.38)))[..., None], trim * (.7 + .5 * v)[..., None], c); return np.concatenate([c, (inside & ~hole).astype(float)[..., None]], -1)
    return f
def domino(b, m, band, az=66, lo=-.080, hi=.026): face_plate(b, m, az, lo, hi, .0065, 11, 6, .18); strap(b, -.034, .010, band, .004, 52)
def volto_paint(b, col, trim, style=0, az=70, lo=-.150, hi=.030):
    E = eyeholes(b, az, lo, hi, h=.0115); trim = np.array(trim)
    def f(u, v):
        e = np.abs(u - .5) * 2; hole, r = E(u, v); low = .30 * np.clip((e - .45) / .55, 0, 1) ** 1.6; top = 1 - .10 * e ** 2; c = np.ones(u.shape + (3,)) * np.array(col); c *= (.70 + .42 * v)[..., None]; c *= (1 - .30 * np.clip((e - .6) / .4, 0, 1))[..., None]; lip = np.hypot((u - .5) / .115, (v - .205) / .042) < 1; seam = np.abs(v - .205) < .008
        c *= (1 - .30 * np.exp(-((e - .10) / .035) ** 2) * (v > .33) * (v < .62))[..., None]; c *= (1 - .35 * np.exp(-(r - 1).clip(0) ** 2 / .10))[..., None]; c = np.where((lip & ~seam)[..., None], trim if style else c * np.array([.62, .30, .28]), c); c = np.where((lip & seam)[..., None], c * .3, c)
        if style == 1: s = np.sin(e * 16 + np.sin(v * 16) * 1.8); c = np.where(((s > .72) & (v > .72))[..., None], trim, c); c = np.where((np.abs(u - .5) < .012)[..., None] & (v > .45)[..., None], trim, c)
        if style == 2: c = np.where((np.abs(np.abs(u - .5) - .19) < .016)[..., None] & (v < .52)[..., None], trim, c)
        edge = np.minimum(v - low, top - v); c = np.where((edge < .035)[..., None], trim * .8, c); return np.concatenate([c, ((v > low) & (v < top) & ~hole).astype(float)[..., None]], -1)
    return f
def volto(b, m, band, az=70, lo=-.150, hi=.030): face_plate(b, m, az, lo, hi, .008, 11, 9, .30); strap(b, -.030, .012, band, .004, 62)

# ---- on the shoulders
def cape(b, sw, inner=None, length=.34, n=18, flare=.05, folds=.012, neck=.105, acc=None, off=.030):
    """Rain cape or cowl: lies on the shoulders and hangs over the upper arms. `sw` is a sheet."""
    a = acc or b.acc; nk = b.z('neck01'); y = float(b.J['neck01____head'][1]); R = [ell(nk + .020, neck, neck * 1.05, y + .010, n, lambda t: -.050 * max(0, math.cos(t)))]; T = (.16, .45, .75, 1.0)
    for i, t in enumerate(T):
        z = nk - length * t; q = b.surf.ring(z, n, off + flare * t, xmax=.17 + .16 * t); row = []
        for k, p in enumerate(q): an = 2 * math.pi * k / n; f = 1 + folds * t * 3 * math.sin(an * 4.5 + .7); row.append(Vector((p.x * f, p.y * f, z + .012 * t * math.sin(an * 3 + 1))))
        R.append(row)
    V = [1.0] + [1 - t for t in T]
    for i in range(len(R) - 1): a.band(R[i + 1], R[i], sw, v=(V[i + 1], V[i]))
    if inner: a.band(R[-2], R[-1], inner)
def vest(b, sw, edge, z0, z1, off=.036, w=.150, top=None, n=16):
    """Ballistic or life vest: a belt of plates round the ribs, a panel front and back, wide shoulder straps. `sw` is a sheet: left half front, right half back."""
    a = b.acc; y0 = float(b.J['spine01____head'][1]); top = top or b.z('neck01') - .10; Z = [z0, (z0 + z1) / 2, z1]; rows = []
    for z in Z: # smooth out the folds underneath
        r = b.surf.ring(z, n, off, xmax=.185); r = [(r[k - 1] + r[k] * 2 + r[(k + 1) % n]) / 4 for k in range(n)]; [p.__setitem__(2, z) for p in r]; rows.append(r)
    uv = lambda k, z: ((.25 + (((k + n / 2) % n) - n / 2) / n) % 1, (z - z0) / (top - z0)); I = [[a.pt(p) for p in r] for r in rows]
    for j in range(2):
        for k in range(n):
            u0 = uv(k, Z[j])[0]; u1 = u0 + 1 / n; a.face((I[j][k], I[j][(k + 1) % n], I[j + 1][(k + 1) % n], I[j + 1][k]), sw, [(u0, uv(0, Z[j])[1]), (u1, uv(0, Z[j])[1]), (u1, uv(0, Z[j + 1])[1]), (u0, uv(0, Z[j + 1])[1])])
    inn = b.surf.ring(z0, n, .004, xmax=.185); a.band([Vector((p.x, p.y, z0 - .002)) for p in inn], rows[0], edge); inn = b.surf.ring(z1 + .004, n, .004, xmax=.185); a.band(rows[2], inn, edge)
    for s in (-1, 1): # s = -1 front
        cols = 5; G = []
        for z, ww in ((z1 - .004, w), ((z1 + top) / 2, w * .86), (top, w * .80)):
            row = []
            for c in range(cols):
                x = (c / (cols - 1) * 2 - 1) * ww * (1 if s < 0 else -1); r = b.surf.ray((x, s * .6, z), (0, -s, 0)); row.append(Vector((x, (r[0].y if r else y0) + s * off * (.9 if 0 < c < cols - 1 else .75), z)))
            G.append(row)
        J = [[a.pt(p) for p in r] for r in G]; base = 0 if s < 0 else .5
        for j in range(2):
            for c in range(cols - 1): va, vb = uv(0, G[j][0].z)[1], uv(0, G[j + 1][0].z)[1]; ua, ub = base + (.08 + .84 * c / (cols - 1)) * .5, base + (.08 + .84 * (c + 1) / (cols - 1)) * .5; a.face((J[j][c], J[j][c + 1], J[j + 1][c + 1], J[j + 1][c]), sw, [(ua, va), (ub, va), (ub, vb), (ua, vb)])
        rim = [r[0] for r in G] + G[2][1:-1] + [r[-1] for r in G[::-1]]; ins = [p + Vector((0, -s * off * .72, 0)) for p in rim]; a.band(ins, rim, edge, closed=False); a.band(rim, ins, edge, closed=False)
    nk = b.z('neck01')
    for s in (1, -1): a.ribbon([(s * w * .60, -.3, top - .02), (s * w * .64, -.2, top + .05), (s * w * .66, -.05, nk - .01), (s * w * .66, .05, nk - .01), (s * w * .62, .2, top + .05), (s * w * .60, .3, top - .02)], .066, edge, .014)
