/** Building blocks for the radar station that the shared prop library does not have. Pure: also runs in the offline baker. */
import type { LevelBuilder } from '../../world/builder';
import { rad } from '../../world/builder';
import { bx, cy, rod, surf, soft, drumX, drumZ, torus, type V3, type V2 } from '../../props/kit';
import type { MeshBuilder } from '../../core/mesh';
import { hash } from '../../core/rng';
import { matInfo } from '../../core/mesh';

export type B = LevelBuilder;
/** Smooth value noise, 0..1. */
export function vn(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p: number, q: number) => hash(p * 57.3 + q * 131.9);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}
export const fbm = (x: number, y: number) => vn(x, y) * 0.55 + vn(x * 2.3 + 7, y * 2.3) * 0.3 + vn(x * 5.1, y * 5.1 + 3) * 0.15;

/** Even steps that grow towards one end: fine rock where the player stands, coarse far off. */
export function steps(a: number, z: number, cell: number, grow = 1, fineAtEnd = false) { const o: number[] = [0]; let c = cell; const L = Math.abs(z - a); while (o[o.length - 1] + c * 0.6 < L) { o.push(Math.min(L, o[o.length - 1] + c)); c *= grow; } o[o.length - 1] = L; const r = o.map((q) => (fineAtEnd ? z - Math.sign(z - a) * q : a + Math.sign(z - a) * q)); return r.sort((p, q) => p - q); }
/**
 * Ground from a height function. `mat(x, z)` picks the ground per cell (null leaves a hole), so mud, gravel and scrub meet in ragged edges.
 * Texture runs at its real size along the slope: `slope` names the axis the ground climbs along.
 */
