#!/usr/bin/env python3
"""Stage 2, plain numpy: HDG=dir python3 paint.py [set ...]      finish, wear, ribs, rivets and chequering of the guards' guns.
Same noise, scratches and normal building as the pistol (tools/hd-weapon/paint.py); heights in millimetres, places in each gun's own tracing."""
import os, sys; H0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H0]
import importlib.util, numpy as np
os.environ['HDW'] = os.environ['HDG']; sp = importlib.util.spec_from_file_location('pistolpaint', os.path.join(H0, '..', 'hd-weapon', 'paint.py')); Q = importlib.util.module_from_spec(sp); sp.loader.exec_module(Q)
from kinds import KINDS, SETS, ORDER
F, ss, cl, mix, vn, fbm, look, stamp = Q.F, Q.ss, Q.cl, Q.mix, Q.vn, Q.fbm, Q.look, Q.stamp
MARK = [(Q.engrave(t, 2.8, .4, .07, 40 + i), a, c) for i, (t, a, c) in enumerate((('20', 55, -36.5), ('0', 30.5, -41.6), ('1', 21.5, -37)))]      # the Skorpion's selector: bursts, safe, single
SER = {g: Q.engrave(t, 3.0, .42, .08, i) for i, (g, t) in enumerate((('akms', '1977 NG 0612'), ('aks74u', '1979 2470'), ('mp5', 'No.26097'), ('skorpion', '1967 1492'), ('uzi', 'No.071692'), ('p1', '219604')))}      # invented numbers
AT = dict(akms=(-1, 232, -.5), aks74u=(-1, 236, -3), mp5=(-1, 246, 5.5), skorpion=(-1, 86, 6.4), uzi=(-1, 110, 24.4), p1=(-1, 76, -13))     # side, start and foot of the number
# riveted and pressed places: side (0 both), f, y, radius, height
RIV = dict(akms=[(0, 238, 1, 3, .8), (0, 240, -20, 3, .8), (0, 226, -20, 3, .8), (0, 40, -23, 2.8, .8), (0, 47, 2.5, 2.6, .8), (0, 118, -26, 2.4, .6), (0, 71, -26, 2.4, .6), (0, 82, -12, 3.4, .5), (0, 103, -14, 3.4, .5), (-1, 94, -4, 3.2, .5)],
           aks74u=[(0, 250, 3, 3, .8), (0, 252, -22, 3, .8), (0, 236, -24, 3, .8), (0, 14, -4, 3, .8), (0, 15, -26, 3, .8), (0, 122, -30, 2.4, .6), (0, 77, -30, 2.4, .6), (0, 88, -14, 3.4, .5), (0, 108, -16, 3.4, .5), (-1, 99, -5, 3.2, .5)], mp5=[], uzi=[(0, 140, -20, 2.2, .4), (0, 215, -20, 2.2, .4)], skorpion=[], p1=[])
RED, WHITE = (.42, .02, .012), (.55, .54, .5); DOTS = [('p1', -1, 24, -11.5, RED)] + [('mp5', s, *q) for s in (-1, 1) for q in ((117, -37, WHITE), (121, -46, RED), (118, -55, RED))]
# only on the guns for the player's hands, whose sheets are fine enough: gun, side, finish, start and foot of the line, colour
HELD = any(a.startswith('held_') for a in sys.argv); E_ = Q.engrave; WORDS = [] if not HELD else [(g, s, k, a, c, E_(t, h, w, .05, 60 + i), col) for i, (g, s, k, a, c, t, h, w, col) in enumerate([
    *[('mp5', s, 'poly', 117 - 1.2 * s, y, t, 3.4, .55, col) for s in (-1, 1) for t, y, col in (('S', -38.6, WHITE), ('E', -47.6, RED), ('F', -56.6, RED))], ('mp5', -1, 'stamp', 227.6, -29, 'CAL.9MMX19', 2.2, .4, WHITE),
    ('akms', 1, 'park', 150, -14.6, 'AB', 2.8, .42, None), ('akms', 1, 'park', 150, -28.4, 'OД', 2.8, .42, None), ('aks74u', 1, 'park', 157, -9.4, 'AB', 2.8, .42, None), ('aks74u', 1, 'park', 157, -26, 'OД', 2.8, .42, None),
    ('skorpion', -1, 'stamp', 112, 7.6, 'VZOR 61  CAL. 7,65', 2.3, .34, None), *[('uzi', -1, 'park', f, 11.2, t, 2.8, .45, WHITE) for t, f in (('S', 189.6), ('E', 197.6), ('D', 205.6))], ('p1', -1, 'blue', 118, -5.2, 'P1', 3.4, .45, None), ('p1', -1, 'blue', 108, -5, 'KAL. 9MM', 2.6, .36, None)])]
# where it is handled: f, y, radius, how much
RUB = dict(akms=[(100, -58, 26, .8), (145, 0, 20, .9), (232, 20, 26, .7), (586, 40, 22, .8), (175, -40, 26, .6), (30, 26, 22, .5), (-240, -60, 60, .6)], aks74u=[(103, -60, 26, .8), (152, 5, 20, .9), (250, 20, 26, .7), (411, 50, 22, .8), (178, -44, 26, .6), (480, 0, 24, .7)],
           mp5=[(214, -60, 20, 1.1), (252, -3, 7, 1.3), (-60, -11, 70, .6), (-160, -11, 40, .7), (326, 27, 30, 1), (222, 32, 16, .8), (416, 30, 26, .7), (190, 2, 26, .6), (72, 48, 18, .25), (440, -9, 24, .8)], skorpion=[(177, 2, 24, .9), (118, -44, 24, .7), (35, -32, 18, .7), (240, -8, 26, .8)], uzi=[(268, 40, 24, .9), (157, 18, 40, .5), (386, 0, 26, .8), (350, 45, 20, .8), (155, -170, 26, .8)], p1=[(20, -4, 20, .8), (196, 0, 26, .9), (75, -24, 20, .6), (100, 8, 34, .5)])
def words(kind, gun, x, y, f, nx, h, b):
    for g, s, k, a, c, im, col in WORDS:
        if g == gun and k == kind: e = np.where(nx * s > .8, stamp(im, (a - f) if s < 0 else (f - a), y - c), 0); h = h - .2 * e; b = mix(b, C(*col, len(x)) if col else C(.05, .048, .044, len(x)), e * (.9 if col else .75))
    return h, b
