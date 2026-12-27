"""The guards' guns once more, for the hands of the player: seen from a hand's breadth, taken apart where he works them, hollow where he can look in.
Same tracing, same builders as guns.py, with more facets; HELD[gun]() -> {part: solids}. Parts: body, moving (what goes with the cocking handle), mag, trigger, lever."""
import os, guns, shape
from guns import *
shape.FINE = 2
PART = {}
def knob(mat, pts, r, n=12):
    """bent rod whose thickness changes along the way, ends rounded over"""
    st = spline([(*p, q) for p, q in zip(pts, r)], 5); a, b = Vector(st[0][:3]), Vector(st[-1][:3]); d = (b - Vector(st[-2][:3])).normalized(); R = st[-1][3]; o = st + [(*(b + d * R * .7 * sin(t)), R * cos(t)) for t in (.45, .85, 1.2, 1.45)]; n *= shape.FINE; L = []; P = [Vector(q[:3]) for q in o]
    for i, q in enumerate(o):
        t = (P[min(len(P) - 1, i + 1)] - P[max(0, i - 1)]).normalized(); u = Vector((0, 0, 1)); u = (u - t * u.dot(t)).normalized(); w = t.cross(u); L.append([P[i] + (u * cos(tau * k / n) + w * sin(tau * k / n)) * q[3] for k in range(n)])
    return loft(L, mat=mat)

def ak_receiver(f1, bot, top, mag, port, cover_end, y0=8, ribs=()):
    """a pressed box: well for the magazine, chamber face, a carrier that runs back under the cover"""
    well = (mag[0] - 1.6, mag[1] + 1.6); r = cross([(-15.7, 9.5), (-15.7, bot, 3), (15.7, bot, 3), (15.7, 9.5)], -4, f1 + 2.4, mat='park', seg=5, ease=2.4, esteps=4); cut(r, side([(-6, bot - 2), (-6, bot + 5), (0, bot - 2)], -20, 20, mat='park'))
    cut(r, side([(18, bot + 1.6), (port[1] + 1, bot + 1.6), (port[1] + 1, 14), (18, 14)], -14.2, 14.2, mat='under')); cut(r, plan([(-12.9, well[0], 1.5), (12.9, well[0], 1.5), (12.9, well[1], 1.5), (-12.9, well[1], 1.5)], bot - 3, bot + 4, mat='park', seg=3)); cut(r, turn([(5.8, port[1] - 1), (5.6, port[1] + 24)], mat='steel', n=20, cy=-1))
    # the cover is one pressed sheet of a millimetre, round across the top, with ribs pressed out over it that fade out down the flanks
    arch = lambda d, n=22: [(14.9 - d, y0 - (3 if d else 0)), (14.9 - d, y0 + 5)] + [((14.9 - d) * cos(t) ** .72, y0 + 10 + (top - y0 - 10 - d) * sin(t) ** .86) for t in (k / n * 1.54 for k in range(n + 1))]
    H = arch(0); out = lambda e: [(x + e * min(1, max(0, (y - y0 - 9) / 6)) * (x / 14.9), y + e * min(1, max(0, (y - y0 - 12) / 8))) for x, y in H]
    low = lambda w, k: [(x * w, y0 + (y - y0) * k) for x, y in H]; st = [(low(.93, .15), 0), (low(.945, .27), 1.2), (low(.965, .5), 5.6), (low(.985, .82), 13.5), (low(.996, .95), 18.5), (H, 24)]
    for a in ribs: st += [(H, a - 3.2), (out(.35), a - 2.1), (out(.85), a - 1), (out(.85), a + 1), (out(.35), a + 2.1), (H, a + 3.2)]
    c = run('cover', st + [(H, cover_end)]); I = arch(1.1); cut(c, run('under', [(I, 26), (I, cover_end + 4)]))
    cut(c, side([(port[0], y0 - 2), (port[0], y0 + 9.6, 2), (port[0] + 5, y0 + 10.5, 3), (port[1] + 9, y0 + 10.5), (port[1] + 9, y0 - 2)], 8.5, 20, mat='cover', seg=3), side([(port[0] - 52, y0 - 2), (port[0] - 52, y0 + 9.4, 4), (port[0] + 2, y0 + 9.4), (port[0] + 2, y0 - 2)], 8.5, 20, mat='cover', seg=3))
    h = port[1] - 6; a, b = port[1] - 94, port[1] + 2
    car = cross([(-9.4, y0 - 4, 1.5), (12.6, y0 - 4, 1), (12.6, y0 + 8.4, 2.6), (7, y0 + 13.5, 4), (-7, y0 + 13.5, 4), (-9.4, y0 + 8, 3)], a, b, mat='carrier', seg=5)
    cut(car, side([(b - 34, y0 - 5), (b - 30, y0 + 1.6, 2), (b + 2, y0 + 1.6), (b + 2, y0 - 5)], -2, 20, mat='carrier', seg=4), side([(a - 1, y0 + 9.5), (a - 1, y0 + 15), (a + 26, y0 + 15), (a + 20, y0 + 9.5, 2)], -20, 20, mat='carrier', seg=4))
    bolt = turn([(5.6, a + 6), (6.4, a + 7), (6.4, b - 30), (8.2, b - 27), (8.2, b - 9), (7.2, b - 8), (7.2, b - 3), (5, b - 2.6), (5, b - 4)], mat='carrier', n=24, cy=-1)
    PART['moving'] = [car, bolt, knob('carrier', [V(10, y0 + 5, h), V(17, y0 + 5, h), V(24, y0 + 5.4, h + 1.4), V(30, y0 + 6.4, h + 4.6), V(33.4, y0 + 7.2, h + 7.8)], [4.4, 4.0, 3.9, 4.3, 4.5])]
    spring = [turn([(1.5, 20), (1.5, port[1] - 96)], mat='steel', n=10, cy=y0 + 8)] + [tube([V(3.4 * cos(k * tau / 10), y0 + 8 + 3.4 * sin(k * tau / 10), 22 + k * .46) for k in range(150)], .55, 5, mat='steel')]
    ej = box('steel', well[0] - 2, well[1] - 20, -8, -4, -13.6, -11.6)
    return [r, c, side([(-5, y0 + 5, .6), (3, y0 + 5, 1), (3, y0 + 11, 1), (-5, y0 + 11, 2)], -4.5, 4.5, mat='steel', seg=5, ease=1, esteps=3), ej] + spring
