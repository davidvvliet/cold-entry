/** The tower itself: rooms, round walls, stairs, ledge, crawlways, doors. Furniture is in dress.ts, lamps in lamps.ts. */
import { flight } from './stairs';
import type { LevelBuilder, VolMats, VolOpts } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { trim, type Room } from '../m3/kit';
import { handrail, ladder } from './kit';
import { C0, C1, DS, DT_, K, N, P, R, RI, RO, S, T, W0, WIN_S, WIN_T, ring, wS, wT, type Part } from './plan';

const O = 14.4, Q = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Room => ({ x0, y0, z0, x1, y1, z1 });
/** Boxes of the rooms. On the outside they run past the round wall into the open; the wall is laid over them. */
export const ROOMS = {
  hall: Q(-7.5, T, -O, 7.5, 3.9, -W0), zgr: Q(W0, T, -C1, O, 3.2, 4.5), archive: Q(-6.2, T, W0, 9.0, 3.4, O), plant: Q(-O, T, -C1, -W0, 3.9, C1),
  booth: Q(-3.2, S, -O, 3.2, S + 2.7, -8.4), guard: Q(-O, S, -O, -4.45, S + 2.8, -W0), green: Q(4.45, S, -O, O, S + 2.8, -W0), makeup: Q(W0, S, -C1, O, S + 2.8, -0.7), regie: Q(W0, S, -0.5, O, S + 2.8, C1),
  studio: Q(-9.6, S, W0, O, S + 3.95, O), general: Q(-O, S, -C1, -W0, S + 2.9, 1.5), wash: Q(-O, S, 1.7, -W0, S + 2.7, C1),
};
const cut = (b: LevelBuilder, r: Room, m: VolMats, o: VolOpts) => b.air(r.x0, r.y0, r.z0, r.x1, r.y1, r.z1, m, o);
type Pane = { sill: number; top: number };

/** A point of a bay, 0 to 1 along it. */ const along = (k: number, r: number, t: number): [number, number] => { const a = ring(k, r), c = ring(k + 1, r); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; };
/** One of the 24 flat pieces of the round wall between two heights, both sides, with a window if asked for. */
function panel(b: LevelBuilder, k: number, y0: number, y1: number, inner: Part[], outer: string, w?: Pane) {
  const i0 = ring(k, RI), i1 = ring(k + 1, RI), o0 = ring(k, RO), o1 = ring(k + 1, RO);
  const strip = (a: number, c: number) => { if (c - a < 0.01) return; for (const [t0, t1, m] of inner) { const p = along(k, RI, t0), q = along(k, RI, t1); b.face(m, [p[0], a, p[1]], [q[0], a, q[1]], [q[0], c, q[1]], [p[0], c, p[1]]); } b.face(outer, [o1[0], a, o1[1]], [o0[0], a, o0[1]], [o0[0], c, o0[1]], [o1[0], c, o1[1]], { density: 1.5 }); };
  if (!w) return strip(y0, y1); strip(y0, y0 + w.sill); strip(y0 + w.top, y1);
  const d = b.detail, a = y0 + w.sill, c = y0 + w.top, f = 'm7_alu', g = ring(k, 13.95), h = ring(k + 1, 13.95), V = (p: [number, number], y: number): V3 => [p[0], y, p[1]];
  d.quad('plastic_cream', V(i0, a), V(i1, a), V(o1, a), V(o0, a)); d.quad('plastic_cream', V(o0, c), V(o1, c), V(i1, c), V(i0, c)); // sill board and head
  const mid: V3 = [(g[0] + h[0]) / 2, 0, (g[1] + h[1]) / 2], L = Math.hypot(h[0] - g[0], h[1] - g[1]), yaw = Math.atan2(-(h[1] - g[1]), h[0] - g[0]);
  d.at([mid[0], a, mid[2]], [0, yaw, 0], () => { const H = c - a; for (const x of [-L / 2, 0, L / 2]) d.box(f, [x ? 0.16 : 0.06, H, 0.12], [x, H / 2, 0]); for (const y of [0.03, H - 0.03]) d.box(f, [L, 0.06, 0.1], [0, y, 0]); });
  d.quad('glass_dirty#blend#two', V(g, a), V(h, a), V(h, c), V(g, c), { tint: 0.55 });
  b.clipBox([L, c - a, 0.05], [mid[0], (a + c) / 2, mid[2]], yaw * 180 / Math.PI, { surface: 'glass', sight: false });
  b.clipBox([L, 0.04, 0.75], [mid[0], a - 0.02, mid[2]], yaw * 180 / Math.PI, { surface: 'metal' });
}

