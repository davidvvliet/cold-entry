"""Doors, glass, power, props, machines, weather events."""
from cuts import *
from r_gun import thump, ring, scrape, tick, clack, crack
from r_foley import cl, sheet
RECIPES, recipe = reg()
def seg(k, t, d, lo=60, hi=None, a=.002, b=None, am=1.5, fl=-20):
    """A cleaned slice of a recording that is allowed its own shape."""
    x = raw(k, t, t + d)
    if am: x = denoise(x, noise_of(k), am, fl)
    return unit(fade(band(x, lo, hi, 18), a, b if b is not None else d * .25))
def fit(x, sec): return resample(x, len(x) / SR / sec)

# --- doors
@recipe('door_open')
def _(name): # latch, then hinges with some age in them
    H = [(1.06, .5), (5.46, .5), (10.98, .5)]
    C = [('R30-22', 2.03, .8), ('398749', .07, .9), ('R30-22', 32.4, .9), ('R30-22', 4.6, .8)]
    return [mix((seg('R09-23', *H[v % 3], hi=9000), 0, 0), (seg(*C[v], lo=140, a=.12, b=.35), .16, -11), (cl(v, .4), .1, -22)) for v in range(4)]
@recipe('door_close')
def _(name): return [mix((seg(k, t, d, lo=50), 0, 0), (thump(120, 68, .015, .08, .15, 1.2), .0, -9), (tick(v), .035, -17)) for v, (k, t, d) in enumerate([('324508', 2.67, .7), ('164524', 5.27, .8), ('R09-41', 3.79, .7), ('195849', 10.90, .8)])]
@recipe('door_locked')
def _(name): return [mix((seg('345312', [.98, 3.19, 4.47, 6.38][v], .42, lo=90), 0, 0), (seg('R09-44', [2.78, 3.30, 5.53, 7.40][v], .3, lo=70, am=1.8), .16 + R(0, .05), -4), (thump(150, 95, .01, .05, .1, 1.1), .17, -10)) for v in range(4)]
@recipe('door_metal_open')
def _(name): return [mix((seg('333035', [.16, 1.89, 2.56][v], .45, lo=120), 0, -4), (seg('369924', [2.17, 0, 2.17][v], .9, lo=60), .22, 0), (seg('104367', [.4, 4.0, 2.0][v], 1.2, lo=250, a=.2, b=.5), .4, -13)) for v in range(3)]
@recipe('door_metal_close')
def _(name): return [mix((seg(k, t, d, lo=42), 0, 0), (ring([143, 231, 377, 612, 940], .5, .9), .002, -12), (seg('334683', .80, .6, lo=200), .02, -9)) for k, t, d in [('369924', 6.12, 1.4), ('R09-01', 1.00, 1.4), ('369924', 3.83, 1.3)]]
@recipe('door_heavy_wood_open')
def _(name): return [mix((seg('345312', [.98, 13.74, 6.38][v], .4, lo=80), 0, -3), (thump(140, 80, .012, .07, .12, 1.2), .02, -10), (seg('R26-05', [6.7, 9.4, 5.6][v], 1.9, lo=90, a=.25, b=.7), .22, -4), (seg('R29-47', [1.9, 3.8, 1.3][v], 1.5, lo=70, a=.3, b=.6), .3, -9)) for v in range(3)]
@recipe('door_heavy_wood_close')
def _(name): return [mix((seg(k, t, d, lo=38), 0, 0), (thump(92, 48, .02, .16, .3, 1.4), 0, -8), (seg('345312', [.98, 13.74][v % 2], .3, lo=120), .09, -13)) for v, (k, t, d) in enumerate([('367221', .28, 1.6), ('402465', 3.05, .8), ('402464', 6.24, .55)])]
@recipe('vent_grate_off')
def _(name): return [mix((sheet(v, .12, 1.8), 0, -9), (scrape(.22, 700, 4600), .0, -11), (seg('R16-43', [8.9, 22.7, 29.9][v], .5, lo=220, a=.02), .1, -5), (seg('340494', [.11, .49, .11][v], .35, lo=120), .36, -3), (ring([410, 733, 1190, 1870], .16, .3), .36, -12)) for v in range(3)]
@recipe('vent_grate_on')
def _(name): return [mix((seg('R16-43', [23.6, 9.9, 31.0][v], .35, lo=220, a=.02), 0, -10), (seg('340494', [.49, .11, .49][v], .4, lo=110), .24, 0), (sheet(v + 4, .15, 1.5), .24, -6), (ring([385, 690, 1130, 1810], .18, .3), .24, -11), (tick(v), .31, -15)) for v in range(3)]

