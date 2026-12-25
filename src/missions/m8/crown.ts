/** The crown of the dam and the hall floor in detail: what a crew of 1941 would have put there, and what forty years of water did to it. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { rod } from '../../props/kit';

const CO = 'pen_concrete', ST = 'painted_metal_grey', GA = 'galvanised_b', GR = 'painted_metal_green', YE = 'painted_metal_yellow';
/** Lime and algae running down a wall from (x, y, z). `ax`: the way the wall runs, `n`: the side it faces. */
function lime(b: LevelBuilder, x: number, y: number, z: number, ax: 'x' | 'z', n: number, w: number, h: number) { const p = (u: number, yy: number): V3 => (ax === 'x' ? [x + u * n, yy, z + n * 0.008] : [x + n * 0.008, yy, z - u * n]); b.detail.quad('m8_lime#blend', p(-w / 2, y - h), p(w / 2, y - h), p(w / 2, y), p(-w / 2, y), { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tess: 2 }); }

export function crown(b: LevelBuilder) {
  const d = b.detail;
  // steel rail on both parapets, posts let into the concrete
  for (const [x0, x1, z] of [[-12.2, 6.3, -3.05], [-8.8, 7.9, 3.05]]) { const n = Math.round((x1 - x0) / 2.3); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; d.box(ST, [0.05, 0.3, 0.05], [x, 13.08, z]); d.box(ST, [0.16, 0.015, 0.16], [x, 12.957, z]); } rod(d, ST, [x0 - 0.1, 13.24, z], [x1 + 0.1, 13.24, z], 0.028, { seg: 6 }); }
  // expansion joints every block: a bolted cover plate over the road, a black gap in the parapets, lime below them on the lake side
  for (const x of [-9.2, -4.6, 0, 4.6]) { d.box('galvanised_b', [0.24, 0.012, 5.8], [x, 12.006, 0], { tess: 2 }); for (const s of [-0.09, 0.09]) for (let z = -2.6; z < 2.8; z += 0.65) d.box(ST, [0.03, 0.012, 0.03], [x + s, 12.016, z]); for (const [z, s] of [[-2.9, 1], [-3.2, -1], [2.9, -1]]) d.box('hull_black', [0.025, 0.95, 0.012], [x, 12.475, z + s * 0.004]); lime(b, x + 0.08, 11.35, -3.2, 'x', -1, 0.8, 1.7); }
  // gullies along the kerb, and the kerb
  for (const x of [-10.8, -6.0, -1.2, 3.6]) { d.box('vent_grate', [0.5, 0.014, 0.28], [x, 12.007, 2.7]); d.box('hull_black', [0.56, 0.008, 0.34], [x, 12.004, 2.7]); }
  // rails of the inspection crane along the lake side; it lifts the stop logs of the intake and the trash off the rack
  for (const z of [-2.72, -1.86]) { d.box(GA, [18.2, 0.035, 0.06], [-2.9, 12.018, z], { tess: 2.4 }); for (const s of [-0.055, 0.055]) d.box('hull_black', [18.2, 0.006, 0.05], [-2.9, 12.004, z + s], { tess: 2.4 }); for (const x of [-11.95, 6.15]) d.box(YE, [0.1, 0.26, 0.14], [x, 12.13, z]); }
  crane(b, 1.9, -2.29);
  // conduit from lamp to lamp on the parapet, with a box at each post
  rod(d, GA, [-8.6, 12.72, 2.885], [7.6, 12.72, 2.885], 0.016, { seg: 5 }); for (const x of [-7, 1.6]) { d.box(ST, [0.2, 0.26, 0.1], [x + 0.3, 12.66, 2.85], { bevel: 0.01 }); d.box(CO, [0.5, 0.22, 0.44], [x, 12.11, 2.68], { bevel: 0.03 }); }
  // the river side: what the drains and the joints have left on the wall by the spillway
  for (const [y, z, w, h] of [[2.15, 15.9, 0.8, 2.6], [4.55, 19.1, 0.9, 3.4], [2.15, 20.7, 0.7, 2.4], [4.55, 22.3, 1.0, 3.8], [8.1, 23.0, 1.1, 4.2], [11.0, 18.9, 1.0, 3.6], [11.6, 26.0, 1.2, 4.2], [11.4, 20.9, 0.9, 3.0], [9.0, 27.9, 1.1, 4.0]]) lime(b, 14.9, y, z, 'z', 1, w, h);
  for (const [y, z, w, h] of [[11.2, 6.2, 1.0, 3.2], [10.6, 9.4, 0.9, 3.4], [11.4, 12.6, 1.1, 4.0]]) lime(b, 14.9, y, z, 'z', 1, w, h);
}
/** Travelling crane of the crest: a wagon on four wheels, ballast at the land side, a mast with a jib over the water, a hand winch. */
function crane(b: LevelBuilder, x: number, z: number) {
  const d = b.detail; for (const s of [-0.43, 0.43]) { d.box(GR, [1.7, 0.16, 0.1], [x, 12.24, z + s], { tess: 1.2 }); for (const u of [-0.62, 0.62]) d.cyl('rust_metal', 0.13, 0.13, 0.07, [x + u, 12.165, z + s], { seg: 12, rot: [Math.PI / 2, 0, 0] }); } for (const u of [-0.75, 0, 0.75]) d.box(GR, [0.1, 0.12, 0.86], [x + u, 12.3, z]);
  d.box('tread_plate', [1.6, 0.025, 0.9], [x, 12.37, z]); d.box(CO, [0.42, 0.5, 0.8], [x + 0.56, 12.63, z], { bevel: 0.02 }); d.box('warning_stripe', [0.425, 0.1, 0.805], [x + 0.56, 12.8, z]);
  d.box(GR, [0.16, 2.3, 0.16], [x - 0.3, 13.52, z]); rod(d, GR, [x + 0.45, 12.4, z], [x - 0.24, 14.2, z], 0.04, { seg: 6 }); d.box(GR, [0.12, 0.18, 2.1], [x - 0.3, 14.62, z - 0.62], { tess: 1.2 }); rod(d, GR, [x - 0.3, 13.6, z - 0.08], [x - 0.3, 14.5, z - 1.0], 0.035, { seg: 6 });
  // winch with two cranks, rope over the sheaves, hook
  d.cyl(GA, 0.11, 0.11, 0.34, [x - 0.3, 13.05, z + 0.24], { seg: 12, rot: [0, 0, Math.PI / 2] }); d.cyl(GR, 0.17, 0.17, 0.03, [x - 0.49, 13.05, z + 0.24], { seg: 14, rot: [0, 0, Math.PI / 2] }); d.cyl(GR, 0.17, 0.17, 0.03, [x - 0.11, 13.05, z + 0.24], { seg: 14, rot: [0, 0, Math.PI / 2] }); rod(d, GA, [x - 0.52, 13.05, z + 0.24], [x - 0.6, 13.3, z + 0.24], 0.014, { seg: 5 }); rod(d, 'castle_wood_b', [x - 0.6, 13.3, z + 0.24], [x - 0.74, 13.3, z + 0.24], 0.018, { seg: 6 });
  rod(d, GA, [x - 0.3, 13.14, z + 0.2], [x - 0.3, 14.76, z + 0.22], 0.008, { seg: 4 }); rod(d, GA, [x - 0.3, 14.76, z + 0.22], [x - 0.3, 14.76, z - 1.52], 0.008, { seg: 4 }); for (const zz of [z + 0.26, z - 1.56]) d.cyl('rust_metal', 0.08, 0.08, 0.05, [x - 0.3, 14.7, zz], { seg: 10, rot: [0, 0, Math.PI / 2] }); rod(d, GA, [x - 0.3, 14.7, z - 1.64], [x - 0.3, 13.55, z - 1.64], 0.008, { seg: 4 });
  d.box(YE, [0.1, 0.24, 0.12], [x - 0.3, 13.45, z - 1.64], { bevel: 0.02 }); d.tube('rust_metal', [[x - 0.3, 13.34, z - 1.64], [x - 0.3, 13.22, z - 1.6], [x - 0.3, 13.15, z - 1.67], [x - 0.3, 13.2, z - 1.73]], 0.016, { seg: 5 });
  b.clipBox([1.8, 1.0, 1.0], [x, 12.5, z], 0, { surface: 'metal' });
}
/** Machine hall: brass labels over the switchboard, oil under the machines, a yellow line round the pit, cable trench with its plates, a drip tray. */
export function hallFloor(b: LevelBuilder) {
  const d = b.detail, face = 5.4 + 0.25 + 0.035; let k = 0; for (const [x, n] of [[-4.6, 4], [-0.9, 3]]) for (let i = 0; i < n; i++, k++) { const c = x + (i - (n - 1) / 2) * 0.7, u = (k % 2) / 2, v = 1 - ((k >> 1) + 1) / 4; d.quad('m8_label', [c - 0.13, 5.93, face], [c + 0.13, 5.93, face], [c + 0.13, 6.06, face], [c - 0.13, 6.06, face], { uv: [[u, v], [u + 0.5, v], [u + 0.5, v + 0.25], [u, v + 0.25]] }); }
  for (const [x, z, w, l] of [[-6.9, 13.2, 1.8, 1.5], [-5.6, 15.6, 1.4, 1.7], [3.2, 7.7, 2.6, 2.0], [6.4, 17.6, 1.8, 1.2], [8.4, 14.5, 1.4, 1.5], [5.6, 10.3, 1.2, 1.8], [8.3, 12.4, 1.3, 1.0]]) d.quad('m8_oil#blend', [x - w / 2, 4.008, z + l / 2], [x + w / 2, 4.008, z + l / 2], [x + w / 2, 4.008, z - l / 2], [x - w / 2, 4.008, z - l / 2], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tess: 2 });
  for (const [x, z, w, l] of [[0.8, 8.66, 8.2, 0.1], [4.95, 12.2, 0.1, 7.1], [0.8, 15.75, 8.2, 0.1], [-3.36, 13.2, 0.1, 5.1]]) d.box(YE, [w, 0.006, l], [x, 4.003, z], { tess: 1.6 });
  // the trench of the bars from the generators to the switchboard, chequer plates with lifting holes
  for (let i = 0; i < 9; i++) { d.box('tread_plate', [0.86, 0.02, 0.6], [-5.7 + i * 0.88, 4.01, 6.42]); for (const s of [-0.3, 0.3]) d.box('hull_black', [0.09, 0.004, 0.025], [-5.7 + i * 0.88 + s, 4.022, 6.42]); } for (const z of [6.1, 6.74]) d.box(GA, [7.95, 0.016, 0.03], [-2.18, 4.008, z], { tess: 2 });
  for (let i = 0; i < 6; i++) d.box('tread_plate', [0.6, 0.02, 0.86], [-5.75, 4.01, 7.2 + i * 0.88]);
}
