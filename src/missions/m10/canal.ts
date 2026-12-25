/**
 * The canal side. The theatre was built about 1790: water gate in the ground floor behind a portico of four columns, so that the boats lay dry; the great rooms above it; the fly tower at the back.
 * Opposite, four houses of different centuries, a side canal between them, a bridge at the west end.
 */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { T, X } from './kit';

export const LIT = T('canal_window_lit', 'stained_glass') + '#glow0.85';
const STONE = T('istria', 'marble_wall'), OFF = T('canal_window', 'glass_dark'), SHUT = T('canal_shutter', 'castle_wood_c'), LEAD = 'hull_black', IRON = 'suit_black', RED = T('canal_red', 'plaster_cracked_b'), OCHRE = T('canal_ochre', 'plaster_cracked'), ROSE = T('canal_rose', 'plaster_cracked_c');
/** Water line, and the theatre's outer wall. */
export const WL = -1.8, FZ = -24.6;
/** Middle of the boatmen's door; the landing steps lie this far to both sides of the gate. */
export const DOOR = -12.0, LAND = 5.5;
/** Lit windows and lamps, for the water (shine.ts): place, width, strength. Written down while the houses are built. */
export interface Gleam { x: number; y: number; z: number; w: number; k: number }
export const LIGHTS: Gleam[] = [];
/** The same windows for the realistic picture (hdrooms.ts): foot of the pane in the middle, which way it looks, size, with an arch above or not. */
export interface Lit { at: V3; yaw: number; w: number; h: number; arch: boolean }
export const PANES: Lit[] = [];
/** The two lamps on the theatre's wall, foot of the glass. */
export const LANTERNS: V3[] = [[-11.1, 0.3, FZ - 0.8], [-1.9, 0.3, FZ - 0.8]];

