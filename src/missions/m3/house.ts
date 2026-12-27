/** The embassy itself: rooms, stairs, flues, ducts, doors, windows. Furniture is in dress.ts, lamps in lamps.ts. */
import type { LevelBuilder, DoorDef } from '../../world/builder';
import type { MeshBuilder, V3 } from '../../core/mesh';
import { cased, rail, sash, string, trim, type Room } from './kit';
import * as fine from '../../core/hd/joinery';

/** Floor heights. */ export const F = 4.4, B = -3.6, ROOF = 8.9, DUCT = 3.0, LOFT = 7.5;
const R = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Room => ({ x0, y0, z0, x1, y1, z1 });
export const ROOMS = {
  hall: R(12, 0, 9, 19, 7.3, 21.6), ball: R(0, 0, 9, 11.6, 7.3, 21.6), chancery: R(20.4, 0, 10.9, 29.6, 2.8, 12.9), telex: R(20.4, 0, 13.1, 27.2, 2.8, 21.6), strong: R(27.4, 0, 13.1, 29.6, 2.5, 17),
  visa: R(19.4, 0, 5.2, 26.2, 2.8, 10.7), dining: R(2, 0, 1.2, 13.2, 3.0, 8.6), pantry: R(13.6, 0, 1.2, 18.4, 2.8, 8.6),
  study: R(20.4, F, 13.6, 27.2, 7.3, 21.6), wash: R(27.4, F, 17.6, 29.6, 7.0, 21.6), closet: R(22.4, F - 0.1, 11.7, 25.4, 6.7, 13.4), corridor: R(19.2, F, 9, 26.4, 7.0, 10.7),
  bed: R(8, F, 1.2, 14.4, 7.1, 8.6), linen: R(15, F, 1.2, 18.4, 7.1, 8.6), stairs: R(26.6, B, 4.6, 29.6, 7.1, 10.7),
  kitchen: R(13, B, 1.2, 19.4, -0.8, 10.5), larder: R(9.6, B, 1.2, 12.8, -1.0, 6), below: R(19.6, B, 8.7, 26.4, -1.0, 10.5), boiler: R(20, B, 4.6, 26.2, -0.8, 8.5),
};
type Mats = Parameters<LevelBuilder['air']>[6]; type Opts = Parameters<LevelBuilder['air']>[7];
const room = (b: LevelBuilder, r: Room, m: Mats, o: Opts) => b.air(r.x0, r.y0, r.z0, r.x1, r.y1, r.z1, m, o);

