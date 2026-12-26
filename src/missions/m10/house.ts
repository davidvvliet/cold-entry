/** What fills the rooms of the house, room by room: racks and rails are cover, and guards look into every corner of them. Lamps that belong to a workplace stand with it (RIGS in trim.ts). */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { B, C, F, G_, S, U } from './plan';

/** Where a set of ropes crosses the gridiron, and where its blocks and slots are (op_lineset). */
const SETS = [-11.2, -9.6, -7.6, -5.6, -3.8, -2.2], BLOCKS = [-9.9, -8, -4, 0, 4, 8], SLOTS = [-10.07, -7.905, -3.905, 0.095, 4.095, 8.095];

export function furnish(b: LevelBuilder) {
  const d = b.detail, put = (n: string, x: number, y: number, z: number, yaw = 0, o?: Record<string, unknown>) => b.prop(n, x, y, z, yaw, o);
  // ---- armoury: here the round is changed. Bench under its lamp on the south wall, the muskets across the middle, everything that is locked along the east wall
  put('op_muskets', 9.35, U, -5.0, 90); put('op_armscase', 11.72, U, -3.1, -90); put('op_armour', 11.68, U, -5.15, -90); put('op_halberds', 11.55, U, -7.45); put('op_sabres', 9.55, U + 0.8, -7.99); put('steel_shelving', 7.35, U, -7.75);
  put('op_trunk', 9.5, U, -7.6, 4, { seed: 2 }); put('op_trunk', 6.78, U, -6.15, 90, { mat: 'leather_black' }); put('weapon_display', 6.41, U + 1.25, -5.0, 90); put('weapon_display', 11.99, U + 2.05, -5.15, -90, { i: 1 }); put('op_flat', 7.0, U, -1.12, 172, { back: true });
  // ---- wardrobe: three lanes of rails, sewing and ironing on the south side, paint and powder on the north
  put('op_rail', -7.0, B, -23.4, 0, { kind: 'gown', seed: 3 }); put('op_rail', -9.3, B, -21.5, 4, { kind: 'uniform', seed: 5 }); put('op_rail', -12.0, B, -20.0, 24, { kind: 'chorus', seed: 7 }); put('op_rail', -12.2, B, -17.0, 90, { kind: 'gown', seed: 9 });
  put('op_ironing', -11.0, B, -14.15, 180); put('op_sewing', -8.6, B, -13.5, 180); put('op_sewing', -6.9, B, -13.5, 180); put('op_dummy', -7.0, B, -15.0, 200, { dress: true }); put('op_dummy', -5.6, B, -14.9, 230); put('op_dummy', -10.3, B, -23.4, 15, { dress: true });
  put('op_makeup', -12.9, B, -23.74); put('op_makeup', -11.5, B, -23.74); put('op_hatshelf', -14.17, B, -19.75, 90); put('op_trunk', -5.45, B, -22.2, -90, { open: true }); put('stool', -11.5, B, -23.1); put('stool', -8.6, B, -14.15);
  put('op_cuttable', -8.7, B, -18.35, 4); put('op_mirrorstand', -9.6, B, -16.25, 24); put('stool', -10.25, B, -18.0);
  // ---- band room and instruments
  put('op_caseshelf', -8.75, U, -6.53); put('op_casepile', -7.05, U, -6.4, 80); put('op_coathooks', -11.99, U + 0.75, -2.3, 90); put('op_coathooks', -6.41, U + 0.75, -5.0, -90, { seed: 4 });
  put('op_caseshelf', -11.73, U, -9.65, 90, { seed: 6 }); put('op_basses', -9.3, U, -12.42); put('op_harp', -7.15, U, -10.9, -70); put('op_harp', -6.95, U, -12.35, 8, { cover: true }); put('op_musicshelf', -6.62, U, -9.3, -90); put('op_trunk', -11.0, U, -12.4, 3, { mat: 'leather_black' });
  // ---- under the stage
  put('op_weights', 5.72, U, -5.1, 90); put('op_sandbags', -5.5, U, -10.9, 80);
  // ---- scenery dock: flats on edge, skies on the roll, a flight of palace steps that rolls out for act two
  put('op_flatstack', 5.3, S, -19.25, 0, { seed: 4 }); put('op_clothrolls', 2.85, S, -14.4); put('op_truck', 2.75, S, -17.3, 6); put('op_papercolumn', 8.9, S, -19.6, 20); put('op_papercolumn', 1.9, S, -19.62, 0, { fallen: true }); put('op_paintbench', 10.65, S, -13.7, 180);
  // ---- the machine under the roof. Every rope runs over its block and down through a slot to a pipe over the stage; the bundle of five goes to the pin rail of the west gallery
  for (const x of BLOCKS) d.box('castle_beam', [0.26, 0.3, 12], [x, G_ + 2.45, -7], { tess: 1.5 }); for (const x of SLOTS) d.quad('hull_black', [x - 0.07, G_ + 0.004, -1.3], [x + 0.07, G_ + 0.004, -1.3], [x + 0.07, G_ + 0.004, -12.7], [x - 0.07, G_ + 0.004, -12.7], { tint: 0.4 });
  for (const [i, z] of SETS.entries()) {
    put('op_lineset', 0, G_, z); const y = i % 2 ? 9.5 : 8.7; for (const x of SLOTS) if (x > -10) d.cyl('canvas_olive', 0.009, 0.009, 10.55 - y, [x, (10.55 + y) / 2, z], { seg: 4, caps: false }); d.tube('galvanised', [[-8.6, y, z], [8.8, y, z]], 0.026, { seg: 6 }); for (let k = -2; k <= 2; k++) d.cyl('canvas_olive', 0.009, 0.009, 9.4 - F, [-10.07, (10.55 + F + 1.15) / 2, z + k * 0.034], { seg: 4, caps: false });
  }
  put('op_pinrail', -11.99, G_, -6.4, 90); put('op_weights', 11.2, G_, -11.6, 88); put('op_weights', 11.25, G_, -10.5, 92, { seed: 3 }); put('op_sandbags', 11.3, G_, -2.0, 80); put('op_clothrolls', 5.4, G_, -12.45, 0, { seed: 2 }); put('op_sandbags', 11.55, F, -8.2, 88);
  // ---- winch room: three trusses carry the roof, the great drum stands behind the winch of the chandelier
  for (const z of [2.6, 6.0, 10.9]) put('op_roofframe', 0, G_, z); put('op_drum', 2.6, G_, 12.5); put('op_windmachine', -3.7, G_, 12.6, 35); put('op_weights', -4.5, G_, 2.0, 90); put('op_sandbags', -4.3, G_, 4.5, 80); put('op_sandbags', 1.75, G_, 9.6, 86, { seed: 5 }); put('op_pinrail', 4.99, G_, 8.4, -90, { seed: 2 });
  put('op_prisms', -2.35, G_, 3.7, 14); put('crate', -3.45, G_, 3.35, 6, { w: 0.9, h: 0.7, d: 0.7 }); put('crate', -3.4, G_ + 0.7, 3.38, 22, { w: 0.6, h: 0.45, d: 0.5 }); put('crate', 3.9, G_, 1.2, -8, { w: 1.1, h: 0.8, d: 0.75 }); put('workbench_set', 4.5, G_, 4.3, -90); put('ladder_step', 2.35, G_, 3.55, 24); put('op_oilcan', -1.7, G_, 8.55, 30); put('op_oilcan', 1.3, G_, 12.9, 200); put('mooring_rope', -1.7, G_, 5.9, 40); put('mooring_rope', 3.9, G_, 9.9, 160); put('stool', 3.6, G_, 4.5, 20);
  // chalk on the post beside the winch: how far the chandelier has come down, turn by turn, and the line where it must stop
  { const x = -4.638, z0 = 6.0, m = 'shirt_white', line = (y: number, z: number, w: number, h: number) => d.quad(m, [x, y, z + w / 2], [x, y, z - w / 2], [x, y + h, z - w / 2], [x, y + h, z + w / 2], { tint: 0.8 }); for (let i = 0; i < 6; i++) { const y = G_ + 0.5 + i * 0.2; line(y, z0 + 0.02, i === 4 ? 0.2 : 0.08, i === 4 ? 0.018 : 0.009); for (let k = 0; k < (i === 4 ? 0 : i + 1); k++) line(y + 0.03, z0 + 0.085 - k * 0.028, 0.008, 0.06); } }
  // ---- cloakroom: behind the long row one changes without being seen from the counter. Pantry, serving room
  put('op_coatrow', 11.1, C, 22.68); put('op_coatrow', 11.0, C, 27.08, 180, { seed: 8 }); put('op_plateshelf', -9.45, C, 27.75, -90); put('op_icetub', -9.75, C, 22.3, 20); put('op_plateshelf', -12.36, B, 26.6, 90, { seed: 3 }); put('op_icetub', -9.65, B, 28.6, 200, { seed: 2 });
  put('op_sink', -11.05, B, 21.605); put('op_trayrack', -12.3, B, 24.35, 90); put('op_prosecco', -9.5, B, 27.55, 90, { n: 3 }); put('op_prosecco', -9.55, B, 27.0, 84); put('op_coathooks', -9.21, B + 0.75, 23.55, -90, { seed: 9 }); put('op_prosecco', -9.5, C, 23.35, 90, { n: 2 }); put('op_trayrack', -12.4, C, 24.6, 90);
  // the serving room is tiled as high as a tray is carried
  { const top = 1.55, t = 'bathroom_tile', run = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * 0.016, nz = (x1 - x0) / L * 0.016, P = (x: number, z: number, y: number, k = 1): V3 => [x + nx * k, B + y, z + nz * k]; d.quad(t, P(x0, z0, 0), P(x1, z1, 0), P(x1, z1, top), P(x0, z0, top), { tess: 1.1 }); d.quad('enamel_white', P(x0, z0, top), P(x1, z1, top), P(x1, z1, top + 0.03, 1.6), P(x0, z0, top + 0.03, 1.6), { tess: 1.1 }); d.quad('enamel_white', P(x0, z0, top + 0.03, 1.6), P(x1, z1, top + 0.03, 1.6), P(x1, z1, top + 0.045, 0), P(x0, z0, top + 0.045, 0), { tess: 1.1 }); };
    run(-12.6, 21.6, -9.2, 21.6); run(-9.2, 30, -12.6, 30); run(-12.6, 30, -12.6, 23.26); run(-12.6, 22.14, -12.6, 21.6); run(-9.2, 21.6, -9.2, 24.62); run(-9.2, 25.78, -9.2, 30); }
  // ---- foyer. The floor is laid for the house: cream terrazzo, a double band of black marble along the walls, black cabochons, and in the middle the wind rose of a seafaring town
  { const K = 'marble_wall_b#spec0.4', y = C + 0.008, q = (x0: number, z0: number, x1: number, z1: number) => d.quad(K, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 1.2 }); for (const [e, w] of [[0.42, 0.2], [0.72, 0.05]] as const) { const x = 9 - e, z0 = 21.4 + e, z1 = 30 - e; q(-x, z0, x, z0 + w); q(-x, z1 - w, x, z1); q(-x, z0 + w, -x + w, z1 - w); q(x - w, z0 + w, x, z1 - w); }
    const cx = 0, cz = 25.0, at = (r: number, a: number): V3 => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r]; for (let i = -6; i <= 6; i++) for (let j = -2; j <= 3; j++) { const x = i * 1.2, z = cz + j * 1.2, r = 0.13; if (Math.hypot(x, z - cz) < 1.9 || (x > -3.3 && x < 3.8 && z > 27.3)) continue; d.quad(K, [x - r, y, z], [x, y, z + r], [x + r, y, z], [x, y, z - r], { tess: 3 }); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, R = i % 2 ? 0.78 : 1.3, w = Math.PI / 8; d.quad(K, at(0, a), at(0.36, a - w), at(R, a), at(0.36, a + w), { tess: 3 }); } for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, c = a + Math.PI / 16; for (const [r0, r1] of [[1.42, 1.56], [1.62, 1.65]]) d.quad(K, at(r0, a), at(r1, a), at(r1, c), at(r0, c), { tess: 3 }); } }
  put('op_borne', 5.3, C, 25.7); put('op_boxoffice', -6.2, C, 21.41); put('chaise', -7.3, C, 29.45, 180); put('chaise', 6.9, C, 29.45, 180); for (const [x, z, yaw] of [[-2.5, 21.41, 0], [5.2, 21.41, 0], [6.9, 21.41, 0], [5.0, 29.99, 180], [-5.0, 29.99, 180]] as const) put('op_playbill', x, C + 0.95, z, yaw); for (const [x, z] of [[-1.65, 21.95], [1.65, 21.95], [8.5, 29.4], [-8.5, 28.8]] as const) put('potted_plant', x, C, z);
}
