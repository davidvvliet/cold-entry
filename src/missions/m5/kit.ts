/** Medieval building parts for mission 5: vaults, turning stairs, crenellations, roofs, pointed windows, chimney climbs. */
import type { LevelBuilder, VolMats } from '../../world/builder';
import type { MeshBuilder, V3, V2, Mat } from '../../core/mesh';
import { surf, exZ, exX, noise3 } from '../../props/kit';
import { props } from '../../props';

export const ST: VolMats = { wall: 'castle_stone', floor: 'castle_floor', ceil: 'castle_stone' };
export const RUBBLE: VolMats = { wall: 'castle_stone_c', floor: 'castle_floor_b', ceil: 'castle_stone_c' };

/** Arch profile: 0 at the springing (|u| = 1), 1 at the crown. c = 0 is a round arch, larger is more pointed. */
export const arch = (u: number, c = 0.35) => Math.sqrt(Math.max(0, (1 + c) ** 2 - (Math.abs(u) + c) ** 2)) / Math.sqrt((1 + c) ** 2 - c * c);

/** Moulded corbel that a rib comes down on, half in the wall. y is its top, q how far it stands out. Drawing only, outside the light's fingerprint. */
export function corbel(b: LevelBuilder, mat: Mat, x: number, y: number, z: number, q: number) {
  const u = q / 0.155; b.outer.lathe(mat, [[0.001, -0.4], [0.035, -0.395], [0.05, -0.36], [0.035, -0.33], [0.05, -0.26], [0.085, -0.17], [0.135, -0.1], [0.155, -0.085], [0.155, -0.03], [0.135, -0.012], [0.001, -0.01]].map(([a, h]) => [a * u, h * u] as V2), [x, y, z], { seg: 12 });
}
/** Four-part rib vault over a box of bays. The surface is the union of two crossing barrels, so the groins fall exactly on the diagonals, where the ribs run. */
export function vault(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, ys: number, yc: number, o: { nx?: number; nz?: number; mat?: Mat; rib?: Mat | null; r?: number; c?: number; n?: number; boss?: boolean; /** where a rib already comes down on something: no corbel there */ rests?: (x: number, z: number) => boolean } = {}) {
  const nx = o.nx ?? 1, nz = o.nz ?? 1, mat = o.mat ?? 'castle_stone_c', rib = o.rib === undefined ? 'castle_stone' : o.rib, r = o.r ?? 0.12, c = o.c ?? 0.35, n = o.n ?? 12, H = yc - ys, dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  b.shape((m) => {
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const X = x0 + i * dx, Z = z0 + k * dz;
      surf(m, mat, n, n, (u, v) => [X + u * dx, ys + H * Math.max(arch(u * 2 - 1, c), arch(v * 2 - 1, c)), Z + v * dz], { uv: 'planar', crease: 40 });
    }
  });
  if (rib) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const X = x0 + i * dx, Z = z0 + k * dz, d = b.detail, N = 14, P = (f: (t: number) => V3) => Array.from({ length: N + 1 }, (_, q) => f(q / N));
    for (const s of [0, 1]) d.tube(rib, P((t) => [X + t * dx, ys + H * arch(t * 2 - 1, c) - r * 0.3, Z + (s ? 1 - t : t) * dz]), r, { seg: 5 });
    if (o.boss !== false) d.cyl(rib, r * 1.9, r * 1.4, r * 1.6, [X + dx / 2, yc - r * 1.1, Z + dz / 2], { seg: 8 });
    if (i) d.tube(rib, P((t) => [X, ys + H * arch(t * 2 - 1, c) - r * 0.3, Z + t * dz]), r * 1.35, { seg: 5 });
    if (k) d.tube(rib, P((t) => [X + t * dx, ys + H * arch(t * 2 - 1, c) - r * 0.3, Z]), r * 1.35, { seg: 5 });
  }
  // the ribs along the walls come down on corbels let into them. Drawing only, outside the light's fingerprint
  if (rib) for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
    if (i > 0 && i < nx && k > 0 && k < nz) continue; const X = x0 + i * dx, Z = z0 + k * dz; if (!o.rests?.(X, Z)) corbel(b, rib, X, ys - r * 0.3 + 0.03, Z, r * 1.35 + 0.02);
  }
}
/** Wall shaft: a bundle of three thin columns with a base and capital, as the ribs come down. */
export function shaft(b: LevelBuilder, x: number, y0: number, z: number, y1: number, r = 0.13, mat: Mat = 'castle_stone') {
  const d = b.detail; for (const [a, c] of [[0, 0], [-1.15, 0.1], [1.15, 0.1]]) d.cyl(mat, r, r, y1 - y0 - 0.6, [x + a * r * 1.2, (y0 + y1) / 2, z + c * r], { seg: 7, caps: false });
  d.box(mat, [r * 5.4, 0.3, r * 4.2], [x, y0 + 0.15, z], { bevel: 0.05 }); d.lathe(mat, [[r * 1.6, 0], [r * 1.9, 0.08], [r * 2, 0.16], [r * 2.7, 0.34], [r * 2.9, 0.42]], [x, y1 - 0.4, z], { seg: 8 });
}
/** Round pillar for low vaults. */
export function pillar(b: LevelBuilder, x: number, y0: number, z: number, y1: number, r = 0.26, mat: Mat = 'castle_stone') {
  b.detail.lathe(mat, [[r * 1.5, 0], [r * 1.5, 0.16], [r * 1.12, 0.26], [r, 0.34], [r, y1 - y0 - 0.42], [r * 1.15, y1 - y0 - 0.34], [r * 1.65, y1 - y0 - 0.08], [r * 1.65, y1 - y0]], [x, y0, z], { seg: 10 });
  b.clipBox([r * 1.9, y1 - y0, r * 1.9], [x, (y0 + y1) / 2, z], 0, { surface: 'stone' });
}
/** Barrel vault running along x. */
export function barrel(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, ys: number, yc: number, mat: Mat, ribs = 0) {
  b.shape((m) => surf(m, mat, Math.ceil((x1 - x0) / 1.2), 12, (u, v) => [x0 + (x1 - x0) * u, ys + (yc - ys) * arch(v * 2 - 1, 0), z0 + (z1 - z0) * v], { uv: 'world', crease: 60 }));
  for (let i = 1; i < ribs; i++) { const x = x0 + (x1 - x0) * i / ribs; b.detail.tube('castle_stone', Array.from({ length: 13 }, (_, q) => { const v = q / 12; return [x, ys + (yc - ys) * arch(v * 2 - 1, 0) - 0.03, z0 + (z1 - z0) * v] as V3; }), 0.16, { seg: 5 }); for (const z of [z0, z1]) corbel(b, 'castle_stone', x, ys, z, 0.2); }
}