def C(r, g, b, n): return np.tile(np.array((r, g, b), F), (n, 1))
OVAL = dict(akms=(172, -13, 13, 4.2), aks74u=(196, -17, 13, 4.2))     # pressed guide above the magazine
CURVE = dict(akms=([(204, -26), (206.6, -48), (214, -74), (229, -97), (251, -118), (288, -137)], [(146, -26), (150, -60), (161, -96), (181, -134), (211, -165), (261, -196)]),
             aks74u=([(212, -28), (216, -56), (223, -86), (234, -115), (248, -143), (266, -171)], [(144, -28), (151, -68), (162, -105), (176, -140), (193, -172), (211, -203)]),
             mp5=([(227, -40), (233, -72), (240, -108), (250, -141), (264, -172), (280, -200)], [(199, -40), (202, -80), (210, -119), (222, -152), (238, -184), (255, -214)]),
             skorpion=([(134, -30), (138, -58), (146, -85), (154.4, -107), (162.4, -126)], [(103, -30), (106, -70), (114, -98), (123.6, -120), (134, -138.6)]), uzi=([(172, -120), (172, -182)], [(138, -120), (138, -182)]), p1=([(56.6, -36), (47.6, -76), (38.8, -116)], [(20.4, -36), (11.4, -76), (2.4, -116)]))
def faired(p, m=60):
    """the same curve through the points as shape.spline"""
    q = np.concatenate([p[:1], p, p[-1:]]); t = (np.arange(m, dtype=F) / m)[:, None]; return np.concatenate([.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])] + [p[-1:]]).astype(F)
def alongmag(g, f, y):
    """-> u across (-1 back .. 1 front), t along (0 top .. 1 floor), millimetres down"""
    A, B = (np.array(q, F) for q in CURVE[g]); A, B = (faired(q) for q in (A, B)); n = len(A); C = (A + B) / 2; L = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
    u = np.zeros(len(f), F); t = np.zeros(len(f), F)
    for a in range(0, len(f), 60000):
        s = slice(a, a + 60000); d = (f[s, None] - C[:, 0]) ** 2 + (y[s, None] - C[:, 1]) ** 2; i = d.argmin(1); h = (A[i] - B[i]) / 2; q = h[:, 0] ** 2 + h[:, 1] ** 2; w = h / q[:, None]; u[s] = (f[s] - C[i, 0]) * w[:, 0] + (y[s] - C[i, 1]) * w[:, 1]; t[s] = L[i]
    return u, t / L[-1], t