# --- light and glass
@recipe('light_break')
def _(name): return [mix((seg(k, t, d, lo=250), 0, 0), (nb(.05, 600, 9000, .03, .0002), 0, -4), (thump(240, 110, .01, .04, .07, 1.2), 0, -10), (grit(.7, 40, 5000, 13000, t=.01), .08, -15), (spark(.22, 60), .01, -13)) for v, (k, t, d) in enumerate([('126465', 1.0, .9), ('126465', 12.72, .8), ('389804', .31, .65), ('GLASBrk', 30.19, .9), ('GLASBrk', 11.26, .8)])]
@recipe('glass_break')
def _(name): return [mix((seg(k, t, d, lo=90, am=1.2), 0, 0), (seg(k2, t2, d2, lo=200, am=1.2), .015, -5), (thump(210, 90, .012, .07, .12, 1.4), 0, -8), (grit(1.3, 55, 3500, 12000, t=.012), .15, -17)) for k, t, d, k2, t2, d2 in [('336425', 0, 1.9, '203373', 0, .7), ('233606', .19, 1.6, 'R28-12', 3.95, 1.8), ('203377', 0, .8, 'R28-12', 3.95, 1.8), ('245410', 0, 1.6, 'R28-11', 4.48, 1.8)]]
@recipe('glass_crunch')
def _(name): return [mix((seg('208696', [2.15, 2.55, 3.63, 4.0, 2.7][v], .32, lo=180), 0, 0), (grit(.3, 90, 3500, 12000, dens=.6, t=.006), .01, -10), (seg('376463', [3.94, 7.14, .4, 5.4, 1.5][v], .4, lo=1500), .08, -13)) for v in range(5)]
def spark(sec, rate, hi=14000):
    """Arcing: a 100 Hz torn buzz broken up at random, with ticks over it."""
    t = tt(sec); gate = (slow_noise(sec, rate) > .1) * 1.0; gate = np.convolve(gate, np.ones(40) / 40, 'same')
    buzz = np.sign(np.sin(2 * np.pi * 100 * t + .4 * slow_noise(sec, 40))) * np.abs(np.sin(2 * np.pi * 100 * t)) ** 6
    y = band(noise(sec, 900, hi) * np.abs(buzz) * gate, 700, hi) + .6 * grit(sec, rate * 3, 2500, hi, dens=2, t=.0015)
    return unit(y)
@recipe('spark_burst')
def _(name): # bullet through a live fuse box
    return [mix((crack(.012), 0, 0), (nb(.12, 500, 9000, .07, .0002), 0, -2), (thump(200, 60, .014, .12, .2, 1.8), 0, -6), (unit(shape(seg('hitting_metal_targets', [1.62, 5.36, 12.91][v], .5, lo=200), .22, .01)), .001, -8), (spark(.8, 45) * decay(.8, .9, .001), .012, -4),
                (unit(np.sin(2 * np.pi * 100 * tt(.35)) * (1 + np.sin(2 * np.pi * 200 * tt(.35)))) * decay(.35, .3), .004, -13), (unit(noise(1.3, 2800, 9500) * decay(1.3, 1.2, .03) * (.6 + .4 * np.abs(slow_noise(1.3, 30)))), .05, -16)) for v in range(3)]
@recipe('power_arc')
def _(name): return [mix((spark(d, r) * np.minimum(1, (d - tt(d)) / .1), 0, 0), (unit(band(sat(np.sin(2 * np.pi * 50 * tt(d)) * 5), 90, 1800) * (slow_noise(d, 9) > -.3)) * np.minimum(1, (d - tt(d)) / .1), 0, -12), (crack(.006), 0, -4)) for d, r in [(.45, 50), (.8, 34), (.3, 70), (.6, 42)]]

