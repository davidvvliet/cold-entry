"""Beds: long loops, stereo, slow. Several sources drift against each other so no single recording is recognisable."""
from cuts import *
from r_gun import thump, ring, scrape, tick, clack
from r_foley import cl, sheet
import r_world as W
RECIPES, recipe = reg()
SEC = 14.0; XF = 2.5     # loop length before and crossfade
def bed(k, t=0, sec=None, lo=40, hi=None, slope=12, flat=.5, stereo=True):
    """A stretch of a recording made long enough by overlapping it with itself, and evened out."""
    sec = sec or SEC + XF; x = raw(k, t, None, stereo=True)
    if peak(x[:, 0] - x[:, 1]) < .02 * peak(x): x = x[:, :1].repeat(2, 1)
    x = band(x, lo, hi, slope); need = n(sec)
    if flat:
        e = envelope(x.mean(1), 1.2); g = (np.median(e) / np.maximum(e, np.median(e) * .15)) ** flat; x = x * g[:, None]
    f = min(n(1.2), len(x) // 4); w = np.sin(np.linspace(0, np.pi / 2, f))[:, None]; v = w[::-1]; y = np.array(x)
    while len(y) < need: q = np.array(x); y[-f:] = y[-f:] * v + q[:f] * w; y = np.concatenate([y, q[f:]])
    y = y[:need]
    if stereo and peak(y[:, 0] - y[:, 1]) < .02 * peak(y): y = np.stack([y[:, 0], np.roll(y[:, 0], n(.31 * sec / 5))], 1) * .8 + y * .35   # mono source: two moments of it side by side
    return y / max(rms(y), 1e-9) * .1
def L2(x, pan=0.): return np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1)
def hum(sec, f0, parts, wob=.002):
    t = tt(sec); f0 = round(f0 * SEC) / SEC; return sum(g * np.sin(2 * np.pi * f0 * h * t + 1.3 * h + wob * 30 * np.sin(2 * np.pi * t / SEC * (1 + i % 3))) for i, (h, g) in enumerate(parts))
def fin(*L, lo=30, sec=SEC): y = mix(*L); return [loop(band(y[:n(sec + XF)], lo), XF)]
def sprinkle(L, evs, times):
    """Place one-shots inside the part of the loop that is not crossfaded."""
    return L + [(L2(x, R(-.8, .8)), t, g) for (x, g), t in zip(evs, times)]
T = SEC + XF
def level(x, d): return x / max(rms(x), 1e-9) * lin(d)
def air(sec, lo, hi, slope=6): return np.stack([noise(sec, lo, hi, slope), noise(sec, lo, hi, slope)], 1)
def wet(x, t60, hf=2500, sec=None):
    sec = sec or t60; h = np.stack([noise(sec, 90, hf, 6) * decay(sec, t60, .01) for _ in range(2)], 1); h /= np.sqrt((h ** 2).sum()); return conv(L2(x), h)

@recipe('amb_vent')
def _(name): # you are inside the lungs of the building: moving air, a far fan, tin
    a = level(air(T, 90, 520), -26); b = bed('241701', 2, lo=45, hi=700); f = level(hum(T, 47, [(1, 1), (2, .6), (3, .35), (6, .12)]), -33)
    pipe = level(np.stack([band(white(T), 172, 190, 36) + .7 * band(white(T), 346, 372, 36), band(white(T), 174, 193, 36) + .7 * band(white(T), 340, 366, 36)], 1), -33)
    tin = [(unit(band(sheet(i, .3, .8), 90, 1500)), g) for i, g in enumerate([-34, -38, -36])]
    return fin(*sprinkle([(a, 0, 0), (b, 0, -9), (L2(f), 0, 0), (pipe, 0, 0)], tin, [3.7, 8.2, 11.9]))
