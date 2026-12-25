"""The guards' guns once more, for the hands of the player: seen from a hand's breadth, taken apart where he works them, hollow where he can look in.
Same tracing, same builders as guns.py, with more facets; HELD[gun]() -> {part: solids}. Parts: body, moving (what goes with the cocking handle), mag, trigger, lever."""
import guns, shape
from guns import *
shape.FINE = 2
PART = {}
def knob(mat, pts, r, n=12):
    """bent rod whose thickness changes along the way, ends rounded over"""
    st = spline([(*p, q) for p, q in zip(pts, r)], 5); a, b = Vector(st[0][:3]), Vector(st[-1][:3]); d = (b - Vector(st[-2][:3])).normalized(); R = st[-1][3]; o = st + [(*(b + d * R * .7 * sin(t)), R * cos(t)) for t in (.45, .85, 1.2, 1.45)]; n *= shape.FINE; L = []; P = [Vector(q[:3]) for q in o]
    for i, q in enumerate(o):
        t = (P[min(len(P) - 1, i + 1)] - P[max(0, i - 1)]).normalized(); u = Vector((0, 0, 1)); u = (u - t * u.dot(t)).normalized(); w = t.cross(u); L.append([P[i] + (u * cos(tau * k / n) + w * sin(tau * k / n)) * q[3] for k in range(n)])
    return loft(L, mat=mat)

def ak_receiver(f1, bot, top, mag, port, cover_end, y0=8):
    """a pressed box: well for the magazine, chamber face, a carrier that runs back under the cover"""
    well = (mag[0] - 1.6, mag[1] + 1.6); r = cross([(-15.7, 9.5), (-15.7, bot, 3), (15.7, bot, 3), (15.7, 9.5)], -4, f1, mat='park', seg=3); cut(r, side([(-6, bot - 2), (-6, bot + 5), (0, bot - 2)], -20, 20, mat='park'))
    cut(r, side([(18, bot + 1.6), (port[1] + 1, bot + 1.6), (port[1] + 1, 14), (18, 14)], -14.2, 14.2, mat='under')); cut(r, plan([(-12.9, well[0], 1.5), (12.9, well[0], 1.5), (12.9, well[1], 1.5), (-12.9, well[1], 1.5)], bot - 3, bot + 4, mat='park', seg=3)); cut(r, turn([(5.8, port[1] - 1), (5.6, port[1] + 24)], mat='steel', n=20, cy=-1))
    H = soft([(14.9, y0), (14.9, y0 + 13), (11.8, top - 4), (3.4, top)], 6, 3); c = run('cover', [([(x * .93, y0 + (y - y0) * .16) for x, y in H], 0), ([(x * .97, y0 + (y - y0) * .60) for x, y in H], 9), (H, 23), (H, cover_end)])
    I = soft([(13.5, y0 - 3), (13.5, y0 + 12.4), (10.6, top - 5.2), (3, top - 1.6)], 5, 3); cut(c, run('under', [(I, 25), (I, cover_end + 4)]))
    cut(c, side([(port[0], y0 - 2), (port[0], y0 + 9.6, 2), (port[0] + 5, y0 + 10.5, 3), (port[1] + 9, y0 + 10.5), (port[1] + 9, y0 - 2)], 8.5, 20, mat='cover', seg=3), side([(port[0] - 52, y0 - 2), (port[0] - 52, y0 + 9.4, 4), (port[0] + 2, y0 + 9.4), (port[0] + 2, y0 - 2)], 8.5, 20, mat='cover', seg=3))
    h = port[1] - 6; a, b = port[1] - 94, port[1] + 2
    car = cross([(-9.4, y0 - 4, 1.5), (12.6, y0 - 4, 1), (12.6, y0 + 8.4, 2.6), (7, y0 + 13.5, 4), (-7, y0 + 13.5, 4), (-9.4, y0 + 8, 3)], a, b, mat='carrier', seg=5)
    cut(car, side([(b - 34, y0 - 5), (b - 30, y0 + 1.6, 2), (b + 2, y0 + 1.6), (b + 2, y0 - 5)], -2, 20, mat='carrier', seg=4), side([(a - 1, y0 + 9.5), (a - 1, y0 + 15), (a + 26, y0 + 15), (a + 20, y0 + 9.5, 2)], -20, 20, mat='carrier', seg=4))
    bolt = turn([(5.6, a + 6), (6.4, a + 7), (6.4, b - 30), (8.2, b - 27), (8.2, b - 9), (7.2, b - 8), (7.2, b - 3), (5, b - 2.6), (5, b - 4)], mat='carrier', n=24, cy=-1)
    PART['moving'] = [car, bolt, knob('carrier', [V(10, y0 + 5, h), V(17, y0 + 5, h), V(24, y0 + 5.4, h + 1.4), V(30, y0 + 6.4, h + 4.6), V(33.4, y0 + 7.2, h + 7.8)], [4.4, 4.0, 3.9, 4.3, 4.5])]
    spring = [turn([(1.5, 20), (1.5, port[1] - 96)], mat='steel', n=10, cy=y0 + 8)] + [tube([V(3.4 * cos(k * tau / 10), y0 + 8 + 3.4 * sin(k * tau / 10), 22 + k * .46) for k in range(150)], .55, 5, mat='steel')]
    ej = box('steel', well[0] - 2, well[1] - 20, -8, -4, -13.6, -11.6)
    return [r, c, box('steel', -5, 3, y0 + 5, y0 + 11, -4.5, 4.5, 1), ej] + spring
