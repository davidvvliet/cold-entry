/**
 * Plasterer, joiner and upholsterer of the embassy: true profiles for what the classic picture draws as boxes. Only called when the builder is `fine` (realistic picture).
 * Everything stays inside the boxes it replaces, so nothing the player bumps into changes. Pure: also runs offline.
 */
import { matInfo, type Mat, type MeshBuilder, type V2, type V3 } from '../mesh';

/** Quarter of an ellipse from p to q. 'y': leaves p upwards and arrives level; 'z': leaves p level and arrives upwards. */
const bend = (p: V2, q: V2, first: 'y' | 'z', n = 5): V2[] => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n * Math.PI / 2, s = Math.sin(t), c = 1 - Math.cos(t); return first === 'y' ? [p[0] + (q[0] - p[0]) * c, p[1] + (q[1] - p[1]) * s] : [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * c]; });
/** S-curve made of two of them. */
const ogee = (p: V2, q: V2, first: 'y' | 'z', n = 4): V2[] => { const m: V2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return [...bend(p, m, first, n), ...bend(m, q, first === 'y' ? 'z' : 'y', n)]; };
/** A half round from p to q, standing out by r. */
const bead = (p: V2, q: V2, r: number, n = 7): V2[] => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n * Math.PI; return [p[0] + (q[0] - p[0]) * (1 - Math.cos(t)) / 2 + r * Math.sin(t), p[1] + (q[1] - p[1]) * (1 - Math.cos(t)) / 2]; });

