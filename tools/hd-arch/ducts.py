"""python3 tools/hd-arch/ducts.py <mission.json from export.mts> [--npz out.npz]    Builds the ducts of a mission as they are seen from inside, works out how light spreads in them, and writes public/hd/arch/<mission>.bin.
Metres, y up, as in the game. The sheet stands where the game's walls stand (within 6 mm); ribs stay within the 35 mm of the classic ones and there are none on the floor. Nothing here is asked for collision."""
import numpy as np, json, sys, os, gzip, math, struct
sys.dont_write_bytecode = True   # such files hold the folder they were made in
import stories
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); F = np.float32
SHEET, CLEAT, FRAME, SEAL, BOLT, RUBBER, DUST, CABLE, PAINT, HOLE, CARD = range(11)   # kinds of surface, read by src/core/hd/arch.ts
E3 = np.eye(3)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))

class Mesh:
    def __init__(s): s.p, s.n, s.i, s.a, s.b, s.uv, s.c = [], [], [], [], [], [], 0
    def add(s, p, n, i, cls, seg, rand=0.5, ao=1.0, jd=1.0, wet=0.0, uv=None):
        p = np.asarray(p, float).reshape(-1, 3); n = unit(np.asarray(n, float).reshape(-1, 3)); k = len(p); f = lambda x: np.broadcast_to(np.asarray(x, float), (k,)) * 255
        s.p.append(p); s.n.append(n); s.i.append(np.asarray(i).reshape(-1) + s.c); s.a.append(np.stack([np.full(k, cls), np.full(k, seg), f(rand), f(ao)], 1).clip(0, 255).round().astype(np.uint8)); s.b.append(np.stack([f(jd), f(wet), f(0), f(0)], 1).clip(0, 255).round().astype(np.uint8)); s.uv.append(np.zeros((k, 2)) if uv is None else np.asarray(uv, float).reshape(-1, 2)); s.c += k
    def grid(s, P, N, cls, seg, mask=None, **kw):
        """P: rows x cols x 3; faces turn to N"""
        h, w = P.shape[:2]; q = np.arange(h * w).reshape(h, w); a, b, c, d = q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]; t = np.stack([a, b, c, a, c, d], -1); fn = np.cross(P[:-1, 1:] - P[:-1, :-1], P[1:, 1:] - P[:-1, 1:]); flip = (fn * N[:-1, :-1]).sum(-1) < 0; t[flip] = t[flip][:, [0, 2, 1, 3, 5, 4]]
        if mask is not None: t = t[mask]
        t = t.reshape(-1, 3); kw = {k: (np.asarray(v).reshape(-1) if k != 'uv' and np.ndim(v) > 0 else v) for k, v in kw.items()}
        if mask is not None:
            use = np.unique(t); m = np.zeros(h * w, int); m[use] = np.arange(len(use)); t = m[t]; P, N = P.reshape(-1, 3)[use], N.reshape(-1, 3)[use]; kw = {k: (np.asarray(v)[use] if np.ndim(v) > 0 else v) for k, v in kw.items()}
        s.add(P, N, t, cls, seg, **kw)
    def all(s):
        if not s.p: return np.zeros((0, 3)), np.zeros((0, 3)), np.zeros(0, int), np.zeros((0, 4), np.uint8), np.zeros((0, 4), np.uint8), np.zeros((0, 2))   # a mission without webs and paper
        return tuple(np.concatenate(x) for x in (s.p, s.n, s.i, s.a, s.b, s.uv))

