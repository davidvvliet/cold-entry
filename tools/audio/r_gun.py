"""The pistol, the guards' gun, brass and bullet strikes."""
from cuts import *
RECIPES, recipe = reg()
COLT, COCK, BREECH, CLIP, MISC, LOCK = 'GUNMech_38_colt', 'GUNMech_Cock_and', 'GUNMech_Slide', 'GUNMech_Loading', 'Guns_Misc__R12-26', 'MECHLock'
# heavy, dry metal hits (start time in the recording)
CLACK = [(COLT, 26.20), (COLT, 28.75), (COLT, 30.38), (COLT, 34.21), (COLT, 1.84), (COLT, 20.04), (COLT, 36.30), (COLT, 32.75)]
TICK = [(COLT, 7.90), (COLT, 15.76), (COLT, 9.95), (COLT, 14.05), (COLT, 5.95), (LOCK, 2.46), (LOCK, 7.60), (LOCK, 23.39)]
SHOT = [('X_39P', 1.41), ('X_39P', 6.45), ('X_39P', 10.68)]

def clack(i, sec=.09, t60=.09): k, t = CLACK[i % len(CLACK)]; return unit(shape(ev(k, t, sec), t60, .006))
def tick(i, sec=.05, t60=.05): k, t = TICK[i % len(TICK)]; return unit(shape(ev(k, t, sec), t60, .004))
def shot(i, sec=.35, src=SHOT): k, t = src[i % len(src)]; return unit(ev(k, t, sec, pre=.0008, a=.0003, b=sec * .5))
def thump(f0, f1, tau, t60, sec=.3, drive=1.6): return unit(sat(sweep(sec, f0, f1, tau) * decay(sec, t60, .0009), drive))
def ring(freqs, t60, sec=.16): return unit(modes(sec, freqs, [t60 * R(.7, 1.3) for _ in freqs], [R(.4, 1) for _ in freqs], .012))
def scrape(sec, lo=1800, hi=7000, up=True):
    """Steel sliding on steel: fine-toothed noise that swells into the stop."""
    t = tt(sec) / sec; tooth = .6 + .4 * np.sin(2 * np.pi * np.cumsum(180 + 240 * t) / SR + 2 * slow_noise(sec, 60))
    return unit(noise(sec, lo, hi) * tooth * (t ** 1.4 if up else (1 - t) ** 1.2) * np.minimum(1, (1 - t) * 40))

def suppressed(v, pop=0., body=0., hiss=0., mech=0., bleed=-99., bright=0., slide=True):
    """One suppressed 9 mm subsonic round, heard from behind the gun."""
    S = .52; j = lambda d: R(-d, d)
    fall = noise(.09, 700, 3600, 9) * decay(.09, .07, .0008)      # noise swept down, not a whistle: ring-modulated by the falling jet
    fall = fall * np.cos(2 * np.pi * np.cumsum(300 + 1700 * R(.9, 1.1) * np.exp(-tt(.09) / .012)) / SR)
    L = [ # 1. pressure breaking the wipe: a few milliseconds, no ring
         (nb(.03, 1500, 8500, .011, .00015), 0, -3 + pop + j(.6)),
         (unit(white(.0016) * decay(.0016, .0012, .00005)), 0, -8 + pop),
         # 2. gas let down through the baffles
         (gas(.3, 7200 * R(.93, 1.07), 2300 * R(.92, 1.08), 640, .042 * R(.9, 1.1), .085 * R(.92, 1.08), .13), .0006, 0 + j(.5)),
         (unit(fall), .0004, -4 + j(1)),
         # 3. the push in the chest and the palm
         (thump(172 * R(.95, 1.05), 62 * R(.96, 1.05), .013, .15), .0004, -9.5 + body),
         (thump(330 * R(.95, 1.05), 128, .009, .06, .12, 1.2), .0003, -10 + body),
         (shape(band(shot(v, .22), 70, 1500, 12), .1, .008), 0, -1.5 + body),
         (unit(shape(band(ev('GUNSupr_Pistol_shots_with', [.03, .79][v % 2], .2, pre=.001, a=.0004), 200, 5200), .12, .012)), .0002, -5),
         # 5. the can itself
         (ring([1240, 1985, 2870, 4330, 6120], .055), .0012, -20 + j(1.5)),
         # 6. what is left in the tube sighing out
         (unit(noise(.42, 1700, 6500) * decay(.42, .5, .02)), .01, -27 + hiss)]
    if bleed > -90: L += [(shape(band(shot(v + 1, .3), 300, 7000), .11, .01), .0002, bleed)]
    if slide: # 4. the action: unlock and slam back, then the round going home
        t1, t2 = .0215 * R(.93, 1.07), .066 * R(.95, 1.06)
        L += [(band(clack(v, .07, .055), 700, 11000), t1, -7.5 + mech + j(1)), (tick(v + 3), t1 + .0045, -13 + mech + j(1)),
              (scrape(.03), t1 + .012, -20 + mech),
              (band(clack(v + 3, .11, .085), 420, 12000), t2, -4 + mech + j(1)), (thump(240, 150, .01, .045, .08, 1), t2, -17 + mech), (tick(v + 5), t2 + .009 * R(.8, 1.3), -13 + mech),
              (ring([2240, 3410, 5180, 7350], .075), t2, -23 + mech)]
    y = mix(*L, length=S)
    y = sat(y / 2.6, 1.5)
    y = eq(y, (100, 1.0, 1.4), (420, -1.5, 1.2), (3200, 1.0 + bright, 1.6), (9500, bright, 1.5))
    y = room(y, .13, -25, .003, 3200, sec=.16)
    return fade(y[:n(.37)], .0002, .14)

