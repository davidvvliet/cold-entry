"""The score, synthesised. D minor with a flattened second. Three beds, two alarms, one tune for the menu, and almost nothing else."""
from cuts import *
from r_gun import thump
RECIPES, recipe = reg()
nt = lambda m: 440 * 2 ** ((m - 69) / 12)
def hall(x, t60=3.2, hf=3600, wet=-6, pre=.02):
    r = np.random.default_rng(5); S = t60 * 1.05; t = tt(S); h = np.stack([band(r.standard_normal(n(S)), 110, hf, 6) * 10 ** (-3 * t / t60) * (1 - np.exp(-t / .02)) + .6 * band(r.standard_normal(n(S)), 110, 900, 6) * 10 ** (-3 * t / (t60 * 1.2)) for _ in range(2)], 1)
    h /= np.sqrt((h ** 2).sum(0)); x2 = x if x.ndim == 2 else np.stack([x, x], 1); return mix((x2, 0, 0), (conv(x2, h), pre, wet))
def wrap(y, L):
    """Fold everything after the loop point back onto the start: the tails of the last bar ring over the first."""
    m = n(L); out = np.zeros((m,) + y.shape[1:])
    for i in range(0, len(y), m): s = y[i:i + m]; out[:len(s)] += s
    return out
def strings(m, sec, bright=1400, players=5, a=1.2, r=1.5, trem=0., vib=.0035, bow=.04):
    """A small section: every player has his own tuning, vibrato and bow."""
    S = sec + r; t = tt(S); out = np.zeros((len(t), 2)); f = nt(m); H = int(min(28, 7000 / f))
    for p in range(players):
        ph = 2 * np.pi * np.cumsum(f * (1 + R(-.0035, .0035)) * (1 + vib * np.sin(2 * np.pi * R(4.4, 5.8) * t + R(0, 6)) + .0012 * slow_noise(S, 3))) / SR + R(0, 6)
        s = sum(np.sin(h * ph + .7 * h) / h * (1 / np.sqrt(1 + (h * f / bright) ** 4)) * (1 + .5 * np.exp(-((h * f - 480) / 160) ** 2)) for h in range(1, H + 1))
        s += bow * noise(S, f * 2, min(9000, f * 9)) * (.6 + .4 * np.abs(slow_noise(S, 9)))
        if trem: s *= .55 + .45 * np.abs(np.sin(np.pi * trem * R(.94, 1.06) * t + R(0, 3)))
        s *= 1 + .16 * slow_noise(S, .9); pan = (p / max(1, players - 1) * 2 - 1) * .7; out += np.stack([s * np.cos((pan + 1) * np.pi / 4), s * np.sin((pan + 1) * np.pi / 4)], 1)
    e = np.minimum(1, t / a) ** 1.5 * np.clip((S - t) / r, 0, 1) ** 1.4; return out * e[:, None] / players
def piano(m, sec=5., vel=.6, felt=1100):
    """Felt piano: soft hammer, slightly stretched partials, two strings beating."""
    t = tt(sec); f = nt(m); B = .00035; y = np.zeros(len(t))
    for h in range(1, int(min(16, 5000 / f)) + 1):
        fh = f * h * np.sqrt(1 + B * h * h); g = np.exp(-(fh / (felt * (1 + vel))) ** 1.1) / h ** .35
        for dt in (-.0004, .0005): y += g * np.sin(2 * np.pi * fh * (1 + dt) * t + R(0, .4)) * (.75 * np.exp(-t * (1.6 + .9 * h)) + .25 * np.exp(-t * (.35 + .25 * h)))
    y += .1 * noise(sec, 90, 700) * np.exp(-t / .02); return fade(y * (1 - np.exp(-t / .004)) * vel, 0, .4)
def st(x, pan=0.): return np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1)

@recipe('music_bed_low')
def _(name): # the room holding its breath
    S = 25.0; t = tt(S); sub = np.sin(2 * np.pi * 36.71 * t) * (.8 + .2 * slow_noise(S, .15)) + .6 * np.sin(2 * np.pi * 36.95 * t) + .35 * np.sin(2 * np.pi * 73.42 * t + slow_noise(S, .2)) + .22 * np.sin(2 * np.pi * 110.1 * t) * (.5 + .5 * slow_noise(S, .2))
    air = np.stack([noise(S, 120, 460, 9) * (1 + .5 * slow_noise(S, .25)) for _ in range(2)], 1)
    d = mix((strings(38, 21, 420, 6, 5, 4), 0, 0), (strings(45, 9, 380, 5, 4, 4), 2, -6), (strings(39, 7, 380, 5, 3.5, 4), 12.5, -8))
    y = mix((st(sub / rms(sub)), 0, -19), (air / rms(air), 0, -27), (hall(d / rms(d), 4), 0, -21), length=S)[:n(S)]
    return [loop(y, 4.0)]
