/** Building helpers and machinery of the rig. Pure: also runs in the offline baker. */
import type { LevelBuilder } from '../../world/builder';
import type { MeshBuilder, V3 } from '../../core/mesh';
import materials from '../../core/materials.json';
import { props } from '../../props/index';
import { bx, cy, rod, drumZ, drumX, pic, flat, col, frame, torus, M, type PropFn } from '../../props/kit';
import { RIG } from '../../props/rig';
import { CROWN, D, half } from './plan';

export const rad = (d: number) => d * Math.PI / 180;
const R = (n: string, alt: string) => (n in materials ? n : alt);
/** Surfaces of the rig. */
export const DECK = R('rig_deck', 'tread_plate_b'), DECKB = R('rig_deck_b', 'tread_plate'), G = R('rig_grating', 'grating_floor') + '#two', CHQ = R('rig_chequer', 'tread_plate'), WALL = R('rig_wall', 'painted_metal_grey'), Y = R('rig_yellow', 'painted_metal_yellow'), CLAD = R('rig_cladding', 'corrugated'), MUD = R('rig_mud', 'mud'), LEG = R('rig_leg', 'waterline_concrete'), PAINT = R('rig_steel', 'painted_metal_grey_b'), MODULE = R('rig_module', 'corrugated'), ANTI = 'hull_red', INNER = R('rig_inner', 'painted_metal_grey_b'), LOW = R('rig_inner_low', 'painted_metal_green_b'), FOIL = R('rig_foil', 'galvanised'),
  ORANGE = R('rig_orange', 'painted_metal_red'), DER = R('rig_derrick', 'galvanised'), PIPE = R('rig_pipe', 'gun_steel_worn'), HELI = R('rig_helideck', 'asphalt_wet');
/** Walls of the quarters: melamine panels on steel, a strip over every joint. */
export const PANEL = R('rig_panel_quarter', 'office_wall_lower');
export const RU = R('rig_iron', 'rust_metal'), GY = R('rig_grey', 'painted_metal_grey'), RED = R('rig_red', 'painted_metal_red'), GAL = 'galvanised', DOOR = R('rig_door', 'door_steel'), DUCT = R('rig_duct', 'vent_metal'), CAB = R('rig_cabinet', 'enamel_white'), BLUE = R('rig_blue', M.blue), GREEN = R('rig_green', M.green);
/** Tube rail along points at floor level, level or sloping. Stops people, not eyes. */
export function rail(b: LevelBuilder, pts: V3[], mat = Y, h = 1.05) {
  const d = b.detail;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 1.5));
    for (const k of [h, h * 0.52]) rod(d, mat, [p[0], p[1] + k, p[2]], [q[0], q[1] + k, q[2]], 0.022, { seg: 5 });
    if (Math.abs(dy) < 0.01) d.box(mat, [Math.abs(dx) + 0.01, 0.12, Math.abs(dz) + 0.01], [p[0] + dx / 2, p[1] + 0.07, p[2] + dz / 2], { tess: 1.6 });
    for (let j = 0; j <= n; j++) { const t = j / n, x = p[0] + dx * t, y = p[1] + dy * t, z = p[2] + dz * t; rod(d, mat, [x, y, z], [x, y + h, z], 0.022, { seg: 5, open: true }); }
    b.clipBox([Math.hypot(len, dy), h, 0.06], [p[0] + dx / 2, p[1] + dy / 2 + h / 2, p[2] + dz / 2], 0, { surface: 'metal', sight: false, bullet: false, rot: [0, Math.atan2(-dz, dx), Math.atan2(dy, len)] });
  }
}
/** Bolted ladder with a safety cage on request. The climb is scripted (ways.ts). `yaw`: the way its rungs face. */
export function ladder(b: LevelBuilder, x: number, y0: number, z: number, y1: number, yaw: number, cage = false, over = 1) {
  b.detail.at([x, y0, z], [0, rad(yaw), 0], () => {
    const d = b.detail, h = y1 - y0 + over; for (const s of [-1, 1]) d.box('ladder_metal', [0.05, h, 0.03], [s * 0.22, h / 2, 0], { tess: 1.5 }); for (let y = 0.28; y < h; y += 0.3) rod(d, 'ladder_metal', [-0.21, y, 0], [0.21, y, 0], 0.013, { seg: 4, open: true });
    for (let y = 0.8; y < h; y += 1.9) for (const s of [-1, 1]) d.box(GAL, [0.04, 0.04, 0.14], [s * 0.22, y, -0.07], { tess: 9 });
    if (cage) { const A = [-1.25, -0.62, 0, 0.62, 1.25].map((a) => [Math.sin(a) * 0.42, 0.42 + Math.cos(a) * 0.42] as const); for (let y = 2.4; y < h; y += 1.25) { const l: V3[] = [[-0.22, y, 0], ...A.map(([u, w]) => [u, y, w] as V3), [0.22, y, 0]]; for (let i = 1; i < l.length; i++) rod(d, Y, l[i - 1], l[i], 0.012, { seg: 3, open: true }); } for (const [u, w] of A) rod(d, Y, [u, 2.4, w], [u, h - 0.1, w], 0.011, { seg: 3, open: true }); }
  });
}
/** Rolled I-beam from point to point, web upright. */
export function beam(d: MeshBuilder, m: string, p: V3, q: V3, h = 0.24, w = h * 0.6) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], len = Math.hypot(dx, dy, dz), t = Math.max(0.012, h * 0.07); if (len < 0.01) return;
  d.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [Math.atan2(-dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0]); const o = { tess: 1.6, skip: 'pznz' }; d.box(m, [t, h, len], [0, 0, 0], o); d.box(m, [w, t, len], [0, h / 2, 0], o); d.box(m, [w, t, len], [0, -h / 2, 0], o); d.pop();
}
/** Deck of open steel grating on beams: one stands on it, light and eyes go through. */
export function deck(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, o: { beam?: number; mat?: string } = {}) {
  const d = b.detail, w = x1 - x0, l = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, m = o.mat ?? PAINT, h = o.beam ?? 0.22, yb = y - 0.02 - h / 2;
  d.quad(G, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 1.1 }); b.clipBox([w, 0.1, l], [cx, y - 0.05, cz], 0, { surface: 'metal', sight: false });
  for (const z of [z0 + 0.05, z1 - 0.05]) beam(d, m, [x0, yb, z], [x1, yb, z], h); for (const x of [x0 + 0.05, x1 - 0.05]) beam(d, m, [x, yb, z0], [x, yb, z1], h);
  const nx = Math.floor(w / 2), nz = Math.floor(l / 2); if (w >= l) for (let i = 1; i < nx; i++) beam(d, m, [x0 + w * i / nx, yb, z0], [x0 + w * i / nx, yb, z1], h * 0.8); else for (let i = 1; i < nz; i++) beam(d, m, [x0, yb, z0 + l * i / nz], [x1, yb, z0 + l * i / nz], h * 0.8);
}
/** Square hollow section. */
export function strut(d: MeshBuilder, m: string, p: V3, q: V3, w: number, tess = 2.4) { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], len = Math.hypot(dx, dy, dz); d.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [Math.atan2(-dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0]); d.box(m, [w, w, len], [0, 0, 0], { tess, skip: 'pznz' }); d.pop(); }
/** Pipe through points, with flanges along it. */
export function line(d: MeshBuilder, m: string, pts: V3[], r: number, fl = true) {
  d.tube(m, pts, r, { seg: r > 0.09 ? 10 : 7 }); if (!fl) return;
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = Math.hypot(v[0], v[1], v[2]), n = Math.floor(len / 2.4), at = (t: number): V3 => [p[0] + v[0] * t, p[1] + v[1] * t, p[2] + v[2] * t]; for (let k = 1; k <= n; k++) { const t = (k - 0.5) / n; rod(d, m, at(t - 0.025 / len), at(t + 0.025 / len), r * 1.55, { seg: 10 }); } }
}