export function terrain(b: B, xs: number[], zs: number[], h: (x: number, z: number) => number, mat: (x: number, z: number) => string | null, o: { slope?: 'x' | 'z'; solid?: boolean; sight?: boolean; tint?: (x: number, z: number) => number; jit?: number; facet?: number } = {}) {
  const nx = xs.length, nz = zs.length, P: V3[][] = [], S: number[][] = [], jit = o.jit ?? 0.3, ft = o.facet ?? 0.55;
  for (let j = 0; j < nz; j++) { P.push([]); S.push([]); for (let i = 0; i < nx; i++) { const e = i > 0 && j > 0 && i < nx - 1 && j < nz - 1, cx = e ? (xs[i + 1] - xs[i - 1]) / 2 : 0, cz = e ? (zs[j + 1] - zs[j - 1]) / 2 : 0, x = xs[i] + (hash(i * 7.1 + j * 131.3) - 0.5) * jit * 2 * cx, z = zs[j] + (hash(i * 53.7 + j * 11.9 + 5) - 0.5) * jit * 2 * cz; P[j].push([x, h(x, z), z]); } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = o.slope === 'x' ? P[j][i - 1] : P[j - 1]?.[i], c = P[j][i], k = o.slope === 'x' ? 0 : 2; S[j][i] = !o.slope ? 0 : q ? (o.slope === 'x' ? S[j][i - 1] : S[j - 1][i]) + Math.hypot(c[k] - q[k], c[1] - q[1]) : c[k]; }
  const nrm = (p: V3, q: V3, r: V3): V3 => { const a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n: V3 = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], l = Math.hypot(...n) || 1; return n[1] < 0 ? [-n[0] / l, -n[1] / l, -n[2] / l] : [n[0] / l, n[1] / l, n[2] / l]; };
  const V: V3[][] = P.map((r, j) => r.map((_, i) => { const w = P[j][Math.max(0, i - 1)], e = P[j][Math.min(nx - 1, i + 1)], n = P[Math.max(0, j - 1)][i], s = P[Math.min(nz - 1, j + 1)][i], dx = (e[1] - w[1]) / (e[0] - w[0] || 1), dz = (s[1] - n[1]) / (s[2] - n[2] || 1), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l] as V3; }));
  // where two grounds meet inside a cell it is cut finer, and the pieces are cut along the line where they meet: a wandering edge, no steps
  const K = 3, seam = (m: Parameters<Parameters<B['shape']>[0]>[0], j: number, i: number) => {
    const A = P[j][i], C = P[j][i + 1], D = P[j + 1][i], E = P[j + 1][i + 1]; if (Math.hypot(E[0] - A[0], E[2] - A[2]) > 1.7 || o.slope) return false;
    const mixed = (u: number, v: number, k: 0 | 1 | 2) => (A[k] * (1 - u) + C[k] * u) * (1 - v) + (D[k] * (1 - u) + E[k] * u) * v, M = mat((A[0] + E[0]) / 2, (A[2] + E[2]) / 2), kind = (x: number, z: number) => /* where the ground ends, the cell stays whole */ mat(x + 0.3 * (vn(x * 3.3, z * 3.3 + 9) - 0.5) + 0.1 * (vn(x * 11, z * 11 + 4) - 0.5), z + 0.3 * (vn(x * 3.3 + 30, z * 3.3) - 0.5) + 0.1 * (vn(x * 11 + 7, z * 11) - 0.5)) ?? M;
    const at = (k: number, q: number): V3 => { const rim = k === 0 || q === 0 || k === K || q === K, s = rim ? 0 : 0.4 / K, u = k / K + s * (hash(i * 31.7 + k + j * 7.3 + q * 5.9) - 0.5), v = q / K + s * (hash(i * 13.1 + k * 3.7 + j * 17.9 + q) - 0.5); return [mixed(u, v, 0), mixed(u, v, 1), mixed(u, v, 2)]; };
    const Q: V3[] = [], g: (string | null)[] = []; for (let q = 0; q <= K; q++) for (let k = 0; k <= K; k++) { const c = at(k, q); Q.push(c); g.push(kind(c[0], c[2])); } if (M === null || g.every((t) => t === M)) return false;
    const put = (t: string, pts: V3[]) => { const p = m.part(t), sz = matInfo(t).size, v = pts.map((c) => m.vert(p, c, [0, 1, 0], [c[0] / sz, -c[2] / sz], o.tint?.(c[0], c[2]) ?? 1)); for (let k = 1; k < v.length - 1; k++) p.idx.push(v[0], v[k], v[k + 1]); };
    for (let q = 0; q < K; q++) for (let k = 0; k < K; k++) {
      const I = [(q + 1) * (K + 1) + k, (q + 1) * (K + 1) + k + 1, q * (K + 1) + k + 1, q * (K + 1) + k], c = I.map((n) => Q[n]), t = I.map((n) => g[n] as string), one = t[0], other = t.find((n) => n !== one); if (!other) { put(one, c); continue; }
      const is = t.map((n) => n === one), cut = (a: number, b: number): V3 => { let [x, y] = is[a] ? [c[a], c[b]] : [c[b], c[a]]; for (let n = 0; n < 5; n++) { const h: V3 = [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (x[2] + y[2]) / 2]; if (kind(h[0], h[2]) === one) x = h; else y = h; } return x; };
      const X = [0, 1, 2, 3].map((n) => (is[n] !== is[(n + 1) % 4] ? cut(n, (n + 1) % 4) : null)); if (X.every((n) => n)) { put(other, [X[0]!, c[1], X[1]!]); put(other, [X[2]!, c[3], X[3]!]); put(one, [c[0], X[0]!, X[1]!, c[2], X[2]!, X[3]!]); continue; }
      for (const w of [true, false]) { const pts: V3[] = []; for (let n = 0; n < 4; n++) { if (is[n] === w) pts.push(c[n]); if (X[n]) pts.push(X[n]!); } put(w ? one : other, pts); }
    }
    return true;
  };
  b.shape((m) => { for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (seam(m, j, i)) continue;
    const c = [[j + 1, i], [j + 1, i + 1], [j, i + 1], [j, i]], mid = [(P[j][i][0] + P[j + 1][i + 1][0]) / 2, (P[j][i][2] + P[j + 1][i + 1][2]) / 2], mt = mat(mid[0], mid[1]); if (!mt) continue; const p = m.part(mt), sz = matInfo(mt).size, f = nrm(P[j][i], P[j + 1][i], P[j][i + 1]);
    const v = c.map(([y, x]) => { const q = P[y][x], g = V[y][x], n: V3 = [g[0] + (f[0] - g[0]) * ft, g[1] + (f[1] - g[1]) * ft, g[2] + (f[2] - g[2]) * ft], uv: V2 = o.slope === 'x' ? [q[2] / sz, S[y][x] / sz] : o.slope === 'z' ? [q[0] / sz, -S[y][x] / sz] : [q[0] / sz, -q[2] / sz]; return m.vert(p, q, n, uv, o.tint?.(q[0], q[2]) ?? 1); });
    if (hash(i + j * 77.7) > 0.5) p.idx.push(v[0], v[1], v[2], v[0], v[2], v[3]); else p.idx.push(v[0], v[1], v[3], v[1], v[2], v[3]);
  } }, { collide: !!o.solid, sight: o.sight ?? !!o.solid });
}
/** A builder that brings its own landscape: the realistic view (src/core/hd/land.ts). */
export type Lander = B & { hasLand?: (name: string) => boolean };
/** A piece of landscape with a name. Classic, collision and light always use what `draw` makes; a view that has a better one of that name leaves it out. */
export function land(b: B, name: string, draw: () => void) { if (!(b as Lander).hasLand?.(name)) draw(); }
/** Things the classic picture draws by hand and a view may have as models, `name` of tools/hd-props: [x, y, z, yaw, options] each. The count that gives props their looks stays as it was. */
export function models(b: B, name: string, at: [number, number, number, number, Record<string, unknown>?][], draw: () => void) { if (!(b as Lander).hasLand?.(name)) return draw(); const c = b as unknown as { seed: number }, n = c.seed; for (const [x, y, z, yaw, o] of at) b.prop(name, x, y, z, yaw, o); c.seed = n; }

