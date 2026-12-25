"""Mission 6: a sleeper train. Beds for inside, outside, the tunnel and the bridge, and what the line and the coaches do."""
from cuts import *
from r_gun import thump, ring, scrape, tick, clack
from r_amb import bed, fin, level, air, L2, hum, wet, T, SEC, XF
from r_world import seg
RECIPES, recipe = reg()

def joints(sec, gap, g, lo=60, hi=2600, far=0.):
    """Two axles over a rail joint, and the next bogie two and a half metres of time behind it."""
    y = np.zeros((n(sec + 1), 2)); k = int(round(SEC / gap)); gap = SEC / k
    for i in range(int(sec / gap)):
        t0 = .4 + i * gap + R(-.006, .006)
        for j, (dt, q) in enumerate([(0, 1), (.125, .8), (.62, .55), (.745, .45)]):
            h = mix((thump(R(92, 104), 46, .014, .08, .16, 1.3), 0, 0), (band(ring([210, 340, 515, 890], .12, .5), lo, hi), .001, -9), (nb(.05, 200, hi, .035), 0, -7)) * q * R(.85, 1.1)
            a = n(t0 + dt); h = L2(h, R(-.25, .25) + far); y[a:a + len(h)] += h[:max(0, len(y) - a)]
    return y[:n(sec)] / max(peak(y), 1e-9) * lin(g)

@recipe('train_inside')
def _(name): # carpet, plywood and springs: the wheels are under the floor, a panel ticks somewhere
    rat = np.zeros(n(T)); 
    for t in np.cumsum(-.16 * np.log(np.random.default_rng(5).uniform(.02, 1, 90))):
        if t < T - .1: q = tick(int(t * 10) % 8, .02, .012) * R(.2, 1); rat[n(t):n(t) + len(q)] += q[:max(0, len(rat) - n(t))]
    return fin((bed('R20-47', 1, lo=45, hi=2400), 0, 0), (bed('R17-32', 3, lo=60, hi=1400), 0, -5), (level(air(T, 35, 130, 12), -31), 0, 0), (joints(T, 1.02, -9, hi=1500), 0, 0), (L2(band(rat, 900, 5000), .4), 0, -26))

@recipe('train_outside')
def _(name): # out in it: the wheels are beside you and the wind takes the rest
    w = np.stack([noise(T, 300, 5200, 6) * (.55 + .45 * slow_noise(T, .8)), noise(T, 300, 5200, 6) * (.55 + .45 * slow_noise(T, .7))], 1)
    return fin((bed('R29-12', 1, lo=50), 0, 0), (bed('R16-25', .5, lo=120, hi=7000, flat=.7), 0, -6), (bed('WIND_Whistling_wind', 8, lo=150, flat=.3), 0, -7), (level(w, -27), 0, 0), (joints(T, 1.02, -9), 0, 0))

@recipe('train_tunnel')
def _(name): # the same train poured into a pipe
    a = bed('R29-12', 6, lo=45, hi=1600); b = bed('R21-02', 14, lo=40, hi=900); h = np.stack([noise(1.1, 60, 1500, 6) * decay(1.1, .9, .01) for _ in range(2)], 1); h /= np.sqrt((h ** 2).sum())
    r = np.stack([conv(a[:, i], h[:, i])[:len(a)] for i in range(2)], 1); low = level(air(T, 30, 95, 18) * (.8 + .2 * slow_noise(T, 2)[:, None]), -23)
    return fin((level(r, -20), 0, 0), (b, 0, -4), (low, 0, 0), (level(air(T, 500, 2600, 6), -33), 0, 0), (joints(T, .51, -9, hi=1800), 0, 0), lo=26)

@recipe('train_bridge')
def _(name): # iron and air below: every joint rings on
    g = bed('R16-20', 5, lo=80, hi=2600); r = np.zeros((n(T + 1), 2))
    for i in range(int(T / .5)):
        q = L2(ring([118, 187, 263, 411, 655, 930], .7, .6) * R(.5, 1), R(-.5, .5)); a = n(.1 + i * SEC / 28); r[a:a + len(q)] += q[:max(0, len(r) - a)]
    return fin((g, 0, -2), (level(r[:n(T)], -23), 0, 0), (level(air(T, 45, 160, 12), -28), 0, 0), (joints(T, .5, -12), 0, 0))

@recipe('train_whistle')
def _(name): # an electric engine of the mountain line: two pipes, high after low, and the valley gives it back
    out = []
    for d in ((.55, .75), (.5, .9)):
        S = 5.5; y = np.zeros(n(S)); at = 0.
        for f, l in ((392., d[0]), (659., d[1])):
            t = tt(l + .25); e = np.minimum(1, t / .035) * np.minimum(1, np.maximum(0, (l + .2 - t)) / .16); v = np.cumsum(f * (1 - .02 * np.exp(-t / .03)) * (1 + .0025 * np.sin(2 * np.pi * 5.1 * t))) / SR
            p = sum(g * np.sin(2 * np.pi * h * v + h) for h, g in ((1, 1), (2, .62), (3, .5), (4, .24), (5, .2), (6, .09), (8, .05))); q = (sat(p, 1.1) + .10 * noise(l + .25, 900, 6000)[:len(t)]) * e
            a = n(at); y[a:a + len(q)] += q; at += l + .02
        y = unit(band(y, 280, 3600, 9)); echo = band(y, 300, 1500, 12)
        def shift(x, s): return np.concatenate([np.zeros(n(s)), x])[:n(S)]
        out.append(fade(unit(y + .30 * shift(echo, .62) + .2 * shift(echo, 1.35) + .1 * shift(band(y, 300, 900), 2.3)), .002, 1.2))
    return out

