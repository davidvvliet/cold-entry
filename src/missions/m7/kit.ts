/** Building helpers and the furniture of a television tower. Pure: also runs in the offline baker. */
import type { LevelBuilder } from '../../world/builder';
import type { MeshBuilder, V3 } from '../../core/mesh';
import { props } from '../../props/index';
import { bx, cy, rod, drumZ, drumX, pic, flat, col, frame, torus, rngOf, M, type PropFn } from '../../props/kit';

const rad = (d: number) => d * Math.PI / 180, H2 = Math.PI / 2;
/** Tube rail along points at floor level, level or sloping. Stops people, not eyes. */
export function handrail(b: LevelBuilder, pts: V3[], mat: string, h = 1.04) {
  const d = b.detail;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 1.25));
    for (const k of [h, h * 0.52]) rod(d, mat, [p[0], p[1] + k, p[2]], [q[0], q[1] + k, q[2]], 0.02, { seg: 5 });
    for (let j = 0; j <= n; j++) { const t = j / n, x = p[0] + dx * t, y = p[1] + dy * t, z = p[2] + dz * t; rod(d, mat, [x, y, z], [x, y + h, z], 0.019, { seg: 5, open: true }); }
    b.clipBox([Math.hypot(L, dy), h, 0.06], [p[0] + dx / 2, p[1] + dy / 2 + h / 2, p[2] + dz / 2], 0, { surface: 'metal', sight: false, bullet: false, rot: [0, Math.atan2(-dz, dx), Math.atan2(dy, L)] });
  }
}
/** Bolted ladder. The climb is scripted (rules.ts). `yaw`: the way its rungs face. */
export function ladder(b: LevelBuilder, x: number, y0: number, z: number, y1: number, yaw: number) {
  b.detail.at([x, y0, z], [0, rad(yaw), 0], () => { const d = b.detail, h = y1 - y0 + 0.9; for (const s of [-1, 1]) d.box('ladder_metal', [0.05, h, 0.03], [s * 0.21, h / 2, 0]); for (let y = 0.28; y < h; y += 0.3) rod(d, 'ladder_metal', [-0.2, y, 0], [0.2, y, 0], 0.013, { seg: 5 }); for (let y = 0.8; y < h; y += 1.9) for (const s of [-1, 1]) d.box('galvanised_b', [0.04, 0.04, 0.12], [s * 0.21, y, -0.06], { tess: 9 }); });
}
const reg = (n: string, f: PropFn) => { props[n] = f; };
const S = (n: string) => props[n];
/** Part of a sheet of signs: [column, row] of an 8 x 16 table, two thirds of the width of the cell are free. */
export const SIGN: Record<string, [number, number, number, number]> = {}; { const l = ['STUDIO 2', 'REZIE', 'ARCHIV', 'VYSILAC', 'APARAT', 'STROJOVNA', 'MASKERNA', 'SALON', 'STRAZ', 'VRATNICE', 'WC', 'RESTAURACE', 'SCHODY', 'VYTAH', 'STOP', 'KOURENI', 'TICHO', 'NAPETI', 'P_T', 'P_S', 'P_R', 'P_P', 'LAVKA', 'REDITEL', 'KAM1', 'KAM2', 'KAM3', 'KAM4', 'KAM5', 'KAM6', 'KABEL', 'KLEC']; l.forEach((n, i) => { const c = i % 4, r = Math.floor(i / 4); SIGN[n] = [c / 4, 1 - (r + 1) / 8, (c + 1) / 4, 1 - r / 8]; }); }
/** Door plate or warning sign on a wall, facing +Z, 2:1. */
reg('m7_sign', (b, o: { k?: string; w?: number } = {}) => { const w = o.w ?? 0.36; bx(b, 'plastic_black', w + 0.012, w / 2 + 0.012, 0.008, 0, -0.006, 0.004); pic(b, 'm7_signs', w, w / 2, 0, 0, 0.0095, { uv: SIGN[o.k ?? 'STOP'], tess: 9 }); });

/** Picture tubes. `at` in the frame of the prop; screens.ts lays the live picture over the glass. */
export const tube = (b: MeshBuilder, w: number, h: number, d: number, m = 'plastic_cream', knobs = true) => {
  const k = knobs ? w * 0.2 : 0; bx(b, m, w, h, 0.05, 0, 0, d / 2 - 0.025, { bevel: 0.008 }); bx(b, m, w * 0.9, h * 0.9, d * 0.6, 0, h * 0.05, d / 2 - 0.05 - d * 0.3); bx(b, 'plastic_black', w * 0.5, h * 0.5, d * 0.34, 0, h * 0.25, -d / 2 + d * 0.17);
  const sw = w - 0.05 - k, sh = h - 0.05; bx(b, 'plastic_black', sw + 0.02, sh + 0.02, 0.006, -k / 2, 0.015, d / 2 + 0.001); if (knobs) for (let i = 0; i < 4; i++) drumZ(b, M.black, w * 0.03, 0.02, w / 2 - k / 2 - 0.01, h * 0.2 + i * h * 0.17, d / 2 + 0.01, { seg: 8 });
};
/** Glass of a tube as above: centre and size in the frame of the prop. */
export const glassOf = (w: number, h: number, d: number, knobs = true) => ({ x: knobs ? -w * 0.1 : 0, y: h / 2, z: d / 2 + 0.006, w: w - 0.05 - (knobs ? w * 0.2 : 0), h: h - 0.05 });
reg('m7_tube', (b, o = {}) => { tube(b, o.w ?? 0.4, o.h ?? 0.33, o.d ?? 0.36, o.m ?? 'plastic_cream', o.knobs !== false); });

