/** THE CHECK-IN: walls, floors, doors, ducts, glass. Furniture is in dress.ts, light in light.ts. */
import type { LevelBuilder, VolMats } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { airShell, PLANT } from './plant';
import { ROOF, DUCT, GY } from './levels';

export { ROOF, DUCT, GY };
/** The lift car exists twice, once per floor, straight above each other. */
export const LIFT = { x0: 35, x1: 37.4, z0: 30, z1: 32.6, dy: GY };

/** Floor grille you can lie on and look through, but not open. */
function spy(b: LevelBuilder, x: number, z: number, ceil: number) {
  b.air(x - 0.46, ceil - 0.01, z - 0.46, x + 0.46, DUCT + 0.01, z + 0.46, { wall: 'vent_metal_c', ceil: 'vent_metal_c', floor: 'vent_metal_c' }, { damp: 0 });
  const d = b.detail; d.quad('vent_grate#two', [x - 0.46, DUCT - 0.02, z + 0.46], [x + 0.46, DUCT - 0.02, z + 0.46], [x + 0.46, DUCT - 0.02, z - 0.46], [x - 0.46, DUCT - 0.02, z - 0.46], { tess: 9 });
  for (const s of [-1, 1]) { d.box('galvanised', [1.0, 0.02, 0.05], [x, ceil - 0.008, z + s * 0.475], { tess: 2 }); d.box('galvanised', [0.05, 0.02, 1.0], [x + s * 0.475, ceil - 0.008, z], { tess: 2 }); }
  b.clipBox([0.94, 0.03, 0.94], [x, DUCT - 0.02, z], 0, { surface: 'metal', sight: false, bullet: false });
}
/** Ceiling grille that opens: a way down (and up again if there is furniture under it). */
function drop(b: LevelBuilder, id: string, x: number, z: number, ceil: number) {
  b.air(x - 0.48, ceil - 0.01, z - 0.48, x + 0.48, DUCT + 0.01, z + 0.48, { wall: 'vent_metal_c', ceil: 'vent_metal_c', floor: 'vent_metal_c' }, { damp: 0 }); b.grate(id, [x, DUCT - 0.03, z], [0, -1, 0]);
}
/** Glazing that people see and shoot through but do not walk through. Wall runs along `axis`. */
export function glass(b: LevelBuilder, axis: 'x' | 'z', a0: number, a1: number, y0: number, y1: number, at: number, o: { mullion?: number; mat?: string; frame?: string; rails?: number[] } = {}) {
  const d = b.detail, f = o.frame ?? 'painted_metal_grey', L = a1 - a0, m = (a0 + a1) / 2, P = (a: number, y: number, k = 0): V3 => (axis === 'x' ? [a, y, at + k] : [at + k, y, a]);
  const n = Math.max(1, Math.round(L / (o.mullion ?? 1.2)));
  for (let i = 0; i < n; i++) { const p = a0 + L * i / n, q = a0 + L * (i + 1) / n; d.quad((o.mat ?? 'glass_dirty') + '#blend#two', P(p, y0), P(q, y0), P(q, y1), P(p, y1), { tess: 1.5 }); }
  for (let i = 0; i <= n; i++) d.box(f, axis === 'x' ? [0.05, y1 - y0, 0.08] : [0.08, y1 - y0, 0.05], P(a0 + L * i / n, (y0 + y1) / 2));
  for (const y of [y0 + 0.02, y1 - 0.02, ...(o.rails ?? [])]) d.box(f, axis === 'x' ? [L, 0.05, 0.08] : [0.08, 0.05, L], P(m, y));
  b.clipBox(axis === 'x' ? [L, y1 - y0, 0.05] : [0.05, y1 - y0, L], P(m, (y0 + y1) / 2), 0, { surface: 'glass', sight: false });
}
const WIN: VolMats = { wall: 'painted_metal_grey', ceil: 'painted_metal_grey', floor: 'marble_wall_b' };
/** Outside window in a wall 0.3 thick. */
function win(b: LevelBuilder, axis: 'x' | 'z', c: number, w: number, at: number, y0: number, y1: number, o: { open?: boolean } = {}) {
  const h = w / 2; if (axis === 'x') b.air(c - h, y0, at - 0.17, c + h, y1, at + 0.17, WIN, { space: 'outdoor', density: 3 }); else b.air(at - 0.17, y0, c - h, at + 0.17, y1, c + h, WIN, { space: 'outdoor', density: 3 });
  if (!o.open) glass(b, axis, c - h, c + h, y0, y1, at, { mat: 'glass_rain', mullion: 1.3 });
}
/** Window with the city painted behind it, for walls that do not face the modelled void. `face` is the side the room is on. */
export function fakeWin(b: LevelBuilder, axis: 'x' | 'z', c: number, w: number, at: number, face: 1 | -1, y0 = 0.95, y1 = 2.35, u = 0) {
  const d = b.detail, h = w / 2, n = Math.max(1, Math.round(w / 1.25));
  const P = (a: number, y: number, k: number): V3 => (axis === 'x' ? [a, y, at + k * face] : [at + k * face, y, a]), flip = (axis === 'x') === (face > 0);
  const Q = (m: string, a0: number, a1: number, k: number, uv?: [number, number, number, number]) => { const [p, q] = flip ? [a0, a1] : [a1, a0], [u0, v0, u1, v1] = uv ?? [0, 0, 1, 1]; d.quad(m, P(p, y0, k), P(q, y0, k), P(q, y1, k), P(p, y1, k), uv ? { uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], tess: 3 } : { tess: 1.5 }); };
  Q('window_city_night#glow0.55', c - h, c + h, 0.012, [u, 0.12, u + w / 5.2, 0.12 + (y1 - y0) / 5.2]); Q('glass_rain#blend', c - h, c + h, 0.02);
  const f = 'painted_metal_grey', B = (a: number, y: number, k: number, sa: number, sy: number, sk: number) => d.box(f, axis === 'x' ? [sa, sy, sk] : [sk, sy, sa], P(a, y, k));
  for (let i = 0; i <= n; i++) B(c - h + w * i / n, (y0 + y1) / 2, 0.03, 0.055, y1 - y0, 0.06); B(c, y1, 0.03, w + 0.06, 0.06, 0.06); d.box('marble_wall_b', axis === 'x' ? [w + 0.16, 0.05, 0.22] : [0.22, 0.05, w + 0.16], P(c, y0 - 0.02, 0.1));
}