# --- power and switches
SW = [1.55, 2.28, 3.09, 3.84, 4.45]
@recipe('switch', 'light_switch')
def _(name): return [mix((unit(shape(ev('MECHSwtch', t, .14), .12, .01)), 0, 0), (thump(310, 190, .005, .02, .05, 1), 0, -14 if name == 'switch' else -9), *([(tick(v + 5, .03, .02), .0, -6)] if name == 'switch' else [])) for v, t in enumerate(SW[:5])]
@recipe('breaker_down')
def _(name): return [mix((seg('117556', t, .5, lo=45, am=2.2), 0, 0), (clack(v, .12, .1), .004, -5), (thump(130, 62, .016, .12, .2, 1.5), .003, -5), (ring([223, 361, 588, 1010], .2, .35), .004, -13), (spark(.09, 90), .006, -16)) for v, t in enumerate([.53, 2.48])]
@recipe('power_down')
def _(name): # relays drop, the fans and transformers run out
    y = raw('395881', 18.9, 24.4); y = fade(band(denoise(y, None, 1.0, -8), 40, 9000), .05, 2.0); S = 3.6; t = tt(S); f = 100 * np.exp(-t / 1.7); ph = 2 * np.pi * np.cumsum(f) / SR
    h = (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph) + .12 * np.sin(5 * ph)) * np.exp(-t / .9)
    return [mix((RECIPES['breaker_down'](name)[0], 0, -2), (thump(76, 44, .04, .4, .7, 1.2), .02, -12), (unit(band(y, 90)), .05, -5), (unit(fade(h, .02, 1.0)), .02, -8), (clack(3), .31, -20), (clack(5), .52, -25))]
@recipe('power_up')
def _(name):
    S = 3.0; t = tt(S); f = 100 * (1 - np.exp(-t / .5)) + 1; ph = 2 * np.pi * np.cumsum(f) / SR; h = (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph)) * (1 - np.exp(-t / .6))
    tubes = [(seg('262510', 9.79 + R(0, .5), .25, lo=300), .5 + .13 * k + R(-.05, .05), -20 - R(0, 6)) for k in range(6)]
    return [mix((clack(1), 0, -4), (thump(140, 60, .02, .15, .25, 1.5), .002, -3), (seg('262510', .39, 2.4, lo=45, b=1.0), .02, -5), (unit(fade(h, .02, 1.4)), .05, -11), *tubes)]
def tone(sec, fs, a=.002, r=.006): return fade(sum(sat(np.sin(2 * np.pi * f * tt(sec)) * 1.8) for f in fs), a, r)
def tiny(x, lo=700, hi=4200): return unit(band(sat(unit(x) * 1.5, 1.2), lo, hi, 18))     # a 40 mm paper cone in a metal box
@recipe('keypad_beep')
def _(name): return [mix((tiny(tone(.075, [f])), .002, 0), (tick(v, .02, .015), 0, -9)) for v, f in enumerate([1960, 2090, 2200, 2330])]
@recipe('keypad_ok')
def _(name): return [mix((tiny(tone(.09, [1760])), 0, 0), (tiny(tone(.16, [2349])), .11, 0), (clack(2, .08, .06), .3, -5), (thump(180, 110, .01, .05, .08, 1), .3, -12))]
@recipe('keypad_bad')
def _(name): return [mix(*[(tiny(tone(.12, [392, 415]), 300, 3200), .19 * k, 0) for k in range(3)])]

# --- hands
@recipe('safe_dial')
def _(name): return [mix(*[(unit(ev('376195', t, .05)), .043 * i * R(.85, 1.15), -4 + R(-3, 1)) for i, t in enumerate([.43 + .16 * v, .95, 1.25, 1.44, 2.29][: 2 + v % 3])], (unit(band(noise(.14, 300, 2200), 300, 2200)) * np.sin(np.linspace(0, np.pi, n(.14))), 0, -20), (ring([1900, 3300], .05, .1), .001, -18)) for v in range(6)]
@recipe('safe_open')
def _(name): return [mix((clack(1, .12, .1), 0, -3), (thump(120, 70, .015, .1, .2, 1.3), .003, -4), (seg('R09-43', 6.17, .6, lo=80), .2, -3), (thump(90, 52, .02, .14, .25, 1.3), .55, -3), (clack(3, .12, .1), .55, -5), (seg('R29-47', 1.9, 1.3, lo=130, hi=2600, a=.25, b=.5, am=2), .75, -13))]
@recipe('camera_shutter')
def _(name): # focal-plane shutter, then the thumb on the lever
    return [mix((unit(ev(k, t, .22)), 0, 0), (thump(420, 230, .005, .02, .05, 1), 0, -14), (unit(band(ev(k2, t2, .45, b=.15), 300)), .34, -11)) for k, t, k2, t2 in [('412542', 2.41, '412546', .71), ('412545', 2.06, '412546', 2.03), ('409094', 3.02, '412546', 3.14)]]
