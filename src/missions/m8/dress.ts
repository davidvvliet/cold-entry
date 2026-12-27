/** The things in the rooms. Everything that stands in the way of feet or eyes is on the paper plan; the rest tells what the room is for and who was here a minute ago. */
import type { LevelBuilder } from '../../world/builder';
import { hash } from '../../core/rng';
import type { V2 } from '../../core/mesh';
import { rod } from '../../props/kit';

type P = [string, number, number, number, number, Record<string, unknown>?];
export function dress(b: LevelBuilder) {
  const put = (y: number, l: P[]) => { for (const [n, x, h, z, yaw, o] of l) b.prop(n, x, y + h, z, yaw, o ?? {}); };
  gauges(b); drain(b, put); cells(b, put); stairs(b, put); hall(b, put); upper(b, put); crest(b, put); villa(b, put); church(b, put); river(b, put); jungle(b);
}
type Put = (y: number, l: P[]) => void;
/** A puddle whole, to its own ragged edge, turned about four ways so that two beside each other do not look alike. */
const WHOLE = [[0, 1, 1, 0], [1, 0, 0, 1]].flatMap((u) => [[0, 0, 1, 1], [1, 1, 0, 0]].map((v): [V2, V2, V2, V2] => [[u[0], v[0]], [u[1], v[1]], [u[2], v[2]], [u[3], v[3]]]));

function gauges(b: LevelBuilder) {
  const g = (x: number, z: number, yaw: number, a: number, c: number) => { for (let n = a; n < c; n++) b.prop('dam_gauge', x, n, z, yaw, { n }); };
  g(9.2, -2.99, 0, 0, 11); g(-7.99, 8.6, 90, 4, 11); g(10.61, 19.6, 90, 0, 2); g(4.35, 1.61, 0, 4, 6); g(2.01, 2.0, 90, 8, 10); g(-22.79, 8.45, 90, 2, 4); g(7.0, -0.59, 0, 0, 2); g(3.4, -0.59, 0, 8, 10); g(-12.39, 6.2, 90, 2, 4); g(-14.39, 1.8, 90, 0, 2);
}
const cable = (b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, n = 2, m = 'plastic_black') => { const L = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(L / 1.6)), ox = (z1 - z0) / L * 0.06, oz = -(x1 - x0) / L * 0.06; for (let c = 0; c < n; c++) for (let i = 0; i < k; i++) { const p = (t: number): [number, number, number] => [x0 + (x1 - x0) * t + ox * c * 0, y - c * 0.07, z0 + (z1 - z0) * t + oz * c * 0]; const a = p(i / k), d = p((i + 1) / k); b.detail.tube(m, [a, [(a[0] + d[0]) / 2, a[1] - 0.035, (a[2] + d[2]) / 2], d], 0.016, { seg: 5 }); } };
const pipe = (b: LevelBuilder, p: [number, number, number], q: [number, number, number], r = 0.09, m = 'painted_metal_green') => { rod(b.detail, m, p, q, r, { seg: 8 }); const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.floor(L / 2.4); for (let i = 1; i <= n; i++) { const t = i / (n + 1), c: [number, number, number] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], d = [(q[0] - p[0]) / L * 0.05, (q[1] - p[1]) / L * 0.05, (q[2] - p[2]) / L * 0.05]; rod(b.detail, 'rust_metal', [c[0] - d[0], c[1] - d[1], c[2] - d[2]], [c[0] + d[0], c[1] + d[1], c[2] + d[2]], r * 1.55, { seg: 8 }); } };

