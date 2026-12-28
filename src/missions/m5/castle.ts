/** Schloss Eisenruh: geometry, light and set dressing. Pure and deterministic; the plan is drawn at the top of m5_castle.ts. */
import type { LevelBuilder } from '../../world/builder';
import type { V3, V2, Mat } from '../../core/mesh';
import { near } from './world';
import { exY, chain, sag, Rng } from '../../props/kit';
import { props } from '../../props';
import { arch, corbel, banked, outcrop, ST, RUBBLE, vault, shaft, pillar, barrel, stairTower, flue, scaffoldLadder, damper, crenel, gable, spire, turret, lancet, buttress, ground, heap, nz2 } from './kit';

export const Y0 = 3.5, Y1 = 8, Y2 = 12.5, Y3 = 17;
/** The kitchen chimney, and the chain beside it that shuts the hearth's smoke out of it. */
export const KITCHEN: V2 = [13.06, -10.55], DAMPER: V3 = [14.05, Y0 + 1.45, -9.94];
export const SEAT: V3 = [12.55, Y1 + 0.18, -5.6], CHAND: V3 = [13.1, 13.0, -5.6];
/** Dressed stone for ribs, limewash for the webs between them. */
const RIB: Mat = 'marble_wall_c', LIME: Mat = 'plaster_cracked_c';
const sm = (a: number, c: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (c - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, c: number, t: number) => a + (c - a) * t;
/** The eight wine racks: x, and 1 for the north wall. The drain comes in between the first two. */
export const BINS: [number, number][] = [[0.82, 0], [3.6, 0], [5.25, 0], [6.9, 0], [8.55, 0], [4.6, 1], [6.35, 1], [8.1, 1]];
/** Swept path from the boathouse along the shore and up to the postern. [x, y, z] */
export const PATH: V3[] = [[-6.5, 0.25, 15.6], [0, 0.55, 14.2], [7, 0.8, 13.2], [14, 1.1, 12.4], [21, 1.6, 10.8], [27, 2.4, 8.2], [31, 3.2, 4.6], [32.4, 3.5, 1.6], [32.4, 3.5, -0.2]];
function nearPath(x: number, z: number): [number, number] { let bd = 1e9, by = 0; for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], c = PATH[i], dx = c[0] - a[0], dz = c[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t); if (d < bd) { bd = d; by = a[1] + (c[1] - a[1]) * t; } } return [bd, by]; }
export function land(x: number, z: number): number {
  const zs = 16.6 + nz2(x * 0.13, 0, 3) * 1.6 + sm(30, 50, x) * 5 + sm(-4, -14, x) * 3, t = sm(zs, 1.2, z), top = mix(1.5, 3.5, sm(7, 13, x));
  let h = t * top + (t > 0.02 ? nz2(x * 0.35, z * 0.35, 1) * 0.28 * t : 0) + nz2(x * 0.9, z * 0.9, 2) * 0.07 * t;
  h += sm(-1, -14, x) * sm(12, -14, z) * 8.5 + sm(39, 50, x) * sm(16, -12, z) * 8; if (z < 0) h = Math.max(h, sm(0, -8, z) * (sm(-3, -9, x) + sm(39, 45, x)) * 5);
  const [d, py] = nearPath(x, z); h = mix(py - 0.1, h, sm(1.75, 4.2, d)); // the path is cut into the slope
  const fl = Math.max(Math.abs(x + 9.5) - 4.4, Math.abs(z - 15.5) - 4.4); h = mix(0.12, h, sm(0, 2.2, fl));
  const sc = Math.max(Math.abs(x - 38.6) - 2, Math.abs(z + 4) - 5.4); h = mix(3.4, h, sm(0, 2.5, sc)); return Math.max(0, h);
}

export function build(b: LevelBuilder) {
  b.exposure = 2.0; b.ambient = [0.003, 0.004, 0.006]; b.sky = [0.017, 0.022, 0.034]; b.density = 3.4;
  b.mats(ST);
  shell(b); under(b); hallFloor(b); royalFloor(b); outside(b); roofs(b); lights(b); marks(b);
}

// ---------------------------------------------------------------- masses
function shell(b: LevelBuilder) {
  b.air(-16, 0, -38, 52, 46, 58, { wall: 'sky', ceil: 'sky', floor: 'ice' }, { sky: true, space: 'outdoor', density: 1.1 });
  const hewn = better(b, 'walls') ? 'rock_b#ashlar' : ''; // the realistic picture lays its outer walls stone by stone (hd/winter.ts)
  const X: { wall: Mat; floor: Mat; ceil: Mat } = { wall: hewn || 'snow_stone', floor: 'snow', ceil: 'snow_stone' }, o = { density: 1.7 };
  b.solid(-4, 0, -38, 40, Y1 - 0.12, -16, { wall: 'snow_rock', floor: 'snow' }, o); // the rock it stands on
  b.solid(-2.4, 0, -16.6, 38.2, Y1 - 0.12, 0, X, o);
  const W = (wall: Mat) => ({ ...X, wall: hewn || wall });
  b.solid(-2.4, 0, -16.2, 9.2, 19.6, 0, W('castle_stone_c'), o); // west block
  b.solid(9.2, 0, -16.6, 28.4, Y3, 0, W('castle_stone'), o); b.solid(9.2, 0, -11.2, 28.4, 19.2, 0, W('castle_stone'), o); // library under its terrace, hall in front
  b.solid(28.4, 0, -9.4, 37.6, Y3, 0, W('castle_stone_c'), o); // east block, cable terrace on top
  b.solid(28.4, 0, -16.2, 37.6, 27, -9.4, W('castle_stone_b'), o); // keep
  b.solid(-2.4, 0, -16.2, 5.2, 24.5, -9.4, W('castle_stone_b'), o); // west stair tower
  b.solid(-1.4, 0, -33.4, 9.2, 18, -16.2, W('castle_stone'), o); // chapel
  b.solid(9.2, 0, -36.2, 38.4, 13, -33, X, o); b.solid(36.8, 0, -36.2, 38.4, 13, -16.2, X, o); // curtain walls
}

