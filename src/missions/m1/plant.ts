/** THE CHECK-IN: the air handler on the roof, the shaft under it, and the pipe runs. Everything here hangs, stands or is bolted to something. */
import type { LevelBuilder, VolMats } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { ROOF, DUCT, GY } from './levels';

/** Unit on the roof, its chamber, and the shaft down to the main duct. */
export const AIR = { x: 36, x0: 34.7, x1: 37.3, z0: 2, z1: 7, top: ROOF + 1.95, floor: ROOF + 0.1, shaft: 3.6, rail: 3.55 };
/** Grille over the plant room, and the starter of the fan below it. */
export const PLANT = { x: 34.6, z: 3.55, box: [35.47, 1.3, 4.25] as V3 };

export function airShell(b: LevelBuilder) {
  const { x, x0, x1, z0, z1, top, floor, shaft, rail } = AIR, G = 'painted_metal_grey_c', V: VolMats = { wall: 'vent_metal_c', floor: 'vent_metal_c', ceil: 'vent_metal_c' };
  b.solid(x0, ROOF, z0, x1, top, z1, { wall: G, floor: G }, { density: 3 });
  // chamber: in through the grille, past the filters, to the fan. 1.5 m high, so he stays on his knees
  b.air(x - 0.5, floor, z1 - 0.12, x + 0.5, floor + 1.0, z1 + 0.02, V, { space: 'vent', damp: 1, density: 5 });
  b.air(x - 0.72, floor, 3.08, x + 0.72, floor + 1.5, z1 - 0.1, V, { space: 'vent', name: 'airunit', damp: 1, density: 5 });
  b.air(x - 0.72, floor + 0.12, z0 + 0.1, x + 0.72, floor + 1.5, 3.1, V, { space: 'vent', name: 'airunit', damp: 1, density: 4 });
  // the shaft, straight down to the main duct
  b.air(x - 0.5, DUCT, shaft - 0.5, x + 0.5, floor + 0.01, shaft + 0.5, { wall: 'vent_metal_c', floor: 'vent_metal_c' }, { space: 'vent', damp: 1, density: 5 });
  b.climb({ id: 'air', path: [[x, DUCT, rail], [x, floor, rail]], n: [0, -1], tight: true, exits: [{ at: floor, to: [x, floor, shaft + 1.0] }, { at: DUCT, to: [x - 1.0, DUCT, shaft] }] });
}