@recipe('amb_office')
def _(name): return fin((bed('136251', 0, lo=70, hi=2600), 0, -6), (bed('326986', 0, lo=40, hi=500), 0, -6), (level(air(T, 200, 1800), -35), 0, 0), (L2(level(hum(T, 100, [(1, 1), (2, .5), (3, .3), (5, .1)]), -41)), 0, 0), (bed('Distant_traffic', 24, lo=40, hi=260), 0, -9))
@recipe('amb_rain_window')
def _(name): return fin((bed('427549', 3, lo=90), 0, 0), (bed('398741', 0, lo=70, hi=6000), 0, -3), (bed('R23-33', 0, lo=200, hi=3500), 0, -9), (bed('394934', 2, lo=300), 0, -9))
@recipe('amb_rain_heavy')
def _(name): return fin((bed('R23-35', 3, lo=60), 0, 0), (bed('R10-04', 30, lo=60), 0, -2), (bed('RAINInt_Rain_on_a_flat', 2, lo=50, hi=2500), 0, -5), (level(air(T, 1500, 9000), -34), 0, 0))
@recipe('rain_on_metal')
def _(name): return fin((bed('415236', .3, lo=80), 0, 0), (bed('398737', 1, lo=120), 0, -5), (level(air(T, 700, 5000), -36), 0, 0), (L2(drops(T, 26, 480, 3600)), 0, -17))
def drops(sec, rate, lo, hi):
    """Single drops hitting tin."""
    y = np.zeros(n(sec) + n(.2)); m = int(sec * rate)
    for t, f, g in zip([R(0, sec) for _ in range(m)], [lo * (hi / lo) ** R(0, 1) for _ in range(m)], [R(-26, 0) for _ in range(m)]):
        k = np.sin(2 * np.pi * f * tt(.09)) * decay(.09, R(.02, .06)) * lin(g); y[n(t):n(t) + len(k)] += k
    return y[:n(sec)]
@recipe('amb_wind_snow')
def _(name): return fin((bed('WINDDsgn_Blizzard', 6, lo=70), 0, 0), (bed('407013', 1, lo=60, flat=.3), 0, -4), (bed('R27-28', 20, lo=60), 0, -5), (level(air(T, 2500, 9000) * (1 + .5 * slow_noise(T, .5))[:, None], -39), 0, 0))
@recipe('amb_wind_mountain')
def _(name): return fin((bed('WIND_Cold_Arctic', 14, lo=60, flat=.25), 0, 0), (bed('WIND_Whistling_wind', 8, lo=40, flat=.3), 0, -2), (bed('R22-14', 1, lo=120, flat=.4), 0, -7), (bed('422863', .3, lo=200, flat=.2), 0, -10))
@recipe('amb_castle')
def _(name): # old stone: a draught in the chimneys, and the size of the rooms
    d = bed('422866', .3, lo=140, hi=1500, flat=.2); c = [(unit(fade(band(denoise(raw('R29-31', t, t + .8)), 150, 3000), .05, .3)), g) for t, g in [(3.2, -39), (4.8, -43)]]
    return fin(*sprinkle([(bed('WIND_Steady', 0, lo=40, hi=700, flat=.4), 0, 0), (level(air(T, 45, 240), -27), 0, 0), (d, 0, -13), (level(air(T, 300, 1400), -42), 0, 0)], c, [4.4, 10.3]))
@recipe('amb_banquet')
def _(name):
    fork = [(unit(fade(band(raw(k, t, t + d), 500), .002, .2)), g) for k, t, d, g in [('406717', .43, .6, -27), ('406718', 1.06, .6, -28), ('272478', 4.06, .7, -30), ('406429', .05, .5, -29), ('203172', 8.7, .8, -30), ('406436', 0, .5, -30), ('272478', 11.14, .8, -31)]]
    return fin(*sprinkle([(bed('AMBRest_Banquet', 0, lo=110, hi=5000), 0, 0), (bed('R08-14', 4, lo=110, hi=4500), 0, -3), (bed('R08-45', 0, lo=130, hi=3500), 0, -6), (bed('R08-10', 5, lo=100, hi=1500), 0, -6), (wet(bed('R08-14', 20, lo=200, hi=2500)[:, 0], 1.8), 0, -20)], fork, [1.1, 3.0, 4.9, 6.8, 8.1, 10.4, 12.6]))
