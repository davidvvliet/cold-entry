"""Blood: a sheet of 4 x 4 marks on walls and floors (blood_spat) and one of 2 x 2 clouds and drops in the air (blood_mist). Painted here from drops thrown at a surface, no photographs.
blood_spat, read like a page: row 1 thrown at it from straight ahead; row 2 thrown at a slant, flying to the right; row 3 from close by (2), runs down a wall (2); row 4 smears of something dragged (2),
four round drops, four slanting drops flying to the right. The game knows this layout: src/blood.ts."""
from lib import *
def cell(n): return np.zeros((n, n))
def drop(H, x, y, r, asp=1., ang=0., k=1.):
    """a dome of fluid: where domes touch they add up and run together"""
    n = H.shape[0]; R = r * asp + 2; x0, x1, y0, y1 = int(max(0, x - R)), int(min(n, x + R + 1)), int(max(0, y - R)), int(min(n, y + R + 1))
    if x0 >= x1 or y0 >= y1: return
    X, Y = np.meshgrid(np.arange(x0, x1) + .5 - x, np.arange(y0, y1) + .5 - y); c, s = np.cos(ang), np.sin(ang); u = (X * c + Y * s) / (r * asp); v = (Y * c - X * s) / r
    H[y0:y1, x0:x1] += np.maximum(0, 1 - u * u - v * v) * r * k
def thrown(H, r, x, y, s, ang, asp):
    """one drop that arrives at a slant: a long body, a tail that thins out, now and then a bead beyond it"""
    drop(H, x, y, s, asp, ang); t = s * asp; c, q = np.cos(ang), np.sin(ang)
    if asp > 1.25:
        L = s * asp * (.8 + 1.6 * r.random()); m = 9
        for i in range(m): f = (i + 1) / m; drop(H, x + c * (t * .55 + L * f), y + q * (t * .55 + L * f), max(.5, s * .55 * (1 - f) ** 1.2), 1.7, ang, .8)
        if r.random() < .45: d = t * .55 + L * (1.25 + .5 * r.random()); drop(H, x + c * d, y + q * d, max(.7, s * (.16 + .16 * r.random())), 1.5, ang)
    elif s > 5:   # a heavy round drop splashes: small teeth round the rim
        for a in r.random(int(3 + s * .25)) * 6.283: d = s * (.93 + .16 * r.random()); drop(H, x + np.cos(a) * d, y + np.sin(a) * d, max(.6, s * .11 * (.5 + r.random())), 1.5, a)
def size(r, lo, hi, p=3.2): return lo + (hi - lo) * r.random() ** p   # many small ones, few large ones
def front(n, seed, core=.05, dense=1.):
    H = cell(n); r = rng(seed); z = n / 512; cx, cy = n * (.5 + r.normal() * .02), n * (.5 + r.normal() * .02); lobes = r.random(5) * 6.283
    for _ in range(int(30 * dense)): a, d = r.random() * 6.283, abs(r.normal()) * 1.5 * core * n; drop(H, cx + np.cos(a) * d, cy + np.sin(a) * d, z * size(r, 3, 17 * dense, 2.), 1 + .5 * r.random(), a, .55)
    for _ in range(int(16 * dense)):   # fluid pressed outwards in fingers
        a = lobes[r.integers(5)] + r.normal() * .35; L = n * core * (1.2 + 2.6 * r.random()); w = z * (2 + 5 * r.random()); m = int(L / (w * .7)) + 2
        for i in range(m): f = i / m; drop(H, cx + np.cos(a) * L * f, cy + np.sin(a) * L * f, w * (1 - .75 * f), 1.6, a, .5)
        if r.random() < .6: drop(H, cx + np.cos(a) * L * 1.12, cy + np.sin(a) * L * 1.12, w * .7, 1.2, a)
    for _ in range(int(620 * dense)):
        a = (lobes[r.integers(5)] + r.normal() * .5) if r.random() < .55 else r.random() * 6.283; d = n * min(.455, .03 + abs(r.normal()) * .175); s = z * size(r, .55, 7.5 * (1.25 - d / n * 1.7), 5.); thrown(H, r, cx + np.cos(a) * d, cy + np.sin(a) * d, s, a, 1 + .9 * d / n * (r.random() + .5) * 2)
    return H
