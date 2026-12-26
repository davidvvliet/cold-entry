/** Built steel for the realistic picture: swaged plating, cable ladders, pipes with flanges, watertight doors, lettering through a stencil. Everything goes into the parts without shadow and never touches what one can walk into. */
import { matInfo, MeshBuilder, type Mat, type V2, type V3 } from '../mesh';
import type { DoorDef, Vol } from '../../world/builder';
import type { Kit, Leaves, Run } from './fitout';
import { along, around } from './joinery';
import { mark, on } from './rooms';

const STEEL = 'galvanised_b', BLACK = 'plastic_black';
/** Round things as they are asked for: the fine builder would divide them again, and here they come by the thousand. */
const P0 = MeshBuilder.prototype; export const tube = (m: MeshBuilder, ...a: Parameters<typeof P0.tube>) => P0.tube.apply(m, a); const lathe = (m: MeshBuilder, mat: Mat, prof: V2[], pos: V3, o: NonNullable<Parameters<typeof P0.lathe>[3]>) => P0.lathe.call(m, mat, prof, pos, { ...o, tess: 99 });
/** A round thing standing on z = 0 of the frame it is called in. */
const turned = (m: MeshBuilder, mat: Mat, x: number, y: number, z: number, prof: V2[], seg = 12, tint = 1) => m.at([x, y, z], [Math.PI / 2, 0, 0], () => lathe(m, mat, prof, [0, 0, 0], { seg, tint }));
/** Hexagon nut with its washer and the end of the bolt, 26 triangles or so. */
export function nut(m: MeshBuilder, x: number, y: number, z: number, r: number, mat: Mat = STEEL, tint = 0.8) { turned(m, mat, x, y, z, [[r, 0], [r, r * 0.95], [r * 0.5, r], [r * 0.42, r * 1.4], [0.0002, r * 1.4]], 6, tint); }

/** A row of rig_stencils (tools/hd-arch/stencils.py): how wide its word is, in points of 1024. */
export const WORDS = { watertight: [0, 792], mud: [1, 520], sea: [2, 219], fire: [3, 199], diesel: [4, 209], air: [5, 322], head: [6, 331], clear: [7, 350], volts: [8, 415], swl: [9, 283], ears: [10, 630], pit1: [11, 194], pit2: [12, 194], wash: [13, 460] } as const;
export type Word = keyof typeof WORDS;
const cell = (row: number, x0: number, x1: number): [number, number, number, number] => [x0 / 1024, 1 - (row * 64 + 62) / 1024, x1 / 1024, 1 - (row * 64 + 2) / 1024];
export const wide = (t: Word, h: number) => (WORDS[t][1] + 16) / 60 * h;
const ink = (tint: number) => (tint < 0.5 ? 'rig_stencils_b#blend' : 'rig_stencils#blend'); // lettering takes no tint in the picture, so there is a black sheet as well
/** Sprayed on z = 0: middle, height of the line. tint 1 white, 0.1 black. */
export function word(m: MeshBuilder, t: Word, x: number, y: number, h: number, tint = 1, z = 0.0014) { const [r, l] = WORDS[t], [a, b, c, d] = cell(r, 512 - l / 2 - 8, 512 + l / 2 + 8), w = wide(t, h) / 2; m.quad(ink(tint), [x - w, y - h / 2, z], [x + w, y - h / 2, z], [x + w, y + h / 2, z], [x - w, y + h / 2, z], { uv: [[a, b], [c, b], [c, d], [a, d]], tint }); }
/** Letters FR or BHD and a number. */
export function numbered(m: MeshBuilder, p: 'FR' | 'BHD', n: number, x: number, y: number, h: number, tint = 1, z = 0.0014) {
  const s = h / 60, list: [number, number][] = [p === 'FR' ? [674, 734] : [802, 894], ...[...String(n)].map((c): [number, number] => [+c * 64 + 14, +c * 64 + 50])], gap = 8, L = list.reduce((q, [a, b]) => q + b - a + gap, 0); let u = x - L * s / 2;
  for (const [i, j] of list) { const [a, b, c, d] = cell(14, i, j), w = (j - i) * s; m.quad(ink(tint), [u, y - h / 2, z], [u + w, y - h / 2, z], [u + w, y + h / 2, z], [u, y + h / 2, z], { uv: [[a, b], [c, b], [c, d], [a, d]], tint }); u += w + gap * s; }
}

