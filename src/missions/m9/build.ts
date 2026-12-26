/** The rig as space: hull, rooms, decks, ladders. The plan is in plan.ts. */
import type { LevelBuilder, VolMats, VolOpts } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { A, B, C, D, H, K, L, LEGS, ROOF, S, U, WELL } from './plan';
import { CHQ, DOOR, CLAD, DECK, DECKB, FOIL, G, GY, HELI, INNER, MODULE, PAINT, PANEL, WALL, Y, beam, deck, ladder, line, rail, strut } from './kit';

const none = { wall: 'none', floor: 'none', ceil: 'none' };
export function build(b: LevelBuilder) {
  b.exposure = 1.9; b.ambient = [0.0016, 0.0022, 0.003]; b.sky = [0.006, 0.0085, 0.0125]; b.density = 4; b.detail.tess = 1.1;
  outside(b); hull(b); quarters(b); tops(b); ducts(b); decks(b); ways(b);
}

/** Air round the rig in three layers; sound reaches the rooms only through doors and openings (`porch`). */
function outside(b: LevelBuilder) {
  const o: VolOpts = { sky: true, space: 'outdoor', density: 2, apart: true, porch: true }; b.air(-16, -2, -6, 52, 11, 34, none, { ...o, name: 'under the deck' }); b.air(-16, 11, -6, 52, 25, 34, none, { ...o, name: 'weather deck' }); b.air(-16, 25, -6, 52, 58, 34, none, { ...o, name: 'derrick' });
}
const steel = (floor = DECK, wall = INNER): VolMats => ({ wall, floor, ceil: wall === INNER ? FOIL : PAINT });
/** Door to the open air. */
const outer = (b: LevelBuilder, ...a: Parameters<LevelBuilder['door']>) => { const d = b.door(...a); b.vols[b.vols.length - 1].o.porch = true; return d; };
const SD = { mat: DOOR, metal: true, frame: GY, floor: DECK } as const;

