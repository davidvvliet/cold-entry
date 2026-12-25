"""The opera house. All of it is made here, no recording: a full house is a few hundred pairs of hands."""
import numpy as np
from dsp import *
from cuts import *
RECIPES, recipe = reg()

@recipe('crowd_applause')
def _(name):
    out = []
    for v, (sec, hold) in enumerate([(7.5, 3.4), (9.0, 4.8)]):
        # forty kinds of clap: cupped hands sound low, flat ones high; each a short burst with a resonance of its own
        kinds = [unit(band(white(.06), f * .62, f * 1.7, 9) * decay(.06, R(.016, .04), .0006)) for f in np.geomspace(620, 2700, 40)]
        dry = np.zeros(n(sec + .2)); far = np.zeros(n(sec + .2))
        for i in range(320):
            t, end, rate, k, near = R(0, .7) + (R(0, .5) if i % 3 else 0), hold + R(-.6, 1) * 1.8 + (1.2 if i % 9 == 0 else 0), R(3.1, 5.2), kinds[int(R(0, 39.99))], i % 16 == 0
            g = lin(R(-8, 0)) * (1.0 if near else .42); bus = dry if near else far
            while t < min(end + 1.2, sec - .4):
                a = n(t); bus[a:a + len(k)] += k * g * lin(R(-4, 1)) * min(1, max(.05, 1 - (t - end) / 1.2)); t += R(.86, 1.16) / rate
        far = band(far, 220, 5200, 6); h = noise(1.5, 260, 3600, 9) * decay(1.5, 1.35, .012)
        out.append(fade(mix((unit(dry), 0, -9), (unit(far), .012, 0), (unit(conv(far, h)), .03, -5)), .15, 1.6))
    return out