// ---------------------------------------------------------------- L0: cellar, kitchen, boot room, crypt
function under(b: LevelBuilder) {
  const y = Y0;
  // wine cellar
  b.air(0, y, -9, 10.8, 7.1, -1.2, { wall: 'castle_stone_b', floor: 'castle_floor_b', ceil: 'castle_stone_b' }, { space: 'stonehall', name: 'cellar' });
  barrel(b, 0, 10.8, -9, -1.2, 5.0, 7.0, 'brick_b', 4);
  b.air(9.2, y, -11.3, 10.6, 5.9, -8.9, { ...RUBBLE }, { space: 'corridor' });
  // servants' passage
  b.air(9.2, y, -13.2, 28.9, 6.2, -11.2, { ...RUBBLE }, { space: 'corridor', name: 'servants' });
  for (let x = 11.5; x < 28; x += 3.3) { b.detail.tube('castle_stone', [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const u = i / 4 - 1; return [x, y + 1.9 + 0.75 * Math.sqrt(1 - u * u), -12.2 + u * 0.98] as V3; }), 0.14, { seg: 5 }); for (const s of [-1, 1]) corbel(b, 'castle_stone', x, y + 1.92, -12.2 + s * 1.0, 0.17); }
  // larder
  b.air(14, y, -17, 20, 6.2, -13.6, { wall: 'castle_stone_b', floor: 'castle_floor_b', ceil: 'castle_wood' }, { space: 'smallroom', name: 'larder' });
  b.door('larder', 17, y, -13.4, 'x', { mat: 'castle_door', wall: 0.4, frame: 'castle_beam', floor: 'castle_floor_b' });
  // kitchen
  b.air(12, y, -10, 27.2, 7.6, -1.2, { wall: LIME, floor: 'castle_floor', ceil: LIME }, { space: 'stonehall', name: 'kitchen' });
  vault(b, 12, 27.2, -10, -1.2, 5.2, 7.5, { nx: 4, nz: 2, mat: LIME, rib: 'castle_stone', r: 0.1, c: 0.1, n: 8 , rests: (x, z) => Math.abs(x - 23.4) < 0.1 && z < -9 /* the door is there */ }); for (const x of [15.8, 19.6, 23.4]) pillar(b, x, y, -5.6, 5.3, 0.24);
  // Three ribs came down in the middle of the kitchen's doorway and ended in the air. Their lowest pieces stay for the baked light only; what one sees rests on a corbel cut from the lintel, 2.2 m above the floor
  { const X = 23.4, Z = -10, T = y + 2.42, h = (t: number) => 5.2 + 2.3 * arch(t * 2 - 1, 0.1) - 0.03, t = 1 / 14, o = b.outer; b.clear('castle_stone', [X - 0.45, 4.9, Z - 0.16], [X + 0.45, h(t) - 0.06, Z + 0.5]);
    for (const [dx, r] of [[-3.8, 0.1], [0, 0.135], [3.8, 0.1]]) o.tube('castle_stone', [[X, T - 0.03, Z + 0.03], [X + dx * t, h(t), Z + 4.4 * t], [X + dx * t * 1.15, h(t * 1.15), Z + 4.4 * t * 1.15]], r * 1.01, { seg: 5 });
    b.clear(LIME, [X - 0.44, 5.0, Z - 0.02], [X + 0.44, h(1 / 8) - 0.05, Z + 0.5]); { const w = 3.8 / 8, v = 4.4 / 8, H = h(1 / 8) + 0.03; for (const q of [-1, 1]) { const P: V3[] = [[X, T - 0.05, Z + 0.004], [X + q * w, H, Z + 0.004], [X + q * w, H, Z + v], [X, H, Z + v]]; o.quad(LIME, ...((q < 0 ? [P[1], P[0], P[3], P[2]] : P) as [V3, V3, V3, V3])); } } // the web between them likewise
    o.box('castle_stone', [1.86, 0.27, 0.26], [X, y + 2.285, Z - 0.02], { bevel: 0.015 }); o.box('castle_stone', [1.94, 0.05, 0.32], [X, y + 2.445 - 0.02, Z - 0.02], { bevel: 0.012 }); for (const s of [-1, 1]) o.box('castle_stone', [0.3, 0.22, 0.2], [X + s * 0.79, y + 2.04, Z - 0.02], { bevel: 0.02 });
    o.lathe('castle_stone', [[0.001, -0.25], [0.07, -0.245], [0.09, -0.22], [0.15, -0.14], [0.21, -0.08], [0.235, -0.065], [0.235, -0.015], [0.21, 0], [0.001, 0]], [X, T + 0.01, Z + 0.02], { seg: 14 }); }
  b.door('kitchen', 23.4, y, -10.6, 'x', { mat: 'castle_door', wall: 1.2, w: 1.1, frame: 'castle_beam', floor: 'castle_floor', shut: false, open: true });
  b.door('cellar', 11.4, y, -3, 'z', { mat: 'castle_door', wall: 1.2, frame: 'castle_beam', floor: 'castle_floor_b' });
  // boot room, postern, east lobby
  b.air(28.8, y, -9, 36, 7.0, -1.2, { wall: 'castle_stone_c', floor: 'castle_floor_b', ceil: 'castle_wood' }, { space: 'smallroom', name: 'boot room' });
  b.door('postern', 32.4, y, -0.6, 'x', { mat: 'castle_door', wall: 1.2, w: 1.1, locked: true, key: 'postern', frame: 'castle_beam', floor: 'castle_floor_b', guardsUse: true });
  b.air(28.8, y, -15.4, 31.2, 6.9, -9.4, { ...RUBBLE }, { space: 'corridor', name: 'east lobby' });
  b.door('boots', 30, y, -9.2, 'x', { mat: 'castle_door', wall: 0.4, frame: 'castle_beam', floor: 'castle_floor_b' });
  stairTower(b, 31.6, -14.6, Y0, 3, 20.2, 'w');
  for (const yy of [Y0, Y1, Y2, Y3]) b.opening(31.4, yy, -10.85, 'z', 1.3, 2.3, 0.44, { wall: 'castle_stone', ceil: 'castle_stone', floor: 'castle_floor' });
  // west lobby (the King's stair) and crypt
  b.air(4.8, y, -15.4, 8, 6.9, -9.4, { ...ST }, { space: 'corridor', name: 'west lobby' });
  b.door('kingstair', 8.6, y, -12.2, 'z', { mat: 'castle_door', wall: 1.2, frame: 'castle_beam', floor: 'castle_floor' });
  stairTower(b, 0, -14.6, Y0, 2, 16.6, 'e');
  for (const yy of [Y0, Y1, Y2]) b.opening(4.6, yy, -10.85, 'z', 1.3, 2.3, 0.44, { wall: 'castle_stone', ceil: 'castle_stone', floor: 'castle_floor' });
  b.air(0, y, -31, 8, 7.4, -16.8, { wall: 'castle_stone_b', floor: 'castle_floor_b', ceil: 'castle_stone_b' }, { space: 'stonehall', name: 'crypt' });
  vault(b, 0, 8, -31, -16.8, 5.1, 7.3, { nx: 2, nz: 4, mat: 'brick_b', rib: RIB, r: 0.1, c: 0, n: 8 }); for (const z of [-20.35, -23.9, -27.45]) pillar(b, 4, y, z, 5.2, 0.24);
  b.door('crypt', 6.4, y, -16.1, 'x', { mat: 'door_steel_b', metal: true, wall: 1.4, w: 1.1, frame: 'hull_black', floor: 'castle_floor' });
  // ways for thin people: the drain, two chimneys, the bone crawl
  const du = { mat: 'castle_stone_b' as Mat };
  b.duct([[2.2, y, 0.4], [2.2, y, -1.6]], { ...du, name: 'drain' }); b.grate('drain', [2.2, y + 0.5, 0.03], [0, 0, 1]);
  flue(b, 'west', -1.05, -5.54, Y0, 16.2, Y2, [Y0, Y1, Y2].map((at) => ({ at, to: [1.0, 0] as V2 })), 'west flue');
  for (const [yy, id] of [[Y0, 'f_cellar'], [Y1, 'f_robe'], [Y2, 'f_bed']] as [number, string][]) { b.opening(-0.3, yy, -5.54, 'z', 0.96, 0.96, 0.62, { wall: 'brick_b', floor: 'castle_floor_b', ceil: 'brick_b' }, { space: 'vent' }); b.grate(id, [-0.03, yy + 0.5, -5.54], [1, 0, 0], undefined, undefined, /* the bed post stands on the usual side, and there is panelling */ id === 'f_bed', id === 'f_cellar' ? undefined : 0.13); }
  flue(b, 'kitchen', 13.06, -10.55, Y0, 18.2, Y2, [{ at: Y0, to: [0, 0.95] }, { at: Y1, to: [0, 0.95] }, { at: Y2, to: [0.85, -0.07] }, { at: Y2, to: [-0.85, -0.07] }], 'kitchen flue');
  b.opening(13.06, Y0, -10.05, 'x', 0.96, 0.96, 0.14, { wall: 'brick_b', floor: 'castle_floor_b', ceil: 'brick_b' }, { space: 'vent' }); b.grate('f_kitchen', [13.06, Y0 + 0.5, -9.97], [0, 0, 1]);
  b.opening(13.06, Y1, -10.05, 'x', 0.96, 0.96, 0.14, { wall: 'brick_b', floor: 'castle_floor_b', ceil: 'brick_b' }, { space: 'vent' }); b.grate('f_hall', [13.06, Y1 + 0.5, -9.97], [0, 0, 1], undefined, undefined, true);
  b.duct([[0.5, 4.5, -8.0], [-1.2, 4.5, -8.0], [-1.2, 4.5, -18.6], [0.5, 4.5, -18.6]], { ...du, name: 'bone crawl' }); b.grate('b_cellar', [0.03, 5.0, -8.0], [1, 0, 0]); b.grate('b_crypt', [0.03, 5.0, -18.6], [1, 0, 0]);
  // small windows
  for (const x of [15.2, 19.6, 24]) { b.opening(x, 5.5, -0.6, 'x', 0.5, 0.95, 1.24, { wall: 'castle_stone', floor: 'castle_stone', ceil: 'castle_stone' }); b.noshadow.quad('glass_dirty#blend#two', [x - 0.25, 5.5, -0.5], [x + 0.25, 5.5, -0.5], [x + 0.25, 6.45, -0.5], [x - 0.25, 6.45, -0.5]); b.noshadow.quad('candle_wax#glow', [x - 0.25, 5.5, -0.53], [x + 0.25, 5.5, -0.53], [x + 0.25, 6.45, -0.53], [x - 0.25, 6.45, -0.53], { tint: 0.62, tess: 9 }); b.clipBox([0.5, 0.95, 0.05], [x, 5.97, -0.5], 0, { surface: 'glass', sight: false }); for (const q of [-0.08, 0.09]) b.detail.box('hull_black', [0.03, 0.95, 0.03], [x + q, 5.97, -0.3], { tess: 9 }); }

  // ---- dressing: cellar
  const R = new Rng(51);
  BINS.forEach(([x, n], i) => b.prop('wine_rack', x, y, n ? -8.75 : -1.45, n ? 0 : 180, { fill: [0.35, 0.2, 0.45, 0.25, 0.3, 0.3, 0.4, 0.2][i], seed: i }));
  for (const [x, z, a] of [[3.6, -5.0, 90], [3.6, -5.95, 90], [5.1, -5.1, 82]]) b.prop('wine_barrel', x, y, z, a); b.prop('wine_barrel', 0.8, y, -3.0, 20); b.prop('wine_barrel', 9.9, y, -1.9, 70);
  table(b, 8.4, y, -5.2, 4); b.prop('candelabra', 8.95, y + 0.81, -5.25, 0); b.prop('bottle', 8.2, y + 0.81, -5.4); b.prop('bottle', 8.05, y + 0.81, -5.15); b.prop('wine_glass', 7.8, y + 0.81, -5.35); b.prop('visitor_book', 8.5, y + 0.81, -5.0, 12); b.prop('crate', 10.1, y, -7.9, 8); b.prop('crate', 10.05, y + 0.6, -7.85, -14); b.prop('mop_bucket', 9.6, y, -8.4, 30);
  // servants' passage
  b.prop('crate_stack', 11.6, y, -11.75, 4); b.prop('barrel', 27.9, y, -12.7, 0); b.prop('barrel', 27.3, y, -12.85, 40); b.prop('ceiling_pipes', 14, y + 2.45, -11.6, 0); b.prop('ceiling_pipes', 18, y + 2.45, -11.6, 0); b.prop('ceiling_pipes', 22, y + 2.45, -11.6, 0); b.prop('breaker_panel', 25.6, y + 1.0, -13.18, 0); b.prop('mop_bucket', 20.8, y, -12.8, 70); b.prop('fire_extinguisher', 22.0, y + 0.9, -11.22, 180);
  // larder: game hanging, shelves
  b.prop('steel_shelving', 14.5, y, -14.6, 90); b.prop('steel_shelving', 14.5, y, -15.8, 90); table(b, 18.6, y, -16.3, 0); b.prop('crate', 19.5, y, -14.2, 85); b.prop('barrel', 19.55, y, -15.2, 0);
  for (let i = 0; i < 6; i++) { const x = 15.6 + (i % 3) * 0.75, z = -14.7 - Math.floor(i / 3) * 1.1, l = R.range(0.55, 0.8); b.detail.box('hull_black', [0.02, 0.35, 0.02], [x, 6.05, z]); b.detail.sphere(i % 2 ? 'fur' : 'leather_brown', [0.14, l / 2, 0.11], [x, 5.85 - l / 2, z], { seg: 8, rings: 6 }); }
  b.detail.tube('hull_black', [[15.2, 6.1, -14.7], [17.6, 6.1, -14.7]], 0.02, { seg: 4 }); b.detail.tube('hull_black', [[15.2, 6.1, -15.8], [17.6, 6.1, -15.8]], 0.02, { seg: 4 });
  // kitchen
  const hearth = (x: number, z: number, yaw: number) => { b.prop('fireplace_stone', x, y, z, yaw); }; hearth(17.7, -10, 0); damper(b, DAMPER);
  b.prop('kitchen_range', 26.75, y, -7.4, -90); b.prop('kitchen_range', 26.75, y, -5.4, -90); b.prop('hanging_pans', 24.6, y + 4.1, -6.4, 90, { drop: 1.9 });
  b.prop('kitchen_table_set', 21.5, y, -3.4, 0); b.prop('kitchen_table_set', 24.6, y, -6.4, 90); table(b, 17.6, y, -5.0, 2); b.prop('log_pile', 14.9, y, -9.7, 0); b.prop('crate', 12.6, y, -7.5, 90); b.prop('barrel', 12.5, y, -8.6, 0); b.prop('steel_shelving', 12.35, y, -5.4, 90); b.prop('basin', 14.2, y, -1.25, 180); b.prop('kitchenette', 17.4, y, -1.25, 180); b.prop('steel_shelving', 26.8, y, -2.4, -90); b.prop('radio_transistor', 17.75, y + 0.905, -1.45, 170);
  b.prop('plate', 20.9, y + 0.822, -3.3); b.prop('plate', 21.3, y + 0.822, -3.6); b.prop('plate', 22.0, y + 0.822, -3.66); b.prop('bottle', 17.1, y + 0.81, -5.1); b.prop('mug', 17.9, y + 0.81, -4.8); b.prop('newspaper', 18.1, y + 0.81, -5.1, 20);
  // boot room: coats, skis, a guard's supper
  b.prop('gun_rack', 35.95, y + 0.4, -6.2, -90); b.prop('stove', 29.4, y, -6.0, 90); table(b, 34.0, y, -4.4, 90); b.prop('visitor_chair', 34.9, y, -4.3, -85); b.prop('plate', 34.0, y + 0.81, -4.1); b.prop('mug', 33.75, y + 0.81, -4.6); b.prop('playing_cards', 34.1, y + 0.81, -4.9, 30); b.prop('log_pile', 29.3, y, -4.4, 90); b.prop('lockers', 35.7, y, -8.1, -90); b.prop('telephone', 34.3, y + 0.81, -5.2, -60); b.prop('sledge', 29.14, y, -7.24, 3); b.prop('wall_clock', 32.4, y + 2.4, -8.98, 0);
  for (let i = 0; i < 4; i++) b.detail.box(i % 2 ? 'painted_metal_red' : 'castle_wood_b', [0.075, 1.9, 0.02], [30.6 + i * 0.16, y + 0.96, -1.32], { rot: [0.1, 0, R.range(-0.04, 0.04)] });
  b.prop('chapel_pew', 31.8, y, -8.6, 0); b.prop('ski_rack', 33.9, y, -8.6, 0); for (const [x, z, a] of [[32.53, -8.32, 10], [32.82, -8.02, -5], [32.2, -8.25, 14], [29.5, -7.0, 80], [34.9, -1.7, 190]]) b.prop('boots', x, y, z, a); b.prop('notice_board', 28.84, y + 1.3, -7.6, 90); b.prop('kitbag', 35.6, y, -2.0, 20); b.prop('crate', 35.4, y, -1.7 - 5.2, 80); b.prop('lantern', 35.4, y + 0.6, -6.9); b.hull(() => b.prop('helmet', 33.4, y + 0.82, -4.9, 60)); /* hung in the air beside the table: only the baked light still has it there, nudge.json moves the finished one */ if (!b.outer.fine) b.outer.at([33.76, y + 0.82, -5.14], [0, Math.PI / 3, 0], () => props.helmet(b.outer, {})); b.prop('bottle', 34.35, y + 0.82, -3.9); b.prop('mop_bucket', 29.4, y, -8.5, 30); b.detail.tube('hull_black', [[31.0, y + 2.1, -1.32], [34.6, y + 2.1, -1.32]], 0.02, { seg: 4 });
  // west lobby below: a guard's chair and lamp by the iron door
  b.prop('visitor_chair', 5.2, y, -15.0, 40); b.prop('radio_set', 7.75, y + 0.9, -14.6, -90); b.prop('gun_rack', 7.98, y + 0.4, -13.9, -90);
  // crypt: tombs, bones, and the bolt-hole he has prepared: camp bed, field telephone, tins
  const tomb = (who: number, x: number, z: number, yaw: number) => { b.detail.at([x, y, z], [0, yaw * Math.PI / 180, 0], () => { b.detail.box('castle_stone', [1.0, 0.75, 2.2], [0, 0.375, 0], { bevel: 0.03 }); b.detail.collide([1.1, 0.95, 2.3], [0, 0.47, 0], { surface: 'stone' }); }); b.propFit('m5_tomb', x, y, z, yaw, [1, 1, 1], { who }); };
  tomb(0, 1.7, -21.8, 0); tomb(1, 6.3, -21.8, 0); tomb(2, 1.7, -26.0, 0); tomb(3, 6.4, -26.2, 0);
  b.prop('barrack_bed', 1.3, y, -29.6, 0); b.prop('crate_stack', 7.0, y, -30.1, 0); b.prop('radio_set', 4.3, y + 0.79, -30.4, 0); b.prop('desk', 4.3, y, -30.5, 0); b.prop('visitor_chair', 4.2, y, -29.6, 170); 
  { // the generator along the east wall, clear of the door: its exhaust goes up into an old flue in the wall, its cable to the panel by the door and out above it
    const G = -19.35, W = 8, k = b.detail; b.prop('generator', 7.42, y, G, 90); b.prop('jerry_can', 7.35, y, -17.75, 20); b.prop('breaker_panel', W - 0.01, y + 1.0, -17.45, -90);
    k.tube('rust_metal', [[7.57, y + 1.5, G + 0.42], [7.57, y + 2.45, G + 0.42], [7.63, y + 2.6, G + 0.42], [W + 0.05, y + 2.72, G + 0.42]], 0.045, { seg: 8 }); k.cyl('rust_metal', 0.13, 0.13, 0.025, [W - 0.012, y + 2.71, G + 0.42], { rot: [0, 0, Math.PI / 2], seg: 12 }); k.box('rust_metal', [0.2, 0.02, 0.03], [W - 0.1, y + 2.2, G + 0.42], { rot: [0, 0, -0.35] });
    k.tube('hull_black', [[7.5, y + 0.3, G - 0.95], [7.72, y + 0.04, G - 0.9], [W - 0.05, y + 0.03, G - 0.6], [W - 0.05, y + 0.03, -17.6], [W - 0.04, y + 0.2, -17.45], [W - 0.04, y + 1.02, -17.45]], 0.016, { seg: 5 });
    k.tube('hull_black', [[W - 0.04, y + 1.88, -17.45], [W - 0.04, y + 2.75, -17.45], [W - 0.06, y + 2.85, -17.3], [W - 0.06, y + 2.85, -16.78]], 0.016, { seg: 5 }); for (const h of [2.1, 2.5]) k.box('galvanised', [0.03, 0.02, 0.05], [W - 0.02, y + h, -17.45]);
  }
  b.prop('altar', 4, y, -24.0 + 0.1, 0);
}

