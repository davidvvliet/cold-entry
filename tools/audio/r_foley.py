"""Feet, clothing, breath, bodies."""
from cuts import *
from r_gun import thump, ring, scrape, tick
RECIPES, recipe = reg()

def sole(x, g=-9, f=(105, 62)):
    """The weight of a man in boots: a short low push under the recorded foley."""
    return mix((x, 0, 0), (thump(f[0] * R(.9, 1.1), f[1], .012, .06, .1, 1.2), .001, g))
# surface: jogging source, extras. Every set is made of different recorded footfalls.
def jog(s, k):
    if s == 'concrete': return [sole(x, -12) for x in harvest(['273116', '273106'], k, .27, lo=75)]
    if s == 'tile':     return [mix((sole(a, -14), 0, 0), (band(b, 900), .002, -8)) for a, b in zip(harvest('272556', k, .27, lo=80), harvest('R10-05', k, .2, lo=300, clean=1.8))]
    if s == 'wood':     return [mix((a, 0, 0), (band(b, 120), .0, -7)) for a, b in zip(harvest(['273399', '273402'], k, .3, lo=65), harvest('R19-07', k, .25, lo=90, clean=1.8))]
    if s == 'carpet':   return [mix((band(a, 90, 3800), 0, 0), (thump(95, 60, .012, .06, .1, 1), 0, -6)) for a in harvest('271925', k, .24, lo=90, clean=2.2)]
    if s == 'stone':    return [mix((sole(a, -13), 0, 0), (band(b, 250), 0, -4)) for a, b in zip(harvest('R27-45', k, .28, lo=90, clean=1.8), harvest('273109', k, .24, lo=100))]
    if s == 'metal':    return [mix((band(a, 90), 0, 0), (ring([176 * R(.95, 1.05), 262, 417, 655, 940, 1480], .22, .32), .001, -11), (band(b, 300), 0, -9)) for a, b in zip(harvest(['R11-41', 'R10-56'], k, .34, lo=90, clean=1.8), harvest('273116', k, .2, lo=300))]
    if s == 'gravel':   return [mix((a, 0, 0), (sole(b, -10), 0, -8)) for a, b in zip(harvest(['401346', '364702'], k, .32, lo=110, clean=1.9), harvest('278930', k, .25, lo=80))]
    if s == 'dirt':     return [eq(sole(x, -15, (92, 58)), (95, -6, 1.6), (1900, 5, 2.6)) for x in harvest(['278930', '278929'], k, .28, lo=70, hi=6500, clean=1.6)]
    if s == 'grass':    return [mix((a, 0, 0), (band(b, 70, 900), 0, -5)) for a, b in zip(harvest(['411148', '48248'], k, .3, lo=160, clean=2.0), harvest('278929', k, .25, lo=70))]
    if s == 'water':    return [mix((a, 0, 0), (band(b, 120), .004, -5), (thump(120, 70, .012, .05, .1, 1), 0, -15)) for a, b in zip(harvest('R10-31', k, .42, lo=110, clean=1.7), harvest('249911', k, .4, lo=160, clean=1.5))]
    if s == 'snow':     return [mix((crunch(a, .26), 0, 0), (thump(110 * R(.9, 1.1), 62, .014, .07, .12, 1), .004, -12)) for a in harvest(['422630', 'R10-35'], k, .3, lo=130, clean=1.8, lead=.01)]
    if s == 'snow_deep': return [mix((crunch(a, .42), 0, 0), (band(b, 180, 5200), .11, -5), (thump(88 * R(.9, 1.1), 48, .02, .12, .18, 1), .02, -10), (grit(.3, 200, 1500, 6000), .1, -20)) for a, b in zip(harvest('R10-35', k, .46, lo=100, clean=1.8, lead=.02), harvest('379212', k, .3, lo=200, clean=1.8, lead=.01))]