function drain(b: LevelBuilder, put: Put) {
  pipe(b, [10.74, 2.12, 1.3], [10.74, 2.12, 22.2], 0.1, 'rust_metal'); cable(b, 12.36, 1.4, 12.36, 20.2, 2.2, 3); pipe(b, [-14.2, 2.16, 1.06], [10.4, 2.16, 1.06], 0.11, 'rust_metal'); cable(b, -14, -0.56, 8.4, -0.56, 2.25, 3);
  put(0, [['folder', 13.2, 0, 16.75, 12], ['jerry_can', -3.35, 0.0, 1.5, 30], ['rubble', -8.2, 0, 0.9, 40, { r: 0.55, seed: 3 }], ['rubble', 12.0, 0, 12.6, 10, { r: 0.4, seed: 8 }], ['boots', 13.25, 0, 6.85, 40], ['warning_sign', 14.0, 1.4, 20.41, 0, { kind: 'voltage' }], ['dam_inlet', 10.98, 2.6, -1.9, -90], ['work_lamp', 12.05, 0, 21.9, 200, { on: false, low: true }]]);
  for (let i = 0; i < 9; i++) { const y = 0.5 + i * 1.2; b.detail.box('rust_metal', [0.05, 0.04, 0.4], [8.64, y, -1.2]); } // rungs torn from the wall, too few to climb
}
function cells(b: LevelBuilder, put: Put) {
  for (let i = 0; i < 3; i++) { const x = -22.8 + i * 2.8; put(2, [['barrack_bed', x + 0.5, 0, 4.95, 0, { unmade: true }], ['mop_bucket', x + 2.3, 0, 4.1, 30], ['newspaper', x + 1.6, 0.005, 5.6, 50 + i * 60]]); if (i !== 1) put(2, [['mug', x + 1.2, 0, 4.3, 0]]); b.detail.box('rust_metal', [0.5, 0.3, 0.04], [x + 1.3, 4.2, 3.82]); }
  put(2, [['desk', -16.4, 0, 11.5, 180, { single: true }], ['office_chair', -15.7, 0, 10.8, 30], ['telephone', -16.7, 0.75, 11.55, 160], ['ashtray', -16.1, 0.75, 11.35, 0], ['lockers', -14.8, 0, 11.6, 180, { n: 2 }], ['stove', -13.4, 0, 11.5, 180], ['gun_rack', -17.1, 0, 10.0, 90, { n: 2 }], ['notice_board', -15.4, 1.3, 9.22, 0], ['playing_cards', -15.82, 0.742, 11.38, 0], ['bottle', -17.0, 0.75, 11.6, 0], ['stool', -19.4, 0, 8.75, 0], ['fire_hose', -18.0, 1.1, 8.99, 180], ['radio_transistor', -16.9, 0.75, 11.75, 170], ['boots', -13.2, 0, 9.6, 80]]);
  pipe(b, [-22.7, 4.42, 7.2], [-12.7, 4.42, 7.2], 0.07); cable(b, -22.7, 8.96, -12.7, 8.96, 4.4, 2);
}
function stairs(b: LevelBuilder, put: Put) {
  put(2, [['barrel', -9.6, 0, 8.0, 0], ['cable_reel', -9.55, 0, 2.1, 90]]); put(4, [['chair_wood', -8.95, 0, 1.95, 60], ['ashtray', -8.9, 0.0, 2.35, 0], ['fire_extinguisher', -7.21, 1.0, 3.9, -90], ['breaker_panel', -9.0, 0, 1.6, 0]].filter((q) => q[0] !== 'chair_wood') as P[]); put(6, [['crate', -9.7, 0, 7.95, 5, { kind: 'mil' }]]); put(8, [['fire_hose', -7.21, 1.1, 3.8, -90], ['stool', -8.95, 0, 1.95, 0], ['notice_board', -8.1, 1.3, 1.61, 0]]); put(12, [['life_ring', -9.22, 1.2, 2.3, -90]]);
  pipe(b, [-12.28, 2.1, 8.28], [-12.28, 14.6, 8.28], 0.08); pipe(b, [-12.08, 2.1, 8.28], [-12.08, 14.6, 8.28], 0.05, 'rust_metal');
}
function hall(b: LevelBuilder, put: Put) {
  put(1.2, [['dam_turbine', 0.6, 0, 12.0, 0], ['pipe_valve', 4.58, 0, 9.8, -90], ['oil_drum', 3.9, 0, 10.0, 0, { color: 1 }], ['toolbox', 3.6, 0, 14.9, 20], ['fan_large', 0.8, 0.9, 15.38, 180]]);
  put(4, [['dam_rotor', 3.2, 0, 7.6, 0], ['switchgear', -4.6, 0, 5.4, 0, { n: 4 }], ['switchgear', -0.9, 0, 5.4, 0, { n: 3 }], ['workbench_set', 6.6, 0, 19.04, 180], ['tool_board', 4.6, 1.2, 19.38, 180], ['crate', -0.6, 0, 19.0, 0, { kind: 'wood' }], ['crate', 8.7, 0, 9.4, 90, { kind: 'wood' }], ['crate', 8.7, 0.62, 9.45, 84, { kind: 'mil' }], ['oil_drum', 8.9, 0, 14.4, 0], ['oil_drum', 8.6, 0, 15.0, 0, { color: 1 }], ['crate', -7.4, 0, 12.4, 90, { kind: 'mil' }], ['tool_chest', 3.4, 0, 19.16, 180], ['welding_set', 8.8, 0, 12.6, -90], ['fire_extinguisher', 9.38, 1.0, 16.2, -90], ['lockers', 9.1, 0, 6.6, -90, { n: 3 }], ['first_aid_kit', 9.38, 1.4, 8.0, -90], ['wall_clock', 9.38, 2.6, 11.4, -90, { r: 0.3 }], ['mess_table_set', -6.4, 0, 9.4, 90], ['generator', -7.2, 0, 14.9, 90], ['oil_drum', 5.4, 0, 9.4, 0], ['jerry_can', 5.5, 0, 10.0, 20], ['jerry_can', 5.35, 0, 10.65, 40], ['warning_sign', -2.4, 1.6, 5.02, 0, { kind: 'voltage' }], ['mop_bucket', 9.0, 0, 17.0, 0]]);
  // crane over the hall on two rails; pipes on the walls
  b.prop('gantry_crane', 0.6, 11.95, 16.6, 0, { span: 14.4, trolley: 1.5 }); for (const x of [-6.7, 7.9]) b.detail.box('painted_metal_green', [0.24, 0.3, 14.2], [x + 0.0, 11.8, 12.2], { tess: 1.6 }); for (const x of [-7.6, 9.0]) for (const z of [6.2, 10, 14, 18]) b.detail.box('painted_metal_green', [x < 0 ? 1.44 : 1.64, 0.14, 0.2], [x < 0 ? -7.28 : 8.58, 11.58, z]);
  pipe(b, [-7.86, 5.0, 5.4], [-7.86, 5.0, 19.0], 0.16, 'painted_metal_green'); pipe(b, [9.26, 6.8, 5.4], [9.26, 6.8, 16.6], 0.12, 'painted_metal_grey'); pipe(b, [-3, 11.0, 5.2], [-3, 11.0, 19.2], 0.14, 'painted_metal_grey'); cable(b, -7.9, 19.32, 9.2, 19.32, 7.4, 4);
  put(8, [['life_ring', -7.98, 1.0, 15.0, 90], ['stool', 9.0, 0, 12.6, 0], ['fire_extinguisher', 3.0, 1.0, 5.02, 0], ['crate', -7.6, 0, 18.9, 0, { kind: 'wood' }], ['clipboard', -3.0, 1.3, 5.02, 0, { wall: true }]]);
  // lower valve room, passages
  put(4, [['dam_inlet', 6.9, 1.7, 1.61, 0], ['pipe_valve', 4.25, 0, 3.9, 90], ['toolbox', 4.6, 0, 4.2, 70], ['oil_drum', 7.7, 0, 1.95, 0], ['notice_board', 5.0, 1.4, 4.59, 180], ['lockers', 12.9, 0, 16.98, 0, { n: 1 }], ['crate', 11.35, 0, 17.12, 0, { kind: 'mil' }], ['fire_extinguisher', 13.4, 1.0, 18.38, 180], ['helmet', 11.35, 0.42, 17.12, 30]]);
  pipe(b, [4.3, 6.2, 1.75], [7.9, 6.2, 1.75], 0.18); pipe(b, [5.4, 4.6, 1.75], [5.4, 6.2, 1.75], 0.12); cable(b, 9.8, 18.36, 14.6, 18.36, 6.3, 3);
}
function upper(b: LevelBuilder, put: Put) {
  put(8, [['control_desk', -0.75, 0, 4.0, 180], ['control_desk', -2.75, 0, 4.0, 180], ['office_chair', -2.6, 0, 3.05, 170], ['breaker_panel', -6.78, 0, 2.6, 90], ['filing_cabinet', 0.3, 0, 3.0, -90, { n: 2 }], ['telephone', -5.6, 0.75, 1.95, 10], ['desk', -5.9, 0, 1.98, 0, { single: true }], ['radio_set', -6.3, 0.75, 2.0, 20, { whip: false }], ['wall_clock', -4.9, 2.1, 4.59, 180], ['coffee_maker', 0.35, 0.02, 2.3, -90], ['waste_bin', 0.3, 0, 4.2, 0], ['coat_stand', -6.4, 0, 3.4, 0], ['cork_board', -6.79, 1.2, 4.1, 90, { w: 0.8 }], ['ashtray', -2.2, 0.98, 4.1, 0], ['mug', -3.4, 0.98, 4.1, 0], ['paper_pile', -5.3, 0.75, 1.9, 5]]);
  put(8, [['pipe_valve', 6.38, 0, 2.2, -90], ['oil_drum', 6.18, 0, 4.3, 0, { color: 1 }], ['toolbox', 3.2, 0, 1.85, 10], ['dam_inlet', 3.4, 1.8, 1.61, 0], ['warning_sign', 5.6, 1.6, 1.61, 0, { kind: 'voltage' }]]); pipe(b, [2.2, 10.3, 1.75], [6.3, 10.3, 1.75], 0.18); pipe(b, [2.15, 8.9, 2.9], [2.15, 10.3, 2.9], 0.12);
  pipe(b, [-12.3, 10.1, 1.02], [10.8, 10.1, 1.02], 0.13, 'rust_metal'); pipe(b, [-12.3, 9.8, 1.08], [10.8, 9.8, 1.08], 0.07); cable(b, -12.3, -0.55, 10.8, -0.55, 10.2, 4);
  put(8, [['dam_dials', 1.6, 1.2, -0.595, 0], ['dam_handpump', 2.6, 0, -0.38, 0], ['mop_bucket', 7.6, 0, -0.3, 20], ['dam_junction', -3.6, 1.6, -0.595, 0], ['dam_junction', 4.9, 1.6, -0.595, 0], ['dam_junction', -8.2, 1.6, -0.595, 0], ['warning_sign', -10.0, 1.5, 1.19, 180, { kind: 'voltage' }], ['boots', -11.6, 0, -0.35, 70]]); b.detail.quad('m8_puddle#blend#two', [6.6, 8.012, 0.5], [8.6, 8.012, 0.6], [8.5, 8.012, -0.55], [6.7, 8.012, -0.5], { tess: 9, uv: WHOLE[0] });
  put(8, [['crate', -5.2, 0, -0.25, 0, { kind: 'wood' }], ['barrel', 1.2, 0, -0.25, 0], ['bucket', 7.4, 0, 0.85, 0], ['cable_reel', 10.4, 0, 0.75, 90, { r: 0.4 }], ['fire_hose', -7.2, 1.1, -0.59, 0], ['stool', -11.9, 0, 0.8, 0]].filter((q) => q[0] !== 'bucket') as P[]);
}
function crest(b: LevelBuilder, put: Put) {
  put(12, [['crate', 4.4, 0, 2.2, 0, { kind: 'wood' }], ['crate', -4.4, 0, -2.3, 90, { kind: 'wood' }], ['crate', -5.4, 0, -2.3, 85, { kind: 'mil' }], ['oil_drum', 0.4, 0, -2.3, 10], ['oil_drum', 1.1, 0, -2.4, 0, { color: 2 }], ['sandbag_wall', 2.2, 0, 1.2, 90, { l: 1.6 }], ['oil_drum', -8.2, 0, 2.2, 0, { open: true, glow: true }], ['jeep', -10.6, 0, -4.9 + 3.0, 96, { top: true, lights: true }], ['bench_outdoor', -5.6, 0, 2.55, 180], ['crate', 6.9, 0, 2.4, 0, { kind: 'wood' }], ['warning_sign', 7.98, 1.6, -1.0, -90, { kind: 'voltage' }]]);
  put(12, [['desk', 10.2, 0, 2.55, 180, { single: true }], ['office_chair', 10.2, 0, 1.7, 160], ['telephone', 9.8, 0.75, 2.6, 180], ['gun_rack', 12.6, 0, 2.98, 180, { n: 3 }], ['breaker_panel', 14.58, 0, 0.9, -90], ['tool_board', 8.21, 1.3, -0.8, 90], ['oil_drum', 8.6, 0, -2.5, 0], ['stove', 13.9, 0, 2.5, -90], ['life_ring', 8.22, 1.2, -1.9, 90], ['torch', 10.6, 0.75, 2.5, 40], ['clipboard', 10.35, 0.75, 2.6, 10]]);
  put(12, [['fuel_tank', 12.6, 0, 7.6, 0], ['transformer', -2.6, 0, 21.0, 180], ['transformer', 3.4, 0, 21.0, 180], ['antenna_mast', 12.4, 0, 16.6, 0, { guy: 1.8, h: 9 }], ['barrel', 14.0, 0, 9.6, 0]]);
  for (let i = 0; i < 12; i++) { const x = -11 + hash(i * 5.1) * 17, z = -2.4 + hash(i * 9.7) * 4.6; b.detail.quad('m8_puddle#blend#two', [x - 0.7, 12.012, z + 0.4], [x + 0.6, 12.012, z + 0.5], [x + 0.75, 12.012, z - 0.35], [x - 0.5, 12.012, z - 0.45], { tess: 9, uv: WHOLE[(i + 1) % 4] }); }
}
function villa(b: LevelBuilder, put: Put) {
  put(12, [['dining_table_set', -17.2, 0, -6.6, 90], ['persian_rug', -17.3, 0.006, -6.7, 90, { w: 4, d: 2.6 }], ['console_table', -19.8, 0, -8.6, 90, { dressed: false }], ['gramophone', -19.55, 0.87, -8.4, 90], ['dam_rattan', -18.4, 0, -9.0, -130], ['side_table_lamp', -19.3, 0, -9.7, 0, { lamp: false }], ['drinks_trolley', -15.5, 0, -10.05, 0], ['trophy_head', -17.4, 1.6, -10.39, 0], ['painting', -19.98, 1.3, -5.6, 90, { i: 1, w: 1.1, h: 1.3 }], ['potted_plant', -15.2, 0, -4.3, 0, { kind: 'fern' }], ['potted_plant', -19.5, 0, -4.3, 0, { kind: 'rubber' }], ['curtain', -14.82, 0.02, -8.6, -90, { w: 1.7, h: 2.7, mat: 'curtain_net', open: 0.6, pelmet: false }], ['curtain', -14.82, 0.02, -5.4, -90, { w: 1.7, h: 2.7, mat: 'curtain_net', open: 0.6, pelmet: false }], ['mirror_ornate', -16.2, 1.1, -3.92, 180], ['newspaper', -18.1, 0.46, -9.1, 20]]);
  put(12, [['exec_desk', -23.4, 0, -9.35, 0], ['exec_chair', -23.4, 0, -8.55, 180], ['bookshelf', -25.6, 0, -7.75, 90], ['bookshelf', -25.6, 0, -4.94, 90, { seed: 3 }], ['fireplace_marble', -25.78, 0, -6.35, 90], ['floor_safe', -20.6, 0, -9.9, 0], ['globe', -20.55, 0, -4.75, 0], ['persian_rug', -23.2, 0.006, -7.2, 0, { i: 1 }], ['painting', -20.22, 1.4, -8.6, -90, { i: 4 }], ['telephone', -24.0, 0.78, -9.4, 0], ['decanter_tray', -24.2, 0.78, -9.1, 20], ['flag_stand', -25.4, 0, -9.9, 30], ['weapon_display', -25.78, 1.4, -9.1, 90, { kind: 'rifles' }], ['armchair', -21.4, 0, -6.0 + 0.3, 200]]);
  put(12, [['four_poster_bed', -24.4, 0, -1.4, 90], ['wardrobe', -23.0, 0, 1.25, 180]]); b.skip(); put(12, [['side_table_lamp', -25.35, 0, 0.7, 0, { lamp: false }], ['mirror', -20.22, 1.3, 0.4, -90], ['persian_rug', -22.0, 0.006, -1.2, 90], ['boots', -22.6, 0, -2.9, 30], ['painting', -21.45, 1.4, -4.18, 0, { i: 2 }]]);
  put(12, [['grandfather_clock', -19.8, 0, 0.6, 90], ['umbrella_stand', -15.1, 0, 0.0, 0], ['bench_outdoor', -17.0, 0, 1.2, 180], ['coat_stand', -15.2, 0, 1.2, 0], ['bust', -19.6, 0, -3.1, 60], ['painting', -15.85, 1.4, -3.58, 0, { i: 5, w: 1.4 }], ['potted_plant', -19.5, 0, 1.2, 0, { kind: 'yucca' }]]);
  // veranda: two chairs, his glass, lamp and rail
  put(12, [['dam_rattan', -14.05, 0, -9.0, -60], ['dam_rattan', -13.25, 0, -9.95, 40], ['stool', -13.0, 0, -9.3, 0, { h: 0.5 }], ['bottle', -13.05, 0.5, -9.35, 0], ['tumbler', -12.95, 0.5, -9.2, 0], ['ashtray', -12.52, 1.02, -5.3, 0], ['potted_plant', -12.98, 0, -3.86, 0, { kind: 'fern' }], ['potted_plant', -14.3, 0, -7.0, 0, { kind: 'yucca' }]]);
  for (const z of [-9.55, -7.65, -6.35, -4.45]) b.prop('wooden_shutter', -14.57, 12.1, z, 90, { h: 2.4, w: 0.62, open: 0 });
  for (let x = -25.2; x < -15; x += 1.6) for (const z of [-10.62, 1.82]) for (const [y0, y1] of z < 0 && Math.abs(x + 23.6) < 0.1 ? [[12, 12.84], [14.46, 15.4]] /* over and under the study's window */ : [[12, 15.4]]) b.detail.box('plaster_cracked_b', [0.3, y1 - y0, 0.12], [x, (y0 + y1) / 2, z]);
}
function church(b: LevelBuilder, put: Put) {
  put(5, [['dam_altar', -5.5, 0, -24.6, 0]]); for (let i = 0; i < 4; i++) for (const x of [-7.4, -3.7]) if (!((i === 1 || i === 2) && x > -5)) /* the wall came down on two of them */ b.prop('dam_pew', x, 5, -18.4 - i * 1.25, 180 + (i * 37 % 13) - 6);
  b.detail.box('castle_beam', [0.2, 0.22, 2.1], [-5.5, 14.2, -14.85]); for (const z of [-15.02, -14.58]) b.detail.box('rust_metal', [0.03, 0.4, 0.05], [-5.5, 14.12, z]); put(5, [['dam_bell', -5.5, 8.3, -14.8, 0], ['rubble', -2.7, 0, -20.6, 0, { r: 0.8 }], ['rubble', -8.0, 0, -24.8, 0, { r: 0.7, seed: 4 }], ['stone_wall', 1.4, 0, -14.8, 12, { snow: false, broken: true }], ['stone_wall', 3.2, 0, -19.6, 80, { snow: false, broken: true }], ['stone_wall', -1.6, 0, -11.4, 0, { snow: false, broken: true }], ['stone_wall', 7.4, 0, -10.5, 60, { snow: false, broken: true }], ['stone_well', 5.4, 0, -16, 20, { snow: false }], ['dead_tree', 9, 0, -13, 0, { h: 6.5, snow: false }], ['dead_tree', -11.2, 0, -18.5, 80, { h: 6, snow: false }], ['dead_tree', 13, 0, -24, 40, { h: 6.2, snow: false }]]);
  for (let i = 0; i < 9; i++) b.prop('rock', -11 + hash(i * 3.3) * 30, 4.9, -9.5 - hash(i * 8.1) * 24, i * 50, { s: 0.5 + hash(i) * 1.1, snow: false, seed: i, mat: 'rock_b' });
  for (const [x, z] of [[-8.6, -20.8], [-2.4, -23]]) b.detail.box('castle_stone_d', [0.25, 5.4, 0.4], [x, 7.7, z]);
}
function river(b: LevelBuilder, put: Put) {
  put(0.2, [['pipe_valve', 17.78, 0, 26.2, -90], ['oil_drum', 17.55, 0, 25.15, 0], ['toolbox', 17.5, 0, 25.72, 80], ['lantern', 17.55, 0.88, 25.15, 0, { on: false }], ['notice_board', 16.9, 1.3, 26.99, 180], ['boots', 15.5, 0, 26.7, 30], ['stool', 16.9, 0, 26.6, 0]]);
  put(4, [['crate', 22.5, 0, 17.1, 0, { kind: 'mil' }]]);
  for (let i = 0; i < 8; i++) { const s = hash(i * 4.4); b.prop('rock', i % 2 ? 23.1 - s * 0.4 : 15.3 + s * 0.5, -1.0, 27.6 + hash(i * 2.2) * 2.2, i * 70, { s: 0.6 + s * 0.8, snow: false, seed: i + 30, mat: 'rock' }); }
  put(8, [['bollard', 22.3, 0, 0.4, 0], ['mooring_rope', 21.6, 0, 1.2, 0], ['crate', 22.2, 0, 3.1, 10, { kind: 'wood' }], ['life_ring', 14.92, 1.2, 1.4, 90]]);
}
function jungle(b: LevelBuilder) {
  const P: [number, number, number, number][] = [[24.4, 15, -8, 8], [24.6, 15, 4, 7], [24.2, 15, 12, 9], [24.8, 15, 21, 7], [24.3, 15, 27, 8], [24.5, 15, -20, 9], [24.2, 15, -29, 7], [-28, 12, 1, 7], [-28.4, 12, -8, 8], [-20, 12, 5.6, 8], [-27, 12, 8, 9], [-16.5, 12, 7, 7], [-23, 12, 11, 9], [-15, 12, 14, 8], [-27, 12, 18, 9], [-19, 12, 20, 8]];
  P.forEach(([x, y, z, h], i) => b.prop('dam_palm', x, y, z, i * 70, { h, seed: i + 1 }));
  for (let i = 0; i < 40; i++) { const s = hash(i * 3.7), t = hash(i * 11.3), east = i % 3 !== 0; if (east) b.prop('dam_broadleaf', 23.5 + s * 1.6, 14.9, -34 + t * 63, i * 40, { s: 0.9 + s * 0.9, seed: i, solid: false }); else b.prop('dam_broadleaf', -29 + s * 15.6, 12, 4.8 + t * 16, i * 40, { s: 0.9 + s, seed: i, solid: s > 0.5 }); }
  for (const [x, z] of [[-13.2, 2.9], [-13.4, 3.2], [-27.4, 2.6], [-27.3, -11.8], [-21, 3.0], [-15.6, -11.5], [-18.6, -11.6]]) b.prop('dam_broadleaf', x, 12, z, x * 40, { s: 1.0, seed: x * 3 | 0 });
  // far bank and far shore: dark walls of trees beyond everything
  const wall = (x0: number, z0: number, x1: number, z1: number, y: number, h: number) => { const L = Math.hypot(x1 - x0, z1 - z0); b.detail.quad('m8_jungle#two', [x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0], { uv: [[0, 0], [L / 24, 0], [L / 24, 1], [0, 1]], tess: 12 }); };
  wall(-110, -96, 30, -110, 10, 15); wall(30, -110, 90, -60, 10, 17); wall(40, -80, 38, 60, 9, 15); wall(-90, 40, -70, -100, 10, 17); wall(60, 80, -60, 90, -2, 18); wall(-42, 40, -40, -40, 11, 12);
  b.detail.quad('jungle_ground', [26, 15, 60], [60, 21, 60], [60, 21, -120], [26, 15, -120], { tess: 12 }); b.detail.quad('jungle_ground', [-60, 14, 60], [-30, 12, 60], [-30, 12, -60], [-60, 14, -60], { tess: 12 });
}
