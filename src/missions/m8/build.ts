/** HIGH WATER: walls, floors, stairs. One named air box per room; the names are what the room system styles (docs/HD-ROOMS.md). Plan and measurements: plan.ts */
import type { LevelBuilder } from '../../world/builder';
import { cheek, deck, handrail, steps, flight, flush, ladder, railing } from './kit';
import { WHEELS, CELLS, OUTLET, GATES, OGEE } from './plan';
import { lamps } from './lamps';
import { dress } from './dress';
import { crown, hallFloor } from './crown';
import { shells, hallShell } from './shell';
import { outsides } from './outside';

const DAM = { wall: 'dam_concrete', floor: 'concrete_stained_b', ceil: 'dam_concrete' };
const WET = { wall: 'dam_tide', floor: 'concrete_stained_b', ceil: 'dam_concrete' };
const WORK = { wall: 'military_wall_two_tone', floor: 'concrete_floor_b', ceil: 'concrete_wall_b' };
const SKY = { wall: 'sky', ceil: 'sky' };

export function build(b: LevelBuilder) {
  b.ambient = [0.003, 0.004, 0.005]; b.sky = [0.019, 0.026, 0.034]; b.exposure = 1.9; b.mats(DAM);
  outside(b); works(b); hall(b); upper(b); crest(b); villa(b); church(b); machinery(b); shells(b); crown(b); hallFloor(b); lamps(b); dress(b); marks(b);
  outsides(b); // last: it reads all openings and lamps
}

