/** One Round: the walls of the pen seen from the quay. Mass concrete of 1962, poured in lifts of ninety centimetres between boards, and what a yard has bolted to it since. */
import type { LevelBuilder } from '../../world/builder';
import { Pen, onWall, outside, part, type House, type Wall } from '../../world/outside';
import { CROWN, L1, SPRING } from './plan';

const C = 'pen_concrete', I = 'rust_metal', G = 'painted_metal_grey';
const RIBS = [-20.4, -10, 0, 10, 20];
/** Tray of perforated steel on brackets, five cables in it, some sagging between the irons. */
function tray(P: Pen, x0: number, x1: number, y: number) {
  const d = 0.26; for (const [z, h] of [[0.05, 0.055], [0.05 + d, 0.055]]) P.block('galvanised_b', x0, x1, y, y + h, z - 0.003, z, { own: true, ch: 0.001, skip: '' }); P.quad('galvanised_b', [x0, y, 0.05], [x1, y, 0.05], [x1, y, 0.05 + d], [x0, y, 0.05 + d], { own: true, tint: 0.7 }); P.quad('galvanised_b', [x0, y, 0.05 + d], [x1, y, 0.05 + d], [x1, y, 0.05], [x0, y, 0.05], { own: true, tint: 0.5 });
  const n = Math.round((x1 - x0) / 1.4); for (let i = 0; i <= n; i++) { const x = x0 + 0.06 + (x1 - x0 - 0.12) * i / n; P.bar(I, [x, y - 0.02, 0], [x, y - 0.02, d + 0.09], 0.04, 0.04); P.bar(I, [x, y - 0.26, 0.005], [x, y - 0.04, d], 0.03, 0.03); P.block(I, x - 0.05, x + 0.05, y - 0.32, y + 0.05, 0, 0.01, { own: true, ch: 0.002 }); }
  for (let k = 0; k < (P.fine ? 5 : 2); k++) { const r = P.fine ? 0.013 + 0.009 * P.h(k, 3) : 0.03, z = 0.09 + k * (P.fine ? 0.05 : 0.12), m = P.fine ? n * 2 : n, pts: [number, number, number][] = []; for (let i = 0; i <= m; i++) pts.push([x0 + (x1 - x0) * i / m, y + r + 0.006 + (i % 2 && P.fine ? 0.012 * P.h(i, k) : 0), z + (P.fine ? 0.018 * (P.h(k, i) - 0.5) : 0)]); P.tube(k === 2 ? 'painted_metal_grey_b' : 'plastic_black', pts, r, { seg: 6 }); }
}
/** Pilaster under a rib, a steel shoe where trucks would knock its corners off. */
function pilaster(w: Wall, x: number, top: number) {
  const { P } = w; if (!w.clear(x - 0.6, x + 0.6, 0, top)) return; P.block(C, x - 0.45, x + 0.45, 0, top, 0, 0.1, { ch: 0.018, skip: 'b' }); for (let y = 0.9; y < top - 0.3; y += 0.9) P.block(C, x - 0.45, x + 0.45, y - 0.007, y + 0.007, 0.1, 0.108, { ch: 0.003, tint: 0.8, flat: true });
  for (const q of [-1, 1]) P.block(I, q < 0 ? x - 0.456 : x + 0.385, q < 0 ? x - 0.385 : x + 0.456, 0, 1.25, 0, 0.107, { own: true, turn: true, ch: 0.004 }); part.washed(P, x, top, 0.8, 2.6, 'lime', { z: 0.104 });
}
/** Gate in the wall: angle iron let into its corners, a girder over it, buffers of rubber at the foot. */
const gate = (P: Pen, x0: number, x1: number, h: number) => { for (const q of [-1, 1]) { const a = q < 0 ? x0 - 0.1 : x1; P.block(I, a, a + 0.1, 0, h, 0, 0.012, { own: true, turn: true, ch: 0.003 }); for (let y = 0.3; y < h; y += 0.55) P.knob(I, [[0.018, 0], [0.016, 0.008], [0, 0.014]], a + 0.05, y, 0.012, { seg: 8 }); } };
const wall = (own: House['own'], sides: string): Partial<House> => ({ sides, lang: 'ru', stuff: { wall: C, stone: C, trim: G, iron: I, wood: 'castle_beam' }, poured: 0, plinth: { h: 0.2, out: 0.09, mat: 'concrete_stained_b', tint: 0.75 }, door: { head: 'steel' }, window: { head: 'beam', sill: 'sheet' }, wear: 0.75, moss: false, own });
const lines = (w: Wall, y: number) => { for (const [a, c] of w.free(y - 0.05, y + 0.05)) if (c - a > 0.4) w.P.block('plastic_cream', a, c, y, y + 0.07, 0, 0.0015, { flat: true, own: true, ch: 0, tint: 0.5 }); };
const HOUSES: Record<string, House> = {
  west: { box: [-13, 0, -30, -12.5, SPRING, 30], ...wall({ e: (w) => {
    const { P } = w, x = (z: number) => w.x(z); for (const z of RIBS) pilaster(w, x(z), SPRING - 0.5); lines(w, 1.42); tray(P, 0.4, 59.6, 5.75);
    gate(P, x(-12), x(-17.2), 3.3); part.sign(P, 'ru', 'slogan', x(-3.5), 6.35, 8.5, { tint: 0.75 }); part.number(P, 'ru', 22, x(-22.6), 2.1, 0.95, { tint: 0.7 }); part.number(P, 'ru', 24, x(6.9), 2.1, 0.95, { tint: 0.7 }); part.number(P, 'ru', 26, x(22), 3.1, 0.95, { tint: 0.7 });
    part.louvre(P, x(-14), 4.0, 1.1, 0.6); part.washed(P, x(-14), 3.98, 1, 1.1, 'rust'); part.cable(P, [[x(-9.0), 2.6], [x(-9.0), 5.6]], { r: 0.014 }); part.cable(P, [[x(-2.9), 2.45], [x(-2.9), 5.6]], { r: 0.012 }); part.cable(P, [[x(20.55), 1.75], [x(20.55), 5.6]], { r: 0.02 });
    for (const [z, y] of [[-26.5, 3.4], [4.2, 4.6], [12.2, 4.4], [24.8, 4.7]]) { part.anchor(P, x(z), y, 'plate'); part.washed(P, x(z), y - 0.1, 0.45, 1.5, 'rust'); }
  } }, 'e') } as House,
  east: { box: [12.5, 0, -30, 13, SPRING, 30], ...wall({ w: (w) => {
    const { P } = w, x = (z: number) => w.x(z); for (const z of RIBS) pilaster(w, x(z), SPRING - 0.5); lines(w, 1.42); tray(P, 0.4, 59.6, 5.75);
    gate(P, x(-18.8), x(-15.6), 3.0); part.sign(P, 'ru', 'smoke', x(-14.4), 2.2, 0.72, { tint: 0.85 }); part.sign(P, 'ru', 'volt', x(12.95), 1.95, 0.42, { tint: 0.85 }); part.number(P, 'ru', 32, x(-26.4), 2.1, 0.95, { tint: 0.7 }); part.number(P, 'ru', 34, x(6.4), 2.3, 0.95, { tint: 0.7 }); part.number(P, 'ru', 36, x(23.6), 2.1, 0.95, { tint: 0.7 });
    part.louvre(P, x(16.2), 3.55, 1.5, 0.7); part.washed(P, x(16.2), 3.52, 1.4, 1.3, 'rust'); part.cable(P, [[x(4.9), 2.65], [x(4.9), 5.6]], { r: 0.012 }); part.cable(P, [[x(21), 2.75], [x(21), 5.6]], { r: 0.012 }); part.cable(P, [[x(14.95), 2.4], [x(14.95), 5.6]], { r: 0.02 });
    for (const [z, y] of [[-24, 3.6], [-6.4, 4.7], [8.6, 4.6], [26.4, 4.4]]) { part.anchor(P, x(z), y, 'plate'); part.washed(P, x(z), y - 0.1, 0.45, 1.5, 'rust'); }
  } }, 'w') } as House,
  south: { box: [-12.5, 0, -30.5, 12.5, SPRING, -30], ...wall({ s: (w) => { const { P } = w; lines(w, 1.42); tray(P, 0.5, 24.5, 5.75); for (const x of [6.2, 12.5, 18.8]) pilaster(w, x, SPRING); part.sign(P, 'ru', 'smoke', 9.2, 2.1, 0.8, { tint: 0.85 }); } }, 's') } as House,
  // the control cabin on its legs: pressed sheet between angles, a roof one can stand on, blinds against the lamps
  cabin: { box: [7.2, L1 - 0.25, -7.2, 11.09, 5.55, -2.4], sides: 'nsw', lang: 'ru', stuff: { wall: 'corrugated_c', trim: 'painted_metal_grey_b', iron: I, tin: 'galvanised_b', stone: G }, corner: { kind: 'pier', w: 0.09, out: 0.02, mat: G }, splash: false, wear: 0.7,
    bands: [{ y: 0, h: 0.2, out: 0.05, mat: G }, { y: 2.68, h: 0.17, out: 0.07, mat: G }], own: { w: ({ P }) => { part.number(P, 'ru', 1, 4.35, 2.1, 0.42, { tint: 0.8 }); part.cable(P, [[0.25, 0.25], [0.25, 2.65]], { r: 0.014 }); }, s: ({ P }) => { part.louvre(P, 3.2, 1.85, 0.46, 0.4); } },
    crown: (P) => { P.box('painted_metal_grey_b', [4.25, 0.07, 5.1], [9.1, 5.6, -4.8], { bevel: 0.01 }); P.box(G, [0.8, 0.42, 0.6], [9.9, 5.84, -3.6], { own: true, bevel: 0.012 }); P.pot('galvanised_b', [[0.11, 0], [0.11, 0.55], [0.2, 0.58], [0.02, 0.7]], [8.1, 5.63, -5.9], { seg: 14 }); for (const x of [7.4, 8.2, 9, 9.8, 10.6]) P.bar(G, [x, 5.52, -7.25], [x, 5.52, -2.35], 0.05, 0.05); } },
};
export function outsides(b: LevelBuilder) {
  outside(b, HOUSES); const P = new Pen(b.outer, b.outerFlat);
  // the vault: a ridge where two boards of the centring met, lime where water finds them
  const N = 10, at = (i: number, d: number): [number, number] => { const a = Math.PI - i / N * Math.PI; return [(12.5 - d) * Math.cos(a), SPRING + (CROWN - SPRING - d) * Math.sin(a)]; };
  for (let z = -28.5, k = 0; z < 29.6; z += 1.45, k++) { if (RIBS.some((r) => Math.abs(r - z) < 0.62)) continue; for (let i = 0; i < N; i++) { const [ax, ay] = at(i, 0.014), [bx, by] = at(i + 1, 0.014); P.quad('pen_concrete_b', [ax, ay, z - 0.018], [bx, by, z - 0.018], [bx, by, z + 0.018], [ax, ay, z + 0.018], { flat: true, tint: 1.12 }); } }
  // the dock: stone coping, depths in metres over the keel blocks, a tide of rust under every ring
  for (const s of [-1, 1] as const) onWall(b, P, { pos: [s * 5.5, -2.5, s < 0 ? 27 : -27], rot: [0, -s * Math.PI / 2, 0], side: s < 0 ? 'e' : 'w', L: 54, D: 1 } as never, () => {
    const gap: [number, number][] = s < 0 ? [[0, 8.9], [17.7, 54]] : [[0, 54]]; for (const [a, c] of gap) { const n = Math.round((c - a) / 1.5); for (let i = 0; i < n; i++) { const x0 = a + (c - a) * i / n + 0.006, x1 = a + (c - a) * (i + 1) / n - 0.006; P.block('castle_stone_c', x0, x1, 2.14, 2.485, 0, 0.055 + 0.006 * P.h(i, s), { ch: 0.02, tint: 0.8 + 0.14 * P.h(s, i) }); } part.shuttering(P, a, c, 0, 2.1, { mat: C }); }
    for (const x of s < 0 ? [4, 24, 44] : [10, 30, 50]) { for (const [d, y] of [[3, 0.35], [4, 1.35]]) { part.number(P, 'ru', d, x, y, 0.42, { tint: 0.95 }); P.block('plastic_white', x + 0.3, x + 0.62, y - 0.02, y + 0.02, 0, 0.0015, { flat: true, own: true, ch: 0 }); } part.washed(P, x + 1.6, 2.1, 0.8, 1.7, 'lime'); part.washed(P, x - 3.2, 2.1, 0.7, 1.9, 'rust'); }
  });
}