def crunch(x, sec): return unit(eq(x, (2600, 2.5, 1.6), (350, -2, 1.5)) * 1)
SURF = ['concrete', 'tile', 'wood', 'carpet', 'metal', 'stone', 'gravel', 'grass', 'dirt', 'water', 'snow', 'snow_deep']
@recipe(*['step_' + s for s in SURF])
def _(name): return [trim(y, -40, .001, -50, b=.05) for y in jog(name[5:], 10 if name[5:] in ('concrete', 'tile', 'stone', 'wood') else 8)]
@recipe(*['step_soft_' + s for s in SURF])
def _(name): # heel, then the roll onto the ball of the foot
    s = name[10:]; J = jog(s, 14); hi = dict(tile=3000, metal=1700, stone=2600, concrete=2400, snow=4200, snow_deep=4200, gravel=4200, grass=5000, water=3600).get(s, 1900); out = []
    for v in range(7):
        a, b = J[v], J[(v * 5 + 7) % len(J)]; roll = R(.075, .12)
        out.append(trim(mix((soften(a, .009, hi), 0, 0), (soften(band(b, 260), .03, hi * 1.25), roll, -8 + R(-2, 1)), (band(noise(.14, 900, 4200) * np.sin(np.linspace(0, np.pi, n(.14))) ** 2, None, hi * 1.6), roll * .6, -38)), -38, .001, -46, b=.07))
    return out

@recipe('land_soft')
def _(name): return [mix((sole(a, -5, (120, 55)), 0, 0), (b, R(.018, .035), -4), (cl(v, .25), .02, -13)) for v, (a, b) in enumerate(zip(harvest('273116', 4, .3, near=2), harvest('273399', 4, .3)))]
@recipe('land_hard')
def _(name): return [mix((unit(ev('400188', t, .5)), 0, -3), (sole(a, 0, (130, 48)), 0, 0), (b, R(.02, .04), -2), (cl(v, .4), .03, -10), (thump(80, 44, .02, .18, .3, 1.5), 0, -4)) for v, (t, a, b) in enumerate(zip([.24, 3.27, 5.70, 7.95], harvest('273116', 4, .3, near=4), harvest('273399', 4, .3, near=2)))]
CL = [('R18-13', t) for t in (2.3, 3.9, 5.1, 12.2, 17.6, 24.0)] + [('97171', t) for t in (.31, 1.45, 5.31, 7.44, 10.4, 12.64)]
def cl(v, sec):
    k, t = CL[v % len(CL)]; x = denoise(raw(k, t, t + sec + .1), noise_of(k), 1.8, -22)[:n(sec)]
    return unit(band(x, 220, 6500) * np.sin(np.linspace(0, np.pi, n(sec))) ** 1.2)
@recipe('cloth')
def _(name): return [cl(v, R(.24, .42)) for v in range(8)]
def air(S, c, w, f):
    """A thin blade through air: every band swells and dies with the speed, the high ones only while it is fastest."""
    t = tt(S); y = np.zeros(len(t))
    for k, g in ((.45, -5), (.75, 0), (1.15, 0), (1.8, -4), (2.8, -9), (4.2, -15)):
        b = noise(S, f * k * .78, f * k * 1.28, 18); y += b / rms(b) * lin(g) * np.exp(-((t - c) / (w / k ** .55)) ** 2 * np.where(t < c, 1, .55)) * (1 + .22 * slow_noise(S, 45))
    return unit(y)
@recipe('knife_swing')
def _(name): # the edge is fastest a tenth of a second in, with a sleeve behind it
    out = []
    for v in range(6):
        c = R(.095, .11); out.append(fade(mix((air(.3, c, R(.034, .044), R(720, 980)), 0, 0), (cl(v + 2, .26), .0, -11)), .01, .09))
    return out
