"""The mountains round the Night Express: a ring picture (public/tex/alps.png), 2048 x 192, computed from an invented height field and lit by the moon.
Row 0 is the top. Column u looks towards x = sin(2 pi u), z = cos(2 pi u). Bottom of the picture 5.1 degrees below the horizon, top 23 degrees above (src/missions/m6/alps.ts)."""
import json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); N = 2048; KM = 34.0; W, H = 2048, 192; R, Y0, Y1 = 178., -16., 76.
rng = np.random.default_rng(311)
def perlin(cells, seed):
    r = np.random.default_rng(seed); a = r.random((cells + 1, cells + 1)) * 2 * np.pi; gx, gy = np.cos(a), np.sin(a); t = np.arange(N) / N * cells; i = t.astype(int); f = t - i; u = f * f * f * (f * (f * 6 - 15) + 10)
    def g(dy, dx): return gx[np.ix_(i + dy, i + dx)] * (f - dx)[None, :] + gy[np.ix_(i + dy, i + dx)] * (f - dy)[:, None]
    ux, uy = u[None, :], u[:, None]; return ((g(0, 0) * (1 - ux) + g(0, 1) * ux) * (1 - uy) + (g(1, 0) * (1 - ux) + g(1, 1) * ux) * uy) * 1.5
def bil(m, x, y):
    x = np.clip(x, 0, N - 1.001); y = np.clip(y, 0, N - 1.001); i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; return (m[j, i] * (1 - u) + m[j, i + 1] * u) * (1 - v) + (m[j + 1, i] * (1 - u) + m[j + 1, i + 1] * u) * v
def field():
    h = np.zeros((N, N)); w = np.ones((N, N)); amp, c = 1.0, 7
    for o in range(8):
        n = (1 - np.abs(perlin(c, 40 + o))) ** 2; h += n * w * amp; w = np.clip(n * w * 2.0, 0, 1); amp *= .475; c = int(c * 2.07)
    yy, xx = np.mgrid[0:N, 0:N]; wx, wy = perlin(24, 71) * 14, perlin(24, 72) * 14; h = bil(h, xx + wx, yy + wy); h = (h - .75) / 1.1; px = KM * 1000 / N; h = np.clip(h, 0, None) ** 1.15 * 2150
    # loose rock and snow slide until they lie: gullies fill, faces stay
    for _ in range(34):
        for ax in (0, 1):
            d = np.roll(h, -1, ax) - h; m = np.sign(d) * np.maximum(0, np.abs(d) - px * 1.0) * .22; h = h + m - np.roll(m, 1, ax)
    r = np.hypot(xx - N / 2, yy - N / 2) * px; s = np.clip((r - 1500) / 4200, 0, 1); s = s * s * (3 - 2 * s); low = perlin(60, 90) * 60 + 80; return h * s + low * np.clip((r - 500) / 2500, 0, 1), px
def main():
    h, px = field(); gy, gx = np.gradient(h, px); nl = np.sqrt(gx ** 2 + gy ** 2 + 1); L = np.array([-.62, .52, -.59]); L /= np.linalg.norm(L); lam = np.clip((-gx * L[0] + L[1] - gy * L[2]) / nl, 0, 1); slope = np.hypot(gx, gy)
    # shadows of the ridges themselves
    sh = np.zeros_like(h); yy, xx = np.mgrid[0:N, 0:N].astype(float); step = 2.0; tz = L[1] / np.hypot(L[0], L[2])
    for k in range(1, 90): d = k * step; q = bil(h, xx + L[0] / np.hypot(L[0], L[2]) * d, yy + L[2] / np.hypot(L[0], L[2]) * d); sh = np.maximum(sh, np.clip((q - h - d * px * tz) / 60, 0, 1))
    det = perlin(300, 5) * .6 + perlin(610, 6) * .5; snow = np.clip(1.5 - (slope - .9 + det * .5) * 2.4, 0, 1); wood = np.clip((620 + det * 260 - h) / 160, 0, 1) * np.clip(1.5 - np.abs(slope - .45) * 1.2, 0, 1)
    lit = lam * (1 - sh * .88); col = np.stack([.21 + .50 * lit, .27 + .58 * lit, .41 + .62 * lit], -1) * (snow[..., None] * .92 + (1 - snow[..., None]) * .30); col = col * (1 - wood[..., None]) + np.array([.030, .040, .058]) * (1 + lit[..., None]) * wood[..., None]
    img = np.zeros((H, W, 4)); top = np.full(W, H, int); th = (np.arange(W) + .5) / W * 2 * np.pi; sx, cz = np.sin(th), np.cos(th); far = 0.
    r = 700.
    while r < 16400:
        x, y = N / 2 + sx * r / px, N / 2 + cz * r / px; e = bil(h, x, y) / r * R; row = np.clip(((Y1 - e) / (Y1 - Y0) * H), 0, H).astype(int); new = row < top
        if new.any():
            c = np.stack([bil(col[..., q], x, y) for q in range(3)], -1); f = 1 - np.exp(-r / 15000); c = c * (1 - f) + np.array([.075, .105, .165]) * f
            for u in np.nonzero(new)[0]: img[row[u]:top[u], u, :3] = c[u]; img[row[u]:top[u], u, 3] = 1; top[u] = row[u]
        r += max(7, r * .0022)
    for u in range(W): img[top[u]:, u, 3] = 1
    # the foot of the picture: dark wood under a band of mist
    yel = Y1 - (np.arange(H) + .5) / H * (Y1 - Y0); k = np.clip((4 - yel) / 10, 0, 1)[:, None, None]; img[..., :3] = img[..., :3] * (1 - k * .75) + np.array([.045, .062, .10]) * k * .75
    rgb = np.clip(img[..., :3] * 1.02, 0, 1); p = Image.fromarray((rgb * 255).astype(np.uint8)).quantize(48, dither=Image.Dither.NONE).convert('RGB'); out = np.dstack([np.asarray(p), (img[..., 3] * 255).astype(np.uint8)]); Image.fromarray(out, 'RGBA').save(os.path.join(ROOT, 'public', 'tex', 'alps.png'), optimize=True)
    if len(sys.argv) > 1: bg = Image.new('RGBA', (W, H), (8, 12, 22, 255)); bg.alpha_composite(Image.fromarray(out, 'RGBA')); bg.save(sys.argv[1])
if __name__ == '__main__': main()
