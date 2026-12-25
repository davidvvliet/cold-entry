/** The hull seen from the sea: name, draught marks, load line, portholes, discharges with rust below them, risers, cowls, life rings. Picture only. */
import type { MeshBuilder, V3 } from '../../core/mesh';
import type { LevelBuilder } from '../../world/builder';
import { A, B, C, LEGS, ROOF } from './plan';
import { ANTI, GAL, GY, LEG, MODULE, ORANGE, PAINT, PIPE, RED, RU, WALL, Y, line, strut } from './kit';

export type Hole = [number, number, number, number];
/** One wall seen from outside: along x or z, at `at`, looking to `n` (+1/-1). Holes: from, to, low, high. */
export interface Face { axis: 'x' | 'z'; at: number; n: 1 | -1; a: number; b: number; y0: number; y1: number; holes?: Hole[] }
type Slab = (f: Face, m: string, u0: number, u1: number, y0: number, y1: number, o0: number, o1: number, tint?: number) => void;
const point = (f: Face, u: number, y: number, o: number): V3 => (f.axis === 'x' ? [u, y, f.at + f.n * o] : [f.at + f.n * o, y, u]);

/** Stencil letters as strokes in a box 0.6 wide and 1 high. */
const FONT: Record<string, [number, number][][]> = {
  H: [[[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]], A: [[[0, 0], [0.3, 1]], [[0.3, 1], [0.6, 0]], [[0.12, 0.34], [0.48, 0.34]]], R: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1]], [[0.6, 1], [0.6, 0.5]], [[0.6, 0.5], [0, 0.5]], [[0.25, 0.5], [0.6, 0]]],
  O: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1]], [[0.6, 1], [0.6, 0]], [[0.6, 0], [0, 0]]], W: [[[0, 1], [0.14, 0]], [[0.14, 0], [0.3, 0.7]], [[0.3, 0.7], [0.46, 0]], [[0.46, 0], [0.6, 1]]], D: [[[0, 0], [0, 1]], [[0, 1], [0.4, 1]], [[0.4, 1], [0.6, 0.78]], [[0.6, 0.78], [0.6, 0.22]], [[0.6, 0.22], [0.4, 0]], [[0.4, 0], [0, 0]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1]], [[0, 0.5], [0.5, 0.5]], [[0, 0], [0.6, 0]]], P: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1]], [[0.6, 1], [0.6, 0.45]], [[0.6, 0.45], [0, 0.45]]],
  0: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1]], [[0.6, 1], [0.6, 0]], [[0.6, 0], [0, 0]]], 1: [[[0.3, 0], [0.3, 1]]], 2: [[[0, 1], [0.6, 1]], [[0.6, 1], [0.6, 0.5]], [[0.6, 0.5], [0, 0.5]], [[0, 0.5], [0, 0]], [[0, 0], [0.6, 0]]], 4: [[[0, 1], [0, 0.5]], [[0, 0.5], [0.6, 0.5]], [[0.6, 1], [0.6, 0]]],
  6: [[[0.6, 1], [0, 1]], [[0, 1], [0, 0]], [[0, 0], [0.6, 0]], [[0.6, 0], [0.6, 0.5]], [[0.6, 0.5], [0, 0.5]]], 8: [[[0, 0], [0, 1]], [[0, 1], [0.6, 1]], [[0.6, 1], [0.6, 0]], [[0.6, 0], [0, 0]], [[0, 0.5], [0.6, 0.5]]],
};
/** Writes along a wall, left to right for whoever stands in front of it. `u` is where the text begins for the reader. */
function write(d: MeshBuilder, f: Face, text: string, u: number, y: number, h: number, o: number, m: string) {
  const dir = f.axis === 'z' ? -f.n : f.n, t = h * 0.075; let x = 0;
  for (const c of text) { for (const [p, q] of FONT[c] ?? []) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / L, ey = (q[1] - p[1]) / L, at = (s: number, w: number): V3 => point(f, u + dir * (x + (p[0] + ex * s) * h - ey * w), y + (p[1] + ey * s) * h + ex * w, o), e = t / h; d.quad(m + '#two', at(-e, -t), at(L + e, -t), at(L + e, t), at(-e, t), { tess: 9 }); } x += c === ' ' ? h * 0.5 : h * 0.6 + h * 0.24; }
  return x;
}