@recipe('paper')
def _(name): return [seg('R17-54', t, d, lo=180, a=.01) for t, d in [(1.05, .7), (1.9, .55), (2.6, .6), (3.35, .55), (6.65, .7)]]
@recipe('pickup')
def _(name): return [mix((cl(v, .26), 0, -4), (tick(v + 5, .04, .03), .09, -9), (seg('R17-20', [5.55, 13.74, 11.65, 10.23][v], .22, lo=140), .06, -5)) for v in range(4)]
@recipe('key_jingle')
def _(name): return [seg('336563', .05, .8, lo=900), seg('336561', .34, .8, lo=900), seg('166007', .4, .9, lo=900), seg('321476', 2.0, .9, lo=900), seg('336561', 1.46, .9, lo=900)]
@recipe('lock_pick')
def _(name): return [mix((seg('422262', t, d, lo=600), 0, 0), (tick(v + 5, .03, .02), R(.1, .25), -8), (tick(v + 6, .03, .02), R(.3, .4), -13)) for v, (t, d) in enumerate([(5.62, .3), (5.96, .3), (3.66, .3), (8.35, .5), (3.41, .25), (.44, .28)])]
@recipe('match_strike')
def _(name): return [mix((seg('R16-13', [.64, 3.91, 7.36][v], 1.3, lo=160, b=.6), 0, 0), (seg('423809', .05, .9, lo=700, b=.5), 0, -9)) for v in range(3)]
@recipe('glass_clink')
def _(name): return [unit(fade(shape(raw(k, t, t + d), .9), .001, .3)) for k, t, d in [('272478', 4.06, .75), ('404477', .12, .6), ('203172', 1.13, 1.0), ('203172', 6.03, 1.0), ('406718', 1.06, .7), ('406717', .43, .7)]]
@recipe('cork_pop')
def _(name): return [mix((unit(sweep(.06, 420, 980, .02) * decay(.06, .035, .0004)), 0, 0), (nb(.06, 600, 5000, .02, .0002), 0, -5), (thump(190, 120, .01, .04, .07, 1), 0, -8), (unit(noise(.5, 2500, 9000) * decay(.5, .3, .02)), .02, -27))]
@recipe('wine_pour')
def _(name): # glugs through a neck; the note climbs as the glass fills
    S = 2.6; y = np.zeros(n(S + .2)); t = 0.05
    while t < S - .3:
        f = (300 + 420 * t / S) * R(.85, 1.2); d = R(.03, .07); s = tt(d); b = np.sin(2 * np.pi * np.cumsum(f * (1 + 2.2 * s / d * R(.4, 1))) / SR) * np.sin(np.pi * s / d) ** 1.2
        y[n(t):n(t) + len(b)] += b * R(.4, 1); t += R(.018, .06)
    air = noise(S + .2, 700, 4800) * (.6 + .4 * np.abs(slow_noise(S + .2, 14)))
    return [fade(mix((unit(y), 0, 0), (unit(air), 0, -17)), .08, .35)]
@recipe('cough')
def _(name): return [seg('R15-24', 2.74, .42, lo=110, am=1.8), seg('399624', 1.99, .9, lo=110), seg('399627', 1.79, .5, lo=110), seg('R15-25', 3.0, .55, lo=110, am=1.8)]

