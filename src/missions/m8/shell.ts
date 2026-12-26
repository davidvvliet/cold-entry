/** The outside of things and the bones of the dam: roofs with eaves and gutters, piers, joints, seepage drains, the intake tower. Rule: whatever stands here could be built, drained and mended (docs/DESIGN.md). */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { rod } from '../../props/kit';

const CO = 'pen_concrete', ST = 'painted_metal_grey', RU = 'rust_metal', GA = 'galvanised_b';
/** Gutter along the eaves and a downpipe with its shoe at the foot. */
function drainpipe(b: LevelBuilder, x: number, z: number, y0: number, y1: number, nx: number, nz: number) { const d = b.detail; rod(d, GA, [x + nx * 0.09, y0 + 0.18, z + nz * 0.09], [x + nx * 0.09, y1, z + nz * 0.09], 0.045, { seg: 7 }); rod(d, GA, [x + nx * 0.09, y0 + 0.2, z + nz * 0.09], [x + nx * 0.28, y0 + 0.06, z + nz * 0.28], 0.045, { seg: 7 }); for (let y = y0 + 0.9; y < y1; y += 1.4) d.box(ST, [nx ? 0.05 : 0.13, 0.04, nz ? 0.05 : 0.13], [x + nx * 0.03, y, z + nz * 0.03]); }
/** Flat concrete roof with an overhang, drip edge and gutter. */
export function slab(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, over: number, side: 'n' | 's' | 'e' | 'w', foot: number) {
  const d = b.detail, w = x1 - x0 + over * 2, l = z1 - z0 + over * 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; d.box(CO, [w, 0.16, l], [cx, y + 0.08, cz], { tess: 1.4 }); d.box('corrugated', [w - 0.2, 0.03, l - 0.2], [cx, y + 0.18, cz], { tess: 1.4 });
  const ns = side === 'n' || side === 's', s = side === 's' || side === 'e' ? 1 : -1, e = ns ? cz + s * l / 2 : cx + s * w / 2; if (ns) { rod(d, GA, [cx - w / 2, y + 0.04, e + s * 0.06], [cx + w / 2, y + 0.04, e + s * 0.06], 0.07, { seg: 7 }); const f = s > 0 ? z1 : z0; rod(d, GA, [x0 + 0.25, y, e + s * 0.05], [x0 + 0.25, y - 0.35, f + s * 0.09], 0.045, { seg: 6 }); drainpipe(b, x0 + 0.25, f, foot, y - 0.33, 0, s); }
  else { rod(d, GA, [e + s * 0.06, y + 0.04, cz - l / 2], [e + s * 0.06, y + 0.04, cz + l / 2], 0.07, { seg: 7 }); const f = s > 0 ? x1 : x0; rod(d, GA, [e + s * 0.05, y, z1 - 0.25], [f + s * 0.09, y - 0.35, z1 - 0.25], 0.045, { seg: 6 }); drainpipe(b, f, z1 - 0.25, foot, y - 0.33, s, 0); }
}
/** Hipped or gabled roof over a box. `ax`: the way the ridge runs, `hip`: how far its ends draw in (0 = gable, closed with `wall`). */
function roof(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, h: number, over: number, ax: 'x' | 'z', hip: number, mat: string, wall: string) {
  const P = (u: number, v: number, yy: number): V3 => (ax === 'x' ? [u, yy, v] : [v, yy, u]), [u0, u1, v0, v1] = ax === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1], vm = (v0 + v1) / 2, d = b.detail, k = h / (vm - v0), low = y - over * k, a = u0 - over, c = u1 + over, r0 = hip ? u0 + hip : a, r1 = hip ? u1 - hip : c;
  const q = (m: string, p: V3[]) => d.quad(m + '#two', p[0], p[1], p[2], p[3], { tess: 1.8 });
  q(mat, [P(a, v1 + over, low), P(c, v1 + over, low), P(r1, vm, y + h), P(r0, vm, y + h)]); q(mat, [P(c, v0 - over, low), P(a, v0 - over, low), P(r0, vm, y + h), P(r1, vm, y + h)]);
  if (hip) { q(mat, [P(c, v1 + over, low), P(c, v0 - over, low), P(r1, vm, y + h), P(r1, vm, y + h)]); q(mat, [P(a, v0 - over, low), P(a, v1 + over, low), P(r0, vm, y + h), P(r0, vm, y + h)]); } else for (const u of [u0, u1]) q(wall, [P(u, v1, y), P(u, v0, y), P(u, vm, y + h), P(u, vm, y + h)]);
  rod(d, mat === 'terracotta' ? 'terracotta' : GA, P(r0, vm, y + h + 0.02), P(r1, vm, y + h + 0.02), 0.09, { seg: 7 }); for (const [v, s] of [[v0 - over, -1], [v1 + over, 1]]) rod(d, GA, P(a, v + s * 0.05, low - 0.02), P(c, v + s * 0.05, low - 0.02), 0.07, { seg: 7 });
}
/** Steel window in a wall: frame, bars, wired glass nobody sees through. (x, z) middle of the wall, `ax` the way the wall runs. */
function pane(b: LevelBuilder, x: number, y: number, z: number, ax: 'x' | 'z', w: number, h: number, t: number, sill: number) {
  b.opening(x, y, z, ax, w, h, t + 0.04, { wall: CO, floor: CO, ceil: CO }); const d = b.detail, X = ax === 'x', S = (a: number, hh: number, c: number): V3 => (X ? [a, hh, c] : [c, hh, a]), at = (u: number, yy: number, v = 0): V3 => (X ? [x + u, yy, z + v] : [x + v, yy, z + u]);
  d.quad('glass_dirty#blend#two', at(-w / 2, y), at(w / 2, y), at(w / 2, y + h), at(-w / 2, y + h), { tess: 1.3 }); b.clipBox(S(w, h, 0.04), at(0, y + h / 2), 0, { surface: 'glass' });
  const n = Math.round(w / 0.45), m = Math.round(h / 0.5); for (let i = 0; i <= n; i++) d.box(ST, S(i % n ? 0.03 : 0.07, h, 0.05), at(-w / 2 + w * i / n, y + h / 2)); for (let i = 0; i <= m; i++) d.box(ST, S(w, i % m ? 0.03 : 0.07, 0.05), at(0, y + h * i / m));
  d.box(CO, S(w + 0.3, 0.1, 0.16), at(0, y - 0.05, sill * (t / 2 + 0.06))); d.box(CO, S(w + 0.4, 0.24, 0.08), at(0, y + h + 0.12, sill * (t / 2 + 0.03)));
}