@recipe('amb_pen')
def _(name): # a cathedral of wet concrete with a black hull in it
    far = [(wet(x, 3.4, 1800), g) for x, g in [(unit(ev('METLImpt_Metal_hits', 2.91, .8)), -34), (unit(ev('R15-07', 1.9, .6)), -37), (thump(110, 60, .02, .2, .4), -33)]]
    dr = [(wet(W.RECIPES['water_drip'](name)[i % 6], 2.6, 5000), g) for i, g in enumerate([-25, -30, -27, -33, -28, -31, -26, -34])]
    L = [(bed('Factory_interior', 0, lo=35, hi=600), 0, -4), (level(air(T, 40, 180), -26), 0, 0), (bed('419741', 0, lo=150, hi=3000, flat=.2), 0, -9), (level(air(T, 250, 1200), -40), 0, 0), (L2(level(hum(T, 50, [(1, 1), (2, .5), (3, .2)]), -36)), 0, 0)]
    for (x, g), t in zip(far + dr, [2.2, 7.9, 10.6, .4, 1.9, 3.6, 5.1, 6.4, 8.8, 9.9, 12.4]): x = x[:n(T - t)]; L.append((fade(x, 0, .3), t, g))
    return fin(*L)
@recipe('amb_generator')
def _(name): return fin((bed('MACHInd_Generator', 2, lo=35), 0, 0), (bed('367175', 1, lo=40), 0, -4), (bed('R05-39', .5, lo=30, hi=900), 0, -1), (L2(level(hum(T, 50, [(1, 1), (2, .8), (3, .3), (4, .3), (6, .15)]), -27)), 0, 0))
@recipe('amb_server')
def _(name): # tape room, 1984: blowers, transformers, a drive seeking
    w = level(hum(T, 1180, [(1, 1), (2.01, .3)], .0), -52); s = [(unit(band(raw('386208', 3.03, 3.03 + .3), 800, 5000)), -40), (unit(band(raw('386208', 1.39, 1.39 + .3), 800, 5000)), -43)]
    return fin(*sprinkle([(bed('273620', 1, lo=50), 0, 0), (bed('245835', 2, lo=60), 0, -3), (bed('372548', 2, lo=45, hi=900), 0, -4), (L2(w), 0, 0), (level(air(T, 1200, 7000), -35), 0, 0)], s, [5.2, 5.6]))
@recipe('amb_fluorescent')
def _(name): # ballast at 100 Hz, thin and slightly ill
    t = tt(T); b = hum(T, 100, [(1, .8), (2, 1), (3, .45), (4, .6), (6, .4), (8, .3), (12, .18), (17, .1), (24, .06)], .001); f = (noise(T, 2200, 8000) * np.abs(np.sin(2 * np.pi * 50 * t)) ** 8)
    return fin((L2(level(b, -30)), 0, 0), (L2(level(f, -43)), 0, 0), (level(air(T, 300, 1500), -52), 0, 0), (bed('434344', .5, lo=80, hi=1200), 0, -22), lo=80)
@recipe('amb_city')
def _(name): return fin((bed('Busy_vintage_traffic', 20, lo=50, hi=1800), 0, -2), (bed('AMBTraf_Distant_BG', 0, lo=50, hi=2500), 0, 0), (bed('344573', 6, lo=60, hi=3000), 0, -3), (level(air(T, 60, 300), -30), 0, 0))
@recipe('amb_fire')
def _(name): return fin((bed('R09-65', 12, lo=90, flat=.3), 0, 0), (bed('R09-66', 5, lo=60, hi=3500, flat=.3), 0, -3), (bed('Heavy_fire_crackle', 0, lo=100, flat=.3), 0, -6), (bed('FIREBurn_Fire_burning_with_rumble', 4, lo=35, hi=300), 0, -7), (bed('418274', 0, lo=300, flat=.2), 0, -5))
@recipe('amb_crowd_tense')
def _(name): return fin((bed('Courtroom_pre_trial', .5, lo=120, hi=2600, flat=.7), 0, 0), (bed('R16-17', 1, lo=120, hi=1800), 0, -4), (bed('Filtered_auditorium', 5, lo=90, hi=1100), 0, -6), (level(air(T, 60, 350), -33), 0, 0))
@recipe('amb_garage')
def _(name): dr = [(wet(W.RECIPES['water_drip'](name)[i], 1.8, 4000)[:n(2)], g) for i, g in enumerate([-34, -38, -36])]; return fin((bed('415925', 0, lo=40, hi=800), 0, -4), (level(air(T, 50, 260), -27), 0, 0), (L2(level(hum(T, 50, [(1, .8), (2, 1), (4, .4), (6, .2)]), -38)), 0, 0), (bed('319184', 1, lo=40, hi=280), 0, -8), *[(x, t, g) for (x, g), t in zip(dr, [2.8, 7.4, 11.0])])
@recipe('amb_radar_hum')
def _(name): # the dish going round overhead: one slow swell per turn
    t = tt(T); s = .75 + .25 * np.sin(2 * np.pi * t / (SEC / 2)); return fin((L2(level(hum(T, 50, [(1, .7), (2, 1), (3, .3), (4, .5), (8, .25), (16, .06)]), -26) * s), 0, 0), (bed('328616', 1, lo=40, hi=500), 0, -12), (L2(level(band(W.spark(T, 3), 2000, 7000), -50)), 0, 0), (bed('MOTRTurb', 2, lo=300, hi=3000), 0, -15), (level(air(T, 60, 300), -34), 0, 0))