/** Dead mountain grass: a handful of bent blades. */
export function tuft(b: B, x: number, y: number, z: number, h: number, seed: number) { const m = b.noshadow, p = m.part('grass_dead#two'); for (let i = 0; i < 6; i++) { const r = (k: number) => hash(seed * 13.7 + i * 3.1 + k), a = r(1) * 6.28, w = 0.02 + 0.022 * r(2), l = h * (0.55 + 0.6 * r(3)), bx0 = x + (r(4) - 0.5) * 0.22, bz0 = z + (r(5) - 0.5) * 0.22, lean = 0.25 + 0.5 * r(6), c = Math.cos(a), s = Math.sin(a), n: V3 = [c * 0.3, 0.95, s * 0.3], t = 0.75 + 0.5 * r(7); const i0 = m.vert(p, [bx0 - s * w, y - 0.02, bz0 + c * w], n, [0, 0], t * 0.55), i1 = m.vert(p, [bx0 + s * w, y - 0.02, bz0 - c * w], n, [w, 0], t * 0.55), i2 = m.vert(p, [bx0 + c * l * lean, y + l, bz0 + s * l * lean], n, [w / 2, l / 2], t * 1.15); p.idx.push(i0, i1, i2); } }
/** Planks on battens over the mud. */
export function duckboard(b: B, pts: V2[], y = 0.03, w = 0.62) { const d = b.noshadow; let k = 0; for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); d.at([x0, y, z0], [0, a, 0], () => { for (const s of [-1, 1]) d.box('castle_wood_b', [0.06, 0.05, L], [s * w * 0.36, 0, L / 2], { tess: 2, skip: 'ny' }); for (let q = 0.08; q < L; q += 0.21) { k++; if (hash(k * 3.3 + x0) < 0.06) continue; d.box('castle_wood_c', [w, 0.025, 0.13], [(hash(k * 7.7) - 0.5) * 0.05, 0.036, q], { rot: [0, (hash(k * 1.9) - 0.5) * 0.09, 0], tess: 2, skip: 'ny', tint: 0.75 + 0.4 * hash(k) }); } }); } }
/** A pair of wheel ruts pressed into soft ground, with water standing in them. In `noshadow`, so that the bake does not black out the ground just under them. */
export function ruts(b: B, pts: V2[], gauge = 1.75, y = 0.02, seed = 1) {
  const L: number[] = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = L[L.length - 1], at = (s: number): [number, number, number, number] => { let i = 1; while (i < pts.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1]), k = t * t * (3 - 2 * t), a = pts[i - 1], c = pts[i], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz); void k; return [a[0] + dx * t, a[1] + dz * t, -dz / l, dx / l]; };
  for (const side of [-1, 1]) {
    // the wheel sinks in where the ground is soft and leaves hardly a mark where it is hard; both ends run out
    const n = Math.round(T / 0.35), soft = (j: number) => Math.min(1, Math.min(j, n - j) / 4) * (0.3 + 0.85 * Math.min(1, Math.max(0, 1.9 * vn(j * 0.16, seed * 2.7 + side) - 0.25)));
    const row = (j: number, o: number, h: number): V3 => { const s = T * j / n, [x, z, nx, nz] = at(s), k = soft(j), rim = Math.abs(o) > 0.3 ? 0.13 * (vn(j * 0.83 + o * 9, seed + side) - 0.35) : 0, q = side * gauge / 2 + (o + Math.sign(o) * rim) * (0.45 + 0.65 * k) + 0.12 * (vn(j * 0.115, seed * 3 + side) - 0.5); return [x + nx * q, y + h * (0.25 + 0.75 * k), z + nz * q]; };
    const prof: V2[] = [[-0.36, 0], [-0.24, 0.05], [-0.13, 0.008], [0.13, 0.008], [0.24, 0.05], [0.36, 0]];
    for (let j = 0; j < n; j++) {
      const k = soft(j + 0.5); if (k < 0.16) continue;
      for (let i = 1; i < prof.length; i++) b.noshadow.quad(i === 3 ? 'mud#spec0.7' : 'mud#spec0.3', row(j, ...prof[i - 1]), row(j, ...prof[i]), row(j + 1, ...prof[i]), row(j + 1, ...prof[i - 1]), { tess: 9, tint: i === 3 ? 0.98 - 0.2 * k : 1.05 });
      // water stands in the deepest stretches and runs out to a point at both ends
      const wet = (g: number) => 0.15 * Math.sqrt(Math.min(1, Math.max(0, (vn(g * 0.155, seed * 5.5 + side) - 0.47) * 6) * Math.max(0, (soft(g) - 0.55) * 4))), w0 = wet(j), w1 = wet(j + 1);
      if (w0 + w1 > 0.01) b.noshadow.quad('water_dark#blend#op0.45#spec1.0', row(j, -w0, 0.02), row(j, w0, 0.02), row(j + 1, w1, 0.02), row(j + 1, -w1, 0.02), { tess: 9, tint: 0.7, uv: [[0, j * 0.175], [0.13, j * 0.175], [0.13, j * 0.175 + 0.175], [0, j * 0.175 + 0.175]] });
    }
  }
}