/** Fields of wall that lettering has taken: middle in the level, half width, half height. */
type Kept = { p: V3; w: number; h: number }[];
export class Plating {
  private kept: Kept = [];
  constructor(readonly k: Kit) {}
  /** A place on a wall where something hangs that is not built with the level. */
  spare(p: V3, w: number, h: number) { this.kept.push({ p, w: w / 2, h: h / 2 }); }
  /** The free place on a wall that lies nearest to `near`. */
  place(v: Vol, near: V3, w: number, h: number, d = 0.05): { w: Run; x: number; y: number } | null {
    const y = near[1] - v.min[1]; let best: { w: Run; x: number; y: number } | null = null, far = 1.6; for (const r of this.k.runs(v, y)) { const o = r.ax ? 0 : 2, c = r.u(near); for (let q = -1.5; q <= 1.5; q += 0.05) { const x = c + q; if (x - w / 2 < 0.05 || x + w / 2 > r.l - 0.05) continue; const p = this.k.at(r, x, y, 0), e = Math.hypot(p[o] - near[o], 2 * (r.plane - near[r.ax])); if (e < far && this.k.clear(r, x, y, w, h, d) && !this.hit(p, w / 2, h / 2)) { far = e; best = { w: r, x, y }; } } } return best;
  }
  private hit(p: V3, w: number, h: number) { return this.kept.some((q) => Math.abs(q.p[1] - p[1]) < q.h + h && Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < q.w + w); }
  private keep(s: { w: Run; x: number; y: number }, w: number, h: number) { this.kept.push({ p: this.k.at(s.w, s.x, s.y, 0), w: w / 2 + 0.03, h: h / 2 + 0.03 }); }
  write(v: Vol, t: Word, near: V3, h: number, tint = 0.12, z = 0.0014) { const w = wide(t, h), s = this.place(v, near, w, h); if (!s) return false; this.keep(s, w, h); on(this.k.m, s.w, () => word(this.k.m, t, s.x, s.y, h, tint, z)); return true; }
  /** Numbers of the frames, every `each` metres along the walls. */
  frames(v: Vol, y: number, h: number, from: number, each = 3, tint = 0.12) { let n = from; for (const r of this.k.runs(v, y)) for (let x = each / 2; x < r.l - 0.3; x += each) { const p = this.k.at(r, x, v.min[1], 0); p[1] = v.min[1] + y; const s = this.place(v, p, h * 2.6, h); n += 3; if (s && s.w.plane === r.plane) { this.keep(s, h * 2.6, h); on(this.k.m, s.w, () => numbered(this.k.m, 'FR', n, s.x, s.y, h, tint)); } } }
  /**
   * Swages pressed into the plates between the frames, so that a wall is not a sheet of paper: four to a bay, broken off wherever something hangs.
   * y: from, to over the floor. base: how far a second skin already stands off the wall.
   */
  swages(v: Vol, y0: number, y1: number, o: { mat?: Mat; bay?: number; base?: number; deep?: number; least?: number } = {}) {
    const { k } = this, q = 0.1, base = o.base ?? 0, cols = new Map<string, { w: Run; u: number; ys: number[] }>();
    for (let y = y0 + q / 2; y < y1; y += q) for (const w of k.runs(v, y)) { const t = w.ax ? 0 : 2, e0 = v.min[t], e = v.max[t] - e0, p = e / Math.max(2, Math.round(e / (o.bay ?? 0.75))) / 4; for (let i = 1; e0 + p * i < v.max[t] - 0.05; i++) { const c = [0, 0, 0] as V3; c[t] = e0 + p * i; const u = w.u(c); if (u < 0.07 || u > w.l - 0.07) continue; const at = k.at(w, u, y, 0); if (this.hit(at, 0.045, q / 2) || (base ? k.taken(k.at(w, u, y, base + 0.038), 0.035) : !k.clear(w, u, y, 0.078, q, 0.045))) continue; const key = `${w.ax}|${w.n}|${w.plane.toFixed(2)}|${i}`, g = cols.get(key); if (g) g.ys.push(y); else cols.set(key, { w, u, ys: [y] }); } }
    for (const { w, u, ys } of cols.values()) { const mat = o.mat ?? w.mat; on(k.m, w, () => { let a = 0; for (let i = 1; i <= ys.length; i++) if (i === ys.length || ys[i] - ys[i - 1] > q * 1.5) { const lo = ys[a] - q / 2 + 0.02, hi = ys[i - 1] + q / 2 - 0.02; a = i; if (hi - lo > (o.least ?? 0.3)) swage(k.m, mat, u, lo, hi, base, o.deep ?? 0.012); } }); }
  }
  /** Grab rail at the height of the hand along every wall of a room: on a platform one hand is for the ship. Bent back to the wall at its ends, a bracket every metre or so. Returns metres. */
  grab(v: Vol, y = 0.94, mat: Mat = STEEL, tint = 1.1) {
    const { k } = this, r = 0.017, off = 0.062, step = 0.1; let sum = 0;
    for (const w of k.runs(v, y)) { const put = (a: number, b: number) => { if (b - a < 0.55) return; sum += b - a; on(k.m, w, () => {
      const e = 0.03; tube(k.m, mat, [[a, y, 0.001], [a, y, off - e], [a + e * 0.3, y, off - e * 0.3], [a + e, y, off], [b - e, y, off], [b - e * 0.3, y, off - e * 0.3], [b, y, off - e], [b, y, 0.001]], r, { seg: 10, tint }); for (const u of [a, b]) turned(k.m, mat, u, y, 0.0005, [[0.034, 0], [0.034, 0.004], [0.03, 0.006], [r, 0.006]], 14, tint * 0.95);
      const n = Math.max(1, Math.round((b - a) / 1.1)); for (let i = 0; i < n; i++) { const u = a + (b - a) * (i + 0.5) / n; tube(k.m, mat, [[u, y - 0.075, 0.004], [u, y - 0.07, off * 0.7], [u, y - 0.055, off], [u, y - r * 0.8, off]], 0.007, { seg: 7, tint }); turned(k.m, mat, u, y - 0.075, 0.0005, [[0.027, 0], [0.027, 0.004], [0.0002, 0.0045]], 12, tint * 0.95); for (const q of [-1, 1]) turned(k.m, mat, u + q * 0.017, y - 0.075, 0.0045, [[0.0045, 0], [0.004, 0.002], [0.0002, 0.0025]], 6, tint * 0.8); }
    }); };
      let from = -1; for (let u = 0.09; ; u += step) { const free = u < w.l - 0.08 && k.clear(w, u, y - 0.04, step + 0.12, 0.14, 0.1) && !this.hit(k.at(w, u, y, 0), 0.08, 0.06); if (free && from < 0) from = u; if (!free) { if (from >= 0) put(from, u - step); from = -1; } if (u > w.l) break; } }
    return sum;
  }
  /** A ladder of cables, or a pipe, under the ceiling along the longer side: the line nearest to `off` metres from the middle that keeps clear of lamps and of what hangs there. */
  overhead(v: Vol, y: number, off: number, half: number, draw: (m: MeshBuilder, l: number, ends: [boolean, boolean], up: number) => void, along_?: 'x' | 'z') {
    const { k } = this, X = (along_ ?? (v.max[0] - v.min[0] > v.max[2] - v.min[2] ? 'x' : 'z')) === 'x', a = X ? 0 : 2, t = X ? 2 : 0, lo = v.min[a], hi = v.max[a], mid = (v.min[t] + v.max[t]) / 2, room = (v.max[t] - v.min[t]) / 2 - half - 0.1, Y = v.min[1] + y, L = k.b.lights.map((l) => (l as { fixture?: { pos: V3 } }).fixture?.pos).filter((p): p is V3 => !!p && Math.abs(p[1] - Y) < 0.9);
    let best: { c: number; s: number; e: number; w: number } | null = null; for (let j = 0; j < 14; j++) { const c = mid + Math.max(-room, Math.min(room, off + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.12)); let from = lo; const step = 0.2, end = (e: number) => { const l = e - from, w = l - j * 0.25; if (l > 1.4 && (!best || w > best.w)) best = { c, s: from, e, w }; };
      for (let q = lo + step / 2; q < hi + step; q += step) { const p = [0, Y, 0] as V3; p[a] = Math.min(q, hi - 0.02); p[t] = c; const bad = q > hi || L.some((l) => Math.abs(l[a] - q) < 0.85 && Math.abs(l[t] - c) < half + 0.22) || [-0.6, 0, 0.6].some((h) => { const r = [...p] as V3; r[t] += h * half; return k.taken(r, Math.min(0.085, half * 0.5)); }); if (bad) { end(q > hi ? hi : q - step / 2 - 0.1); from = q + step / 2 + 0.1; } } }
    const g = best as { c: number; s: number; e: number } | null; if (!g) return 0; const l = g.e - g.s, at = [0, Y, 0] as V3; at[a] = X ? g.s : g.e; at[t] = g.c; const e: [boolean, boolean] = [g.s < lo + 0.02, g.e > hi - 0.02]; k.m.at(at, [0, X ? 0 : Math.PI / 2, 0], () => draw(k.m, l, X ? e : [e[1], e[0]], v.max[1] - Y)); return l;
  }
}
/** One pressed rib, round over the top and at both ends, as the tool leaves it: 52 triangles. */
function swage(m: MeshBuilder, mat: Mat, x: number, y0: number, y1: number, z: number, d: number, half = 0.031) {
  const p = m.part(mat), s = matInfo(mat).size, R = [0, 0.45, 0.78, 1].map((q) => [q * half, d * (0.5 + 0.5 * Math.cos(q * Math.PI)), -d * 0.5 * Math.PI / half * Math.sin(q * Math.PI)] as const);
  // r: way from the ridge; (cx, cy): which way that is
  const v = (i: number, cx: number, cy: number, y: number) => { const [r, h, g] = R[i], l = Math.hypot(1, g), X = x + cx * r, Y = y + cy * r; return m.vert(p, [X, Y, z + 0.0004 + h], [-g * cx / l, -g * cy / l, 1 / l], [X / s, Y / s], 1); };
  const a = y0 + half, b = y1 - half, q = (A: number, B: number, C: number, D: number) => p.idx.push(A, B, C, A, C, D);
  for (let i = 0; i < 3; i++) { q(v(i, 1, 0, a), v(i + 1, 1, 0, a), v(i + 1, 1, 0, b), v(i, 1, 0, b)); q(v(i + 1, -1, 0, a), v(i, -1, 0, a), v(i, -1, 0, b), v(i + 1, -1, 0, b)); }
  for (const [y, e] of [[b, 0], [a, 1]] as const) for (let k = 0; k < 4; k++) { const f = (e + k / 4) * Math.PI, g = (e + (k + 1) / 4) * Math.PI, F = [Math.cos(f), Math.sin(f)], H = [Math.cos(g), Math.sin(g)]; p.idx.push(v(0, F[0], F[1], y), v(1, F[0], F[1], y), v(1, H[0], H[1], y)); for (let i = 1; i < 3; i++) q(v(i, F[0], F[1], y), v(i + 1, F[0], F[1], y), v(i + 1, H[0], H[1], y), v(i, H[0], H[1], y)); }
}

