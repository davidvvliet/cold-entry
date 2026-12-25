/** Three stations of a mountain line, about 1890 to 1910, behind a platform 0.25 high whose edge lies at z -2.36. Their fronts stand at z -8.1. Built with the kit for the outsides of houses (src/world/outside).
 *  timber: stone below, larch above, a wide roof with its gable to the track and a gallery. stone: granite, two storeys, a cross gable with the clock. plaster: rendered, quoins, a hipped slate roof, the office bay that sees both ways. */
import type { V3 } from '../core/mesh';
import { bx, rod, drumZ, pic, soft, type MeshBuilder } from './kit';
import { freestanding } from '../world/outside/prop';
import { part, top, stone, Pen, RAIL, RAIL_SIGNS, type Field, type House, type Wall } from '../world/outside/index';

const F = 'hull_black', T = 'castle_wood_c', LARCH = 'castle_wood_b', BEAM = 'castle_beam', LIT = 'candle_wax#glow0.8', ROOM = 'candle_wax#glow0.55', Y = 0.25, ZF = -8.1, G = 'painted_metal_green', CLOCK = 'clock_face#glow0.8', ALL: Field = [0, 0, 1, 1];
/** middle, foot, width, height; 1 lit, 2 a lamp somewhere behind, nothing: dark */
type Win = [x: number, y: number, w: number, h: number, light?: 0 | 1 | 2];
const wins = (l: Win[], frame = 'enamel_white') => l.map(([x, y, w, h, k = 0], i) => ({ at: [x, y, w, h] as [number, number, number, number], kind: 'casement' as const, frame, rows: 3, cols: 2, lit: k === 1 ? LIT : k === 2 ? ROOM : undefined, tint: k === 1 ? 0.75 : 0.45, blind: k && i % 2 ? 0.3 : 0 }));
/** Door with a pane, in a frame, on a step, and its plate over it. x is the middle, in the wall's frame. */
const door = (w: Wall, x: number, plate: Field | null, o: { w?: number; h?: number; lit?: boolean } = {}) => {
  const { P } = w, d = o.w ?? 1.05, h = o.h ?? 2.3, a = x - d / 2, c = x + d / 2, W = w.stuff.wall, z = -0.14; w.cut(a, c, 0.02, h);
  P.quad(W, [a, 0.02, 0], [a, 0.02, z], [a, h + 0.02, z], [a, h + 0.02, 0], { tint: 0.85 }).quad(W, [c, 0.02, z], [c, 0.02, 0], [c, h + 0.02, 0], [c, h + 0.02, z], { tint: 0.85 }).quad(W, [a, h + 0.02, z], [c, h + 0.02, z], [c, h + 0.02, 0], [a, h + 0.02, 0], { tint: 0.6 });
  P.quad('painted_door_b', [a, 0.02, z], [c, 0.02, z], [c, h + 0.02, z], [a, h + 0.02, z], { own: true, tint: 0.85 }); const y0 = h * 0.46; P.quad(o.lit === false ? 'glass_dark#spec0.8' : LIT, [a + 0.17, y0, z + 0.006], [c - 0.17, y0, z + 0.006], [c - 0.17, h - 0.16, z + 0.006], [a + 0.17, h - 0.16, z + 0.006], { own: true, tint: 0.7 });
  for (const [u, v, s, t] of [[a, a + 0.09, 0.02, h], [c - 0.09, c, 0.02, h], [a + 0.09, c - 0.09, h - 0.08, h + 0.02], [a + 0.17, c - 0.17, y0 - 0.04, y0 + 0.02], [x - 0.012, x + 0.012, y0, h - 0.16], [a + 0.17, c - 0.17, h * 0.72, h * 0.72 + 0.024]]) P.block(BEAM, u, v, s, t, z, z + 0.04, { own: true, ch: 0.004 });
  P.block(BEAM, a - 0.11, a, 0, h + 0.12, 0, 0.035, { own: true, turn: true }); P.block(BEAM, c, c + 0.11, 0, h + 0.12, 0, 0.035, { own: true, turn: true }); P.block(BEAM, a, c, h + 0.02, h + 0.14, 0, 0.035, { own: true }); P.block('castle_stone', a - 0.2, c + 0.2, -0.1, 0.03, 0, 0.42, { ch: 0.015 }); P.knob('brass', [[0.022, 0], [0.02, 0.03], [0.028, 0.045], [0, 0.06]], c - 0.12, h * 0.44, z + 0.04, { seg: 8 });
  if (plate) P.decal(RAIL_SIGNS, plate, x, h + 0.3, 1.2, 0.2, { z: 0.04 });
};
/** Roof over the platform: posts of cast iron with brackets, boards, snow, ice at the edge; the name of the place hangs from its front. */
function shelter(b: MeshBuilder, x0: number, x1: number, name: number, o: { y?: number; front?: number; wall?: number; posts?: number } = {}) {
  const yw = o.y ?? 3.55, z1 = o.front ?? -4.6, z0 = o.wall ?? ZF, n = o.posts ?? Math.max(2, Math.round((x1 - x0) / 3.6)), L = x1 - x0, m = (x0 + x1) / 2, D = z1 - z0, dy = 0.34, a = Math.atan2(dy, D), S = Math.hypot(D, dy), P = new Pen(b, b);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.4 + (L - 0.8) * i / (n - 1), z = z1 - 0.7, h = yw - dy - 0.1; b.lathe(F, b.fine ? [[0.13, 0], [0.13, 0.1], [0.085, 0.16], [0.07, 0.6], [0.085, 0.64], [0.06, 0.68], [0.05, h - 0.3], [0.075, h - 0.26], [0.055, h - 0.2], [0.1, h]] : [[0.12, 0], [0.06, 0.3], [0.05, h]], [x, Y, z], { seg: b.fine ? 10 : 5 });
    for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.tube(F, [[x, Y + h - 0.75, z], [x + u * 0.3, Y + h - 0.45, z + w * 0.3], [x + u * 0.55, Y + h - 0.02, z + w * 0.55]], 0.022, { seg: b.fine ? 5 : 3 });
    b.push([x, Y + yw - 0.13, z0], [a, 0, 0]); bx(b, BEAM, 0.1, 0.12, S, 0, -0.06, S / 2); b.pop();
  }
  b.push([m, Y + yw, z0], [a, 0, 0]); if (b.fine) { const k = Math.round(L / 0.16); for (let i = 0; i < k; i++) bx(b, T, L / k - 0.005, 0.03, S, x0 - m + (i + 0.5) * L / k, 0, S / 2, { tint: 0.8 + 0.3 * P.h(i, L), bevel: 0.003 }); } else bx(b, T, L, 0.04, S, 0, 0, S / 2, { tess: 2 });
  bx(b, 'galvanised_b', L + 0.1, 0.02, S + 0.08, 0, 0.035, S / 2, { tess: 3 }); soft(b, 'snow', [L, 0.32, S], [0, 0.19, S / 2], { e: 0.3, seg: 18, noise: (q) => 0.04 * Math.sin(q[0] * 1.7) }); b.pop();
  const yf = Y + yw - dy; P.at([x0, yf - 0.3, z1], [0, 0, 0], () => {
    P.block(BEAM, 0, L, 0.1, 0.34, -0.03, 0.03, { own: true, ch: 0.006 }); const t = Math.round(L / (b.fine ? 0.2 : 0.7)); for (let i = 0; i < t; i++) { const u = L * (i + 0.5) / t, w = L / t * 0.46; P.poly(BEAM, [[u - w, 0.1, 0.012], [u - w * 0.5, -0.03, 0.012], [u, -0.07, 0.012], [u + w * 0.5, -0.03, 0.012], [u + w, 0.1, 0.012]].map((q) => q as [number, number, number]), { tint: 0.9 }); }
    P.box('enamel_white', [3.3, 0.45, 0.03], [L / 2, -0.28, 0.02]); P.decal(RAIL_SIGNS, RAIL.name(name), L / 2, -0.28, 3.3, 0.45, { z: 0.047 }); for (const q of [-1.5, 1.5]) P.tube(F, [[L / 2 + q, -0.06, 0.02], [L / 2 + q, 0.2, 0.02]], 0.012, { seg: 5 });
  });
  for (let i = 0, k = b.fine ? 46 : 15; i < k; i++) { const h = 0.08 + 0.3 * P.h(i, L) ** 2; b.cyl('ice', 0.001, 0.014, h, [x0 + 0.2 + (L - 0.4) * (i + P.h(i, 4)) / k, yf + 0.03 - h / 2, z1 + 0.045], { seg: b.fine ? 6 : 3, caps: false }); }
}
/** Clock with two faces on a bracket, lit from inside. */
function clock(b: MeshBuilder, x: number, y: number, z: number, wall: number) { rod(b, F, [x, y + 0.42, wall], [x, y + 0.42, z], 0.022, { seg: 6 }); b.tube(F, [[x, y - 0.3, wall], [x, y + 0.1, wall + (z - wall) * 0.35], [x, y + 0.4, wall + (z - wall) * 0.6]], 0.014, { seg: 5 }); for (const s of [-1, 1]) { b.push([x, y, z], [0, s * Math.PI / 2, 0]); drumZ(b, F, 0.36, 0.08, 0, 0, 0.05, { seg: 22 }); pic(b, CLOCK, 0.62, 0.62, 0, -0.31, 0.093); b.pop(); } }
/** The name on two posts, for whoever looks out at the end of the platform. */
function post(b: MeshBuilder, x: number, name: number) { const P = new Pen(b, b); for (const q of [-1.15, 1.15]) { rod(b, 'galvanised', [x + q, Y, -6.6], [x + q, Y + 2.55, -6.6], 0.035, { seg: 7 }); soft(b, 'snow', [0.1, 0.06, 0.1], [x + q, Y + 2.58, -6.6], { e: 0.8 }); } P.at([x, Y + 2.15, -6.55], [0, 0, 0], () => { P.box('enamel_white', [2.7, 0.37, 0.03], [0, 0, 0]); P.decal(RAIL_SIGNS, RAIL.name(name), 0, 0, 2.7, 0.37, { z: 0.027 }); }); soft(b, 'snow', [2.7, 0.07, 0.07], [x, Y + 2.35, -6.55], { e: 0.6 }); }
const bench = (b: MeshBuilder, x: number, z: number) => { for (let i = 0; i < 4; i++) bx(b, T, 1.7, 0.03, 0.09, x, Y + 0.45, z + 0.05 + i * 0.105); for (const q of [0.62, 0.78]) bx(b, T, 1.7, 0.1, 0.025, x, Y + q, z - 0.02); for (const q of [-0.7, 0.7]) b.tube(F, [[x + q, Y, z + 0.42], [x + q, Y + 0.44, z + 0.4], [x + q, Y + 0.44, z], [x + q, Y + 0.9, z - 0.05]], 0.02, { seg: 5 }); };
function barrow(b: MeshBuilder, x: number, z: number) { b.push([x, Y, z], [0, 0.35, 0]); bx(b, T, 1.5, 0.05, 0.75, 0, 0.42, 0); for (const q of [-0.45, 0.45]) for (const w of [-0.4, 0.4]) drumZ(b, F, 0.2, 0.05, q, 0.2, w, { seg: 12 }); b.tube(F, [[-0.75, 0.44, -0.3], [-1.0, 1.0, -0.3], [-1.0, 1.0, 0.3], [-0.75, 0.44, 0.3]], 0.018, { seg: 5 }); for (const [u, w, r] of [[-0.35, 0.05, 0.2], [0.2, -0.1, 0.9], [0.1, 0.12, 2.2]] as const) soft(b, 'canvas_olive', [0.7, 0.32, 0.4], [u, 0.62 + r * 0.06, w], { e: 0.7, rot: [0, r, 0] }); b.pop(); }
/** Snow swept into a corner: a low bank with its long side to the wall, more than half of it below the ground. */
const drift = (b: MeshBuilder, x: number, z: number, w: number, h = 0.8, yaw = 0) => { b.push([x, 0, z], [0, yaw, 0]); for (const [u, v, s, t] of [[0, 0, 1, 1], [-0.36, 0.25, 0.62, 0.7], [0.4, 0.16, 0.55, 0.55]]) soft(b, 'snow', [w * s, h * t, 1.7 * s], [u * w, Y - 0.06, v], { e: 0.95, seg: 10, rings: 5, noise: (q) => 0.05 * Math.sin(q[0] * 3.1 + w) }); b.pop(); };
/** The made ground the station stands on, level with the platform: flat behind it, its back rounded and uneven, then a bank that falls to the field (`lie` in train.ts: about a metre lower) and darkens on the way out of the lamplight. A garden fence stands along the edge. */
function yard(b: MeshBuilder) {
  const y = 0.262, z0 = -7.8, n = 22, wob = (i: number) => 0.32 * Math.sin(i * 1.7 + 0.6) + 0.2 * Math.sin(i * 3.1), p4 = (v: number) => Math.sign(v) * Math.abs(v) ** 0.45;
  const rim = (i: number, out: number, h: number): V3 => { const a = Math.PI * i / n, free = Math.sin(a), k = out + wob(i) * free * (out ? 1 : 0.6); return [p4(Math.cos(a)) * (12.6 + k), h, z0 - p4(Math.max(0, free)) * (8.6 + k)]; };
  const rows: [number, number, number][] = [[0, y, 1], [0.5, y - 0.1, 0.94], [1.5, y - 0.55, 0.8], [3.0, y - 1.15, 0.64], [5.2, -1.9, 0.5]];
  for (let i = 0; i < n; i++) {
    const c = rim(i, 0, y), d = rim(i + 1, 0, y); for (let k = 0; k < 3; k++) { const at = (q: V3, u: number): V3 => [q[0] * (1 - u * 0.999), y, z0 + (q[2] - z0) * (1 - u * 0.999)], u = k / 3, v = (k + 1) / 3; b.quad('snow', at(d, v), at(c, v), at(c, u), at(d, u), { tint: 1 }); }
    for (let k = 1; k < rows.length; k++) { const [o0, h0, t0] = rows[k - 1], [o1, h1, t1] = rows[k]; b.quad('snow', rim(i + 1, o0, h0), rim(i, o0, h0), rim(i, o1, h1), rim(i + 1, o1, h1), { tint: (t0 + t1) / 2 }); }
  }
  const line: V3[] = []; let left = 1.2; for (let i = 0; i < n * 8; i++) { const c = rim(i / 8, -0.35, y), d = rim((i + 1) / 8, -0.35, y), L = Math.hypot(d[0] - c[0], d[2] - c[2]); while (left < L) { const u = left / L; line.push([c[0] + (d[0] - c[0]) * u, y, c[2] + (d[2] - c[2]) * u]); left += 2.1; } left -= L; }
  line.forEach(([x, , z], i) => { bx(b, BEAM, 0.09, 1.0, 0.09, x, y + 0.42, z); soft(b, 'snow', [0.14, 0.08, 0.14], [x, y + 0.95, z], { e: 0.8, seg: 6, rings: 3 }); const q = line[i + 1]; if (q && i !== 6) for (const h of [0.38, 0.74]) b.tube(LARCH, [[x, y + h, z], [q[0], y + h, q[2]]], 0.035, { seg: 4 }); });
}
const lying = { snow: true, lies: 0.95 };
/** Goods shed of larch with a sliding door on a rail, its floor at the height of a waggon. */
const shed = (x0: number, x1: number): House => ({
  box: [x0, Y, -13.0, x1, Y + 3.3, -8.9], stuff: { wall: LARCH, wood: BEAM, trim: BEAM, stone: 'castle_stone' }, plinth: { h: 0.55, out: 0.07 }, boards: { every: 0.24, mat: LARCH, tint: 0.9 }, wear: 0.2, splash: false, moss: false, roof: { kind: 'gable', ridge: 'x', rise: 1.5, over: 0.8, verge: 0.5, cover: 'seam', mat: 'galvanised_b', gable: LARCH, rafters: BEAM, gutter: false, ...lying },
  own: { s: ({ P, L }) => {
    const m = L / 2, w = 1.15, y0 = 0.55; P.quad(LARCH, [m - w, y0, 0.07], [m + w, y0, 0.07], [m + w, y0 + 2.3, 0.07], [m - w, y0 + 2.3, 0.07], { turn: true, tint: 0.7 }); for (const y of [0.05, 1.1, 2.12]) P.block(BEAM, m - w, m + w, y0 + y, y0 + y + 0.14, 0.07, 0.1, { own: true });
    for (const x of [m - w, m + w - 0.12]) P.block(BEAM, x, x + 0.12, y0, y0 + 2.3, 0.07, 0.1, { own: true, turn: true }); P.block(F, m - w - 0.1, Math.min(L - 0.1, m + w * 2.4), y0 + 2.36, y0 + 2.42, 0, 0.12, {}); P.decal(RAIL_SIGNS, RAIL.goods, m, y0 + 2.6, 1.3, 0.2, { z: 0.05 });
    P.block('castle_stone', m - w - 0.4, m + w + 0.4, 0, y0 - 0.03, 0, 0.75, { ch: 0.02 }); stone.snow(P, m - w - 0.4, m + w + 0.4, y0 - 0.03, 0.75);
  } },
});