# --- chains, chandeliers, stone
@recipe('chain_snap')
def _(name): return [mix((clack(1, .12, .09), 0, 0), (crack(.008), 0, -2), (ring([860, 1390, 2270, 3650, 5200], .5, .7), 0, -8), (seg('CHAINMvmt_Hitting', [4.56, 10.88][v], .6, lo=250), .01, -4), (thump(170, 80, .012, .08, .14, 1.4), 0, -6), (seg('CHAINMvmt_Rattling', [5.05, 18.37][v], 1.2, lo=600), .07, -7)) for v in range(2)]
@recipe('chandelier_crash')
def _(name): # iron, then the table, then two seconds of glass
    m = [(seg('METLCrsh', 0.03, 2.1, lo=50), 0, 0), (seg('Moving_large_metal', .11, .6, lo=45), .0, 0), (thump(105, 44, .03, .35, .6, 1.6), 0, -7), (seg('402465', 3.05, .8, lo=45), .02, -2), (seg('336425', 0, 2.0, lo=150, am=1.2), .03, -1), (seg('R28-12', 3.95, 2.5, lo=150), .1, -4), (seg('233606', .19, 1.7, lo=200), .24, -4),
         (seg('METLCrsh', 2.23, 1.6, lo=80), .34, -4), (seg('GLASBrk', 8.97, 2.2, lo=300), .5, -9), (seg('CHAINMvmt_Rattling', 14.04, 2.8, lo=500), .15, -8), (grit(3, 70, 3000, 12000, dens=.35, t=.014), .4, -13), (seg('203374', 0, .8, lo=300), .85, -9), (seg('GLASBrk', 3.27, 2.6, lo=300), 1.2, -8), (seg('GLASCrsh_Small', 3.67, 1.5, lo=300), 1.75, -13), (ring([196, 311, 502, 811, 1290], 1.6, 2.2), .02, -11)]
    return [fade(limit(sat(mix(*m) / 1.6, 1.3), -1), .001, 1.0)]
@recipe('balustrade_break')
def _(name): return [mix((seg('381155', 4.9, .5, lo=60), 0, 0), (seg('386223', .4, .4, lo=100), .0, -5), (thump(120, 55, .02, .15, .25, 1.6), 0, -4), (grit(1.2, 60, 400, 5000, dens=.3, t=.012), .05, -9), (seg('381155', .3, .8, lo=70), .3, -5), (thump(90, 48, .02, .12, .2, 1.4), .75, -9), (seg('381155', 5.3, .8, lo=70), .74, -8))]
@recipe('stone_grind')
def _(name): # a slab on grit, starting and stopping under its own weight
    x = seg('R10-52', 9.6, 2.5, lo=60, hi=3200, a=.2, b=.4, am=1.2); S = len(x) / SR; r = unit(band(pink(S), 35, 380) * (.6 + .4 * np.abs(slow_noise(S, 24)))) * np.minimum(1, tt(S) / .25) * np.minimum(1, (S - tt(S)) / .3)
    y = fit(x, S * 1.3)[:n(3.0)]; return [mix((thump(110, 60, .02, .15, .25, 1.4), 0, -4), (y, .03, -1), (r, .03, -4), (thump(85, 40, .025, .25, .4, 1.6), 2.95, 1), (grit(.5, 50, 500, 4000, t=.01), 3.0, -14))]

# --- telephones, machines on desks
@recipe('phone_ring')
def _(name): return [seg('R20-21', .08, 4.3, lo=250, b=1.2, am=1.8)]
@recipe('phone_pickup')
def _(name): return [seg('269379', .61, .7, lo=80), seg('R20-19', 5.81, .7, lo=80), seg('269379', 3.78, .7, lo=80)]
@recipe('typewriter')
def _(name): return [seg('R20-01', t, .24, lo=90, am=1.8) for t in (.46, 1.77, 2.85, 4.02, 6.98, 8.93, 12.12)] + [seg('R20-02', 16.59, .24, lo=90, am=1.8)]
@recipe('telex')
def _(name): return [seg('R19-50', 6, 3.2, lo=120, hi=6500, a=.01, b=.08, am=1.2)]
@recipe('elevator_ding')
def _(name): return [fade(mix((unit(modes(1.9, [1318, 2640, 3960, 5290, 7100], [1.5, .8, .45, .3, .15], [1, .35, .3, .12, .08])), 0, 0), (tick(5, .02, .015), 0, -14)), .001, .6)]
@recipe('elevator_doors')
def _(name): return [mix((seg('257900', 1.06, 3.2, lo=100, a=.05, b=.7, am=1.4), 0, 0), (thump(110, 64, .015, .1, .16, 1.2), 2.9, -9), (clack(4, .1, .08), 2.9, -14)), mix((thump(120, 70, .01, .07, .12, 1.2), 0, -10), (seg('341187', .7, 3.0, lo=100, a=.05, b=.7, am=1.4), .02, 0))]
@recipe('pocket_watch')
def _(name): # thumb on the crown, then the lid
    return [mix(*[(unit(ev('376195', 2.29 + .13 * (i % 6), .035)), .062 * i * R(.9, 1.1), -5 + R(-4, 0)) for i in range(9)], (tick(6, .04, .03), .85, -1), (ring([5200, 7900], .06, .1), .85, -12))]