/** Loading gate on the terrace: lorries back up to it, the crane inside fetches the load through it. Shut and padlocked. Lamp, number, maker's plate, cable entry. */
function gate(b: LevelBuilder) {
  const d = b.detail, G = 'painted_metal_green_b', x = 9.9, zc = 8.7; for (const [px, s] of [[x, 1], [9.4, -1]]) {
    for (const k of [-0.76, 0.76]) { d.box(G, [0.08, 3.0, 1.5], [px + s * 0.04, 13.52, zc + k], { tess: 1.2 }); for (const y of [12.12, 13.1, 14.0, 14.95]) d.box(ST, [0.05, 0.1, 1.5], [px + s * 0.1, y, zc + k]); d.box(ST, [0.05, 3.0, 0.08], [px + s * 0.1, 13.52, zc + k * 1.92]); rod(d, ST, [px + s * 0.1, 12.2, zc + k * 1.9], [px + s * 0.1, 14.0, zc + k * 0.12], 0.02, { seg: 4 }); }
    d.box(CO, [0.16, 0.36, 3.7], [px + s * 0.08, 15.2, zc], { tess: 1.4 }); for (const k of [-1.68, 1.68]) d.box(CO, [0.14, 3.05, 0.26], [px + s * 0.07, 13.5, zc + k]);
  }
  d.box('galvanised', [0.05, 0.05, 0.5], [x + 0.14, 13.3, zc]); d.box('brass', [0.05, 0.09, 0.07], [x + 0.18, 13.24, zc + 0.1]); d.quad('m8_plate', [x + 0.13, 13.9, zc + 1.25], [x + 0.13, 13.9, zc + 0.35], [x + 0.13, 14.35, zc + 0.35], [x + 0.13, 14.35, zc + 1.25], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
  // number of the set, painted: 2
  for (const [y, z, h, w] of [[14.72, 0, 0.09, 0.42], [14.36, 0, 0.09, 0.42], [14.0, 0, 0.09, 0.42], [14.54, -0.17, 0.36, 0.09], [14.18, 0.17, 0.36, 0.09]]) d.box('enamel_white', [0.012, h, w], [x + 0.085, y, zc - 0.78 + z]);
  d.box('painted_metal_green', [2.0, 0.24, 0.12], [x + 0.6, 15.42, zc + 0.0], { tess: 1.4 }); d.box('painted_metal_green', [2.0, 0.03, 0.26], [x + 0.6, 15.3, zc]); rod(d, 'painted_metal_green', [x, 14.98, zc + 0.02], [x + 1.4, 15.3, zc + 0.02], 0.04, { seg: 5 }); d.box('painted_metal_yellow', [0.36, 0.3, 0.24], [x + 1.25, 15.12, zc], { bevel: 0.03 }); rod(d, 'galvanised', [x + 1.25, 15.0, zc], [x + 1.25, 14.2, zc], 0.012, { seg: 5 }); d.box(RU, [0.06, 0.16, 0.12], [x + 1.25, 14.14, zc]);
  // cables into the wall: sleeves, box, trunking along the plinth
  for (let i = 0; i < 3; i++) { const z = 11.35 + i * 0.16; rod(d, 'plastic_black', [x + 0.09, 12.0, z], [x + 0.09, 13.4, z], 0.028, { seg: 6 }); d.cyl(ST, 0.055, 0.055, 0.08, [x + 0.09, 13.35, z], { seg: 8 }); } d.box(ST, [0.2, 0.5, 0.56], [x + 0.1, 13.64, 11.5], { bevel: 0.02 }); d.box('warning_stripe', [0.205, 0.08, 0.5], [x + 0.1, 13.8, 11.5]);
  d.box('concrete_stained_b', [1.4, 0.03, 3.6], [x + 0.75, 12.012, zc], { tess: 1.4 }); for (const k of [-0.75, 0.75]) d.box('galvanised_b', [2.2, 0.03, 0.07], [x + 1.1, 12.03, zc + k]); for (const k of [-1.75, 1.75]) { d.cyl('painted_metal_yellow', 0.09, 0.09, 0.9, [x + 0.5, 12.45, zc + k], { seg: 9 }); b.clipBox([0.2, 0.9, 0.2], [x + 0.5, 12.45, zc + k], 0, { surface: 'metal' }); }
}
/** The turbine hall above the terrace: brick between concrete pilasters, windows above every flood level, roof on trusses. */
export function hallShell(b: LevelBuilder) {
  const W = 'brick_painted_b', d = b.detail; b.solid(-9, 12, 4.5, 9.9, 15.7, 19.9, { wall: W, floor: 'corrugated' });
  for (const x of [-5.6, -2.4, 0.8, 4.0, 7.2]) { pane(b, x, 12.7, 4.75, 'x', 1.7, 2.3, 0.5, -1); pane(b, x, 12.7, 19.65, 'x', 1.7, 2.3, 0.5, 1); } pane(b, 9.65, 12.7, 16.6, 'z', 1.7, 2.3, 0.5, 1); gate(b);
  for (const x of [-8.8, -7.2, -4.0, -0.8, 2.4, 5.6, 8.8, 9.7]) for (const [z, s] of [[4.5, -1], [19.9, 1]]) d.box(CO, [0.42, 3.7, 0.14], [x, 13.85, z + s * 0.07], { tess: 1.4 }); for (const z of [4.7, 6.4, 11.0, 12.05, 14.6, 18.2, 19.7]) d.box(CO, [0.14, 3.7, 0.42], [9.97, 13.85, z], { tess: 1.4 });
  for (const [z, s] of [[4.5, -1], [19.9, 1]]) { d.box(CO, [18.9, 0.34, 0.1], [0.45, 12.17, z + s * 0.05], { tess: 1.6 }); d.box(CO, [18.9, 0.22, 0.18], [0.45, 15.59, z + s * 0.09], { tess: 1.6 }); } d.box(CO, [0.18, 0.22, 15.4], [9.99, 15.59, 12.2], { tess: 1.6 }); for (const [z0, z1] of [[4.5, 7.1], [10.3, 12.3], [13.7, 19.9]]) d.box(CO, [0.1, 0.34, z1 - z0], [9.95, 12.17, (z0 + z1) / 2], { tess: 1.6 });
  b.hull(() => roof(b, -9, 4.5, 9.9, 19.9, 15.7, 2.2, 0.55, 'x', 0, 'corrugated', W)); /* drawn by outside.ts */ for (const [x, z, s] of [[-8.8, 4.5, -1], [9.7, 4.5, -1], [-8.8, 19.9, 1], [9.7, 19.9, 1]]) drainpipe(b, x, z + s * 0.14, 12, 15.3, 0, s);
  for (const x of [-4, 0.5, 5]) { d.cyl(GA, 0.32, 0.32, 0.5, [x, 18.0, 12.2], { seg: 12 }); d.cyl(GA, 0.48, 0.1, 0.28, [x, 18.42, 12.2], { seg: 12 }); }
  for (const x of [-7.2, -4.0, -0.8, 2.4, 5.6, 8.8]) { for (const y of [14.35, 15.3]) d.box('painted_metal_green', [0.12, 0.12, 14.4], [x, y, 12.2], { tess: 2 }); for (let i = 0; i < 8; i++) { const z = 5 + i * 1.8, e = i % 2 ? 1 : -1; rod(d, 'painted_metal_green', [x, 14.83 + e * 0.47, z], [x, 14.83 - e * 0.47, z + 1.8], 0.035, { seg: 4, open: true }); } }
  for (const [x, z] of [[-4.6, 11.8], [5.6, 11.8], [0.8, 16.8]]) for (const s of [-0.5, 0.5]) rod(d, 'plastic_black', [x + s, 11.98, z], [x + s, 15.4, z], 0.013, { seg: 4, open: true, tint: 0.3 });
  b.dynProp('glow', 'dam_glow', 0, 12.7, 0, 0, {}, false);
}

export function shells(b: LevelBuilder) { faces(b); tower(b); spillway(b); galleries(b); houses(b); wild(b); banks(b); yard(b); }

/** Face to the lake: blocks with open joints, a walkway of the crest on corbels, streaks where it drips. */
function faces(b: LevelBuilder) {
  const d = b.detail; for (const x of [-9.2, -4.6, 0, 4.6]) d.box('hull_black', [0.03, 6.9, 0.012], [x, 8.45, -3.204]);
  d.box(CO, [14.9, 0.4, 0.42], [-4.95, 11.8, -3.41], { tess: 1.5 }); for (let x = -12; x < 2.4; x += 1.2) d.box(CO, [0.26, 0.34, 0.34], [x, 11.45, -3.37]); for (let x = -10.8; x < 2; x += 4.8) rod(d, GA, [x, 11.9, -3.1], [x, 11.72, -3.8], 0.05, { seg: 6 });
  // river side: buttresses against the bank, joints, weep pipes, coping
  for (const z of [15.0, 19.2, 23.2, 28.4]) { b.solid(14.9, -0.9, z, 15.24, 11.2, z + 0.5, { wall: 'dam_concrete', floor: CO }); }
  for (const z of [18.9, 23.0, 27.9]) d.box('hull_black', [0.012, 12.6, 0.03], [14.906, 5.6, z]); for (let i = 0; i < 9; i++) { const z = 15.9 + i * 1.6, y = 2.2 + (i % 2) * 2.4; if (z > 24 || (z > 16.5 && z < 18.7)) continue; rod(d, 'terracotta', [14.8, y, z], [15.04, y - 0.05, z], 0.05, { seg: 7 }); }
  d.box(CO, [0.5, 0.14, 26.8], [14.86, 13.07, 16.6 - 3.0 + 0.1], { tess: 1.6 });
}
/** Intake tower in the lake: two walls, a roof slab, a trash rack; behind it the sluice and the drop shaft. */
function tower(b: LevelBuilder) {
  const T = { wall: 'dam_concrete', floor: 'concrete_stained_b', ceil: 'dam_concrete' }; for (const x of [8.7, 11.4]) b.solid(x, 5, -5.0, x + 0.4, 12, -3.2, T); b.solid(8.7, 11.75, -5.0, 11.8, 12.05, -3.2, T); b.prop('dam_bars', 10.25, 5, -4.85, 0, { w: 2.3, h: 6.7 });
  const d = b.detail; for (const y of [7.2, 9.5]) d.box(CO, [2.3, 0.22, 0.3], [10.25, y, -4.7]); for (const x of [8.7, 11.8]) d.box(CO, [0.18, 7, 0.3], [x, 8.5, -4.85]); for (const x of [9.6, 10.9]) { d.box('dam_steel', [0.12, 6.6, 0.1], [x, 8.3, -3.28]); } d.box('dam_steel', [1.3, 1.6, 0.12], [10.25, 5.9, -3.3]); rod(d, GA, [10.25, 6.7, -3.32], [10.25, 11.8, -3.32], 0.04, { seg: 6 });
  for (let y = 5.6; y < 12; y += 0.42) { rod(d, RU, [8.66, y, -4.4], [8.52, y, -4.4], 0.012, { seg: 4, open: true }); rod(d, RU, [8.66, y, -4.0], [8.52, y, -4.0], 0.012, { seg: 4, open: true }); rod(d, RU, [8.52, y, -4.4], [8.52, y, -4.0], 0.014, { seg: 5 }); }
}
/** Rounded noses on the piers, frames with spindles over the gates, dentated sill at the foot of the chute. */
function spillway(b: LevelBuilder) {
  const d = b.detail; for (const x of [15.2, 19.0, 22.7]) { d.cyl('dam_concrete', 0.3, 0.3, 7, [x, 8.5, -3.2], { seg: 12 }); d.box(CO, [0.8, 0.14, 2.3], [x, 12.0, -2.3]); }
  for (const x of [17.1, 20.85]) { for (const s of [-1.45, 1.45]) { d.box('painted_metal_green', [0.16, 2.5, 0.16], [x + s, 13.25, -3.05]); b.clipBox([0.2, 2.5, 0.2], [x + s, 13.25, -3.05], 0, { surface: 'metal' }); d.box('painted_metal_green', [0.1, 0.1, 0.8], [x + s, 14.44, -2.7]); } d.box('painted_metal_green', [3.2, 0.24, 0.2], [x, 14.5, -3.05]); d.box('painted_metal_green', [3.2, 0.2, 0.16], [x, 14.5, -2.4]); d.box('painted_metal_green_b', [0.7, 0.45, 0.5], [x, 14.85, -2.65], { bevel: 0.03 }); rod(d, 'galvanised', [x - 1.2, 14.72, -2.4], [x + 1.2, 14.72, -2.4], 0.04, { seg: 7 }); for (const s of [-1.1, 1.1]) { rod(d, 'galvanised', [x + s, 11.6, -2.4], [x + s, 15.3, -2.4], 0.03, { seg: 7 }); d.cyl('painted_metal_green_b', 0.14, 0.14, 0.24, [x + s, 14.7, -2.4], { seg: 10 }); } }
  for (let i = 0; i < 6; i++) { const x = 15.85 + i * 1.28; b.solid(x, -0.9, 15, x + 0.6, 0.0, 15.7, { wall: 'dam_moss', floor: 'dam_moss' }); }
}
/** Drainage galleries: a covered gutter on both sides, seepage pipes with their rust, a joint every block. */
function galleries(b: LevelBuilder) {
  const d = b.detail, G = 'grating_floor'; const gut = (x0: number, z0: number, x1: number, z1: number, y = 0.006) => { d.quad('hull_black', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 3 }); d.quad(G + '#two', [x0, y + 0.006, z1], [x1, y + 0.006, z1], [x1, y + 0.006, z0], [x0, y + 0.006, z0], { tess: 2 }); };
  gut(10.63, 1.3, 10.85, 22.3); gut(12.15, 1.3, 12.37, 20.3); gut(-14.3, -0.57, 8.5, -0.35); gut(-12.5, 0.95, 10.5, 1.17);
  for (const z of [4.6, 9.2, 13.8, 18.4]) { for (const x of [10.606, 12.394]) d.box('dam_tide', [0.01, 2.4, 0.022], [x, 1.2, z], { tint: 0.72 }); } for (const x of [-9.2, -4.6, 0, 4.6]) { for (const z of [-0.594, 1.194]) d.box('dam_tide', [0.022, 2.4, 0.01], [x, 1.2, z], { tint: 0.72 }); for (const z of [-0.594, 1.194]) d.box('dam_tide', [0.022, 2.4, 0.01], [x, 9.2, z], { tint: 0.72 }); }
  for (let i = 0; i < 9; i++) { const x = -11.4 + i * 2.3; rod(d, GA, [x, 0.62, -0.62], [x, 0.56, -0.42], 0.035, { seg: 7 }); d.box('rust_metal', [0.09, 0.5, 0.004], [x, 0.3, -0.597]); } for (let i = 0; i < 7; i++) { const z = 2.6 + i * 2.3; if (Math.abs(z - 12.2) < 0.8) continue; rod(d, GA, [10.58, 0.62, z], [10.78, 0.56, z], 0.035, { seg: 7 }); d.box('rust_metal', [0.004, 0.5, 0.09], [10.603, 0.3, z]); }
}
function houses(b: LevelBuilder) {
  slab(b, 8, -3.2, 14.8, 3.2, 15.3, 0.4, 's', 12); slab(b, -12.6, 1.4, -9, 8.6, 14.9, 0.3, 'w', 12); slab(b, 14.9, 24.2, 18, 27.2, 2.9, 0.3, 'e', -0.9);
  const d = b.detail; pane(b, 17.9, 1.35, 25.2, 'z', 0.7, 0.7, 0.2, 1); pane(b, 17.4, 1.35, 24.3, 'x', 0.55, 0.7, 0.2, -1); b.prop('dam_bars', 18.03, 1.3, 25.2, 90, { w: 0.7, h: 0.8 }); b.prop('dam_bars', 17.4, 1.3, 24.16, 0, { w: 0.55, h: 0.8 });
  d.box(CO, [1.5, 0.26, 0.14], [16.5, 2.46, 24.15]); d.box(CO, [3.24, 0.5, 0.08], [16.45, -0.4, 27.22]); d.box(CO, [0.08, 0.9, 3.1], [18.03, -0.3, 25.7]); d.box('enamel_white', [0.36, 0.26, 0.02], [15.6, 1.9, 24.18]); d.box('painted_metal_red', [0.3, 0.05, 0.022], [15.6, 1.94, 24.178]);
  for (const [z, q, y] of [[26.2, 0.15, 0.75], [26.72, 0.09, 0.62]]) { rod(d, 'painted_metal_green', [17.9, y, z], [18.62, y, z], q, { seg: 10 }); d.sphere('painted_metal_green', q * 1.12, [18.62, y, z], { seg: 10, rings: 6 }); rod(d, 'painted_metal_green', [18.62, y, z], [18.62, -1.2, z], q, { seg: 10 }); for (const x of [18.04, 18.3]) rod(d, RU, [x, y, z], [x + 0.05, y, z], q * 1.6, { seg: 10 }); b.clipBox([0.8, 1.8, q * 2], [18.35, 0, z], 0, { surface: 'metal' }); }
  rod(d, ST, [16.5, 2.62, 24.12], [14.98, 2.62, 24.12], 0.02, { seg: 5 }); rod(d, ST, [14.98, 2.62, 24.12], [14.98, 7.3, 24.12], 0.02, { seg: 5 }); d.box(ST, [0.2, 0.26, 0.1], [15.2, 2.2, 24.15], { bevel: 0.01 });
  d.cyl(RU, 0.07, 0.07, 1.4, [13.9, 16.0, 2.2], { seg: 8 }); d.cyl(RU, 0.13, 0.03, 0.12, [13.9, 16.76, 2.2], { seg: 8 });
  // the villa: hipped tiles, stone plinth, string course, sills
  roof(b, -26, -10.6, -14.6, 1.8, 15.6, 2.3, 0.7, 'z', 4.4, 'terracotta', 'villa_plaster'); for (const [x, z, nz] of [[-25.7, -10.6, -1], [-14.9, 1.8, 1], [-25.7, 1.8, 1]]) drainpipe(b, x, z, 12, 15.1, 0, nz);
  for (const [z, s] of [[-10.6, -1], [1.8, 1]]) { d.box('castle_stone_c', [11.4, 0.6, 0.08], [-20.3, 12.3, z + s * 0.04], { tess: 1.5 }); d.box('plaster_cracked_b', [11.4, 0.16, 0.12], [-20.3, 15.3, z + s * 0.06], { tess: 1.6 }); } d.box('castle_stone_c', [0.08, 0.6, 2.1], [-14.56, 12.3, 0.75]); d.box('castle_stone_c', [0.08, 0.6, 2.9], [-14.56, 12.3, -3.05]);
  for (const x of [-23, -18]) { d.box('castle_stone', [1.7, 0.1, 0.22], [x, 12.85, -10.68]); d.box('plaster_cracked_b', [1.8, 0.22, 0.1], [x, 14.55, -10.64]); } for (const x of [-23.6, -17.2]) { b.prop('wooden_shutter', x, 12.9, 1.83, 0, { h: 1.5, w: 1.3, open: 0 }); d.box('castle_stone', [1.6, 0.1, 0.22], [x, 12.85, 1.9]); } b.prop('wooden_shutter', -18, 12.9, -10.63, 180, { h: 1.5, w: 1.3, open: 0 });
  const PM = 'plaster_moulding', corn = (x0: number, z0: number, x1: number, z1: number) => { for (const z of [z0 + 0.05, z1 - 0.05]) { d.box(PM, [x1 - x0, 0.14, 0.1], [(x0 + x1) / 2, 15.13, z], { tess: 1.2 }); d.box(PM, [x1 - x0, 0.05, 0.05], [(x0 + x1) / 2, 15.02, z < (z0 + z1) / 2 ? z - 0.025 : z + 0.025], { tess: 1.2 }); } for (const x of [x0 + 0.05, x1 - 0.05]) { d.box(PM, [0.1, 0.14, z1 - z0], [x, 15.13, (z0 + z1) / 2], { tess: 1.2 }); d.box(PM, [0.05, 0.05, z1 - z0], [x < (x0 + x1) / 2 ? x - 0.025 : x + 0.025, 15.02, (z0 + z1) / 2], { tess: 1.2 }); } };
  corn(-20, -10.4, -14.8, -3.8); corn(-25.8, -10.4, -20.2, -4.4); corn(-20, -3.6, -14.8, 1.6); for (const [q, y] of [[0.62, 15.185], [0.46, 15.16], [0.2, 15.13]]) d.cyl(PM, q, q * 0.92, 0.04, [-17.4, y, -7.2], { seg: 20 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; d.sphere(PM, 0.045, [-17.4 + Math.cos(a) * 0.54, 15.16, -7.2 + Math.sin(a) * 0.54], { seg: 6, rings: 4 }); }
  // the chimney of the fire in the study: brick through the tiles, lead at its foot, plastered shaft, stone courses, two pots with a rain cowl
  { const x = -25.25, z = -6.35; d.box('villa_plaster', [0.62, 0.9, 0.86], [x, 15.95, z], { tess: 1 }); d.box('dam_steel', [0.72, 0.16, 0.96], [x, 15.92, z], { rot: [0, 0, 0.38], tint: 0.8 }); d.box('villa_plaster', [0.6, 1.7, 0.84], [x, 17.2, z], { tess: 1 }); d.box('castle_stone_c', [0.7, 0.09, 0.94], [x, 16.4, z]); d.box('castle_stone_c', [0.7, 0.08, 0.94], [x, 17.72, z]); d.box('castle_stone_c', [0.8, 0.12, 1.04], [x, 18.1, z]);
    for (const s of [-0.2, 0.2]) { d.lathe('terracotta', [[0.14, 0], [0.12, 0.08], [0.105, 0.4], [0.13, 0.44], [0.13, 0.5], [0.09, 0.5]], [x, 18.16, z + s], { seg: 10 }); d.lathe(RU, [[0.18, 0.62], [0.0001, 0.72]], [x, 18.16, z + s], { seg: 8 }); for (const k of [0, 1, 2]) rod(d, RU, [x + Math.cos(k * 2.09) * 0.11, 18.64, z + s + Math.sin(k * 2.09) * 0.11], [x + Math.cos(k * 2.09) * 0.13, 18.8, z + s + Math.sin(k * 2.09) * 0.13], 0.008, { seg: 4 }); } }
}
/** The yard behind the hall: transformer, dead-end frame, the line into the jungle. */
/** The cut rock of the east bank, and what is left of the roofs of the church. */
function wild(b: LevelBuilder) {
  const w = (_z: number, _y: number) => 22.93; // squared stone, drawn by outside.ts; this is what stops feet, sight and light
  const cut = (z0: number, z1: number, y0: number, n: number, m: number) => b.shape((d) => { for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n, e = y0 + (15 - y0) * k / m, f = y0 + (15 - y0) * (k + 1) / m; d.quad('rock_b', [w(a, e), e, a], [w(c, e), e, c], [w(c, f), f, c], [w(a, f), f, a], { tess: 9 }); } }, { surface: 'stone' });
  b.hull(() => { cut(4, 16.6, 2.4, 1, 1); cut(16.6, 30, -1, 1, 1); cut(-38, -3.6, 4.8, 2, 1); });
  const d = b.detail, C = 'castle_beam'; for (const [z, k] of [[-24.4, 1], [-22.6, 1], [-20.8, 0.55], [-18.4, 0.8]]) for (const s of [-1, 1]) if (k > 0.6 || s > 0) rod(d, C, [-5.5 + s * 3.4, 10.5, z], [-5.5 + s * 3.4 * (1 - k), 10.5 + 2.6 * k, z + (1 - k)], 0.09, { seg: 5 }); rod(d, C, [-5.5, 13.1, -25.4], [-5.5, 13.1, -22.2], 0.1, { seg: 5 });
  for (const [z0, z1] of [[-26.05, -13.9]]) for (const x of [-9.28, -1.72]) d.box('castle_stone', [0.16, 0.2, z1 - z0], [x, 10.5, (z0 + z1) / 2], { tess: 1.6 }); d.box('castle_stone', [3.9, 0.22, 3.4], [-5.5, 11.9, -14.85], { tess: 1.6 }); d.box('castle_stone', [4.0, 0.26, 3.5], [-5.5, 16.2, -14.85], { tess: 1.6 });
  const T: V3 = [-5.5, 18.6, -14.85], q: V3[] = [[-7.4, 16.3, -13.2], [-3.6, 16.3, -13.2], [-3.6, 16.3, -16.5], [-7.4, 16.3, -16.5]]; for (let i = 0; i < 4; i++) if (i !== 1) d.quad('roof_slate#two', q[i], q[(i + 1) % 4], T, T, { tess: 1.6 }); rod(d, 'rust_metal', [-5.5, 18.5, -14.85], [-5.5, 19.8, -14.85], 0.03, { seg: 5 }); rod(d, 'rust_metal', [-5.85, 19.4, -14.85], [-5.15, 19.4, -14.85], 0.03, { seg: 5 });
  // corner stones, jambs, round window, sills of the bell openings, sloped tops of the buttresses, what is left of the tiles
  const CS = 'castle_stone', quoin = (x: number, z: number, y0: number, y1: number, sx: number, sz: number) => { for (let i = 0, y = y0; y < y1 - 0.1; i++, y += 0.34) { const l = i % 2 ? 0.52 : 0.3, k = i % 2 ? 0.3 : 0.52; d.box(CS, [l, 0.3, k], [x - sx * (l / 2 - 0.035), y + 0.15, z - sz * (k / 2 - 0.035)]); } };
  for (const sx of [-1, 1]) { quoin(-5.5 + sx * 3.7, -26, 5, 10.4, sx, -1); quoin(-5.5 + sx * 3.7, -14, 5, 10.4, sx, 1); quoin(-5.5 + sx * 1.8, -13.3, 5, 16.1, sx, 1); }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) d.box(CS, [i % 2 ? 0.34 : 0.22, 0.34, 0.12], [-5.5 + s * (i % 2 ? 0.87 : 0.81), 5.2 + i * 0.36, -13.26]);
  d.at([-5.5, 9.55, -13.27], [Math.PI / 2, 0, 0], () => d.cyl('hull_black', 0.55, 0.55, 0.03, [0, 0, 0], { seg: 16 })); wedges(d, CS, [-5.5, 9.55], 0.54, 0.8, 0, Math.PI * 2, 12, -13.3, -13.17); for (const a of [0, Math.PI / 2]) d.box(CS, [1.1, 0.07, 0.08], [-5.5, 9.55, -13.24], { rot: [0, 0, a + 0.78] });
  for (const [x, z, w, l] of [[-5.5, -13.2, 1.5, 0.22], [-5.5, -16.5, 1.5, 0.22], [-7.4, -14.85, 0.22, 1.4], [-3.6, -14.85, 0.22, 1.4]]) { d.box(CS, [w, 0.12, l], [x, 12.84, z]); d.box(CS, [w, 0.2, l], [x, 14.6, z]); }
  for (const z of [-25.2, -20.4]) for (const s of z < -21 ? [-1, 1] : [-1]) { const x0 = -5.5 + s * 4.45, x1 = -5.5 + s * 3.68, P: V3[] = s > 0 ? [[x0, 8.15, z + 0.75], [x0, 8.15, z - 0.05], [x1, 9.1, z - 0.05], [x1, 9.1, z + 0.75]] : [[x0, 8.15, z - 0.05], [x0, 8.15, z + 0.75], [x1, 9.1, z + 0.75], [x1, 9.1, z - 0.05]]; d.quad('roof_slate#two', P[0], P[1], P[2], P[3], { tess: 1 }); for (const [q, nz] of [[z - 0.02, -1], [z + 0.72, 1]]) { const t: V3[] = [[x0, 8.18, q], [x1, 8.18, q], [x1, 9.08, q], [x0, 8.2, q]]; if ((x1 > x0 ? 1 : -1) !== nz) t.reverse(); d.quad('m8_church_wall#two', t[0], t[1], t[2], t[3], { tess: 1.2 }); } }
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = -16.8 - i * 0.82, keep = [1, 1, 0.8, 1, 0.55, 0.3, 0.5, 0, 0.25, 0.7, 0.4][(i + (s > 0 ? 0 : 4)) % 11]; if (!keep) continue; const X = (t: number): V3 => [-5.5 + s * (3.95 - 3.95 * t), 10.42 + 2.75 * t, z], a = X(0), c = X(keep); const q: V3[] = [[a[0], a[1], z], [a[0], a[1], z - 0.8], [c[0], c[1], z - 0.8], [c[0], c[1], z]]; d.quad('terracotta#two', q[0], q[1], q[2], q[3], { tess: 1.2, tint: 0.72 }); }
  for (let i = 0; i < 26; i++) { const x = -5.5 + Math.sin(i * 7.7) * 3 + (i % 2 ? 4.6 * Math.sign(Math.sin(i * 7.7)) : 0), z = -17 - (i * 0.37 % 8.6); d.box('terracotta', [0.24, 0.04, 0.34], [x, 5.03, z], { rot: [0.1, i * 1.3, 0.08], tint: 0.7 }); }
  // arches over the doors: nine wedges, the first ones on the jambs, a keystone
  wedges(d, CS, [-5.5, 7.6], 0.7, 1.04, 0, Math.PI, 9, -13.3, -13.15, true); wedges(d, CS, [-5.5, 7.6], 0.7, 1.04, 0, Math.PI, 9, -16.2, -16.35, true);
}
/** A ring or an arch of cut stones in a wall across z: wedges that touch along their whole sides, joints of 1 cm. From inside the wall at z0 out to z1. */
function wedges(d: LevelBuilder['detail'], m: string, [cx, cy]: [number, number], r0: number, r1: number, a0: number, a1: number, n: number, z0: number, z1: number, key = false) {
  const s = Math.sign(z1 - z0), face = (p: V3[], nx: number, ny: number, nz: number) => { const u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]), k = (u[1] * w[2] - u[2] * w[1]) * nx + (u[2] * w[0] - u[0] * w[2]) * ny + (u[0] * w[1] - u[1] * w[0]) * nz; if (k < 0) p.reverse(); d.quad(m, p[0], p[1], p[2], p[3], { tess: 1 }); };
  for (let i = 0; i < n; i++) {
    const mid = key && i === (n - 1) / 2, st = (a1 - a0) / n, R = mid ? r1 + 0.09 : r1, z = z1 + (mid ? s * 0.04 : 0), P = (r: number, a: number, q: number): V3 => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, q], b0 = a0 + i * st, b1 = b0 + st, j0 = 0.005 / r0, j1 = 0.005 / R, c = (b0 + b1) / 2;
    const A = [P(r0, b0 + j0, z), P(R, b0 + j1, z), P(R, b1 - j1, z), P(r0, b1 - j0, z)], B = A.map(([x, y]): V3 => [x, y, z0]); face([...A], 0, 0, s); face([A[1], A[2], B[2], B[1]], Math.cos(c), Math.sin(c), 0); face([A[0], A[3], B[3], B[0]], -Math.cos(c), -Math.sin(c), 0); face([A[0], A[1], B[1], B[0]], Math.sin(b0), -Math.cos(b0), 0); face([A[3], A[2], B[2], B[3]], -Math.sin(b1), Math.cos(b1), 0);
  }
}
/** Beyond the works, never walked on: the cut ends of both banks and the slopes down to the river. */
function banks(b: LevelBuilder) {
  const d = b.detail, wob = (x: number, z: number) => Math.sin(x * 0.31 + z * 0.17) * 0.7 + Math.sin(x * 0.12 - z * 0.23) * 1.1; const grid = (m: string, nu: number, nv: number, f: (u: number, v: number) => V3) => { for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) d.quad(m, f(i / nu, k / nv), f((i + 1) / nu, k / nv), f((i + 1) / nu, (k + 1) / nv), f(i / nu, (k + 1) / nv), { tess: 30 }); };
  b.hull(() => { grid('rock', 9, 4, (u, v) => { const x = -30 + u * 44.9, y = -1.2 + v * (x < -12.6 ? 13.2 : 15.8); return [x, y, 30.02 + (1 - v) * 1.2 * (0.6 + 0.4 * Math.sin(x * 1.1))]; }); }); // drawn by outside.ts
  const west = (u: number, v: number): V3 => { const z = 30 + v * 95, t = u, x = 15.2 + 2.2 * Math.sin(z * 0.09) - (1 - t) * 58, h = 1 - t; return [x, -0.4 + h ** 0.75 * 17 + (h > 0.05 && v > 0 ? wob(x, z) * Math.min(1, h * 3) : 0) - (v === 0 ? 1.2 : 0), z]; }, east = (u: number, v: number): V3 => { const z = 30 + v * 95, x = 22.8 + 2.2 * Math.sin(z * 0.09 + 0.4) + u * 52; return [x, -0.4 + u ** 0.6 * 20 + (u > 0.05 && v > 0 ? wob(x, z) * Math.min(1, u * 3) : 0), z]; };
  for (const f of [west, east]) { const nu = 14, nv = 18; for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) d.quad('jungle_ground', f(i / nu, (k + 1) / nv), f((i + 1) / nu, (k + 1) / nv), f((i + 1) / nu, k / nv), f(i / nu, k / nv), { tess: 30 }); }
  // jungle on them: high up closed rows of trees one behind the other that follow the ground, lower down single plants
  for (const [f, rows, s] of [[west, [0.66, 0.44, 0.2], 1], [east, [0.36, 0.58, 0.84], -1]] as const) rows.forEach((u, r) => { const at = (k: number): V3 => { const v = 0.01 + k * 0.066; return f(u + Math.sin(k * 1.9 + r * 2.9 + s) * 0.03, v); }, H = (k: number) => 7 + r + Math.sin(k * 2.3 + r) * 1.3; for (let k = 0; k < 15; k++) { const a = at(k), c = at(k + 1), w = 0.29, o = k * w + r * 0.4, e = 1.6, A: V3 = [a[0], a[1] - e, a[2]], B: V3 = [c[0], c[1] - e, c[2]], C: V3 = [c[0], c[1] + H(k + 1), c[2]], D: V3 = [a[0], a[1] + H(k), a[2]]; if (s > 0) d.quad('m8_jungle#two', B, A, D, C, { uv: [[o + w, 0], [o, 0], [o, 1], [o + w, 1]], tess: 12 }); else d.quad('m8_jungle#two', A, B, C, D, { uv: [[o, 0], [o + w, 0], [o + w, 1], [o, 1]], tess: 12 }); } });
  for (let i = 0; i < 64; i++) { const s = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, t = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1, w = i % 2 === 0, q = (w ? west : east)(w ? 0.95 - s * 0.4 : 0.05 + s * 0.4, 0.03 + t ** 1.5 * 0.6); if (i % 8 === 7) b.prop('dam_palm', q[0], q[1] - 0.3, q[2], i * 47, { h: 6 + s * 4, seed: i + 50 }); else b.prop('dam_broadleaf', q[0], q[1] - 0.15, q[2], i * 40, { s: 1.1 + s * 1.3, seed: i, solid: false }); }
  // the forest goes on round the corner in the south-west
  { const L = Math.hypot(30, 50); d.quad('m8_jungle#two', [-60, -2, 90], [-90, -2, 40], [-90, 18, 40], [-60, 16, 90], { uv: [[0, 0], [L / 24, 0], [L / 24, 1], [0, 1]], tess: 12 }); }
  for (const [x, z, h] of [[9, 36, 7], [4, 41, 8], [11, 47, 6], [27, 35, 8], [30, 42, 7], [26, 50, 7], [2, 33, 8], [33, 34, 9]]) { const w = x < 18 ? (15.2 + 2.2 * Math.sin(z * 0.09) - x) / 58 : (x - 22.8 - 2.2 * Math.sin(z * 0.09 + 0.4)) / 52, y = -0.6 + Math.max(0, w) ** (x < 18 ? 0.75 : 0.6) * (x < 18 ? 17 : 20) + wob(x, z) * Math.min(1, w * 3); b.prop('dam_palm', x, y - 0.3, z, x * 40, { h, seed: x + z }); }
}
function yard(b: LevelBuilder) {
  const d = b.detail, Z = 21.9; for (const x of [-6, 0, 6]) { d.box('painted_metal_grey', [0.2, 6.2, 0.2], [x, 15.1, Z]); d.box(CO, [0.6, 0.3, 0.6], [x, 12.15, Z]); b.clipBox([0.3, 6, 0.3], [x, 15, Z], 0, { surface: 'metal' }); } for (const y of [16.2, 18.1]) d.box('painted_metal_grey', [12.4, 0.16, 0.16], [0, y, Z], { tess: 2 }); for (let i = 0; i < 6; i++) rod(d, 'painted_metal_grey', [-6 + i * 2, i % 2 ? 18.1 : 16.2, Z], [-4 + i * 2, i % 2 ? 16.2 : 18.1, Z], 0.03, { seg: 4, open: true });
  for (const x of [-3, 0.0, 3]) { for (let k = 0; k < 4; k++) d.cyl('enamel_white', 0.1, 0.1, 0.05, [x + 0.6, 15.95 - k * 0.12, Z], { seg: 9 }); d.tube('plastic_black', [[x + 0.6, 15.5, Z], [x + 2, 14.4, 28], [x + 6, 15, 38], [x + 14, 19, 60]], 0.02, { seg: 4 }); d.tube('plastic_black', [[x + 0.6, 15.5, Z], [x + 0.2, 14.4, Z - 0.8], [x * 0.3 - 2.6, 13.9, 21.0]], 0.015, { seg: 4 }); }
}