/** Two rows of six monitors in a steel frame on the wall, tally lamps between, name strips under each. Origin at the floor, back at z 0. */
export const WALL = { w: 0.52, h: 0.42, d: 0.4, dx: 0.55, y0: 1.28, y1: 1.8 };
reg('m7_monitors', (b) => {
  const f = 'm7_hammer', L = 6 * WALL.dx + 0.1; for (const s of [-1, 1]) for (const z of [0.05, 0.4]) bx(b, f, 0.05, 2.35, 0.05, s * L / 2, 0, z); for (const y of [WALL.y0 - 0.1, WALL.y1 - 0.075, 2.28]) bx(b, f, L, 0.04, 0.42, 0, y, 0.22);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * WALL.dx, y = r ? WALL.y0 : WALL.y1; b.at([x, y, 0.24], [0, 0, 0], () => tube(b, WALL.w, WALL.h, WALL.d, i % 2 ? 'plastic_cream' : 'm7_hammer')); pic(b, 'm7_signs', 0.2, 0.045, x - 0.06, y - 0.052, 0.435, { uv: [SIGN['KAM' + (i + 1)][0], SIGN['KAM' + (i + 1)][1] + 0.03, SIGN['KAM' + (i + 1)][2], SIGN['KAM' + (i + 1)][3] - 0.03], tess: 9 }); }
  // desk under it, with the talk-back panel and a sloping front
  bx(b, 'desk_wood_b', L + 0.1, 0.04, 0.72, 0, 0.72, 0.36, { bevel: 0.008 }); for (const s of [-1, 0, 1]) bx(b, 'desk_wood_b', 0.04, 0.72, 0.66, s * (L / 2 - 0.02), 0, 0.36); b.at([0, 0.76, 0.16], [0.6, 0, 0], () => { for (let i = 0; i < 4; i++) flat(b, 'control_panel#glow0.25', L / 4 - 0.03, 0.3, (i - 1.5) * L / 4, 0.02, 0.04, 0, { uv: [0.02, 0.5, 0.98, 0.98] }); });
  col(b, L + 0.1, 0.78, 0.72, 0, 0, 0.36, { surface: 'wood' }); col(b, L, 1.2, 0.44, 0, 1.16, 0.22, { surface: 'metal' });
});

/** Where the sockets of the patch bay sit, metres from its centre: right, up. */
export const JACK: Record<string, [number, number]> = {};
for (let i = 1; i <= 6; i++) { JACK['C' + i] = [-0.62 + (i - 1) * 0.2, 0.33]; JACK['D' + i] = [-0.62 + (i - 1) * 0.2, -0.31]; }
for (let i = 1; i <= 3; i++) { JACK['I' + i] = [-0.62 + (i - 1) * 0.2, 0.01]; JACK['V' + i] = [0.18 + (i - 1) * 0.2, 0.01]; } JACK.TX = [0.62, -0.31];
/** Patch bay in its rack, 1.6 wide: painted panel with sockets. Origin: centre of the panel on the wall. */
reg('m7_bay', (b) => {
  bx(b, 'm7_hammer', 1.7, 1.26, 0.1, 0, -0.62, 0.03, { bevel: 0.01 }); pic(b, 'm7_bay', 1.58, 1.1, 0, -0.55, 0.0815, { tess: 0.8 });
  for (const [x, y] of Object.values(JACK)) { drumZ(b, M.brass, 0.021, 0.012, x, y, 0.086, { seg: 10 }); drumZ(b, 'hull_black', 0.012, 0.004, x, y, 0.0935, { seg: 8, tint: 0.4 }); }
  for (const s of [-1, 1]) for (const y of [-0.56, 0.56]) drumZ(b, M.steel, 0.014, 0.006, s * 0.81, y, 0.083, { seg: 6 }); bx(b, 'm7_hammer', 1.7, 0.66, 0.34, 0, -1.3, 0.17, { bevel: 0.01 }); for (let i = 0; i < 4; i++) bx(b, 'vent_grate_b', 0.36, 0.4, 0.01, -0.6 + i * 0.4, -1.2, 0.345); // plinth with the blowers
  for (let i = 0; i < 5; i++) b.tube(['plastic_black', M.red, M.yellow, 'plastic_black', M.green][i], [[0.66 + i * 0.03, 0.62, 0.05], [0.67 + i * 0.03, 0.9, 0.04], [0.6 + i * 0.05, 1.3, 0.05], [0.6 + i * 0.05, 1.9, 0.05]], 0.012, { seg: 5 }); col(b, 1.7, 0.66, 0.34, 0, -1.3, 0.17, { surface: 'metal' }); col(b, 1.7, 1.26, 0.1, 0, -0.62, 0.03, { surface: 'metal' });
});
/** A plug with the start of its cord, stuck into a socket or in the hand. */
reg('m7_plug', (b, o = {}) => { const c = o.c ?? 'painted_metal_red'; rod(b, M.brass, [0, 0, -0.01], [0, 0, 0.012], 0.007, { seg: 6 }); drumZ(b, c, 0.013, 0.05, 0, 0, 0.034, { seg: 8 }); });