// ---------------------------------------------------------------- L1: hall, robing room, long gallery, guard room, chapel
function hallFloor(b: LevelBuilder) {
  const y = Y1, d = b.detail;
  b.air(10, y, -10, 28, 18.7, -1.2, { wall: 'castle_stone', floor: 'castle_floor', ceil: 'castle_stone' }, { space: 'stonehall', name: 'hall', density: 3 });
  vault(b, 10, 28, -10, -1.2, 13.4, 18.5, { nx: 4, mat: LIME, rib: RIB, r: 0.16, c: 0.4, n: 14 , rests: (x) => x > 11 && x < 27 });
  for (const x of [14.5, 19, 23.5]) { shaft(b, x, y, -9.88, 13.5, 0.13, RIB); shaft(b, x, y, -1.32, 13.5, 0.13, RIB); }
  b.solid(10, y, -10, 14.1, y + 0.18, -1.2, { wall: 'castle_beam', floor: 'castle_wood_b' }); // dais
  for (const x of [12.25, 16.75, 21.25, 25.75]) lancet(b, x, x > 24 ? Y2 + 1.1 : 10.5, -0.6, 'x', x > 24 ? 1.2 : 1.7, x > 24 ? 3.4 : 5.6, 1.2, { lit: 1.0 });
  // oak panelling to head height
  const pan = (x0: number, x1: number, z: number, s: 1 | -1) => { d.box('wainscot', [x1 - x0, 2.1, 0.07], [(x0 + x1) / 2, y + 1.05, z + s * 0.035], { skip: s > 0 ? 'nz' : 'pz' }); d.box('castle_beam', [x1 - x0, 0.09, 0.14], [(x0 + x1) / 2, y + 2.13, z + s * 0.06], { bevel: 0.02 }); };
  pan(10, 24.4, -1.2, -1); pan(13.7, 14.9, -10, 1); pan(18.6, 24.4, -10, 1);
  // minstrels' gallery: floor, screen of posts, carved front
  b.solid(24.4, Y2 - 0.38, -10, 28, Y2, -1.2, { wall: 'castle_beam', floor: 'castle_wood_b', ceil: 'castle_wood' });
  for (const z of [-9.8, -7.7, -3.5, -1.4]) { d.box('castle_beam', [0.24, 4.1, 0.24], [24.55, y + 2.05, z], { bevel: 0.03 }); d.collide([0.24, 4.1, 0.24], [24.55, y + 2.05, z], {}); for (const s of [1, -1]) if (Math.abs(z + s * 0.5 + 5.6) < 4.3) d.box('castle_beam', [0.12, 0.9, 0.14], [24.55, y + 3.75, z + s * 0.3], { rot: [s * 0.75, 0, 0] }); }
  for (let z = -9.6; z < -1.3; z += 1.36) { d.box('wainscot', [0.08, 0.95, 1.3], [24.45, Y2 + 0.5, z + 0.35], { bevel: 0.01 }); d.box('castle_beam', [0.13, 1.08, 0.09], [24.45, Y2 + 0.54, z - 0.33]); } d.box('castle_beam', [0.2, 0.1, 8.8], [24.45, Y2 + 1.05, -5.6], { bevel: 0.02 }); d.collide([0.14, 1.08, 8.8], [24.45, Y2 + 0.54, -5.6], {});
  // table, throne, guests' places
  b.prop('throne', SEAT[0] - 0.12, SEAT[1], SEAT[2], 90); b.prop('banquet_table', 16.75, y, -5.6, 90, { seats: 1.1 });
  for (const x of [14.55, 15.65, 16.75, 17.85, 18.95]) for (const s of [1, -1]) b.prop('banquet_chair', x, y, -5.6 + s * 0.98, s > 0 ? 180 : 0); b.prop('banquet_chair', 20.55, y, -5.6, -78);
  b.prop('fireplace_stone', 16.75, y, -10, 0);
  { // over the breast of the fireplace the stack goes on up: front and two cheeks that end in the wall. Behind that wall runs the shelf passage, and nothing of it may stand in there
    const H = [[1.24, 3.2, -9.45], [0.76, 5.5, -9.53], [0.58, 6.1, -9.56], [0.58, 8.15, -9.56]], X = 16.75, W = -10.1; for (let i = 1; i < H.length; i++) { const [w0, h0, z0] = H[i - 1], [w1, h1, z1] = H[i], y0 = y + h0, y1 = y + h1, q = (a: V3, c: V3, e: V3, f: V3) => d.quad('castle_stone', a, c, e, f, { tess: 1 });
      q([X - w0, y0, z0], [X + w0, y0, z0], [X + w1, y1, z1], [X - w1, y1, z1]); q([X - w0, y0, W], [X - w0, y0, z0], [X - w1, y1, z1], [X - w1, y1, W]); q([X + w0, y0, z0], [X + w0, y0, W], [X + w1, y1, W], [X + w1, y1, z1]); }
  }
  b.prop('trophy_head', 16.75, y + 3.75, -9.46, 0); b.prop('log_pile', 19.35, y, -9.6, 0); b.prop('bearskin', 16.75, y, -7.9, 90); if (!b.outer.fine) { /* the bear's coat is as pale as the flagstones: in the classic picture he gets a dark one over it, drawing only */ const o = b.outer, q = o.part('fur'), n = q.tint.length; o.push([16.75, y + 0.006, -7.9], [0, Math.PI / 2, 0], [1.06, 1.25, 1.02]); props.bearskin(o, {}); o.pop(); for (let i = n; i < q.tint.length; i++) q.tint[i] *= 0.4; }
  b.prop('tapestry', 21.25, y + 2.5, -9.97, 0, { i: 1 }); b.prop('tapestry', 10.03, y + 2.3, -5.6, 90, { i: 2 }); b.prop('tapestry', 10.03, y + 2.3, -3.0, 90, { i: 0 });
  b.prop('console_table', 11.0, y + 0.18, -1.55, 180, { dressed: false }); b.prop('decanter_tray', 10.8, y + 1.03, -1.55, 180); b.prop('console_table', 22.4, y, -9.65, 0, { dressed: false }); b.prop('gramophone', 22.6, y + 0.85, -9.65, 0); b.prop('book_stack', 22.0, y + 0.85, -9.65);
  for (const [x, z, a] of [[10.5, -9.4, 45], [23.9, -1.75, 180]]) b.prop('suit_of_armour', x, y + (x < 14 ? 0.18 : 0), z, a);
  b.prop('persian_rug', 12.6, y + 0.18, -5.6, 90); b.prop('persian_rug', 21.6, y, -5.6, 90);
  b.prop('console_table', 27.7, y, -6.6, -90, { dressed: false }); b.prop('vase', 27.7, y + 0.85, -6.6); b.prop('coat_stand', 27.5, y, -1.7, 0);
  banner(b, 10.06, y + 5.6, -7.9, 90); banner(b, 10.06, y + 5.6, -3.3, 90);
  b.prop('flag_stand', 10.6, y + 0.18, -7.0, 60); b.prop('flag_stand', 10.6, y + 0.18, -4.2, 120, { seed: 3 });
  // gallery: music stands, the chandelier winch
  b.prop('visitor_chair', 25.6, Y2, -2.2, 100); b.prop('visitor_chair', 26.0, Y2, -3.4, 75); b.prop('visitor_chair', 26.4, Y2, -2.0, 120); b.prop('crate', 27.5, Y2, -9.4, 5); b.prop('grand_piano', 26.6, Y2, -5.4, 90);
  d.at([25.5, Y2, -8.6], [0, 0, 0], () => { d.box('castle_beam', [0.16, 1.2, 0.9], [-0.45, 0.6, 0], { bevel: 0.02 }); d.box('castle_beam', [0.16, 1.2, 0.9], [0.45, 0.6, 0], { bevel: 0.02 }); d.cyl('castle_wood_b', 0.2, 0.2, 0.76, [0, 0.85, 0], { rot: [0, 0, Math.PI / 2], seg: 10 }); d.cyl('hull_black', 0.24, 0.24, 0.3, [0.05, 0.85, 0], { rot: [0, 0, Math.PI / 2], seg: 10 }); d.collide([1.1, 1.2, 0.9], [0, 0.6, 0]); });
  chain(b.detail, 'hull_black', [25.5, Y2 + 1.05, -8.6], [25.5, 17.9, -5.9], { link: 0.16, r: 0.022 }); chain(b.detail, 'hull_black', [25.5, 18.1, -5.7], [13.3, 18.2, -5.62], { link: 0.2, r: 0.022 });
  for (const x of [13.1, 16.75, 21.25, 25.5]) { d.box('hull_black', [0.12, 0.3, 0.3], [x, 18.25, -5.6]); }

  // robing room: where the two of them change places
  b.air(0, y, -9, 8.4, 11.8, -1.2, { wall: 'wallpaper_red', floor: 'parquet', ceil: 'castle_wood' }, { space: 'smallroom', name: 'robing' });
  for (const x of [1.4, 4.2, 7.0]) d.box('castle_beam', [0.26, 0.3, 7.8], [x, 11.62, -5.1], { skip: 'py' }); panel(b, 0, 8.4, -9, -1.2, y, 1.5, [[6.4, -9], [8.4, -7.6], [0, -5.54]]);
  b.door('dais', 9.2, y, -7.6, 'z', { swing: -1, /* into the robing room: on the other side the dais stands higher than the sill */ mat: 'castle_door', wall: 1.6, w: 1.1, frame: 'castle_beam', floor: 'castle_floor', shut: false });
  lancet(b, 2.4, y + 1.1, -0.6, 'x', 0.9, 2.2, 1.2, { lit: 0.72 }); lancet(b, 6.0, y + 1.1, -0.6, 'x', 0.9, 2.2, 1.2, { lit: 0.72 });
  b.prop('persian_rug', 4.2, y, -5.0, 0); b.prop('photo_frame', 5.22, y + 0.845, -8.8, 0); b.prop('mirror_ornate', 4.8, y + 1.55, -8.998, 0); b.prop('coat_stand', 3.3, y, -8.4, 0); b.prop('wardrobe', 1.0, y, -8.62, 0); b.prop('chaise', 4.2, y, -1.9, 180); b.prop('armchair', 7.4, y, -2.4, -120); b.prop('coffee_table', 6.0, y, -3.4, 10); b.skip(); /* the table has an ashtray of its own */ b.prop('decanter_tray', 5.8, y + 0.43, -3.3, 30); b.prop('painting', 8.37, y + 1.7, -5.0, -90, { i: 0 }); b.prop('bust', 7.9, y, -6.3, -90); b.prop('newspaper', 4.0, y + 0.46, -1.9, 20); b.prop('console_table', 4.8, y, -8.75, 0, { dressed: false }); mask(b, 4.55, y + 0.89, -8.7, 10); mask(b, 5.05, y + 0.89, -8.7, -12); b.prop('candelabra', 4.8, y + 0.85, -8.82); b.prop('tapestry', 0.03, y + 0.9, -3.0, 90, { i: 4 });
  // west lobby on this floor
  b.air(4.8, y, -15.4, 8, 11.7, -9.4, { ...ST }, { space: 'corridor', name: 'west lobby' });
  b.door('robe', 6.4, y, -9.2, 'x', { mat: 'castle_door', wall: 0.4, frame: 'castle_beam', floor: 'castle_floor', shut: false }); b.prop('suit_of_armour', 7.6, y, -9.9, -90); b.prop('tapestry', 7.97, y + 0.6, -14.4, -90, { i: 3 });
  // long gallery between the hall and the court
  b.air(9.4, y, -15.4, 28, 11.7, -11.2, { wall: LIME, floor: 'castle_floor', ceil: LIME }, { space: 'corridor', name: 'long gallery' });
  vault(b, 9.4, 28, -15.4, -11.2, 10.0, 11.6, { nx: 5, mat: LIME, rib: 'castle_stone', r: 0.09, c: 0.1, n: 8 }); panel(b, 9.4, 28, -15.4, -11.2, y, 0.92, [[9.4, -13], [28, -13], [26.2, -11.2], [18.7, -15.4]]);
  b.door('west1', 8.7, y, -13, 'z', { mat: 'castle_door', wall: 1.4, w: 1.1, frame: 'castle_beam', floor: 'castle_floor', shut: false }); b.door('east1', 28.4, y, -13, 'z', { mat: 'castle_door', wall: 0.8, w: 1.1, frame: 'castle_beam', floor: 'castle_floor', shut: false });
  b.door('screens', 26.2, y, -10.6, 'x', { mat: 'castle_door', wall: 1.2, w: 1.3, frame: 'castle_beam', floor: 'castle_floor', shut: false, open: true });
  b.door('court', 18.7, y, -16, 'x', { mat: 'castle_door', iron: -1, wall: 1.2, w: 1.3, h: 2.3, frame: 'castle_beam', floor: 'castle_floor' });
  for (const x of [11.3, 15.0, 22.4, 26.1]) lancet(b, x, y + 1.0, -16, 'x', 0.8, 2.3, 1.2, { lit: 0.6, out: -1 }); b.prop('persian_rug', 13.5, y, -13.3, 90); b.prop('persian_rug', 19.5, y, -13.3, 90);
  for (const x of [11.4, 21.0]) b.prop('suit_of_armour', x, y, -11.65, 180); for (const [x, v] of [[13.15, 'c'], [16.8, 'd'], [22.6, 'e']] as [number, string][]) b.prop('painting', x, y + 1.5, -11.23, 180, { i: 'abcdef'.indexOf(v) }); b.prop('console_table', 16.8, y, -11.5, 180, { dressed: false }); b.prop('telephone_ornate', 16.6, y + 0.85, -11.5, 180); b.prop('radiator', 13.1, y + 0.05, -15.35, 0); b.prop('radiator', 24.2, y + 0.05, -15.35, 0); b.prop('trophy_head', 19.2, y + 1.9, -11.25, 180); b.prop('chapel_pew', 21.0, y, -15.0, 0); b.prop('grandfather_clock', 27.6, y, -11.45, 180);
  // guard room
  b.air(28.8, y, -15.4, 31.2, 11.7, -9.4, { ...ST }, { space: 'corridor', name: 'east lobby' });
  b.air(28.8, y, -9, 36.4, 11.7, -1.2, { wall: 'castle_stone_c', floor: 'castle_wood_b', ceil: 'castle_wood' }, { space: 'smallroom', name: 'guard room' });
  b.door('guardroom', 30, y, -9.2, 'x', { mat: 'castle_door', wall: 0.4, frame: 'castle_beam', floor: 'castle_floor', shut: false }); lancet(b, 32.6, y + 1.0, -0.6, 'x', 0.9, 2.2, 1.2, { lit: 0.8 });
  for (const z of [-7.4, -5.1, -2.8]) d.box('castle_beam', [7.6, 0.28, 0.24], [32.6, 11.55, z], { skip: 'py' });
  b.prop('gun_rack', 36.35, y + 0.4, -3.4, -90); b.prop('weapon_display', 36.37, y + 1.5, -7.0, -90); table(b, 32.8, y, -4.9, 5); b.prop('visitor_chair', 32.3, y, -4.1, 170); b.prop('visitor_chair', 33.5, y, -5.75, 20); b.prop('playing_cards', 32.6, y + 0.81, -4.8, 40); b.prop('ashtray', 33.1, y + 0.81, -4.9); b.prop('bottle', 33.4, y + 0.81, -4.75); b.prop('lockers', 29.5, y, -1.5, 180); b.prop('bunk_bed', 35.7, y, -8.0 + 0.1, 0); b.prop('desk', 34.6, y, -1.65, 180); b.prop('stove', 29.3, y, -5.4, 90); 
  b.prop('chapel_pew', 34.4, y, -8.55, 0); b.prop('armchair', 30.0, y, -3.6, 130); b.prop('newspaper', 30.0, y + 0.44, -3.6, 40); b.prop('boots', 29.8, y, -6.3, 70); b.prop('boots', 35.0, y, -6.7, 200); b.prop('footlocker', 35.7, y, -6.45, 90); b.prop('footlocker', 31.6, y, -1.6, 180); b.prop('kitbag', 33.24, y, -8.5, 40); b.prop('ammo_box', 36.0, y, -4.3, 10); b.prop('ammo_box', 36.0, y, -4.0, -6); b.prop('ammo_box', 36.02, y + 0.19, -4.15, 4); b.prop('helmet', 31.4, y + 0.42, -1.6, 20); b.prop('helmet', 32.1, y + 0.82, -5.2, 120); b.prop('trophy_head', 32.4, y + 2.2, -8.95, 0); b.prop('cork_board', 28.84, y + 1.3, -3.4, 90); b.prop('wall_clock', 34.8, y + 2.3, -1.23, 180); b.prop('persian_rug', 32.8, y + 0.005, -4.9, 95); b.prop('lantern', 33.7, y + 0.82, -5.2); b.prop('radio_transistor', 35.1, y + 0.75, -1.6, 190); b.prop('telephone', 34.0, y + 0.75, -1.6, 170);

  // chapel
  b.air(0, y, -31.8, 8, 17.3, -16.8, { wall: 'castle_stone', floor: 'castle_floor', ceil: 'castle_stone' }, { space: 'stonehall', name: 'chapel', density: 3 });
  vault(b, 0, 8, -31.8, -16.8, 12.4, 17.1, { nz: 3, mat: 'painted_metal_blue', rib: RIB, r: 0.14, c: 0.45, n: 14 , rests: (_, z) => z > -31 && z < -17 }); for (const z of [-21.8, -26.8]) { d.at([0, 0, z], [0, Math.PI / 2, 0], () => { }); shaft(b, 0.14, y, z, 12.5, 0.12, RIB); shaft(b, 7.86, y, z, 12.5, 0.12, RIB); }
  b.door('chapel', 6.4, y, -16.1, 'x', { mat: 'castle_door', wall: 1.4, w: 1.1, h: 2.3, frame: 'castle_beam', floor: 'castle_floor', shut: false });
  for (const z of [-19.3, -24.3, -29.3]) lancet(b, -0.7, 10.0, z, 'z', 1.5, 5.0, 1.4, { glass: 'stained_glass#blend#two#glow0.4', bars: 5, lit: 0.6, out: -1, litMat: 'stained_glass#glow' }); lancet(b, 4, 10.4, -32.6, 'x', 2.0, 5.6, 1.6, { glass: 'stained_glass#blend#two#glow0.55', bars: 6 });
  b.solid(0, y, -31.8, 8, y + 0.32, -28.6, { wall: 'castle_stone', floor: 'marble_floor_b' }); b.solid(2.2, y, -31.8, 5.8, y + 0.5, -30.2, { wall: 'castle_stone', floor: 'marble_floor_b' }); b.prop('altar', 4, y + 0.5, -31.0, 0); d.quad('velvet_red', [2.5, y + 0.6, -31.74], [5.5, y + 0.6, -31.74], [5.5, y + 2.35, -31.74], [2.5, y + 2.35, -31.74]);
  d.box('gold_frame', [3.2, 0.1, 0.12], [4, y + 2.4, -31.72], { bevel: 0.02 }); for (const x of [2.45, 5.55]) { d.cyl('gold_frame', 0.05, 0.05, 2.0, [x, y + 1.5, -31.7], { seg: 8 }); d.sphere('gold_frame', 0.09, [x, y + 2.56, -31.7], { seg: 8, rings: 6 }); }
  d.box('gold_frame', [0.07, 0.95, 0.05], [4, y + 2.02, -31.6], { bevel: 0.01 }); d.box('gold_frame', [0.5, 0.07, 0.05], [4, y + 2.2, -31.6], { bevel: 0.01 }); for (let i = 0; i < 14; i++) { const x = i < 7 ? 0.9 + (i % 7) * 0.28 : 5.4 + (i % 7) * 0.28, q = 0.75 + ((i * 7) % 5) * 0.05; d.box('hull_black', [0.03, q, 0.03], [x, y + 0.32 + q / 2, -31.45], { tess: 9 }); d.cyl('candle_wax', 0.022, 0.022, 0.16, [x, y + 0.4 + q, -31.45], { seg: 5 }); b.noshadow.sphere('candle_wax#glow', [0.014, 0.034, 0.014], [x, y + 0.52 + q, -31.45], { seg: 5, rings: 4, tint: 2 }); } d.quad('persian_rug', [3.35, y + 0.335, -28.6], [4.65, y + 0.335, -28.6], [4.65, y + 0.335, -30.2], [3.35, y + 0.335, -30.2]); b.prop('candle_stand', 2.0, y + 0.32, -29.6); b.prop('candle_stand', 6.0, y + 0.32, -29.6); b.prop('candle_stand', 0.75, y, -21.0); b.prop('candle_stand', 7.45, y, -19.4);
  for (const z of [-19.3, -24.3, -29.3]) for (const q of [-0.4, 0, 0.4]) b.noshadow.quad('light_cone#add#two#glow1', [-0.05, y + 2.5, z + q], [-0.05, y + 6.4, z + q], [6.2, y + 0.1, z + q - 1.1], [2.4, y + 0.1, z + q - 0.45], { uv: [[0.2, 1], [0.8, 1], [0.8, 0], [0.2, 0]], tint: 0.07 }); b.prop('persian_rug', 4, y, -27.4, 0);
  for (const z of [-18.9, -20.3, -21.7, -23.1, -24.5]) for (const x of [2.35, 5.75]) { if (z < -24 && x > 4) continue; b.prop('chapel_pew', x, y, z, 180); } b.prop('bust', 7.5, y, -28.0, -70);
  // confessional against the east wall: priest in the middle box, the penitent kneels outside the grille on the altar side
  d.at([7.45, y, -25.4], [0, -Math.PI / 2, 0], () => {
    for (const x of [-0.55, 0.55]) d.collide([0.09, 2.3, 1.0], [x, 1.15, 0]); d.box('castle_beam', [0.09, 2.3, 1.0], [-0.55, 1.15, 0.0], { bevel: 0.015 });
    d.box('castle_beam', [0.09, 0.98, 1.0], [0.55, 0.49, 0], { bevel: 0.015 }); d.box('castle_beam', [0.09, 0.82, 1.0], [0.55, 1.89, 0], { bevel: 0.015 }); for (const z of [-0.36, 0.38]) d.box('castle_beam', [0.09, 0.5, z < 0 ? 0.28 : 0.24], [0.55, 1.23, z], { bevel: 0.01 });
    d.box('castle_beam', [2.5, 0.16, 1.15], [0, 2.38, 0.02], { bevel: 0.04 }); d.box('wainscot', [2.5, 0.35, 0.95], [0, 2.6, 0], { bevel: 0.03 }); d.box('castle_beam', [0.09, 2.3, 0.75], [-1.2, 1.15, -0.1], { bevel: 0.015 }); d.box('castle_beam', [0.09, 2.3, 0.75], [1.2, 1.15, -0.1], { bevel: 0.015 });
    for (let i = 0; i < 9; i++) d.box('velvet_red', [0.125, 2.1, 0.045], [-0.46 + i * 0.115, 1.22, 0.46 + (i % 2) * 0.035], { bevel: 0.02 }); d.box('castle_wood', [1.0, 0.45, 0.35], [0, 0.22, -0.3]); d.box('velvet_red', [0.5, 0.12, 0.4], [0.87, 0.18, 0.1], { bevel: 0.03 }); d.box('castle_wood', [0.6, 0.08, 0.25], [0.87, 1.0, -0.1]);
    d.quad('grating_floor#two', [0.55, 0.98, 0.26], [0.55, 0.98, -0.22], [0.55, 1.48, -0.22], [0.55, 1.48, 0.26], { tess: 9 });
  });
  b.clipBox([0.05, 2.2, 1.0], [6.98, y + 1.1, -25.4], 0, { surface: 'carpet', move: false, bullet: false }); // the priest's curtain: a man can step through it, nobody sees through it
}
/** Dado panelling round a rectangular room, leaving gaps at the given door positions. */
function panel(b: LevelBuilder, x0: number, x1: number, z0: number, z1: number, y: number, h: number, gaps: V2[], mat: Mat = 'wainscot') {
  const d = b.detail; const run = (ax: 'x' | 'z', a0: number, a1: number, at: number, s: number) => {
    const g = gaps.filter((p) => Math.abs((ax === 'x' ? p[1] : p[0]) - at) < 0.05).map((p) => (ax === 'x' ? p[0] : p[1])).sort((p, q) => p - q); let c = a0;
    for (const e of [...g, a1 + 0.62]) { const to = Math.min(a1, e - 0.62); if (to - c > 0.1) { const m = (c + to) / 2, L = to - c; if (ax === 'x') { d.box(mat, [L, h, 0.05], [m, y + h / 2, at + s * 0.025], { skip: s > 0 ? 'nz' : 'pz' }); d.box('castle_beam', [L, 0.07, 0.1], [m, y + h + 0.03, at + s * 0.045]); } else { d.box(mat, [0.05, h, L], [at + s * 0.025, y + h / 2, m], { skip: s > 0 ? 'nx' : 'px' }); d.box('castle_beam', [0.1, 0.07, L], [at + s * 0.045, y + h + 0.03, m]); } } c = e + 0.62; }
  };
  run('x', x0, x1, z0, 1); run('x', x0, x1, z1, -1); run('z', z0, z1, x0, 1); run('z', z0, z1, x1, -1);
}