class Duct:
    def __init__(s, J):
        s.J = J; s.m = Mesh(); s.cards = Mesh(); s.rng = np.random.default_rng(7); s.panels = []; s.flats = []
        s.Fmin = np.array([f['min'] for f in J['faces']]); s.Fmax = np.array([f['max'] for f in J['faces']]); s.Fn = np.array([f['n'] for f in J['faces']])
        s.segs = []   # convex boxes: first the runs, then what is left of the volumes (collars)
        vents = [(np.array(v['min']), np.array(v['max'])) for v in J['vents']]; left = list(range(len(vents)))
        for r in J['runs']:
            for a, b in zip(r['pts'][:-1], r['pts'][1:]):
                a, b = np.array(a, float), np.array(b, float); d = b - a; ax = int(np.argmax(abs(d))); h = r['size'] / 2; lo, hi = np.minimum(a, b) - [h, 0, h], np.maximum(a, b) + [h, r['size'], h]
                k = [i for i in left if abs(vents[i][0] - lo).max() < 2e-3 and abs(vents[i][1] - hi).max() < 2e-3]; [left.remove(i) for i in k[:1]]
                L = abs(d[ax]); o = a[ax]; sg = np.sign(d[ax]); s.segs.append(dict(lo=lo, hi=hi, ax=ax, run=True, joints=[o + sg * t for t in np.arange(1, L, 1.5)] if ax != 1 else [o + sg * t for t in np.arange(.75, L, 1.5)]))
        for i in left: lo, hi = vents[i]; s.segs.append(dict(lo=lo, hi=hi, ax=int(np.argmax(hi - lo)) if (hi - lo).max() > 1.3 else 1, run=False, joints=[]))
        s.out = [np.array(g['pos']) for g in J['grates'] if g['room'] and g['room']['sky']]; s.holes = []
    def real(s, k, sg, coord, p, pad=1e-4):
        """is there a wall with this normal at these places?"""
        f = (abs(s.Fn[:, k] - sg) < .01) & (abs(s.Fmin[:, k] - coord) < 2e-3); a, b = s.Fmin[f], s.Fmax[f]; o = [x for x in range(3) if x != k]; p = np.asarray(p)[..., None, :]; return ((p[..., o] > a[:, o] - pad) & (p[..., o] < b[:, o] + pad)).all(-1).any(-1)
    def wet(s, p): return sum((np.exp(-(np.linalg.norm(p - o, axis=-1) / 1.0) ** 2) for o in s.out), np.zeros(p.shape[:-1])).clip(0, 1)
    def walls(s, S, ends=True):
        for k in range(3):
            if k == S['ax'] and not ends: continue
            for sg in (1, -1): yield k, sg, (S['lo'] if sg > 0 else S['hi'])[k]
    # ---- sheet
    def relief(s, rnd, kind, L, w):
        A = rnd.choice([-1, 1]) * rnd.uniform(.0035, .0055); four = [(rnd.uniform(.0006, .0017), rnd.integers(1, 4), rnd.integers(1, 3), rnd.uniform(0, 6.28), rnd.uniform(0, 6.28)) for _ in range(4)]
        dents = [(rnd.uniform(.12, L - .12), rnd.uniform(.12, w - .12), rnd.uniform(.022, .085), rnd.choice([-1, -1, 1])) for _ in range(rnd.integers(2, 6))] if min(L, w) > .4 else []
        if kind == 'floor' and L > .4: dents += [(x, w * (.33 if i % 2 else .67) + rnd.normal(0, .02), rnd.uniform(.05, .09), -1) for i, x in enumerate(np.arange(.15, L - .1, .24))]
        beads = np.arange(L / 5, L - .05, L / 5) if kind == 'ceil' and L > .8 else []
        def h(p, q):
            e = smooth(np.minimum(p, L - p) / .07) * smooth(np.minimum(q, w - q) / .07); o = 0
            for a, m, n, x, y in four: o = o + a * np.sin(math.pi * m * p / L + x * .3) * np.sin(math.pi * n * q / w + y * .3) * 1.4
            if kind != 'ceil' and L > .8 and w > .8:
                x, y = 1 - abs(2 * p / L - 1), 1 - abs(2 * q / w - 1); t = .012; o = o + A * (-t * np.log(np.exp(-np.minimum(x / t, 60)) + np.exp(-np.minimum(y / t, 60))))
            for c in beads: o = o + .0052 * np.exp(-((p - c) / .0085) ** 2) * smooth((np.minimum(q, w - q) - .05) / .05)
            for x, y, r, g in dents: d2 = ((p - x) ** 2 + (q - y) ** 2) / r ** 2; o = o + g * r * .055 * np.exp(-d2 * 1.6)
            return o * e
        return h, beads
    def level(s, h, k, sg, co, j0, lv):
        """the same relief, pressed flat where a cover is screwed on"""
        fl = [(c, a, b) for (K, c, a, b) in s.flats if K == (k, sg, round(co, 3))]
        if not fl: return h
        def g(p, q):
            o = h(p, q)
            for c, a, b in fl: o = o * smooth(np.maximum(abs(p + j0 - c[0]) - a, abs(q + lv - c[1]) - b) / .07)
            return o
        return g
    def sheet(s, i):
        S = s.segs[i]; ax = S['ax']; m = s.m
        for k, sg, co in s.walls(S):
            u, v = (ax, 3 - ax - k) if k != ax else [x for x in range(3) if x != k]; lo, hi = S['lo'], S['hi']; f = (abs(s.Fn[:, k] - sg) < .01) & (abs(s.Fmin[:, k] - co) < 2e-3); cu = set([lo[u], hi[u]]) | {x for x in np.concatenate([s.Fmin[f][:, u], s.Fmax[f][:, u]]) if lo[u] < x < hi[u]}; cv = set([lo[v], hi[v]]) | {x for x in np.concatenate([s.Fmin[f][:, v], s.Fmax[f][:, v]]) if lo[v] < x < hi[v]}
            js = sorted([lo[u], *([j for j in S['joints'] if lo[u] + .02 < j < hi[u] - .02] if k != ax else []), hi[u]]); kind = 'floor' if (k, sg) == (1, 1) else 'ceil' if (k, sg) == (1, -1) else 'wall'
            for j0, j1 in zip(js[:-1], js[1:]):
                rnd = np.random.default_rng(abs(hash((round(j0 * 100), k, sg, round(co * 100), i))) % 2 ** 32); L, w = j1 - j0, hi[v] - lo[v]; h, beads = s.relief(rnd, kind, L, w); h = s.level(h, k, sg, co, j0, lo[v]); st = .042; hu = [hc[u] + d for hk, hc, hr in s.holes if hk == (k, sg, round(co, 3)) for d in (-hr, hr)]; hv = [hc[v] + d for hk, hc, hr in s.holes if hk == (k, sg, round(co, 3)) for d in (-hr, hr)]; cu |= {x for x in hu if j0 < x < j1}; cv |= {x for x in hv if lo[v] < x < hi[v]}; tone = rnd.random(); s.panels.append((k, sg, co, u, v, j0, j1, lo[v], hi[v], h, tone, i))
                gu = sorted({round(x, 4) for x in [*np.linspace(j0, j1, max(2, int(L / st) + 1)), *[x for x in cu if j0 <= x <= j1], *[j0 + c + d for c in beads for d in (-.016, -.010, -.005, 0, .005, .010, .016)]]}); gv = sorted({round(x, 4) for x in [*np.linspace(lo[v], hi[v], max(2, int(w / st) + 1)), *cv]}); thin = lambda g, keep: np.array([x for n, x in enumerate(g) if n == 0 or n == len(g) - 1 or x in keep or min(abs(x - y) for y in keep) > .012])
                kp = {round(x, 4) for x in cu} | {round(j0 + c + d, 4) for c in beads for d in (-.016, -.010, -.005, 0, .005, .010, .016)}; gu = thin(gu, kp | {gu[0]}); gv = thin(gv, {round(x, 4) for x in cv}); 
                U, V = np.meshgrid(gu, gv, indexing='ij'); P = np.zeros(U.shape + (3,)); P[..., u] = U; P[..., v] = V; P[..., k] = co; mid = (P[:-1, :-1] + P[1:, 1:]) / 2; ok = s.real(k, sg, co, mid)
                for q in range(i):   # the corner of two runs belongs to the first
                    T = s.segs[q]
                    if abs((T['lo'] if sg > 0 else T['hi'])[k] - co) < 2e-3: o = [u, v]; ok &= ~((mid[..., o] > T['lo'][o]) & (mid[..., o] < T['hi'][o])).all(-1)
                for hk, hc, hr in s.holes:
                    if hk == (k, sg, round(co, 3)): ok &= ~((abs(mid[..., u] - hc[u]) < hr) & (abs(mid[..., v] - hc[v]) < hr))
                if not ok.any(): continue
                p, q, e = U - j0, V - lo[v], .0015; H = h(p, q); N = np.zeros_like(P); N[..., k] = 1; N[..., u] = -(h(p + e, q) - h(p - e, q)) / (2 * e) * 1; N[..., v] = -(h(p, q + e) - h(p, q - e)) / (2 * e); 
                P[..., k] += H; N[..., k] = sg; N[..., u] = -(h(p + e, q) - h(p - e, q)) / (2 * e) * sg; N[..., v] = -(h(p, q + e) - h(p, q - e)) / (2 * e) * sg; N *= 1
                jd = np.minimum(abs(U - j0) if any(abs(j0 - j) < .01 for j in S['joints']) else 9, abs(j1 - U) if any(abs(j1 - j) < .01 for j in S['joints']) else 9); m.grid(P, N, SHEET, i, mask=ok, rand=tone, jd=np.clip(jd / .255, 0, 1), wet=s.wet(P))
    # ---- strips along a path: profile in (along the path's side, height), path points with side and up
    def sweep(s, path, side, up, prof, cls, i, sharp=.6, closed=False, mask=None, rand=.5, wob=None, **kw):
        prof = np.array(prof, float); e = np.diff(prof, axis=0); en = unit(np.stack([-e[:, 1], e[:, 0]], 1)); 
        for a in range(len(e)):
            q = np.stack([prof[a], prof[a + 1]]); n0 = en[a]; na = unit(en[a] + en[a - 1]) if a > 0 and en[a] @ en[a - 1] > sharp else n0; nb = unit(en[a] + en[a + 1]) if a + 1 < len(e) and en[a] @ en[a + 1] > sharp else n0
            P = path[:, None] + side[:, None] * q[None, :, :1] + up[:, None] * q[None, :, 1:]; N = side[:, None] * np.stack([na, nb])[None, :, :1] + up[:, None] * np.stack([na, nb])[None, :, 1:]
            if wob is not None: P = P + wob[:, None, None] * up[:, None] * (q[None, :, 1:] > .001)
            s.m.grid(P, N, cls, i, mask=None if mask is None else np.repeat(mask[:, None], 1, 1), rand=rand, wet=s.wet(P), **kw)
    def frame3(s, k, sg, u, v): n = E3[k] * sg; return E3[u], E3[v], n
    CLEAT_P = np.array([[-26, 0], [-26, 2.6], [-24.6, 5.4], [-21, 7], [-14, 7], [-10.5, 5], [-7, 4.2], [6, 4.4], [19, 5], [23.6, 5.4], [25.6, 4], [26, 0]]) / 1000
    FLAT_P = np.array([[-20, 0], [-20, 2.6], [-18.8, 3.6], [18.8, 3.6], [20, 2.6], [20, 0]]) / 1000
    ANGLE_P = np.array([[-4.5, 0], [-4.5, 33.2], [-3.4, 34.6], [-1.2, 34.6], [0, 33.2], [.2, 7.5], [1.4, 5], [3.8, 4], [34, 4], [36, 3], [36.4, 0]]) / 1000
    def joints(s, i):
        S = s.segs[i]; ax = S['ax']; rnd = np.random.default_rng(i + 40)
        for n, j in enumerate(S['joints']):
            big = (n + i) % 2 == 1; S.setdefault('kinds', []).append(int(big))
            for k, sg, co in s.walls(S, ends=False):
                v = 3 - ax - k; a, t, up = s.frame3(k, sg, ax, v); lo, hi = S['lo'][v], S['hi'][v]; T = np.linspace(lo, hi, 41); path = np.zeros((41, 3)); path[:, ax] = j; path[:, v] = T; path[:, k] = co; mid = (path[1:] + path[:-1]) / 2; ok = s.real(k, sg, co, mid) & s.real(k, sg, co, mid + a * .03) & s.real(k, sg, co, mid - a * .03)
                if not ok.any(): continue
                floor = (k, sg) == (1, 1); side = np.repeat(a[None], 41, 0); u = np.repeat(up[None], 41, 0); r = rnd.random(); wob = np.interp(T, np.linspace(lo, hi, 9), rnd.normal(0, .0006, 9))
                s.sweep(path, side, u, s.FLAT_P if floor else s.ANGLE_P if big else s.CLEAT_P, CLEAT if floor or not big else FRAME, i, mask=ok, rand=r, wob=wob)
                good = lambda x: bool(s.real(k, sg, co, np.where(np.arange(3) == ax, j, np.where(np.arange(3) == v, x, co)))) and bool(s.real(k, sg, co, np.where(np.arange(3) == ax, j + .03, np.where(np.arange(3) == v, x, co))))
                if big and not floor:
                    for x in np.arange(lo + .09, hi - .05, .1366): 
                        if good(x): p = path[0].copy(); p[v] = x + rnd.normal(0, .002); p += a * (.0205 + rnd.normal(0, .001)) + up * .004; s.bolt(p, up, i, rnd)
                    s.bead(path + a * .0385, a, up, i, rnd, ok, .0050); s.bead(path - a * .0065, -a, up, i, rnd, ok, .0042)
                else:
                    for q, x in enumerate(np.arange(lo + .07, hi - .04, .172)):
                        if good(x): p = path[0].copy(); p[v] = x + rnd.normal(0, .003); p += a * (.012 if q % 2 else -.0005) * 1 + up * (.0036 if floor else .0045); (s.rivet if floor else s.screw)(p, up, i, rnd)
                    if n % 2 == 0 and not floor: s.bead(path + a * .028, a, up, i, rnd, ok, .0036)
    def bead(s, path, out, up, i, rnd, ok, r):
        """mastic pressed into the joint: never of one thickness, here and there a blob"""
        n = 90; T = np.linspace(0, 1, n); p = np.stack([np.interp(T, np.linspace(0, 1, len(path)), path[:, c]) for c in range(3)], 1); q = np.interp(T, np.linspace(0, 1, 34), rnd.lognormal(0, .34, 34)); q *= 1 + .5 * np.interp(T, np.linspace(0, 1, 11), rnd.random(11) ** 3); p = p + out * np.interp(T, np.linspace(0, 1, 16), rnd.normal(0, .0016, 16))[:, None]; A = np.linspace(0, math.pi, 6); c, z = np.cos(A), np.sin(A)
        P = p[:, None] + (out[None, None] * c[None, :, None] * 1.35 + up[None, None] * z[None, :, None] * .8) * (r * q)[:, None, None]; dr = np.gradient(r * q, np.linalg.norm(p[-1] - p[0]) / n); al = unit(p[-1] - p[0]); N = out[None, None] * c[None, :, None] / 1.35 + up[None, None] * z[None, :, None] / .8 - al[None, None] * dr[:, None, None]
        mk = np.interp((T[1:] + T[:-1]) / 2, np.linspace(0, 1, len(ok)), ok.astype(float)) > .5; s.m.grid(P, unit(N), SEAL, i, mask=np.repeat(mk[:, None], 5, 1), rand=rnd.random())
    # ---- small round things: profile (radius, height), sides
    def turn(s, p, up, prof, n, cls, i, spin=0, flat=False, **kw):
        up = np.asarray(up, float); x = unit(np.cross(up, E3[int(np.argmin(abs(up)))])); y = np.cross(up, x); A = np.arange(n + 1) / n * 2 * math.pi + spin; prof = np.array(prof, float); e = np.diff(prof, axis=0); en = unit(np.stack([e[:, 1], -e[:, 0]], 1)); ring = lambda c, z: x * np.cos(c)[..., None] + y * np.sin(c)[..., None]
        for q in range(len(e)):
            na = unit(en[q] + en[q - 1]) if q > 0 and en[q] @ en[q - 1] > .72 else en[q]; nb = unit(en[q] + en[q + 1]) if q + 1 < len(e) and en[q] @ en[q + 1] > .72 else en[q]
            if flat and abs(en[q][1]) < .8:
                for g in range(n): c = A[[g, g + 1]]; R = ring(c, 0); P = np.stack([p + R * prof[z, 0] + up * prof[z, 1] for z in (q, q + 1)]); f = unit(R.sum(0)); s.m.grid(P, np.broadcast_to(f * en[q][0] + up * en[q][1], P.shape).copy(), cls, i, **kw)
            else: R = ring(A, 0); P = np.stack([p + R * prof[z, 0] + up * prof[z, 1] for z in (q, q + 1)]); N = np.stack([R * m[0] + up * m[1] for m in (na, nb)]); s.m.grid(P, N, cls, i, **kw)
    def bolt(s, p, up, i, rnd):
        r = rnd.random(); s.turn(p, up, [[.0108, 0], [.0108, .0014], [.0102, .0020], [.0088, .0020]], 14, BOLT, i, rand=r); s.turn(p + up * .002, up, [[.0092, 0], [.0092, .0056], [.0080, .0066], [0, .0066]], 6, BOLT, i, spin=rnd.uniform(0, 1.05), flat=True, rand=r)
    def screw(s, p, up, i, rnd):
        r = rnd.random(); up = unit(up + rnd.normal(0, .03, 3)); s.turn(p, up, [[.0066, 0], [.0064, .0010], [.0046, .0017]], 12, BOLT, i, rand=r); s.turn(p + up * .0012, up, [[.0044, 0], [.0044, .0042], [.0037, .0048], [.0030, .0046], [0, .0040]], 6, BOLT, i, spin=rnd.uniform(0, 1.05), flat=True, rand=r)
    def rivet(s, p, up, i, rnd): s.turn(p, up, [[.0052, 0], [.0050, .0008], [.0040, .0017], [.0024, .0021], [.0016, .0019], [.0014, .0009], [0, .0009]], 10, BOLT, i, rand=rnd.random())
    # ---- folds along the corners
    def corners(s, i):
        S = s.segs[i]; ax = S['ax']; o = [x for x in range(3) if x != ax]; rnd = np.random.default_rng(i + 70); n = max(2, int((S['hi'][ax] - S['lo'][ax]) / .0215)); T = np.linspace(S['lo'][ax], S['hi'][ax], n)
        for q, (g, h) in enumerate([(1, 1), (-1, -1), (1, -1), (-1, 1)]):
            p = np.zeros((n, 3)); p[:, ax] = T; p[:, o[0]] = (S['lo'] if g > 0 else S['hi'])[o[0]]; p[:, o[1]] = (S['lo'] if h > 0 else S['hi'])[o[1]]; a, b = E3[o[0]] * g, E3[o[1]] * h; mid = (p[1:] + p[:-1]) / 2; ok = s.real(o[0], g, p[0, o[0]], mid + b * .03) & s.real(o[1], h, p[0, o[1]], mid + a * .03)
            for z in range(i): L, H = s.segs[z]['lo'], s.segs[z]['hi']; ok &= ~((mid + (a + b) * .03 > L) & (mid + (a + b) * .03 < H)).all(-1)
            if not ok.any(): continue
            sa, sb = np.repeat(a[None], n, 0), np.repeat(b[None], n, 0)
            if S['run'] and q < 2:   # a lock seam: the edge of one sheet folded over the other and beaten down
                w = np.interp(np.arange(n), np.arange(0, n + 6, 5), rnd.normal(0, .0005, len(np.arange(0, n + 6, 5)))) - .0011 * (np.arange(n) % 2) * rnd.random(n); s.sweep(p, sa, sb, np.array([[0, 6], [9, 5.6], [22.6, 5.2], [24.4, 4], [24.8, 1.8], [24, 0]])[::-1] * [1, 1] / 1000 * [1, 1], CLEAT, i, sharp=.3, mask=ok, rand=rnd.random(), wob=w)
                for x in np.arange(T[0] + .12, T[-1], .238):
                    c = p[0].copy(); c[ax] = x; 
                    if s.real(o[1], h, p[0, o[1]], c + a * .03) and s.real(o[0], g, p[0, o[0]], c + b * .03) and min([abs(x - j) for j in S['joints']] + [9]) > .05: s.rivet(c + a * .013 + b * .0056, b, i, rnd)
            else: A = np.linspace(0, math.pi / 2, 5); s.sweep(p[::4] if n > 12 else p, sa[::4] if n > 12 else sa, sb[::4] if n > 12 else sb, np.stack([.007 - .007 * np.sin(A), .007 - .007 * np.cos(A)], 1), SHEET, i, sharp=.2, mask=(np.minimum.reduceat(ok, np.arange(0, len(p[::4]) - 1) * 4) if n > 12 else ok), rand=.5)
            if (o[1] == 1 and h > 0) and S['run'] and ax != 1:   # dust that has drifted into the corner
                w = np.interp(np.arange(n), np.linspace(0, n - 1, max(4, n // 5)), rnd.lognormal(-.2, .5, max(4, n // 5))) * .036; w = np.where(ok[np.minimum(np.arange(n), n - 2)], w, .004); t = np.linspace(0, 1, 6); P = p[:, None] + a * (w[:, None] * t[None])[..., None] + b * (.0012 + w[:, None] * .42 * (1 - t[None]) ** 2.1 + .0052 * (q < 2) * smooth((.02 - w[:, None] * t[None]) / .012))[..., None]; N = np.repeat(np.repeat((a * .55 + b)[None, None], n, 0), 6, 1) + a * (.6 * (1 - t))[None, :, None]; s.m.grid(P, N, DUST, i, mask=np.repeat(ok[:, None], 5, 1), rand=rnd.random(), wet=s.wet(P))
    def collar(s, g):
        """the folded rim round the hole of a grille in a wall of the duct"""
        n = np.array(g['into'], float); k = int(np.argmax(abs(n))); sg = int(np.sign(n[k])); c = np.array(g['pos'], float); S = next((x for x in s.segs if x['run'] and (c + n * .3 > x['lo'] - 1e-6).all() and (c + n * .3 < x['hi'] + 1e-6).all()), None)
        if S is None:   # a recess with a grille and no run behind it
            S = min(s.segs, key=lambda x: np.linalg.norm(np.maximum(np.maximum(x['lo'] - c - n * .15, c + n * .15 - x['hi']), 0))); g['seg'] = next(q for q, x in enumerate(s.segs) if x is S); g['rim'] = [S['lo'].tolist(), S['hi'].tolist()]; return
        i = next(q for q, x in enumerate(s.segs) if x is S); g['seg'] = i; co = (S['lo'] if sg > 0 else S['hi'])[k]; f = next((x for x in s.segs if not x['run'] and (c > x['lo'] - .03).all() and (c < x['hi'] + .03).all()), None); lo, hi = (f['lo'], f['hi']) if f else (S['lo'], S['hi']); o = [x for x in range(3) if x != k]; rnd = np.random.default_rng(5 + len(g['id'])); g['rim'] = [lo.tolist(), hi.tolist()]
        if not f: return
        for u, v in (o, o[::-1]):
            for q in (1, -1):
                L = np.linspace(lo[u], hi[u], 31); p = np.zeros((31, 3)); p[:, u] = L; p[:, v] = lo[v] if q > 0 else hi[v]; p[:, k] = co; out = E3[v] * -q; w = min(.024, abs((lo[v] - S['lo'][v]) if q > 0 else (S['hi'][v] - hi[v]))); up = E3[k] * sg
                if w < .012:  # the hole is as wide as the duct: only a turned edge
                    s.sweep(p, np.repeat(-out[None], 31, 0), np.repeat(up[None], 31, 0), np.array([[0, 5], [2.4, 5.4], [3.6, 3.6], [3.4, -9], [1.6, -10], [0, -10]]) / 1000, CLEAT, i, sharp=.3, rand=rnd.random()); continue
                s.sweep(p, np.repeat(out[None], 31, 0), np.repeat(up[None], 31, 0), np.array([[-3, -16], [-3.4, 1.4], [-2, 3.6], [1, 4.4], [w * 1000 - 3, 3.4], [w * 1000 - 1, 2.4], [w * 1000, 0]]) / 1000, CLEAT, i, sharp=.3, rand=rnd.random())
                for x in np.arange(lo[u] + .06, hi[u] - .03, .15): c2 = p[0].copy(); c2[u] = x; s.rivet(c2 + out * w * .55 + up * .0037, up, i, rnd)
    # ---- pieces the stories place
    def tube(s, pts, r, cls, i, n=7, rand=.5, **kw):
        pts = np.asarray(pts, float); d = unit(np.gradient(pts, axis=0)); up = np.repeat(E3[1][None], len(pts), 0); x = unit(np.cross(d, up + d[:, [2, 0, 1]] * .01)); y = np.cross(x, d); A = np.arange(n + 1) / n * 2 * math.pi; R = x[:, None] * np.cos(A)[None, :, None] + y[:, None] * np.sin(A)[None, :, None]; s.m.grid(pts[:, None] + R * r, R, cls, i, rand=rand, **kw)
    def card(s, c, u, v, w, h, rect, i, bend=0, cls=CARD, n=6, lift=0, rand=.5, wave=0):
        """a flat or hollow picture. rect: pixels in the sheet of 2048, y from the top"""
        u, v = unit(np.asarray(u, float)), unit(np.asarray(v, float)); nn = np.cross(u, v); a = np.linspace(-.5, .5, n); U, V = np.meshgrid(a, a, indexing='ij'); z = bend * (1 - 4 * U * U) * (1 - 4 * V * V) + wave * np.sin(U * 9 + rand * 7) * np.sin(V * 7) + lift; P = np.asarray(c) + u * (U * w)[..., None] + v * (V * h)[..., None] + nn * z[..., None]; x0, y0, x1, y1 = rect; uv = np.stack([(x0 + (U + .5) * (x1 - x0)) / 2048, 1 - (y1 - (V + .5) * (y1 - y0)) / 2048], -1); N = np.broadcast_to(nn, P.shape).copy(); s.cards.grid(P, N, cls, i, uv=uv.reshape(-1, 2), rand=rand)
    def paint(s, i, k, sg, at, along, w, h, rect, n=25):
        """sprayed on: lies on the sheet with all its dents. at: middle (along the run, other way); along: which way the writing runs, +1 or -1 of the run"""
        S = s.segs[i]; co = (S['lo'] if sg > 0 else S['hi'])[k]; ax = S['ax']; v = 3 - ax - k; pan = next(q for q in s.panels if q[:2] == (k, sg) and abs(q[2] - co) < 1e-3 and q[5] <= at[0] <= q[6] and q[11] == i); _, _, _, u, _, j0, _, lv, _, f, tone, _ = pan; a = np.linspace(-.5, .5, n); U, V = np.meshgrid(a, np.linspace(-.5, .5, 7), indexing='ij'); X, Y2 = at[0] + along * U * w, at[1] + V * h; e = .0015; g = lambda x, y: f(x - j0, y - lv); P = np.zeros(U.shape + (3,)); P[..., u] = X; P[..., v] = Y2; P[..., k] = co + g(X, Y2) + sg * .0011; N = np.zeros_like(P); N[..., k] = sg; N[..., u] = -(g(X + e, Y2) - g(X - e, Y2)) / (2 * e) * sg; N[..., v] = -(g(X, Y2 + e) - g(X, Y2 - e)) / (2 * e) * sg
        x0, y0, x1, y1 = rect; uv = np.stack([(x0 + (U + .5) * (x1 - x0)) / 2048, 1 - (y1 - (V + .5) * (y1 - y0)) / 2048], -1); jd = np.minimum(X - j0, pan[6] - X); s.cards.grid(P, N, PAINT, i, uv=uv.reshape(-1, 2), rand=tone, jd=np.clip(jd / .255, 0, 1), wet=s.wet(P))
    def branch(s, i, k, sg, at, r=.1575, depth=.95, angle=34):
        """a round spiral pipe that leaves through the wall, with its damper half shut. Only to look into: the wall stays a wall"""
        S = s.segs[i]; co = (S['lo'] if sg > 0 else S['hi'])[k]; ax = S['ax']; v = 3 - ax - k; c = np.zeros(3); c[ax], c[v], c[k] = at[0], at[1], co; up = E3[k] * sg; hr = r + .042; s.holes.append(((k, sg, round(co, 3)), c, hr)); s.flats.append(((k, sg, round(co, 3)), at, hr, hr)); n = 48; A = np.arange(n + 1) / n * 2 * math.pi; a, b = E3[ax], E3[v]; R = a * np.cos(A)[:, None] + b * np.sin(A)[:, None]; sq = R / np.maximum(abs(np.cos(A)), abs(np.sin(A)))[:, None]; rnd = np.random.default_rng(3)
        P = np.stack([c + R * (r + (0 if t == 0 else 0)) * (1 - t) + sq * hr * t for t in np.linspace(0, 1, 5)], 1); s.m.grid(P, np.broadcast_to(up, P.shape).copy(), SHEET, i, rand=.5)
        # tabs of the collar, bent over the edge and riveted
        for t in np.arange(16) / 16 * 2 * math.pi: d = a * math.cos(t) + b * math.sin(t); e = -a * math.sin(t) + b * math.cos(t); W = np.array([-.019, -.017, .017, .019]); G = np.array([-.006, -.001, .002, .024, .026]); Z = np.array([-.012, .0012, .0026, .0022, .0002]) + rnd.uniform(0, .0014) * np.array([0, 0, .3, 1, 0]); P = (c + d * r)[None, None] + d * G[:, None, None] + e * (W[None, :, None] * (1 - .25 * smooth(G / .026)[:, None, None])) + up * Z[:, None, None]; N = up + d * np.array([-1., -.6, 0, 0, .8])[:, None, None] + e * np.array([-.5, 0, 0, .5])[None, :, None]; s.m.grid(P, np.broadcast_to(N, P.shape).copy(), CLEAT, i, rand=rnd.random()); s.rivet(c + d * (r + .014) + up * .0027, up, i, rnd)
        pitch = .137; prof = [(0, 0), (.040, 0), (.044, -.0022), (.052, -.0026), (.058, -.0022), (.062, 0)]; w = sorted(q * pitch + x for q in range(-1, int(depth / pitch) + 1) for x, _ in prof + [(.1, 0)]); hh = np.interp(np.mod(np.array(w), pitch), [x for x, _ in prof] + [pitch], [y for _, y in prof] + [0]); th = A[None]; z = np.array(w)[:, None] + th / (2 * math.pi) * pitch; z = np.clip(z, 0, depth); rr = (r + hh)[:, None]; P = c + R[None] * rr[..., None] - up * z[..., None]; dz = np.gradient(hh, np.array(w)); N = -R[None] - up * dz[:, None, None] * 1.0; s.m.grid(P, np.broadcast_to(N, P.shape).copy(), SHEET, i, rand=.31, ao=np.exp(-z / .55)); 
        e = c - up * depth; s.turn(e, up, [[r + .01, 0], [0, 0]], 24, HOLE, i)
        # the blade on its spindle
        q = c - up * .235; t = math.radians(angle); f = -up * math.cos(t) + a * math.sin(t); g = np.cross(b, f); rad = np.linspace(0, r - .006, 7); 
        for sd in (1, -1): P = q + (f * np.cos(A)[:, None] + b * np.sin(A)[:, None])[:, None] * rad[None, :, None] + g * (sd * .0009 + .003 * np.exp(-((rad[None] * np.cos(A)[:, None]) / .009) ** 2))[..., None]; s.m.grid(P, np.broadcast_to(g * sd, P.shape).copy(), CLEAT, i, rand=.8)
        s.tube(np.stack([q - b * (r + .004) + g * .008, q + g * .008, q + b * (r + .004) + g * .008]), .0058, BOLT, i, n=12); [s.bolt(q + b * z + g * .013, g, i, rnd) for z in (-.075, .075)]
        return c
    def plate(s, i, k, sg, at, w, h, cor=.03, th=.004, cls=CLEAT, rand=.6, gasket=True):
        """an inspection cover, seen from inside: rounded plate, foam round it, four fasteners"""
        S = s.segs[i]; co = (S['lo'] if sg > 0 else S['hi'])[k]; ax = S['ax']; v = 3 - ax - k; c = np.zeros(3); c[ax], c[v], c[k] = at[0], at[1], co; up = E3[k] * sg; a, b = E3[ax], E3[v]; A = np.linspace(0, 2 * math.pi, 41) + math.pi / 40; X = np.sign(np.cos(A)) * (w / 2 - cor) + np.cos(A) * cor; Y = np.sign(np.sin(A)) * (h / 2 - cor) + np.sin(A) * cor; ring = lambda d: a * (X - np.sign(X) * 0 - np.cos(A) * d)[:, None] + b * (Y - np.sin(A) * d)[:, None]; nn = a * np.cos(A)[:, None] + b * np.sin(A)[:, None]; rnd = np.random.default_rng(9)
        lift = .006; rows = [(-.012, 0, .3, .4, RUBBER), (-.010, lift, 1, .2, RUBBER), (-.001, lift, .2, 1, RUBBER)] if gasket else []; P = [c + ring(d) + up * (z) for d, z, *_ in rows]
        if gasket: s.m.grid(np.stack(P, 1), np.stack([nn * x + up * y for _, _, x, y, _ in rows], 1), RUBBER, i, rand=.3)
        R = [(0, lift - .001, 1, 0), (0, lift + th - .001, 1, .5), (.002, lift + th, .2, 1), (.034, lift + th, 0, 1), (.040, lift + th - .004, -.6, 1), (.046, lift + th - .006, 0, 1)]; s.m.grid(np.stack([c + ring(d) + up * z for d, z, *_ in R], 1), np.stack([nn * x + up * y for _, _, x, y in R], 1), cls, i, rand=rand); Q = ring(.046); t = np.linspace(1, 0, 6); P = c + Q[:, None] * t[None, :, None] + up * (lift + th - .006); s.m.grid(P, np.broadcast_to(up, P.shape).copy(), cls, i, rand=rand)
        for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = c + a * x * (w / 2 - .020) + b * y * (h / 2 - .020) + up * (lift + th); s.bolt(p, up, i, rnd)
        return c, a, b, up
    # ---- how light spreads: one layer for each grille, as brightness of a white wall when the room behind shows with brightness one
    RES = 8; ALB = .52; OPEN = .24
    def light(s):
        gr = s.J['grates']; pts, nor, tile, real = [], [], [], []; W = 512; x = y = row = 0
        for S in s.segs:
            S['tiles'] = []
            for k in range(3):
                for sg in (1, -1):
                    u, v = [q for q in range(3) if q != k]; co = (S['lo'] if sg > 0 else S['hi'])[k]; nu, nv = (max(2, round((S['hi'][q] - S['lo'][q]) * s.RES)) for q in (u, v))
                    if x + nu > W: x = 0; y += row; row = 0
                    S['tiles'].append((x, y, nu, nv)); U, V = np.meshgrid((np.arange(nu) + .5) / nu, (np.arange(nv) + .5) / nv, indexing='xy'); P = np.zeros(U.shape + (3,)); P[..., u] = S['lo'][u] + U * (S['hi'][u] - S['lo'][u]); P[..., v] = S['lo'][v] + V * (S['hi'][v] - S['lo'][v]); P[..., k] = co; r = s.real(k, sg, co, P); pts.append(P.reshape(-1, 3)); nor.append(np.broadcast_to(E3[k] * sg, (nu * nv, 3))); real.append(r.reshape(-1)); tile.append(np.stack([x + np.arange(nu)[None] + 0 * np.arange(nv)[:, None], y + np.arange(nv)[:, None] + 0 * np.arange(nu)[None]], -1).reshape(-1, 2)); x += nu; row = max(row, nv)
        H = (y + row + 3) // 4 * 4; P, N, Rl, T = np.concatenate(pts).astype(F), np.concatenate(nor).astype(F), np.concatenate(real), np.concatenate(tile); area = np.concatenate([np.full(t[2] * t[3], np.prod(np.delete(S['hi'] - S['lo'], q // 2)) / (t[2] * t[3])) for S in s.segs for q, t in enumerate(S['tiles'])]).astype(F)
        N = np.where(Rl[:, None], N, -N)   # an open side takes what comes in from beyond
        key = np.round(P[Rl] * 200).astype(int) * 7 + N[Rl].astype(int); _, first = np.unique(key, axis=0, return_index=True); em = np.flatnonzero(Rl)[first]; boxes = [(S['lo'] - 1e-3, S['hi'] + 1e-3) for S in s.segs]
        # corners that two runs share would count twice where the places do not coincide
        own = np.array([next(q for q, (l, h) in enumerate(boxes) if (P[e] + N[e] * .02 > l).all() and (P[e] + N[e] * .02 < h).all()) for e in em]); sid = np.concatenate([np.full(sum(t[2] * t[3] for t in S['tiles']), q) for q, S in enumerate(s.segs)]); em = em[own == sid[em]]; print('patches', len(P), 'throwing', len(em), 'map', W, H, flush=True)
        inside = lambda q: np.any([np.all((q > l) & (q < h), -1) for l, h in boxes], 0)
        def clear(A, B):   # pairs of places: does the straight way stay inside the duct?
            ok = np.zeros(len(A), bool)
            for l, h in boxes: ok |= ((A > l) & (A < h)).all(-1) & ((B > l) & (B < h)).all(-1)
            w = np.flatnonzero(~ok)
            for t in np.linspace(.04, .96, 15, dtype=F):
                if not len(w): break
                w = w[inside(A[w] + (B[w] - A[w]) * t)]
            ok[w] = True; return ok
        # a piece of duct sees itself, what it touches and what that touches; everything further lies behind two bends. So the table is kept in blocks, and a long system does not need many gigabytes
        touch = np.array([[((l1 < h2) & (l2 < h1)).all() for l2, h2 in boxes] for l1, h1 in boxes]); near = (touch.astype(int) @ touch.astype(int)) > 0
        def matrix(src, nsrc, a, at):   # how much of what flat sources send arrives at the places `at`
            K = np.zeros((len(at), len(src)), F); p0 = P[at] + N[at] * .004; N0 = N[at]
            for c in range(0, len(at), 160):
                q = p0[c:c + 160, None]; d = src[None] - q; r2 = (d * d).sum(-1); k = np.maximum((d * N0[c:c + 160, None]).sum(-1), 0) * np.maximum(-(d * nsrc[None]).sum(-1), 0) / (r2 * (r2 + a[None] * .6) + 1e-6) * a[None] / math.pi; k[k < 1e-7] = 0; i, j = np.nonzero(k)
                if len(i): k[i, j] *= clear(q[i, 0], (src + nsrc * .003)[j])
                K[c:c + 160] = k
            return K
        def gather(src, nsrc, a, L):
            o = np.zeros((len(P), L.shape[1]), F); m = src.mean(0); home = [q for q, (l, h) in enumerate(boxes) if (m > l - .05).all() and (m < h + .05).all()]
            at = np.flatnonzero(near[home].any(0)[sid]); o[at] = matrix(src, nsrc, a, at) @ L; return o
        n = len(gr); E = np.zeros((len(P), n), F)
        for g, G in enumerate(gr):
            into = np.array(G['into'], F); k = int(np.argmax(abs(into))); u = G['blades']['run']; v = 3 - k - u; q = (np.arange(9) + .5) / 9 - .5; U, V = np.meshgrid(q, q); src = np.repeat(np.array(G['pos'], F)[None], 81, 0); src[:, u] += U.ravel() * (G['size'][0] - .09); src[:, v] += V.ravel() * (G['size'][1] - .09); src += into * .012; ar = np.full(81, (G['size'][0] - .09) * (G['size'][1] - .09) / 81, F); L = np.zeros((81, n), F); L[:, g] = s.OPEN; E += gather(src.astype(F), np.repeat(into[None], 81, 0), ar, L)
            # the light behind it, through the blades on average
            K = np.array(G['key']['pos'], F); d = K - P; r2 = (d * d).sum(-1); c = np.maximum((d * N).sum(-1), 0) / np.sqrt(r2); tt = ((np.array(G['pos']) - P) @ into) / np.where(abs(d @ into) < 1e-6, 1e-6, d @ into); X = P + d * tt[:, None]; hit = (tt > 0) & (tt < 1) & (abs(X[:, u] - G['pos'][u]) < G['size'][0] / 2 - .045) & (abs(X[:, v] - G['pos'][v]) < G['size'][1] / 2 - .045); vis = np.zeros(len(P), bool); w = np.flatnonzero(hit & (c > 0)); A = P[w] + N[w] * .004; B = X[w] + into * .01; ok = np.ones(len(w), bool); [ok.__iand__(inside(A + (B - A) * t)) for t in np.linspace(.02, .98, 20)]; vis[w] = ok; s.keyE = c / r2 * vis * .5 * G['key']['power']; G['_k'] = s.keyE
        Kd = np.stack([G['_k'] for G in gr], 1).astype(F); tot = E.copy(); B = E + Kd
        blocks = []; es = sid[em]
        for q, S in enumerate(s.segs):   # long runs in lengths of 4 m, each with what throws light within 7 m of it: a patch farther along a duct of 1 m gets less than a hundredth from there
            ax = S['ax']; here = np.flatnonzero(sid == q); n_ = max(1, math.ceil((S['hi'] - S['lo'])[ax] / 4)); part = np.minimum(((P[here, ax] - S['lo'][ax]) / (S['hi'] - S['lo'])[ax] * n_).astype(int), n_ - 1); cand = em[near[q][es]]
            for c in range(n_): at = here[part == c]; lo, hi = P[at].min(0), P[at].max(0); fr = cand[(np.maximum(np.maximum(lo - P[cand], P[cand] - hi), 0) ** 2).sum(-1) < 49]; blocks.append((at, fr, matrix(P[fr], N[fr], area[fr], at)))
        print('table', round(sum(k.nbytes for _, _, k in blocks) / 1e6), 'MB', flush=True)
        for b in range(9):
            C = np.zeros_like(B)
            for at, fr, k in blocks: C[at] = k @ (B[fr] * s.ALB)
            B = C; tot += B
        tot = np.where(Rl[:, None], tot, tot / s.ALB); s.map = np.zeros((H, W, n), F); s.map[T[:, 1], T[:, 0]] = tot; [G.pop('_k') for G in gr]
        s.map4 = np.zeros((H, W, 4), F); s.near4 = np.zeros((H, W, 4), F)   # near4: what falls straight through the blades, on average
        # which grilles matter in a run
        for q, S in enumerate(s.segs): m = tot[(sid == q)].mean(0); S['four'] = [int(g) for g in np.argsort(-m)[:4]]; h = np.flatnonzero(sid == q); s.map4[T[h, 1], T[h, 0], :len(S['four'])] = tot[h][:, S['four']]; s.near4[T[h, 1], T[h, 0], :len(S['four'])] = Kd[h][:, S['four']]; S['four'] += [-1] * (4 - len(S['four'])); print('run' if S['run'] else 'collar', q, 'light', {gr[g]['id']: round(float(m[g]), 4) for g in S['four'] if m[g] > 1e-4})
        return s.map

def main():
    J = json.load(open(sys.argv[1])); d = Duct(J); story = stories.of(J['id'])
    for g in J['grates']: g.update(story.grille(g, J))
    story.holes(d)
    for i in range(len(d.segs)): d.sheet(i); d.joints(i); d.corners(i)
    for g in J['grates']: d.collar(g)
    J['grates'] = [g for g in J['grates'] if not g['mat'] or 'grate' in g['mat']]   # an iron door has its rim here, but no blades and no light behind it; the game goes on drawing its leaf
    story.dress(d); 
    if '--dry' not in sys.argv: d.light()
    parts = [d.m.all(), d.cards.all()]; print('triangles', [len(p[2]) // 3 for p in parts], 'points', [len(p[0]) for p in parts])
    if '--npz' in sys.argv: np.savez(sys.argv[sys.argv.index('--npz') + 1], **{f'{n}{q}': x for q, p in enumerate(parts) for n, x in zip('pniabu', p)})
    if '--dry' in sys.argv: return
    # the same light once more with the bars in it, spread over 0.7 m: what a dull mirror shows of a wall some metres off
    def spread(t, sg):
        n = int(sg * 2.5 + 1); w = np.exp(-(np.arange(-n, n + 1) / sg) ** 2 / 2); w /= w.sum()
        for ax in (0, 1): p = np.pad(t, [(n, n) if a == ax else (0, 0) for a in range(3)], 'edge'); t = sum(w[q] * np.take(p, np.arange(t.shape[ax]) + q, ax) for q in range(2 * n + 1))
        return t
    low = (d.map4 + d.near4).astype(np.float32)
    for S in d.segs:
        for x, y, nu, nv in S['tiles']: low[y:y + nv, x:x + nu] = spread(low[y:y + nv, x:x + nu], .7 * d.RES)
    d.map4 = np.concatenate([d.map4, low])
    head = dict(v=1, mission=J['id'], segs=[dict(lo=S['lo'].tolist(), hi=S['hi'].tolist(), ax=S['ax'], tiles=S['tiles'], four=S['four'], run=S['run'], joints=[float(x) for x in sorted(S['joints'])], kinds=[k for _, k in sorted(zip(S['joints'], S.get('kinds', [])))]) for S in d.segs], grates=[{k: g[k] for k in ('id', 'pos', 'n', 'into', 'size', 'key', 'blades', 'probe', 'gain', 'seg')} for g in J['grates']], map=[d.map4.shape[1], d.map4.shape[0]], alb=d.ALB, open=d.OPEN, parts=[]); blob = bytearray()
    def put(a): o = len(blob); blob.extend(a.tobytes()); blob.extend(b'\0' * (-len(blob) % 4)); return o
    for p, n, i, a, b, uv in parts:
        if not len(i): head['parts'].append([]); continue
        # pieces along the run, so that what lies behind is not drawn; points in the order they are first used
        tri = i.reshape(-1, 3); c = p[tri].mean(1); key = np.floor((c - p.min(0)) / 3.0).astype(int); key = key @ [1, 1000, 1000000]; order = np.argsort(key, kind='stable'); tri = tri[order]; key = key[order]; cuts = np.flatnonzero(np.diff(key)) + 1; pieces = []
        for t in np.split(tri, cuts):
            use, inv = np.unique(t.reshape(-1), return_inverse=True); lo, hi = p[use].min(0), p[use].max(0); q = np.round((p[use] - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype(np.uint16); m = n[use]; m = m / abs(m).sum(-1, keepdims=True); o = np.where(m[:, 2:] >= 0, m[:, :2], (1 - abs(m[:, 1::-1])) * np.where(m[:, :2] >= 0, 1, -1)); o = np.round(o * 32767).astype(np.int16); dl = lambda z: np.diff(z.astype(np.int64), axis=0, prepend=0).astype(z.dtype); I = dl(inv.astype(np.uint32)[:, None]) if len(inv) else inv
            pieces.append(dict(n=len(use), t=len(t), lo=lo.tolist(), hi=hi.tolist(), p=put(dl(q).T), o=put(dl(o).T), a=put(a[use].T), b=put(b[use].T), u=put(dl(np.round(uv[use] * 65535).clip(0, 65535).astype(np.uint16)).T) if uv.any() else -1, i=put(I)))
        head['parts'].append(pieces)
    head['light'] = put(d.map4.astype(np.float16)); h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); raw = struct.pack('<I', len(h)) + h + bytes(blob); out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else f'{ROOT}/public/hd/arch/{J["id"]}.bin'; assert np.isfinite(d.map4).all(); open(out, 'wb').write(gzip.compress(raw, 9, mtime=0)); print(out.replace(ROOT + '/', ''), f'{len(raw) / 1e6:.2f} MB, packed {os.path.getsize(out) / 1e6:.2f} MB', 'pieces', [len(x) for x in head['parts']])
if __name__ == '__main__': main()
