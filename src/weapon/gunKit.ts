import { MeshBuilder, type V2, type V3 } from '../core/mesh';

/**
 * Solid shapes for modelling guns from side views. Everything is written in millimetres as (x, y, f):
 * x to the gun's right, y up, f forward. Stored in metres with the muzzle towards -z.
 */
export const P = (x: number, y: number, f: number): V3 => [x / 1000, y / 1000, -f / 1000];
export type Ring = V3[];

/** Skin a stack of equal rings. Closed solids are turned right side out by their volume. */
export function loft(b: MeshBuilder, mat: string, rings: Ring[], o: { capA?: boolean; capB?: boolean; open?: boolean; skip?: (seg: number, edge: number) => boolean; mats?: (seg: number, edge: number) => string; flip?: boolean } = {}) {
  const n = rings[0].length, tris: [V3, V3, V3, string][] = [];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < (o.open ? n - 1 : n); k++) {
    if (o.skip?.(i, k)) continue;
    const a = rings[i][k], q = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k], m = o.mats?.(i, k) ?? mat;
    tris.push([a, q, c, m], [a, c, d, m]);
  }
  const cap = (r: Ring, rev: boolean) => { for (let k = 1; k + 1 < n; k++) tris.push(rev ? [r[0], r[k + 1], r[k], mat] : [r[0], r[k], r[k + 1], mat]); };
  if (o.capA) cap(rings[0], true); if (o.capB) cap(rings[rings.length - 1], false);
  let flip = o.flip ?? false;
  if (o.flip === undefined) { let v = 0; for (const [p, q, r] of tris) v += p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0]); flip = v < 0; }
  for (const [p, q, r, m] of tris) flip ? b.tri(m, p, r, q) : b.tri(m, p, q, r);
}