def ak_guard(f, y): g, t = GUARD(f, y); PART['trigger'] = [t]; return [g]
def ak_lever(f, y, tip): PART['lever'] = LEVER(f, y, tip); return []
GUARD, LEVER = guns.ak_guard, guns.ak_lever

def ak_mag(mat, cap, F, K, hw, p, floor, floorhw):
    """to its lips: the mouth stands open, a follower lies under the cartridges"""
    f0, f1 = K[0][0], F[0][0]; m = blade(mat, [(f1 - .6, F[0][1] + 22)] + F, [(f0 - .6, K[0][1] + 22)] + K, hw, p, 24, 3); top = F[0][1] + 22; w = hw - 1.5
    cut(m, box(mat, f0 + 3, f1 - 3.4, top - 15, top + 3, -w, w, 1.2)); lip = lambda s: loft([[V(s * x, y, f) for x, y in ((w + .3, top - 4.5), (w + .3, top + .6), (w - 2.2, top + 1.5), (w - 4.4, top - .2), (w - 3.8, top - 1.2), (w - 1.6, top - 1.2))] for f in (f0 + 2, f1 - 17)], mat=mat)
    fol = side([(f0 + 4, top - 14), (f0 + 4, top - 8.5, 2), (f1 - 12, top - 7.5, 3), (f1 - 5, top - 11, 2), (f1 - 5, top - 14)], -w + .5, w - .5, mat=mat, seg=4, ease=1, esteps=2)
    return [m, *both(lip), fol, side([(f1 - 1.6, top - 13), (f1 - 1.6, top - 5), (f1 + 3.2, top - 6.5, 1), (f1 + 3.6, top - 12, 1.5)], -5.5, 5.5, mat=mat, seg=3), side([(f0 + 1, top - 21), (f0 - 4.6, top - 20, 1.5), (f0 - 4.2, top - 11.5, 1), (f0 + 1, top - 10)], -4.6, 4.6, mat=mat, seg=3), blade(cap, *floor, floorhw, p, 22, 1)]