@recipe('knife_hit')
def _(name): # cloth gives with a short rip, then a dull weight; nothing wet
    out = []
    for v in range(5):
        rip = noise(.07, 1100, 5200) * decay(.07, .055, .004) * (1 + .5 * slow_noise(.07, 220))
        out.append(fade(mix((unit(rip), 0, -7), (thump(150 * R(.92, 1.1), 68, .014, .08, .16, 1.5), .006, 0), (unit(shape(band(ev('R15-14', [.1, .9, 1.5, 2.2, 2.8][v], .2), 90, 2600), .1)), .005, -3), (cl(v + 4, .22), .015, -9), (nb(.1, 220, 1100, .06, .008), .018, -12)), .0008, .08))
    return out
@recipe('knife_draw')
def _(name): # steel along leather, quicker towards the end, and the throat of the sheath letting go
    out = []
    for v in range(4):
        S = R(.2, .25); t = tt(S); u = t / S; w = np.clip(u / .12, 0, 1) ** 1.5 * (.35 + .65 * u ** 1.4) * np.clip((1 - u) / .05, 0, 1); g = 1 + .45 * slow_noise(S, 130)
        rub = noise(S, 500, 2600) * w * g + .5 * noise(S, 2400, 7000) * w * u * g
        f0 = R(2900, 3300); out.append(fade(mix((unit(rub), .02, 0), (cl(v + 6, .3), 0, -7), (tick(v + 3, .03, .02), S + .012, -12), (ring([f0, f0 * 2.71, f0 * 4.1], .09, .2), S + .01, -25)), .006, .08))
    return out
@recipe('breath_calm')
def _(name): # nose, slow: barely there
    out = []
    for i, (a, b) in enumerate([(2.97, 1.25), (5.53, 1.3), (8.10, 1.3), (10.66, 1.25)]):
        x = denoise(raw('R17-51', a - .05, a + b + 1.4), noise_of('R17-51'), 1.8, -26); out.append(fade(band(x, 260, 3600, 9), .15, .35))
    return out
@recipe('breath_strain')
def _(name):
    out = []
    for a, b in [(.04, 1.6), (1.65, 1.95), (3.63, 1.25), (4.9, 2.0)]:
        out.append(fade(band(denoise(raw('R15-47', a, a + b), noise_of('R15-47'), 1.8, -22), 170, 6500, 12), .05, .25))
    return out
@recipe('heartbeat')
def _(name): # one lub-dub, felt more than heard
    x = band(raw('Human_heartbeat_CS', 4.10, 5.3), 28, 190, 12); return [fade(mix((unit(x), 0, 0), (thump(78, 46, .02, .16, .25, 1), .06, -9)), .02, .3)]

# --- in the ducts
def sheet(v, t60=.16, f0=1.):
    """A panel of thin galvanised steel flexing under a knee."""
    f = [r * f0 * R(.94, 1.06) for r in (71, 118, 163, 214, 297, 388, 512, 705, 960, 1310)]
    return unit(modes(.5, f, [t60 * (1.6 if i < 3 else .8) * R(.7, 1.2) for i in range(10)], [.5, .65, .85, .95, .85, .7, .55, .42, .28, .18]))
@recipe('crawl_vent')
def _(name):
    out = []
    pops = [('340494', .11), ('340494', .49), ('372542', 0), ('421147', .02), ('R16-35', .68), ('R16-35', 4.05)]
    for v in range(9):
        k, t = pops[v % 6]; hit = unit(shape(band(ev(k, t, .3), 90, 3200), .22, .02))
        f = R(.85, 1.2); L = [(sheet(v, .15, f), 0, -3), (hit, 0, -2), (thump(96 * R(.9, 1.1), 58, .012, .08, .12, 1.2), 0, -11), (cl(v, .42), .05, -12), (unit(noise(.05, 300, 2600) * decay(.05, .03, .003)), 0, -10)]
        t2 = R(.19, .29); L += [(sheet(v + 3, .11, f * R(1.1, 1.4)), t2, -10), (unit(band(scrape(.16, 500, 3000), 300, 3600)), t2 - .1, -22), (thump(120, 75, .01, .05, .08, 1), t2, -12)]
        out.append(fade(mix(*L)[:n(.62)], .002, .2))
    return out