export function area(o: V2[]) { let s = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s / 2; }
export function inset(o: V2[], d: number): V2[] {
  return o.map((p, i) => {
    const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length];
    const e = (s: V2, t: V2): V2 => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; };
    const n = e(a, p), m = e(p, c), bx = n[0] + m[0], by = n[1] + m[1], k = 2 / Math.max(0.6, bx * bx + by * by);
    return [p[0] + bx * k * d, p[1] + by * k * d] as V2;
  });
}
/** Side-profile plate: outline in (f, y), from x0 to x1, with chamfered rims. `one` leaves the x0 rim and face off: a plate lying on something. */
export function plate(b: MeshBuilder, mat: string, outline: V2[], x0: number, x1: number, bev = 0, o: { bev0?: number; one?: boolean; faces?: string } = {}) {
  const out = area(outline) < 0 ? outline.slice().reverse() : outline, b0 = o.one ? 0 : o.bev0 ?? bev, fm = o.faces ?? mat;
  const inA = inset(out, b0), inB = inset(out, bev), R = (r: V2[], x: number): Ring => r.map((q) => P(x, q[1], q[0]));
  // x0 may be on either side: `s` keeps the solid the right way out
  const s = Math.sign(x1 - x0), rings: Ring[] = [], T = (m: string, a: V3, c: V3, d: V3) => (s > 0 ? b.tri(m, a, c, d) : b.tri(m, a, d, c));
  if (b0 > 0) rings.push(R(inA, x0)); rings.push(R(out, x0 + b0 * s)); rings.push(R(out, x1 - bev * s)); if (bev > 0) rings.push(R(inB, x1));
  const tmp = new MeshBuilder(); tmp.extrude('t', inB, 0); const t = tmp.part('t');
  for (let i = 0; i < t.idx.length; i += 3) {
    const q = [0, 1, 2].map((k) => [t.pos[t.idx[i + k] * 3], t.pos[t.idx[i + k] * 3 + 1]] as V2);
    if (area(q) < 1e-9) continue;
    const r = q.map((w) => inB.findIndex((z) => Math.abs(z[0] - w[0]) < 1e-3 && Math.abs(z[1] - w[1]) < 1e-3)); if (r.some((z) => z < 0)) continue;
    const F = (l: V2[], x: number, k: number) => P(x, l[r[k]][1], l[r[k]][0]);
    T(fm, F(inB, x1, 0), F(inB, x1, 1), F(inB, x1, 2)); if (!o.one) T(fm, F(inA, x0, 2), F(inA, x0, 1), F(inA, x0, 0));
  }
  const n = out.length;
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; T(mat, rings[i][k], rings[i][j], rings[i + 1][j]); T(mat, rings[i][k], rings[i + 1][j], rings[i + 1][k]); }
}
/** Rectangular block. */
export const block = (b: MeshBuilder, mat: string, f0: number, f1: number, y0: number, y1: number, x0: number, x1: number, bev = 0) => plate(b, mat, [[f0, y0], [f1, y0], [f1, y1], [f0, y1]], x0, x1, bev);
/** Round bar along the barrel direction. Profile is [radius, f]. */
export function turned(b: MeshBuilder, mat: string, prof: V2[], seg: number, o: { x?: number; y?: number; mats?: (i: number) => string; inside?: boolean; capA?: boolean; capB?: boolean; phase?: number } = {}) {
  const rings = prof.map(([r, f]) => Array.from({ length: seg }, (_, k) => { const a = (k + (o.phase ?? 0.5)) / seg * Math.PI * 2; return P((o.x ?? 0) + Math.cos(a) * r, (o.y ?? 0) + Math.sin(a) * r, f); }));
  loft(b, mat, rings, { flip: !o.inside, mats: o.mats ? (i) => o.mats!(i) : undefined, capA: o.capA, capB: o.capB });
}
/** Barrel end: a dark hole sunk into the muzzle face at f. */
export function muzzle(b: MeshBuilder, mat: string, r: number, bore: number, f: number, y: number, seg: number) {
  turned(b, mat, [[r, f], [bore, f], [bore * 0.9, f - 9]], seg, { y, mats: (i) => (i ? 'dark' : mat) });
  const e = Array.from({ length: seg }, (_, k) => { const a = (k + 0.5) / seg * Math.PI * 2; return P(Math.cos(a) * bore * 0.9, y + Math.sin(a) * bore * 0.9, f - 9); }); for (let k = 1; k + 1 < seg; k++) b.tri('dark', e[0], e[k + 1], e[k]);
}
/** Pin, knob or button on the side of the gun, from x0 out to x1. */
export function button(b: MeshBuilder, mat: string, f: number, y: number, r: number, x0: number, x1: number, seg = 8, lip = 0.2) {
  const s = Math.sign(x1 - x0), ring = (rr: number, x: number) => Array.from({ length: seg }, (_, k) => { const a = (k + 0.5) / seg * Math.PI * 2; return P(x, y + Math.sin(a) * rr, f + Math.cos(a) * rr); });
  loft(b, mat, [ring(r, x0), ring(r, x1 - s * r * lip), ring(r * (1 - lip * 1.25), x1)], { capB: true, flip: s < 0 });
}
/** Ring across the gun from the right half of its section, listed from the bottom up. */
export function section(h: V2[], f: number, s = 1, dy = 0): Ring {
  const r = h.map(([x, y]) => P(x * s, y * s + dy, f)), l = h.filter((q) => Math.abs(q[0]) > 1e-6).reverse().map(([x, y]) => P(-x * s, y * s + dy, f));
  return [...r, ...l];
}
/** Cross-sections for `blade`: t runs 0 (back edge) to 1 (front edge), w is the share of the half width. */
export const CUT = {
  box: [[0, 0.82], [0.09, 1], [0.91, 1], [1, 0.82]] as V2[], round: [[0, 0.3], [0.1, 0.78], [0.36, 1], [0.7, 1], [0.93, 0.72], [1, 0.26]] as V2[], oval: [[0, 0.45], [0.2, 1], [0.8, 1], [1, 0.45]] as V2[],
};
/** A solid between a front and a back edge seen from the side: magazines, grips, butts. Edges list the same number of points. */
export function blade(b: MeshBuilder, mat: string, front: V2[], back: V2[], hw: number | number[], cut: V2[] = CUT.box, o: { capMat?: string; mats?: (seg: number, edge: number) => string; capA?: boolean; capB?: boolean } = {}) {
  const rings = front.map((q, i) => { const r = back[i], w = typeof hw === 'number' ? hw : hw[i], S = cut.map(([t, k]) => [r[0] + (q[0] - r[0]) * t, r[1] + (q[1] - r[1]) * t, w * k]); return [...S.map((v) => P(v[2], v[1], v[0])), ...S.slice().reverse().map((v) => P(-v[2], v[1], v[0]))]; });
  loft(b, mat, rings, { mats: o.mats, capA: o.capA ?? true, capB: o.capB ?? true });
}
/** Flat strip bent along a path in (f, y): trigger guards. */
export function strip(b: MeshBuilder, mat: string, path: V2[], hw: number, t: number | number[]) {
  const g = path.map((p, i) => { const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l, h = (typeof t === 'number' ? t : t[i]) / 2;
    return ([[hw, h], [hw, -h], [-hw, -h], [-hw, h]] as V2[]).map(([x, o]) => P(x, p[1] + ny * o, p[0] + nx * o)); });
  loft(b, mat, g, { capA: true, capB: true });
}
/** Bent wire through points (x, y, f). */
export const wire = (b: MeshBuilder, mat: string, pts: V3[], r: number, seg = 5) => b.tube(mat, pts.map((q) => P(...q)), r / 1000, { seg });