/** Steel grating over a trench, level with the ground: feet and boots ring on it, light and rain come through, a crouched man below is out of sight. */
export function grating(b: B, x0: number, z0: number, x1: number, z1: number, y = 0) {
  const alongX = x1 - x0 > z1 - z0, L = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 1.2)), d = b.detail;
  b.shape((m) => { m.quad('grating_floor#two', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 0.6 }); }, { surface: 'metal' });
  for (let i = 0; i <= n; i++) { const t = i / n; if (alongX) d.box('rust_metal', [0.07, 0.07, z1 - z0], [x0 + L * t, y - 0.04, (z0 + z1) / 2]); else d.box('rust_metal', [x1 - x0, 0.07, 0.07], [(x0 + x1) / 2, y - 0.04, z0 + L * t]); }
  for (const s of [0, 1]) { if (alongX) d.box('galvanised_b', [L, 0.05, 0.06], [(x0 + x1) / 2, y - 0.02, s ? z1 - 0.03 : z0 + 0.03], { tess: 1.2 }); else d.box('galvanised_b', [0.06, 0.05, L], [s ? x1 - 0.03 : x0 + 0.03, y - 0.02, (z0 + z1) / 2], { tess: 1.2 }); }
}
/** Black cables on brackets along a trench wall. */
export function cables(b: B, p: V3, q: V3, side: V3, n = 3) {
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]), k = Math.max(2, Math.round(L / 1.5));
  for (let c = 0; c < n; c++) {
    const pts: V3[] = []; for (let i = 0; i <= k * 2; i++) { const t = i / (k * 2), sag = i % 2 ? 0.05 + 0.02 * c : 0; pts.push([p[0] + (q[0] - p[0]) * t + side[0] * 0.05, p[1] + 0.32 + c * 0.13 - sag, p[2] + (q[2] - p[2]) * t + side[2] * 0.05]); }
    b.detail.tube(c === 1 ? 'pipe_lagged' : 'plastic_black', pts, 0.026 + 0.008 * ((c * 7) % 3), { seg: 5 });
  }
  for (let i = 0; i <= k; i++) { const t = i / k; b.detail.box('galvanised_b', [0.03 + Math.abs(side[0]) * 0.08, 0.5, 0.03 + Math.abs(side[2]) * 0.08], [p[0] + (q[0] - p[0]) * t, p[1] + 0.45, p[2] + (q[2] - p[2]) * t], { tess: 9 }); }
}

/** Steel-framed window: hole, wet glass, glazing bars, sill. `axis` is the way the wall runs; `out` = +1/-1, the outer side. */
export function win(b: B, x: number, y: number, z: number, axis: 'x' | 'z', w: number, h: number, wall: number, out: 1 | -1, o: { bars?: [number, number]; frame?: string; bullet?: boolean; broken?: boolean; glass?: string } = {}) {
  b.opening(x, y, z, axis, w, h, wall + 0.02, { wall: 'plaster_cracked_c', ceil: 'plaster_cracked_c', floor: 'concrete_stained' });
  const f = o.frame ?? 'painted_metal_grey_b', r = axis === 'x' ? 0 : Math.PI / 2, d = b.detail, [nx, ny] = o.bars ?? [2, 2];
  d.at([x, y, z], [0, r, 0], () => {
    for (const s of [-1, 1]) { d.box(f, [0.05, h, 0.06], [s * (w / 2 - 0.025), h / 2, 0]); d.box(f, [w, 0.05, 0.06], [0, s > 0 ? h - 0.025 : 0.025, 0]); }
    for (let i = 1; i < nx; i++) d.box(f, [0.032, h, 0.04], [-w / 2 + w * i / nx, h / 2, 0], { tess: 9 }); for (let i = 1; i < ny; i++) d.box(f, [w, 0.032, 0.04], [0, h * i / ny, 0], { tess: 9 });
    d.quad((o.glass ?? 'glass_rain') + '#blend#two', [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], { tess: 1.2, tint: 0.75 });
    d.box('concrete_stained', [w + 0.16, 0.06, 0.1], [0, -0.02, (axis === 'x' ? out : out) * (wall / 2 + 0.04)]);
  });
  b.clipBox(axis === 'x' ? [w, h, 0.03] : [0.03, h, w], [x, y + h / 2, z], 0, { surface: 'glass', sight: false });
}
/** Round concrete drum or pipe section, collides. */
export function drum(b: B, mat: string, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 18, top = 'concrete_floor_b') { b.shape((m) => { m.cyl(mat, r0, r1, h, [x, y + h / 2, z], { seg, capMat: top, caps: 'top' }); }); }