type Build = (b: MeshBuilder, n: number) => void;
const timber: Build = (b, n) => {
  const up = Y + 3.75, x0 = -5.6, x1 = 5.6; freestanding(b, {
    ground: { box: [x0, Y, -14.6, x1, up, ZF], stuff: { wall: 'castle_stone_c', trim: 'castle_stone', stone: 'castle_stone' }, wear: 0.25, moss: false, splash: false, corner: { kind: 'quoin', mat: 'castle_stone' }, plinth: { h: 0.4, out: 0.08, mat: 'castle_stone' }, window: { sill: 'stone', head: 'none', shutters: G }, fake: wins([[1.5, 1.0, 1.0, 1.45, 1], [9.7, 1.0, 1.0, 1.45, 2]]), own: { s: (w) => { door(w, 4.1, RAIL.wait); door(w, 7.1, RAIL.tickets); } }, on: { e: { fake: wins([[2.0, 1.0, 0.9, 1.3, 2], [4.6, 1.0, 0.9, 1.3]]) }, w: { fake: wins([[2.0, 1.0, 0.9, 1.3], [4.6, 1.0, 0.9, 1.3, 2]]) }, n: { fake: [] } } },
    upper: {
      box: [x0 - 0.12, up, -14.72, x1 + 0.12, up + 2.7, ZF + 0.12], stuff: { wall: LARCH, wood: BEAM, trim: BEAM, stone: BEAM }, wear: 0.1, splash: false, moss: false, bands: [{ y: 0, h: 0.24, out: 0.06, mat: BEAM }], corner: { kind: 'pier', w: 0.2, out: 0.05, mat: BEAM }, boards: { every: 0.27, mat: LARCH, tint: 0.95 }, window: { sill: 'board', head: 'board', shutters: G }, fake: wins([[2.2, 0.75, 0.95, 1.3, 2], [5.72, 0.3, 1.0, 2.0, 1], [9.24, 0.75, 0.95, 1.3]]), on: { e: { fake: wins([[2.1, 0.75, 0.9, 1.2], [4.7, 0.75, 0.9, 1.2, 2]]) }, w: { fake: wins([[2.1, 0.75, 0.9, 1.2, 2], [4.7, 0.75, 0.9, 1.2]]) }, n: { fake: [] } },
      roof: { kind: 'gable', ridge: 'z', rise: 2.35, over: 1.35, verge: 1.5, cover: 'slate', mat: 'roof_slate_b', gable: LARCH, rafters: BEAM, gutter: false, ...lying },
      own: { s: ({ P, L }) => {
        // gallery on beams that run through the wall; its boards sawn to a pattern
        const d = 1.05, a = 0.5, e = L - 0.5; for (let i = 0; i <= 6; i++) { const x = a + 0.1 + (e - a - 0.2) * i / 6; P.block(BEAM, x - 0.08, x + 0.08, -0.2, 0, 0, d + 0.12, { own: true, ch: 0.01 }); P.block(BEAM, x - 0.05, x + 0.05, 0, 1.0, d - 0.1, d, { own: true, turn: true }); }
        P.block(T, a, e, 0, 0.05, 0, d + 0.06, { own: true }); P.block(BEAM, a, e, 0.95, 1.04, d - 0.12, d + 0.03, { own: true }); P.block(BEAM, a, e, 0.14, 0.22, d - 0.08, d, { own: true }); const k = Math.round((e - a) / (P.fine ? 0.2 : 0.6));
        for (let i = 0; i < k; i++) { const x = a + (e - a) * (i + 0.5) / k, w = (e - a) / k * 0.42, z = d - 0.03; P.poly(LARCH, (P.fine ? [[-1, 0.2], [1, 0.2], [1, 0.42], [0.45, 0.55], [1, 0.68], [1, 0.96], [-1, 0.96], [-1, 0.68], [-0.45, 0.55], [-1, 0.42]] : [[-1, 0.2], [1, 0.2], [1, 0.96], [-1, 0.96]]).map(([q, y]) => [x + q * w, y, z] as [number, number, number]), { turn: true }); }
        P.at([0, 0, d - 0.1], [0, 0, 0], () => stone.snow(P, a, e, 1.04, 0.12));
        // purlins that carry the roof out over the gallery, each on a strut
        const H = 2.7, r = 2.35, half = L / 2; for (const q of [-1, -0.5, 0, 0.5, 1]) { const x = half + q * (half - 0.12), y = H + r * (1 - Math.abs(q)) - 0.1; P.block(BEAM, x - 0.1, x + 0.1, y - 0.2, y, 0, 1.4, { own: true, ch: 0.012 }); P.tube(BEAM, [[x, y - 1.05, 0.02], [x, y - 0.2, 0.95]], 0.055, { seg: 6 }); }
        P.knob('enamel_white', [[0.52, 0], [0.52, 0.05], [0.46, 0.07], [0, 0.07]], half, H + 1.0, 0.03, { seg: 26 }); P.decal(CLOCK, ALL, half, H + 1.0, 0.86, 0.86, { z: 0.115 });
      } },
      crown: (P, k) => { const y = k.y(-2.6, -12.4); top.stack(P, 'castle_stone_c', -2.6, -12.4, 0.75, 0.6, y - 0.3, y + 1.7, { cowl: true }); soft(b, 'snow', [0.95, 0.12, 0.8], [-2.6, y + 2.12, -12.4], { e: 0.6 }); },
    },
    shed: shed(6.6, 11.8),
  });
  shelter(b, -5.4, 5.4, n, { y: 3.4, front: -4.7 }); rod(b, BEAM, [-8.1, Y, -7.4], [-8.1, Y + 3.7, -7.4], 0.09, { seg: 8 }); clock(b, -8.1, Y + 2.9, -6.2, -7.4); post(b, 9.6, n); post(b, -10.6, n); bench(b, -2.6, ZF + 0.3); barrow(b, 6.6, -6.9); drift(b, -5.9, -11.2, 4.6, 0.9, -Math.PI / 2); drift(b, 11.0, -8.75, 1.6, 0.6);
};
const granite: Build = (b, n) => {
  const S = 'castle_stone', D = 'castle_stone_b', H = 6.7, x0 = -6.6, x1 = 6.6, look = { stuff: { wall: S, trim: D, stone: D, brick: D, bt: 1 }, wear: 0.25, moss: false, splash: false, plinth: { h: 0.6, out: 0.1, mat: D } } satisfies Partial<House>; freestanding(b, {
    main: {
      box: [x0, Y, -14.4, x1, Y + H, ZF], ...look, corner: { kind: 'quoin', mat: D }, bands: [{ y: 3.75, h: 0.22, out: 0.09, mat: D, snow: true }], window: { head: 'segment', sill: 'stone' }, fake: wins([[1.5, 1.05, 1.05, 1.8, 1], [3.3, 1.05, 1.05, 1.8, 1], [9.9, 1.05, 1.05, 1.8, 2], [11.7, 1.05, 1.05, 1.8], [1.5, 4.45, 1.0, 1.45], [3.3, 4.45, 1.0, 1.45, 2], [9.9, 4.45, 1.0, 1.45, 2], [11.7, 4.45, 1.0, 1.45]]), pipes: [0.35, 12.85],
      on: { e: { pipes: [], fake: wins([[2.0, 1.05, 1.0, 1.7, 2], [4.4, 1.05, 1.0, 1.7], [2.0, 4.45, 0.95, 1.4], [4.4, 4.45, 0.95, 1.4, 2]]) }, w: { pipes: [], fake: wins([[2.0, 1.05, 1.0, 1.7], [4.4, 1.05, 1.0, 1.7, 2], [2.0, 4.45, 0.95, 1.4, 2], [4.4, 4.45, 0.95, 1.4]]) }, n: { pipes: [], fake: [] } },
      roof: { kind: 'gable', ridge: 'x', rise: 2.9, over: 0.75, verge: 0.55, cover: 'slate', mat: 'roof_slate_b', gable: S, rafters: BEAM, ...lying },
      crown: (P, k) => { for (const [x, z] of [[-4.6, -12.3], [4.7, -12.3]]) { const y = k.y(x, z); top.stack(P, S, x, z, 1.0, 0.65, y - 0.3, y + 1.9, { pots: 3 }); soft(b, 'snow', [1.1, 0.12, 0.3], [x, y + 1.97, z - 0.25], { e: 0.6 }); } },
    },
    wing: {
      box: [-2.4, Y, -11.2, 2.4, Y + 7.2, ZF + 0.42], sides: 'sew', ...look, corner: { kind: 'quoin', mat: D }, bands: [{ y: 3.75, h: 0.22, out: 0.09, mat: D, snow: true }], window: { head: 'segment', sill: 'stone' }, fake: wins([[1.25, 4.45, 0.95, 1.6, 1], [2.4, 4.45, 0.95, 1.6, 1], [3.55, 4.45, 0.95, 1.6, 1]]), on: { e: { fake: [] }, w: { fake: [] } }, roof: { kind: 'gable', ridge: 'z', rise: 2.0, over: 0.45, verge: 0.6, cover: 'slate', mat: 'roof_slate_b', gable: S, rafters: BEAM, gutter: false, ...lying },
      own: { s: (w) => { door(w, 1.2, RAIL.wait, { w: 1.2, h: 2.5 }); door(w, 3.6, RAIL.tickets, { w: 1.2, h: 2.5 }); const { P, L } = w; P.knob(D, [[0.68, 0], [0.68, 0.09], [0.58, 0.13], [0.5, 0.06], [0, 0.06]], L / 2, 7.75, 0, { seg: 28 }); P.decal(CLOCK, ALL, L / 2, 7.75, 1.0, 1.0, { z: 0.075 }); P.box('enamel_white', [3.6, 0.45, 0.03], [L / 2, 6.62, 0.02]); P.decal(RAIL_SIGNS, RAIL.name(n), L / 2, 6.62, 3.6, 0.45, { z: 0.045 }); } },
    },
    shed: shed(7.4, 11.9),
  });
  shelter(b, -6.4, 6.4, n, { y: 3.55 }); post(b, -10, n); rod(b, F, [7.0, Y, -7.3], [7.0, Y + 3.5, -7.3], 0.06, { seg: 8 }); clock(b, 7.0, Y + 2.8, -6.2, -7.3); bench(b, -4.9, ZF + 0.3); bench(b, 4.6, ZF + 0.3); barrow(b, 8.6, -6.7); drift(b, -6.9, -11.0, 5, 1, -Math.PI / 2); drift(b, 11.0, -8.75, 1.6, 0.6);
};
const plaster: Build = (b, n) => {
  const W = 'plaster_cracked', D = 'castle_stone_b', H = 6.9, x0 = -5.4, x1 = 5.4, up: Win[] = [[1.5, 4.55, 1.0, 1.5, 2], [4.0, 4.55, 1.0, 1.5], [6.8, 4.55, 1.0, 1.5], [9.3, 4.55, 1.0, 1.5, 2]], look = { stuff: { wall: W, trim: D, stone: 'castle_stone', wood: BEAM }, wear: 0.4, moss: false, plinth: { h: 0.75, out: 0.07, mat: 'castle_stone' } } satisfies Partial<House>; freestanding(b, {
    main: {
      box: [x0, Y, -13.9, x1, Y + H, ZF], ...look, corner: { kind: 'quoin', mat: D }, bands: [{ y: 3.85, h: 0.2, out: 0.08, mat: D, snow: true }], top: { kind: 'cornice', h: 0.34, out: 0.22, mat: D }, window: { head: 'frame', sill: 'stone', shutters: G }, fake: wins([[1.4, 1.1, 1.0, 1.6, 1], ...up]), pipes: [0.3, 10.5], on: { e: { pipes: [], fake: wins([[1.9, 4.55, 1.0, 1.5, 2], [3.9, 4.55, 1.0, 1.5]]) }, w: { pipes: [], fake: wins([[1.9, 4.55, 1.0, 1.5], [3.9, 4.55, 1.0, 1.5]]) }, n: { pipes: [], fake: [] } },
      own: { s: (w) => { door(w, 3.5, RAIL.wait, { w: 1.2, h: 2.5 }); door(w, 5.6, RAIL.tickets, { w: 1.2, h: 2.5 }); } }, roof: { kind: 'gable', ridge: 'x', rise: 2.7, over: 0.7, ends: ['hip', 'hip'], cover: 'slate', mat: 'roof_slate_b', rafters: false, ...lying },
      crown: (P, k) => { for (const [x, w, o] of [[-1.7, 0.9, { pots: 2 }], [2.2, 0.6, { cowl: true }]] as const) { const y = k.y(x, -11.9); top.stack(P, 'brick_b', x, -11.9, w, 0.6, y - 0.4, y + 1.7, o); } },
    },
    // the gable with the clock grows out of the front wall
    clock: { box: [-1.5, Y + H - 0.1, -10.2, 1.5, Y + H + 1.35, ZF + 0.02], sides: 'sew', stuff: { wall: W, trim: D, stone: D, wood: BEAM }, wear: 0.2, moss: false, splash: false, corner: { kind: 'pier', w: 0.28, out: 0.05, mat: D }, roof: { kind: 'gable', ridge: 'z', rise: 0.95, over: 0.3, verge: 0.35, cover: 'slate', mat: 'roof_slate_b', gable: W, rafters: false, gutter: false, ...lying }, own: { s: ({ P, L }) => { P.knob(D, [[0.66, 0], [0.66, 0.08], [0.56, 0.12], [0.5, 0.06], [0, 0.06]], L / 2, 1.0, 0, { seg: 28 }); P.decal(CLOCK, ALL, L / 2, 1.0, 1.0, 1.0, { z: 0.075 }); } } },
    // the office bay: whoever sits in it sees both ways along the line
    bay: { box: [2.2, Y, ZF - 0.1, 5.0, Y + 3.35, -7.25], sides: 'sew', stuff: { wall: LARCH, trim: BEAM, stone: 'castle_stone', wood: BEAM }, wear: 0.1, splash: false, moss: false, plinth: { h: 0.75, out: 0.05, mat: 'castle_stone' }, corner: { kind: 'pier', w: 0.12, out: 0.03, mat: BEAM }, window: { sill: 'board' }, fake: wins([[0.6, 1.15, 0.75, 1.5, 1], [1.4, 1.15, 0.75, 1.5, 1], [2.2, 1.15, 0.75, 1.5, 1]]), on: { e: { fake: wins([[0.43, 1.15, 0.5, 1.5, 1]]) }, w: { fake: wins([[0.43, 1.15, 0.5, 1.5, 1]]) } }, own: { s: ({ P, L }) => { P.decal(RAIL_SIGNS, RAIL.office, L / 2, 2.98, 1.3, 0.22, { z: 0.04 }); } } },
    // waiting hall of timber and glass on the other side
    hall: { box: [-11.4, Y, -12.4, x0, Y + 3.2, -8.6], sides: 'nsw', stuff: { wall: LARCH, trim: BEAM, stone: 'castle_stone', wood: BEAM }, wear: 0.1, splash: false, moss: false, plinth: { h: 0.75, out: 0.06, mat: 'castle_stone' }, corner: { kind: 'pier', w: 0.16, out: 0.04, mat: BEAM }, bays: { every: 1.5, w: 0.14, out: 0.04, mat: BEAM }, top: { kind: 'board', h: 0.2, out: 0.04, mat: BEAM }, window: { sill: 'board' }, fake: wins([[0.78, 1.0, 1.05, 1.75, 2], [2.25, 1.0, 1.05, 1.75, 2], [3.75, 1.0, 1.05, 1.75, 2], [5.22, 1.0, 1.05, 1.75, 2]]), on: { w: { fake: wins([[1.1, 1.0, 1.0, 1.75, 2], [2.7, 1.0, 1.0, 1.75, 2]]) }, n: { fake: [] } }, roof: { kind: 'gable', ridge: 'x', rise: 1.3, over: 0.55, verge: 0.4, ends: ['gable', 'wall'], cover: 'seam', mat: 'galvanised_b', gable: LARCH, rafters: BEAM, gutter: false, ...lying } },
  });
  shelter(b, -5.3, 5.3, n, { y: 3.75 }); rod(b, F, [6.7, Y, -7.3], [6.7, Y + 3.5, -7.3], 0.06, { seg: 8 }); clock(b, 6.7, Y + 2.8, -6.2, -7.3); post(b, 9.6, n); bench(b, -8.4, -8.3); barrow(b, -3.9, -6.9); drift(b, 5.7, -11.4, 4.4, 1, Math.PI / 2); drift(b, -10.6, -8.45, 1.8, 0.6);
};
export const STATION_KINDS = { timber, stone: granite, plaster };
/** o.style 'timber' | 'stone' | 'plaster'; o.name: number of the place in PLACES (src/world/outside/fields.ts) */
export function station_house(b: MeshBuilder, o: { style?: keyof typeof STATION_KINDS; name?: number } = {}) { yard(b); STATION_KINDS[o.style ?? 'stone'](b, o.name ?? 0); }

