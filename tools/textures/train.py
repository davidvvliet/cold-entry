"""Night Express: walls, doors, skins, cloth and signs of railway coaches of about 1930 to 1975.
Coach walls are one picture, 2.6 m square, floor at the bottom (skins 3.3 m): dado, rail, panels and cornice sit at real heights."""
from lib import *
W = 512; H = 2.6
def wash(img, k, seed, ay=2.0):
    """old polish and smoke: broad and faint, never blotches"""
    h, w = img.shape[:2]; n = noise(h, 1, 5, 1.4, f'w{seed}', w, ay=ay) + .35 * noise(h, 20, 160, .3, f'wf{seed}', w); return lerp(img, img * C('#7a6a50') * 1.35, ss(-1, 2.6, n) * k)
X, Y = grid(W); XM = X * H; YM = (1 - Y) * H          # metres from the left, metres from the floor
def band(a, b, s=.006, y=YM): return ss(a - s, a + s, y) * (1 - ss(b - s, b + s, y))
def seams(p, w, off=0.0, x=XM): d = np.abs((x - off + p / 2) % p - p / 2); return 1 - ss(w * .5, w, d)
def line_at(y, w, yy=YM): return 1 - ss(w * .5, w, np.abs(yy - y))
def lay(im, col, m, k=1.0): return lerp(im, C(col) if isinstance(col, str) else col, clip(m * k))
def frame(im, p, y0, y1, inset, w, k=.55, off=0.0):
    """raised panels: light on the upper and left edge, shadow on the others"""
    u = (XM - off) % p; inx = ss(inset - .004, inset, u) * (1 - ss(p - inset, p - inset + .004, u)); iny = band(y0 + inset, y1 - inset, .003)
    l = (np.exp(-((u - inset) / w) ** 2) + 0) * iny; r = np.exp(-((u - p + inset) / w) ** 2) * iny; t = np.exp(-((YM - y1 + inset) / w) ** 2) * inx; b = np.exp(-((YM - y0 - inset) / w) ** 2) * inx
    return mul(im, 1 - k * clip(r + b) + k * .7 * clip(l + t))
def brass(im, m, seed): return lerp(im, mul(flat('#a8873f', W), 1 + .16 * noise(W, 2, 60, .8, seed, ay=.2)), clip(m))
def varnish(im, k=.10, seed='v'): return clip(im + (np.exp(-((YM - 1.62) / .16) ** 2) * k * (1 + .3 * noise(W, 1, 8, 1, seed)))[..., None] * C('#d8b48a'))
def wood(src, lum, sat, tint, tk, con, rot=0): return grade(photo(src, W, light=.5, ao=.8, rot=rot), lum, sat, tint, tk, con=con)

