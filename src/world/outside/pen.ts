/**
 * Draws for both pictures at once. Everything is given in the frame of a wall or a slope: x to the right as one looks at it, y up it, z out of it, metres.
 * `fine` is true while the realistic picture is built: then edges are rounded, bricks are bricks and round things are round. The classic picture gets the same shapes with as few triangles as will do.
 */
import { Vector3 } from 'three';
import { MeshBuilder, matInfo, planar, cross, sub, norm, type Mat, type V2, type V3 } from '../../core/mesh';
import { hash } from '../../core/rng';

const _p = new Vector3(), D = Math.PI / 180;
/** Section as [out, up], from below upwards. */ export type Prof = V2[];
/** How a strip ends: round an outer corner, into an inner one, sawn off and closed (null), or left open. */ export type End = 'out' | 'in' | 'open' | null;
export interface Ink { tint?: number; /** no shadow in the realistic picture */ flat?: boolean; /** grain or bricks run up instead of along */ turn?: boolean; /** picture starts at the piece, not at the level's own grid: wood, metal */ own?: boolean; /** rounded edge */ ch?: number; /** sides left out: l r t b */ skip?: string; seed?: number; /** `own` only: the picture covers so many times its usual size */ zoom?: number }

export class Pen {
  readonly fine: boolean;
  constructor(readonly big: MeshBuilder, readonly flat: MeshBuilder, /** below 1 for houses seen from further off: round things get fewer sides; 0.5 and less: so far off that the realistic picture is built as coarsely as classic */ readonly sided = 1) { this.fine = big.fine && sided > 0.5; }
  /** 0..1, fixed by the place it is asked for. */ h(a: number, b = 0) { return hash(Math.round(a * 100) * 0.129 + Math.round(b * 100) * 0.782 + 1.7); }
  /** what has been painted straight on the wall that is being dressed, x and y as the wall has them: marks laid by rule keep clear of it */ log: [number, number, number, number][] | null = null; /** runs hung on such a wall by hand: middle, height, width, length. The sheet of marks draws them with the others */ hung: [number, number, number, number][] | null = null; private deep = 0;
  at(pos: V3, rot: V3, fn: () => void) { const two = this.flat !== this.big; this.deep++; this.big.push(pos, rot); if (two) this.flat.push(pos, rot); try { fn(); } finally { this.deep--; this.big.pop(); if (two) this.flat.pop(); } return this; }
  private m(o?: Ink) { return o?.flat ? this.flat : this.big; }
  private world(m: MeshBuilder, p: V3): V3 { _p.set(p[0], p[1], p[2]).applyMatrix4(m.m); return [_p.x, _p.y, _p.z]; }
  /** Four corners, counter-clockwise from the front. The picture runs on from the wall behind unless `own`. */
  quad(mat: Mat, a: V3, b: V3, c: V3, d: V3, o: Ink = {}) {
    const m = this.m(o), P = [a, b, c, d], s = matInfo(mat).size * (o.own ? o.zoom ?? 1 : 1); let uv: V2[];
    if (o.own) { const u = norm(sub(b, a)), n = norm(cross(sub(b, a), sub(d, a))), v = cross(n, u), g = o.seed ?? 0; uv = P.map((p) => { const q = sub(p, a); return [(q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) / s + g * 0.37, (q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / s + g * 0.61] as V2; }); }
    else { const W = P.map((p) => this.world(m, p)); let n = norm(cross(sub(W[1], W[0]), sub(W[3], W[0]))); if (Math.hypot(...n) < 0.5) n = norm(cross(sub(W[2], W[1]), sub(W[3], W[2]))); uv = planar(n, W, s); }
    if (o.turn) uv = uv.map(([x, y]) => [y, x] as V2);
    m.quad(mat, a, b, c, d, { uv: uv as [V2, V2, V2, V2], tint: o.tint }); return this;
  }
  poly(mat: Mat, P: V3[], o: Ink = {}) { const m = this.m(o), W = P.map((p) => this.world(m, p)), n = norm(cross(sub(W[1], W[0]), sub(W[2], W[0]))); let uv = planar(n, W, matInfo(mat).size); if (o.turn) uv = uv.map(([x, y]) => [y, x] as V2); m.poly(mat, P, { uv, tint: o.tint }); return this; }
  /** Masonry or a board standing out of the wall: from x0 to x1, y0 to y1, z0 (at the wall, open there) to z1. */
  block(mat: Mat, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: Ink = {}) {
    const e = this.fine ? Math.min(o.ch ?? 0.005, (x1 - x0) * 0.3, (y1 - y0) * 0.3, (z1 - z0) * 0.6) : 0, k = o.skip ?? '', [a, b, c, d, f] = [x0 + e, x1 - e, y0 + e, y1 - e, z1 - e], q = (A: V3, B: V3, C: V3, E: V3, t = 1) => this.quad(mat, A, B, C, E, { ...o, tint: (o.tint ?? 1) * t });
    q([a, c, z1], [b, c, z1], [b, d, z1], [a, d, z1]);
    if (!k.includes('l')) q([x0, c, z0], [x0, c, f], [x0, d, f], [x0, d, z0]); if (!k.includes('r')) q([x1, c, f], [x1, c, z0], [x1, d, z0], [x1, d, f]);
    if (!k.includes('t')) q([a, y1, f], [b, y1, f], [b, y1, z0], [a, y1, z0]); if (!k.includes('b')) q([a, y0, z0], [b, y0, z0], [b, y0, f], [a, y0, f], 0.8);
    if (e > 0) {
      q([x0, c, f], [a, c, z1], [a, d, z1], [x0, d, f], 1.06); q([b, c, z1], [x1, c, f], [x1, d, f], [b, d, z1], 1.06);
      if (!k.includes('t')) { q([a, d, z1], [b, d, z1], [b, y1, f], [a, y1, f], 1.08); q([x0, d, z0], [x0, d, f], [a, y1, f], [a, y1, z0], 1.04); q([x1, d, f], [x1, d, z0], [b, y1, z0], [b, y1, f], 1.04); }
      if (!k.includes('b')) { q([a, y0, f], [b, y0, f], [b, c, z1], [a, c, z1], 0.8); q([x0, c, f], [x0, c, z0], [a, y0, z0], [a, y0, f], 0.8); q([x1, c, z0], [x1, c, f], [b, y0, f], [b, y0, z0], 0.8); }
    }
    return this;
  }
  /** A section drawn along the wall from x0 to x1. */
  run(mat: Mat, prof: Prof, x0: number, x1: number, a: End = null, b: End = null, o: Ink = {}) {
    const ka = a === 'out' ? -1 : a === 'in' ? 1 : 0, kb = b === 'out' ? 1 : b === 'in' ? -1 : 0, L = x1 - x0, n = this.fine ? 1 : Math.max(1, Math.ceil(L / 3)), X = (t: number, q: number) => x0 + ka * q * (1 - t) + L * t + kb * q * t;
    for (let i = 1; i < prof.length; i++) { const [z, y] = prof[i - 1], [w, h] = prof[i]; if (Math.hypot(w - z, h - y) < 1e-4) continue; const under = h - y < 1e-4 && w > z; for (let j = 0; j < n; j++) { const s = j / n, e = (j + 1) / n; this.quad(mat, [X(s, z), y, z], [X(e, z), y, z], [X(e, w), h, w], [X(s, w), h, w], under ? { ...o, tint: (o.tint ?? 1) * 0.8 } : o); } }
    const cap = (x: number, right: boolean) => { for (let i = 1; i < prof.length; i++) { const [z, y] = prof[i - 1], [w, h] = prof[i]; if (Math.abs(h - y) < 1e-4 || Math.max(z, w) < 1e-4) continue; const q: V3[] = [[x, y, Math.min(0, z)], [x, y, z], [x, h, w], [x, h, Math.min(0, w)]]; if ((h > y) !== right) this.quad(mat, q[0], q[1], q[2], q[3], o); else this.quad(mat, q[1], q[0], q[3], q[2], o); } };
    if (!a) cap(x0, false); if (!b) cap(x1, true); return this;
  }
  private sides(n: number) { return Math.max(4, Math.round(n * this.sided)); }
  /** MeshBuilder lays at least one whole width of the picture round every shaft, which draws stone out into bark on a thin one. This gives it its true scale; the seam lies at the back or is lost in the grain. */
  private round(mat: Mat, r: number, o: Ink, fn: () => void) {
    const m = this.m(o), n = m.parts.get(mat)?.uv.length ?? 0; fn(); const k = 2 * Math.PI * r / matInfo(mat).size; if (k > 0.7) return; const uv = m.parts.get(mat)?.uv; if (!uv) return;
    const off = this.h(n * 0.37, r * 91); for (let i = n; i < uv.length; i += 2) uv[i] = uv[i] * k + off;
  }
  /** Pipe, bar or cable through these points. */
  tube(mat: Mat, p: V3[], r: number, o: Ink & { seg?: number } = {}) { this.round(mat, r, o, () => { this.m(o).tube(mat, p, r, { seg: this.fine ? this.sides(o.seg ?? 8) : Math.min(5, o.seg ?? 5), tint: o.tint }); }); return this; }
  /** A timber or a square bar between two points: w across, h in the direction `up`. Its ends are cut square. */
  bar(mat: Mat, a: V3, b: V3, w: number, h: number, o: Ink & { up?: V3 } = {}) {
    const d = norm(sub(b, a)), u0 = o.up ?? (Math.abs(d[1]) > 0.95 ? [0, 0, 1] as V3 : [0, 1, 0] as V3), s = norm(cross(d, u0)), u = cross(s, d), k = this.h(a[0] + b[1], a[1] + a[2] + b[0]), P = (e: V3, i: number, j: number): V3 => [0, 1, 2].map((q) => e[q] + s[q] * i * w / 2 + u[q] * j * h / 2) as V3;
    const f = (i: number, j: number, m: number, n: number, t: number) => this.quad(mat, P(a, i, j), P(b, i, j), P(b, m, n), P(a, m, n), { own: true, seed: k + i + j * 2, ...o, tint: (o.tint ?? 1) * t }), g = { own: true, seed: k, ...o };
    f(1, 1, -1, 1, 1.05); f(-1, -1, 1, -1, 0.8); f(1, -1, 1, 1, 1); f(-1, 1, -1, -1, 1); this.quad(mat, P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1), g); this.quad(mat, P(b, 1, -1), P(b, -1, -1), P(b, -1, 1), P(b, 1, 1), g); return this;
  }
  /** One brick or stone, its middle at x, y, turned by `rot` in the wall, standing out to z1. */
  brick(mat: Mat, x: number, y: number, w: number, h: number, z1: number, rot = 0, tint = 1, z0 = 0) {
    this.at([x, y, 0], [0, 0, rot], () => { const e = this.fine ? 0.004 : 0, a = w / 2, b = h / 2, seed = this.h(x * 9, y * 7), q = (A: V3, B: V3, C: V3, E: V3, t = 1) => this.quad(mat, A, B, C, E, { own: true, seed, tint: tint * t }), z = z1 - e;
      q([-a + e, -b + e, z1], [a - e, -b + e, z1], [a - e, b - e, z1], [-a + e, b - e, z1]); q([-a, -b, z0], [-a, -b, z], [-a, b, z], [-a, b, z0], 0.9); q([a, -b, z], [a, -b, z0], [a, b, z0], [a, b, z], 0.9); q([-a, b, z], [a, b, z], [a, b, z0], [-a, b, z0]); q([-a, -b, z0], [a, -b, z0], [a, -b, z], [-a, -b, z], 0.75);
      if (e) { q([-a, -b, z], [-a + e, -b + e, z1], [-a + e, b - e, z1], [-a, b, z], 0.95); q([a - e, -b + e, z1], [a, -b, z], [a, b, z], [a - e, b - e, z1], 0.95); q([-a + e, b - e, z1], [a - e, b - e, z1], [a, b, z], [-a, b, z], 1.05); q([-a, -b, z], [a, -b, z], [a - e, -b + e, z1], [-a + e, -b + e, z1], 0.85); } });
    return this;
  }
  /** A box by size and middle, all six sides; the picture starts at the piece, or lies on it once (`fit`). */
  box(mat: Mat, size: V3, pos: V3, o: Ink & { rot?: V3; bevel?: number; fit?: boolean } = {}) { this.m(o).box(mat, size, pos, { rot: o.rot, tint: o.tint, bevel: this.fine ? o.bevel : 0, tess: this.fine ? undefined : 2.5, uv: o.fit ? 'fit' : 'world' }); return this; }
  /** Turned part on the wall, its axis out of it: [radius, out]. */
  knob(mat: Mat, prof: V2[], x: number, y: number, z = 0, o: Ink & { seg?: number } = {}) { this.at([x, y, z], [Math.PI / 2, 0, 0], () => this.round(mat, Math.max(...prof.map((q) => q[0])), o, () => { this.m(o).lathe(mat, prof, [0, 0, 0], { seg: this.fine ? this.sides(o.seg ?? 14) : Math.min(8, o.seg ?? 6), tint: o.tint, tess: 9 }); })); return this; }
  /** Turned part standing upright: [radius, height]. */
  pot(mat: Mat, prof: V2[], pos: V3, o: Ink & { seg?: number; rot?: V3 } = {}) { this.round(mat, Math.max(...prof.map((q) => q[0])), o, () => { this.m(o).lathe(mat, prof, pos, { seg: this.fine ? this.sides(o.seg ?? 18) : Math.min(8, o.seg ?? 8), tint: o.tint, tess: 9, rot: o.rot }); }); return this; }
  /** Field of a picture with clear parts, laid on the wall. f: [x, y, w, h] in 0..1 from the top left. rep: so many times along x. */
  decal(mat: Mat, f: readonly [number, number, number, number], x: number, y: number, w: number, h: number, o: { flip?: boolean; rep?: number; z?: number; tint?: number; u?: number } = {}) {
    if (w < 0.02 || h < 0.02) return this; if (this.log && this.deep === 1) this.log.push([x - w / 2, y - h / 2, x + w / 2, y + h / 2]); const [a, b, c, d] = f, e = 0.0015, v0 = 1 - (b + d - e), v1 = 1 - (b + e), z = o.z ?? (this.fine ? 0.0025 : 0.012), n = this.fine ? 1 : Math.max(1, Math.ceil(w / 4)), U = (t: number) => (o.rep ? (o.u ?? 0) + t * o.rep : o.flip ? a + c - e - (c - 2 * e) * t : a + e + (c - 2 * e) * t);
    for (let i = 0; i < n; i++) { const s = i / n, t = (i + 1) / n; this.flat.quad(mat, [x + w * (s - 0.5), y - h / 2, z], [x + w * (t - 0.5), y - h / 2, z], [x + w * (t - 0.5), y + h / 2, z], [x + w * (s - 0.5), y + h / 2, z], { uv: [[U(s), v0], [U(t), v0], [U(t), v1], [U(s), v1]], tint: o.tint }); } return this;
  }
}
export const rad = (d: number) => d * D;
