"""python3 tools/hd-land/m2.py <classic folder> <out folder>   The mountain round the radar station: near slopes (rock, scree, snow) and two far ranges.
Starts from the classic heights, so that the skyline and the foot of the slopes stay where they are."""
import sys, numpy as np
from ground import *; from ground import _h
src, out = sys.argv[1:3]; T = lambda n: np.fromfile(f'{src}/{n}.f32', np.float32).astype(float)
C = .25; X0, X1, Z0, Z1 = -26, 96, -35, 84; m, n = int((X1 - X0) / C) + 1, int((Z1 - Z0) / C) + 1; X, Z = np.meshgrid(X0 + np.arange(m) * C, Z0 + np.arange(n) * C)
parts = {k: raster(T(k), X0, Z0, C, n, m) for k in ('north', 'west', 'south', 'cliff', 'east')}
flat = np.fmax.reduce(list(parts.values())); YARD = [(0, 0, 68, 46), (9, 46, 44, 50), (44, 46, 68, 56), (-.4, 45.9, 9.2, 58)]
def away(x0, z0, x1, z1): return np.hypot(np.maximum(np.maximum(x0 - X, X - x1), 0), np.maximum(np.maximum(z0 - Z, Z - z1), 0))
d = np.minimum.reduce([away(*r) for r in YARD]); inside = d <= 0
base = fill(np.where(np.isnan(flat) & (d < 1.2) & ~inside, -.35, np.where(inside & np.isnan(flat), -.6, flat)), 2.6, C)
# the facets go, the shape stays
soft_ = blur(base, 1.1 / C); g = smooth(.8, 5, d); H = base * (1 - g) + soft_ * g; mount = (Z < 1) | (X < 1); road = 1 - smooth(3.2, 5.5, np.abs(Z - 27.5)) * 1.; road = np.where(X > 66, road, 0)
wx, wz = X + 1.6 * fbm(X * .16, Z * .16, 5, 3), Z + 1.6 * fbm(X * .16 + 9, Z * .16, 6, 3)
# spurs and gullies running down, coarse and fine; beds of rock that dip to the north-east and stand out as ledges; broken faces
crease = ridged(wx * .085, wz * .085, 11, 4) - .42; H += g * (1 - road) * (crease * 3.2 + fbm(wx * .3, wz * .3, 21, 4) * .9)
bed = 1.7; s = (H + X * .22 - Z * .14 + 1.1 * fbm(X * .11, Z * .11, 31, 3)) / bed; f = s - np.floor(s); led = (smooth(.3, .72, f) - f) * bed; bare = smooth(-.12, .3, fbm(X * .07 + 4, Z * .07, 41, 3) + .1); H += led * bare * smooth(1.5, 6, d) * .85 * (1 - road)
b1, c1 = blocks(wx * .55, wz * .55, 51, .8); b2, c2 = blocks(wx * 1.35 + 7, wz * 1.35, 61, .7); k = smooth(1.2, 4, d) * (1 - road); H += k * ((b1 * .62 - (1 - c1) * .1) * (.35 + .65 * bare) + b2 * .2 * (.4 + .6 * bare))
H, flow = rain(H, C, np.clip(k * (1.1 - .5 * bare), 0, 1), drops=130000, steps=80, seed=3, limit=1.6)
H += blur(base - H, 2.4 / C) * g * (1 - road)     # whatever that did to the great shape is taken back: the skyline stays
H = np.where(np.isnan(flat) & ~inside, np.minimum(H, base + .6), H)
# scree: what came down lies in fans at the mouths of the gullies, thick in some places, a few stones in others, and thins out over the edge of the yard
inner = within(inside, C, 3); e = np.where(inside, -inner, d) # distance from the edge, negative in the yard
mouth = smooth(-.25, .3, fbm(X * .085, Z * .085, 71, 3) + .5 * np.clip(blur(flow, 1.5 / C) / (np.percentile(flow, 97) + 1e-9), 0, 1) - .1); foot = .35 + .75 * mouth + .35 * fbm(X * .45, Z * .45, 83, 3) + .3 * fbm(X * 1.1, Z * 1.1, 84, 3)
along = np.where(-X > -Z, Z, X); runs = .6 * noise(along * .75, e * .16, 201) + .4 * noise(along * 1.9 + 7, e * .3, 203)       # what slides down lies in runs, coarse beside fine
# frost breaks it after the water: hard faces and ledges with sharp edges, down to the size of a chair
b3, c3_ = blocks(wx * .8 + 3, wz * .8, 131, .9); b4, c4 = blocks(wx * 1.9 + 1, wz * 1.9 + 5, 141, .9); b5, _ = blocks(X * 3.6, Z * 3.6, 151, .8); hard = k * (.3 + .7 * bare); H += hard * (b3 * .5 - (1 - c3_) * .12 + b4 * .3 - (1 - c4) * .07 + b5 * .11)
s = (H + X * .22 - Z * .14 + .5 * fbm(X * .2, Z * .2, 33, 3)) / .62; f = s - np.floor(s); H += (smooth(.38, .62, f) - f) * .62 * bare * k * .55
crest_ = smooth(-3.2, -1.2, base - highest(base, C, 5)); most = .5 + 1.3 * (1 - crest_); up = H - base; H = np.where(up > most, base + most + (up - most) * .3, H)     # crests stay near the classic ones: men are seen against them
near = smooth(.2, 4, e); H = np.where(np.isnan(flat) & inside, H, base + np.minimum(H - base, .25 + 9 * near) * near)  # what the water dropped at the edge would stand there as a step
H += g * (1 - road) * (1 - crest_) * smooth(1.5, 5, d) * ((ridged(wx * .16 + 3, wz * .16, 211, 4) - .45) * 1.5 + b1 * .55 + b3 * .3)     # below the crests it may be wilder
H -= (.22 + .5 * mouth) * smooth(-.7, .8, e) * (1 - smooth(1.5, 3.5 + 5 * mouth, e)) * (1 - road)                                      # the rock steps back behind it
heap, crack = blocks(X * 1.9 + .4 * fbm(X, Z, 5, 2), Z * 1.9, 95, .6); peb, c3 = blocks(X * 4.3, Z * 4.3, 91, .6); stones = (heap * .15 - (1 - crack) * .05) * smooth(-.1, .8, e) + (peb * .05 - (1 - c3) * .015) * smooth(-.4, .4, e)
crest = (.22 + 2.9 * mouth ** 1.3) * np.clip(1 + .55 * fbm(along * .5, e * .1 + 3, 207, 3) + .3 * runs, .35, 1.7); r_ = np.maximum(e + foot, -.5) * .6; S = crest * (1 - np.exp(-np.maximum(r_, 0) / crest)) + .10 * np.maximum(e, 0) + np.minimum(r_, 0) + stones + (.1 * fbm(X * .6, Z * .6, 81, 4) + .24 * runs + .13 * fbm(X * 1.4, Z * 1.4, 85, 3)) * smooth(0, 1.5, e)
back = 1.5 * np.clip(noise(along * .42, X * 0 + 2.5, 231) + .5 * noise(along * 1.3, X * 0 + 7.5, 233) + .15, 0, .8); S = np.minimum(S, .045 + .02 * peb + np.maximum(e + .3 - back, 0) * 1.1 + np.maximum(e - back, 0) * 9); S = np.where(inner > 2, -.3, np.where(inner > .8, np.maximum(S, .05 + .02 * peb), S))     # where a man can walk it is no more than a skin of small stones
S = np.minimum(S, base + .3 + .25 * mouth)      # where the mountain falls away it falls too
S = np.where((road > .55) & (X > 67), base + .05 + .05 * fbm(X * .8, Z * .8, 99, 3), S)
closed = e < .25 + 1.3 * mouth + .5 * fbm(X * .5, Z * .5, 87, 3) - np.where(X < 12, 3 * smooth(42.6, 44.6, Z), 0); H = np.where(closed, np.minimum(H, S - .1), H)      # no strip of bare rock between the stones and the yard
shade_ = inside & (highest(np.where(np.isnan(flat), -9, flat), C, .3) > -.06); S = np.where(shade_, np.maximum(S, .06 + .035 * peb), S)     # the classic slope lay here: the floor below has no light
S = np.where((Z > 55.4) & (X > 43), H - 1, S); S = np.where((X < 9.4) & (Z > 45), H - 1, S); S = np.where((Z > 48.5) & (X < 45.5), H - 1, S); H = np.where(inside & np.isnan(flat), -.6, H)
# old wet snow: smooth where it lies, in gullies and on ledges, more higher up, none on what is steep or washed
top = np.maximum(H, S); high = smooth(3, 14, top); cover = blur(top, 1.5 / C) - .27 + .42 * high + .62 * fbm(X * .1 + 3, Z * .1, 111, 3) - .14 * smooth(.9, 1.8, np.hypot(*np.gradient(blur(top, 1 / C), C)))
W = np.where((d > 2.5) & mount, cover, top - 1); W = np.where((X > 68) & (d > 6), cover - .15, W); W = np.where((Z > 48) & (X > 0), top - 1, W); W = np.minimum(W, top + .8); W = np.where(np.isnan(flat), np.minimum(W, base + .7), W)
# no needles, and nothing higher than the classic skyline, seen from all over the yard, by more than about half a degree
H = np.where(d > 0, np.minimum(H, blur(H, .7 / C) + .3 + .35 * smooth(6, 14, d)), H)
def dots(t): t = t.reshape(-1, 3, 3); u = np.random.default_rng(1).dirichlet((.6, .6, .6), (len(t), 60)); return np.einsum('tkc,tnk->tnc', t, u).reshape(-1, 3)
more = np.concatenate([dots(T('far_a')), dots(T('far_b'))]); roof = np.full(H.shape, 1e9); notch = np.clip(.3 + .75 * blocks(X * .55, Z * .55, 303, .7)[0] + .45 * blocks(X * 1.5, Z * 1.5, 305, .8)[0], -.7, .85)
for eye in [(x, 1.62, z) for x in (4, 14, 26, 38, 50, 62) for z in (4, 14, 25, 36, 44)] + [(4.2, 2.95, 57), (57, 1.7, 53), (28, 3.8, 9), (12, 3.8, 9), (49, 7.6, 33)]:
    a_ = skyline(flat, X, Z, more, eye); a_ = np.maximum.reduce([a_, np.roll(a_, 1), np.roll(a_, -1)]); dx, dz = X - eye[0], Z - eye[2]; r_e = np.hypot(dx, dz); k_ = (np.degrees(np.arctan2(dx, -dz)) % 360 * 2).astype(int) % 720
    roof = np.minimum(roof, np.where((r_e > 5) & (d > 1), eye[1] + np.tan(np.radians(np.maximum(a_[k_], 0) + notch)) * r_e, 1e9))