def walls():
    # sleeping car: mahogany veneer, book-matched every 65 cm, thin maple inlay, brass dado rail
    a = wood('teak_veneer', .125, .9, '#5e2415', .8, .020, 1); d = grade(a, .085, .9, con=.014); im = lerp(d, a, ss(.86, .87, YM)); im = frame(im, .65, .13, .84, .06, .010, .6); im = mul(im, 1 - .55 * seams(.65, .008)); u = XM % .65
    im = lay(im, '#8a683a', (line_at(1.93, .008) + line_at(.99, .008)) * ss(.06, .064, u) * (1 - ss(.586, .59, u)) + (1 - ss(.003, .006, np.minimum(np.abs(u - .062), np.abs(u - .588)))) * band(.99, 1.93), .85)
    im = varnish(im, .05, 'v1'); im = brass(im, band(.865, .905), 'br1'); im = mul(im, 1 - .5 * line_at(.858, .012)); im = lay(im, '#1c120c', band(-.1, .10)); im = lay(im, '#a49a7e', ss(2.0, 2.01, YM)); im = mul(im, 1 - .6 * line_at(2.0, .016)); save('coach_mahogany', wash(im, .25, 'cm'), 'wood', H, 256, colors=64, cool=.04)
    # dining car: honey maple with a marquetry medallion in every panel
    a = wood('teak_veneer', .36, 1.0, '#a86f34', .6, .035, 1); d = wood('rosewood_veneer1', .20, 1.0, '#6a3018', .5, .05); im = lerp(d, a, ss(.86, .87, YM)); im = frame(im, .65, .13, .84, .06, .010, .5); im = mul(im, 1 - .5 * seams(.65, .007)); u = XM % .65
    im = lay(im, '#4a2412', (line_at(1.93, .012) + line_at(1.0, .012)) * ss(.05, .055, u) * (1 - ss(.595, .6, u)) + (1 - ss(.005, .009, np.minimum(np.abs(u - .052), np.abs(u - .598)))) * band(1.0, 1.93))
    r = np.hypot((u - .325) / .13, (YM - 1.46) / .21); im = lay(im, '#5a2c16', (r < 1) * 1., .9); im = lay(im, '#c89a56', ((r > .88) & (r < .95)) * 1.); th = np.arctan2(YM - 1.46, u - .325); im = lay(im, '#d0a868', (r < .2 + .5 * np.abs(np.cos(th * 3)) ** .7) * (r > .1) * 1., .85); im = lay(im, '#a03a22', (r < .13) * 1.)
    im = varnish(im, .09, 'v2'); im = brass(im, band(.865, .905), 'br2'); im = lay(im, '#1c120c', band(-.1, .10)); im = lay(im, '#b3a684', ss(2.0, 2.01, YM)); im = mul(im, 1 - .6 * line_at(2.0, .016)); save('coach_maple', wash(im, .2, 'cd'), 'wood', H, 256, colors=64, cool=.04)
    # private saloon: walnut to the chest, green silk above between narrow pilasters
    a = wood('rosewood_veneer1', .13, .6, '#4a2c1a', .6, .035); s = grade(photo('velour_velvet', W, light=.4, flatten=1), .155, .4, '#2c5a44', .95, con=.012); da = (XM * 11.538) % 1 - .5; db = (YM * 11.538) % 1 - .5; s = lay(s, '#5f8a62', ss(.10, .04, np.abs(np.hypot(da, db * .7) - .22)) + ss(.07, .03, np.hypot(da, db)), .24)
    pil_ = seams(1.3, .08); im = lerp(s, a, clip(1 - ss(1.02, 1.03, YM) + pil_)); im = frame(im, .65, .14, .98, .07, .012, .5); im = lay(im, '#8f7434', line_at(1.045, .012) + line_at(1.94, .010) + (1 - ss(.004, .008, np.abs(np.abs((XM + .65) % 1.3 - .65) - .095))) * band(1.05, 1.94), .9)
    im = lay(im, '#160e09', band(-.1, .12)); im = lerp(im, a, ss(1.97, 1.98, YM) * (1 - ss(2.1, 2.11, YM))); im = lay(im, '#9a8f74', ss(2.1, 2.11, YM)); save('coach_walnut', wash(im, .15, 'cs'), 'wood', H, 256, colors=64, cool=.05)
    # couchettes: pale green laminate of the sixties, aluminium joints, dark rubber skirting
    im = mul(flat('#8c9c86', W), 1 + .05 * noise(W, 6, 90, .5, 'lam', ay=4)); im = lerp(im, mul(flat('#4c6459', W), 1 + .05 * noise(W, 6, 90, .5, 'lam2')), 1 - ss(.60, .605, YM)); im = lay(im, '#9ea3a2', clip(seams(.65, .011) + line_at(.60, .012))); im = mul(im, 1 - .3 * seams(.65, .006, .012)); im = lay(im, '#1f211f', band(-.1, .11)); im = lay(im, '#aca890', ss(2.0, 2.01, YM)); im = lerp(im, C('#3c3a30'), scratches(W, 46, 'lams', length=.12, width=1.3) * band(.05, 1.1) * .5); save('coach_laminate', wash(im, .45, 'cl'), 'metal', H, 256, cool=.10)
    # guards' coach: second class, brown and smoke-yellow oil paint over boards
    g = np.abs((XM * 10) % 1 - .5); im = lerp(flat('#4a3222', W), flat('#94824e', W), ss(1.19, 1.195, YM)); im = mul(im, 1 + .05 * noise(W, 2, 60, .8, 'gp', ay=3)); im = mul(im, 1 - .45 * ss(.44, .49, g)); im = lay(im, '#1c1712', line_at(1.19, .014) + band(-.1, .11)); im = lerp(im, C('#57401f'), ss(1.5, 2.6, YM) * .35); im = lerp(im, C('#26190f'), scratches(W, 60, 'gps', length=.14, width=1.8) * band(.05, 1.2) * .55); save('coach_painted', wash(im, .6, 'cp'), 'wood', H, 256, cool=.06)
    # vans: matchboard, grey-green for luggage, ochre for the post, lashing rails
    for name, c, lo, k, worn in (('coach_boards', '#5d665a', '#353c35', .75, .8), ('coach_boards_b', '#958b6e', '#57503f', .5, .3)):   # the same brightness as the ochre before: the light in the van holds
        g = np.abs((XM / .13) % 1 - .5); r = rng(name).random(20)[(XM / .13).astype(int) % 20]; im = mul(flat(c, W), .9 + .2 * r); im = lerp(im, C(lo), 1 - ss(.95, .96, YM)); im = mul(im, 1 + .08 * noise(W, 2, 90, .7, name, ay=6)); im = mul(im, 1 - .6 * ss(.45, .49, g)); bare = ss(1.35, 1.9, noise(W, 4, 70, .7, name + 'b', ay=3) + .8 * band(.4, 1.3, .15)); im = lerp(im, wood('teak_veneer', .30, .5, '#7a6248', .5, .05, 1), bare * worn)
        for y in (.72, 1.42): im = lay(im, '#3b3e3c', band(y - .03, y + .03)); im = mul(im, 1 + .5 * line_at(y + .024, .008) - .6 * line_at(y - .036, .012)); im = lay(im, '#77736a', ((np.abs((XM / .325) % 1 - .5) < .03) * band(y - .012, y + .012)))
        save(name, wash(im, k * .8, name + 'g'), 'wood', H, 256, cool=.10)
    # kitchen: white tiles, a blue course, sheet steel above
    p = 2.6 / 24; gx = np.abs((XM / p) % 1 - .5); gy = np.abs((YM / p) % 1 - .5); im = mul(flat('#b4b8b0', W), 1 + .05 * noise(W, 2, 24, .8, 'kt')); row = np.floor(YM / p); im = np.where((row == 13)[..., None], C('#2f4a6c') * 1., im); im = lerp(im, C('#5a584e'), ss(.455, .49, np.maximum(gx, gy))); im = mul(im, 1 + .16 * ss(.36, .44, gy) * (((YM / p) % 1) > .5)); st = mul(flat('#7c8488', W), 1 + .06 * noise(W, 2, 120, .4, 'ks', ay=.1)); st = mul(st, 1 - .5 * seams(.65, .01)); im = lerp(im, st, ss(14 * p, 14 * p + .004, YM)); im = lerp(im, C('#4a3a1e'), ss(.7, 2.2, noise(W, 2, 16, 1.0, 'kg')) * ss(.9, 1.5, YM) * .45); save('coach_tiles', wash(im, .35, 'ctg'), 'tile', H, 256, cool=.10)