def ak_guard(f, y): g, t = GUARD(f, y); PART['trigger'] = [t]; return [g]
def ak_lever(f, y, tip): PART['lever'] = LEVER(f, y, tip); return []
GUARD, LEVER = guns.ak_guard, guns.ak_lever

def ak_mag(mat, cap, F, K, hw, p, floor, floorhw):
    """to its lips: the mouth stands open, a follower lies under the cartridges"""
    f0, f1 = K[0][0], F[0][0]; m = blade(mat, [(f1 - .6, F[0][1] + 22)] + F, [(f0 - .6, K[0][1] + 22)] + K, hw, p, 24, 3); top = F[0][1] + 22; w = hw - 1.5
    cut(m, box(mat, f0 + 3, f1 - 3.4, top - 15, top + 3, -w, w, 1.2)); lip = lambda s: loft([[V(s * x, y, f) for x, y in ((w + .3, top - 4.5), (w + .3, top + .6), (w - 2.2, top + 1.5), (w - 4.4, top - .2), (w - 3.8, top - 1.2), (w - 1.6, top - 1.2))] for f in (f0 + 2, f1 - 17)], mat=mat)
    fol = side([(f0 + 4, top - 14), (f0 + 4, top - 8.5, 2), (f1 - 12, top - 7.5, 3), (f1 - 5, top - 11, 2), (f1 - 5, top - 14)], -w + .5, w - .5, mat=mat, seg=4, ease=1, esteps=2)
    return [m, *both(lip), fol, side([(f1 - 1.6, top - 13), (f1 - 1.6, top - 5), (f1 + 3.2, top - 6.5, 1), (f1 + 3.6, top - 12, 1.5)], -5.5, 5.5, mat=mat, seg=3), side([(f0 + 1, top - 21), (f0 - 4.6, top - 20, 1.5), (f0 - 4.2, top - 11.5, 1), (f0 + 1, top - 10)], -4.6, 4.6, mat=mat, seg=3), blade(cap, *floor, floorhw, p, 22, 1)]

def smg_mag(mat, F, K, hw, p, floor, floorhw, rise, slope=0):
    """a slim box for pistol cartridges: open mouth, two lips over the front half, follower"""
    f0, f1, top = K[0][0], F[0][0], F[0][1] + rise; m = blade(mat, [(f1 - slope, top)] + F, [(f0 - slope, top)] + K, hw, p, 20, 3); a, b = f0 - slope, f1 - slope; w = hw - 1.2
    cut(m, box(mat, a + 1.3, b - 1.3, top - 16, top + 3, -w, w, .8), side([(a + 17, top + 3), (a + 21, top - 4.5, 3), (b + 3, top - 5), (b + 3, top + 3)], -20, 20, mat=mat, seg=4)); lip = lambda s: loft([[V(s * x, y, f) for x, y in ((w + .1, top - 3), (w + .1, top + .2), (w - 1.6, top + 1.1), (w - 4.2, top + .1), (w - 3.8, top - .8), (w - 1.6, top - .8))] for f in (a + 1.6, a + 18)], mat=mat)
    fol = side([(a + 2, top - 15), (a + 2, top - 9, 2), (b - 5, top - 8, 2), (b - 2, top - 11, 1), (b - 2, top - 15)], -w + .4, w - .4, mat='steel', seg=4, ease=1, esteps=2); return [m, *both(lip), fol, blade(mat, *floor, floorhw, p, 18, 1)]

def rifle_round(rim, sh, neck, slug, tip, y, f):
    """steel case under green lacquer, copper-washed bullet; lies where the magazine offers it, rim at f"""
    c = turn([(rim - .5, f), (rim, f + .4), (rim, f + 1.5), (rim - .9, f + 2.1), (rim - .9, f + 2.9), (rim - .05, f + 3.8), (sh, f + 30.5), (neck, f + 33.8), (neck, f + 38.6), (slug + .1, f + 38.7)], mat='shell', n=16, cy=y); L = tip - 38.7
    b = turn([(slug, f + 38.2), (slug, f + 38.7 + L * .28)] + [(slug * (1 - ((k / 8) ** 2.1)) + .3 * (k / 8), f + 38.7 + L * (.28 + .7 * k / 8)) for k in range(1, 9)] + [(0, f + tip)], mat='slug', n=16, cy=y); return [c, b]

def size(o):
    """x0 x1 y0 y1 f0 f1 of a solid"""
    q = [(v.co.x, v.co.y, -v.co.z) for v in o.data.vertices]; return [g(c) for c in zip(*q) for g in (min, max)]
def take(B, n, *box):
    """takes the n solids out of the list that lie wholly in the box; with a seventh number, only those that also fill it to within so many mm"""
    fill = box[6] if len(box) > 6 else 1e9; T = [o for o in B if all(s[2 * k] <= box[2 * k] + fill and s[2 * k + 1] >= box[2 * k + 1] - fill and s[2 * k] >= box[2 * k] - .3 and s[2 * k + 1] <= box[2 * k + 1] + .3 for s in [size(o)] for k in range(3))]
    if len(T) != n:
        print(f'held.take: {len(T)} instead of {n} in {box}:', *[' '.join(f'{q:.1f}' for q in size(o)) for o in B if min(size(o)[1], box[1]) > max(size(o)[0], box[0]) and min(size(o)[3], box[3]) > max(size(o)[2], box[2]) and min(size(o)[5], box[5]) > max(size(o)[4], box[4])], sep='\n   ')
        if not os.environ.get('LAX'): raise SystemExit(1)
    for o in T: B.remove(o)
    return T
def drop(B, n, *box):
    for o in take(B, n, *box): bpy.data.objects.remove(o)