def paint(kind, gun, P, N, M):
    if gun == 'ferrant': return ferrant(kind, P, N, M)
    x, y, f = P[:, 0], P[:, 1], P[:, 2]; nx, ny, nz = N[:, 0], N[:, 1], N[:, 2]; n = len(x); wide, narrow, inn = M[:, 0], M[:, 1], M[:, 2]; Z = lambda v: np.full(n, v, F); C3 = lambda *c: np.tile(np.array(c, F), (n, 1))
    ax, ay, az = np.abs(nx), np.abs(ny), np.abs(nz); sx = (ax >= ay) & (ax >= az); sy = ~sx & (ay >= az); u = np.where(sx | sy, f, x); v = np.where(sx, y + 40 * (nx > 0), np.where(sy, x + 70, y + 20)); sd = ORDER.index(gun) * 13
    big = fbm(x * .04, y * .04, f * .04, 1 + sd); mid = fbm(x * .22, y * .22, f * .22, 2 + sd); small = fbm(x * 1.2, y * 1.2, f * 1.2, 3 + sd, 3); dust = vn(x * 3.2, y * 3.2, f * 3.2, 4)
    edge = cl((1 - inn - .05) * 2.4) * ss(.45, .85, narrow); hair, fine, deep, nick = (look(s, u * .45 + sd * 7, v * .45) for s in (Q.HAIR, Q.FINE, Q.DEEP, Q.NICK)); h = Z(0); occ = cl(wide * .7 + narrow * .3)
    if HELD and gun == 'mp5': edge = edge * (1 - .72 * ss(36, 42, f) * ss(98, 92, f) * ss(33, 35, y))      # the rear sight fills the picture when he aims: dark, no bright rims
    if HELD and gun == 'uzi': edge = edge * (1 - ss(20.8, 21.1, np.abs(x)) * ss(.7, .9, ax) * ss(-12.3, -11.6, y) * ss(-2.6, -3.4, y) * (f > 98) * (f < 236))      # the wall lies close over the lower housing: not a thin edge, though the mask takes it for one
    def grime(b, r, m, amt=1., col=(.032, .026, .019)):
        g = cl(ss(.66, .2, narrow) * (.6 + .5 * mid) * amt); return mix(b, C3(*col), g * .8), mix(r, Z(.78), g), m * (1 - g * .9)
    def finish(b0, r0, wear, bare=(.42, .405, .385), phos=(.13, .127, .12), m0=0., scr=1.):
        """paint over grey phosphate over steel, rubbed through in runs along handled edges"""
        run = ss(.34, .66, fbm(x * .05, y * .05, f * .05, 81 + sd)); lone = .4 + .85 * run
        if HELD: # from a hand's breadth an even bright rim is wrong: bare only at outer corners, round rivets, and where hands, sling and magazine rub
            lone = .1 + .5 * ss(.52, .74, fbm(x * .035, y * .035, f * .035, 81 + sd)) + .25 * ss(.6, .8, vn(x * .5, y * .5, f * .5, 83 + sd)) + .55 * ss(.8, .97, wide)
            for a, c, R, k in RUB.get(gun, []): lone = lone + k * np.exp(-((f - a) ** 2 + (y - c) ** 2) / (R * R)) * (.45 + .8 * mid)
        e = edge * wear * lone; t1 = ss(.22, .66, e * (.6 + .8 * mid) + (small - .5) * .22); t2 = ss(.48, .9, e * (.55 + .75 * small) + (mid - .5) * .35); s = deep * scr * ss(.4, .64, big + .06); q = cl(nick * cl(edge * 1.6 - .1) + s * .55)
        b = mix(b0, C3(*phos), cl(t1 * .8 + s * .5 + hair * .12 * scr)); b = mix(b, C3(*bare) * (.7 + .5 * small)[:, None], cl(t2 * .9 + q * .5)); r = mix(r0, Z(.52), t1 * .6); r = mix(r, .28 + .2 * small, t2) + .1 * hair * scr + .05 * fine; m = mix(Z(m0), Z(1.), cl(t2 + t1 * .35 + q)); return b, r, m, -.012 * s - .002 * hair * scr - .02 * t2 - .02 * nick * cl(edge * 1.6 - .2)
    smudge = lambda r, a=.1: cl(r + a * (fbm(x * .09, y * .09, f * .09, 8) - .5) * 2 + a * .4 * (small - .5) * 2, .06, 1)
    tone = .86 + .28 * big; stampf = kind in ('park', 'cover', 'stamp')

    if kind in ('shell', 'slug'):                                                                      # rifle cartridges: lacquered steel, copper wash, a red ring of sealant at the neck
        c = C3(.052, .056, .03) if kind == 'shell' else C3(.42, .17, .085); r = Z(.34) + .1 * mid + .1 * hair; w = cl(edge * .8 + deep * .5); b = mix(c * tone[:, None], C3(.3, .28, .25) if kind == 'shell' else C3(.55, .27, .14), w * .5)
        k = ss(.45, .2, np.abs(f - 149 - 38.7)) if kind == 'shell' else Z(0.); return mix(b, C3(.3, .02, .012), k), smudge(mix(r, Z(.3), w), .08), Z(.55 if kind == 'shell' else 1.), .01 * (small - .5), occ
    if kind in ('park', 'cover', 'stamp', 'steel', 'carrier', 'under', 'ribmag', 'magcap', 'smgmag', 'blue', 'alloy', 'knurl'):
        ak = gun in ('akms', 'aks74u'); W = Z(1.25 if ak else 1.); m0 = 0.; phos = (.13, .127, .12); bare = (.42, .405, .385)
        if ak: c0 = C3(.018, .0182, .019); r0 = Z(.39)                                              # baked black enamel, a little gloss
        elif gun == 'mp5': c0 = C3(.018, .0183, .019); r0 = Z(.5)                                    # matt lacquer
        elif gun == 'uzi': c0 = C3(.034, .0345, .034); r0 = Z(.58)                                   # grey-black over phosphate
        elif gun == 'skorpion': c0 = C3(.03, .032, .037); r0 = Z(.33); m0 = .75; bare = (.2, .195, .19)     # blued, worn to grey
        else: c0 = C3(.052, .054, .056); r0 = Z(.5); m0 = .5                                         # P1: grey phosphate slide
        if kind == 'steel' and gun != 'p1': r0 = r0 - .04; W = W + .2
        if kind == 'carrier': c0 = C3(.2, .195, .19); r0 = Z(.3); m0 = 1.; bare = (.5, .485, .46)
        if kind == 'under': c0 = C3(.012, .012, .012); r0 = Z(.75); W = Z(0.)
        if kind in ('ribmag', 'magcap'): c0 = C3(.058, .064, .07); r0 = Z(.44); m0 = .55; W = Z(1.2)  # steel magazine, blue-grey
        if kind == 'smgmag': c0 = C3(.03, .031, .033); r0 = Z(.42); m0 = .5; W = Z(1.1)
        if kind == 'alloy': c0 = C3(.02, .0205, .022); r0 = Z(.42); phos = (.2, .2, .2); bare = (.58, .58, .58)
        if kind == 'cover': W = W + (.3 if HELD else .1)
        if HELD and gun == 'mp5' and kind == 'stamp': r0 = Z(.36)                                     # smooth baked paint, not a cast skin
        grain = .22 if HELD and gun in ('mp5', 'p1', 'skorpion') else .45 if HELD else 1.
        if gun == 'akms' and kind == 'steel': W = W + .5 * (f < -60)                                   # stock arms rub on everything
        c0 = c0 * tone[:, None]; h += grain * (.016 if kind != 'carrier' else .004) * (vn(x * 1.7, y * 1.7, f * 1.7, 23) - .5) + grain * .006 * (dust - .5)      # thick paint, orange-peeled
        if stampf: h += .1 * (fbm(x * .035, y * .035, f * .035, 44 + sd) - .5)                         # sheet that was pressed is never flat
        b, r, m, dh = finish(c0, r0, W, bare, phos, m0); h += dh; low = Z(0.)
        if kind in ('park', 'stamp', 'steel'):                                                         # rivets, spot welds, the pressed guide, the number
            flat = ss(.8, .95, ax) * (np.abs(x) > 12)
            for s, a, c, R, k in RIV[gun]:
                if kind == 'steel': break
                d = np.hypot(f - a, y - c); on = flat * (1. if s == 0 else (nx * s > 0)); h += on * k * np.sqrt(cl(1 - (d / R) ** 2)); ring = on * ss(1.1, 0, np.abs(d - R - .2)); low = np.maximum(low, ring); t = on * ss(R, R * .4, d) * (.35 + .5 * mid); b = mix(b, C3(*phos), t * .5); r = mix(r, Z(.45), t * .4)
            if gun in OVAL and kind == 'park':
                a, c, l, R = OVAL[gun]; d = np.hypot(np.maximum(np.abs(f - a) - l + R, 0), y - c); h -= flat * 1.1 * ss(R + 1.6, R - 1.2, d); low = np.maximum(low, flat * ss(R + .4, R - 1.4, d) * .5)
            if gun == 'mp5' and kind == 'stamp':                                                       # flutes pressed along the receiver
                for c in (-12.5, 8): h -= flat * .7 * ss(2.1, 1., np.abs(y - c)) * ss(44, 50, f) * ss(262, 256, f) * (~((f > 158) & (f < 220) & (y > -4) & (nx > 0)))
            s, a, c = AT[gun]; e = np.where((nx * s > .8) & (kind != 'steel'), stamp(SER[gun], (a - f) if s < 0 else (f - a), y - c), 0); h -= .22 * e; b = mix(b, C3(.05, .048, .044), e * .75); r = mix(r, Z(.7), e * .7)
        if WORDS: h, b = words(kind, gun, x, y, f, nx, h, b)
        if gun == 'skorpion' and kind == 'stamp':
            up = ss(.8, .95, ax) * (y > -12); h -= .8 * up * ss(2.1, 1.3, np.hypot(np.maximum(np.maximum(98 - f, f - 172), 0), y - .8)); low = np.maximum(low, .8 * up * ss(2, 1, np.hypot(np.maximum(np.maximum(98 - f, f - 172), 0), y - .8)))      # slot of the cocking knobs
            h += .6 * (y > -12) * ss(30.4, 31.4, f) * ss(50.8, 49.8, f); h -= .5 * (y > -12) * ss(.8, .3, np.abs(f - 12))                               # pressed band, seam of the rear cover
            for im, a, c in MARK: e = np.where(nx < -.8, stamp(im, a - f, y - c), 0); h -= .2 * e; b = mix(b, C3(.4, .39, .36), e * .8)
        for g_, s_, a, c, col in DOTS:                                                                 # safe and fire marks
            if g_ == gun and kind == 'blue': d_ = ss(1.5, 1.1, np.hypot(f - a, y - c)) * (nx * s_ > .8); b = mix(b, C3(*col), d_ * .85)
        if gun == 'akms' and kind == 'steel':                                                          # long slots and holes pressed through the stock's arms
            k = Z(0.)
            for a0, a1, R in ((-212, -152, 3.1), (-138, -78, 3.1), (-222, -222, 2.4), (-66, -66, 2.6), (-54, -54, 2.6)): k = np.maximum(k, ss(R + .5, R - .5, np.hypot(np.maximum(np.maximum(a0 - f, f - a1), 0), y + 14.9)) * ss(.8, .95, ax) * (np.abs(x) > 15))
            h -= 1.3 * k; low = np.maximum(low, k); b = mix(b, C3(.006, .006, .006), k * .75)
        if kind == 'cover':                                                                            # two raised bands across it, a step along each flank
            for a in ((62, 150) if gun == 'akms' else (58, 118)) if not HELD else (): h += .9 * ss(4.5, 2.6, np.abs(f - a)) * ss(9, 13, y)
            if not HELD: h += .5 * ss(16.5, 18.5, y) * ss(.55, .8, ax)
            if HELD: # dust lies where the cover meets the rear block and along its foot; round the port it is oily from the bolt
                d_ = cl(ss(34, 4, f) + ss(13, 8.5, y)) * (.35 + .65 * mid) * ss(.3, .7, dust * .5 + small * .5); b = mix(b, C3(.075, .066, .052), d_ * .5); r = mix(r, Z(.8), d_ * .6); o_ = np.exp(-(((f - 178) / 46) ** 2 + ((y - 20) / 9) ** 2)) * (.4 + .6 * big) * (nx > .2); r = mix(r, Z(.2), o_ * .75); b = b * (1 - .3 * o_)[:, None]
        if gun == 'p1':
            if kind == 'blue': k = ss(.8, .95, ax) * ss(5.5, 6.5, f) * ss(28, 27, f) * ss(-16.6, -15.6, y) * ss(4, 3, y); g = np.abs(((f / 1.7) % 1) - .5) * 2; h -= .4 * k * ss(.55, .3, g); low = np.maximum(low, k * ss(.5, .2, g) * .8); e = np.where(nx < -.8, stamp(SER['p1'], 124 - f, y + 12), 0); h -= .15 * e; b = mix(b, C3(.02, .019, .018), e * .7)
        if kind == 'knurl' or (gun == 'mp5' and kind == 'steel' and np.any(np.abs(x) > 0)):
            if kind == 'knurl': a = np.arctan2(y + .5, x) * 16; d = np.minimum(np.abs(((a + f) / 2.1) % 1 - .5), np.abs(((a - f) / 2.1) % 1 - .5)) * 2; k = (np.hypot(x, y + .5) > 15.2); h += .5 * k * ss(0, .8, d); low = np.maximum(low, k * ss(.4, 0, d) * .8)
        if kind == 'steel' and gun == 'uzi': a = np.arctan2(f - 268, x) * 9; k = (np.abs(np.hypot(x, f - 268) - 10) < 1) * (y > 38); h -= .5 * k * ss(.5, .2, np.abs((a / 1.9) % 1 - .5) * 2)
        if kind in ('ribmag', 'smgmag'):
            w, t, l = alongmag(gun, f, y); face = ss(.7, .95, ax)
            if kind == 'ribmag':                                                                       # three long ribs, two short ones at the floor, one at the back
                k = Z(0.)
                for c, a, z in ((-.52, .16, .86), (0, .2, .93), (.5, .22, .86)): k = np.maximum(k, ss(.17, .1, np.abs(w - c)) * ss(a, a + .04, t) * ss(z, z - .04, t))
                h += 1.1 * k * face; h -= .8 * face * ss(.13, .1, np.abs(t - .11)) * ss(.0, .02, t) * .5 * (np.abs(w) < .85); low = np.maximum(low, face * ss(.24, .17, np.abs(np.abs(w - np.round(w * 2) / 2))) * 0); rub = k * face * (.3 + .7 * mid) * .75; b = mix(b, C3(.17, .17, .168), rub * .6); r = mix(r, Z(.42), rub * .5); m = np.maximum(m, rub * .8)
            elif gun == 'mp5': h += .7 * face * ss(.36, .3, np.abs(w)) * ss(.05, .08, t) - 0; h -= .35 * face * ss(.06, .03, np.abs(w)) * ss(.08, .1, t); g = face * ss(.04, .1, t) * (ss(.30, .25, w) * ss(.08, .12, w) + .8 * ss(-.33, -.30, w) * ss(-.24, -.27, w)) * (.3 + .7 * mid) * (1. if HELD else 0.); b = mix(b, C3(.33, .325, .32), g * .8); r = mix(r, Z(.3), g * .7); m = np.maximum(m, g)      # bare in stripes where the well rubs it
            elif gun == 'skorpion': h += .7 * face * ss(.12, .06, np.abs(w - .38)) * ss(.08, .12, t) * ss(.8, .76, t) - .35 * face * ss(.05, .03, np.abs(w - .2)) * ss(.08, .12, t) * ss(.8, .76, t)
            else: h += .8 * face * ss(.12, .07, np.abs(np.abs(w) - .4)) * ss(-184, -181, y)
            if kind == 'smgmag': seam = ss(.06, .03, np.abs(x)) * (az > .7); h -= .2 * seam
        b = mix(b, C3(.018, .015, .012), low * .6); r = mix(r, Z(.72), low * .6); b, r, m = grime(b, r, m, 1.05 if kind != 'carrier' else .8)
        oil = ss(.5, .78, fbm(x * .12, y * .12, f * .08, 35)) * ss(.96, .75, wide); r = mix(smudge(r, .08), Z(.24), oil * .35); lint = ss(.6, .85, dust) * ss(.4, .9, ny) * .1; b = mix(b, C3(.16, .15, .13), lint); return b, r, m, h, occ

    if kind in ('wood', 'wood2', 'beech'):                                                             # birch ply under orange shellac; the Skorpion's grip is solid beech
        lay = kind != 'beech'; warp = (2.2 if lay else .8) * (fbm(x * .05, y * (.05 if lay else .012), f * (.018 if lay else .05), 60 + sd) - .5)
        c = dict(wood=((.36, .125, .028), (.19, .052, .012)), wood2=((.26, .062, .016), (.105, .02, .007)), beech=((.19, .072, .022), (.095, .031, .010)))[kind]; al, cr, q_ = (y, f - y * .07, 1.9) if kind == 'beech' else (f, y, 1.); g0 = fbm(x * .9 * q_, cr * .9 * q_ + warp, al * (.045 if lay else .012), 61 + sd, 4); g1 = vn(x * 3.1 * q_, cr * 3.1 * q_, al * (.16 if lay else .05), 62)
        b = mix(C3(*c[0]), C3(*c[1]), cl(.15 + .8 * ss(.32, .68, g0) + .25 * (g1 - .5)))
        if lay: p = (x + warp * 1.2 + .5 * (fbm(x * .1, y * .1, f * .02, 63) - .5)) / 1.55; q = p % 1; alt = (np.floor(p) % 2); b = b * (1 - .3 * alt * (.6 + .4 * mid))[:, None]; glue = ss(.09, .02, np.minimum(q, 1 - q)); b = mix(b, C3(.05, .014, .006), glue * .55); h -= .012 * glue
        else: p = (cr + .5 * x + warp * 2) / 3.1; b = b * (1 - .16 * ss(.45, .95, p % 1))[:, None]; fleck = ss(.74, .86, vn(x * 3, cr * 5.5, al * .55, 67)); b = b * (1 - .3 * fleck)[:, None]
        pore = ss(.7, .86, vn(x * 4.5 * q_, cr * 4.5 * q_, al * (.3 if lay else .12), 64)) * (1. if lay else .6); b = mix(b, C3(.05, .018, .008), pore * .35); h -= (.02 * pore + .03 * (g1 - .5)) * (1. if lay else .6)
        r = .27 + .1 * mid + .1 * pore; dent = ss(.68, .8, vn(x * .16, y * .16, f * .16, 65 + sd)) * (.5 if lay else .12); h -= .25 * dent; e = cl(edge * 1.3) * ss(.3, .6, mid + .1 * small); b = mix(b, C3(c[0][0] * 1.25, c[0][1] * 1.5, c[0][2] * 1.9), ss(.3, .8, e) * .55); r = mix(r, Z(.56), ss(.3, .8, e)); s = cl(deep * 1.1 + .35 * hair); b = mix(b, C3(c[0][0] * .9, c[0][1] * 1.2, c[0][2] * 1.7), s * .35); h -= .05 * deep; r += .12 * hair + .12 * deep
        dirt = ss(.45, .75, fbm(x * .06, y * .06, f * .05, 66 + sd)); b = b * (1 - .33 * dirt)[:, None]; b, r, m = grime(b, r, Z(0.), 1.); return b, smudge(r, .1), m, h, occ
    # moulded things
    m = Z(0.); swirl = fbm(x * .11 + 2.6 * fbm(x * .05, y * .05, f * .05, 70), y * .05, f * .09 + 2.6 * fbm(x * .05, y * .05, f * .05, 71), 72, 5, .58); rub = cl(edge * ss(.35, .7, mid + .1) * 1.2)
    if kind == 'agmag':                                                                                # glass-filled AG-4: rusty orange with drawn-out fibres
        w, t, l = alongmag(gun, f, y); band = ss(.3, .75, fbm(w * 1.3 + 1.5 * swirl, t * 1.6 + 1.2 * swirl, x * .03, 74, 3)); b = mix(C3(.27, .054, .011), C3(.17, .03, .008), band); fib = vn(w * 9 + 3 * swirl, t * 4, x * .2, 73); b = b * (.84 + .32 * fib)[:, None]; r = .3 + .1 * mid; h += .05 * (fib - .5); face = ss(.7, .95, ax); h += .7 * face * ss(.0, .03, t - .1) * ss(.93, .9, np.abs(w)) * ss(.96, .93, t); h -= .5 * ss(.7, .3, np.abs(x)) * (az > .5)
        # row of bosses along the back edge, as on the early moulding
        k = face * ss(.1, .06, np.abs(w + .8)) * ss(.55, .3, np.abs(((l / 13) % 1) - .5) * 2) * (t > .12) * (t < .9); h += .5 * k
        b = mix(b, C3(.36, .11, .035), rub * .5); r = mix(r, Z(.5), rub * .6) + .12 * hair + .14 * deep; h -= .03 * deep; b, r, m = grime(b, r, m, 1.1); return b, smudge(r, .1), m, h, occ
    if kind in ('bake', 'bake2'):
        c = ((.16, .042, .012), (.075, .017, .007)) if kind == 'bake' else ((.032, .0085, .0075), (.014, .0045, .0045)); b = mix(C3(*c[0]), C3(*c[1]), ss(.38, .64, swirl)); r = .27 + .09 * mid
        if gun == 'akms': g, o = f + 4, y + 2
        else: g, o = f - 3, y + 3
        cen = np.interp(-o, [40, 64, 82, 102, 122, 134], [38, 35, 30, 24.5, 20, 17]); hw = np.interp(-o, [50, 62, 82, 122, 128], [11, 12, 12.5, 13.5, 11]); d = np.minimum(hw - np.abs(g - cen), np.minimum(-o - 52, 126 + o)); fld = ss(0, .8, d) * ss(.55, .8, ax); a, q = (g * .85 + o * .53) / 1.9, (g * .85 - o * .53) / 1.9; dd = np.minimum(np.abs(a % 1 - .5), np.abs(q % 1 - .5)) * 2; h += fld * (.45 * ss(0, .8, dd) - .25); v_ = (1 - ss(0, .45, dd)) * fld
        h -= .3 * ss(.7, .3, np.abs(x)) * (ax < .5) * .5; b = mix(b, C3(.03, .02, .013), v_ * .55); r = mix(r, Z(.72), v_ * .6); worn = fld * ss(.7, 1, dd) * ss(.45, .7, big); b = mix(b, C3(c[0][0] * 1.7, c[0][1] * 2, c[0][2] * 2.4), cl(worn * .4 + rub * .45)); r = mix(r, Z(.46), cl(worn + rub) * .5) + .12 * hair + .1 * deep; h -= .02 * deep; b, r, m = grime(b, r, m, 1.); return b, smudge(r, .1), m, h, occ
    # black plastics
    b = C3(.0125, .0127, .013) * tone[:, None]; r = Z(.5); g_ = ss(.0, 1., dust)
    if kind == 'poly':
        for g_, s_, a, c, col in DOTS:
            if g_ == gun and not HELD: b = mix(b, C3(*col), ss(1.5, 1.1, np.hypot(f - a, y - c)) * (nx * s_ > .8) * .85)
        r = .46 + .06 * mid; h += (.007 if HELD else .02) * (dust - .5)
        if WORDS: h, b = words(kind, gun, x, y, f, nx, h, b)
    if kind == 'polyg': peb = vn(x * 1.15, y * 1.15, f * 1.15, 90) * .6 + vn(x * 2.1, y * 2.1, f * 2.1, 91) * .4; h += .16 * ss(.3, .7, peb); r = Z(.62) - .1 * ss(.55, .8, peb); b = mix(b, C3(.022, .0215, .021), ss(.6, .8, peb) * .5)
    if kind == 'plastic':
        A = [(52, -34), (51, -48), (48.5, -64), (44.6, -80), (41.4, -94), (40, -108)]; B = [(11, -34), (16.5, -43), (14.6, -56), (9.4, -72), (4.2, -88), (2.4, -104), (3, -112)]; yy = -y; lo = np.interp(yy, [-q[1] for q in B], [q[0] for q in B]); hi = np.interp(yy, [-q[1] for q in A], [q[0] for q in A]); top = 35 + 5.5 * ((f - 31) / 20) ** 2; d = np.minimum(np.minimum(f - lo, hi - f), np.minimum(yy - top, 112 - yy)); d = np.minimum(d, np.hypot(f - 19, y + 63) - 7)
        w_ = cl((f - 34) / 26); d = np.minimum(d, np.hypot(np.maximum(34 - f, 0), yy - 57 - 1.5 * w_) - 1.2 - 2.6 * w_); ld = np.hypot(np.maximum(np.abs(y + 106) - 4, 0), f - 19) - 7.5; pit = (nx < -.5) * ss(.6, -.6, ld); d = np.minimum(d, np.where(nx < 0, ld - 1.5, 9)); h -= 1.4 * pit; fld = ss(0, .8, d) * ss(.6, .85, ax); a, q = (f + y) / 1.5, (f - y) / 1.5; dd = np.minimum(np.abs(a % 1 - .5), np.abs(q % 1 - .5)) * 2; h += fld * (.35 * ss(0, .8, dd) - .15); v_ = (1 - ss(0, .5, dd)) * fld; b = mix(b, C3(.026, .022, .017), v_ * .5); b = mix(b, C3(.004, .004, .004), pit * .6); r = mix(.26 + .08 * mid, Z(.6), fld * .7)
    if kind == 'rib':
        r = .34 + .08 * mid; fore = f > 230
        if np.any(fore): pass
        k1 = fore * ss(.5, .8, ax) * ss(242, 246, f) * ss(354, 350, f) * ss(-22, -20, y) * ss(9, 7, y); g1 = np.abs(((y / 3.6) % 1) - .5) * 2; k2 = (~fore) * ss(.6, .85, ax) * ss(134, 137, f) * ss(172, 169, f) * ss(-114, -112, y) * ss(-44, -46, y); g2 = np.abs(((y / 4.0) % 1) - .5) * 2; h -= .8 * k1 * ss(.62, .3, g1) + .8 * k2 * ss(.62, .3, g2); v_ = k1 * ss(.5, .2, g1) + k2 * ss(.5, .2, g2); b = mix(b, C3(.03, .025, .018), v_ * .55); r = mix(r, Z(.7), v_ * .6)
    b = mix(b, C3(.05, .049, .047), cl(rub * .6 + deep * .35 + hair * .1)); r = mix(r, Z(.42), rub * .4) + .08 * hair + .06 * deep; h -= .03 * deep; b, r, m = grime(b, r, m, .9, (.04, .034, .026)); lint = ss(.62, .85, dust) * ss(.3, .9, ny) * .12; return mix(b, C3(.15, .14, .12), lint), smudge(r, .1), m, h, occ