H, W = np.minimum(H, roof), np.minimum(W, roof - .1)
# stones that came down later lie on it
i_, j_ = np.floor(X / 2.3), np.floor(Z / 2.3); far_ = np.hypot(X - (i_ + .2 + .6 * _h(i_, j_, 5)) * 2.3, Z - (j_ + .2 + .6 * _h(i_, j_, 6)) * 2.3); big = .3 + .5 * _h(i_, j_, 7) ** 2; lie = (_h(i_, j_, 8) < .3) & (W > top + .1) & (far_ < big); H = np.where(lie, W + (big * .6) * np.sqrt(np.maximum(1 - (far_ / big) ** 2, 0)) + .1 * b5 - .06, H); top = np.maximum(H, S)
np.savez(f'{out}/near.npz', H=H, S=S, W=W, e=e, d=d, base=base, X=X, Z=Z); print('snow share', np.mean((W > top)[mount & (d > 2)]).round(2), 'scree share', np.mean((S > H)[(d > 0) & (d < 8)]).round(2))
rk = .70 + .34 * (noise(X * .3, Z * .3, 7) * .5 + .5) + .16 * fbm(X * .07, Z * .07, 9, 3) + .1 * b1; wash = smooth(.4, 2.5, flow / (np.percentile(flow, 95) + 1e-9)); hol = hollow(top, C); own = lambda K: np.clip(hollow(K, C, (1, 3)) ** .45, .35, 1)
use = (d > 0) | ~np.isnan(flat); field = lambda K, mask, tint, deep=0.: grid(X, K, Z, mask, normals(K, C), tint, deep)
over = lambda K, *o: K > np.maximum.reduce(o) - .06
P = [('rock', 'rock_c', field(H, use & (H > S - .5) & (H > W - .9), rk * hol ** .45 * (1 - .16 * wash))), ('scree', 'gravel_b#scree', field(S, over(S, H) & (e > -2.1), (.46 + .3 * peb + .3 * heap + .22 * fbm(X * .35, Z * .35, 88, 3) + .24 * runs * smooth(-.3, .8, e)) * hol ** .35, np.where(e > .1, np.where(closed, .6, np.clip(S - H, 0, .6)), np.where(shade_, .6, np.clip((e + 1.45 + .8 * fbm(X * .7, Z * .7, 89, 3)) * .5, 0, .6))))), ('snow', 'snow#drift', field(W + .13, over(W, H, S), .60 * hol ** .3 * (.94 + .1 * noise(X * .5, Z * .5, 8)), np.clip(W - top, 0, .6)))]
# loose rock at the foot of the slopes: few big pieces, many small ones, most of them below the gullies; none where a man can walk
r = np.random.default_rng(12); near_ = np.minimum.reduce; heaps, shades = [], []; n_ = 0
thick_ = smooth(-.25, .35, fbm(X * .4, Z * .4, 221, 3) + .3 * runs)      # they lie in groups
steep = normals(blur(np.maximum(H, S), .5 / C), C)[..., 1]
while n_ < 5200:
    x, z = r.uniform(-9, 78), r.uniform(-9, 57); low = n_ >= 2700      # the second lot lies along the foot, small
    if low: x, z = (r.uniform(-2.2, 1.7), r.uniform(0, 44)) if r.uniform() < .42 else (r.uniform(0, 67), r.uniform(-2.2, 1.6))
    i, j = int((x - X0) / C), int((z - Z0) / C); size = min(.34 if low else .95, (.05 if low else .062) * r.uniform(.006, 1) ** -.58); q = e[j, i]
    if q < size * 1.55 + .15 and (size > .085 or q < -1.8 or r.uniform() > np.exp(min(q, 0) * 1.3) or not (x < 1.9 or z < 1.7) or z > 44.5 or x > 66): continue
    if r.uniform() > (.3 + .7 * thick_[j, i] if low else .12 + .88 * thick_[j, i]) or q > 9 or (z > 44 and x < 60) or (x > 66 and abs(z - 27.5) < 6) or r.uniform() > np.exp(-max(0, q - 1.5) / 2.2) * (1 if low else .25 + .75 * mouth[j, i]): continue
    if q > .1 and steep[j, i] < (.84 if size > .3 else .78 if size > .12 else .68) or q > .1 and H[j, i] > S[j, i] + .05 and r.uniform() < .55: continue      # it would have rolled on
    t = stone(r, size, 2 if size > .42 else 1 if size > .12 else 0); y = max(H[j, i], S[j, i]) if q > .1 else .045; t = t + (x, y + size * (r.uniform(.05, .3) if q > .1 else .1), z); 
    if ((t[..., 0] > 0) & (t[..., 2] > 0) & (t[..., 0] < 68) & (t[..., 1] > (.13 if q < .1 else .2))).any(): continue      # reaches over the edge
    heaps.append(t); shades.append(np.full(len(t), r.uniform(.62, 1.05))); n_ += 1
P.append(('stones', 'rock_c', pile(np.concatenate(heaps), np.concatenate(shades))))
save(f'{out}/near', P)