const reg = (n: string, f: PropFn) => { props[n] = f; }; Object.assign(props, RIG);
const S = { surface: 'metal' as const }, H2 = Math.PI / 2;
const ball = (b: MeshBuilder, m: string, r: number, x: number, y: number, z: number, seg = 8) => b.sphere(m, r, [x, y, z], { seg, rings: Math.max(4, seg >> 1) });

/** The derrick: four legs, girts and crosses, from the drill floor to the crown. Origin at the well on the drill floor. */
reg('m9_derrick', (b) => {
  const N = 9, h = (CROWN - D) / N, P = (sx: number, sz: number, y: number): V3 => [sx * half(D + y), y, sz * half(D + y)], c: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < N; i++) {
    const y0 = i * h, y1 = y0 + h, m = i % 3 === 2 ? RED : DER; for (const [sx, sz] of c) strut(b, m, P(sx, sz, y0), P(sx, sz, y1), 0.3 - i * 0.016);
    for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4]; strut(b, m, P(p[0], p[1], y1), P(q[0], q[1], y1), 0.15); if (i === 0 && k === 2) { /* the V-door: open to the pipe deck */ const mid: V3 = [0, y1, half(D + y1)]; strut(b, m, mid, P(p[0], p[1], y0), 0.13); strut(b, m, mid, P(q[0], q[1], y0), 0.13); continue; } strut(b, m, P(p[0], p[1], y0), P(q[0], q[1], y1), 0.1); strut(b, m, P(q[0], q[1], y0), P(p[0], p[1], y1), 0.1); }
  }
  const T = CROWN - D; bx(b, GY, 2.8, 0.3, 2.8, 0, T, 0); for (const s of [-1, 1]) { for (const t of [-1, 1]) rod(b, Y, [s * 1.35, T + 0.3, t * 1.35], [s * 1.35, T + 1.35, t * 1.35], 0.022, { seg: 5 }); rod(b, Y, [s * 1.35, T + 1.35, -1.35], [s * 1.35, T + 1.35, 1.35], 0.022, { seg: 5 }); rod(b, Y, [-1.35, T + 1.35, s * 1.35], [1.35, T + 1.35, s * 1.35], 0.022, { seg: 5 }); strut(b, DER, [s * 0.9, T + 0.3, 0], [0, T + 3.2, 0], 0.09); }
  for (const x of [-0.5, -0.17, 0.17, 0.5]) drumX(b, RU, 0.62, 0.12, x, T + 0.75, 0, { seg: 16 });
  for (const [sx, sz] of c) { const q = P(sx, sz, 0); bx(b, RU, 0.7, 0.06, 0.7, q[0], 0, q[2]); col(b, 0.42, 3, 0.42, q[0] * 0.985, 0, q[2] * 0.985, S); }
});
/** Blowout preventer: stacked rams in a frame, on the riser. Origin under it, top at 4.6. */
reg('m9_bop', (b) => {
  cy(b, RU, 0.34, 0.34, 0.5, 0, 0, 0, { seg: 14 });
  for (const [y, m] of [[0.5, RED], [1.65, Y]] as const) { bx(b, m, 0.95, 0.9, 0.95, 0, y, 0, { bevel: 0.06 }); drumX(b, m, 0.3, 2.3, 0, y + 0.45, 0, { seg: 14 }); for (const s of [-1, 1]) { drumX(b, GY, 0.37, 0.12, s * 0.62, y + 0.45, 0, { seg: 14 }); drumX(b, GY, 0.35, 0.09, s * 1.15, y + 0.45, 0, { seg: 14 }); drumX(b, M.steelS, 0.07, 0.16, s * 1.25, y + 0.45, 0, { seg: 8 }); } cy(b, RU, 0.52, 0.52, 0.12, 0, y + 0.92, 0, { seg: 18 }); cy(b, RU, 0.52, 0.52, 0.12, 0, y + 1.05, 0, { seg: 18 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; cy(b, M.steel, 0.028, 0.028, 0.34, Math.cos(a) * 0.45, y + 0.87, Math.sin(a) * 0.45, { seg: 5 }); } }
  b.lathe(RED, [[0.45, 2.85], [0.72, 2.95], [0.76, 3.4], [0.7, 3.75], [0.4, 3.95], [0.34, 4.6]], [0, 0, 0], { seg: 20 });
  for (const s of [-1, 1]) { for (const y of [0.1, 4.05]) { strut(b, Y, [s * 1.2, y, -1], [s * 1.2, y, 1], 0.12); strut(b, Y, [-1.2, y, s], [1.2, y, s], 0.12); } for (const t of [-1, 1]) { strut(b, Y, [s * 1.2, 0, t], [s * 1.2, 4.1, t], 0.13); line(b, 'pipe', [[s * 0.4, 1.0, t * 0.45], [s * 0.8, 1.0, t * 0.8], [s * 0.8, 3.9, t * 0.8]], 0.045, false); } }
  bx(b, GY, 0.7, 0.9, 0.34, 0, 0.75, 0.82, { bevel: 0.015 }); for (let i = 0; i < 6; i++) drumZ(b, M.brass, 0.022, 0.05, -0.25 + (i % 3) * 0.25, 1.0 + Math.floor(i / 3) * 0.5, 1.01, { seg: 8 }); cy(b, RU, 0.3, 0.3, 9, 0, -9, 0, { seg: 12 }); col(b, 2.5, 4.2, 2.1, 0, 0, 0, S);
});
reg('m9_rotary', (b) => { bx(b, RU, 2.4, 0.16, 2.4, 0, 0, 0, { bevel: 0.04 }); cy(b, M.steel, 0.86, 0.84, 0.08, 0, 0.16, 0, { seg: 26 }); cy(b, RU, 0.42, 0.4, 0.05, 0, 0.24, 0, { seg: 18 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.at([Math.cos(a) * 0.17, 0.27, Math.sin(a) * 0.17], [0, -a, 0], () => { bx(b, RU, 0.1, 0.2, 0.2, 0, 0, 0, { bevel: 0.02 }); rod(b, Y, [0.04, 0.18, 0], [0.3, 0.42, 0], 0.014, { seg: 5 }); }); } cy(b, PIPE, 0.064, 0.064, 1.25, 0, 0.2, 0, { seg: 10 }); cy(b, RU, 0.09, 0.09, 0.3, 0, 1.4, 0, { seg: 10 }); col(b, 2.4, 0.2, 2.4, 0, 0, 0, S); col(b, 0.5, 1.6, 0.5, 0, 0, 0, S); });
/** Drawworks: the winch of the derrick, drum along x, brake lever in front. */
reg('m9_drawworks', (b) => {
  bx(b, RU, 4.6, 0.22, 2.2, 0, 0, 0); for (const s of [-1, 1]) { bx(b, Y, 0.16, 1.7, 1.9, s * 1.2, 0.22, 0, { bevel: 0.05 }); drumX(b, RED, 0.82, 0.2, s * 0.98, 1.15, 0, { seg: 22 }); } drumX(b, M.steel, 0.5, 1.8, 0, 1.15, 0, { seg: 20 }); for (let i = 0; i < 17; i++) torus(b, M.steelS, 0.51, 0.026, [-0.84 + i * 0.105, 1.15, 0], { rot: [0, 0, H2], seg: 16, tube: 4 });
  bx(b, GY, 0.95, 1.9, 1.9, 1.8, 0.22, 0, { bevel: 0.05 }); bx(b, GY, 0.95, 1.35, 1.7, -1.8, 0.22, 0, { bevel: 0.05 }); drumX(b, M.blue, 0.42, 0.8, -1.8, 1.95, 0, { seg: 16 }); bx(b, 'warning_stripe', 2.2, 0.16, 0.05, 0, 0.3, 0.98); rod(b, RED, [0.9, 0.3, 1.05], [0.9, 1.5, 1.3], 0.03, { seg: 6 }); ball(b, M.black, 0.05, 0.9, 1.52, 1.3); col(b, 4.6, 2.1, 2.2, 0, 0, 0, S);
});
/** Travelling block, hook and swivel. Origin at the top. */
reg('m9_block', (b) => { bx(b, Y, 1.0, 1.5, 0.62, 0, -1.7, 0, { bevel: 0.12 }); for (const x of [-0.3, 0, 0.3]) drumX(b, RU, 0.62, 0.13, x, -0.9, 0, { seg: 18 }); bx(b, 'warning_stripe', 1.02, 0.22, 0.64, 0, -1.6, 0); cy(b, RU, 0.17, 0.2, 0.5, 0, -2.2, 0, { seg: 10 }); torus(b, RED, 0.3, 0.085, [0, -2.5, 0], { rot: [H2, 0, 0], seg: 16, tube: 8, arc: 5 }); for (const s of [-1, 1]) rod(b, RU, [s * 0.28, -2.65, 0], [s * 0.34, -3.6, 0], 0.045, { seg: 7 }); b.lathe(Y, [[0.12, -4.2], [0.26, -4.0], [0.32, -3.6], [0.24, -3.3], [0.12, -3.2]], [0, 0, 0], { seg: 14 }); });
reg('m9_tongs', (b) => { rod(b, M.steelS, [0, 0, 0], [0, 7, 0], 0.012, { seg: 4 }); bx(b, RED, 0.12, 0.2, 1.1, 0, -0.12, 0.25, { bevel: 0.02 }); torus(b, RU, 0.17, 0.06, [0, -0.02, -0.44], { seg: 12, tube: 6, arc: 5 }); rod(b, RED, [0, -0.02, 0.8], [0, -0.02, 1.15], 0.02, { seg: 6 }); });
reg('m9_agitator', (b) => { bx(b, RU, 1.3, 0.12, 0.5, 0, 0, 0); bx(b, GY, 0.5, 0.42, 0.46, 0, 0.12, 0, { bevel: 0.05 }); drumX(b, M.blue, 0.22, 0.6, 0.52, 0.36, 0, { seg: 14 }); cy(b, GY, 0.12, 0.12, 0.3, 0, 0.54, 0, { seg: 10 }); col(b, 1.3, 0.8, 0.5, 0, 0, 0, S); });
reg('m9_tank', (b) => { for (const s of [-1, 1]) bx(b, RU, 0.1, 0.5, 1.0, s * 0.9, 0, 0); drumX(b, Y, 0.62, 2.5, 0, 1.05, 0, { seg: 22 }); for (const s of [-1, 0, 1]) drumX(b, RU, 0.635, 0.05, s * 0.85, 1.05, 0, { seg: 22 }); rod(b, M.brass, [0.9, 0.7, 0.62], [0.9, 1.5, 0.6], 0.016, { seg: 6 }); cy(b, RU, 0.12, 0.12, 0.2, 0.5, 1.66, 0, { seg: 10 }); col(b, 2.5, 1.65, 1.2, 0, 0, 0, S); });
/** Windsock, 2.4 m, blown out along +X from the swivel at the origin. */
reg('m9_sock', (b) => { const r = (t: number) => 0.3 - t * 0.17, P = (t: number, a: number): V3 => [0.12 + t * 2.3, Math.sin(a) * r(t) * (1 - 0.12 * Math.sin(t * 9)) - t * t * 0.18, Math.cos(a) * r(t)], N = 10, S = 10; for (let i = 0; i < S; i++) for (let k = 0; k < N; k++) { const m = Math.floor(i / 2) % 2 ? WALL : ORANGE, q = [P(i / S, k / N * Math.PI * 2), P((i + 1) / S, k / N * Math.PI * 2), P((i + 1) / S, (k + 1) / N * Math.PI * 2), P(i / S, (k + 1) / N * Math.PI * 2)]; b.quad(m + '#two', q[0], q[1], q[2], q[3], { tess: 9 }); } const ring: V3[] = []; for (let k = 0; k <= 12; k++) ring.push(P(0, k / 12 * Math.PI * 2)); b.tube(GAL, ring, 0.012, { seg: 4 }); for (const k of [0, 1, 2, 3]) b.tube(GAL, [[0, 0, 0], P(0, k * Math.PI / 2)], 0.008, { seg: 4 }); b.cyl(GY, 0.05, 0.05, 0.16, [0, 0, 0], { seg: 8 }); });
/** Pedestal crane. Origin at the deck; the boom points along +X. */
reg('m9_crane', (b, o = {}) => {
  cy(b, Y, 1.0, 0.95, 4.5, 0, 0, 0, { seg: 20 }); cy(b, RU, 1.25, 1.25, 0.3, 0, 4.5, 0, { seg: 22 }); bx(b, Y, 3.0, 1.9, 2.0, -0.9, 4.8, 0.2, { bevel: 0.05 }); bx(b, Y, 1.5, 2.3, 1.3, 0.9, 4.9, -1.5, { bevel: 0.05 }); pic(b, M.carglass, 1.2, 1.2, 0.9, 5.75, -0.84); b.at([1.66, 0, -1.5], [0, H2, 0], () => pic(b, M.carglass, 1.1, 1.3, 0, 5.7, 0));
  const L = o.l ?? 18, up = o.up ?? 0.42; b.at([1.0, 5.2, 0.5], [0, 0, up], () => { const w = (t: number) => 0.55 - 0.32 * t; for (let i = 0; i < 9; i++) { const a = i / 9, c = (i + 1) / 9; for (const s of [-1, 1]) { for (const t of [-1, 1]) strut(b, Y, [a * L, s * w(a), t * w(a)], [c * L, s * w(c), t * w(c)], 0.08); strut(b, Y, [a * L, -w(a), s * w(a)], [c * L, w(c), s * w(c)], 0.045); strut(b, Y, [a * L, s * w(a), -w(a)], [c * L, s * w(c), w(c)], 0.045); } } drumZ(b, RU, 0.3, 0.2, L, 0, 0, { seg: 14 }); });
  strut(b, Y, [-1.6, 6.7, 0.2], [-0.8, 9.6, 0.4], 0.14); strut(b, Y, [0.4, 6.7, 0.4], [-0.8, 9.6, 0.4], 0.14); const tip: V3 = [1 + Math.cos(up) * L, 5.2 + Math.sin(up) * L, 0.5]; rod(b, M.steelS, [-0.8, 9.6, 0.4], tip, 0.02, { seg: 4 }); rod(b, M.steelS, tip, [tip[0], tip[1] - 6.5, tip[2]], 0.02, { seg: 4 }); bx(b, 'warning_stripe', 0.36, 0.5, 0.36, tip[0], tip[1] - 7, tip[2]); torus(b, RU, 0.16, 0.04, [tip[0], tip[1] - 7.2, tip[2]], { rot: [H2, 0, 0], seg: 12, tube: 6, arc: 4.8 }); col(b, 2, 4.8, 2, 0, 0, 0, S);
});
reg('m9_console', (b) => { bx(b, GY, 1.8, 0.9, 0.6, 0, 0, 0, { bevel: 0.02 }); b.at([0, 0.9, 0], [-0.5, 0, 0], () => { bx(b, GY, 1.8, 0.7, 0.12, 0, 0, 0, { bevel: 0.02 }); for (let i = 0; i < 4; i++) { drumZ(b, M.black, 0.15, 0.03, -0.62 + i * 0.41, 0.4, 0.07, { seg: 18 }); drumZ(b, M.enamel, 0.13, 0.012, -0.62 + i * 0.41, 0.4, 0.09, { seg: 18 }); b.at([-0.62 + i * 0.41, 0.4, 0.1], [0, 0, i * 1.3 - 1], () => bx(b, M.red, 0.012, 0.1, 0.004, 0, 0, 0)); } }); for (let i = 0; i < 5; i++) { rod(b, M.steel, [-0.7 + i * 0.35, 0.9, 0.24], [-0.7 + i * 0.35, 1.12, 0.32], 0.012, { seg: 5 }); ball(b, i % 2 ? M.red : M.black, 0.03, -0.7 + i * 0.35, 1.13, 0.325); } col(b, 1.8, 1.2, 0.6, 0, 0, 0, S); });
/** Drill pipe lying on a rack, along x. */
reg('m9_pipes', (b, o = {}) => { const was = b.tess; b.tess = 2;
  const L = o.l ?? 9.2, n = o.n ?? 9, rows = o.rows ?? 4, r = 0.066, w = n * 0.17; for (const x of [-L * 0.36, 0, L * 0.36]) { bx(b, RU, 0.2, 0.26, w + 0.5, x, 0, 0); for (const s of [-1, 1]) bx(b, Y, 0.1, 0.36 + rows * 0.16, 0.1, x, 0, s * (w / 2 + 0.12)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j === rows - 1 ? 3 : 0); i++) { const y = 0.34 + j * 0.155, z = -w / 2 + 0.085 + i * 0.17, dx = ((i * 7 + j * 5) % 5) * 0.05 - 0.1, edge = i === 0 || i === n - 1 || j === rows - 1; if (edge) rod(b, PIPE, [-L / 2 + dx, y, z], [L / 2 + dx, y, z], r, { seg: 7, open: true }); /* those inside the pile show only their ends */ for (const s of [-1, 1]) rod(b, GAL, [s * (L / 2) + dx - s * 0.35, y, z], [s * (L / 2) + dx, y, z], r * 1.24, { seg: edge ? 7 : 5 }); } col(b, L, 0.3 + rows * 0.155, w + 0.3, 0, 0, 0, S); b.tess = was;
});
/** Stands of three pipes each, set back in the derrick. */
reg('m9_stands', (b, o = {}) => { const nx = o.nx ?? 6, nz = o.nz ?? 5, dx = o.dx ?? 0, dz = o.dz ?? 0, hgt = 27.6, n = 6, was = b.tess; b.tess = 3.2; bx(b, 'floorboards', nx * 0.21 + 0.3, 0.1, nz * 0.21 + 0.3, 0, 0, 0); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if ((i * 5 + j * 3) % 11 === 0) continue; const x = (i - (nx - 1) / 2) * 0.21, z = (j - (nz - 1) / 2) * 0.21; rod(b, PIPE, [x, 0.1, z], [x + dx, hgt, z + dz], 0.064, { seg: 6, open: true }); for (const t of [0.02, 0.34, 0.67]) rod(b, GAL, [x + dx * t, 0.1 + hgt * t, z + dz * t], [x + dx * t, 0.5 + hgt * t, z + dz * t], 0.085, { seg: 6 }); } for (let i = 0; i < n; i++) col(b, nx * 0.21, hgt / n, nz * 0.21, dx * (i + 0.5) / n, hgt * i / n, dz * (i + 0.5) / n, S);  b.tess = was; });
/** Flame safety lamp, hanging from a hook; the flame is live (signs.ts). */
reg('m9_flamelamp', (b) => { cy(b, M.brass, 0.045, 0.045, 0.055, 0, 0, 0, { seg: 12 }); cy(b, M.perspex, 0.036, 0.036, 0.07, 0, 0.055, 0, { seg: 12 }); for (let i = 0; i < 4; i++) { const a = i * 1.571; rod(b, M.brass, [Math.cos(a) * 0.041, 0.05, Math.sin(a) * 0.041], [Math.cos(a) * 0.041, 0.13, Math.sin(a) * 0.041], 0.004, { seg: 4 }); } cy(b, M.steel, 0.037, 0.034, 0.09, 0, 0.125, 0, { seg: 12 }); cy(b, M.brass, 0.045, 0.02, 0.025, 0, 0.215, 0, { seg: 12 }); torus(b, M.steel, 0.026, 0.004, [0, 0.262, 0], { rot: [H2, 0, 0], seg: 10, tube: 4 }); });
/** The same with its iron arm, out of a wall 16 cm behind it. */
reg('m9_flamelamp_arm', (b, o) => { props.m9_flamelamp(b, o); const h = 0.283, m = 'rig_iron'; bx(b, m, 0.05, 0.18, 0.012, 0, h - 0.13, -0.154); rod(b, m, [0, h, 0.025], [0, h, -0.155], 0.007, { seg: 5 }); rod(b, m, [0, h, -0.06], [0, h - 0.1, -0.155], 0.005, { seg: 5 }); });
/** The plate beside a flame lamp: whose it is, and what a blue flame says. Back at z 0. */
reg('m9_lampplate', (b) => { bx(b, M.brass, 0.22, 0.11, 0.004, 0, 0, 0.002); pic(b, 'm9_lampplate', 0.22, 0.11, 0, 0, 0.0046, { tess: 9 }); });
/** Weather cloth laced under the slanting foot of a wind wall: the upper edge runs from y 0, z 0 to y o.rise, z -o.run; o.drop deep. Hangs in bights between the lashings. */
reg('m9_weathercloth', (b, o: { rise?: number; run?: number; drop?: number } = {}) => { const rise = o.rise ?? 2.52, run = o.run ?? 3.5, drop = o.drop ?? 0.9, n = 14, k = 4, sag = (t: number) => 0.045 * Math.sin((t * 7 % 1) * Math.PI), at = (t: number, u: number): V3 => [0.035 * Math.sin(t * 21 + u * 2) * u, t * rise - 0.05 - u * (drop - 0.05) + sag(t) * (u - 0.5) * 2, -t * run];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = at(i / n, j / k), q = at((i + 1) / n, j / k), r = at((i + 1) / n, (j + 1) / k), w = at(i / n, (j + 1) / k), e = 0.006, sh = (v: V3, d: number): V3 => [v[0] + d, v[1], v[2]]; b.quad('tarpaulin', sh(w, e), sh(r, e), sh(q, e), sh(p, e), { tess: 2, tint: 0.5 }); b.quad('tarpaulin', sh(p, -e), sh(q, -e), sh(r, -e), sh(w, -e), { tess: 2, tint: 0.5 }); }
  for (let i = 0; i <= 7; i++) { const t = i / 7; for (const u of [0, 1]) { const p = at(t, u), y = u ? p[1] - 0.10 : p[1] + 0.12; rod(b, M.rope ?? 'canvas_olive', [p[0] - 0.012, p[1], p[2]], [0.02, y, p[2] + 0.03], 0.005, { seg: 4 }); rod(b, M.rope ?? 'canvas_olive', [p[0] + 0.012, p[1], p[2]], [0.02, y, p[2] - 0.03], 0.005, { seg: 4 }); } }
  rod(b, 'rig_yellow', [0.02, -drop - 0.06, 0], [0.02, rise - drop - 0.06, -run], 0.018, { seg: 6 }); });