export function canal(b: LevelBuilder) {
  const d = b.detail; LIGHTS.length = PANES.length = 0; let turned = 0; const gleam = (x: number, y: number, z: number, w: number) => { LIGHTS.push(turned > 0 ? { x: 20 - z, y, z: x - 33, w, k: 1 } : turned < 0 ? { x: z - 39.7, y, z: -33 - x, w, k: 1 } : { x, y, z, w, k: 1 }); };
  /** A wall seen from outside. `s` 1: looks to +Z, -1: to -Z. Everything on it is laid out in its own coordinates: u to the right as one looks at it, v up, w out of the wall. */
  const wall = (x: number, z: number, s: 1 | -1, fn: () => void) => d.at([x, 0, z], [0, s > 0 ? 0 : Math.PI, 0], fn);
  const box = (m: string, u: number, v: number, w: number, W: number, H: number, D: number) => d.box(m, [W, H, D], [u, v + H / 2, w + D / 2], { skip: 'nz', tess: 2.5 });
  const pane = (m: string, u: number, v: number, W: number, H: number, w: number) => d.quad(m, [u - W / 2, v, w], [u + W / 2, v, w], [u + W / 2, v + H, w], [u - W / 2, v + H, w], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tess: 3 });
  /** A window 18 cm deep in its wall: sill on brackets, jambs, lintel or arch, shutters folded back. */
  const window_ = (u: number, v: number, W: number, H: number, o: { lit?: boolean; arch?: boolean; shut?: boolean; balcony?: boolean } = {}) => {
    const i0 = d.parts.get(LIT)?.pos.length ?? 0; pane(o.lit ? LIT : OFF, u, v, W, H, 0.012); if (o.lit) { const q0 = d.part(LIT), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = i0; i < q0.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], q0.pos[i]); hi[i % 3] = Math.max(hi[i % 3], q0.pos[i]); } PANES.push({ at: [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], yaw: Math.atan2(q0.nor[i0], q0.nor[i0 + 2]), w: W, h: H, arch: !!o.arch }); } for (const q of [-1, 1]) box(STONE, u + q * (W / 2 + 0.08), v - 0.02, 0, 0.16, H + 0.04, 0.17); box(STONE, u, v - 0.16, 0, W + 0.5, 0.14, 0.26); for (const q of [-1, 1]) box(STONE, u + q * (W / 2), v - 0.36, 0, 0.12, 0.2, 0.16);
    if (o.arch) { const n = 7, R = W / 2 + 0.08; for (let i = 0; i < n; i++) { const a = Math.PI * i / n, c = Math.PI * (i + 1) / n, P = (r: number, t: number, w: number): V3 => [u + Math.cos(t) * r, v + H + Math.sin(t) * r * 1.15, w]; d.quad(STONE, P(R + 0.08, a, 0.17), P(R + 0.08, c, 0.17), P(R - 0.08, c, 0.17), P(R - 0.08, a, 0.17)); d.quad(STONE, P(R + 0.08, a, 0), P(R + 0.08, c, 0), P(R + 0.08, c, 0.17), P(R + 0.08, a, 0.17)); d.quad(STONE, P(R - 0.08, c, 0), P(R - 0.08, a, 0), P(R - 0.08, a, 0.17), P(R - 0.08, c, 0.17)); d.quad(o.lit ? LIT : OFF, P(0, a, 0.014), P(R - 0.08, a, 0.014), P(R - 0.08, c, 0.014), P(0, c, 0.014)); } box(STONE, u, v + H + R * 1.15 - 0.06, 0.02, 0.18, 0.3, 0.22); }
    else { box(STONE, u, v + H, 0, W + 0.36, 0.18, 0.2); box(STONE, u, v + H + 0.18, 0, W + 0.5, 0.06, 0.28); }
    if (o.shut) for (const q of [-1, 1]) pane(SHUT, u + q * (W / 2 + 0.16 + W / 4 + 0.02), v, W / 2, H, 0.05);
    if (o.balcony) { box(STONE, u, v - 0.2, 0, W + 1.0, 0.16, 0.85); for (const q of [-1, 1]) box(STONE, u + q * (W / 2 + 0.2), v - 0.55, 0, 0.18, 0.36, 0.55); const w = 0.78; box(STONE, u, v + 0.82, w - 0.08, W + 1.0, 0.1, 0.16); for (let i = 0; i <= 8; i++) d.lathe(STONE, [[0.05, 0], [0.028, 0.1], [0.06, 0.34], [0.028, 0.62], [0.05, 0.76]], [u - W / 2 - 0.42 + i * (W + 0.84) / 8, v - 0.02, w], { seg: 5, tess: 9 }); for (const q of [-1, 1]) box(STONE, u + q * (W / 2 + 0.45), v + 0.82, 0, 0.1, 0.1, w); }
  };
  /** Venetian chimney: a square shaft that widens into a cone turned upside down, so that sparks fall back. */
  const chimney = (x: number, y: number, z: number, h: number, m: string) => { d.box(m, [0.5, h, 0.5], [x, y + h / 2, z], { skip: 'ny' }); d.lathe(m, [[0.3, 0], [0.34, 0.08], [0.62, 0.95], [0.62, 1.06], [0.5, 1.08]], [x, y + h, z], { seg: 10 }); d.lathe('coach_tiles', [[0.68, 1.05], [0.01, 1.3]], [x, y + h, z], { seg: 10 }); };
  /** A palace on the water: plinth, washed foot, storeys with string courses, eaves with brackets, gutter, downpipe, tiled hip roof. */
  const house = (x0: number, x1: number, z: number, s: 1 | -1, h: number, m: string, o: { deep?: number; rows: number[]; cols: number; lit: (r: number, c: number) => boolean; arch?: (r: number) => boolean; balcony?: (r: number, c: number) => boolean; door?: number }) => {
    const D = o.deep ?? 9, cx = (x0 + x1) / 2, W = x1 - x0, y0 = WL - 0.6; d.box(m, [W, h - y0, D], [cx, (h + y0) / 2, z - s * D / 2], { skip: 'ny', tess: 3 });
    wall(cx, z, s, () => {
      box(STONE, 0, y0, 0, W + 0.1, 0.6 + 1.1, 0.14); box(STONE, 0, y0 + 1.7, 0, W + 0.16, 0.12, 0.2); d.quad('waterline_concrete', [-W / 2, y0 + 0.4, 0.145], [W / 2, y0 + 0.4, 0.145], [W / 2, y0 + 1.15, 0.145], [-W / 2, y0 + 1.15, 0.145], { tess: 3 });
      for (const q of [-1, 1]) for (let y = 0; y + 0.42 < h - 0.5; y += 0.84) box(STONE, q * (W / 2 - 0.22), y, 0, 0.46, 0.42, 0.06);
      o.rows.forEach((v, r) => { if (r) box(STONE, 0, v - 0.62, 0, W + 0.08, 0.14, 0.14); for (let c = 0; c < o.cols; c++) { const u = (c + 0.5) / o.cols * (W - 0.9) - (W - 0.9) / 2; if (o.door !== undefined && r === 0 && c === o.door) continue; const lit = o.lit(r, c); if (lit) gleam(cx + s * u, v + (r === 1 ? 1.2 : 0.9), z, 1.0); window_(u, v, r === 0 ? 0.8 : 1.0, r === 0 ? 1.1 : r === 1 ? 2.1 : 1.7, { lit, arch: o.arch?.(r), shut: !o.arch?.(r) && r > 0, balcony: o.balcony?.(r, c) }); if (r === 0) for (let i = -1; i <= 1; i++) box(IRON, u + i * 0.24, v, 0.1, 0.025, 1.1, 0.025); } });
      if (o.door !== undefined) { const u = (o.door + 0.5) / o.cols * (W - 0.9) - (W - 0.9) / 2; pane(X.gate, u, WL + 0.35, 1.5, 2.6, 0.02); for (const q of [-1, 1]) box(STONE, u + q * 0.86, WL + 0.2, 0, 0.24, 2.9, 0.22); box(STONE, u, WL + 2.95, 0, 2.2, 0.24, 0.3); for (let i = 0; i < 3; i++) box(X.quay, u, WL - 0.3 + i * 0.18, 0, 2.6, 0.2, 1.3 - i * 0.36); }
      box(STONE, 0, h - 0.3, 0, W + 0.2, 0.16, 0.3); for (let i = 0; i < W / 0.7; i++) box('castle_beam', -W / 2 + 0.35 + i * 0.7, h - 0.14, 0, 0.12, 0.14, 0.52); box('castle_beam', 0, h, 0, W + 0.5, 0.05, 0.62); d.tube('galvanised', [[-W / 2 - 0.2, h + 0.04, 0.66], [W / 2 + 0.2, h + 0.04, 0.66]], 0.06, { seg: 6 }); d.tube('galvanised', [[W / 2 - 0.5, h, 0.62], [W / 2 - 0.5, h - 0.45, 0.1], [W / 2 - 0.5, y0 + 1.8, 0.1]], 0.045, { seg: 6 });
    });
    const e = 0.62, k = Math.min(D, W) * 0.24, zc = z - s * D / 2, a: V3 = [x0 - e, h + 0.05, z + s * e], c: V3 = [x1 + e, h + 0.05, z + s * e], f: V3 = [x1 + e, h + 0.05, z - s * (D + e)], g: V3 = [x0 - e, h + 0.05, z - s * (D + e)], r0: V3 = [x0 + D / 2, h + k, zc], r1: V3 = [x1 - D / 2, h + k, zc], T = 'coach_tiles'; if (r0[0] > r1[0]) r0[0] = r1[0] = cx;
    const quad = (p: V3, q: V3, r: V3, t: V3) => (s > 0 ? d.quad(T, p, q, r, t, { tess: 3 }) : d.quad(T, q, p, t, r, { tess: 3 })); quad(a, c, r1, r0); quad(f, g, r0, r1); quad(c, f, r1, r1); quad(g, a, r0, r0);
  };
  // ---- opposite: a Gothic palace, a tall narrow house, a side canal, a low one with a garden wall, a big red one
  house(-31, -19.5, -40.4, 1, 13.2, RED, { rows: [0.4, 3.6, 7.6, 10.7], cols: 5, lit: (r, c) => (r === 1 && c > 0 && c < 4) || (r === 3 && c === 0), arch: (r) => r === 1 || r === 2, balcony: (r, c) => r === 1 && c === 2, door: 2 }); house(-19.4, -13.2, -40.9, 1, 15.6, OCHRE, { rows: [0.4, 3.4, 6.8, 9.8, 12.8], cols: 3, lit: (r, c) => (r === 3 && c === 1) || (r === 2 && c === 2), balcony: (r, c) => r === 2 && c === 1, door: 0 });
  house(-9.4, 0.4, -40.2, 1, 9.8, ROSE, { rows: [0.4, 3.5, 7.0], cols: 4, lit: (r, c) => r === 1 && c !== 2, arch: (r) => r === 1, balcony: (r, c) => r === 1 && c === 1, door: 3 }); house(0.6, 15, -40.7, 1, 14.4, X.canal, { rows: [0.4, 3.8, 7.6, 11.2], cols: 6, lit: (r, c) => (r === 2 && c > 3) || (r === 1 && c === 0), arch: (r) => r === 2, balcony: (r, c) => r === 2 && c > 0 && c < 5, door: 1 });
  house(-14.5, -8.6, -58, 1, 12, OCHRE, { rows: [0.4, 3.6, 7.2], cols: 3, lit: (r, c) => r === 1 && c === 1 }); for (const [x, y, z, h, m] of [[-28, 14.4, -43.6, 1.6, RED], [-22, 14.2, -46, 1.4, RED], [-15.2, 16.2, -44, 1.5, OCHRE], [-6.8, 10.6, -43.4, 1.7, ROSE], [-1.6, 10.4, -45, 1.4, ROSE], [4, 15.4, -44, 1.6, 'brick_c'], [11.6, 15.4, -43.6, 1.8, 'brick_c']] as const) chimney(x, y, z, h, m);
  // ---- next to the theatre: an old house on the west side, a narrow one on the east side
  house(-30, -17.7, FZ + 0.1, -1, 10.6, OCHRE, { rows: [0.4, 3.6, 7.0], cols: 5, lit: (r, c) => (r === 1 && c === 1) || (r === 2 && c === 3), arch: (r) => r === 1, door: 2 }); house(4.7, 15, FZ + 0.1, -1, 12.6, RED, { deep: 4, rows: [0.4, 3.4, 6.6, 9.8], cols: 4, lit: (r, c) => r === 2 && c === 2, balcony: (r, c) => r === 2 && c === 2, door: 1 }); chimney(-25, 11.4, -21, 1.6, OCHRE); chimney(-20, 11.6, -19, 1.4, OCHRE); chimney(8, 13.4, -22, 1.6, RED);
  // ---- where the canal bends, east: a house across the view
  turned = 1; d.at([20, 0, -33], [0, -Math.PI / 2, 0], () => house(-11, 11, 0, 1, 13.4, OCHRE, { rows: [0.4, 3.6, 7.4, 10.6], cols: 8, lit: (r, c) => (r === 1 && c > 1 && c < 5) || (r === 2 && c === 6), arch: (r) => r === 1, balcony: (r, c) => r === 1 && (c === 2 || c === 4), door: 3 }));
  // ---- and west, behind the bridge: a tall house on the next bend, the lamp of its landing under the arch
  turned = -1; d.at([-39.7, 0, -33], [0, Math.PI / 2, 0], () => house(-8.6, 8.6, 0, 1, 14.2, ROSE, { rows: [0.4, 3.6, 7.6, 11.0], cols: 6, lit: (r, c) => (r === 1 && (c === 1 || c === 2)) || (r === 2 && c === 4) || (r === 3 && c === 2), arch: (r) => r === 1 || r === 2, balcony: (r, c) => r === 1 && c === 2, door: 4 })); turned = 0; chimney(-44, 15.4, -30, 1.7, ROSE); chimney(-43.6, 15.4, -37, 1.5, ROSE);
  // the two flanks along the side canal: nobody built a whole wall without a window
  const flank = (x: number, z: number, s: 1 | -1, W: number, h: number, rows: number[], on: number) => d.at([x, 0, z], [0, s * Math.PI / 2, 0], () => { box(STONE, 0, WL - 0.6, 0, W, 1.7, 0.1); for (const [r, v] of rows.entries()) { if (r) box(STONE, 0, v - 0.62, 0, W, 0.12, 0.1); for (const [c, u] of [-W * 0.3, 0, W * 0.3].entries()) window_(u, v, r ? 0.9 : 0.7, r ? 1.6 : 1.0, { lit: r * 3 + c === on, shut: r > 0 }); } box(STONE, 0, h - 0.3, 0, W, 0.16, 0.24); });
  flank(-9.4, -44.7, -1, 8.6, 9.8, [0.5, 3.5, 7.0], 4); flank(-13.2, -45.4, 1, 8.6, 15.6, [0.5, 3.4, 6.8, 9.8, 12.8], 5);
  // ---- the bridge over the west end: one low arch of brick with a stone rail
  { const x0 = -35.5, x1 = -31.8, n = 10, zA = -40.2, zB = -24.6, top = (t: number) => 0.3 + Math.sin(Math.PI * t) * 1.9, und = (t: number) => -1.7 + Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.12) / 0.76))) * 3.0, Z = (t: number) => zA + (zB - zA) * t; for (let i = 0; i < n; i++) { const t = i / n, q = (i + 1) / n; d.quad('brick_c', [x1, und(q), Z(q)], [x1, und(t), Z(t)], [x1, top(t), Z(t)], [x1, top(q), Z(q)]); d.quad('brick_c', [x0, und(t), Z(t)], [x1, und(t), Z(t)], [x1, und(q), Z(q)], [x0, und(q), Z(q)]); d.quad(X.quay, [x0, top(q), Z(q)], [x1, top(q), Z(q)], [x1, top(t), Z(t)], [x0, top(t), Z(t)]); d.quad(STONE, [x1 + 0.04, top(q) - 0.12, Z(q)], [x1 + 0.04, top(t) - 0.12, Z(t)], [x1 + 0.04, top(t) + 0.06, Z(t)], [x1 + 0.04, top(q) + 0.06, Z(q)]); d.tube(IRON, [[x1 - 0.05, top(t) + 0.95, Z(t)], [x1 - 0.05, top(q) + 0.95, Z(q)]], 0.03, { seg: 5 }); for (let k = 0; k < 6; k++) { const m = t + (q - t) * k / 6; d.cyl(IRON, 0.011, 0.011, 0.95, [x1 - 0.05, top(m) + 0.47, Z(m)], { seg: 4, caps: false }); } } }
  // ---- the theatre's front on the water
  theatre(b, box, window_, wall); for (const i of [-2, -1, 0, 1, 2, 4]) gleam(-6.5 - i * 2.35, 4.2, FZ, 1.15);
  // ---- mooring posts, striped, leaning a little as they all do; lamps on brackets
  for (const [i, [x, z]] of ([[-16.4, -27.4], [-9.0, -28.3], [-4.0, -28.3], [0.4, -27.2], [-20.6, -37.6], [3.4, -37.8], [-7.4, -37.6]] as const).entries()) { const lean = [0.05, -0.04, 0.045, -0.05, 0.03, -0.06, 0.04][i], h = 4.4 + (i % 3) * 0.3; d.at([x, WL - 1.2, z], [lean, 0, -lean * 0.7], () => { for (let k = 0; k < 11; k++) d.cyl(k % 2 ? RED : STONE, 0.09, 0.095, h / 11, [0, (k + 0.5) * h / 11, 0], { seg: 8, caps: false }); d.lathe(X.gold, [[0.1, h], [0.12, h + 0.06], [0.05, h + 0.12], [0.09, h + 0.22], [0.001, h + 0.34]], [0, 0, 0], { seg: 8 }); }); }
}