/** Sections as [out of the wall, height], from below upwards. */
export const PROFILE = {
  /** 23 cm of run plaster: bead, big cove, corona, ogee. Height 0 is the ceiling. */
  cornice: [[0, -0.23], [0.011, -0.23], [0.011, -0.221], ...bead([0.011, -0.221], [0.011, -0.203], 0.009), [0.018, -0.203], [0.018, -0.196], ...bend([0.018, -0.196], [0.106, -0.092], 'y', 10), [0.112, -0.092], [0.112, -0.072], [0.122, -0.072], [0.122, -0.064], ...ogee([0.122, -0.064], [0.163, -0.016], 'z', 5), [0.17, -0.016], [0.17, 0]] as V2[],
  /** The same of a lesser room, 14 cm. */
  cove: [[0, -0.14], [0.01, -0.14], [0.01, -0.131], ...bend([0.01, -0.131], [0.088, -0.03], 'y', 10), [0.094, -0.03], [0.094, -0.021], ...bend([0.094, -0.021], [0.112, -0.006], 'z', 4), [0.116, -0.006], [0.116, 0]] as V2[],
  dado: [[0, 0], [0.012, 0], ...bend([0.012, 0], [0.027, 0.02], 'y', 5), [0.031, 0.02], [0.031, 0.026], ...bead([0.031, 0.026], [0.031, 0.045], 0.0135), ...bend([0.029, 0.045], [0.012, 0.055], 'z', 3), [0, 0.0555]] as V2[],
  picture: [[0, 0], [0.008, 0], ...bend([0.008, 0], [0.02, 0.014], 'y', 4), [0.022, 0.014], ...bead([0.022, 0.015], [0.022, 0.029], 0.0075), [0.018, 0.029], ...bend([0.018, 0.029], [0.011, 0.024], 'y', 3), [0, 0.024]] as V2[],
  /** Skirting of height 1: scaled by skirting() */
  rib: [[-0.045, 0], [-0.045, -0.006], ...bend([-0.043, -0.006], [-0.026, -0.022], 'z', 4), [-0.02, -0.022], ...ogee([-0.019, -0.022], [-0.009, -0.038], 'y', 3), ...bead([-0.009, -0.038], [0.009, -0.038], 0).map(([z, y], i, a) => [z, y - 0.007 * Math.sin((i + 1) / a.length * Math.PI)] as V2), ...ogee([0.009, -0.038], [0.019, -0.022], 'z', 3), [0.026, -0.022], ...bend([0.026, -0.022], [0.043, -0.006], 'y', 4), [0.045, -0.006], [0.045, 0]] as V2[],
  /** Edge of a gallery floor, 26 cm high: nosing, fascia, ovolo. */
  edge: [[0, -0.31], [0.008, -0.31], ...ogee([0.008, -0.31], [0.034, -0.27], 'y', 5), [0.036, -0.27], [0.036, -0.262], [0.024, -0.262], [0.024, -0.105], [0.03, -0.105], ...bend([0.03, -0.105], [0.058, -0.066], 'z', 6), [0.064, -0.066], [0.064, -0.052], ...bead([0.064, -0.052], [0.064, -0.006], 0.022), [0.05, -0.002], [0, 0]] as V2[],
};
/** Window board with a rounded nose, 5 cm high. */
export const SILL: V2[] = [[0, -0.03], [0.018, -0.03], ...bend([0.018, -0.03], [0.034, -0.002], 'y', 4), [0.034, 0.012], [0.082, 0.012], ...bead([0.082, 0.012], [0.082, 0.044], 0.012), [0, 0.046]];
/** Rounded edge of a stone step, 3 cm. */
export const NOSE: V2[] = bead([0.006, 0.001], [0.006, 0.03], 0.014);
/** Handrail, a closed section round its middle. */
export const HANDRAIL: V2[] = [[-0.026, -0.03], [0.026, -0.03], [0.026, -0.018], ...bend([0.026, -0.018], [0.04, -0.004], 'z', 3), ...bend([0.045, 0], [0.026, 0.024], 'y', 6), [0.012, 0.03], [-0.012, 0.03], ...bend([-0.026, 0.024], [-0.045, 0], 'z', 6), ...bend([-0.04, -0.004], [-0.026, -0.018], 'y', 3), [-0.026, -0.03]];
export const BALUSTER: V2[] = [[0.0265, 0.03], [0.0265, 0.095], [0.02, 0.1], [0.024, 0.112], [0.017, 0.122], [0.0125, 0.135], [0.026, 0.2], [0.0335, 0.27], [0.03, 0.34], [0.018, 0.44], [0.0125, 0.54], [0.012, 0.565], [0.02, 0.575], [0.02, 0.588], [0.013, 0.598], [0.016, 0.64], [0.0235, 0.7]];
/** Carpet up a flight, from the floor in front of it: section of the runner over the noses. n steps of ry by tz; z = 0 is the first riser. */
export function runner(n: number, ry: number, tz: number): V2[] {
  const P: V2[] = [[0.26, 0.012], [0.03, 0.012], ...bend([0.03, 0.012], [0.014, 0.03], 'z', 3).map(([z, y]) => [z, y] as V2)];
  for (let i = 0; i < n; i++) { const y = (i + 1) * ry, z = -i * tz; P.push([z + 0.013, y - 0.042], ...bend([z + 0.013, y - 0.04], [z + 0.036, y - 0.016], 'y', 3), ...bend([z + 0.036, y - 0.014], [z + 0.016, y + 0.012], 'y', 5)); if (i < n - 1) P.push([z - tz + 0.03, y + 0.011], ...bend([z - tz + 0.03, y + 0.011], [z - tz + 0.013, y + 0.03], 'z', 3)); else P.push([z - tz, y + 0.011]); }
  return P;
}
/** Moulded skirting: a flat board with an ogee on top, or for stone a plinth with a torus. */
export const skirting = (h: number, t: number, stone = false): V2[] => stone
  ? [[t, 0], [t, h * 0.62], [t * 0.8, h * 0.64], ...bead([t * 0.62, h * 0.65], [t * 0.62, h * 0.8], t * 0.36), [t * 0.5, h * 0.8], ...bend([t * 0.5, h * 0.8], [t * 0.2, h * 0.97], 'z', 5).map(([z, y]) => [z, y] as V2), [t * 0.16, h], [0, h]]
  : [[t * 0.72, 0], [t * 0.72, h * 0.7], [t * 0.84, h * 0.72], ...bend([t * 0.84, h * 0.72], [t, h * 0.76], 'z', 3), ...ogee([t, h * 0.77], [t * 0.34, h * 0.95], 'y', 5), [t * 0.28, h * 0.95], [t * 0.28, h], [0, h]];

/**
 * A profile drawn along x from 0 to L; z out of the wall, y up. a, b: how much shorter (+1) or longer (-1) it gets at each end per metre it stands out: 1 in an inner corner, -1 round an outer one, null = sawn off square.
 */