# ---------------------------------------------------------------- the Ferrant 12: a gun of our own, painted by itself so that the six others stay as they are
FW = None
def outline(f, y, o):
    """distance to the rim of an outline, and whether inside"""
    d = np.full(len(f), 99, F); c = np.zeros(len(f), bool)
    for (a, b), (p, q) in zip(o, o[1:] + o[:1]):
        dx, dy = p - a, q - b; t = cl(((f - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)); d = np.minimum(d, np.hypot(f - a - dx * t, y - b - dy * t)); w = (b > y) != (q > y); c ^= w & (f < dx * (y - b) / (dy if abs(dy) > 1e-6 else 1e-6) + a)
    return d, c
def ferrant(kind, P, N, M):
    global FW
    x, y, f = P[:, 0], P[:, 1], P[:, 2]; nx, ny, nz = N[:, 0], N[:, 1], N[:, 2]; n = len(x); wide, narrow, inn = M[:, 0], M[:, 1], M[:, 2]; Z = lambda v: np.full(n, v, F); C3 = lambda *c: np.tile(np.array(c, F), (n, 1))
    ax, ay, az = np.abs(nx), np.abs(ny), np.abs(nz); sx = (ax >= ay) & (ax >= az); sy = ~sx & (ay >= az); u = np.where(sx | sy, f, x); v = np.where(sx, y + 40 * (nx > 0), np.where(sy, x + 70, y + 20)); sd = 91
    big = fbm(x * .04, y * .04, f * .04, 1 + sd); mid = fbm(x * .22, y * .22, f * .22, 2 + sd); small = fbm(x * 1.2, y * 1.2, f * 1.2, 3 + sd, 3); dust = vn(x * 3.2, y * 3.2, f * 3.2, 4)
    edge = cl((1 - inn - .05) * 2.4) * ss(.45, .85, narrow); hair, fine, deep, nick = (look(s, u * .45 + 31, v * .45) for s in (Q.HAIR, Q.FINE, Q.DEEP, Q.NICK)); h = Z(0); occ = cl(wide * .7 + narrow * .3)
    if FW is None: FW = {k: Q.engrave(t, z, w, .04, 300 + i) for i, (k, t, z, w) in enumerate((('name', 'FERRANT 12', 5.2, .62), ('bore', '12-70  NO 0417', 3., .4), ('no', '0417', 3., .4), ('load', '12  00', 3.4, .5)))}
    tone = .88 + .24 * big; smudge = lambda r, a=.08: cl(r + a * (fbm(x * .09, y * .09, f * .09, 8) - .5) * 2 + a * .4 * (small - .5) * 2, .06, 1)
    def grime(b, r, m, amt=1.): g = cl(ss(.62, .18, narrow) * (.55 + .5 * mid) * amt); return mix(b, C3(.03, .024, .017), g * .8), mix(r, Z(.78), g), m * (1 - g * .9)
    hand = lambda *q: cl(sum(k * np.exp(-((f - a) ** 2 + (y - c) ** 2) / (R * R)) for a, c, R, k in q))
    if kind in ('dark', 'under'): return C3(.012, .012, .012), Z(.8), Z(0.), h, occ
    if kind == 'bead': return C3(.95, .56, .1) * (.9 + .1 * tone[:, None]), Z(.4), Z(0.), h, occ
    if kind in ('nickel', 'carrier', 'can'):                                                                  # satin plating: a grey sheen from the wheel, brighter where it is handled, yellow where nobody rubs it
        sat = look(Q.HAIR, u * .9 + 5, v * .25); b = dict(nickel=C3(.49, .473, .43), can=C3(.5, .452, .378), carrier=C3(.52, .5, .465))[kind]; b = b * (.9 + .14 * big + .08 * (small - .5))[:, None]; r = .30 + .07 * mid + .06 * sat; h += .0025 * (sat - .5) + .003 * (dust - .5)
        rub = hand((720, 12, 34, .6), (972, 0, 26, .7), (570, -27, 24, .5), (100, 14, 34, .7), (150, -32, 30, .6), (-6, 0, 24, .7), (70, -62, 30, .8)) * (.4 + .8 * mid); old = cl(ss(.6, .25, wide) * .6 + ss(.5, .78, fbm(x * .05, y * .05, f * .03, 61 + sd)) * .75) * (1 - .8 * rub); b = mix(b, b * np.array((.92, .8, .56), F), old * .75); r = r + .09 * old - .09 * rub
        e = edge * (.25 + .7 * ss(.4, .75, fbm(x * .06, y * .06, f * .06, 62 + sd)) + .5 * rub); b = mix(b, C3(.66, .645, .61), ss(.2, .8, e)); r = mix(r, Z(.2), ss(.25, .9, e)); s = deep * ss(.42, .66, big + .06) + nick * edge * .6; b = mix(b, C3(.3, .29, .265), s * .5); r = r + .14 * s + .05 * fine; h -= .010 * s + .0012 * hair
        spot = ss(.8, .9, vn(x * .8, y * .8, f * .8, 64)) * ss(.55, .75, fbm(x * .07, y * .07, f * .07, 65)) * (kind == 'nickel'); b = mix(b, C3(.2, .16, .11), spot * .45); r = mix(r, Z(.6), spot * .5); m = Z(.94)      # nearly all of its light is what it mirrors; a trace scatters, or a dark corridor would leave it black
        tubes = (f > 212) & (kind != 'carrier'); br_ = vn(np.arctan2(y + np.where(y < -13, 27, 0), x) * 60, f * .05, x * 0 + 5, 88); r = r + .07 * tubes * (br_ - .5); h += .0035 * tubes * (br_ - .5); b = b * (.93 + .14 * np.where(tubes, br_, .5))[:, None]
        low_ = ss(.25, -.85, ny); b = b * (1 - .42 * low_)[:, None]; seam = ss(.8, .35, narrow); b = b * (1 - .55 * seam)[:, None]; r = r + .12 * seam
        if kind == 'nickel':                                                                            # the flat sides: ground lengthwise in long fine strokes, a softer patch where the hand carries it, bright along the edges
            side_ = ss(.8, .95, ax) * (f < 212); st_ = vn(x * 0 + 3, y * 2.6, f * .035, 91) * .6 + vn(x * 0 + 7, y * 7, f * .09, 92) * .4; b = b * (1 + side_ * (.34 * (st_ - .5) + .16 * (fbm(x * .02, y * .03, f * .016, 93) - .5)))[:, None]; r = r + .12 * side_ * (st_ - .5); h += .003 * side_ * (st_ - .5)
            w_ = cl(edge * 1.6) * side_ * ss(.3, .6, mid + .15 * small); b = mix(b, C3(.70, .68, .63), w_ * .6); r = mix(r, Z(.24), w_ * .6)
        if kind == 'nickel':                                                                            # the two steps at the rear, before his eye when he aims: lighter upwards, a dark line at the foot, a thin bright edge on top
            for f0, f1, y0, y1 in ((4.6, 8.3, 4.5, 12), (24.7, 29.3, 12.5, 19.5)):
                on = (f > f0) & (f < f1) & (y > y0 - .3) & (np.abs(ny) < .97) & (ax < .8); q = cl((y - y0) / (y1 - y0)); b = b * (1 - on * (1 - (.58 + .42 * q) * (1 - .6 * ss(.14, .05, q))))[:, None]; b = mix(b, C3(.66, .64, .59), on * ss(.92, .97, q) * .7)
        if kind == 'nickel' and np.any(ax > .8):
            side_ = ax > .8; d = np.hypot(np.maximum(np.maximum(36 - f, f - 198), 0), y + 31); line = side_ * ss(.42, .22, d) * ~((nx > 0) & (f > 106)); d2 = np.hypot(np.maximum(np.maximum(36 - f, f - 198), 0), y + 28.6); line = np.maximum(line, .7 * side_ * ss(.3, .15, d2) * ~((nx > 0) & (f > 106)))
            e = np.where(nx < -.8, np.maximum(stamp(FW['name'], 150 - f, y - 1.5), stamp(FW['bore'], 128 - f, y + 12.5)), 0) + np.where(nx > .8, stamp(FW['no'], f - 40, y + 11), 0); g = np.maximum(line, e); h -= .16 * g; b = mix(b, C3(.05, .043, .034), g * .82); r = mix(r, Z(.7), g * .7); m = m * (1 - .7 * g)
        k = (ny > .9) * (np.abs(x) < 3.2) * (f > 32) * (f < 211) * (kind == 'nickel'); q = ss(.6, .3, np.abs((f / 1.6) % 1 - .5) * 2) * k; h -= .18 * q; b = b * (1 - .4 * q)[:, None]; r = r + .12 * k
        if kind == 'can':                                                                              # brushed lengthwise; hot only just behind the collar: a little blue, then straw, faint; soot in the mouth
            a = np.arctan2(y + 14, x) * 27; br = vn(a * 3.4, f * .035, a * 0 + 7, 81) * .6 + vn(a * 7.5, f * .07, a * 0 + 3, 82) * .4; h += .006 * (br - .5); r = r + .1 * (br - .4); b = b * (.9 + .2 * br)[:, None]
            t = cl((f - 688) / 27 + .14 * (mid - .5)); H_ = np.stack([np.interp(t, [0, .22, .5, .8, 1], c) for c in ((.2, .25, .42, .55, .53), (.25, .24, .3, .45, .495), (.42, .38, .2, .27, .43))], 1); b = mix(b, H_, ss(1., .5, t) * (f > 687) * .5)
            soot = ss(20, 10, np.hypot(x, y)) * (f > 973.5) * (.5 + .5 * mid); b = mix(b, C3(.012, .012, .012), soot * .85); r = mix(r, Z(.8), soot); m = m * (1 - .8 * soot)
            q = (ny > .9) * (((f > 720) & (f < 834)) | ((f > 850) & (f < 956))) * ss(.6, .3, np.abs((f / 2.2) % 1 - .5) * 2) * (np.abs(x) < 7); h -= .2 * q; b = b * (1 - .5 * q)[:, None]
        b, r, m = grime(b, r, m, .95); return b, smudge(r, .05), m, h, occ
    if kind in ('steel', 'knurl'):                                                     # dark oiled steel; the knurled rings are nickel with dirt in their cuts
        c0 = dict(steel=(.05, .049, .05), knurl=(.44, .425, .385))[kind]; b = C3(*c0) * (tone * (.85 + .3 * small))[:, None]; r = .37 + .08 * mid; m = Z(.68 if kind == 'knurl' else .8)
        h += .004 * (dust - .5) + .004 * (small - .5)
        rub = hand((700, 16, 30, .5), (972, 0, 26, .8), (570, -27, 24, .6), (300, 10, 60, .3)) * (.4 + .8 * mid); e = edge * (.3 + .8 * ss(.4, .72, fbm(x * .06, y * .06, f * .06, 66 + sd)) + .6 * rub); s = deep * ss(.42, .66, big + .05); w = cl(ss(.3, .85, e) + s * .45); b = mix(b, C3(.4, .37, .33) if kind == 'steel' else C3(.64, .62, .57), w * .85); r = mix(r, Z(.3), w * .7) + .05 * fine; m = mix(m, Z(1.), w); h -= .010 * s
        if kind == 'knurl': R = np.where(f > 640, 17., 14.6); yy = y - np.where(f > 640, 0, -27); an = np.arctan2(yy, x) * R; d = np.minimum(np.abs(((an + f) / 1.7) % 1 - .5), np.abs(((an - f) / 1.7) % 1 - .5)) * 2; k = (np.hypot(x, yy) > R - .5) * (az < .5); h += .42 * k * ss(0, .8, d); lo = k * ss(.4, 0, d); b = mix(b * (.8 + .3 * k * ss(.55, 1, d))[:, None], C3(.02, .016, .012), lo * .7); r = mix(r, Z(.7), lo * .6)
        if kind == 'steel': d = np.hypot(f - 32, y + 37); q = (ax > .8) * ss(.35, .15, np.abs(d - 3)) * (np.abs(x) > 17); h -= .15 * q; b = mix(b, C3(.4, .02, .012) if np.any(q * (nx < 0)) else C3(.03, .03, .03), q * .8 * (nx < 0))
        b, r, m = grime(b, r, m, 1.); oil = ss(.5, .78, fbm(x * .12, y * .12, f * .08, 35)); r = mix(smudge(r, .06), Z(.24), oil * .3); lint = ss(.65, .88, dust) * ss(.4, .9, ny) * .07; return mix(b, C3(.15, .14, .12), lint), r, m, h, occ
    if kind == 'walnut':                                                                               # dark oiled walnut: straight grain one to two millimetres wide, a few darker streaks, open pores filled with oil; chequering cut by hand, a little worn
        warp = .5 * (fbm(x * .03, y * .03, f * .006, 70) - .5); cr = y + .45 * x + 9 * warp; g0 = fbm(x * .12, cr * .16, f * .009, 71, 4); g1 = fbm(x * .8, cr * .9, f * .03, 72, 3); streak = ss(.58, .74, fbm(x * .06, cr * .11, f * .006, 73, 3)); ring_ = .5 + .5 * np.sin(cr * 4.1 + 5 * fbm(x * .3, cr * .35, f * .008, 76, 3))
        b = mix(C3(.070, .042, .026), C3(.028, .017, .011), cl(.55 * ring_ + .28 * (g0 - .2) + .35 * (g1 - .4))); b = mix(b, C3(.020, .011, .007), streak * .5); pore = ss(.7, .84, vn(x * 5, cr * 5, f * .16, 74)); b = mix(b, C3(.022, .01, .006), pore * .55); h -= .016 * pore + .01 * (g1 - .5); r = .34 + .07 * mid + .1 * pore
        grip = [(-6, -57), (-11, -72), (-20, -96), (-53, -98), (-47, -76), (-41, -57), (-24, -52)]; fo = [(250, -44), (420, -42), (432, -32), (420, -21), (250, -21), (240, -32)]
        for o in (grip, fo):
            d, c = outline(f, y, o); on = (ax > .45); fld = on * c * ss(.7, 1.3, d); bord = on * ss(.75, .45, np.abs(d - .5)); a, q = (f + y * .55) / 1.55, (f - y * .55) / 1.55; dd = np.minimum(np.abs(a % 1 - .5), np.abs(q % 1 - .5)) * 2; worn = ss(.45, .7, big + .25 * (mid - .5)) * .5; h += fld * (.55 * ss(.0, .75, dd) * (1 - .3 * worn) - .55) - .35 * bord
            b = mix(b, C3(.02, .009, .005), fld * ss(.4, .05, dd) * .75 + bord * .65); r = mix(r, Z(.55), fld * .5); b = b * (1 + fld * (.35 + .4 * worn) * ss(.6, 1, dd))[:, None]
        e = cl(edge * 1.2) * ss(.35, .65, mid + .1 * small); b = mix(b, C3(.17, .105, .066), ss(.3, .8, e) * .5); s = deep * ss(.4, .64, big + .05); b = mix(b, C3(.15, .095, .06), s * .3); h -= .03 * s; dent = ss(.72, .84, vn(x * .13, y * .13, f * .13, 75)) * .3; h -= .2 * dent; r = mix(r, Z(.5), ss(.3, .8, e) * .5) + .05 * hair
        b, r, m = grime(b, r, Z(0.), .9); return b, smudge(r, .08), m, h, occ
    if kind == 'rubber':                                                                               # brown pad with moulded slots and a thin black plate in front of it
        b = C3(.078, .03, .02) * tone[:, None]; r = Z(.72) + .06 * mid; k = (f < -291) * ss(.5, .25, np.abs((y / 7) % 1 - .5) * 2) * (np.abs(x) < 15); h += .06 * (dust - .5) - .7 * k; b = mix(b, C3(.02, .009, .007), k * .6); q = f > -278.6; b = mix(b, C3(.012, .011, .011), q * 1.); r = mix(r, Z(.4), q * 1.); w = cl(edge * ss(.35, .7, mid)); b = mix(b, C3(.15, .085, .065), w * .5); b, r, m = grime(b, r, Z(0.), .8); return b, smudge(r, .08), m, h, occ
    if kind == 'leather':                                                                              # a short piece, repeated all along the sling: nothing on it may be recognised again
        yy = y + 24; g = fbm(x * .5, yy * .9, f * .06, 80, 4); b = mix(C3(.034, .022, .015), C3(.016, .010, .007), g); r = .5 + .12 * mid; st = ss(.55, .25, np.abs(np.abs(yy) - 11.4)); b = mix(b, C3(.03, .013, .008), ss(1.1, .6, np.abs(np.abs(yy) - 11.4)) * .6); b = mix(b, C3(.16, .12, .08), st * .5 * ss(.2, .32, np.abs((f / 3) % 1 - .5) * 2)); h += .05 * (g - .5) - .25 * ss(1.1, .6, np.abs(np.abs(yy) - 11.4)); w = ss(12.6, 14.6, np.abs(yy)); b = mix(b, C3(.10, .062, .040), w * .5); return b, smudge(r, .08), Z(0.), h, occ
    # cartridges, rim at f = -36, round y = -24
    q, yy = f + 36, y + 24; rr = np.hypot(x, yy); an = np.arctan2(yy, x)
    if kind == 'brass':
        b = mix(C3(.5, .33, .12), C3(.4, .22, .075), ss(.4, .7, big + .3 * (mid - .5))) * (.9 + .2 * small)[:, None]; r = .3 + .08 * mid + .1 * hair; w = cl(edge * .8 + deep * .3); b = mix(b, C3(.66, .47, .2), w * .5); back = (q < 1) * (az > .5); cap = back * (rr < 3.1); b = mix(b, C3(.5, .47, .42), cap * .8); b = mix(b, C3(.05, .035, .02), back * ss(.3, .1, np.abs(rr - 3.25)) * .8); band = ss(.5, .25, np.abs(q - 9.6)) + ss(.5, .25, np.abs(q - 11.4)); h -= .12 * band * (rr > 9.8); b = b * (1 - .25 * cl(band))[:, None]; b, r, m = grime(b, r, Z(1.), .6); return b, smudge(r, .06), m, h, occ
    ridge = .5 + .5 * np.cos(an * 40); b = C3(.2, .013, .009) * (.85 + .15 * ridge + .2 * (mid - .5))[:, None]; r = .36 + .06 * mid + .08 * hair; h += .05 * ridge * (rr > 9.5) * (q < 55)
    e = np.where((x > 0) & (rr > 9.5), stamp(FW['load'], 41 - q, yy + 1.7), 0); b = mix(b, C3(.5, .45, .36), e * .8 * (q < 50)); fold = (rr < 8.6) * (q > 50) * (np.abs(np.cos(3 * an)) ** 14); b = b * (1 - .55 * fold)[:, None]; inside_ = (nx * x + ny * yy < -1) & (q > 20) | (q < 40) & (rr < 9.3); b = mix(b, C3(.02, .015, .013), inside_ * .8); b = mix(b, C3(.05, .02, .016), ss(60, 69, q) * .55); r = mix(r, Z(.7), inside_ * .7); return b, smudge(r, .06), Z(0.), h, occ

if __name__ == '__main__':
    Q.KINDS = [''] + KINDS; Q.PARTS = ORDER; Q.paint = paint; Q.W = os.environ['HDG']
    for s in sys.argv[1:] or SETS: Q.sheet(s)