/** Bolted ladder. The climb itself is scripted (see script.ts). `yaw` is the side it is climbed from. */
export function ladderGeo(b: B, x: number, y0: number, z: number, y1: number, yaw: number) {
  b.detail.at([x, y0, z], [0, rad(yaw), 0], () => { const d = b.detail, h = y1 - y0 + 0.95; for (const s of [-1, 1]) d.box('ladder_metal', [0.05, h, 0.03], [s * 0.22, h / 2, 0]); for (let y = 0.28; y < h - 0.8; y += 0.3) rod(d, 'ladder_metal', [-0.21, y, 0], [0.21, y, 0], 0.013, { seg: 5 }); for (let y = 1; y < h - 1; y += 2) for (const s of [-1, 1]) d.box('galvanised_b', [0.04, 0.04, 0.16], [s * 0.22, y, -0.08], { tess: 9 }); });
}
/** Tube handrail between points at floor level. */
export function rail(b: B, pts: V3[], o: { h?: number; clip?: boolean; mat?: string } = {}) {
  const h = o.h ?? 1.02, m = o.mat ?? 'painted_metal_yellow', d = b.detail;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(L / 1.6)); for (const k of [h, h * 0.52]) rod(d, m, [p[0], p[1] + k, p[2]], [q[0], q[1] + k, q[2]], 0.019, { seg: 5 });
    for (let j = 0; j <= n; j++) { const t = j / n; rod(d, m, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + h, p[2] + (q[2] - p[2]) * t], 0.019, { seg: 5 }); }
    if (o.clip !== false) b.clipBox([Math.max(0.05, Math.abs(q[0] - p[0])), h, Math.max(0.05, Math.abs(q[2] - p[2]))], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + h / 2, (p[2] + q[2]) / 2], 0, { surface: 'metal', sight: false, bullet: false });
  }
}
/** Overhead line sagging between two points. */
export function wire(b: B, p: V3, q: V3, sag = 0.7, r = 0.014, mat = 'plastic_black') { const pts: V3[] = [], n = 9; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]); } b.detail.tube(mat, pts, r, { seg: 4 }); }