export function along(d: MeshBuilder, mat: Mat, prof: V2[], L: number, a: number | null, b: number | null, o: { tint?: number; seed?: number; /** a strip of cloth this thick: its two edges */ thick?: number } = {}) {
  const p = d.part(mat), s = matInfo(mat).size, n = prof.length, dir: V2[] = []; for (let i = 1; i < n; i++) { const z = prof[i][0] - prof[i - 1][0], y = prof[i][1] - prof[i - 1][1], l = Math.hypot(z, y) || 1e-6; dir.push([y / l, -z / l]); }
  const at = (i: number, j: number): V2 => { const q = dir[i], r = dir[j]; if (!r || q[0] * r[0] + q[1] * r[1] < 0.72) return q; const z = q[0] + r[0], y = q[1] + r[1], l = Math.hypot(z, y) || 1; return [z / l, y / l]; };
  const u0 = o.seed ?? 0; let v = (o.seed ?? 0) * 3.7; const x0 = (z: number) => (a ?? 0) * z, x1 = (z: number) => L - (b ?? 0) * z;
  for (let i = 1; i < n; i++) {
    const [z, y] = prof[i - 1], [e, f] = prof[i], l = Math.hypot(e - z, f - y); if (l < 1e-5) continue; const A = at(i - 1, i - 2), B = at(i - 1, i), w = v + l / s;
    const q = [[x0(z), y, z, A, v], [x1(z), y, z, A, v], [x1(e), f, e, B, w], [x0(e), f, e, B, w]].map((c) => { const [X, Y, Z, N, V] = c as [number, number, number, V2, number]; return d.vert(p, [X, Y, Z], [0, N[1], N[0]], [u0 + X / s, V], o.tint ?? 1); });
    p.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); v = w;
  }
  if (o.thick) for (const [x, nx] of [[0, -1], [L, 1]] as const) for (let i = 1; i < n; i++) { const A = at(i - 1, i - 2), B = at(i - 1, i), [z, y] = prof[i - 1], [e, f] = prof[i], t = o.thick, k = ([[x, y - A[1] * t, z - A[0] * t], [x, y, z], [x, f, e], [x, f - B[1] * t, e - B[0] * t]] as V3[]).map((g) => d.vert(p, g, [nx, 0, 0], [g[2] / s, g[1] / s], 0.8)); if (nx > 0) p.idx.push(k[1], k[0], k[3], k[1], k[3], k[2]); else p.idx.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  // sawn ends; the section may be hollow, so it is filled in strips from the wall
  for (const [end, x, nx] of [[a, 0, -1], [b, L, 1]] as const) if (end === null) for (let i = 1; i < n; i++) { const [z, y] = prof[i - 1], [e, f] = prof[i]; if (Math.abs(f - y) < 1e-5 || Math.max(z, e) < 1e-5) continue; const c: V3[] = [[x, y, Math.min(0, z)], [x, y, z], [x, f, e], [x, f, Math.min(0, e)]], k = c.map((g) => d.vert(p, g, [nx, 0, 0], [g[2] / s, g[1] / s], (o.tint ?? 1) * 0.92)); if ((f > y) === (nx > 0)) p.idx.push(k[1], k[0], k[3], k[1], k[3], k[2]); else p.idx.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
}
/** Boards or plaster lying on a face: x right, y up on the face, towards the viewer. Sections have their height negative there: -0.02 stands out 2 cm. */
const flat = (d: MeshBuilder, x: number, y: number, turn: number, fn: () => void) => d.at([x, y, 0], [0, 0, turn * Math.PI / 180], () => d.at([0, 0, 0], [-Math.PI / 2, 0, 0], fn));
/** Along the inside of a rectangle w by h on a face, mitred: the section's z points inwards. ok: which places (0..w, 0..h) have a face behind them; where one is missing the moulding stops. */
export function around(d: MeshBuilder, mat: Mat, prof: V2[], w: number, h: number, ok?: (x: number, y: number) => boolean) {
  for (const [x, y, r, l] of [[0, 0, 0, w], [w, 0, 90, h], [w, h, 180, w], [0, h, 270, h]] as const) {
    const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180), n = Math.max(1, Math.round(l / 0.25)); let from: number | null = null;
    for (let i = 0; i <= n; i++) { const t = (i + 0.5) / n * l, good = i < n && (!ok || ok(x + c * t, y + s * t)); if (good && from === null) from = i; if (!good && from !== null) { const a = from / n * l, b = i / n * l; flat(d, x + c * a, y + s * a, r, () => along(d, mat, prof, b - a, a < 0.01 ? 1 : null, b > l - 0.01 ? 1 : null, { seed: r * 0.003 + a })); from = null; } }
  }
}
/** Section of an architrave w wide and t thick, from the edge of the opening outwards: bead, two steps, ogee. */
const casing = (w: number, t: number): V2[] => [[0, 0], [0, -t * 0.5], ...bend([0, -t * 0.5], [w * 0.05, -t * 0.62], 'y', 3), [w * 0.09, -t * 0.5], [w * 0.42, -t * 0.52], [w * 0.42, -t * 0.66], [w * 0.7, -t * 0.68], ...ogee([w * 0.72, -t * 0.7], [w * 0.9, -t], 'y', 4), [w * 0.97, -t], [w, -t * 0.92], [w, 0]];
/** Architrave round an opening w by h that stands on the floor (or a sill), seen from the front; x = 0 is its left edge. */
export function architrave(d: MeshBuilder, mat: Mat, w: number, h: number, wide: number, thick: number, tint = 1) {
  const s = casing(wide, thick); flat(d, 0, 0, 90, () => along(d, mat, s, h, null, -1, { tint })); flat(d, 0, h, 0, () => along(d, mat, s, w, -1, -1, { tint, seed: 0.37 })); flat(d, w, h, -90, () => along(d, mat, s, h, -1, null, { tint, seed: 0.71 }));
}
/** Frieze and cornice over a door: w = its width with the architrave, foot at y. Stands out `out` at the top. */
export function hood(d: MeshBuilder, mat: Mat, x: number, y: number, w: number, high: number, out: number, tint = 1) {
  const top: V2[] = [[0, 0], [out * 0.2, 0], ...bend([out * 0.2, 0], [out * 0.42, high * 0.12], 'y', 4), [out * 0.46, high * 0.12], [out * 0.46, high * 0.17], [out * 0.84, high * 0.17], [out * 0.84, high * 0.25], ...ogee([out * 0.84, high * 0.25], [out, high * 0.38], 'y', 4), [out, high * 0.41], [0, high * 0.44]], f = high * 0.56;
  d.box(mat, [w - 0.02, f, 0.024], [x + w / 2, y + f / 2, 0.012], { bevel: 0.003, tint }); const o = { tint, seed: 0.2 };
  d.at([x, y + f, 0], [0, 0, 0], () => along(d, mat, top, w, -1, -1, o)); d.at([x, y + f, 0], [0, -Math.PI / 2, 0], () => along(d, mat, top, 0, 0, -1, o)); d.at([x + w, y + f, 0], [0, Math.PI / 2, 0], () => along(d, mat, top, 0, -1, 0, o));
}
/** Half a pearl hanging from a ceiling: small things in rows must cost next to nothing. */
function dome(d: MeshBuilder, mat: Mat, at: V3, r: number) {
  const p = d.part(mat), n = 7, tip = d.vert(p, [at[0], at[1] - r, at[2]], [0, -1, 0], [at[0], at[2]]), rows = [0.62, 1].map((q) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, h = Math.sqrt(1 - q * q), N: V3 = [Math.cos(a) * q, -h, Math.sin(a) * q]; return d.vert(p, [at[0] + N[0] * r, at[1] + N[1] * r, at[2] + N[2] * r], N, [at[0] + N[0] * r, at[2] + N[2] * r]); }));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.idx.push(tip, rows[0][i], rows[0][j], rows[0][i], rows[1][i], rows[1][j], rows[0][i], rows[1][j], rows[0][j]); }
}
/** Plaster rose of a ceiling at y: turned rings, a ring of leaves and a row of pearls. hole: radius left free in the middle. */
export function rose(d: MeshBuilder, mat: Mat, x: number, y: number, z: number, R: number, hole = 0) {
  const k = R / 1.1, ring = (r: number, w: number, h: number) => { const n = 9, P: V2[] = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; P.push([r - Math.cos(t) * w / 2, -Math.sin(t) * h - 0.0005]); } d.lathe(mat, P, [x, y, z], { seg: 56 }); };
  const base: V2[] = hole ? [[hole, 0.004], [hole, -0.026], [hole + 0.03, -0.03]] : [[0.0005, -0.075 * k], [0.07 * k, -0.07 * k], [0.13 * k, -0.045 * k], [0.16 * k, -0.03 * k]];
  d.lathe(mat, [...base, [0.72 * k, -0.026], [0.76 * k, -0.018], [0.98 * k, -0.016], [1.0 * k, -0.012], [1.02 * k, 0]], [x, y, z], { seg: 56 });
  ring(0.745 * k, 0.05 * k, 0.045); ring(1.0 * k, 0.07 * k, 0.042); if (!hole) ring(0.2 * k, 0.045 * k, 0.05);
  const leaf = (r0: number, r1: number, w: number, a: number, h: number) => { // a leaf from the ring r0 to r1: a rib, two bellied halves, the tip turned down
    const p = d.part(mat), n = 7, m = 4, P = (i: number, j: number): V3 => { const t = i / n, s = j / m - 1, b = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.75 * (1 + 0.1 * Math.cos(t * 31.4)), r = r0 + (r1 - r0) * t, q = s * w * b / 2; return [r, -h * (0.3 + 0.7 * t * t) - h * 0.55 * Math.sin(Math.PI * Math.min(1, Math.abs(s))) * b + (Math.abs(s) > 0.99 ? 0.004 : 0), q]; };
    d.at([x, y - 0.012, z], [0, a, 0], () => { const id: number[][] = []; for (let i = 0; i <= n; i++) { id.push([]); for (let j = 0; j <= 2 * m; j++) { const e = 0.35, A = P(Math.max(0, i - e), j), B = P(Math.min(n, i + e), j), C = P(i, Math.max(0, j - e)), D = P(i, Math.min(2 * m, j + e)), U = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], V = [D[0] - C[0], D[1] - C[1], D[2] - C[2]], N: V3 = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], g = N[1] > 0 ? -1 : 1, c = P(i, j); id[i].push(d.vert(p, c, [N[0] * g, N[1] * g, N[2] * g], [c[0], c[2]], 1)); } } for (let i = 0; i < n; i++) for (let j = 0; j < 2 * m; j++) p.idx.push(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j], id[i + 1][j + 1], id[i][j + 1]); }); };
  const n = 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; leaf(0.77 * k, 0.965 * k, 0.24 * k, a, 0.02); if (!hole) { leaf(0.23 * k, 0.66 * k, 0.2 * k, a, 0.024); } }
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; dome(d, mat, [x + Math.cos(a) * 0.695 * k, y - 0.026, z + Math.sin(a) * 0.695 * k], 0.0135 * k); }
}