def doors():
    h, w = 640, 256; x, y = grid(h, w); xm = x * .76; ym = (1 - y) * 1.98
    def door(name, src, lum, sat, tint, con, metal, glass=None):
        im = grade(resize(photo(src, W, light=.5, rot=0 if src.startswith('rose') else 1), h, w), lum, sat, tint, .55, con=con)
        for y0, y1 in ((.14, .82), (.98, 1.86)):
            ix = np.minimum(xm - .09, .67 - xm); iy = np.minimum(ym - y0, y1 - ym); e = np.minimum(ix, iy); up = (iy < ix) & (ym > (y0 + y1) / 2) | (iy >= ix) & (xm < .38); im = mul(im, 1 + np.where(up, .5, -.55) * np.exp(-(e / .010) ** 2)); im = mul(im, 1 - .12 * (e > .012))
            if glass and y0 > .9: im = lerp(im, mul(flat(glass, h, w), 1 + .08 * noise(h, 4, 120, .3, name + 'gl', w)), ss(.012, .018, e))
        im = lerp(im, mul(flat(metal, h, w), 1 + .12 * noise(h, 2, 60, .7, name + 'k', w, ay=.2)), ((ym < .125) & (ym > .02) & (xm > .02) & (xm < .74)) * 1.); im = mul(im, 1 - .7 * ((xm < .008) | (xm > .752) | (ym > 1.97)))
        save(name, wash(im, .25, name + 'd'), 'wood', .76, 128, 256, fit=(.76, 1.98), tile=False, colors=56, cool=.05)
    door('coach_door', 'rosewood_veneer1', .22, 1.1, '#7a341a', .05, '#a8873f'); door('coach_door_b', 'teak_veneer', .30, .3, '#8a8468', .02, '#7e8482', '#a4b0ac'); door('coach_door_c', 'rosewood_veneer1', .13, .7, '#4a2c1a', .035, '#8f7434')