@recipe('gun_supp')
def _(name): return [suppressed(v) for v in range(8)]
@recipe('gun_supp_pop')
def _(name): # the first round burns the air left in the can
    return [mix((suppressed(v + 3, pop=2.5, bright=1.8, hiss=2, bleed=-13), 0, 0), (nb(.09, 700, 4200, .05, .0012), .0022, -9), (thump(205, 75, .012, .09), .002, -15)) for v in range(4)]
@recipe('gun_supp_locked')
def _(name): # nothing moves: thup, and the gas breathing out of the muzzle
    out = []
    for v in range(6):
        y = mix((unit(shape(band(shot(v, .22), 60, 900, 12), .08, .006)), 0, 0), (thump(152 * R(.96, 1.05), 62, .013, .12), .0004, -8), (thump(290, 130, .009, .045, .1, 1), .0003, -9),
                (nb(.03, 900, 4200, .013, .0004), 0, -6), (gas(.3, 5200, 1700, 520, .05, .1, .12, .002), .0006, -4),
                (unit(noise(.62, 1300, 5200, 9) * decay(.62, .62, .012) * (1 + .18 * slow_noise(.62, 35))), .006, -17 + R(-1, 1)), length=.68)
        out.append(fade(room(sat(y / 1.8, 1.2), .1, -27, .003, 2400, sec=.12)[:n(.68)], .0003, .2))
    return out
@recipe('gun_supp_worn')
def _(name): # burnt-out baffles: more crack, more flash, a loose rattle
    out = []
    for v in range(6):
        y = suppressed(v, pop=3.5, body=.5, hiss=3, mech=-1, bleed=-3.5, bright=2.2)
        rat = mix(*[(tick(v + k, .03, .025), .012 + .019 * k * R(.8, 1.2), -20 - 2.5 * k) for k in range(4)])
        out.append(mix((y, 0, 0), (rat, 0, 0), (nb(.2, 500, 5200, .13, .001), .001, -12)))
    return out

@recipe('gun_loud')
def _(name):
    out = []
    for v in range(5):
        near = shot(v, .5); alt = shot(v, .3, [('F_47P', .33), ('F_47P', 4.41)])
        y = mix((near, 0, 0), (band(alt, 90, 9000), 0, -4), (thump(210 * R(.95, 1.05), 56, .015, .15, .4, 2), .0003, -12), (nb(.05, 900, 9000, .03, .0001), 0, -1), (nb(.42, 110, 2400, .34, .001, 9), .001, -3),
                (unit(shape(band(near, 90, 700, 12), .3, .03)), .001, -7), (band(clack(v), 900, 11000), .03, -16), (band(clack(v + 2), 700, 11000), .072, -14))
        out.append(fade(limit(sat(y / 1.3, 2.4), -1.5, .05), .0002, .25))
    return out
@recipe('gun_tail_in')
def _(name): # the building answering
    out = []
    for v in range(3):
        s = band(shot(v, .4, [('X_31P', 1.08), ('X_31P', 5.25)]), 50, 3200); h = band(np.random.default_rng(v + 9).standard_normal(n(1.7)), 60, 1900, 9) * decay(1.7, 1.25, .012)
        e = np.zeros(n(.12)); rs = np.random.default_rng(v + 40)
        for t in rs.uniform(.012, .11, 14): e[n(t)] += rs.uniform(-1, 1) * np.exp(-t * 9)
        out.append(fade(mix((unit(conv(s, h)), .008, 0), (unit(conv(s, e)), 0, -5), (unit(noise(1.4, 35, 95) * decay(1.4, .9, .02)), .01, -5)), .004, .6))
    return out