@recipe('vent_creak')
def _(name): # the oil-can note: a pop as the panel gives, then it complains
    out = []
    for v, (k, t, d) in enumerate([('172407', .49, .6), ('172407', 1.77, .7), ('172407', 2.46, .7), ('R16-30', 1.10, .85), ('172407', 3.47, .9)]):
        c = unit(fade(band(denoise(raw(k, t, t + d)), 200, 5200), .02, .3))
        out.append(mix((sheet(v, .34, R(.7, .95)), 0, 0), (thump(150, 88, .02, .1, .2, 1.4), 0, -5), (c, .03, -9), (sheet(v + 2, .2, 1.3), .12 + R(0, .08), -11)))
    return out

# --- people going down
@recipe('body_fall')
def _(name):
    P = [('346692', .48, .6), ('346694', .48, .7), ('R15-19', 2.56, .8), ('FGHTBf_Two', 3.85, .8), ('R09-76', 4.70, .8), ('FGHTBf_Body_hit', 1.01, .6)]
    out = []
    for v, (k, t, d) in enumerate(P):
        k2, t2, d2 = P[(v + 2) % 6]
        out.append(fade(mix((unit(band(ev(k, t, d), 45, 5000)), 0, 0), (unit(band(ev(k2, t2, .35), 70, 2500)), .17 + R(-.03, .05), -8), (cl(v, .5), .02, -14), (thump(95, 47, .02, .15, .25, 1.4), 0, -12), (unit(ev('R15-20', 5.7, .16)), .3 + R(-.03, .06), -16)), .002, .25)); out[-1] = eq(out[-1], (75, -5, 1.6), (1500, 4, 2.4))
    return out
@recipe('body_drag')
def _(name):
    out = []
    for v, t in enumerate([10.4, 11.9, 13.3, 14.8, 16.2, 17.1]):
        x = denoise(raw('R18-34', t, t + 1.0), noise_of('R18-34'), 1.5, -20); w = np.sin(np.linspace(0, np.pi, len(x))) ** .8
        out.append(mix((unit(band(x, 110, 5200) * w), 0, 0), (cl(v + 2, .8), .08, -9), (thump(85, 60, .02, .1, .16, 1), .7 + R(-.1, .1), -15)))
    return out
@recipe('takedown')
def _(name): # an arm around a neck: cloth, a caught breath, weight. No crack.
    out = []
    G = [('R27-23', 3.27, .32), ('R26-08', 18.28, .32), ('R27-23', 12.59, .3), ('R26-08', 26.54, .32)]
    for v in range(4):
        k, t, d = G[v]; g = band(ev(k, t, d, a=.01), 180, 1100, 12)
        s = band(denoise(raw('R19-03', [3.5, 4.1, 6.9, 8.5][v], [3.5, 4.1, 6.9, 8.5][v] + .7), noise_of('R19-03'), 1.6), 120, 5200)
        out.append(fade(mix((unit(s), 0, -3), (unit(ev('R15-20', [4.9, 5.7, 6.8, 8.7][v], .2)), .02, -2), (unit(g), .11, -11), (cl(v, .55), .1, -8), (cl(v + 4, .6), .5, -10), (thump(105, 58, .015, .1, .16, 1.2), .03, -6), (cl(v + 6, .5), .85, -15)), .004, .25))
    return out
@recipe('blood_drip')
def _(name): # thicker and lower than water
    out = []
    for v in range(6):
        f = R(520, 820); s = tt(.06); b = np.sin(2 * np.pi * np.cumsum(f * (1 + 5.5 * s)) / SR) * decay(.06, .035, .002)
        out.append(mix((nb(.03, 500, 3000, .012, .0008), 0, -5), (unit(b), .006, -3), (nb(.05, 150, 700, .03, .001), 0, 0)))
    return out