def skins():
    """outside: riveted sheet, two lines, waist rail, road dirt rising from below, a crust of blown snow along the sill"""
    S = 3.3; xm = X * S; ym = (1 - Y) * S; rust = grade(photo('green_metal_rust', W, light=.6, ao=1), .3, .5, con=.05)
    for name, c, ln in (('coach_skin_green', '#2c4234', '#a08a4a'), ('coach_skin_ochre', '#8c6a26', '#d0c090'), ('coach_skin_blue', '#1c2c4c', '#b0944a'), ('coach_skin_red', '#5c1e1c', '#c0aa74')):
        im = mul(flat(c, W), clip(luma(rust) / .3) ** .55); im = mul(im, 1 + .035 * noise(W, 1, 6, 1.2, name)); im = mul(im, 1 - .4 * seams(1.65, .010, .1, xm)); 
        for y0 in (.80, 1.90, 2.62): riv = (np.hypot(((xm / .0825) % 1 - .5) * .0825, ym - y0) < .009) * 1.; im = mul(im, 1 + .55 * riv - .35 * np.roll(riv, (2, 1), (0, 1)))
        im = mul(im, 1 + .35 * line_at(.86, .012, ym) - .4 * line_at(.835, .012, ym)); im = lay(im, ln, line_at(.74, .012, ym) + line_at(1.955, .012, ym) + .8 * line_at(.70, .005, ym)); d = noise(W, 2, 40, .9, name + 'd', ay=2)
        im = lerp(im, C('#4a4238'), clip(ss(1.0, 0, ym) * .55 + .12 * d * ss(1.6, 0, ym))); im = lerp(im, C('#2a2622'), streaks(W, name, th=.3) * .35); im = lerp(im, C('#b8c4cc'), ss(.6, 1.9, .55 * noise(W, 5, 90, .8, name + 's') + 2.9 * ss(.16, .0, ym) + 1.5 * line_at(.875, .03, ym) + 1.1 * line_at(1.968, .02, ym) + .8 * line_at(2.63, .02, ym) - .5) * .8)
        save(name, im, 'metal', S, 256, colors=64, cool=.10)

def roof():
    """painted canvas over boards, a standing seam every 70 cm across the coach. x runs along the train, y across it, 5.6 m, so that no two coaches' lengths look alike.
    The wind comes from one side: there it has cleared the canvas to wet dark metal; on the other side snow lies behind the seams in uneven drifts, with thin ice between"""
    S = 5.6; xm = X * S; lee = ss(.42, .66, Y + .05 * noise(W, 1, 5, 1.2, 'rlee'))                                   # 0 windward .. 1 lee
    im = mul(flat('#343a3e', W), 1 + .10 * noise(W, 2, 90, .8, 'rf') + .05 * noise(W, 60, 220, 0, 'rff')); im = lay(im, '#4e565a', seams(.7, .022, .35, xm), .55); im = mul(im, 1 + .45 * seams(.7, .010, .345, xm) - .55 * seams(.7, .016, .372, xm))
    wet = ss(.1, 1.5, noise(W, 1, 14, 1.3, 'rwet', ax=1.6)) * (1 - lee); im = mul(im, 1 - .50 * wet); im = lerp(im, C('#7d8e9a'), scratches(W, 60, 'rgl', length=.05, width=1.2) * wet * .4)        # melt water, a gleam here and there
    ice = ss(-.2, 1.6, noise(W, 2, 44, 1.0, 'rice', ax=1.8)); im = lerp(im, C('#66788a'), ice * (.18 + .30 * lee))                                                                                # thin ice
    n = np.floor((xm - .35) / .7).astype(int) % 8; r = rng('drift'); th = np.array([.9, .15, .55, 1.0, .3, .0, .75, .45])[n]; d = (xm - .35) % .7; wide = .05 + .30 * th * lee * (1 + .55 * noise(W, 2, 20, 1.1, 'rw', ax=.6)); 
    dr = ss(1.05, .35, d / np.maximum(wide, .012)) * ss(.12, .55, th * (.35 + lee) + .28 * noise(W, 2, 30, 1.0, 'rgap', ay=.8)); dust = ss(.9, 2.2, noise(W, 4, 90, .9, 'rs', ax=2.4) + 1.1 * lee - .55); im = lerp(im, C('#aebac4'), clip(dr * .95 + dust * .42))
    im = lerp(im, C('#1c1e20'), ss(.6, 2.6, noise(W, 2, 26, 1.1, 'soot', ax=5)) * .35 * (1 - .6 * dr)); save('coach_roof', im, 'metal', S, 512, colors=48, cool=.12)