@recipe('police_crowd_far')
def _(name): # the street outside the cordon, heard through walls: engines, voices, one two-tone horn a long way off
    S = 5.2; t = tt(S); q = np.where((t % 1.1) < .55, 440., 585.); horn = unit(band(sat(np.sin(2 * np.pi * np.cumsum(np.convolve(np.pad(q, (100, 100), 'edge'), np.ones(201) / 201, 'valid')) / SR) * 2), 350, 1300) * np.sin(np.pi * t / S) ** 1.5)
    x = wet(horn, 1.6, 1300); return fin((bed('R27-38', 20, lo=150, hi=1100), 0, -3), (bed('Busy_vintage_traffic', 40, lo=45, hi=700), 0, 0), (bed('AMBTraf_Distant_BG', 2, lo=50, hi=1200), 0, -4), (x, 4.0, -36))

# ---- machines you can walk up to (mono, placed in the world)
def mono(*L, sec=6.0, lo=35, xf=1.2):
    y = mix(*[((x.mean(1) if x.ndim == 2 else x), t, g) for x, t, g in L]); return [loop(band(y[:n(sec + xf)], lo), xf)]
def mb(k, t=0, sec=7.2, **a): return bed(k, t, sec, stereo=False, **a)[:, 0]
@recipe('alarm_siren')
def _(name): return mono((mb('ALRMSirn_Hand_Cranked', 15, 13, lo=200, flat=.5), 0, 0), (mb('ALRMSirn_Air_raid', 20, 13, lo=200, flat=.3), 0, -7), sec=11, xf=2)
@recipe('alarm_bell')
def _(name): y = mb('Bell_and_buzzer', 6.0, 5.2, lo=250, flat=.8); b = mb('418705', 1.2, 5.2, lo=250, flat=.8); return [loop(band(y + .9 * b, 200), 1.0)]
@recipe('crane')
def _(name): return mono((mb('Construction_crane_lifts', 8, lo=50), 0, 0), (mb('340633', 1, lo=60), 0, -3), (mb('340708', .5, lo=70), 0, -8))
@recipe('crane_travel')
def _(name): r = [(ring([188, 331, 540, 910], .25, .4), t, -30) for t in (.9, 1.05, 3.4, 3.55)]; return mono((mb('340633', 1, lo=45), 0, 0), (mb('340634', 1.3, lo=40), 0, -3), (level(hum(7.2, 73, [(1, 1), (2, .6), (3, .5), (5, .3)]), -27), 0, 0), *r)
@recipe('chain_hoist')
def _(name): c = [(unit(ev('386172', 0, .3)), .32 * i, -14 + R(-2, 2)) for i in range(20)]; return mono((mb('MACHCnst_Crane', 20, lo=80), 0, -8), *c, (level(hum(7.2, 100, [(1, .6), (2, 1), (3, .4), (6, .3)]), -32), 0, 0), sec=5.12, xf=.96)
@recipe('helicopter')
def _(name): return mono((mb('Helicopter_in_hover', 30, lo=35), 0, 0), (mb('R03-02', 14, lo=40), 0, -4), (mb('184412', .2, lo=30, hi=500), 0, -5))
@recipe('grinder')
def _(name): t = tt(7.2); sc = level(noise(7.2, 1800, 10000) * (.7 + .3 * slow_noise(7.2, 9)), -21); return mono((sc, 0, 0), (level(hum(7.2, 185, [(1, 1), (2, .7), (3, .5), (7, .3), (15, .15)], .02), -26), 0, 0), (level(noise(7.2, 3150, 3500, 36) * (.6 + .4 * slow_noise(7.2, 3)), -25), 0, 0), (mb('340606', .2, lo=600), 0, -5))
@recipe('welder')
def _(name): return mono((level(W.spark(7.2, 26), -23), 0, 0), (level(grit(7.2, 90, 1500, 12000, dens=9, t=.004), -28), 0, 0), (level(sat(hum(7.2, 100, [(1, 1), (2, .6), (3, .5), (4, .3)]) * (1 + .3 * slow_noise(7.2, 20))), -31), 0, 0), (level(noise(7.2, 900, 7000), -36), 0, 0))
@recipe('clockwork_tick')
def _(name): # five ticks a second, escapement left and right
    a = [unit(ev('376195', t, .035)) for t in (.95, 1.25)]; L = [(a[i % 2], .2 * i, 0 if i % 2 else -3) for i in range(20)] + [(ring([3100, 5200, 7900], .03, .06), .2 * i, -15) for i in range(20)] + [(thump(700, 480, .003, .012, .03, 1), .2 * i, -12) for i in range(20)]
    y = mix(*L, length=4.0)[:n(4.0)]; return [np.roll(y, n(.05))]