/**
 * Square turning stair round a stone core, 4.4 m a side, four flights a storey of 4.5 m. The arrival corner of every storey is the south corner on the `open` side.
 */
export const LV = 4.5, F = 1.3, RUN = 1.8;
export function stairTower(b: LevelBuilder, x0: number, z0: number, y0: number, storeys: number, top: number, open: 'e' | 'w', mats: VolMats = ST) {
  const S = 4.4, m = open === 'e' ? 1 : -1, cx = x0 + S / 2, X = (q: number) => cx + m * q; // q: +1 on the open side
  const h = S / 2, q = LV / 4;
  b.air(x0, y0, z0, x0 + S, top, z0 + S, mats, { space: 'stairwell' });
  b.solid(cx - h + F, y0, z0 + F, cx + h - F, top, z0 + S - F, { ...mats, floor: 'castle_stone' });
  const land = (sx: number, sz: number, y: number) => b.solid(X(sx * h), y - 0.24, z0 + h + sz * h, X(sx * (h - F)), y, z0 + h + sz * (h - F), { wall: 'castle_stone', floor: 'castle_floor', ceil: 'castle_stone' });
  for (let s = 0; s <= storeys; s++) {
    const y = y0 + s * LV; if (s) land(1, 1, y); if (s === storeys) break;
    land(1, -1, y + q); land(-1, -1, y + 2 * q); land(-1, 1, y + 3 * q);
    const o = { mat: 'castle_floor', side: 'castle_stone', riser: 'castle_stone', surface: 'stone' as const, steps: 6 };
    const e = h - F, mid = h - F / 2;
    // the lowest flight stands on the ground, the others show their undersides
    b.stairs(X(mid), y, z0 + h + e, 0, F, q, RUN, { ...o, solid: s === 0 }); // north along the open side
    b.stairs(X(e), y + q, z0 + h - mid, m > 0 ? 90 : -90, F, q, RUN, { ...o, solid: false }); // across the back
    b.stairs(X(-mid), y + 2 * q, z0 + h - e, 180, F, q, RUN, { ...o, solid: false });
    b.stairs(X(-e), y + 3 * q, z0 + h + mid, m > 0 ? -90 : 90, F, q, RUN, { ...o, solid: false });
  }
  return { corner: [X(h - F / 2), z0 + S - F / 2] as V2 };
}