def fir():
    """two spruces side by side, for the forest beside the line: drooping tiers, each with a load of snow on its upper side, dark underneath"""
    h, w = 1024, 1024; col = np.zeros((h, w, 3)) + C('#1c261f'); al = np.zeros((h, w)); sn = np.zeros((h, w)); sh = np.zeros((h, w))
    for t in range(2):
        r = rng(f'fir{t}'); cx = 256 + 512 * t; al = np.maximum(al, mask(h, lambda p: p.poly([(cx - 9, h), (cx + 9, h), (cx + 1, 20), (cx - 1, 20)]))); T = 23 + 3 * t
        for i in range(T):                                                                                   # from the ground up: the upper tiers lie over the lower ones
            f = min(1, max(0, (i + r.normal() * .32) / (T - 1))); y = h * (.95 - .90 * f ** .92); R = 232 * (1 - f) ** .78 * (.72 + .42 * r.random()) + 12; nb = int(9 - 4 * f); y0 = y; bl = np.zeros((h, w)); sl = np.zeros((h, w))
            for k in range(nb):
                u = (k + .5) / nb * 2 - 1 + r.normal() * .07; L = R * (abs(u) ** .75) * (.85 + .3 * r.random()) + 8; s = 1 if u > 0 else -1; L *= 1 + .22 * r.normal() * (k in (0, nb - 1)); L = min(L, 238 + 9 * r.random()); y = y0 + r.normal() * 9 * (1 - f); droop = (.24 + .30 * r.random()) * L + 16 * (1 - f); th = (20 + 17 * (1 - f)) * (.8 + .4 * r.random()); x0 = cx + s * L * .10
                tip = (cx + s * L, y + droop); mid = (cx + s * L * .55, y + droop * .30); body = [(x0, y - th * .7), (mid[0], mid[1] - th * .55), tip, (mid[0], mid[1] + th * .95), (x0, y + th * 1.1)]
                bl = np.maximum(bl, mask(h, lambda p: (p.poly(body), [p.line([(mid[0] + s * L * q, mid[1] + droop * q * 1.2), (mid[0] + s * L * q - s * 5, mid[1] + droop * q * 1.2 + th * (.9 + .5 * r.random()))], 1, 3) for q in np.linspace(-.42, .36, 9)]))); sl = np.maximum(sl, mask(h, lambda p: p.poly([(x0, y - th * .72), (mid[0], mid[1] - th * .58), (tip[0] - s * 3, tip[1] - 2), (mid[0], mid[1] - th * .02), (x0, y - th * .1)])))
            bl[:, :512 * t + 4] = 0; bl[:, 512 * t + 508:] = 0; sl = blur(sl, 2.2) * ss(-.5, .6, noise(h, 5, 60, .9, f'fs{t}{i}', w) + .25); sh = np.maximum(sh * (1 - bl), 0) + bl * (.25 + .75 * ss(-30, 60, (np.arange(h)[:, None] - y))); sn = sn * (1 - bl) + sl * np.maximum(bl, .0); al = np.maximum(al, bl)
    nd = noise(h, 40, 300, .4, 'fnd', w, ax=2); im = mul(col, (1.25 - .75 * clip(sh)) * (1 + .22 * nd)); im = lerp(im, mul(flat('#b4c2cd', h, w), .92 + .10 * noise(h, 4, 90, .8, 'fsn', w)), clip(sn * 1.05)); edge = clip(al * 1.2 + .35 * nd * (blur(al, 3) * (1 - blur(al, 3)) * 4)); edge[:10] = 0; edge[:, :6] = 0; save('fir_snow', im, 'snow', 4, 256, alpha=(edge > .5) * 1., alevels=2, tile=False, sharp=.4, colors=32, fit=(4, 4))