/** One-inch tape machine: console, tape deck at a slope with two reels, meter bridge with its own monitor. Front +Z, 1.24 wide. */
export const VT = { w: 1.24, d: 0.78, tube: { w: 0.4, h: 0.33, d: 0.34, x: -0.3, y: 1.42, z: -0.12 }, reel: [[-0.3, 1.03, 0.0], [0.3, 1.03, 0.0]] as V3[], play: [0.16, 0.86, 0.33] as V3, rec: [0.36, 0.86, 0.33] as V3 };
reg('m7_vtr', (b) => {
  const g = 'm7_hammer', w = VT.w; bx(b, g, w, 0.1, VT.d - 0.08, 0, 0, -0.02, { tint: 0.5 }); bx(b, g, w, 0.68, VT.d - 0.06, 0, 0.1, -0.03, { bevel: 0.012 }); for (const x of [-0.31, 0.31]) { bx(b, 'painted_metal_blue', 0.58, 0.56, 0.015, x, 0.15, 0.335, { bevel: 0.006 }); bx(b, 'vent_grate_b', 0.4, 0.14, 0.006, x, 0.2, 0.344); drumZ(b, M.black, 0.016, 0.02, x + 0.22, 0.5, 0.35, { seg: 7 }); }
  for (const s of [-1, 1]) { b.quad(g, [s * w / 2, 0.78, 0.36], [s * w / 2, 0.78, -0.4], [s * w / 2, 1.42, -0.4], [s * w / 2, 0.9, 0.36]); b.quad(g, [s * w / 2, 0.78, -0.4], [s * w / 2, 0.78, 0.36], [s * w / 2, 0.9, 0.36], [s * w / 2, 1.42, -0.4]); }
  b.quad(g, [-w / 2, 0.78, 0.36], [w / 2, 0.78, 0.36], [w / 2, 0.84, 0.36], [-w / 2, 0.84, 0.36]); bx(b, g, w, 0.64, 0.02, 0, 0.78, -0.4);
  // the button strip and the deck plate above it
  b.quad('m7_vtr', [-w / 2, 0.84, 0.36], [w / 2, 0.84, 0.36], [w / 2, 0.9, 0.25], [-w / 2, 0.9, 0.25], { uv: [[0, 0], [1, 0], [1, 0.16], [0, 0.16]], tess: 1.3 }); b.quad('m7_vtr', [-w / 2, 0.9, 0.25], [w / 2, 0.9, 0.25], [w / 2, 1.2, -0.24], [-w / 2, 1.2, -0.24], { uv: [[0, 0.16], [1, 0.16], [1, 0.8], [0, 0.8]], tess: 1.3 });
  b.at([0, 0.955, 0.16], [H2 - 0.55, 0, 0], () => { cy(b, M.chrome, 0.07, 0.07, 0.05, 0, 0, 0, { seg: 14 }); for (const x of [-0.17, 0.17, -0.1, 0.1]) cy(b, M.steelS, 0.016, 0.016, 0.045, x, 0, 0.03, { seg: 8 }); });
  // bridge: tube, wave form, meters
  bx(b, g, w, 0.4, 0.3, 0, 1.36, -0.26, { bevel: 0.01 }); b.at([VT.tube.x, VT.tube.y - 0.03, VT.tube.z - 0.05], [0, 0, 0], () => tube(b, VT.tube.w, VT.tube.h, VT.tube.d)); pic(b, 'm7_vtr', 0.56, 0.3, 0.3, 1.41, -0.108, { uv: [0, 0.8, 1, 1], tess: 9 });
  col(b, w, 1.0, VT.d, 0, 0, -0.02, { surface: 'metal' }); col(b, w, 0.8, 0.34, 0, 0.98, -0.25, { surface: 'metal' });
});
/** Reel of tape in the plane of the deck, axis Z before it is tilted. */
reg('m7_reel', (b) => { drumZ(b, M.silver, 0.2, 0.008, 0, 0, -0.012, { seg: 20 }); drumZ(b, 'leather_brown', 0.155, 0.02, 0, 0, 0, { seg: 20, tint: 0.5 }); drumZ(b, M.silver, 0.055, 0.03, 0, 0, 0.003, { seg: 12 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.box('hull_black', [0.07, 0.035, 0.002], [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.0125], { rot: [0, 0, a] }); } });
/** Lit key on a machine. */
reg('m7_lamp', (b, o = {}) => { bx(b, (o.c === 'red' ? 'painted_metal_red' : o.c === 'green' ? 'painted_metal_green' : 'painted_metal_yellow') + (o.on ? '#glow1' : ''), o.w ?? 0.05, o.h ?? 0.03, 0.012, 0, 0, 0, { tint: o.on ? 2.2 : 0.5 }); });

/** Officer's console: six small tubes in a row, one large one above, lamp panel for the watchman's keys. Front +Z is where he sits. */
export const DESK = { w: 3.5, big: { w: 0.72, h: 0.6, d: 0.5, y: 1.36, z: -0.28 }, small: { w: 0.42, h: 0.35, d: 0.36, y: 0.98, z: -0.2, dx: 0.45 } };
reg('m7_console', (b, o = {}) => {
  const n = o.n ?? 6, w = n * DESK.small.dx + 0.5, m = 'desk_wood_b', D = DESK; bx(b, m, w, 0.04, 0.56, 0, 0.72, 0.26, { bevel: 0.008 }); for (const s of [-1, 1]) bx(b, m, 0.04, 0.95, 0.92, s * (w / 2 - 0.02), 0, 0.04); bx(b, m, w, 0.72, 0.03, 0, 0, -0.1); bx(b, 'm7_hammer', w, 0.24, 0.42, 0, 0.72, -0.24, { bevel: 0.01 });
  for (let i = 0; i < n; i++) b.at([(i - (n - 1) / 2) * D.small.dx, D.small.y, D.small.z], [0, 0, 0], () => tube(b, D.small.w, D.small.h, D.small.d, i % 2 ? 'plastic_cream' : 'm7_hammer')); if (o.big !== false) b.at([0, D.big.y, D.big.z], [0, 0, 0], () => tube(b, D.big.w, D.big.h, D.big.d, 'm7_hammer'));
  bx(b, 'control_panel#glow0.2', w * 0.6, 0.13, 0.012, 0, 0.8, -0.026, { uv: 'fit' }); const y = 0.762; for (const [k, x, z, r, q] of [['telephone', w / 2 - 0.3, 0.3, -0.4, { color: 'black' }], ['mug', -w / 2 + 0.45, 0.34, 1, {}], ['ashtray', -w / 2 + 0.72, 0.36, 0, {}], ['clipboard', 0.5, 0.36, 0.2, {}]] as const) if (S(k)) b.at([x, y, z], [0, r, 0], () => S(k)(b, { seed: 3, ...q }));
  if (o.lamp !== false) { cy(b, M.black, 0.06, 0.06, 0.015, -w / 2 + 0.25, y, 0.2, { seg: 10 }); } col(b, w, 0.78, 0.94, 0, 0, 0.06, { surface: 'wood' }); col(b, w, 0.6, 0.42, 0, 0.78, -0.24, { surface: 'metal' });
});
/** Watchman's key station: grey box, brass escutcheon, chain with the key. */
reg('m7_key', (b) => { bx(b, 'm7_hammer', 0.15, 0.2, 0.06, 0, -0.1, 0.03, { bevel: 0.008 }); drumZ(b, M.brass, 0.03, 0.01, 0, 0.0, 0.064, { seg: 12 }); bx(b, 'hull_black', 0.006, 0.02, 0.004, 0, -0.01, 0.07); b.tube(M.steel, [[0.05, -0.07, 0.062], [0.06, -0.16, 0.05], [0.03, -0.2, 0.05], [0.0, -0.17, 0.055]], 0.003, { seg: 4 }); pic(b, 'm7_signs', 0.12, 0.05, 0, 0.045, 0.0615, { uv: SIGN.STRAZ, tess: 9 }); });
/** Slave clock without hands; `m7_hand` turns on it. */
reg('m7_clock', (b, o = {}) => { const R = o.r ?? 0.17; drumZ(b, 'plastic_black', R + 0.012, 0.05, 0, 0, 0.025, { seg: 24 }); drumZ(b, 'plastic_white', R, 0.004, 0, 0, 0.0515, { seg: 24 }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.box('hull_black', [i % 3 ? 0.007 : 0.013, i % 3 ? 0.022 : 0.036, 0.001], [Math.sin(a) * R * 0.86, Math.cos(a) * R * 0.86, 0.0545], { rot: [0, 0, -a], tint: 0.4 }); } });
reg('m7_hand', (b, o = {}) => { const L = o.l ?? 0.13; b.box((o.c ?? 'hull_black'), [o.w ?? 0.012, L * 1.2, 0.002], [0, L * 0.4, 0], { tint: o.c ? 1 : 0.35 }); });

/** Transmitter: three bays with a window on the output stage, meters, coolant pipes on the roof. Front +Z, 3.2 x 2.15 x 0.95. */
reg('m7_tx', (b, o = {}) => {
  const on = o.on !== false, g = 'm7_enamel', w = 3.2; bx(b, 'hull_black', w, 0.1, 0.9, 0, 0, 0); bx(b, g, w, 2.05, 0.92, 0, 0.1, 0, { bevel: 0.015 });
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 1.05; bx(b, 'm7_hammer', 0.98, 1.86, 0.02, x, 0.18, 0.465, { bevel: 0.01 }); for (const s of [-1, 1]) drumZ(b, M.black, 0.018, 0.02, x + s * 0.42, 0.3, 0.485, { seg: 6 }); bx(b, M.chrome, 0.03, 0.2, 0.03, x + 0.4, 1.0, 0.49);
    if (i === 1) { bx(b, 'hull_black', 0.62, 0.62, 0.01, x, 1.02, 0.476); for (let k = 0; k < 3; k++) { b.sphere(on ? 'candle_wax#glow1' : 'hull_black', [0.055, 0.13, 0.02], [x - 0.18 + k * 0.18, 1.32, 0.486], { seg: 8, rings: 6, tint: on ? 1 : 0.4 }); cy(b, M.copper, 0.05, 0.05, 0.1, x - 0.18 + k * 0.18, 1.07, 0.47, { seg: 8 }); } b.quad('glass_dirty#blend', [x - 0.31, 1.02, 0.51], [x + 0.31, 1.02, 0.51], [x + 0.31, 1.64, 0.51], [x - 0.31, 1.64, 0.51], { tint: 0.7 }); pic(b, 'm7_signs', 0.3, 0.15, x, 1.74, 0.478, { uv: SIGN.NAPETI, tess: 9 }); }
    else { pic(b, 'machinery_panel' + (on ? '#glow0.25' : ''), 0.8, 0.62, x, 1.3, 0.478, { tess: 9 }); for (let k = 0; k < 3; k++) { drumZ(b, M.black, 0.075, 0.03, x - 0.24 + k * 0.24, 1.12, 0.487, { seg: 14 }); drumZ(b, 'bone_china' + (on ? '#glow0.5' : ''), 0.062, 0.004, x - 0.24 + k * 0.24, 1.12, 0.504, { seg: 14 }); const a = on ? 0.5 + k * 0.4 : -0.9; rod(b, M.red, [x - 0.24 + k * 0.24, 1.1, 0.508], [x - 0.24 + k * 0.24 + Math.sin(a) * 0.045, 1.1 + Math.cos(a) * 0.045, 0.508], 0.002, { seg: 3 }); } bx(b, 'vent_grate_b', 0.7, 0.4, 0.01, x, 0.4, 0.48); } }
  for (const s of [-1, 1]) { b.tube('pipe_lagged', [[s * 0.9, 2.15, -0.1], [s * 0.9, 2.6, -0.1], [s * 0.9, 2.75, -0.2], [s * 0.9, 3.05, -0.35], [s * 0.9, 3.8, -0.4]], 0.09, { seg: 9 }); torus(b, M.steel, 0.1, 0.02, [s * 0.9, 2.3, -0.1], { seg: 10, tube: 4 }); } b.tube(M.copper, [[0, 2.1, 0], [0, 2.7, 0], [0.1, 2.9, 0.1], [0.1, 3.85, 0.1]], 0.07, { seg: 9 });
  col(b, w, 2.15, 0.94, 0, 0, 0, { surface: 'metal' });
});
/** Cooling pump with a hand wheel: `shut` turns the wheel's mark. Front +Z. */
reg('m7_valve', (b, o = {}) => { rod(b, 'pipe', [-0.5, 0.35, 0.1], [0.5, 0.35, 0.1], 0.06, { seg: 9 }); b.sphere('painted_metal_blue', [0.12, 0.12, 0.12], [0, 0.35, 0.1], { seg: 10, rings: 6 }); rod(b, M.steel, [0, 0.35, 0.15], [0, 0.35, 0.36], 0.018, { seg: 6 }); b.at([0, 0.35, 0.36], [0, 0, o.shut ? 0.8 : 0], () => { torus(b, 'painted_metal_red', 0.13, 0.014, [0, 0, 0], { rot: [H2, 0, 0], seg: 18, tube: 5 }); for (let i = 0; i < 3; i++) rod(b, 'painted_metal_red', [0, 0, 0], [Math.cos(i * 2.094) * 0.13, Math.sin(i * 2.094) * 0.13, 0], 0.009, { seg: 5 }); }); for (const s of [-1, 1]) { rod(b, 'pipe', [s * 0.5, 0, 0.1], [s * 0.5, 0.4, 0.1], 0.06, { seg: 9 }); } });