@recipe('gun_tail_out')
def _(name): # rolling away over open ground: recorded tail plus slaps off distant faces
    out = []
    for v, (k, t) in enumerate([('X_31P', 1.08), ('X_31P', 5.25), ('G_20P', 2.26)]):
        x = raw(k, t + .05, t + 2.4); x = band(fade(x, .03, .9), 60, 4200); s = band(shot(v, .25), 70, 1500)
        L = [(unit(x * (1 + np.arange(len(x)) / SR * 3)), 0, 0)]; tm = .16
        for i in range(6): L.append((unit(conv(band(s, None, 1600 / (1 + i * .4)), noise(.18, 80, 1600) * decay(.18, .3, .02))), tm, -5 - 3.2 * i)); tm += R(.13, .3)
        L.append((unit(noise(2.2, 32, 110) * decay(2.2, 1.6, .05)), .02, -6)); out.append(fade(mix(*L, length=2.6)[:n(2.6)], .02, 1.1))
    return out
SMG = [('G_31P', .31), ('G_31P', 3.50), ('G_31P', 6.74)]
@recipe('enemy_gun')
def _(name):
    out = []
    for v in range(6):
        near = resample(shot(v, .45, SMG), R(.97, 1.03))
        y = mix((near, 0, 0), (thump(190 * R(.95, 1.05), 58, .014, .16, .3, 1.8), .0003, -12), (nb(.04, 1100, 8000, .022, .0001), 0, -4), (nb(.22, 200, 2400, .16, .001), .001, -8), (unit(shape(band(near, 90, 700, 12), .2, .02)), .001, -7),
                (band(clack(v + 1), 500, 9000), .038 + R(-.003, .003), -11), (tick(v), .046, -16))
        out.append(fade(limit(sat(y / 1.3, 2.0), -1.5, .05), .0002, .22))
    return out
@recipe('enemy_gun_far')
def _(name):
    out = []
    for v, t in enumerate([.34, 2.26, 5.27, .34]):
        s = band(shot(v, .4, [('G_20P', t)]), 90, 2200 - 200 * (v % 2)); h = noise(.9, 90, 1300, 9) * decay(.9, 1.0, .03); L = [(s, 0, 0), (unit(conv(s, h)), .02, -8)]
        for k in range(3): L.append((band(s, 120, 900), .14 + .11 * k + R(-.03, .03), -10 - 4 * k))
        out.append(fade(mix(*L, length=1.3)[:n(1.3)], .001, .6))
    return out

# --- the guards' weapons. Real recordings first; what stands in for what is written down in docs/SOUNDS.md
AK, AR, MP5, SWK, B380, PPQ = [('C_28P', t) for t in (.61, 3.26, 6.03, 9.17)], [('D_32P', t) for t in (.70, 5.66)], [('201667', t) for t in (.134, .210, .286, .746, .822)], SMG, [('F_47P', t) for t in (.33, 4.41)], SHOT
def weapon(v, src, rate=1., body=0., crack=0., blast=0., tail=0., th=(200, 57, .014, .16), bolt=(), drive=2., low=None, sec=.45, len_=None):
    """near recording + chest + muzzle blast + short air tail + the action.  bolt: (start s, gain dB, kind, high-pass)"""
    near = resample(shot(v, sec, src), rate * R(.98, 1.02)); L = [(near, 0, 0), (thump(th[0] * R(.95, 1.05), *th[1:], .34, 1.8), .0003, -12 + body), (nb(.04, 1100, 9000, .02, .0001), 0, -5 + crack), (nb(.26, 160, 2300, .18, .001), .001, -8 + blast), (unit(shape(band(near, 90, 700, 12), .22, .02)), .001, -7 + body)]
    if low: L.append((unit(band(shot(v, .4, low), 70, 2600, 12)), 0, -3 + body))
    if tail: L.append((unit(noise(.42, 130, 1500, 9) * decay(.42, .4, .01)), .006, tail))
    for i, (t, g, kind, hp) in enumerate(bolt): L.append((band((clack if kind == 'c' else tick)(v + i), hp, 11000), max(0, t + R(-.002, .002)), g))
    y = limit(sat(mix(*L) / 1.3, drive), -1.5, .05); return fade(y[:n(len_ or sec)], .0002, .2)
