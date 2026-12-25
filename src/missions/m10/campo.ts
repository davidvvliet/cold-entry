/**
 * Life on the canal, realistic picture only: doors on the water that stand deep in their stone, and at both ends of the bridge a landing with the house behind it, so that it leads somewhere.
 * Everything here is seen from across the water or from the bridge; nobody walks on it.
 */
import type { Kit } from '../../core/hd/fitout';
import type { Front } from '../../core/hd/fronts';
import { litWindow } from '../../core/hd/gala';
import { MeshBuilder, type Mat, type V2, type V3 } from '../../core/mesh';
import { FRONTS, LIT, WL } from './canal';
import { T, X } from './kit';

const STONE = T('istria', 'marble_wall'), OFF = T('canal_window', 'glass_dark'), SHUT = T('canal_shutter', 'castle_wood_c'), OCHRE = T('canal_ochre', 'plaster_cracked'), ROSE = T('canal_rose', 'plaster_cracked_c'), WET = 'canal_steps_low', IRON = 'rust_metal', BLACK = 'suit_black', BRASS = 'brass', TILES = 'coach_tiles', WOOD = 'castle_wood_b';
const P0 = MeshBuilder.prototype, dice = (n: number) => { const x = Math.sin(n * 91.7 + 5.3) * 43758.5453; return x - Math.floor(x); };
type Box = { bevel?: number; tint?: number; rot?: V3; skip?: string };
/** Box by its middle and foot, in the frame of a wall: u right, v up, w out. */
const block = (m: MeshBuilder, mat: Mat, u: number, v: number, w: number, W: number, H: number, D: number, o: Box = {}) => m.box(mat, [W, H, D], [u, v + H / 2, w + D / 2], { tess: 99, bevel: 0.01, ...o });
const quad = (m: MeshBuilder, mat: Mat, p: [V3, V3, V3, V3], uv?: [V2, V2, V2, V2], tint = 1) => P0.quad.call(m, mat, ...p, { uv, tint, tess: 99 });
const tube = (m: MeshBuilder, mat: Mat, p: V3[], r: number, seg = 7, tint = 1) => P0.tube.call(m, mat, p, r, { seg, tint });
const knob = (m: MeshBuilder, mat: Mat, u: number, v: number, w: number, prof: V2[], seg = 10, tint = 1) => m.at([u, v, w], [Math.PI / 2, 0, 0], () => P0.lathe.call(m, mat, prof, [0, 0, 0], { seg, tint, tess: 99 }));

/** A door for boats: case of cut stone, 26 cm deep, two leaves of green planks with long hinges, a ring to knock with. `u`: middle, foot on the uppermost step. */
export function waterDoor(m: MeshBuilder, u: number, n: number) {
  const y = WL + 0.26, H = 2.67, r = 0.74, out = 0.48, leaf = 0.215;
  for (const q of [-1, 1]) { let v = y; for (const [i, h] of [0.62, 1.12, 0.93].entries()) { block(m, STONE, u + q * (r + 0.13 - (i === 0 ? -0.015 : 0)), v, 0.02, 0.26 + (i === 0 ? 0.03 : 0), h - 0.005, out + (i === 0 ? 0.02 : 0) - 0.02, { bevel: 0.014, tint: 0.8 + dice(n * 7 + i + q) * 0.2 }); v += h; } }
  block(m, STONE, u, y + H, 0.02, 2.2, 0.27, out + 0.03, { bevel: 0.014, tint: 0.9 }); block(m, STONE, u, y + H - 0.03, 0.05, 0.26, 0.33, out + 0.05, { bevel: 0.016, tint: 0.98 }); block(m, STONE, u, y + H + 0.27, 0.02, 2.32, 0.075, out + 0.11, { bevel: 0.02, tint: 0.95 });
  for (const q of [-1, 1]) { const a = u + (q < 0 ? -r : 0.004), b = u + (q < 0 ? -0.004 : r), U = q < 0 ? [0, 0.62] : [0.98, 0.36]; quad(m, X.gate, [[a, y, leaf], [b, y, leaf], [b, y + H, leaf], [a, y + H, leaf]], [[U[0], 0], [U[1], 0], [U[1], 1], [U[0], 1]], 0.95);
    for (const v of [0.185, 0.532, 0.863]) { const x = u + q * (r - 0.35); block(m, IRON, x, y + v * H, leaf + 0.001, 0.66, 0.062, 0.009, { bevel: 0.003, tint: 0.55 }); for (let i = 0; i < 4; i++) knob(m, IRON, x + (i - 1.5) * 0.17, y + v * H + 0.031, leaf + 0.01, [[0.014, 0], [0.01, 0.006], [0.0004, 0.008]], 7, 0.5); }
    // stile where the leaves meet, a ring on its plate
    if (q > 0) { block(m, WOOD, u, y + 0.02, leaf, 0.075, H - 0.03, 0.022, { bevel: 0.004, tint: 0.5 }); continue; } knob(m, IRON, u - 0.16, y + 1.32, leaf, [[0.045, 0], [0.04, 0.006], [0.012, 0.01], [0.0004, 0.02]], 14, 0.6); tube(m, IRON, Array.from({ length: 15 }, (_, i): V3 => { const t = i / 14 * Math.PI * 2; return [u - 0.16 + Math.sin(t) * 0.055, y + 1.262 + Math.cos(t) * 0.055, leaf + 0.022]; }), 0.0065, 7, 0.6); }
  // who lives here: bells in a brass plate, a slot for letters, both on the wall beside the case
  const s = n % 2 ? 1 : -1, bx = u + s * 1.32; block(m, BRASS, bx, y + 1.36, 0.008, 0.11, 0.17 + 0.05 * (n % 3), 0.012, { bevel: 0.004, tint: 0.8 }); for (let i = 0; i < 2 + n % 3; i++) { knob(m, 'plastic_cream', bx + 0.03, y + 1.405 + i * 0.05, 0.02, [[0.011, 0], [0.01, 0.004], [0.0004, 0.006]], 10); quad(m, 'paper_form', [[bx - 0.045, y + 1.392 + i * 0.05, 0.0206], [bx + 0.01, y + 1.392 + i * 0.05, 0.0206], [bx + 0.01, y + 1.418 + i * 0.05, 0.0206], [bx - 0.045, y + 1.418 + i * 0.05, 0.0206]], [[0.1, 0.1], [0.3, 0.1], [0.3, 0.2], [0.1, 0.2]]); }
  if (n % 3 !== 1) { block(m, n % 3 ? 'painted_metal_red' : 'painted_metal_grey', bx, y + 0.92, 0.008, 0.26, 0.34, 0.1, { bevel: 0.012, tint: 0.7 }); block(m, BLACK, bx, y + 1.17, 0.1075, 0.19, 0.022, 0.002, { bevel: 0 }); block(m, n % 3 ? 'painted_metal_red' : 'painted_metal_grey', bx, y + 1.193, 0.105, 0.22, 0.014, 0.018, { bevel: 0.004, tint: 0.8 }); }
}