/** Studio camera on its pedestal, lens towards +Z, 1.55 high. */
reg('m7_camera', (b, o = {}) => {
  const g = 'm7_hammer'; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; bx(b, 'hull_black', 0.1, 0.1, 0.34, 0, 0, 0); b.at([0, 0, 0], [0, a, 0], () => { bx(b, g, 0.16, 0.09, 0.42, 0, 0.09, 0.2, { bevel: 0.02 }); drumX(b, 'plastic_black', 0.06, 0.05, 0, 0.06, 0.38, { seg: 10 }); }); } cy(b, g, 0.13, 0.11, 0.75, 0, 0.12, 0, { seg: 12 }); torus(b, M.black, 0.2, 0.014, [0, 0.84, 0], { seg: 18, tube: 5 }); cy(b, M.steelS, 0.05, 0.05, 0.3, 0, 0.8, 0, { seg: 8 });
  bx(b, 'hull_black', 0.2, 0.06, 0.24, 0, 1.08, 0); bx(b, 'plastic_cream', 0.3, 0.34, 0.6, 0, 1.14, -0.02, { bevel: 0.025 }); bx(b, 'painted_metal_blue', 0.302, 0.06, 0.45, 0, 1.36, -0.02); drumZ(b, M.black, 0.1, 0.3, 0, 1.31, 0.42, { seg: 14 }); drumZ(b, M.screenOff, 0.085, 0.004, 0, 1.31, 0.572, { seg: 14 }); bx(b, 'hull_black', 0.24, 0.2, 0.18, 0, 1.48, -0.1, { bevel: 0.01 }); pic(b, M.black, 0.1, 0.06, 0, 1.5, 0, {});
  drumZ(b, M.red + (o.live ? '#glow1' : ''), 0.028, 0.02, 0, 1.6, 0.0, { seg: 8, tint: o.live ? 2 : 0.6 }); pic(b, 'm7_signs', 0.16, 0.08, 0, 1.2, 0.285, { uv: SIGN['KAM' + (o.n ?? 1)], tess: 9 }); b.tube(M.black, [[0.12, 1.2, -0.3], [0.3, 0.7, -0.4], [0.35, 0.08, -0.6], [0.8, 0.02, -1.2], [1.6, 0.02, -1.5]], 0.016, { seg: 5 }); for (const s of [-1, 1]) rod(b, M.black, [s * 0.12, 1.12, -0.1], [s * 0.3, 1.0, -0.6], 0.012, { seg: 5 });
  col(b, 0.44, 1.65, 0.7, 0, 0, 0, { surface: 'metal', sight: false });
});
/** Announcer's desk, front +Z, 2.6 wide, with two microphones, papers, a monitor sunk in the top. */
reg('m7_desk', (b) => { const m = 'office_panel_b'; bx(b, m, 2.6, 0.7, 0.05, 0, 0, 0.35); for (const s of [-1, 1]) { b.at([s * 1.3, 0, 0.36], [0, s * 0.6, 0], () => bx(b, m, 0.05, 0.7, 0.7, 0, 0, -0.35)); } bx(b, 'desk_wood', 2.72, 0.045, 0.84, 0, 0.7, 0, { bevel: 0.01 }); pic(b, 'm7_emblem', 0.56, 0.56, 0, 0.08, 0.377, { tess: 9 }); for (const x of [-0.55, 0.55]) { cy(b, M.black, 0.06, 0.06, 0.02, x, 0.745, 0.2, { seg: 10 }); b.tube(M.chrome, [[x, 0.76, 0.2], [x, 0.9, 0.17], [x, 0.98, 0.08]], 0.007, { seg: 5 }); b.sphere(M.black, [0.028, 0.028, 0.05], [x, 1.0, 0.03], { seg: 8, rings: 5 }); flat(b, 'paper_form', 0.21, 0.29, x + 0.02, 0.747, -0.1, 0.05); flat(b, 'paper_form', 0.21, 0.29, x + 0.18, 0.748, -0.12, -0.12); } if (S('telephone')) b.at([1.08, 0.745, 0.05], [0, Math.PI, 0], () => S('telephone')(b, { color: 'red' })); col(b, 2.7, 0.75, 0.84, 0, 0, 0, { surface: 'wood' }); });
/** Studio lamp hanging from a grid tube, aimed by pan and tilt. Origin at the tube. */
reg('m7_scoop', (b, o = {}) => { bx(b, 'hull_black', 0.06, 0.1, 0.08, 0, -0.05, 0); rod(b, 'hull_black', [0, 0, 0], [0, -0.3, 0], 0.014, { seg: 5 }); b.at([0, -0.45, 0], [o.tilt ?? 0.7, o.pan ?? 0, 0], () => { drumZ(b, 'hull_black', 0.16, 0.34, 0, 0, 0, { seg: 12 }); drumZ(b, (o.on ? 'plastic_white#glow1' : 'galvanised'), 0.14, 0.006, 0, 0, 0.172, { seg: 12 }); for (const [x, y, r] of [[0, 0.22, 0], [0, -0.22, 0], [0.22, 0, H2], [-0.22, 0, H2]]) b.box('hull_black', [0.3, 0.14, 0.006], [x, y, 0.23], { rot: [r ? 0 : y > 0 ? -0.5 : 0.5, r ? (x > 0 ? 0.5 : -0.5) : 0, r] }); }); });
/** Microphone boom. */
reg('m7_boom', (b) => { for (let i = 0; i < 3; i++) { const a = i * 2.094; rod(b, 'hull_black', [0, 0.35, 0], [Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.5], 0.02, { seg: 5 }); } rod(b, 'hull_black', [0, 0.3, 0], [0, 1.9, 0], 0.025, { seg: 6 }); rod(b, M.steelS, [0, 1.7, -0.9], [0, 2.5, 2.4], 0.018, { seg: 6 }); bx(b, 'hull_black', 0.16, 0.16, 0.16, 0, 1.58, -0.98); drumZ(b, M.black, 0.03, 0.24, 0, 2.4, 2.45, { seg: 8 }); col(b, 0.3, 1.9, 0.3, 0, 0, 0, { surface: 'metal', sight: false }); });

