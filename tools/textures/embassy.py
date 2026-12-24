"""Embassy rooms: papers, panelling, cloth, pictures."""
from lib import *
W = 512
def damask(n=2):
    """brocade motif mask, half-drop repeat, periodic"""
    X, Y = grid(W); out = np.zeros((W, W))
    def motif(u, v):
        u = np.abs(u); r = np.hypot(u, v * .8); a = np.arctan2(v, u + 1e-6)
        petal = r < .30 * (.55 + .45 * np.abs(np.cos(a * 2.5 + .4))); core = r < .09; ring = (np.abs(r - .13) < .018)
        leaf = np.hypot((u - .22) * 1.6, (v + .22 + .5 * (u - .22)) * 3.2) < .20; stem = (np.abs(u - .06 * np.sin(v * 9) ** 2 - .015) < .012) & (np.abs(v) > .28); curl = np.abs(np.hypot(u - .26, v - .25) - .09) < .016; bud = np.hypot(u * 2.2, v + .43) < .085
        return clip((petal & ~ring) * 1. + leaf + stem + curl + bud + core)
    for ox, oy in ((0, 0), (.5, .5)):
        u = ((X * n + ox) % 1) - .5; v = ((Y * n * .75 / .75 + oy) % 1) - .5; out = np.maximum(out, motif(u * 1.35, v * 1.1) * (np.abs(u) + np.abs(v) < .52))
    return blur(out, 1.0)
def folds(seed, n=7, depth=1.0):
    """vertical cloth folds: periodic in x, nearly constant in y"""
    X, Y = grid(W); r = rng(seed); f = np.zeros((W, W)); sway = .008 * np.sin(Y * 6.2832 + 1)
    for k in range(1, n + 1): f += np.sin((X + sway * (k % 3)) * 6.2832 * k + r.random() * 6.28) * r.random() * (1 if k > 2 else .4)
    f = f / f.std(); return np.clip(relief(blur(f, 2) * 9 * depth, .55), .25, 1.75) * (1 + .16 * f)
