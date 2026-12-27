/** The train: bodies, partitions, doors, windows, gangways, footboards, lamps and marks. Furniture is in dress.ts, the moving world in world.ts. */
import type { LevelBuilder, VolMats } from '../../world/builder';
import type { Mat, V3 } from '../../core/mesh';
import { BODY, CEIL, COR0, COR1, CORTOP, CORZ, GAP, GROUND, IN, NAVZ, NOSE, P, PART, STEP, TAIL, W, X } from './plan';
import { dress } from './dress';

/** What hangs in the coaches and swings with them. sway.ts draws and moves it; one list, in the coach's own metres. */
export interface Swing { prop: string; o?: Record<string, unknown>; i: number; u: number; y: number; z: number; yaw?: number; /** how far it swings, 1 = a lamp on a hook */ k?: number; /** it does not swing, it trembles on the table */ shiver?: boolean; own?: number; /** the window it hangs at, metres along the coach: curtains take the light of theirs */ by?: number }
export const SWINGS: Swing[] = [];
const SKIN: Mat[] = ['coach_skin_green', 'coach_skin_ochre', 'coach_skin_green', 'coach_skin_blue', 'coach_skin_red', 'coach_skin_red', 'coach_skin_blue', 'coach_skin_blue'];
export interface Style { wall: Mat; floor: Mat; ceil: Mat; door: Mat; /** curtains */ cloth?: Mat; /** window frames */ frame?: Mat }
/** Each coach has its own wood, cloth and floor, so that one look tells which it is. */
export const STYLE: Style[] = [
  { wall: 'coach_boards', floor: 'floorboards', ceil: 'painted_metal_grey', door: 'painted_metal_grey', frame: 'hull_black' }, { wall: 'coach_boards_b', floor: 'floorboards', ceil: 'plastic_white', door: 'painted_metal_grey', frame: 'hull_black' },
  { wall: 'coach_laminate', floor: 'linoleum', ceil: 'plastic_white', door: 'coach_door_b', cloth: 'curtain_net', frame: 'galvanised#spec0.4' }, { wall: 'coach_mahogany', floor: 'carpet_blue', ceil: 'plastic_cream', door: 'coach_door', cloth: 'plush_blue' },
  { wall: 'coach_tiles', floor: 'tread_plate', ceil: 'plastic_white', door: 'coach_door_b', frame: 'galvanised#spec0.4' }, { wall: 'coach_maple', floor: 'carpet_exec', ceil: 'plastic_cream', door: 'coach_door', cloth: 'curtain_red' },
  { wall: 'coach_painted', floor: 'linoleum', ceil: 'plastic_cream', door: 'coach_door_b', cloth: 'wool_olive', frame: 'galvanised#spec0.4' }, { wall: 'coach_walnut', floor: 'parquet_b', ceil: 'plastic_cream', door: 'coach_door_c', cloth: 'curtain_green' },
];
/** Compartments of the corridor coaches, door positions on the nav grid. */
export const ROOMS = { wc: [1.4, 2.75], a: [2.81, 5.2], b: [5.26, 7.65], c: [7.71, 10.1], d: [10.16, 12.55], e: [12.61, 14.0] } as const;
export const DOORS = { wc: 2.1, a: 3.85, b: 6.65, c: 9.1, d: 11.2, e: 13.3 } as const;
export type Room = keyof typeof ROOMS;

const box = (s: Style, o: VolMats = {}): VolMats => ({ wall: s.wall, floor: s.floor, ceil: s.ceil, ...o });

/** A window in an outer wall. side -1 north, 1 south. `open` ones can be climbed through. */
function window(b: LevelBuilder, i: number, u: number, side: 1 | -1, w = 1.05, y0 = 0.9, y1 = 1.75, o: { blind?: boolean; open?: boolean; bars?: boolean; bare?: boolean } = {}) {
  const x = X(i, u), z0 = side * (IN - 0.01), z1 = side * (W + 0.01), f = STYLE[i].frame ?? 'brass#spec0.4', cloth = STYLE[i].cloth, d = b.detail, zo = side * (W + 0.012), zi = side * (IN - 0.012), h = y1 - y0;
  b.air(x - w / 2, y0, z0, x + w / 2, y1, z1, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' }, { density: 6 });
  for (const [z, t] of [[zo, 0.03], [zi, 0.025]] as const) { for (const s of [-1, 1]) d.box(f, [0.05, h + 0.1, t], [x + s * (w / 2 + 0.02), (y0 + y1) / 2, z], { tess: 9 }); for (const y of [y0 - 0.025, y1 + 0.025]) d.box(f, [w + 0.09, 0.05, t], [x, y, z], { tess: 9 }); }
  if (cloth && !o.bare) { b.prop('train_curtain_rod', x, y1 + 0.1, side * IN, side > 0 ? 180 : 0, { w: w + 0.16 }); for (const s of [-1, 1]) SWINGS.push({ prop: 'train_curtain', o: { mat: cloth, w: 0.24, h: h + 0.16, seed: 1 }, i, u: u + s * (w / 2 - 0.05), y: y1 + 0.095, z: side * (IN - 0.045), k: 0.9, by: u }); }
  if (o.open) { d.box(f, [w, 0.05, 0.03], [x, y1 - 0.05, side * 1.46], { tess: 9 }); return; }
  const gz = side * 1.46; for (const s of [-1, 1]) d.box('hull_black', [0.014, h, 0.012], [x + s * (w / 2 - 0.007), (y0 + y1) / 2, gz + side * 0.006], { tess: 9 }); for (const y of [y0 + 0.007, y1 - 0.007]) d.box('hull_black', [w, 0.014, 0.012], [x, y, gz + side * 0.006], { tess: 9 }); /* rubber round the pane */ d.quad('glass_dirty#blend#two', [x - w / 2, y0, gz], [x + w / 2, y0, gz], [x + w / 2, y1, gz], [x - w / 2, y1, gz], { tess: 9 }); d.box(f, [w, 0.03, 0.03], [x, y0 + h * 0.7, gz], { tess: 9 });
  if (!o.blind) { const g = side * 1.448; d.quad('frost_pane#blend#two', [x - w / 2, y0, g], [x + w / 2, y0, g], [x + w / 2, y1, g], [x - w / 2, y1, g], { tess: 9, uv: Math.round(x / 1.3) & 1 ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]] }); } // every second pane the other way round
  b.clipBox([w, h, 0.03], [x, (y0 + y1) / 2, gz], 0, { surface: 'glass', sight: !!o.blind });
  if (o.blind) d.quad('blinds_shut#two', [x - w / 2, y0 + 0.055, gz - side * 0.03], [x + w / 2, y0 + 0.055, gz - side * 0.03], /* a hand's breadth short: a bar of snow light on the wall */ [x + w / 2, y1, gz - side * 0.03], [x - w / 2, y1, gz - side * 0.03], { tess: 9 });
  if (o.bars) for (let k = 0; k < 5; k++) d.box('galvanised', [0.018, h, 0.018], [x - w / 2 + w * (k + 0.5) / 5, (y0 + y1) / 2, side * 1.49], { tess: 9 });
}

