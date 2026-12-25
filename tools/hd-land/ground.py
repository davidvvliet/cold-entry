"""Tools for landscape as height fields: noise, water, scree, snow. Only numpy. Everything is made from numbers here; no scans, no maps of real places."""
import numpy as np

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def _h(i, j, s): n = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 0xffffff
def noise(x, y, s=0):
    """gradient noise, about -1..1"""
    i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; a, b = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10)
    def g(p, q): t = _h(i + p, j + q, s) * 2 * np.pi; return np.cos(t) * (u - p) + np.sin(t) * (v - q)
    return ((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b) * 1.5
def fbm(x, y, s=0, o=5, k=.5, l=2.03):
    r, a, t = 0, 1, 0
    for n in range(o): r = r + a * noise(x, y, s + n * 17); t += a; a *= k; x, y = x * l + 3.7, y * l + 1.9
    return r / t
def ridged(x, y, s=0, o=5, k=.55):
    """sharp crests, round valleys: 0..1"""
    r, a, t, w = 0, 1, 0, 1
    for n in range(o): q = (1 - np.abs(noise(x, y, s + n * 17))) ** 2; r = r + a * q * w; w = np.clip(q * 1.6, 0, 1); t += a; a *= k; x, y = x * 2.07 + 5.1, y * 2.07 + 2.3
    return r / t
def blocks(x, y, s=0, tilt=.5):
    """broken rock: every cell a face with a slope and a height of its own; second value: distance to the crack, 0..1"""
    i, j = np.floor(x), np.floor(y); d1 = np.full(x.shape, 9.); d2 = d1.copy(); best = np.zeros(x.shape)
    for p in (-1, 0, 1):
        for q in (-1, 0, 1):
            a, b = i + p, j + q; cx, cy = a + .1 + .8 * _h(a, b, s), b + .1 + .8 * _h(a, b, s + 1); dx, dy = x - cx, y - cy; d = np.hypot(dx, dy)
            f = (_h(a, b, s + 2) - .5) + ((_h(a, b, s + 3) - .5) * dx + (_h(a, b, s + 4) - .5) * dy) * 2 * tilt; n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); best = np.where(n, f, best); d1 = np.where(n, d, d1)
    return best, np.clip((d2 - d1) * 3, 0, 1)
def blur(a, r):
    """gaussian of `r` cells"""
    n = int(np.ceil(r * 3)); k = np.exp(-.5 * (np.arange(-n, n + 1) / r) ** 2); k /= k.sum()
    for ax in (0, 1): p = np.pad(a, [(n, n) if q == ax else (0, 0) for q in (0, 1)], mode='edge'); a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, p)
    return a