export function hullwork(b: LevelBuilder, hull: Face[], slab: Slab) {
  const d = b.detail; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Rust that ran down the paint: a few strips that get thinner. */
  const run = (f: Face, u: number, y: number, len: number, w: number, o = 0.012) => { for (let i = 0; i < 3; i++) { const x = u + (rnd() - 0.5) * w, k = w * (0.18 + rnd() * 0.2), l = len * (0.45 + rnd() * 0.55); d.quad('rust_metal_b#two', point(f, x - k, y, o + i * 0.003), point(f, x + k, y, o + i * 0.003), point(f, x + k * 0.15, y - l, o + i * 0.003), point(f, x - k * 0.15, y - l, o + i * 0.003), { tess: 9, tint: 0.85 + rnd() * 0.3 }); } };
  const [north, south, west, east] = hull;
  // a dark band along the bottom of the hull
  for (const f of hull) slab(f, 'painted_metal_blue', f.a - 0.02, f.b + 0.02, 10.4, 11.62, 0, 0.012, 0.62);
  // the name, on a board that stands off the frames
  for (const [f, u, dir] of [[west, 12.6, 1], [north, 23.4, -1], [south, 8.9, 1]] as const) { const L = 14.1, u0 = dir > 0 ? u - 0.7 : u - L + 0.7; slab(f, WALL, u0, u0 + L, 12.35, 14.75, 0.4, 0.44); for (const y of [12.35, 14.75]) slab(f, GY, u0, u0 + L, y - 0.05, y + 0.05, 0.36, 0.48); for (const e of [u0, u0 + L]) slab(f, GY, e - 0.05, e + 0.05, 12.3, 14.8, 0.36, 0.48); write(d, f, 'HARROW DEEP', u, 12.8, 1.5, 0.5, 'hull_black'); for (let i = 0; i < 6; i++) run(f, u0 + 1 + rnd() * (L - 2), 12.3, 0.7, 0.16, 0.13); }
  // portholes of the machine deck
  for (const [f, us] of [[south, [3.1, 5.6, 26.9, 33.1, 35.6]], [west, [2.4, 4.9]], [north, [3.1, 5.6, 26.9, 36.9]], [east, [21.9, 26.9, 28.1]]] as const) for (const [i, u] of us.entries()) { const e = f.axis === 'x' ? [Math.PI / 2, 0, 0] as V3 : [0, 0, Math.PI / 2] as V3; for (const [m, r, o] of [[GY, 0.33, 0.03], ['hull_black', 0.25, 0.05], [i % 3 === 2 ? 'glass_dark' : 'curtain_net#glow0.75', 0.21, 0.065]] as const) d.cyl(m, r, r, o * 2, point(f, u, 14.05, 0), { rot: e, seg: 14, tess: 3 }); slab(f, GY, u - 0.36, u + 0.36, 14.44, 14.46, 0, 0.16); run(f, u, 13.7, 0.8, 0.2, 0.014); }
  // discharges over the side, scuppers of the weather deck, and what they left on the paint
  for (const [f, us] of [[south, [6.9, 12, 24.9, 31.9, 37.6]], [west, [1.2, 12.1, 24.4]], [north, [8.1, 17, 26, 35.6]], [east, [2.3, 20.6, 25.6]]] as const) for (const [i, u] of us.entries()) { const y = i % 2 ? 11.95 : 12.2, p = point(f, u, y, 0), q = point(f, u, y - 0.06, 0.42), z = point(f, u, y - 0.42, 0.5); line(d, RU, [p, q, z], 0.085, false); d.cyl(GY, 0.17, 0.17, 0.05, point(f, u, y, 0.03), { rot: f.axis === 'x' ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2], seg: 10 }); run(f, u, y - 0.12, 1.65, 0.42, 0.016); }
  for (const f of hull) for (let u = f.a + 3.7; u < f.b; u += 5) { if ((f.holes ?? []).some((h) => u > h[0] - 0.4 && u < h[1] + 0.4)) continue; run(f, u, 15.05, 0.9 + rnd(), 0.2, 0.014); }
  // risers that drop down the west side into the sea, with their clamps and guard
  for (const [i, z] of [27.3, 27.75, 28.2, 28.55].entries()) { const r = [0.15, 0.13, 0.13, 0.08][i], m = [Y, PIPE, 'painted_metal_green', PIPE][i]; line(d, m, [[0.1, 14.6 - i * 0.2, z], [-0.62, 14.6 - i * 0.2, z], [-0.62, -2.5, z]], r); }
  for (const y of [4.6, 7.4, 10.8]) { d.box(PAINT, [0.16, 0.2, 1.7], [-0.42, y, 27.95], { tess: 3 }); if (y < 10) strut(d, PAINT, [-0.4, y, 27.6], [1.7, y + 0.2, 26.9], 0.16); }
  // cowl ventilators along the deck edge
  for (const [x, z, a] of [[0.7, 24.4, 0.6], [0.7, 2.4, 2.4], [24.9, 0.8, 1.2], [18.2, 0.8, 2.0], [38.9, 25.4, -1.3], [38.9, 27.2, -0.8]] as const) { d.cyl(GY, 0.3, 0.3, 0.12, [x, B + 0.06, z], { seg: 12 }); const c = Math.cos(a), s = Math.sin(a); d.tube(WALL, [[x, B, z], [x, B + 1.0, z], [x + c * 0.06, B + 1.22, z + s * 0.06], [x + c * 0.24, B + 1.36, z + s * 0.24], [x + c * 0.42, B + 1.38, z + s * 0.42]], 0.2, { seg: 12 }); d.at([x + c * 0.44, B + 1.38, z + s * 0.44], [0, -a, 0], () => { 
      // bell mouth with a rolled rim, red inside, dark down the throat, a wire guard over it; a clamp ring and two handles to turn it out of the wind
      d.at([0, 0, 0], [0, 0, -Math.PI / 2], () => { d.lathe(WALL, [[0.2, -0.08], [0.215, 0], [0.26, 0.08], [0.34, 0.15], [0.365, 0.165], [0.37, 0.18], [0.355, 0.19]], [0, 0, 0], { seg: 18 }); d.lathe(RED, [[0.355, 0.19], [0.32, 0.15], [0.24, 0.07], [0.19, 0], [0.18, -0.12]], [0, 0, 0], { seg: 18 }); d.cyl('hull_black', 0.185, 0.185, 0.01, [0, -0.11, 0], { seg: 16 }); for (const k of [-0.18, 0, 0.18]) { const l = Math.sqrt(0.33 ** 2 - k * k) * 2; d.box(GAL, [l, 0.007, 0.007], [0, 0.168, k], { tess: 9 }); d.box(GAL, [0.007, 0.007, l], [k, 0.172, 0], { tess: 9 }); } }); });
    d.cyl(GY, 0.225, 0.225, 0.06, [x, B + 0.86, z], { seg: 14 }); for (const k of [-1, 1]) d.tube(GY, [[x - s * k * 0.2, B + 1.02, z + c * k * 0.2], [x - s * k * 0.31, B + 1.02, z + c * k * 0.31], [x - s * k * 0.31, B + 1.18, z + c * k * 0.31], [x - s * k * 0.2, B + 1.18, z + c * k * 0.2]], 0.012, { seg: 5 }); }
  // life rings in open boxes on the rails
  for (const [x, z, yaw] of [[0.2, 13, 90], [0.2, 26.6, 90], [10.5, 0.2, 0], [17, 29.8, 180], [31.2, 29.8, 180], [39.8, 21.4, -90]] as const) d.at([x, B + 0.35, z], [0, yaw * Math.PI / 180, 0], () => { d.box(WALL, [0.95, 0.95, 0.03], [0, 0.47, 0.03], { tess: 3 }); for (const s of [-1, 1]) d.box(ORANGE, [0.04, 0.95, 0.2], [s * 0.47, 0.47, 0.12], { tess: 3 }); d.box(ORANGE, [1.02, 0.04, 0.26], [0, 0.97, 0.14], { tess: 3 }); b.prop('life_ring', 0, 0.1, 0.05, 0); });
}

