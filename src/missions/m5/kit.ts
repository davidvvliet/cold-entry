/** Medieval building parts for mission 5: vaults, turning stairs, crenellations, roofs, pointed windows, chimney climbs. */
import type { LevelBuilder, VolMats } from '../../world/builder';
import type { V3, V2, Mat } from '../../core/mesh';
import { surf, exZ, exX, noise3 } from '../../props/kit';

export const ST: VolMats = { wall: 'castle_stone', floor: 'castle_floor', ceil: 'castle_stone' };
export const RUBBLE: VolMats = { wall: 'castle_stone_c', floor: 'castle_floor_b', ceil: 'castle_stone_c' };

/** Arch profile: 0 at the springing (|u| = 1), 1 at the crown. c = 0 is a round arch, larger is more pointed. */
export const arch = (u: number, c = 0.35) => Math.sqrt(Math.max(0, (1 + c) ** 2 - (Math.abs(u) + c) ** 2)) / Math.sqrt((1 + c) ** 2 - c * c);

/** Four-part rib vault over a box of bays. The surface is the union of two crossing barrels, so the groins fall exactly on the diagonals, where the ribs run. */
export function vault(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, ys: number, yc: number, o: { nx?: number; nz?: number; mat?: Mat; rib?: Mat | null; r?: number; c?: number; n?: number; boss?: boolean } = {}) {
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
  for (let i = 1; i < ribs; i++) { const x = x0 + (x1 - x0) * i / ribs; b.detail.tube('castle_stone', Array.from({ length: 13 }, (_, q) => { const v = q / 12; return [x, ys + (yc - ys) * arch(v * 2 - 1, 0) - 0.03, z0 + (z1 - z0) * v] as V3; }), 0.16, { seg: 5 }); }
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

/** A dead chimney you can climb: ledges a metre and an eighth apart, left and right in turn. `dir`: which way the ledges alternate. */
export function flue(b: LevelBuilder, x: number, z: number, dir: 'x' | 'z', y0: number, n: number, name: string, mats: VolMats = { wall: 'brick_b', floor: 'castle_floor_b', ceil: 'brick_b' }) {
  const W = 1.08, D = 0.9, q = LV / 4, lo = (k: number) => -W + k * W; // two cells, A on the low side, B on the high side
  const box = (a: number, c: number, ya: number, yb: number, air: boolean) => { const [x0, x1, z0, z1] = dir === 'x' ? [x + a, x + c, z - D / 2, z + D / 2] : [x - D / 2, x + D / 2, z + a, z + c]; return air ? b.air(x0, ya, z0, x1, yb, z1, mats, { space: 'vent', name, damp: 1, density: 5 }) : b.solid(x0, ya, z0, x1, yb, z1, mats, {}); };
  box(lo(0), lo(2), y0, y0 + n * q + 1.5, true); box(lo(1), lo(2), y0, y0 + q, false);
  for (let i = 2; i <= n; i++) { const s = i % 2; box(lo(s), lo(s + 1), y0 + i * q - 0.16, y0 + i * q, false); }
}

/** Parapet with merlons along a straight edge. */
export function crenel(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, o: { base?: number; h?: number; w?: number; gap?: number; t?: number; mat?: Mat; clip?: boolean } = {}) {
  const base = o.base ?? 0.95, h = o.h ?? 0.8, w = o.w ?? 1.0, gap = o.gap ?? 0.75, t = o.t ?? 0.45, mat = o.mat ?? 'snow_stone', L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, yaw = Math.atan2(-uz, ux), deg = yaw * 180 / Math.PI;
  const n = Math.max(1, Math.round((L + gap) / (w + gap))), p = L / n, d = b.detail, at = (s: number, yy: number): V3 => [x0 + ux * s, yy, z0 + uz * s];
  d.box(mat, [L, base, t], at(L / 2, y + base / 2), { rot: [0, yaw, 0], tess: 1.2, skip: 'ny' }); if (o.clip !== false) b.clipBox([L, base, t], at(L / 2, y + base / 2), deg, { surface: 'stone' });
  for (let i = 0; i < n; i++) { const s = (i + 0.5) * p, W = p - gap; d.box(mat, [W, h, t], at(s, y + base + h / 2), { rot: [0, yaw, 0], tess: 1.4, skip: 'ny' }); d.box('snow', [W + 0.06, 0.1, t + 0.08], at(s, y + base + h + 0.04), { rot: [0, yaw, 0], bevel: 0.04, tess: 2 }); d.box('snow', [gap, 0.07, t + 0.06], at(i * p + (i ? 0 : gap / 4), y + base + 0.03), { rot: [0, yaw, 0], bevel: 0.03, tess: 2 }); if (o.clip !== false) b.clipBox([W, h, t], at(s, y + base + h / 2), deg, { surface: 'stone' }); }
}
/** Steep gable roof, slate with old snow lying near the eaves. Ridge along `axis`. */
export function gable(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, y0: number, yr: number, axis: 'x' | 'z', o: { mat?: Mat; ends?: Mat } = {}) {
  const m = o.mat ?? 'roof_slate', e = o.ends ?? 'snow_stone', cz = (z0 + z1) / 2, cx = (x0 + x1) / 2, H = yr - y0; const P = (s: number, t: number, side: number): V3 => (axis === 'x' ? [x0 + (x1 - x0) * s, y0 + H * t, side > 0 ? z1 + (cz - z1) * t : z0 + (cz - z0) * t] : [side > 0 ? x1 + (cx - x1) * t : x0 + (cx - x0) * t, y0 + H * t, z0 + (z1 - z0) * s]);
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
  const f = o.foot ?? 2.2, rf = o.roof ?? r * 2.8; b.shape((d) => { d.tess = 1.8; d.lathe('castle_stone_b', [[0.05, y0 - f], [r * 0.55, y0 - f * 0.45], [r * 0.9, y0 - 0.15], [r, y0], [r, y1 - 0.5], [r * 1.12, y1 - 0.3], [r * 1.12, y1]], [x, 0, z], { seg: 12 }); });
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
  b.shape((m) => { m.tess = 1.4; m.at([x, 0, z], [0, dir * Math.PI / 180, 0], () => { const k = y0 + (y1 - y0) * 0.55; exX(m, 'castle_stone', [[0, y0], [d0, y0], [d0, k], [d0 * 0.6, k + 0.7], [d0 * 0.6, y1 - 0.9], [0, y1]], w); m.quad('snow', [-w / 2 - 0.02, k + 0.02, d0 + 0.02], [w / 2 + 0.02, k + 0.02, d0 + 0.02], [w / 2 + 0.02, k + 0.74, d0 * 0.6], [-w / 2 - 0.02, k + 0.74, d0 * 0.6]); m.quad('snow', [-w / 2, y1 - 0.88, d0 * 0.6 + 0.02], [w / 2, y1 - 0.88, d0 * 0.6 + 0.02], [w / 2, y1 + 0.03, 0], [-w / 2, y1 + 0.03, 0]); }); });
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