def sample(H, x, y):
    n, m = H.shape; x = np.clip(x, 0, m - 1.001); y = np.clip(y, 0, n - 1.001); i, j = x.astype(int), y.astype(int); u, v = x - i, y - j
    return (H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v
def rain(H, cell, where, drops=60000, steps=70, batch=4000, seed=1, bite=.35, settle=.3, carry=3., inertia=.25, limit=None):
    """Water runs down, takes rock where it is quick and leaves it where it slows. H in metres. `where`: 0..1 how much the ground gives way. Returns the new ground and how much water ran over each point."""
    r = np.random.default_rng(seed); H = H.copy() / cell; H0 = H.copy(); n, m = H.shape; flow = np.zeros_like(H)
    for _ in range(drops // batch):
        x, y = r.uniform(1, m - 2, batch), r.uniform(1, n - 2, batch); vx = np.zeros(batch); vy = vx.copy(); v = np.ones(batch); w = v.copy(); s = np.zeros(batch); on = np.ones(batch, bool)
        for _ in range(steps):
            i, j = x.astype(int), y.astype(int); u, t = x - i, y - j; a, b, c, d = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]; gx = (b - a) * (1 - t) + (d - c) * t; gy = (c - a) * (1 - u) + (d - b) * u; h = (a * (1 - u) + b * u) * (1 - t) + (c * (1 - u) + d * u) * t
            vx = vx * inertia - gx * (1 - inertia); vy = vy * inertia - gy * (1 - inertia); l = np.hypot(vx, vy) + 1e-9; vx /= l; vy /= l; x2, y2 = x + vx, y + vy; on &= (x2 > 1) & (x2 < m - 2) & (y2 > 1) & (y2 < n - 2); x2 = np.where(on, x2, x); y2 = np.where(on, y2, y); dh = sample(H, x2, y2) - h
            cap = np.maximum(-dh, .01) * v * w * carry; put = np.where(dh > 0, np.minimum(dh, s), np.where(s > cap, (s - cap) * settle, -np.minimum((cap - s) * bite, np.maximum(-dh, 0) * .6))) * on; k = where[j, i]; put = np.where(put < 0, put * k, put); s -= put
            for p, q, f in ((0, 0, (1 - u) * (1 - t)), (1, 0, u * (1 - t)), (0, 1, (1 - u) * t), (1, 1, u * t)): np.add.at(H, (j + q, i + p), put * f); np.add.at(flow, (j + q, i + p), w * f * on)
            v = np.sqrt(np.maximum(v * v - dh * 1.2, .01)).clip(0, 4); w *= .985; x, y = x2, y2
        if limit is not None: H = np.clip(H, H0 - limit / cell, H0 + limit / cell)
    return H * cell, flow
def slip(H, cell, angle, n=60, where=1.):
    """Loose ground slides until nothing is steeper than `angle` degrees."""
    t = np.tan(np.radians(angle)) * cell; H = H.copy()
    for _ in range(n):
        D = np.zeros_like(H)
        for ax in (0, 1): d = np.diff(H, axis=ax); e = np.sign(d) * np.maximum(np.abs(d) - t, 0) * .22 * where; lo = [slice(None)] * 2; hi = [slice(None)] * 2; lo[ax] = slice(0, -1); hi[ax] = slice(1, None); D[tuple(lo)] += e; D[tuple(hi)] -= e
        H += D
    return H
def raster(tris, x0, z0, cell, n, m):
    """Highest height of a set of triangles over a grid, nan where there is none."""
    H = np.full((n, m), np.nan)
    for A, B, C in tris.reshape(-1, 3, 3):
        lo = np.minimum(np.minimum(A, B), C); hi = np.maximum(np.maximum(A, B), C); i0, i1 = max(0, int(np.ceil((lo[0] - x0) / cell))), min(m - 1, int((hi[0] - x0) / cell)); j0, j1 = max(0, int(np.ceil((lo[2] - z0) / cell))), min(n - 1, int((hi[2] - z0) / cell))
        if i1 < i0 or j1 < j0: continue
        X, Z = np.meshgrid(x0 + np.arange(i0, i1 + 1) * cell, z0 + np.arange(j0, j1 + 1) * cell); det = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2])
        if abs(det) < 1e-9: continue
        u = ((B[2] - C[2]) * (X - C[0]) + (C[0] - B[0]) * (Z - C[2])) / det; v = ((C[2] - A[2]) * (X - C[0]) + (A[0] - C[0]) * (Z - C[2])) / det; w = 1 - u - v; ok = (u > -1e-6) & (v > -1e-6) & (w > -1e-6); y = np.where(ok, u * A[1] + v * B[1] + w * C[1], np.nan); q = H[j0:j1 + 1, i0:i1 + 1]; q[:] = np.fmax(q, y)
    return H
def fill(H, fall, cell):
    """Where there is no ground, go on from the nearest ground, falling by `fall` metres a metre."""
    H = H.copy(); 
    while np.isnan(H).any():
        P = np.pad(H, 1, constant_values=np.nan); S = np.stack([P[1:-1, :-2], P[1:-1, 2:], P[:-2, 1:-1], P[2:, 1:-1]]); ok = ~np.isnan(S); c = ok.sum(0); a = np.where(ok, S, 0).sum(0) / np.maximum(c, 1); H = np.where(np.isnan(H) & (c > 0), a - fall * cell, H)
    return H
def highest(H, cell, reach):
    """The highest ground within `reach` metres, in a square."""
    n = int(reach / cell); P = H.copy()
    for ax in (0, 1):
        Q = P.copy()
        for k in range(1, n + 1):
            a = [slice(None)] * 2; b = [slice(None)] * 2; a[ax] = slice(k, None); b[ax] = slice(None, -k); Q[tuple(b)] = np.maximum(Q[tuple(b)], P[tuple(a)]); Q[tuple(a)] = np.maximum(Q[tuple(a)], P[tuple(b)])
        P = Q
    return P
def within(inside, cell, reach):
    """How far a place is from the edge of a region, seen from inside, up to `reach` metres."""
    n = int(reach / cell); P = np.pad(~inside, n); o = np.full(inside.shape, float(reach)); h, w = inside.shape
    for j in range(-n, n + 1):
        for i in range(-n, n + 1): r = np.hypot(i, j) * cell; o = np.where(P[n + j:n + j + h, n + i:n + i + w] & (r < o), r, o)
    return np.where(inside, o, 0)
def normals(H, cell): gz, gx = np.gradient(H, cell); l = np.sqrt(gx * gx + 1 + gz * gz); return np.stack([-gx / l, 1 / l, -gz / l], -1)
def hollow(H, cell, radii=(1, 3, 8)):
    """0 deep in a gully, 1 in the open: stands in for the light that the rock itself keeps out."""
    o = np.ones_like(H)
    for r in radii: d = (blur(H, r / cell / 2) - H) / r; o *= 1 - .55 * smooth(.02, .6, d)
    return o