def notch(f0, f1, y0, wide, shoulder, deep, hw):
    """rear sight leaf, its notch where the classic gun aims"""
    n = side([(f0, y0), (f1, y0), (f1, shoulder), (f0, shoulder)], -wide, wide, mat='steel', ease=.25, esteps=1); cut(n, cross([(-hw, shoulder + 9), (-hw, deep, hw * .9), (hw, deep, hw * .9), (hw, shoulder + 9)], f0 - 9, f1 + 9, mat='steel', seg=6)); return n
def post(f, y0, top, r=.9):
    """front sight: a round pin on its threaded foot"""
    return loft([[V(q * cos(tau * k / 16), y, f + q * sin(tau * k / 16)) for k in range(16)] for y, q in ((y0, 2.3), (top - 7.6, 2.3), (top - 7, 1.3), (top - 5, r), (top, r))], mat='steel')

def akms():
    PART.clear(); guns.ak_receiver, guns.ak_guard, guns.ak_lever = (lambda f1, bot, top, mag, port, end, y0=8: ak_receiver(f1, bot, top, (146, 204), port, end, y0, (48, 80, 112, 144, 176, 207))), ak_guard, ak_lever; body = []
    for o in guns.akms():
        if o.data.materials[0].name in ('ribmag', 'magcap'): bpy.data.objects.remove(o)
        else: body.append(o)
    drop(body, 1, -6.4, 6.4, 42, 50, 217, 222.4); drop(body, 1, -1.3, 1.3, 20, 42, 584, 588); body += [notch(217.5, 222, 42, 6.4, 47.7, 45, 1.35), post(586, 21, 43)]
    for o in take(body, 1, -9.1, 9.1, 39, 48.3, 245.5, 257.5) + take(body, 1, -6.7, 6.7, 39.3, 46.3, 218.5, 285.5): # leaf and slide leave the line of sight free from the bottom of the notch upwards
        cut(o, side([(222.3, 44.4), (290, 43), (290, 60), (222.3, 60)], -4.6, 4.6, mat='steel')); body.append(o)
    for o in body: # the hub of the stock stands clear of the arm that ends in it
        if (q := size(o))[0] * q[1] > 0 and abs(q[4] - 5.6) < .5 and abs(q[5] - 36.4) < .5 or abs(q[5] - 28) < .4 and abs(q[4] - 14) < .4: warp(o, lambda x, y, f: (x + (math.copysign(.9, x) if abs(x) > 18.5 else 0), y, f))
    F = [(204, -26), (206.6, -48), (214, -74), (229, -97), (251, -118), (288, -137)]; K = [(146, -26), (150, -60), (161, -96), (181, -134), (211, -165), (261, -196)]
    return dict(body=body, mag=ak_mag('ribmag', 'magcap', F, K, 11.9, .24, ([(286, -134.5), (292.5, -139.5)], [(257.5, -192), (263.5, -200)]), 13.2), round=rifle_round(5.66, 5.05, 4.32, 3.95, 55.8, -8.4, 149), **PART)