/** Shelf bay of video tapes, 1.0 x 2.3 x 0.36: rows of boxes with labels on the backs. */
reg('m7_tapes', (b, o = {}) => { const r = rngOf(o, 5), f = 'm7_hammer'; for (const s of [-1, 1]) bx(b, f, 0.03, 2.3, 0.36, s * 0.485, 0, 0); for (let i = 0; i < 6; i++) { const y = 0.08 + i * 0.4; bx(b, f, 0.97, 0.025, 0.36, 0, y, 0); if (i === 5) break; const u = (r.next() * 4 | 0) / 4, gap = r.next() < 0.3 ? 0.18 : 0; bx(b, 'plastic_black', 0.94 - gap, 0.3, 0.28, -gap / 2, y + 0.025, -0.02, { skip: 'pz' }); b.quad('m7_spines', [-0.47, y + 0.025, 0.12], [0.47 - gap, y + 0.025, 0.12], [0.47 - gap, y + 0.325, 0.12], [-0.47, y + 0.325, 0.12], { uv: [[u, 0], [u + 1 - gap, 0], [u + 1 - gap, 1], [u, 1]], tess: 9 }); } col(b, 1.0, 2.3, 0.36, 0, 0, 0, { surface: 'metal' }); });
/** One cassette box, lying or standing. */
reg('m7_cassette', (b) => { bx(b, 'plastic_black', 0.32, 0.055, 0.2, 0, 0, 0, { bevel: 0.006 }); flat(b, 'm7_label', 0.26, 0.13, 0, 0.0565, 0.01, 0); });