const noise = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
/** Cloth hung in pinch pleats, facing -z in its frame like `drape`. y: hem, h: up to the rail. fold: width of a pleat; deep: how far it stands out at the hem. */
export function cloth(d: MeshBuilder, mat: Mat, x: number, y: number, z: number, w: number, h: number, o: { fold?: number; deep?: number; seed?: number; tint?: number; head?: number } = {}) {
  const seed = o.seed ?? x * 3.1 + w, deep = o.deep ?? 0.042, n = Math.max(3, Math.round(w / (o.fold ?? 0.095))), S = 12, R = 16, p = d.part(mat), s = matInfo(mat).size, cut: number[] = [0]; for (let i = 0; i < n; i++) cut.push(cut[i] + 0.7 + 0.6 * noise(seed + i)); const all = cut[n];
  const P = (i: number, j: number): V3 => {
    const t = j / R, g = i / S, k = Math.min(n - 1, Math.floor(g)), f = g - k, sm = f * f * (3 - 2 * f), of = (v: (k: number) => number) => v(k) * (1 - sm) + v(k + 1) * sm /* one pleat runs into the next without a jump */, up = Math.max(0, (t - 0.94) / 0.06), a = deep * (0.55 + 0.45 * (1 - t)) * (0.75 + 0.5 * of((q) => noise(seed + q * 7 + 3))) * (1 - 0.35 * up); // pleats are sewn at the top and open downwards
    const drift = of((q) => (1 - t) * 0.05 * Math.sin(seed + q * 1.3 + t * 2.2) + 0.012 * Math.sin(t * 9 + q * 2 + seed)), X = (cut[k] + (cut[k + 1] - cut[k]) * f) / all, c = Math.cos(f * Math.PI * 2);
    return [-w / 2 + X * w + drift * Math.sin(X * Math.PI) + 0.13 * a * Math.sin(f * Math.PI * 4) * (1 - up), y + h * t + (t < 0.01 ? 0.006 * Math.sin(g * 2.4 + seed) : 0), z - a * c * (1.25 - 0.25 * c * c) - 0.01 * Math.sin(X * 5 + seed) * (1 - t)];
  };
  d.at([x, 0, 0], [0, 0, 0], () => {
    const id: number[][] = [], len: number[] = []; let u = 0; for (let i = 0; i <= n * S; i++) { if (i) { const a = P(i - 1, 4), b = P(i, 4); u += Math.hypot(b[0] - a[0], b[2] - a[2]); } len.push(u); }
    // normals from the cloth as it is drawn, so that none looks the wrong way in a steep fold
    const Q: V3[][] = [], N: V3[][] = []; for (let i = 0; i <= n * S; i++) { Q.push([]); N.push([]); for (let j = 0; j <= R; j++) { Q[i].push(P(Math.min(i, n * S - 1e-6), j)); N[i].push([0, 0, 0]); } }
    const tri = (...c: [number, number][]) => { const [a, b, e] = c.map(([i, j]) => Q[i][j]), U = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], V = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], m = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]]; for (const [i, j] of c) for (let k = 0; k < 3; k++) N[i][j][k] += m[k]; };
    for (let i = 0; i < n * S; i++) for (let j = 0; j < R; j++) { tri([i + 1, j], [i, j], [i, j + 1]); tri([i + 1, j], [i, j + 1], [i + 1, j + 1]); }
    for (let i = 0; i <= n * S; i++) { id.push([]); for (let j = 0; j <= R; j++) id[i].push(d.vert(p, Q[i][j], N[i][j], [len[i] / s, (Q[i][j][1] - y) / s], o.tint ?? 1)); }
    for (let i = 0; i < n * S; i++) for (let j = 0; j < R; j++) p.idx.push(id[i + 1][j], id[i][j], id[i][j + 1], id[i + 1][j], id[i][j + 1], id[i + 1][j + 1]);
  });
}
/** Brass pole on brackets with turned ends and rings, along x. */
export function pole(d: MeshBuilder, x: number, y: number, z: number, w: number, wall: number, rings: number[]) {
  const m = 'lon_brass'; d.cyl(m, 0.016, 0.016, w, [x, y, z], { rot: [0, 0, Math.PI / 2], seg: 16 }); for (const s of [-1, 1]) { d.at([x + s * w / 2, y, z], [0, 0, -s * Math.PI / 2], () => d.lathe(m, [[0.017, -0.012], [0.024, -0.006], [0.024, 0.002], [0.014, 0.01], [0.012, 0.018], [0.026, 0.034], [0.031, 0.05], [0.024, 0.068], [0.008, 0.078], [0.0004, 0.08]], [0, 0, 0], { seg: 18 })); const b = Math.abs(wall - z); d.cyl(m, 0.007, 0.007, b, [x + s * (w / 2 - 0.09), y - 0.02, (z + wall) / 2], { rot: [Math.PI / 2, 0, 0], seg: 10 }); d.box(m, [0.034, 0.09, 0.006], [x + s * (w / 2 - 0.09), y - 0.02, wall + Math.sign(z - wall) * 0.003], { bevel: 0.002 }); }
  for (const r of rings) d.at([r, y - 0.006, z], [0, 0.12 * Math.sin(r * 40), 0], () => { d.lathe(m, [[0.0212, 0], [0.024, -0.0028], [0.0268, 0], [0.024, 0.0028], [0.0212, 0]], [0, 0, 0], { seg: 20, flat: true, rot: [0, 0, Math.PI / 2] }); });
}
/** Column of the hall: Attic base on a square plinth, a shaft that swells, necking, echinus, abacus. */
export function column(d: MeshBuilder, x: number, y: number, z: number, h: number, r: number) {
  const m = 'marble_wall_c', q = 'marble_wall', ring = (c: number, y0: number, y1: number, out: number): V2[] => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [c + out * Math.sin(t), y0 + (y1 - y0) * (1 - Math.cos(t)) / 2]; });
  d.box(q, [r * 2.6, 0.085, r * 2.6], [x, y + 0.0425, z], { bevel: 0.006 });
  d.lathe(q, [[r * 1.1, 0.085], ...ring(r * 1.12, 0.086, 0.14, r * 0.15), [r * 1.1, 0.146], ...bend([r * 1.1, 0.146], [r * 1.02, 0.166], 'z', 3), [r * 1.05, 0.186], ...ring(r * 1.05, 0.19, 0.222, r * 0.09), [r * 1.03, 0.23]], [x, y, z], { seg: 48 });
  const S: V2[] = [[r * 1.06, 0.23], [r * 1.06, 0.242], [r * 1.0, 0.27]]; for (let i = 1; i <= 10; i++) { const t = i / 10; S.push([r * (1 - 0.15 * t ** 1.7), 0.27 + (h - 0.4 - 0.27) * t]); }
  S.push([r * 0.87, h - 0.385]); d.lathe(m, S, [x, y, z], { seg: 48 });
  d.lathe(q, [[r * 0.85, h - 0.385], ...ring(r * 0.86, h - 0.38, h - 0.35, r * 0.1), [r * 0.86, h - 0.345], [r * 0.86, h - 0.25], [r * 0.94, h - 0.246], [r * 0.94, h - 0.235], ...bend([r * 0.96, h - 0.235], [r * 1.24, h - 0.15], 'z', 6), [r * 1.24, h - 0.14]], [x, y, z], { seg: 48 });
  d.box(q, [r * 2.6, 0.1, r * 2.6], [x, y + h - 0.09, z], { bevel: 0.004 }); d.box(q, [r * 2.72, 0.04, r * 2.72], [x, y + h - 0.02, z], { bevel: 0.006 });
}
/**
 * One house of the terrace opposite, seen from 13 m and more: stucco ground floor with channelled joints, stock brick above, a balcony along the first floor, windows set back in the wall.
 * In its frame x runs to the right for somebody who stands before it (0..6), y up from the pavement, the old face at z = 0. lit(k): what glows behind window k, or null.
 */