def cloth():
    n = noise(W, 4, 120, .5, 'pl', ay=2); t = (X * 10) % 1; rib = np.sin(t * np.pi) ** .6; im = mul(flat('#22375e', W), .40 + .70 * rib); im = mul(im, 1 + .07 * n); im = lerp(im, C('#566a92'), ss(.5, 2.6, noise(W, 1, 6, 1.2, 'plw')) * .22); im = lay(im, '#8a7440', (np.abs(((X * 5) % 1) - .5) < .02) * 1., .5); save('plush_blue', im, 'fabric', .4, 128, cool=.03)
    im = grade(photo('velour_velvet', W, light=.5), .10, .5, '#26304a', .9, con=.02); save('wool_navy', im, 'fabric', .5, 64, colors=24)
    im = mul(flat('#26344e', W), 1 + .10 * noise(W, 60, 250, 0, 'cb') + .05 * noise(W, 2, 9, 1, 'cbw')); g = np.abs((X * 8) % 1 - .5) + np.abs((Y * 8) % 1 - .5); im = lay(im, '#8a7440', (g < .12) * 1., .45); im = lay(im, '#1a2438', (np.abs(g - .5) < .03) * 1., .6); save('carpet_blue', im, 'fabric', .8, 128, cool=.03)
    # frost: ferns from the lower edge and the corners, clear in the middle
    e = np.minimum(np.minimum(X, 1 - X) * 1.25, np.minimum(Y * 1.6, (1 - Y))); f = noise(W, 3, 120, .85, 'fr1') * .10 + np.abs(noise(W, 4, 60, .9, 'fr2', ax=.4, ay=3)) * .07; a = clip(1 - ss(.0, .20, e + f - .005)); a = clip(a * (.75 + .35 * ss(-1, 1.4, noise(W, 30, 240, .3, 'fr3')))); v = scratches(W, 90, 'fr4', length=.12, width=1.2) * ss(.05, .5, a); im = lerp(flat('#8ea6b8', W), C('#d2dee6'), clip(a + v)); save('frost_pane', im, 'glass', 1, 128, alpha=clip(a * .62 + v * .16), colors=24, tile=False)