// ---------------------------------------------------------------- L2: bedchamber, library, gallery, valet
function royalFloor(b: LevelBuilder) {
  const y = Y2, d = b.detail;
  b.air(0, y, -9, 8.4, 16.4, -1.2, { wall: 'wallpaper_green', floor: 'parquet_b', ceil: 'castle_wood' }, { space: 'smallroom', name: 'bedchamber' });
  for (const x of [1.4, 4.2, 7.0]) d.box('castle_beam', [0.26, 0.3, 7.8], [x, 16.2, -5.1], { skip: 'py' }); panel(b, 0, 8.4, -9, -1.2, y, 1.1, [[6.4, -9], [0, -5.54], [4.2, -1.2]]);
  b.opening(4.2, y, -0.6, 'x', 1.5, 2.5, 1.24, { wall: 'castle_stone', floor: 'castle_floor', ceil: 'castle_stone' }); for (const s of [-1, 1]) { d.at([4.2 + s * 0.75, y, -1.15], [0, s * 1.35, 0], () => { d.box('castle_beam', [0.72, 2.4, 0.05], [-s * 0.36, 1.2, 0], { skip: 'pznz' }); d.quad('glass_dirty#blend#two', [-s * 0.36 - 0.33, 0.1, 0], [-s * 0.36 + 0.33, 0.1, 0], [-s * 0.36 + 0.33, 2.3, 0], [-s * 0.36 - 0.33, 2.3, 0]); }); b.prop('curtain', 4.2 + s * 1.35, y, -1.3, 180); }
  lancet(b, 1.2, y + 0.9, -0.6, 'x', 0.8, 2.3, 1.2, { lit: 0.72 }); lancet(b, 7.4, y + 0.9, -0.6, 'x', 0.8, 2.3, 1.2, { lit: 0.72 });
  b.prop('four_poster_bed', 1.3, y, -7.3, 90); b.prop('persian_rug', 4.6, y, -5.4, 90); b.prop('wardrobe', 3.4, y, -8.65, 0); b.prop('mirror', 4.9, y + 1.17, -8.93, 0); b.prop('fireplace_marble', 8.38, y, -5.2, -90); b.prop('painting', 8.36, y + 1.7, -5.2, -90, { i: 1 }); b.prop('armchair', 6.7, y, -4.0, 60); b.prop('armchair', 6.7, y, -6.4, 110); b.prop('side_table_lamp', 7.2, y, -7.4, 0, { lamp: false }); b.prop('console_table', 0.25, y, -3.0, 90, { dressed: false }); b.prop('photo_frame', 0.3, y + 0.85, -2.9, 80); b.prop('photo_frame', 0.3, y + 0.85, -3.15, 100); b.prop('briefcase', 2.8, y, -5.6, 30); b.prop('bearskin', 4.6, y + 0.01, -3.0, 200);
  // balcony over the rocks
  b.solid(1.4, y - 0.4, 0, 7.0, y, 2.1, { wall: 'castle_stone', floor: 'castle_floor', ceil: 'castle_stone' }); for (const x of [2.0, 4.2, 6.4]) b.shape((m) => m.extrude('castle_stone', [[0, 0], [0, -1.5], [0.35, -1.35], [1.8, -0.1], [1.8, 0]], 0.4, [x, y - 0.4, 0], { rot: [0, -Math.PI / 2, 0] }));
  for (const [x0, z0, x1, z1] of [[1.5, 0, 1.5, 1.95], [6.9, 0, 6.9, 1.95], [1.5, 1.95, 3.2, 1.95], [5.2, 1.95, 6.9, 1.95]]) balus(b, x0, z0, x1, z1, y);
  // west lobby up here
  b.air(4.8, y, -15.4, 8, 16.2, -9.4, { wall: 'castle_stone', floor: 'castle_wood_b', ceil: 'castle_wood' }, { space: 'corridor', name: 'west lobby' });
  b.door('bed', 6.4, y, -9.2, 'x', { mat: 'castle_door', wall: 0.4, frame: 'castle_beam', floor: 'castle_wood_b' }); b.prop('weapon_display', 7.97, y + 1.5, -10.6, -90); b.prop('console_table', 6.4, y, -15.15, 0, { dressed: false }); b.prop('vase', 6.4, y + 0.85, -15.15);
  // library
  b.air(9.4, y, -15.9, 24, 16.4, -11.2, { wall: 'castle_stone', floor: 'parquet', ceil: 'castle_wood' }, { space: 'smallroom', name: 'library' });
  b.door('lib_w', 8.7, y, -13, 'z', { mat: 'castle_door', wall: 1.4, w: 1.0, frame: 'castle_beam', floor: 'castle_wood_b', shut: false });
  for (const x of [11.8, 14.3, 16.8, 19.3, 21.8]) d.box('castle_beam', [0.24, 0.28, 4.7], [x, 16.24, -13.55], { skip: 'py' });
  for (const x of [13.2, 14.65, 16.1, 17.55, 19.0, 20.45, 21.9, 23.2]) b.prop('bookcase_old', x, y, -11.42, 180); b.prop('bookcase_old', 9.65, y, -14.9, 90); for (const x of [10.4, 13.4, 16.4, 19.4, 22.8]) b.prop('bookcase_old', x, y, -15.68, 0);
  for (const x of [11.9, 14.9, 17.9, 21.1]) lancet(b, x, y + 0.9, -16.25, 'x', 0.9, 2.5, 0.72, { lit: 0.55, out: -1 });
  b.prop('ornate_desk', 13.6, y, -13.9, 90); b.prop('exec_chair', 12.7, y, -13.9, 90); b.prop('paper_pile', 13.5, y + 0.77, -14.2, 80); b.prop('folder', 13.8, y + 0.77, -13.8, 100); b.prop('pen_pot', 13.9, y + 0.77, -14.5); b.prop('telephone_ornate', 13.5, y + 0.77, -14.6, 80); b.prop('globe', 16.2, y, -14.8, 20); b.prop('chess_table', 18.4, y, -13.4, 0); b.prop('armchair', 17.4, y, -13.4, 90); b.prop('armchair', 19.4, y, -13.4, -90); b.prop('persian_rug', 18.4, y, -13.4, 0); b.prop('persian_rug', 13.4, y, -13.7, 90); b.prop('console_table', 22.4, y, -13.0, 200, { dressed: false }); b.prop('decanter_tray', 22.4, y + 0.85, -13.0, 200); b.prop('ladder_step', 20.9, y, -12.08, 180); b.prop('book_stack', 18.0, y + 0.0, -14.6, 20); b.prop('side_table_lamp', 20.3, y, -14.9, 0, { lamp: false });
  // passage behind the shelves, with squints into the hall
  b.air(10.9, y, -11.05, 25.9, y + 1.95, -10.2, { wall: 'castle_stone_b', floor: 'castle_wood_b', ceil: 'castle_stone_b' }, { space: 'vent', name: 'shelf passage', damp: 1 });
  b.opening(11.7, y, -11.12, 'x', 0.96, 0.96, 0.3, { wall: 'castle_beam', floor: 'castle_wood_b', ceil: 'castle_beam' }, { space: 'vent' }); b.grate('shelf', [11.7, y + 0.5, -11.22], [0, 0, -1], [0.96, 0.96], 'book_old');
  b.opening(25.2, y, -10.1, 'x', 0.96, 0.96, 0.3, { wall: 'castle_beam', floor: 'castle_wood_b', ceil: 'castle_beam' }, { space: 'vent' }); b.grate('panel', [25.2, y + 0.5, -9.98], [0, 0, 1], [0.96, 0.96], 'wainscot');
  for (const x of [12.25, 21.25]) b.opening(x, y + 1.05, -10.1, 'x', 0.62, 0.62, 0.24, { wall: 'castle_stone', floor: 'castle_stone', ceil: 'castle_stone' });
  // landing between library and the servants' side
  b.air(24.4, y, -15.4, 28, 15.9, -11.2, { wall: 'plaster_cracked_b', floor: 'castle_wood_b', ceil: 'castle_wood' }, { space: 'corridor', name: 'landing' });
  b.door('lib_e', 24.2, y, -13, 'z', { mat: 'castle_door', wall: 0.4, frame: 'castle_beam', floor: 'castle_wood_b' }); b.door('east2', 28.4, y, -13, 'z', { mat: 'castle_door', wall: 0.8, frame: 'castle_beam', floor: 'castle_wood_b', shut: false }); b.prop('radiator', 26.2, y + 0.05, -15.35, 0); b.prop('painting', 26.2, y + 1.5, -11.23, 180, { i: 5 }); b.prop('banquet_chair', 27.4, y, -15.0, 0); b.prop('cardboard_box', 24.9, y, -11.6, 14); lancet(b, 26.2, y + 1.2, -16.0, 'x', 0.7, 1.9, 1.2);
  // servants' side
  b.air(28.8, y, -15.4, 31.2, 16.2, -9.4, { wall: 'plaster_cracked_b', floor: 'castle_wood_b', ceil: 'castle_wood' }, { space: 'corridor', name: 'east lobby' });
  b.air(28.8, y, -9, 30.4, 16.0, -1.2, { wall: 'plaster_cracked_b', floor: 'castle_wood_b', ceil: 'castle_wood' }, { space: 'corridor', name: 'musicians' }); b.door('musicians', 29.7, y, -9.2, 'x', { mat: 'castle_door', wall: 0.4, frame: 'castle_beam', floor: 'castle_wood_b' }); b.door('gallery', 28.4, y, -4.2, 'z', { mat: 'castle_door', wall: 0.8, frame: 'castle_beam', floor: 'castle_wood_b' });
  b.prop('coat_stand', 30.0, y, -1.7, 20); b.prop('cardboard_box', 29.2, y, -8.4, 5);
  b.air(30.7, y, -9, 36.4, 15.6, -1.2, { wall: 'wallpaper_cream', floor: 'castle_wood_b', ceil: 'castle_wood' }, { space: 'smallroom', name: 'valet' }); b.door('valet', 30.55, y, -6.6, 'z', { mat: 'castle_door', wall: 0.3, frame: 'castle_beam', floor: 'castle_wood_b' });
  b.opening(37.0, y + 0.8, -5, 'z', 0.96, 1.1, 1.24, { wall: 'castle_stone', floor: 'snow_stone', ceil: 'castle_stone' }, { space: 'smallroom' }); b.grate('scaffold', [36.45, y + 1.35, -5], [-1, 0, 0], [0.96, 1.1], 'castle_wood', false, 0.08); lancet(b, 33.6, y + 0.9, -0.6, 'x', 0.8, 2.1, 1.2, { lit: 0.6 });
  b.prop('barrack_bed', 35.8, y, -2.4, 0); b.prop('desk', 33.6, y, -8.6, 0); b.prop('visitor_chair', 33.6, y, -7.9, 175); b.prop('wardrobe', 31.4, y, -1.6, 180); table(b, 33.0, y, -4.6, 90); b.prop('photo_frame', 34.1, y + 0.75, -8.8, 10); b.prop('mug', 33.1, y + 0.75, -8.5); b.prop('painting', 32.0, y + 1.5, -8.97, 0, { i: 4 }); b.prop('briefcase', 34.8, y, -8.6, 80); b.prop('book_stack', 36.0, y, -7.4); b.prop('basin', 36.37, y, -8.0, -90); b.prop('persian_rug', 33.6, y, -4.6, 90); b.prop('armchair', 31.6, y, -4.2, 60); b.prop('bookshelf', 30.9, y, -8.0, 90); b.prop('mirror', 36.37, y + 1.35, -8.0, -90); b.prop('radio_transistor', 33.5, y + 0.82, -5.3, 80); b.prop('wall_clock', 34.6, y + 2.1, -8.97, 0); b.prop('coat_stand', 34.7, y, -1.75, 30); for (let i = 0; i < 4; i++) b.prop('boots', 31.2 + i * 0.42, y, -2.35 + 0.0, 180 + i * 3); b.prop('stove', 31.2, y, -5.6, 90); b.prop('footlocker', 35.8, y, -3.7, 90); b.prop('candle', 36.0, y + 0.42, -3.75);
  // his work for the evening: spare masks and gloves on the table
  mask(b, 33.0, y + 0.86, -4.0, 80); mask(b, 33.15, y + 0.86, -4.45, 95); d.box('bed_linen', [0.5, 0.05, 0.7], [32.85, y + 0.845, -5.0], { bevel: 0.015 });
  // top of the keep stairs
  b.air(28.8, Y3, -15.4, 31.2, 20.2, -9.8, { ...RUBBLE, ceil: 'castle_wood' }, { space: 'stairwell', name: 'keep top' });
  b.door('terrace', 28.6, Y3, -13, 'z', { mat: 'castle_door', wall: 0.44, frame: 'castle_beam', floor: 'castle_floor' }); b.door('cable', 30, Y3, -9.6, 'x', { mat: 'castle_door', wall: 0.44, frame: 'castle_beam', floor: 'castle_floor' }); b.prop('crate_stack', 29.7, Y3, -14.8, 90);
}
/** Plain scrubbed oak table, 2 x 0.9, top at 0.82. */
function table(b: LevelBuilder, x: number, y: number, z: number, yaw: number) { const d = b.detail; d.at([x, y, z], [0, yaw * Math.PI / 180, 0], () => { d.box('castle_wood_b', [2, 0.06, 0.9], [0, 0.79, 0], { bevel: 0.01 }); d.box('castle_wood_b', [1.8, 0.12, 0.74], [0, 0.7, 0], { skip: 'py' }); for (const s of [-1, 1]) { for (const t of [-1, 1]) d.box('castle_beam', [0.09, 0.76, 0.09], [s * 0.88, 0.38, t * 0.33], { bevel: 0.012 }); d.box('castle_beam', [0.06, 0.07, 0.6], [s * 0.88, 0.16, 0]); } d.box('castle_beam', [1.7, 0.07, 0.06], [0, 0.18, 0]); d.collide([2, 0.2, 0.9], [0, 0.72, 0], { surface: 'wood' }); }); }
/** Half mask, as worn at the banquet: white, long-nosed. */
export function mask(b: LevelBuilder, x: number, y: number, z: number, yaw: number) { const d = b.detail; d.at([x, y, z], [-1.2, yaw * Math.PI / 180, 0], () => { d.sphere('bone_china', [0.085, 0.06, 0.05], [0, 0, 0], { seg: 10, rings: 6 }); d.lathe('bone_china', [[0.0001, 0.12], [0.016, 0.04], [0.026, 0]], [0, -0.02, 0.03], { seg: 6, rot: [1.9, 0, 0] }); for (const s of [-1, 1]) { d.sphere('hull_black', [0.02, 0.011, 0.012], [s * 0.036, 0.008, 0.041], { seg: 6, rings: 4 }); d.tube('velvet_red', [[s * 0.083, 0, 0], [s * 0.16, -0.02, -0.02], [s * 0.2, -0.09, -0.03]], 0.005, { seg: 3 }); } }); }
/** Long heavy banner on a pole. */
function banner(b: LevelBuilder, x: number, y: number, z: number, yaw: number) { const d = b.detail; d.at([x, y, z], [0, yaw * Math.PI / 180, 0], () => { d.cyl('gold_frame', 0.025, 0.025, 1.35, [0, 0, 0.08], { rot: [0, 0, Math.PI / 2], seg: 6 }); d.quad('velvet_red#two', [-0.55, -3.2, 0.1], [0.55, -3.2, 0.1], [0.55, 0, 0.08], [-0.55, 0, 0.08]); d.tri('velvet_red#two', [-0.55, -3.2, 0.1], [0, -3.7, 0.1], [0.55, -3.2, 0.1]); d.box('gold_frame', [0.5, 0.5, 0.012], [0, -1.3, 0.1], { rot: [0, 0, Math.PI / 4] }); d.box('velvet_red', [0.36, 0.36, 0.016], [0, -1.3, 0.1], { rot: [0, 0, Math.PI / 4] }); }); }
/** Stone balustrade. */
export function balus(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.24)), r = Math.atan2(-(z1 - z0), x1 - x0), d = b.detail; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; d.lathe('castle_stone', [[0.06, 0], [0.05, 0.1], [0.085, 0.3], [0.04, 0.6], [0.06, 0.72]], [x0 + (x1 - x0) * t, y + 0.12, z0 + (z1 - z0) * t], { seg: 6 }); }
  const c: V3 = [(x0 + x1) / 2, y, (z0 + z1) / 2]; d.box('castle_stone', [L + 0.1, 0.12, 0.24], [c[0], y + 0.06, c[2]], { rot: [0, r, 0] }); d.box('castle_stone', [L + 0.14, 0.13, 0.28], [c[0], y + 0.9, c[2]], { rot: [0, r, 0], bevel: 0.03 }); d.box('snow', [L + 0.1, 0.06, 0.24], [c[0], y + 0.99, c[2]], { rot: [0, r, 0], bevel: 0.02 }); b.clipBox([L, 0.97, 0.22], [c[0], y + 0.485, c[2]], r * 180 / Math.PI, { surface: 'stone', sight: false });
}

