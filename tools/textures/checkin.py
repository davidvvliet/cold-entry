"""The bank in The Check-in: clean 1980s office finishes and the city below. All procedural, no photos."""
from lib import *
W = 512
def build():
    X, Y = grid(W)
    # woodchip paper, one coat of emulsion, slightly warm
    ch = np.maximum(noise(W, 18, 70, .1, 'chip'), noise(W, 30, 90, .1, 'chip2')); hm = blur(ss(1.0, 1.9, ch), .8); im = mul(flat('#b9b4a4', W), np.clip(relief(hm * 5, .2), .86, 1.12)); im = mul(im, 1 + .02 * noise(W, 1, 6, 1, 'wc')); save('woodchip', im, 'concrete', 1.6, 128)
    # steel office partition: enamel panels 1.35 m wide, aluminium cover strips, rail at 1.0 m, dark skirting. 2.7 m high, bottom of the image is the floor
    y = (1 - Y) * 2.7; x = X * 2 % 1 * 1.35; im = lerp(C('#a9a493'), C('#b5b1a2'), (noise(W, 1, 5, 1, 'pt') > 0)[..., None] * .15 + .4); im = np.where((y < 1.0)[..., None], im * C('#cfc6b0') / C('#c9c4b6'), im)
    s = np.minimum(x, 1.35 - x); al = (s < .022) | (np.abs(y - 1.0) < .018); im = np.where(al[..., None], C('#83847e'), im); im = mul(im, 1 - .5 * (np.abs(s - .024) < .003)); im = mul(im, 1 + .25 * (s < .004)); im = mul(im, 1 - .45 * (np.abs(y - .978) < .004)); im = mul(im, 1 + .2 * (np.abs(y - 1.014) < .003))
    im = np.where((y < .10)[..., None], C('#232422'), im); im = mul(im, 1 - .12 * ss(.35, .08, y)); save('wall_partition', speck(im, .015, 'wp'), 'metal', 2.7, 256)
    # raised floor: 0.6 m laminate tiles, black edge trim, one tile a shade off
    k = 4; u = X * k % 1; v = Y * k % 1; s = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); t = rng('rf').random((k, k))[(Y * k).astype(int), (X * k).astype(int)]; im = mul(flat('#8e918c', W), 1 + .10 * (t - .5)); im = mul(im, 1 + .05 * noise(W, 60, 200, .2, 'rfs')); im = np.where((s < .016)[..., None], C('#26282a'), im); im = mul(im, 1 + .10 * ((s > .016) & (s < .03)))
    save('raised_floor', im, 'tile', 2.4, 256)
    # office block at night: 8 bays x 8 storeys, 1.5 x 3.2 m each; most rooms dark
    n = 8; u = X * n % 1; v = Y * n % 1; r = rng('fn'); lit = r.random((n, n)); wm = r.random((n, n)); ci = (X * n).astype(int); ri = (Y * n).astype(int); win = (u > .1) & (u < .9) & (v > .22) & (v < .78); on = (lit < .17)[ri, ci]; col = lerp(C('#cfe0d2'), C('#e8b56a'), (wm > .5)[ri, ci][..., None] * 1.)
    im = mul(flat('#201f22', W), 1 + .1 * noise(W, 2, 40, 1, 'fnn')); g = lerp(C('#0b0d12'), C('#1a1a20'), (1 - v)[..., None]); g = np.where(on[..., None], mul(col, (.35 + .65 * ss(.8, .2, v)) * (.75 + .5 * wm[ri, ci]) * (1 - .75 * ((v > .55) & (np.abs(u - .3 - .4 * wm[ri, ci]) < .1)))), g); g = mul(g, 1 - .7 * (np.abs(u - .5) < .02)); im = np.where(win[..., None], g, im)
    save('facade_night', im, 'concrete', 12, 256, py=256, colors=64, fit=(12, 25.6))
    # street light seen from far above: additive pools of sodium and tail lamp red
    R = np.hypot(X - .5, Y - .5) * 2; f = np.clip(1 - R, 0, 1) ** 2.2
    for name, c in (('glow_sodium', '#ff9a3c'), ('glow_red', '#ff2a18')): save(name, flat(c, W) * f[..., None], 'glass', 1, 64, alpha=ss(0, .25, f), colors=32, sharp=0, cool=0, fit=(1, 1))