/** Restaurant table with its four chairs standing on it upside down. */
reg('m7_table', (b, o = {}) => {
  const r = rngOf(o, 2); cy(b, M.steelS, 0.24, 0.05, 0.05, 0, 0, 0, { seg: 12 }); cy(b, M.steelS, 0.035, 0.035, 0.68, 0, 0.04, 0, { seg: 8 }); cy(b, 'desk_wood_b', 0.52, 0.52, 0.035, 0, 0.715, 0, { seg: 18 });
  const chair = () => { const w = 'desk_wood_b', q = 0.19; bx(b, 'velvet_red', 0.4, 0.045, 0.4, 0, 0.44, 0, { bevel: 0.012, tess: 9 }); for (const x of [-q, q]) { rod(b, w, [x, 0, q], [x, 0.44, q - 0.02], 0.014, { seg: 4, open: true }); rod(b, w, [x, 0, -q], [x, 0.9, -q - 0.05], 0.015, { seg: 4, open: true }); } bx(b, w, 0.42, 0.16, 0.02, 0, 0.72, -q - 0.045, { tess: 9 }); };
  const n = o.n ?? 4; for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + (r.next() - 0.5) * 0.25; b.at([Math.sin(a) * 0.27, 1.24, Math.cos(a) * 0.27], [Math.PI, a + Math.PI, 0], chair); } col(b, 0.95, 1.6, 0.95, 0, 0, 0, { surface: 'wood', sight: false }); col(b, 0.9, 0.05, 0.9, 0, 0.7, 0, { surface: 'wood' });
});
/** Window cleaners' davit: a crane arm over the edge with a coil of rope and the rope running down. Arm towards +Z. */
reg('m7_davit', (b) => { const y = 'painted_metal_yellow'; bx(b, 'm7_hammer', 0.5, 0.03, 0.5, 0, 0, 0); cy(b, y, 0.09, 0.08, 1.9, 0, 0.03, 0, { seg: 10 }); b.tube(y, [[0, 1.85, 0], [0, 2.2, 0.15], [0, 2.35, 0.6], [0, 2.35, 1.9]], 0.06, { seg: 8 }); rod(b, y, [0, 1.3, 0.05], [0, 2.3, 0.9], 0.03, { seg: 6 }); torus(b, M.steel, 0.09, 0.02, [0, 2.22, 1.8], { rot: [0, 0, H2], seg: 14, tube: 5 }); rod(b, M.rope, [0, 2.2, 1.89], [0, -9, 1.92], 0.012, { seg: 5 }); rod(b, M.rope, [0, 2.2, 1.71], [0, 1.0, 0.13], 0.012, { seg: 5 }); for (let i = 0; i < 5; i++) torus(b, M.rope, 0.2 - i * 0.012, 0.014, [0.32, 0.03 + i * 0.026, -0.1], { seg: 16, tube: 4 }); bx(b, 'm7_hammer', 0.18, 0.24, 0.2, 0, 0.9, 0.12, { bevel: 0.01 }); col(b, 0.3, 1.9, 0.3, 0, 0, 0, { surface: 'metal' }); });
/** Coffee machine on a cupboard. */
reg('m7_coffee', (b) => { bx(b, 'desk_wood_b', 0.9, 0.82, 0.45, 0, 0, 0, { bevel: 0.006 }); for (const s of [-1, 1]) bx(b, 'desk_wood', 0.42, 0.74, 0.012, s * 0.22, 0.04, 0.23); if (S('coffee_maker')) b.at([-0.2, 0.82, 0], [0, 0, 0], () => S('coffee_maker')(b, {})); for (let i = 0; i < 3; i++) if (S('mug')) b.at([0.1 + i * 0.12, 0.82, 0.05 + (i % 2) * 0.08], [0, i, 0], () => S('mug')(b, { seed: i })); if (S('radio_transistor')) b.at([0.3, 0.82, -0.12], [0, -0.3, 0], () => S('radio_transistor')(b, {})); col(b, 0.9, 1.1, 0.45, 0, 0, 0, { surface: 'wood' }); });
/** Lift doors in their frame with the floor indicator, on the wall, front +Z. */
reg('m7_lift', (b, o = {}) => { frame(b, 'm7_hammer', 1.3, 2.12, 0.1, 0.05, 0, 0, 0.02); for (const s of [-1, 1]) pic(b, 'elevator_door', 0.55, 2.05, s * 0.276, 0, 0.012, { tess: 1.2 }); bx(b, 'hull_black', 0.012, 2.05, 0.01, 0, 0, 0.012, { tint: 0.3 }); if (S('elevator_indicator')) b.at([0, 2.22, 0], [0, 0, 0], () => S('elevator_indicator')(b, o)); if (S('elevator_panel')) b.at([0.85, 1.05, 0], [0, 0, 0], () => S('elevator_panel')(b, {})); });
/** Lattice mast from the roof of the plant house upwards, with red lamps. */
reg('m7_mast', (b) => { const m = ['painted_metal_red', 'plastic_white'], H = 15; let y = 0, w = 1.3; for (let i = 0; i < 10; i++) { const h = H / 10, w1 = 1.3 - 0.1 * (i + 1), k = m[i & 1]; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod(b, k, [x * w / 2, y, z * w / 2], [x * w1 / 2, y + h, z * w1 / 2], 0.045, { seg: 5, open: true }); for (const [x, z, p, q] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { rod(b, k, [x * w / 2, y, z * w / 2], [p * w1 / 2, y + h, q * w1 / 2], 0.022, { seg: 4, open: true }); rod(b, k, [x * w1 / 2, y + h, z * w1 / 2], [p * w1 / 2, y + h, q * w1 / 2], 0.022, { seg: 4, open: true }); } y += h; w = w1; }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const q = 3 + i * 2.1; bx(b, 'plastic_white', 0.12, 1.5, 0.5, s * (0.75 - i * 0.05), q, 0, { tess: 9 }); bx(b, 'plastic_white', 0.5, 1.5, 0.12, 0, q, s * (0.75 - i * 0.05), { tess: 9 }); } for (const q of [2.9, 8.9, 14.9]) for (const s of [-1, 1]) b.sphere('painted_metal_red#glow1', 0.13, [s * 0.6, q, s * 0.6], { seg: 8, rings: 6, tint: 2 }); });
/** Dressing table with a mirror framed in bulbs. */
reg('m7_mirror', (b, o = {}) => { const on = o.on !== false; bx(b, 'plastic_cream', 1.4, 0.04, 0.5, 0, 0.72, 0.25, { bevel: 0.008 }); for (const s of [-1, 1]) bx(b, 'plastic_cream', 0.36, 0.72, 0.46, s * 0.5, 0, 0.24); bx(b, 'plastic_white', 1.3, 0.95, 0.03, 0, 0.84, 0.02); pic(b, 'silver#spec0.8', 1.08, 0.75, 0, 0.94, 0.037, { tint: 0.7 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.sphere(on ? 'candle_wax#glow1' : 'plastic_white', 0.032, [s * 0.6, 0.93 + i * 0.155, 0.055], { seg: 7, rings: 5 }); for (let i = 0; i < 9; i++) cy(b, ['plastic_white', 'painted_metal_red', 'brass', 'bottle_glass'][i % 4], 0.018, 0.016, 0.05 + (i * 7 % 5) * 0.02, -0.5 + i * 0.12, 0.76, 0.14 + (i % 3) * 0.05, { seg: 6 }); col(b, 1.4, 0.76, 0.5, 0, 0, 0.25, { surface: 'wood' }); });
/** Bar counter with a brass rail, 1 m long pieces; front +Z. */
reg('m7_bar', (b, o = {}) => { const w = o.w ?? 1; bx(b, 'office_panel_b', w, 1.02, 0.5, 0, 0, 0); bx(b, 'marble_wall_b#spec0.3', w, 0.05, 0.66, 0, 1.02, 0.04, { bevel: 0.01 }); rod(b, M.brass, [-w / 2, 0.2, 0.34], [w / 2, 0.2, 0.34], 0.02, { seg: 6 }); col(b, w, 1.07, 0.6, 0, 0, 0.02, { surface: 'wood' }); });

/** Surveillance camera hanging from the ceiling on a stalk: `h` metres above it. Looks along +Z, `tilt` down. */
reg('m7_cctv', (b, o = {}) => { const h = o.h ?? 0.2; cy(b, 'm7_hammer', 0.05, 0.05, 0.02, 0, h - 0.02, -0.06, { seg: 10 }); rod(b, 'm7_hammer', [0, h, -0.06], [0, 0.04, -0.06], 0.014, { seg: 6 }); b.at([0, 0, -0.06], [o.tilt ?? 0.2, 0, 0], () => { bx(b, 'plastic_cream', 0.12, 0.11, 0.3, 0, -0.05, -0.06, { bevel: 0.008 }); bx(b, 'm7_hammer', 0.135, 0.012, 0.36, 0, 0.066, -0.03); drumZ(b, M.black, 0.038, 0.08, 0, 0, 0.13, { seg: 12 }); drumZ(b, M.screenOff, 0.03, 0.004, 0, 0, 0.171, { seg: 12 }); }); });
/** Station relay that starts a machine: small clock, brass dial, key. On the wall, facing +Z. */
reg('m7_timer', (b) => { bx(b, 'm7_hammer', 0.3, 0.42, 0.09, 0, -0.21, 0.045, { bevel: 0.01 }); drumZ(b, 'plastic_white', 0.1, 0.01, 0, 0.07, 0.094, { seg: 20 }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.box('hull_black', [0.005, 0.018, 0.001], [Math.sin(a) * 0.084, 0.07 + Math.cos(a) * 0.084, 0.1], { rot: [0, 0, -a], tint: 0.4 }); } drumZ(b, M.brass, 0.035, 0.03, 0, -0.12, 0.1, { seg: 12 }); });
/** Exciter drawer at the back of the reserve transmitter: the crystal sits in it. Front +Z. */
reg('m7_exciter', (b) => { bx(b, 'm7_hammer', 0.52, 0.34, 0.06, 0, 1.03, 0.02, { bevel: 0.008 }); for (const s of [-1, 1]) b.tube(M.chrome, [[s * 0.2, 1.1, 0.05], [s * 0.2, 1.1, 0.1], [s * 0.2, 1.3, 0.1], [s * 0.2, 1.3, 0.05]], 0.008, { seg: 5 }); pic(b, 'm7_signs', 0.2, 0.1, 0, 1.24, 0.052, { uv: SIGN.VYSILAC, tess: 9 }); });
/** Trolley with tapes and a cloth over them, high enough to crouch behind. Long side along X. */
reg('m7_trolley', (b, o = {}) => { const r = rngOf(o, 3), f = 'm7_hammer'; for (const x of [-0.5, 0.5]) for (const z of [-0.26, 0.26]) { rod(b, f, [x, 0.12, z], [x, 1.2, z], 0.016, { seg: 5 }); drumX(b, 'plastic_black', 0.055, 0.035, x, 0.06, z, { seg: 9 }); } for (const y of [0.16, 0.64, 1.12]) { bx(b, f, 1.08, 0.03, 0.58, 0, y, 0); } for (const y of [0.19, 0.67]) for (let i = 0; i < 2; i++) { const u = (r.next() * 4 | 0) / 4; b.quad('m7_spines', [-0.5, y, 0.25], [0.46, y, 0.25], [0.46, y + 0.3, 0.25], [-0.5, y + 0.3, 0.25], { uv: [[u, 0], [u + 1, 0], [u + 1, 1], [u, 1]], tess: 9 }); bx(b, 'plastic_black', 0.96, 0.3, 0.46, -0.02, y, 0, { skip: 'pz' }); } for (let i = 0; i < 3; i++) bx(b, 'plastic_black', 0.32, 0.055 * (1 + i % 2), 0.2, -0.32 + i * 0.32, 1.15, 0.03 * i); col(b, 1.08, 1.2, 0.58, 0, 0, 0, { surface: 'metal' }); });
/** Scenery flats leaning against a wall (wall at z 0, foot at z 0.75): one can crawl behind them. */
reg('m7_flats', (b) => { for (const [x, w, h, m, l] of [[-0.62, 1.2, 2.25, 'm7_cyc', 0.75], [0.6, 1.25, 2.05, 'office_panel', 0.7], [0.1, 0.9, 1.75, 'wallpaper_red', 0.84]] as const) { const a = Math.asin(l / h); b.at([x, 0, l], [-a, 0, 0], () => { bx(b, 'crate_wood', w, h, 0.03, 0, 0, 0); pic(b, m, w - 0.02, h - 0.02, 0, 0.01, 0.017, { tess: 1.5 }); }); b.collide([w, h, 0.05], [x, Math.cos(a) * h / 2, l / 2], { rot: [-a, 0, 0], surface: 'wood' }); } });
/** Wardrobe rail on wheels with costumes, long side along X. */
reg('m7_rail', (b, o = {}) => { const r = rngOf(o, 7); for (const s of [-1, 1]) { rod(b, M.steelS, [s * 0.75, 0.1, 0], [s * 0.75, 1.68, 0], 0.016, { seg: 6 }); rod(b, M.steelS, [s * 0.75, 0.1, -0.22], [s * 0.75, 0.1, 0.22], 0.016, { seg: 6 }); } rod(b, M.steelS, [-0.75, 1.68, 0], [0.75, 1.68, 0], 0.014, { seg: 6 }); for (let i = 0; i < 13; i++) { const x = -0.68 + i * 0.113, h = 0.95 + r.next() * 0.42, m = ['suit_black', 'suit_brown', 'velvet_red', 'suit_grey', 'uniform_castle', 'curtain_green', 'shirt_white'][(r.next() * 7) | 0]; bx(b, m, 0.085, h, 0.42 - r.next() * 0.06, x, 1.6 - h, 0, { bevel: 0.03, tess: 9 }); } bx(b, 'cardboard', 0.42, 0.3, 0.4, -0.4, 0.13, 0); col(b, 1.5, 1.45, 0.42, 0, 0.15, 0, { surface: 'fabric' }); });
/** Low stage for the announcer's desk; flat, so nobody trips. */
reg('m7_riser', (b) => { b.quad('carpet_office_b', [-2.6, 0.006, 1.3], [2.6, 0.006, 1.3], [2.6, 0.006, -1.4], [-2.6, 0.006, -1.4], { tess: 1.2 }); });
/** Flag on a stand. */
reg('m7_flag', (b) => { cy(b, M.brass, 0.17, 0.13, 0.05, 0, 0, 0, { seg: 14 }); cy(b, 'desk_wood_b', 0.018, 0.018, 2.35, 0, 0.05, 0, { seg: 6 }); b.sphere(M.brass, 0.04, [0, 2.44, 0], { seg: 8, rings: 6 }); const n = 7; for (let i = 0; i < n; i++) { const x0 = i / n * 0.5, x1 = (i + 1) / n * 0.5, z = (q: number) => Math.sin(q * 26) * 0.05; b.quad('flag_fictional#two', [x0, 1.05 + x0 * 0.4, z(x0)], [x1, 1.05 + x1 * 0.4, z(x1)], [x1, 2.3 - x1 * 0.5, z(x1)], [x0, 2.3 - x0 * 0.5, z(x0)], { uv: [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]], tess: 9 }); } col(b, 0.3, 1.9, 0.3, 0, 0, 0, { surface: 'metal', sight: false }); });
/** Restaurant bench, back to back, 1.2 m high: along X. */
reg('m7_bench', (b) => { const m = 'm7_leatherette', w = 1.9; bx(b, 'desk_wood_b', w, 0.1, 1.05, 0, 0, 0, { tint: 0.5 }); for (const s of [-1, 1]) bx(b, m, w - 0.06, 0.33, 0.44, 0, 0.1, s * 0.31, { bevel: 0.05 }); bx(b, m, w - 0.04, 1.08, 0.2, 0, 0.1, 0, { bevel: 0.05 }); bx(b, 'desk_wood', w, 0.03, 0.24, 0, 1.18, 0, { bevel: 0.006 }); for (const s of [-1, 1]) bx(b, 'desk_wood_b', 0.04, 0.5, 1.06, s * w / 2, 0, 0, { bevel: 0.01 }); col(b, w, 0.43, 1.05, 0, 0, 0, { surface: 'fabric' }); col(b, w, 1.21, 0.24, 0, 0, 0, { surface: 'wood' }); });
/** Shelf of bottles behind the bar, on the wall. */
reg('m7_bottles', (b, o = {}) => { const r = rngOf(o, 11); for (const y of [2.2, 2.6]) { bx(b, 'desk_wood_b', 1.9, 0.03, 0.2, 0, y, 0.1); for (let i = 0; i < 14; i++) if (r.next() < 0.85) cy(b, ['bottle_glass', 'glass_dark', 'brass'][(r.next() * 3) | 0], 0.032, 0.014, 0.2 + r.next() * 0.08, -0.86 + i * 0.13, y + 0.03, 0.1, { seg: 7 }); } });
export { rngOf };

// ---------------------------------------------------------------- paper on the walls
const framed = (b: MeshBuilder, tex: string, w: number, h: number, frame: string | null) => { if (frame) bx(b, frame, w + 0.05, h + 0.05, 0.014, 0, -0.025, 0.007); pic(b, tex, w, h, 0, 0, frame ? 0.0155 : 0.004, { tess: 9 }); };
reg('m7_poster', (b) => framed(b, 'm7_poster', 0.6, 0.8, 'm7_alu')); reg('m7_rota', (b) => framed(b, 'm7_rota', 0.21, 0.297, null));
reg('m7_emblem', (b) => framed(b, 'm7_emblem', 1.0, 1.0, null));
/** Pendant of 1969 on its cord: origin at the ceiling. */
reg('m7_globe', (b, o = {}) => { const l = o.l ?? 0.75, m = o.on ? 'plastic_cream#glow1' : 'plastic_cream'; rod(b, M.black, [0, 0, 0], [0, -l, 0], 0.005, { seg: 4 }); cy(b, 'm7_alu', 0.06, 0.04, 0.03, 0, -0.03, 0, { seg: 10 }); b.sphere(o.c ?? 'm7_leatherette', [0.2, 0.15, 0.2], [0, -l - 0.12, 0], { seg: 14, rings: 9 }); cy(b, 'm7_alu', 0.205, 0.205, 0.02, 0, -l - 0.13, 0, { seg: 16 }); cy(b, m, 0.11, 0.09, 0.02, 0, -l - 0.275, 0, { seg: 12 }); });
