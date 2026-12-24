"""People. Real CC0 human recordings only, wordless: a rising 'hm?', a breath caught, a shout with no word in it.
Everyone is pushed the same way: a little lower, less air on top, slightly driven, so different actors sound like the same grim night shift."""
from cuts import *
from r_gun import thump
from r_foley import cl
from r_world import handset
RECIPES, recipe = reg()
def say(k, t, d, rate=1., lo=110, hi=6500, a=.008, b=None, am=1.7, drive=.0, body=2.5):
    x = raw(k, t, t + d); x = denoise(np.concatenate([x, np.zeros(n(.05))]), noise_of(k), am, -24)[:len(x)]
    x = resample(band(x, lo, hi, 18), rate); x = unit(x)
    if drive: x = unit(sat(x, 1 + drive))
    x = eq(x, (190, body, 1.4), (3000, 1.5, 1.4), (7000, -3, 1.5)); x = trim(x, thr=-30, pre=.006, tail=-46, a=.001, b=.02); return unit(fade(x, a, b if b is not None else min(.16, len(x) / SR * .4)))
def after(x, y, gap, g): return mix((x, 0, 0), (y, len(x) / SR + gap, g))
SN = [('401333', .28, .5), ('397982', .0, .45)]
def sniff(d=.22, up=True):
    w = np.sin(np.linspace(0, np.pi, n(d))) ** .7; return unit(noise(d, 1300, 5200, 12) * w + .5 * noise(d, 500, 1300) * w)
@recipe('guard_notice')
def _(name): # closed mouth, rising
    return [say('427972', .58, .34, .94), say('R21-14', 18.87, .30, .86, hi=4000), say('427972', 10.39, .34, .9, hi=4500), say('R15-29', 6.24, .3, .92), say('R21-12', 11.23, .3, .9), say('344407', .17, .3, .93)]
@recipe('guard_investigate')
def _(name): # the longer version: he has decided to come and look
    return [after(say('R21-14', 25.92, .34, .74, hi=3800), sniff(.24), .28, -15), after(say('427972', .58, .36, .84), say('399641', 1.18, .7, .9), .32, -9), after(say('399618', .8, .5, .92), say('R21-14', 24.76, .3, .76, hi=3800), .25, -3), after(say('427972', 10.39, .36, .82, hi=4200), cl(4, .4), .12, -13)]
@recipe('guard_lost')
def _(name): return [say('399641', 1.18, 1.3, .92), after(say('399619', .76, .6, .92), say('399642', 1.4, 1.1, .92), .25, -4), say('318087', .3, 1.6, .97, am=2), say('R15-42', 13.3, .9, .95), say('R15-42', 17.01, .9, .95)]
def bursts(k, t0, t1, want, mn=.22, mx=.62):
    x = raw(k, t0, t1); e = envelope(x, .02)[::n(.005)]; th = np.percentile(e, 99) * lin(-13); on = e > th; o = []; i = 0
    while i < len(on):
        if on[i]:
            j = i; last = i
            while j < len(on) and j - last < 10:
                if on[j]: last = j
                j += 1
            if (last - i) * .005 >= mn * .7: o.append((t0 + i * .005 - .02, min(mx, (last - i) * .005 + .09)))
            i = j
        else: i += 1
    return o[:want]
@recipe('guard_alert')
def _(name):
    out = [say('R28-33', 6.21, .46, .86, a=.004, drive=.8), say('R28-33', 17.56, .34, .84, a=.004, drive=.8)]
    for i, (t, d) in enumerate((bursts('R24-03', 1.9, 5.8, 9) + bursts('R24-03', 6.0, 10.1, 9))[:5]): out.append(say('R24-03', t, d, [.86, .9, .84, .88, .9][i], a=.004, drive=.7))
    out.append(say('R28-33', .24, .75, .84, a=.05, b=.3, drive=.8)); return out
@recipe('guard_body')
def _(name): # a breath in at what he sees, then the shout
    g = [say('344407', .17, .32, .95), say('397982', .05, .5, .92), say('401333', .28, .45, .95)]; s = RECIPES['guard_alert'](name)
    return [mix((g[i], 0, -9), (s[j], len(g[i]) / SR + .1, 0)) for i, j in [(0, 1), (1, 0), (2, 3)]]
@recipe('guard_pain')
def _(name): return [say(k, t, d, r, a=.003) for k, t, d, r in [('R26-08', 3.55, .32, .95), ('R26-08', 14.70, .32, .93), ('R26-08', 22.29, .34, .95), ('R27-23', 4.94, .34, .95), ('R27-23', 8.53, .32, .93), ('R27-23', 16.86, .34, .95), ('399626', .57, .5, .95)]]
@recipe('guard_death')
def _(name): # not a performance: air leaving
    D = 'dying_man'; return [mix((say('R26-08', 18.28, .3, .92, a=.003), 0, 0), (say(D, 5.41, .62, .95, b=.3), .3, -7)), mix((say('R27-23', 12.59, .3, .92, a=.003), 0, 0), (say(D, 12.84, .9, .95, b=.45), .32, -8)), say(D, 10.92, .55, .92, b=.25), mix((say('R26-08', 91.54, .32, .92, a=.003), 0, 0), (say('R21-08', 9.58, .85, .95, b=.4), .3, -9)), mix((say(D, .31, 1.2, .92, a=.02, b=.5), 0, 0), (cl(2, .5), .2, -16))]
@recipe('guard_idle')
def _(name): return [say('R15-24', 2.74, .42, .95), say('R15-24', .41, .5, .95), say('399642', 1.40, 1.1, .92), sniff(.26), say('399618', .8, .5, .93), after(sniff(.2), sniff(.17), .14, -3), say('318083', 2.05, 1.0, .97, am=2), say('R15-42', 95.76, .65, .95)]
@recipe('hostage_whimper')
def _(name): return [say('R21-34', t, d, r, lo=170, a=.02, body=0, b=.2) for t, d, r in [(10.47, .55, .97), (38.19, .42, .97), (39.85, .95, .97), (54.39, .52, .97), (68.37, .8, .97), (73.39, .55, .97), (80.35, .75, .97), (47.71, .4, .97)]]
@recipe('scream_far')
def _(name):
    out = []
    for k, t, d, r in [('death_scream', .1, 1.5, 1.0), ('R28-33', 12.54, 1.3, 1.0)]:
        x = say(k, t, d, r, lo=300, hi=2600, a=.03, b=.5); h = noise(1.6, 250, 1700, 9) * decay(1.6, 1.4, .03); out.append(fade(mix((x, 0, -3), (unit(conv(x, h)), .04, 0)), .02, .7))
    return out
@recipe('crowd_gasp')
def _(name):
    q = [('344407', .17, .35, 1.0), ('397982', .05, .5, 1.0), ('401333', .28, .45, 1.05), ('344416', .21, .35, .95), ('271245', .03, .4, 1.0), ('318078', .43, .5, 1.0)]; out = []
    for v, (t0, d0) in enumerate([(28.3, 1.7), (17.42, 2.0)]):
        L = [(unit(fade(band(raw('Courtroom_murmur_and', t0, t0 + d0), 160, 5500), .03, .9)), .08, -3)]
        for i in range(12): k, t, d, r = q[(i + v) % 6]; L.append((say(k, t, d, r * R(.86, 1.2), lo=200, a=.01, body=0), R(0, .13), -8 + R(-5, 2)))
        x = mix(*L); h = noise(1.1, 250, 3000, 9) * decay(1.1, 1.0, .01); out.append(fade(mix((x, 0, 0), (unit(conv(x, h)), .02, -9)), .002, .6))
    return out