function hull(b: LevelBuilder) {
  b.solid(0, 10.4, 0, 40, B, 30, { wall: WALL, floor: DECK, ceil: PAINT }, { density: 2.5 });
  const room = (n: string, x0: number, z0: number, x1: number, z1: number, m: VolMats, space: VolOpts['space'] = 'garage', y1 = 14.8) => b.air(x0, A, z0, x1, y1, z1, m, { name: n, space });
  // substructure and moon pool: one tall hall from the machine deck to under the drill floor, open below
  b.solid(7, B, 7, 21, D, 21, { wall: CLAD, floor: CHQ, ceil: PAINT }, { density: 3 });
  room('moon pool', 8, 8, 20, 20, steel(CHQ, PAINT), 'hangar', 18.6); b.air(10.5, 10.3, 10.5, 17.5, A, 17.5, { wall: PAINT, floor: 'none' }, { porch: true, name: 'moon pool mouth', space: 'hangar' }); b.air(13.3, 18.5, 13.3, 14.7, D, 14.7, { wall: PAINT }, { porch: true, name: 'rotary hole', damp: 3 });
  room('shale shakers', 8, 1, 20, 7, steel(DECKB)); room('mud pits', 22, 1, 32.5, 11, steel(DECKB)); room('mud pumps', 22, 12, 32.5, 20, steel(DECKB)); room('fan room', 33, 1, 39, 9.2, steel()); room('generator room', 33, 10.8, 39, 20, steel()); room('machine corridor', 1, 21, 39, 22.8, steel(), 'corridor', 13.9); room('store', 4.2, 13, 7.4, 20.4, steel(), 'smallroom', 13.9);
  // stair to the weather deck in the west, under its own little house
  b.solid(0.8, B, 13.4, 3.4, 18.1, 21.2, { wall: WALL, floor: DECK }); b.air(1, A, 13.6, 3.2, 17.9, 21, steel(), { name: 'west stair', space: 'stairwell' }); b.solid(1, A, 13.6, 3.2, B, 15.3, steel()); b.stairs(2.1, A, 20.8, 0, 2.2, B - A, 5.5, { mat: 'tread_plate', side: WALL, solid: true });
  outer(b, 'd_west', 3.3, B, 14.4, 'z', { ...SD, wall: 0.24, hinge: 'hi' });
  // doors of the machine deck
  const gap = (x: number, z: number, axis: 'x' | 'z', w: number, t: number, h = 2.1) => b.opening(x, A, z, axis, w, h, t, { wall: GY, floor: DECKB, ceil: GY });
  b.door('d_shake', 12, A, 7.5, 'x', { ...SD, wall: 1 }); b.door('d_moon', 17, A, 20.5, 'x', { ...SD, wall: 1 }); gap(21, 4, 'z', 1.5, 2.04); b.door('d_pf', 32.75, A, 4, 'z', { ...SD, wall: 0.5 }); b.door('d_pp', 27, A, 11.5, 'x', { ...SD, wall: 1 }); b.door('d_pump', 27, A, 20.5, 'x', { ...SD, wall: 1 }); b.door('d_gp', 32.75, A, 18.6, 'z', { ...SD, wall: 0.5, hinge: 'hi' }); b.door('d_gen', 36, A, 20.5, 'x', { ...SD, wall: 1 }); b.door('d_store', 5.8, A, 20.7, 'x', { ...SD, wall: 0.6 });
  // louvres high in the walls: gas passes, men do not
  const louvre = (x: number, y: number, z: number, axis: 'x' | 'z', t: number) => { b.opening(x, y, z, axis, 1.4, 0.7, t, { wall: GY, floor: GY, ceil: GY }, { damp: 2 }); const r = axis === 'x' ? 0 : Math.PI / 2; for (const s of [-1, 1]) b.detail.at([x + (axis === 'z' ? s * (t / 2 - 0.02) : 0), y + 0.35, z + (axis === 'x' ? s * (t / 2 - 0.02) : 0)], [0, r, 0], () => { for (let i = 0; i < 6; i++) b.detail.box('galvanised', [1.4, 0.012, 0.1], [0, -0.29 + i * 0.115, 0], { rot: [0.7, 0, 0], tess: 9 }); }); b.clipBox(axis === 'x' ? [1.4, 0.7, 0.1] : [0.1, 0.7, 1.4], [x, y + 0.35, z], 0, { sight: false, surface: 'metal' }); };
  louvre(16.5, 13.6, 7.5, 'x', 1.02); louvre(24.4, 13.6, 11.5, 'x', 1.02);
}