function outside(b: LevelBuilder) {
  b.air(-30, -2, -38, 26, 34, 30, { ...SKY, floor: 'river_mud' }, { sky: true, space: 'outdoor', density: 1.6, name: 'open' });
  b.solid(-30, -2, -38, 26, 5, -3.2, { wall: 'm8_dam', floor: 'river_mud' }, { density: 2.2 });            // bed of the lake
  b.solid(-30, -2, 3.2, 14.9, 12, 30, { wall: 'm8_dam', floor: 'gravel_b' }, { density: 2.2 }); b.solid(-30, -2, 4, -12.6, 12, 30, { wall: 'dam_concrete', floor: 'jungle_ground' }, { density: 1.8 }); // the hall's roof, the hillside
  b.solid(-30, -2, -3.2, 14.9, 12, 3.2, { wall: 'm8_dam', floor: 'm8_road' }, { density: 2.6 }); // the dam
  b.solid(-30, -2, -12.4, -12.4, 12, -3.2, { wall: 'castle_stone_c', floor: 'jungle_ground' }, { density: 2.2 });     // the hill the villa stands on
  b.solid(23, -2, -38, 26, 15, 30, { wall: 'rock', floor: 'jungle_ground' }, { density: 1.6 });                  // east bank
  // spillway: sill, apron, chute with a lip nobody climbs, basin
  b.solid(14.9, -2, -3.2, 23, 8, 4, { wall: 'dam_moss', floor: 'concrete_stained_b' }); b.solid(14.9, -2, 4, 23, 2.6, 15, { wall: 'dam_moss', floor: 'none' });
  for (let i = 1; i < OGEE.length; i++) { const [z0, y0] = OGEE[i - 1], [z1, y1] = OGEE[i]; b.face('concrete_stained_b', [14.9, y1, z1], [23, y1, z1], [23, y0, z0], [14.9, y0, z0], { density: 2.2 }); }
  b.solid(14.9, -2, 15, 23, -0.9, 30, { wall: 'dam_moss', floor: 'river_mud' });
  for (const x of [14.9, 18.7, 22.4]) b.solid(x, 8, -3.2, x + 0.6, 12, -1.3, { wall: 'dam_concrete' });
  // catwalk over the gates, stair down to the apron
  deck(b, 14.9, -3.2, 23, -1.7, 12, [[14.9, -3.2, 23, -3.2], [16.4, -1.7, 23, -1.7]]); deck(b, 14.9, -1.7, 16.4, 0.1, 12, [[16.4, -1.7, 16.4, 0.1]]);
  steps(b, 15.65, 8, 4.2, 0, 1.4, 4, 4.1, [1]); b.detail.box('concrete_stained_b', [1.6, 0.24, 0.75], [15.72, 7.88, 4.33], { bevel: 0.02 }); b.clipBox([1.6, 0.24, 0.75], [15.72, 7.88, 4.33], 0, { surface: 'concrete' }); // the chute falls away under its foot already: a footing
  b.stairs(16.45, -0.9, 21.4, 90, 2.0, 0.9, 1.5, { mat: 'concrete_stained_b' }); flush(b, 16.45, -0.9, 21.4, 90, 2.0, 0.9, 1.5);
  // footbridge over the basin, ladder down
  deck(b, 14.9, 16.8, 23, 18.4, 4, [[14.9, 16.8, 23, 16.8], [14.9, 18.4, 21.9, 18.4], [22.7, 18.4, 23, 18.4]]); ladder(b, 22.3, -0.9, 18.52, 4, 0);
  // valve house by the river
  b.solid(14.9, -0.9, 24.2, 18, 2.9, 27.2, { wall: 'brick_painted_b', floor: 'corrugated' }); b.air(15.1, 0.2, 24.4, 17.8, 2.6, 27.0, { wall: 'plaster_cracked_c', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' }, { space: 'smallroom', name: 'valvehouse' });
  b.door('river', 16.5, 0.2, 24.3, 'x', { mat: 'painted_metal_grey_b', metal: true, frame: 'painted_metal_grey', open: true, shut: false }); b.stairs(16.5, -0.9, 22.8, 180, 1.3, 1.1, 1.38, { mat: 'concrete_stained' }); flush(b, 16.5, -0.9, 22.8, 180, 1.3, 1.1, 1.38);
}

function works(b: LevelBuilder) {
  // the hole of the drain: outfall, gallery north, gallery west
  b.air(12.4, 0, 20.4, 14.95, 2.4, 22.4, WET, { space: 'stonehall', name: 'outfall' }); b.air(10.6, 0, 1.2, 12.4, 2.4, 22.4, WET, { space: 'stonehall', name: 'gallery' }); b.air(-14.4, 0, -0.6, 12.4, 2.4, 1.2, WET, { space: 'stonehall', name: 'gallery' });
  for (const z of [16.4, 7.2]) b.air(12.4, 0, z - 0.6, 13.5, 2.1, z + 0.6, WET, { space: 'stonehall', name: 'niche' });
  b.air(-3.6, 0, 1.2, -2.2, 2.1, 2.3, WET, { space: 'stonehall', name: 'niche' });
  // shaft, 12 m, with a narrower hatch under the gatehouse
  b.air(8.6, 0, -3.0, 11, 11.6, -0.8, WET, { space: 'stonehall', name: 'shaft', density: 5 }); b.air(9.2, 11.5, -2.5, 10.4, 12.01, -1.3, WET, { space: 'stonehall', name: 'shaft' }); b.air(9.05, 0, -0.85, 10.75, 2.2, -0.55, WET, { space: 'stonehall', name: 'shaft' });
  // stairs up to the cells
  b.air(-14.4, 0, 1.15, -12.6, 4.6, 7.05, WET, { space: 'stairwell', name: 'cellstair' }); b.solid(-14.4, 0, 5.6, -12.6, 2, 7.05, DAM); b.stairs(-13.5, 0, 2.0, 180, 1.8, 2, 3.6, { mat: 'concrete_stained_b' }); flush(b, -13.5, 0, 2.0, 180, 1.8, 2, 3.6);
  const C = { wall: 'plaster_cracked_c', floor: 'concrete_stained_b', ceil: 'concrete_wall_b' };
  b.air(-22.8, 2, 7, -12.6, 4.6, 9, C, { space: 'corridor', name: 'cells' });
  for (const [i, c] of CELLS.entries()) { b.air(-22.8 + i * 2.8, 2, 3.8, -20.2 + i * 2.8, 4.6, 6.8, C, { space: 'smallroom', name: 'cell' }); b.door(c.id, c.x, 2, c.z, 'x', { mat: 'door_steel_b', metal: true, frame: 'rust_metal', locked: true, guardsUse: false, shut: false }); b.opening(c.x - 1.0, 3.1, c.z, 'x', 0.7, 0.8, 0.24, { wall: 'rust_metal', floor: 'rust_metal', ceil: 'rust_metal' }); b.prop('dam_bars', c.x - 1.0, 3.1, c.z, 0, { w: 0.7, h: 0.8 }); }
  b.air(-17.2, 2, 9.2, -12.6, 4.6, 12, C, { space: 'smallroom', name: 'warder' }); b.door('warder', -14, 2, 9.1, 'x', { mat: 'painted_door_c', frame: 'painted_metal_grey', shut: false });
  // stairwell: landings south at 2, 6, 10, north at 4, 8, 12
  b.solid(-12.6, 12, 1.4, -9, 14.9, 8.6, { wall: 'm8_render', floor: 'corrugated' }); b.air(-12.4, 2, 1.6, -9.2, 14.7, 8.4, { ...WORK, wall: 'concrete_wall_b' }, { space: 'stairwell', name: 'stairwell' }); b.opening(-12.5, 2, 7.9, 'z', 1.2, 2.1, 0.3, { wall: 'painted_metal_grey', ceil: 'painted_metal_grey' });
  for (const y of [4, 8, 12]) b.solid(-12.4, y - 0.2, 1.6, -9.2, y, 3.0, WORK); for (const y of [6, 10]) b.solid(-12.4, y - 0.2, 7.0, -9.2, y, 8.4, WORK);
  b.door('stair_top', -10.8, 12, 1.5, 'x', { mat: 'door_steel', metal: true, frame: 'painted_metal_grey', shut: false });
  for (const y of [2, 6, 10]) flight(b, -9.95, y, 7.0, 0, 1.5, 2, 4); for (const y of [4, 8]) flight(b, -11.65, y, 3.0, 180, 1.5, 2, 4);
  for (const [y0, y1, z0, z1] of [[2, 4, 7, 3], [4, 6, 3, 7], [6, 8, 7, 3], [8, 10, 3, 7], [10, 12, 7, 3]]) railing(b.detail, [[-10.8, y0, z0], [-10.8, y1, z1]], { kick: false, m: 'painted_metal_grey' });
  railing(b.detail, [[-12.35, 12, 3.02], [-10.72, 12, 3.02]], { m: 'painted_metal_grey' });
  // crawlway from the shaft to the lower valve room; crawlway from the gallery to the turbine pit
  b.duct([[9.8, 3.3, -0.3], [9.8, 3.3, 3.1], [9.8, 4, 3.1], [8.5, 4, 3.1]]); b.duct([[5.1, 1.2, 12.2], [10.1, 1.2, 12.2]]);
  b.grate('shaft3', [9.8, 3.8, -0.8], [0, 0, -1]); b.grate('valve3', [8.0, 4.5, 3.1], [-1, 0, 0]); b.grate('pit', [4.6, 1.7, 12.2], [-1, 0, 0]); b.grate('gallery', [10.6, 1.7, 12.2], [1, 0, 0]);
  b.air(4.2, 4, 1.6, 8.0, 6.6, 4.6, WORK, { space: 'smallroom', name: 'valves_lower' }); b.door('valves_lower', 6.4, 4, 4.8, 'x', { mat: 'door_steel', metal: true, wall: 0.4, frame: 'painted_metal_grey', shut: false });
}

function hall(b: LevelBuilder) {
  hallShell(b);
  b.air(-8, 6.6, 5, 9.4, 15.4, 19.4, { wall: 'm8_render', floor: 'concrete_floor_b', ceil: 'corrugated_b' }, { space: 'hangar', name: 'hall', density: 3.4 }); b.air(-8, 4, 5, 9.4, 6.62, 19.4, { wall: 'm8_tile', floor: 'm8_quarry', ceil: 'none' }, { space: 'hangar', name: 'hall', density: 3.4 });
  b.air(-3, 1.2, 9, 4.6, 4, 15.4, { wall: 'dam_moss', floor: 'concrete_stained_b' }, { space: 'hangar', name: 'pit' });
  b.stairs(-2.45, 1.2, 14.6, 0, 1.0, 2.8, 3.8, { mat: 'tread_plate', side: 'painted_metal_grey', surface: 'metal', solid: false }); flush(b, -2.45, 1.2, 14.6, 0, 1.0, 2.8, 3.8); deck(b, -3, 9.0, -1.9, 10.8, 4, [[-1.9, 9, -1.9, 10.8]]); handrail(b, [-1.92, 1.57, 14.1], [-1.92, 4, 10.8], 'painted_metal_yellow');
  railing(b.detail, [[-1.9, 4, 9], [4.6, 4, 9], [4.6, 4, 15.4], [-3, 4, 15.4], [-3, 4, 10.9]], { m: 'painted_metal_yellow' });
  // walk at 8
  const Y8 = 8; deck(b, -8, 5, 9.4, 6.6, Y8, [[-6.4, 6.6, 7.8, 6.6]]); deck(b, -8, 6.6, -6.4, 19.4, Y8, [[-6.4, 6.6, -6.4, 9.4], [-6.4, 10.8, -6.4, 17.8]]); deck(b, 7.8, 6.6, 9.4, 19.4, Y8, [[7.8, 6.6, 7.8, 12.6], [7.8, 14.0, 7.8, 17.8]]); deck(b, -6.4, 17.8, 7.8, 19.4, Y8, [[-6.4, 17.8, 7.8, 17.8]]);
  for (const [x, z] of [[-6.5, 6.5], [-1, 6.5], [4, 6.5], [7.9, 6.5], [7.9, 11], [7.9, 15], [7.9, 17.9], [2, 17.9], [-3, 17.9], [-6.5, 17.9], [-6.5, 13.6]] as [number, number][]) { b.detail.box('painted_metal_green', [0.18, 4, 0.18], [x, 6, z], { tess: 1 }); b.clipBox([0.2, 4, 0.2], [x, 6, z], 0, { surface: 'metal' }); }
  steps(b, -5.6, 4, 16.6, 0, 1.2, 4, 5.8); deck(b, -6.4, 9.4, -5.0, 10.82, Y8, [[-6.4, 9.4, -5.0, 9.4], [-5.0, 9.4, -5.0, 10.8]]);
  // passages at both storeys to the stairwell
  for (const y of [4, 8]) { const n = y === 4 ? 'passage_lower' : 'passage_upper'; b.air(-9.25, y, 1.6, -7.2, y + 2.5, 3.0, WORK, { space: 'corridor', name: n }); b.air(-8.6, y, 3.0, -7.2, y + 2.5, 4.8, WORK, { space: 'corridor', name: n }); b.door(y === 4 ? 'hall_low' : 'hall_up', -7.9, y, 4.9, 'x', { mat: 'door_steel', metal: true, frame: 'painted_metal_grey', shut: false }); }
  // east: passage to the footbridge behind a watertight door
  b.air(9.7, 4, 16.8, 14.7, 6.6, 18.4, WORK, { space: 'corridor', name: 'passage_east' }); b.door('halleast', 9.55, 4, 17.6, 'z', { mat: 'door_steel_b', metal: true, wall: 0.3, frame: 'painted_metal_grey', shut: false }); b.door('bridge', 14.82, 4, 17.6, 'z', { mat: 'door_steel', metal: true, wall: 0.24, frame: 'painted_metal_grey', shut: false });
  // maintenance louvre: from the terrace on to the landing of the crane, cat ladder down to the walk
  b.opening(9.65, 12, 13, 'z', 1.2, 1.0, 0.54, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' }); b.grate('louvre', [9.9, 12.5, 13], [1, 0, 0], [1.16, 0.96]);
  deck(b, 8.1, 12.2, 9.4, 13.8, 11.3, [[8.1, 12.2, 8.1, 13.8], [8.1, 12.2, 9.4, 12.2]]); ladder(b, 8.75, 8, 13.98, 11.3, 0);
}

function upper(b: LevelBuilder) {
  b.air(-12.4, 8, -0.6, 11, 10.4, 1.2, { ...DAM, wall: 'dam_tide' }, { space: 'corridor', name: 'gallery_upper' }); b.opening(-10.8, 8, 1.4, 'x', 1.3, 2.1, 0.44, { wall: 'pen_concrete', ceil: 'pen_concrete' });
  b.opening(9.8, 8, -0.7, 'x', 1.0, 1.0, 0.24, { wall: 'pen_concrete', ceil: 'pen_concrete', floor: 'pen_concrete' }); b.grate('shaft7', [9.8, 8.5, -0.6], [0, 0, 1]);
  b.air(-6.8, 8, 1.6, 0.6, 10.8, 4.6, { wall: 'office_wall_lower', floor: 'linoleum_b', ceil: 'ceiling_tile_b' }, { space: 'office', name: 'control', density: 5 });
  b.door('control_n', -1.2, 8, 1.4, 'x', { mat: 'painted_door_b', wall: 0.4, frame: 'painted_metal_grey', shut: false }); b.door('control_s', -5.8, 8, 4.8, 'x', { mat: 'painted_door_b', wall: 0.4, frame: 'painted_metal_grey', shut: false });
  b.opening(-2.0, 9.0, 4.8, 'x', 4.4, 1.2, 0.42, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' });
  b.detail.quad('glass_dirty#blend#two', [-4.2, 9, 4.8], [0.2, 9, 4.8], [0.2, 10.2, 4.8], [-4.2, 10.2, 4.8], { tess: 0.8 }); b.clipBox([4.4, 1.2, 0.03], [-2, 9.6, 4.8], 0, { surface: 'glass', sight: false }); for (const x of [-4.2, -2, 0.2]) b.detail.box('painted_metal_grey', [0.06, 1.2, 0.08], [x, 9.6, 4.8]);
  b.air(2, 8, 1.6, 6.4, 10.6, 4.6, WORK, { space: 'smallroom', name: 'valves_upper' }); b.door('valves_n', 4.4, 8, 1.4, 'x', { mat: 'door_steel', metal: true, wall: 0.4, frame: 'painted_metal_grey', shut: false }); b.door('valves_s', 5.4, 8, 4.8, 'x', { mat: 'door_steel', metal: true, wall: 0.4, frame: 'painted_metal_grey', shut: false });
}

function crest(b: LevelBuilder) {
  // gatehouse: the hatch of the shaft is in its floor
  b.solid(8, 12, -3.2, 14.8, 15.3, 3.2, { wall: 'm8_render', floor: 'corrugated_b' }); b.air(8.2, 12, -3.0, 14.6, 14.9, 3.0, { wall: 'military_wall_two_tone', floor: 'tread_plate', ceil: 'floorboards' }, { space: 'smallroom', name: 'gatehouse', density: 5 });
  b.grate('shaft11', [9.8, 12, -1.9], [0, 1, 0], [1.24, 1.24]);
  b.door('gate_w', 8.1, 12, 1.6, 'z', { mat: 'painted_door', frame: 'painted_metal_grey', hinge: 'hi', shut: false }); b.door('gate_e', 14.74, 12, -0.7, 'z', { mat: 'painted_door', wall: 0.34, frame: 'painted_metal_grey', shut: false });
  /* wide to the west: from the winch one sees the church */ b.opening(11.15, 13, -3.1, 'x', 5.5, 1.1, 0.24, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' }); b.opening(14.72, 13, 1.7, 'z', 1.6, 1.1, 0.4, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' }); for (const x of [8.4, 10.2, 12.05, 13.9]) b.detail.box('painted_metal_grey', [0.06, 1.1, 0.06], [x, 13.55, -3.1]);
  // parapets of the road; gap at the steps down to the lake
  for (const [x0, x1, z0, z1] of [[-12.4, 6.4, -3.2, -2.9], [-9, 8, 2.9, 3.2]]) b.solid(x0, 12, z0, x1, 12.95, z1, { wall: 'pen_concrete', floor: 'pen_concrete' });
  b.solid(6.4, 5, -4.7, 8, 12, -3.2, { wall: 'm8_render', floor: 'concrete_stained_b' }); b.stairs(-1.6, 5, -3.95, -90, 1.5, 7, 8, { mat: 'concrete_stained_b', side: 'm8_render' }); flush(b, -1.6, 5, -3.95, -90, 1.5, 7, 8); handrail(b, [-1.6, 5, -4.68], [6.4, 12, -4.68], 'rust_metal'); railing(b.detail, [[6.4, 12, -4.7], [8, 12, -4.7], [8, 12, -3.2]], { m: 'rust_metal' });
  // terrace round the hall, cut into the hillside
  b.solid(-12.6, 12, 23.6, 14.9, 14.6, 30, { wall: 'rock', floor: 'jungle_ground' }); b.solid(14.6, 12, 3.2, 14.9, 13, 23.6, { wall: 'pen_concrete', floor: 'pen_concrete' }); b.solid(-12.6, 12, 8.6, -12.3, 14.2, 23.6, { wall: 'castle_stone_c', floor: 'castle_stone_c' });
}

function villa(b: LevelBuilder) {
  const P = { wall: 'wallpaper_green', floor: 'parquet', ceil: 'villa_ceiling' };
  b.solid(-26, 12, -10.6, -14.6, 15.6, 1.8, { wall: 'villa_plaster', floor: 'terracotta' }); b.solid(-14.6, 11.9, -10.5, -12.4, 12.004, -3.2, { floor: 'villa_tiles' });
  b.air(-20, 12, -10.4, -14.8, 15.2, -3.8, P, { space: 'hall', name: 'salon', density: 5 }); b.air(-25.8, 12, -10.4, -20.2, 15.2, -4.4, { ...P, wall: 'wallpaper_red' }, { space: 'smallroom', name: 'study', density: 5 });
  b.air(-20, 12, -3.6, -14.8, 15.2, 1.6, { ...P, wall: 'wallpaper_cream', floor: 'villa_tiles' }, { space: 'hall', name: 'vestibule' }); b.air(-25.8, 12, -4.2, -20.2, 15.2, 1.6, { ...P, wall: 'wallpaper_cream' }, { space: 'smallroom', name: 'bedroom' });
  b.opening(-14.7, 12, -8.6, 'z', 1.5, 2.5, 0.24, { wall: 'painted_door_c', floor: 'parquet', ceil: 'painted_door_c' }); b.opening(-14.7, 12, -5.4, 'z', 1.5, 2.5, 0.24, { wall: 'painted_door_c', floor: 'parquet', ceil: 'painted_door_c' });
  b.door('villa', -14.7, 12, -0.8, 'z', { mat: 'castle_door', w: 1.1, h: 2.3, frame: 'castle_beam' }); b.door('salon', -17.4, 12, -3.7, 'x', { mat: 'castle_door', w: 1.1, h: 2.2, shut: false, open: true, frame: 'castle_beam' }); b.door('study', -20.1, 12, -7.2, 'z', { mat: 'castle_door', frame: 'castle_beam', shut: false }); b.door('bedroom', -20.1, 12, -1.2, 'z', { mat: 'castle_door', frame: 'castle_beam', shut: false }); b.door('study_s', -23, 12, -4.3, 'x', { mat: 'castle_door', frame: 'castle_beam', shut: false });
  b.opening(-23, 12.9, -10.5, 'x', 1.4, 1.5, 0.24, { wall: 'painted_door_c', floor: 'painted_door_c', ceil: 'painted_door_c' });
  // veranda: roof on posts, rail, broad steps down to the lake
  b.detail.box('floorboards', [2.4, 0.1, 7.4], [-13.4, 15.0, -6.9], { rot: [0, 0, -0.08] }); for (const z of [-10.4, -8.7, -6.5, -3.4]) { b.detail.box('castle_wood_b', [0.14, 2.9, 0.14], [-12.55, 13.45, z]); b.clipBox([0.16, 2.9, 0.16], [-12.55, 13.45, z], 0, { surface: 'wood' }); }
  railing(b.detail, [[-14.5, 12, -10.5], [-12.5, 12, -10.5], [-12.5, 12, -8.6]], { m: 'castle_wood_b' }); railing(b.detail, [[-12.5, 12, -6.6], [-12.5, 12, -3.3]], { m: 'castle_wood_b' });
  // split-cane blinds let down on the weather side; whoever stands at the lake steps cannot be seen from the road
  // seen from the crest, gaps of a centimetre and a half are finer than a pixel and crawl in the realistic picture: there each blind is one sheet whose canes are reckoned (GRATES in core/hd/materials.ts)
  const cane = 0.076, sheet = (p: [number, number, number], q: [number, number, number]) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), U = (y: number) => y - 12.42 + 0.045; b.detail.quad('cane_blind#two', [p[0], 12.38, p[2]], [q[0], 12.38, q[2]], [q[0], 14.62, q[2]], [p[0], 14.62, p[2]], { uv: [[0, U(12.38)], [l, U(12.38)], [l, U(14.62)], [0, U(14.62)]], tint: 1.1 }); };
  for (const [z0, z1] of [[-6.42, -5.0], [-4.96, -3.48]]) { if (b.detail.fine) sheet([-12.55, 0, z1], [-12.55, 0, z0]); else for (let y = 12.42; y < 14.6; y += 0.09) b.detail.box('castle_wood_b', [0.014, cane, z1 - z0], [-12.55, y, (z0 + z1) / 2], { tint: 1.1 + 0.25 * Math.sin(y * 37) }); for (const k of [0.2, 0.8]) b.detail.box('canvas_olive', [0.02, 2.2, 0.03], [-12.55, 13.5, z0 + (z1 - z0) * k]); b.detail.cyl('castle_wood_b', 0.05, 0.05, z1 - z0, [-12.55, 14.68, (z0 + z1) / 2], { seg: 8, rot: [Math.PI / 2, 0, 0] }); b.clipBox([0.05, 2.25, z1 - z0], [-12.55, 13.5, (z0 + z1) / 2], 0, { surface: 'wood' }); }
  if (b.detail.fine) sheet([-13.81, 0, -3.42], [-12.55, 0, -3.42]); else for (let y = 12.42; y < 14.6; y += 0.09) b.detail.box('castle_wood_b', [1.26, cane, 0.014], [-13.18, y, -3.42], { tint: 1.1 + 0.25 * Math.sin(y * 31) }); b.detail.cyl('castle_wood_b', 0.05, 0.05, 1.3, [-13.18, 14.68, -3.42], { seg: 8, rot: [0, 0, Math.PI / 2] }); b.clipBox([1.26, 2.25, 0.05], [-13.18, 13.5, -3.42], 0, { surface: 'wood' }); // and one across the south end
  b.stairs(-4.2, 5, -7.6, 90, 1.9, 7, 8.2, { mat: 'castle_floor_c', side: 'castle_stone_c' }); flush(b, -4.2, 5, -7.6, 90, 1.9, 7, 8.2); for (const z of [-8.67, -6.53]) cheek(b, -4.2, 5, -12.4, 12, z, 0.24, 'castle_stone_c', 'castle_floor_c');
  // garden walls
  b.solid(-30, 12, 3.6, -12.6, 14.2, 4.0, { wall: 'castle_stone_c', floor: 'castle_stone_c' }); b.solid(-29.9, 12, -12.4, -29.6, 14.2, 4, { wall: 'castle_stone_c', floor: 'castle_stone_c' }); railing(b.detail, [[-29.6, 12, -12.3], [-12.45, 12, -12.3], [-12.45, 12, -10.5]], { m: 'rust_metal' });
}

function church(b: LevelBuilder) {
  const S = { wall: 'm8_church_plaster', floor: 'river_mud' };
  b.solid(-9.2, 5, -26, -1.8, 10.6, -14, { wall: 'm8_church_wall', floor: 'castle_stone_c' }); b.air(-8.7, 5, -25.5, -2.3, 10.7, -16.2, { ...S, ceil: 'none' }, { space: 'stonehall', name: 'nave' });
  b.solid(-7.3, 5, -16.4, -3.7, 10.6, -13.3, { wall: 'm8_church_wall' }); b.solid(-7.3, 10.6, -16.4, -3.7, 16.2, -13.3, { wall: 'm8_render', floor: 'roof_slate' }); /* the east one at the breach went down with the wall */ for (const z of [-25.2, -20.4]) for (const [x0, x1] of [[-9.95, -9.2], [-1.8, -1.05]]) if (z < -21 || x0 < -5) b.solid(x0, 5, z, x1, 8.2, z + 0.7, { wall: 'm8_church_wall', floor: 'castle_stone_c' }); b.air(-6.2, 5, -16.5, -4.8, 7.6, -13.2, S, { space: 'stonehall', name: 'porch' }); b.air(-6.7, 12.3, -15.8, -4.3, 14.8, -13.9, { wall: 'castle_stone_d', floor: 'floorboards' }, { space: 'stonehall', name: 'belfry' });
  for (const [x0, x1, z0, z1] of [[-6.1, -4.9, -14, -13.2], [-6.1, -4.9, -16.5, -15.7], [-7.4, -6.6, -15.4, -14.3], [-4.4, -3.6, -15.4, -14.3]]) b.air(x0, 12.9, z0, x1, 14.5, z1, S, { space: 'stonehall', name: 'belfry' });
  b.air(-2.4, 5, -21.2, -1.7, 7.3, -19.6, S, { space: 'stonehall', name: 'breach' }); for (const z of [-23.5, -18]) for (const x of [-9.25, -2.35]) b.air(x, 7.2, z - 0.45, x + 0.6, 9.4, z + 0.45, S, { space: 'stonehall', name: 'window' });
}

function marks(b: LevelBuilder) {
  const m = (n: string, x: number, y: number, z: number, yaw = 0) => b.mark(n, x, y, z, yaw);
  m('start', 21.4, -0.9, 28.2, 28);
  // Ibarra on the footbridge
  m('ibarra1', 16.2, 4, 17.9, 180); m('ibarra2', 21.4, 4, 17.9, 180); m('ibarra3', 18.6, 4, 17.2, 0); m('ibarra4', 12, 4, 17.6, 90);
  // Soto, hall floor
  m('soto1', 6.2, 4, 7.6, 100); m('soto2', 10.7, 4, 17.6, 90); m('soto3', 5.5, 4, 15.9, 0); /* not on the line through the passage door: from there he would see to the footbridge */ m('soto4', -4.4, 4, 7.6, 60); m('soto7a', 8.6, 8, 16.4, 90); m('soto7b', 8.6, 8, 9, 90);
  // Vera, the walk
  m('vera1', -7.2, 8, 7.4, -90); m('vera2', 0.4, 8, 5.8, 180); m('vera3', 8.6, 8, 12, 90); m('vera4', 1, 8, 18.6, 0); m('vera5', -7.2, 8, 16, -90);
  // Quiroz, middle gallery
  m('quiroz1', 8.0, 8, 0.4, 90); m('quiroz2', -2.6, 8, 0.6, -90); m('quiroz3', -11.6, 8, 0.2, -90); m('quiroz4', -7.9, 8, 3.8, 180);
  // engineer, runner, warder
  m('paz1', -3.4, 8, 2.75, 0); m('paz2', -1.3, 8, 2.8, 180); m('paz3', -5.4, 8, 3.0, 40); m('nieto1', -8.0, 4, 2.2, 0); m('nieto2', -10.6, 4, 2.3, 180); m('nieto7', -7.9, 8, 2.3, 90);
  m('baltar_c1', -13.4, 2, 8.1, 90); m('baltar_c2', -21.8, 2, 8.1, -90); m('baltar_r', -13.4, 2, 10.3, 180); m('baltar3', -11, 6, 7.7, 0); m('baltar3b', -9.9, 4, 2.3, 180); m('baltar7', -11, 10, 7.7, 0); m('baltar7b', -10.8, 8, 0.6, 180);
  m('look_foot', 8.0, 0, 0.75, 0); m('look_mid', 11.5, 0, 9, 180); m('look_cells', -13.5, 2, 6.3, 0); m('look_lower', 5.4, 4, 3.3, 0); m('look_upper', 3.7, 8, 3.0, 90); m('look_river', 11.6, 0, 20.6, -90);
  // crest
  // the wet ones stand in a ring behind the stair head, backs to the wind and to the gatehouse
  m('mora1', 12.2, 12, -1.3, 0); m('mora2', 13.6, 12, 1.4, -90); m('mora3', 5.2, 12, -2.3, 0); m('cano1', 5.4, 12, 1.2, -90); m('cano2', -3.6, 12, -2.2, 0); m('cano3', -11.4, 12, -0.35, 90); m('cano4', -3.2, 12, 2.2, 180); m('rivas1', -12.4, 12, -1.6, -90); m('rivas2', -11.8, 12, 0.9, 120);
  for (const [i, [x, z, y]] of ([[-5.9, 0.5, 90], [-6.2, -1.2, 110], [-7.2, 1.3, 5], [-7.4, -1.5, 180], [-8.6, 0.7, 20], [-8.5, -1.0, 170]] as [number, number, number][]).entries()) m('wet' + i, x, 12, z, y);
  // the colonel and his shadow
  m('ob_chair', -17.6, 12, -9.1, -130); m('ob_rail', -13.7, 12, -7.2, -90); m('ob_desk', -22.6, 12, -8.0, 0); m('ob_drink', -15.6, 12, -9.7, 20); m('ob_altar', -5.5, 5, -23.6, 0); m('ob_nave', -5.0, 5, -18.4, 0); m('lu_salon', -18.0, 12, -4.6, 160); m('lu_study', -20.7, 12, -6.3, 60); m('lu_hall', -17.0, 12, -1.6, -90); m('lu_church', -5.9, 5, -12.2, 180); m('lu_drink', -19.4, 12, -6.0, -60);
  // prisoners, their way out, places to look for routes from
  for (const [i, c] of CELLS.entries()) for (let k = 0; k < c.n; k++) m(`pr${i}${k}`, -21.35 + i * 2.8 + k * 0.6, 2, 4.9 + k * 0.7, 180 + k * 40);
  m('out1', -13.5, 0, 0.3, -90); m('out2', 11.5, 0, 0.4, 180); m('out3', 11.5, 0, 21.4, -90); m('out4', 19, -0.9, 21.4, 200); m('out5', 20.4, -0.9, 28.4, 180);
  m('nav_apron', 19, 8, 3, 0); m('nav_roof', 12, 12, 10, 0); m('nav_shaft', 9.8, 0, -1.6, 0); m('nav_pit', 3.8, 1.2, 14.6, 0); m('nav_bed', -11, 5, -20, 0); m('lu_west', -10.4, 5, -18.4, 90); m('spawn_in', 10.8, 12, 1.4, 0);
}

/** Wheels, gauges, gates: things the mission moves or reads. */
export function machinery(b: LevelBuilder) {
  for (const w of WHEELS) { const a = w.yaw * Math.PI / 180; b.prop('dam_wheel', w.pos[0] - Math.sin(a) * 0.3, w.pos[1] - 1.0, w.pos[2] - Math.cos(a) * 0.3, w.yaw); b.dynProp('rim_' + w.id, 'dam_wheel_rim', w.pos[0], w.pos[1], w.pos[2], w.yaw, {}, false); }
  b.dynProp('flap', 'dam_flap', 14.7, 0, 21.4, 90); for (const [i, x] of [17.1, 20.85].entries()) b.dynProp('gate' + i, 'dam_gate', x, 8, -2.4, 0); b.dynProp('launch', 'dam_launch', 19, 8, 1.2, 0);
  b.prop('dam_hoist', OUTLET[0], 12, OUTLET[2] - 0.05, 0); b.prop('dam_hoist', GATES[0], 12, GATES[2] - 0.05, 0); b.dynProp('lever_lake', 'dam_lever', OUTLET[0] + 0.3, 12.95, OUTLET[2] + 0.12, 0, {}, false); b.dynProp('lever_gates', 'dam_lever', GATES[0] + 0.3, 12.95, GATES[2] + 0.12, 0, {}, false);
  b.prop('dam_board', -3.4, 8, 1.62, 0); for (const [i, x] of [-0.95, -0.32, 0.32, 0.95].entries()) b.dynProp('needle' + i, 'dam_needle', -3.4 + x, 9.45, 1.62 + 0.375, 0, {}, false);
}