/** Ship-type six-cylinder diesel with alternator, 5.4 m along X, 2.2 m high. The heart of the generator hall. */
export function diesel(m: MeshBuilder, k = 0) {
  const g = k ? 'painted_metal_green_b' : 'painted_metal_green', bl = 'hull_black';
  bx(m, 'concrete_stained', 5.8, 0.22, 1.9, 0, 0, 0); bx(m, bl, 5.4, 0.14, 1.1, 0, 0.22, 0);
  bx(m, g, 3.0, 0.72, 0.98, -0.9, 0.36, 0, { bevel: 0.05 }); bx(m, g, 2.9, 0.5, 0.72, -0.9, 1.08, 0, { bevel: 0.05 });
  for (let i = 0; i < 6; i++) { const x = -2.05 + i * 0.46; bx(m, g, 0.4, 0.3, 0.6, x, 1.58, 0, { bevel: 0.05, tint: 1.08 }); bx(m, bl, 0.3, 0.12, 0.36, x, 1.88, 0, { bevel: 0.04 }); for (const s of [-1, 1]) { bx(m, bl, 0.3, 0.34, 0.03, x, 0.58, s * 0.5, { bevel: 0.01 }); for (const [a, c] of [[-0.11, 0.07], [0.11, 0.07], [-0.11, 0.27], [0.11, 0.27]] as V2[]) drumZ(m, 'galvanised', 0.018, 0.02, x + a, 0.58 + c, s * 0.52, { seg: 6 }); } m.tube('brass', [[x + 0.1, 1.3, 0.38], [x + 0.12, 1.55, 0.42], [x + 0.05, 1.86, 0.2]], 0.012, { seg: 4 }); m.tube(bl, [[x, 1.68, -0.28], [x, 1.72, -0.46]], 0.07, { seg: 7 }); }
  drumX(m, 'pipe_lagged', 0.13, 2.9, -0.9, 1.74, -0.52, { seg: 10 }); m.tube('pipe_lagged', [[-2.35, 1.74, -0.52], [-2.5, 1.85, -0.52], [-2.55, 2.2, -0.52], [-2.55, 5.4, -0.52]], 0.14, { seg: 10 }); torus(m, 'galvanised', 0.16, 0.02, [-2.55, 2.3, -0.52], { seg: 12, tube: 4 });
  drumX(m, bl, 0.62, 0.2, 0.75, 1.0, 0, { seg: 22 }); drumX(m, 'painted_metal_red', 0.5, 0.04, 0.87, 1.0, 0, { seg: 22 }); bx(m, 'painted_metal_yellow', 0.34, 0.75, 1.36, 0.75, 0.36, 0, { bevel: 0.03 });
  drumX(m, g, 0.56, 1.25, 1.65, 0.98, 0, { seg: 18 }); drumX(m, bl, 0.42, 0.2, 2.36, 0.98, 0, { seg: 16 }); bx(m, bl, 1.1, 0.3, 0.8, 1.65, 0.36, 0); bx(m, 'electrical_panel', 0.5, 0.42, 0.3, 1.65, 1.5, 0, { uv: 'fit', bevel: 0.01 });
  for (let i = 0; i < 5; i++) torus(m, bl, 0.565, 0.012, [1.15 + i * 0.25, 0.98, 0], { rot: [0, 0, Math.PI / 2], seg: 18, tube: 4 });
  bx(m, 'control_panel', 0.7, 0.5, 0.14, -0.1, 1.25, 0.56, { bevel: 0.01 }); for (let i = 0; i < 4; i++) { drumZ(m, 'chrome', 0.05, 0.03, -0.34 + i * 0.16, 1.6, 0.64, { seg: 10 }); drumZ(m, 'plastic_white', 0.042, 0.012, -0.34 + i * 0.16, 1.6, 0.655, { seg: 10 }); }
  m.tube('pipe', [[-2.45, 0.7, 0.3], [-2.75, 0.7, 0.35], [-2.8, 0.3, 0.6], [-2.8, 0.02, 1.0]], 0.05, { seg: 7 }); cy(m, bl, 0.17, 0.17, 0.5, -2.62, 0.5, -0.1, { seg: 10 });
  m.collide([5.5, 1.6, 1.15], [0, 0.8, 0], { surface: 'metal' }); m.collide([2.9, 0.6, 0.8], [-0.9, 1.8, 0], { surface: 'metal' }); m.collide([5.8, 0.22, 1.9], [0, 0.11, 0], { surface: 'concrete' });
}
/** Hoist for the cylinder heads: a rolled beam from wall to wall over both engines, on a bracket at each end and bolted up under the two girders that carry the roof; the trolley runs on its lower flange between two stops, clear of the lamps. */
export function hoistway(m: MeshBuilder) {
  const Y = 'painted_metal_yellow', K = 'hull_black', G = 'galvanised_b', Z = 42.7, X0 = 10.3, X1 = 27.7, Z0 = 34.3, Z1 = 47.7;
  // the girders: up against the sheets of the roof, both ends on a pad of concrete in the brickwork
  for (const x of [15, 21.5]) { for (const y of [5.25, 5.58]) m.box(K, [0.18, 0.03, Z1 - Z0], [x, y, (Z0 + Z1) / 2], { tess: 2 }); m.box(K, [0.03, 0.3, Z1 - Z0], [x, 5.415, (Z0 + Z1) / 2], { tess: 2 });
    for (const [z, s] of [[Z0, 1], [Z1, -1]]) { m.box('concrete_stained', [0.44, 0.24, 0.16], [x, 5.11, z + s * 0.08], { bevel: 0.012 }); m.box(K, [0.15, 0.3, 0.012], [x, 5.415, z + s * 0.2]); } }
  // the beam
  for (const y of [4.965, 5.215]) m.box(Y, [X1 - X0, 0.03, 0.16], [(X0 + X1) / 2, y, Z], { tess: 2 }); m.box(Y, [X1 - X0, 0.22, 0.03], [(X0 + X1) / 2, 5.09, Z], { tess: 2 });
  for (const x of [15, 21.5]) for (const s of [-1, 1]) for (const q of [-1, 1]) { m.box(Y, [0.012, 0.22, 0.065], [x + s * 0.06, 5.09, Z + q * 0.047]); m.box(G, [0.05, 0.012, 0.05], [x + s * 0.06, 5.272, Z + q * 0.055]); m.cyl(G, 0.011, 0.011, 0.1, [x + s * 0.06, 5.235, Z + q * 0.055], { seg: 6 }); }
  for (const [x, s] of [[X0, 1], [X1, -1]]) {
    m.box(K, [0.02, 0.62, 0.34], [x + s * 0.01, 4.86, Z]); for (const q of [-1, 1]) for (const y of [4.61, 4.82, 5.11]) m.cyl(G, 0.02, 0.02, 0.03, [x + s * 0.03, y, Z + q * 0.13], { rot: [0, 0, Math.PI / 2], seg: 6 });
    m.box(K, [0.4, 0.03, 0.2], [x + s * 0.21, 4.935, Z]); for (const q of [-1, 1]) { m.box(K, [Math.hypot(0.34, 0.3), 0.05, 0.014], [x + s * 0.19, 4.775, Z + q * 0.07], { rot: [0, 0, s * Math.atan2(0.3, 0.34)] }); m.cyl(G, 0.012, 0.012, 0.09, [x + s * 0.3, 4.95, Z + q * 0.06], { seg: 6 }); }
  }
  // stops, and the trolley with the eye that the hoist hangs from
  for (const x of [15.35, 18.95]) for (const q of [-1, 1]) m.box(K, [0.05, 0.07, 0.05], [x, 5.015, Z + q * 0.05]);
  for (const q of [-1, 1]) { m.box(K, [0.34, 0.24, 0.014], [16.6, 4.99, Z + q * 0.1], { bevel: 0.004 }); for (const x of [-0.1, 0.1]) { m.cyl(K, 0.042, 0.042, 0.03, [16.6 + x, 5.022, Z + q * 0.06], { rot: [Math.PI / 2, 0, 0], seg: 12 }); m.cyl(G, 0.018, 0.018, 0.02, [16.6 + x, 5.022, Z + q * 0.115], { rot: [Math.PI / 2, 0, 0], seg: 6 }); } }
  for (const x of [-0.12, 0.12]) m.cyl(G, 0.011, 0.011, 0.24, [16.6 + x, 4.895, Z], { rot: [Math.PI / 2, 0, 0], seg: 6 }); m.box(K, [0.3, 0.05, 0.05], [16.6, 4.895, Z]); torus(m, G, 0.045, 0.011, [16.6, 4.83, Z], { rot: [Math.PI / 2, 0, 0], seg: 12, tube: 5 });
}
/** Rounded boulder. Collides as a box a little smaller than it looks. */
export function boulder(b: B, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, seed = 1, mat = 'rock_b') {
  const m = b.detail; m.push([x, y, z], [0, rad(yaw), 0]); soft(m, mat, [w, h * 1.5, d], [0, h * 0.25, 0], { e: 0.62, seg: 12, rings: 7, noise: (p) => 0.34 * (vn(p[0] * 2.2 + seed * 3.1, p[1] * 2.2 + p[2] * 2.7 + seed) - 0.5) });
  m.collide([w * 0.8, h * 0.94, d * 0.8], [0, h * 0.47, 0], { surface: 'stone' }); m.pop();
}
export { bx, cy, rod, surf, soft, drumX, drumZ, torus, rad };
export type { V3, V2 };