def distant(v, src, top, slaps=3, body=0.):
    """The same weapon across the site: the crack is gone, the thud and the echoes are left."""
    s = band(shot(v, .4, src), 85, top); h = noise(.9, 90, top * .6, 9) * decay(.9, 1.0, .03); L = [(s, 0, 0), (unit(conv(s, h)), .02, -8), (unit(band(s, 60, 260)), .002, -6 + body)]
    for k in range(slaps): L.append((band(s, 120, 900), .14 + .11 * k + R(-.03, .03), -10 - 4 * k))
    return fade(mix(*L, length=1.2)[:n(1.2)], .001, .55)
@recipe('enemy_mp5')
def _(name): # recorded MP5 for the attack and the roller-locked action, live 9 mm for the weight blanks do not have
    return [mix((weapon(v, PPQ, 1.03, -1, 1, -2, bolt=[(.026, -14, 't', 1500), (.055, -13, 'c', 900)]), 0, -1), (fade(band(shot(v, .068, MP5), 500, 12000), .0002, .03), 0, -3)) for v in range(5)]
@recipe('enemy_akms')
def _(name): # recorded 7.62x39 Kalashnikov: long, heavy, a slab of air, and a loose carrier
    return [weapon(v, AK, [1, 1, .985, 1.01][v], 3, -1, 2, tail=-9, th=(165, 44, .018, .24), bolt=[(.031, -13, 'c', 350), (.074, -11, 'c', 450), (.081, -17, 't', 900)], drive=2.4, sec=.55) for v in range(4)]
@recipe('enemy_aks74u')
def _(name): # 5.56 carbine for the small fast bullet, tuned up; short barrel = more blast and flash, less body
    return [weapon(v, AR, [1.08, 1.1, 1.07, 1.11][v], -3, 7.5, 5, tail=-12, th=(235, 72, .011, .11), bolt=[(.027, -15, 'c', 700), (.066, -12, 'c', 700), (.071, -18, 't', 1500)], drive=2.8, sec=.42) for v in range(4)]
@recipe('enemy_skorpion')
def _(name): # .380 for .32: a small pop, and a bolt lighter than the bullet's noise
    return [weapon(v, B380, [1.16, 1.18, 1.14, 1.2][v], -5, 0, -4, th=(270, 95, .009, .07), bolt=[(.018, -11, 't', 1800), (.024, -18, 't', 2500), (.046, -10, 't', 1400)], drive=1.6, sec=.28) for v in range(4)]
@recipe('enemy_uzi')
def _(name): # Swedish K for the Uzi: 9 mm, open bolt. The bolt lands just before the shot, and it is most of the gun
    return [weapon(v, SWK, [.95, .94, .965, .955][v], 1.5, -2, 0, th=(180, 52, .016, .18), bolt=[(0, -9, 'c', 260), (.05, -10, 'c', 300), (.058, -16, 't', 800)], drive=1.9) for v in range(4)]
@recipe('enemy_p1')
def _(name): # a 9 mm Walther, for a 9 mm Walther
    return [weapon(v, PPQ, [.99, 1.01, .98, 1.0][v], 0, 1.5, 0, tail=-13, bolt=[(.029, -15, 'c', 900), (.068, -13, 'c', 700)], drive=2.1, low=B380) for v in range(4)]
FAR = dict(mp5=([('X_31P', 1.08), ('X_31P', 5.25)], 1900, 0), akms=([('C_31P', .33), ('C_31P', 4.41)], 1700, 3), aks74u=(AR, 2600, -2), skorpion=([('F_41P', .43), ('F_41P', 4.81)], 2100, -4), uzi=([('G_20P', t) for t in (.34, 2.26, 5.27)], 1600, 1), p1=([('X_31P', 1.08), ('X_31P', 5.25)], 2200, 0))
@recipe(*[f'enemy_{k}_far' for k in FAR])
def _(name):
    src, top, body = FAR[name.split('_')[1]]; return [distant(v, src, top * R(.92, 1.08), 3, body) for v in range(3)]

# --- handling
@recipe('gun_dry')
def _(name): return [fade(mix((tick(v), 0, 0), (band(clack(v + 4, .06, .035), 900, 9000), .0025, -5), (thump(420, 210, .004, .025, .05, 1), .002, -11), (ring([2900, 4700], .04, .08), .003, -20), length=.12), .0002, .05) for v in range(4)]
@recipe('gun_slide_back')
def _(name):
    return [mix((tick(v), 0, -13), (scrape(.085 * R(.9, 1.15), 1500, 6500), .012, -13), (raw(COCK, [.23, 1.54, 3.30][v % 3], [.23, 1.54, 3.30][v % 3] + .16) * 2.2 * np.linspace(0, 1, n(.16)), .0, -3),
                (band(clack(v + 1, .12, .1), 350, 11000), .1, 0), (thump(260, 140, .01, .05, .09, 1), .1, -17), (tick(v + 2), .109, -9), (ring([1830, 2950, 4480], .09), .1, -23)) for v in range(4)]