/** Legs as they are painted: grey above, red round the water, weed at the tide line; marks to read the draught by, and the load line. */
export function legs(d: MeshBuilder) {
  for (const [x, z] of LEGS) {
    d.cyl(ANTI, 2.625, 2.625, 6.2, [x, 0.5, z], { seg: 24, caps: false, tess: 1.6 }); d.cyl(LEG, 2.645, 2.645, 3, [x, 0.1, z], { seg: 24, caps: false, tess: 1.6 });
    for (const y of [5, 8.2]) d.cyl(RU, 2.606, 2.606, 0.07, [x, y, z], { seg: 24, caps: false, tess: 3 });
    const w = x < 20 ? -1 : 1, f: Face = { axis: 'z', at: x + w * 2.67, n: w as 1 | -1, a: 0, b: 30, y0: 0, y1: 10 }, dir = w < 0 ? 1 : -1, P = (u: number, y: number, o: number) => point(f, u, y, o);
    d.quad(WALL + '#two', P(z - 0.45, 0.7, 0), P(z + 0.45, 0.7, 0), P(z + 0.45, 9.2, 0), P(z - 0.45, 9.2, 0), { tess: 3 }); for (let y = 1; y < 9.2; y += 0.2) { const long = Math.round(y * 5) % 5 === 0; d.quad('hull_black#two', P(z - dir * 0.42, y - 0.02, 0.008), P(z - dir * (long ? 0.1 : 0.26), y - 0.02, 0.008), P(z - dir * (long ? 0.1 : 0.26), y + 0.02, 0.008), P(z - dir * 0.42, y + 0.02, 0.008), { tess: 9 }); }
    for (const [i, t] of ['10', '12', '14', '16', '18', '20', '22', '24'].entries()) write(d, f, t, z - dir * 0.04, 1.32 + i, 0.32, 0.03, 'hull_black');
    // load line: ring with a bar through it
    const c = z + dir * 1.02, o = -0.18; d.box(WALL, [0.03, 0.05, 1.0], P(c, 4.6, o), { tess: 9 }); const ring: V3[] = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; ring.push(P(c + Math.cos(a) * 0.3, 4.6 + Math.sin(a) * 0.3, o)); } d.tube(WALL, ring, 0.028, { seg: 4 });
  }
}
/** On the roof of the quarters: satellite dome, whips. */
export function aerials(d: MeshBuilder) {
  d.cyl(GY, 0.18, 0.24, 1.3, [36.4, ROOF + 0.65, 14.2], { seg: 10 }); d.cyl(GY, 0.55, 0.55, 0.08, [36.4, ROOF + 1.34, 14.2], { seg: 14 }); d.sphere(MODULE === WALL ? WALL : 'enamel_white', 0.72, [36.4, ROOF + 1.95, 14.2], { seg: 16, rings: 10 });
  for (const [x, z, h] of [[38.6, 2.4, 6.5], [38.6, 21.4, 7.5]] as const) { d.cyl(GY, 0.05, 0.07, 1.2, [x, C + 0.6, z], { seg: 8 }); line(d, GAL, [[x, C + 1.2, z], [x + 0.05, C + 1.2 + h, z]], 0.014, false); }
  void A;
}