@recipe('music_bed_mid')
def _(name): # someone is near: a pulse too slow to be a heart, and a semitone that will not settle
    L = 20.0; b = L / 16; ev_ = []
    for i in range(16):
        if i % 4 in (0, 1): ev_.append((st(band(thump(88, 41, .035, .42, .7, 1.3), 30, 420)), i * b if i % 4 == 0 else (i - 1) * b + .34, -3 if i % 4 == 0 else -8))
    tick = lambda g: st(unit(noise(.03, 3500, 8000) * decay(.03, .018)), .3 * R(-1, 1))
    for i in range(16): ev_.append((tick(0), i * b + b / 2, -33 + (4 if i % 4 == 2 else 0)))
    s = mix((strings(50, 6.5, 700, 5, 2.5, 3), 0, 0), (strings(51, 5.5, 700, 5, 2, 3), 7.5, -1), (strings(50, 4.0, 650, 5, 1.5, 3), 14.0, -2), (strings(57, 9, 600, 4, 5, 4), 6, -8))
    p = mix(*[(st(piano(m, 5, v, 700), pan), t, 0) for m, v, pan, t in [(38, .7, -.2, 5.0), (39, .5, -.1, 6.25), (50, .3, .2, 15.0)]])
    y = mix((hall(mix(*ev_), 2.4, 1600, -10), 0, -9), (hall(s / rms(s), 3.5), 0, -26), (hall(p / peak(p), 4, 3000, -4), 0, -14)); return [wrap(y, L)]
@recipe('music_bed_high')
def _(name): # they are looking: high strings on the bridge, no tune at all
    S = 17.0; hi = mix(*[(strings(m, 14, 3600, 4, 3, 3, trem=tr, vib=.002, bow=.16), 0, g) for m, tr, g in [(74, 11, 0), (75, 12.2, -2), (81, 13, -7)]])
    lo = mix((strings(38, 5, 900, 5, .5, 2, trem=8, bow=.1), 0, 0), (strings(39, 4.5, 900, 5, .5, 2, trem=8.5, bow=.1), 5.5, 0), (strings(44, 5, 900, 5, .8, 2, trem=8, bow=.1), 10.5, -2))
    t = tt(S); rumble = noise(S, 45, 130, 18) * (1 + .4 * slow_noise(S, 1.2)); y = mix((hall(hi / rms(hi), 3), 0, -23), (hall(lo / rms(lo), 2.5), 0, -19), (st(rumble / rms(rumble)), 0, -24), length=S)[:n(S)]
    return [loop(y, 3.0)]
@recipe('music_spotted')
def _(name): # one cold breath on glass
    out = []
    for v, ms in enumerate([(88, 89, 95), (86, 87, 93)]):
        h = mix(*[(strings(m, .9, 9000, 3, .012, 2.0, trem=0, vib=.001, bow=.35), .012 * i, -3 * i) for i, m in enumerate(ms)]); low = mix((piano(26, 4, .9, 500), 0, 0), (piano(27, 4, .6, 500), .006, -3))
        out.append(fade(hall(mix((h / peak(h), 0, -5), (st(low / peak(low)), 0, -4), (st(thump(74, 38, .04, .5, .8, 1.2)), 0, -8)), 3, 6000, -5), .001, 1.6)[:n(4.6)])
    return [fade(x, .001, 1.6) for x in out]