@recipe('timer_wind')
def _(name): return [mix(*[(unit(ev('386208', [0, 1.39, 3.03][i % 3], .05)), .034 * i, -8 + .3 * i + R(-2, 1)) for i in range(26)], (unit(noise(.95, 500, 3000)) * np.sin(np.linspace(0, np.pi, n(.95))), 0, -22), (tick(3), 1.0, -4))]

# --- radio
def handset(x, lo=420, hi=2700, d=3): return unit(band(sat(unit(band(x, lo, hi, 24)) * 1.6, d), lo, hi + 500, 18))
@recipe('radio_squelch')
def _(name): return [mix((tick(v + 3, .02, .015), 0, -8), (handset(noise(d, 300, 5000), 500, 3400) * fade(np.ones(n(d)), .002, .012), .008, 0), (tick(v + 4, .02, .015), d + .006, -10)) for v, d in enumerate([.11, .19, .08, .26])]
def scramble(x, k):
    """Speech with its words taken out: 90 ms grains shuffled among near neighbours and played backwards here and there."""
    g = n(.09); m = len(x) // g; r = np.random.default_rng(k); idx = np.argsort(np.arange(m) + r.uniform(-2.6, 2.6, m)); y = np.zeros((m + 1) * g + n(.012)); w = fade(np.ones(g + n(.012)), .006, .006)
    for j, i in enumerate(idx):
        s = x[i * g:i * g + g + n(.012)]; s = np.pad(s, (0, g + n(.012) - len(s)))
        if r.uniform() < .45: s = s[::-1]
        y[j * g:j * g + len(s)] += s * w
    return y
VOX = ['67656', '67662', '67660', '67651', '67665', '67635', '67647', '67663', '67669', '67641']
@recipe('radio_chatter')
def _(name):
    out = []
    for v in range(7):
        x = trim(raw(VOX[v]), -30, .01, -34); x = scramble(resample(x, R(.9, .98)), v)[:n(R(1.1, 2.0))]; S = len(x) / SR
        st = noise(S + .1, 500, 3200) * (.7 + .3 * slow_noise(S + .1, 7)); y = handset(mix((unit(x), .05, 0), (unit(st), 0, -19)))
        out.append(mix((handset(noise(.05)), 0, -8), (y, .03, 0), (handset(noise(.13), 500, 3400), S + .1, -5)))
    return out
# five-tone sequential calling (CCIR/ZVEI pitches). Shapes chosen to be told apart by ear: climb, fall, seesaw, siren-step, knock-knock-run.
ZV = [2400, 1060, 1160, 1270, 1400, 1530, 1670, 1830, 2000, 2200]
CALL = {1: (1, 3, 5, 7, 0), 2: (0, 8, 6, 3, 1), 3: (2, 9, 2, 9, 2), 4: (8, 8, 4, 4, 1), 5: (1, 1, 1, 6, 0)}
for i_, seq in CALL.items():
    def mk(seq):
        def f(name):
            L = [(handset(noise(.03), 500, 3400), 0, -14)]; t = .03
            for d in seq: L.append((fade(np.sin(2 * np.pi * ZV[d] * tt(.072)), .003, .004), t, 0)); t += .078 if len(set(seq)) == 5 else .082
            y = mix(*L); y = y + .012 * white(len(y) / SR)[:len(y)]; y = unit(band(sat(y, 1.6), 550, 3300, 18)); return [mix((room(y, .12, -20, .002, 3000), 0, 0), (handset(noise(.05), 500, 3400), t + .02, -13))]
        return f
    RECIPES[f'selcall_{i_}'] = mk(seq)