/** The lookout: a glass box in the roof of the guards' coach, 0.96 x 0.6, reached by a step in compartment c. */
export const DOME = { u: 9.1, z: 0.9, w: 0.96, d: 0.6 };
/** Section of the roof: a shallow arch one can walk on. */
const ARCH: [number, number][] = [[-W - 0.03, 3.05], [-1.2, 3.2], [-0.6, 3.28], [0, 3.3], [0.6, 3.28], [1.2, 3.2], [W + 0.03, 3.05]];
/** Coaches with an air duct over the corridor that a man can crawl through, from one end platform to the other, over the heads of whoever stands below. Louvres in the corridor's ceiling, u of their middles. */
export const DUCTS = [3, 6], LOUVRES = [4.45, 6.35, 9.6, 11.4];
/** Its four openings: over the inner doors of the two platforms, and over the doors of the washroom and of the last room. n points out of the duct. */
export const HATCHES = [{ id: 'west', u: 1.34, z: (COR0 + COR1) / 2, n: [-1, 0, 0] }, { id: 'wc', u: 2.1, z: PART, n: [0, 0, 1] }, { id: 'e', u: 13.3, z: PART, n: [0, 0, 1] }, { id: 'east', u: 14.06, z: (COR0 + COR1) / 2, n: [1, 0, 0] }] as const;
/** Body, end platforms, gangway to the next coach, footboards. */
function shell(b: LevelBuilder, i: number, o: { west?: boolean; east?: boolean; vestW?: boolean; vestE?: boolean; end?: number } = {}) {
  const x0 = X(i), len = o.end ?? BODY, x1 = x0 + len, s = STYLE[i], skin = SKIN[i];
  b.solid(x0, -0.14, -W, x1, 3.08, W, { wall: skin, floor: 'painted_metal_grey_b', ceil: 'hull_black' }, { density: 3 });
  b.shape((q) => { for (let k = 0; k < ARCH.length - 1; k++) { const [za, ya] = ARCH[k], [zb, yb] = ARCH[k + 1]; for (const [l, r] of i === 6 && k === 4 ? [[x0 - 0.04, X(6, DOME.u - DOME.w / 2)], [X(6, DOME.u + DOME.w / 2), x1 + 0.04]] : [[x0 - 0.04, x1 + 0.04]]) q.quad('coach_roof', [l, ya, za], [l, yb, zb], [r, yb, zb], [r, ya, za], { tess: 1.6, uv: [[l / 5.6, za / 5.6 + 0.5], [l / 5.6, zb / 5.6 + 0.5], [r / 5.6, zb / 5.6 + 0.5], [r / 5.6, za / 5.6 + 0.5]] }); } }, { surface: 'metal' });
  b.detail.poly('painted_metal_grey_b', ARCH.map(([z, y]) => [x0 - 0.04, y, z] as V3)); b.detail.poly('painted_metal_grey_b', [...ARCH].reverse().map(([z, y]) => [x1 + 0.04, y, z] as V3));
  const m = box(s);
  const top = DUCTS.includes(i) ? 3.03 : 2.3; // the duct over the corridor ends above the platform's inner door
  if (o.vestW !== false) { b.air(x0 + 0.08, 0, -IN, x0 + 1.34, top, IN, m, { name: `v${i}w`, space: 'smallroom' }); side(b, i, 0.7, 'w'); }
  if (o.vestE !== false) { b.air(x1 - 1.34, 0, -IN, x1 - 0.08, top, IN, m, { name: `v${i}e`, space: 'smallroom' }); side(b, i, len - 0.7, 'e'); }
  if (o.west !== false && i > 0) b.opening(x0 + 0.04, 0, 0, 'z', 0.8, 2.0, 0.12, { wall: 'painted_metal_grey', ceil: 'painted_metal_grey', floor: 'tread_plate' });
  if (o.east !== false && len === BODY) b.door(`e${i}`, x1 - 0.04, 0, 0, 'z', { slide: true, w: 0.8, h: 2.0, wall: 0.08, mat: i === 3 || i === 5 || i === 6 ? s.door : 'coach_door_b', metal: true, frame: 'painted_metal_grey', floor: 'tread_plate' });
  for (const z of [-1, 1]) {
    b.solid(x0, STEP - 0.05, z * W, x1, STEP, z * 1.88, { wall: 'galvanised', floor: 'tread_plate', ceil: 'galvanised' }, { density: 1.5 }); b.detail.box(skin, [len, 0.16, 0.03], [x0 + len / 2, -0.2, z * (W - 0.02)], { tess: 2 });
    b.detail.tube('brass#spec0.4', [[x0 + 1.25, 2.02, z * 1.58], [x1 - 1.25, 2.02, z * 1.58]], 0.016, { seg: 5 }); for (let u = 1.25; u <= len - 1.2; u += (len - 2.5) / 4) b.detail.box('brass#spec0.4', [0.025, 0.05, 0.09], [x0 + u, 2.02, z * 1.54], { tess: 9 });
  }
}
/** The two outer doors of an end platform. */
function side(b: LevelBuilder, i: number, u: number, e: string) {
  for (const [k, z] of [['n', -1], ['s', 1]] as const) {
    b.door(`s${i}${e}${k}`, X(i, u), 0, z * 1.46, 'x', { w: 0.8, h: 1.98, wall: 0.08, mat: SKIN[i], metal: true, frame: 'painted_metal_grey', floor: 'tread_plate', guardsUse: false, shut: false });
    for (const q of [-1, 1]) b.detail.tube('brass#spec0.4', [[X(i, u) + q * 0.5, 0.45, z * 1.56], [X(i, u) + q * 0.5, 1.7, z * 1.56]], 0.016, { seg: 5 });
  }
}
/** Between coach i and the next: the bellows, a pocket on each side of them, ladders. */
function gap(b: LevelBuilder, i: number) {
  const x0 = X(i, BODY), x1 = x0 + GAP, c = 'canvas_olive', d = b.detail;
  b.solid(x0, -0.36, -0.66, x1, 2.3, 0.66, { wall: 'leather_black', floor: 'leather_black', ceil: 'hull_black' }, { density: 3 }); b.air(x0 - 0.001, 0, -0.55, x1 + 0.001, 2.08, 0.55, { wall: c, floor: 'tread_plate', ceil: c }, { name: `g${i}`, space: 'smallroom', damp: 1 });
  // the frame in the middle, where the two halves of the bellows are clipped together: each half moves with its own coach
  { const m = x0 + GAP / 2, f = { wall: 'galvanised', floor: 'galvanised', ceil: 'galvanised' }; b.solid(m - 0.025, 2.03, -0.55, m + 0.025, 2.081, 0.55, f, { density: 3 }); b.solid(m - 0.05, -0.001, -0.55, m + 0.05, 0.008, 0.55, f, { density: 3 }); for (const z of [-1, 1]) b.solid(m - 0.025, z * (i % 2 ? -1 : 1) > 0 ? 1.02 : 0, z * 0.515, m + 0.025, 2.081, z * 0.551, f, { density: 3 }); }
  for (let k = 0; k < 7; k++) { const x = x0 + 0.1 + k * 0.2; for (const z of [-1, 1]) { d.box('leather_black', [0.07, 2.4, 0.06], [x, 1.1, z * 0.68], { tess: 9 }); d.box(c, [0.05, 2.06, 0.04], [x, 1.03, z * 0.54], { tess: 9, tint: 0.7 }); } d.box('leather_black', [0.07, 0.05, 1.4], [x, 2.3, 0], { tess: 9 }); }
  for (const z of [-1, 1]) {
    const slot = i === 6 && z > 0; if (slot) b.clipBox([GAP, 0.05, 0.34], [x0 + GAP / 2, STEP - 0.025, 0.83], 0, { surface: 'metal', sight: false, bullet: false });
    b.solid(x0, STEP - 0.05, z * (slot ? 1.0 : 0.66), x1, STEP, z * 1.88, { wall: 'galvanised', floor: 'tread_plate', ceil: 'galvanised' }, { density: 1.5 });
    for (const s of [-1, 1]) d.box('galvanised', [0.03, 3.2, 0.03], [x0 + 0.1, 1.35, z * 1.12 + s * 0.17], { tess: 2 }); for (let y = 0; y < 3; y += 0.3) d.box('galvanised', [0.025, 0.025, 0.34], [x0 + 0.1, y, z * 1.12], { tess: 9 }); b.prop('coach_notice', x0 + 0.004, 1.72, z * 0.82, 90, { n: 5, w: 0.2 }); // whoever climbs here climbs to the wire
  }
  // the laced flap in the bellows, south side in even gaps, north side in odd ones
  const z = i % 2 ? -1 : 1; for (const [y, w] of [[-0.2, 0.28], [-0.1, 0.14]]) b.clipBox([0.96, 0.05, w], [x0 + 0.7, y - 0.025, z * (0.66 + w / 2)], 0, { surface: 'metal', sight: false, bullet: false }); /* over the sill without a run-up: from close by one used to hang on its edge */ b.air(x0 + 0.22, 0.02, z * 0.54, x0 + 1.18, 0.98, z * 0.67, { wall: c, floor: c, ceil: c }); b.grate(`flap${i}`, [x0 + 0.7, 0.5, z * 0.6], [0, 0, z], [0.96, 0.96], 'tarpaulin'); d.box('hull_black', [0.98, 1.1, 0.02], [x0 + 0.7, 1.55, z * 0.605], { tess: 9 }); // backing: no hairline of sky through the folds
  for (const q of [-1, 1]) for (const h of [0.25, 0.75]) d.box(c, [GAP / 2, 0.09, 0.05], [x0 + GAP * h, 2.05, q * 0.555], { tess: 9, tint: 0.8 }); // the seam where canvas wall and canvas roof are laced together
}
/** Door frames: plain wood of the same colour as the leaf, or painted. */
const casing = (s: Style): Mat => (/coach_door$|coach_door_c/.test(String(s.door)) ? 'desk_wood_b#spec0.3' : 'painted_metal_grey');
const partition = (b: LevelBuilder, i: number, u: number, id: string, z = CORZ, o: Record<string, unknown> = {}) => { const s = STYLE[i]; b.door(id, X(i, u), 0, z, 'z', { w: 0.76, h: 1.98, wall: 0.06, mat: s.door, frame: casing(s), floor: s.floor, ...o }); };
/** Sliding door in the wall between the corridor and a room. */
const slide = (b: LevelBuilder, i: number, u: number, id: string, o: Record<string, unknown> = {}, z = (COR1 + PART) / 2) => { const s = STYLE[i]; b.door(id, X(i, u), 0, z, 'x', { w: 0.74, h: 1.96, wall: 0.06, mat: s.door, frame: casing(s), floor: s.floor, slide: true, shut: false, ...o }); };

