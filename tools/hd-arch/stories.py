"""What lies in the ducts of each mission, and why; and the light behind each grille."""
import numpy as np, math
def V(*x): return np.array(x, float)
X, Y, Z = np.eye(3)
class Story:
    keys = {}
    def grille(s, g, J):
        into = V(*g['into']); k = int(np.argmax(abs(into))); pos = V(*g['pos']); own = s.keys.get(g['id'], {}); room = g['room']
        # where blades run: across the way to the light, so that it throws bars; upright grilles have level blades
        run = own.get('run', 0 if k != 0 else 2); across = 3 - k - run
        if 'pos' in own: key = V(*own['pos'])
        else:   # a bright patch of floor below, or a lamp outside, a little to one side
            near = sorted(J['lights'], key=lambda l: sum((np.array(l['pos']) - pos) ** 2)); t = (V(*near[0]['pos']) - pos) if near else V(1, 0, 1); t[k] = 0; t = t / (np.linalg.norm(t) + 1e-6); key = pos - into * (1.7 if k == 1 else 2.6) + t * .7 + (Y * .5 if k != 1 else 0)
        m = (pos[across] - key[across]) / abs((pos - key) @ into); flat = k == 1; tilt = own.get('tilt', (35 if flat else 50) if m >= 0 else (145 if flat else 130))   # blades in a floor lie flatter, so that he sees the room between them as he crawls up
        return dict(key=dict(pos=key.tolist(), size=own.get('size', .025), power=own.get('power', 4.2), color=own.get('color', [1, 1, 1])), blades=dict(run=run, across=across, pitch=own.get('pitch', .06), width=own.get('width', .034 if flat else .05), tilt=tilt, thick=.0015), probe=own.get('probe', (pos - into * 1.1).tolist()), gain=own.get('gain', 1)) | s.mesh(g, run, across, J)
    def mesh(s, g, run, across, J):
        """some grilles are a mesh of bars and have no blades. The files of Thunder and the Embassy were made before and have none"""
        return dict(blades=dict(run=run, across=across, pitch=.0915, width=.007, tilt=0, thick=.006, mesh=1)) if J['id'] not in ('m2_thunder', 'm3_embassy') and g['mat'] == 'vent_grate_b' else {}
    def holes(s, d): pass
    def dress(s, d):
        """what gathers in any duct: fluff where the air slows down behind the joints, webs in the blind corners, the fitter's arrows, grit and needles behind a grille to the open"""
        r = np.random.default_rng(len(d.segs) * 31 + 5); C = 10
        for i, S in enumerate(d.segs):
            ax = S['ax']
            if not S['run'] or ax == 1: continue
            o = 2 - ax; lo, hi = S['lo'], S['hi']; y = lo[1]; at = lambda u, v, h: V(*[u if q == ax else v if q == o else h for q in range(3)]); real = lambda k, sg, p: bool(np.asarray(d.real(k, sg, (lo if sg > 0 else hi)[k], p[None, None])).all())
            firm = lambda u, v, w: all(lo[ax] < u + e < hi[ax] and real(1, 1, at(u + e, v, y)) for e in (-w * .6, 0, w * .6))
            for j in S['joints']:
                for side in (0, 1):
                    if r.random() < .55: continue
                    w = r.uniform(.05, .16) * r.choice([.5, .8, 1., 1.3]); u = j + r.uniform(.03, .10) * (1 if r.random() < .6 else -1); v = lo[o] + r.uniform(.01, .07) if side else hi[o] - r.uniform(.01, .07); f = r.uniform(0, 6.3)
                    if firm(u, v, w): d.card(at(u, v, y + w * .10), V(math.cos(f), 0, math.sin(f)), V(math.sin(f), .1, -math.cos(f)), w, w * r.uniform(.32, .95), ((0, 1024, 512, 1536), (512, 1024, 1024, 1536), (512, 1024, 0, 1536), (1024, 1536, 512, 1024))[r.integers(4)], i, cls=C, bend=w * .16, n=6, rand=r.random())
            for e, sg in ((lo[ax], 1), (hi[ax], -1)):     # a blind end: only where all of it is sheet
                if not all(real(ax, sg, at(e, lo[o] + a * (hi[o] - lo[o]), y + b * (hi[1] - y))) for a in (.1, .5, .9) for b in (.1, .5, .9)): continue
                for side in (1, -1):
                    if r.random() < .25: continue
                    w = r.uniform(.22, .46); a, b = (X, Z)[ax // 2] * sg, -Y
                    if r.random() < .5: a = (X, Z)[o // 2] * side
                    p = at(e + sg * .004, (lo if side > 0 else hi)[o] + side * .004, hi[1]); d.card(p + (a + b) * w / 2, a, -b, w, w, (0, 0, 1024, 1024), i, cls=C, bend=.03 * w, n=8, wave=.006)
                for _ in range(3): w = r.uniform(.08, .20); v = lo[o] + r.uniform(.08, .92) * (hi[o] - lo[o]); d.card(at(e + sg * (.02 + w * .3), v, y + w * .10), at(0, 1, 0), at(sg, 0, .1), w, w * r.uniform(.4, .9), (0, 1024, 512, 1536), i, cls=C, bend=w * .16, n=6, rand=r.random())
            J = sorted(S['joints'])                        # which way the air goes, sprayed on before the duct was put up
            if len(J) > 2:
                n = int(r.integers(0, len(J) - 1)); sg = 1 if r.random() < .5 else -1
                try: d.paint(i, o, sg, ((J[n] + J[n + 1]) / 2, y + .60), sg if ax == 2 else -sg, .40, .086, (0, 1536, 1024, 1756))
                except StopIteration: pass                 # no whole sheet there
        for g in d.J['grates']:
            if not (g['room'] and g['room'].get('sky')) or 'seg' not in g or abs(g['into'][1]) > .5: continue
            S = d.segs[g['seg']]; into = V(*g['into']); c = V(*g['pos'])
            for _ in range(7):
                w = r.uniform(.2, .38); p = c + into * r.uniform(.2, 1.5) + np.cross(Y, into) * r.uniform(-.34, .34); p[1] = S['lo'][1] + .0045; f = r.uniform(0, 6.3)
                if (p > S['lo'] - 1e-6).all() and (p < S['hi'] + 1e-6).all(): d.card(p, V(math.cos(f), 0, math.sin(f)), V(math.sin(f), 0, -math.cos(f)), w, w, (1536, 1024, 2048, 1536), g['seg'], cls=C, wave=.002, n=5)
def lying(d, i, p, yaw):
    """a bolt that fell on the sheet"""
    a = V(math.cos(yaw), .05, math.sin(yaw)); a /= np.linalg.norm(a); d.turn(p + Y * .0050, a, [[0, -.0068], [.0052, -.0066], [.0058, -.006], [.0058, 0], [.0026, 0], [.0026, .016], [.0020, .0168], [0, .0168]], 10, 4, i, rand=.93)
class Thunder(Story):
    keys = {'loft': dict(pos=[51.35, 4.75, 1.2], power=13, size=.03, gain=2.4, probe=[50.5, 3.2, 3.6]), 'loft_eq': dict(pos=[50.85, 1.45, 8.75], power=11, size=.014, probe=[50.8, 1.5, 8.4]),
            'loft_co': dict(pos=[53.15, 1.15, 11.25], power=12, size=.014, probe=[53.5, 1.5, 11.7]), 'loft_or': dict(pos=[56.95, 1.5, 15.35], power=12, size=.015, probe=[56.8, 1.5, 15.2])}
    def holes(s, d): s.c = d.branch(0, 0, -1, (8.93, 3.56)); d.flats.append(((0, 1, 50.0), (10.27, 3.52), .23, .17))
    def dress(s, d):
        r = np.random.default_rng(12); C = 10   # card
        # which way the air goes, sprayed on before the duct was put up; the stamp of the mill
        d.paint(0, 0, -1, (7.05, 3.60), 1, .40, .086, (0, 1536, 1024, 1756)); d.paint(0, 0, -1, (7.36, 3.598), 1, .118, .072, (640, 1760, 1000, 1980))
        d.paint(0, 0, 1, (7.35, 3.87), -1, .30, .033, (0, 1892, 640, 1962)); d.paint(1, 2, 1, (53.9, 3.86), 1, .30, .033, (0, 1892, 640, 1962))
        # the cover for cleaning. Somebody undid it from in here: one bolt is missing and lies below
        d.plate(0, 0, 1, (10.27, 3.52), .46, .34); d.paint(0, 0, 1, (10.27, 3.29), -1, .23, .047, (0, 1760, 640, 1890)); lying(d, 0, V(50.13, 3.0, 10.05), .7); lying(d, 0, V(50.09, 3.0, 10.41), 2.4); lying(d, 1, V(52.35, 3.0, 12.02), 1.2)
        # someone was here before: a thin line taped along the top corner, from the louvre to a button microphone over the officer's desk
        def line(a, b, off, seg, n):
            t = np.linspace(0, 1, n); L = np.linalg.norm(b - a); q = a + (b - a) * t[:, None]; ph = t * L / .74; q = q - Y * (.026 * np.sin(np.pi * (ph % 1)) ** 2 * (1 + .5 * np.sin(np.floor(ph) * 2.4)))[:, None]; ax = d.segs[seg]['ax']; j = np.array(d.segs[seg]['joints']); near = np.exp(-(np.min(abs(q[:, ax:ax + 1] - j[None]), 1) / .035) ** 2); q = q + off * (near * .030)[:, None]; d.tube(q, .0021, 7, seg, n=6)
            for m in range(int(L / .74) + 1): p = a + (b - a) * min(1, m * .74 / L); w = d.segs[seg]; side = (b - a) / L; up = np.cross(Y, side); up = off if abs(up @ off) > .5 else up; d.card(p + off * .0046, np.cross(Y, off), Y, .030, .062, (1024, 1536, 1536, 1696), seg, cls=C, bend=.0030, n=5)
        line(V(50.012, 3.905, 5.02), V(50.012, 3.905, 12.18), X, 0, 170); line(V(50.02, 3.905, 12.188), V(56.88, 3.905, 12.188), -Z, 1, 170); line(V(56.888, 3.905, 12.2), V(56.888, 3.905, 14.55), -X, 2, 60)
        q = np.array([[56.888, 3.905, 14.55], [56.889, 3.86, 14.60], [56.890, 3.5, 14.615], [56.889, 3.12, 14.60], [56.878, 3.022, 14.62], [56.855, 3.010, 14.66], [56.838, 3.012, 14.72], [56.825, 3.010, 14.76]]); t = np.linspace(0, 7, 60); d.tube(np.stack([np.interp(t, np.arange(8), q[:, c]) for c in range(3)], 1), .0021, 7, 2, n=6); a = V(-.95, .22, .2); a /= np.linalg.norm(a); d.turn(V(56.825, 3.010, 14.76), a, [[0, 0], [.0062, .0005], [.0070, .002], [.0070, .015], [.0062, .017], [.0055, .0165], [0, .0160]], 18, 5, 2, rand=.7); d.card(V(56.852, 3.0095, 14.668), V(1, 0, -1), V(1, 0, 1), .028, .055, (1024, 1536, 1536, 1696), 2, cls=C, bend=.004, n=5)
        # he smoked while he listened
        for p, y in ((V(56.06, 3.0, 14.17), .4), (V(56.13, 3.0, 14.21), 2.0)): a = V(math.cos(y), .03, math.sin(y)); d.turn(p + Y * .0042, a, [[0, -.013], [.0036, -.0128], [.0040, -.012], [.0040, .009], [.0031, .0135], [.0014, .0155], [0, .0155]], 14, 8, 2, rand=.94)
        d.card(V(56.10, 3.0022, 14.19), X, -Z, .11, .10, (1536, 1536, 1792, 1792), 2, cls=C, n=4)
        # a moth that came for the light; needles and grit the wind brought in
        d.card(V(52.93, 3.0075, 11.43), V(1, 0, .5), V(.5, 0, -1), .052, .052, (1024, 1024, 1536, 1536), 1, cls=C, bend=-.003, n=6, rand=.4); d.card(V(50.72, 3.006, 7.38), V(-.4, 0, 1), V(1, 0, .4), .040, .040, (1024, 1024, 1536, 1536), 0, cls=C, bend=-.002, n=6, rand=.7)
        for z, x, w, y in ((5.24, 50.30, .34, .2), (5.33, 50.72, .38, 1.9), (5.72, 50.16, .28, 3.0), (6.02, 50.84, .26, 4.4), (6.44, 50.1, .22, .9)): d.card(V(x, 3.0045, z), V(math.cos(y), 0, math.sin(y)), V(math.sin(y), 0, -math.cos(y)), w, w, (1536, 1024, 2048, 1536), 0, cls=C, wave=.002, n=5)
        # fluff where the air slows down: behind the joints, in the corners, at the end
        q = np.random.default_rng(41)   # no two alike, and only half of the places
        def fl(i, x, z, w):
            if q.random() < .5: return
            w *= q.choice([.35, .6, 1., 1.25], p=[.35, .3, .25, .1]); d.card(V(x, 3.0 + w * .10, z), V(math.cos(x * 9 + z * 7), 0, math.sin(x * 9 + z * 7)), V(math.sin(x * 9 + z * 7), .1, -math.cos(x * 9 + z * 7)), w, w * q.uniform(.32, .95), ((0, 1024, 512, 1536), (512, 1024, 1024, 1536), (512, 1024, 0, 1536), (1024, 1536, 512, 1024))[q.integers(4)], i, cls=C, bend=w * .16, n=6, rand=q.random())
        for z in (6.56, 6.6, 9.57, 9.62, 11.07, 11.9, 12.1): fl(0, 50.06 + r.uniform(0, .06), z + r.uniform(-.02, .03), r.uniform(.07, .15)); fl(0, 50.93 - r.uniform(0, .05), z + r.uniform(-.02, .03), r.uniform(.05, .13))
        for x in (50.1, 50.16, 51.58, 52.0, 54.58, 54.9, 55.6): fl(1, x + r.uniform(-.02, .03), 12.13 - r.uniform(0, .04), r.uniform(.07, .16)); (fl(1, x + 1.1 + r.uniform(-.02, .03), 11.26 + r.uniform(0, .04), r.uniform(.05, .12)) if x < 54.5 else 0)
        for z in (12.76, 13.2, 14.27, 15.6, 15.8, 15.83): fl(2, 55.98 + r.uniform(0, .04), z, r.uniform(.07, .17)); fl(2, 56.83 - r.uniform(0, .04), z + .03, r.uniform(.06, .15))
        web = lambda i, c, a, b, w: d.card(c + (a + b) * w / 2, a, -b, w, w, (0, 0, 1024, 1024), i, cls=C, bend=.03 * w, n=8, wave=.006)
        web(0, V(50.0, 4, 11.06), X, -Y, .34); web(0, V(51, 4, 9.56), -X, -Y, .26); web(1, V(50.02, 4, 12.18), X, -Y, .42); web(1, V(54.55, 4, 12.2), -Z, -Y, .30); web(1, V(51.55, 4, 11.2), Z, -Y, .22); web(2, V(55.9, 4, 15.88), X, -Y, .46); web(2, V(56.9, 4, 15.86), -X, -Y, .38); web(2, V(56.9, 4, 14.25), -X, -Y, .25); web(0, V(50, 4, 5.07), X, -Y, .24)
        d.card(V(56.4, 3.80, 15.80), X, Y, .92, .42, (1024, 0, 2048, 1024), 2, cls=C, bend=.05, n=9, wave=.012); d.card(V(50.36, 3.86, 12.02), V(1, 0, -.35), Y, .62, .30, (1024, 0, 2048, 1024), 1, cls=C, bend=.05, n=8, wave=.01)
class Embassy(Story):
    """Put in for the telex machines in 1974, joined to the old flue with a hammer, and never opened since. Soot came through the hole; nobody has crawled here before."""
    keys = {'telex_vent': dict(pos=[23.75, 1.13, 15.6], power=9, size=.02, probe=[22.9, 2.4, 14.4]), 'visa_vent': dict(pos=[21.6, 2.72, 8.4], power=6, size=.05, probe=[22.9, 2.3, 7.4]), 'hall_vent': dict(pos=[16.6, 6.2, 11.6], power=6, size=.05, probe=[17.8, 3.6, 10.2]), 'ret_telex': dict(pos=[23.6, 1.3, 16.8], power=8, size=.03, probe=[21.4, .7, 19.4]), 'ret_hall': dict(pos=[14.0, 1.9, 18.2], power=5, size=.04, probe=[18.0, .8, 19.4])}
    def dress(s, d):
        C = 10; r = np.random.default_rng(1974)
        d.paint(1, 0, 1, (12.05, 3.62), 1, .40, .086, (0, 1536, 1024, 1756)); d.paint(1, 0, -1, (6.05, 3.87), -1, .30, .033, (0, 1892, 640, 1962)); d.paint(1, 0, 1, (15.7, 3.60), 1, .118, .072, (640, 1760, 1000, 1980))
        lying(d, 1, V(22.62, 3.0, 9.12), .7); lying(d, 1, V(23.21, 3.0, 11.35), 2.1); lying(d, 0, V(24.1, 3.0, 3.34), 1.3)
        web = lambda i, c, a, b, w: d.card(c + (a + b) * w / 2, a, -b, w, w, (0, 0, 1024, 1024), i, cls=C, bend=.03 * w, n=8, wave=.006)
        web(1, V(22.4, 4, 18.68), X, -Y, .46); web(1, V(23.4, 4, 18.66), -X, -Y, .34); web(1, V(22.4, 4, 13.02), X, -Y, .26); web(1, V(23.4, 4, 8.3), -X, -Y, .30); web(1, V(23.38, 4, 3.12), -X, -Y, .38); web(2, V(19.04, 4, 10.48), X, -Y, .28); web(0, V(24.92, 4, 3.12), -X, -Y, .24); web(3, V(19.02, 1.04, 20.08), X, -Y, .22)
        d.card(V(22.9, 3.84, 18.55), X, Y, .94, .32, (1024, 0, 2048, 1024), 1, cls=C, bend=.05, n=9, wave=.012); d.card(V(22.78, 3.86, 6.02), V(1, 0, -.35), Y, .66, .27, (1024, 0, 2048, 1024), 1, cls=C, bend=.05, n=8, wave=.01)
        d.card(V(22.72, 3.0075, 14.72), V(1, 0, .5), V(.5, 0, -1), .050, .050, (1024, 1024, 1536, 1536), 1, cls=C, bend=-.003, n=6, rand=.4); d.card(V(23.12, 3.006, 7.95), V(-.4, 0, 1), V(1, 0, .4), .040, .040, (1024, 1024, 1536, 1536), 1, cls=C, bend=-.002, n=6, rand=.7)
        def fl(i, x, y, z, w):
            a = x * 9 + z * 7; w *= r.choice([.4, .7, 1., 1.3], p=[.3, .3, .25, .15]); d.card(V(x, y + w * .10, z), V(math.cos(a), 0, math.sin(a)), V(math.sin(a), .1, -math.cos(a)), w, w * r.uniform(.35, .95), ((0, 1024, 512, 1536), (512, 1024, 1024, 1536), (512, 1024, 0, 1536), (1024, 1536, 512, 1024))[r.integers(4)], i, cls=C, bend=w * .16, n=6, rand=r.random())
        for k in range(26): z = r.uniform(4.4, 18.5); fl(1, 22.4 + r.uniform(.01, .07) if k % 2 else 23.4 - r.uniform(.01, .07), 3., z, r.uniform(.06, .16))
        for k in range(9): fl(0, r.uniform(23.5, 24.8), 3., 3.1 + r.uniform(.01, .05) if k % 2 else 4.1 - r.uniform(.01, .05), r.uniform(.06, .14))
        for k in range(7): fl(2, r.uniform(19.2, 22.2), 3., 9.5 + r.uniform(.01, .05) if k % 2 else 10.5 - r.uniform(.01, .05), r.uniform(.06, .14))
        for k in range(5): fl(3, r.uniform(19.15, 20.3), .06, 19.1 + r.uniform(.01, .05) if k % 2 else 20.1 - r.uniform(.01, .05), r.uniform(.05, .12))
class CheckIn(Story):
    keys = {'roof': dict(gain=3)}   # the air unit stands under the open sky, where the way in begins: about as light as in the classic picture
class Flashpoint(Story):
    # lit rooms below and above: with the usual strength the shafts stayed three to five times darker than in the classic picture
    keys = {'g_dry': dict(power=19), 'g_mess': dict(power=19), 'g_cine': dict(power=27), 'g_ctrl': dict(power=36)}
ALL = {'m9_flashpoint': Flashpoint, 'm1_checkin': CheckIn, 'm2_thunder': Thunder, 'm3_embassy': Embassy}
of = lambda id: ALL.get(id, Story)()