def rifle_round(rim, sh, neck, slug, tip, y, f):
    """steel case under green lacquer, copper-washed bullet; lies where the magazine offers it, rim at f"""
    c = turn([(rim - .5, f), (rim, f + .4), (rim, f + 1.5), (rim - .9, f + 2.1), (rim - .9, f + 2.9), (rim - .05, f + 3.8), (sh, f + 30.5), (neck, f + 33.8), (neck, f + 38.6), (slug + .1, f + 38.7)], mat='shell', n=16, cy=y); L = tip - 38.7
    b = turn([(slug, f + 38.2), (slug, f + 38.7 + L * .28)] + [(slug * (1 - ((k / 8) ** 2.1)) + .3 * (k / 8), f + 38.7 + L * (.28 + .7 * k / 8)) for k in range(1, 9)] + [(0, f + tip)], mat='slug', n=16, cy=y); return [c, b]

def size(o):
    """x0 x1 y0 y1 f0 f1 of a solid"""
    q = [(v.co.x, v.co.y, -v.co.z) for v in o.data.vertices]; return [g(c) for c in zip(*q) for g in (min, max)]
def drop(B, *boxes):
    """leaves out the solids that lie wholly in one of these boxes"""
    K = []
    for o in B:
        s = size(o)
        if any(all(s[2 * k] >= b[2 * k] - .3 and s[2 * k + 1] <= b[2 * k + 1] + .3 for k in range(3)) for b in boxes): bpy.data.objects.remove(o)
        else: K.append(o)
    if len(B) - len(K) != len(boxes): raise SystemExit(f'held.drop: {len(B) - len(K)} of {len(boxes)} found')
    return K
def notch(f0, f1, y0, wide, shoulder, deep, hw):
    """rear sight leaf, its notch where the classic gun aims"""
    n = side([(f0, y0), (f1, y0), (f1, shoulder), (f0, shoulder)], -wide, wide, mat='steel', ease=.25, esteps=1); cut(n, cross([(-hw, shoulder + 9), (-hw, deep, hw * .9), (hw, deep, hw * .9), (hw, shoulder + 9)], f0 - 9, f1 + 9, mat='steel', seg=6)); return n
def post(f, y0, top, r=.9):
    """front sight: a round pin on its threaded foot"""
    return loft([[V(q * cos(tau * k / 16), y, f + q * sin(tau * k / 16)) for k in range(16)] for y, q in ((y0, 2.3), (top - 7.6, 2.3), (top - 7, 1.3), (top - 5, r), (top, r))], mat='steel')

def akms():
    PART.clear(); guns.ak_receiver, guns.ak_guard, guns.ak_lever = (lambda f1, bot, top, mag, port, end, y0=8: ak_receiver(f1, bot, top, (146, 204), port, end, y0)), ak_guard, ak_lever; body = []
    for o in guns.akms():
        if o.data.materials[0].name in ('ribmag', 'magcap'): bpy.data.objects.remove(o)
        else: body.append(o)
    body = drop(body, (-6.4, 6.4, 42, 50, 217, 222.4), (-1.3, 1.3, 20, 42, 584, 588)) + [notch(217.5, 222, 42, 6.4, 47.7, 45, 1.35), post(586, 21, 43)]
    for o in body: # the hub of the stock stands clear of the arm that ends in it
        if (q := size(o))[0] * q[1] > 0 and abs(q[4] - 5.6) < .5 and abs(q[5] - 36.4) < .5 or abs(q[5] - 28) < .4 and abs(q[4] - 14) < .4: warp(o, lambda x, y, f: (x + (math.copysign(.9, x) if abs(x) > 18.5 else 0), y, f))
    F = [(204, -26), (206.6, -48), (214, -74), (229, -97), (251, -118), (288, -137)]; K = [(146, -26), (150, -60), (161, -96), (181, -134), (211, -165), (261, -196)]
    return dict(body=body, mag=ak_mag('ribmag', 'magcap', F, K, 11.9, .24, ([(286, -134.5), (292.5, -139.5)], [(257.5, -192), (263.5, -200)]), 13.2), round=rifle_round(5.66, 5.05, 4.32, 3.95, 55.8, -8.4, 149), **PART)
HELD = dict(akms=akms)
SHEET = 4096