function quarters(b: LevelBuilder) {
  b.solid(27, B, 2, 39, C, 22, { wall: MODULE, floor: DECK, ceil: WALL }, { density: 3 });
  const lino = 'linoleum', cream = PANEL, room = (n: string, x0: number, z0: number, x1: number, z1: number, m: VolMats, space: VolOpts['space'] = 'smallroom') => b.air(x0, B, z0, x1, 17.9, z1, { ceil: 'ceiling_tile', ...m }, { name: n, space });
  room('quarters corridor', 30.2, 2.2, 31.8, 21.8, { wall: cream, floor: lino }, 'corridor'); room('cinema', 32, 2.2, 38.8, 9.2, { wall: 'wall_partition', floor: 'carpet_office_b' }, 'office'); room('mess', 32, 10.8, 38.8, 17.4, { wall: cream, floor: 'linoleum_b' }, 'office'); room('galley', 32, 17.6, 38.8, 21.8, { wall: 'bathroom_tile', floor: 'linoleum_b' }); room('cabin', 27.2, 2.2, 30, 9, { wall: 'wall_partition', floor: lino }); room('drying room', 27.2, 17.4, 30, 21.8, steel());
  const D0 = { mat: 'painted_door', frame: 'painted_door_b', floor: lino } as const;
  b.door('d_cabin', 30.1, B, 6, 'z', D0); b.door('d_cine', 31.9, B, 4, 'z', { ...D0, hinge: 'hi' }); b.door('d_mess', 31.9, B, 13, 'z', { ...D0, glass: true }); b.door('d_dryi', 30.1, B, 20.4, 'z', D0); b.opening(35.4, B, 17.5, 'x', 1.4, 2.1, 0.24, { wall: cream, floor: 'linoleum_b', ceil: cream });
  outer(b, 'd_dry', 27.1, B, 19.2, 'z', { ...SD, wall: 0.24 }); outer(b, 'd_north', 31, B, 2.1, 'x', { ...SD, wall: 0.24, hinge: 'hi' }); outer(b, 'd_emerg', 38.9, B, 6.3, 'z', { ...SD, wall: 0.24, locked: true, guardsUse: false, shut: false });
  // stair to the control room
  b.solid(27, C, 2, 37.4, ROOF, 15.6, { wall: MODULE, floor: DECK, ceil: WALL }, { density: 3 });
  b.air(27.2, B, 9.2, 28.8, 19.2, 17.2, { wall: cream, floor: lino, ceil: 'ceiling_tile' }, { name: 'quarters stair', space: 'stairwell' }); b.air(27.2, B, 9.2, 28.8, 22.6, 15.42, { wall: cream, floor: lino, ceil: 'ceiling_tile' }, { name: 'quarters stair', space: 'stairwell' }); b.solid(27.2, B, 9.2, 28.8, C, 10.75, { wall: cream, floor: lino }); b.stairs(28, B, 16.1, 0, 1.6, C - B, 5.35, { mat: 'tread_plate', side: cream });
  b.opening(29.5, B, 16.5, 'z', 1.1, 2.1, 1.42, { wall: cream, floor: lino, ceil: cream });
  b.air(29, C, 9.2, 37.2, 22.6, 15.4, { wall: cream, floor: lino, ceil: 'ceiling_tile' }, { name: 'radio room', space: 'office' }); b.opening(28.9, C, 9.95, 'z', 1.3, 2.3, 0.22, { wall: cream, floor: lino, ceil: cream });
  b.air(27.4, C, 2.4, 37.2, 22.6, 8.8, { wall: 'office_panel_b', floor: 'raised_floor', ceil: 'ceiling_tile' }, { name: 'control room', space: 'office' }); b.door('d_ctrl', 33, C, 9, 'x', { ...D0, wall: 0.4, glass: true }); outer(b, 'd_terr', 35, C, 15.5, 'x', { ...SD, wall: 0.24 });
  // windows of the control room on the derrick, sloping out a little
  for (const z of [3.7, 5.6, 7.5]) { b.opening(27.2, C + 1.0, z, 'z', 1.7, 1.25, 0.42, { wall: GY, floor: GY, ceil: GY }, { damp: 6 }); b.detail.quad('glass_rain#blend#two#op0.35#spec0.8', [27.08, C + 1, z - 0.85], [27.08, C + 1, z + 0.85], [27.08, C + 2.25, z + 0.85], [27.08, C + 2.25, z - 0.85], { tess: 3 }); b.clipBox([0.05, 1.25, 1.7], [27.08, C + 1.62, z], 0, { surface: 'glass', sight: false }); }
}