def build():
    X, Y = grid(W); M = damask()
    for name, a, b, lum in (('wallpaper_green', '#46594a', '#66765c', .30), ('wallpaper_red', '#6a2a28', '#8a4a38', .27), ('wallpaper_cream', '#a0957a', '#857a60', .44)):
        im = lerp(C(a), C(b), M); im = mul(im, luma(photo('decrepit_wallpaper', W, flatten=1)) / .42 * .5 + .5); im = mul(im, 1 + .10 * np.sin(X * 6.2832 * 64) * (1 - M)); im = grade(im, lum, 1); s = np.minimum(X, 1 - X); im = mul(im, 1 - .4 * (s < .003)); im = lerp(im, im * C('#7a684a'), ss(.2, 2.2, noise(W, 1, 30, 1.2, name)) * .5); save(name, grime(im, .3, name, ay=2), 'concrete', 1.0)
    im = grade(photo('wooden_panels', W, light=.8, ao=1.1), .20, .7, '#5a3420', .4, con=.07); save('wainscot', im, 'wood', 2.1, 256)
    im = grade(photo('dark_paneled_wood', W, light=.9), .19, .7, '#5a3420', .4, con=.07); save('wainscot_b', im, 'wood', 1.4)
    for name, i, crop, m in (('persian_rug', 172571, (.05, .03, .925, .965), (1.5, 2.4)), ('persian_rug_b', 166488, (.03, .06, .955, .94), (1.9, 1.25))):
        c = raw(f'cma_{i}'); h, w = c.shape[:2]; c = c[int(crop[1] * h):int(crop[3] * h), int(crop[0] * w):int(crop[2] * w)]; c = arr(pil(c).resize((W, W), Image.LANCZOS)); c = grade(c, .27, .75, con=.11); wear = ss(.2, 2.0, noise(W, 1, 20, 1, name)); c = lerp(c, grade(c, .30, .4), wear * .6); save(name, grime(c, .4, name), 'carpet', m[0], 256, colors=64, fit=m, tile=False)
    for name, src, t, lum in (('curtain_red', 'velour_velvet', '#7a2420', .20), ('curtain_green', 'velour_velvet', '#3f5440', .21), ('curtain_net', 'rough_linen', '#b5b2a2', .48)):
        im = grade(photo(src, W, light=.8), lum, .1, t, .95, con=.02); im = mul(im, folds(name)); im = mul(im, .9 + .1 * noise(W, 20, 120, .3, name, ay=8)); save(name, grime(im, .25, name, ay=6), 'fabric', 1.2, colors=40)
    # plaster cornice: profile along y, egg row
    prof = np.interp(Y[:, 0], [0, .06, .10, .14, .30, .46, .50, .56, .60, .78, .82, .90, 1], [0, 0, 1, 1.2, 1.4, 2.6, 2.6, 2.1, 2.1, 3.0, 3.4, 3.4, 0])[:, None] * np.ones((1, W)); eg = np.hypot(((X * 8) % 1 - .5) * 1.25, (Y - .685) / .125); prof = prof + 1.5 * np.sqrt(np.clip(1 - (eg / .62) ** 2, 0, 1)) - .6 * (np.abs(eg - .72) < .09); dn = ((X * 16) % 1 < .55) & (Y > .17) & (Y < .27); prof = prof + dn * 1.
    hm = blur(prof, 1.6) * 6; im = grade(photo('plastered_wall', W), .50, .4, '#c8c0a8', .7, con=.02); im = mul(im, np.clip(relief(hm, .35) * (cavity(hm, 9, .05)), .3, 1.6)); save('plaster_moulding', grime(im, .4, 'pm', col='#2f2a24'), 'concrete', .6)
    def art(name, i, box, fit, py=128, lum=.24):
        c = raw(f'cma_{i}'); h, w = c.shape[:2]; c = c[int(box[1] * h):int(box[3] * h), int(box[0] * w):int(box[2] * w)]; c = arr(pil(c).resize((512, 512), Image.LANCZOS)); l = luma(c); c = clip(mul(c, (l + .015) ** -.18)); c = grade(c, lum, .85, '#8a6a40', .12); hx = noise(512, 40, 200, .5, name); save(name, mul(c, 1 + .03 * hx), 'fabric', fit[0], 128, py, colors=64, fit=fit, tile=False, sharp=.8)
    art('painting_a', 149423, (.16, .08, .90, .84), (.75, .95)); art('painting_b', 97156, (.18, .05, .92, .70), (.75, .95)); art('painting_c', 166506, (.02, .03, .98, .95), (1.2, .82), lum=.28); art('painting_d', 147464, (.02, .02, .98, .98), (1.3, .85), lum=.34); art('painting_e', 152263, (.12, .03, .95, .72), (.8, 1.0)); art('painting_f', 154962, (.03, .03, .97, .97), (1.2, .95), lum=.32)
    # gilt frame strip: outside edge at the top, repeats along x
    c = raw('cma_169651'); h, w = c.shape[:2]; st = c[int(.155 * h):int(.85 * h), int(.045 * w):int(.155 * w)]; st = np.rot90(st, -1); st = arr(pil(st).resize((1024, 128), Image.LANCZOS))[:, 200:712 + 100]; t = np.linspace(0, 1, 100)[None, :, None]; s2 = st[:, :512].copy(); s2[:, :100] = s2[:, :100] * t + st[:, 512:612] * (1 - t); g = resize(s2, 128, 512); g = grade(g, .34, .8, con=.13); save('gold_frame', g, 'wood', .4, 128, 32, tile=True)
    A = grade(photo('Marble012', W), .46, .5, '#bfb8a4', .6, con=.07); s = np.minimum(np.minimum(X, 1 - X), np.minimum(np.abs(Y), 1 - Y)); A = mul(A, 1 - .55 * (s < .005)); A = mul(A, 1 + .2 * ((s > .005) & (s < .010))); save('marble_wall_c', A, 'stone', 1.2)
    # invented flag: three unequal bands, white tower and star
    im = np.where((Y < .38)[..., None], C('#28384f'), np.where((Y < .62)[..., None], C('#b5ae98'), C('#7a2a26'))); tw = mask(W, lambda p: [p.rect([(222, 212), (290, 318)]), p.poly([(206, 212), (306, 212), (296, 188), (216, 188)])] + [p.rect([(212 + i * 25, 172), (224 + i * 25, 190)]) for i in range(4)]); im = lerp(im, C('#8a6c2c'), tw); im = lerp(im, C('#28384f'), mask(W, lambda p: [p.ell(256, 286, 11), p.rect([(245, 286), (267, 318)])])); im = lerp(im, C('#b08f3a'), mask(W, lambda p: p.poly([(256 + (34 if i % 2 == 0 else 14) * np.sin(i * .6283), 96 - (34 if i % 2 == 0 else 14) * np.cos(i * .6283)) for i in range(10)])))
    cl = photo('rough_linen', W, light=1); im = mul(im, luma(cl) / luma(cl).mean()); im = mul(im, np.clip(folds('fl', 3, .55), .5, 1.4)); save('flag_fictional', grade(grime(im, .25, 'fl'), None, .85), 'fabric', 1.5, 128, 64 * 2, colors=48, fit=(1.5, 1.0), tile=False)