def mp5():
    PART.clear(); B = guns.mp5(); D = lambda n, *b: drop(B, n, *b); D(2, -17, 17, -21, 31, 36, 270); D(2, -12.5, 12.5, -222, -38, 196, 285); D(1, -14.3, 14.3, -69, -18, 189, 235); D(2, -34.5, -2, 20, 34.5, 318, 334); D(1, -7.1, 7.1, 33, 56, 54, 88); D(1, -1.3, 1.3, 35, 48.5, 413, 419); D(1, -13.3, -6.7, 35.5, 55.3, 61, 81); D(1, 6.7, 13.3, 35.5, 55.3, 61, 81); D(1, -21.7, 21.7, -20.8, 34.3, -8.3, 43.3, 2)
    # the cap at the back is moulded: round at every edge
    C = soft([(14, -20.5), (21, -17), (21.4, 0), (17, 7), (15.4, 27), (8, 34)], 8, 9); cap = lambda w, k: [(x * w, -20.4 + (y + 20.4) * k) for x, y in C]
    B.append(run('poly', [(cap(.8, .42), -9), (cap(.87, .47), -8.5), (cap(.92, .53), -7.2), (cap(.955, .61), -4.6), (cap(.975, .72), -.5), (cap(.988, .84), 5), (cap(.996, .94), 11), (cap(1, .99), 16), (cap(1, 1), 20), (cap(1, 1), 40.2), (cap(.993, .994), 41.8), (cap(.975, .98), 42.8), (cap(.95, .96), 43.2)]))
    trig = take(B, 1, -4, 4, -103, -66, 122, 141); lever = take(B, 2, -18.3, -14, -52, -23, 91, 116) + take(B, 2, 14, 18.3, -52, -23, 91, 116); ct = take(B, 1, -8.7, 8.7, 13.3, 30.7, 257, 411)[0]
    # the receiver is a tube of sheet: hollow, with the port in its right flank and the slot of the cocking lever along the top left
    P = [(8, -20.5), (14.8, -14), (16.5, -5), (15.4, 4), (10.6, 11.5), (10.4, 24), (7.2, 28.8), (2.4, 30.4)]; R = soft(P, 4, 4); I = soft([(7.4, -19), (13.3, -13.4), (15, -5), (13.9, 3.4), (9.1, 11), (8.9, 23.4), (6.3, 27.6), (2, 29)], 3.4, 4); rc = run('stamp', [(R, 36), (R, 270)])
    slot = lambda: cross([(-30, 23.8), (-3, 23.8), (-3, 29.6), (-30, 29.6)], 219, 331, mat='under'); up = lambda: side([(219, 25), (229.5, 25), (229.5, 40), (219, 40)], -30, -5.5, mat='stamp')
    cut(rc, run('under', [(I, 40), (I, 274)])); cut(rc, side([(164, -5.5, 3.5), (214, -5.5, 3.5), (214, 11.5, 3), (164, 11.5, 3)], 6, 30, mat='stamp', seg=6), slot(), up(), box('under', 198, 229, -24, -12, -11.4, 11.4)); cut(ct, turn([(7.2, 250), (7.2, 409)], mat='under', n=20, cy=22), slot())
    # barrel block with the chamber, support tube in the cocking tube
    blk = turn([(12.6, 217), (12.9, 217.8), (12.9, 262)], mat='steel', n=30, cy=-6); cut(blk, turn([(5.2, 212), (5, 240)], mat='under', n=20, cy=-9.5), side([(214, -30), (222, -30), (217, -13)], -7, 7, mat='steel')); B += [rc, ct, blk, rod('steel', 5.2, 232, 404, 22, 14)]
    # bolt head with extractor, carrier behind it
    car = cross([(-9.6, -16.6, 3), (9.6, -16.6, 3), (12.6, -8, 3), (11.6, 2.4, 3), (6.4, 9.6, 3), (-6.4, 9.6, 3), (-11.6, 2.4, 3), (-12.6, -8, 3)], 96, 201, mat='carrier', seg=5, ease=.6, esteps=2); cut(car, side([(170, 4.8), (203, 4.8), (203, 12), (174, 12, 3)], -20, 20, mat='carrier', seg=5), *[box('carrier', 106 + 9 * k, 110 + 9 * k, -12, 1, 10.9, 20) for k in range(6)])
    head = turn([(8.6, 199), (8.9, 199.5), (8.9, 203), (7.8, 203.6), (7.8, 214.6), (7.2, 215.4), (5.2, 215.4), (5.2, 213.6)], mat='carrier', n=24, cy=-9.5); cut(head, box('carrier', 201, 217, -7.8, -4.4, 4, 9.5)); PART['bolt'] = [car, head, side([(201.4, -7.4), (215.8, -7.4, .8), (215.8, -4.8, .8), (201.4, -4.8)], 5.2, 7.9, mat='steel', seg=3)]
    PART['moving'] = [knob('steel', [V(-3, 26.4, 322), V(-9, 26.6, 322.4), V(-15, 26.8, 323.4), V(-22, 27.1, 325.2)], [2.8, 2.9, 3.2, 3.2]), button(326, 27.2, 6.8, -19, -34.5, mat='poly', n=16, ease=2.6), cross([(-6.4, 24.2), (6, 17), (6, 27), (-6.4, 28.8)], 314, 330, mat='steel', ease=.6, esteps=2)]
    # magazine well: open from below
    w = side([(192.4, -11.5, 1), (229, -11.5, 1), (229, -19), (234, -53, 2), (199, -68, 2), (195, -60)], -14.2, 14.2, mat='stamp', seg=5, ease=1.4, esteps=3); cut(w, side([(197.6, -8), (227.8, -8), (235.6, -78), (201.6, -78)], -11.5, 11.5, mat='stamp')); B.append(w); B += both(lambda s_: side([(37, -21.6), (193, -21.6), (193, -13.6, .8), (37, -13.6, .8)], *sorted((s_ * 10, s_ * 13.9)), mat='stamp', seg=3, ease=.5, esteps=2)) # the flanges the trigger housing hangs on
    for o in B: # the rails of the stock run along the cap, not in its skin
        q = size(o)
        if abs(q[4] + 188) < .5 and abs(q[5] - 46) < .5: warp(o, lambda x, y, f: (x + (math.copysign(1.3, x) if abs(x) > 19 else 0), y, f))
    # drum of the rear sight, looked through from a hand's breadth; the pin in the hood
    # a hollow drum that leans forward; its four sides carry holes of different size and, away from the eye, an open notch
    pot = lambda m, *p: warp(loft([[V(r * cos(tau * k / 48), y, 72 + r * sin(tau * k / 48)) for k in range(48)] for y, r in p], mat=m), lambda x, y, f: (x, 42 + (y - 42) * .97 - (f - 72) * .242, 72 + (f - 72) * .97 + (y - 42) * .242))
    d = pot('steel', (37.4, 10.2), (40.6, 10.2), (41.4, 9.6), (54.4, 9.6), (55.4, 8.8)); cut(d, pot('under', (42.4, 7.2), (58, 7.2)), turn([(4.3, 52), (4.3, 68)], mat='steel', n=30, cy=49), cross([(-5.4, 62), (-5.4, 45, 3), (5.4, 45, 3), (5.4, 62)], 74, 90, mat='steel', seg=6), button(72, 48.6, 2.9, 5, 14, mat='steel', n=20), button(72, 48.6, 1.9, -5, -14, mat='steel', n=18)); B.append(button(70, 34, 3.4, 8, 11.4, mat='steel', n=18, ease=.6))
    B += [d, side([(54, 33), (88, 33), (86, 40, 2), (58, 40, 2)], -7.5, 7.5, mat='steel', seg=3, ease=1, esteps=2), post(416, 35, 49, .85)]
    F = [(227, -40), (233, -72), (240, -108), (250, -141), (264, -172), (280, -200)]; K = [(199, -40), (202, -80), (210, -119), (222, -152), (238, -184), (255, -214)]
    return dict(body=B, mag=smg_mag('smgmag', F, K, 10.8, .2, ([(280, -197.5), (283.5, -204)], [(252.5, -212.5), (257, -220.5)]), 12.2, 24, 1.5), trigger=trig, lever=lever, **PART)
def aks74u():
    PART.clear(); guns.ak_receiver, guns.ak_guard, guns.ak_lever = (lambda f1, bot, top, mag, port, end, y0=8: ak_receiver(f1, bot, top, (143, 212), port, end, y0, (62, 104))), ak_guard, ak_lever; B = guns.aks74u()
    drop(B, 2, -14, 14, -212, -26, 140, 270); drop(B, 1, -5.1, 5.1, 41, 58, 157, 178); drop(B, 1, -1.3, 1.3, 34, 57, 408, 414); B += [notch(160, 176, 41.5, 5, 57, 54, 1.35), post(411, 35, 57)]
    F = [(212, -28), (216, -56), (223, -86), (234, -115), (248, -143), (266, -171)]; K = [(144, -28), (151, -68), (162, -105), (176, -140), (193, -172), (211, -203)]
    return dict(body=B, mag=ak_mag('agmag', 'agmag', F, K, 12.2, .27, ([(263.5, -166), (268, -174)], [(207, -197), (212.5, -208)]), 13.4), round=rifle_round(5, 4.7, 3.2, 2.8, 57, -10.4, 147.5), **PART)