/** Leaf of the jib door in the realistic picture: the corridor's paper runs on over it without a step in the pattern, and rail and skirting with it; a small knob and the crack give it away. Boards on the closet's side. */
function jibLeaf(d: MeshBuilder, w: number, h: number) {
  const z = -0.0355, X = 24.6 - w / 2, Y = F + 0.008, P = 'plastic_white', B = 'brass#spec0.6';
  d.box('castle_wood_b', [w, h, z * -1 + 0.02], [w / 2, h / 2, (0.02 + z) / 2], { skip: 'nz', bevel: 0.001 }); for (const y of [0.3, h - 0.3]) d.box('castle_wood_b', [w - 0.12, 0.1, 0.018], [w / 2, y, 0.029], { bevel: 0.002, tint: 0.9 });
  d.quad('wallpaper_cream', [w, 0, z], [0, 0, z], [0, h, z], [w, h, z], { uv: [[-(X + w), Y], [-X, Y], [-X, Y + h], [-(X + w), Y + h]] }); // in the wall's own measure, see addChart
  for (const [y, prof] of [[0.92, fine.PROFILE.dado], [0.004, fine.skirting(0.166, 0.034, false)]] as const) d.at([w - 0.002, y - (y > 0.5 ? 0.008 : 0), z], [0, Math.PI, 0], () => fine.along(d, P, prof, w - 0.004, null, 1, { seed: -(X + w) })); // cut back at the hinge, or it would not open
  for (const [q, yaw] of [[z, Math.PI], [0.02, 0]]) { const s = yaw ? -1 : 1; d.at([0, 0, q], [0, yaw, 0], () => d.at([s * (w - 0.055), 1.06, 0], [Math.PI / 2, 0, 0], () => d.lathe(B, [[0.017, 0], [0.017, 0.002], [0.0075, 0.004], [0.0065, 0.014], [0.0125, 0.02], [0.0145, 0.026], [0.0115, 0.032], [0.0003, 0.034]], [0, 0, 0], { seg: 20, tint: 2.4 }))); }
}
export function house(b: LevelBuilder) {
  const { hall, ball, chancery, telex, strong, visa, dining, pantry, study, wash, closet, corridor, bed, linen, stairs, kitchen, larder, below, boiler } = ROOMS;
  b.ambient = [0.0035, 0.0042, 0.006]; b.sky = [0.012, 0.015, 0.024]; b.density = 4;
  // ---- outside: the street in front, the roof on top
  b.air(-6, -0.2, 22, 36, 18, 36, { wall: 'sky', nz: 'plaster_cracked_c', ceil: 'sky', floor: 'asphalt_wet' }, { sky: true, density: 1.5, space: 'outdoor', name: 'street' });
  b.air(-4, ROOF, -4, 34, 18, 22, { wall: 'sky', ceil: 'sky', floor: 'asphalt_wet' }, { sky: true, density: 2, space: 'outdoor', name: 'roof' });
  b.solid(-6, -0.2, 34.4, 36, 11.5, 36, { wall: 'brick_c', floor: 'roof_slate' }); // terrace opposite
  b.solid(-6, -0.2, 22, 36, -0.06, 24.6, { wall: 'concrete_stained', floor: 'concrete_floor_b' }); // pavement
  b.solid(-4, ROOF, -4, 34, ROOF + 0.8, 0, { wall: 'brick_b', floor: 'concrete_stained' }); // rear parapet
  b.solid(-4, ROOF, 21.7, 34, ROOF + 0.75, 22, { wall: 'plaster_cracked_c', floor: 'concrete_stained' }); // front parapet
  b.solid(-4, ROOF, 0, -0.4, ROOF + 1.0, 21.7, { wall: 'brick_b', floor: 'concrete_stained' }); b.solid(30, ROOF, 0, 34, ROOF + 0.9, 21.7, { wall: 'brick_b', floor: 'concrete_stained' }); // the neighbours, a little higher, behind their party walls
  // chimney stacks: ours over the boiler house with the old boiler flue in its east end, ours between dining room and ballroom, and one on each party wall
  stack(b, STACK, 2.9, 0, [[24.0, 0], [24.62, 1], [25.24, 0]], { pots: 1 }); // the flues of the visa office, the boiler of today, the bedroom
  stack(b, [2.7, 9.75, 5.3, 10.75], 2.3, 0, [[3.1, 1], [3.72, 0], [4.34, 2], [4.92, 0]]); stack(b, [-3.4, 6, -0.9, 7.1], 2.4, 1.0, [[-2.95, 0], [-2.2, 2], [-1.45, 0]]); stack(b, [30.7, 12, 33.6, 13.1], 2.3, 0.9, [[31.2, 2], [31.85, 0], [32.5, 1], [33.1, 0]]);

  // ---- ground floor
  room(b, hall, { wall: 'wallpaper_cream', floor: 'marble_floor_b', ceil: 'plastic_white' }, { space: 'hall', name: 'hall' });
  const slab = { wall: 'plastic_white', floor: 'carpet_exec', ceil: 'plastic_white' };
  b.solid(12, 4.1, 9, 19, F, 10.7, slab); b.solid(12, 4.1, 10.7, 13.9, F, 21.6, slab); b.solid(17.1, 4.1, 10.7, 19, F, 21.6, slab); b.solid(13.9, 4.1, 19.9, 17.1, F, 21.6, slab);
  b.stairs(15.5, 0, 18.2, 0, 2.7, F, 7.5, { mat: 'marble_wall', riser: 'marble_wall', side: 'desk_wood_b', surface: 'carpet' });
  b.air(14, 7.3, 13.4, 17, ROOF, 17.4, { wall: 'plastic_white' }, { space: 'hall', name: 'skylight' });
  room(b, ball, { wall: 'wallpaper_red', floor: 'parquet', ceil: 'plastic_white' }, { space: 'hall', name: 'ballroom', density: 4.5 });
  b.solid(9.2, 4.1, 9, 11.6, F, 21.6, { wall: 'plastic_white', floor: 'parquet_b', ceil: 'plastic_white' });
  room(b, chancery, { wall: 'wallpaper_green', floor: 'linoleum_b', ceil: 'plaster_cracked_c' }, { space: 'corridor', name: 'chancery' });
  room(b, telex, { wall: 'office_wall_c', floor: 'carpet_office_b', ceil: 'ceiling_tile_b' }, { space: 'office', name: 'telex', density: 5 });
  room(b, strong, { wall: 'brick_painted_b', floor: 'concrete_floor_b', ceil: 'concrete_wall' }, { space: 'smallroom', name: 'strongroom' });
  room(b, visa, { wall: 'office_wall_b', floor: 'linoleum', ceil: 'ceiling_tile_b' }, { space: 'office', name: 'visa' });
  room(b, dining, { wall: 'wallpaper_green', floor: 'parquet_b', ceil: 'plastic_white' }, { space: 'office', name: 'dining' });
  room(b, pantry, { wall: 'bathroom_tile', floor: 'linoleum_b', ceil: 'plaster_cracked_c' }, { space: 'smallroom', name: 'pantry' });
  // ---- first floor
  room(b, study, { wall: 'wallpaper_green', floor: 'parquet_b', ceil: 'plastic_white' }, { space: 'office', name: 'study', density: 5 });
  room(b, wash, { wall: 'bathroom_tile_green', floor: 'marble_floor_b', ceil: 'plaster_cracked_c' }, { space: 'smallroom', name: 'washroom' });
  room(b, closet, { wall: 'plaster_cracked_b', floor: 'floorboards', ceil: 'castle_wood_b' }, { space: 'smallroom', name: 'closet', density: 6 });
  room(b, corridor, { wall: 'wallpaper_cream', floor: 'carpet_exec', ceil: 'plastic_white' }, { space: 'corridor', name: 'corridor' });
  room(b, bed, { wall: 'wallpaper_red', floor: 'carpet_exec_b', ceil: 'plastic_white' }, { space: 'office', name: 'bedroom' });
  room(b, linen, { wall: 'plaster_cracked_c', floor: 'floorboards', ceil: 'plaster_cracked_c' }, { space: 'smallroom', name: 'linen' });
  // ---- servants' stair, one shaft through three floors
  room(b, stairs, { wall: 'brick_painted', floor: 'concrete_floor_b', ceil: 'plaster_cracked_c' }, { space: 'stairwell', name: 'backstair' });
  const st = { wall: 'concrete_stained', floor: 'concrete_floor_b', ceil: 'concrete_stained' };
  b.solid(26.6, -2.1, 4.6, 29.6, -1.8, 6, st); b.solid(26.6, -0.3, 9.2, 29.6, 0, 10.7, st); b.solid(26.6, 1.9, 4.6, 29.6, 2.2, 6, st); b.solid(26.6, 4.1, 9.2, 29.6, F, 10.7, st);
  const fl = { mat: 'concrete_stained', solid: false }; b.stairs(27.3, B, 9.2, 0, 1.4, 1.8, 3.2, fl); b.stairs(28.9, -1.8, 6, 180, 1.4, 1.8, 3.2, fl); b.stairs(27.3, 0, 9.2, 0, 1.4, 2.2, 3.2, fl); b.stairs(28.9, 2.2, 6, 180, 1.4, 2.2, 3.2, fl);
  // under the last step of each flight a hand's breadth was open towards the landing: the lamp shone through it onto the wall. `outer`: throws a shadow, is not in the bake
  if (b.detail.fine) for (const [x, y, z] of [[27.3, -1.8, 6.016], [28.9, 0, 9.184], [27.3, 2.2, 6.016], [28.9, F, 9.184]]) b.outer.box('concrete_stained', [1.4, 0.15, 0.03], [x, y - 0.355, z], { bevel: 0 });
  // ---- basement
  room(b, kitchen, { wall: 'bathroom_tile', floor: 'castle_floor_b', ceil: 'plaster_cracked_c' }, { space: 'office', name: 'kitchen' });
  room(b, larder, { wall: 'brick_painted', floor: 'castle_floor_b', ceil: 'brick_painted' }, { space: 'smallroom', name: 'larder' });
  room(b, below, { wall: 'brick_painted', floor: 'castle_floor_b', ceil: 'brick_painted' }, { space: 'corridor', name: 'passage' });
  room(b, boiler, { wall: 'brick_painted_b', floor: 'concrete_floor_c', ceil: 'concrete_stained_b' }, { space: 'garage', name: 'boiler', density: 5 });

  // ---- doors and openings
  const pair = (id: string, x: number, y: number, z: number, axis: 'x' | 'z', w: number, h: number, wall: number, o: Partial<DoorDef> = {}, off = 0) => {
    const mats = { wall: 'desk_wood_b', ceil: 'desk_wood_b', floor: 'desk_wood_b' }; b.opening(x, y, z, axis, w * 2, h, wall + 0.02, mats);
    for (const s of [-1, 1] as const) { const p: V3 = axis === 'x' ? [x + s * w / 2, y, z + off] : [x + off, y, z + s * w / 2]; b.doors.push({ id: id + (s < 0 ? '_a' : '_b'), pos: p, axis, w: w - 0.012, h: h - 0.015, t: 0.05, mat: 'door_office', hinge: s < 0 ? 'lo' : 'hi', swing: 1, shut: true, guardsUse: true, fineLeaf: fine.panelled, ...o }); }
    const d = b.detail, t = wall + 0.1, W = 'desk_wood_b'; if (d.fine) { d.at([x, y, z], [0, axis === 'x' ? 0 : Math.PI / 2, 0], () => { // lining, and on both faces an architrave on plinths under a frieze and cornice
      for (const s of [-1, 1]) d.box(W, [0.02, h, wall + 0.02], [s * w, h / 2, 0], { bevel: 0.002 }); d.box(W, [w * 2, 0.02, wall + 0.02], [0, h - 0.005, 0], { bevel: 0.002 });
      for (const q of [0, Math.PI]) d.at([0, 0, 0], [0, q, 0], () => d.at([-w, 0, wall / 2 + 0.0005], [0, 0, 0], () => { fine.architrave(d, W, w * 2, h - 0.012, 0.15, 0.045); for (const s of [-0.077, w * 2 + 0.077]) d.box(W, [0.162, 0.26, 0.052], [s, 0.13, 0.026], { bevel: 0.004 }); fine.hood(d, W, -0.15, h + 0.138, w * 2 + 0.3, 0.3, 0.11); }));
    }); return; } d.at([x, y, z], [0, axis === 'x' ? 0 : Math.PI / 2, 0], () => { for (const s of [-1, 1]) d.box('desk_wood_b', [0.13, h + 0.1, t], [s * (w + 0.055), (h + 0.1) / 2, 0]); d.box('desk_wood_b', [w * 2 + 0.36, 0.2, t + 0.08], [0, h + 0.1, 0], { bevel: 0.02 }); });
  };
  pair('ball', 11.8, 0, 16.6, 'z', 0.85, 2.5, 0.4); pair('study', 19.7, F, 17.2, 'z', 0.8, 2.35, 1.4, {}, -0.56); pair('front', 15.5, 0, 21.8, 'x', 0.85, 2.7, 0.4, { locked: true, guardsUse: false, mat: 'painted_door_c', fineLeaf: undefined });
  const wood = { frame: 'desk_wood_b', fineLeaf: fine.panelled };
  b.door('gallery', 11.8, F, 13.4, 'z', { wall: 0.4, ...wood }); b.door('dine_ball', 3, 0, 8.8, 'x', { wall: 0.4, ...wood }); b.door('dine_hall', 12.55, 0, 8.8, 'x', { hinge: 'hi', /* the sofa stands on the other side */ wall: 0.4, open: true, shut: false, ...wood }); b.door('dine_pantry', 13.4, 0, 3.4, 'z', { wall: 0.4, mat: 'painted_door_b', frame: 'painted_door_b', open: true, shut: false });
  b.door('pantry_hall', 17.2, 0, 8.8, 'x', { wall: 0.4, hinge: 'hi', mat: 'painted_door_b', frame: 'painted_door_b' }); b.opening(19.7, 0, 11.9, 'z', 1.5, 2.4, 1.42, { wall: 'desk_wood_b', ceil: 'desk_wood_b', floor: 'marble_floor_b' });
  b.door('telex', 23.4, 0, 13, 'x', { ...wood }); b.door('strong', 27.3, 0, 14.2, 'z', { mat: 'door_steel_b', metal: true, frame: 'painted_metal_green', open: true, shut: false, hinge: 'hi' }); b.door('visa', 24.6, 0, 10.8, 'x', { mat: 'door_office', open: true, shut: false, ...wood });
  b.door('chan_stair', 28.4, 0, 10.8, 'x', { hinge: 'hi', mat: 'painted_door', frame: 'painted_door' }); b.door('corr_stair', 26.5, F, 9.95, 'z', { hinge: 'hi', mat: 'painted_door', frame: 'painted_door' }); b.door('base_stair', 26.5, B, 9.95, 'z', { hinge: 'hi', mat: 'painted_door', frame: 'painted_door', open: true, shut: false });
  b.opening(19.1, F, 9.85, 'z', 1.3, 2.3, 0.22, { wall: 'desk_wood_b', ceil: 'desk_wood_b', floor: 'carpet_exec' }); b.opening(27.3, F, 19.4, 'z', 0.95, 2.1, 0.22, { wall: 'desk_wood_b', ceil: 'desk_wood_b', floor: 'marble_wall' });
  b.door('bedroom', 13, F, 8.8, 'x', { hinge: 'hi', wall: 0.4, ...wood, open: true, shut: false }); b.door('linen', 17.3, F, 8.8, 'x', { wall: 0.4, mat: 'painted_door_b', frame: 'painted_door_b' });
  b.door('kitchen', 19.5, B, 9.6, 'z', { mat: 'painted_door_b', frame: 'painted_door_b', open: true, shut: false }); b.door('boiler', 22.2, B, 8.6, 'x', { mat: 'painted_door', frame: 'painted_door' }); b.opening(12.9, B, 3.6, 'z', 1.1, 2.0, 0.22, { wall: 'brick_painted', ceil: 'brick_painted', floor: 'castle_floor_b' });
  // the jib door: from the corridor it is only a panel that does not quite meet
  b.opening(24.6, F - 0.1, 11.2, 'x', 0.86, 2.1, 1.02, { wall: 'plaster_cracked_b', ceil: 'castle_wood_b', floor: 'floorboards' });
  b.doors.push({ id: 'jib', pos: [24.6, F, 10.74], axis: 'x', w: 0.85, h: 1.98, t: 0.04, mat: 'wallpaper_cream', hinge: 'lo', swing: 1, guardsUse: false, shut: false, fineLeaf: jibLeaf });
  b.opening(23.8, F + 1.1, 13.5, 'x', 1.6, 1.1, 0.24, { wall: 'plaster_cracked_b', ceil: 'castle_wood_b', floor: 'castle_wood_b' }); // behind the mirror

  // ---- windows on the street
  sash(b, 2.7, 0.75, 1.7, 4.4, { curtain: 'red', shut: 0.3 }); sash(b, 6.6, 0.75, 1.7, 4.4, { curtain: 'red', shut: 0.16, net: true });
  sash(b, 22.2, 0.95, 1.3, 1.6, { board: 3 }); sash(b, 25.4, 0.95, 1.3, 1.6, { board: 4 }); sash(b, 22.2, F + 0.45, 1.4, 2.1, { curtain: 'green', shut: 0.24 }); sash(b, 25.4, F + 0.45, 1.4, 2.1, { curtain: 'green', shut: 0.42, net: true }); sash(b, 28.6, F + 1.2, 0.7, 1.1); sash(b, 15.5, F + 0.6, 1.9, 1.95, { curtain: 'red', shut: 0.18 });

  // ---- balustrades and galleries
  rail(b, [13.96, F, 10.76], [13.96, F, 19.84]); rail(b, [17.04, F, 10.76], [17.04, F, 19.84]); rail(b, [13.96, F, 19.84], [17.04, F, 19.84], { post: false });
  for (const x of [14.12, 16.88]) rail(b, [x, 0.12, 18.15], [x, F, 10.85], { step: 0.3 });
  rail(b, [9.26, F, 9.05], [9.26, F, 21.55], { mat: 'desk_wood_b' });
  rail(b, [28.1, -3.5, 9.1], [28.1, -1.8, 6.05], { mat: 'painted_metal_green', step: 0.4, post: false }); rail(b, [28.1, 0, 9.2], [28.1, 2.2, 6.05], { mat: 'painted_metal_green', step: 0.4, post: false }); rail(b, [28.1, -1.8, 6.05], [28.1, 0, 9.15], { mat: 'painted_metal_green', step: 0.4, post: false }); rail(b, [28.1, 2.2, 6.05], [28.1, F, 9.15], { mat: 'painted_metal_green', step: 0.4, post: false }); rail(b, [26.65, F, 9.24], [28.1, F, 9.24], { mat: 'painted_metal_green', post: false });
  for (const [p, q] of [[[28.1, -3.5, 9.1], [28.1, -1.8, 6.05]], [[28.1, 0, 9.2], [28.1, 2.2, 6.05]], [[28.1, -1.8, 6.05], [28.1, 0, 9.15]], [[28.1, 2.2, 6.05], [28.1, F, 9.15]]] as [V3, V3][]) string(b, p, q, 'painted_metal_green');
  const column = (x: number, y: number, z: number, h: number, r = 0.2) => { const d = b.detail; if (d.fine) fine.column(d, x, y, z, h, r); else d.box('marble_wall', [r * 2.6, 0.16, r * 2.6], [x, y + 0.08, z], { bevel: 0.015 }); if (!d.fine) d.lathe('marble_wall_c', [[r * 1.18, 0.16], [r * 1.22, 0.22], [r, 0.3], [r * 0.97, h * 0.4], [r * 0.85, h - 0.4], [r * 0.95, h - 0.36], [r * 0.9, h - 0.32], [r * 1.3, h - 0.14]], [x, y, z], { seg: 12 }); if (!d.fine) d.box('marble_wall', [r * 2.7, 0.14, r * 2.7], [x, y + h - 0.07, z], { bevel: 0.015 }); d.collide([r * 1.9, h, r * 1.9], [x, y + h / 2, z], { surface: 'stone' }); };
  for (const z of [11.4, 14.2, 19.2]) column(9.45, 0, z, 4.1); for (const x of [13.75, 17.25]) for (const z of [10.55, 19.9]) column(x, 0, z, 4.1);

  // ---- the loft: a crawl under the slates, boards and joists
  const boards = { wall: 'castle_wood_b', floor: 'floorboards', ceil: 'castle_beam' }, lo: Opts = { space: 'smallroom', name: 'loft', density: 4 };
  const loft = (x0: number, z0: number, x1: number, z1: number, h = 1.0) => b.air(x0, LOFT, z0, x1, LOFT + h, z1, boards, lo);
  loft(4.1, 6.1, 18, 7.2); loft(3.3, 13.0, 6.2, 16.2, 1.15); loft(4.1, 7.2, 5.2, 13.0); loft(6.2, 14.1, 9.9, 15.2); loft(9.9, 10.2, 10.95, 20.2);
  for (const [x0, z0, x1, z1] of [[5.6, 6.1, 5.75, 7.2], [8.6, 6.1, 8.75, 7.2], [11.6, 6.1, 11.75, 7.2], [14.4, 6.1, 14.55, 7.2]]) b.detail.box('castle_beam', [x1 - x0, 0.14, z1 - z0], [(x0 + x1) / 2, LOFT + 0.93, (z0 + z1) / 2]);
  b.air(16.2, LOFT + 1, 6.2, 17.1, ROOF, 7.1, { wall: 'castle_wood_b' }); b.grate('hatch', [16.65, ROOF + 0.02, 6.65], [0, 1, 0], [0.96, 0.96], 'castle_wood');
  b.air(4.15, 7.3, 14.15, 5.05, LOFT, 15.05, { wall: 'plaster_cracked_c' }); // the ceiling rose
  for (const [i, z] of [11.2, 15.0, 18.9].entries()) { b.air(9.95, 7.3, z - 0.5, 10.9, LOFT, z + 0.5, { wall: 'castle_wood_b' }); b.grate('gal' + i, [10.425, LOFT + 0.02, z], [0, 1, 0], [0.95, 1.0], 'vent_grate_b'); }
  b.air(17, 7.1, 6.2, 17.9, LOFT, 7.1, { wall: 'castle_wood_b' }); b.grate('linen_hatch', [17.45, LOFT + 0.02, 6.65], [0, 1, 0], [0.92, 0.92], 'castle_wood');

  flue(b);
  // ---- the ventilation duct over the ground floor
  b.duct([[24.45, DUCT, FLUE.z], [22.9, DUCT, FLUE.z]]); b.duct([[22.9, DUCT, FLUE.z], [22.9, DUCT, 18.2]]); b.duct([[22.9, DUCT, 10.0], [19.5, DUCT, 10.0]]);
  b.air(22.45, DUCT + 1, 12.0, 23.35, F - 0.1, 12.9, { wall: 'castle_wood_b' }); // trap in the closet floor
  b.grate('hall_vent', [19, DUCT + 0.5, 10.0], [-1, 0, 0]);
  const down = (id: string, x: number, z: number, y: number) => { b.air(x - 0.45, y, z - 0.45, x + 0.45, DUCT, z + 0.45, { wall: 'vent_metal' }); b.grate(id, [x, DUCT + 0.015, z], [0, 1, 0], [0.92, 0.92]); };
  down('visa_vent', 22.9, 7.4, 2.8); down('telex_vent', 22.9, 14.18, 2.8); // just north of Pike: from the duct behind it both heads are in one view
  // air return at floor level between the hall and the telex room
  b.air(18.98, 0.06, 19.1, 20.42, 1.04, 20.1, { wall: 'vent_metal_b', floor: 'vent_metal_b', ceil: 'vent_metal_b' }, { space: 'vent', name: 'return', damp: 1 }); b.grate('ret_hall', [19, 0.55, 19.6], [-1, 0, 0]); b.grate('ret_telex', [20.4, 0.55, 19.6], [1, 0, 0]);
  // ---- dumb waiter
  b.air(16.1, B + 0.5, 0, 17.3, 7.0, 1.02, { wall: 'brick_painted', floor: 'concrete_stained', ceil: 'castle_wood' }, { space: 'garage', name: 'lift' });
  for (const y of [B, 0, F]) b.air(16.18, y + 0.8, 0.98, 17.22, y + 1.9, 1.24, { wall: 'desk_wood', floor: 'desk_wood', ceil: 'desk_wood' });
  // a serving counter under each hatch: also the step you need to climb in
  for (const y of [B, 0, F]) { b.detail.box('desk_wood', [1.3, 0.05, 0.42], [16.7, y + 0.775, 1.4], { bevel: 0.01, tess: 0.6 }); for (const s of [-1, 1]) b.detail.box('desk_wood', [0.06, 0.75, 0.34], [16.7 + s * 0.58, y + 0.375, 1.38], { tess: 0.6 }); b.detail.collide([1.3, 0.8, 0.4], [16.7, y + 0.4, 1.4], { surface: 'wood' }); }

  b.dynProp('lift', 'm3_lift', 16.7, F + 0.8, 0.5, 0); b.dynProp('mirror', 'm3_mirror', 23.8, F + 1.1, 13.6, 0);
  mouldings(b); b.hull(() => facades(b));
}