// Stairs: the top must not lie 8 to 20 cm past a multiple of 0.35, or the men's route network breaks on the lip of the ramp
function tops(b: LevelBuilder) {
  // drill floor: wind walls with gaps for the stair and the V-door; the driller's cabin hangs outside
  const w = (x0: number, z0: number, x1: number, z1: number, h = 3.4) => b.solid(x0, D, z0, x1, D + h, z1, { wall: CLAD, floor: Y, ceil: Y }, { density: 3 });
  w(7, 7, 21, 7.14); w(7, 7, 7.14, 21); w(20.86, 11.6, 21, 14); w(20.86, 15.4, 21, 21); w(7, 20.86, 12.7, 21); w(15.3, 20.86, 21, 21);
  b.solid(20.86, D - 0.3, 7, 24.6, 21.8, 11.6, { wall: CLAD, floor: DECK, ceil: WALL }, { density: 3 }); b.air(21, D, 7.2, 24.4, 21.6, 11.4, { wall: INNER, floor: DECK, ceil: PAINT }, { name: 'doghouse', space: 'smallroom' }); b.opening(20.93, D, 10.6, 'z', 1.0, 2.1, 0.2, { wall: GY, floor: DECK, ceil: GY }, { porch: true }); b.opening(20.93, D + 1.0, 8.7, 'z', 2.2, 1.1, 0.2, { wall: GY, floor: GY, ceil: GY }, { porch: true, damp: 4 }); b.clipBox([0.05, 1.1, 2.2], [20.93, D + 1.55, 8.7], 0, { surface: 'glass', sight: false }); b.detail.quad('glass_rain#blend#two#op0.35#spec0.8', [20.93, D + 1, 7.6], [20.93, D + 1, 9.8], [20.93, D + 2.1, 9.8], [20.93, D + 2.1, 7.6]);
  for (const z of [7.4, 11.2]) strut(b.detail, Y, [24.2, D, z], [21, 16, z], 0.16);
  // helideck: an octagon of plate on struts over the quarters
  const hx = 34, hz = 4, R = 8, q = 3.31, M = { wall: Y, floor: HELI, ceil: PAINT }; b.solid(hx - q, H - 0.35, hz - R, hx + q, H, hz + R, M, { density: 2.5 }); b.solid(hx - R, H - 0.35, hz - q, hx + R, H, hz + q, M, { density: 2.5 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p: V3 = [hx + sx * q, H, hz + sz * q], u: V3 = [hx + sx * R, H, hz + sz * q], v: V3 = [hx + sx * q, H, hz + sz * R], tri = sx * sz > 0 ? [p, v, u] : [p, u, v]; b.shape((m) => { m.tri(HELI, tri[0], tri[1], tri[2]); const lo = (a: V3): V3 => [a[0], a[1] - 0.35, a[2]]; m.tri(PAINT, lo(tri[0]), lo(tri[2]), lo(tri[1])); m.quad(Y, lo(tri[1]), lo(tri[2]), tri[2], tri[1]); }, { surface: 'metal' }); }
  for (const [x, z] of [[28.2, 3], [28.2, 12], [36.6, 3], [36.6, 12.6]]) if (z < 12) strut(b.detail, Y, [x, ROOF, z], [x, H - 0.35, z], 0.22); for (const [x, z] of [[41, 1.5], [41, 6.5]]) strut(b.detail, Y, [39, 18.5, z], [x, H - 0.35, z], 0.26); for (const x of [31.5, 36.5]) strut(b.detail, Y, [x, 18.5, 2], [x, H - 0.35, -3], 0.26);
}

function ducts(b: LevelBuilder) {
  // from the trunk over the sea into the fan room
  b.solid(36.6, S, 7.1, 38.8, 10.4, 9.1, { wall: 'galvanised', ceil: 'galvanised' }); b.solid(36.5, A, 7.1, 39, 14.8, 9.2, { wall: 'galvanised', floor: 'galvanised' });
  const v = { wall: 'vent_metal', floor: 'vent_metal', ceil: 'vent_metal' }, O: VolOpts = { space: 'vent', name: 'vent', damp: 1, density: 5 }; b.air(37.3, S + 0.1, 7.6, 38.5, 12.3, 8.6, v, O); b.opening(36.96, S + 0.1, 8.1, 'z', 1, 1, 0.74, v, { ...O, porch: true }); b.opening(36.9, A, 8.1, 'z', 1, 1, 0.82, v, O);
  b.grate('g_trunk', [36.57, S + 0.6, 8.1], [-1, 0, 0]); b.grate('g_plenum', [36.47, A + 0.5, 8.1], [-1, 0, 0]);
  // from the fan room up into the duct
  b.air(33.4, A, 9.5, 34.6, U + 1, 10.5, v, O); b.opening(34, A, 9.36, 'x', 1, 1, 0.34, v, O); b.grate('g_riser', [34, A + 0.5, 9.17], [0, 0, -1]);
  b.duct([[34, U, 10], [31, U, 10], [31, U, 5.4]]); b.duct([[31, U, 6], [35.6, U, 6]]); b.duct([[31, U, 10], [31, U, 19.4], [28.6, U, 19.4]]); b.duct([[31, U, 14], [35, U, 14]]);
  for (const [id, x, z] of [['g_cine', 35.6, 6], ['g_mess', 35, 14], ['g_dry', 28.6, 19.4]] as const) { b.air(x - 0.5, 17.9, z - 0.5, x + 0.5, U, z + 0.5, v, O); b.grate(id, [x, 17.9, z], [0, -1, 0]); }
  b.air(30.5, U + 1, 4.9, 31.5, C, 5.9, v, O); b.grate('g_ctrl', [31, C - 0.02, 5.4], [0, 1, 0], [0.98, 0.98], 'vent_grate_b');
}

function decks(b: LevelBuilder) {
  const d = b.detail;
  // legs, braces
  for (const [x, z] of LEGS) { b.shape((m) => m.cyl(PAINT, 2.6, 2.6, 13, [x, 4, z], { seg: 24, caps: false, tess: 1.4 }), { surface: 'metal' }); }
  for (const z of [4, 26]) line(d, PAINT, [[6.4, 3.4, z], [33.6, 3.4, z]], 0.55, false); for (const x of [4, 36]) line(d, PAINT, [[x, 3.4, 6.4], [x, 3.4, 23.6]], 0.55, false); for (const z of [4, 26]) { line(d, PAINT, [[6.2, 4, z], [19.5, 10.4, z]], 0.32, false); line(d, PAINT, [[33.8, 4, z], [20.5, 10.4, z]], 0.32, false); }
  // boat landing: timbers and grating, awash
  deck(b, -7.5, 15, -2, 19, L, { beam: 0.3 }); for (const x of [-7.4, -2.1]) for (const z of [15.1, 18.9]) strut(d, PAINT, [x, -3, z], [x, L + 0.9, z], 0.3); for (const z of [15.2, 18.8]) strut(d, PAINT, [-2.1, L - 0.3, z], [1.9, 5.4, z === 15.2 ? 23.6 : 24.2], 0.24); strut(d, PAINT, [-7.3, L, 15.05], [-4, S - 0.2, 14.4], 0.2); for (let i = 0; i < 6; i++) d.box('rust_metal_b', [0.3, 2.2, 0.26], [-7 + i * 0.95, 0.7, 19.14], { bevel: 0.03 });
  // spider deck round the moon pool, the walks to landing, west ladder and trunk
  deck(b, 6, 6, 22, 10, S); deck(b, 6, 18, 22, 22, S); deck(b, 6, 10, 10, 18, S); deck(b, 18, 10, 22, 18, S); deck(b, 13.1, 15.25, 14.9, 18, S); deck(b, -4.2, 13.2, 6, 14.8, S); deck(b, -1.6, 6.9, 6, 8.5, S); deck(b, 22, 7.4, 36.6, 9, S); for (const [x, z] of [[6.2, 6.2], [21.8, 6.2], [6.2, 21.8], [21.8, 21.8], [10, 10], [18, 10], [10, 18], [18, 18], [29, 8.2], [-1.4, 8.4], [-1.4, 14.6]]) strut(d, PAINT, [x, S, z], [x, 10.4, z], 0.16);
  // weather deck: lifeboat station, flare boom
  deck(b, 40, 4, 44, 19, B); for (const z of [5, 9.5, 14, 18]) strut(d, Y, [44, B - 0.2, z], [40, 11.5, z], 0.2);
  deck(b, -13.8, 10, 0, 11, B); for (const [y, z] of [[B - 0.25, 10], [B - 0.25, 11], [B + 2.3, 10.5]] as const) { strut(d, Y, [0, y, z], [-19, y + (y > B ? 0 : 1.4), z], 0.14); } for (let i = 0; i < 9; i++) { const x = -i * 1.9, x1 = x - 1.9, g = (q: number) => B - 0.25 + 1.4 * -q / 19; for (const z of [10, 11]) { strut(d, Y, [x, g(x), z], [x1, B + 2.3, 10.5], 0.06); strut(d, Y, [x1, B + 2.3, 10.5], [x1, g(x1), z], 0.06); } }
  // round the drill floor and up over the control room
  deck(b, 21, 13.9, 22.9, 15.4, D); deck(b, 25.3, 15.6, 27, 17.1, C); deck(b, 35.8, 11.8, 37.2, 21.9, H, { mat: Y }); for (const [x, z] of [[35.9, 21.8], [37.1, 21.8], [35.9, 16.4], [37.1, 16.4]]) strut(d, Y, [x, C, z], [x, H - 0.2, z], 0.14);
  // monkeyboard, a floor to rack pipe from; fingers of the racking frame
  deck(b, 10.9, 16.6, 17.6, 18.7, K); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) beam(d, Y, [WELL[0] + s * (1.1 + i * 0.32), K - 0.05, 13.4], [WELL[0] + s * (1.1 + i * 0.32), K - 0.05, 16.6], 0.12); for (const x of [11, 17.4]) strut(d, Y, [x, K - 0.2, 18.6], [x < 14 ? 11.2 : 16.8, K - 3, 17.2], 0.12); d.quad(CLAD, [10.9, K, 18.72], [17.6, K, 18.72], [17.6, K + 1.05, 18.72], [10.9, K + 1.05, 18.72]);
  void G; void beam;
}