/** Corridor on the north side with rooms along it. With `crawl`: a duct over it, see HATCHES. */
function corridor(b: LevelBuilder, i: number, rooms: Room[], crawl = false) {
  const s = STYLE[i];
  b.air(X(i, 1.4), 0, COR0, X(i, 14), CORTOP, COR1, box(s), { name: `c${i}`, space: 'corridor' });
  if (crawl) {
    const tin = { wall: 'vent_metal', floor: 'vent_metal', ceil: 'vent_metal' } as const; b.air(X(i, 1.33), CORTOP + 0.04, COR0, X(i, 14.07), 3.07 /* a crouching man is 0.92 high */, COR1, tin, { name: `r${i}`, space: 'vent', damp: 1, density: 3 });
    for (const h of HATCHES) b.grate(`hatch${i}${h.id}`, [X(i, h.u) + h.n[0] * 0.02, 2.56, h.z + h.n[2] * 0.02], [...h.n], [h.n[2] ? 0.94 : 0.88, 0.9], undefined, undefined, undefined, true);
    // louvres: light from below for him, and a look at who stands there. Slats lie so that nobody sees up through them
    for (const u of LOUVRES) { b.air(X(i, u) - 0.28, CORTOP - 0.01, CORZ - 0.13, X(i, u) + 0.28, CORTOP + 0.05, CORZ + 0.13, tin, { space: 'vent' }); b.noshadow.quad('vent_grate#two', [X(i, u) - 0.28, CORTOP + 0.02, CORZ + 0.13], [X(i, u) + 0.28, CORTOP + 0.02, CORZ + 0.13], [X(i, u) + 0.28, CORTOP + 0.02, CORZ - 0.13], [X(i, u) - 0.28, CORTOP + 0.02, CORZ - 0.13], { tess: 9 }); b.clipBox([0.56, 0.04, 0.26], [X(i, u), CORTOP + 0.02, CORZ], 0, { surface: 'metal', bullet: false }); }
  }
  for (const r of rooms) {
    const [a, e] = ROOMS[r], high = crawl && (r === 'wc' || r === 'e'); b.air(X(i, a), 0, PART, X(i, e), high ? 3.03 : CEIL, IN, r === 'wc' ? box(s, { wall: 'enamel_white', floor: 'linoleum_b' }) : box(s), { name: `${i}${r}`, space: 'smallroom' });
    if (high) { const u = r === 'wc' ? 2.1 : 13.3; b.air(X(i, u) - 0.48, CORTOP + 0.05, COR1 - 0.01, X(i, u) + 0.48, 3.02, PART + 0.01, { wall: 'vent_metal', floor: 'vent_metal', ceil: 'vent_metal' }, { space: 'vent' }); }
    slide(b, i, DOORS[r], `d${i}${r}`);
  }
  for (const u of [3.5, 5.25, 7, 8.75, 10.5, 12.25]) window(b, i, u, -1);
}