/** The old boiler flue: 90 cm square, straight up from the boiler room, gathered over to the east beside the first floor, straight on through the stack. */
export const FLUE = { z: 3.6, r: 0.45, low: 25.4, high: 26.5, bend: [4.7, 6.4], foot: B + 0.25, door: ROOF + 0.2, top: ROOF + 2.9 } as const;
const STACK: [number, number, number, number] = [23.6, 2.8, 27.3, 4.4];

/**
 * A brick chimney stack [x0, z0, x1, z1] on the roof, `h` high from `up` above the leads. `flues`: x of each pot and its kind (0 roll top, 1 cowl, 2 capped with a ridge tile).
 * `pots`: how many of the kinds are left out at the end for something else (our own has the big flue there).
 */
function stack(b: LevelBuilder, [x0, z0, x1, z1]: [number, number, number, number], h: number, up: number, flues: [number, number][], o: { pots?: number } = {}) {
  const d = b.detail, y = ROOF + up, B1 = 'brick_stock', C = 'concrete_stained', cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, l = z1 - z0, course = 0.075;
  b.solid(x0, y, z0, x1, y + h, z1, { wall: B1, floor: C });
  const band = (mat: string, y0: number, y1: number, out: number, tint = 1, bevel = 0.006) => { for (const s of [-1, 1]) { d.box(mat, [w + out * 2, y1 - y0, out], [cx, (y0 + y1) / 2, cz + s * (l + out) / 2], { tint, bevel, tess: 0.7 }); d.box(mat, [out, y1 - y0, l], [cx + s * (w + out) / 2, (y0 + y1) / 2, cz], { tint, bevel, tess: 0.7 }); } };
  // string course, then three oversailing courses and a blocking course on top of them
  band(B1, y + h - 0.76, y + h - 0.76 + course, 0.035, 0.95); [0.03, 0.06, 0.09].forEach((q, i) => band(B1, y + h - 0.5 + i * course, y + h - 0.5 + (i + 1) * course, q, 1.02 - i * 0.03)); band(B1, y + h - 0.275, y + h - 0.05, 0.065, 0.92); band(C, y + h - 0.05, y + h, 0.08, 0.8);
  // lead: an apron dressed over the leads and turned up the brick in sheets of 60 cm, lapped, under a cover flashing that is wedged into a joint
  const L = 'painted_metal_grey'; band(L, y, y + 0.024, 0.17, 1.0, 0.008); band(L, y, y + 0.15, 0.011, 0.85, 0); band(L, y + 0.14, y + 0.225, 0.017, 1.1, 0.004);
  for (const s of [-1, 1]) { for (let i = 0, n = Math.round(w / 0.6), g = w / n; i < n; i++) { const x = x0 + (i + 0.5) * g; d.box(L, [0.012, 0.215, 0.006], [x0 + i * g + 0.05, y + 0.112, cz + s * (l / 2 + 0.019)], { tint: 1.25, bevel: 0.002 }); for (const q of [-0.16, 0.16]) d.box(L, [0.035, 0.018, 0.02], [x + q, y + 0.232, cz + s * (l / 2 + 0.006)], { tint: 1.2, bevel: 0.003 }); }
    for (let i = 0, n = Math.round(l / 0.6), g = l / n; i < n; i++) { const q = z0 + (i + 0.5) * g; d.box(L, [0.006, 0.215, 0.012], [cx + s * (w / 2 + 0.019), y + 0.112, z0 + i * g + 0.05], { tint: 1.25, bevel: 0.002 }); for (const e of [-0.16, 0.16]) d.box(L, [0.02, 0.018, 0.035], [cx + s * (w / 2 + 0.006), y + 0.232, q + e], { tint: 1.2, bevel: 0.003 }); }
    for (const e of [-1, 1]) d.sphere(L, 0.045, [cx + s * (w / 2 + 0.03), y + 0.02, cz + e * (l / 2 + 0.03)], { seg: 8, rings: 5, tint: 1.1 }); }
  // the iron strap that keeps it together, with its bolts, and damp that has bled from it
  const sy = y + h * 0.56; band('rust_metal_b', sy, sy + 0.055, 0.012, 0.75, 0); for (const s of [-1, 1]) for (const x of [x0 + 0.12, x1 - 0.12]) { d.box('rust_metal_b', [0.05, 0.13, 0.02], [x, sy + 0.028, cz + s * (l / 2 + 0.02)], { bevel: 0.004, tint: 0.7 }); d.cyl('rust_metal_b', 0.013, 0.013, 0.03, [x, sy + 0.028, cz + s * (l / 2 + 0.04)], { rot: [Math.PI / 2, 0, 0], seg: 6 }); }
  // flaunching: mortar swept up round the pots
  const T = y + h, X1 = o.pots ? 25.75 : x1, a: V3[] = [[x0 - 0.05, T, z0 - 0.05], [X1 + 0.05, T, z0 - 0.05], [X1 + 0.05, T, z1 + 0.05], [x0 - 0.05, T, z1 + 0.05]], c: V3[] = [[x0 + 0.26, T + 0.15, cz - 0.16], [X1 - 0.26, T + 0.15, cz - 0.16], [X1 - 0.26, T + 0.15, cz + 0.16], [x0 + 0.26, T + 0.15, cz + 0.16]];
  d.quad(C, c[3], c[2], c[1], c[0], { tint: 0.85 }); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; d.quad(C, a[j], a[i], c[i], c[j], { tint: 0.8 }); }
  flues.forEach(([x, kind], i) => { const t = 0.86 + ((i * 7 + Math.round(x * 3)) % 4) * 0.07, H = [0.78, 0.62, 0.7][kind];
    d.lathe('terracotta', [[0.17, 0], [0.165, 0.1], [0.185, 0.12], [0.185, 0.16], [0.15, 0.19], [0.13, H - 0.16], [0.16, H - 0.13], [0.165, H - 0.08], [0.145, H - 0.05], [0.15, H], [0.105, H], [0.1, H - 0.2]], [x, T + 0.1, cz], { seg: 14, tint: t, tess: 0.5 }); d.lathe('plastic_black', [[0.1, 0], [0.0001, 0.001]], [x, T + H - 0.1, cz], { seg: 10, tint: 0.3 });
    if (kind === 1) { d.cyl('galvanised', 0.1, 0.1, 0.34, [x, T + H + 0.24, cz], { seg: 12, tint: 0.7 }); for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + 0.4; d.box('galvanised', [0.02, 0.16, 0.004], [x + Math.cos(q) * 0.1, T + H + 0.46, cz + Math.sin(q) * 0.1], { rot: [0, -q, 0], tint: 0.6 }); } d.lathe('galvanised', [[0.19, 0], [0.18, 0.012], [0.0001, 0.12]], [x, T + H + 0.52, cz], { seg: 12, tint: 0.7 }); d.lathe('galvanised', [[0.0001, 0.02], [0.185, 0]], [x, T + H + 0.52, cz], { seg: 12, tint: 0.35, inside: false }); }
    if (kind === 2) d.cyl('terracotta', 0.17, 0.17, 0.36, [x, T + 0.1 + H, cz], { seg: 14, arc: Math.PI, rot: [Math.PI / 2, 0, Math.PI / 2], caps: false, tint: t * 0.9 }); });
}