export function airDetail(b: LevelBuilder) {
  const d = b.detail, { x, x0, x1, z0, z1, top, floor, shaft } = AIR, A = 'galvanised', S = 'painted_metal_grey_c', K = 'hull_black', L = z1 - z0, mz = (z0 + z1) / 2, H = top - ROOF;
  // ---- outside: steel base, corner profiles, three sections of folded sheet with their flanges
  for (const s of [x0 - 0.03, x1 + 0.03]) d.box(S, [0.08, 0.16, L + 0.1], [s, ROOF + 0.08, mz], { bevel: 0.008 });
  for (const px of [x0, x1]) for (const pz of [z0, z1]) d.box(A, [0.07, H, 0.07], [px, ROOF + H / 2, pz], { bevel: 0.01 });
  for (const px of [x0, x1]) d.box(A, [0.07, 0.07, L], [px, top, mz], { bevel: 0.01 }); for (const pz of [z0, z1]) d.box(A, [x1 - x0, 0.07, 0.07], [x, top, pz], { bevel: 0.01 });
  for (const z of [3.65, 5.3]) { for (const px of [x0, x1]) d.box(A, [0.09, H, 0.05], [px, ROOF + H / 2, z], { tint: 0.9 }); d.box(A, [x1 - x0 + 0.1, 0.05, 0.05], [x, top + 0.02, z], { tint: 0.9 }); for (const px of [x0 - 0.046, x1 + 0.046]) for (let i = 0; i < 6; i++) d.cyl(K, 0.011, 0.011, 0.012, [px, ROOF + 0.25 + i * 0.3, z], { rot: [0, 0, Math.PI / 2], seg: 6 }); }
  // access doors on both sides: gasket, hinges, two lever handles
  for (const s of [-1, 1]) for (const [a, e] of [[2.12, 3.55], [3.75, 5.2], [5.4, 6.88]]) { const px = s < 0 ? x0 : x1, w = e - a - 0.16, c = (a + e) / 2; d.box(K, [0.012, 1.6, w + 0.03], [px + s * 0.006, ROOF + 1.03, c]); d.box(S, [0.04, 1.56, w], [px + s * 0.03, ROOF + 1.03, c], { bevel: 0.012, tint: 1.05 }); d.box(S, [0.012, 1.3, w - 0.26], [px + s * 0.053, ROOF + 1.03, c], { bevel: 0.006, tint: 0.94 }); for (const y of [0.55, 1.5]) { d.box(S, [0.03, 0.12, 0.05], [px + s * 0.06, ROOF + y, a + 0.1]); d.cyl(K, 0.022, 0.022, 0.03, [px + s * 0.065, ROOF + y, e - 0.16], { rot: [0, 0, Math.PI / 2], seg: 8 }); d.box(K, [0.018, 0.13, 0.026], [px + s * 0.085, ROOF + y - 0.045, e - 0.16], { bevel: 0.004 }); } }
  // south end: folded panels beside and over the intake, screwed on
  for (const s of [-1, 1]) { d.box(S, [0.62, 1.7, 0.03], [x + s * 0.92, ROOF + 1.0, z1 + 0.012], { bevel: 0.01, tint: 0.96 }); for (const y of [0.22, 1.0, 1.78]) for (const q of [-0.27, 0.27]) d.sphere(A, 0.012, [x + s * 0.92 + q, ROOF + y, z1 + 0.028], { seg: 6, rings: 3 }); } d.box(S, [1.1, 0.42, 0.03], [x, ROOF + 1.64, z1 + 0.012], { bevel: 0.01, tint: 0.96 });
  // flange round the grille, rain hood over it on two cheeks, the maker's plate
  for (const s of [-1, 1]) d.box(A, [0.05, 1.08, 0.05], [x + s * 0.53, floor + 0.5, z1 + 0.02], { bevel: 0.006 }); d.box(A, [1.12, 0.05, 0.05], [x, floor + 1.03, z1 + 0.02], { bevel: 0.006 });
  d.box(A, [1.36, 0.02, 0.62], [x, floor + 1.18, z1 + 0.27], { rot: [0.42, 0, 0], tess: 4 }); for (const s of [-1, 1]) { d.quad('galvanised#two', [x + s * 0.67, floor + 1.3, z1], [x + s * 0.67, floor + 0.98, z1], [x + s * 0.67, floor + 1.05, z1 + 0.55], [x + s * 0.67, floor + 1.06, z1 + 0.55]); }
  d.box('brass', [0.2, 0.12, 0.006], [x + 0.92, ROOF + 1.55, z1 + 0.03]);
  // north end: exhaust louvre
  d.box(K, [1.5, 1.1, 0.01], [x, ROOF + 1.05, z0 - 0.004]); for (let i = 0; i < 11; i++) d.box(A, [1.5, 0.012, 0.1], [x, ROOF + 0.54 + i * 0.1, z0 - 0.035], { rot: [-0.7, 0, 0], tess: 4 }); for (const s of [-1, 1]) d.box(A, [0.06, 1.2, 0.09], [x + s * 0.78, ROOF + 1.05, z0 - 0.04]); for (const y of [0.46, 1.64]) d.box(A, [1.62, 0.06, 0.09], [x, ROOF + y, z0 - 0.04]);
  // on top: two mushroom cowls on their kerbs, a lifting eye in every corner
  for (const z of [3.0, 4.5]) { d.box(A, [0.74, 0.14, 0.74], [x, top + 0.07, z], { bevel: 0.01 }); d.cyl(S, 0.27, 0.27, 0.24, [x, top + 0.26, z], { seg: 18 }); d.lathe(A, [[0.42, 0], [0.43, 0.03], [0.34, 0.12], [0.18, 0.18], [0.0001, 0.2]], [x, top + 0.38, z], { seg: 20 }); d.lathe(K, [[0.0001, 0.005], [0.42, 0]], [x, top + 0.38, z], { seg: 20 }); b.clipBox([0.8, 0.58, 0.8], [x, top + 0.29, z], 0, { surface: 'metal' }); }
  for (const px of [x0 + 0.14, x1 - 0.14]) for (const pz of [z0 + 0.14, z1 - 0.14]) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = a + Math.PI / 4; d.tube(S, [[px + Math.cos(a) * 0.035, top + 0.06 + Math.sin(a) * 0.035, pz], [px + Math.cos(c) * 0.035, top + 0.06 + Math.sin(c) * 0.035, pz]], 0.008, { seg: 5 }); }
  // supply duct out of the west side and down through the roof, on a flashed kerb
  const q = 3.0, dx = x0 - 0.75; d.box('vent_metal_c', [1.1, 0.6, 0.7], [x0 - 0.55, ROOF + 1.2, q], { bevel: 0.01, tess: 3 }); d.box('vent_metal_c', [0.7, 0.92, 0.7], [dx, ROOF + 0.46, q], { bevel: 0.01, tess: 3 }); for (const [w, h, e, px, py] of [[0.05, 0.7, 0.8, x0 - 0.05, ROOF + 1.2], [0.05, 0.7, 0.8, x0 - 0.36, ROOF + 1.2], [0.8, 0.05, 0.8, dx, ROOF + 0.88], [0.8, 0.05, 0.8, dx, ROOF + 0.3]]) d.box(S, [w, h, e], [px, py, q], { tess: 3 }); d.box('concrete_stained', [0.95, 0.16, 0.95], [dx, ROOF + 0.08, q]); b.clipBox([1.1, 1.5, 0.7], [x0 - 0.55, ROOF + 0.75, q], 0, { surface: 'metal' });
  // cold water: out of the roof in a lead sleeve, over two sleepers, into the unit
  pipes(b, 'x', 32.5, x0 + 0.02, 5.6, ROOF + 0.42, { down: ROOF, mats: ['pipe_lagged', 'pipe_lagged', 'pipe_b'] }); for (const px of [33.2, 34.2]) d.box('castle_beam', [0.12, 0.34, 0.6], [px, ROOF + 0.17, 5.6], { tess: 3 }); d.box('concrete_stained', [0.4, 0.1, 0.7], [32.5, ROOF + 0.05, 5.6]); b.clipBox([2.3, 0.52, 0.5], [33.6, ROOF + 0.26, 5.6], 0, { surface: 'metal' });

  // ---- inside: filter frames with the middle cell taken out, the fan in its scroll, drip tray, lamp
  const fz = 5.35, Y = floor + 0.75; for (const s of [-1, 1]) { d.box(A, [0.03, 1.5, 0.12], [x + s * 0.46, Y, fz]); d.box(A, [0.26, 0.03, 0.12], [x + s * 0.59, floor + 0.75, fz]); for (const y of [0.38, 1.12]) for (let i = 0; i < 4; i++) d.box('bed_linen', [0.052, 0.66, 0.3], [x + s * (0.5 + i * 0.06), floor + y, fz - 0.16], { tint: 0.75, tess: 3, bevel: 0.012 }); b.clipBox([0.26, 1.5, 0.45], [x + s * 0.59, Y, fz - 0.13], 0, { surface: 'wood' }); }
  d.box(A, [0.92, 0.03, 0.12], [x, floor + 1.1, fz]); for (let i = 0; i < 6; i++) d.box('bed_linen', [0.13, 0.34, 0.3], [x - 0.38 + i * 0.152, floor + 1.3, fz - 0.16], { tint: 0.7, tess: 3, bevel: 0.012 });
  b.clipBox([0.92, 0.4, 0.45], [x, floor + 1.3, fz - 0.13], 0, { surface: 'wood' });
  // the cell that was taken out leans on the west wall
  d.at([x - 0.62, floor, 6.25], [0, 0, 0.12], () => { d.box(A, [0.05, 0.62, 0.62], [0, 0.31, 0], { tint: 0.9 }); d.box('bed_linen', [0.06, 0.55, 0.55], [0.01, 0.31, 0], { tint: 0.55 }); });
  // fan: scroll on a frame, inlet ring, belt under its guard, motor; a wire guard in front of all of it
  d.cyl(S, 0.5, 0.5, 0.62, [x - 0.12, floor + 0.78, 2.62], { rot: [0, 0, Math.PI / 2], seg: 24 }); d.cyl(A, 0.36, 0.3, 0.05, [x + 0.215, floor + 0.78, 2.62], { rot: [0, 0, Math.PI / 2], seg: 20 }); d.cyl(K, 0.27, 0.27, 0.02, [x + 0.235, floor + 0.78, 2.62], { rot: [0, 0, Math.PI / 2], seg: 20 }); d.box(S, [0.6, 0.5, 0.42], [x - 0.12, floor + 0.42, 2.85], { bevel: 0.01 });
  d.box('painted_metal_yellow', [0.08, 0.62, 0.3], [x + 0.36, floor + 0.55, 2.62], { bevel: 0.03 }); d.cyl('painted_metal_green', 0.12, 0.12, 0.3, [x + 0.52, floor + 0.32, 2.62], { rot: [0, 0, Math.PI / 2], seg: 14 }); d.box(K, [0.34, 0.1, 0.26], [x + 0.51, floor + 0.17, 2.62]); d.box(K, [0.06, 0.16, 0.2], [x + 0.36, floor + 0.2, 2.62]);
  d.quad('chain_link#two', [x - 0.72, floor + 0.12, 3.09], [x + 0.72, floor + 0.12, 3.09], [x + 0.72, floor + 1.5, 3.09], [x - 0.72, floor + 1.5, 3.09], { tess: 1.2 }); for (const y of [0.14, 0.8, 1.48]) d.box(A, [1.44, 0.03, 0.03], [x, floor + y, 3.09]); for (const s of [-0.7, 0, 0.7]) d.box(A, [0.03, 1.38, 0.03], [x + s, floor + 0.81, 3.09]); b.clipBox([1.44, 1.38, 0.04], [x, floor + 0.81, 3.08], 0, { surface: 'metal' });
  // edge of the shaft, and the rungs: staples of round bar bolted to the sheet, 30 cm apart
  for (const s of [-1, 1]) d.box(S, [0.05, 0.03, 1.1], [x + s * 0.525, floor + 0.012, shaft]); d.box(S, [1.1, 0.03, 0.05], [x, floor + 0.012, shaft + 0.525]); d.box(S, [1.0, 0.05, 0.03], [x, DUCT + 1.03, shaft + 0.485]); for (const [a, c] of [[1, 0], [-1, 0], [0, 1]]) d.box(S, a ? [0.022, 0.035, 1] : [1, 0.035, 0.022], [x + a * 0.489, 4, shaft + c * 0.489]); /* angle iron over the fold of the sheets */
  const zr = shaft - 0.5; for (let y = DUCT + 0.3; y < floor + 0.02; y += 0.3) { d.tube('galvanised', [[x - 0.18, y, zr], [x - 0.18, y, zr + 0.13], [x - 0.15, y, zr + 0.15], [x + 0.15, y, zr + 0.15], [x + 0.18, y, zr + 0.13], [x + 0.18, y, zr]], 0.012, { seg: 6 }); for (const s of [-1, 1]) d.box(A, [0.05, 0.05, 0.006], [x + s * 0.18, y, zr + 0.004]); }
  // a hand hold over the edge, on the guard
  d.tube('painted_metal_yellow', [[x - 0.2, floor + 0.5, 3.1], [x - 0.2, floor + 0.5, 3.17], [x + 0.2, floor + 0.5, 3.17], [x + 0.2, floor + 0.5, 3.1]], 0.013, { seg: 6 });
}

