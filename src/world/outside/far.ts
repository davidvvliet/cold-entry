/**
 * Buildings one never walks to: tower blocks and office towers at night, 25 to 200 m off. Frame, floors and balconies are real relief, the glass behind them is one dark sheet, and only rooms with a light on are drawn singly.
 * No light of the level reaches them, so their materials glow a little by themselves (`dim`), as the town's haze lights them.
 */
import type { Mat, V3 } from '../../core/mesh';
import { around, frame, type Box, type Side } from './roof';
import type { Pen } from './pen';

export type TowerKind = 'flats' | 'grid' | 'ribbon' | 'curtain';
export interface TowerSpec {
  /** middle */ at: [number, number]; /** along x */ w: number; /** along z */ d: number; y0: number; y1: number; kind: TowerKind; /** sides one can see */ sides?: string;
  storey?: number; bay?: number; frame?: Mat; glass?: Mat; panel?: Mat; /** how much the frame glows by itself */ dim?: number; seed: number; /** share of rooms with a light on */ odds?: number; /** what the lamps are: cold tubes, warm bulbs, or by firm (left out) */ light?: 'cold' | 'warm'; /** ground floors: height of a dark lobby with a few lit doors */ lobby?: number; /** storeys with every light on: the cleaners */ full?: number[];
  /** stands over an older box: this much further out */ out?: number; plant?: 'house' | 'louvres' | 'mast' | 'none'; lamp?: boolean; /** side with the stairwell window */ stair?: Side;
}
export const dim = (m: Mat, g: number): Mat => `${m}#glow${+g.toFixed(3)}`;
const HOME: Mat[] = ['wallpaper_cream#glow0.8', 'plastic_cream#glow0.55', 'curtain_red#glow0.55', 'curtain_net#glow0.5', 'wallpaper_cream#glow0.45', 'curtain_green#glow0.45', 'wallpaper_red#glow0.5', 'plastic_cream#glow0.8'], OFFICE: Mat[] = ['lamp_panel_on#glow0.5', 'lamp_panel_on#glow0.3', 'plastic_cream#glow0.5', 'wallpaper_cream#glow0.45', 'blinds#glow0.3', 'curtain_net#glow0.4', 'plastic_cream#glow0.3'];
const COLD: Mat[] = ['lamp_panel_on#glow0.5', 'lamp_panel_on#glow0.3', 'blinds#glow0.3'], WARM: Mat[] = ['wallpaper_cream#glow0.55', 'plastic_cream#glow0.35', 'wallpaper_red#glow0.35'];
const BLACK = 'hull_black#glow0';