/** Everything inside the old flue, its doors and its mouth. It has been cold since the oil boiler came with a pipe of its own; the ventilation of 1937 blows into it. */
function flue(b: LevelBuilder) {
  const { z, r, low, high, bend, foot, door, top } = FLUE, [y0, y1] = bend, d = b.detail, S = 'brick_soot', T = 'brick_soot_b', soot = { wall: S, floor: S, ceil: S }, tar = { wall: T, floor: T, ceil: T }, fo: Opts = { space: 'garage', name: 'flue', density: 3 }, IR = 'rust_metal', FR = 'rust_metal_b', OUT = 'brick_stock';
  b.air(low - r, foot, z - r, low + r, y0, z + r, tar, fo); b.air(low - r, y0, z - r, high + r, y1, z + r, tar, fo); b.air(high - r, y1, z - r, high + r, top, z + r, soot, fo);
  // gathered over: a ramp of brick on the east side, the same slope hanging over on the west
  b.face(T, [low + r, y0, z + r], [low + r + 0.0001, y0, z - r], [high + r, y1, z - r], [high + r, y1, z + r], { density: 3 }); b.face(T, [low - r, y0, z - r], [low - r, y0, z + r], [high - r, y1, z + r], [high - r, y1, z - r], { density: 3 });
  // the sweep's door on the roof, the ash door in the boiler room, and the iron door into the duct
  b.air(high - r, door, z + r - 0.02, high + r, door + 0.96, STACK[3], soot, fo); b.grate('soot', [high, door + 0.48, STACK[3]], [0, 0, 1], [0.9, 0.96], IR);
  b.air(low - r, foot, z + r - 0.02, low + r, foot + 0.96, 4.62, tar, fo); b.grate('ash', [low, foot + 0.48, 4.6], [0, 0, 1], [0.9, 0.96], IR);
  b.grate('damper', [low - r, DUCT + 0.49, z], [1, 0, 0], [0.88, 0.96], IR);
  const frame = (at: V3, yaw: number, w: number, h: number) => d.at(at, [0, yaw, 0], () => { for (const s of [-1, 1]) d.box(FR, [0.09, h + 0.18, 0.03], [s * (w / 2 + 0.045), h / 2, 0.012], { bevel: 0.006, tint: 0.8 }); for (const q of [-0.045, h + 0.045]) d.box(FR, [w, 0.09, 0.03], [0, q, 0.012], { bevel: 0.006, tint: 0.8 }); for (const s of [-1, 1]) for (const q of [-0.045, h / 2, h + 0.045]) d.sphere(FR, 0.014, [s * (w / 2 + 0.05), q, 0.028], { seg: 6, rings: 3 }); });
  frame([high, door, STACK[3]], 0, 0.9, 0.96); frame([low, foot, 4.6], 0, 0.9, 0.96);
  // a brick lintel course over each door
  for (const [x, y, q, m] of [[high, door + 1.05, STACK[3], OUT], [low, foot + 1.05, 4.6, 'brick_painted']] as const) for (let i = -6; i <= 6; i++) d.box(m, [0.07, 0.215, 0.02], [x + i * 0.079, y + 0.11, q + 0.008], { rot: [0, 0, -i * 0.018], tint: 0.85 + (i & 1) * 0.08, bevel: 0.003 });
  // climbing irons: staples of inch bar let into the east wall, a foot apart, one a little loose
  const east = (y: number) => (y <= y0 ? low : y >= y1 ? high : low + (high - low) * (y - y0) / (y1 - y0)) + r;
  for (let y = foot + 0.3, i = 0; y < door + 0.1; y += 0.3, i++) { const x = east(y), out = 0.15, k = i === 23 ? 0.05 : 0; d.tube(IR, [[x + 0.02, y, z - 0.17], [x - out + 0.03, y - 0.004, z - 0.17], [x - out, y - 0.006 - k, z - 0.145], [x - out, y - 0.006 - k, z + 0.145], [x - out + 0.03, y - 0.004, z + 0.17], [x + 0.02, y, z + 0.17]], 0.0125, { seg: 6, tint: 0.9 }); }
  // register plate on its slide in the wall, drawn out as far as it goes; the chain that worked it
  d.box(IR, [0.8, 0.012, 0.2], [low, 4.42, z - r + 0.1], { tint: 0.55 }); d.box(IR, [0.88, 0.05, 0.03], [low, 4.39, z - r + 0.016], { tint: 0.7 }); d.box(IR, [0.88, 0.05, 0.03], [low, 4.45, z - r + 0.016], { tint: 0.7 }); for (let i = 0; i < 26; i++) d.box(IR, [i & 1 ? 0.004 : 0.018, 0.034, i & 1 ? 0.018 : 0.004], [low + 0.33, 4.4 - i * 0.028, z - r + 0.18], { tint: 0.7, tess: 9 });
  // putlog holes of the scaffold of 1851, never filled
  for (const [x, y] of [[low - 0.2, 0.1], [low + 0.22, 1.7], [low - 0.2, 1.7], [high - 0.2, 7.3], [high + 0.22, 7.3], [low + 0.22, -1.5]]) b.air(x - 0.055, y, z - r - 0.16, x + 0.055, y + 0.075, z - r + 0.01, soot, { ...fo, name: 'putlog' });
  // where the visa office had its fireplace: bricked up, with an air brick that lets a little light and talk through
  d.box('terracotta', [0.24, 0.165, 0.02], [low - 0.12, 1.62, z + r - 0.008], { tint: 0.7, bevel: 0.004 }); for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) d.box('embers#glow0.5', [0.022, 0.032, 0.004], [low - 0.215 + k * 0.038, 1.57 + i * 0.05, z + r - 0.019], { tint: 0.5, tess: 9 });
  // soot and mortar that came down, a jackdaw's sticks on the slope
  d.lathe(T, [[0.42, 0], [0.33, 0.05], [0.2, 0.1], [0.0001, 0.125]], [low - 0.08, foot, z - 0.12], { seg: 11, tint: 0.6 }); for (let i = 0; i < 14; i++) d.box('rock', [0.05, 0.03, 0.04], [low + Math.sin(i * 7.1) * 0.36, foot + 0.02, z + Math.cos(i * 4.3) * 0.36], { rot: [i, i * 2, 0], tint: 0.35, tess: 9 });
  for (let i = 0; i < 16; i++) { const t = 0.1 + (i % 5) * 0.03, y = y0 + (y1 - y0) * t; d.tube('bark', [[east(y) - 0.03, y + 0.05, z + 0.3 - i * 0.012], [east(y) - 0.05 - (i % 3) * 0.05, y + 0.1 + (i % 4) * 0.02, z + 0.42 - (i % 6) * 0.03]], 0.005, { seg: 4, tint: 0.6 }); }
  // the mouth: four brick piers and a stone over them, which keeps the rain out and lets the draught through
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.solid(high + s * 0.56 - 0.11, top, z + q * 0.56 - 0.11, high + s * 0.56 + 0.11, top + 0.3, z + q * 0.56 + 0.11, { wall: OUT, floor: OUT }); b.solid(high - 0.78, top + 0.3, z - 0.78, high + 0.78, top + 0.38, z + 0.78, { wall: 'concrete_stained', floor: 'concrete_stained', ceil: 'concrete_stained' });
  b.climb({ id: 'flue', path: [[low, foot, z], [low, y0 - 0.15, z], [low + 0.03, y0, z], [high - 0.03, y1, z], [high, y1 + 0.15, z], [high, door, z]], n: [1, 0], tight: true, exits: [{ at: door, to: [high, door, z + 0.75] }, { at: DUCT, to: [low - 0.85, DUCT, z] }] });
}