export function build(b: LevelBuilder) {
  SWINGS.length = 0;
  b.density = 7; b.exposure = 1.9; b.sky = [0, 0, 0]; b.ambient = [0, 0, 0];
  b.air(NOSE - 5, GROUND, -4.4, TAIL + 6, 7.4, 4.4, { wall: 'sky', floor: 'sky', ceil: 'sky' }, { sky: true, space: 'outdoor', density: 1, name: 'out' });
  // the engine is scenery: a body nobody enters
  b.solid(NOSE + 0.75, -0.2, -1.4, -GAP - 0.75, 2.82, 1.4, { wall: 'hull_black', floor: 'hull_black', ceil: 'hull_black' }, { density: 1 }); b.clipBox([14, 3.3, 2.94], [NOSE + 7, 1.5, 0], 0, { surface: 'metal' }); b.prop('rail_engine', NOSE + 7, 0, 0, 0); b.prop('pantograph', NOSE + 4.1, 3.16, 0, 0);

  // 0 van
  shell(b, 0, { vestW: false }); let s = STYLE[0];
  b.air(X(0, 0.1), 0, -IN, X(0, 9.3), CEIL, IN, box(s), { name: 'hold', space: 'garage' }); partition(b, 0, 9.33, 'd0h');
  b.air(X(0, 9.36), 0, COR0, X(0, 14), 2.2, COR1, box(s), { name: 'c0', space: 'corridor' }); b.air(X(0, 9.36), 0, PART, X(0, 12.6), CEIL, IN, box(s, { floor: 'linoleum_b' }), { name: '0office', space: 'smallroom' }); b.air(X(0, 12.66), 0, PART, X(0, 14), CEIL, IN, box(s), { name: '0e', space: 'smallroom' });
  slide(b, 0, 10.5, 'd0o', { open: true }); slide(b, 0, 13.3, 'd0e');
  b.air(X(0, 11.15), 1.0, COR1 - 0.01, X(0, 12.25), 1.75, PART + 0.01, { wall: casing(s), floor: casing(s), ceil: casing(s) }); b.clipBox([1.1, 0.75, 0.03], [X(0, 11.7), 1.375, -0.47], 0, { surface: 'glass', sight: false });
  partition(b, 0, 14.03, 'd0v'); for (const u of [10.5, 12.25]) window(b, 0, u, -1); window(b, 0, 11.2, 1); side(b, 0, 5.6, 'm');
  for (const u of [2.8, 8.05]) window(b, 0, u, -1, 0.7, 1.7, 2.1, { bars: true }); window(b, 0, 8.05, 1, 0.7, 1.7, 2.1, { bars: true }); window(b, 0, 2.45, 1, 1.1, 0.95, 1.65, { bars: true }); // the last: where one watches the first tunnel from

  // 1 mail: bolted at both ends
  shell(b, 1, { west: false, east: false, vestW: false, vestE: false }); s = STYLE[1];
  b.air(X(1, 0.1), 0, -IN, X(1, BODY - 0.1), CEIL, IN, box(s), { name: 'mail', space: 'office' });
  b.door('mailn', X(1, 7.7), 0, -1.46, 'x', { w: 1.0, h: 1.98, wall: 0.08, mat: SKIN[1], metal: true, frame: 'painted_metal_grey', floor: 'tread_plate', guardsUse: false, shut: false, slide: true });
  for (const u of [2.8, 5.6, 9.8, 12.6]) window(b, 1, u, 1, 1.2, 1.15, 1.75, { bars: true });

  // 2 couchettes
  shell(b, 2); corridor(b, 2, ['wc', 'a', 'b', 'c', 'd', 'e']); partition(b, 2, 1.37, 'p2w'); partition(b, 2, 14.03, 'p2e');
  for (const r of ['a', 'b', 'c'] as Room[]) window(b, 2, DOORS[r], 1, 1.0, 0.9, 1.7, { blind: r !== 'b' }); window(b, 2, 11.2, 1, 1.0, 0.8, 1.76, { open: true });

  // 3 sleeping car
  shell(b, 3); corridor(b, 3, ['wc', 'a', 'b', 'c', 'd', 'e'], true); partition(b, 3, 1.37, 'p3w'); partition(b, 3, 14.03, 'p3e');
  for (const r of ['a', 'c', 'd'] as Room[]) window(b, 3, DOORS[r], 1, 1.0, 0.9, 1.7, { blind: r !== 'c' }); window(b, 3, 6.65, 1, 1.0, 0.8, 1.76, { open: true });

  // 4 kitchen
  shell(b, 4); s = STYLE[4]; b.air(X(4, 1.4), 0, COR0, X(4, 14), CORTOP + 0.1, COR1, box(s), { name: 'c4', space: 'corridor' }); partition(b, 4, 1.37, 'p4w'); partition(b, 4, 14.03, 'p4e');
  b.air(X(4, 1.4), 0, PART, X(4, 3.94), CEIL, IN, box(s, { wall: 'office_wall_lower_b' }), { name: '4crew', space: 'smallroom' }); b.air(X(4, 4.0), 0, PART, X(4, 12.5), CEIL, IN, box(s, { floor: 'linoleum_b' }), { name: '4galley', space: 'office' }); b.air(X(4, 12.56), 0, PART, X(4, 14), CEIL, IN, box(s), { name: '4cold', space: 'smallroom' });
  slide(b, 4, 2.45, 'd4crew'); slide(b, 4, 13.3, 'd4cold');
  b.opening(X(4, 7.0), 0, (COR1 + PART) / 2, 'x', 1.3, 1.98, 0.08, { wall: 'chrome', ceil: 'chrome', floor: 'linoleum_b' }); b.air(X(4, 8.1), 1.02, COR1 - 0.01, X(4, 10.8), 1.7, PART + 0.01, { wall: 'chrome', floor: 'chrome', ceil: 'chrome' });
  b.door('s4ms', X(4, 8.05), 0, 1.46, 'x', { w: 0.8, h: 1.98, wall: 0.08, mat: SKIN[4], metal: true, frame: 'painted_metal_grey', floor: 'tread_plate', guardsUse: false, shut: false });
  for (const u of [3.5, 5.25, 8.75, 10.5, 12.25]) window(b, 4, u, -1); for (const u of [5.2, 10.8]) window(b, 4, u, 1, 1.0, 1.25, 1.75);

  // 5 dining car
  shell(b, 5); s = STYLE[5]; b.air(X(5, 1.4), 0, -IN, X(5, 12.35), CEIL, IN, box(s), { name: 'dining', space: 'office' }); partition(b, 5, 1.37, 'p5w', 0); partition(b, 5, 14.03, 'p5e');
  b.air(X(5, 12.34), 0, COR0, X(5, 14), 2.2, -0.02, box(s), { name: 'c5', space: 'corridor' }); b.air(X(5, 12.41), 0, 0.04, X(5, 14), CEIL, IN, box(s), { name: 'cloak', space: 'smallroom' }); slide(b, 5, 13.3, 'cloak', {}, 0.01);
  for (const u of [2.8, 4.9, 7, 9.1, 11.2]) { window(b, 5, u, -1, 1.3); window(b, 5, u, 1, 1.3); }

  // 6 the guards' coach
  shell(b, 6); corridor(b, 6, ['wc', 'a', 'b', 'c', 'd', 'e'], true); partition(b, 6, 1.37, 'p6w'); partition(b, 6, 14.03, 'p6e');
  for (const r of ['a', 'b', 'c'] as Room[]) window(b, 6, DOORS[r], 1, 1.0, 0.9, 1.7, { blind: r === 'a' }); window(b, 6, 11.2, 1, 1.0, 0.8, 1.76, { open: true });

  { const x = X(6, DOME.u); b.air(x - DOME.w / 2, CEIL - 0.01, 0.6, x + DOME.w / 2, 3.09, 1.2, { wall: 'painted_metal_grey', floor: 'painted_metal_grey', ceil: 'painted_metal_grey' }, { density: 5 }); b.prop('lookout_dome', x, 3.18, DOME.z, 0, { w: DOME.w, d: DOME.d }); b.prop('lookout_step', x, 0, DOME.z, 0); b.mark('f_dome', x, 0, 0.1, 90); }

  // 7 the saloon: ends in an open platform
  shell(b, 7, { vestE: false, end: 13.3 }); s = STYLE[7]; b.air(X(7, 1.4), 0, COR0, X(7, 8.6), 2.3, COR1, box(s), { name: 'c7', space: 'corridor' }); partition(b, 7, 1.37, 'p7w');
  b.air(X(7, 1.4), 0, PART, X(7, 3.6), CEIL, IN, box(s, { wall: 'bathroom_tile_green', floor: 'marble_floor' }), { name: '7bath', space: 'smallroom' }); b.air(X(7, 3.66), 0, PART, X(7, 8.6), CEIL, IN, box(s, { floor: 'carpet_exec_b' }), { name: '7bed', space: 'smallroom' }); b.air(X(7, 8.66), 0, -IN, X(7, 13.22), CEIL, IN, box(s), { name: '7parlour', space: 'office' });
  slide(b, 7, 2.45, 'd7bath'); slide(b, 7, 6.65, 'd7bed'); partition(b, 7, 8.63, 'p7e'); partition(b, 7, 8.63, 'd7mid', 0.7);
  b.door('rear', X(7, 13.26), 0, 0, 'z', { w: 0.8, h: 1.98, wall: 0.08, mat: s.door, frame: casing(s), floor: 'tread_plate', locked: true, guardsUse: false, shut: false });
  for (const u of [3.5, 5.25, 7]) window(b, 7, u, -1); window(b, 7, 2.45, 1, 0.96, 0.8, 1.76, { open: true }); window(b, 7, 6.2, 1, 1.4); for (const u of [9.9, 12]) { window(b, 7, u, -1, 1.3); window(b, 7, u, 1, 1.3); }
  b.solid(X(7, 13.3), -0.2, -W, TAIL, 0, W, { wall: SKIN[7], floor: 'tread_plate', ceil: 'hull_black' }, { density: 4 });
  for (const z of [-1, 1]) { b.solid(X(7, 13.3), STEP - 0.05, z * W, TAIL, STEP, z * 1.88, { wall: 'galvanised', floor: 'tread_plate', ceil: 'galvanised' }, { density: 1.5 }); b.prop('train_railing', X(7, 14.35), 0, z * 1.44, 0, { w: 2.0 }); } b.prop('train_railing', TAIL - 0.05, 0, 0, 90, { w: 2.9 });
  for (const q of [-1, 1]) b.detail.box('brass#spec0.4', [0.03, 3.3, 0.03], [X(7, 13.4), 1.65, 1.1 + q * 0.17], { tess: 2 }); for (let y = 0.3; y < 3.2; y += 0.3) b.detail.box('brass#spec0.4', [0.025, 0.025, 0.34], [X(7, 13.4), y, 1.1], { tess: 9 });

  for (let i = 0; i < 7; i++) gap(b, i);
  // he holds on: nobody falls off by accident. Outer edge of the footboards, and the edge of the roofs
  const guard = (x0: number, y0: number, x1: number, y1: number, z: number) => b.clipBox([x1 - x0, y1 - y0, 0.1], [(x0 + x1) / 2, (y0 + y1) / 2, z], 0, { surface: 'metal', sight: false, bullet: false });
  for (const z of [-1, 1]) { guard(0, -0.6, TAIL, 2.9, z * 2.18); for (let i = 0; i < 8; i++) guard(X(i) - 0.05, 3.0, X(i, i === 7 ? 13.35 : BODY + 0.05), 5, z * 1.3); for (let i = 0; i < 7; i++) guard(X(i, BODY), 2.1, X(i + 1), 5, z * 0.8); }
  for (const x of [-0.05, TAIL + 0.05]) b.clipBox([0.1, 6, 5], [x, 2, 0], 0, { surface: 'metal', sight: false, bullet: false }); b.clipBox([0.1, 2, 3], [X(7, 13.4), 4.3, 0], 0, { surface: 'metal', sight: false, bullet: false });

  marks(b); lamps(b); dress(b);
}