# --- big things
@recipe('thunder_near')
def _(name): return [fade(eq(band(raw(k, t, t + d), 26, None), (60, 2, 1.5)), .004, 2.5) for k, t, d in [('427417', .36, 8.0), ('THUN_Thunder_claps_variation', .4, 8.0), ('17057', 2.85, 7.0), ('THUN_Thunderclap_strong_but', .1, 6.0)]]
@recipe('thunder_far')
def _(name): return [fade(band(raw(k, t, t + d), 28, 1200, 9), a, 3) for k, t, d, a in [('414064', .4, 8.5, .02), ('434352', 5.0, 9.0, .3), ('360297', .4, 9, .3), ('399326', 5.0, 9.5, .3)]]
@recipe('horn_sub')
def _(name): S = 4.4; return [fade(mix((unit(band(raw('316977', 0, S), 50, 1800)), 0, 0), (unit(fade(band(raw('420716', .1, .1 + S), 90, 3200), .06, .8)), .02, -5), (unit(band(sat(np.sin(2 * np.pi * 98 * tt(S)) * 3), 60, 900)), 0, -11)), .05, .9)]
@recipe('metal_groan')
def _(name): return [seg(k, t, d, lo=45, hi=4500, a=.15, b=1.0, am=1.0) for k, t, d in [('31006', .5, 5.0), ('Metallic_crank', 5.58, 3.0), ('GIRDERS', 13.5, 3.2), ('31006', 7.5, 5.0)]]
@recipe('bell_church')
def _(name): return [fade(band(raw('R04-45', .28, 4.85), 70, 5000), .003, 2.2)]
@recipe('dog_bark_far')
def _(name):
    out = []
    for k, t, d in [('R29-56', 2.3, 1.2), ('54545', 2.9, 1.0), ('R29-51', 1.5, 1.2), ('54545', 4.9, .9)]:
        x = seg(k, t, d, lo=250, hi=2600, am=1.8); out.append(fade(mix((x, 0, 0), (unit(conv(x, noise(1.1, 200, 1500, 9) * decay(1.1, .9, .03))), .04, -7), (band(x, 300, 1300), .23, -15)), .004, .5))
    return out
@recipe('explosion')
def _(name):
    out = []
    for k, t, d, k2, t2 in [('EXPLReal_Dynamite', .1, 4.0, 'R09-52', .4), ('EXPLReal_Single_heavy_explosions_1', 0, 3.6, 'R30-06', .5)]:
        y = mix((unit(fade(raw(k, t, t + d), .0005, 1.5)), 0, 0), (unit(fade(raw(k2, t2, t2 + 5.0), .002, 3)), 0, -3), (thump(95, 34, .05, .6, 1.0, 2), .002, -8), (crack(.03), 0, -1), (nb(1.6, 90, 2200, 1.1, .004), .003, -2), (grit(3.2, 45, 400, 6000, dens=.35, t=.012), .3, -16))
        out.append(fade(limit(sat(y / 1.5, 1.8), -1), .0004, 2))
    return out
@recipe('hoist_release')
def _(name): return [mix((clack(1, .15, .12), 0, 0), (thump(150, 70, .015, .1, .16, 1.5), 0, -4), (seg('386172', 0, .7, lo=300), .05, -5), (seg('CHAINMvmt_Rattling', 14.04, 1.6, lo=400), .09, -3), (scrape(.5, 500, 5000), .1, -14))]
@recipe('torpedo_crash')
def _(name): return [fade(limit(sat(mix((seg('R09-01', 1.0, 3.0, lo=30), 0, 0), (thump(88, 40, .04, .45, .8, 1.8), 0, -5), (seg('METLCrsh', 0.03, 2.1, lo=60), 0, -1), (ring([97, 158, 251, 409, 660, 1040], 1.8, 2.6), .003, -5), (seg('METLCrsh', 2.23, 1.7, lo=60), .42, -4), (seg('209772', .23, 1.8, lo=35), .02, -3), (grit(1.8, 50, 700, 8000, dens=.3, t=.01), .1, -14)) / 1.6, 1.5), -1), .0005, 1.4)]
@recipe('steam_burst')
def _(name): S = 2.4; t = tt(S); return [fade(mix((unit(noise(S, 900, 11000) * (.3 + np.exp(-t / .5)) * (.85 + .15 * slow_noise(S, 40)) * (1 - np.exp(-t / .012))), 0, 0), (unit(noise(S, 120, 900) * np.exp(-t / .35)), 0, -5), (thump(140, 60, .02, .1, .2, 1.3), 0, -9), (unit(np.sin(2 * np.pi * np.cumsum(2300 + 500 * np.exp(-t / .3) + 30 * slow_noise(S, 60)) / SR) * np.exp(-t / .8)), .02, -24)), .002, .9)]
@recipe('valve_turn')
def _(name): return [mix((seg('R16-30', [1.10, 2.02, 3.2][v], .8, lo=200, hi=5000, a=.05), 0, 0), (scrape(.5, 400, 2600), .05, -10), (tick(v), .02, -13), (thump(170, 110, .01, .05, .08, 1), .02, -14)) for v in range(3)]
@recipe('metal_step_above')
def _(name): # boots on grating overhead: the bars ring, grit falls
    H = harvest(['R10-56', 'R11-41'], 7, .4, lo=110, clean=1.8)
    return [mix((h, 0, 0), (ring([139 * R(.97, 1.03), 221, 346, 552, 803, 1260, 1980], .4, .6), .001, -8), (thump(125, 68, .014, .08, .13, 1.2), 0, -8), (grit(.5, 26, 2500, 9000, dens=.5), .1, -24)) for h in H]