function mouldings(b: LevelBuilder) {
  const r = ROOMS, w = 'desk_wood', p = 'plastic_white', up = (q: Room, y: number): Room => ({ ...q, y0: y });
  trim(b, r.hall, { skirt: 'marble_wall_b', h: 0.24, panel: 'wainscot', dado: w, dadoY: 1.05 }); trim(b, up(r.hall, F), { skirt: p, dado: p, cornice: p, picture: p });
  trim(b, r.ball, { skirt: p, h: 0.24, panel: 'wainscot', dado: p, dadoY: 1.0 }); trim(b, up(r.ball, F), { skirt: null, cornice: p, picture: 'gold_frame' });
  trim(b, r.chancery, { skirt: w, dado: w }); trim(b, r.telex, { skirt: w, h: 0.12 }); trim(b, r.visa, { skirt: w, h: 0.12, dado: w, dadoY: 0.86 }); trim(b, r.dining, { skirt: p, panel: 'wainscot', dado: w, cornice: p });
  trim(b, r.study, { skirt: w, h: 0.22, panel: 'wainscot', dado: w, cornice: p, picture: w }); trim(b, r.corridor, { skirt: p, dado: p, cornice: p }); trim(b, r.bed, { skirt: p, cornice: p, picture: p }); trim(b, r.linen, { skirt: p, h: 0.12 });
  // the ways without a door: study to washroom, gallery to corridor, hall to chancery
  cased(b, 27.2, 27.4, F, 18.925, 19.875, 2.1, ['desk_wood_b', 0.12], [p, 0.1]); cased(b, 19, 19.2, F, 9.2, 10.5, 2.3, ['desk_wood_b', 0.15], ['desk_wood_b', 0.15]); cased(b, 19, 20.4, 0, 11.15, 12.65, 2.4, ['desk_wood_b', 0.15], ['desk_wood_b', 0.12]);
  // plaster ceilings: a border, panels, and a rose where the lamp hangs
  ceiling(b, { ...r.ball, x1: 9.2 }, 7.3, 3, 4, [4.6, 14.6]); ceiling(b, { x0: 12, y0: 0, z0: 17.6, x1: 19, y1: 7.3, z1: 21.6 }, 7.3, 3, 1); ceiling(b, { x0: 12, y0: 0, z0: 9, x1: 19, y1: 7.3, z1: 13.2 }, 7.3, 3, 1); ceiling(b, r.study, 7.3, 2, 3, [23.8, 17.6]); ceiling(b, r.dining, 3.0, 4, 2, [7.4, 4.4]); ceiling(b, r.bed, 7.1, 2, 2, [10.6, 4.9]);
  // the slabs of the galleries: a moulded edge towards the hall and the ballroom
  const d = b.detail; if (d.fine) for (const [x, z, yaw, l] of [[9.2, 9, -90, 12.6], [13.9, 19.9, 90, 9.2], [17.1, 10.7, -90, 9.2], [17.1, 19.9, 180, 3.2]] as const) d.at([x, F - 0.0005, z], [0, yaw * Math.PI / 180, 0], () => fine.along(d, p, fine.PROFILE.edge, l, null, null));
  const edge = (x: number, z: number, w: number, l: number) => { if (d.fine) return; b.detail.box(p, [w, 0.07, l], [x, 4.36, z], { bevel: 0.015, tess: 1.4 }); b.detail.box(p, [w * 0.7, 0.06, l], [x, 4.12, z], { bevel: 0.012, tess: 1.4 }); };
  edge(9.17, 15.3, 0.1, 12.5); edge(13.93, 15.3, 0.1, 9.1); edge(17.07, 15.3, 0.1, 9.1); edge(15.5, 19.87, 3.1, 0.1);
  // the stair: a panelled well with a cupboard in it, and brass rods on the carpet
  if (d.fine) { const n = Math.round(F / 0.175), ry = F / n, tz = 7.5 / n; d.at([14.75, 0, 18.2], [0, 0, 0], () => fine.along(d, 'carpet_exec', fine.runner(n, ry, tz), 1.5, 0, 0, { thick: 0.011 })); for (let i = 0; i < n; i++) { const y = (i + 1) * ry, z = 18.2 - i * tz; for (const x of [14.16, 16.25]) d.at([x, y - 0.03, z], [0, 0, 0], () => fine.along(d, 'marble_wall', [[0, 0], [0.004, 0], ...fine.NOSE, [-0.02, 0.0305]], 0.59, null, null)); d.cyl('lon_brass', 0.006, 0.006, 1.6, [15.5, y - ry + 0.02, z + 0.02], { rot: [0, 0, Math.PI / 2], seg: 12 }); for (const x of [14.7, 16.3]) d.box('lon_brass', [0.022, 0.03, 0.03], [x, y - ry + 0.02, z + 0.015], { bevel: 0.004 }); } return; }
  d.quad('carpet_exec', [14.75, 0.02, 18.24], [16.25, 0.02, 18.24], [16.25, 0.02, 18.2], [14.75, 0.02, 18.2]); const n = Math.round(4.4 / 0.175), ry = 4.4 / n, tz = 7.5 / n; for (let i = 0; i < n; i++) { const y = (i + 1) * ry + 0.008, z = 18.2 - i * tz; d.quad('carpet_exec', [14.75, y, z + 0.024], [16.25, y, z + 0.024], [16.25, y, z - tz], [14.75, y, z - tz], { tess: 9 }); d.quad('carpet_exec', [14.75, y - ry, z + 0.008], [16.25, y - ry, z + 0.008], [16.25, y, z + 0.022], [14.75, y, z + 0.022], { tess: 9, tint: 0.8 }); d.box('brass#spec0.5', [1.56, 0.014, 0.014], [15.5, y - ry + 0.012, z + 0.018], { tess: 9 }); }
}