@recipe('gun_slide_fwd')
def _(name):
    return [mix((tick(v + 1), 0, -11), (scrape(.036, 1800, 8000), .004, -11), (band(clack(v, .15, .12), 260, 12000), .034, 0), (thump(215, 120, .012, .06, .12, 1.3), .034, -14), (tick(v + 4), .041, -8),
                (ring([1650, 2720, 4120, 6700], .12, .2), .034, -21), (room(clack(v + 5, .1, .08), .1, -14), .05, -16)) for v in range(5)]
@recipe('gun_slide_lock')
def _(name): return [mix((tick(v), 0, 0), (tick(v + 3, .03, .02), .021 * R(.8, 1.3), -7), (thump(520, 260, .004, .02, .04, 1), 0, -14)) for v in range(4)]
@recipe('gun_mag_out')
def _(name): return [mix((tick(v + 2), 0, -4), (tick(v + 6, .03, .02), .012, -9), (scrape(.13 * R(.9, 1.2), 900, 5200, False), .02, -13), (ev(CLIP, [1.92, .98, 5.67][v % 3], .2) * 5, .028, -10), (thump(330, 190, .006, .03, .06, 1), .02, -12)) for v in range(4)]
@recipe('gun_mag_in')
def _(name):
    return [mix((ev(CLIP, [1.32, 4.51, 1.32, 4.51][v], .11) * 3, 0, -10), (scrape(.07, 800, 4800), .01, -14), (band(clack(v + 2, .1, .07), 240, 9000), .088 + R(-.008, .01), 0),
                (thump(205, 115, .01, .055, .1, 1.3), .088, -11), (tick(v), .1, -8), (thump(120, 80, .01, .05, .1, 1), .09, -17)) for v in range(4)]
@recipe('gun_mag_drop')
def _(name):
    f = [780, 1420, 2350, 3700, 5300]; out = []
    for v in range(4):
        L = []; t = 0; g = 0
        for b in range(4):
            L += [(ring([x * R(.96, 1.04) for x in f], .07), t, g - 6), (band(clack(v + b, .08, .05), 400, 9000), t, g - 3), (thump(300, 170, .006, .035, .06, 1), t, g - 6)]
            t += R(.05, .12) * (1 - b * .15); g -= R(4, 8)
        out.append(mix(*L))
    return out
@recipe('gun_presscheck')
def _(name): return [mix((scrape(.09, 2200, 7000), 0, -6), (tick(v), .085, -2), (tick(v + 4, .03, .02), .2, -8), (scrape(.06, 2200, 8000, False), .21, -11), (band(clack(v, .08, .05), 600, 10000), .285 + R(-.01, .01), 0)) for v in range(3)]
@recipe('gun_jam')
def _(name): # the slide stops short on the case: a dull half-stroke, a scrape, no clack home
    return [mix((band(clack(v, .07, .035), 300, 2600), 0, 0), (thump(240, 130, .008, .05, .1, 1.3), 0, -12), (scrape(.05, 700, 3600), .012, -7), (band(clack(v + 3, .06, .025), 300, 1900), .062 + R(-.006, .008), -2),
                (ring([1130, 1710], .025, .06), .062, -12), (scrape(.07, 900, 3000, False), .07, -12), (band(tick(v), 400, 3000), .128, -9)) for v in range(4)]
@recipe('gun_raise', 'gun_lower')
def _(name):
    out = []; up = name == 'gun_raise'
    for v in range(4):
        t = [3.0, 4.8, 11.6, 16.2][v] + (0 if up else 1.1); x = band(denoise(raw('R18-13', t, t + .34)), 200, 5200); w = np.sin(np.linspace(0, np.pi, len(x))) ** 1.5
        out.append(mix((unit(x * w), 0, 0), (tick(v + (2 if up else 5), .03, .02), .2 if up else .1, -13), (tick(v + 1, .02, .014), .24 if up else .15, -18)))
    return out

# --- brass
BRASS = [('337233', 0, 1.2), ('337233', 1.37, .9), ('337233', 3.24, .8), ('337233', 7.51, .95), ('337233', 9.48, .8), ('337233', 14.22, .75), ('337233', 11.27, .95), ('337235', .01, 1.0)]
def brass(v):
    k, t, d = BRASS[v % len(BRASS)]; x = denoise(raw(k, t, t + d), amount=1.3); return unit(trim(fade(x, .001, .15), -30, .001, -50))