@recipe('emergency_hum')
def _(name): return mono((level(hum(7.2, 100, [(1, .5), (2, 1), (3, .3), (4, .5), (7, .2), (10, .1)]), -26), 0, 0), (level(noise(7.2, 1500, 5000), -52), 0, 0), lo=80)
@recipe('searchlight_hum')
def _(name): return mono((level(hum(7.2, 100, [(1, 1), (2, .7), (3, .6), (5, .3), (9, .2)]), -26), 0, 0), (level(W.spark(7.2, 12), -42), 0, 0), (mb('269744', .2, lo=150, hi=2500), 0, -18), lo=70)
@recipe('truck_idle')
def _(name): return mono((mb('VEHCnst_Bulldozer', 12, lo=35, hi=3000), 0, 0), (mb('328616', 6, lo=35, hi=400), 0, -5), (level(noise(7.2, 500, 3500) * (1 + .4 * slow_noise(7.2, 13)), -36), 0, 0))
@recipe('snowmobile_idle')
def _(name): # two-stroke single: uneven popping, muffled
    S = 7.2; y = np.zeros(n(S) + n(.1)); t = 0; r = 0
    while t < S:
        f = R(135, 175); k = np.sin(2 * np.pi * f * tt(.04)) * decay(.04, .03, .001) + .45 * nb(.04, 400, 3000, .02); y[n(t):n(t) + len(k)] += k * R(.6, 1); t += (.0395 if R(0, 1) > .12 else .058) * R(.94, 1.06)
    return mono((level(y[:n(S)], -22), 0, 0), (level(noise(S, 700, 5000), -36), 0, 0), (mb('406110', 1, lo=80, hi=2500), 0, -11))
@recipe('cable_car')
def _(name): c = [(thump(150, 95, .01, .06, .12, 1.2), t, -22) for t in (1.1, 1.32, 4.6, 4.82)] + [(unit(fade(band(denoise(raw('172407', 1.77, 2.4)), 300, 3500), .1, .2)), 2.7, -34)]; return mono((mb('R12-51', 5, lo=60, hi=2500), 0, -3), (level(hum(7.2, 63, [(1, 1), (2, .7), (3, .5), (4, .3)], .01), -27), 0, 0), (mb('WIND_Steady', 1, lo=80, hi=900), 0, -6), *c)