def slant(n, seed):
    H = cell(n); r = rng(seed); z = n / 512; ox, oy = n * .10, n * .5; ways = r.normal(0, .17, 6)
    for _ in range(12): f = r.random() ** 1.5; drop(H, ox + n * (.03 + .20 * f), oy + r.normal() * n * (.012 + .03 * f), z * size(r, 3, 15, 1.4), 2.2, r.normal() * .1, .6)
    for _ in range(560):
        a = ways[r.integers(6)] + r.normal() * .09 if r.random() < .7 else r.normal() * .30; d = n * (.05 + .72 * r.random() ** 1.25); s = z * size(r, .55, 6.5 * (1.2 - d / n * .9), 4.6); x, y = ox + np.cos(a) * d, oy + np.sin(a) * d
        if x < n * .90 and .05 * n < y < .95 * n: thrown(H, r, x, y, s, a, 1.7 + 1.9 * r.random())
    return H
def run(n, seed):
    """what runs down from a wet place: starts wide, thins, stands still in a bead"""
    H = cell(n); r = rng(seed); z = n / 512; w = noise(n, 1, 7, 1.4, seed + 'w')[0]; w = w - w[0]
    for k, (x, top, L, s) in enumerate([(.5, .05, .86, 6.2), (.5 + .1 * (1 if r.random() < .5 else -1), .06, .30 + .25 * r.random(), 3.6)]):
        m = int(L * n / (1.4 * z)); y = np.linspace(top, top + L, m) * n
        for i in range(m): f = i / m; drop(H, n * x + w[int(y[i]) % n] * 5 * z * (1 if k == 0 else -.6), y[i], z * s * (1.15 - .55 * f + .5 * max(0, 1 - f * 14)) * (.9 + .2 * r.random()), 1.3, 1.57, .34)
        drop(H, n * x + w[int(y[-1]) % n] * 5 * z * (1 if k == 0 else -.6), y[-1], z * s * 1.25, 1.5, 1.57, 1.1)
    return H
def smear(n, seed):
    X, Y = grid(n); st = noise(n, 3, 90, .55, seed, ax=14) + .6 * noise(n, 2, 24, .8, seed + 'b', ax=5); w = .30 + .05 * noise(n, 1, 5, 1.2, seed + 'e', ax=1.5) + .02 * noise(n, 6, 60, .6, seed + 'f', ax=8)
    env = ss(0, .10, w - np.abs(Y - .5)) * ss(.02, .22, X + .03 * noise(n, 4, 60, .5, seed + 's', ax=.3)) * ss(.98, .55, X + .06 * noise(n, 3, 50, .6, seed + 't', ax=.3)); return np.maximum(0, env * 1.5 - .85 + .52 * st) * 7 * n / 512 * ss(0, .1, env)
def quarter(n, seed, slanting):
    H = cell(n); r = rng(seed); h = n // 2
    for j in range(2):
        for i in range(2):
            q = cell(h); z = n / 512
            if slanting:
                thrown(q, r, h * .28, h * .5, z * (17 + 7 * r.random()), r.normal() * .04, 2. + .7 * r.random())
                for _ in range(5): thrown(q, r, h * (.25 + .5 * r.random()), h * (.5 + r.normal() * .16), z * size(r, 1.2, 5), r.normal() * .12, 1.8 + r.random())
            else:
                thrown(q, r, h * .5, h * .5, z * (40 + 16 * r.random()), r.random() * 6, 1 + .10 * r.random())
                for _ in range(int(3 + 7 * r.random())): a = r.random() * 6.283; d = h * (.26 + .16 * r.random()); thrown(q, r, h * .5 + np.cos(a) * d, h * .5 + np.sin(a) * d, z * size(r, 1.2, 8, 2.), a, 1 + .4 * r.random())
            H[j * h:(j + 1) * h, i * h:(i + 1) * h] = q
    return H
