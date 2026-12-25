"""python3 tools/hd-land/far.py <classic folder> <out folder>   Two ranges across the valley, with spurs and side valleys. The height of the skyline over every direction is that of classic, broken up."""
import sys, numpy as np
from ground import *
src, out = sys.argv[1:3]; CX, CZ, C = 45., 28., 1.; R = 235; n = 2 * R + 1; X, Z = np.meshgrid(np.arange(n) * C - R + CX, np.arange(n) * C - R + CZ); DX, DZ = X - CX, Z - CZ; r = np.hypot(DX, DZ); a = np.degrees(np.arctan2(DX, -DZ)) % 360
def skyline(names, bins=1440): # highest angle over each direction, seen from the middle of the yard at eye height
    best = np.full(bins, -90.)
    for nme in names:
        t = np.fromfile(f'{src}/{nme}.f32', np.float32).astype(float).reshape(-1, 3, 3)
        for u in np.linspace(0, 1, 40): # the upper edges
            for i, j in ((0, 1), (1, 2), (2, 0)): p = t[:, i] * (1 - u) + t[:, j] * u; dx, dz = p[:, 0] - CX, p[:, 2] - CZ; k = ((np.degrees(np.arctan2(dx, -dz)) % 360) * bins / 360).astype(int) % bins; np.maximum.at(best, k, np.degrees(np.arctan2(p[:, 1] - 1.6, np.hypot(dx, dz))))
    return best
bins = 1440; az = (np.arange(bins) + .5) * 360 / bins; out_h = []
for name, R0, wide, sd, rough in (('far_a', 105, 26, 201, .5), ('far_b', 165, 45, 231, .75)):
    sky = skyline([name]); have = sky > -89; idx = np.where(have)[0]; f = np.interp(az, az[idx], sky[idx], period=360); edge = smooth(14, 24, az) * (1 - smooth(265, 271, az)); th = np.radians(az)
    jag = fbm(np.cos(th) * 6 + 30, np.sin(th) * 6, sd, 3) * 1.1 + (ridged(np.cos(th) * 9 + 50, np.sin(th) * 9, sd + 3, 3) - .5) * 1.1 + fbm(np.cos(th) * 28, np.sin(th) * 28 + 4, sd + 5, 3) * .5 * (1 + fbm(np.cos(th) * 5, np.sin(th) * 5, sd + 6, 2)) + fbm(np.cos(th) * 90, np.sin(th) * 90 + 9, sd + 7, 2) * .14; f2 = f + rough * jag      # degrees
    ring = R0 * (1 + .10 * fbm(np.cos(th) * 2.2, np.sin(th) * 2.2, sd + 9, 3)); q = lambda v: np.interp(a, az, v, period=360); top = 1.6 + np.tan(np.radians(q(f2))) * q(ring); off = r - q(ring)
    spur = ridged(DX * .022 + sd, DZ * .022, sd + 1, 5); fine = ridged(DX * .07 + sd, DZ * .07, sd + 2, 4); near_ = np.clip(np.abs(off) / wide, 0, 3)
    H = top - np.abs(off) * np.where(off < 0, .62, .8) + (spur - .55) * 26 * np.clip(near_, 0, 1) * np.where(off < 0, 1, .5) + (fine - .5) * 6 * np.clip(near_ * 2, .0, 1); H, flow = rain(H, C, np.clip(near_ * 2.5, .1, 1), drops=160000, steps=90, seed=sd, limit=9)
    floor = -58 + 8 * fbm(DX * .02, DZ * .02, sd + 5, 3); H = np.where(q(edge) < .02, floor - 5, np.maximum(H, floor))
    # the crest again: whatever stands above the wanted skyline comes down, and the crest itself is lifted to it
    for _ in range(3):
        ang = np.degrees(np.arctan2(H - 1.6, r)); k = (a * bins / 360).astype(int) % bins; s = np.full(bins, -90.); band = np.abs(off) < wide * 1.2; np.maximum.at(s, k[band], ang[band]); s = np.interp(az, az[s > -89], s[s > -89], period=360); s = np.convolve(np.pad(s, 4, mode='wrap'), np.ones(9) / 9, 'valid'); want = np.convolve(np.pad(f2, 1, mode='wrap'), np.ones(3) / 3, 'valid'); H += np.tan(np.radians(q(want - s))) * r * np.exp(-(off / wide) ** 2) * q(edge)
    out_h.append((H, off)); s = np.full(bins, -90.); np.maximum.at(s, k, np.degrees(np.arctan2(H - 1.6, r))); w = (az > 26) & (az < 262); print(name, 'skyline off by, degrees: middle', np.abs((s - f)[w]).mean().round(2), 'worst', np.abs((s - f)[w]).max().round(2))
(A, oA), (B, oB) = out_h; np.savez(f'{out}/far.npz', A=A, B=B, X=X, Z=Z, r=r, a=a)
parts = []
for name, H, off in (('far_a', A, oA), ('far_b', B, oB)):
    seen = (H > -50) & (r > 62) & (off < 10); # nobody sees the back
    s = smooth(-12, 22, H + (6 if name == 'far_a' else 0) + 7 * fbm(DX * .03, DZ * .03, 77, 4)); W = blur(H, 1.6) + .9 * s - 1.3 + 1.6 * fbm(DX * .05, DZ * .05, 78, 4) + .7 * fbm(DX * .19, DZ * .19, 79, 3); hol = hollow(H, C, (4, 12, 30)) ** .45; N = normals(H, C)
    parts.append((name, 'rock_c', grid(X, H, Z, seen, N, .72 * hol)));  parts.append((name + '_snow', 'snow', grid(X, W, Z, seen & (W > H - .3) & (H > -14), normals(W, C), .66 * hol ** .7 * .85)))
save(f'{out}/far', parts)