@recipe('rope_slide')
def _(name): S = 1.6; t = tt(S); return [fade(mix((unit(noise(S, 500, 4200) * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(55 + 40 * np.sin(np.pi * t / S)) / SR)) * np.sin(np.pi * t / S) ** .6), 0, 0), (cl(3, .5), .05, -8), (unit(band(noise(S), 80, 300)) * np.sin(np.pi * t / S), 0, -14)), .05, .3)]
@recipe('water_drip')
def _(name):
    out = [seg('166317', .19, .35, lo=200, am=0)]
    for v in range(5):
        f = R(900, 1900); d = R(.05, .09); s = tt(d); b = np.sin(2 * np.pi * np.cumsum(f * (1 + 6 * s * R(.5, 1.5))) / SR) * decay(d, d * .8, .0015)
        out.append(room(mix((nb(.012, 1500, 8000, .006, .0003), 0, -10), (unit(b), .004, 0), (unit(b) * .4, .03, -9)), .35, -13, .006, 5000))
    return out
@recipe('water_splash')
def _(name): return [mix((seg('249911', t, .8, lo=70), 0, 0), (seg('236293', t2, .5, lo=80), .02, -4), (thump(130, 55, .025, .15, .25, 1.4), 0, -5), (nb(.5, 500, 7000, .35, .02), .01, -9)) for t, t2 in [(1.2, 1.0), (3.4, 5.1), (6.2, 9.0)]]
@recipe('water_wade')
def _(name): return [fade(mix((h, 0, 0), (band(h[::-1], 120, 2200), .0, -10), (unit(noise(.7, 90, 700) * np.sin(np.linspace(0, np.pi, n(.7))) ** 2), .05, -12)), .02, .2) for h in harvest('R10-31', 6, .6, lo=80, clean=1.6, lead=.03, thr=-18)]
@recipe('dog_pant')
def _(name): # breath only: in, out, in, out
    out = []
    for v in range(2):
        L = []; t = 0
        for i in range(9): d = R(.1, .13); w = np.sin(np.linspace(0, np.pi, n(d))) ** .8; L.append((unit(noise(d, 700 if i % 2 else 1200, 3300 if i % 2 else 5200, 9)) * w, t, -4 * (i % 2) + R(-1.5, 0))); t += d + R(.025, .045)
        out.append(eq(mix(*L), (1500, 5, .8), (2900, 3, .6)))
    return out
@recipe('dog_growl')
def _(name): return [mix((seg('270590', .05, 1.0, lo=70, a=.1, b=.3), 0, 0), (fit(seg('270590', .05, 1.0, lo=70, a=.1, b=.3), 1.45), .1, -2))]
@recipe('car_pass')
def _(name): S = 5.0; t = tt(S) - 2.3; w = 1 / (1 + (t / .55) ** 2); x = raw('Distant_traffic_rumble', 20, 20 + S); return [fade(mix((unit(noise(S, 250, 3800) * w), 0, 0), (unit(noise(S, 50, 260) * w ** .7), 0, -1), (unit(np.sin(2 * np.pi * np.cumsum(92 * (1 - .06 * np.tanh(t / .3))) / SR) * w ** .8 * (1 + .4 * slow_noise(S, 30))), 0, -9), (unit(x), 0, -16)), .8, 1.4)]