/** Cables on a ladder of galvanised channel, x along from 0 to l, hung from a ceiling `up` metres higher. */
export function cableLadder(m: MeshBuilder, l: number, ends: [boolean, boolean], up: number, o: { w?: number; seed?: number } = {}) {
  const w = o.w ?? 0.3, h = 0.055; let s = (o.seed ?? 5) * 7919 + 13; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const q of [-1, 1]) { m.box(STEEL, [l, h, 0.0035], [l / 2, 0, q * w / 2], { bevel: 0, tint: 0.85 }); for (const e of [-1, 1]) m.box(STEEL, [l, 0.003, 0.016], [l / 2, e * h / 2, q * (w / 2 - 0.007)], { bevel: 0, tint: 0.85 }); for (let x = 3; x < l - 0.4; x += 3) { m.box(STEEL, [0.18, 0.034, 0.004], [x, 0, q * (w / 2 + 0.0035)], { bevel: 0.001, tint: 0.75 }); for (const e of [-0.06, 0.06]) m.at([x + e, 0, q * (w / 2 + 0.0055)], [0, q > 0 ? 0 : Math.PI, 0], () => nut(m, 0, 0, 0, 0.006)); } }
  for (let x = 0.15; x < l; x += 0.3) m.box(STEEL, [0.026, 0.012, w - 0.004], [x, -0.012, 0], { bevel: 0, tint: 0.7 });
  const n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i < n; i++) { const x = l * (i + 0.5) / n; m.box(STEEL, [0.04, 0.021, w + 0.1], [x, -h / 2 - 0.0125, 0], { bevel: 0.002, tint: 0.7 }); for (const q of [-1, 1]) { const z = q * (w / 2 + 0.032); tube(m, STEEL, [[x, -h / 2 - 0.045, z], [x, up, z]], 0.0048, { seg: 6, tint: 0.7, caps: true }); for (const y of [-h / 2 - 0.023, -h / 2 - 0.002]) m.at([x, y, z], [y < -h / 2 - 0.01 ? Math.PI / 2 : -Math.PI / 2, 0, 0], () => nut(m, 0, 0, 0, 0.0085)); m.box(STEEL, [0.05, 0.006, 0.05], [x, up - 0.003, z], { bevel: 0.001, tint: 0.7 }); } }
  // cables of every kind, laid by hand: they wander, and sag a little between the rungs
  let z = -w / 2 + 0.022; while (z < w / 2 - 0.02) { const r = [0.006, 0.0085, 0.011, 0.0145, 0.019][Math.floor(R() * 5)], f = R() * 6, g = R() * 9, P: V3[] = [], N = Math.max(3, Math.ceil(l / 0.55)); z += r; if (z + r > w / 2 - 0.008) break; for (let i = 0; i <= N; i++) { const x = l * i / N; P.push([x, -0.006 + r + 0.0018 * Math.sin(x * 4 + g) + (R() < 0.12 ? 0.004 : 0), z + 0.0035 * Math.sin(x * 1.3 + f)]); } tube(m, R() < 0.25 ? 'plastic_cream' : BLACK, P, r, { seg: r > 0.01 ? 9 : 7, tint: 0.7 + 0.6 * R() }); z += r + 0.002 + 0.008 * R(); }
  for (let x = 0.75; x < l - 0.2; x += 1.2) m.box(BLACK, [0.007, 0.0015, w * 0.8], [x, 0.03, 0], { bevel: 0, tint: 1.5 });
  // where it goes through a wall: a frame filled with grey mastic
  ends.forEach((on_, i) => { if (!on_) return; const x = i ? l - 0.012 : 0.012; for (const q of [-1, 1]) { m.box(STEEL, [0.024, 0.03, w + 0.12], [x, 0.01 + q * 0.085, 0], { bevel: 0.002, tint: 0.7 }); m.box(STEEL, [0.024, 0.2, 0.03], [x, 0.01, q * (w / 2 + 0.045)], { bevel: 0.002, tint: 0.7 }); } m.box('painted_metal_grey', [0.012, 0.15, w + 0.07], [i ? l - 0.006 : 0.006, 0.01, 0], { bevel: 0, tint: 0.45 }); });
}