def skorpion():
    PART.clear(); B = guns.skorpion(); drop(B, 2, -14, 14, -13, 15.4, 0, 200); drop(B, 2, -10.4, 10.4, -143, -29, 102, 166); knobs = take(B, 1, -24.6, -12, -8, 12, 168, 186) + take(B, 1, 12, 24.6, -8, 12, 168, 186)
    drop(B, 1, -5.7, 5.7, 11.5, 22.6, 34, 47); drop(B, 1, -1.1, 1.1, 13.5, 24, 183, 189); trig = take(B, 1, -3.3, 3.3, -72, -41.5, 59, 73.5); lever = take(B, 1, -16.6, -12, -32, -20, 25, 37) + take(B, 1, -18.8, -14, -45, -22, 27, 48); low = take(B, 1, -12.7, 12.7, -45, -11, -9.5, 198)[0]
    # upper: hollow, port in the roof, a slot in each side for the knobs
    P = lambda d: [(13.2 - d, -12.6 + d), (13.9 - d, -9), (13.9 - d, 8.4 - d * .4), (11 - d * .7, 13.4 - d), (4.4 - d * .4, 15.2 - d)]; U = soft(P(0), 4, 6); lo = lambda k, w: [(x * w, y if y < 0 else y * k) for x, y in U]; u = run('stamp', [(lo(.86, .985), 1.5), (U, 3), (U, 193), (lo(.55, .94), 199)])
    cut(u, run('under', [(soft(P(1.4), 3, 5), 6), (soft(P(1.4), 3, 5), 186)])); cut(u, plan([(-6.4, 112, 3), (6.4, 112, 3), (6.4, 158, 3), (-6.4, 158, 3)], 8, 20, mat='stamp', seg=6), side([(120.5, -1.9, 3.8), (181.2, -1.9, 3.8), (181.2, 5.9, 3.8), (120.5, 5.9, 3.8)], -20, 20, mat='stamp', seg=8), box('under', 101.5, 134, -20, -8, -9.5, 9.5))
    cut(low, side([(101.4, -6), (134, -6), (139.4, -60), (104.6, -60)], -9.5, 9.5, mat='stamp')); brl = turn([(6.8, 158.6), (7.2, 159), (7.2, 214)], mat='steel', n=24, cy=-7.5); cut(brl, turn([(4.4, 150), (4.2, 176)], mat='under', n=18, cy=-7.5)); B += [u, low, brl, box('steel', 168, 186, -12, 12, -12, -7.4), box('steel', 182, 187, -11, 12.4, -12, 12)]
    # the bolt with its arms along the barrel, in which the knobs sit
    b = cross([(-11.4, -10.4, 1.5), (11.4, -10.4, 1.5), (11.4, 7.6, 3), (9, 11.4, 2), (-9, 11.4, 2), (-11.4, 7.6, 3)], 74, 157.6, mat='carrier', seg=5, ease=.5, esteps=2); cut(b, box('carrier', 150, 160, -13, 13.5, 2.2, 5.6), side([(76, 9.4), (138, 9.4), (134, 14), (80, 14)], -2.4, 2.4, mat='carrier'), side([(150, -14), (160, -14), (160, -10.6), (152, -9)], -5, 5, mat='carrier'))
    ext = side([(134, 9.8), (158.6, 9.8), (158.6, 7), (156, 7), (156, 11.6, 1), (136, 12)], 2.5, 5.3, mat='steel', seg=3); PART['moving'] = [b, ext, *both(lambda s: box('carrier', 156, 181, -5, 8.6, *sorted((s * 8.4, s * 11.4)), .6)), *knobs]
    B += [notch(40.5, 45.5, 12, 5.6, 21.1, 18.7, 1.15), post(186, 14, 21, .8)]
    F = [(134, -30), (138, -58), (146, -85), (154.4, -107), (162.4, -126)]; K = [(103, -30), (106, -70), (114, -98), (123.6, -120), (134, -138.6)]
    return dict(body=B, mag=smg_mag('smgmag', F, K, 8.8, .2, ([(160.6, -121.8), (164.6, -127.4)], [(131.6, -135), (135.4, -142)]), 10.2, 15, .6), trigger=trig, lever=lever, **PART)