/** Head of a Venetian window: a pointed arch whose sides swing back outwards before they meet. s: 0 in the middle, 1 at the springing. */
const ogee = (s: number) => 0.74 * Math.sqrt(Math.max(0, 1 - s * s)) + 0.26 * Math.exp(-s / 0.15);
/** Two such windows side by side on one slim column, in a flat frame of stone. */
function gothicPair(m: MeshBuilder, f: Front, u: number, v: number, lit: [boolean, boolean]) {
  const r = 0.4, H = 1.55, A = 0.78, t = 0.13, d = 0.17, gap = 0.98; f.holes.push([u - gap / 2 - r, v, u + gap / 2 + r, v + H + A]); f.stone.push([u - gap / 2 - r - 0.22, v - 0.3, u + gap / 2 + r + 0.22, v + H + A + 0.42]);
  block(m, STONE, u, v - 0.16, 0, gap + 2 * r + 0.62, 0.15, 0.28, { bevel: 0.016, tint: 0.95 }); for (const q of [-1, 0, 1]) block(m, STONE, u + q * (gap / 2 + r - 0.05), v - 0.34, 0, 0.12, 0.18, 0.2, { tint: 0.85 }); f.sills.push([u, v - 0.16, gap + 2 * r + 0.6]);
  for (const [k, c] of [u - gap / 2, u + gap / 2].entries()) {
    const on = lit[k], n = 9, P = (s: number, e: number): V2 => [c + s * (r + e), v + H + ogee(Math.abs(s)) * (A + e * 1.6)]; const mat = on ? LIT : OFF, uv = (x: number, y: number): V2 => [0.5 + (x - c) / r * 0.42, 0.04 + (y - v) / (H + A) * 0.92];
    quad(m, mat, [[c - r, v, 0.012], [c + r, v, 0.012], [c + r, v + H, 0.012], [c - r, v + H, 0.012]], [uv(c - r, v), uv(c + r, v), uv(c + r, v + H), uv(c - r, v + H)]);
    for (let i = -n; i < n; i++) { const a = P(i / n, 0), b = P((i + 1) / n, 0), A1 = P(i / n, t), B1 = P((i + 1) / n, t), tint = 0.92 + 0.08 * dice(i + k * 30); quad(m, mat, [[a[0], v + H, 0.012], [b[0], v + H, 0.012], [b[0], b[1], 0.012], [a[0], a[1], 0.012]], [uv(a[0], v + H), uv(b[0], v + H), uv(b[0], b[1]), uv(a[0], a[1])]);
      const S = (p: V2, w: number): V3 => [p[0], p[1], w], M = (p: V2): V2 => [p[0] / 1.8, p[1] / 1.8]; quad(m, STONE, [S(a, d), S(b, d), S(B1, d), S(A1, d)], [M(a), M(b), M(B1), M(A1)], tint); quad(m, STONE, [S(a, 0), S(b, 0), S(b, d), S(a, d)], [M(a), M(b), [b[0] / 1.8, b[1] / 1.8 + 0.09], [a[0] / 1.8, a[1] / 1.8 + 0.09]], tint * 0.8); quad(m, STONE, [S(A1, d), S(B1, d), S(B1, 0), S(A1, 0)], [M(A1), M(B1), [B1[0] / 1.8, B1[1] / 1.8 + 0.09], [A1[0] / 1.8, A1[1] / 1.8 + 0.09]], tint * 1.05); }
    // finial on the point, casements behind
    const top = v + H + A + t * 1.6; m.at([c, top - 0.02, d * 0.6], [0, 0, 0], () => P0.lathe.call(m, STONE, [[0.03, 0], [0.022, 0.05], [0.055, 0.1], [0.05, 0.14], [0.012, 0.21], [0.0005, 0.24]], [0, 0, 0], { seg: 10, tess: 99 }));
    for (const x of [-r + 0.02, 0, r - 0.02]) block(m, WOOD, c + x, v, 0.014, x ? 0.045 : 0.06, H + (x ? 0.02 : A * 0.9), 0.04, { bevel: 0, tint: 0.6 }); for (const y of [0, 0.42, 0.84, 1.26, H - 0.03]) block(m, WOOD, c, v + y, 0.014, r * 2, 0.028, 0.03, { bevel: 0, tint: 0.6 });
  }
  for (const q of [-1, 1]) block(m, STONE, u + q * (gap / 2 + r + t / 2), v - 0.01, 0, t, H + 0.02, d, { bevel: 0.008, tint: 0.92 });
  P0.lathe.call(m, STONE, [[0.085, 0], [0.085, 0.05], [0.062, 0.09], [0.055, 0.13], [0.05, H - 0.24], [0.062, H - 0.22], [0.05, H - 0.19], [0.095, H - 0.06], [0.105, H], [0.0005, H]], [u, v, 0.1], { seg: 14, tess: 99 });
}
/** Window with a straight lintel; open shutters or closed ones. */
function plain(m: MeshBuilder, f: Front, u: number, v: number, W: number, H: number, o: { lit?: number; shut?: 'open' | 'closed'; n: number }) {
  f.holes.push([u - W / 2 - 0.05, v, u + W / 2 + 0.05, v + H]); f.stone.push([u - W / 2 - 0.16, v - 0.16, u + W / 2 + 0.16, v + H + 0.24], [u - W / 2 - 0.25, v - 0.16, u + W / 2 + 0.25, v - 0.02]); f.sills.push([u, v - 0.16, W + 0.5]); f.faces!.push({ r: [u - W / 2 - 0.18, v + H, u + W / 2 + 0.18, v + H + 0.18], out: 0.19, is: 'soot' });
  quad(m, o.lit === undefined ? OFF : LIT, [[u - W / 2, v, 0.012], [u + W / 2, v, 0.012], [u + W / 2, v + H, 0.012], [u - W / 2, v + H, 0.012]], [[0, 0], [1, 0], [1, 1], [0, 1]]); if (o.lit !== undefined) m.at([u, v, 0.012], [0, 0, 0], () => litWindow(m, W, H, false, o.lit!, true, (o.n % 2 ? 'curtain_red' : 'curtain_green') + '#glow0.3', LIT, o.n));
  for (const q of [-1, 1]) block(m, STONE, u + q * (W / 2 + 0.08), v - 0.02, 0, 0.16, H + 0.02, 0.17, { tint: 0.85 + 0.12 * dice(o.n + q) }); block(m, STONE, u, v - 0.16, 0, W + 0.5, 0.14, 0.26, { bevel: 0.014 }); block(m, STONE, u, v + H, 0, W + 0.36, 0.18, 0.19, { tint: 0.92 }); block(m, STONE, u, v + H + 0.18, 0, W + 0.48, 0.06, 0.27, { bevel: 0.014 });
  if (o.shut) for (const q of [-1, 1]) { const c = o.shut === 'closed' ? u + q * W / 4 : u + q * (W * 0.75 + 0.18), w = o.shut === 'closed' ? 0.1 : 0.04; if (o.shut === 'open') f.holes.push([c - W / 4, v, c + W / 4, v + H]); quad(m, SHUT, [[c - W / 4 + 0.004, v + 0.01, w + 0.03], [c + W / 4 - 0.004, v + 0.01, w + 0.03], [c + W / 4 - 0.004, v + H - 0.01, w + 0.03], [c - W / 4 + 0.004, v + H - 0.01, w + 0.03]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (const x of [-1, 1]) block(m, SHUT, c + x * (W / 4 - 0.035), v + 0.01, w, 0.06, H - 0.02, 0.042, { bevel: 0.004 }); for (const y of [0.01, H / 2 - 0.03, H - 0.08]) block(m, SHUT, c, v + y, w, W / 2 - 0.02, 0.07, 0.04, { bevel: 0.004 }); }
}
/** Closed for the night: a shutter of rolled steel in its rails, the box above it, a board with nothing left on it, the awning wound up. */
function shop(m: MeshBuilder, f: Front, u: number, y: number) {
  const W = 2.3, H = 2.25; f.holes.push([u - W / 2 - 0.2, y, u + W / 2 + 0.2, y + H + 0.85]); for (const q of [-1, 1]) block(m, STONE, u + q * (W / 2 + 0.12), y, 0, 0.24, H + 0.02, 0.16, { tint: 0.88 }); block(m, STONE, u, y + H + 0.02, 0, W + 0.6, 0.12, 0.2, { bevel: 0.014 }); block(m, STONE, u, y - 0.02, 0, W, 0.14, 0.2, { tint: 0.8 });
  const n = 26, h = (H - 0.12) / n; for (let i = 0; i < n; i++) { const a = y + 0.12 + i * h, z = [0.03, 0.044, 0.05, 0.044, 0.03]; for (let k = 0; k < 4; k++) quad(m, 'galvanised', [[u - W / 2, a + h * k / 4, z[k]], [u + W / 2, a + h * k / 4, z[k]], [u + W / 2, a + h * (k + 1) / 4, z[k + 1]], [u - W / 2, a + h * (k + 1) / 4, z[k + 1]]], [[0, (a + h * k / 4) / 1.5], [W / 1.5, (a + h * k / 4) / 1.5], [W / 1.5, (a + h * (k + 1) / 4) / 1.5], [0, (a + h * (k + 1) / 4) / 1.5]], [0.62, 0.8, 0.95, 0.75][k]); }
  for (const q of [-1, 1]) block(m, IRON, u + q * (W / 2 - 0.02), y + 0.1, 0.02, 0.045, H - 0.1, 0.05, { bevel: 0.004, tint: 0.6 }); block(m, IRON, u, y + 0.1, 0.046, W - 0.06, 0.05, 0.016, { bevel: 0.004, tint: 0.7 }); block(m, 'painted_metal_grey', u, y + 0.14, 0.06, 0.09, 0.06, 0.03, { tint: 0.6 });
  block(m, WOOD, u, y + H + 0.16, 0.02, W + 0.3, 0.46, 0.05, { bevel: 0.008, tint: 0.55 }); for (const v of [0.18, 0.575]) block(m, WOOD, u, y + H + v, 0.05, W + 0.34, 0.045, 0.045, { bevel: 0.01, tint: 0.75 });
  const z = 0.24, v = y + H + 0.74; m.at([u, v, z], [0, 0, Math.PI / 2], () => P0.cyl.call(m, 'canvas_olive', 0.075, 0.075, W + 0.1, [0, 0, 0], { seg: 12 })); quad(m, 'canvas_olive', [[u - W / 2 - 0.05, v - 0.27, z + 0.075], [u + W / 2 + 0.05, v - 0.27, z + 0.075], [u + W / 2 + 0.05, v, z + 0.075], [u - W / 2 - 0.05, v, z + 0.075]], undefined, 1); for (const q of [-1, 1]) { block(m, IRON, u + q * (W / 2 + 0.1), v - 0.1, 0, 0.05, 0.2, z + 0.03, { tint: 0.5 }); tube(m, IRON, [[u + q * (W / 2 + 0.1), v - 0.05, z], [u + q * (W / 2 + 0.13), v - 0.75, 0.09]], 0.011, 6, 0.5); }
}
/** A shrine as they hang on every second corner: little gable, a picture behind glass, dried flowers and a light that somebody looks after. */
export function shrine(m: MeshBuilder, u: number, v: number) {
  block(m, STONE, u, v, 0, 0.62, 0.09, 0.22, { bevel: 0.02 }); for (const q of [-1, 1]) { block(m, STONE, u + q * 0.06, v - 0.16, 0, 0.09, 0.16, 0.13, { bevel: 0.014, tint: 0.85 }); block(m, STONE, u + q * 0.23, v + 0.09, 0, 0.075, 0.62, 0.13, { bevel: 0.01 }); } block(m, STONE, u, v + 0.71, 0, 0.62, 0.07, 0.19, { bevel: 0.016 });
  const y = v + 0.78, S = (x: number, h: number, w: number): V3 => [u + x, y + h, w]; m.tri(STONE, S(-0.31, 0, 0.17), S(0.31, 0, 0.17), S(0, 0.23, 0.17)); for (const q of [-1, 1]) m.at([u + q * 0.155, y + 0.125, 0.1], [0, 0, -q * 0.638], () => m.box(STONE, [0.42, 0.035, 0.22], [0, 0, 0], { bevel: 0.008, tess: 99 }));
  block(m, 'painted_metal_blue', u, v + 0.09, 0.004, 0.4, 0.62, 0.012, { bevel: 0, tint: 0.45 }); quad(m, 'painting_c', [[u - 0.13, v + 0.17, 0.02], [u + 0.13, v + 0.17, 0.02], [u + 0.13, v + 0.6, 0.02], [u - 0.13, v + 0.6, 0.02]], [[0.35, 0.2], [0.6, 0.2], [0.6, 0.8], [0.35, 0.8]], 0.8); for (const x of [-1, 1]) block(m, BRASS, u + x * 0.14, v + 0.16, 0.018, 0.016, 0.45, 0.012, { bevel: 0.003 }); for (const h of [0.155, 0.6]) block(m, BRASS, u, v + h, 0.018, 0.296, 0.016, 0.012, { bevel: 0.003 });
  P0.lathe.call(m, 'hull_red#glow0.9', [[0.02, 0], [0.032, 0.02], [0.034, 0.075], [0.026, 0.08]], [u - 0.1, v + 0.092, 0.13], { seg: 12, tess: 99 }); P0.lathe.call(m, 'candle_wax#glow1', [[0.012, 0], [0.012, 0.03], [0.0004, 0.05]], [u - 0.1, v + 0.1, 0.13], { seg: 8, tess: 99 }); P0.lathe.call(m, STONE, [[0.022, 0], [0.034, 0.03], [0.02, 0.075], [0.026, 0.09]], [u + 0.1, v + 0.092, 0.13], { seg: 10, tess: 99 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9, l = 0.09 + 0.05 * dice(i); tube(m, 'grass_dead', [[u + 0.1, v + 0.17, 0.13], [u + 0.1 + Math.cos(a) * l * 0.5, v + 0.17 + l, 0.13 + Math.sin(a) * 0.03]], 0.004, 4); }
}

/** The end of the bridge: quay, plinth, house. `flush`: the house stands in the water and the bridge lands at its wall (behind z -24.58 there is no air box, so nothing there would be drawn or lit). s 1: the house looks to +z. `c`: middle of its front, `W` its width, `B`: where the bridge lands, u from the middle, `a`..`e`: the quay, u. */
function landing(k: Kit, s: 1 | -1, c: number, z: number, W: number, a: number, e: number, col: Mat, h: number, build: (m: MeshBuilder, f: Front, y: number) => void, flush = false): Front {
  const { m } = k, y = 0.3, deep = flush ? -0.03 : 2.6, f: Front = { at: [c, 0, z - s * deep], yaw: s > 0 ? 0 : Math.PI, w: W, foot: flush ? 0.02 : y + 0.62, top: h - 0.3, plaster: true, holes: [], stone: [], sills: [], ledges: [h - 0.3, 3.62], faces: [] };
  m.at(f.at, [0, f.yaw, 0], () => {
    m.quad(col, [-W / 2, flush ? 0 : y, 0], [W / 2, flush ? 0 : y, 0], [W / 2, h, 0], [-W / 2, h, 0], { uv: undefined, tess: 1.5 });
    if (flush) for (const q of [-1, 1]) { const p: [V3, V3, V3, V3] = [[q * W / 2, -0.1, 0], [q * W / 2, -0.1, -0.045], [q * W / 2, h, -0.045], [q * W / 2, h, 0]]; m.quad(col, ...(q > 0 ? p : [p[1], p[0], p[3], p[2]]) as [V3, V3, V3, V3], { tess: 99 }); }
    // plinth, string course, eaves on their beams, gutter with its pipe, tiles
    for (let u = -W / 2, i = 0; u < W / 2 - 0.05; i++) { const l = Math.min(W / 2 - u, 0.8 + dice(i + c) * 0.5); block(m, STONE, u + l / 2, flush ? -0.12 : y, 0, l - 0.006, flush ? 0.16 : 0.6, flush ? 0.12 : 0.05, { bevel: 0.01, tint: 0.72 + dice(i * 3 + c) * 0.2 }); u += l; }
    for (let u = -W / 2, i = 0; u < W / 2 - 0.05; i++) { const l = Math.min(W / 2 - u, 1.1 + dice(i + 9) * 0.7); block(m, STONE, u + l / 2, 3.62, 0, l - 0.005, 0.13, 0.13, { bevel: 0.012, tint: 0.82 + dice(i * 5) * 0.16 }); block(m, STONE, u + l / 2, h - 0.3, 0, l - 0.005, 0.15, 0.24, { bevel: 0.016, tint: 0.85 + dice(i * 7) * 0.14 }); u += l; } f.stone.push([-W / 2, 3.62, W / 2, 3.75]); f.faces!.push({ r: [-W / 2, 3.62, W / 2, 3.75], out: 0.13, is: 'soot' }, { r: [-W / 2, h - 0.3, W / 2, h - 0.15], out: 0.24, is: 'soot' }, flush ? { r: [-W / 2, -0.12, W / 2, 0.04], out: 0.12, is: 'edge' } : { r: [-W / 2, y + 0.02, W / 2, y + 0.58], out: 0.05, is: 'soot' });
    for (let u = -W / 2 + 0.3; u < W / 2; u += 0.62) block(m, WOOD, u, h - 0.14, 0, 0.1, 0.13, 0.55, { bevel: 0.006, tint: 0.55 }); block(m, WOOD, 0, h, 0, W, 0.035, 0.62, { bevel: 0, tint: 0.6 }); tube(m, 'galvanised', [[-W / 2, h + 0.03, 0.69], [W / 2, h + 0.03, 0.69]], 0.062, 10, 0.8);
    const top: [V3, V3, V3, V3] = [[-W / 2, h + 0.05, 0.66], [W / 2, h + 0.05, 0.66], [W / 2, h + 2.0, -4.2], [-W / 2, h + 2.0, -4.2]]; m.quad(TILES, ...top, { tess: 2 }); const px = a + 0.35; tube(m, 'galvanised', [[px, h + 0.0, 0.66], [px, h - 0.42, 0.1], [px, flush ? 0.1 : y + 0.25, 0.1], [px, flush ? 0.04 : y + 0.12, 0.2]], 0.045, 9, 0.8); for (const q of [1.6, 4.4, 7.2]) block(m, IRON, px, y + q, 0, 0.12, 0.03, 0.15, { bevel: 0.004, tint: 0.5 }); f.pipes = [px];
    // the ground in front of it, the edge of the quay in long stones, its wall down into the water
    if (!flush) { m.quad(X.quay, [a - 2.2, y, deep - 0.4], [e, y, deep - 0.4], [e, y, 0], [a - 2.2, y, 0], { uv: [[a / 2, 0], [e / 2, 0], [e / 2, 1.1], [a / 2, 1.1]], tess: 1.5 }); for (let u = a, i = 0; u < e - 0.05; i++) { const l = Math.min(e - u, 1.2 + dice(i + 31) * 0.6); block(m, STONE, u + l / 2, y - 0.22, deep - 0.42, l - 0.006, 0.226, 0.47, { bevel: 0.022, tint: 0.85 + dice(i * 3 + 2) * 0.2 }); u += l; } }
    const D = flush ? 0.08 : deep; for (const [mat, lo, hi] of [[WET, WL - 0.4, WL + 0.8], [X.quay, WL + 0.8, flush ? -0.1 : y - 0.2]] as const) quad(m, mat, [[a, lo, D], [e, lo, D], [e, hi, D], [a, hi, D]], [[a / 2, (lo - WL) / 2], [e / 2, (lo - WL) / 2], [e / 2, (hi - WL) / 2], [a / 2, (hi - WL) / 2]]);
    // iron rings to tie a boat to
    if (!flush) for (const u of [a + 1.1, e - 0.8]) { knob(m, IRON, u, y - 0.45, deep, [[0.05, 0], [0.045, 0.012], [0.015, 0.02], [0.0004, 0.05]], 12, 0.55); tube(m, IRON, Array.from({ length: 17 }, (_, i): V3 => { const t = i / 16 * Math.PI * 2; return [u + Math.sin(t) * 0.085, y - 0.54 + Math.cos(t) * 0.085, deep + 0.035]; }), 0.011, 7, 0.55); }
    build(m, f, y);
  }); return f;
}
/** Door to a stair, round arch, two steps, a lamp bracket without a lamp in it. */
function streetDoor(m: MeshBuilder, f: Front, u: number, y: number, dark = false) {
  const r = dark ? 0.8 : 0.5, H = dark ? 2.1 : 2.0, t = 0.2, d = dark ? 0.12 : 0.24, n = 12; f.holes.push([u - r - t, y, u + r + t, y + H + r + t]);
  const P = (R: number, i: number): V2 => { const a = Math.PI * i / n; return [u + Math.cos(a) * R, y + H + Math.sin(a) * R]; }, S = (p: V2, w: number): V3 => [p[0], p[1], w], M = (p: V2): V2 => [p[0] / 1.8, p[1] / 1.8], side = (p: V2, q: V2): [V2, V2, V2, V2] => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) / 1.8, o = p[0]; return [[o, 0], [o, d / 1.8], [o + l, d / 1.8], [o + l, 0]]; };
  for (const q of [-1, 1]) { let v = y; for (const [i, h] of [0.55, 0.75, H - 1.3].entries()) { block(m, STONE, u + q * (r + t / 2), v, 0, t + (i % 2 ? 0 : 0.05), h - 0.005, d, { bevel: 0.012, tint: 0.8 + 0.18 * dice(i + q + u) }); v += h; } }
  for (let i = 0; i < n; i++) { const a = P(r, i), b = P(r, i + 1), A = P(r + t, i), B = P(r + t, i + 1), tint = 0.82 + 0.2 * dice(i + u * 3); quad(m, STONE, [S(A, d), S(B, d), S(b, d), S(a, d)], [M(A), M(B), M(b), M(a)], tint); quad(m, STONE, [S(B, 0), S(B, d), S(A, d), S(A, 0)], side(B, A), tint); quad(m, STONE, [S(a, 0), S(a, d), S(b, d), S(b, 0)], side(a, b), tint * 0.75);
    if (dark) quad(m, BLACK, [S([u, y + H], 0.011), S(a, 0.011), S(b, 0.011), S([u, y + H], 0.011)], undefined, 0.12); else quad(m, OFF, [S([u, y + H], 0.03), S(a, 0.03), S(b, 0.03), S([u, y + H], 0.03)], [[0.5, 0.2], [0.5 + Math.cos(Math.PI * i / n) * 0.4, 0.2 + 0.3 * Math.sin(Math.PI * i / n)], [0.5 + Math.cos(Math.PI * (i + 1) / n) * 0.4, 0.2 + 0.3 * Math.sin(Math.PI * (i + 1) / n)], [0.5, 0.2]]); }
  if (dark) { quad(m, BLACK, [[u - r, y, 0.011], [u + r, y, 0.011], [u + r, y + H, 0.011], [u - r, y + H, 0.011]], undefined, 0.12); return; }
  block(m, WOOD, u, y, 0.02, r * 2, H, 0.045, { bevel: 0, tint: 0.55 }); for (const q of [-1, 1]) for (const [v0, v1] of [[0.18, 0.78], [0.9, 1.5], [1.6, H - 0.1]]) { block(m, WOOD, u + q * r / 2, y + v0, 0.065, r - 0.14, v1 - v0, 0.014, { bevel: 0.008, tint: 0.7 }); } block(m, WOOD, u, y, 0.065, 0.05, H, 0.022, { bevel: 0.004, tint: 0.6 }); block(m, STONE, u, y + H - 0.03, 0.02, r * 2, 0.07, 0.1, { bevel: 0.01 });
  knob(m, BRASS, u - 0.1, y + 1.04, 0.066, [[0.03, 0], [0.026, 0.008], [0.012, 0.02], [0.012, 0.035], [0.03, 0.05], [0.026, 0.07], [0.0004, 0.078]], 14, 0.8); block(m, STONE, u, y, 0, r * 2 + 0.7, 0.14, 0.42, { bevel: 0.016, tint: 0.9 });
}

/** Both landings. Returns their fronts, for the weather. */
export function landings(k: Kit): Front[] {
  const north = landing(k, 1, -36.325, -40.2, 10.65, -3.4, 5.3, OCHRE, 10.6, (m, f, y) => { // bridge lands at u 2.68
    shop(m, f, -1.1, y); streetDoor(m, f, 2.35, y); shrine(m, 1.0, y + 1.75); f.holes.push([0.6, y + 1.5, 1.4, y + 2.9]); plain(m, f, 4.3, y + 1.0, 0.7, 1.0, { n: 3 }); for (const x of [-0.24, 0, 0.24]) tube(m, IRON, [[4.3 + x, y + 0.98, 0.1], [4.3 + x, y + 2.02, 0.1]], 0.011, 6, 0.5); for (const v of [1.3, 1.7]) tube(m, IRON, [[3.96, y + v, 0.1], [4.64, y + v, 0.1]], 0.009, 6, 0.5);
    gothicPair(m, f, 1.9, 4.45, [true, false]); plain(m, f, -0.9, 4.5, 0.95, 1.7, { shut: 'open', n: 5 }); plain(m, f, 4.4, 4.5, 0.85, 1.7, { lit: 2, shut: 'open', n: 8 }); plain(m, f, -3.6, 4.5, 0.95, 1.7, { shut: 'closed', n: 9 }); for (const [i, u] of [-3.6, -0.9, 1.9, 4.4].entries()) plain(m, f, u, 7.9, 0.85, 1.45, { shut: i === 1 || i === 2 ? 'closed' : 'open', lit: i === 0 ? 4 : undefined, n: i + 20 });
  });
  const south = landing(k, -1, -35.8, -24.6, 11.6, -5.78, 5.78, ROSE, 9.4, (m, f, y) => { // bridge lands at u -2.15; a lane goes on under the house, its gate shut for the night
    streetDoor(m, f, -2.15, y, true); { const u = -2.15, r = 0.8, H = 2.1, w = 0.075; for (let i = -6; i <= 6; i++) { const x = i * 0.118, t = H + Math.sqrt(Math.max(0, r * r - x * x)) - 0.02; tube(m, IRON, [[u + x, y + 0.06, w], [u + x, y + t, w]], i ? 0.0085 : 0.014, 6, 0.55); } for (const v of [0.1, 1.05, H]) block(m, IRON, u, y + v, w - 0.02, r * 2, 0.04, 0.014, { bevel: 0.003, tint: 0.5 }); block(m, IRON, u + 0.1, y + 1.0, w - 0.01, 0.13, 0.17, 0.035, { bevel: 0.004, tint: 0.65 }); tube(m, IRON, [[u + 0.05, y + 1.13, w + 0.03], [u + 0.05, y + 1.13, w + 0.07], [u + 0.17, y + 1.12, w + 0.07]], 0.007, 6, 0.8); } plain(m, f, -4.7, y + 1.0, 0.75, 1.0, { n: 2, shut: 'closed' }); for (const u of [0.35, 2.5, 4.7]) { plain(m, f, u, y + 1.0, 0.75, 1.0, { n: 4 }); for (const x of [-0.25, 0, 0.25]) tube(m, IRON, [[u + x, y + 0.98, 0.1], [u + x, y + 2.02, 0.1]], 0.011, 6, 0.5); for (const v of [1.3, 1.7]) tube(m, IRON, [[u - 0.37, y + v, 0.1], [u + 0.37, y + v, 0.1]], 0.009, 6, 0.5); }
    for (const [i, u] of [-4.6, -2.15, 0.35, 2.75].entries()) { plain(m, f, u, 4.4, 0.9, 1.65, { shut: 'open', lit: i === 2 ? 1 : undefined, n: i + 30 }); plain(m, f, u, 7.0, 0.8, 1.2, { shut: i === 1 ? 'closed' : undefined, lit: i === 3 ? 3 : undefined, n: i + 41 }); }
  }, true);
  return [north, south];
}
/** Doors on the water, one for every front that has one. */
export function waterDoors(k: Kit) { FRONTS.forEach((f, n) => { if (f.door !== undefined) k.m.at(f.at, [0, f.yaw, 0], () => waterDoor(k.m, f.door!, n)); }); }
/** Washing on a line from house to house over the side canal, two rows. */
export function washing(k: Kit) {
  const { m } = k, hang = (x0: number, x1: number, y: number, z: number, seed: number) => { const L = x1 - x0, Y = (x: number) => y - 0.16 * (1 - ((x - x0) / L * 2 - 1) ** 2); tube(m, 'suit_black', Array.from({ length: 9 }, (_, i): V3 => { const x = x0 + L * i / 8; return [x, Y(x), z]; }), 0.004, 4); let x = x0 + 0.35, i = 0;
    while (x < x1 - 0.4) { const w = [0.85, 0.42, 0.42, 0.6, 0.3][Math.floor(dice(seed + i) * 5)], h = w > 0.8 ? 1.1 : w > 0.5 ? 0.75 : 0.5 + 0.2 * dice(i * 3 + seed), mat = ['bed_linen', 'banquet_cloth', 'bed_linen', 'curtain_red', 'curtain_green'][Math.floor(dice(seed * 3 + i * 7) * 5)]; if (x + w > x1 - 0.3) break; const nx = 8, ny = 6, sway = 0.05 + 0.06 * dice(i + seed), P = (a: number, b: number): V3 => [x + w * a + (b * 0.02) * Math.sin(a * 9), Y(x + w * a) - h * b, z + Math.sin(a * 11 + i) * 0.018 * (0.4 + b) + sway * b * b + 0.006];
      for (let p = 0; p < nx; p++) for (let q = 0; q < ny; q++) { const A = P(p / nx, (q + 1) / ny), B = P((p + 1) / nx, (q + 1) / ny), C = P((p + 1) / nx, q / ny), D = P(p / nx, q / ny), uv: [V2, V2, V2, V2] = [[p / nx * w, -(q + 1) / ny * h], [(p + 1) / nx * w, -(q + 1) / ny * h], [(p + 1) / nx * w, -q / ny * h], [p / nx * w, -q / ny * h]]; quad(m, mat, [A, B, C, D], uv, 0.9); quad(m, mat, [B, A, D, C].map(([a, b, c]) => [a, b, c - 0.003]) as [V3, V3, V3, V3], [uv[1], uv[0], uv[3], uv[2]], 0.8); }
      for (const a of [0.08, 0.92]) block(m, WOOD, x + w * a, Y(x + w * a) - 0.035, z - 0.006, 0.012, 0.06, 0.016, { bevel: 0.002, tint: 1.2 }); x += w + 0.08 + 0.12 * dice(i * 5 + seed); i++; } };
  hang(-13.15, -9.45, 6.35, -42.6, 3); hang(-13.15, -9.45, 6.1, -46.4, 11);
}
/** A flat work boat under its cover, tied to a post by the wall. */
export function boat(k: Kit, x: number, z: number, yaw: number) {
  const { m } = k, L = 6.2, B = 1.5, n = 18; m.at([x, WL, z], [0, yaw, 0.015], () => {
    const half = (t: number) => B / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 3.2)), 0.6), sheer = (t: number) => 0.34 + 0.2 * Math.pow(Math.abs(t * 2 - 1), 2.6), X_ = (t: number) => -L / 2 + L * t;
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; for (const q of [-1, 1]) { const p = (t: number, s: number): V3 => [X_(t), s ? sheer(t) : -0.12, q * half(t) * (s ? 1 : 0.8)], F: [V3, V3, V3, V3] = q > 0 ? [p(a, 0), p(b, 0), p(b, 1), p(a, 1)] : [p(b, 0), p(a, 0), p(a, 1), p(b, 1)], u = (t: number) => X_(t) / 1.6; quad(m, 'suit_black', F, undefined, 0.9); 
      const g = (t: number, o: number, h: number): V3 => [X_(t), sheer(t) + h, q * (half(t) + o)], G: [V3, V3, V3, V3] = [g(a, 0.02, -0.03), g(b, 0.02, -0.03), g(b, 0.02, 0.03), g(a, 0.02, 0.03)]; quad(m, WOOD, q > 0 ? G : [G[1], G[0], G[3], G[2]], [[u(a), 0], [u(b), 0], [u(b), 0.05], [u(a), 0.05]], 0.8);
      // the cover: over three hoops, tight between them, laced below the rail
      const w = 6, C = (t: number, s: number): V3 => { const hoop = 0.30 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.06) / 0.88))) * (0.86 + 0.14 * Math.abs(Math.cos(t * Math.PI * 4))), e = s / w; return [X_(t), sheer(t) + 0.035 + hoop * Math.cos(e * Math.PI / 2) - (s === w ? 0.13 : 0), q * (half(t) + 0.03) * Math.sin(Math.min(1, e * 1.12) * Math.PI / 2)]; };
      if (a > 0.05 && b < 0.95) for (let s = 0; s < w; s++) { const Q: [V3, V3, V3, V3] = [C(a, s + 1), C(b, s + 1), C(b, s), C(a, s)], uv: [V2, V2, V2, V2] = [[u(a), (s + 1) * 0.12], [u(b), (s + 1) * 0.12], [u(b), s * 0.12], [u(a), s * 0.12]]; quad(m, 'tarpaulin', q > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], q > 0 ? uv : [uv[1], uv[0], uv[3], uv[2]], 0.75 + 0.25 * dice(i)); } }
      if (a <= 0.05 || b >= 0.95) quad(m, WOOD, [[X_(a), sheer(a), half(a)], [X_(b), sheer(b), half(b)], [X_(b), sheer(b), -half(b)], [X_(a), sheer(a), -half(a)]], undefined, 0.7); }
    for (const q of [-1, 1]) block(m, WOOD, q * (L / 2 - 0.02), 0.1, -0.03, 0.05, 0.62, 0.06, { bevel: 0.008, tint: 0.6 }); tube(m, 'webbing', [[L / 2 - 0.3, 0.52, 0], [L / 2 + 0.3, 0.42, 0.08], [L / 2 + 0.75, 0.72, 0.2]], 0.013, 6);
  });
}