def signs():
    im = np.zeros((W, W, 3)); names = [('0', 'PACKWAGEN', 'BAGGAGE'), ('1', 'BAHNPOST', 'MAIL'), ('2', 'LIEGEWAGEN', 'COUCHETTES'), ('3', 'SCHLAFWAGEN', 'SLEEPING CAR'), ('4', 'KÜCHE', 'KITCHEN'), ('5', 'SPEISEWAGEN', 'DINING CAR'), ('6', 'DIENST', 'STAFF ONLY'), ('7', 'SALON', 'PRIVATE')]
    def cell(img, i, bg, ink, draw_): x0, y0 = (i % 2) * 256, (i // 2) * 128; img[y0:y0 + 128, x0:x0 + 256] = C(bg); m = mask(W, lambda p: (p.rrect([(x0 + 8, y0 + 8), (x0 + 248, y0 + 120)], 8), p.rrect([(x0 + 12, y0 + 12), (x0 + 244, y0 + 116)], 6, 0))); img = lerp(img, C(ink), m); return lerp(img, C(ink), mask(W, lambda p: draw_(p, x0, y0)))
    for i, (n, a, b) in enumerate(names): im = cell(im, i, '#1e3560' if i in (3, 5, 7) else '#b9b39e' if i != 6 else '#7e2018', '#cfcab6' if i in (3, 5, 6, 7) else '#22262c', lambda p, x, y, n=n, a=a, b=b: (p.text(x + 44, y + 64, n, 84, 1), p.text(x + 160, y + 48, a, 28 if len(a) < 10 else 24, 1, 'narrow'), p.text(x + 162, y + 84, b, 22, 1, 'narrow')))
    chip = ss(1.9, 2.3, noise(W, 6, 90, .6, 'chip')); im = lerp(im, C('#1a1512'), chip); save('coach_plates', grime(im, .3, 'cpl'), 'metal', .4, 256, tile=False, colors=40, cool=.05)
    im = np.zeros((W, W, 3)); L = [('#b9b39e', '#22262c', 'NICHT HINAUSLEHNEN', 'DO NOT LEAN OUT'), ('#8c1f18', '#d8d0b8', 'NOTBREMSE', 'EMERGENCY BRAKE'), ('#b9b39e', '#22262c', 'WC', 'NICHT IM BAHNHOF'), ('#1e3560', '#cfcab6', 'NICHT RAUCHEN', 'NO SMOKING'), ('#b9b39e', '#8c1f18', 'TÜR SCHLIESSEN', 'SHUT THE DOOR'), ('#c0a53a', '#1c1a16', 'LEBENSGEFAHR', 'DANGER: OVERHEAD WIRE'), ('#b9b39e', '#22262c', 'NICHT ÖFFNEN', 'BEFORE THE TRAIN STOPS'), ('#1e3560', '#cfcab6', 'DIENSTABTEIL', 'CONDUCTOR')]
    for i, (bg, ink, a, b) in enumerate(L): im = cell(im, i, bg, ink, lambda p, x, y, a=a, b=b: (p.text(x + 128, y + 50, a, 24 if len(a) > 15 else 30 if len(a) > 9 else 38, 1, 'narrow'), p.text(x + 128, y + 88, b, 19, 1, 'narrow')))
    im = lerp(im, C('#1a1512'), ss(1.9, 2.3, noise(W, 6, 90, .6, 'chip2'))); save('coach_notices', grime(im, .3, 'cno'), 'metal', .4, 256, tile=False, colors=40, cool=.05)

def posters():
    """what hangs framed in the vestibules, eight upright sheets, four beside each other: arms of the railway, map of the line, fire rules, timetable, two advertisements, luggage rules, frontier"""
    im = np.zeros((W, W, 3)); cw, ch = 128, 256
    def sheet(i, bg, parts):
        nonlocal im; x0, y0 = (i % 4) * cw, (i // 4) * ch; im[y0:y0 + ch, x0:x0 + cw] = C(bg)
        for col, fn in parts: im = lerp(im, C(col), mask(W, lambda p: fn(p, x0, y0)))
    T = lambda x, y, t, s, f='narrow': (lambda p, a, b: p.text(a + x, b + y, t, s, 1, f))
    def many(*f): return lambda p, a, b: [g(p, a, b) for g in f]
    ln = lambda x0, y0, x1, y1, w: (lambda p, a, b: p.line([(a + x0, b + y0), (a + x1, b + y1)], 1, w)); box_ = lambda x0, y0, x1, y1: (lambda p, a, b: p.rect([(a + x0, b + y0), (a + x1, b + y1)])); pol = lambda *q: (lambda p, a, b: p.poly([(a + x, b + y) for x, y in q])); dot = lambda x, y, r: (lambda p, a, b: p.ell(a + x, b + y, r))
    shield = pol((34, 62), (94, 62), (94, 118), (82, 142), (64, 156), (46, 142), (34, 118)); inner = pol((39, 67), (89, 67), (89, 116), (78, 138), (64, 149), (50, 138), (39, 116))
    sheet(0, '#1b2a48', [('#c8a95a', many(shield, *[ln(64 - s * 32, 84 + k * 13, 64 - s * (58 - k * 5), 74 + k * 12, 5) for s in (-1, 1) for k in range(4)], T(64, 186, 'ALPENLAND', 19), T(64, 206, 'BAHNEN', 19), T(64, 232, '1871', 13, 'serif'))), ('#8c1f18', inner), ('#ddd6c0', pol((39, 122), (52, 98), (60, 108), (70, 84), (89, 118), (78, 138), (64, 149), (50, 138))), ('#c8a95a', many(ln(45, 132, 83, 132, 4), dot(64, 77, 6)))])
    st = [(20, 214), (34, 184), (58, 168), (62, 134), (88, 118), (84, 84), (106, 60)]
    sheet(1, '#cfc7ae', [('#9fae9a', many(pol((4, 250), (4, 190), (30, 150), (52, 205), (80, 160), (124, 230), (124, 250)))), ('#8a9c9a', many(pol((60, 60), (84, 28), (112, 66)), pol((14, 120), (34, 84), (56, 126)))), ('#8c1f18', many(*[ln(*a, *b, 4) for a, b in zip(st, st[1:])])), ('#22262c', many(*[dot(x, y, 4.5) for x, y in st], T(64, 14, 'STRECKENKARTE', 14), *[T(x + (22 if x < 70 else -24), y - 9, n, 8) for (x, y), n in zip(st, ('TAL', 'KLAMM', 'ACH', 'STEG', 'JOCH', 'FIRN', 'PASS'))]))])
    sheet(2, '#b9b39e', [('#8c1f18', many(box_(0, 0, 128, 44), pol((64, 62), (82, 92), (76, 112), (52, 112), (46, 92), (56, 84)))), ('#e8dfc4', many(T(64, 22, 'FEUER', 30), pol((64, 88), (71, 102), (66, 110), (60, 110), (56, 100)))), ('#22262c', many(T(64, 128, 'BEI BRAND IM ZUG', 12), *[ln(14, 146 + k * 12, 114 - (k * 23) % 34, 146 + k * 12, 3) for k in range(8)]))])
    sheet(3, '#d2cbb4', [('#1e3560', many(box_(0, 0, 128, 30), *[ln(6, 46 + k * 13, 122, 46 + k * 13, 1) for k in range(16)], ln(70, 40, 70, 244, 1), ln(96, 40, 96, 244, 1))), ('#e8dfc4', T(64, 15, 'NACHTZÜGE', 18)), ('#22262c', many(*[ln(10, 53 + k * 13, 40 + (k * 17) % 26, 53 + k * 13, 4) for k in range(15)], *[T(83, 53 + k * 13, f'{(20 + k // 2) % 24:02d}.{(k * 17) % 60:02d}', 9) for k in range(15)], *[T(109, 53 + k * 13, f'{(21 + k // 2) % 24:02d}.{(k * 23 + 8) % 60:02d}', 9) for k in range(15)]))])
    sheet(4, '#4f86a8', [('#e2a23c', dot(92, 52, 20)), ('#dfe6e8', many(pol((0, 190), (0, 130), (36, 74), (62, 122), (86, 90), (128, 150), (128, 190)))), ('#7c98a8', many(pol((36, 74), (62, 122), (50, 128), (40, 108), (34, 150), (22, 128)), pol((86, 90), (128, 150), (104, 150), (92, 116), (84, 134)))), ('#b0402c', many(box_(0, 190, 128, 256), ln(20, 176, 74, 140, 5), ln(28, 182, 82, 146, 5))), ('#f0e8d0', many(T(64, 212, 'WINTER', 26), T(64, 238, 'IM FIRNTAL', 17)))])
    sheet(5, '#b48a3c', [('#2c1c14', many(T(64, 26, 'SPEISEWAGEN', 17), pol((38, 92), (92, 92), (86, 138), (76, 146), (54, 146), (44, 138)), ln(92, 104, 104, 110, 6), ln(104, 110, 88, 126, 6), box_(30, 150, 100, 155), T(64, 188, 'KAFFEE', 24, 'serif'), T(64, 212, 'Suppe  Braten  Wein', 10, 'serif'), T(64, 236, '18 - 2 UHR', 15))), ('#e8dcc0', many(*[ln(52 + k * 12, 84, 56 + k * 12, 58, 3) for k in range(3)]))])
    sheet(6, '#aeb4ac', [('#22262c', many(T(64, 20, 'GEPÄCK', 22), box_(24, 60, 104, 116), ln(50, 60, 50, 48, 5), ln(78, 60, 78, 48, 5), ln(48, 47, 80, 47, 5), *[ln(14, 176 + k * 12, 114 - (k * 31) % 40, 176 + k * 12, 3) for k in range(6)])), ('#aeb4ac', many(ln(40, 60, 40, 116, 3), ln(88, 60, 88, 116, 3))), ('#8c1f18', many(ln(18, 126, 110, 50, 7), T(64, 150, 'NICHT IM GANG', 14)))])
    sheet(7, '#d6cfb8', [('#24603c', many(box_(0, 0, 128, 52), box_(0, 236, 128, 256))), ('#e8dfc4', many(T(64, 18, 'GRENZE', 24), T(64, 40, 'FRONTIER', 14))), ('#22262c', many(T(64, 74, 'PÄSSE BEREITHALTEN', 11), T(64, 92, 'PASSPORTS', 13), *[ln(12, 114 + k * 11, 116 - (k * 19) % 42, 114 + k * 11, 3) for k in range(10)]))])
    im = mul(im, 1 + .05 * noise(W, 2, 90, .8, 'pst')); im = lerp(im, C('#8a7a58'), clip(.10 + .10 * noise(W, 1, 7, 1, 'psy'))); save('coach_posters', grime(im, .25, 'cps'), 'paper', 1.2, 512, tile=False, colors=64, cool=.05)

def build(): walls(); doors(); skins(); roof(); fir(); cloth(); signs(); posters()