def on_hits(x, f, fall=0.):
    """Add f(i) at every bounce, as loud as the bounce."""
    o = onsets(x, thr=-34, gap=.03, pre=.0005)[:7]; pk = max([q for _, q in o] + [1e-6])
    return mix((x, 0, 0), *[(f(i), t, db(q / pk) + fall) for i, (t, q) in enumerate(o)])
CASE = [3950, 6120, 8870, 11900]
def syn_brass(v, hits, t60=.12):
    """Bounces of an empty 9 mm case: gaps shorten as it settles."""
    L = []; t = 0.; g = 0.; gap = R(.11, .19); f = [x * R(.97, 1.03) for x in CASE]
    for b in range(hits):
        L += [(ring([x * R(.985, 1.015) for x in f], t60, .16), t, g - 4), (nb(.008, 2500, 12000, .004, .0001), t, g - 5)]; t += gap; gap *= R(.55, .8); g -= R(2.5, 6)
    return unit(mix(*L))
@recipe('casing_concrete')
def _(name): return [band(brass(v), 500) for v in range(8)]
@recipe('casing_stone')
def _(name): return [mix((on_hits(band(brass(v + 3), 400, 13000), lambda i: thump(620, 420, .003, .012, .03, 1), -13), 0, 0), (syn_brass(v, 4), 0, -11)) for v in range(6)]
@recipe('casing_tile')
def _(name): return [mix((on_hits(band(brass(v + 1), 600), lambda i: ring([2650, 4180, 5900], .035, .06), -9), 0, 0), (syn_brass(v, 5, .17), .0, -7)) for v in range(6)]
@recipe('casing_wood')
def _(name): return [on_hits(band(brass(v), 700, 9000), lambda i: ring([240 * R(.9, 1.1), 415, 690, 1080], .035, .09), 1) for v in range(6)]
@recipe('casing_metal')
def _(name): return [on_hits(band(brass(v + 2), 500), lambda i: ring([612 * R(.97, 1.03), 987, 1530, 2210, 3140], .3, .4), -5) for v in range(6)]
@recipe('casing_carpet')
def _(name): return [mix((nb(.05, 120, 900, .03, .001), 0, 0), (band(syn_brass(v, 2, .03), 1500, 6000), .001, -13), (nb(.03, 150, 1200, .02, .001), R(.07, .12), -10)) for v in range(4)]
@recipe('casing_snow')
def _(name): return [mix((nb(.09, 500, 5000, .05, .003), 0, 0), (nb(.05, 90, 400, .03, .002), 0, -5), (band(syn_brass(v, 1, .03), 2500, 7000), 0, -22), (grit(.12, 160, 2500, 7000), .02, -14)) for v in range(4)]

# --- strikes
RICO = [('BLLTRico', t) for t in (.19, 1.78, 3.62, 5.20, 7.27, 8.20, 9.67, 11.51)]
def crack(t60=.014): return nb(.04, 900, 11000, t60, .0001)
@recipe('bullet_concrete')
def _(name):
    out = []
    for v in range(7):
        L = [(crack(), 0, 0), (thump(260 * R(.9, 1.1), 95, .009, .06, .1, 1.8), 0, -2), (unit(shape(ev('381155', [.3, 4.9, 5.3][v % 3], .3), .16)), .001, -7), (nb(.16, 350, 3200, .09, .002), .002, -10), (grit(.7, 110, 1600, 9000), .04, -13), (gas(.25, 6000, 2200, 600, .09, .15, .1, .006), .006, -18)]
        if v % 3 == 1: k, t = RICO[v]; L.append((unit(band(ev(k, t + .05, .75, a=.03), 700, 7000)), .02, -9))
        out.append(mix(*L))
    return out
@recipe('bullet_metal')
def _(name):
    out = []
    for v in range(7):
        t = [1.62, 2.84, 5.36, 8.46, 12.91, 17.06, 21.80][v]; k, r = RICO[(v * 3) % 8]
        L = [(unit(shape(ev('hitting_metal_targets', t, .8), .6, .02)), 0, -1), (crack(.01), 0, -2), (thump(300, 130, .007, .05, .1, 1.6), 0, -4), (ring([540 * R(.9, 1.15), 890, 1370, 2160, 3420], .35, .6), 0, -13), (grit(.3, 60, 3000, 11000), .02, -20)]
        if v % 2: L.append((unit(band(ev(k, r + .04, .9, a=.02), 800, 8000)), .015, -9))
        out.append(mix(*L))
    return out