export function shell(b: LevelBuilder) {
  // ---- outdoors: the void north and west, and the roof ----------------------------------------
  // four pieces, none of them around the rooms: the sound graph joins volumes whose boxes overlap
  const SKY: VolMats = { wall: 'sky', ceil: 'sky', floor: 'sky' }, OUT = { sky: true, space: 'outdoor' as const, density: 0.5 };
  b.air(-10, -12, -12, 50, 14, 0.2, SKY, { ...OUT, name: 'outside' }); b.air(-10, -5, 0.2, 0.2, 14, 14, SKY, { ...OUT, name: 'west' }); b.air(0.2, ROOF - 0.2, 0.2, 50, 14, 14, SKY, { ...OUT, name: 'roof' }); b.air(39.8, -12, 0.2, 50, ROOF - 0.2, 14, SKY, { ...OUT, name: 'east' });
  b.solid(0, -12.1, 0, 40, ROOF, 14.1, { wall: 'concrete_wall_c', floor: 'gravel_b' }, { density: 2 });
  b.solid(0, ROOF, 12.2, 40, 8.4, 14.1, { wall: 'corrugated_b', floor: 'concrete_floor_b' }, { density: 2 });
  // parapet, open where the cradle hangs
  const PAR: VolMats = { wall: 'concrete_wall_c', floor: 'galvanised' };
  for (const [x0, x1] of [[0, 17.1], [18.9, 40]]) b.solid(x0, ROOF, 0, x1, ROOF + 0.85, 0.3, PAR, { density: 2 });
  b.solid(0, ROOF, 0, 0.3, ROOF + 0.85, 12.2, PAR, { density: 2 }); b.solid(39.7, ROOF, 0, 40, ROOF + 0.85, 12.2, PAR, { density: 2 });
  // window ledge below, with a piece missing
  for (const [x0, x1] of [[0.4, 6.1], [7.4, 19.4]]) b.solid(x0, -0.45, -0.68, x1, -0.1, 0, { wall: 'concrete_wall_b', floor: 'concrete_stained', ceil: 'concrete_wall_b' }, { density: 3 });
  // air handling unit: the way in
  // (cut below, after the rooms: airShell)

  // ---- 14th floor -----------------------------------------------------------------------------
  b.mats({ wall: 'woodchip', floor: 'carpet_office', ceil: 'ceiling_tile' });
  b.air(0.3, 0, 0.3, 10, 3.2, 9.8, { wall: 'office_panel', floor: 'carpet_exec', ceil: 'office_wall_c' }, { space: 'smallroom', name: 'suite' });
  b.air(10.2, 0, 0.3, 15, 2.7, 9.8, { wall: 'wallpaper_green', floor: 'carpet_exec_b' }, { space: 'smallroom', name: 'ante' });
  b.air(15.2, 0, 0.3, 24.2, 2.7, 9.8, { wall: 'office_panel_b', floor: 'carpet_office_b' }, { space: 'office', name: 'meeting' });
  b.air(24.4, 0, 0.3, 33, 2.7, 6.7, { wall: 'wall_partition', floor: 'linoleum', ceil: 'ceiling_tile' }, { space: 'smallroom', name: 'staff' });
  b.air(24.4, 0, 6.9, 33, 2.7, 9.8, { floor: 'linoleum', ceil: 'ceiling_tile' }, { space: 'smallroom', name: 'cloak' });
  b.air(33.2, 0, 0.3, 39.7, 2.7, 9.8, { wall: 'concrete_wall_b', floor: 'concrete_floor_b', ceil: 'concrete_wall_b' }, { space: 'smallroom', name: 'plant' });
  b.air(10.2, 0, 10, 30, 2.5, 12, {}, { space: 'corridor', name: 'corrN' });
  b.air(10.2, 0, 12, 12.2, 2.5, 22, {}, { space: 'corridor', name: 'corrW' });
  b.air(12.2, 0, 20, 30, 2.5, 22, {}, { space: 'corridor', name: 'corrS' });
  b.air(0.3, 0, 11.2, 10, 2.7, 21.8, { wall: 'wall_partition', floor: 'linoleum_b' }, { space: 'smallroom', name: 'archive' });
  b.air(12.4, 0, 12.2, 19, 2.5, 19.8, { wall: 'bathroom_tile', floor: 'bathroom_tile_green', ceil: 'ceiling_tile' }, { space: 'smallroom', name: 'wc' });
  b.air(19.2, 0, 12.2, 30, 2.7, 19.8, { wall: 'wall_partition', floor: 'raised_floor', ceil: 'ceiling_tile' }, { space: 'smallroom', name: 'server' });
  b.air(30.2, 0, 10, 39.7, 3.6, 22, { wall: 'marble_wall', floor: 'marble_floor', ceil: 'woodchip' }, { space: 'hall', name: 'lobby' });
  b.air(0.3, 0, 22.2, 23.8, 2.7, 32.7, {}, { space: 'office', name: 'pool' });
  b.air(24, 0, 22.2, 32.5, 2.7, 29.5, { wall: 'wall_partition', floor: 'carpet_office_b' }, { space: 'smallroom', name: 'control' });
  b.air(24, 0, 29.7, 32.5, 2.7, 32.7, { wall: 'concrete_wall_b', floor: 'linoleum_b', ceil: 'concrete_wall_b' }, { space: 'smallroom', name: 'store' });
  b.air(32.7, 0, 22.2, 39.7, 2.9, 29.8, { wall: 'brick_painted', floor: 'concrete_floor_b', ceil: 'concrete_wall_b' }, { space: 'garage', name: 'goods' });

  // ways between
  const LOB: VolMats = { floor: 'marble_floor', wall: 'desk_wood_b', ceil: 'desk_wood_b' };
  b.opening(30.1, 0, 11, 'z', 1.9, 2.4, 0.24, LOB); b.opening(30.1, 0, 21, 'z', 1.9, 2.4, 0.24, LOB);
  b.opening(27.0, 0, 6.8, 'x', 1.5, 2.2, 0.24, { floor: 'linoleum', wall: 'painted_metal_grey', ceil: 'painted_metal_grey' });
  b.opening(11.2, 0, 22.1, 'x', 1.6, 2.3, 0.24, { floor: 'carpet_office' });
  b.door('suite', 10.1, 0, 5, 'z', { w: 1.0, floor: 'carpet_exec', frame: 'desk_wood_b', hinge: 'hi' }); b.door('ante', 12.6, 0, 9.9, 'x', { floor: 'carpet_office' });
  b.door('meet', 23.2, 0, 9.9, 'x', { floor: 'carpet_office_b', hinge: 'hi' }); b.door('staff', 28.6, 0, 9.9, 'x', { floor: 'linoleum' }); b.door('plant', 35.4, 0, 9.9, 'x', { mat: 'painted_metal_grey', metal: true });
  b.door('wc', 17.2, 0, 12.1, 'x', { floor: 'bathroom_tile_green' }); b.door('srvN', 22.4, 0, 12.1, 'x', { mat: 'painted_metal_grey', metal: true, floor: 'raised_floor' }); b.door('srvS', 28.2, 0, 19.9, 'x', { mat: 'painted_metal_grey', metal: true, floor: 'raised_floor', hinge: 'hi' });
  b.door('arch', 10.1, 0, 17, 'z', { floor: 'linoleum_b' }); b.door('pool', 21.6, 0, 22.1, 'x', { floor: 'carpet_office' });
  b.door('ctrlN', 25, 0, 22.1, 'x', { floor: 'carpet_office_b' }); b.door('ctrlE', 32.6, 0, 28.2, 'z', { mat: 'painted_metal_grey', metal: true, floor: 'concrete_floor_b' }); b.door('store', 23.9, 0, 31.2, 'z', { floor: 'linoleum_b' });
  b.door('goods', 36, 0, 22.1, 'x', { w: 1.1, mat: 'painted_metal_grey_b', metal: true });

  // glass: meeting room, typing pool screen, control room front
  const GL: VolMats = { wall: 'painted_metal_grey', floor: 'desk_wood', ceil: 'painted_metal_grey' };
  b.air(15.6, 0.12, 9.75, 22.4, 2.35, 10.05, GL); glass(b, 'x', 15.6, 22.4, 0.12, 2.35, 9.9, { mullion: 1.36 });
  b.air(13.2, 1.1, 21.95, 20.6, 2.3, 22.25, GL); glass(b, 'x', 13.2, 20.6, 1.1, 2.3, 22.1, { mullion: 1.48 });
  b.air(26.2, 1.0, 21.95, 30, 2.2, 22.25, GL); glass(b, 'x', 26.2, 30, 1.0, 2.2, 22.1, { mullion: 1.27 });
  b.air(30.4, 1.0, 21.95, 32.3, 2.2, 22.25, GL); glass(b, 'x', 30.4, 32.3, 1.0, 2.2, 22.1, { mullion: 0.95 });

  // windows on the modelled void
  win(b, 'x', 4.1, 1.05, 0.15, 0.95, 2.35, { open: true }); win(b, 'x', 1.9, 2.6, 0.15, 0.95, 2.5); win(b, 'x', 7.4, 3.2, 0.15, 0.95, 2.5);
  win(b, 'z', 4.2, 5.2, 0.15, 0.95, 2.5); win(b, 'x', 12.6, 2.6, 0.15, 0.95, 2.3); win(b, 'x', 19.7, 6.2, 0.15, 0.95, 2.3); win(b, 'x', 29.4, 3.6, 0.15, 1.05, 2.3);

  // ---- ducts ----------------------------------------------------------------------------------
  airShell(b); b.duct([[36, DUCT, 3.6], [24.95, DUCT, 3.6]], { mat: 'vent_metal_c' });
  b.grate('roof', [36, ROOF + 0.6, 7.0], [0, 0, 1], [0.96, 0.96], 'vent_grate_b');
  b.duct([[26.1, DUCT, 3.6], [26.1, DUCT, 21], [28.4, DUCT, 21], [28.4, DUCT, 25.2], [31.98, DUCT, 25.2]], { mat: 'vent_metal_c' }); b.duct([[26.1, DUCT, 16.4], [24.0, DUCT, 16.4]], { mat: 'vent_metal_c' });
  b.duct([[26.1, DUCT, 13.6], [3, DUCT, 13.6]], { mat: 'vent_metal_c' }); b.duct([[14.2, DUCT, 13.6], [14.2, DUCT, 12.74]], { mat: 'vent_metal_c' });
  spy(b, 29.6, 3.6, 2.7); spy(b, 26.1, 11, 2.5); spy(b, 21.4, 13.6, 2.7); spy(b, 17.2, 13.6, 2.5); spy(b, 11.2, 13.6, 2.5); spy(b, 26.1, 21, 2.5); spy(b, 28.4, 23.6, 2.7);
  drop(b, 'gStaff', 24.94, 3.6, 2.7); drop(b, 'gPlant', PLANT.x, 3.6, 2.7); drop(b, 'gServer', 24.0, 16.4, 2.7); drop(b, 'gWc', 14.2, 12.74, 2.5); drop(b, 'gArch', 3, 13.6, 2.7); drop(b, 'gCtrl', 31.98, 25.2, 2.7);
  // low duct behind the panelling, archive to suite
  b.duct([[8.6, 0.2, 10.78], [8.6, 0.2, 10.5], [2.2, 0.2, 10.5], [2.2, 0.2, 10.22]], { mat: 'vent_metal_c' }); b.grate('gLowA', [8.6, 0.7, 11.2], [0, 0, 1]); b.grate('gLowS', [2.2, 0.7, 9.8], [0, 0, -1], undefined, undefined, /* the safe stands on the usual side */ true);
  // store to control room, straight through the wall
  b.air(30.0, 0.05, 29.44, 31.0, 1.05, 29.76, { wall: 'vent_metal_c', floor: 'vent_metal_c', ceil: 'vent_metal_c' }, { space: 'vent' }); b.grate('gStore', [30.5, 0.55, 29.68], [0, 0, 1]);

  // ---- goods lift, twice ----------------------------------------------------------------------
  const car: VolMats = { wall: 'tread_plate_b', floor: 'tread_plate', ceil: 'painted_metal_grey' }, L = LIFT;
  for (const y of [0, GY]) { b.air(L.x0, y, L.z0, L.x1, y + 2.4, L.z1, car, { space: 'vent', name: y ? 'carG' : 'car' }); b.opening((L.x0 + L.x1) / 2, y, 29.9, 'x', 1.9, 2.15, 0.24, { wall: 'galvanised', ceil: 'galvanised', floor: 'tread_plate' }); }

  // ---- garage ---------------------------------------------------------------------------------
  b.air(4, GY, 12.4, 38, GY + 2.9, 29.8, { wall: 'garage_wall_stripe', floor: 'garage_floor', ceil: 'concrete_wall_c' }, { space: 'garage', name: 'garage', density: 3 });
  b.air(-8.5, GY - 0.01, 16, 4.1, -2.9, 20.4, { wall: 'concrete_stained_b', floor: 'none', ceil: 'concrete_wall_c' }, { space: 'garage', name: 'ramp', density: 3 });
  b.face('asphalt_wet', [4.1, GY, 20.4], [4.1, GY, 16], [-8.5, GY + 2.5, 16], [-8.5, GY + 2.5, 20.4], { density: 3 });
  b.air(-14, GY + 2.5, 14.5, -8.4, 1, 22, { wall: 'sky', ceil: 'sky', floor: 'asphalt_wet' }, { sky: true, space: 'outdoor', density: 2, name: 'street' });
  // exhaust duct from the garage to the ramp
  b.duct([[25, GY + 0.2, 11.98], [25, GY + 0.2, 11.2], [-1.5, GY + 0.2, 11.2]], { mat: 'vent_metal_c' }); b.air(-2, GY + 0.2, 10.75, -1, GY + 2.2, 11.65, { wall: 'vent_metal_c', floor: 'vent_metal_c', ceil: 'vent_metal_c' }, { space: 'vent' }); b.duct([[-1.5, GY + 1.2, 11.2], [-1.5, GY + 1.2, 15.58]], { mat: 'vent_metal_c' }); b.grate('gExh', [25, GY + 0.7, 12.4], [0, 0, 1], [0.96, 0.96], 'vent_grate_b'); b.grate('gRamp', [-1.5, GY + 1.7, 16], [0, 0, 1], [0.96, 0.96], 'vent_grate_b');
}