/** Ribbed plaster ceiling: nx by nz panels inside a border, with an optional rose. Drawn, not built: nobody touches it. */
function ceiling(b: LevelBuilder, r: Room, y: number, nx: number, nz: number, rose?: [number, number]) {
  const d = b.detail, p = 'plastic_white', w = r.x1 - r.x0, l = r.z1 - r.z0, m = 0.42, air = (x: number, z: number) => b.isAir([x, y - 0.05, z]) && !b.isAir([x, y + 0.06, z]);
  const rib = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(L / 0.5)); for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (!air(x, z)) continue; const al = Math.abs(x1 - x0) > 0.01; d.box(p, al ? [L / k, 0.045, 0.09] : [0.09, 0.045, L / k], [x, y - 0.022, z], { skip: 'py', tess: 2 }); } };
  const cw = (w - m * 2) / nx, cl = (l - m * 2) / nz, g = 0.13; if (d.fine) {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = r.x0 + m + i * cw + g, z = r.z0 + m + j * cl + g; d.at([x, y, z], [Math.PI / 2, 0, 0], () => fine.around(d, p, fine.PROFILE.rib, cw - g * 2, cl - g * 2, (u, v) => air(x + u, z + v))); }
    if (rose) fine.rose(d, p, rose[0], y, rose[1], Math.min(1.1, w / 4.4), b.isAir([rose[0], y + 0.06, rose[1]]) ? 0.66 : 0); return;
  } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = r.x0 + m + i * cw + g, c = r.z0 + m + j * cl + g, e = a + cw - g * 2, f = c + cl - g * 2; rib(a, c, e, c); rib(a, f, e, f); rib(a, c, a, f); rib(e, c, e, f); }
  if (rose) { const [x, z] = rose; for (const [q, h] of [[0.95, 0.05], [0.78, 0.08], [0.58, 0.05]] as const) for (let i = 0; i < 20; i++) { const a0 = i / 20 * Math.PI * 2, a = a0 + Math.PI / 20; if (air(x + Math.cos(a) * q, z + Math.sin(a) * q)) d.box(p, [q * 0.32, h, 0.07], [x + Math.cos(a) * q, y - h / 2, z + Math.sin(a) * q], { rot: [0, Math.PI / 2 - a, 0], skip: 'py', tess: 9 }); } for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; if (air(x + Math.cos(a) * 0.86, z + Math.sin(a) * 0.86)) d.sphere(p, [0.07, 0.03, 0.13], [x + Math.cos(a) * 0.68, y - 0.03, z + Math.sin(a) * 0.68], { seg: 6, rings: 3 }); } }
}
/** Terrace opposite and the front of the embassy: sashes, doors, steps. */
export function facades(b: LevelBuilder) {
  const d = b.detail, w = 'plastic_white', win = (x: number, y: number, ww: number, h: number, z: number, f: number, lit: string | null) => { const q = (m: string, zz: number, t = 1) => d.quad(m, [x - f * ww / 2, y, zz], [x + f * ww / 2, y, zz], [x + f * ww / 2, y + h, zz], [x - f * ww / 2, y + h, zz], { tint: t }); q(lit ?? 'glass_dark#spec0.7', z + f * 0.015, lit ? 1.1 : 0.8); for (const s of [-1, 1]) d.box(w, [0.1, h + 0.2, 0.08], [x + s * (ww / 2 + 0.05), y + h / 2, z + f * 0.03]); d.box(w, [ww + 0.36, 0.09, 0.2], [x, y - 0.05, z + f * 0.09]); d.box(w, [ww + 0.3, 0.2, 0.1], [x, y + h + 0.1, z + f * 0.04]); d.box(w, [ww, 0.05, 0.05], [x, y + h / 2, z + f * 0.035]); d.box(w, [0.035, h, 0.04], [x, y + h / 2, z + f * 0.03]); };
  const Z = 34.4;
  for (let i = 0; i < 7; i++) { const x0 = -6 + i * 6, lit = (k: number) => ((i * 7 + k * 5) % 11 === 0 ? ['curtain_net#glow0.7', 'curtain_red#glow0.6'][k % 2] : null); for (let f = 0; f < 3; f++) for (const [k, dx] of [1.0, 3.0, 5.0].entries()) { if (f === 0 && k === 0) continue; win(x0 + dx, [0.9, 4.2, 7.6][f], 1.05, [1.9, 2.1, 1.6][f], Z, -1, lit(f * 3 + k)); }
    d.box('painted_door' + ['', '_b', '_c'][i % 3], [1.0, 2.2, 0.06], [x0 + 1, 1.35, Z - 0.04], { uv: 'fit' }); for (const s of [-1, 1]) d.lathe(w, [[0.17, 0], [0.14, 0.2], [0.13, 2.4], [0.18, 2.6]], [x0 + 1 + s * 0.8, 0.05, Z - 0.75], { seg: 8 }); d.box(w, [2.1, 0.32, 1.0], [x0 + 1, 2.85, Z - 0.5], { bevel: 0.02 }); for (let q = 0; q < 2; q++) d.box('concrete_stained', [1.9, 0.14, 1.2 - q * 0.35], [x0 + 1, -0.13 + q * 0.14, Z - 0.5 + q * 0.1]); d.box(w, [6, 0.22, 0.24], [x0 + 3, 3.55, Z - 0.1]); d.box(w, [6, 0.34, 0.4], [x0 + 3, 11.1, Z - 0.16]); d.box('painted_metal_grey', [0.09, 11, 0.09], [x0 + 5.98, 5.4, Z - 0.06], { tint: 0.4 }); for (let q = 0; q < 14; q++) if (q > 4) { d.box('painted_metal_grey', [0.03, 1.0, 0.03], [x0 + q * 0.43, 0.4, Z - 1.15], { tint: 0.25, tess: 9 }); } d.box('painted_metal_grey', [3.9, 0.04, 0.04], [x0 + 4.0, 0.85, Z - 1.15], { tint: 0.25 }); }
}