function ways(b: LevelBuilder) {
  // ladders: landing, moon pool, west side, derrick
  ladder(b, -3.4, L, 14.92, S, 0); ladder(b, 17.62, S, 13, A, -90); ladder(b, -0.3, S, 7.7, B, -90, true); ladder(b, 16.4, D, 18.86, K, 0, true, 1.1);
  // stairs: drill floor, terrace, helideck, and the ramp of the V-door
  const T = { mat: 'tread_plate', side: Y, solid: false } as const; b.stairs(22, B, 20.4, 0, 1.4, D - B, 5, T); b.stairs(26.15, B, 22.7, 0, 1.4, C - B, 5.6, T); b.stairs(28.6, C, 21.1, 270, 1.4, H - C, 7.2, T);
  b.face(CHQ, [12.9, B, 27], [15.1, B, 27], [15.1, D, 21], [12.9, D, 21]); for (const x of [12.85, 15.15]) beam(b.detail, Y, [x, B + 0.1, 27], [x, D + 0.1, 21], 0.34); strut(b.detail, Y, [12.9, B, 23.4], [12.9, 17.6, 23.4], 0.16); strut(b.detail, Y, [15.1, B, 23.4], [15.1, 17.6, 23.4], 0.16);
  // wind panel on the landing of the drill floor: whoever crouches behind it cannot be seen from the doghouse
  b.detail.box(CLAD, [1.8, 1.12, 0.03], [21.95, D + 0.6, 13.9], { tess: 1.2 }); b.clipBox([1.8, 1.15, 0.05], [21.95, D + 0.58, 13.9], 0, { surface: 'metal' });
  // wind wall the whole way up its east side, as such stairs have at sea: cover from the terrace; sheets on posts and rails
  const wall = (z0: number, y0: number, z1: number, y1: number, h = 2.15) => { const x = 22.94; b.shape((m) => { m.quad(CLAD, [x + 0.02, y0, z0], [x + 0.02, y1, z1], [x + 0.02, y1 + h, z1], [x + 0.02, y0 + h, z0], { tess: 1.2 }); m.quad(CLAD, [x - 0.02, y1, z1], [x - 0.02, y0, z0], [x - 0.02, y0 + h, z0], [x - 0.02, y1 + h, z1], { tess: 1.2 }); }, { surface: 'metal' }); for (const k of h > 2 ? [0.04, 1.1, h] : [0.04, h]) strut(b.detail, Y, [x + 0.05, y0 + k, z0], [x + 0.05, y1 + k, z1], 0.07); };
  wall(20.4, B + 0.12, 18.9, B + 1.2, 1.05); wall(18.9, B + 1.2, 15.4, D + 0.12); /* low at the foot: from the steps one looks over it to the pipe deck, where Sorley stands at the rail */ wall(15.4, D + 0.12, 13.9, D + 0.12); strut(b.detail, Y, [23.02, B, 20.4], [23.02, B + 1.2, 20.4], 0.09); for (const [z, y] of [[18.9, B + 1.08], [17.1, B + 2.38], [15.4, D], [13.9, D]] as const) strut(b.detail, Y, [23.02, y - 0.3, z], [23.02, y + 2.3, z], 0.09); for (const z of [18.9, 17.1, 15.4, 13.9]) strut(b.detail, Y, [23.02, B, z], [23.02, D - 0.2, z], 0.09);
  // a weather cloth under it, down to a rail between the posts: from the alley below, where Sorley passes, one looked in under the sheets at whoever waits on the steps for Holm. Not in the light: it hangs there loose
  b.dynProp('stair_cloth', 'm9_weathercloth', 22.99, B + 1.2, 18.9, 0, { rise: D + 0.12 - B - 1.2, run: 3.5, drop: 0.9 }, false); b.clipBox([0.04, 0.73, 4.31], [22.99, B + 1.2 + 1.26 - 0.45, 17.15], 0, { surface: 'fabric', bullet: false, move: false, rot: [Math.atan2(2.52, 3.5), 0, 0] });
  // rails
  const r = (...p: V3[]) => rail(b, p), y = S;
  r([-2.05, L, 18.9], [-2.05, L, 15.05], [-3.05, L, 15.05]); r([-3.75, L, 15.05], [-7.4, L, 15.05]);
  r([10, y, 10], [10, y, 18], [13.1, y, 18], [13.1, y, 15.3]); r([14.9, y, 15.3], [14.9, y, 18], [18, y, 18], [18, y, 13.5]); r([18, y, 12.5], [18, y, 10], [10, y, 10]);
  r([-3.05, y, 14.75], [6, y, 14.75], [6, y, 22], [22, y, 22], [22, y, 9], [36.5, y, 9]); r([36.5, y, 7.45], [22, y, 7.45], [22, y, 6], [6, y, 6], [6, y, 6.95], [-1.55, y, 6.95], [-1.55, y, 8.45], [6, y, 8.45], [6, y, 13.25], [-4.15, y, 13.25], [-4.15, y, 14.75], [-3.75, y, 14.75]);
  // the moon pool on the machine deck
  r([10.5, A, 10.5], [10.5, A, 17.5], [17.5, A, 17.5], [17.5, A, 13.5]); r([17.5, A, 12.5], [17.5, A, 10.5], [10.5, A, 10.5]);
  // weather deck
  const e = B; r([0.06, e, 7.2], [0.06, e, 0.06], [39.94, e, 0.06], [39.94, e, 4.05], [43.9, e, 4.05], [43.9, e, 11.3]); r([43.9, e, 12.7], [43.9, e, 18.95], [39.94, e, 18.95], [39.94, e, 29.94], [0.06, e, 29.94], [0.06, e, 11], [-13.75, e, 10.95], [-13.75, e, 10.05], [0.06, e, 10.05], [0.06, e, 8.2]);
  // drill floor landing, terrace, bridge, monkeyboard
  r([21.05, D, 13.95], [22.85, D, 13.95], [22.85, D, 15.4]); r([21.05, D, 15.4], [21.3, D, 15.4]); r([22.72, B, 20.4], [22.72, D, 15.4]); r([26.88, B, 22.6], [26.88, C, 17]); r([25.4, B, 22.6], [25.4, C, 17], [25.35, C, 15.65], [27, C, 15.65]);
  r([27.05, C, 17.05], [27.05, C, 21.95], [38.95, C, 21.95], [38.95, C, 2.05], [37.45, C, 2.05]); r([28.6, C, 20.38], [35.8, H, 20.38], [35.85, H, 12]); r([28.6, C, 21.82], [35.8, H, 21.86], [37.15, H, 21.86], [37.15, H, 12]);
  r([10.95, K, 16.65], [10.95, K, 18.65], [16.05, K, 18.65]); r([16.75, K, 18.65], [17.55, K, 18.65], [17.55, K, 18.0]); r([12.9, K, 16.62], [10.95, K, 16.62]); r([17.55, K, 16.62], [15.1, K, 16.62]);
  // safety net round the helideck
  const N = 8, P = (i: number, R: number, y1: number): V3 => { const a = (i + 0.5) / N * Math.PI * 2; return [34 + Math.cos(a) * R, y1, 4 + Math.sin(a) * R]; }; for (let i = 0; i < N; i++) { const p = P(i, 8.66, H - 0.2), q = P(i + 1, 8.66, H - 0.2), p1 = P(i, 10.1, H + 0.12), q1 = P(i + 1, 10.1, H + 0.12); b.detail.quad('chain_link#two', p1, q1, q, p, { tess: 1.6 }); strut(b.detail, Y, p1, q1, 0.05); strut(b.detail, Y, p, p1, 0.05); }
  void B;
}