def uzi():
    PART.clear(); B = guns.uzi(); drop(B, 1, -21.7, 21.7, -13, 38, -.5, 369, 2); drop(B, 1, -19.1, 18.5, -8.1, 33.1, 117, 201); drop(B, 2, -12.3, 12.3, -185.2, -119, 135, 174); drop(B, 1, -6.1, 6.1, 27.5, 54.2, 13, 35); drop(B, 1, -1.6, 1.6, 28.5, 49, 347, 352)
    PART['moving'] = take(B, 1, -10.2, 10.2, 32.5, 47.2, 257, 279); trig = take(B, 1, -3.5, 3.5, -61.5, -27.5, 190, 206); grip = take(B, 1, -17.3, 17.3, -132, -27, 117, 178, 3)[0]; low = take(B, 1, -20.8, 20.8, -30.4, -3.8, 104, 232, 2)[0]
    T = lambda y, d=0: soft([(21.4 - d, -12.4 + d), (21.5 - d, 22), (19.4 - d, y - 1.6 - d * .6), (14 - d * .5, y - d)], 2.4 if d == 0 else 1.6, 4); st = ((30, 0), (30, 44), (34.5, 82), (37.5, 130), (37.5, 200), (34, 292), (30.5, 300), (30.5, 368)); rc = run('park', [(T(y), f) for y, f in st]); cut(rc, run('under', [(T(y, 1.5), f) for y, f in ((30, 2), (30, 44), (34.5, 82), (37.5, 130), (37.5, 200), (34, 292), (30.5, 300), (30.5, 340))]))
    cut(rc, side([(130, 6, 2), (184, 6, 2), (184, 31, 2), (130, 31, 2)], 12, 30, mat='park', seg=6), plan([(-4, 190, 4), (4, 190, 4), (4, 279, 4), (-4, 279, 4)], 20, 50, mat='park', seg=6), box('under', 137, 173, -20, -4, -11.6, 11.6)); ch = lambda m: side([(136.8, -2), (172.8, -2), (172.8, -190), (136.8, -190)], -11.4, 11.4, mat=m); cut(low, ch('park')); cut(grip, ch('under'))
    brl = turn([(8, 187), (8.4, 187.6), (8.4, 400)], mat='steel', n=26, cy=-.5); cut(brl, turn([(6.6, 180), (5.1, 189), (5, 214)], mat='under', n=20, cy=-.5)); B += [rc, low, grip, brl, box('steel', 296, 301, -10, 29, -19.5, 19.5)]
    # the bolt runs over the barrel: a block behind the face, a shell on the left of it
    b = cross([(-17.4, -9.6, 2), (17.4, -9.6, 2), (17.6, 20, 3), (14, 27.4, 4), (-14, 27.4, 4), (-17.6, 20, 3)], 104, 185.4, mat='carrier', seg=5, ease=.6, esteps=2); cut(b, turn([(5.4, 184), (5.4, 190)], mat='carrier', n=20, cy=-.5), side([(120, -14), (190, -14), (190, -7.6), (124, -7.6)], -7, 7, mat='carrier'), box('carrier', 160, 190, 1.2, 4.4, 9, 20)); sh = cross([(-17.4, -9.6, 2), (-9.4, -9.6), (-9.4, 9.4), (8, 9.4), (10, 27.4, 3), (-14, 27.4, 4), (-17.6, 20, 3)], 184, 288, mat='carrier', seg=5, ease=.6, esteps=2)
    PART['bolt'] = [b, sh, side([(161, 1.6), (187.2, 1.6), (187.2, 4), (161, 4)], 9.4, 17.9, mat='steel')]; ap = cross([(-6, 28), (6, 28), (6, 54, 5), (-6, 54, 5)], 21.5, 26.5, mat='steel', seg=8, ease=.5, esteps=2); cut(ap, turn([(4.6, 18), (2.5, 23.4), (2.5, 30)], mat='steel', n=22, cy=48.6)); B += [ap, box('steel', 13, 27, 28, 34, -5.6, 5.6, 1.5), post(350, 29, 48.6, .95)]
    F = [(171, -30), (171, -90), (171, -150), (171, -180)]; K = [(139, -30), (139, -90), (139, -150), (139, -180)]
    return dict(body=B, mag=smg_mag('smgmag', F, K, 10.7, .16, ([(173.4, -179.4), (173.6, -184.8)], [(136.6, -179.4), (136.4, -184.8)]), 12.2, 18), trigger=trig, **PART)

def p1():
    PART.clear(); B = guns.p1(); sl = take(B, 1, -14.1, 14.1, -18.2, 10.6, 2.5, 142)[0]; drop(B, 1, -8.4, 8.4, -9, 8, 77, 207); drop(B, 1, -2.5, 2.5, 4.5, 15, 187, 204); drop(B, 1, -5.5, 5.5, 7.5, 14.2, 12.5, 24.5); saf = take(B, 1, -17.8, -13.4, -9.6, 1.6, 25, 37) + take(B, 1, -18.2, -13.8, -9.3, 2.3, 26.5, 51); drop(B, 1, -11.8, 11.8, -123, -112.5, -3.5, 53.5)
    trig = take(B, 1, -3.3, 3.3, -55.5, -29.5, 76, 97); grip = take(B, 1, -16.9, 16.9, -118, -18, -5.5, 60.5)[0]; low = take(B, 1, -11.8, 11.8, -44.2, -17.4, -9, 56.4)[0]; fr = take(B, 1, -14.2, 14.2, -33.6, -17.4, 47.5, 140.5)[0]
    ch = lambda m: side([(61.4, -8), (24.2, -8), (-2.4, -128), (38, -128)], -8.2, 8.2, mat=m); cut(grip, ch('under')); cut(low, ch('under')); cut(fr, ch('alloy')); br = turn([(6.8, 83.2), (7, 83.8), (7, 141), (6.9, 186), (7.4, 188.4), (8.3, 189), (8.3, 200.6), (7.6, 202), (7.6, 205), (6.9, 206)], mat='blue', n=26, cy=-.5); cut(br, turn([(5.6, 78), (5.05, 84.6), (5, 106)], mat='under', n=20, cy=-.5)); bored(br, 4.7, 206, -.5)
    fs = side([(188, 5), (203, 5), (203, 9), (201, 13.4, 2), (195, 14.4, 1), (191, 8)], -1.25, 1.25, mat='blue', seg=5, ease=.2, esteps=1); rs = side([(13, 8), (24, 8.4), (20.4, 14.4, .6), (13.6, 14.4, .6)], -5.4, 5.4, mat='blue', seg=3, ease=.4, esteps=2); cut(rs, cross([(-1.6, 20), (-1.6, 11.4, .8), (1.6, 11.4, .8), (1.6, 20)], 0, 40, mat='blue'))
    cut(sl, side([(60, -20), (83, -20), (83, -5.6), (60, -8)], -5.4, 5.4, mat='blue')); PART['moving'] = [sl, rs, *saf, side([(60, 6.4), (84, 6.4), (84, 8.8), (60, 8.8)], 1.6, 5, mat='steel')]; B += [br, fs, low, grip, fr]
    F = [(56.6, -36), (47.6, -76), (38.8, -116)]; K = [(20.4, -36), (11.4, -76), (2.4, -116)]
    return dict(body=B, mag=smg_mag('smgmag', F, K, 7.5, .2, ([(52.8, -116.6), (52.8, -119.6)], [(-3, -114), (-3, -121)]), 11.5, 10, -2.3), trigger=trig, **PART)
