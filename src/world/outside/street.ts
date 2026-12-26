/**
 * Where a street of the level ends and the town goes on: houses on both sides, the road, a street across with a terrace that closes the view, dark ground under everything beyond.
 * The level's lamps do not reach here and the bake does not know of it. The materials glow faintly by themselves, and two street lamps that are only drawn shade them, vertex by vertex. Drawing only.
 */
import type { Mat, MeshBuilder, V3 } from '../../core/mesh';
import type { LevelBuilder } from '../builder';
import { Pen } from './pen';
import { frame, stack, type Box, type Side } from './roof';

const GLOW = 0.2, AIR = 0.4;
export interface Lamp { at: V3; /** strength */ k: number }
/** Everything drawn in `fn` glows by itself, as much as the lamps and the town's haze light it. */
export function selfLit(b: LevelBuilder, lamps: Lamp[], fn: (P: Pen) => void, o: { glow?: number; air?: number; tess?: number } = {}) {
  const ms = [b.outer, b.outerFlat], was = ms.map((m) => [m.tess, new Map([...m.parts].map(([k, p]) => [k, p.tint.length]))] as const), seen = new Set<string>(), g = `#glow${o.glow ?? GLOW}`;
  for (const m of ms) { m.tess = o.tess ?? 1.6; const get = Object.getPrototypeOf(m).part as MeshBuilder['part']; m.part = function (this: MeshBuilder, k: Mat) { const own = /#(glow|add|blend)/.test(k), n = own ? k : k + g; if (!own) seen.add(n); return get.call(this, n); }; }
  try { fn(new Pen(b.outer, b.outerFlat, 0.6)); } finally { ms.forEach((m, i) => { delete (m as { part?: unknown }).part; m.tess = was[i][0]; }); }
  ms.forEach((m, i) => { for (const k of seen) { const p = m.parts.get(k); if (!p) continue; for (let v = was[i][1].get(k) ?? 0; v < p.tint.length; v++) { const [x, y, z, a, c, e] = [p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2], p.nor[v * 3], p.nor[v * 3 + 1], p.nor[v * 3 + 2]]; let l = (o.air ?? AIR) * (0.9 + 0.12 * c);
    for (const q of lamps) { const dx = q.at[0] - x, dy = q.at[1] - y, dz = q.at[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-6, n = (dx * a + dy * c + dz * e) / d; l += q.k * Math.max(0, 0.15 + 0.85 * n) / (1 + d2 / 14) * (dy > -0.6 ? 1 : 0.35); /* the hood keeps it from the upper floors */ }
    p.tint[v] *= Math.min(l, 2.2); } } });
}

interface Row { x0: number; x1: number; y: number; h: number; out?: (P: Pen, i: number) => void }
/** A wall with openings: rows of holes that share foot and height. */
function wall(P: Pen, m: (y: number) => Mat, L: number, H: number, rows: Row[]) {
  const ys = [...new Set([0, H, ...rows.flatMap((r) => [r.y, r.y + r.h])])].sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) { const a = ys[i - 1], c = ys[i], mid = (a + c) / 2, holes = rows.filter((r) => r.y < mid && r.y + r.h > mid).sort((p, q) => p.x0 - q.x0); let x = 0; for (const h of [...holes, { x0: L, x1: L }]) { if (h.x0 > x + 1e-3) P.quad(m(mid), [x, a, 0], [h.x0, a, 0], [h.x0, c, 0], [x, c, 0]); x = h.x1; } }
}
const LIT: Mat[] = ['curtain_net#glow0.6', 'curtain_red#glow0.45', 'wallpaper_cream#glow0.55', 'curtain_green#glow0.4'];
export interface Front { skin: Mat; trim: Mat; /** ground floor */ base?: Mat; top: number; seed: number; /** share of lit windows */ odds?: number; door?: Mat; kind?: 'house' | 'pub' | 'arch'; /** seen from the roofs only: no relief */ plain?: boolean; storeys?: number; bays?: number }
function window(P: Pen, f: Front, x0: number, x1: number, y: number, h: number, k: number) {
  const d = 0.12, y1 = y + h, w = x1 - x0, T = f.trim, lit = P.h(f.seed * 3.1 + k, k * 1.7) < (f.odds ?? 0.06), G = lit ? LIT[Math.floor(P.h(k, f.seed) * LIT.length)] : 'glass_dark';
  P.quad(G, [x0, y, -d], [x1, y, -d], [x1, y1, -d], [x0, y1, -d], { own: true, tint: lit ? 0.9 : 0.8 });
  P.quad(f.skin, [x0, y, 0], [x0, y, -d], [x0, y1, -d], [x0, y1, 0]).quad(f.skin, [x1, y, -d], [x1, y, 0], [x1, y1, 0], [x1, y1, -d]).quad(f.skin, [x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], { tint: 0.6 });
  for (const [a, c, e, g] of [[x0, x0 + 0.05, y, y1], [x1 - 0.05, x1, y, y1], [x0, x1, y1 - 0.05, y1], [x0, x1, y, y + 0.06], [x0, x1, y + h / 2 - 0.025, y + h / 2 + 0.025], [x0 + w / 2 - 0.014, x0 + w / 2 + 0.014, y, y1]]) P.quad('plastic_white', [a, e, -d + 0.03], [c, e, -d + 0.03], [c, g, -d + 0.03], [a, g, -d + 0.03], { own: true, flat: true, tint: 0.8 });
  P.block(T, x0 - 0.08, x1 + 0.08, y - 0.1, y, -d, 0.09, { ch: 0 }); if (f.skin !== T) P.block('brick_c', x0 - 0.06, x1 + 0.06, y1, y1 + 0.24, 0, 0.012, { ch: 0, tint: 0.8 });
}
/** One house: its front, roof, chimney and the ends of its walls. */
export function townhouse(P: Pen, box: Box, side: Side, f: Front) {
  const F = frame(box, side), L = F.L, D = F.D, y0 = box[1], H = f.top - y0, gf = 3.6, n = f.storeys ?? 3, bays = f.bays ?? 3, sh = (H - gf - 0.7) / (n - 1), base = f.base ?? f.trim, w = 1.05;
  P.at(F.pos, F.rot, () => {
    const rows: Row[] = [], up = (i: number) => L * (i + 0.5) / bays;
    for (let k = 1; k < n; k++) for (let i = 0; i < bays; i++) rows.push({ x0: up(i) - w / 2, x1: up(i) + w / 2, y: gf + 0.55 + (k - 1) * sh, h: Math.min(k === 1 ? 2.1 : 1.6, sh - 0.75), out: (q, j) => window(q, f, up(i) - w / 2, up(i) + w / 2, gf + 0.55 + (k - 1) * sh, Math.min(k === 1 ? 2.1 : 1.6, sh - 0.75), j) });
    if (f.kind === 'pub') {
      // dark timber front: three wide windows with frosted lower panes, two doors, lamps over the fascia
      const T = 'castle_wood_b', B = 'painted_metal_green_b', C = L / 2; for (const [a, c] of [[0.5, C - 1.9], [C - 0.75, C + 0.75], [C + 1.9, L - 0.5]]) rows.push({ x0: a, x1: c, y: 1.0, h: 1.85, out: () => {
        P.quad('wallpaper_cream#glow0.6', [a, 1.0, -0.16], [c, 1.0, -0.16], [c, 2.85, -0.16], [a, 2.85, -0.16], { own: true, tint: 0.85 }); P.quad('curtain_net#glow0.75', [a, 1.0, -0.1], [c, 1.0, -0.1], [c, 1.8, -0.1], [a, 1.8, -0.1], { own: true, tint: 0.8 });
        for (let i = 0; i <= Math.round((c - a) / 0.5); i++) { const x = a + (c - a) * i / Math.round((c - a) / 0.5); P.bar(T, [x, 1.0, -0.06], [x, 2.85, -0.06], 0.05, 0.05); } for (const y of [1.0, 1.82, 2.42, 2.85]) P.bar(T, [a, y, -0.05], [c, y, -0.05], 0.05, 0.06); } });
      for (const x of [C - 1.32, C + 1.32]) rows.push({ x0: x - 0.5, x1: x + 0.5, y: 0.02, h: 2.85, out: () => { P.quad(T, [x - 0.5, 0.02, -0.3], [x + 0.5, 0.02, -0.3], [x + 0.5, 2.2, -0.3], [x - 0.5, 2.2, -0.3], { own: true }); P.quad('wallpaper_cream#glow0.5', [x - 0.4, 1.15, -0.28], [x + 0.4, 1.15, -0.28], [x + 0.4, 2.05, -0.28], [x - 0.4, 2.05, -0.28], { own: true, flat: true, tint: 0.7 }); P.quad('curtain_red#glow0.5', [x - 0.5, 2.25, -0.28], [x + 0.5, 2.25, -0.28], [x + 0.5, 2.87, -0.28], [x - 0.5, 2.87, -0.28], { own: true, tint: 0.7 }); P.quad(T, [x - 0.5, 0.02, 0], [x - 0.5, 0.02, -0.3], [x - 0.5, 2.87, -0.3], [x - 0.5, 2.87, 0]).quad(T, [x + 0.5, 0.02, -0.3], [x + 0.5, 0.02, 0], [x + 0.5, 2.87, 0], [x + 0.5, 2.87, -0.3]); } });
      for (const x of [0.22, C - 1.88 + 0.03, C - 0.79, C + 0.79, C + 1.85, L - 0.22]) { P.block(B, x - 0.1, x + 0.1, 0, 2.95, 0, 0.1, { ch: 0.01 }); P.block(B, x - 0.14, x + 0.14, 2.8, 2.98, 0, 0.17, { ch: 0.01 }); }
      P.block(B, 0.05, L - 0.05, 2.98, 3.5, 0, 0.14, { ch: 0.01 }); P.run(B, [[0.14, 3.48], [0.3, 3.55], [0.34, 3.62], [0, 3.66]], 0, L, null, null); for (const y of [3.06, 3.42]) P.block('gold_frame', 0.3, L - 0.3, y, y + 0.025, 0.14, 0.15, { ch: 0 });
      for (const x of [1.4, C, L - 1.4]) { P.tube('hull_black', [[x, 3.8, 0], [x, 3.95, 0.3], [x, 3.86, 0.5]], 0.018); P.pot('hull_black', [[0.14, 0], [0.05, 0.1], [0, 0.14]], [x, 3.74, 0.5], { seg: 8 }); P.pot('lamp_panel_on#glow1', [[0, 0], [0.09, 0], [0.09, 0.05]], [x, 3.7, 0.5], { seg: 8 }); }
      { const x = 0.5; P.bar('hull_black', [x, 5.35, 0], [x, 5.35, 1.15], 0.04, 0.04); P.at([x, 4.35, 0.62], [0, Math.PI / 2, 0], () => { P.block(B, -0.42, 0.42, 0, 0.95, -0.03, 0.03, { ch: 0.01 }); for (const s of [0, Math.PI]) P.at([0, 0, 0], [0, s, 0], () => { P.quad('painted_metal_red', [-0.34, 0.1, 0.034], [0.34, 0.1, 0.034], [0.34, 0.85, 0.034], [-0.34, 0.85, 0.034], { own: true, flat: true }); P.pot('gold_frame', [[0.16, 0], [0.16, 0.3], [0.05, 0.38], [0, 0.38]], [0, 0.28, 0], { seg: 10 }); }); }); }
    } else if (f.kind === 'arch') {
      // carriage arch to a mews: a lamp on its far side
      const a = L / 2 - 1.6, c = L / 2 + 1.6, hs = 2.5, r = 0.75, N = 8, Y = (t: number) => hs + r * Math.sin(Math.PI * t); rows.push({ x0: a, x1: c, y: 0, h: hs + r, out: () => {
        for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, X = (t: number) => a + (c - a) * t; P.quad(base, [X(t0), Y(t0), 0], [X(t1), Y(t1), 0], [X(t1), hs + r, 0], [X(t0), hs + r, 0]); P.quad(base, [X(t0), Y(t0), -D], [X(t1), Y(t1), -D], [X(t1), Y(t1), 0], [X(t0), Y(t0), 0], { tint: 0.5 }); P.quad(f.trim, [X(t0), Y(t0), 0.03], [X(t1), Y(t1), 0.03], [X(t1), Y(t1) + 0.3, 0.03], [X(t0), Y(t0) + 0.3, 0.03], { own: true, tint: i % 2 ? 1 : 0.9 }); }
        P.quad(base, [a, 0, 0], [a, 0, -D], [a, hs, -D], [a, hs, 0], { tint: 0.6 }).quad(base, [c, 0, -D], [c, 0, 0], [c, hs, 0], [c, hs, -D], { tint: 0.6 }); P.quad('castle_floor_b', [a - 3, 0.01, 0.6], [c + 3, 0.01, 0.6], [c + 3, 0.01, -D - 9], [a - 3, 0.01, -D - 9]);
        const z = -D - 8.5; P.quad('plastic_white', [a - 3, 0, z], [c + 3, 0, z], [c + 3, 5.4, z], [a - 3, 5.4, z], { tint: 1.5 }); for (const x of [L / 2 - 1.9, L / 2 + 0.5]) { P.quad('painted_metal_green', [x, 0, z + 0.04], [x + 2.0, 0, z + 0.04], [x + 2.0, 2.3, z + 0.04], [x, 2.3, z + 0.04], { own: true, tint: 1.4 }); P.quad('curtain_net#glow0.5', [x + 0.5, 3.1, z + 0.04], [x + 1.4, 3.1, z + 0.04], [x + 1.4, 4.2, z + 0.04], [x + 0.5, 4.2, z + 0.04], { own: true }); } P.pot('lamp_panel_on#glow1', [[0, 0], [0.12, 0], [0.12, 0.2], [0, 0.26]], [L / 2 + 0.3, 2.65, z + 0.25], { seg: 8 }); } });
      for (const x of [a - 0.35, c + 0.35]) P.block(f.trim, x - 0.22, x + 0.22, 0, 2.75, 0, 0.07, { ch: 0.01 }); for (const x of [0.75, L - 0.75]) if (L > 7) rows.push({ x0: x - 0.4, x1: x + 0.4, y: 1.05, h: 1.7, out: (q, j) => window(q, f, x - 0.4, x + 0.4, 1.05, 1.7, j) });
    } else {
      const d = f.seed % 2 ? L - 1.0 : 1.0, x = f.seed % 2 ? 0 : 2.0; for (let i = 0; i < 2; i++) { const c = x + (L - 2) * (i + 0.5) / 2; rows.push({ x0: c - 0.5, x1: c + 0.5, y: 1.05, h: 1.85, out: (q, j) => window(q, f, c - 0.5, c + 0.5, 1.05, 1.85, j) }); }
      rows.push({ x0: d - 0.5, x1: d + 0.5, y: 0.3, h: 2.65, out: () => { const M = f.door ?? 'painted_door'; P.quad(M, [d - 0.5, 0.3, -0.18], [d + 0.5, 0.3, -0.18], [d + 0.5, 2.35, -0.18], [d - 0.5, 2.35, -0.18], { own: true }); P.quad(P.h(f.seed, 9) < 0.35 ? 'wallpaper_cream#glow0.45' : 'glass_dark', [d - 0.5, 2.4, -0.18], [d + 0.5, 2.4, -0.18], [d + 0.5, 2.95, -0.18], [d - 0.5, 2.95, -0.18], { own: true }); P.quad(base, [d - 0.5, 0.3, 0], [d - 0.5, 0.3, -0.18], [d - 0.5, 2.95, -0.18], [d - 0.5, 2.95, 0]).quad(base, [d + 0.5, 0.3, -0.18], [d + 0.5, 0.3, 0], [d + 0.5, 2.95, 0], [d + 0.5, 2.95, -0.18]); } });
      for (const s of [-1, 1]) P.block(f.trim, d + s * 0.68 - 0.13, d + s * 0.68 + 0.13, 0.3, 3.0, 0, 0.12, { ch: 0.01 }); P.block(f.trim, d - 0.95, d + 0.95, 3.0, 3.26, 0, 0.5, { ch: 0.012 }); for (let k = 0; k < 2; k++) P.block('concrete_stained', d - 0.75, d + 0.75, 0, 0.15 + 0.15 * k, 0, 0.8 - 0.35 * k, { ch: 0.01 });
      for (let q = 0; q < 26; q++) { const u = 0.1 + q * (L - 0.2) / 26; if (d < L / 2 ? u > d + 0.85 : u < d - 0.85) P.bar('hull_black', [u, 0, 0.95], [u, 1.05, 0.95], 0.02, 0.02); } for (const [u, v] of d < L / 2 ? [[d + 0.85, L]] : [[0, d - 0.85]]) P.bar('hull_black', [u, 0.98, 0.95], [v, 0.98, 0.95], 0.03, 0.03);
    }
    wall(P, (y) => (y < gf ? base : f.skin), L, H, rows); rows.forEach((r, i) => r.out?.(P, i));
    for (const y of f.kind === 'pub' ? [] : [0.98, 1.85, 2.72]) for (const [a, c] of [[0, 0.14], [L - 0.14, L]]) P.quad('hull_black', [a, y, 0.004], [c, y, 0.004], [c, y + 0.03, 0.004], [a, y + 0.03, 0.004], { flat: true, tint: 0.5 }); // joints of the rusticated corner
    P.block(f.trim, 0, L, gf - 0.12, gf + 0.12, 0, 0.09, { ch: 0.01, skip: 'lr' }); P.run(f.trim, [[0, H - 0.62], [0.1, H - 0.58], [0.16, H - 0.44], [0.36, H - 0.36], [0.4, H - 0.24], [0, H - 0.18]], 0, L, 'open', 'open'); P.block(f.trim, 0, L, H, H + 0.09, -0.32, 0.05, { ch: 0.01, skip: 'lr' }); P.quad(f.skin, [L, H - 0.5, -0.3], [0, H - 0.5, -0.3], [0, H, -0.3], [L, H, -0.3]);
    P.tube('hull_black', [[0.14, 0, 0.09], [0.14, H - 0.7, 0.09]], 0.05, { seg: 7 });
    // slates from the lead behind the parapet to the ridge and down again, the walls between the houses, the back
    const e = H + 2.3, m = -D / 2, S = 'roof_slate_b'; P.quad('painted_metal_grey', [0, H - 0.4, -0.3], [L, H - 0.4, -0.3], [L, H - 0.4, -0.75], [0, H - 0.4, -0.75], { own: true, tint: 0.8 }); P.quad(S, [0, H - 0.4, -0.75], [L, H - 0.4, -0.75], [L, e, m], [0, e, m]).quad(S, [L, H - 0.4, -D], [0, H - 0.4, -D], [0, e, m], [L, e, m]);
    for (const x of [0, L]) { const s = x ? 1 : -1, V: V3[] = [[x, 0, 0], [x, 0, -D], [x, H, -D], [x, H, 0]]; P.quad(f.skin, ...((s > 0 ? V : [V[1], V[0], V[3], V[2]]) as [V3, V3, V3, V3])); for (const z of [0.012, -0.24]) { const X = x - (x ? 0.24 : 0) + (z > 0 ? (x ? 0.24 : 0) : (x ? 0 : 0.24)), T: V3[] = [[X, H - 0.4, 0], [X, H - 0.4, -D], [X, e + 0.22, m]], out = (z > 0) === (s > 0); P.poly(f.skin, out ? [T[0], T[1], T[2]] : [T[1], T[0], T[2]], { tint: 0.9 }); } }
    P.quad(f.skin, [L, 0, -D], [0, 0, -D], [0, H, -D], [L, H, -D]); if (P.h(f.seed, 4) < 0.6) { const x = L * (0.3 + 0.4 * P.h(f.seed, 2)); P.block('painted_metal_grey', x - 0.6, x + 0.6, H - 0.1, H + 1.2, -2.2, -1.05, { ch: 0, tint: 0.7 }); P.quad(P.h(f.seed, 6) < 0.3 ? LIT[0] : 'glass_dark', [x - 0.42, H + 0.15, -1.03], [x + 0.42, H + 0.15, -1.03], [x + 0.42, H + 1.02, -1.03], [x - 0.42, H + 1.02, -1.03], { own: true, flat: true }); }
  });
  const alongX = side === 'n' || side === 's', c: [number, number] = [(box[0] + box[3]) / 2, (box[2] + box[5]) / 2], w0 = 0.62, l = 1.9; if (alongX) stack(P, f.skin, box[0], c[1], w0, l, f.top + 0.6, f.top + 3.9, { pots: 5 }); else stack(P, f.skin, c[0], box[2], l, w0, f.top + 0.6, f.top + 3.9, { pots: 5 });
}
/** Street lamp that is only drawn: post, bracket, sodium light. */
export function post(P: Pen, x: number, y: number, z: number, dx: number, dz: number, h = 5.4) {
  const G = 'painted_metal_grey_b'; P.pot(G, [[0.11, 0], [0.11, 1.0], [0.065, 1.1], [0.05, h]], [x, y, z], { seg: 8 }); P.tube(G, [[x, y + h - 0.1, z], [x + dx * 0.4, y + h + 0.22, z + dz * 0.4], [x + dx * 1.2, y + h + 0.25, z + dz * 1.2]], 0.035); const X = x + dx * 1.45, Z = z + dz * 1.45;
  P.box(G, [0.24 + 0.5 * Math.abs(dx), 0.12, 0.24 + 0.5 * Math.abs(dz)], [X, y + h + 0.27, Z], { bevel: 0.03 }); P.box('wallpaper_cream#glow1', [0.16 + 0.4 * Math.abs(dx), 0.07, 0.16 + 0.4 * Math.abs(dz)], [X, y + h + 0.185, Z], { bevel: 0.02 });
}
