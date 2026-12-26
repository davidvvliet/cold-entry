/** Building helpers and the furniture of a dam. Pure: also runs in the offline baker. Every object keeps its name, origin and size; the shape may be replaced. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { props } from '../../props/index';
import { railing } from '../../props/dock';
import { bx, cy, rod, drumZ, drumX, pic, col, torus, type PropFn } from '../../props/kit';
export { railing };
const reg = (n: string, f: PropFn) => { props[n] = f; };
const rad = (d: number) => d * Math.PI / 180;

/** Steel grating deck with channel edges. Light passes, boots and bullets do not. */
export function deck(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, rails: [number, number, number, number][] = []) {
  const m = b.detail, st = 'painted_metal_grey', w = x1 - x0, l = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  m.quad('grating_floor#two', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 1.2 });
  for (const x of [x0, x1]) m.box(st, [0.07, 0.2, l], [x, y - 0.11, cz], { tess: 1.6 });
  for (const z of [z0, z1]) m.box(st, [w, 0.2, 0.07], [cx, y - 0.11, z], { tess: 1.6 });
  if (l >= w) for (let z = z0 + 0.9; z < z1; z += 1.2) m.box(st, [w, 0.1, 0.05], [cx, y - 0.08, z], { tess: 1.6 }); else for (let x = x0 + 0.9; x < x1; x += 1.2) m.box(st, [0.05, 0.1, l], [x, y - 0.08, cz], { tess: 1.6 });
  b.clipBox([w, 0.12, l], [cx, y - 0.06, cz], 0, { surface: 'metal' });
  for (const [a, c, d, e] of rails) railing(m, [[a, y, c], [d, y, e]], { m: 'painted_metal_yellow' });
}
/** Open steel stair. Arguments as b.stairs; the ramp for feet ends flush with the landing. `sides`: rails, -1 left, 1 right. */
export function steps(b: LevelBuilder, x: number, y: number, z: number, dir: number, w: number, rise: number, run: number, sides: number[] = [-1, 1], mat = 'tread_plate') {
  b.stairs(x, y, z, dir, w, rise, run, { mat, side: 'painted_metal_grey', surface: mat === 'tread_plate' ? 'metal' : undefined, solid: false });
  flush(b, x, y, z, dir, w, rise, run);
  const a = rad(dir), dx = -Math.sin(a), dz = -Math.cos(a), px = Math.cos(a), pz = -Math.sin(a);
  for (const s of sides) railing(b.detail, [[x + px * s * w / 2, y, z + pz * s * w / 2], [x + px * s * w / 2 + dx * run, y + rise, z + pz * s * w / 2 + dz * run]], { kick: false, m: 'painted_metal_yellow' });
}
/** Left alone the ramp of b.stairs leaves a lip at the top that guards will not cross. Call right after b.stairs. */
export function flush(b: LevelBuilder, x: number, y: number, z: number, dir: number, w: number, rise: number, run: number) {
  /* a solid stair puts a level block after its ramp: the ramp is the one that slopes */ const l = b.clips.length, c = Math.abs(b.clips[l - 1].m.elements[9]) > 1e-3 ? b.clips[l - 1] : b.clips[l - 2], d = 0.29, e = c.m.elements; c.half[2] -= d / 2; e[12] += e[8] * d / 2; e[13] += e[9] * d / 2; e[14] += e[10] * d / 2;
  const g = rad(dir), k = run - 0.07; b.clipBox([w, 0.1, 0.26], [x - Math.sin(g) * k, y + rise - 0.036, z - Math.cos(g) * k], dir, { surface: c.surface });
}
/** Handrail up a flight, with something for hands and hips to lean on: `p` and `q` are the foot and the head of the open side. */
export function handrail(b: LevelBuilder, p: V3, q: V3, m: string) {
  railing(b.detail, [p, q], { kick: false, m }); const n = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.5), yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]) * 180 / Math.PI, l = Math.hypot(q[0] - p[0], q[2] - p[2]) / n;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.clipBox([l, 1.0, 0.05], [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 0.5, p[2] + (q[2] - p[2]) * t], yaw, { surface: 'metal', sight: false, bullet: false }); }
}
/** Cheek wall of an outdoor flight that climbs towards -x: stone from the ground to 0.9 m above the treads, with a coping. `z`: its middle. */
export function cheek(b: LevelBuilder, x0: number, y0: number, x1: number, y1: number, z: number, th: number, wall: string, cope: string) {
  const d = b.detail, h = 0.9, a = z - th / 2, c = z + th / 2;
  d.quad(wall, [x1, y0, c], [x0, y0, c], [x0, y0 + h, c], [x1, y1 + h, c], { tess: 1.4 }); d.quad(wall, [x0, y0, a], [x1, y0, a], [x1, y1 + h, a], [x0, y0 + h, a], { tess: 1.4 });
  d.quad(wall, [x0, y0, c], [x0, y0, a], [x0, y0 + h, a], [x0, y0 + h, c]); d.quad(wall, [x1, y0, a], [x1, y0, c], [x1, y1 + h, c], [x1, y1 + h, a], { tess: 1.4 });
  const L = Math.hypot(x1 - x0, y1 - y0); d.box(cope, [L + 0.1, 0.09, th + 0.1], [(x0 + x1) / 2, (y0 + y1) / 2 + h + 0.03, z], { rot: [0, 0, Math.atan2(y1 - y0, x1 - x0) + Math.PI], tess: 1.4 });
  const n = 20; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, top = y0 + (y1 - y0) * t + h; b.clipBox([Math.abs(x1 - x0) / n, top - y0, th], [x0 + (x1 - x0) * t, (top + y0) / 2, z], 0, { surface: 'stone' }); }
}
/** Concrete flight in the stairwell. */
export function flight(b: LevelBuilder, x: number, y: number, z: number, dir: number, w: number, rise: number, run: number) {
  b.stairs(x, y, z, dir, w, rise, run, { mat: 'concrete_stained_b', side: 'concrete_wall_b', solid: false }); flush(b, x, y, z, dir, w, rise, run);
}
/** Bolted ladder; the climb is scripted. `yaw`: the way its rungs face. */
export function ladder(b: LevelBuilder, x: number, y0: number, z: number, y1: number, yaw: number) {
  b.detail.at([x, y0, z], [0, rad(yaw), 0], () => { const d = b.detail, h = y1 - y0 + 0.9; for (const s of [-1, 1]) d.box('ladder_metal', [0.05, h, 0.03], [s * 0.21, h / 2, 0]); for (let y = 0.28; y < h; y += 0.3) rod(d, 'ladder_metal', [-0.2, y, 0], [0.2, y, 0], 0.013, { seg: 5 }); });
}

