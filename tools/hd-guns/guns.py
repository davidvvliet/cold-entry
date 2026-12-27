"""The guns other people carry, cut from solids like the pistol (tools/hd-weapon/shape.py). Runs inside Blender.
Millimetres of each gun's own tracing, the same numbers as src/weapon/gunsGeo.ts: x right, y up, f forward. FRAME brings them to the hand,
so grips, slings and muzzle flashes solved on the classic gun stay right. Ribs, rivets, chequering and grooves under 1.5 mm are painted (paint.py)."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hd-weapon'))
import shape
from shape import *
FRAME = dict(mp5=(.97, 84, -92), akms=(1.01, 32, -62), aks74u=(1, 34, -62), skorpion=(1, 24, -66), uzi=(1, 146, -54), p1=(1, 32, -46), ferrant=(1, -36, -24))

# ---------------------------------------------------------------- more ways to make a solid
def half(h, f, s=1, dy=0): r = [(x * s, y + dy) for x, y in h]; return [V(x, y, f) for x, y in r + [(-x, y) for x, y in reversed(r)]]
def run(mat, st): """symmetric section, given as its right half from the bottom up, at several stations"""; return loft([half(*a) for a in st], mat=mat)
def soft(h, r, n=5):
    """rounds the corners of a half section; sections of one run need the same count"""
    q = fillet([(-x, y) for x, y in reversed(h)] + [(x, y, r) for x, y in h], n, n * shape.FINE if shape.FINE > 1 else 0)
    return [p for p in q if p[0] > .05]
def oval(p, n=20):
    """unit ring between circle (p = 1) and box (p near 0)"""
    o = []
    for k in range(n): a = tau * (k + .5) / n; c, s = cos(a), sin(a); o.append((math.copysign(abs(c) ** p, c), math.copysign(abs(s) ** p, s)))
    return o
def blade(mat, front, back, hw, p=.6, n=20, fine=4):
    """a grip, a magazine, a butt: front edge, back edge and half thickness at stations from top to bottom, faired through"""
    n = round(n * shape.FINE); fine = round(fine * shape.FINE) if fine > 1 else fine; m = len(front); hw = hw if isinstance(hw, (list, tuple)) else [hw] * m; st = [(*a, *b, w) for a, b, w in zip(front, back, hw)]; st = spline(st, fine) if fine > 1 else st; R = []
    for a, b, c, d, w in st: R.append([V(w * s, (b + d) / 2 + (b - d) / 2 * k, (a + c) / 2 + (a - c) / 2 * k) for k, s in oval(p, n)])
    return loft(R, mat=mat)
def strap(mat, path, hw, t, r=5):
    """bent strip of sheet: path with corner radii"""
    n = len(path); ends = [path[0]] + [q if len(q) > 2 else (*q, r) for q in path[1:-1]] + [path[-1]]; o = []
    for i, q in enumerate(ends):
        if 0 < i < n - 1:
            P, A, B = Vector(q[:2]), Vector(ends[i - 1][:2]) - Vector(q[:2]), Vector(ends[i + 1][:2]) - Vector(q[:2]); d = min(q[2], A.length * .45, B.length * .45); a, b = P + A.normalized() * d, P + B.normalized() * d; o += [tuple(a.lerp(P, k).lerp(P.lerp(b, k), k)) for k in (0, .33, .67, 1)]
        else: o.append(q[:2])
    th = (lambda k: t) if not isinstance(t, (list, tuple)) else (lambda k: float(np.interp(k * (len(t) - 1), range(len(t)), t)))
    return sweep(o, lambda i, m: [(-hw, -th(i / (m - 1)) / 2), (hw, -th(i / (m - 1)) / 2), (hw, th(i / (m - 1)) / 2), (-hw, th(i / (m - 1)) / 2)], mat=mat)
def box(mat, f0, f1, y0, y1, x0, x1, r=0): return side([(f0, y0, r), (f1, y0, r), (f1, y1, r), (f0, y1, r)], x0, x1, mat=mat, seg=3)
def rod(mat, r, f0, f1, y, n=14, x=0): return turn([(r, f0), (r, f1)], mat=mat, n=n, cx=x, cy=y)
def both(fn): return [fn(1), fn(-1)]
def loop(mat, pts, r=1.5, n=6): return tube([V(*p) for p in pts], r, n, True, mat=mat)
def bored(o, r, f, y, deep=14, n=14): return cut(o, turn([(r, f - deep), (r, f + 6)], mat='under', n=n, cy=y))

# ---------------------------------------------------------------- shared by the two Kalashnikovs
def ak_receiver(f1, bot, top, mag, port, cover_end, y0=8):
    r = cross([(-15.7, 9.5), (-15.7, bot, 3), (15.7, bot, 3), (15.7, 9.5)], -4, f1, mat='park', seg=3)
    cut(r, side([(-6, bot - 2), (-6, bot + 5), (0, bot - 2)], -20, 20, mat='park'))
    # stamped cover: rises from the back, rounded over the top; open on the right for the bolt
    H = soft([(14.9, y0), (14.9, y0 + 13), (11.8, top - 4), (3.4, top)], 6, 3); c = run('cover', [([(x * .93, y0 + (y - y0) * .16) for x, y in H], 0), ([(x * .97, y0 + (y - y0) * .60) for x, y in H], 9), (H, 23), (H, cover_end)])
    cut(c, side([(port[0], y0 - 2), (port[0] + 5, y0 + 10.5, 3), (port[1] + 9, y0 + 10.5), (port[1] + 9, y0 - 2)], 8.5, 20, mat='under', seg=3))
    bolt = side([(port[0] - 8, y0 - 3), (port[0] - 8, y0 + 9.5), (port[1] + 2, y0 + 9.5), (port[1] + 2, y0 - 3)], -8, 12.4, mat='carrier'); h = port[1] - 6
    handle = tube([V(11, y0 + 5, h), V(20, y0 + 5.2, h + .5), V(28, y0 + 6, h + 3), V(33, y0 + 7, h + 7)], 4, 10, mat='carrier')
    but = box('steel', -5, 3, y0 + 5, y0 + 11, -4.5, 4.5, 1)
    return [r, c, bolt, handle, but]
def ak_grip(dx, dy, mat):
    F = [(66, -29), (65, -50), (57, -64), (49, -82), (44, -102), (39.5, -122), (39.5, -131), (33, -137)]; B = [(8, -29), (11, -46), (15.5, -60), (12.5, -78), (6, -98), (-.5, -118), (-1, -127), (7, -134)]; S = lambda l: [(f + dx, y + dy) for f, y in l]
    return blade(mat, S(F), S(B), [14.6, 14.4, 12.6, 13, 13.8, 14.4, 14.6, 11], .62, 26, 3)
def ak_guard(f, y):
    g = strap('steel', [(f - 6, y - 1), (f - 4, y - 22, 6), (f + 6, y - 32.5, 8), (f + 46, y - 30, 7), (f + 51, y - 12), (f + 51, y + 1)], 5.6, 1.6)
    t = blade('steel', [(f + 15, y + 3), (f + 16, y - 10), (f + 21, y - 20), (f + 29, y - 26)], [(f + 5, y + 3), (f + 9, y - 10), (f + 15, y - 22), (f + 26, y - 28.5)], [3.4, 3.4, 3.3, 2.6], .7, 10, 3); return [g, t]
def ak_catch(f, y): return [box('steel', f, f + 17, y - 23, y + 2, -6.5, 6.5, 1.5), blade('steel', [(f + 14, y - 19), (f + 13, y - 28), (f + 10, y - 38)], [(f + 5, y - 19), (f + 7, y - 28), (f + 7, y - 37)], 5, .4, 8, 1)]
def ak_lever(f, y, tip):
    """selector: a long stamped lever on the right"""
    p = side([(f - 6, y - 5, 4), (f + 8, y - 7.5, 3), (tip[0] - 14, tip[1] - 4.5), (tip[0], tip[1] - 5, 1.5), (tip[0] + 5, tip[1] - 1, 1.5), (tip[0] + 5, tip[1] + 4, 1.5), (tip[0] - 16, tip[1] + 3), (f + 5, y + 8, 4), (f - 5, y + 7, 4)], 15.6, 17.8, mat='steel', seg=3); lip = side([(tip[0] - 12, tip[1] + 2), (tip[0] + 5, tip[1] + 3), (tip[0] + 5, tip[1] + 5.4), (tip[0] - 12, tip[1] + 4.4)], 15.6, 21.4, mat='steel')
    return [p, lip, button(f, y, 6.8, 15.6, 19.8, mat='steel', n=18, ease=.9)]
def ak_front(f, y0, y1, d=18):
    """front sight: collar on the barrel, two curved ears, the post between them"""
    yb = y1 - 26; b = side([(f, y0), (f + d, y0), (f + d, y0 + 21, 3), (f + d - 2, yb + 2), (f + 2, yb + 2), (f, y0 + 21, 3)], -8.6, 8.6, mat='steel', seg=3, ease=1.4, esteps=2)
    cut(b, button(f + d / 2, yb - 9, 4.4, -20, 20, mat='under', n=14)); e = side([(f + 1.5, yb), (f + d - 1.5, yb), (f + d - .5, y1 - 7, 4), (f + d - 4, y1, 3), (f + 4.5, y1, 3), (f + 1, y1 - 8, 4)], -9.2, 9.2, mat='steel', seg=3); cut(e, turn([(6.2, f - 5), (6.2, f + d + 5)], n=18, cy=y1 - 7.5, mat='steel'), box('steel', f - 5, f + d + 5, y1 - 7.5, y1 + 6, -3.6, 3.6)); post = turn([(2.2, 0), (2.2, 1)], mat='steel', n=8); bpy.data.objects.remove(post)
    return [b, e, loft([[V(1.15 * cos(tau * k / 8), y, f + d / 2 + 1.15 * sin(tau * k / 8)) for k in range(8)] for y in (yb, y1 - 5.2)], mat='steel')]

def akms():
    B = ak_receiver(250, -31, 36, None, (150, 222), 226) + [ak_grip(-4, -2, 'bake')] + ak_guard(70, -31) + ak_catch(117, -33) + ak_lever(56, -5, (143, 1))
    # rear sight: block, leaf with its slide
    B += [side([(222, 4), (294, 4), (294, 14, 2), (288, 36, 2), (262, 41, 3), (238, 40.5), (222, 36)], -12.4, 12.4, mat='steel', seg=3, ease=1, esteps=2), side([(219, 41.2), (284, 39.6), (285, 42.6), (232, 46), (219, 45.4)], -6.4, 6.4, mat='steel'), side([(246, 39.5), (257, 39.5), (257, 47.4, 1), (246, 48, 1)], -8.8, 8.8, mat='steel', seg=2)]
    n = side([(217.5, 42), (222, 42), (222, 50), (217.5, 50)], -6.4, 6.4, mat='steel'); cut(n, cross([(-1.1, 60), (0, 46.6), (1.1, 60)], 200, 240, mat='steel')); B.append(n); B += both(lambda s: side([(272, 38), (292, 36), (289, 45, 4), (280, 47, 4), (274, 44)], s * 9.4, s * 7.2, mat='steel', seg=3))
    # wood: upper on the gas tube, lower with a palm swell, steel ends
    U = soft([(12.4, 12), (15, 18), (13.6, 30), (4, 37.4)], 5, 3); B += [run('steel', [(U, 293, 1.03), (U, 299, 1.03)]), run('wood', [(U, 299, .985), (U, 301), (U, 400), (U, 402, .985)]), run('steel', [(U, 402, 1.03), (U, 407, 1.03)])]
    L = soft([(7, -23.4), (16.4, -19.6), (18.6, -6), (17.2, 10)], 6, 3); W = lambda k, d: [(x * (1 + (k - 1) * float(ss_(12, -4, y))), y - d * float(ss_(-2, -20, y))) for x, y in L]
    B += [run('wood', [(W(.98, 3), 250.5), (W(1.08, 7), 256), (W(1.18, 9.5), 268), (W(1.17, 8.5), 282), (W(1.06, 3), 302), (W(1.0, .5), 322), (L, 345), (L, 398)]), run('steel', [(L, 398, 1.035), (L, 407, 1.035)]), side([(396, -3), (409, -3), (409, 6), (396, 6)], -20, 20, mat='steel')]
    # gas tube, gas block, barrel, rod
    B += [rod('steel', 8.1, 404, 476, 21, 18), side([(470, 11.8, 1), (488, 6, 3), (484, -2), (482, -12.5, 2), (505, -12.5, 2), (505, 3, 3), (489, 28, 3), (470, 30.4, 1)], -9.2, 9.2, mat='steel', seg=3, ease=2, esteps=2), turn([(9.2, 404), (9.2, 420), (7.5, 422), (7.5, 580)], mat='steel', n=18, cy=-4), side([(512, -12), (530, -12), (530, -20, 1.5), (512, -20, 1.5)], -3, 3, mat='steel', seg=2), turn([(8.8, 510), (8.8, 532)], mat='steel', n=18, cy=-4), rod('steel', 2.5, 404, 596, -16.4, 8), rod('steel', 3.4, 590, 598, -16.4, 8)]
    B += [loop('steel', [(-19, 5, 398), (-25, 3, 398), (-26, -14, 398), (-19, -17, 398)], 1.5), loop('steel', [(-16.4, -21, 10), (-21, -23, 6), (-22, -23, -14), (-16.4, -21, -12)], 1.5)]
    B += ak_front(577, -14, 47)
    z = turn([(7.6, 594), (9, 595.5), (9, 620)], mat='steel', n=20, cy=-4); cut(z, side([(603, 8), (621, -10.5), (630, -10.5), (630, 8)], -20, 20, mat='steel')); B.append(bored(z, 5.2, 618, -4))
    # under-folding stock: hinge, stamped arms, butt
    B += both(lambda s: button(21, -13, 15.4, s * 15.4, s * 20.6, mat='steel', n=26, ease=1.2)) + both(lambda s: button(21, -13, 7, s * 20, s * 23.4, mat='steel', n=14, ease=.8))
    B += both(lambda s: side([(34, -20, 5), (34, -6, 5), (12, -5.4), (-60, -8.4), (-240, -9.4, 5), (-240, -21.5, 5), (-60, -20.8)], s * 16.4, s * 20.2, mat='steel', seg=3)) + [rod('steel', 3, 0, 1, 0)]; bpy.data.objects.remove(B.pop())
    B += [button(-240, -15.4, 8.4, -21.6, 21.6, mat='steel', n=18, ease=.8), side([(-226, -20), (-226, -12), (-220, -12), (-220, -20)], -17, 17, mat='steel')]
    but = blade('steel', [(-243, 11), (-240, -4), (-233, -20), (-232, -44), (-238, -76), (-250, -110)], [(-250, 12), (-249, -6), (-246, -24), (-246, -48), (-252, -80), (-262, -114)], [15, 17.5, 18.4, 18, 16.6, 13], .42, 16, 3); cut(but, side([(-240, -30), (-239, -46), (-245, -78), (-255, -106), (-243, -112), (-226, -76), (-222, -30)], -13, 13, mat='under')); B.append(but)
    F = [(204, -26), (206.6, -48), (214, -74), (229, -97), (251, -118), (288, -137)]; K = [(146, -26), (150, -60), (161, -96), (181, -134), (211, -165), (261, -196)]
    B += [blade('ribmag', F, K, 11.9, .24, 20, 3), blade('magcap', [(286, -134.5), (292.5, -139.5)], [(257.5, -192), (263.5, -200)], 13.2, .24, 16, 1)]
    return B
def ss_(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def aks74u():
    B = ak_receiver(263, -36, 42, None, (160, 240), 246, 9) + [ak_grip(3, -3, 'bake2')] + ak_guard(75, -35) + ak_catch(122, -36) + ak_lever(55, -8, (150, 8))
    # sight on the hinged cover: a drum leaf between two ears; hinge block over the trunnion
    B += both(lambda s: side([(148, 41), (152, 50, 4), (161, 60, 5), (172, 62, 5), (182, 56, 5), (189, 45, 3), (190, 41)], s * 10.4, s * 7.4, mat='steel', seg=3)); n = side([(158, 42), (177, 42), (175, 56, 2), (161, 57, 2)], -5, 5, mat='steel', seg=2); cut(n, cross([(-1.3, 70), (-1.3, 53.6), (1.3, 53.6), (1.3, 70)], 150, 190, mat='steel')); B.append(n)
    B += [side([(246, 4), (264, 4), (279, 13), (279, 45, 2), (246, 47.5, 2)], -13.4, 13.4, mat='steel', seg=3, ease=1, esteps=2)] + both(lambda s: side([(239, 44), (254, 44), (255, 56, 3), (248, 60, 3), (242, 53)], s * 9, s * 5.6, mat='steel', seg=3))
    U = soft([(13.4, 16), (16.4, 23), (14.6, 37), (4.4, 45)], 6, 3); B += [run('steel', [(U, 277, 1.03), (U, 285, 1.03)]), run('wood2', [(U, 285, .985), (U, 287), (U, 389), (U, 391, .985)]), run('steel', [(U, 391, 1.03), (U, 398, 1.0)])]
    L = soft([(8, -23.4), (17, -19.4), (20.4, -6), (18.2, 13)], 7, 3); W = lambda k, d: [(x * (1 + (k - 1) * ss_(14, -4, y)), y - d * ss_(-2, -20, y)) for x, y in L]
    B += [run('wood2', [(W(1.0, 8), 263), (W(1.06, 12), 268), (W(1.11, 13.5), 277), (W(1.09, 11), 291), (W(1.02, 4.5), 311), (W(1, 1), 332), (L, 352), (L, 392)]), run('steel', [(L, 392, 1.03), (L, 399, .99)]), side([(389, 2), (401, 2), (401, 12), (389, 12)], -21, 21, mat='steel')]
    B += ak_front(401, -10, 61, 20) + [turn([(8, 398), (8, 424), (10.4, 425), (10.4, 432), (13, 434), (13.2, 436), (13.2, 448), (12.5, 449), (12.5, 452), (13.2, 453), (13.2, 470), (11, 476), (6.4, 479), (6.4, 483), (12.4, 503.5), (12.4, 505), (10.6, 505), (5, 487), (5, 478)], mat='steel', n=22)]
    B += [side([(1, 9, 2), (1, -36, 2), (-20, -43, 3), (-33, -35, 3), (-33, -6, 3), (-18, 6, 3)], -13.4, 13.4, mat='steel', seg=3, ease=1, esteps=2), loop('steel', [(15.6, -13, -8), (21, -18, -10), (22, -33, -27), (18, -36, -33), (16, -22, -22)], 1.6), loop('steel', [(-20, 2, 396), (-26, 0, 396), (-27, -17, 396), (-20, -20, 396)], 1.5)]
    # folding stock: a triangle of stamped channel
    B += [side([(-20, 3), (-20, -9), (-196, -23.4), (-224, -26, 3), (-229, -11, 4), (-100, -2)], -8, 8, mat='steel', seg=3, ease=1.6, esteps=2), side([(-20, -28), (-20, -40), (-186, -95), (-204, -101, 4), (-204, -87)], -8, 8, mat='steel', seg=3, ease=1.6, esteps=2)]
    pl = blade('steel', [(-206, -14), (-206, -40), (-204, -70), (-199, -99)], [(-231, -10), (-226, -40), (-221, -72), (-215, -105)], [11, 14.5, 14.5, 12], .35, 14, 2); cut(pl, side([(-200, -34), (-212, -36), (-209, -84), (-196, -82)], -9, 9, mat='under')); B.append(pl)
    F = [(212, -28), (216, -56), (223, -86), (234, -115), (248, -143), (266, -171)]; K = [(144, -28), (151, -68), (162, -105), (176, -140), (193, -172), (211, -203)]
    B += [blade('agmag', F, K, 12.2, .27, 20, 3), blade('agmag', [(263.5, -166), (268, -174)], [(207, -197), (212.5, -208)], 13.4, .27, 16, 1)]
    return B

def mp5():
    # stamped receiver: bolt tube with the cocking-lever tube on top, a fluted flank on each side
    R = soft([(8, -20.5), (14.8, -14), (16.5, -5), (15.4, 4), (10.6, 11.5), (10.4, 24), (7.2, 28.8), (2.4, 30.4)], 4, 2); rc = run('stamp', [(R, 36), (R, 270)])
    cut(rc, side([(164, 1, 4), (214, 1, 4), (214, 11.5, 4), (164, 11.5, 4)], 10, 30, mat='carrier', seg=3)); B = [rc, side([(166, -2), (212, -2), (212, 12), (166, 12)], -8, 12.6, mat='carrier')]
    C = soft([(14, -20.5), (21, -17), (21.4, 0), (17, 7), (15.4, 27), (8, 34)], 6, 8); B += [run('poly', [([(x * .9, -20 + (y + 20) * .5) for x, y in C], -8), ([(x, -20.4 + (y + 20.4) * .74) for x, y in C], 0), (C, 14), (C, 38), (C, 43, .95)]), side([(-13, -20), (4, -20), (4, -46, 3), (-7, -46, 3), (-13, -39, 3)], -12, 12, mat='poly', seg=3, ease=1.4, esteps=2)]
    # trigger group with its grip
    B += [side([(4, -21), (193, -21), (198, -66, 2), (112, -71), (66, -71), (60, -51, 6), (45, -43, 6), (4, -41, 3)], -14.6, 14.6, mat='poly', seg=3, ease=2.2, esteps=2)]
    F = [(114, -64), (106, -82), (100, -98), (90, -116), (83, -134), (75, -152), (72, -166)]; K = [(62, -62), (60, -78), (53, -94), (43, -110), (32, -126), (23.5, -140), (28, -147)]; B.append(blade('polyg', F, K, [14.4, 13.8, 15, 16, 16.4, 16.4, 14.4], .66, 28, 3))
    B += [strap('poly', [(98, -90), (106, -105, 9), (126, -110, 10), (152, -110, 9), (163, -100, 8), (172, -68)], 6.4, [6, 4.2, 3.8, 3.8, 3.8, 4.4]), blade('steel', [(134, -67), (133, -80), (135, -90), (139, -99)], [(124, -67), (126, -82), (129, -93), (134.5, -102)], [3.2, 3.2, 3, 2.4], .7, 10, 2)]
    # magazine well, paddle, magazine
    B += [side([(190, -19), (228, -19), (234, -53, 2), (199, -68, 2), (195, -60)], -14.2, 14.2, mat='stamp', seg=3, ease=1.4, esteps=2), blade('steel', [(190, -66), (188, -80), (184, -87)], [(185, -66), (182.5, -80), (180, -86)], 5, .4, 8, 1), button(190, -58, 3.4, -16, 16, mat='steel', n=12)]
    F = [(227, -40), (233, -72), (240, -108), (250, -141), (264, -172), (280, -200)]; K = [(199, -40), (202, -80), (210, -119), (222, -152), (238, -184), (255, -214)]; B += [blade('smgmag', F, K, 10.8, .2, 16, 2), blade('smgmag', [(280, -197.5), (283.5, -204)], [(252.5, -212.5), (257, -220.5)], 12.2, .22, 16, 1)]
    # slim handguard, cocking tube and lever
    H = soft([(9, -24.8), (18.4, -19.4), (22.2, -8), (21.4, 5), (14, 14.4), (5, 15.2)], 6.5, 6); B += [run('polyg', [(H, 266, .97), (H, 270), (H, 396), (H, 408, .97), (H, 413, .9)]), button(388, -8, 3.4, -23.4, 23.4, mat='steel', n=12), turn([(8.6, 258), (8.6, 396), (6.8, 398), (6.8, 410)], mat='stamp', n=16, cy=22)]
    B += [tube([V(-6, 26, 323), V(-14, 26.6, 324), V(-24, 27.2, 326), V(-29, 27.4, 327)], 3.4, 8, mat='steel'), button(326, 27.2, 6.6, -20, -34, mat='poly', n=12, ease=2.2)]
    # hooded front sight on its collar, tri-lug barrel
    B += [side([(403, -19, 4), (417, -19.5, 4), (427, -12, 5), (427, 0, 5), (423, 14), (421, 38), (410, 38), (406, 14), (402, 8)], -7.6, 7.6, mat='steel', seg=3, ease=2, esteps=2), button(415.5, 19.5, 12.4, -9.4, 9.4, mat='steel', n=26, ease=1.8), turn([(11.4, 402), (12, 403), (12, 424), (10.6, 426)], mat='steel', n=20, cy=-9.5)]; h = turn([(11.8, 409), (12.2, 410.5), (12.2, 422), (11.8, 423.5)], mat='steel', n=20, cy=47.5); cut(h, turn([(9.4, 400), (9.4, 432)], mat='under', n=20, cy=47.5)); B += [h, box('steel', 414, 418, 35, 48.5, -1.2, 1.2)]
    z = turn([(7.8, 424), (7.8, 432), (7.8, 433), (7.8, 441), (7.5, 442), (7.5, 463.5), (6.9, 465)], mat='steel', n=18, cy=-9.5); B += [bored(z, 4.5, 465, -9.5)] + [cross([(-2.6 + 0, 4), (2.6, 4), (2.6, 10.2), (-2.6, 10.2)], 433, 440, mat='steel') for _ in ()]
    for a in (0, tau / 3, 2 * tau / 3): B.append(loft([[V(cos(a) * r - sin(a) * w, -9.5 + sin(a) * r + cos(a) * w, f) for r, w in ((5, -2.6), (10, -2.6), (10, 2.6), (5, 2.6))] for f in (433.5, 440.5)], mat='steel'))
    # drum sight on its base, claw lugs, selector on both sides
    B += [side([(50, 27), (90, 27), (86, 36.5, 2), (57, 37.5, 2)], -9.6, 9.6, mat='steel', seg=2, ease=1, esteps=2), side([(55, 34), (84, 34), (87.5, 46, 3), (75, 55.5, 3), (57, 46.5, 3)], -7, 7, mat='steel', seg=3), button(71, 45.4, 9.6, -7, -13, mat='steel', n=18, ease=1), button(71, 45.4, 9.6, 7, 13, mat='steel', n=18, ease=1)] + [box('stamp', f, f + 20, 28, 32.6, -6.2, 6.2, 1) for f in (146, 218)]
    B += both(lambda s: button(98, -30, 6, s * 14.2, s * 17, mat='steel', n=14, ease=.8)) + both(lambda s: side([(95, -31, 2), (101, -28, 2), (115, -46, 2), (111, -51, 2), (106, -48)], s * 15, s * 18.2, mat='steel', seg=2))
    # sliding stock: two rails, butt
    B += both(lambda s: side([(-188, -19, 3), (46, -19), (46, -3.4), (-188, -3.4, 3)], s * 16.4, s * 21.6, mat='steel', seg=2)); B.append(blade('polyg', [(-172, 9), (-168, -3), (-170, -20), (-183, -36), (-191, -56), (-197, -84), (-207, -101)], [(-202, 16), (-213, 8), (-214, -20), (-214, -40), (-217, -62), (-221, -88), (-216, -102)], [14, 23.6, 24, 19.4, 17.6, 17, 12.4], .66, 32, 5))
    B += [loop('steel', [(-19, 4, 402), (-25, 2, 402), (-26, -13, 402), (-19, -16, 402)], 1.5), loop('steel', [(-13, -30, -8), (-19, -32, -10), (-19, -46, -10), (-12, -44, -7)], 1.5)]
    return B

def bend(pts, r, seg=6):
    """round wire: a path in space whose corners are true arcs of radius r"""
    p = [V(*q[:3]) for q in pts]; o = [p[0]]
    for i in range(1, len(p) - 1):
        a, b = (p[i - 1] - p[i]), (p[i + 1] - p[i]); la, lb = a.length, b.length; a, b = a / la, b / lb; h = a.angle(b) / 2; q = pts[i][3] if len(pts[i]) > 3 else r
        if h > 1.54: o.append(p[i]); continue
        d = min(q / math.tan(h), la * .49, lb * .49); q = d * math.tan(h); m = (a + b).normalized(); c = p[i] + m * (q / math.sin(h)); u, v = p[i] + a * d - c, p[i] + b * d - c; w = u.angle(v); n = max(2, int(seg * w / 1.57 + .99))
        o += [c + (u * math.sin(w * (1 - k / n)) + v * math.sin(w * k / n)) / math.sin(w) for k in range(n + 1)]
    return o + [p[-1]]
def skorpion():
    # measured on two photographs (left and right), muzzle to hinge 270 mm
    U = soft([(13.2, -12.6), (13.9, -9), (13.9, 8.4), (11, 13.4), (4.4, 15.2)], 4, 5); lo = lambda k, w: [(x * w, y if y < 0 else y * k) for x, y in U]; u = run('stamp', [(lo(.86, .985), 1.5), (U, 3), (U, 193), (lo(.55, .94), 199)])
    cut(u, plan([(-6, 112, 3), (6, 112, 3), (6, 158, 3), (-6, 158, 3)], 8, 20, mat='carrier', seg=2)); B = [u, box('carrier', 108, 164, -2, 11.6, -7, 7)]
    B += [side([(3, -11.6), (3, -22, 3), (-5, -28, 3), (-8.6, -44.5, 1.5), (103, -44.5, 2), (117, -43, 3), (143, -38.5, 5), (158, -29, 7), (171, -24, 6), (195, -23, 2), (197, -11.6)], -12.5, 12.5, mat='stamp', seg=3, ease=1.3, esteps=2), side([(20, -23.4, 2), (195, -22.6, 1.5), (195, -15.8, 1), (20, -15.8, 2)], -13.7, 13.7, mat='stamp', seg=2, ease=.7, esteps=1)]
    B += [turn([(13.7, 194), (13.7, 204), (13.2, 208), (12.2, 212), (10.7, 215.6), (8.8, 218.2), (6, 219.6)], mat='steel', n=28, cy=-7.5), bored(turn([(6.2, 212), (6.2, 223.5), (5.6, 224.5), (5.6, 256), (5, 257)], mat='steel', n=20, cy=-7.5), 3.9, 257, -7.5)]
    # round cocking knobs
    B += both(lambda s: loft([[V(s * x, 2 + r * cos(tau * k / (18 * shape.FINE)), 177 + r * sin(tau * k / (18 * shape.FINE))) for k in range(18 * shape.FINE)] for r, x in (((3.6, 13), (3.8, 15.4), (6.8, 16.4), (7.8, 18.6), (7.6, 21), (6, 23.2), (3, 24.4)) if shape.FINE == 1 else ((3.6, 13), (3.8, 15.2), (5.2, 15.6), (6.8, 16.4), (7.6, 17.5), (7.85, 18.8), (7.8, 20.1), (7.3, 21.5), (6.3, 22.8), (4.9, 23.7), (3, 24.4)))], mat='steel'))
    # front sight at the very front: post between two ears on a ramp; rear sight: leaf between round ears
    n = side([(166, 11), (192, 11), (190.6, 24.6, 1.4), (182, 24.6, 1.4), (180, 19, 3), (170, 16.4, 3)], -6.6, 6.6, mat='steel', seg=3, ease=.6, esteps=1); cut(n, box('steel', 160, 200, 16.6, 40, -4.2, 4.2)); B += [n, side([(183.5, 14), (188.5, 14), (187.4, 23.8, .8), (184.9, 23.8, .8)], -1, 1, mat='steel', seg=2)]
    hump = [(47, 12), (33.6, 12)] + [(40.3 - cos(k / (12 * shape.FINE) * pi) * 6.7, 17 + sin(k / (12 * shape.FINE) * pi) * 6.9) for k in range(12 * shape.FINE + 1)]; B += both(lambda s: side(hump, s * 8.6, s * 6, mat='steel', seg=1, ease=.5, esteps=1)); r = side([(35, 12), (46, 12), (45, 21.4, 1), (41.6, 22.4, 1), (36, 16, 2)], -5.6, 5.6, mat='steel', seg=2); cut(r, cross([(-1.1, 40), (-1.1, 19.4), (1.1, 19.4), (1.1, 40)], 30, 60, mat='steel')); B.append(r)
    # trigger, guard, pins; on the left the selector above the grip with its spring wire, and the plate of the magazine catch
    B += [strap('steel', [(43, -74), (54, -79.6, 9), (78, -80.4, 12), (91, -72, 10), (93.4, -59, 9), (88, -49, 7), (79, -43)], 4.6, 1.9), blade('steel', [(68, -42), (66, -54), (68, -62), (72.5, -69.5)], [(60, -42), (60.5, -55), (64, -65), (71, -71.4)], [3.2, 3.2, 3, 2.4], .7, 12, 3)]
    B += [button(31, -26, 5.2, -12.4, -16.4, mat='steel', n=20, ease=.8), side([(27.6, -27, 3), (33, -22.6, 3), (47, -40.4, 2.6), (43.4, -44.4, 2.6)], -14.4, -18.6, mat='steel', seg=3, ease=.8, esteps=2), tube(bend([(-14, -30.4, 100), (-14, -28.6, 92), (-14, -27.4, 40), (-14, -26, 31)], 3), 1, 8, mat='steel'), button(100, -31, 4.6, -12.4, -16.6, mat='steel', n=18, ease=1), side([(112.6, -27.4, 2), (139, -26.6, 2), (139, -37.4, 2), (112.6, -40, 2)], -12.2, -14, mat='stamp', seg=3, ease=.6, esteps=2)]
    B += [button(f, y, q, 12.2, 13.5, mat='steel', n=14, ease=.3) for f, y, q in ((16, -36, 2.4), (72, -34, 2.4), (146, -27.6, 3))]
    # grip: tang at the top, thumb hollow, square below with a flat foot; four deep grooves in each side
    g = blade('beech', [(47, -42), (47.4, -56), (46.6, -70), (41.4, -83), (37.4, -96), (36, -117), (35.4, -138)], [(-10.4, -42), (-9.6, -50.5), (-2, -60), (-.8, -73), (-6, -95), (-11, -119), (-12.6, -138)], [13.6, 13.6, 12.9, 13.8, 16, 16.8, 16.8], .42, 28, 4)
    cut(g, *[side([(f + d0 - 1.35, -93, 1.3), (f + d0 + 1.35, -93, 1.3), (f - 2.6 + 1.35, -133, 1.3), (f - 2.6 - 1.35, -133, 1.3)], s * 14.7, s * 22, mat='beech', seg=3) for s in (1, -1) for d0 in (1.2,) for f in (6, 12, 18, 24)]); B += [g, box('steel', 5, 30, -140.4, -136, -10, 10, 1.4), box('steel', 14, 20, -146, -138, -2.6, 2.6, 1.6)]
    F = [(134, -30), (138, -58), (146, -85), (154.4, -107), (162.4, -126)]; K = [(103, -30), (106, -70), (114, -98), (123.6, -120), (134, -138.6)]; B += [blade('smgmag', F, K, 8.8, .2, 16, 3), blade('smgmag', [(160.6, -121.8), (164.6, -127.4)], [(131.6, -135), (135.4, -142)], 10.2, .2, 16, 1)]
    # stock of round wire, folded forward over the top so that both sights stand clear of it; hinge lug at the back, sleeves behind the bend, hook round the muzzle
    B += [side([(4, -3), (-6, -3, 5), (-13.4, -8, 5), (-12, -17, 4), (-2, -27, 4), (4, -27)], -8.4, 8.4, mat='steel', seg=4, ease=1.2, esteps=2)] + both(lambda s: button(-7, -10, 6.2, s * 8.2, s * 14, mat='steel', n=22, ease=1))
    w = lambda s: bend([(s * 11, -10, -7), (s * 11, 7, -7.4), (s * 10.6, 18.4, 2, 9), (s * 10.6, 17, 212, 8), (s * 10.6, -48.6, 219, 12), (s * 10.6, -48.6, 246, 12), (s * 10.6, 9, 247.6, 7), (0, 9, 247.6)], 9)
    B += both(lambda s: tube(w(s), 2.6, 12, mat='steel')) + both(lambda s: tube([V(s * 10.6, 18.3, 10), V(s * 10.6, 18.3, 11), V(s * 10.6, 18.1, 30), V(s * 10.6, 18.1, 31)], 3.9, 14, mat='steel'))
    B += [loop('steel', [(-13, -30, -2), (-18, -32, -4), (-18, -43, -8), (-12, -41, -6)], 1.4, 8)]
    return B

def uzi():
    T = lambda y: soft([(21.4, -12.4), (21.5, 22), (19.4, y - 1.6), (14, y)], 2.4, 2); rc = run('park', [(T(30), 0), (T(30), 44), (T(34.5), 82), (T(37.5), 130), (T(37.5), 200), (T(34), 292), (T(30.5), 300), (T(30.5), 368)])
    cut(rc, side([(130, 6, 2), (184, 6, 2), (184, 31, 2), (130, 31, 2)], 12, 30, mat='carrier', seg=2), plan([(-4, 60, 4), (4, 60, 4), (4, 296, 4), (-4, 296, 4)], 20, 50, mat='under', seg=2)); B = [rc, box('carrier', 118, 200, -8, 33, -19, 18.4), box('park', -3.4, 1, -13, 34, -22.2, 22.2)]
    # five pressed ribs behind the port and in front of it
    for f0, f1, l in ((16, 112, (-3, 7, 17)), (196, 228, (-3, 7, 17))): B += both(lambda s: 0) and [side([(f0, y, 2.4), (f1, y, 2.4), (f1, y + 5, 2.4), (f0, y + 5, 2.4)], s * 21, s * 23, mat='park', seg=2, ease=.9, esteps=2) for y in l for s in ((1, -1) if f1 < 120 else (-1,))]
    hump = lambda f0, f1, y1: [(f1, 28), (f0, 28)] + [((f0 + f1) / 2 - cos(k / (10 * shape.FINE) * pi) * (f1 - f0) / 2, y1 - (f1 - f0) / 2 + sin(k / (10 * shape.FINE) * pi) * (f1 - f0) / 2) for k in range(10 * shape.FINE + 1)]
    B += both(lambda s: side(hump(2, 43, 62), s * 14.2, s * 11.4, mat='steel', seg=2)) + both(lambda s: side(hump(334, 366, 54), s * 12.2, s * 9.4, mat='steel', seg=2)) + [side([(14, 28), (34, 28), (30, 52, 1), (20, 54, 1)], -6, 6, mat='steel', seg=1), box('steel', 6, 40, 27, 33, -14, 14), box('steel', 337, 363, 27, 32, -12, 12), turn([(1.7, 346), (1.7, 347)], mat='steel', n=8), box('steel', 348, 351.5, 29, 48.5, -1.5, 1.5)]; bpy.data.objects.remove(B.pop(-2))
    kn = loft([[V(r * cos(tau * k / (16 * shape.FINE)), y, 268 + r * sin(tau * k / (16 * shape.FINE))) for k in range(16 * shape.FINE)] for r, y in ((7, 33), (7.6, 38), (10, 39.4), (10, 45.4), (8.6, 47))], mat='steel'); cut(kn, box('steel', 250, 290, 42.4, 60, -2.2, 2.2)); B.append(kn)
    B += [side([(106, -8, 2), (112, -4), (224, -4), (231, -11, 3), (231, -29, 2), (108, -30, 2), (105, -22, 2)], -20.6, 20.6, mat='park', seg=2, ease=1.4, esteps=2), side([(196, -14), (228, -14), (231, -9), (231, -4), (196, -4)], -15, 15, mat='park')]
    H = soft([(12, -30.4), (20, -26.4), (23.2, -14), (23.2, 8), (21.8, 15)], 5, 3); B.append(run('rib', [(H, 233, .98), (H, 236), (H, 342), ([(x, max(y, -27.6)) for x, y in H], 358), ([(x * .96, max(y, -21)) for x, y in H], 368)]))
    B += [turn([(13.5, 367), (13.5, 372), (16, 374), (16.3, 376), (16.3, 397), (15.6, 399), (14, 401)], mat='knurl', n=24, cy=-.5), box('steel', 368, 378, 13, 30, -4, 4, 1), bored(turn([(8.4, 398), (8.4, 468.5), (7.6, 470)], mat='steel', n=18, cy=-.5), 4.7, 470, -.5)]
    # grip with the magazine inside, grip safety, guard
    B += [blade('rib', [(176, -28), (176.6, -52), (176.4, -80), (176, -110), (177, -130)], [(122, -28), (124.4, -60), (120, -84), (118, -108), (133, -131)], [16, 16.4, 16.6, 17, 16.4], .42, 20, 2), box('steel', 112.5, 126, -76, -34, -6.6, 6.6, 2), box('smgmag', 138, 172, -182, -120, -11, 11, 1.6), box('smgmag', 136.4, 173.6, -185, -179.6, -12.2, 12.2, .8), box('steel', 118, 130, -122, -114, -12, 12, 1)]
    B += [strap('steel', [(172, -62), (186, -67.4, 8), (217, -67.4, 8), (229.6, -58, 9), (231, -27)], 6.2, 2.4), blade('steel', [(200, -28), (199, -42), (201, -50), (205.5, -57)], [(191, -28), (192, -43), (196, -53), (203, -61)], [3.4, 3.4, 3.2, 2.4], .7, 10, 2)]
    B += both(lambda s: button(115, -20, 6, s * 20, s * 23.6, mat='steel', n=14, ease=1)) + [side([(188, 9), (206, 9), (206, 3.4), (188, 3.4)], -21, -25, mat='steel'), side([(150, -14, 2), (172, -14, 2), (172, -22, 2), (150, -22, 2)], -20.6, -23.4, mat='steel', seg=2)]
    # folded stock: links under the receiver, plate hanging at the back
    B += [box('steel', -9, 8, -31, -10, -14, 14, 2)] + both(lambda s: side([(-9, -14, 4), (-9, -36, 6), (86, -36, 6), (96, -28, 5), (96, -18, 5), (88, -13, 4)], s * 16.4, s * 19.8, mat='steel', seg=3)) + both(lambda s: button(86, -24, 5.4, s * 19.6, s * 22, mat='steel', n=12, ease=.8)) + both(lambda s: button(0, -20, 6.8, s * 19.6, s * 22.4, mat='steel', n=14, ease=.8))
    bt = blade('steel', [(9, -30), (6, -54), (2, -76), (1, -109)], [(-12, -28), (-13, -54), (-14, -80), (-13, -111)], [15.4, 17, 17, 14.6], .3, 16, 2); B += [bt, loop('steel', [(-21, 18, 352), (-27, 16, 352), (-27, 2, 352), (-21, 0, 352)], 1.5), loop('steel', [(-14, 6, -3), (-14, 8, -12), (14, 8, -12), (14, 6, -3)], 1.6)]
    return B

def p1():
    S = lambda t, w=1: [(x * w, y) for x, y in soft([(12.6, -18), (14, -16), (14, 1), (11.6, t * .75), (4.6, t)], 3, 3)]
    sl = run('blue', [(S(4, .97), 3), (S(9), 9), (S(10.4), 14), (S(10.4), 140), (S(9.4, .96), 141.6)]); cut(sl, box('blue', 82, 128, -8, 20, -7.6, 7.6, 1), box('blue', 82, 128, 1, 20, -30, 30), turn([(7.3, 100), (7.3, 150)], mat='blue', n=20, cy=-.5)); B = [sl]
    B += [bored(turn([(7, 78), (7, 141), (6.9, 186), (7.4, 188.4), (8.3, 189), (8.3, 200.6), (7.6, 202), (7.6, 205), (6.9, 206)], mat='blue', n=22, cy=-.5), 4.7, 206, -.5)]
    fs = side([(188, 5), (203, 5), (203, 9), (201, 13.6, 2), (195, 14.6, 2), (191, 8)], -2.4, 2.4, mat='blue', seg=2); rs = side([(13, 8), (24, 8.4), (20.4, 13.6), (13.6, 14)], -5.4, 5.4, mat='blue'); cut(rs, cross([(-1.2, 20), (-1.2, 11), (1.2, 11), (1.2, 20)], 0, 40, mat='blue')); B += [fs, rs]
    B += [button(31, -4, 5.4, -13.6, -17.6, mat='steel', n=16, ease=.8), side([(27, 0, 2), (32, 2, 2), (50, -2, 2), (50.4, -6.8, 2), (33, -9, 2)], -14, -18, mat='steel', seg=2, ease=.6, esteps=1), side([(54, -28), (54, -24.6, 1), (62, -23.8), (61, -19, 1), (78, -19, 1), (88, -28, 1), (84, -31, 1), (74, -29)], -13.8, -17.6, mat='steel', seg=2, ease=.6, esteps=1), side([(110, -20, 1), (111, -25.4, 1), (130, -25.8, 2), (134, -20, 1)], -13.8, -17, mat='steel', seg=2), button(100, -21.8, 3.2, 13.6, 15.6, mat='steel', n=12, ease=.5), button(134, -21.8, 3.4, 13.6, 16, mat='steel', n=12, ease=.5)]
    B += [side([(4.5, -17), (6, -4), (4.6, 5.4, 2), (-1, 8.4, 2), (-5, 9, 1), (-8.4, 6.2, 1), (-4, 5, 2), (0, 1.4, 3), (1.8, -5), (1.6, -16)], -3.4, 3.4, mat='steel', seg=3, ease=.7, esteps=2)]
    B += [side([(48, -17.6), (140, -17.6), (140, -21.5, 3), (133, -28, 8), (119, -32.4, 6), (112, -33.4), (48, -33.4)], -14, 14, mat='alloy', seg=4, ease=1.8, esteps=2), side([(-8.6, -24.6, 2.4), (-2, -17.6, 3), (56, -17.6), (56, -44), (14, -44), (7, -33, 8)], -11.6, 11.6, mat='alloy', seg=4, ease=2.4, esteps=2), strap('alloy', [(117.5, -29), (111, -41, 12), (106, -56.4, 13), (84, -60.6, 18), (66, -58.2, 10), (53, -52)], 5.2, [8, 4.4, 3.2, 2.9, 2.9, 3.4, 6]), blade('steel', [(87, -30), (83, -41), (86, -49.6), (96, -53.2)], [(77, -30), (78.6, -42), (83, -52), (96.6, -55)], [3.2, 3.2, 3, 2.4], .7, 10, 2)]
    F = [(58, -19), (60, -32), (58.6, -48), (56, -64), (52, -80), (48.6, -94), (46.6, -107), (49, -116)]; K = [(1.5, -18.6), (4.6, -31), (10.4, -43), (8.2, -56), (3, -72), (-2.6, -88), (-4.6, -104), (-2.4, -117)]; B.append(blade('plastic', F, K, [14.7, 14.8, 15.2, 15.9, 16.6, 16.8, 16.2, 14.4], .56, 40, 3))
    B += [side([(-3, -113), (-3, -120, 2), (4, -122.8, 3), (12, -122.2, 2), (13, -119.8), (53, -119.4, 1), (53, -116.6, 1), (30, -113)], -11.6, 11.6, mat='blue', seg=2, ease=1, esteps=2)] + both(lambda s: button(19, -63, 4.6, s * 14.8, s * 17.4, mat='steel', n=14, ease=.6)) + [loop('steel', [(-14.4, -104, 26), (-18, -104, 25), (-18, -104, 13), (-14.4, -104, 12)], 1.4)]
    return B
GUNS = dict(akms=akms, aks74u=aks74u, mp5=mp5, skorpion=skorpion, uzi=uzi, p1=p1)
