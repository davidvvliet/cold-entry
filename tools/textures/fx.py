"""Effect sprites with alpha, centred, not tiling."""
from lib import *
W = 512
O = dict(tile=False, sharp=0, cool=0, colors=32)
def build():
    X, Y = grid(W); x, y = X - .5, Y - .5; q = np.hypot(x, y); th = np.arctan2(y, x)
    fall = ss(.5, .30, q); n1 = noise(W, 3, 60, 1.0, 'fx1'); n2 = noise(W, 2, 40, 1.3, 'fx2')
    def flash(name, arms, seed, k):
        r = rng(seed); a = np.zeros((W, W))
        for i in range(arms): t = i / arms * 6.283 + r.normal() * .3; L = .28 + .20 * r.random(); d = np.abs(np.angle(np.exp(1j * (th - t)))); a += np.exp(-(d / (.14 + .16 * r.random())) ** 2) * ss(L, L * .12, q) * (.6 + .4 * r.random())
        a = clip(a * 1.1 + np.exp(-(q / .13) ** 2) * 1.5) * clip(.85 + .22 * noise(W, 2, 16, 1.2, seed)); im = lerp(C('#c24a14'), C('#ffb84a'), ss(.10, .5, a)); im = lerp(im, C('#fff4cf'), ss(.45, .95, a)); save(name, im, 'glass', k, 128, alpha=clip(a * 1.25) * fall, **O)
    flash('muzzle_flash_a', 5, 'mf1', .28); flash('muzzle_flash_b', 7, 'mf2', .24)
    ns = noise(W, 2, 14, 1.5, 'smk'); d = clip(ss(.48, .10, q + .06 * ns) * (.72 + .26 * ns)); im = mul(flat('#9a9994', W), clip(.85 + .12 * ns - .30 * y)); save('smoke_puff', im, 'dirt', .6, 128, alpha=d * .75 * fall, **O)
    a = np.exp(-((x / .035) ** 2)) * ss(.46, .0, np.abs(y)) + np.exp(-(q / .06) ** 2); save('spark', lerp(C('#e0641c'), C('#fff0c0'), ss(.25, .9, a)), 'metal', .05, 64, alpha=clip(a), **O)
    # blood: small and dark, mostly mist with a few drops
    r = rng('bs'); drops = [(256 + np.cos(t) * l * 512, 256 + np.sin(t) * l * 512, 1.5 + 9 * (1 - l * 2) * k ** 2, t) for t, l, k in zip(r.normal(-.4, .9, 150), np.abs(r.normal(0, .17, 150)), r.random(150)) if l < .45]; m = mask(W, lambda p: [p.ell(a_, b_, c_) for a_, b_, c_, _ in drops] + [p.line([(a_, b_), (a_ + np.cos(t) * c_ * 4, b_ + np.sin(t) * c_ * 4)], .8, c_) for a_, b_, c_, t in drops]); mist = ss(.34, .02, q + .05 * n2) * clip(.35 + .25 * n1)
    save('blood_spray', mul(flat('#3e0c0a', W), clip(.9 + .25 * n1)), 'fabric', .5, 128, alpha=np.maximum(m * .92, mist * .8) * fall, **O)
    edge = .33 + .055 * noise(W, 1, 7, 1.2, 'bp'); im = lerp(C('#2a0706'), C('#4a100d'), ss(-.05, .0, q - edge)); gl = np.exp(-(((x + .08) / .09) ** 2 + ((y + .11) / .035) ** 2)) * ss(-.8, 1, n2); save('blood_pool', im + gl[..., None] * .16, 'fabric', 1.0, 128, alpha=ss(.012, -.012, q - edge) * .94, **O)
    def hole(name, body, a, k, px=64): save(name, body, name.rsplit('_', 1)[1], k, px, alpha=a, tile=False, sharp=.3, cool=.05, colors=32)
    jag = q + .022 * noise(W, 4, 50, .7, 'bh'); im = lerp(grade(photo('dirty_concrete', W), .55, .3), C('#0b0a09'), ss(.10, .06, jag)); im = mul(im, np.clip(relief(-blur(ss(.34, .08, jag), 3) * 26 + 3 * noise(W, 8, 80, .7, 'bhc'), .35), .4, 1.6)); a = np.maximum(ss(.33, .29, jag + .05 * n2), .45 * ss(.46, .25, q + .04 * n1)); im = np.where((jag > .33)[..., None], C('#23201c'), im); hole('bullet_hole_concrete', im, a, .12)
    im = lerp(C('#808280'), C('#090909'), ss(.13, .115, q + .004 * n1)); im = np.where((q > .20)[..., None], C('#2c2a28'), im); im = mul(im, np.clip(1 + 1.1 * (-(x * .55 + y * .8)) / np.maximum(q, .05) * ((q > .12) & (q < .20)), .35, 1.6)); hole('bullet_hole_metal', im, np.maximum(ss(.205, .195, q), .5 * ss(.42, .2, q + .03 * n2)), .05)
    sp = noise(W, 4, 60, .5, 'bw', ay=7); qq = np.hypot(x * 1.5, y * .85) + .035 * sp; im = lerp(C('#a08258'), C('#0d0a07'), ss(.12, .07, qq)); im = mul(im, clip(.9 + .22 * noise(W, 10, 120, .2, 'bw2', ay=10))); hole('bullet_hole_wood', im, ss(.24, .19, qq), .07)
    def cracks(seed, n, R): r = rng(seed); L = [[(256 + np.cos(t + j * k) * l * k * 512 / 5, 256 + np.sin(t + j * k) * l * k * 512 / 5) for k in range(6)] for t, l, j in zip(np.arange(n) / n * 6.283 + r.normal(size=n) * .15, R * (.4 + .6 * r.random(n)), r.normal(size=n) * .05)]; return mask(W, lambda p: [p.line(l, .9, 2.6) for l in L])
    rg = lambda ss_: sum((np.abs(q * np.cos(((th * 11 / 6.2832 + s * 7) % 1 - .5) * 6.2832 / 11) - s * (1 + .12 * np.sin(np.floor(th * 11 / 6.2832 + s * 7) * 2.4))) < .005) * (np.sin(th * 5 + s * 40) > -.2) for s in ss_) * .8
    a = np.maximum(np.maximum(cracks('bg', 15, .46), rg((.11, .18))), .35 * ss(.2, .06, q + .02 * n1)); im = lerp(flat('#c6ccce', W), C('#08090a'), ss(.05, .04, q + .006 * n1)); hole('bullet_hole_glass', im, np.maximum(a * ss(.5, .3, q), ss(.055, .045, q)), .25, 128)
    a = np.maximum(np.maximum(cracks('cs', 26, .72), rg((.09, .16, .25, .36))), .22 * ss(.35, .05, q)); save('glass_shattered', lerp(flat('#c6ccce', W), C('#08090a'), ss(.075, .06, q + .02 * n1)), 'glass', .5, 128, alpha=np.maximum(a, ss(.08, .065, q + .02 * n1)), **O)
    save('scorch', flat('#0c0b0a', W), 'dirt', .3, 64, alpha=ss(.42, .02, q + .05 * n2) * .8, **O)
    save('snowflake', flat('#d8dee6', W), 'snow', .02, 16, alpha=np.exp(-((q + .025 * n2) / .19) ** 4) * .95, **O); save('raindrop', flat('#a9b4c0', W), 'water', .02, 16, 64, alpha=np.exp(-(x / .10) ** 2) * ss(-.5, .3, y) * ss(.5, .42, y) * .6, **O)
    g = np.clip(1 - q * 2, 0, 1); save('light_glow', flat('#ffffff', W), 'glass', 1, 128, alpha=.25 * g ** 1.5 + .75 * g ** 5, dither=1, alevels=64, **O); c = np.exp(-(x / ((.05 + .42 * Y) * .62)) ** 4) * (1 - Y) ** 1.4 * (1 - .12 * n1 * Y); save('light_cone', flat('#ffffff', W), 'glass', 2, 128, alpha=clip(c) * .75 * ss(0, .03, Y), dither=1, alevels=64, **O)
    r = rng('du'); ps = r.random((46, 4)); save('dust', flat('#b9b3a4', W), 'dirt', 1, 128, alpha=mask(W, lambda p: [p.ell(a * W, b * W, 2 + 4 * c * c, None, .25 + .6 * d_) for a, b, c, d_ in ps], wrap=True, soft=1.5), **O); save('shadow_blob', flat('#000000', W), 'dirt', 1, 64, alpha=ss(.5, .05, q) ** 1.2 * .72, dither=1, alevels=64, **O)
    save('fog_wisp', flat('#a8adb2', W), 'dirt', 4, 128, alpha=clip(ss(.5, .1, np.hypot(x, y * 1.4)) * (.35 + .22 * noise(W, 1, 5, 1.2, 'fog') + .08 * n1)), alevels=64, **O)
    # one trodden print, toe up
    m = mask(W, lambda p: [p.ell(256, 170, 78, 118), p.ell(256, 390, 58, 78), p.rect([(210, 230), (302, 380)])], soft=5); im = mul(flat('#8e98a4', W), np.clip(relief(-m * 34 + 8 * ((Y * 18) % 1 < .5) * m, .4), .45, 1.4)); save('footprint_snow', im, 'snow', .32, 64, alpha=clip(blur(m, 8) * 1.3) * .85, fit=(.16, .32), **O)