@recipe('ear_pressure')
def _(name): # not heard, felt: the air column closes on the drum, then it gives
    S = 1.7; t = tt(S); push = np.sin(2 * np.pi * np.cumsum(38 + 16 * t) / SR) * np.sin(np.pi * np.minimum(1, t / S)) ** 1.6; hush = noise(S, 120, 700, 12) * np.sin(np.pi * np.minimum(1, t / S)) ** 2
    return [fade(mix((unit(push), 0, -3), (unit(hush), 0, -11), (thump(120, 58, .02, .06, .1, 1.2), .95 + .1 * v, -8), (tick(v + 2, .012, .008), .95 + .1 * v, -20)), .1, .4) for v in range(2)]

@recipe('tunnel_hit')
def _(name): # the wall
    return [fade(mix((thump(95, 34, .03, .3, .6, 2.0), 0, 0), (seg('R20-41', .3, 1.4, lo=60, b=.9), 0, -5), (nb(.5, 80, 2600, .3, .0008), 0, -5), (scrape(.5, 200, 2400), .02, -10), (level(band(raw('R29-12', 4, 6.2), 40, 700), -16) * decay(2.2, 1.6, .004), 0, -4)), .001, .8)]

@recipe('train_brake')
def _(name): # the main pipe empties and every block goes on at once
    S = 7.0; t = tt(S); hiss = noise(S, 700, 8000, 9) * np.exp(-t / .9) * np.minimum(1, t / .02); f = np.cumsum(2150 + 120 * slow_noise(S, 1.3) - 60 * t) / SR
    sq = (np.sin(2 * np.pi * f) + .5 * np.sin(2 * np.pi * 1.507 * f + 1) + .35 * noise(S, 1800, 4200)) * np.clip((t - .7) / 1.2, 0, 1) * np.clip((S - t) / 1.6, 0, 1) * (.55 + .45 * slow_noise(S, 5))
    return [fade(mix((unit(hiss), 0, -3), (unit(sq), 0, -8), (seg('R20-43', 30, 6.5, lo=60, b=2, am=0), .3, -4), (seg('R20-33', .8, 1.6, lo=60, b=.6), .5, -2), (seg('R20-33', 4.2, 1.5, lo=60, b=.6), 1.6, -5)), .002, 1.4)]

@recipe('coupling')
def _(name): # buffers and hook, a coach's weight behind them
    return [fade(mix((seg('R20-33', t, 1.7, lo=45, b=.8), 0, 0), (thump(88, 40, .03, .2, .4, 1.6), .01, -5), (ring([176, 263, 402, 610], .5, .7), .01, -12)), .001, .7) for t in (.88, 3.94, 5.4)]

@recipe('knock_door')
def _(name): # knuckles on a panelled door, three and then one more
    def kn(v): return mix((thump(R(265, 300), 170, .006, .03, .05, 1.1), 0, 0), (nb(.04, 300, 3200, .02), 0, -8), (tick(v, .012, .008), 0, -16))
    return [mix(*[(kn(v + i), sum([.19, .17, .21][:i]) * (1 + .06 * v), -R(0, 2.5)) for i in range(3 if v < 2 else 4)]) for v in range(3)]

@recipe('door_bell')
def _(name): # a trembler bell in a wooden box
    S = .95; y = np.zeros(n(S + .5)); 
    for i in range(17): q = modes(.4, [1890, 2510, 3760, 5210], [.35, .3, .16, .08], [1, .5, .35, .15]) * R(.8, 1); a = n(.052 * i + R(0, .004)); y[a:a + len(q)] += q
    return [fade(mix((unit(y), 0, 0), (unit(noise(S, 400, 2600) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 19.2 * tt(S))))), 0, -20)), .001, .3)]

@recipe('square_key')
def _(name): return [mix((clack(v, .1, .08), 0, -6), (seg('R09-43', 6.17, .5, lo=90), .05, 0), (thump(170, 90, .01, .05, .08, 1.2), .09, -7)) for v in range(3)]

@recipe('chain_link')
def _(name): # a thin steel chain let down on lino
    return [mix(*[(ring([2310, 3190, 4470, 6120], R(.03, .07), .6) * R(.3, 1), .02 + R(0, .32), -6 + R(-6, 0)) for _ in range(11)], (tick(v, .02, .012), 0, -8), (nb(.05, 1500, 9000, .03), .3, -12)) for v in range(3)]