@recipe('bullet_wood')
def _(name): return [mix((unit(shape(ev('386223', [0, .4][v % 2], .35), .16)), 0, -1), (crack(.009), 0, -4), (thump(230 * R(.9, 1.12), 105, .01, .07, .12, 1.7), 0, -1), (ring([310 * R(.9, 1.1), 520, 860, 1390], .05, .12), 0, -7), (grit(.35, 90, 900, 5000), .02, -15)) for v in range(6)]
@recipe('bullet_glass')
def _(name): return [mix((crack(.012), 0, 0), (thump(300, 160, .006, .03, .06, 1.2), 0, -8), (unit(shape(ev(str(203372 + [0, 1, 2, 5][v % 4]), 0, .7), .8, .05)), .002, -2), (unit(shape(ev('GLASBrk', [.4, 1.7, 3.3, 6.4, 9.0, 11.3][v], .9), 1.2)), .004, -6), (grit(.8, 60, 5000, 13000, t=.012), .1, -16)) for v in range(6)]
@recipe('bullet_snow')
def _(name): return [mix((thump(190 * R(.9, 1.1), 80, .01, .06, .1, 1.4), 0, -2), (nb(.2, 400, 4200, .1, .001), 0, 0), (unit(band(ev('SNOWImpt', [1.3, 5.0, 6.7, 7.7][v % 4], .3), 200, 6000)), .003, -6), (grit(.4, 120, 2000, 7000), .05, -17)) for v in range(5)]
@recipe('bullet_fabric')
def _(name): return [mix((thump(210 * R(.9, 1.1), 90, .009, .06, .1, 1.4), 0, 0), (unit(shape(ev('R15-20', [3.0, 4.9, 5.7, 6.8, 8.7][v], .2), .12)), 0, -2), (nb(.06, 600, 5000, .03, .0003), 0, -6)) for v in range(5)]
@recipe('bullet_flesh')
def _(name): # a dull slap and the weight behind it; nothing cartoonish
    return [mix((thump(175 * R(.92, 1.1), 72, .012, .09, .14, 1.6), 0, 0), (unit(shape(ev('R15-14', [.1, .9, 1.5, 2.2, 2.8, 3.0][v], .2), .11)), 0, -3), (nb(.05, 500, 3200, .022, .0003), 0, -4), (unit(shape(band(ev('FGHTImpt_Fist', 0, .18), 700, 6000), .06)), .001, -9),
                (nb(.09, 250, 1500, .05, .006), .012, -11)) for v in range(6)]
@recipe('bullet_whizz')
def _(name):
    out = []
    for v in range(6):
        S = .34; t = tt(S); c = .055 * R(.8, 1.3); w = 1 / (1 + ((t - c) / .016) ** 2); f = R(1500, 2300) * (1 - .42 * np.tanh((t - c) / .02))
        ph = 2 * np.pi * np.cumsum(f + 60 * slow_noise(S, 200)) / SR
        z = noise(S, 900, 5200) * w * .9 + np.sin(ph) * w * .35 + .16 * np.sin(2.7 * ph) * w * w
        out.append(fade(mix((unit(z), 0, 0), (crack(.006), c, -5), (nb(.12, 200, 1300, .1, .01), c, -13)), .004, .1))
    return out

# --- the player's own shotgun, the Ferrant 12: a big slow charge behind a fat silencer, and cartridges by hand
@recipe('gun_ferrant')
def _(name): # no crack: a push of air with a floor under it, gas sighing out of a large can, then a heavy bolt
    out = []
    for v in range(6):
        t1, t2 = .034 * R(.95, 1.06), .112 * R(.96, 1.05)
        y = mix((unit(shape(band(shot(v, .34), 45, 1050, 12), .17, .008)), 0, 0), (thump(128 * R(.95, 1.05), 41, .024, .27, .42, 1.9), .0004, -3), (thump(250, 96, .012, .08, .16, 1.3), .0003, -9),
                (nb(.05, 700, 3600, .022, .0004), 0, -8), (gas(.5, 4300 * R(.94, 1.06), 1350, 420, .07, .15, .2, .002), .0008, -4.5), (unit(noise(.7, 900, 3800, 9) * decay(.7, .6, .015)), .012, -22),
                (ring([690, 1130, 1870, 2640], .09), .0015, -24), (band(clack(v, .09, .075), 380, 8000), t1, -11), (scrape(.05, 1200, 5200), t1 + .012, -23), (band(clack(v + 3, .13, .11), 260, 9000), t2, -8), (thump(170, 92, .012, .06, .1, 1.1), t2, -14), (tick(v + 4), t2 + .013, -17), length=.85)
        out.append(fade(room(sat(y / 2.2, 1.4), .14, -25, .004, 2400, sec=.18)[:n(.8)], .0003, .3))
    return out