def ferrant():
    """The Ferrant 12, a gun of our own: the same numbers as src/weapon/shotgunGeo.ts. Cartridges and sling lie at the origin of the hand's frame (f -36, y -24), as the classic ones do."""
    T = 19.5; TY = -27; B = []
    # receiver: flat sides, two steps down to the stock; hollow for the bolt, port on the right, gate in the belly
    def sect(top, d=0): return [(14.4 - d, -43 + d, 1.6), (17.5 - d, -39.8 + d, 1.6), (17.5 - d, top - 7.5, 3), (15.2 - d, top - 3, 3), (9 - d, top - d, 3), (-9 + d, top - d, 3), (-15.2 + d, top - 3, 3), (-17.5 + d, top - 7.5, 3), (-17.5 + d, -39.8 + d, 1.6), (-14.4 + d, -43 + d, 1.6)]
    rc = cross(sect(T), -13, 214, mat='nickel', seg=5, ease=.7, esteps=3)
    step = side([(-30, 3.2), (5, 4.6, 1.2), (8.4, 12, 1.6), (25, 12.6, 1.2), (29.4, 24), (29.4, 60), (-30, 60)], -30, 30, mat='nickel', seg=5); cut(rc, step)
    cut(rc, turn([(12.6, 116), (12.6, 211)], mat='under', n=40), side([(112, -10, 3), (192, -10, 3), (192, 10, 3), (112, 10, 3)], 8, 30, mat='nickel', seg=6), box('under', 92, 176, -60, -13.4, -11.8, 11.8, 1.5))
    B += [rc, turn([(12.55, 214.4), (12.55, 192), (10.5, 191.6), (10.5, 214.4)], mat='steel', n=40)]                               # end of the chamber
    B += [turn([(9.9, 174.4), (9.9, 176.5), (4.6, 177.6), (0, 177.6)], mat='steel', n=36, cy=TY)]                                  # follower in the tube's mouth
    B += [strap('nickel', [(103, -41.5), (101, -53, 8), (92, -66, 10), (76, -70.5, 9), (48, -70.5, 9), (33, -64, 11), (20, -51, 12), (2, -42)], 5.6, [4, 3, 2.5, 2.3, 2.3, 2.6, 3.2, 4.6])]
    for s in (1, -1): B += [button(32, -37, 4.3, s * 17, s * (20.4 if s > 0 else 18.3), mat='steel', n=26, ease=.7), button(206, -20, 3.2, s * 17, s * 18.3, mat='steel', n=20, ease=.4), button(48, -34.5, 2.1, s * 17, s * 17.8, mat='steel', n=18, ease=.3), button(88, -34.5, 2.1, s * 17, s * 17.8, mat='steel', n=18, ease=.3)]
    # barrel, block and bead
    B += [turn([(12.4, 212), (13, 213), (13, 232), (12, 262), (11, 420), (10.5, 560), (10.3, 690)], mat='nickel', n=34), side([(643, 9), (660, 9), (659, 15.4, 1), (644, 15.4, 1)], -2.6, 2.6, mat='nickel', seg=4, ease=.5, esteps=2), side([(650, 15), (654, 15), (653.3, 20.2), (650.7, 20.2)], -.8, .8, mat='nickel')]
    B += [turn([(0, 649.2), (1.1, 649.5), (1.75, 650.6), (1.75, 653), (1.1, 654.1), (0, 654.4)], mat='bead', n=20, cy=21)]
    # tube, cap, the ring that ties it to the barrel
    B += [turn([(12.7, 211), (12.7, 558)], mat='nickel', n=34, cy=TY), turn([(12.7, 555.4), (13.9, 556), (14.6, 557.4), (14.6, 577), (13.6, 579.6), (11.6, 581.6), (7, 583), (0, 583.4)], mat='knurl', n=48, cy=TY), turn([(12.6, 451.6), (14.4, 452), (15, 453), (15, 479), (14.4, 480), (12.6, 480.4)], mat='nickel', n=36, cy=TY), side([(454, -14.5), (478, -14.5), (474, -5, 3), (458, -5, 3)], -8, 8, mat='nickel', seg=4, ease=1, esteps=2)]
    # fore-end: slim, one long groove for the fingers that runs out at both ends
    H = [(8, -46.6), (15.6, -43.4), (20.4, -36), (21.8, -27), (21.2, -20.4), (17.6, -15.2), (18.2, -9), (20.2, -4), (18.8, 1.6), (13.6, 4)]
    def fore(k, g): return half([q[:2] for q in spline([((x + (21 - x) * (1 - g) if i in (5, 6) else x) * k, TY + 5 + (v - TY - 5) * (.35 + .65 * k)) for i, (x, v) in enumerate(H)], 5)], 0)
    st = spline([(214.8, .97, 0), (217, 1, 0), (232, 1.02, .0), (239, 1.026, .45), (247, 1.03, .95), (290, 1.02, 1), (330, 1.01, 1), (380, .99, 1), (418, .97, .95), (427, .96, .45), (435, .945, 0), (443, .915, 0), (448, .86, 0), (450.4, .78, 0)], 4); B.append(loft([[V(q.x, q.y, f) for q in fore(k, min(1, max(0, g)))] for f, k, g in st], mat='walnut'))
    # stock: wrist, comb, belly, half pistol grip with its cap, pad
    S_ = [(-12.4, 3, -42.4, 16.8, 1), (-28, -1.5, -43, 16, 1), (-52, -9.5, -47, 14.8, 1), (-74, -14, -54, 14.8, 1), (-94, -14.5, -62, 16.2, .96), (-112, -11.5, -69, 17.8, .86), (-128, -10.4, -75, 18.8, .8), (-200, -14, -104, 20.6, .8), (-276, -19, -138, 21, .86)]
    def ov(top, bot, hw, k): m, h = (top + bot) / 2, (top - bot) / 2; return [q[:2] for q in spline([(hw * .06, m - h), (hw * .34, m - h * .985), (hw * .76, m - h * .86), (hw * .97, m - h * .5), (hw, m - h * .08), (hw * .95, m + h * .42), (hw * .72 * k, m + h * .84), (hw * .3 * k, m + h), (hw * .05, m + h * 1.005)], 4)]
    B.append(run('walnut', [(ov(t, b, w, k), f) for f, t, b, w, k in spline(S_, 7)])); B.append(run('rubber', [(ov(-18.8, -138.2, 21, .86), -276.2), (ov(-19.6, -140.6, 21.1, .86), -282), (ov(-20.2, -143, 21, .86), -289), (ov(-21.2, -142.6, 20.2, .84), -292.6), (ov(-23, -140, 17.5, .8), -295)]))
    B.append(blade('walnut', [(5, -40), (0, -54), (-6, -70), (-14, -88), (-19, -101)], [(-42, -39), (-46, -58), (-51, -74), (-57, -90), (-60, -105)], [14.2, 14.6, 15.4, 16, 15.4], .8, 26, 4)); B.append(blade('steel', [(-18.4, -100), (-19.4, -102), (-21, -103.2)], [(-59.4, -104), (-60, -106.4), (-59, -107.6)], [15.8, 15.8, 14.6], .8, 26, 1))
    for f, y in ((-222, -112), (566, -41)): B += [tube([V(0, y + 4, f - 8), V(0, y - 7, f - 8), V(0, y - 10.6, f - 6.6), V(0, y - 12, f - 3.6), V(0, y - 12, f + 3.6), V(0, y - 10.6, f + 6.6), V(0, y - 7, f + 8), V(0, y + 4, f + 8)], 1.35, 10, mat='steel')]
    # silencer in two stages, hung below the bore, level on top; a waist in the rear one, a cut ring near the mouth; the hole goes in
    B.append(turn([(10.2, 667.6), (14.6, 668), (16.2, 669), (17, 670.6), (17, 688), (16, 690), (12, 690.4)], mat='knurl', n=52))
    can = lambda r, f, n=112: [V(r * cos(tau * k / n), 16 - r + r * sin(tau * k / n), f) for k in range(n)]; R = [(23, 687.4), (25.6, 688), (28.4, 689.4), (29.5, 690.8), (30, 692.8), (30, 703.6), (29.6, 704.6), (28.7, 705.4), (28.7, 708), (29.6, 708.8), (30, 709.8), (30, 836.5), (29.6, 839), (28.4, 841.4), (26.4, 843.4), (25, 844.8), (24.4, 846.6), (24.4, 959.6), (24, 960.6), (23.1, 961.4), (23.1, 964.2), (24, 965), (24.4, 966), (24.4, 972.4), (23.9, 974.2), (22.9, 975.4), (21.6, 976)]
    c = loft([can(r, f) for r, f in R], mat='can'); cut(c, turn([(9.8, 950), (9.8, 974.2), (11.2, 978)], mat='under', n=36)); B.append(c)
    # bolt with its extractor, and the handle: a drop that sits well in two fingers
    b = turn([(8.8, 124), (9.6, 124.8), (9.6, 186), (8.9, 188), (8.6, 191), (8, 191.6), (0, 191.6)], mat='carrier', n=40); PART.clear(); PART['moving'] = [b, box('carrier', 126, 184, -7, 4, -6, 10.6, .8), side([(158, -2.4), (190.6, -2.4, .6), (190.6, 2.4, .6), (158, 2.4)], 8.4, 11, mat='steel', seg=3, ease=.4, esteps=2),
        loft([[V(x, r * sin(tau * k / 32), 171 + r * cos(tau * k / 32) * w) for k in range(32)] for x, r, w in spline([(8, 4.2, 1), (15, 4.05, 1), (19, 3.9, 1), (22, 3.5, 1.04), (25, 4, 1.16), (28, 4.9, 1.3), (32, 5.4, 1.35), (34.6, 5.1, 1.35), (36, 4, 1.35), (36.5, 2.2, 1.35)], 3)], mat='carrier')]
    lift = side([(101, -40, .4), (174, -40.2, .6), (175.2, -38.4, .6), (101, -37.4, .4)], -10.6, 10.6, mat='steel', seg=3, ease=.4, esteps=2); cut(lift, plan([(-4, 168, 3), (4, 168, 3), (4, 190), (-4, 190)], -50, -30, mat='steel', seg=5))
    trig = blade('steel', [(68, -40), (65.5, -48), (65.5, -55), (69.5, -63)], [(56, -40), (58.6, -48), (59.4, -56), (65.4, -65)], [3.6, 3.6, 3.5, 2.8], .7, 14, 4)
    # cartridges: brass head with its rim and cap, a paper-red hull, six folds; the fired one stands open
    O, Y = -36, -24; at = lambda p: [(r, O + f) for r, f in p]; head = lambda: turn(at([(0, .5), (3, .5), (3.1, .1), (3.4, 0), (10.6, 0), (11.2, .4), (11.2, 1.6), (10.3, 2), (10.2, 2.6), (10.28, 15.2), (10.05, 15.7), (9.6, 15.7)]), mat='brass', n=44, cy=Y)
    star = lambda r, f, d: [V(r * cos(a), Y + r * sin(a), O + f - d * (abs(cos(3 * a)) ** 6)) for a in (tau * k / 96 for k in range(96))]
    shell = loft([star(9.6, 15.2, 0), star(10.02, 15.6, 0), star(10.02, 55.2, 0), star(9.8, 56.8, 0), star(9.2, 58, 0), star(8.2, 58.4, 0), star(7.4, 58.1, .25), star(5.4, 57.4, .7), star(3, 56.7, .6), star(1.2, 56.4, .1)], mat='hull')
    spent = turn(at([(9.6, 15.2), (10.05, 15.6), (10.15, 60), (10.4, 65), (10.75, 69), (10.2, 69.2), (9.8, 66), (9.5, 58), (9.4, 30), (0, 30)]), mat='hull', n=44, cy=Y); warp(spent, lambda x, y, f: (x * (1 + .03 * max(0, (f - O - 61) / 8) * math.cos(6 * math.atan2(y - Y, x))), Y + (y - Y) * (1 + .03 * max(0, (f - O - 61) / 8) * math.cos(6 * math.atan2(y - Y, x))), f))
    # a short piece of the sling; the loader makes it a metre long and the chain gives each its length
    sl = loft([[V(x, Y + y, O + f) for x, y in ((-1.1, -14), (-.7, -15), (.7, -15), (1.1, -14), (1.1, 0), (1.1, 14), (.7, 15), (-.7, 15), (-1.1, 14), (-1.1, 0))] for f in (-30, -10, 10, 30)], mat='leather')
    return dict(body=B, lever=[lift], trigger=[trig], mag=[head(), shell], hull=[head(), spent], strap=[sl], **PART)
HELD = dict(ferrant=ferrant, akms=akms, mp5=mp5, aks74u=aks74u, skorpion=skorpion, uzi=uzi, p1=p1)
SHEET = 4096