/** A dead chimney, 0.96 wide and straight from the foot to the slab that closes it, with the irons of the sweep in its north wall, a foot apart. `outs`: heights where one can leave it, and to which side. */
export function flue(b: LevelBuilder, id: string, x: number, z: number, y0: number, top: number, last: number, outs: { at: number; to: V2 }[], name: string) {
  const h = 0.48, d = b.detail, S = 'brick_soot', T = 'brick_soot_b', I = 'rust_metal', zn = z - h, mid = y0 + (top - y0) * 0.55;
  b.air(x - h, y0, z - h, x + h, mid, z + h, { wall: T, floor: 'castle_floor_b', ceil: T }, { space: 'vent', name, damp: 1, density: 4 }); b.air(x - h, mid - 0.01, z - h, x + h, top, z + h, { wall: S, ceil: 'castle_stone_b' }, { space: 'vent', name, damp: 1, density: 4 });
  for (let y = y0 + 0.3, i = 0; y < last + 0.95; y += 0.3, i++) { const out = 0.15, k = i % 13 === 7 ? 0.03 : 0; d.tube(I, [[x - 0.17, y, zn - 0.02], [x - 0.17, y - 0.004, zn + out - 0.03], [x - 0.145, y - 0.006 - k, zn + out], [x + 0.145, y - 0.006 - k, zn + out], [x + 0.17, y - 0.004, zn + out - 0.03], [x + 0.17, y, zn - 0.02]], 0.0125, { seg: 6, tint: 0.9 }); }
  // soot and mortar that came down, and the holes of the first builders' poles, half filled
  d.lathe(T, [[0.4, 0], [0.3, 0.04], [0.16, 0.08], [0.0001, 0.1]], [x + 0.06, y0, z + 0.05], { seg: 11, tint: 0.6 }); for (let i = 0; i < 12; i++) d.box('rock', [0.05, 0.03, 0.04], [x + Math.sin(i * 7.1) * 0.36, y0 + 0.02, z + Math.cos(i * 4.3) * 0.36], { rot: [i, i * 2, 0], tint: 0.35, tess: 9 });
  for (let y = y0 + 1.9; y < top - 0.6; y += 2.7) for (const s of [-1, 1]) d.box('castle_stone_b', [0.12, 0.13, 0.03], [x + s * 0.34, y, zn + 0.012], { tint: 0.45, bevel: 0.012 });
  b.climb({ id, path: [[x, y0, z], [x, last, z]], n: [0, -1], tight: true, cross: true, irons: [0.3, 0.3, h - 0.15], exits: outs.map((o) => ({ at: o.at, to: [x + o.to[0], o.at, z + o.to[1]] as V3 })) });
}

/** Where the register of a chimney is worked: an iron plate in the wall with the slide behind it, and the flue pipe of the hearth coming in from the right. The chain itself moves, see script.ts. `p`: the hook. */
export function damper(b: LevelBuilder, p: V3) {
  const d = b.detail, I = 'rust_metal', [x, y, z] = p, w = z - 0.06; d.box(I, [0.3, 0.42, 0.03], [x, y + 0.55, w + 0.015], { bevel: 0.006, tint: 0.8 }); d.box('hull_black', [0.05, 0.26, 0.012], [x, y + 0.53, w + 0.034]); for (const s of [-1, 1]) for (const q of [-1, 1]) d.sphere(I, 0.013, [x + s * 0.125, y + 0.55 + q * 0.18, w + 0.032], { seg: 6, rings: 3 });
  for (const q of [0.12, -0.2]) d.tube(I, [[x + 0.1, y + q, w], [x + 0.1, y + q, w + 0.07], [x + 0.1, y + q + 0.035, w + 0.08]], 0.008, { seg: 5 }); d.box('paper_form', [0.12, 0.07, 0.004], [x - 0.08, y + 0.25, w + 0.004], { uv: 'fit', tint: 0.8 });
  // soot where it leaks, a brick frame round the plate
  for (let i = -3; i <= 3; i++) d.box('brick_b', [0.075, 0.2, 0.02], [x + i * 0.082, y + 0.88, w + 0.006], { rot: [0, 0, -i * 0.03], bevel: 0.004, tint: 0.85 });
}

/** A builder's ladder against the edge of a scaffold deck, tied to the rail, its stiles a yard above the boards. `n`: which way along z it leans. */
export function scaffoldLadder(b: LevelBuilder, id: string, x: number, edge: number, y0: number, y1: number, n: 1 | -1) {
  const d = b.detail, at = (y: number) => edge - n * (0.05 + 0.1 * (y1 - y) / (y1 - y0)), zb = edge - n * 0.52; for (const s of [-0.24, 0.24]) d.tube('castle_wood_b', [[x + s, y0, at(y0)], [x + s, y1 + 0.95, at(y1 + 0.95)]], 0.026, { seg: 6 });
  for (let y = y0 + 0.3; y < y1 + 0.02; y += 0.3) d.tube('castle_wood', [[x - 0.24, y, at(y)], [x + 0.24, y, at(y)]], 0.015, { seg: 6 }); for (const s of [-0.24, 0.24]) d.tube('scene_canvas', [[x + s - 0.03, y1 - 0.1, edge - n * 0.08], [x + s + 0.03, y1 - 0.08, edge + n * 0.02]], 0.02, { seg: 5, tint: 0.8 });
  b.climb({ id, path: [[x, y0, zb], [x, y1, zb]], n: [0, n], exits: [{ at: y1, to: [x, y1, edge + n * 0.42] }], surface: 'wood' });
}