def hull(i, g=1.): return unit(mix((nb(.03, 500, 2600, .012, .0006), 0, 0), (thump(410 * R(.9, 1.1), 240, .006, .02, .05, 1), 0, -6 + g)))   # plastic against steel: dull
def brass(i): return ring([2650 * R(.96, 1.04), 4180, 6900], .035, .07)
@recipe('ferrant_take')
def _(name): # two fingers in a pocket of loose cartridges
    return [fade(mix((unit(noise(.24, 400, 3800, 9) * np.interp(tt(.24), [0, .06, .15, .24], [0, 1, .5, 0]) * (1 + .5 * slow_noise(.24, 40))), 0, -5), (hull(v), .05 * R(.8, 1.3), -6), (hull(v + 1), .11 * R(.9, 1.2), -10), (brass(v), .07, -21), length=.3), .002, .08) for v in range(4)]
@recipe('ferrant_nose')
def _(name): # it finds the gate
    return [fade(mix((hull(v), 0, -2), (band(tick(v + 2), 900, 7000), .004, -8), length=.12), .0005, .04) for v in range(4)]
@recipe('ferrant_shell')
def _(name): # along the lifter, the spring giving way, and the catch behind the rim
    out = []
    for v in range(6):
        t = .125 * R(.94, 1.07); s = tt(.13); coil = unit(noise(.13, 1300, 4800, 9) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(95 + 420 * s) / SR)) * (s / .13) ** .7 * np.minimum(1, (.13 - s) * 70))
        out.append(fade(mix((coil, 0, -11), (scrape(.12, 900, 4200), 0, -13), (band(tick(v, .06, .05), 700, 9000), t, 0), (band(clack(v + 5, .08, .06), 500, 6500), t + .002, -5), (brass(v), t, -15), (hull(v), t - .006, -8), length=.32), .001, .1))
    return out
@recipe('ferrant_gate')
def _(name): # the lifter springs shut
    return [fade(mix((band(tick(v + 1, .06, .05), 600, 7500), 0, 0), (ring([1480, 2310, 3890], .04), .001, -14), (band(tick(v + 6, .03, .03), 1500, 9000), .016, -12), length=.16), .0005, .05) for v in range(4)]
@recipe('ferrant_drop')
def _(name): # one laid into the open port by hand
    return [fade(mix((hull(v), 0, 0), (brass(v), .002, -9), (hull(v + 2), .045 * R(.9, 1.2), -9), (band(tick(v + 4), 800, 7000), .047, -13), length=.2), .0005, .06) for v in range(4)]
@recipe('ferrant_grab')
def _(name): # the bolt drawn against its spring
    return [fade(mix((band(tick(v + 2), 700, 8000), 0, -7), (scrape(.11, 1000, 5200), .006, -9), (band(clack(v + 1, .1, .08), 350, 8000), .115, -2), length=.3), .001, .09) for v in range(4)]
@recipe('ferrant_close')
def _(name): # let go: a heavy bolt running home and locking
    return [fade(room(mix((scrape(.05, 1100, 5600), 0, -14), (band(clack(v + 2, .13, .12), 240, 9500), .05, 0), (thump(185, 95, .011, .06, .12, 1.3), .05, -8), (band(tick(v + 3), 900, 9000), .062, -9), (ring([1020, 1690, 2950, 4400], .08), .051, -19), length=.36), .12, -26, .003, 3000, sec=.14)[:n(.36)], .001, .12) for v in range(4)]
@recipe('ferrant_sling')
def _(name): # it comes round from his back: webbing on cloth, a swivel, and the weight arriving in the hands
    out = []
    for v in range(4):
        c = unit(noise(.75, 260, 3000, 9) * np.interp(tt(.75), [0, .12, .3, .5, .75], [0, .8, .35, 1, 0]) * (1 + .6 * slow_noise(.75, 22))); L = [(c, 0, 0)]
        for t in (.09, .16, .47): L.append((ring([1890 * R(.95, 1.05), 3020, 5230], .05), t * R(.9, 1.1), -17))
        out.append(fade(mix(*L, (thump(150, 80, .014, .07, .14, 1), .52, -7), (band(clack(v + 4), 250, 4000), .525, -13), length=.85), .01, .2))
    return out
@recipe('ferrant_wipe')
def _(name): # a gloved thumb along the collar
    return [fade(unit(noise(.42, 700, 4300, 9) * np.interp(tt(.42), [0, .1, .3, .42], [0, 1, .7, 0]) * (.6 + .4 * np.sin(2 * np.pi * 46 * tt(.42)))), .02, .1) for v in range(2)]