export function terrace(d: MeshBuilder, i: number, lit: (k: number) => string | null) {
  const w = 'plastic_white', br = 'brick_c', X = [1, 3, 5], hw = 0.525, T = 0.15, floors = [[0.9, 1.9], [4.05, 2.25], [7.6, 1.6]], wall = (m: Mat, x0: number, x1: number, y0: number, y1: number, tint = 1) => d.box(m, [x1 - x0, y1 - y0, T], [(x0 + x1) / 2, (y0 + y1) / 2, T / 2], { skip: 'nz', bevel: 0, tint });
  const piers = [0, ...X.flatMap((x) => [x - hw, x + hw]), 6], door = (f: number, k: number) => f === 0 && k === 2;
  const chan = (y0: number, y1: number): V2[] => { const P: V2[] = [[T, y0]], n = Math.max(1, Math.round((y1 - y0) / 0.32)), s = (y1 - y0) / n; for (let q = 0; q < n; q++) { const y = y0 + q * s; if (q) P.push([T, y - 0.018], [T - 0.028, y - 0.006], [T - 0.028, y + 0.006], [T, y + 0.018]); } P.push([T, y1]); return P; };
  for (let q = 0; q < 4; q++) { const [a, b] = [piers[q * 2], piers[q * 2 + 1]]; d.at([a, 0, 0], [0, 0, 0], () => along(d, w, chan(-0.1, 3.42), b - a, null, null, { tint: 0.86, seed: q })); wall(br, a, b, 3.42, 11.2); }
  X.forEach((x, k) => { // what is under, between and over the windows of one bay
    if (!door(0, k)) wall(w, x - hw, x + hw, -0.1, floors[0][0], 0.84); wall(w, x - hw, x + hw, door(0, k) ? 2.95 : 2.8, 3.42, 0.86); wall(br, x - hw, x + hw, 3.42, floors[1][0]); wall(br, x - hw, x + hw, 6.3, 7.6); wall(br, x - hw, x + hw, 9.2, 11.2);
    floors.forEach(([y, h], f) => {
      const g = i * 9 + f * 3 + k, on = lit(f * 3 + k), blind = [0, 0.18, 0, 0.42, 0, 0, 0.3, 0.1][(g * 5 + 2) % 8], pull = (g * 7) % 5;
      if (door(f, k)) { d.box('painted_door' + ['', '_b', '_c'][i % 3], [0.98, 2.15, 0.05], [x, 1.2, 0.03], { uv: 'fit' }); d.box(w, [1.05, 0.07, 0.09], [x, 2.31, 0.045]); d.quad(on ?? 'glass_dark#spec0.7', [x - hw, 2.34, 0.01], [x + hw, 2.34, 0.01], [x + hw, 2.95, 0.01], [x - hw, 2.95, 0.01]); for (let q = -2; q <= 2; q++) d.box(w, [0.018, 0.62, 0.02], [x + q * 0.09, 2.64, 0.02], { rot: [0, 0, -q * 0.32], bevel: 0 }); d.sphere('lon_brass', 0.035, [x + 0.36, 1.12, 0.075], { seg: 8, rings: 5 }); return; }
      const quad = (m: Mat, x0: number, x1: number, y0: number, y1: number, z: number, t: number) => d.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { tint: t });
      quad(on ?? 'glass_dark#spec0.7', x - hw, x + hw, y, y + h, 0.012, on ? 1 : 0.75 + 0.1 * (g % 3)); if (!on && blind) quad('bed_linen', x - hw, x + hw, y + h * (1 - blind), y + h, 0.0135, 0.42); if (!on && pull === 1) for (const q of [-1, 1]) quad('curtain_net', q < 0 ? x - hw : x + 0.27, q < 0 ? x - 0.27 : x + hw, y, y + h, 0.013, 0.34);
      for (const q of [-1, 1]) d.box(w, [0.055, h, 0.06], [x + q * (hw - 0.027), y + h / 2, 0.042], { bevel: 0, tint: 0.9 }); for (const [q, z, t] of [[0.03, 0.042, 0.06], [h / 2, 0.05, 0.045], [h - 0.028, 0.042, 0.055]]) d.box(w, [hw * 2, t, 0.05], [x, y + q, z], { bevel: 0, tint: 0.9 }); d.box(w, [0.02, h, 0.026], [x, y + h / 2, 0.028], { bevel: 0, tint: 0.9 }); for (const q of [0.25, 0.75]) d.box(w, [hw * 2, 0.02, 0.026], [x, y + h * q, 0.028], { bevel: 0, tint: 0.9 });
      d.at([x - hw - 0.1, y - 0.045, T], [0, 0, 0], () => along(d, w, SILL, hw * 2 + 0.2, null, null, { tint: 0.85 }));
      if (f) d.at([x - hw, y, T], [0, 0, 0], () => { architrave(d, w, hw * 2, h, f === 1 ? 0.17 : 0.13, 0.06, 0.88); if (f === 1) hood(d, w, -0.17, h + 0.17, hw * 2 + 0.34, 0.36, 0.2, 0.88); });
    });
  });
  // bands, the balcony with its iron, the cornice
  d.at([0, 3.42, T], [0, 0, 0], () => along(d, w, [[0, 0], [0.05, 0], ...bend([0.05, 0], [0.3, 0.16], 'y', 6), [0.72, 0.17], [0.76, 0.2], [0.76, 0.27], [0.7, 0.29], [0, 0.3]], 6, null, null, { tint: 0.84 })); for (const x of [0.25, 2, 4, 5.75]) d.box(w, [0.16, 0.3, 0.6], [x, 3.4, T + 0.3], { bevel: 0.02, tint: 0.8 });
  const iron = 'painted_metal_grey', rail = (y: number, t: number, z: number) => d.box(iron, [6, t, 0.03], [3, y, z], { bevel: 0, tint: 0.2 }); rail(3.8, 0.025, 0.84); rail(4.62, 0.04, 0.84); rail(4.46, 0.018, 0.84); for (let q = 0; q < 50; q++) d.box(iron, [0.016, 0.84, 0.016], [0.06 + q * 0.12, 4.2, 0.84], { bevel: 0, tint: 0.2 }); for (let q = 0; q < 13; q++) d.box(iron, [0.2, 0.2, 0.012], [0.3 + q * 0.45, 4.12, 0.84], { rot: [0, 0, Math.PI / 4], bevel: 0, tint: 0.2 });
  d.at([0, 7.02, T], [0, 0, 0], () => along(d, w, PROFILE.dado.map(([z, y]) => [z * 2.4, y * 3] as V2), 6, null, null, { tint: 0.84 })); d.at([0, 11.62, T], [0, 0, 0], () => along(d, w, PROFILE.cornice.map(([z, y]) => [z * 2.6, y * 2.1] as V2), 6, null, null, { tint: 0.86 })); for (let q = 0; q < 20; q++) d.box(w, [0.12, 0.09, 0.16], [0.15 + q * 0.3, 11.33, T + 0.13], { bevel: 0, tint: 0.8 });
  wall(w, 0, 6, 11.6, 12.05, 0.82);
  // porch, steps, area railings, the pipe between two houses
  for (const x of [4.28, 5.72]) { d.lathe(w, [[0.18, 0], [0.18, 0.08], [0.15, 0.1], [0.16, 0.16], [0.135, 0.2], [0.13, 1.2], [0.115, 2.3], [0.13, 2.33], [0.13, 2.37], [0.17, 2.45], [0.17, 2.5]], [x, 0.2, 0.98], { seg: 16, tint: 0.9 }); d.box(w, [0.4, 0.16, 0.4], [x, 0.14, 0.98], { bevel: 0.01, tint: 0.85 }); }
  d.box(w, [1.9, 0.34, 1.14], [5, 2.87, 0.6], { bevel: 0.01, tint: 0.88 }); d.at([4.05, 3.02, 1.17], [0, 0, 0], () => along(d, w, PROFILE.cornice.map(([z, y]) => [z * 0.9, (y + 0.23) * 0.9] as V2), 1.9, -1, -1, { tint: 0.88 })); for (const s of [-1, 1]) d.at([5 + s * 0.95, 3.02, s > 0 ? 1.17 : 0.15], [0, s * Math.PI / 2, 0], () => along(d, w, PROFILE.cornice.map(([z, y]) => [z * 0.9, (y + 0.23) * 0.9] as V2), 1.02, s > 0 ? -1 : null, s > 0 ? null : -1, { tint: 0.88 })); d.box(w, [2.1, 0.02, 1.3], [5, 3.232, 0.68], { bevel: 0, tint: 0.7 });
  for (let q = 0; q < 3; q++) d.box('concrete_stained', [1.9, 0.12, 1.75 - q * 0.3], [5, -0.12 + q * 0.12, 0.88 - q * 0.15], { bevel: 0.012 });
  for (let q = 0; q < 34; q++) { d.box(iron, [0.022, 1.05, 0.022], [0.08 + q * 0.115, 0.44, 1.5], { bevel: 0, tint: 0.2 }); d.cyl(iron, 0.02, 0.001, 0.09, [0.08 + q * 0.115, 1.01, 1.5], { seg: 4, tint: 0.2, caps: false }); } for (const y of [0.1, 0.9]) d.box(iron, [3.95, 0.035, 0.035], [1.98, y, 1.5], { bevel: 0, tint: 0.2 });
  d.cyl(iron, 0.05, 0.05, 11, [0.03, 5.4, T + 0.06], { seg: 8, tint: 0.35, caps: false }); d.box(iron, [0.2, 0.24, 0.16], [0.03, 10.95, T + 0.08], { bevel: 0.01, tint: 0.35 });
}