/** Coved edge of the linoleum, o.l long, back at z 0. */
reg('m9_cove', (b, o: { l?: number } = {}) => { const l = o.l ?? 1; bx(b, 'linoleum', l, 0.1, 0.005, 0, 0, 0.0025); b.box('linoleum', [l, 0.046, 0.004], [0, 0.015, 0.0185], { rot: [-0.785, 0, 0] }); bx(b, 'galvanised', l, 0.008, 0.008, 0, 0.1, 0.004); });
/** Gas detector head on a wall, back at z 0. */
reg('m9_detector', (b) => { bx(b, Y, 0.14, 0.16, 0.07, 0, 0.03, 0.035, { bevel: 0.012 }); cy(b, M.steel, 0.032, 0.028, 0.07, 0, -0.04, 0.045, { seg: 10 }); rod(b, M.steel, [0, 0.19, 0.03], [0, 0.55, 0.012], 0.01, { seg: 5 }); });
/** Charge: a grey box with a clock and its leads, strapped on. Faces +Z. */
reg('m9_charge', (b, o = {}) => { const live = o.live !== false; for (const x of [-0.085, 0, 0.085]) bx(b, 'cardboard', 0.075, 0.26, 0.07, x, -0.13, 0.04, { bevel: 0.006 }); for (const y of [-0.08, 0.06]) bx(b, M.tape, 0.27, 0.035, 0.078, 0, y, 0.04); bx(b, GY, 0.13, 0.1, 0.04, 0, -0.02, 0.09, { bevel: 0.006 }); pic(b, 'clock_face', 0.07, 0.07, -0.02, -0.005, 0.1115); if (live) { rod(b, M.red, [0.04, 0.05, 0.1], [0.085, 0.14, 0.06], 0.005, { seg: 5 }); rod(b, M.yellow, [0.05, 0.02, 0.105], [0.1, -0.1, 0.075], 0.005, { seg: 5 }); bx(b, M.red + '#glow0.9', 0.012, 0.012, 0.006, 0.045, 0.05, 0.111); } else rod(b, M.red, [0.04, 0.05, 0.1], [0.05, -0.2, 0.12], 0.005, { seg: 5 }); });
/** Exploder: the plunger box, with its two leads until they are pulled. */
reg('m9_exploder', (b, o = {}) => { bx(b, 'desk_wood_b', 0.24, 0.2, 0.18, 0, 0, 0, { bevel: 0.008 }); bx(b, M.brass, 0.18, 0.01, 0.12, 0, 0.2, 0); rod(b, M.steelS, [0, 0.2, 0], [0, 0.42, 0], 0.012, { seg: 6 }); rod(b, M.black, [-0.1, 0.42, 0], [0.1, 0.42, 0], 0.018, { seg: 7 }); for (const s of [-1, 1]) cy(b, M.brass, 0.014, 0.014, 0.04, s * 0.06, 0.2, 0.06, { seg: 7 }); if (o.leads !== false) for (const s of [-1, 1]) b.tube(s > 0 ? M.red : M.black, [[s * 0.06, 0.235, 0.06], [s * 0.1, 0.24, 0.14], [s * 0.12, 0.06, 0.2], [s * 0.14, 0.012, 0.32], [s * 0.5, 0.012, 0.3]], 0.006, { seg: 5 }); });
/** Hand wheel facing +Z. */
reg('m9_wheel', (b, o = {}) => { const r = o.r ?? 0.2, m = o.m ?? RED; torus(b, m, r, 0.018, [0, 0, 0], { rot: [H2, 0, 0], seg: 20, tube: 6 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; rod(b, m, [0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.011, { seg: 5 }); } drumZ(b, M.steelS, 0.03, 0.05, 0, 0, 0, { seg: 8 }); });
/** Lever turning about its foot, facing +Z. */
reg('m9_lever', (b, o = {}) => { bx(b, o.m ?? RED, 0.05, 0.03, 0.05, 0, -0.015, 0.02); rod(b, M.steelS, [0, 0, 0.03], [0, 0.3, 0.05], 0.014, { seg: 6 }); ball(b, o.m ?? RED, 0.032, 0, 0.31, 0.05); });
/** Plate a control lever turns on: it stands off the wall, with the arc the lever runs along and a stop and a word at either end. Pivot at the origin, wall behind. */
reg('m9_quadrant', (b) => { bx(b, GY, 0.36, 0.32, 0.008, 0, -0.055, 0.008, { bevel: 0.002 }); for (let i = -4; i <= 4; i++) { const a = i * 0.14, r = 0.232; b.box('hull_black', [0.034, 0.008, 0.002], [Math.sin(a) * r, Math.cos(a) * r, 0.0125], { rot: [0, 0, -a], tess: 9 }); } for (const s of [-1, 1]) { b.box(Y, [0.012, 0.034, 0.016], [s * 0.152, 0.19, 0.02], { rot: [0, 0, -s * 0.68], tess: 9 }); bx(b, M.cream, 0.1, 0.026, 0.002, s * 0.118, -0.035, 0.013); } });
/** Angle valve of the degasser line: comes up through the deck, turns into the wall, spindle and wheel towards the room. Wall at z 0, deck at y 0, middle of the wheel at 1.15 and 0.34 from the wall (m9_wheel is a piece of its own, because it turns). */
reg('m9_gate', (b) => { const z = 0.17; cy(b, PIPE, 0.057, 0.057, 1.0, 0, 0, z, { seg: 12 }); for (const [y, r] of [[0, 0.12], [0.985, 0.11], [1.012, 0.11]] as const) cy(b, y > 1 ? GREEN : PIPE, r, r, 0.022, 0, y, z, { seg: 14 }); cy(b, GREEN, 0.075, 0.095, 0.2, 0, 1.034, z, { seg: 12 }); drumZ(b, GREEN, 0.057, 0.12, 0, 1.15, 0.08, { seg: 12 }); drumZ(b, PIPE, 0.11, 0.022, 0, 1.15, 0.013, { seg: 14 }); drumZ(b, GREEN, 0.085, 0.022, 0, 1.15, 0.262, { seg: 12 }); rod(b, M.steelS, [0, 1.15, 0.26], [0, 1.15, 0.365], 0.014, { seg: 6 }); });
/** Pedestal that works a valve out of reach: post with a bearing box, spindle to the wheel in front, jointed shaft down to the valve on the flare line beside the walkway. Foot of the post at the origin, the wheel's middle at y 1.05, z 0.22. */
reg('m9_pedestal', (b) => { col(b, 0.2, 1.15, 0.2, 0, 0, 0, { surface: 'metal' }); bx(b, GY, 0.24, 0.014, 0.24, 0, 0, 0); bx(b, Y, 0.09, 0.94, 0.09, 0, 0.012, 0); bx(b, GY, 0.17, 0.2, 0.15, 0, 0.95, 0, { bevel: 0.01 }); rod(b, M.steelS, [0, 1.05, 0.07], [0, 1.05, 0.245], 0.015, { seg: 6 }); rod(b, M.steelS, [-0.08, 1.05, 0], [-0.17, 1.02, 0], 0.017, { seg: 6 }); rod(b, M.steelS, [-0.17, 1.02, 0], [-0.44, 0.86, 0], 0.017, { seg: 6 }); for (const [x, y] of [[-0.17, 1.02], [-0.44, 0.86]] as const) ball(b, GY, 0.032, x, y, 0); drumX(b, RED, 0.05, 0.09, -0.485, 0.826, 0, { seg: 10 }); drumZ(b, RED, 0.135, 0.2, -0.66, 0.826, 0, { seg: 14 }); for (const s of [-1, 1]) drumZ(b, RED, 0.18, 0.026, -0.66, 0.826, s * 0.14, { seg: 16 }); });
/** Escape line: trolley on the rope with a bar to hang from. The bar is at the origin, the rope 0.3 above it and along Z. */
reg('m9_trolley', (b) => { for (const s of [-1, 1]) { drumX(b, M.steel, 0.045, 0.022, 0, 0.345, s * 0.075, { seg: 12 }); bx(b, Y, 0.007, 0.13, 0.25, s * 0.019, 0.255, 0); } rod(b, M.steelS, [0, 0.27, 0], [0, 0.0, 0], 0.013, { seg: 6 }); rod(b, Y, [-0.2, 0, 0], [0.2, 0, 0], 0.016, { seg: 7 }); for (const s of [-1, 1]) rod(b, M.black, [s * 0.07, 0, 0], [s * 0.2, 0, 0], 0.021, { seg: 7 }); });
/** Piece of the rope of the escape line, along the given points. */
reg('m9_rope', (b, o: { pts?: V3[] } = {}) => { const p = o.pts ?? [[0, 0, 0], [0, 0, 1]]; for (let i = 1; i < p.length; i++) rod(b, GAL, p[i - 1], p[i], 0.008, { seg: 5, open: true }); });
/** Arm on the derrick leg that keeps the rope clear of the steel. From the leg at the origin to the eye at `to`. */
reg('m9_linearm', (b, o: { to?: V3 } = {}) => { const t = o.to ?? [0.7, 0, 0.9]; rod(b, Y, [0, 0, 0], t, 0.03, { seg: 7 }); rod(b, Y, [0, -0.55, 0], [t[0] * 0.75, t[1] * 0.75 - 0.02, t[2] * 0.75], 0.02, { seg: 6 }); for (const y of [0, -0.55]) b.box(GY, [0.2, 0.14, 0.2], [0, y, 0], { rot: [0, Math.PI / 4, 0], tess: 9 }); ball(b, M.steel, 0.04, ...t); });
/** Post at the lower end, with a pad that stops the trolley. Foot at the origin, the eye at y 2.4, the rope comes from +Z. */
reg('m9_linepost', (b) => { bx(b, GY, 0.36, 0.02, 0.36); for (let i = 0; i < 8; i++) cy(b, i % 2 ? Y : 'hull_black', 0.045, 0.045, 0.31, 0, 0.02 + i * 0.31, 0, { seg: 9 }); for (const s of [-1, 1]) rod(b, GY, [s * 0.16, 0.02, -0.12], [0, 0.55, 0], 0.016, { seg: 6 }); drumZ(b, M.black, 0.11, 0.16, 0, 2.4, 0.13, { seg: 12 }); drumZ(b, M.steel, 0.03, 0.12, 0, 2.4, -0.04, { seg: 8 }); });
/** Rubber boat with an outboard, bow towards -Z. */
reg('m9_dinghy', (b) => { const m = 'plastic_black#spec0.3'; for (const s of [-1, 1]) b.tube(m, [[s * 0.75, 0.3, 1.9], [s * 0.78, 0.3, 0], [s * 0.66, 0.36, -1.2], [s * 0.3, 0.5, -1.9], [0, 0.54, -2.05]], [0.2, 0.23, 0.23, 0.2, 0.17], { seg: 10 }); bx(b, 'floorboards', 1.2, 0.04, 3.1, 0, 0.14, 0.2); bx(b, 'desk_wood_b', 1.3, 0.42, 0.06, 0, 0.14, 1.65); bx(b, 'desk_wood_b', 1.2, 0.05, 0.28, 0, 0.42, 0.6); bx(b, M.black, 0.3, 0.46, 0.42, 0, 0.6, 1.9, { bevel: 0.05 }); bx(b, GY, 0.12, 0.9, 0.16, 0, -0.35, 1.92); });
export { bx, cy, rod, drumZ, drumX, pic, flat, col, frame, torus, ball, M };
/** Painted board with a plan of the rig; its lamps are live (signs.ts). 1.6 x 0.96, back at z 0. */
reg('m9_board', (b) => { bx(b, GY, 1.6, 0.96, 0.035, 0, -0.48, 0.018, { bevel: 0.006 }); if ('m9_board' in materials) pic(b, 'm9_board', 1.52, 0.88, 0, -0.44, 0.038); else { bx(b, M.cream, 1.52, 0.88, 0.004, 0, -0.44, 0.037); } });
/** Plates of the rig, drawn by tools/textures/rig.py in this order, four across and eight down. */
export const PLATES = ['CONTROL', 'RADIO', 'MESS', 'CINEMA', 'FAN', 'PUMPS', 'PITS', 'SHAKERS', 'GEN', 'MOON', 'DRILL', 'HELI', 'BOAT', 'MUSTER', 'DRYING', 'STORE', 'NOSMOKE', 'GAS', 'ROTATING', 'HARDHAT', 'EXTRACT', 'INTAKE', 'DAMPER', 'DEGASSER', 'FLARE', 'BLUE', 'FILM', 'N1', 'N2', 'N3', 'N4', 'LADDER'] as const;
/** Plate on a wall, 2:1, middle of the lower edge at the origin, facing +Z. */
reg('m9_plate', (b, o: { k?: (typeof PLATES)[number]; w?: number } = {}) => { const w = o.w ?? 0.4, i = PLATES.indexOf(o.k ?? 'GAS'), u = (i % 4) / 4, v = 1 - Math.floor(i / 4) / 8; bx(b, GY, w, w / 2, 0.006, 0, 0, 0.003); if ('m9_signs' in materials) pic(b, 'm9_signs', w, w / 2, 0, 0, 0.0075, { uv: [u + 0.002, v - 0.125 + 0.002, u + 0.248, v - 0.002], tess: 9 }); });
/** Electric heater on a wall with a glowing bar. */
reg('m9_heater', (b) => { bx(b, GY, 0.7, 0.34, 0.1, 0, 0.9, 0.05, { bevel: 0.01 }); for (const y of [0.99, 1.07, 1.15]) b.box('glow_red', [0.6, 0.016, 0.01], [0, y, 0.105]); });

/** The wall of the control room: lit windows of the alarms over a drawn plan of the well, gauges, recorders with paper, a shelf to lean on. 4.4 wide, back at z 0. */
reg('m9_mimic', (b) => {
  const W = 4.4, face = 0.34, F = (u: number, y: number, f: () => void) => b.at([u, y, face], [0, 0, 0], f); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  bx(b, GY, W, 0.72, 0.5, 0, 0, 0.25, { bevel: 0.01 }); bx(b, M.black, W - 0.06, 0.08, 0.46, 0, 0, 0.24); for (let i = 0; i < 5; i++) { bx(b, CAB, W / 5 - 0.03, 0.54, 0.012, -W / 2 + W / 10 + i * W / 5, 0.12, 0.505, { bevel: 0.004 }); bx(b, M.steel, 0.12, 0.016, 0.02, -W / 2 + W / 10 + i * W / 5, 0.58, 0.518); }
  bx(b, 'desk_metal', W + 0.02, 0.03, 0.56, 0, 0.72, 0.28, { bevel: 0.006 }); bx(b, CAB, W, 1.62, face - 0.02, 0, 0.75, face / 2, { bevel: 0.012 }); bx(b, GY, W + 0.06, 0.05, face + 0.05, 0, 2.37, face / 2); for (const u of [-W / 2, -W / 4, 0, W / 4, W / 2]) bx(b, M.black, 0.012, 1.6, 0.006, u * 0.998, 0.76, face - 0.02);
  // alarm windows
  for (const c of [-1.65, -0.55, 0.55, 1.65]) F(c, 2.02, () => { bx(b, M.black, 0.94, 0.26, 0.014, 0, 0, 0.002); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const q = r(), lit = q < 0.16; pic(b, lit ? 'glow_red' : q < 0.34 ? 'plastic_cream#glow0.55' : 'office_wall_c', 0.135, 0.095, -0.385 + i * 0.154, 0.026 + j * 0.118, 0.018); bx(b, M.black, 0.09, 0.008, 0.002, -0.385 + i * 0.154, 0.06 + j * 0.118, 0.019); } });
  // the well as a drawing: pits, pumps, standpipe, riser, in lines of steel, with lamps where the valves are
  const L = (m: string, pts: [number, number][]) => { for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], h = Math.abs(a[1] - c[1]) < 0.001; bx(b, m, h ? Math.abs(a[0] - c[0]) + 0.026 : 0.026, h ? 0.026 : Math.abs(a[1] - c[1]) + 0.026, 0.01, (a[0] + c[0]) / 2, Math.min(a[1], c[1]) - 0.013, face - 0.008); } };
  L(Y, [[-1.0, 1.02], [-0.55, 1.02], [-0.55, 1.42], [0.05, 1.42], [0.05, 1.82], [0.5, 1.82], [0.5, 1.02], [0.95, 1.02]]); L(RED, [[-1.0, 1.72], [-0.75, 1.72], [-0.75, 1.24], [0.3, 1.24], [0.3, 0.98]]); L(R('rig_blue', M.blue), [[-0.95, 1.55], [-0.3, 1.55], [-0.3, 1.12], [0.75, 1.12], [0.75, 1.66], [1.0, 1.66]]);
  // tanks, the hole with its derrick, pumps and valves as symbols
  const Z = face + 0.002, ink = 'hull_black', ln = (m: string, a: [number, number], c: [number, number], w = 0.01) => rod(b, m, [a[0], a[1], Z], [c[0], c[1], Z], w / 2, { seg: 4 }); for (const [x, y, w, h, m] of [[-0.98, 0.94, 0.24, 0.17, Y], [0.98, 0.94, 0.22, 0.17, Y], [-1.0, 1.66, 0.2, 0.13, RED], [1.02, 1.6, 0.16, 0.13, BLUE], [-0.06, 1.35, 0.22, 0.14, Y]] as const) { bx(b, ink, w, h, 0.01, x, y, face - 0.008); bx(b, M.cream, w - 0.024, h - 0.024, 0.005, x, y + 0.012, face); bx(b, m, w - 0.024, (h - 0.024) * 0.55, 0.003, x, y + 0.012, face + 0.004); }
  for (const s of [-1, 1]) ln(ink, [0.5 + s * 0.13, 1.5], [0.5 + s * 0.03, 1.88]); for (let k = 0; k < 4; k++) { const y0 = 1.5 + k * 0.095, w0 = 0.13 - k * 0.025, w1 = w0 - 0.025; ln(ink, [0.5 - w0, y0], [0.5 + w0, y0], 0.007); ln(ink, [0.5 - w0, y0], [0.5 + w1, y0 + 0.095], 0.006); ln(ink, [0.5 + w0, y0], [0.5 - w1, y0 + 0.095], 0.006); } bx(b, ink, 0.09, 0.02, 0.008, 0.5, 1.88, face);
  for (const [x, y] of [[-0.75, 1.24], [-0.55, 1.12], [0.3, 1.12]] as const) { drumZ(b, ink, 0.05, 0.01, x, y, face, { seg: 16 }); drumZ(b, M.cream, 0.04, 0.006, x, y, face + 0.006, { seg: 16 }); b.poly(ink, [[x - 0.025, y - 0.025, face + 0.011], [x + 0.034, y, face + 0.011], [x - 0.025, y + 0.025, face + 0.011]]); }
  for (const [x, y, v] of [[-0.25, 1.42, 0], [0.2, 1.82, 0], [-0.05, 1.24, 0], [0.2, 1.12, 0], [-0.55, 1.3, 1], [0.05, 1.6, 1], [-0.3, 1.32, 1], [0.75, 1.4, 1]] as const) b.at([x, y, face + 0.005], [0, 0, v ? Math.PI / 2 : 0], () => { for (const q of [-1, 1]) { const t = [[0, 0, 0], [q * 0.04, 0.026, 0], [q * 0.04, -0.026, 0]] as V3[]; b.poly(ink, q > 0 ? [t[0], t[2], t[1]] : t); } });
  for (const [x, y, g] of [[-0.42, 1.48, 0], [0.12, 1.52, 1], [0.68, 1.3, 1], [0.36, 1.06, 0], [-0.22, 1.26, 2], [0.82, 1.48, 1], [-0.68, 1.5, 0], [-0.88, 1.12, 1], [0.86, 1.14, 1]] as const) drumZ(b, g === 0 ? 'glow_red' : g === 1 ? 'painted_metal_green#glow0.9' : 'glow_sodium', 0.017, 0.014, x, y, face - 0.004, { seg: 8 });
  for (const [x, y] of [[-0.98, 1.14], [0.98, 1.15], [-1.0, 1.82], [-0.06, 1.53], [0.86, 1.78], [-0.55, 0.96]] as const) { bx(b, ink, 0.17, 0.036, 0.004, x, y, face - 0.002); bx(b, M.cream, 0.13, 0.009, 0.002, x, y + 0.014, face + 0.001); }
  // gauges left, recorders right
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = -2.02 + i * 0.27, y = 1.0 + j * 0.31; drumZ(b, M.black, 0.115, 0.03, x, y, face - 0.004, { seg: 16 }); drumZ(b, 'enamel_white#glow0.25', 0.1, 0.008, x, y, face + 0.013, { seg: 16 }); b.at([x, y, face + 0.02], [0, 0, 1.9 - r() * 3.4], () => { bx(b, M.black, 0.008, 0.08, 0.003, 0, -0.012, 0); }); drumZ(b, M.black, 0.013, 0.01, x, y, face + 0.02, { seg: 6 }); }
  for (const [i, x] of [1.32, 1.68, 2.02].entries()) { bx(b, M.black, 0.3, 0.42, 0.05, x, 1.36, face - 0.012, { bevel: 0.006 }); bx(b, M.psheet, 0.21, 0.3, 0.004, x - 0.02, 1.43, face + 0.024); let y = 1.44, u = x - 0.02; for (let k = 0; k < 7; k++) { const v = x - 0.02 + (r() - 0.5) * 0.12; rod(b, i % 2 ? RED : M.blue, [u, y, face + 0.029], [v, y + 0.04, face + 0.029], 0.0025, { seg: 3 }); u = v; y += 0.04; } for (const q of [0, 1]) drumZ(b, q ? 'glow_sodium' : M.steel, 0.012, 0.01, x + 0.115, 1.5 + q * 0.12, face + 0.018, { seg: 6 }); for (let k = 0; k < 4; k++) drumZ(b, k % 2 ? M.black : RED, 0.022, 0.03, x - 0.1 + k * 0.066, 1.12, face, { seg: 8 }); }
  // switches along the shelf, papers and a mug
  for (let i = 0; i < 26; i++) { const x = -1.0 + i * 0.08; rod(b, M.steel, [x, 0.86, face - 0.02], [x, 0.875 + (i % 5 ? 0.012 : -0.012), face + 0.018], 0.005, { seg: 4 }); } bx(b, M.psheet, 0.21, 0.004, 0.297, -1.5, 0.75, 0.44); bx(b, M.black, 0.24, 0.02, 0.3, 1.2, 0.75, 0.44); bx(b, M.psheet, 0.2, 0.004, 0.27, 1.2, 0.771, 0.44);
  col(b, W, 2.4, 0.5, 0, 0, 0.25, S);
});
/** Film poster in a frame, back at z 0. */
reg('m9_poster', (b, o = {}) => { pic(b, o.m ?? 'poster_a', 0.56, 0.8, 0, 0, 0.012); frame(b, M.black, 0.6, 0.84, 0.02, 0.018, 0, 0, 0.012); });
/** Film cans in a pile, one of them open with its reel. */
reg('m9_cans', (b, o = {}) => { const n = o.n ?? 5; for (let i = 0; i < n; i++) { const x = ((i * 7) % 5) * 0.006 - 0.012; cy(b, i % 3 ? M.steel : GY, 0.185, 0.185, 0.034, x, i * 0.037, -x, { seg: 18 }); bx(b, M.cream, 0.16, 0.02, 0.002, x, i * 0.037 + 0.006, 0.186 - x); } });