// ---- the works -------------------------------------------------------------------------------------------------------------
const G = 'painted_metal_green', GR = 'painted_metal_grey', RU = 'rust_metal';
/** Upright turbine set, 4.4 across, 5.4 high. */
reg('dam_turbine', (b) => {
  cy(b, RU, 2.2, 2.2, 1.0, 0, 0, 0, { seg: 20 }); cy(b, G, 1.75, 1.75, 1.7, 0, 1, 0, { seg: 20 }); cy(b, GR, 2.15, 2.15, 0.1, 0, 2.7, 0, { seg: 20 }); cy(b, G, 1.5, 1.5, 1.5, 0, 2.8, 0, { seg: 20 }); cy(b, G, 1.5, 0.7, 0.35, 0, 4.3, 0, { seg: 20 }); cy(b, GR, 0.5, 0.5, 0.75, 0, 4.65, 0, { seg: 14 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.box(G, [0.1, 1.5, 0.16], [Math.sin(a) * 1.53, 3.55, Math.cos(a) * 1.53], { rot: [0, a, 0] }); drumZ(b, GR, 0.05, 0.08, Math.sin(a) * 2.02, 1.03, Math.cos(a) * 2.02, { seg: 6 }); }
  const ring: V3[] = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; ring.push([Math.sin(a) * 2.1, 2.8, Math.cos(a) * 2.1]); } railing(b, ring, { solid: false, kick: false, step: 1, m: 'painted_metal_yellow' });
  for (const s of [0, 45]) b.collide([4.1, 2.8, 1.75], [0, 1.4, 0], { rot: [0, rad(s), 0], surface: 'metal' }); for (const s of [90, 135]) b.collide([4.1, 2.8, 1.75], [0, 1.4, 0], { rot: [0, rad(s), 0], surface: 'metal' }); b.collide([2.6, 2.2, 2.6], [0, 3.9, 0], { surface: 'metal' });
});
reg('dam_rotor', (b) => {
  for (const x of [-1.1, 1.1]) { bx(b, 'castle_beam', 0.3, 0.62, 1.7, x, 0, 0); } b.at([0, 1.55, 0], [0, 0, 0], () => { drumX(b, RU, 0.28, 3.2, 0, 0, 0, { seg: 12 }); drumX(b, 'painted_metal_red', 1.2, 0.9, 0, 0, 0, { seg: 20 }); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.box(RU, [0.98, 0.3, 0.12], [0, Math.cos(a) * 1.14, Math.sin(a) * 1.14], { rot: [a, 0, 0] }); } });
  col(b, 3.2, 1.2, 0.7, 0, 0.9, 0, { surface: 'metal' }); col(b, 1, 2.3, 2.1, 0, 0.4, 0, { surface: 'metal' }); for (const x of [-1.1, 1.1]) col(b, 0.3, 0.62, 1.7, x, 0, 0, { surface: 'wood' });
});
reg('dam_wheel', (b) => { bx(b, GR, 0.6, 0.12, 0.6); cy(b, G, 0.2, 0.15, 0.86, 0, 0.12, 0, { seg: 10 }); b.box(G, [0.34, 0.34, 0.3], [0, 1.0, -0.04], { bevel: 0.03 }); drumZ(b, RU, 0.045, 0.24, 0, 1.0, 0.18, { seg: 8 }); b.at([0, 1.24, 0.02], [-0.5, 0, 0], () => { drumZ(b, 'enamel_white', 0.13, 0.03, 0, 0, 0, { seg: 14 }); b.box('hull_black', [0.012, 0.1, 0.006], [0.02, 0.035, 0.02], { rot: [0, 0, -0.5] }); }); cy(b, RU, 0.13, 0.13, 0.5, 0, 0, -0.32, { seg: 8 }); col(b, 0.5, 1.2, 0.5, 0, 0, -0.05, { surface: 'metal' }); });
/** Turns on Z about its origin. */
reg('dam_wheel_rim', (b) => { torus(b, 'painted_metal_red', 0.35, 0.02, [0, 0, 0], { seg: 18, tube: 6, rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; rod(b, 'painted_metal_red', [0, 0, 0], [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0], 0.013, { seg: 5 }); } drumZ(b, 'painted_metal_red', 0.05, 0.05, 0, 0, 0, { seg: 8 }); });
/** One metre of level gauge; `n` is the metre it starts at. Mounted on a wall, back at z 0. */
reg('dam_gauge', (b, o: { n?: number; h?: number } = {}) => { const n = o.n ?? 0, h = o.h ?? 1; b.box('enamel_white', [0.34, h, 0.012], [0, h / 2, 0.006]); pic(b, 'm8_gauge', 0.32, h, 0, 0, 0.0135, { uv: [(n % 4) / 4, 1 - (Math.floor(n / 4) + 1) / 4 * 1, (n % 4 + 1) / 4, 1 - Math.floor(n / 4) / 4 - (1 - h) / 4], tess: 1 }); });
reg('dam_board', (b, o: { on?: boolean } = {}) => { bx(b, 'painted_metal_green_b', 2.6, 2.0, 0.35, 0, 0, 0.17, { bevel: 0.01 }); for (const x of [-0.95, -0.32, 0.32, 0.95]) { drumZ(b, 'enamel_white' + (o.on === false ? '' : '#glow0.35'), 0.26, 0.02, x, 1.45, 0.355, { seg: 20 }); torus(b, 'brass', 0.265, 0.012, [x, 1.45, 0.365], { seg: 20, tube: 5, rot: [Math.PI / 2, 0, 0] }); } pic(b, 'm8_board#glow0.15', 2.4, 0.6, 0, 0.45, 0.347); col(b, 2.6, 2, 0.35, 0, 0, 0.17, { surface: 'metal' }); });
/** Needle of a dial: pivot at the origin, points up, turns on Z. */
reg('dam_needle', (b) => { b.box('hull_black', [0.014, 0.2, 0.006], [0, 0.08, 0]); drumZ(b, 'brass', 0.018, 0.014, 0, 0, 0, { seg: 8 }); });
/** Flap over the outfall, 2.0 x 2.4, hinged at the top: origin at the bottom, back at z 0. */
reg('dam_flap', (b) => { bx(b, 'dam_steel', 2.0, 2.4, 0.1, 0, 0, 0.05); for (const y of [0.4, 1.2, 2.0]) bx(b, 'dam_steel', 2.0, 0.14, 0.1, 0, y, 0.15); for (const x of [-0.7, 0.7]) { bx(b, RU, 0.14, 2.4, 0.08, x, 0, 0.14); drumX(b, 'galvanised_b', 0.07, 0.3, x, 2.42, 0.1, { seg: 8 }); } col(b, 2.0, 2.4, 0.2, 0, 0, 0.1, { surface: 'metal' }); });
reg('dam_gate', (b) => { bx(b, 'dam_steel', 3.4, 3.9, 0.1, 0, 0, -0.1); for (const y of [0.1, 1.1, 2.1, 3.1, 3.7]) bx(b, RU, 3.4, 0.18, 0.24, 0, y, 0.05); for (const x of [-1.6, -0.55, 0.55, 1.6]) bx(b, RU, 0.14, 3.9, 0.18, x, 0, 0.02); col(b, 3.4, 3.9, 0.35, 0, 0, 0, { surface: 'metal' }); });
/** Two levers on a gear box. */
reg('dam_hoist', (b) => { bx(b, 'painted_metal_green_b', 1.0, 0.95, 0.6, 0, 0, 0, { bevel: 0.02 }); drumX(b, RU, 0.24, 0.7, 0, 1.1, -0.08, { seg: 14 }); for (const s of [-1, 1]) bx(b, G, 0.1, 0.5, 0.5, s * 0.42, 0.9, -0.08); col(b, 1.0, 1.35, 0.6, 0, 0, 0, { surface: 'metal' }); });
reg('dam_lever', (b) => { rod(b, 'galvanised', [0, 0, 0], [0, 0.55, 0], 0.016, { seg: 6 }); b.sphere('painted_metal_red', 0.04, [0, 0.57, 0], { seg: 8, rings: 5 }); });
reg('dam_launch', (b) => {
  const L = 2.8, W = 0.95, sec = (z: number): [number, number][] => { const t = (z + L) / (2 * L), k = z > 0.6 ? Math.max(0.03, 1 - ((z - 0.6) / (L - 0.6)) ** 2) : 1 - 0.12 * ((0.6 - z) / 3.4) ** 2, up = 0.72 + 0.28 * t * t; return [[0, -0.02 + 0.12 * Math.max(0, t - 0.75) * 4], [W * 0.55 * k, 0.04], [W * 0.86 * k, 0.3], [W * k, up]]; };
  const N = 10; for (let i = 0; i < N; i++) { const z0 = -L + i / N * 2 * L, z1 = z0 + 2 * L / N, a = sec(z0), c = sec(z1); for (let j = 0; j < 3; j++) for (const s of [1, -1]) { const p = (q: [number, number], z: number): V3 => [s * q[0], q[1], z], q = [p(a[j], z0), p(a[j + 1], z0), p(c[j + 1], z1), p(c[j], z1)]; if (s < 0) q.reverse(); b.quad(j === 2 ? 'painted_metal_green#two' : 'castle_wood_b#two', q[0], q[1], q[2], q[3]); } }
  b.quad('castle_wood_b', [-W * 0.86, 0, -L], [W * 0.86, 0, -L], [W * 0.86, 0.73, -L], [-W * 0.86, 0.73, -L]); bx(b, 'floorboards', 1.5, 0.04, 4.0, 0, 0.3, -0.5);
  // capping rail all round, a foredeck with its beam, stem post with an iron band, a ring and a coil of rope: the ending looks along them
  for (let i = 0; i < N; i++) { const z0 = -L + i / N * 2 * L, z1 = z0 + 2 * L / N, p = sec(z0)[3], q = sec(z1)[3]; for (const s of [1, -1]) rod(b, 'castle_beam', [s * p[0], p[1], z0], [s * q[0], q[1], z1], 0.034, { seg: 6 }); }
  for (const [z0, z1] of [[1.4, 1.96], [1.96, 2.38], [2.38, 2.78]]) { const p = sec(z0)[3], q = sec(z1)[3]; b.quad('floorboards', [-q[0], q[1] - 0.02, z1], [q[0], q[1] - 0.02, z1], [p[0], p[1] - 0.02, z0], [-p[0], p[1] - 0.02, z0]); } bx(b, 'castle_beam', sec(1.4)[3][0] * 2, 0.14, 0.05, 0, sec(1.4)[3][1] - 0.15, 1.4);
  b.box('castle_beam', [0.09, 1.06, 0.11], [0, 0.6, 2.82], { rot: [0.1, 0, 0] }); b.box('rust_metal', [0.1, 0.05, 0.13], [0, 0.98, 2.86], { rot: [0.1, 0, 0] }); b.tube('canvas_olive', Array.from({ length: 34 }, (_, i) => { const a = i / 33 * Math.PI * 5; return [Math.cos(a) * (0.15 - i * 0.0012), 0.955 + i * 0.0014, 1.98 + Math.sin(a) * (0.15 - i * 0.0012)] as V3; }), 0.016, { seg: 5 }); for (const z of [-1.6, 0.9]) bx(b, 'castle_wood_b', 1.7, 0.05, 0.3, 0, 0.5, z); bx(b, G, 0.6, 0.5, 0.8, 0, 0.28, -0.7, { bevel: 0.02 });
  bx(b, 'castle_wood_b', 1.5, 1.0, 0.05, 0, 0.5, 0.45); for (const s of [-1, 1]) rod(b, 'castle_wood_b', [s * 0.72, 0.5, -0.9], [s * 0.72, 2.0, -0.9], 0.025); bx(b, 'canvas_olive', 1.7, 0.03, 1.8, 0, 1.98, -0.25); for (const s of [-1, 1]) rod(b, 'castle_wood_b', [s * 0.72, 1.4, 0.45], [s * 0.72, 2.0, 0.45], 0.025);
  col(b, 1.8, 0.75, 5.2, 0, 0, 0, { surface: 'wood', sight: false });
});
reg('dam_bars', (b, o: { w?: number; h?: number } = {}) => { const w = o.w ?? 1, h = o.h ?? 2.1; for (let x = -w / 2 + 0.06; x < w / 2; x += 0.125) rod(b, RU, [x, 0, 0], [x, h, 0], 0.014, { seg: 5, open: true }); for (const y of [0.25, 1.1, h - 0.15]) b.box(RU, [w, 0.05, 0.02], [0, y, 0]); b.collide([w, h, 0.05], [0, h / 2, 0], { surface: 'metal', sight: false, bullet: false }); });
/** Pipe mouth in a wall, flange 1.3 across, 0.7 out. Origin in the middle of the pipe, on the wall. */
reg('dam_inlet', (b) => { drumZ(b, RU, 0.65, 0.12, 0, 0, 0.06, { seg: 18 }); drumZ(b, G, 0.52, 0.6, 0, 0, 0.36, { seg: 18, capMat: 'hull_black' }); drumZ(b, RU, 0.62, 0.1, 0, 0, 0.65, { seg: 18, capMat: 'hull_black' }); drumZ(b, 'hull_black', 0.45, 0.012, 0, 0, 0.703, { seg: 16 }); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; drumZ(b, 'galvanised', 0.03, 0.05, Math.cos(a) * 0.57, Math.sin(a) * 0.57, 0.71, { seg: 6 }); } });
// ---- church, jungle, villa ----------------------------------------------------------------------------------------------------
reg('dam_altar', (b) => { bx(b, 'castle_stone_c', 2.2, 0.95, 0.9); bx(b, 'castle_stone', 2.4, 0.14, 1.05, 0, 0.95, 0, { bevel: 0.02 }); bx(b, 'mud_b', 2.6, 0.2, 1.3, 0, 0, 0.1); bx(b, 'castle_beam', 0.1, 1.5, 0.1, 0, 1.09, -0.2); bx(b, 'castle_beam', 0.8, 0.1, 0.1, 0, 2.1, -0.2); col(b, 2.4, 1.1, 1.05, 0, 0, 0, { surface: 'stone' }); });
reg('dam_pew', (b) => { bx(b, 'castle_wood_b', 1.8, 0.06, 0.4, 0, 0.42, 0, { tint: 0.6 }); bx(b, 'castle_wood_b', 1.8, 0.4, 0.05, 0, 0.5, -0.2, { tint: 0.6 }); for (const s of [-1, 1]) bx(b, 'castle_wood_b', 0.06, 0.9, 0.44, s * 0.86, 0, 0, { tint: 0.55 }); col(b, 1.8, 0.9, 0.44, 0, 0, 0, { surface: 'wood' }); });
reg('dam_bell', (b) => { b.lathe('brass', [[0.45, 0], [0.4, 0.12], [0.3, 0.4], [0.24, 0.65], [0.1, 0.75], [0, 0.77]], [0, 0, 0], { seg: 16, tint: 0.5 }); bx(b, 'castle_beam', 1.9, 0.18, 0.18, 0, 0.85, 0); });
const frond = (b: Parameters<PropFn>[0], yaw: number, L: number, drop: number, w: number, y: number, r0 = 0) => { b.at([0, y, 0], [0, yaw, 0], () => { const n = 4, P = (i: number): V3 => { const t = i / n; return [0, Math.sin(t * 2.2) * L * 0.2 - t * t * drop, r0 + t * L]; }; for (let i = 0; i < n; i++) { const a = P(i), c = P(i + 1); for (const s of [-1, 1]) b.quad('m8_frond#two', [a[0], a[1], a[2]], [c[0], c[1], c[2]], [c[0] + s * w, c[1] - w * 0.55, c[2]], [a[0] + s * w, a[1] - w * 0.55, a[2]], { uv: [[0, i / n], [0, (i + 1) / n], [1, (i + 1) / n], [1, i / n]], tess: 9 }); } }); };
reg('dam_palm', (b, o: { h?: number; seed?: number } = {}) => { const h = o.h ?? 7, s = (o.seed ?? 1) * 1.7, lean = 0.6 + (Math.sin(s) + 1) * 0.5; const path: V3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6; path.push([Math.sin(s) * lean * t * t, h * t, Math.cos(s) * lean * t * t]); } b.tube('bark_b', path, [0.2, 0.17, 0.15, 0.14, 0.13, 0.12, 0.1], { seg: 7 }); const e = path[6]; b.at([e[0], 0, e[2]], [0, 0, 0], () => { for (let i = 0; i < 11; i++) frond(b, i * 2.399 + s, 2.6 + Math.sin(i * 5 + s) * 0.5, 1.1 + (i % 3) * 0.7, 0.42, h); }); col(b, 0.3, 3, 0.3, 0, 0, 0, { surface: 'wood' }); });
reg('dam_broadleaf', (b, o: { s?: number; seed?: number; solid?: boolean } = {}) => { const k = o.s ?? 1, s = (o.seed ?? 1) * 2.1; for (let i = 0; i < 12; i++) frond(b, i * 2.399 + s, k * (0.75 + (i % 4) * 0.12), k * (0.1 + (i % 3) * 0.4), 0.22 * k, k * (0.35 + (i % 5) * 0.22), 0.05); if (o.solid !== false) col(b, k * 0.9, k * 1.1, k * 0.9, 0, 0, 0, { surface: 'grass', bullet: false }); });
reg('dam_rattan', (b) => { const m = 'castle_wood_c'; bx(b, m, 0.6, 0.05, 0.6, 0, 0.4, 0); bx(b, m, 0.6, 0.56, 0.04, 0, 0.42, -0.28); for (const x of [-0.3, 0.3]) { for (const z of [-0.27, 0.27]) rod(b, m, [x, 0, z], [x, 0.62, z], 0.02); rod(b, m, [x, 0.63, -0.3], [x, 0.63, 0.32], 0.026); } bx(b, 'shirt_white', 0.54, 0.09, 0.52, 0, 0.45, 0, { bevel: 0.03 }); col(b, 0.66, 0.5, 0.62, 0, 0, 0, { surface: 'wood' }); });