/** Rings for flanges: outline of a pair, as radius and place along the pipe. */
const pair = (r: number): V2[] => { const R = r * 1.62 + 0.012, t = 0.013 + r * 0.06; return [[r * 1.001, -t * 2.6], [r * 1.16, -t * 1.5], [r * 1.2, -t], [R, -t], [R, -0.0016], [R - 0.004, -0.0012], [R - 0.004, 0.0012], [R, 0.0016], [R, t], [r * 1.2, t], [r * 1.16, t * 1.5], [r * 1.001, t * 2.6]]; };
/** A pipe of radius r, x along from 0 to l: joints with their bolts, hangers with clamps, a band in the colour of what flows in it, its name and an arrow. */
export function pipe(m: MeshBuilder, l: number, ends: [boolean, boolean], up: number, o: { r: number; mat: Mat; band?: Mat; name?: Word; tint?: number; back?: boolean; joint?: number; /** lettering: 1 white, 0.1 black */ ink?: number }) {
  const { r, mat } = o, seg = r > 0.07 ? 20 : 14, ax = (x: number, fn: () => void) => m.at([x, 0, 0], [0, 0, -Math.PI / 2], fn), T = o.tint ?? 1;
  tube(m, mat, [[0, 0, 0], [l, 0, 0]], r, { seg, tint: T }); const flange = (x: number) => { ax(x, () => lathe(m, mat, pair(r), [0, 0, 0], { seg, tint: T * 0.92 })); const n = r > 0.09 ? 8 : r > 0.045 ? 6 : 4, R = r * 1.42 + 0.005, t = 0.013 + r * 0.06; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; for (const q of [-1, 1]) m.at([x + q * t, Math.sin(a) * R, Math.cos(a) * R], [0, q * Math.PI / 2, 0], () => nut(m, 0, 0, 0, 0.007 + r * 0.03, STEEL, 0.75)); } };
  const J = o.joint ?? 2.9; for (let x = J * 0.55; x < l - 0.25; x += J) flange(x);
  ends.forEach((e, i) => { if (!e) { flange(i ? l - 0.02 : 0.02); return; } const s = i ? -1 : 1; m.at([i ? l : 0, 0, 0], [0, 0, -s * Math.PI / 2], () => lathe(m, mat, [[r * 1.7, 0], [r * 1.7, 0.01], [r * 1.12, 0.012], [r * 1.02, 0.02], [r, 0.03]], [0, 0, 0], { seg, tint: T * 0.85 })); });
  const n = Math.max(1, Math.round(l / 1.9)); for (let i = 0; i < n; i++) { const x = l * (i + 0.5) / n + 0.21; if (x > l - 0.1) continue; ax(x, () => lathe(m, STEEL, [[r + 0.0005, -0.02], [r + 0.005, -0.02], [r + 0.005, 0.02], [r + 0.0005, 0.02]], [0, 0, 0], { seg, tint: 0.7 })); for (const q of [-1, 1]) { m.box(STEEL, [0.04, 0.007, 0.036], [x, q * 0.005, r + 0.018], { bevel: 0.001, tint: 0.7 }); m.box(STEEL, [0.04, 0.007, 0.036], [x, q * 0.005, -r - 0.018], { bevel: 0.001, tint: 0.7 }); } tube(m, STEEL, [[x, r + 0.004, 0], [x, up, 0]], 0.007, { seg: 7, tint: 0.7 }); m.at([x, r + 0.005, 0], [-Math.PI / 2, 0, 0], () => nut(m, 0, 0, 0, 0.011)); m.box(STEEL, [0.09, 0.008, 0.07], [x, up - 0.004, 0], { bevel: 0.002, tint: 0.7 }); for (const q of [-1, 1]) m.at([x, 0.0085, q * (r + 0.02)], [-Math.PI / 2, 0, 0], () => nut(m, 0, 0, 0, 0.007)); }
  if (o.band) for (let x = J * 0.55 + J / 2; x < l - 0.3; x += J * 2) { ax(x, () => lathe(m, o.band!, [[r + 0.0004, -0.09], [r + 0.0012, -0.0895], [r + 0.0012, 0.0895], [r + 0.0004, 0.09]], [0, 0, 0], { seg })); if (o.name) for (const s of [1, -1]) { const h = Math.min(0.075, r * 0.85), w = wide(o.name, h), c = x + 0.16 + w / 2; if (c + w / 2 > l - 0.1) continue; round(m, cell(WORDS[o.name][0], 512 - WORDS[o.name][1] / 2 - 8, 512 + WORDS[o.name][1] / 2 + 8), c, w, h, r, s, false, o.ink ?? 0.95); round(m, cell(15, 6, 218), c + s * 0 + w / 2 + 0.03 + h * 1.6, h * 3.2, h, r, s, (s < 0) !== !!o.back, o.ink ?? 0.95); } }
}
/** Lettering bent round the lower flank of a pipe, for a reader on the side s of it. */
function round(m: MeshBuilder, [u0, v0, u1, v1]: [number, number, number, number], x: number, w: number, h: number, r: number, s: number, flip: boolean, tint: number) {
  const n = 4, R = r + 0.0014, a0 = -0.5, P = (i: number, e: number): V3 => { const a = a0 + (i / n - 0.5) * h / r; return [x + s * e * w / 2, Math.sin(a) * R, s * Math.cos(a) * R]; }, U = (e: number) => ((e > 0) !== flip ? u1 : u0), V = (i: number) => v0 + (v1 - v0) * i / n;
  for (let i = 0; i < n; i++) m.quad(ink(tint), P(i, -1), P(i, 1), P(i + 1, 1), P(i + 1, -1), { uv: [[U(-1), V(i)], [U(1), V(i)], [U(1), V(i + 1)], [U(-1), V(i + 1)]], tint });
}