@recipe('music_alarm')
def _(name): # the floor drops out: low brass a tritone apart, a drum, strings climbing
    out = []
    for v, (a, b_, c) in enumerate([(26, 32, 39), (27, 33, 38)]):
        S = 4.8; t = tt(S); br = np.zeros(len(t))
        for m, g in ((a + 12, 1), (b_ + 12, .8), (c + 12, .5), (a, .8)):
            for d in (-.004, .001, .0035):
                ph = 2 * np.pi * np.cumsum(nt(m) * (1 + d) * (1 - .02 * np.exp(-t / .05))) / SR; cut = 260 + 1700 * np.exp(-t / .7) * (1 - np.exp(-t / .05)); F = nt(m)
                br += g * sum(np.sin(h * ph) / h / np.sqrt(1 + (h * F / cut) ** 4) for h in range(1, 22))
        br *= (1 - np.exp(-t / .018)) * np.exp(-t / 1.5); drum = mix((thump(92, 36, .045, .8, 1.3, 1.8), 0, 0), (nb(.4, 90, 900, .2, .001), 0, -6), (thump(80, 34, .045, .7, 1.2, 1.6), .62, -6))
        s = mix(*[(strings(m, 2.2, 3000, 3, .25, 1.6, trem=12, bow=.12), .05 * i, 0) for i, m in enumerate((62, 63, 69, 75))])
        y = hall(mix((st(sat(br / peak(br) * 1.5, 1.4)), 0, -3), (st(drum), 0, -2), (s / peak(s), 0, -10)), 3, 4200, -8); out.append(fade(y[:n(5.6)], .001, 2.4))
    return out
@recipe('music_menu')
def _(name): # a hotel piano in an empty lounge, 1983; drone and rain-dark strings underneath
    L = 36.0; b = L / 24; N = [(0, 50, .5), (1, 57, .38), (2, 65, .42), (3, 64, .34), (5, 62, .3), (6, 46, .45), (7, 53, .34), (8, 62, .4), (9.5, 60, .3), (11, 57, .3), (12, 43, .48), (13, 50, .34), (14, 58, .4), (15, 57, .32), (17, 55, .3), (18, 45, .45), (19, 52, .32), (20, 61, .42), (21.5, 62, .26), (22.5, 57, .22)]
    p = mix(*[(st(piano(m, 6.5, v, 900), (m - 56) / 26), i * b + R(-.02, .03), 0) for i, m, v in N])
    s = mix(*[(strings(m, 7.2, 650, 5, 2.6, 3.4), i * 9.0, g) for i, ch in enumerate([(38, 53), (34, 53), (43, 50), (33, 49)]) for m, g in zip(ch, (0, -7))]); y = mix((hall(p / peak(p), 3.6, 4200, -5), 0, -5), (hall(s / rms(s), 4), 0, -28))
    w = wrap(y, L); t = tt(L); sub = np.sin(2 * np.pi * round(36.7 * L) / L * t) * (1 + .3 * np.sin(2 * np.pi * 2 * t / L)); h = loop(np.stack([noise(L + 2, 250, 2600, 6) for _ in range(2)], 1), 2.0)[:len(w)]
    return [w + st(sub)[:len(w)] * lin(-31) + h / rms(h) * lin(-52)]
@recipe('music_complete')
def _(name): # it is done; nothing to celebrate
    p = mix(*[(st(piano(m, 7, v, 1000), pan), t, 0) for t, m, v, pan in [(0, 38, .5, -.3), (.04, 57, .38, .1), (1.1, 62, .4, .2), (2.2, 34, .5, -.3), (2.24, 58, .34, .1), (3.3, 65, .4, .25), (4.6, 38, .55, -.3), (4.64, 50, .4, -.1), (4.7, 57, .32, .1), (5.9, 64, .28, .3)]])
    s = mix((strings(50, 2.0, 800, 5, 1.2, 1.6), 0, 0), (strings(46, 2.0, 800, 5, .8, 1.6), 2.2, 0), (strings(38, 3.6, 700, 6, .9, 3), 4.5, 0), (strings(57, 3.4, 800, 5, 1.2, 3), 4.7, -5))
    return [fade(hall(mix((p / peak(p), 0, -3), (s / rms(s), 0, -23)), 3.6, 4500, -6)[:n(11.5)], .001, 3.0)]
@recipe('music_failed')
def _(name):
    p = mix(*[(st(piano(m, 6, v, 650), 0), t, 0) for t, m, v in [(0, 27, .8), (.008, 33, .6), (1.7, 26, .7)]]); s = mix((strings(51, 1.8, 700, 5, .3, 2), 0, 0), (strings(45, 1.8, 700, 5, .3, 2), .02, -2), (strings(50, 2.6, 520, 5, .8, 3), 1.8, -2))
    return [fade(hall(mix((p / peak(p), 0, -3), (s / rms(s), 0, -23), (st(thump(70, 35, .05, .8, 1.2, 1.2)), 0, -9)), 3.6, 2600, -6)[:n(8.0)], .001, 2.6)]