/** Snow as it lies on a flat top of `w` x `t`, for the realistic picture: higher on the lee side, sagging over the edge, with pieces broken out down to the stone. No two alike. `over` is how far it hangs out. */
export function lying(m: MeshBuilder, w: number, t: number, h: number, pos: V3, yaw: number, id: number, over: number) {
  const nx = Math.max(6, Math.round(w / 0.07)), nz = Math.max(7, Math.round(t / 0.065)), N = (a: number, c: number, k: number) => noise3(a + 40, c + 40, id * 7.31 + k * 1.7) - 0.5, P: V3[][] = [], full = 0.65 + 0.5 * (N(0.3, 0.7, 11) + 0.5), side = N(0.1, 0.4, 5) > 0 ? 1 : -1;
  for (let j = 0; j <= nz; j++) { const row: V3[] = []; for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, v = j / nz * 2 - 1, X = u * w / 2, Z = v * t / 2, edge = Math.min(w / 2 - Math.abs(X), t / 2 - Math.abs(Z)) + 0.035 * N(X * 7, Z * 7, 1) + 0.02 * N(X * 19, Z * 19, 2), bite = Math.max(0, N(X * 2.2, Z * 2.2, 3) * 3 - 0.62) * 0.35;
    const e = Math.max(0, edge + 0.03 - bite), dome = Math.sqrt(1 - (1 - Math.min(1, e / 0.13)) ** 2), y = dome * h * full * (0.85 + 0.3 * v * side + 0.35 * N(X * 3, Z * 3, 4)) + dome * 0.012 * N(X * 16, Z * 16, 6);
    const out = over * dome * Math.max(0, 1 - e / 0.07) * (0.6 + 0.8 * N(X * 4, Z * 4, 8)), rim = i === 0 || j === 0 || i === nx || j === nz; row.push([X + (Math.abs(u) > 0.9 ? Math.sign(u) * out : 0), rim ? -0.02 : y - 0.012, Z + (Math.abs(v) > 0.86 ? Math.sign(v) * out : 0)]);
  } P.push(row); }
  m.at(pos, [0, yaw, 0], () => { const q = m.part('snow'), base = q.pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = P[j][Math.max(0, i - 1)], b = P[j][Math.min(nx, i + 1)], c = P[Math.max(0, j - 1)][i], d = P[Math.min(nz, j + 1)][i], e: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f: V3 = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; m.vert(q, P[j][i], [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]], [(pos[0] + P[j][i][0]) / 3, (pos[2] + P[j][i][2]) / 3]); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i; q.idx.push(a, a + nx + 1, a + nx + 2, a, a + nx + 2, a + 1); } });
}
/** Snow the wind has left at the foot of a wall, from a to b with the outside on the right hand: up to `h` high at the boards and a foot wide, so that nobody walking along the wall wades in it. `gone` = [from, to] in metres along it where people go in and out. */
export function banked(m: MeshBuilder, a: V2, b: V2, y: (x: number, z: number) => number, h: number, id: number, gone: V2[] = []) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.round(L / 0.09), R = 7, N = (p: number, q: number) => noise3(p + 40, q + 40, id * 7.31), P: V3[][] = [];
  for (let j = 0; j <= R; j++) { const row: V3[] = []; for (let i = 0; i <= n; i++) { const s = i / n * L, t = j / R; let k = Math.min(1, s / 0.5 + 0.55, (L - s) / 0.5 + 0.55); for (const [p, q] of gone) k = Math.min(k, Math.max(0, Math.max(p - s, s - q) / 0.55)); k = Math.max(0, k); k = k * k * (3 - 2 * k);
    const H = h * k * (0.35 + 0.75 * N(s * 0.7, 1) + 0.25 * (N(s * 3.1, 5) - 0.5)), W = 0.14 + (0.16 + 0.24 * N(s * 0.9, 9)) * k, o = t * W - 0.03, x = a[0] + ux * s - uz * o, z = a[1] + uz * s + ux * o; row.push([x, y(x, z) - 0.03 + (H + 0.03) * (1 - t) ** 1.7 * (0.93 + 0.14 * N(s * 9, t * 5 + 20)), z]); } P.push(row); }
  const q = m.part('snow'), base = q.pos.length / 3; for (let j = 0; j <= R; j++) for (let i = 0; i <= n; i++) { const e = P[j][Math.max(0, i - 1)], f = P[j][Math.min(n, i + 1)], c = P[Math.max(0, j - 1)][i], d = P[Math.min(R, j + 1)][i], g: V3 = [f[0] - e[0], f[1] - e[1], f[2] - e[2]], k: V3 = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], w: V3 = [k[1] * g[2] - k[2] * g[1], k[2] * g[0] - k[0] * g[2], k[0] * g[1] - k[1] * g[0]], u = w[1] < 0 ? -1 : 1; m.vert(q, P[j][i], [w[0] * u, w[1] * u, w[2] * u], [(i / n * L + id) / 3, (P[j][i][1] * 0.8 + j / R * 0.4) / 3]); }
  for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const c = base + j * (n + 1) + i; q.idx.push(c, c + n + 1, c + n + 2, c, c + n + 2, c + 1); }
}
/** Outer masonry: laid stone by stone where the realistic picture has its own walls (hd/winter.ts), the classic picture's own stone otherwise. */
const outer = (b: LevelBuilder, mat: Mat): Mat => ((b as LevelBuilder & { hasLand?: (n: string) => boolean }).hasLand?.('walls') ? 'rock_b#ashlar' : mat);
/** Parapet with merlons along a straight edge. */
export function crenel(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, o: { base?: number; h?: number; w?: number; gap?: number; t?: number; mat?: Mat; clip?: boolean } = {}) {
  const base = o.base ?? 0.95, h = o.h ?? 0.8, w = o.w ?? 1.0, gap = o.gap ?? 0.75, t = o.t ?? 0.45, mat = o.mat ?? outer(b, 'snow_stone'), L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, yaw = Math.atan2(-uz, ux), deg = yaw * 180 / Math.PI;
  const real = (b as LevelBuilder & { hasLand?: (n: string) => boolean }).hasLand?.('snow');
  const n = Math.max(1, Math.round((L + gap) / (w + gap))), p = L / n, d = b.detail, at = (s: number, yy: number): V3 => [x0 + ux * s, yy, z0 + uz * s];
  d.box(mat, [L, base, t], at(L / 2, y + base / 2), { rot: [0, yaw, 0], tess: 1.2, skip: 'ny' }); if (o.clip !== false) b.clipBox([L, base, t], at(L / 2, y + base / 2), deg, { surface: 'stone' });
  for (let i = 0; i < n; i++) { const s = (i + 0.5) * p, W = p - gap; d.box(mat, [W, h, t], at(s, y + base + h / 2), { rot: [0, yaw, 0], tess: 1.4, skip: 'ny' }); if (real) { lying(d, W, t, 0.15, at(s, y + base + h), yaw, y * 7 + x0 * 3 + z0 + i, 0.05); lying(d, gap, t, 0.09, at(i * p + (i ? 0 : gap / 4), y + base), yaw, y * 5 + x0 + z0 * 3 + i + 90, 0); } else { d.box('snow', [W + 0.06, 0.1, t + 0.08], at(s, y + base + h + 0.04), { rot: [0, yaw, 0], bevel: 0.04, tess: 2 }); d.box('snow', [gap, 0.07, t + 0.06], at(i * p + (i ? 0 : gap / 4), y + base + 0.03), { rot: [0, yaw, 0], bevel: 0.03, tess: 2 }); } if (o.clip !== false) b.clipBox([W, h, t], at(s, y + base + h / 2), deg, { surface: 'stone' }); }
}
/** A block of living rock for the realistic picture, inside the outline (x, z) the classic one has: broken faces with ledges and cracks, never more than a hand's breadth back from it, the upper edge worn round, snow lying on top. */
export function outcrop(m: MeshBuilder, p: V2[], h: number, pos: V3, id: number) {
  const L: number[] = [0]; for (let i = 0; i < p.length; i++) L.push(L[i] + Math.hypot(p[(i + 1) % p.length][0] - p[i][0], p[(i + 1) % p.length][1] - p[i][1])); const all = L[p.length], n = Math.max(24, Math.round(all / 0.065)), v = Math.max(6, Math.round(h / 0.11)), N = (a: number, b: number, c: number) => noise3(a + 40, b + 40, c + id * 7.31) - 0.5;
  const rim = (i: number): V2 => { const s = ((i % n) + n) % n / n * all; let k = 0; while (k < p.length - 1 && L[k + 1] < s) k++; const f = (s - L[k]) / (L[k + 1] - L[k]), a = p[k], b = p[(k + 1) % p.length]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const at = (i: number, j: number): V3 => { const [x, z] = rim(i), y = h * j / v, r = Math.hypot(x, z), up = h - y, lay = N(1, (y + 0.12 * x + 0.07 * z) * 3.1, 3), crack = Math.max(0, 1 - Math.abs(N(x * 1.7, z * 1.7, y * 0.5)) * 9), back = 0.012 + 0.10 * Math.max(0, N(x * 1.5, z * 1.5, y * 1.5) + 0.25) + 0.07 * Math.max(0, lay * 2) + 0.03 * N(x * 6, z * 6, y * 6 + 9) + 0.09 * crack + 0.05 * Math.max(0, N(Math.floor((y + 0.12 * x) * 3.4) * 1.7, Math.atan2(z, x) * 1.1, 5)) /* whole pieces broken out between two beds */ + 0.06 * Math.max(0, 1 - up / 0.16) ** 2, k = 1 - Math.min(0.17, Math.max(0, back)) / r; return [x * k, y, z * k]; };
  const mesh = (mat: Mat, nu: number, nv: number, f: (i: number, j: number) => V3, uv: (i: number, j: number, q: V3) => V2) => { const q = m.part(mat), base = q.pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = f(i - 1, j), b = f(i + 1, j), c = f(i, Math.max(0, j - 1)), d = f(i, Math.min(nv, j + 1)), t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], w = f(i, j); m.vert(q, w, [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], uv(i, j, w)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; q.idx.push(a, a + nu + 1, a + nu + 2, a, a + nu + 2, a + 1); } };
  m.at(pos, [0, 0, 0], () => { mesh('rock_b#crag', n, v, at, (i, j) => [i / n * all / 2.4 + id * 0.37, h * j / v / 2.4]); const R = 9; // the top: bare at the rim, snow from there inward, its edge uneven
    mesh('rock_b#crag', n, 2, (i, j) => { const e = at(i, v), k = 1 - j * 0.09; return [e[0] * k, e[1] - 0.012 * j, e[2] * k]; }, (_i, _j, q) => [q[0] / 2.4, q[2] / 2.4]);
    mesh('snow', n, R, (i, j) => { const e = at(i, v), g = Math.min(1.012, 1.03 - 0.34 * Math.max(0, N(e[0] * 1.1, e[2] * 1.1, 21) + 0.12) - 0.10 * Math.max(0, N(e[0] * 5, e[2] * 5, 22) + 0.2)), f = 1 - (j / R) ** 2.2, k = Math.max(0.0001, f * g), o = Math.sqrt(1 - Math.min(1, f) ** 40); const t = Math.max(0, Math.min(1, (g - 0.985) / 0.02)); if (j === 1 && t) { const c = 0.994 * g + (1.016 - 0.994 * g) * t; return [e[0] * c, h + 0.004 + 0.012 * t, e[2] * c]; } /* round the rim of the stone, not through it */ if (!j && t) { const w = at(i, v * (1 - (0.02 + 0.045 * t * (0.6 + 0.8 * noise3(e[0] * 3, e[2] * 3, id))) / h)), c = 0.985 + 0.031 * t; return [w[0] * c, w[1], w[2] * c]; } /* hanging over: it follows the stone, which stands out further below its rim */ return [e[0] * k, h + (j ? -0.004 + 0.024 * o + 0.016 * N(e[0] * k * 2, e[2] * k * 2, 31) : -0.03), e[2] * k]; }, (_i, _j, q) => { const r = Math.hypot(q[0], q[2]) || 1, down = 1 + Math.max(0, h - q[1]) / r; return [(pos[0] + q[0] * down) / 3, (pos[2] + q[2] * down) / 3]; }); });
}
/** Steep gable roof, slate with old snow lying near the eaves. Ridge along `axis`. */
export function gable(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, y0: number, yr: number, axis: 'x' | 'z', o: { mat?: Mat; ends?: Mat } = {}) {
  const m = o.mat ?? 'roof_slate', e = o.ends ?? outer(b, 'snow_stone'), cz = (z0 + z1) / 2, cx = (x0 + x1) / 2, H = yr - y0; const P = (s: number, t: number, side: number): V3 => (axis === 'x' ? [x0 + (x1 - x0) * s, y0 + H * t, side > 0 ? z1 + (cz - z1) * t : z0 + (cz - z0) * t] : [side > 0 ? x1 + (cx - x1) * t : x0 + (cx - x0) * t, y0 + H * t, z0 + (z1 - z0) * s]);
  b.shape((d) => {
    d.tess = 2.4; for (const s of [1, -1]) for (const [t0, t1, mm] of [[0, 0.24, 'snow'], [0.24, 0.93, m], [0.93, 1, 'snow']] as [number, number, Mat][]) { const f = (axis === 'x') === (s > 0); const q: V3[] = [P(0, t0, s), P(1, t0, s), P(1, t1, s), P(0, t1, s)]; if (f) d.quad(mm, q[0], q[1], q[2], q[3]); else d.quad(mm, q[1], q[0], q[3], q[2]); }
    if (axis === 'x') { d.poly(e, [[x0, y0, z0], [x0, y0, z1], [x0, yr, cz]]); d.poly(e, [[x1, y0, z1], [x1, y0, z0], [x1, yr, cz]]); } else { d.poly(e, [[x0, y0, z1], [x1, y0, z1], [cx, yr, z1]]); d.poly(e, [[x1, y0, z0], [x0, y0, z0], [cx, yr, z0]]); }
  });
}
/** Four-sided spire. */
export function spire(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, y0: number, yr: number, over = 0.35) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c: V3[] = [[x0 - over, y0, z1 + over], [x1 + over, y0, z1 + over], [x1 + over, y0, z0 - over], [x0 - over, y0, z0 - over]];
  b.shape((d) => { d.tess = 2.4; for (let i = 0; i < 4; i++) { const a = c[i], e = c[(i + 1) % 4], up = (p: V3, t: number): V3 => [p[0] + (cx - p[0]) * t, y0 + (yr - y0) * t, p[2] + (cz - p[2]) * t]; d.quad('snow', a, e, up(e, 0.16), up(a, 0.16)); d.quad('roof_slate', up(a, 0.16), up(e, 0.16), up(e, 0.985), up(a, 0.985)); } });
  b.detail.cyl('hull_black', 0.05, 0.02, 2.2, [cx, yr + 0.9, cz], { seg: 5 }); b.detail.sphere('brass', 0.14, [cx, yr + 0.5, cz], { seg: 6, rings: 4 });
}
/** Round corner turret corbelled out of the wall, with a slate cone. */
export function turret(b: LevelBuilder, x: number, z: number, y0: number, y1: number, r: number, o: { roof?: number; foot?: number; lit?: number[] } = {}) {
  const f = o.foot ?? 2.2, rf = o.roof ?? r * 2.8; b.shape((d) => { d.tess = 1.8; d.lathe(outer(b, 'castle_stone_b'), [[0.05, y0 - f], [r * 0.55, y0 - f * 0.45], [r * 0.9, y0 - 0.15], [r, y0], [r, y1 - 0.5], [r * 1.12, y1 - 0.3], [r * 1.12, y1]], [x, 0, z], { seg: 12 }); });
  b.detail.lathe('roof_slate', [[r * 1.3, y1 - 0.05], [r * 0.7, y1 + rf * 0.5], [0.02, y1 + rf]], [x, 0, z], { seg: 12 }); b.detail.lathe('snow', [[r * 1.33, y1 - 0.06], [r * 1.34, y1 + 0.03], [r * 1.02, y1 + 0.42]], [x, 0, z], { seg: 12 });
  for (const a of o.lit ?? []) { const q = a * Math.PI / 180, s = Math.sin(q), c = Math.cos(q); b.detail.at([x + s * r * 1.01, y1 - 1.7, z + c * r * 1.01], [0, q, 0], () => { b.detail.quad('candle_wax#glow', [-0.14, -0.45, 0], [0.14, -0.45, 0], [0.14, 0.45, 0], [-0.14, 0.45, 0], { tint: 0.62 }); b.detail.box('castle_stone', [0.42, 0.1, 0.12], [0, -0.52, 0]); }); }
}