function marks(b: LevelBuilder) {
  const m = (n: string, i: number, u: number, z: number, yaw = 0) => b.mark(n, X(i, u), 0, z, yaw); // yaw 90 looks to the engine, -90 to the tail, 0 north, 180 south
  m('start', 0, 1.4, 0.7, -120);
  m('t_desk', 0, 11.55, 0.35, 180); m('t_stove', 0, 9.8, 0.7, 90); m('t_hold', 0, 7.7, NAVZ, 90); m('t_far', 0, 5.25, NAVZ, 90); m('t_vest', 0, 14.7, 0, -90);
  m('h_table', 1, 11.2, 0, 180); m('h_door', 1, 7.7, -1.05, 0); m('h_west', 1, 3.5, 0, 90); m('h_east', 1, 13.65, 0, -90); m('sorter', 1, 5.6, 0.35, 180);
  m('i_win', 2, 8.75, NAVZ, 0); m('i_wc', 2, 13.3, 0.35, 180); m('i_west', 2, 4.9, NAVZ, 0);
  m('b_seat', 3, 13.3, NAVZ, 90); m('b_pantry', 3, 13.3, 0.35, 180); for (const r of ['a', 'b', 'c', 'd'] as const) { m('b_' + r, 3, DOORS[r], NAVZ, 180); m('b_in_' + r, 3, DOORS[r], 0.35, 180); }
  m('o_range', 4, 6.3, 0.35, 180); m('o_pass', 4, 8.75, 0.35, 0); m('o_cold', 4, 13.3, 0, 180); m('o_range2', 4, 7.7, 0.35, 90); m('l_pass', 4, 8.75, NAVZ, 180);
  m('l_bar', 5, 2.8, -0.35, 180); m('l_t1', 5, 5.6, -0.35, 180); m('l_t2', 5, 10.5, -0.35, 180); m('madame', 5, 4.24, 0.98, -90); m('r_table', 5, 11.75, 0.98, 90); m('k_table', 5, 11.75, -1.0, 90);
  m('d_post', 6, 3.05, NAVZ, 90); m('d_vest', 6, 0.7, 0, 90); m('f_west', 6, 3.85, NAVZ, 90); m('f_mid', 6, 9.1, NAVZ, 0); m('f_east', 6, 13.3, NAVZ, -90); m('f_room', 6, 6.65, 0.35, 180); m('moritz', 6, 4.2, 1.05, 0);
  m('k_vest', 7, 0.7, 0, 90); m('k_cor', 7, 5.6, NAVZ, -90); m('k_parl', 7, 10.5, 0, -90); m('r_parl', 7, 10.5, 0, -90); m('r_desk', 7, 11.2, 0.1, 180); m('r_bed', 7, 5.25, 0.35, 180); m('r_night', 7, 7.35, 0.35, -90); m('r_bath', 7, 2.45, 0.35, 180);
  m('l_panel', 4, 0.8, 0.72, -90); m('w_2w', 2, 0.7, 0, -90); for (const i of [2, 3, 6]) for (const r of ['a', 'b', 'c', 'd'] as const) m(`w_${i}${r}`, i, DOORS[r], NAVZ, 180); m('w_4', 4, 5.25, NAVZ, 0); m('w_5', 5, 7.35, -0.35, 180); m('w_6e', 6, 13.3, NAVZ, -90); m('w_2seat', 2, 13.3, NAVZ, 90);
  b.mark('nav_snow', X(7, 5), GROUND, 3.2, 0); b.mark('nav_snow2', X(7, 5), GROUND, -3.2, 0);
  for (const [n, i, u] of [['flee_a', 0, 13.3], ['flee_b', 2, 13.3], ['flee_c', 4, 2.45], ['flee_d', 4, 13.3], ['flee_e', 6, 13.3]] as const) m(n, i, u, 0.35);
}