/** The thing to wreck: a tall transmitter cabinet with lit valves behind a glass door. `o.dead`: valves out, door hanging, loom cut. */
export function valveCabinet(m: MeshBuilder, o: Record<string, unknown> = {}) {
  const dead = !!o.dead, g = 'painted_metal_grey', H = 2.0;
  bx(m, 'hull_black', 0.98, 0.1, 0.62, 0, 0, 0); bx(m, g, 0.04, H, 0.62, -0.47, 0.1, 0); bx(m, g, 0.04, H, 0.62, 0.47, 0.1, 0); bx(m, g, 0.98, H, 0.04, 0, 0.1, -0.29); bx(m, g, 0.98, 0.05, 0.64, 0, H + 0.08, 0); bx(m, g, 0.9, 0.62, 0.05, 0, 0.1, 0.28);
  bx(m, 'control_panel', 0.86, 0.5, 0.012, 0, 0.16, 0.31); bx(m, 'painted_metal_red', 0.9, 0.09, 0.02, 0, 0.74, 0.3); bx(m, g, 0.9, 0.12, 0.05, 0, 1.96, 0.28);
  for (let k = 0; k < 3; k++) { const y = 0.86 + k * 0.37; bx(m, 'galvanised_b', 0.88, 0.02, 0.5, 0, y, -0.02); for (let i = 0; i < 5; i++) { const x = -0.34 + i * 0.17; if (dead && (i * 7 + k * 3) % 4 !== 0) continue; cy(m, 'plastic_black', 0.03, 0.03, 0.03, x, y + 0.02, 0.08, { seg: 7 }); m.sphere(dead ? 'hull_black' : 'candle_wax#glow1', [0.036, 0.075, 0.036], [x, y + 0.13, 0.08], { seg: 7, rings: 5, tint: dead ? 0.4 : 0.9 }); } for (let i = 0; i < 3; i++) m.box('hull_black', [0.2, 0.14, 0.14], [-0.28 + i * 0.28, y + 0.09, -0.14], { bevel: 0.01 }); }
  const door = () => { for (const x of [0.02, 0.86]) m.box(g, [0.05, 1.16, 0.03], [x, 0, 0]); for (const y of [-0.57, 0.57]) m.box(g, [0.88, 0.05, 0.03], [0.44, y, 0]); m.quad('glass_dirty#blend#two', [0.04, -0.55, 0], [0.84, -0.55, 0], [0.84, 0.55, 0], [0.04, 0.55, 0], { tint: 0.5 }); };
  if (dead) { m.at([-0.45, 1.38, 0.31], [0, -1.7, 0.04], door); m.tube('plastic_black', [[-0.2, 1.7, 0.1], [-0.12, 1.3, 0.38], [0.02, 0.9, 0.42], [0.05, 0.62, 0.36]], 0.014, { seg: 4 }); m.tube('painted_metal_red', [[0.2, 1.9, 0.1], [0.22, 1.5, 0.35], [0.14, 1.1, 0.4]], 0.01, { seg: 4 }); m.tube('brass', [[0.3, 1.2, 0.1], [0.33, 0.95, 0.4], [0.28, 0.7, 0.44]], 0.008, { seg: 4 }); }
  else m.at([-0.45, 1.38, 0.32], [0, 0, 0], door);
  if (o.collide !== false) m.collide([1, 2.15, 0.66], [0, 1.07, 0], { surface: 'metal' });
}
/** Drum of the searchlight, looking along -Z, pivot at the trunnion. */
export function searchlight(m: MeshBuilder) {
  drumZ(m, 'painted_metal_green', 0.3, 0.42, 0, 0, -0.02, { seg: 18 }); drumZ(m, 'hull_black', 0.32, 0.05, 0, 0, -0.23, { seg: 18 }); drumZ(m, 'plastic_white#glow1', 0.27, 0.02, 0, 0, -0.25, { seg: 18 }); drumZ(m, 'painted_metal_green', 0.2, 0.1, 0, 0, 0.24, { seg: 14 });
  for (let i = -2; i <= 2; i++) m.box('hull_black', [0.012, 0.56, 0.02], [i * 0.1, 0, -0.27]); for (const s of [-1, 1]) { m.box('painted_metal_green', [0.03, 0.5, 0.07], [s * 0.34, -0.22, 0]); rod(m, 'galvanised', [s * 0.2, 0.05, 0.3], [s * 0.2, -0.05, 0.5], 0.015, { seg: 5 }); }
}
/** Army blanket over a sleeping man; head end towards -Z. */
export function blanket(m: MeshBuilder) { surf(m, 'canvas_olive#two', 12, 16, (u, v0) => { /* the first two rows hang down over his feet */ const v = Math.max(0, (v0 * 16 - 2) / 14), foot = Math.min(1, v0 * 8), x = (u - 0.5) * 0.9, z = 0.97 - v * 1.43 + 0.012 * (1 - foot), d = Math.min(1, Math.abs(x) / 0.45), legs = 1 - Math.min(1, v * 1.5), body = (0.5 + 0.03 * Math.sin(v * 7 + 4.2)) * Math.pow(Math.max(0, 1 - (d / 0.97) ** (2.3 - 0.75 * legs)), 0.6 + 0.35 * legs) + 0.028 * d * (1 - d) * 4 * Math.sin(v * 23 + x * 9 + 2 * vn(u * 3, v * 4)); return [x, 0.035 + Math.max(body, 0) * foot + 0.025 * (vn(u * 6, v * 9) - 0.5), z]; }, { uv: 'world', crease: 60 }); }
/** Two metres of sandbag breastwork, sagging and wet, 1 m high, facing +Z. */
export function bags(b: B, x: number, y: number, z: number, yaw = 0) {
  const m = b.detail, r = (k: number) => hash(x * 3.1 + z * 7.7 + k * 1.37); m.push([x, y, z], [0, rad(yaw), 0]); let k = 0;
  for (let row = 0; row < 6; row++) { const n = row % 2 ? 4 : 5; for (let i = 0; i < n; i++) { k++; if (row === 5 && r(k) < 0.3) continue; const L = 0.44 + 0.05 * r(k + 9); soft(m, 'sandbag', [L, 0.19, 0.42], [(i - (n - 1) / 2) * 0.41 + (r(k) - 0.5) * 0.05, 0.085 + row * 0.155 + (r(k + 3) - 0.5) * 0.015, (r(k + 5) - 0.5) * 0.06], { e: 0.55, seg: 8, rings: 4, rot: [(r(k + 1) - 0.5) * 0.1, (r(k + 2) - 0.5) * 0.14, (r(k + 4) - 0.5) * 0.08], tint: 0.72 + 0.3 * r(k + 6) }); } }
  m.collide([2, 0.96, 0.46], [0, 0.48, 0], { surface: 'dirt' }); m.pop();
}
/** A bay of the boundary fence along Z: two posts, three strands, chain link. The long run is seen from afar, so it stays light. */
export function fence(b: B, x: number, y: number, z: number, L = 2.5) {
  const m = b.detail, u = L / 0.45, v = 2 / 0.45; m.tube('galvanised', [[x, y, z - L / 2], [x, y + 2.15, z - L / 2], [x + 0.22, y + 2.42, z - L / 2]], 0.028, { seg: 5 });
  for (const h of [0.08, 2.0]) m.tube('galvanised', [[x, y + h, z - L / 2], [x, y + h - 0.012, z], [x, y + h, z + L / 2]], 0.011, { seg: 3 }); for (const k of [0.4, 0.95]) m.tube('galvanised', [[x + 0.22 * k, y + 2.15 + 0.27 * k, z - L / 2], [x + 0.22 * k, y + 2.12 + 0.27 * k, z], [x + 0.22 * k, y + 2.15 + 0.27 * k, z + L / 2]], 0.01, { seg: 3 });
  m.quad('chain_link#two', [x, y + 0.04, z + L / 2], [x, y + 0.04, z - L / 2], [x, y + 2, z - L / 2], [x, y + 2, z + L / 2], { uv: [[0, 0], [u, 0], [u, v], [0, v]] });
}
/** Is this point over (or in) the cable trench? */
export const inTrench = (x: number, z: number) => (x > 2.2 && x < 45.1 && z > 27 && z < 29) || (x > 9.1 && x < 11.3 && z > 13 && z < 28) || (x > 17.9 && x < 20.1 && z > 28 && z < 37.4) || (x > 42.9 && x < 45.1 && z > 7.4 && z < 28) || (x > 2.2 && x < 4.4 && z > 28 && z < 44.8);