/** Tall pointed window cut through a wall that runs along x (axis 'x') or z. Leaded panes let light, eyes and bullets through. */
export function lancet(b: LevelBuilder, x: number, y: number, z: number, axis: 'x' | 'z', w: number, h: number, t: number, o: { glass?: Mat | null; bars?: number; mat?: Mat; sill?: Mat; mull?: boolean; lead?: Mat; /** lamplight behind the pane, seen only from outside: strength and which local side is outside */ lit?: number; out?: 1 | -1; litMat?: Mat } = {}) {
  const mat = o.mat ?? 'castle_stone', ys = h - w * 0.86, r = axis === 'x' ? 0 : Math.PI / 2;
  b.opening(x, y, z, axis, w, h, t + 0.04, { wall: mat, floor: o.sill ?? mat, ceil: mat }, { density: 3 });
  b.shape((m) => m.at([x, y, z], [0, r, 0], () => { for (const s of [1, -1]) { const p: V2[] = []; for (let i = 0; i <= 6; i++) { const u = i / 6; p.push([s * u * w / 2, ys + (h - ys) * arch(u, 0.45) - 0.002]); } p.push([s * w / 2, h], [0, h]); exZ(m, mat, p, t + 0.02); } }));
  const g = b.noshadow, d = b.detail, lead = o.lead ?? 'hull_black';
  if (o.glass !== null) { g.at([x, y, z], [0, r, 0], () => { g.quad(o.glass ?? 'glass_dirty#blend#two', [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], { tess: 1.2 });
    if (o.lit) { const k = o.out ?? 1, e = -k * 0.03, q = (a: number, c: number, ya: number, yb: number, t: number) => g.quad(o.litMat ?? 'candle_wax#glow', [-k * w / 2 * c, ya, e], [k * w / 2 * a, ya, e], [k * w / 2 * a, yb, e], [-k * w / 2 * c, yb, e], { tint: t * o.lit!, tess: 9 }); q(1, 1, 0, h * 0.34, 1.05); q(1, 1, h * 0.34, h * 0.68, 0.85); q(1, 1, h * 0.68, h, 0.6); } });
    b.clipBox([w, h, 0.03], [x, y + h / 2, z], axis === 'x' ? 0 : 90, { surface: 'glass', sight: false }); }
  d.at([x, y, z], [0, r, 0], () => {
    if (o.mull !== false && w > 1.1) { d.box(mat, [0.12, ys + w * 0.35, 0.2], [0, (ys + w * 0.35) / 2, 0], { tess: 2 }); for (const s of [1, -1]) d.tube(mat, Array.from({ length: 6 }, (_, i) => { const u = i / 5; return [s * (0.02 + u * (w / 2 - 0.04)), ys + w * 0.12 + Math.sqrt(1 - (u * 2 - 1) ** 2) * w * 0.24, 0] as V3; }), 0.055, { seg: 4 }); }
    const n = o.bars ?? Math.round(h / 0.55); for (let i = 1; i <= n; i++) { const yy = i * h / (n + 1), u = yy > ys ? 1 - (yy - ys) / (h - ys) : 1; d.box(lead, [w * Math.max(0.15, u), 0.025, 0.025], [0, yy, 0], { tess: 9 }); }
    for (const q of w > 1.1 ? [-0.25, 0.25] : [0]) d.box(lead, [0.022, ys + (h - ys) * 0.55, 0.022], [q * w, (ys + (h - ys) * 0.55) / 2, 0], { tess: 9 });
  });
}
/** Stone buttress with sloping weatherings, against a wall facing `dir` (0 south, 90 east, 180 north, -90 west). */
export function buttress(b: LevelBuilder, x: number, z: number, y0: number, y1: number, dir: number, w = 0.9, d0 = 1.5) {
  b.shape((m) => { m.tess = 1.4; m.at([x, 0, z], [0, dir * Math.PI / 180, 0], () => { const k = y0 + (y1 - y0) * 0.55; exX(m, outer(b, 'castle_stone'), [[0, y0], [d0, y0], [d0, k], [d0 * 0.6, k + 0.7], [d0 * 0.6, y1 - 0.9], [0, y1]], w); if (outer(b, 'snow') !== 'snow') { for (const [ya, za, yb, zb, id] of [[k, d0, k + 0.7, d0 * 0.6, 1], [y1 - 0.9, d0 * 0.6, y1, 0, 2]]) m.at([0, (ya + yb) / 2, (za + zb) / 2], [Math.atan2(yb - ya, za - zb), 0, 0], () => lying(m, w, Math.hypot(yb - ya, za - zb), 0.10, [0, 0, 0], 0, x * 3 + z + id, 0.03)); return; } m.quad('snow', [-w / 2 - 0.02, k + 0.02, d0 + 0.02], [w / 2 + 0.02, k + 0.02, d0 + 0.02], [w / 2 + 0.02, k + 0.74, d0 * 0.6], [-w / 2 - 0.02, k + 0.74, d0 * 0.6]); m.quad('snow', [-w / 2, y1 - 0.88, d0 * 0.6 + 0.02], [w / 2, y1 - 0.88, d0 * 0.6 + 0.02], [w / 2, y1 + 0.03, 0], [-w / 2, y1 + 0.03, 0]); }); });
}
/** Heightfield ground, vertex lit, with smooth normals. */
export function ground(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, step: number, h: (x: number, z: number) => number, mat: (x: number, z: number, slope: number) => Mat, skip: (x: number, z: number) => boolean) {
  b.shape((m) => {
    const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), nor = (x: number, z: number): V3 => { const q = 0.8, gx = (h(x + q, z) - h(x - q, z)) / (2 * q), gz = (h(x, z + q) - h(x, z - q)) / (2 * q), l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const xa = x0 + i * step, za = z0 + k * step, xb = xa + step, zb = za + step, mx = (xa + xb) / 2, mz = (za + zb) / 2; if (skip(mx, mz)) continue;
      const a: V3 = [xa, h(xa, zb), zb], c: V3 = [xb, h(xb, zb), zb], d: V3 = [xb, h(xb, za), za], e: V3 = [xa, h(xa, za), za]; if (Math.max(a[1], c[1], d[1], e[1]) < 0.005) continue;
      const sl = Math.max(Math.abs(a[1] - e[1]), Math.abs(c[1] - a[1]), Math.abs(d[1] - e[1]), Math.abs(c[1] - d[1])) / step, mt = mat(mx, mz, sl), U = (p: V3): V2 => [p[0] / 3, -p[2] / 3], N = (p: V3) => nor(p[0], p[2]);
      m.tri(mt, a, c, d, { uv: [U(a), U(c), U(d)], normals: [N(a), N(c), N(d)] }); m.tri(mt, a, d, e, { uv: [U(a), U(d), U(e)], normals: [N(a), N(d), N(e)] });
    }
  });
}
export const nz2 = (x: number, z: number, s = 0) => noise3(x, 0.5, z, s);
/** Snow blown together on a terrace, for the realistic look: it rises out of the snow that lies there without an edge, is steep on the side of the wall it leans on (a: which way that is, in degrees, 0 = -z) and runs out in a long tail. The heap of castle.ts stays below it for feet and for the baked light. */
export function heap(b: LevelBuilder, x: number, y: number, z: number, a: number, w: number, d: number, H: number, seed: number) {
  const m = b.outer, q = m.part('snow'), o = q.pos.length / 3, nx = Math.round(w / 0.07), nz = Math.round(d / 0.07), c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
  const h = (u: number, v: number) => { // u: along the wall, v: 0 at the wall, 1 at its foot in the open
    const e = u * 2 / w - 0.16 * Math.sin(v * 2.4 + seed), l = 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(e - 0.18) / (e > 0.18 ? 0.82 : 1.18))), k = Math.min(1, v / (0.72 + 0.28 * nz2(u * 1.3, seed, 3))), back = 0.82 + 0.18 * Math.min(1, v / 0.22), f = (0.5 + 0.5 * Math.cos(Math.PI * k)) ** 1.15;
    return H * l ** 1.2 * f * back * (0.86 + 0.3 * nz2(u * 1.6, v * 2.2 + seed, 5)) + 0.022 * l * f * (nz2(u * 5, v * 6 + seed, 7) - 0.5) - 0.012;
  };
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const u = (i / nx - 0.5) * w, v = k / nz, t = v * d, e = 0.05, gx = (h(u - e, v) - h(u + e, v)) / (2 * e), gz = (h(u, v - e / d) - h(u, v + e / d)) / (2 * e), X = x + u * c + t * s, Z = z - u * s + t * c; m.vert(q, [X, y + h(u, v), Z], [gx * c + gz * s, 1, -gx * s + gz * c], [X / 3, Z / 3], 1); }
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const A = o + i * (nz + 1) + k, B = A + nz + 1; if (Math.max(h(((i + 0.5) / nx - 0.5) * w, (k + 0.5) / nz)) < -0.008) continue; q.idx.push(A, A + 1, B + 1, A, B + 1, B); }
}
/** Lid of a tomb in the crypt with whoever lies on it. The realistic look has four different ones (o.who): tools/hd-props/sets/crypt.py. */
props.m5_tomb = (b) => { b.box('marble_wall', [1.16, 0.14, 2.36], [0, 0.82, 0], { bevel: 0.04 }); b.sphere('marble_wall', [0.2, 0.13, 0.75], [0, 0.95, 0.1], { seg: 8, rings: 6 }); b.sphere('marble_wall', [0.12, 0.12, 0.14], [0, 1.0, -0.8], { seg: 8, rings: 5 }); b.box('marble_wall', [0.5, 0.1, 0.32], [0, 0.93, -0.84], { bevel: 0.03 }); };