# ---- a small waltz, made up for this game, on a worn 78
@recipe('gramophone_waltz')
def _(name):
    bpm = 148; b = 60 / bpm; bars = 16; S = bars * 3 * b
    nt = lambda m: 440 * 2 ** ((m - 69) / 12)
    # D minor, sixteen bars, melody leans on the second beat
    H = [(38, (53, 57, 62)), (38, (53, 57, 62)), (43, (55, 58, 62)), (43, (55, 58, 62)), (45, (55, 57, 61)), (45, (55, 57, 61)), (38, (53, 57, 62)), (45, (55, 57, 61)), (38, (53, 57, 62)), (48, (52, 55, 60)), (41, (53, 57, 60)), (46, (53, 58, 62)), (43, (55, 58, 62)), (45, (55, 57, 61)), (38, (53, 57, 62)), (38, (53, 57, 62))]
    M = [(0, 2, 69), (2, 1, 74), (3, 3, 77), (6, 2, 74), (8, 1, 70), (9, 3, 67), (12, 2, 73), (14, 1, 76), (15, 2, 79), (17, 1, 76), (18, 3, 74), (21, 1, 73), (22, 1, 71), (23, 1, 73), (24, 2, 74), (26, 1, 77), (27, 2, 76), (29, 1, 72), (30, 2, 72), (32, 1, 69), (33, 3, 70), (36, 1, 74), (37, 1, 70), (38, 1, 67), (39, 1, 69), (40, 1, 73), (41, 1, 76), (42, 4.6, 74)]
    y = np.zeros(n(S)); 
    def add(x, t):
        i = np.arange(n(t), n(t) + len(x)) % len(y); np.add.at(y, i, x)
    def violin(f, d):
        t = tt(d + .12); v = 1 + .006 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t / .3); ph = 2 * np.pi * np.cumsum(f * v * (1 - .03 * np.exp(-t / .03))) / SR
        return fade(sum(np.sin(h * ph) / h ** 1.15 * (1.3 if 900 < f * h < 2800 else .8) for h in range(1, 11)), .05, .14)
    def pluck(f, d, g): t = tt(d); return sum(np.sin(2 * np.pi * f * h * t) / h ** 1.5 * np.exp(-t * (3 + 2 * h)) for h in range(1, 7)) * (1 - np.exp(-t / .002)) * g
    for i, (bass, ch) in enumerate(H):
        t0 = i * 3 * b; add(pluck(nt(bass), .9, 1.3), t0 + R(0, .01))
        for k in (1, 2):
            for m in ch: add(pluck(nt(m), .32, .33), t0 + k * b + (.0 if k == 2 else -.018) + R(0, .008))
    for t, d, m in M: add(violin(nt(m), d * b * .93) * .42, t * b + R(0, .012)); add(violin(nt(m - 12) * 1.003, d * b * .9) * .14, t * b + .01)
    # wow of a slightly eccentric record (whole turns only, so the loop closes)
    turns = round(S * 78 / 60); p = np.arange(len(y)) + 11 * np.sin(2 * np.pi * turns * np.arange(len(y)) / len(y)); y = np.interp(p % len(y), np.arange(len(y) + 1), np.append(y, y[0]))
    y3 = np.concatenate([y, y, y]); y3 = band(sat(unit(y3) * 1.4, 1.5), 260, 3300, 18); y3 = eq(y3, (1100, 5, .7), (2300, 4, .5)); y = y3[len(y):2 * len(y)]
    cr = np.zeros(len(y)); per = len(y) / turns
    for k in range(turns):
        for a, g in [(.13, .5), (.41, .3), (.415, .35)]: cr[int((k + a) * per) % len(y)] += g * R(.5, 1.2)
    for _ in range(int(S * 28)): cr[int(R(0, len(y) - 1))] += R(-1, 1) ** 3 * .6
    cr3 = np.concatenate([cr] * 3); cr3 = band(cr3, 900, 7000); ns = loop(noise(S + 1, 700, 6000), 1.0)[:len(y)]
    return [unit(y) + unit(cr3[len(y):2 * len(y)]) * .2 + unit(ns) * .035]