/** Bulb bars round a high wall between its frames, with a bracket at every frame. */
export function stringers(k: Kit, v: Vol, ys: number[], bay: number, mat: Mat, tint = 1) {
  for (const y of ys) for (const w of k.runs(v, y)) { const t = w.ax ? 0 : 2, e = v.max[t] - v.min[t], n = Math.max(2, Math.round(e / bay)), p = e / n, us = Array.from({ length: n + 1 }, (_, i) => { const c = [0, 0, 0] as V3; c[t] = v.min[t] + p * i; return w.u(c); }).sort((a, b) => a - b);
    for (let i = 0; i < n; i++) { const a = us[i], b = us[i + 1], c = (a + b) / 2; if (a < -0.02 || b > w.l + 0.02 || !k.clear(w, c, y, p * 0.7, 0.13, 0.09)) continue; on(k.m, w, () => { k.m.at([a, y, 0], [0, 0, 0], () => along(k.m, mat, [[0, -0.004], [0.05, -0.004], [0.054, -0.012], [0.064, -0.011], [0.067, 0], [0.064, 0.005], [0, 0.005]], p, null, null, { tint })); for (const [x, s] of [[a, 1], [b, -1]] as const) if (x > 0.05 && x < w.l - 0.05) for (const q of [1]) { const A: V3 = [x + s * 0.004, y - 0.15, 0.002], B: V3 = [x + s * 0.004, y - 0.15, 0.03], C: V3 = [x + s * 0.004, y - 0.004, 0.066], E: V3 = [x + s * 0.004, y - 0.004, 0.002]; k.m.quad(mat + '#two', A, B, C, E, { tint: tint * 0.85 * q }); } }); } }
}