def ragged(H, seed, k):
    """a rough wall leaves no clean edge: push the picture about a little"""
    n = H.shape[0]; X, Y = np.meshgrid(np.arange(n), np.arange(n)); a, b = (noise(n, 5, n // 9, 1.1, seed + s) * k for s in 'xy'); return H[np.clip(Y + a, 0, n - 1).astype(int), np.clip(X + b, 0, n - 1).astype(int)]
def spat(n):
    """returns colour, cover and height (pixels) of the whole sheet; n = size of one mark"""
    M = [front(n, 'bf0'), front(n, 'bf1', .035, .8), front(n, 'bf2', .06, .9), front(n, 'bf3', .025, .7), slant(n, 'bs0'), slant(n, 'bs1'), slant(n, 'bs2'), slant(n, 'bs3'), front(n, 'bh0', .085, 1.45), front(n, 'bh1', .10, 1.3), run(n, 'br0'), run(n, 'br1'), smear(n, 'bm0'), smear(n, 'bm1'), quarter(n, 'bq0', False), quarter(n, 'bq1', True)]
    X, Y = grid(n); e = ss(0, .03, np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y))); M = [ragged(h, f'bg{i}', n / 512 * (.7 if i in (10, 11) else 1.3)) * e for i, h in enumerate(M)]
    H = np.vstack([np.hstack(M[i:i + 4]) for i in range(0, 16, 4)]); z = n / 512; t = H / z; N = H.shape[0]; g = noise(N, 6, N // 3, .7, 'bn')
    thin = lerp(C('#74140f'), C('#5a0d0a'), clip(.5 + .3 * g)); col = lerp(thin, C('#2e0504'), ss(1.5, 11, t + .8 * g)); al = clip(H * 1.1 / max(z, .5)) * (.80 + .18 * ss(1, 7, t)); s = np.zeros((N, N)); s[3 * n:, :2 * n] = 1
    al = np.where(s > 0, clip(t / 5) * .86, al); return col, al, np.minimum(t, 14) ** .6
def mist(n):
    out = []; X, Y = grid(n); x, y = X - .5, Y - .5; q = np.hypot(x, y)
    for i, (sd, wide, cloud, count) in enumerate((('ma', .15, .62, 1500), ('mb', .17, .50, 1700), ('mc', .13, .75, 2000))):
        r = rng(sd); H = cell(n); z = n / 256; c = noise(n, 2, 22, 1.2, sd + 'c')
        for _ in range(count): a = r.random() * 6.283; d = abs(r.normal()) * wide * n; drop(H, n / 2 + np.cos(a) * d, n / 2 + np.sin(a) * d, z * size(r, .4, 2.6, 6.), 1 + r.random(), a)
        out.append(np.maximum(clip(H / z) * .8, clip(cloud * ss(.40, .03, q + .05 * c) * (.75 + .5 * c))) * ss(.49, .36, q))
    r = rng('md'); H = cell(n); h = n / 2   # four single drops as the eye catches them: nearly round, drawn out to the right, a string, a pair
    drop(H, h * .5, h * .5, h * .20, 1.15, .3); [drop(H, h * 1.5 + (f - .55) * h * .62, h * .5, h * (.045 + .10 * f), 1.8, 0, .8) for f in np.linspace(0, 1, 12)]
    [drop(H, h * (.12 + .76 * f), h * (1.5 + .05 * np.sin(f * 7)), h * w, 1.6, 0, .8) for f, w in zip(np.linspace(0, 1, 11), (.03, .04, .03, .02, .03, .06, .08, .05, .03, .07, .10))]; drop(H, h * 1.62, h * 1.5, h * .13, 1.3, 0); drop(H, h * 1.30, h * 1.46, h * .06, 1.5, 0); out.append(clip(H / (n / 256)) * .95)
    al = np.vstack([np.hstack(out[:2]), np.hstack(out[2:])]); g = noise(2 * n, 4, n, .8, 'mg'); return lerp(C('#6c130e'), C('#4a0b08'), clip(.5 + .35 * g)), al
def pool(n):
    """what gathers under a body: a level pool that has found its own way, thin at the rim and nearly black where it stands"""
    X, Y = grid(n); x, y = X - .5, Y - .5; r = rng('bp3'); th = np.arctan2(y, x); q = np.hypot(x, y); e = .30 + sum(.045 / k * np.cos(k * th + a) for k, a in zip(range(2, 7), r.random(5) * 6.283)); d = e - q
    for a in (.7, 2.9, 4.4): u, v = x * np.cos(a) + y * np.sin(a), y * np.cos(a) - x * np.sin(a); d = np.maximum(d, np.where(u > 0, (.43 - .07 * r.random()) - u, -1) * .5 - np.maximum(0, np.abs(v + .02 * np.sin(u * 22)) - .028) * 3)   # it runs out along a joint of the floor
    d = d + .006 * noise(n, 5, 40, .9, 'bpe'); col = lerp(C('#4e0b08'), C('#210303'), ss(.0, .075, d + .012 * noise(n, 2, 12, 1.1, 'bpt'))); return col, ss(-.002, .006, d) * lerp(.84, .97, ss(0, .03, d)), d
def build():
    P = dict(tile=False, sharp=0, cool=0, colors=48)
    im, al, _ = spat(512); save('blood_spat', im, 'fabric', 2.0, 512, alpha=al, **P); im, al = mist(256); save('blood_mist', im, 'fabric', .6, 256, alpha=al, **P)
    im, al, _ = pool(512); save('blood_pool', im, 'fabric', 1.0, 256, alpha=al, **P)