function lamps(b: LevelBuilder) {
  // the outside: moon from the north, and what the snow throws back. One animated layer, which world.ts turns down in tunnels
  const moon = { group: 'outside', flash: true, breakable: false, type: 'sun', color: [1, 1, 1] as V3 } as const;
  b.light({ id: 'moon', pos: [66, 40, -40], dir: [0.3, -0.66, 0.78], power: 0.34, radius: 0.02, ...moon });
  b.light({ id: 'snow1', pos: [66, 10, 40], dir: [-0.1, -0.25, -0.95], power: 0.12, radius: 0.5, ...moon }); b.light({ id: 'snow2', pos: [66, 10, -40], dir: [0.1, -0.1, 0.98], power: 0.05, radius: 0.5, ...moon }); b.light({ id: 'snow3', pos: [66, 40, 0], dir: [0, -1, 0], power: 0.03, radius: 0.6, ...moon });
  const at = (i: number, u: number, y: number, z: number, p: number, c: V3, o: Record<string, unknown> = {}) => b.light({ id: `l${i}_${Math.round(u * 10)}`, pos: P(i, u, y, z), power: p, color: c, radius: 0.05, fixture: { prop: 'train_dome_lamp', pos: P(i, u, y + 0.1, z), yaw: 0 }, hitR: 0.16, ...o });
  const night: V3 = [0.42, 0.6, 1], warm: V3 = [1, 0.74, 0.44];
  for (let i = 0; i < 8; i++) { if (i === 1) continue; const high = DUCTS.includes(i), y = high ? 2.91 : 2.18, p = high ? 0.5 : 0.35; if (i > 0) at(i, 0.7, y, 0, p, i === 4 ? warm : night); if (i < 7) at(i, 14.7, y, 0, p, i === 4 || i === 5 ? warm : night); }
  b.lamp('bulb', X(0, 6.6), CEIL, 0, { id: 'l0_hold', power: 0.9 }); b.lamp('desk', X(0, 11.9), 0.742, 1.15, { id: 'l0_desk', power: 1.5, yaw: 180 }); at(0, 12.9, 2.08, CORZ, 0.5, warm); at(0, 10.6, 2.42, 0.45, 0.55, warm);
  for (const u of [3.8, 7.7, 11.6]) b.lamp('batten', X(1, u), CEIL, 0.3, { id: `l1_${u * 10}`, power: 5 });
  const smoke: V3 = [1, 0.82, 0.4], rose: V3 = [1, 0.58, 0.36]; for (const u of [3.0, 8.0, 12.9]) { at(2, u, CORTOP - 0.1, CORZ, 0.34, night); at(6, u, CORTOP - 0.1, CORZ, 0.4, smoke); } at(3, 3.0, CORTOP - 0.1, CORZ, 0.2, rose); at(3, 12.9, CORTOP - 0.1, CORZ, 0.16, rose);
  // the sleeping car: a tulip lamp between every two doors, each with a pool of its own; and in every dark room one blue eye over the door
  for (const u of [5.23, 7.68, 10.13]) b.light({ id: `l3_t${Math.round(u * 10)}`, type: 'point', pos: P(3, u, 1.82, COR1 - 0.12), power: 0.13, color: [1, 0.66, 0.36], radius: 0.04, fixture: { prop: 'train_tulip_lamp', pos: P(3, u, 1.68, COR1 - 0.001), yaw: 180 }, hitR: 0.12 });
  for (const i of [2, 3]) for (const r of ['a', 'b', 'c', 'd'] as Room[]) b.light({ id: `l${i}n${r}`, type: 'point', pos: P(i, DOORS[r] - 0.55, 2.02, PART + 0.1), power: i === 3 && 'ad'.includes(r) ? 0.06 /* blinds down, dark wood */ : 0.035, color: [0.3, 0.45, 1], radius: 0.03, fixture: { prop: 'train_night_lamp', pos: P(i, DOORS[r] - 0.55, 2.02, PART + 0.002), yaw: 0 }, hitR: 0.05 });
  // the guards' coach and the last room of each have the blue eye too, the washrooms a small one over the mirror
  for (const [i, r] of [[2, 'e'], [6, 'a'], [6, 'c'], [6, 'd'], [6, 'e'], [2, 'wc'], [3, 'wc'], [6, 'wc']] as [number, Room][]) { const wc = r === 'wc', p: V3 = wc ? P(i, 2.735, 1.98, 1.05) : P(i, DOORS[r] - 0.55, 2.02, PART + 0.002); b.light({ id: `l${i}n${r}`, type: 'point', pos: wc ? P(i, 2.64, 1.98, 1.05) : P(i, DOORS[r] - 0.55, 2.02, PART + 0.1), power: wc ? 0.022 : 0.035, color: [0.3, 0.45, 1], radius: 0.03, fixture: { prop: 'train_night_lamp', pos: p, yaw: wc ? -90 : 0 }, hitR: 0.05 }); }
  // small rooms whose doors stand shut: what is left burning there at night. A blue eye for whoever sleeps in the crew cabin, a tulip in the attendant's pantry, caged lamps in the closet of the van, the cold store and at the blind end of the first gangway
  b.light({ id: 'l4ncrew', type: 'point', pos: P(4, 2.45, 2.26, PART + 0.1), power: 0.042, color: [0.3, 0.45, 1], radius: 0.03, fixture: { prop: 'train_night_lamp', pos: P(4, 2.45, 2.26, PART + 0.002), yaw: 0 }, hitR: 0.05 });
  b.light({ id: 'l3_pantry', type: 'point', pos: P(3, 12.75, 1.9, PART + 0.14), power: 0.11, color: [1, 0.66, 0.36], radius: 0.04, fixture: { prop: 'train_tulip_lamp', pos: P(3, 12.75, 1.76, PART + 0.001), yaw: 0 }, hitR: 0.12 });
  const caged = (id: string, p: V3, yaw: number, power: number, color: V3) => { const f = yaw * Math.PI / 180; b.light({ id, type: 'point', pos: [p[0] + Math.sin(f) * 0.12, p[1], p[2] + Math.cos(f) * 0.12], power, color, radius: 0.04, fixture: { prop: 'bulb_cage', pos: p, yaw }, hitR: 0.12 }); };
  caged('l0_closet', P(0, 13.3, 2.24, PART + 0.001), 0, 0.1, warm); caged('l4_store', P(4, 13.3, 2.24, PART + 0.001), 0, 0.09, warm); caged('l0_blind', P(1, 0, 1.84, -0.3), -90, 0.015, warm);
  for (const i of [2, 3, 6]) for (const r of ['wc', 'a', 'b', 'c', 'd', 'e'] as Room[]) b.prop('door_light', X(i, DOORS[r]), 0.002, PART + 0.012, 0, { mat: i === 2 ? 'plastic_white' : 'candle_wax' });
  b.lamp('sconce', X(3, 13.98), 1.45, -1.3, { id: 'l3_seat', power: 0.8, yaw: -90 });
  for (const u of [5.6, 9.8]) b.lamp('batten', X(4, u), CEIL, 0.6, { id: `l4_${u * 10}`, power: 4.4, color: [1, 0.86, 0.62] }); at(4, 3.2, 2.02, CORZ, 0.5, warm); at(4, 13.0, 2.02, CORZ, 0.4, warm);
  for (const u of [3.85, 7, 10.1]) at(5, u, 2.45, 0, 1.15, warm, { group: 'dining' });
  at(5, 13.35, 2.45, 0.5, 0.5, warm, { id: 'l5_cloak' }); at(6, 6.65, 2.45, 0.5, 1.6, warm, { id: 'l6_card' });
  b.lamp('banker', X(7, 11.38), 0.77, 1.1, { id: 'l7_desk', power: 1.4, yaw: 180 }); b.light({ id: 'l7_bed', group: 'bed7', type: 'point', pos: [X(7, 8.43), 1.14, 1.28], power: 0.8, color: [1, 0.76, 0.46], radius: 0.06, fixture: { prop: 'train_tulip_lamp', pos: [X(7, 8.569), 1.0, 1.28], yaw: -90 }, hitR: 0.12 }); /* on the end wall, for the armchair */
  // by the bedroom door, so that one sees the curtain in the corner; out when he sleeps, and then the blue one is left
  b.light({ id: 'l7_door', group: 'bed7', type: 'point', pos: P(7, 5.75, 1.9, PART + 0.14), power: 0.2, color: [1, 0.66, 0.36], radius: 0.04, fixture: { prop: 'train_tulip_lamp', pos: P(7, 5.75, 1.76, PART + 0.001), yaw: 0 }, hitR: 0.12 });
  b.light({ id: 'l7_night', type: 'point', pos: P(7, 7.55, 2.12, PART + 0.1), power: 0.05, color: [0.3, 0.45, 1], radius: 0.03, fixture: { prop: 'train_night_lamp', pos: P(7, 7.55, 2.12, PART + 0.002), yaw: 0 }, hitR: 0.05 });
  at(7, 4.4, 2.2, CORZ, 0.5, warm); for (const [u, z, y] of [[8.72, 0, 90], [13.16, -0.75, -90]] as const) b.lamp('sconce', X(7, u), 1.62, z, { id: `l7_wall${y}`, power: 0.75, yaw: y }); at(7, 2.45, 2.45, 0.5, 0.5, warm, { id: 'l7_bath' });
}