/** Portico, piano nobile, cornice and pediment. The middle of the front is over the slip of the water gate. */
function theatre(b: LevelBuilder, box: (m: string, u: number, v: number, w: number, W: number, H: number, D: number) => void, window_: (u: number, v: number, W: number, H: number, o?: { lit?: boolean; arch?: boolean; balcony?: boolean }) => void, wall: (x: number, z: number, s: 1 | -1, fn: () => void) => void) {
  const d = b.detail, cx = -6.5, W = 22, H = 11.4, w2 = 2.9; // half the opening of the water gate
  // the wall itself, left and right of the gate and above it
  for (const [x0, x1, y0, y1] of [[cx - W / 2, DOOR - 0.5, WL - 0.6, H], [DOOR - 0.5, DOOR + 0.5, 0.92, H], [DOOR - 0.5, DOOR + 0.5, WL - 0.6, -1.2], [DOOR + 0.5, cx - w2, WL - 0.6, H], [cx + w2, cx + W / 2, WL - 0.6, H], [cx - w2, cx + w2, 1.5, H]] as const) d.quad(y0 > 1 ? X.stucco : X.canal, [x1, y0, FZ], [x0, y0, FZ], [x0, y1, FZ], [x1, y1, FZ], { tess: 2.5 });
  wall(cx, FZ, -1, () => {
    // rusticated ground floor in Istrian stone, courses 38 cm high
    for (let i = 0; i < 9; i++) { const y = WL - 0.4 + i * 0.4; const t = 0.12 + (i < 2 ? 0.08 : 0), ud = cx - DOOR, on = (a: number, c: number) => box(STONE, (a + c) / 2, y, 0, c - a, 0.37, t); on(-W / 2, -w2); if (y < -1.5 || y > 0.9) on(w2, W / 2); else { on(w2, ud - 0.56); on(ud + 0.56, W / 2); } }
    // the boatmen's door, beside the gate
    for (const q of [-1, 1]) box(STONE, cx - DOOR + q * 0.62, -1.2, 0, 0.2, 2.2, 0.24); box(STONE, cx - DOOR, 1.0, 0, 1.7, 0.2, 0.34); box(STONE, 0, 1.5, 0, w2 * 2, 0.34, 0.2); box(STONE, 0, 1.84, 0, W + 0.3, 0.26, 0.3);
    // steps of the landing on both sides of the gate, green at the foot
    for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { box(i < 2 ? 'waterline_concrete' : X.quay, q * LAND, WL - 0.55 + i * 0.17, 0, 3.6 - i * 0.12, 0.2, 3.0 - i * 0.4); b.clipBox([3.6 - i * 0.12, 0.2, 3.0 - i * 0.4], [cx - q * LAND, WL - 0.45 + i * 0.17, FZ - 1.5 + i * 0.2], 0, { surface: 'stone' }); }
    // portico: four columns in the water, a balcony on them
    for (const u of [-w2 - 0.45, -1.25, 1.25, w2 + 0.45]) { d.box(STONE, [0.72, 1.0, 0.72], [u, WL - 0.1, 2.6], { skip: 'ny' }); d.lathe(STONE, [[0.36, 0], [0.36, 0.08], [0.29, 0.16], [0.28, 0.9], [0.245, 2.55], [0.3, 2.62], [0.27, 2.7], [0.38, 2.86], [0.38, 2.95]], [u, WL + 0.4, 2.6], { seg: 14 }); d.box(STONE, [0.8, 0.12, 0.8], [u, WL + 3.4, 2.6]); }
    box(STONE, 0, WL + 3.46, 0, w2 * 2 + 1.9, 0.42, 3.05); box(STONE, 0, WL + 3.88, 0, w2 * 2 + 2.2, 0.12, 3.2); for (let i = 0; i < 19; i++) d.lathe(STONE, [[0.07, 0], [0.035, 0.12], [0.08, 0.42], [0.035, 0.7], [0.06, 0.8]], [-3.6 + i * 0.4, WL + 4.0, 3.0], { seg: 6, tess: 9 }); box(STONE, 0, WL + 4.8, 2.9, w2 * 2 + 2.1, 0.14, 0.22); for (const q of [-1, 1]) { box(STONE, q * 3.85, WL + 4.0, 0, 0.24, 0.94, 3.1); }
    // great windows, engaged columns between them
    for (let i = -4; i <= 4; i++) { const u = i * 2.35; window_(u, 2.7, 1.15, 2.6, { lit: Math.abs(i) < 3 || i === 4, arch: true, balcony: Math.abs(i) > 2 }); if (Math.abs(i) < 4) window_(u, 7.6, 0.95, 1.1, { lit: i === -2 }); }
    for (let i = -5; i < 5; i++) { const u = (i + 0.5) * 2.35; d.cyl(STONE, 0.17, 0.2, 4.0, [u, 4.35, 0.12], { seg: 10, caps: false }); box(STONE, u, 2.1, 0, 0.56, 0.3, 0.36); d.lathe(STONE, [[0.18, 0], [0.22, 0.08], [0.34, 0.4], [0.34, 0.46]], [u, 6.3, 0.12], { seg: 8 }); }
    box(STONE, 0, 6.76, 0, W + 0.2, 0.3, 0.4); box(STONE, 0, 7.06, 0, W + 0.4, 0.1, 0.58); box(STONE, 0, 9.5, 0, W + 0.2, 0.34, 0.3); for (let i = 0; i < 44; i++) box(STONE, -W / 2 + 0.25 + i * 0.5, 9.84, 0, 0.2, 0.2, 0.5); box(STONE, 0, 10.04, 0, W + 0.6, 0.2, 0.72); box(LEAD, 0, 10.24, 0, W + 0.6, 0.04, 0.74);
    // pediment with a lyre and two masks
    for (const q of [-1, 1]) { const P = (u: number, v: number, w: number): V3 => [q * u, v, w], f = (m: string, a: V3, c: V3, e: V3, g: V3) => (q > 0 ? d.quad(m, a, c, e, g) : d.quad(m, c, a, g, e)); f(X.stucco, P(0, 10.28, 0.2), P(5.4, 10.28, 0.2), P(5.4, 10.28, 0.2), P(0, 12.1, 0.2)); f(STONE, P(5.9, 10.28, 0.6), P(5.9, 10.5, 0.6), P(0, 12.45, 0.6), P(0, 12.15, 0.6)); f(LEAD, P(5.9, 10.5, 0.62), P(5.9, 10.5, 0), P(0, 12.45, 0), P(0, 12.45, 0.62)); }
    d.tube(X.gold, [[-0.32, 11.6, 0.3], [-0.5, 11.3, 0.3], [-0.3, 10.8, 0.3], [0, 10.66, 0.3], [0.3, 10.8, 0.3], [0.5, 11.3, 0.3], [0.32, 11.6, 0.3]], 0.05, { seg: 6 }); for (let i = -1; i <= 1; i++) d.cyl(X.gold, 0.012, 0.012, 0.75, [i * 0.12, 11.1, 0.3], { seg: 4 }); d.tube(X.gold, [[-0.36, 11.5, 0.3], [0.36, 11.5, 0.3]], 0.03, { seg: 5 });
    // lamps beside the gate: glass in bronze on a bracket; name over the portico
    for (const q of [-1, 1]) { d.tube(IRON, [[q * 4.6, 0.5, 0.12], [q * 4.6, 0.95, 0.5], [q * 4.6, 0.8, 0.8]], 0.03, { seg: 5 }); d.lathe('candle_wax#glow', [[0.1, 0], [0.17, 0.4], [0.02, 0.42]], [q * 4.6, 0.3, 0.8], { seg: 6 }); d.lathe(IRON, [[0.2, 0.4], [0.05, 0.6], [0.001, 0.72]], [q * 4.6, 0.3, 0.8], { seg: 6 }); }
  });
}
