/** Furniture and everything that has to stand where the player looks for it. First the things he uses, then the rest. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { F, B, BLANKS, C, CLOAKS, CLOAKS2, DESK, GONDOLA, JACKETS, LINE, LOCKER, S, TABLE, TAILS, TRAY, U, box } from './plan';
import { X } from './kit';
import { STALLS } from './plan';

export function dress(b: LevelBuilder) {
  const d = b.detail, put = (n: string, x: number, y: number, z: number, yaw = 0, o?: Record<string, unknown>) => b.prop(n, x, y, z, yaw, o);
  // ---- clothes
  put('lockers', LOCKER[0] - 0.02, C, LOCKER[2], 90); put('coat_stand', TAILS[0], U, TAILS[2], 180); put('coat_stand', JACKETS[0], C, JACKETS[2] + 0.1, 20); put('op_cloaks', CLOAKS[0], C, CLOAKS[2], -90); put('op_cloaks', CLOAKS2[0], B, CLOAKS2[2], 90);
  // ---- prop table, desk, blanks, line, tray
  put('op_proptable', TABLE[0], S, TABLE[2], 180); put('op_desk', DESK[0], S, DESK[2] + 0.1, 180); put('workbench_set', BLANKS[0], U, BLANKS[2] - 0.05, 180); put('op_blanks', BLANKS[0], U + 0.92, BLANKS[2] - 0.1, 10); put('op_tray', TRAY[0], B + 0.82, TRAY[2] + 0.15); put('console_table', TRAY[0], B, TRAY[2] + 0.2, 180); put('console_table', TRAY[0] - 1.2, B, TRAY[2] + 0.2, 180);
  for (let i = 0; i < 8; i++) { const z = LINE[2] + (i - 3.5) * 0.235; d.cyl('suit_black', 0.018, 0.018, 3.6, [LINE[0] - 0.02, 8.8, z], { seg: 5, caps: false }); } put('op_flyrail', LINE[0] - 0.08, LINE[1], LINE[2], -90);
  // ---- the gondola in its slip, water, the houses opposite
  put('op_gondola', GONDOLA[0], -1.8, GONDOLA[2] + 0.9, 90);
  const w = X.water + '#spec0.6'; d.quad(w, [-11, -1.8, -20.4], [-2, -1.8, -20.4], [-2, -1.8, -24.6], [-11, -1.8, -24.6]); d.quad(w, [-40, -1.8, -24.6], [22, -1.8, -24.6], [22, -1.8, -62], [-40, -1.8, -62], { tess: 3 });
  // ---- cover and life, storey by storey
  put('crate', -12.35, C, -21.1, 3, { w: 1.5, h: 2.1, d: 0.9 }); put('crate', -11.5, C, -22.3, 88, { w: 1.2, h: 1.95, d: 0.85 }); put('crate_stack', -12.3, C, -19.6, 5); put('crate', -13.7, C, -16.4, 90); put('barrel_group', -5.6, C, -13.9); put('mooring_rope', -2, C, -19.7, 30);
  put('crate_stack', 10.8, S, -19.2, 12); put('crate', 3.2, S, -14.0); put('ladder_step', 11.4, S, -14.4, 200); put('ladder_step', -11.2, S, -4.0, 80); put('crate', -11.0, S, -12.2, 90); put('grand_piano', 10.4, S, -11.7, 200);
  put('crate', -4.8, U, -10.6, 12); put('crate', 4.9, U, -1.9, 40); put('crate', -4.9, U, -2.2, 80); put('stool', 5.0, U, -11.2); put('winch', 3.2, U, -7.4, 90); put('gun_rack', 11.7, U, -5.4, -90); put('steel_shelving', 7.4, U, -7.75); put('steel_shelving', 11.75, U, -3.2, -90); put('crate', -11.5, U, -10, 7); put('crate', -10.6, U, -12.4, 4); put('crate', -7, U, -12.2, 7);
  for (const z of [-4.6, -3.0]) put('kitchen_table_set', -9.3, U, z); put('lockers', -11.72, U, -5.6, 90); put('mirror', -6.45, U + 1.1, -2.6, -90); for (const [i, x] of [-4.8, -3.2, -1.4, 0.6, 2.4, 4.2, 5.6].entries()) put('stool', x, U, i % 2 ? 1.2 : 2.0);
  put('kitchen_table_set', -9.0, B, -18.9); put('wardrobe', -5.4, B, -20.0, -90); put('wardrobe', -5.4, B, -17.4, -90); put('lockers', -14.1, B, -16.2, 90); put('mirror_ornate', -11.0, B + 1.2, -23.95); for (const [n, yaw] of [[14, 228], [15, 240]] as const) { const e = box(n, 0.36); put('op_chair', e[0], B, e[1], yaw); }
  put('coat_stand', 13.4, C, 26.7, -90);
  put('stool', -10.75, F, -7.9);
  // seats for whoever waits for his cue (RESTS in rules.ts)
  put('dining_chair', -13.9, C, -15.4, 90); put('dining_chair', -11.4, U, -4.6, 90); put('dining_chair', -13.9, B, -17.9, 90); { const e = box(4, 0.5); put('dining_chair', e[0], B, e[1], -90); }
  // the pit, the winch over the chandelier, the thunder sheet, flats leaning in the dock
  for (const [x, z] of [[-5.2, 1.4], [-3.8, 2.3], [-2.4, 1.0], [-0.9, 2.3], [1.2, 1.0], [3.0, 2.2], [4.6, 1.2]]) { put('op_stand', x, U, z - 0.55, 180); put('op_chair', x, U, z, 180); } put('op_bass', 5.7, U, 2.4, 200); put('op_timpani', 5.4, U, 0.6, 180); put('op_cellocase', -11.6, U, -11.2, 90); put('op_winch', -2.4, 10.8, 7.8, 90); put('op_thunder', -10.8, 3.7, -8.2, 90); put('op_buffet', 6.4, B, 29.5, 180);
  // the timber frame that carries the stage, and the slides of the trap
  for (const x of [-4.4, -2.0, 2.0, 4.4]) { for (const z of [-2.4, -4.6, -8.4, -10.8]) { d.box('castle_beam', [0.2, 2.75, 0.2], [x, U + 1.375, z], { tess: 1.5 }); d.box('castle_floor_c', [0.34, 0.16, 0.34], [x, U + 0.08, z]); b.clipBox([0.22, 3, 0.22], [x, U + 1.5, z], 0, { surface: 'wood' }); for (const q of [-1, 1]) d.box('castle_beam', [0.1, 0.72, 0.1], [x, U + 2.45, z + q * 0.27], { rot: [q * -0.75, 0, 0] }); } d.box('castle_beam', [0.24, 0.3, 11], [x, U + 2.93, -6.5], { tess: 1.5 }); }
  for (const z of [-2.4, -4.6, -8.4, -10.8]) d.box('castle_beam', [11.8, 0.16, 0.16], [0, U + 2.7, z], { tess: 1.5 }); for (const x of [-0.86, 0.86]) for (const z of [-6.86, -5.14]) d.box('galvanised', [0.07, 2.95, 0.07], [x, U + 1.47, z], { tess: 1.5 }); for (const x of [-0.86, 0.86]) d.tube('suit_black', [[x, U + 0.2, -6.7], [x, U + 2.9, -6.7]], 0.014, { seg: 5 });
  for (const [x, z, yaw] of [[-5.75, -4.4, 90], [-5.7, -5.8, 82], [5.72, -8.8, -86]] as const) d.at([x, U, z], [0, yaw * Math.PI / 180, 0], () => { d.box(X.canvas, [1.25, 2.6, 0.04], [0, 1.3, 0.1], { rot: [-0.07, 0, 0], uv: 'fit' }); }); put('op_arbor', 5.55, U, -6.6, -90); put('op_arbor', 5.55, U, -6.1, -90); put('crate', -3.4, U, -11.4, 8); put('crate', -2.4, U, -11.5, -4); put('barrel_group', 4.9, U, -10.0); put('mooring_rope', -3.2, U, -3.0, 50); put('workbench_set', 0.2, U, -11.55, 0);
  // the seats of the parterre
  for (const [x, z] of STALLS) put('m10_stalls', x, C, z, 180);
  // front of house
  put('kitchenette', -11.4, C, 29.7, 180);
  // between it and the foot of the waiters' stair a man has 52 cm and needs 56: its body stops 30 cm short of its end. The cupboard itself moves over with the next change of the building
  for (const c of d.colliders.slice(-2)) { c.half[0] -= 0.15; c.m.elements[12] += 0.15; }
  put('kitchen_table_set', -11.0, C, 26.8, 90); put('drinks_trolley', -9.9, B, 22.2); put('console_table', 7.6, B, 22.6); put('drinks_trolley', 8.5, B, 24.4, -90); put('grand_piano', -6.4, B, 27.8, 40);
  for (const s of [-1, 1]) { put('column_classical', s * 3.4, C, 23.6); put('column_classical', s * 6.6, C, 26.8); put('potted_plant', s * 8.3, B, 21.95); put('mirror_ornate', s * 3.2, B + 1.3, 21.45); put('bust', s * 8.4, C, 22.0); } put('persian_rug', 0, B, 24.8); put('chaise', -11.4, B, 10.6, 90); put('chaise', -3.4, B, 20.95, 180);
  // cornices and pilasters of the gala rooms, mirrors and lights on the silk
  const cornice = (x0: number, z0: number, x1: number, z1: number, y: number) => { for (const [cx, cz, w, l] of [[(x0 + x1) / 2, z0 + 0.09, x1 - x0, 0.18], [(x0 + x1) / 2, z1 - 0.09, x1 - x0, 0.18], [x0 + 0.09, (z0 + z1) / 2, 0.18, z1 - z0], [x1 - 0.09, (z0 + z1) / 2, 0.18, z1 - z0]]) { d.box(X.stucco, [w, 0.2, l], [cx, y - 0.1, cz], { tess: 2, skip: 'py' }); d.box(X.gold, [w - (w > l ? 0.1 : 0.08), 0.07, l - (l > w ? 0.1 : 0.08)], [cx, y - 0.24, cz], { tess: 2 }); } };
  cornice(-9, 21.4, 9, 30, 2.3); cornice(-9, 21.4, 9, 30, 6.6);
  const pilaster = (x: number, z: number, yaw: number, y: number, h: number) => d.at([x, y, z], [0, yaw * Math.PI / 180, 0], () => { d.box(X.stucco, [0.42, h - 0.3, 0.1], [0, (h - 0.3) / 2, 0.05], { skip: 'nz', tess: 2 }); d.box('marble_floor', [0.5, 0.3, 0.15], [0, 0.15, 0.075], { skip: 'nz ny' }); d.box(X.gold, [0.52, 0.3, 0.15], [0, h - 0.45, 0.075], { skip: 'nz' }); d.box(X.gold, [0.44, 0.05, 0.12], [0, h * 0.42, 0.06], { skip: 'nz' }); });
  for (const x of [-8.6, -5.6, -1.7, 1.7, 5.6, 8.6]) { pilaster(x, 21.4, 0, B, 4); if (x < -3 || x > 4) pilaster(x, 30, 180, B, 4); } for (const z of [23.4, 27.2]) for (const s of [-1, 1]) if (s > 0 || z > 26) pilaster(s * 9, z, -90 * s, B, 4);
  for (const [x, z, yaw] of [[-7.1, 21.45, 0], [7.1, 21.45, 0], [-4.4, 29.95, 180], [8.95, 25.3, -90]] as const) { put('mirror_ornate', x, B + 1.4, z, yaw); }
  for (const [x, z, yaw] of [[-5.6, 21.52, 0], [5.6, 21.52, 0], [-1.7, 21.52, 0], [1.7, 21.52, 0], [8.88, 23.4, -90], [8.88, 27.2, -90], [-5.6, 29.88, 180], [-8.6, 29.88, 180]] as const) put('op_sconce', x, B + 1.95, z, yaw);
  put('chaise', 7.6, B, 25.3, -90); put('op_chair', -8.4, B, 23.4, 90); put('op_chair', -8.4, B, 27.0, 90); put('op_mask', 7.4, B + 0.86, 22.6, 20); put('potted_plant', 8.3, B, 29.3); for (const z of [-2.6, -5.4, -8.4]) for (const q of [-1, 1]) put('op_lantern', q * 9.8, 6.75, z, q * -90); for (const x of [-6, -3, 3, 6]) put('op_lantern', x, 6.75, -11.7, 180); for (const [x, z, y] of [[4.0, -19.7, 0], [5.4, -19.6, 0], [6.8, -19.7, 0]] as const) put('op_flat', x, y, z, 0);
}