// ---------------------------------------------------------------- lake, shore, court
/** Is there a finer piece of landscape under this name (src/core/hd/land.ts)? Never in the classic picture. */
const better = (b: LevelBuilder, name: string) => (b as LevelBuilder & { hasLand?: (n: string) => boolean }).hasLand?.(name);
function outside(b: LevelBuilder) {
  const d = b.detail, y = Y1, inside = (x: number, z: number) => x > -2.2 && x < 37.4 && z < -0.2 || (x > -4 && x < 40 && z < -16);
  if (!better(b, 'snow')) ground(b, -16, 52, -38, 24, 1.0, land, (x, z, s) => { const q = nearPath(x, z)[0]; return s > 0.95 || (x > -4 && x < 9 && z < 3) ? 'snow_rock' : 'snow'; void q; }, inside);
  // the swept path: flagstones, dry enough not to take a print
  b.shape((m) => { for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], c = PATH[i], n = norm2(PATH[Math.max(0, i - 2)], c), e = norm2(a, PATH[Math.min(PATH.length - 1, i + 1)]), w = 0.8; m.quad('castle_floor_b', [a[0] - n[1] * w, a[1] + 0.06, a[2] + n[0] * w], [c[0] - e[1] * w, c[1] + 0.06, c[2] + e[0] * w], [c[0] + e[1] * w, c[1] + 0.06, c[2] - e[0] * w], [a[0] + n[1] * w, a[1] + 0.06, a[2] - n[0] * w], { tess: 1 }); if (better(b, 'walls')) for (const q of [-1, 1]) { const E = (p: V3 | number[], u: V2, w2: number, dy: number): V3 => [p[0] - u[1] * q * w2, p[1] + dy, p[2] + u[0] * q * w2], A = E(a, n, w, 0.06), B = E(c, e, w, 0.06), C = E(c, e, w + 0.22, -0.4), D = E(a, n, w + 0.22, -0.4); if (q > 0) m.quad('snow', D, C, B, A, { tess: 1 }); else m.quad('snow', A, B, C, D, { tess: 1 }); } /* its edges run down into the snow */ for (const q of [-1, 1]) for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5, x = a[0] + (c[0] - a[0]) * t - n[1] * q * 1.05, z = a[2] + (c[2] - a[2]) * t + n[0] * q * 1.05; if (!better(b, 'snow')) m.sphere('snow', [0.75, 0.16, 0.42], [x, a[1] + (c[1] - a[1]) * t + 0.02, z], { seg: 8, rings: 4 }); } } });
  lake(b); if (better(b, 'around')) near(b.detail);
  // rock steps up to the drain
  const R = new Rng(77), slab = (x: number, z: number, r: number, top: number, h: number) => b.shape((m) => { const p: V2[] = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.push([Math.cos(a) * r * R.range(0.82, 1.1), Math.sin(a) * r * R.range(0.8, 1.05)]); } if (better(b, 'walls')) { outcrop(m, p, h, [x, top - h, z], x * 3 + z); return; } m.push([0, 0, 0]); exY(m, 'rock_b', p, h, [x, top - h, z], { sideMat: 'snow_rock' }); m.pop(); });
  slab(2.4, 11.6, 1.0, 1.0, 1.6); slab(3.0, 9.4, 1.35, 1.35, 1.9); slab(1.9, 7.2, 1.3, 1.75, 2.2); slab(2.9, 4.9, 1.4, 2.35, 2.8); slab(2.2, 1.9, 1.95, 3.42, 3.8); slab(-1.5, 3.2, 1.6, 1.9, 2.6); slab(6.6, 3.4, 1.5, 2.1, 2.6); slab(9.5, 2.6, 1.6, 3.4, 3.2);
  // blocks that came off the crag and lean against its foot: without them the steps are a pile of millstones. Drawn only, half sunk into the steps, so that nobody walks into what is not there
  if (better(b, 'walls')) { const q = new Rng(311); for (const [x, z, r, top, from, to] of [[2.4, 11.6, 1.0, 1.0, 0, 360], [3.0, 9.4, 1.35, 1.35, -60, 250], [1.9, 7.2, 1.3, 1.75, 60, 300], [2.9, 4.9, 1.4, 2.35, -80, 260], [2.2, 1.9, 1.95, 3.42, -70, 240], [-1.5, 3.2, 1.6, 1.9, 0, 270], [6.6, 3.4, 1.5, 2.1, -40, 220], [9.5, 2.6, 1.6, 3.4, -30, 210]] as const) {
    const y0 = Math.min(land(x, z), land(x + r, z), land(x, z + r)); for (let y = y0; y < top - 0.45; y += 0.95) for (let a = from + q.range(0, 30); a < to; a += q.range(36, 62)) { const s = q.range(0.62, 1.15), up = Math.min(q.range(0.75, 1.3) * s, (top - 0.12 - y + 0.15) / 0.97), t = a * Math.PI / 180, d = r * 0.95 - 0.38 * s + q.range(0.04, 0.2), px = x + Math.cos(t) * d, pz = z + Math.sin(t) * d; if (up < 0.35) continue; b.propFit('rock', px, y - 0.15, pz, q.range(0, 360), [s, up, s], { look: q.int(0, 2), collide: false }); } } }
  for (const [i, [x, z, a]] of [[-2, 21, 0], [6.5, 18.6, 50], [11, 17.8, 10], [24, 14.6, 130], [38, 17, 20], [43, 12, 70], [-13, 6, 30]].entries()) b.prop('rock', x, land(x, z) - 0.15, z, a, { look: i % 3 });
  for (const [x, z, a] of [[-14, 3, 0], [-12, -3, 60], [-9, 4.5, 130], [-14.5, 9, 200], [44, 6, 10], [47, 0, 90], [42.5, -4, 160], [48, 11, 45], [43, 16, 220], [50, 17, 300]]) b.prop('pine_tree', x, land(x, z) - 0.2, z, a, { seed: 5 + a });
  for (const [i, [x, z, a]] of [[8, 9.2, 0], [16.5, 7.5, 40], [22, 6.4, 90], [35, 9, 20]].entries()) b.prop('bush', x, land(x, z) - 0.05, z, a, { look: i % 3 }); b.prop('dead_tree', 17.8, land(17.8, 5) - 0.32, 5, 30, { look: 0 }); b.prop('dead_tree', 37.5, land(37.5, 11) - 0.3, 11, 200, { look: 1 });
  // lake: drifts to hide behind, a fishing hut, the stakes of the summer jetty
  for (const [i, [x, z, a]] of [[13, 50.6, 10], [16.2, 47.4, 80], [8.5, 44, 160], [22, 39, 20], [12, 34, 100], [3.5, 30.5, 30], [18, 28, 60], [27, 30, 140], [9, 23.5, 15], [31, 22, 70]].entries()) b.prop('snow_drift', x, -0.05, z, a, { look: i % 4, stone: true });
  d.at([18.6, 0, 50.2], [0, -0.35, 0], () => { const W = 1.9, H = 2.0; for (const [w, h, t, x, z] of [[W, H, 0.05, 0, -0.9], [0.05, H, 1.8, -W / 2, 0], [0.05, H, 1.8, W / 2, 0]] as number[][]) { d.box('castle_wood_c', [w, h, t], [x, h / 2, z]); d.collide([w, h, Math.max(t, 0.06)], [x, h / 2, z]); } d.box('snow', [W + 0.4, 0.14, 2.3], [0, H + 0.05, 0], { rot: [0.1, 0, 0], bevel: 0.05 }); d.box('castle_wood', [W + 0.3, 0.05, 2.2], [0, H - 0.04, 0], { rot: [0.1, 0, 0] }); }); b.prop('sledge', 16.6, 0, 51.4, 60); b.prop('crate', 18.4, 0, 49.9, 20); b.prop('lantern', 18.4, 0.6, 49.9, 0);
  for (let i = 0; i < 9; i++) { const x = -9.5 + (i % 2 ? 1.1 : -1.1), z = 20.5 + Math.floor(i / 2) * 1.8; d.cyl('castle_wood_b', 0.09, 0.08, 1.3, [x, 0.4, z], { seg: 6 }); d.sphere('snow', [0.11, 0.06, 0.11], [x, 1.06, z], { seg: 6, rings: 3 }); }
  // boathouse
  b.solid(-13.6, 0, 11.6, -5.8, 3.1, 19.4, { wall: 'castle_wood_c', floor: 'snow', ceil: 'castle_wood' }, { density: 2.4 }); b.air(-13.3, 0.15, 11.9, -6.1, 3.1, 19.1, { wall: 'castle_wood_b', floor: 'floorboards', ceil: 'none' }, { space: 'smallroom', name: 'boathouse' }); b.air(-13.3, 3.05, 11.9, -6.1, 5.4, 19.1, { wall: 'none', floor: 'none', ceil: 'none' }, { space: 'smallroom' });
  b.hull(() => gable(b, -14, -5.4, 11.2, 19.8, 3.0, 5.6, 'z', { mat: 'castle_wood', ends: 'castle_wood_c' })); b.shape((m) => { m.quad('castle_wood#two', [-13.4, 3.05, 19.2], [-9.7, 5.35, 19.2], [-9.7, 5.35, 11.8], [-13.4, 3.05, 11.8]); m.tri('castle_wood_c', [-13.4, 3.05, 11.88], [-6.0, 3.05, 11.88], [-9.7, 5.35, 11.88]); m.tri('castle_wood_c', [-6.0, 3.05, 19.12], [-13.4, 3.05, 19.12], [-9.7, 5.35, 19.12]); m.quad('castle_wood#two', [-9.7, 5.35, 19.2], [-6.0, 3.05, 19.2], [-6.0, 3.05, 11.8], [-9.7, 5.35, 11.8]); }); for (const z of [13.2, 15.5, 17.8]) d.box('castle_beam', [7.4, 0.2, 0.2], [-9.7, 3.0, z]);
  b.opening(-9.7, 0.1, 19.25, 'x', 2.8, 2.5, 0.5, { wall: 'castle_beam', floor: 'floorboards', ceil: 'castle_beam' }); b.opening(-5.95, 0.15, 15.6, 'z', 1.1, 2.1, 0.5, { wall: 'castle_beam', floor: 'floorboards', ceil: 'castle_beam' }); b.opening(-13.45, 1.2, 14.5, 'z', 0.9, 0.8, 0.5, { wall: 'castle_beam', floor: 'castle_beam', ceil: 'castle_beam' });
  d.at([-10.6, 0.15, 15.2], [0, 0.1, 0], () => { d.extrude('castle_wood', [[-0.75, 0.75], [-0.45, 0.12], [0.45, 0.12], [0.75, 0.75], [0.68, 0.75], [0.4, 0.2], [-0.4, 0.2], [-0.68, 0.75]], 3.6, [0, 0.15, 0]); for (const z of [-1, 0.4]) d.box('castle_wood_b', [1.2, 0.05, 0.3], [0, 0.7, z]); /* it stands on two trestles */ for (const z of [-1.1, 1.1]) { d.box('castle_beam', [1.1, 0.1, 0.12], [0, 0.23, z]); for (const q of [-0.42, 0.42]) d.box('castle_beam', [0.1, 0.19, 0.12], [q, 0.095, z]); } d.collide([1.4, 0.8, 3.7], [0, 0.45, 0]); }); // rowing boat laid up for winter
  b.prop('workbench_set', -12.9, 0.15, 13.4, 90); b.prop('tool_board', -13.27, 1.3, 13.4, 90); b.prop('stove', -7.0, 0.15, 12.5, 0); b.prop('visitor_chair', -7.9, 0.15, 13.2, 30); b.prop('crate_stack', -7.2, 0.15, 18.2, 90); b.prop('sledge', -12.4, 0.15, 17.6, 170); b.prop('barrel', -11.9, 0.15, 12.4, 0); b.prop('mooring_rope', -8.4, 0.15, 17.6, 20); b.prop('jerry_can', -12.7, 0.15, 15.2, 50); b.prop('keys_ring', -8.6, 1.5, 11.95, 0); b.prop('lantern', -12.86, 1.035, 12.68);
  if (better(b, 'snow')) { const y = (x: number, z: number) => Math.max(land(x, z), drift(x, z)); b.shape((m) => { banked(m, [-13.6, 19.4], [-5.8, 19.4], y, 0.3, 1, [[2.3, 5.5]]); banked(m, [-5.8, 19.4], [-5.8, 11.6], y, 0.46, 2, [[3.0, 4.6]]); banked(m, [-5.8, 11.6], [-13.6, 11.6], y, 0.42, 3); banked(m, [-13.6, 11.6], [-13.6, 19.4], y, 0.26, 4); }); } // snow against the boards
  // masons' scaffold on the east wall: five lifts of planks
  const poles: V2[] = [[37.8, -8.4], [37.8, -5], [37.8, -1.6], [39.3, -8.4], [39.3, -5], [39.3, -1.6]]; for (const [x, z] of poles) d.cyl('galvanised', 0.03, 0.03, 13, [x, 9.6, z], { seg: 5, caps: false }); 
  [5.35, 7.2, 9.05, 10.9, 12.75].forEach((h, i) => { const z0 = i % 2 ? -5.1 : -8.5, z1 = i % 2 ? -1.5 : -4.9; b.shape((m) => m.box('castle_wood_b', [1.5, 0.07, z1 - z0], [38.55, h - 0.035, (z0 + z1) / 2]), { sight: false }); for (const z of [-8.4, -5, -1.6]) d.tube('galvanised', [[37.6, h - 0.1, z], [39.4, h - 0.1, z]], 0.025, { seg: 4 }); d.tube('galvanised', [[39.3, h + 1.0, z0], [39.3, h + 1.0, z1]], 0.022, { seg: 4 }); d.box('snow', [1.3, 0.035, 1.1], [38.6, h + 0.015, i % 2 ? -2.3 : -7.7]); }); [3.4, 5.35, 7.2, 9.05, 10.9].forEach((h, i) => scaffoldLadder(b, 'ladder' + i, i % 2 ? 38.2 : 38.9, i % 2 ? -5.1 : -4.9, h, [5.35, 7.2, 9.05, 10.9, 12.75][i], i % 2 ? 1 : -1)); b.prop('tool_chest', 39.0, 7.2, -1.9, -90); d.quad('tarpaulin#two', [39.35, 5.4, -1.6], [39.35, 5.4, -5], [39.35, 10.6, -5], [39.35, 10.9, -1.6]);
  // court
  b.solid(9.2, 0, -33, 36.8, y, -16.6, { floor: 'castle_floor_c', wall: better(b, 'walls') ? 'rock_b#ashlar' : 'snow_stone' }, { density: 2 });
  b.air(21.4, y, -36.4, 25.4, 11.6, -32.9, { wall: 'castle_stone', floor: 'castle_floor_c', ceil: 'castle_stone' }, { space: 'corridor', name: 'gate' }); b.prop('portcullis', 23.4, y + 1.9, -34.6, 0);
  b.prop('snowmobile', 19.6, y, -29.8, 170); b.prop('snowmobile', 17.6, y, -30.0, 184); b.prop('parked_car', 30.4, y, -27.2, 112, { color: 'black' }); b.prop('stone_well', 21.8, y, -23.6, 0); b.prop('log_pile', 34.9, y, -18.2, 0); b.prop('sledge', 32.4, y, -17.6, 80); b.prop('jerry_can', 16.6, y, -30.9, 10); b.prop('barrel_group', 11.0, y, -31.6, 0); b.prop('van', 34.6, y, -30.4, 4);
  b.shape((m) => { const pile = (x: number, z: number, rx: number, rz: number, h: number) => m.lathe('snow', [[1, 0], [0.8, 0.35], [0.45, 0.8], [0.01, 1]].map(([a, c]) => [a, c * h] as V2), [x, y - 0.02, z], { seg: 9 }); void pile; });
  for (const [x, z, a, s] of [[10.6, -18.4, 20, 0], [13.2, -17.4, 80, 0], [27.0, -31.9, 0, 0], [30, -32.1, 10, 0], [35.6, -23.4, 90, 0], [35.7, -21.0, 80, 0], [10.4, -24.0, 90, 0], [25.4, -17.3, 5, 0]]) { b.prop('snow_drift', x, y - 0.03, z, a, { look: Math.round(x * 3) % 4 }); void s; }
  // a snow carpet in the court with the used tracks left bare: footsteps go by these squares, outside.ts draws it with worn edges
  b.hull(() => b.shape((m) => { for (let i = 0; i < 26; i++) for (let k = 0; k < 15; k++) { const x = 9.7 + i * 1.04, z = -32.5 + k * 1.04, cx = x + 0.5, cz = z + 0.5; if (Math.abs(cx - 23.4) < 1.9 && cz < -20 || Math.abs(cz + 20.2 - (cx - 23) * 0.1) < 1.5 && cx > 11 || Math.abs(cx - 18.7) < 1.4 && cz > -21 || Math.hypot(cx - 21.8, cz + 23.6) < 1.9 || nz2(cx * 0.4, cz * 0.4, 8) > 0.45) continue; m.quad(nz2(cx, cz, 4) > 0 ? 'snow' : 'snow_b', [x, y + 0.03, z + 1.05], [x + 1.05, y + 0.03, z + 1.05], [x + 1.05, y + 0.03, z], [x, y + 0.03, z], { tess: 2 }); } }));
}
/** Swept across the ice by the boathouse people: a sledge road. Bare ice, so it takes no track. */
export const TRACK: V2[] = [[17, 49.6], [12, 41], [3, 33.5], [-5, 26.5], [-9.7, 20]];
function toTrack(x: number, z: number) { let bd = 1e9; for (let i = 1; i < TRACK.length; i++) { const a = TRACK[i - 1], c = TRACK[i], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); bd = Math.min(bd, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return bd; }
/** Snow lying on the lake: long low drifts across the wind, blown clear between them. Below zero is bare ice. */
export function drift(x: number, z: number): number {
  const u = x * 0.94 + z * 0.34, v = z * 0.94 - x * 0.34; let h = nz2(u * 0.045, v * 0.2, 11) * 0.34 + nz2(u * 0.16, v * 0.6, 12) * 0.1 + 0.05 + nz2(u * 0.5, v * 1.5, 13) * 0.06;
  const e = Math.max(Math.abs(x - 18) - 30, z - 54); h += sm(-6, 3, e) * 0.16; // it lies deeper at the edges
  h -= sm(3.2, 0.6, Math.hypot((x - 4.4) * 0.8, (z - 22) * 0.36)) * 0.4; // a clear streak to the dark rocks, for those who look
  const t = toTrack(x, z); h = mix(-0.08, h, sm(1.0, 1.9, t)) + Math.max(0, 1 - Math.abs(t - 1.75) / 0.6) * 0.11; return h - sm(0.02, 0.3, land(x, z)) * 0.6;
}
function lake(b: LevelBuilder) {
  const d = b.detail, R = new Rng(31);
  if (!better(b, 'ice')) b.shape((m) => { const s = 2.2; for (let x = -16; x < 52; x += s) for (let z = 11; z < 58; z += s) { if (land(x + s / 2, z + s / 2) > 0.5) continue; const xb = Math.min(52, x + s), zb = Math.min(58, z + s), U = (p: number, q: number): V2 => [(p * 0.9 + q * 0.42) / 4.1, (q * 0.9 - p * 0.42) / 4.1], t = 1.15 + nz2(x * 0.12, z * 0.12, 21) * 0.35; m.quad('ice_b#spec0.35', [x, 0.012, zb], [xb, 0.012, zb], [xb, 0.012, z], [x, 0.012, z], { uv: [U(x, zb), U(xb, zb), U(xb, z), U(x, z)], tint: t }); } });
  if (!better(b, 'snow')) ground(b, -16, 52, 12, 58, 1, drift, () => 'snow', () => false);
  const ice = better(b, 'ice'); // cracks run for the shore, with snow caught in them
  for (const [x, z, a, n] of [[14, 57, 1.9, 15], [30, 52, 2.5, 13], [-6, 47, 0.7, 12], [6, 40, 1.25, 11], [24, 36, 2.0, 9], [44, 40, 2.7, 9], [9, 29, 0.5, 8]] as number[][]) { let px = x, pz = z, q = a; const go = (k: number, w: number) => { for (let i = 0; i < k; i++) { const L = R.range(1.1, 2.4), c = px + Math.cos(q) * L, e = pz - Math.sin(q) * L, nx = Math.sin(q) * w, nz = Math.cos(q) * w; if (land(c, e) > 0.02 || c < -15.5 || c > 51.5 || e > 57.5) return; if (!ice) { d.quad('snow', [px - nx, 0.022, pz - nz], [px + nx, 0.022, pz + nz], [c + nx, 0.022, e + nz], [c - nx, 0.022, e - nz], { tess: 9, tint: 1.1 }); d.quad('snow', [px + nx, 0.021, pz + nz], [px - nx, 0.021, pz - nz], [c - nx, 0.021, e - nz], [c + nx, 0.021, e + nz], { tess: 9, tint: 1.1 }); } px = c; pz = e; q += R.range(-0.5, 0.5); if (w > 0.03 && R.chance(0.3)) { const s: [number, number, number] = [px, pz, q]; q += R.chance(0.5) ? 0.9 : -0.9; go(3, 0.022); [px, pz, q] = s; } } }; go(n, 0.045); }
  // reeds frozen in along the shore
  for (let i = 0; i < 46; i++) { const x = -15 + i * 1.42 + R.range(-0.5, 0.5); if (Math.abs(x + 9.7) < 3.4 || Math.abs(x - 2.6) < 2.2 || R.chance(0.22)) continue; let z = 24; while (z > 12 && land(x, z) < 0.05) z -= 0.25; z += R.range(0, 0.9); for (let k = 0; k < 11; k++) { const a = R.range(0, 6.3), q = R.range(0.05, 0.4), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, H = R.range(0.7, 1.55), lx = 0.16 * H + R.range(-0.18, 0.18), lz = R.range(-0.16, 0.16), yaw = R.range(0, 3.1), w = 0.013, cx = Math.cos(yaw) * w, cz = Math.sin(yaw) * w; d.quad('grass_dead#two', [X - cx, 0, Z - cz], [X + cx, 0, Z + cz], [X + lx + cx * 0.4, H, Z + lz + cz * 0.4], [X + lx - cx * 0.4, H, Z + lz - cz * 0.4], { tess: 9 }); if (k % 4 === 0) d.tube('fur', [[X + lx * 0.86, H * 0.86, Z + lz * 0.86], [X + lx * 1.05, H * 1.03, Z + lz * 1.05]], 0.022, { seg: 5 }); } }
  // the fishing hole by the hut
  d.cyl('hull_black', 0.24, 0.24, 0.01, [18.0, 0.022, 50.6], { seg: 12 }); for (let i = 0; i < 9; i++) { const a = i * 0.7; d.sphere('snow', [R.range(0.06, 0.12), 0.05, 0.09], [18.0 + Math.cos(a) * 0.33, 0.03, 50.6 + Math.sin(a) * 0.33], { seg: 6, rings: 3 }); }
}
function norm2(a: V3, c: V3): V2 { const x = c[0] - a[0], z = c[2] - a[2], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }

// ---------------------------------------------------------------- roofs, battlements, cable car
function roofs(b: LevelBuilder) {
  const d = b.detail;
  for (const x of [9.6, 14.5, 19, 23.5, 28]) buttress(b, x, 0, 1, 15.6, 0); for (const z of [-21.8, -26.8]) buttress(b, -1.4, z, 6, 15, -90, 0.9, 1.3);
  d.box(better(b, 'walls') ? 'rock_b#ashlar' : 'castle_stone', [19.4, 0.3, 0.3], [18.8, 17.9, 0.08], { bevel: 0.08 }); d.box(better(b, 'walls') ? 'rock_b#ashlar' : 'castle_stone', [9.6, 0.3, 0.3], [33, 16.5, 0.08], { bevel: 0.08 }); d.box(better(b, 'walls') ? 'rock_b#ashlar' : 'castle_stone', [11.7, 0.3, 0.3], [3.4, 18.6, 0.08], { bevel: 0.08 });
  crenel(b, 9.2, -0.22, 28.4, -0.22, 19.2, { base: 0.6, h: 0.75, clip: false }); b.hull(() => gable(b, 9.3, 28.3, -11.1, -0.9, 19.25, 25.2, 'x')); // the roofs in hull() are drawn by outside.ts
  crenel(b, -2.4, -0.22, 9.2, -0.22, 19.6, { clip: false }); crenel(b, -2.18, -9.4, -2.18, 0, 19.6, { clip: false }); crenel(b, 8.98, -9.4, 8.98, 0, 19.6, { clip: false }); spire(b, -1.6, 8.4, -8.8, -0.8, 19.6, 27.5, 0);
  crenel(b, -2.4, -9.6, 5.2, -9.6, 24.5, { clip: false }); crenel(b, -2.4, -16, 5.2, -16, 24.5, { clip: false }); crenel(b, -2.2, -16.2, -2.2, -9.4, 24.5, { clip: false }); crenel(b, 5.0, -16.2, 5.0, -9.4, 24.5, { clip: false }); spire(b, -1.6, 4.4, -15.4, -10.2, 24.5, 31.5, 0);
  b.hull(() => gable(b, -1.5, 9.2, -33.4, -16.2, 18, 24.2, 'z'));
  // keep
  for (const [x0, z0, x1, z1] of [[28.4, -9.62, 37.6, -9.62], [28.4, -15.98, 37.6, -15.98], [28.62, -16.2, 28.62, -9.4], [37.38, -16.2, 37.38, -9.4]]) crenel(b, x0, z0, x1, z1, 27, { clip: false }); spire(b, 29.4, 36.6, -15.2, -10.4, 27, 36.5, 0);
  for (const [x, yy] of [[31.2, 23.2], [34.8, 23.2], [33, 20.6]]) { d.quad('candle_wax#glow', [x - 0.22, yy, -9.38], [x + 0.22, yy, -9.38], [x + 0.22, yy + 1.3, -9.38], [x - 0.22, yy + 1.3, -9.38], { tint: 0.5 }); d.box('castle_stone', [0.7, 0.14, 0.24], [x, yy - 0.08, -9.35], { bevel: 0.03 }); d.box('hull_black', [0.03, 1.3, 0.04], [x, yy + 0.65, -9.36]); }
  turret(b, -2.2, 0, 14.5, 22.4, 1.5, { lit: [20], roof: 5 }); turret(b, 37.6, 0, 13, 19.8, 1.35, { roof: 4.4 }); turret(b, 9.2, 0.1, 18, 22.6, 0.9, { roof: 3.6 }); turret(b, 28.4, 0.1, 18, 22.6, 0.9, { roof: 3.6 }); turret(b, 38.4, -36, 9, 15, 1.5, {}); turret(b, 37.6, -16.2, 22, 29.5, 1.1, { roof: 5 });
  // terrace over the library, and the cable terrace to the south
  crenel(b, 9.2, -16.38, 28.4, -16.38, Y3); crenel(b, 9.42, -16.2, 9.42, -11.2, Y3, { base: 1.1 });
  crenel(b, 28.4, -0.22, 32.2, -0.22, Y3); crenel(b, 37.38, -9.4, 37.38, 0, Y3); crenel(b, 28.62, -9.4, 28.62, -0.2, Y3, { base: 1.1 });
  b.prop('satellite_dish', 11.4, Y3, -12.8, 40); b.prop('crate_stack', 13.2, Y3, -11.9, 0); const blown = () => { b.prop('snow_drift', 16.5, Y3 - 0.05, -11.9, 0, { look: 1, blown: true }); b.prop('snow_drift', 21.5, Y3 - 0.05, -15.6, 5, { look: 2, blown: true }); };
  if (b.outer.fine) { b.hull(blown); heap(b, 16.4, Y3, -11.2, 180, 4.6, 1.75, 0.46, 1); heap(b, 21.3, Y3, -16.2, 0, 5.2, 1.7, 0.5, 4); } else blown();
  brazier(b, 25.8, Y3, -13.8); b.prop('log_pile', 27.4, Y3, -15.5, 0);
  // cable car station: timber roof on posts, the wheel, and the car hanging out over the drop
  for (const [x, z] of [[32.4, -0.4], [36.9, -0.4], [32.4, -4.6], [36.9, -4.6]]) { d.box('castle_beam', [0.24, 3.4, 0.24], [x, Y3 + 1.7, z], { bevel: 0.02 }); d.collide([0.24, 3.4, 0.24], [x, Y3 + 1.7, z]); } b.hull(() => gable(b, 31.8, 37.5, -5.2, 0.7, Y3 + 3.35, Y3 + 5.1, 'z', { mat: 'castle_wood', ends: 'castle_wood_c' })); d.quad('castle_wood', [31.8, Y3 + 3.33, -5.2], [37.5, Y3 + 3.33, -5.2], [37.5, Y3 + 3.33, 0.7], [31.8, Y3 + 3.33, 0.7]);
  d.cyl('painted_metal_green', 0.85, 0.85, 0.14, [34.65, Y3 + 2.9, -3.7], { seg: 18 }); d.cyl('hull_black', 0.1, 0.1, 3.2, [34.65, Y3 + 1.6, -3.7], { seg: 7 }); b.prop('control_desk', 33.0, Y3, -4.0, 90); b.prop('cable_car', 34.65, Y3 + 0.02, 1.5, 0);
  for (const s of [-0.85, 0.85]) d.tube('hull_black', sag([34.65 + s, Y3 + 2.92, -3.7], [34.65 + s * 1.5 + 10, 7, 70], 3.4, 14), 0.03, { seg: 4 });
  // wires stapled to the stone, 1950s work
  d.tube('hull_black', sag([9.4, 16.8, -11.5], [28.2, 19.2, -11.4], 0.5, 10), 0.012, { seg: 3 });
  for (const [i, [x, yy]] of [[14, 17.6], [21, 17.6], [25.5, 17.6], [31, 16.2]].entries()) b.prop('icicles', x, yy, 0.09, 0, { look: i % 3 });
}
export function brazier(b: LevelBuilder, x: number, y: number, z: number) {
  const d = b.detail; d.lathe('rust_metal', [[0.2, 0.5], [0.3, 0.55], [0.38, 0.95]], [x, y, z], { seg: 10 }); d.lathe('rust_metal', [[0.18, 0.52], [0.34, 0.95]], [x, y, z], { seg: 10, inside: true }); d.cyl('embers#glow', 0.34, 0.34, 0.03, [x, y + 0.88, z], { seg: 10 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; d.tube('rust_metal', [[x + Math.cos(a) * 0.36, y, z + Math.sin(a) * 0.36], [x + Math.cos(a) * 0.2, y + 0.6, z + Math.sin(a) * 0.2]], 0.02, { seg: 4 }); } b.clipBox([0.6, 0.95, 0.6], [x, y + 0.47, z], 0, { surface: 'metal', sight: false });
}

// ---------------------------------------------------------------- light
function lights(b: LevelBuilder) {
  const FIRE: V3 = [1, 0.5, 0.18], WARM: V3 = [1, 0.72, 0.42];
  b.light({ id: 'moon', type: 'sun', pos: [0, 0, 0], dir: [0.62, -0.62, -0.5], color: [0.5, 0.63, 0.92], power: 0.13, breakable: false });
  // fires: the animated layer
  const fire = (id: string, x: number, y: number, z: number, p: number, realAt?: [number, number, number, number]) => b.light({ id, pos: [x, y, z], color: FIRE, power: p, radius: 0.35, flash: true, group: 'fire', breakable: false, ...(realAt && { realAt, real: 0.45 }) });
  fire('fire_hall', 16.75, Y1 + 0.7, -9.0, 26); fire('fire_kitchen', 17.7, Y0 + 0.6, -9.0, 13); fire('fire_braz', 25.8, Y3 + 1.2, -13.8, 7); fire('fire_bed', 8.0, Y2 + 0.5, -5.2, 9); fire('fire_valet', 31.3, Y2 + 0.6, -5.6, 2.2, [31.6, Y2 + 0.5, -5.6, 0.12]); // the finer stove is closed: from within, its light came out only through the back, onto the wallpaper
  // hall
  b.light({ id: 'chand', pos: [CHAND[0], CHAND[1] - 0.2, CHAND[2]], color: WARM, power: 15, radius: 0.5, breakable: false });
  b.dynProp('chand', 'chandelier_iron', CHAND[0], CHAND[1] - 0.6, CHAND[2], 20, {}, false);
  b.light({ id: 'chand2', pos: [21.25, 13.0, -5.6], color: WARM, power: 9, radius: 0.5, breakable: true, hitR: 0.5 }); chandelier(b, 21.25, 13.0, -5.6);
  for (const x of [14.9, 18.6]) b.light({ id: 'cand' + x, pos: [x, Y1 + 1.35, -5.6], color: [1, 0.62, 0.28], power: 1.4, group: 'glow', breakable: false, radius: 0.12, range: 6 });
  b.lamp('sconce', 26.0, Y1 + 1.9, -1.22, { group: 'mains', yaw: 180, id: 'screens', power: 2.4, breakable: false, range: 9 });
  // robing room, stairs, long gallery
  b.lamp('table', 6.4, Y1 + 0.43, -3.6, { group: 'mains', id: 'robe', power: 5 }); b.light({ id: 'robe2', pos: [1.6, Y1 + 2.6, -3.2], color: WARM, power: 1.6, breakable: false, group: 'glow', range: 8 });
  const S = (id: string, x: number, y: number, z: number, yaw: number, p = 3, breakable = true) => b.lamp('sconce', x, y, z, { id, yaw, power: p, group: 'mains', breakable, range: 12 });
  S('w0', 7.98, Y0 + 1.9, -12.9, -90, 2.8, false); S('w1', 7.98, Y1 + 1.9, -11.5, -90, 2.6); S('w2', 7.98, Y2 + 1.9, -11.6, -90, 2.4); S('e0', 28.82, Y0 + 1.9, -14.4, 90, 2.6, false); S('e1', 31.18, Y1 + 1.9, -13.2, -90, 2.6); S('e2', 31.18, Y2 + 1.9, -13.4, -90, 2.8, false); S('e3', 28.82, Y3 + 1.9, -11.0, 90, 2.0, false);
  S('lg1', 12.1, Y1 + 1.9, -11.22, 180, 3); S('lg2', 18.7 + 1.9, Y1 + 1.9, -11.22, 180, 3); S('lg3', 26.9 - 1.6, Y1 + 1.9, -15.38, 0, 2.4);
  b.lamp('cage', 33.0, 11.7 - 0.2, -5.0, { group: 'mains', id: 'guardroom', power: 5 });
  // below stairs
  b.lamp('bulb', 13.5, 6.2, -12.2, { group: 'mains', id: 'sp1', power: 3.0 }); b.lamp('bulb', 23.8, 6.2, -12.2, { group: 'mains', id: 'sp2', power: 3.0 }); b.lamp('bulb', 22.4, 6.9, -7.6, { group: 'mains', id: 'k1', power: 4.6, range: 14 }); b.lamp('bulb', 14.4, 6.9, -3.4, { group: 'mains', id: 'k2', power: 3.4, range: 13 }); b.light({ id: 'cellar', pos: [8.95, Y0 + 1.25, -5.25], color: [1, 0.62, 0.28], power: 3.6, breakable: true, hitR: 0.2 }); b.lamp('bulb', 17, 6.2, -15.2, { group: 'mains', id: 'larder', power: 2.4, breakable: false, range: 8 }); b.lamp('cage', 33.2, 6.95, -4.6, { group: 'mains', id: 'boots', power: 5.5, breakable: false });
  b.lamp('cage', 4, 7.2, -29.0, { group: 'mains', id: 'crypt', power: 5 }); b.lamp('lantern', 4.4, Y0 + 1.0, -23.9, { id: 'crypt2', power: 2.4 });
  // chapel: two candle stands by the altar, a red sanctuary lamp, the priest's lamp (off)
  b.light({ id: 'altar', pos: [4, Y1 + 1.9, -30.7], color: [1, 0.62, 0.28], power: 6, radius: 0.5, breakable: false, group: 'glow', range: 16 }); for (const [x, z] of [[0.75, -21.0], [7.45, -19.4]]) b.light({ id: 'nave' + x, pos: [x, Y1 + 1.75, z], color: [1, 0.62, 0.28], power: 1.3, radius: 0.2, breakable: false, group: 'glow', range: 7 });
  // the moon through the west windows: colour on the floor and on the far wall
  [[-19.3, [0.24, 0.4, 1]], [-24.3, [1, 0.3, 0.2]], [-29.3, [0.3, 0.48, 1]]].forEach(([z, c], i) => b.light({ id: 'glass' + i, type: 'spot', pos: [-4.6, 16.9, (z as number) + 0.8], dir: [0.66, -0.66, -0.12], angle: 24, color: c as V3, power: 46, radius: 0.25, breakable: false, group: 'glass', range: 22 }));
  b.light({ id: 'priest', pos: [7.2, Y1 + 2.75, -24.8], color: [1, 0.3, 0.14], power: 1.2, on: false, breakable: false });
  // upstairs
  b.lamp('banker', 13.75, Y2 + 0.77, -13.3, { group: 'mains', id: 'desk', yaw: 90, power: 6 }); b.lamp('table', 20.3, Y2 + 0.6, -14.92, { group: 'mains', id: 'lib2', power: 4.4, breakable: false }); b.light({ id: 'libglow', pos: [16.8, 15.6, -13.6], color: WARM, power: 2.2, radius: 0.4, breakable: false, group: 'glow', range: 11 });
  b.lamp('table', 7.2, Y2 + 0.6, -7.42, { group: 'mains', id: 'bed', power: 4.4 }); b.lamp('bulb', 26.2, 15.9, -13.2, { group: 'mains', id: 'landing', power: 2.6, breakable: false }); b.lamp('desk', 33.2, Y2 + 0.75, -8.75, { group: 'mains', id: 'valet', power: 4.2, real: 0.4 }); b.light({ id: 'gal', pos: [27.6, Y2 + 2.0, -6.8], color: WARM, power: 1.0, breakable: false, group: 'glow', range: 9 });
  // outside: iron lanterns along the front, dark over the rocks
  for (const [i, x, y, p] of [[1, 12.3, 7.0, 5], [2, 21.3, 7.0, 5], [3, 28.9, 6.9, 5], [4, 36.4, 6.9, 5]]) b.lamp('sconce', x, y, 0.02, { id: 'wall' + i, yaw: 0, power: p * 1.6, range: 12, arm: 0.55, color: [1, 0.6, 0.27] });
  b.lamp('cage', 32.4, 6.7, 0.02, { group: 'mains', id: 'postern', power: 7 }); b.lamp('lantern', -7.4, 1.415, 18.2, { id: 'boat', power: 4 }); b.light({ id: 'balcony', pos: [4.2, Y2 + 2.75, 0.5], color: WARM, power: 1.4, breakable: true, hitR: 0.2 });
  b.lamp('street', 14.4, Y1, -23.4, { id: 'court1', yaw: 90, power: 30 }); b.lamp('street', 32.6, Y1, -22.4, { id: 'court2', yaw: -90, power: 26 }); b.lamp('sconce', 17.4, Y1 + 2.3, -16.62, { group: 'mains', yaw: 180, id: 'courtdoor', power: 3 }); b.lamp('cage', 34.65, Y3 + 3.3, -2.4, { id: 'station', power: 4.5 });
}
export function chandelier(b: LevelBuilder, x: number, y: number, z: number) { b.prop('chandelier_iron', x, y - 0.6, z, 20, { noshadow: true }); chain(b.noshadow, 'hull_black', [x, y + 0.4, z], [x, 18.2, z], { link: 0.16, r: 0.024 }); }

// ---------------------------------------------------------------- marks
function marks(b: LevelBuilder) {
  const m = (n: string, x: number, y: number, z: number, yaw = 0) => b.mark(n, x, y, z, yaw);
  m('start', 14.6, 0, 52, 4);
  // kings
  m('seat', SEAT[0], SEAT[1], SEAT[2], -90); m('robe_wait', 2.4, Y1, -4.6, -70); m('robe_wait2', 2.4, Y1, -4.6, -100); m('robe_mirror', 5.6, Y1, -7.4, 30); m('desk', 12.65, Y2, -13.9, -90); m('decanter', 22.2, Y2, -13.9, 200); m('pray', 4, Y1, -27.6, 0); m('confess', 7.2, Y1, -24.2, 0); m('window', 1.4, Y1, -24.3, 90); m('watch', 5.4, Y2, -4.6, 160); m('balcony', 4.2, Y2, 1.35, 180); m('balcony2', 4.2, Y2, 1.35, 180); m('bedside', 5.6, Y2, -7.0, 0);
  // staff
  m('valet_robe', 7.2, Y1, -8.0, 30); m('valet_lib', 10.6, Y2, -14.0, -90); m('valet_hall', 11.2, Y1 + 0.18, -3.4, -70); m('valet_room', 33.6, Y2, -7.55, 0); m('cook_range', 25.9, Y0, -6.4, -90); m('cook_table', 22.6, Y0, -4.4, 180); m('cook_hearth', 17.7, Y0, -8.4, 0); m('stew_side', 11.0, Y1 + 0.18, -2.3, 180); m('stew_pour', 12.4, Y1 + 0.18, -4.55, 0); m('stew_rack', 6.3, Y0, -7.75, 0); m('stew_table', 8.4, Y0, -4.25, 0); m('stew_kitchen', 18.6, Y0, -3.6, 0);
  // guards
  m('p_boat', -7.6, 0.15, 15.6, 90); m('p_mid', 7, 0.85, 13.2, 180); m('p_rocks', 0, 0.6, 14.2, 0); m('p_far', 26, 2.3, 8.7, 160); m('p_post', 32.4, 3.55, 1.5, 180);
  m('b_table', 34.9, Y0, -4.3, 90); m('b_door', 32.4, Y0, -2.0, 180); m('b_lobby', 30, Y0, -11.0, 0); m('b_pass', 21.6, Y0, -12.2, 90);
  m('h_door', 26.4, Y1, -8.6, 90); m('h_screen', 25.6, Y1, -3.0, 60); m('h_gal', 20.0, Y1, -13.3, 90); m('h_west', 10.6, Y1, -13.2, 90); m('h_court', 18.7, Y1, -14.6, 0);
  m('r_lobby', 6.4, Y2, -12.6, 180); m('r_lib', 16.4, Y2, -13.0, 180); m('r_landing', 26.4, Y2, -13.2, 90); m('r_east', 30, Y2, -11.4, 180);
  m('c_gate', 23.4, Y1, -31.6, 180); m('c_car', 27.6, Y1, -24.6, -110); m('c_well', 19.4, Y1, -22.0, 60); m('c_sled', 19.0, Y1, -28.0, 0);
  m('s_braz1', 25.0, Y3, -13.4, -100); m('s_braz2', 26.4, Y3, -14.6, 60); m('s_west', 11.8, Y3, -14.6, 20); m('s_mid', 19.0, Y3, -14.6, 0); m('s_cable', 30.6, Y3, -1.0, 180); m('s_cable2', 33.6, Y3, -6.6, 200); m('s_wheel', 35.6, Y3, -1.3, 180);
  m('y_iron', 6.4, Y0, -14.9, 180); m('y_stair', 5.6, Y0, -10.6, -90); m('y_chair', 5.3, Y0, -14.6, -140); m('y_in', 5.2, Y0, -17.9, 180); m('y_deep', 2.8, Y0, -28.2, 180); m('y_tomb', 4.6, Y0, -20.0, 0); m('king_bolt', 3.4, Y0, -29.4, -160);
  m('flee_kitchen', 25.6, Y0, -2.4, 90); m('flee_guard', 31.4, Y1, -6.2, 90); m('flee_chapel', 1.2, Y1, -30.0, -90); m('flee_east', 29.8, Y2, -8.0, 0);
  m('nav_court', 23, Y1, -22, 0); m('nav_chapel', 4, Y1, -20, 0); m('nav_crypt', 4, Y0, -19, 0); m('nav_scaf', 38.6, 3.5, 2, 0);
}