/** Village in the snow beside the line, 44 m off: church, four houses, an inn, a barn, a lamp where the ways meet. Everything looks at the track, which lies at -Z; what the train never sees is left out. */
export function rail_village(b: MeshBuilder, _o: any = {}) {
  const FOOT = -3, far = { wear: 0.2, moss: false, splash: false, tess: 6 }, P = new Pen(b, b, 0.5), houses: Record<string, House> = {};
  /** window as one sees it from the train: pane, frame, cross, shutters, snow on the sill */
  const panes = (l: Win[], sh: string | null, sill: string, y0 = 0) => ({ P: Q }: Wall) => { for (const [x, y, w, h, k = 0] of l) { const a = x - w / 2, c = x + w / 2, d = y + y0, e = d + h, q = (m: string, x0: number, x1: number, y1: number, y2: number, z: number, tint = 1) => Q.quad(m, [x0, y1, z], [x1, y1, z], [x1, y2, z], [x0, y2, z], { own: true, tint }); q('enamel_white', a - 0.08, c + 0.08, d - 0.06, e + 0.08, 0.015, 0.8); if (k) q(k === 1 ? LIT : ROOM, a, c, d, e, 0.03, 0.8); else q('glass_dark#spec0.8', a, c, d, e, 0.03, 0.55); q('enamel_white', x - 0.03, x + 0.03, d, e, 0.045, 0.7); if (h > 1.5 || w > 0.8) q('enamel_white', a, c, d + h * 0.62, d + h * 0.62 + 0.05, 0.05, 0.7); if (sh) for (const s of [-1, 1]) q(sh, x + s * (w * 0.75 + 0.1) - w * 0.25, x + s * (w * 0.75 + 0.1) + w * 0.25, d - 0.02, e + 0.02, 0.05, 0.85 + 0.2 * Q.h(x, s)); Q.block(sill, a - 0.12, c + 0.12, d - 0.16, d - 0.06, 0, 0.14, {}); Q.quad('snow', [a - 0.1, d - 0.06, 0.13], [c + 0.1, d - 0.06, 0.13], [c + 0.08, d + 0.03, 0.02], [a - 0.08, d + 0.03, 0.02]); } };
  const chimney = (x: number, z: number, h = 1.3): House['crown'] => (Q, k) => { const y = k.y(x, z); top.stack(Q, 'castle_stone_c', x, z, 0.7, 0.6, y - 0.4, y + h, {}); soft(b, 'snow', [0.9, 0.14, 0.8], [x, y + h + 0.12, z], { e: 0.6, seg: 5, rings: 3 }); };
  /** stone or plaster below, larch above, gable to the line; low and high: windows from the left */
  const chalet = (n: string, x: number, z: number, w: number, d: number, low: Win[], high: Win[], o: { h?: number; wall?: string; sh?: string; rise?: number } = {}) => {
    const h = o.h ?? 2.7, x0 = x - w / 2, x1 = x + w / 2, u = 0.12, shutters = o.sh ?? G;
    houses[n] = { ...far, box: [x0, FOOT, z, x1, h, z + d], sides: 'new', stuff: { wall: o.wall ?? 'castle_stone_c', trim: 'castle_stone', stone: 'castle_stone', brick: 'castle_stone' }, own: { n: panes(low, shutters, 'castle_stone', -FOOT) } };
    houses[n + '_up'] = { ...far, box: [x0 - u, h, z - u, x1 + u, h + 2.3, z + d + u], sides: 'new', stuff: { wall: LARCH, wood: BEAM, trim: BEAM, stone: BEAM, brick: LARCH }, bands: [{ y: 0, h: 0.2, out: 0.06, mat: BEAM }], corner: { kind: 'pier', w: 0.18, out: 0.05, mat: BEAM }, own: { n: panes(high, shutters, BEAM) },
      roof: { kind: 'gable', ridge: 'z', rise: o.rise ?? w * 0.24, over: 0.95, verge: 1.1, cover: 'slate', mat: 'roof_slate_b', gable: LARCH, rafters: false, gutter: false, ...lying, snow: false }, crown: chimney(x + w * 0.2, z + d * 0.55) };
    // gallery under the gable
    P.at([x1 + u - 0.35, h, z - u], [0, Math.PI, 0], () => { const L = w + 2 * u - 0.7; P.block(T, 0, L, -0.05, 0.03, 0, 0.75, { own: true }); P.block(BEAM, 0, L, 0.82, 0.9, 0.67, 0.75, { own: true }); const k = Math.round(L / (0.9)); for (let i = 0; i < k; i++) { const c = L * (i + 0.5) / k, q = L / k * 0.38; P.quad(LARCH, [c - q, 0.03, 0.71], [c + q, 0.03, 0.71], [c + q, 0.82, 0.71], [c - q, 0.82, 0.71], { turn: true }); } stone.snow(P, 0, L, 0.9, 0.1); });
  };
  chalet('a', -14.5, 1.5, 8.2, 7.5, [[1.9, 0.9, 0.85, 1.1, 1], [4.1, 0.05, 1.0, 2.1], [6.3, 0.9, 0.85, 1.1, 2]], [[2.2, 0.7, 0.8, 1.05], [4.2, 0.2, 0.9, 1.6, 2], [6.2, 0.7, 0.8, 1.05]]);
  chalet('b', 11.5, -2, 7.4, 7, [[1.7, 0.9, 0.85, 1.1], [3.7, 0.9, 0.85, 1.1, 1], [5.8, 0.05, 1.0, 2.1]], [[1.9, 0.7, 0.8, 1.05, 1], [3.8, 0.7, 0.8, 1.05, 1], [5.7, 0.7, 0.8, 1.05]], { wall: 'plaster_cracked', sh: 'painted_metal_red' });
  chalet('c', 20.5, 5, 7, 6.5, [[1.8, 0.9, 0.85, 1.1, 2], [5.0, 0.9, 0.85, 1.1]], [[2.0, 0.7, 0.8, 1.05], [5.0, 0.7, 0.8, 1.05]], { rise: 1.5 });
  chalet('d', -22.5, 7, 6.6, 6.5, [[1.7, 0.9, 0.85, 1.1], [4.8, 0.9, 0.85, 1.1]], [[3.4, 0.7, 0.8, 1.05, 1]], { h: 2.4 });
  // the inn: rendered, two storeys, its ridge along the way, light in the parlour
  const row = (y: number, l: (0 | 1 | 2)[]): Win[] => l.map((q, i) => [1.4 + i * 1.95, y, 0.9, 1.25, q]);
  houses.inn = { ...far, box: [-10, FOOT, 11, 0.6, 6.4, 19], sides: 'new', stuff: { wall: 'plaster_cracked', trim: 'castle_stone_b', stone: 'castle_stone', brick: 'castle_stone' }, corner: { kind: 'pier', w: 0.45, out: 0.05, mat: 'castle_stone_b' }, bands: [{ y: 6.05, h: 0.18, out: 0.06, mat: 'castle_stone_b', snow: true }], own: { n: panes([...row(1.0, [1, 1, 0, 1, 2]), ...row(3.9, [0, 2, 0, 0, 1])], 'painted_metal_red', 'castle_stone_b', -FOOT) }, roof: { kind: 'gable', ridge: 'x', rise: 3.1, over: 0.8, verge: 0.6, cover: 'slate', mat: 'roof_slate_b', gable: 'plaster_cracked', rafters: false, gutter: false, ...lying, snow: false }, crown: chimney(-7.4, 15.4, 1.6) };
  // barn of larch on stone
  houses.barn = { ...far, box: [23.5, FOOT, -5, 31, 0.8, 2], sides: 'new', stuff: { wall: 'castle_stone_c', trim: 'castle_stone', stone: 'castle_stone' } };
  houses.loft = { ...far, box: [23.4, 0.8, -5.1, 31.1, 4.2, 2.1], sides: 'new', stuff: { wall: LARCH, wood: BEAM, trim: BEAM, stone: BEAM }, corner: { kind: 'pier', w: 0.2, out: 0.05, mat: BEAM }, boards: { every: 1.3, mat: LARCH, tint: 0.85 }, roof: { kind: 'gable', ridge: 'x', rise: 2.0, over: 0.9, verge: 0.7, cover: 'seam', mat: 'galvanised_b', gable: LARCH, rafters: false, gutter: false, ...lying, snow: false } };
  // church: nave, tower with louvres and a clock, a steep spire
  const W = 'villa_plaster', D = 'castle_stone_b', cx = 2.6, tz = -4.2, tall: Win[] = [[3, 5.2, 0.9, 2.4, 2], [6.2, 5.2, 0.9, 2.4, 2], [9.4, 5.2, 0.9, 2.4, 2]], face = ({ P: Q, L }: Wall) => { for (const q of [-0.62, 0.62]) part.louvre(Q, L / 2 + q, 12.2, 0.7, 1.9, { mat: BEAM, frame: D, gap: 0.3 }); Q.knob('enamel_white', [[0.78, 0], [0.78, 0.05], [0, 0.06]], L / 2, 10.3, 0.02, { seg: 14 }); Q.decal(CLOCK, ALL, L / 2, 10.3, 1.36, 1.36, { z: 0.09 }); };
  houses.nave = { ...far, box: [cx - 3.5, FOOT, tz + 3.8, cx + 3.5, 5.6, tz + 16], sides: 'ew', stuff: { wall: W, trim: D, stone: D, brick: D }, plinth: { h: 3.6, out: 0.08, mat: D }, own: { e: panes(tall, null, D), w: panes(tall, null, D) }, roof: { kind: 'gable', ridge: 'z', rise: 4.4, over: 0.5, verge: 0.2, cover: 'slate', mat: 'roof_slate_b', gable: W, rafters: false, gutter: false, ...lying, snow: false } };
  houses.tower = { ...far, box: [cx - 2.1, FOOT, tz, cx + 2.1, 12.6, tz + 4.2], stuff: { wall: W, trim: D, stone: D, brick: D }, corner: { kind: 'pier', w: 0.42, out: 0.06, mat: D }, plinth: { h: 3.6, out: 0.08, mat: D }, bands: [{ y: 11.6, h: 0.22, out: 0.09, mat: D, snow: true }, { y: 15.2, h: 0.3, out: 0.16, mat: D, snow: true }], own: { n: face, e: face, w: face } };
  freestanding(b, houses, 0.5);
  b.push([cx, 12.6, tz + 2.1], [0, Math.PI / 4, 0]); b.cyl('roof_slate_b', 3.35, 2.1, 1.3, [0, 0.65, 0], { seg: 4, caps: false }); b.cyl('roof_slate_b', 2.1, 0.04, 8.2, [0, 5.4, 0], { seg: 4, caps: false }); b.cyl('snow', 3.4, 2.75, 0.62, [0, 0.36, 0], { seg: 4, caps: false }); b.pop(); b.lathe('brass', [[0.05, 0], [0.05, 0.3], [0.22, 0.48], [0.05, 0.68], [0.03, 1.5]], [cx, 22.0, tz + 2.1], { seg: 7 }); bx(b, 'brass', 0.62, 0.06, 0.05, cx, 23.05, tz + 2.1);
  P.at([cx + 2.1, 0, tz], [0, Math.PI, 0], () => { P.block(D, 1.35, 2.85, -0.2, 0.05, 0, 0.7, {}); P.quad('painted_door_b', [1.55, 0.05, 0.1], [2.65, 0.05, 0.1], [2.65, 2.35, 0.1], [1.55, 2.35, 0.1], { own: true, tint: 0.8 }); for (const [x0, x1, y0, y1] of [[1.38, 1.55, 0.05, 2.55], [2.65, 2.82, 0.05, 2.55], [1.55, 2.65, 2.35, 2.55]]) P.block(D, x0, x1, y0, y1, 0, 0.2, {}); });
  // the lamp where the ways meet, walls of the churchyard, a fence, snow blown against everything that stands
  rod(b, F, [-5.6, -2, -3.4], [-5.6, 3.6, -3.4], 0.06, { seg: 6 }); b.tube(F, [[-5.6, 3.5, -3.4], [-5.6, 3.95, -3.7], [-5.6, 3.8, -4.1]], 0.03, { seg: 5 }); b.cyl(F, 0.26, 0.05, 0.16, [-5.6, 3.74, -4.1], { seg: 9 }); b.cyl('candle_wax#glow', 0.09, 0.09, 0.12, [-5.6, 3.62, -4.1], { seg: 7 });
  for (const [x, w] of [[-1.7, 3.2], [7.2, 3.0]]) { bx(b, 'castle_stone', w, 2.9, 0.4, x, -2, -5.4, { tess: 3 }); soft(b, 'snow', [w + 0.1, 0.24, 0.5], [x, 0.98, -5.4], { e: 0.5 }); }
  for (let i = 0; i < 9; i++) { const x = 15.6 + i * 0.95; bx(b, T, 0.1, 2.4, 0.1, x, -1.5, -4.6); if (i) for (const y of [0.25, 0.62]) bx(b, T, 0.95, 0.09, 0.04, x - 0.47, y, -4.66); }
  for (const [x, z, w, d, h] of [[-14.5, 0.8, 9, 2.4, 1.3], [11.5, -2.8, 8, 2.2, 1.2], [20.5, 4.2, 8, 2.4, 1.2], [-22.5, 6.2, 7.5, 2.2, 1.2], [-5, 10.2, 11, 2.6, 1.4], [27.2, -5.8, 8, 2.2, 1.3], [2.6, -5.6, 3.4, 2.2, 0.7], [-19, -2, 5, 3, 1.1], [6.5, 2, 3, 6, 1.4]]) soft(b, 'snow', [w, h, d], [x, -0.15, z], { e: 0.85, seg: 7, rings: 3 });
}