/** The starter on the side of the air conditioner in the plant room. The pilot lamps are movable, see rules. */
export function starter(b: LevelBuilder) {
  const d = b.detail, [x, y, z] = PLANT.box; d.box('painted_metal_grey', [0.06, 0.36, 0.26], [x - 0.02, y, z], { bevel: 0.008 }); d.box('painted_metal_grey', [0.008, 0.3, 0.2], [x - 0.053, y, z], { bevel: 0.003, tint: 1.15 }); d.cyl('painted_metal_green', 0.018, 0.018, 0.02, [x - 0.064, y - 0.03, z - 0.045], { rot: [0, 0, Math.PI / 2], seg: 10 }); d.cyl('painted_metal_red', 0.024, 0.024, 0.026, [x - 0.066, y - 0.03, z + 0.045], { rot: [0, 0, Math.PI / 2], seg: 10 });
  d.box('paper_form', [0.003, 0.05, 0.14], [x - 0.058, y - 0.11, z], { uv: 'fit' }); d.tube('galvanised', [[x - 0.02, y + 0.18, z], [x - 0.02, 2.68, z]], 0.014, { seg: 6 });
}

/** Three pipes side by side from a0 to a1 along an axis, on hangers from the ceiling. Ends run into a wall, or turn down into the floor (`down`, at a0). */
export function pipes(b: LevelBuilder, axis: 'x' | 'z', a0: number, a1: number, at: number, y: number, o: { ceil?: number; down?: number; mats?: string[]; every?: number } = {}) {
  const d = b.detail, m = o.mats ?? ['pipe_lagged', 'pipe', 'pipe_b'], R = [0.055, 0.04, 0.045], P = (a: number, h: number, k: number): V3 => (axis === 'x' ? [a, h, at + k] : [at + k, h, a]);
  m.forEach((q, i) => { const k = (i - 1) * 0.17, r = R[i]; d.tube(q, o.down !== undefined ? [P(a0, o.down, k), P(a0, y - 0.12, k), P(a0 + 0.035, y - 0.035, k), P(a0 + 0.12, y, k), P(a1, y, k)] : [P(a0, y, k), P(a1, y, k)], r, { seg: 10 });
    for (let a = a0 + 1.1 + i * 0.35; a < a1 - 0.3; a += 2.9) d.tube(q, [P(a - 0.03, y, k), P(a + 0.03, y, k)], r * 1.3, { seg: 10, tint: 0.85 });
    if (o.down === undefined) for (const a of [a0 + 0.01, a1 - 0.01]) d.tube('galvanised', [P(a - 0.012, y, k), P(a + 0.012, y, k)], r * 1.7, { seg: 12 }); });
  if (o.ceil === undefined) return; const n = Math.max(2, Math.round((a1 - a0) / (o.every ?? 2.2)));
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n, low = y - 0.08; d.box('galvanised', axis === 'x' ? [0.04, 0.04, 0.56] : [0.56, 0.04, 0.04], P(a, low, 0)); for (const s of [-0.25, 0.25]) { d.tube('galvanised', [P(a, low - 0.03, s), P(a, o.ceil, s)], 0.006, { seg: 5 }); d.box('galvanised', [0.07, 0.012, 0.07], P(a, o.ceil - 0.006, s)); } }
}
export function pipeRuns(b: LevelBuilder) {
  pipes(b, 'z', 12.4, 29.8, 36.6, GY + 2.3, { ceil: GY + 2.9 }); pipes(b, 'z', 0.3, 9.8, 33.75, 2.32, { ceil: 2.7 }); pipes(b, 'z', 22.2, 29.8, 34.0, 2.42, { ceil: 2.9 });
}