export function build(b: LevelBuilder) {
  b.ambient = [0.004, 0.0046, 0.006]; b.sky = [0.02, 0.024, 0.036]; b.density = 4;
  // ---- the night round it, and the tower as one solid drum
  b.air(-18, -1.6, -18, 18, 30, 18, { wall: 'sky', ceil: 'sky', floor: 'sky' }, { sky: true, density: 1, space: 'outdoor', name: 'outside', apart: true });
  const edge: number[] = [0]; while (edge[edge.length - 1] < 13.9) edge.push(Math.min(14.0, Math.sqrt(edge[edge.length - 1] ** 2 + 17)));
  const strip = (x0: number, x1: number) => { const z = Math.sqrt(14.12 ** 2 - Math.max(x0 * x0, x1 * x1)); b.solid(x0, -2, -z, x1, P, z, { wall: 'none', ceil: 'none', floor: 'asphalt_b' }, { density: 3 }); };
  strip(-edge[1], edge[1]); for (let i = 1; i < edge.length - 1; i++) { strip(edge[i], edge[i + 1]); strip(-edge[i + 1], -edge[i]); }

  // ---- the open shaft under the pod, and the crawl among the cables
  const conc = { wall: 'concrete_wall_b', floor: 'concrete_floor_b', ceil: 'concrete_stained' };
  b.air(-3.6, -12, -3.6, 3.6, -2, 3.6, { ...conc, floor: 'sky' }, { space: 'stairwell', name: 'shaft', density: 3 });
  const cable = { wall: 'concrete_stained', floor: 'concrete_floor_c', ceil: 'concrete_stained_b' }, cs: VolOpts = { space: 'vent', name: 'cable floor', density: 4 };
  b.air(2.3, -2, 2.3, 3.5, K, 3.5, conc, cs); b.air(2.1, K, 2.1, 6.7, -0.45, 3.6, cable, cs); // hatch, and the lane east
  b.air(6.6, K, -5.4, 12.6, -0.45, 3.7, cable, cs); // under the apparatus room
  b.air(-3.7, K, -5.9, 6.7, -0.45, -4.7, cable, cs); b.air(-3.7, K, -4.8, -2.1, -0.45, -2.1, cable, cs); // under the north corridor to the riser

  // ---- corridors
  const lino = { wall: 'm7_laminate', floor: 'm7_terrazzo', ceil: 'm7_louvre' }, co = (n: string): VolOpts => ({ space: 'corridor', name: n, density: 4.5 });
  for (const [y, h, m, n] of [[T, 2.6, { wall: 'm7_laminate', floor: 'linoleum_b', ceil: 'm7_acoustic' }, 'T'], [S, 2.6, lino, 'S']] as const) {
    // on the studio floor the outer walls are teak and the core is cream: one always knows which way is out
    const o = y === S ? 'm7_veneer' : m.wall; b.air(-C1, y, -C1, C1, y + h, -C0, { ...m, wall: o, pz: y === S ? 'm7_rounds' : m.wall }, co(n + ' north')); b.air(-C1, y, C0, C1, y + h, C1, { ...m, wall: o, nz: m.wall }, co(n + ' south')); b.air(-C1, y, -C0, -C0, y + h, C0, { ...m, px: m.wall, nx: o }, co(n + ' west')); b.air(C0, y, -C0, C1, y + h, C0, { ...m, nx: m.wall, px: o }, co(n + ' east'));
  }
  // places to vanish: lift alcoves, hydrant recesses, the telephone niche. The cameras sit close to the core wall and cannot look into them
  for (const y of [T, S]) { b.air(0.75, y, -C0 - 0.01, 3.25, y + 2.4, -3.4, { wall: 'marble_wall_b', floor: 'm7_terrazzo', ceil: 'plastic_cream' }, co('lift')); b.air(-C0 - 0.01, y, -2.0, -3.5, y + 2.3, -0.8, { wall: 'painted_metal_red', floor: 'linoleum_b', ceil: 'plastic_cream' }, co('hydrant')); }
  b.air(-1.75, S, -C0 - 0.01, -0.55, S + 2.2, -3.35, { wall: 'office_panel', floor: 'carpet_exec', ceil: 'office_panel' }, co('telephone'));
  // ---- rooms
  const { hall, zgr, archive, plant, booth, guard, green, makeup, regie, studio, general, wash } = ROOMS;
  cut(b, hall, { wall: 'm7_enamel', floor: 'raised_floor', ceil: 'm7_acoustic' }, { space: 'hall', name: 'transmitter hall' });
  cut(b, zgr, { wall: 'm7_acoustic', floor: 'raised_floor', ceil: 'm7_louvre' }, { space: 'office', name: 'apparatus room', density: 5 });
  cut(b, archive, { wall: 'office_wall_c', floor: 'linoleum', ceil: 'ceiling_tile_b' }, { space: 'office', name: 'archive' });
  b.solid(2.75, T, W0 - 0.01, 4.55, 3.4, 7.95, { wall: 'office_wall_c' }); b.air(2.95, T, W0 - 0.01, 4.35, 2.3, 7.75, { wall: 'bathroom_tile', floor: 'concrete_floor_b', ceil: 'concrete_stained' }, { space: 'smallroom', name: 'cupboard' });
  cut(b, plant, { wall: 'brick_painted_b', floor: 'concrete_floor_b', ceil: 'concrete_stained_b' }, { space: 'garage', name: 'plant' });
  b.air(-C0, S, -8.2, C0, S + 2.6, -C1 + 0.01, { wall: 'm7_veneer', floor: 'm7_terrazzo', ceil: 'm7_louvre' }, { space: 'office', name: 'lobby', density: 4.5 });
  cut(b, booth, { wall: 'm7_veneer', floor: 'carpet_office', ceil: 'm7_acoustic' }, { space: 'smallroom', name: 'booth', density: 5 });
  cut(b, guard, { wall: 'office_wall_lower', floor: 'linoleum_b', ceil: 'ceiling_tile_b' }, { space: 'office', name: 'guardroom' });
  cut(b, green, { wall: 'm7_slats', nx: 'm7_rounds', floor: 'm7_carpet', ceil: 'plastic_white' }, { space: 'office', name: 'green room' });
  cut(b, makeup, { wall: 'm7_laminate', floor: 'm7_terrazzo', ceil: 'm7_acoustic' }, { space: 'office', name: 'make-up' });
  cut(b, regie, { wall: 'm7_slats', floor: 'carpet_office_b', ceil: 'm7_acoustic' }, { space: 'office', name: 'control room', density: 5 });
  cut(b, studio, { wall: 'm7_acoustic', floor: 'linoleum_b', ceil: 'hull_black' }, { space: 'office', name: 'studio', density: 4.5 });
  cut(b, general, { wall: 'm7_veneer', floor: 'carpet_exec', ceil: 'plastic_white' }, { space: 'office', name: "general's room" });
  cut(b, wash, { wall: 'bathroom_tile_green', floor: 'marble_floor_b', ceil: 'plaster_cracked_c' }, { space: 'smallroom', name: 'washroom' });
  // the restaurant: a ring round the core, the kitchen a box in it
  b.air(-O, R, -O, O, R + 3.2, O, { wall: 'm7_veneer', floor: 'm7_carpet', ceil: 'plastic_cream' }, { space: 'hall', name: 'restaurant', density: 3.5 });
  b.solid(-C0, R, -C0, C0, R + 3.2, C0, { wall: 'm7_slats' }); b.solid(-8.2, R, -3.7, -C0, R + 3.2, 3.7, { wall: 'm7_rounds', pz: 'm7_slats' });
  b.air(-8.0, R, -3.5, -C0 - 0.2, R + 2.9, 3.5, { wall: 'bathroom_tile', floor: 'linoleum_b', ceil: 'plaster_cracked_c' }, { space: 'smallroom', name: 'kitchen' });
  b.opening(-6.3, R + 1.0, -3.6, 'x', 2.2, 1.0, 0.24, { wall: 'desk_wood', floor: 'desk_wood', ceil: 'desk_wood' }); // hatch to the bar

  // ---- the way out to the ledge, south-east, and the balcony doors in the west
  b.solid(12.3, T - 0.3, 4.6, 12.95, T, 6.4, { wall: 'concrete_stained', floor: 'concrete_floor_b' }); b.solid(12.9, T - 0.3, 3.5, 13.9, T - 0.012, 7.0, { wall: 'concrete_stained', floor: 'concrete_floor_b' }); b.solid(11.4, T, 3.6, 13.05, 2.75, 7.0, { wall: 'concrete_stained', floor: 'concrete_stained', px: 'corrugated_c' });
  b.air(C1 - 0.01, T, 4.7, 12.5, 2.4, C1, { wall: 'brick_painted_b', floor: 'concrete_floor_b', ceil: 'concrete_stained' }, { space: 'corridor', name: 'passage' });
  b.air(12.72, T, 4.9, 13.3, 2.3, 6.05, { wall: 'concrete_stained', floor: 'concrete_floor_b', ceil: 'concrete_stained' }, { space: 'corridor', name: 'porch', porch: true });
  for (const y of [S, R]) {
    b.solid(-13.95, y - 0.3, -3.9, -13.6, y, 0.15, { wall: 'concrete_stained', floor: 'concrete_floor_b', ceil: 'concrete_stained' });
    b.solid(-14.35, y, -3.95, -12.7, y + 2.75, 0.2, { wall: 'm7_veneer', nx: 'corrugated_c', ceil: 'none', floor: 'concrete_stained' });
    b.air(-13.35, y, -2.45, -12.69, y + 2.3, -1.3, { wall: 'plastic_cream', floor: 'linoleum', ceil: 'plastic_cream' }, { space: 'smallroom', name: 'lobby door' }); b.air(-14.4, y, -2.45, -13.34, y + 2.3, -1.3, { wall: 'concrete_stained', floor: 'concrete_floor_b', ceil: 'concrete_stained' }, { space: 'smallroom', name: 'porch', porch: true });
  }

  // ---- the round wall
  const skin = 'corrugated_c', V1: Part[] = [[0, 1, 'm7_veneer']];
  for (let k = 0; k < N; k++) {
    panel(b, k, -2, T, [], skin);
    if (k === 1) panel(b, k, 2.75, S, [], skin); else panel(b, k, T, S, WIN_T[k] ? wT(k) : [], skin, WIN_T[k]);
    if (k !== 1 && !WIN_T[k]) for (const [t0, t1, m] of wT(k)) { const a = along(k, RI, t0), c = along(k, RI, t1); b.face(m, [a[0], T, a[1]], [c[0], T, c[1]], [c[0], 3.95, c[1]], [a[0], 3.95, a[1]]); }
    if (k === 12) { panel(b, k, S + 2.75, R, wS(k), skin); panel(b, k, R + 2.75, P, V1, skin); continue; }
    panel(b, k, S, R, wS(k), skin, WIN_S[k]); panel(b, k, R, P, V1, skin, { sill: 0.5, top: 2.75 });
  }
  // skirting along the round wall, as the straight walls have it; none under brick, tiles and the painted backdrop
  for (let k = 0; k < N; k++) for (const y of [T, S, R]) for (const [t0, t1, m] of y === T ? wT(k) : y === S ? wS(k) : V1) {
    if ((y === T && k === 1) || (y !== T && k === 12) || /brick|tile|cyc/.test(m)) continue;
    const f = (r: number, j: number, h: number): V3 => { const q = along(k, r, j === k ? t0 : t1); return [q[0], y + h, q[1]]; }, c = m === 'm7_veneer' ? 'desk_wood_b' : 'plastic_black', H = 0.09, r = RI - 0.014;
    b.noshadow.quad(c, f(r, k, 0), f(r, k + 1, 0), f(r, k + 1, H), f(r, k, H), { tess: 1 }); b.noshadow.quad(c, f(r, k, H), f(r, k + 1, H), f(RI, k + 1, H), f(RI, k, H), { tess: 1 });
  }
  // ---- stair in the core, one shaft from the technical floor to the roof
  b.solid(-C0, P, -C0, C0, P + 2.9, C0, { wall: 'corrugated_c', floor: 'asphalt_b' }, { density: 2.5 });
  b.air(-3, T, 0.7, 3, P + 2.6, 3.7, { wall: 'brick_painted_b', floor: 'concrete_floor_b', ceil: 'concrete_stained' }, { space: 'stairwell', name: 'stair' });
  const st = { wall: 'concrete_stained', floor: 'concrete_floor_b', ceil: 'concrete_stained' }, fl = { mat: 'concrete_stained', side: 'concrete_stained', slab: 0.2 };
  const pair = (y: number, h: number) => { b.solid(-3, y + h / 2 - 0.2, 0.7, -1.6, y + h / 2, 3.7, st); b.solid(1.6, y + h - 0.2, 0.7, 3, y + h, 3.7, st); flight(b, 1.6, y, 2.97, 90, 1.4, h / 2, 3.2, { ...fl, foot: y === T }); flight(b, -1.6, y + h / 2, 1.43, 270, 1.4, h / 2, 3.2, fl); const m = 'painted_metal_green'; handrail(b, [[1.6, y, 2.24], [-1.6, y + h / 2, 2.24]], m); handrail(b, [[-1.6, y + h / 2, 2.16], [1.6, y + h, 2.16]], m); };
  pair(T, 4.4); pair(S, 4.4); pair(R, 4.0); handrail(b, [[1.62, P, 0.75], [1.62, P, 2.2]], 'painted_metal_green'); 

  // ---- cable riser: ladder between the cable floor and the two crawlways
  b.air(-3.6, K, -3.6, -2.2, R + 1.0, -2.2, { wall: 'concrete_stained', floor: 'concrete_floor_c', ceil: 'concrete_stained' }, { space: 'vent', name: 'riser' });
  for (const y of [DT_, DS]) b.solid(-3.6, y - 0.12, -3.6, -2.2, y, -2.9, { wall: 'grating_floor', floor: 'tread_plate', ceil: 'tread_plate' }); // gratings to step off on
  ladder(b, -2.9, K, -2.22, R, 180);
  b.air(-C0 - 0.21, R, -3.4, -3.59, R + 0.95, -2.5, { wall: 'galvanised', floor: 'galvanised', ceil: 'galvanised' }, { space: 'vent', name: 'vent' }); b.grate('g_kitchen', [-C0 - 0.2, R + 0.47, -2.95], [-1, 0, 0], [0.86, 0.9]);
  for (const y of [DT_, DS]) {
    b.duct([[-2.9, y, -3.6], [-2.9, y, -5.25], [-5.25, y, -5.25], [-5.25, y, 4.6]]);
    if (y === DT_) { b.air(-5.65, 2.58, 1.4, -4.85, y + 0.01, 2.2, { wall: 'vent_metal' }, { space: 'vent', name: 'vent' }); b.grate('g_west', [-5.25, 2.6, 1.8], [0, -1, 0], [0.8, 0.8]); b.duct([[-5.25, y, -2], [-6.46, y, -2]]); b.grate('g_plant', [-6.46, y + 0.5, -2], [-1, 0, 0], [0.98, 0.98]);
      /* and one high in the wall of the transmitter hall, over a crate: from here one looks down on the man at the guards' desk, and he sits with his back to it */ b.duct([[-2.9, y, -5.25], [-0.2, y, -5.25], [-0.2, y, -6.46]]); b.grate('g_hall', [-0.2, y + 0.5, -6.46], [0, 0, -1], [0.98, 0.98]); }
    else { b.duct([[-5.25, y, 4.1], [-7.6, y, 4.1]]); b.air(-8.0, S + 2.68, 3.7, -7.2, y + 0.01, 4.5, { wall: 'vent_metal' }, { space: 'vent', name: 'vent' }); b.grate('g_wash', [-7.6, S + 2.7, 4.1], [0, -1, 0], [0.8, 0.8]); b.duct([[-2.9, y, -5.25], [0.4, y, -5.25]]); b.air(-0.0, S + 2.58, -5.65, 0.8, y + 0.01, -4.85, { wall: 'vent_metal' }, { space: 'vent', name: 'vent' }); b.grate('g_lobby', [0.4, S + 2.6, -5.25], [0, -1, 0], [0.8, 0.8]); }
  }
  // floor tile in the apparatus room: a grille in the raised floor
  b.air(11.25, -0.46, 2.65, 12.15, 0.01, 3.55, { wall: 'galvanised' }, { space: 'vent', name: 'vent' }); b.grate('tile', [11.7, -0.02, 3.1], [0, 1, 0], [0.9, 0.9], 'vent_grate_b');
  // and two to look through, under the engineer's feet: behind his machine, and beside the patch bay, where one sees his hands on the cords
  b.air(8.0, -0.46, -4.0, 8.9, 0.01, -3.1, { wall: 'galvanised' }, { space: 'vent', name: 'vent' }); b.grate('peep', [8.45, -0.02, -3.55], [0, 1, 0], [0.9, 0.9], 'm7_floorgrid');
  b.air(6.9, -0.46, -2.25, 7.8, 0.01, -1.15, { wall: 'galvanised' }, { space: 'vent', name: 'vent' }); b.grate('look', [7.35, -0.02, -1.7], [0, 1, 0], [0.9, 1.1], 'm7_floorgrid');

  // cable plate in the cage: bolted from above, the short way home
  // cable pit in the floor of the transmitter hall, where the feeders come up: likewise
  b.air(-1.9, K, -8.0, -0.9, -0.45, -5.85, cable, cs); b.air(-1.85, -0.46, -7.9, -0.95, 0.01, -7.0, { wall: 'galvanised' }, { space: 'vent', name: 'vent' }); b.grate('pit', [-1.4, -0.02, -7.45], [0, 1, 0], [0.9, 0.9], 'tread_plate');
  b.air(6.9, K, 3.6, 7.9, -0.45, 8.1, cable, cs); b.air(6.95, -0.46, 7.15, 7.85, 0.01, 8.05, { wall: 'galvanised' }, { space: 'vent', name: 'vent' }); b.grate('plate', [7.4, -0.02, 7.6], [0, 1, 0], [0.9, 0.9], 'tread_plate');

  // ---- doors
  const steel = { mat: 'm7_door_t', metal: true, frame: 'm7_alu' } as const, off = { mat: 'm7_door', frame: 'm7_alu' } as const, core = { wall: 0.55 };
  b.door('hall', -3.6, T, -6.35, 'x', { ...steel, w: 1.05 }); b.door('zgr', 6.35, T, 2.2, 'z', { ...off, hinge: 'hi' }); b.door('archive', -3.4, T, 6.35, 'x', { ...off }); b.door('cupboard', 3.65, T, 6.35, 'x', off); b.door('plant', -6.35, T, 3.0, 'z', steel); b.door('ledge', 12.6, T, 5.47, 'z', { ...steel, w: 1.0, wall: 0.24 });
  b.door('stairT', 2.2, T, 3.975, 'x', { ...steel, ...core }); b.door('stairS', 2.2, S, 3.975, 'x', { ...steel, ...core }); b.door('stairR', 2.2, R, 3.975, 'x', { ...steel, ...core }); b.door('stairP', 2.2, P, 3.975, 'x', { ...steel, ...core });
  b.door('booth', -2.4, S, -8.3, 'x', off); b.door('guard', -4.35, S, -7.3, 'z', { ...off, open: true, shut: false, hinge: 'hi' }); b.door('green', 4.35, S, -7.3, 'z', { ...off, hinge: 'hi' });
  b.door('makeup', 6.35, S, -3.2, 'z', off); b.door('regie', 6.35, S, 1.4, 'z', off); b.door('studio', -4.2, S, 6.35, 'x', { mat: 'leather_black', frame: 'm7_alu', w: 1.15 }); b.door('general', -6.35, S, -1.0, 'z', { mat: 'm7_door', frame: 'desk_wood_b' }); b.door('wash', -6.35, S, 4.7, 'z', off);
  b.door('balcony', -13.35, S, -1.87, 'z', { ...steel, wall: 0.1, w: 0.95, locked: true, guardsUse: true }); b.door('outR', -13.35, R, -1.87, 'z', { ...steel, wall: 0.1, w: 0.95 }); b.door('kitchen', -6.6, R, 3.6, 'x', off);
  // glass: the booth looks into the lobby, the control room into the studio
  glass(b, 0.9, S + 1.0, -8.3, 3.4, 1.15); glass(b, 8.9, S + 0.95, 6.35, 3.2, 1.25);
  // the cage in the archive
  mesh(b, [5.0, T, W0], [5.0, 8.35]); mesh(b, [5.0, T, 9.25], [5.0, 13.6]);
  b.doors.push({ id: 'cage', pos: [5.0, T, 8.8], axis: 'z', w: 0.88, h: 2.1, t: 0.04, mat: 'chain_link', metal: true, hinge: 'lo', swing: 1, locked: true, guardsUse: false, shut: true });

  outside(b); below(b);
  // ---- skirting and rails
  for (const r of [ROOMS.general, ROOMS.green]) trim(b, r, { skirt: 'desk_wood_b', dado: null, cornice: 'plastic_white' });
  for (const r of [ROOMS.booth, ROOMS.makeup, ROOMS.regie, ROOMS.guard, ROOMS.archive, ROOMS.zgr]) trim(b, r, { skirt: 'plastic_black', h: 0.09, cornice: null });
  for (const [y] of [[T], [S]] as const) for (const r of [Q(-C1, y, -C1, C1, y + 2.6, -C0), Q(-C1, y, C0, C1, y + 2.6, C1), Q(-C1, y, -C0, -C0, y + 2.6, C0), Q(C0, y, -C0, C1, y + 2.6, C0)]) trim(b, r, { skirt: 'plastic_black', h: 0.1, dado: y === S ? 'm7_alu' : null, dadoY: 0.98, cornice: null });
}
/** Fixed pane in a wall that runs along x. */
function glass(b: LevelBuilder, x: number, y: number, z: number, w: number, h: number) {
  b.opening(x, y, z, 'x', w, h, 0.24, { wall: 'm7_alu', floor: 'm7_alu', ceil: 'm7_alu' }); const d = b.detail;
  for (const s of [-1, 1]) d.box('painted_metal_grey', [0.05, h, 0.08], [x + s * (w / 2 - 0.025), y + h / 2, z]); for (const q of [0.025, h - 0.025]) d.box('painted_metal_grey', [w, 0.05, 0.08], [x, y + q, z]); d.box('painted_metal_grey', [0.04, h, 0.06], [x, y + h / 2, z]);
  d.quad('glass_dirty#blend#two', [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], { tint: 0.5 }); b.clipBox([w, h, 0.05], [x, y + h / 2, z], 0, { surface: 'glass', sight: false });
}
/** Wire mesh to the ceiling along z. */
function mesh(b: LevelBuilder, p: V3, q: [number, number]) {
  const L = q[1] - p[2], z = (p[2] + q[1]) / 2, H = 3.4, d = b.detail; if (L < 0.05) return; d.quad('chain_link#two', [p[0], p[1], p[2]], [p[0], p[1], q[1]], [p[0], p[1] + H, q[1]], [p[0], p[1] + H, p[2]], { tint: 0.9 });
  const n = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i <= n; i++) d.box('painted_metal_grey', [0.05, H, 0.05], [p[0], p[1] + H / 2, p[2] + L * i / n]); for (const y of [0.04, 1.1, 2.2]) d.box('painted_metal_grey', [0.04, 0.05, L], [p[0], p[1] + y, z]);
  b.clipBox([0.05, H, L], [p[0], p[1] + H / 2, z], 0, { surface: 'metal', sight: false, bullet: false });
}
/** Ledge at the technical floor, stair up the west side, the platform on the roof. */
function outside(b: LevelBuilder) {
  const g = 'grating_floor';
  for (let k = 1; k < 12; k++) { // half round the tower, from the door in the south-east to the stair in the west
    const a = ring(k, RO - 0.12), c = ring(k + 1, RO - 0.12), e = ring(k, 15.6), f = ring(k + 1, 15.6);
    b.face(g, [e[0], T, e[1]], [a[0], T, a[1]], [c[0], T, c[1]], [f[0], T, f[1]], { density: 2 }); const d = b.detail;
    d.quad('painted_metal_grey', [f[0], T - 0.16, f[1]], [e[0], T - 0.16, e[1]], [e[0], T, e[1]], [f[0], T, f[1]]); d.quad('tread_plate#two', [a[0], T - 0.02, a[1]], [e[0], T - 0.02, e[1]], [f[0], T - 0.02, f[1]], [c[0], T - 0.02, c[1]]);
    handrail(b, [[e[0], T, e[1]], [f[0], T, f[1]]], 'galvanised_b'); d.at([a[0], T, a[1]], [0, -k * Math.PI / 12, 0], () => { d.box('painted_metal_grey', [1.4, 0.12, 0.08], [0.72, -0.1, 0]); d.box('painted_metal_grey', [1.5, 0.08, 0.06], [0.62, -0.62, 0], { rot: [0, 0, 0.68] }); });
  }
  { const a = ring(1, RO), e = ring(1, 15.6); handrail(b, [[a[0], T, a[1]], [e[0], T, e[1]]], 'galvanised_b'); }
  const land = (x0: number, y: number, z0: number, x1: number, z1: number) => b.solid(x0, y - 0.09, z0, x1, y, z1, { wall: 'painted_metal_grey', floor: g, ceil: 'tread_plate' }, { density: 2 }), m = 'galvanised_b';
  const X0 = -17.2, X1 = -14.6; land(X0, T, -2.6, -14.05, 0.12);
  handrail(b, [[X0, T, 0.12], [X0, T, -2.6]], m); handrail(b, [[X0, T, 0.12], [-15.6, T, 0.12]], m); handrail(b, [[X0, T, -2.6], [-15.95, T, -2.6]], m);
  for (const [y, h] of [[T, S], [S, S], [R, 4.0]]) {
    const o = { mat: 'tread_plate', side: 'painted_metal_grey', riser: 'painted_metal_grey', slab: 0.09, cheek: 0.05 };
    flight(b, -15.25, y, -2.6, 0, 1.2, h / 2, 3.2, o); land(X0, y + h / 2, -7.0, X1, -5.8); flight(b, -16.55, y + h / 2, -5.8, 180, 1.2, h / 2, 3.2, o); land(X0, y + h, -2.6, -13.9, -1.1);
    handrail(b, [[-14.62, y, -2.6], [-14.62, y + h / 2, -5.8]], m); handrail(b, [[-15.9, y, -2.6], [-15.9, y + h / 2, -5.8]], m); handrail(b, [[-17.18, y + h / 2, -5.8], [-17.18, y + h, -2.6]], m); handrail(b, [[-15.97, y + h / 2, -5.8], [-15.97, y + h, -2.6]], m); handrail(b, [[X1, y + h / 2, -5.8], [X1, y + h / 2, -7.0], [X0, y + h / 2, -7.0], [X0, y + h / 2, -5.8]], m);
    handrail(b, y + h > 12 ? [[X0, y + h, -2.6], [X0, y + h, -1.1], [-14.2, y + h, -1.1]] : [[X0, y + h, -2.6], [X0, y + h, -1.1], [-14.3, y + h, -1.1]], m); if (y + h > 12) handrail(b, [[-15.9, y + h, -2.6], [-14.0, y + h, -2.6]], m);
  }
  const d = b.detail; for (const x of [X0, X1]) for (const z of [-7.0, -2.6]) d.box('painted_metal_grey', [0.14, P + 1.6, 0.14], [x, P / 2 - 0.8, z]); // the frame that carries it
  for (const y of [T, S, R, P]) for (const z of [-2.6, -7]) { const e = Math.sqrt(RO * RO - z * z); d.box('painted_metal_grey', [X1 * -1 - e + 0.5, 0.12, 0.1], [(X1 - e) / 2, y - 0.16, z]); }
  // ---- the platform: kerb, rail with a gap at the stair and at the davit
  for (let k = 0; k < N; k++) {
    const a = ring(k, 13.55), c = ring(k + 1, 13.55), e = ring(k, 14.36), f = ring(k + 1, 14.36), y = P + 0.16, stairs = k === 12;
    b.shape((q) => { q.quad('galvanised_b', [a[0], y, a[1]], [c[0], y, c[1]], [f[0], y, f[1]], [e[0], y, e[1]], { tint: 0.8 }); q.quad('galvanised_b', [c[0], P, c[1]], [a[0], P, a[1]], [a[0], y, a[1]], [c[0], y, c[1]], { tint: 0.7 }); q.quad('galvanised_b', [f[0], P - 0.12, f[1]], [e[0], P - 0.12, e[1]], [e[0], y, e[1]], [f[0], y, f[1]], { tint: 0.75 }); }, { surface: 'metal' });
    // the roof is made of straight strips and stops up to a hand short of the round kerb: roofing felt laid under it closes that. Drawing only, outside the light's fingerprint
    { const g = ring(k, 12.8), h = ring(k + 1, 12.8), i = ring(k, 13.8), j = ring(k + 1, 13.8), Y = P - 0.006; b.outerFlat.quad('asphalt_b', [g[0], Y, g[1]], [h[0], Y, h[1]], [j[0], Y, j[1]], [i[0], Y, i[1]]);
      b.outerFlat.quad('galvanised_b', [a[0], P - 0.006, a[1]], [c[0], P - 0.006, c[1]], [c[0], y, c[1]], [a[0], y, a[1]], { tint: 0.7 }); } // and the inner side of the kerb, whose own face looks outwards
    const p = ring(k, 13.95), r = ring(k + 1, 13.95); if (stairs) { const z = -1.05; handrail(b, [[p[0], y, p[1]], [-13.93, y, z]], m); continue; } handrail(b, [[p[0], y, p[1]], [r[0], y, r[1]]], m);
  }
}
/** Lamp niche: a passage from the first landing out through the cone, where the floodlights of the tower are changed. In front of it lies the city. */
const NICHE = { k: 5, x0: 0.35, x1: 1.85, y0: -7.6, y1: -5.5, z: 6.85 };
function niche(b: LevelBuilder) {
  const { k, x0, x1, y0, y1, z } = NICHE, d = b.noshadow, c = 'concrete_stained', D = Math.cos(Math.PI / 24), a = (k + 0.5) * Math.PI / 12, r = (y: number) => 5.3 + (y + 9) / 7 * (RO - 5.3), at = (x: number, y: number): V3 => [x, y, (D * r(y) - Math.cos(a) * x) / Math.sin(a)], edge = (j: number, y: number): V3 => { const p = ring(j, r(y)); return [p[0], y, p[1]]; };
  b.air(x0, y0, 3.5, x1, y1, z, { wall: 'concrete_wall_b', floor: 'concrete_floor_b', ceil: c }, { space: 'stairwell', name: 'lamp niche', density: 4 });
  b.air(-9, -12.4, z - 0.01, 11, -1.9, 18, { wall: 'sky', ceil: 'sky', floor: 'sky' }, { sky: true, density: 1, space: 'outdoor', name: 'under the pod', apart: true }); // stays under the cable floor (K), whose lane to the cage lies above it
  // the cone round its mouth, all in the plane of this one side
  d.quad(c, edge(k + 1, -9), edge(k, -9), edge(k, y0), edge(k + 1, y0), { tess: 1.2 }); d.quad(c, edge(k + 1, y1), edge(k, y1), edge(k, -2), edge(k + 1, -2), { tess: 1.2 }); d.quad(c, edge(k + 1, y0), at(x0, y0), at(x0, y1), edge(k + 1, y1), { tess: 1.2 }); d.quad(c, at(x1, y0), edge(k, y0), edge(k, y1), at(x1, y1), { tess: 1.2 });
  for (const [x, s] of [[x0, 1], [x1, -1]] as const) { const p: V3[] = [[x, y0, z - 0.02], at(x, y0), at(x, y1), [x, y1, z - 0.02]]; // from inside the wall of the niche, or the sky looks through a slit
    if (s > 0) d.quad(c, p[1], p[0], p[3], p[2], { tess: 0.8 }); else d.quad(c, p[0], p[1], p[2], p[3], { tess: 0.8 }); }
  d.quad(c, [x0, y1 - 0.001, z - 0.02], [x1, y1 - 0.001, z - 0.02], at(x1, y1), at(x0, y1), { tess: 0.8 }); d.box('galvanised_b', [x1 - x0 + 0.1, 0.05, 0.5], [(x0 + x1) / 2, y0 + 0.004, z + 0.02], { tess: 1 });
  const e = b.detail, f = 'painted_metal_yellow'; for (const x of [x0 + 0.02, x1 - 0.02]) e.tube('painted_metal_grey', [at(x, y0 + 0.02), at(x, y1 - 0.02)], 0.035, { seg: 5 }); e.tube('painted_metal_grey', [at(x0, y1 - 0.03), at(x1, y1 - 0.03)], 0.035, { seg: 5 });
  handrail(b, [[x0 + 0.03, y0, z - 0.14], [x1 - 0.03, y0, z - 0.14]], f); b.clipBox([x1 - x0, 1.1, 0.06], [(x0 + x1) / 2, y0 + 0.55, z - 0.14], 0, { surface: 'metal', sight: false, bullet: false });
  // two floodlights on a bracket under the sill, their feed along the wall, and what a man leaves who sits here
  e.tube('galvanised_b', [[x0 + 0.1, y0 - 0.12, z + 0.1], [x0 + 0.1, y0 - 0.12, z + 0.62]], 0.03, { seg: 6 }); e.tube('galvanised_b', [[x1 - 0.1, y0 - 0.12, z - 0.02], [x1 - 0.1, y0 - 0.12, z + 0.62]], 0.03, { seg: 6 }); e.tube('galvanised_b', [[x0 - 0.05, y0 - 0.12, z + 0.6], [x1 + 0.05, y0 - 0.12, z + 0.6]], 0.03, { seg: 6 });
  e.box('m7_hammer', [0.09, 0.42, 0.3], [x0 + 0.045, y0 + 1.35, 5.4], { bevel: 0.01 }); e.tube('pipe', [[x0 + 0.03, y0 + 1.35, 5.25], [x0 + 0.03, y0 + 1.35, 3.62]], 0.014, { seg: 6 }); e.tube('plastic_black', [[x0 + 0.05, y0 + 1.14, 5.42], [x0 + 0.05, y0 + 0.12, 5.6], [x0 + 0.06, y0 + 0.03, 6.4], [x0 + 0.12, y0 - 0.02, z + 0.2], [x0 + 0.24, y0 - 0.1, z + 0.6]], 0.012, { seg: 5 });
}
/** What hangs under the pod: the cone, the shaft going down into the fog, inside and outside. */
function below(b: LevelBuilder) {
  const d = b.noshadow, down = -46;
  b.litAt = (p) => (p[1] < -2 && Math.hypot(p[0], p[2]) > 4.2 ? [Math.min(10.4, Math.max(-8.4, p[0])), Math.min(-2.5, Math.max(-11.8, p[1])), Math.max(8.2, Math.min(17, p[2]))] : null); // cone and shaft hang below every room: they take the glow of the fog from the open air before the niche
  for (let k = 0; k < N; k++) { const a = ring(k, RO), c = ring(k + 1, RO), e = ring(k, 5.3), f = ring(k + 1, 5.3); if (k !== NICHE.k) d.quad('concrete_stained', [f[0], -9, f[1]], [e[0], -9, e[1]], [a[0], -2, a[1]], [c[0], -2, c[1]], { tess: 4 }); d.quad('concrete_stained', [f[0], down, f[1]], [e[0], down, e[1]], [e[0], -9, e[1]], [f[0], -9, f[1]], { tess: 9 }); }
  const w = 3.6; d.quad('hull_black', [-w, down + 0.1, w], [w, down + 0.1, w], [w, down + 0.1, -w], [-w, down + 0.1, -w], { tess: 9, tint: 0.2 }); for (const [p, q] of [[[-w, -w], [w, -w]], [[w, -w], [w, w]], [[w, w], [-w, w]], [[-w, w], [-w, -w]]]) d.quad('concrete_wall_b', [p[0], down, p[1]], [q[0], down, q[1]], [q[0], -12, q[1]], [p[0], -12, p[1]], { tess: 3 });
  niche(b);
  // landings and stairs of the shaft: four of them can be seen, one flight can be walked
  const deck = (y: number, x0: number, z0: number, x1: number, z1: number) => b.solid(x0, y - 0.08, z0, x1, y, z1, { wall: 'painted_metal_grey', floor: 'grating_floor', ceil: 'tread_plate' });
  const m = 'painted_metal_yellow', st = { mat: 'tread_plate', side: 'painted_metal_grey', riser: 'painted_metal_grey', slab: 0.08, cheek: 0.05 }, A = -7.6, M = -5.9, D = -4.2;
  deck(A, -3.6, 1.9, 3.6, 3.6); deck(M, 0.2, -2.0, 3.6, -0.7); deck(D, 0.6, 1.9, 3.6, 3.6);
  flight(b, 2.75, A, 1.9, 0, 1.0, M - A, 2.6, st); flight(b, 1.2, M, -0.7, 180, 1.0, D - M, 2.6, st);
  handrail(b, [[-3.55, A, 1.92], [2.2, A, 1.92]], m); for (const x of [2.23, 3.27]) handrail(b, [[x, A, 1.9], [x, M, -0.7]], m); handrail(b, [[1.74, M, -0.72], [2.2, M, -0.72]], m); handrail(b, [[0.66, M, -0.72], [0.22, M, -0.72], [0.22, M, -1.98], [3.55, M, -1.98]], m);
  for (const x of [0.68, 1.72]) handrail(b, [[x, M, -0.7], [x, D, 1.9]], m); handrail(b, [[0.62, D, 3.55], [0.62, D, 1.92]], m); handrail(b, [[1.75, D, 1.92], [3.55, D, 1.92]], m);
  ladder(b, 3.46, D, 2.9, K, -90);
}