/** A leaf as ships have them: plate with a flanged edge, pressed ribs, six dogs, a long lever, two strap hinges. The same on both sides. */
export function steelLeaf(k: Kit, d: DoorDef, mat: Mat, o: { text?: Word; tint?: number } = {}) {
  const { w, h, t } = d, T = o.tint ?? 1, lo = 0.012; 
  ((k.b as typeof k.b & { leaves?: Leaves }).leaves ??= {})[d.id] = (m) => {
    m.box(mat, [w - 0.002, h - 0.002, t - 2 * lo], [w / 2, h / 2, 0], { bevel: 0, tint: T * 0.95 });
    for (const s of [1, -1]) m.at(s > 0 ? [0, 0, 0] : [w, 0, 0], [0, s > 0 ? 0 : Math.PI, 0], () => {
      const z = t / 2 - lo, hang = s > 0 ? 0 : w, inn = s > 0 ? 1 : -1; m.at([0.001, 0.001, z], [0, 0, 0], () => around(m, mat, [[0, 0], [0, -lo], [0.042, -lo], [0.046, 0.003 - lo], [0.048, -0.001], [0.05, 0]], w - 0.002, h - 0.002));
      for (const y of [0.34, 0.86, h - 0.86, h - 0.34]) m.box(mat, [w - 0.2, 0.034, 0.009], [w / 2, y, z + 0.0045], { bevel: 0.002, tint: T });
      for (const [y0, y1] of [[0.39, 0.81], [h - 0.81, h - 0.39]]) for (let i = 0; i < 4; i++) swage(m, mat, w * (0.26 + 0.16 * i), y0, y1, z, 0.009);
      if (o.text) { const H = Math.min(0.055, 0.68 / wide(o.text, 1)); word(m, o.text, w / 2, h - 0.23, H, 0.95, z + 0.0014); } mark(m, 'kicks', w / 2, 0.14, w - 0.12, 0.12, s < 0, 0.8, 0.2, z + 0.0012); mark(m, 'hands', w / 2 - inn * -w * 0.24, 1.16, 0.26, 0.26, s < 0, 1, 0, z + 0.0012);
      // dogs: a boss, a lever and the wedge that grips the frame
      const dog = (x: number, y: number, a: number) => { const e = x > w / 2 ? 1 : -1; turned(m, STEEL, x, y, z, [[0.026, 0], [0.026, 0.012], [0.019, 0.015], [0.019, 0.03], [0.013, 0.033], [0.013, 0.039], [0.0004, 0.041]], 14, 0.75); m.box(mat, [0.07, 0.024, 0.01], [x + e * 0.022, y, z + 0.021], { bevel: 0.003, tint: T * 0.8 }); m.at([x, y, z + 0.034], [0, 0, a], () => { tube(m, STEEL, [[0, 0, 0], [0, -0.05, 0.003], [0, -0.15, 0.01], [0, -0.17, 0.01]], [0.0085, 0.007, 0.0075, 0.009], { seg: 9, tint: 0.85, caps: true }); }); };
      for (const [x, y, a] of [[0.07, 0.2, 0.12], [0.07, h * 0.5 + 0.17, -0.06], [0.07, h - 0.12, 0.2], [w - 0.07, 0.2, -0.1], [w - 0.07, h - 0.12, -0.24]] as const) dog(x, y, a);
      // the lever on the shaft that works them
      const hx = hang ? 0.075 : w - 0.075, q = hang ? 1 : -1; turned(m, STEEL, hx, 1.03, z, [[0.036, 0], [0.036, 0.008], [0.03, 0.011], [0.02, 0.013], [0.02, 0.036], [0.0004, 0.038]], 18, 0.8); tube(m, STEEL, [[hx, 1.03, z + 0.03], [hx + q * 0.03, 1.026, z + 0.038], [hx + q * 0.2, 1.005, z + 0.04]], [0.011, 0.0095, 0.0085], { seg: 10, tint: 0.95 }); tube(m, BLACK, [[hx + q * 0.12, 1.0155, z + 0.0393], [hx + q * 0.225, 1.002, z + 0.0402]], 0.0125, { seg: 10, caps: true });
      for (const y of [0.34, h - 0.34]) { m.box(mat, [0.3, 0.05, 0.007], [hang + inn * 0.155, y, z + 0.0125], { bevel: 0.0025, tint: T * 0.9 }); for (const x of [0.1, 0.19, 0.28]) nut(m, hang + inn * x, y, z + 0.016, 0.009, STEEL, 0.75); }
    });
    for (const y of [0.34, h - 0.34]) { m.cyl(STEEL, 0.012, 0.012, 0.12, [0.001, y, -d.swing * (t / 2 + 0.006)], { seg: 14, tint: 0.7 }); }
  };
}