export function tower(P: Pen, t: TowerSpec): Box {
  const e = t.out ?? 0, H = t.y1 - t.y0, st = t.storey ?? (t.kind === 'flats' ? 2.8 : 3.5), n = Math.max(2, Math.round(H / st)), h = H / n, g = t.dim ?? 0.04, F = dim(t.frame ?? 'concrete_wall', g * 1.7), G = dim(t.glass ?? 'glass_dark', g * 0.5), A = dim(t.panel ?? 'painted_metal_blue', g * 0.7), flats = t.kind === 'flats', curtain = t.kind === 'curtain', odds = t.odds ?? 0.15, [x, z] = t.at;
  const b: Box = [x - t.w / 2 - e, t.y0, z - t.d / 2 - e, x + t.w / 2 + e, t.y1, z + t.d / 2 + e];
  for (const sd of (t.sides ?? 'nsew') as Iterable<Side>) {
    const f = frame(b, sd), L = f.L, m = Math.max(2, Math.round(L / (t.bay ?? (flats ? 3.3 : 1.6)))), w = L / m, side = 'nsew'.indexOf(sd), rnd = (i: number, k: number) => P.h(i * 1.37 + t.seed * 5.1 + side * 11, k * 2.11 + t.seed), blank = flats && L < Math.max(t.w, t.d) - 1, u = (k: number, v: number) => L * k / m + v;
    P.at(f.pos, f.rot, () => {
      const q = (M: Mat, x0: number, x1: number, y0: number, y1: number, zz: number, tint = 1) => { if (!P.fine && zz < 0.1) zz *= 3.5; /* a hundred metres off classic cannot tell 3 cm of depth: lit windows broke into splinters */ P.quad(M, [x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz], { own: true, tint, flat: true }); };
      P.quad(blank ? F : G, [0, 0, 0], [L, 0, 0], [L, H, 0], [0, H, 0]);
      if (blank) { // gable of a slab: joints of its panels and one strip of bathroom windows
        for (let k = 1; k < n; k++) { q(BLACK, 0, L, k * h - 0.04, k * h + 0.04, 0.03); q(rnd(k, 3) < odds * 1.4 ? HOME[Math.floor(rnd(k, 9) * 5)] : dim('glass_dark', g * 0.4), L / 2 - 0.45, L / 2 + 0.45, k * h + 1.0, k * h + 1.9, 0.05); } for (const v of [L / 3, L * 2 / 3]) q(BLACK, v - 0.03, v + 0.03, 0, H, 0.03); return;
      }
      const stair = t.stair === sd ? Math.floor(m / 2) : -1, sill = flats ? 1.0 : t.kind === 'ribbon' ? 1.25 : 0.55;
      for (let k = 0; k < n; k++) { const y = k * h, full = t.full?.includes(k);
        if (curtain) q(dim('hull_black', g * 0.35), 0, L, y - 0.06, y + 0.42, 0.04); else P.block(F, 0, L, y - 0.15, y + (flats ? 0.12 : sill), 0, flats ? 0.18 : 0.3, { skip: 'lr', ch: 0, tint: (0.8 + 0.2 * rnd(k, 1)) * (1.3 - 0.5 * k / n) /* the street lights it from below */ });
        for (let i = 0; i < m; i++) { const r = rnd(i, k), c = rnd(k * 1.9, i + 40), y0 = y + sill + 0.05, y1 = y + h - 0.35;
          if (i === stair) { q(dim('lamp_panel_on', 0.22 + 0.1 * c), u(i, w * 0.2), u(i, w * 0.8), y + 0.2, y + h - 0.2, 0.05, 0.8); P.bar(BLACK, [u(i, w * 0.2), y + 0.3 + (k % 2) * (h - 0.9), 0.09], [u(i, w * 0.8), y + h - 0.6 - (k % 2) * (h - 0.9), 0.09], 0.05, 0.16); continue; }
          if (flats) {
            if (i % 2 === (t.seed & 1)) q(A, u(i, 0.2), u(i, w - 0.2), y + 0.12, y0, 0.05, 0.7 + 0.5 * rnd(i, 7)); if (r >= odds) continue; const v = 0.25 + 0.2 * c, mid = v + (w - v - 0.35) * 0.62; q(HOME[Math.floor(c * HOME.length)], u(i, v), u(i, w - 0.35), y0, y1, 0.04);
            if (P.fine) { q(dim('plastic_white', g), u(i, mid - 0.04), u(i, mid + 0.04), y0, y1, 0.07); if (c > 0.6) q('curtain_net#glow0.12', u(i, v), u(i, v + 0.5), y0, y1, 0.06); }
          } else if (y < (t.lobby ?? 0)) { if (r < 0.12) q('wallpaper_cream#glow0.5', u(i, 0.06), u(i, w - 0.06), y + 0.1, y1, 0.32); else q(dim('glass_dark', g * 0.2), u(i, 0), u(i, w), y, y + h, 0.31, 0.5);
          } else if (full || r < odds) {
            const d = full ? 0.28 * c : rnd(Math.floor(i / 3) + 90, k * 1.7) /* three bays are one firm and have the same lamps */, M = (t.light === 'warm' ? WARM : t.light === 'cold' ? COLD : OFFICE)[Math.floor(d * (t.light ? 3 : OFFICE.length))], y2 = curtain ? y + 0.42 : y0, x0 = u(i, 0.06), x1 = u(i, w - 0.06), o = rnd(i * 2.3 + 7, k * 1.3 + 5);
            // what one sees of a room at night: mostly the light of a corridor through an open door; some are lit, and then the lamp's line shows under the ceiling, and desks stand dark before the wall; here and there a blind is down
            if (!full && o < 0.5) q(M, x0, x1, y2, y1, 0.03, 0.16 + 0.2 * c); else if (o < 0.62) { q(M, x0, x1, y2, y1, 0.03, 0.42); if (P.fine) for (let j = 1; j < 6; j++) q(BLACK, x0, x1, y2 + (y1 - y2) * j / 6 - 0.012, y2 + (y1 - y2) * j / 6 + 0.012, 0.045, 0.5); }
            else { q(M, x0, x1, y2, y1, 0.03, 0.55 + 0.3 * c); if (P.fine) { q(M, x0, x1, y1 - 0.42, y1, 0.04, 0.38); q(t.light === 'warm' ? 'plastic_cream#glow1.0' : 'lamp_panel_on#glow1.1', x0 + w * 0.12, x1 - w * 0.12, y1 - 0.4, y1 - 0.33, 0.045); q(BLACK, x0, x1, y2, y2 + 0.16 + 0.22 * rnd(i, k + 3), 0.045); } }
          }
        }
        if (flats) for (let i = t.seed & 1; i < m; i += 2) { // balconies: slab, coloured panel, its unlit inside, washing
          if (i === stair) continue; P.block(F, u(i, 0.12), u(i, w - 0.12), y - 0.14, y + 0.02, 0, 1.25, { ch: 0 }); q(A, u(i, 0.12), u(i, w - 0.12), y + 0.1, y + 1.05, 1.24, 0.6 + 0.5 * rnd(i, k + 9)); P.quad(A, [u(i, w - 0.12), y + 0.1, 1.2], [u(i, 0.12), y + 0.1, 1.2], [u(i, 0.12), y + 1.05, 1.2], [u(i, w - 0.12), y + 1.05, 1.2], { flat: true, tint: 0.4 });
          if (P.fine && rnd(k, i + 70) > 0.72) for (let j = 0; j < 4; j++) q(dim(['bed_linen', 'shirt_blue', 'curtain_red', 'wool_olive'][j], 0.06), u(i, 0.4 + j * 0.5), u(i, 0.78 + j * 0.5), y + 1.1, y + 1.75, 1.0);
        }
      }
      for (let i = 0; i <= m; i++) { if (t.kind === 'ribbon' && i % 4) continue; const v = u(i, 0), a = t.kind === 'grid' ? 0.24 : curtain ? 0.035 : flats ? 0.11 : 0.22; P.block(curtain ? dim('galvanised', g * 0.8) : F, Math.max(0, v - a), Math.min(L, v + a), 0, H, 0, t.kind === 'grid' ? 0.55 : curtain ? 0.16 : flats ? 0.3 : 0.4, { skip: 'tb', ch: 0 }); }
    });
  }
  roofOf(P, t, b, F, g); return b;
}
/** Kerb, lift house or cooling plant, water tank, aerials, mast, red lamps. */
function roofOf(P: Pen, t: TowerSpec, b: Box, F: Mat, g: number) {
  const [x, z] = t.at, R = dim('concrete_wall_c', g), S = dim('hull_black', g * 0.4), Y = t.y1, H = Y - t.y0, k = P.h(t.seed, 3), flat = (M: Mat, x0: number, z1: number, w: number, d: number, y: number) => P.at([x0, y, z1], [-Math.PI / 2, 0, 0], () => P.quad(M, [0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]));
  flat(dim('asphalt', g * 0.6), b[0], b[5], b[3] - b[0], b[5] - b[2], Y + 0.1); around(P, b, (L) => { P.block(F, 0, L, H - 0.2, H + 0.9, -0.3, 0.32, { skip: 'lr', ch: 0 }); /* its inner face, seen across the roof from higher up */ P.quad(F, [L - 0.3, H, -0.3], [0.3, H, -0.3], [0.3, H + 0.9, -0.3], [L - 0.3, H + 0.9, -0.3], { flat: true, tint: 0.55 }); });
  if (t.plant !== 'none') {
    const pw = t.w * (0.34 + 0.2 * k), pd = Math.min(t.d * 0.6, 9), px = x + (k - 0.5) * t.w * 0.3, ph = 3 + 2.4 * k, B: Box = [px - pw / 2, Y, z - pd / 2, px + pw / 2, Y + ph, z + pd / 2], T = Y + ph, flats = t.kind === 'flats';
    around(P, B, (L) => {
      P.quad(t.plant === 'louvres' ? S : R, [0, 0, 0], [L, 0, 0], [L, ph, 0], [0, ph, 0]); P.block(F, 0, L, ph - 0.2, ph + 0.15, 0, 0.2, { skip: 'lr', ch: 0 });
      if (t.plant === 'louvres') for (let i = 0; i * 0.32 < ph - 0.5; i++) P.quad(dim('galvanised', g * 0.9), [0.1, i * 0.32, 0.14], [L - 0.1, i * 0.32, 0.14], [L - 0.1, i * 0.32 + 0.24, 0.02], [0.1, i * 0.32 + 0.24, 0.02], { flat: true, own: true }); else P.quad('lamp_panel_on#glow0.16', [L * 0.3, 0.9, 0.03], [L * 0.3 + 1, 0.9, 0.03], [L * 0.3 + 1, 2.4, 0.03], [L * 0.3, 2.4, 0.03], { own: true, flat: true });
    });
    flat(R, B[0], B[5], pw, pd, T + 0.1); P.pot(R, [[1.3, 0], [1.3, 2.1], [0, 2.4]], [x - t.w * 0.32, Y, z + t.d * 0.16], { seg: 14 }); for (let i = 0; i < 4; i++) P.box(dim('galvanised', g), [1.2, 1.0, 0.9], [x + t.w * (0.18 + 0.07 * i), Y + 0.5, z - t.d * 0.25 + 0.3 * (i % 2)]);
    for (let i = 0; i < (flats ? 5 : 2); i++) { const ax = px + (P.h(i, t.seed) - 0.5) * pw, az = z + (P.h(t.seed, i) - 0.5) * pd, ah = 2 + 2.5 * P.h(i, 5); P.bar(S, [ax, T, az], [ax, T + ah, az], 0.06, 0.06); for (let j = 0; j < 5; j++) { const l = 0.5 - 0.05 * j, y = T + ah - 0.1 - (flats ? 0 : j * 0.25), zz = az + (flats ? j * 0.24 : 0); P.bar(S, [ax - l, y, zz], [ax + l, y, zz], 0.03, 0.03); } }
    if (t.plant === 'mast') { for (const [r, y0, y1] of [[0.45, 0, 6], [0.28, 6, 13], [0.1, 13, 19]]) { for (let a = 0; a < 3; a++) { const c = Math.cos(a * 2.09) * r, s = Math.sin(a * 2.09) * r; P.bar(S, [px + c, T + y0, z + s], [px + c * 0.8, T + y1, z + s * 0.8], 0.09, 0.09); } for (let y = y0; y < y1; y += 1.1) P.bar(S, [px - r, T + y, z], [px + r, T + y + 1.1, z], 0.05, 0.05); } lampAt(P, [px, T + 19.3, z]); }
    if (P.fine) around(P, b, (L) => { P.bar(S, [0, H + 1.9, -0.4], [L, H + 1.9, -0.4], 0.05, 0.05); for (let i = 0; i * 2.4 < L; i++) P.bar(S, [i * 2.4, H + 0.9, -0.4], [i * 2.4, H + 1.9, -0.4], 0.04, 0.04); });
  }
  if (t.lamp) for (const [a, c] of [[b[0] + 0.6, b[2] + 0.6], [b[3] - 0.6, b[5] - 0.6], [b[0] + 0.6, b[5] - 0.6], [b[3] - 0.6, b[2] + 0.6]]) lampAt(P, [a, Y + 1.5, c]);
}
/** Tower crane: mast at x, z, jib turned by yaw (degrees), a lamp at each end. */
export function crane(P: Pen, x: number, z: number, y0: number, y1: number, yaw: number, reach = 34) {
  const Y = dim('painted_metal_yellow', 0.09), lat = (a: V3, b: V3, s: number, up: 0 | 1) => { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (s * 1.6))), at = (k: number, u: number, v: number): V3 => { const f = k / n, p = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * f); return up ? [p[0] + u * s / 2, p[1], p[2] + v * s / 2] : [p[0], p[1] + (v > 0 ? s * 0.9 : 0), p[2] + (v > 0 ? 0 : u * s / 2)]; }, C: [number, number][] = up ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, -1], [0, 1]]; for (const [i, c] of C.entries()) { P.bar(Y, at(0, ...c), at(n, ...c), s * 0.1, s * 0.1); const d = C[(i + 1) % C.length]; for (let k = 0; k < n; k++) P.bar(Y, at(k, ...(k % 2 ? c : d)), at(k + 1, ...(k % 2 ? d : c)), s * 0.055, s * 0.055); } };
  P.at([x, 0, z], [0, yaw * Math.PI / 180, 0], () => { lat([0, y0, 0], [0, y1, 0], 1.8, 1); lat([0, y1, 0], [reach, y1, 0], 1.3, 0); lat([-reach * 0.32, y1, 0], [0, y1, 0], 1.3, 0); lat([0, y1, 0], [0, y1 + 5.5, 0], 1.1, 1); for (const e of [reach * 0.72, -reach * 0.3]) P.bar(BLACK, [0, y1 + 5.4, 0], [e, y1 + 1.2, 0], 0.09, 0.09); P.box(dim('concrete_wall', 0.05), [2.6, 2.2, 1.4], [-reach * 0.27, y1 - 0.9, 0]); P.box(dim('painted_metal_grey', 0.06), [1.5, 1.9, 1.4], [1.4, y1 - 0.4, 1.2]); P.bar(BLACK, [reach * 0.55, y1, 0], [reach * 0.55, y1 - 13, 0], 0.07, 0.07); P.box(BLACK, [0.5, 0.8, 0.5], [reach * 0.55, y1 - 13.3, 0]); lampAt(P, [0, y1 + 6, 0], 0.4); lampAt(P, [reach, y1 + 1.5, 0], 0.3); });
}
/** Red lamp that keeps aeroplanes off. */
export function lampAt(P: Pen, p: V3, s = 0.34) { P.box('painted_metal_red#glow2.2', [s, s * 1.3, s], p, { flat: true }); P.box(BLACK, [s * 0.4, s * 2, s * 0.4], [p[0], p[1] - s * 1.6, p[2]], { flat: true }); }
/** Letters of bent glass tube on a frame, strokes on a 4 by 6 grid. Only invented names, listed in docs/WORDING.md. */
const LETTERS: Record<string, number[][]> = { A: [[0, 0, 2, 6, 4, 0], [0.8, 2.2, 3.2, 2.2]], D: [[0, 0, 0, 6, 2.4, 6, 4, 4.4, 4, 1.6, 2.4, 0, 0, 0]], E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3, 3]], I: [[2, 0, 2, 6]], K: [[0, 0, 0, 6], [4, 6, 0, 2.6], [1.2, 3.6, 4, 0]], L: [[0, 6, 0, 0, 4, 0]], M: [[0, 0, 0, 6, 2, 2.4, 4, 6, 4, 0]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], O: [[1.2, 0, 0, 1.4, 0, 4.6, 1.2, 6, 2.8, 6, 4, 4.6, 4, 1.4, 2.8, 0, 1.2, 0]], R: [[0, 0, 0, 6, 2.8, 6, 4, 5, 4, 3.8, 2.8, 2.9, 0, 2.9], [2.2, 2.9, 4, 0]], S: [[0, 0.9, 1.2, 0, 2.9, 0, 4, 1.1, 3.4, 2.7, 0.6, 3.6, 0, 4.9, 1.2, 6, 2.8, 6, 3.9, 5.1]], T: [[2, 0, 2, 6], [0, 6, 4, 6]], V: [[0, 6, 2, 0, 4, 6]] };
/** In a wall's frame: the text's middle at x, its foot at y, letters h high. A letter without strokes stops the build. */
export function neon(P: Pen, text: string, x: number, y: number, h: number, mat: Mat, z = 0.5, bold = 1) {
  const s = h / 6, a = 5.6 * s, x0 = x - (text.length * a - 1.6 * s) / 2, M = dim('hull_black', 0.01);
  [...text].forEach((c, i) => { if (c === ' ') return; const ls = LETTERS[c]; if (!ls) throw new Error(`neon: no letter "${c}"`); for (const l of ls) for (let k = 2; k < l.length; k += 2) { const p = (j: number, d: number): V3 => [x0 + i * a + l[j] * s, y + l[j + 1] * s, d]; P.bar(M, p(k - 2, z - 0.12), p(k, z - 0.12), h * 0.13 / bold, h * 0.13 / bold); P.bar(mat, p(k - 2, z), p(k, z), h * (P.fine ? 0.045 : 0.075) * bold, h * (P.fine ? 0.045 : 0.075) * bold, { flat: true }); } });
  for (const v of [0.12, 0.85]) P.bar(M, [x0 - s, y + h * v, z - 0.25], [x0 + text.length * a, y + h * v, z - 0.25], 0.12, 0.12);
}
/** The town's edge, so that the sky does not end in a line: two rows of roofs round a point, seen as outlines with a few lit windows and the lamps of streets between them. Angles in degrees, 0 is north (-z), 90 east. */
export function skyline(P: Pen, o: { at: [number, number]; r: number; from: number; to: number; y0: number; /** tops lie between */ lo: number; hi: number; seed: number; dim?: number; lit?: number; /** height of the streets, when the outlines reach further down (y0) so that nothing shows below them */ street?: number }) {
  const g = o.dim ?? 0.02;
  for (const row of [1, 0]) {
    const R = o.r * (1 + row * 0.22), M = dim('concrete_wall', g * (1 + row * 0.5)); let a = o.from, i = 0;
    while (a < o.to) {
      const k = P.h(i + o.seed, row * 7 + 1), c = P.h(row * 3 + 2, i * 1.3 + o.seed), w = 11 + 20 * k, tall = P.h(i * 2.7, o.seed + row) > 0.86 ? 1.7 : 1, H = o.lo - o.y0 + (o.hi - o.lo) * (c * 0.7 + 0.3 * row) * tall, t = (a + w / R * 28.6) * Math.PI / 180;
      P.at([o.at[0] + Math.sin(t) * R, o.y0, o.at[1] - Math.cos(t) * R], [0, -t, 0], () => {
        const q = (m: Mat, x0: number, x1: number, y0: number, y1: number, z = 0) => P.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { flat: true, own: true }), L = w / 2 + 0.5;
        q(M, -L, L, 0, H); if (c < 0.45) P.quad(M, [-L, H, 0], [L, H, 0], [L * 0.8, H + 4, 0], [-L * 0.8, H + 4, 0], { flat: true, own: true }); else if (c < 0.8) q(M, -L * 0.3, L * 0.25, H, H + 2.6); if (tall > 1) P.bar(M, [0, H, 0], [0, H + 6, 0], 0.2, 0.2);
        const n = Math.round(w * H / 60 * (o.lit ?? 1)); for (let j = 0; j < n; j++) { const x = -L + 1.5 + Math.floor(P.h(j, i + row) * (w - 3) / 2) * 2, y = H - 2.6 - Math.floor(P.h(i, j + 5) * (H - 4) / 3.2) * 3.2; q(HOME[Math.floor(P.h(j + 3, i) * HOME.length)].replace(/#glow.*/, '#glow2.2'), x, x + 1.1, y, y + 1.4, 0.3); }
        if (row === 0) for (const x of [-L * 0.6, L * 0.5]) { const y = (o.street ?? o.y0) - o.y0 + 5; P.flat.quad('glow_sodium#add', [x - 2.2, y, 1.5], [x + 2.2, y, 1.5], [x + 2.2, y + 4.4, 1.5], [x - 2.2, y + 4.4, 1.5], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); };
      });
      a += w / R * 57.3; i++;
    }
  }
}