/** Hand pump on a plank, 0.5 x 1.1. */
reg('dam_handpump', (b) => { bx(b, 'castle_wood_b', 0.5, 0.05, 0.34); cy(b, G, 0.09, 0.09, 0.62, 0, 0.05, 0, { seg: 10 }); cy(b, RU, 0.12, 0.12, 0.05, 0, 0.66, 0, { seg: 10 }); rod(b, 'galvanised', [0, 0.7, 0], [0, 0.98, 0], 0.014); rod(b, RU, [-0.12, 0.92, 0], [0.42, 1.1, 0], 0.018); rod(b, G, [0, 0.52, 0.06], [0, 0.46, 0.24], 0.035, { seg: 7 }); b.tube('plastic_black', [[0.08, 0.12, 0], [0.3, 0.05, 0.05], [0.5, 0.03, -0.06], [0.8, 0.03, -0.1]], 0.03, { seg: 6 }); col(b, 0.5, 1, 0.34, 0, 0, 0, { surface: 'metal' }); });
/** Board with three pressure gauges, pipes from below. Back at z 0, origin at the bottom. */
reg('dam_dials', (b) => { b.box('castle_wood_b', [0.9, 0.5, 0.03], [0, 0.25, 0.015]); for (const [i, x] of [-0.28, 0, 0.28].entries()) { drumZ(b, 'brass', 0.115, 0.05, x, 0.29, 0.05, { seg: 14 }); drumZ(b, 'enamel_white', 0.1, 0.008, x, 0.29, 0.077, { seg: 14 }); b.box('hull_black', [0.01, 0.08, 0.004], [x + 0.02, 0.31, 0.083], { rot: [0, 0, -0.6 + i * 0.7] }); rod(b, 'brass', [x, 0.18, 0.04], [x, -0.3, 0.04], 0.012, { seg: 5 }); } rod(b, 'brass', [-0.4, -0.3, 0.04], [0.4, -0.3, 0.04], 0.018, { seg: 6 }); });
/** Cast junction box with two sleeves. Back at z 0. */
reg('dam_junction', (b) => { b.box(GR, [0.26, 0.2, 0.12], [0, 0, 0.06], { bevel: 0.015 }); for (const x of [-0.09, 0.09]) for (const y of [-0.07, 0.07]) drumZ(b, 'galvanised', 0.012, 0.01, x, y, 0.124, { seg: 6 }); for (const x of [-0.07, 0.07]) rod(b, 'plastic_black', [x, 0.1, 0.05], [x, 0.42, 0.02], 0.015, { seg: 5 }); });
/** Light behind the windows of the hall, seen from outside only. The mission hides it with the generator. */
reg('dam_glow', (b) => { const m = 'glass_dirty#blend#glow0.55', q = (p: V3[]) => b.quad(m, p[0], p[1], p[2], p[3], { tess: 9 }); for (const x of [-5.6, -2.4, 0.8, 4.0, 7.2]) { q([[x - 0.85, 0, 19.7], [x + 0.85, 0, 19.7], [x + 0.85, 2.3, 19.7], [x - 0.85, 2.3, 19.7]]); q([[x + 0.85, 0, 4.7], [x - 0.85, 0, 4.7], [x - 0.85, 2.3, 4.7], [x + 0.85, 2.3, 4.7]]); } q([[9.7, 0, 17.45], [9.7, 0, 15.75], [9.7, 2.3, 15.75], [9.7, 2.3, 17.45]]); });