def calm(t, of):
    """Brightness around 1, as the game wants it: it raises it to the power 2.2, so relief must be drawn lightly."""
    return np.clip((t / np.median(of)) ** .55, .62, 1.18)
def grid(X, H, Z, mask, N, tint, deep=0.):
    """Triangles of a height field where a corner is wanted; the shorter diagonal, so that crests stay sharp. `deep`: how thick it lies there, in metres (snow)."""
    n, m = H.shape; tint = calm(np.broadcast_to(tint, H.shape), np.broadcast_to(tint, H.shape)[mask]); I = np.arange(n * m).reshape(n, m); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]; q = (mask[:-1, :-1] | mask[:-1, 1:] | mask[1:, 1:] | mask[1:, :-1]); f = np.abs(H[:-1, :-1] - H[1:, 1:]) < np.abs(H[:-1, 1:] - H[1:, :-1])
    t = np.where(f[..., None], np.stack([a, d, c, a, c, b], -1), np.stack([a, d, b, b, d, c], -1))[q].reshape(-1); u, k = np.unique(t, return_inverse=True)
    return np.concatenate([np.stack([X.ravel()[u], H.ravel()[u], Z.ravel()[u]], 1), N.reshape(-1, 3)[u], np.broadcast_to(tint, H.shape).reshape(-1)[u][:, None], np.broadcast_to(deep, H.shape).reshape(-1)[u][:, None]], 1).astype(np.float32), k.astype(np.uint32)
def ball(n):
    """A round body of triangles, 20 * 4^n of them."""
    p = (1 + 5 ** .5) / 2; V = [(-1, p, 0), (1, p, 0), (-1, -p, 0), (1, -p, 0), (0, -1, p), (0, 1, p), (0, -1, -p), (0, 1, -p), (p, 0, -1), (p, 0, 1), (-p, 0, -1), (-p, 0, 1)]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; T = np.array([[V[i] for i in f] for f in F], float)
    for _ in range(n): a, b, c = T[:, 0], T[:, 1], T[:, 2]; d, e, f = (a + b) / 2, (b + c) / 2, (c + a) / 2; T = np.concatenate([np.stack(q, 1) for q in ((a, d, f), (d, b, e), (f, e, c), (d, e, f))])
    return T / np.linalg.norm(T, axis=2, keepdims=True)
def stone(r, size, n):
    """A broken stone: a round body with flat faces struck off it. Triangles, flat side down as it would come to rest."""
    T = ball(n) * 1.25
    for _ in range(int(r.integers(9, 15))): v = r.normal(size=3); v /= np.linalg.norm(v); d = (T @ v) - r.uniform(.62, .95); T = T - np.maximum(d, 0)[..., None] * v
    T = T * r.uniform((.8, .5, .6), (1.2, .8, 1)); a, t = r.uniform(0, 6.28), r.normal(0, .22); c, s = np.cos(a), np.sin(a); T = T @ np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]) @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); return T * size
def pile(T, tint):
    """Triangles with flat faces, as grid() returns them but without normals: "flat" in the recipe tells the game to work them out."""
    tint = calm(tint, tint); l = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); T, tint = T[l > 1e-6], tint[l > 1e-6]; V = np.concatenate([T.reshape(-1, 3), np.tile((0, 1, 0), (len(T) * 3, 1)), np.repeat(tint, 3)[:, None], np.zeros((len(T) * 3, 1))], 1).round(4).astype(np.float32); u, k = np.unique(V, axis=0, return_inverse=True); return u, k.reshape(-1).astype(np.uint32)
def skyline(H, X, Z, more, eye, bins=720):
    """The highest angle in every direction from `eye`, in degrees: of a height field and of further points."""
    s = np.full(bins, -90.); P = np.concatenate([np.stack([X, H, Z], -1).reshape(-1, 3), more]); P = P[~np.isnan(P[:, 1])]; dx, dz = P[:, 0] - eye[0], P[:, 2] - eye[2]; r = np.hypot(dx, dz); q = r > 2; k = (np.degrees(np.arctan2(dx, -dz)) % 360 / 360 * bins).astype(int) % bins; np.maximum.at(s, k[q], np.degrees(np.arctan2(P[q, 1] - eye[1], r[q]))); return s
def save(path, parts):
    import json; json.dump([dict(name=n, mat=m, v=len(v), i=len(i)) for n, m, (v, i) in parts], open(path + '.json', 'w'))
    with open(path + '.raw', 'wb') as f: [(f.write(v.tobytes()), f.write(i.tobytes())) for _, _, (v, i) in parts]
    print({n: f'{len(i) // 3:,} triangles' for n, _, (v, i) in parts})
