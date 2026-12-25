/** Dressed stone of the Middle Ages and of those who copied them: hood moulds, corbel tables, drip courses, portals, arrow loops, lead pipes with hoppers, snow on ledges. All in a wall's frame: x right, y up, z out. */
import type { Mat, V2, V3 } from '../../core/mesh';
import type { Pen, End, Ink, Prof } from './pen';
import * as part from './parts';

/** Height of a pointed arch over half its width: 0 at the springing (|u| = 1), 1 at the crown. The same curve as the castle's windows (m5/kit.ts). */
export const curve = (u: number, c = 0.45) => Math.sqrt(Math.max(0, (1 + c) ** 2 - (Math.abs(u) + c) ** 2)) / Math.sqrt((1 + c) ** 2 - c * c);
/** Line of an opening's arch from the left springing over the crown to the right one, pushed outwards by r. */
function line(m: number, half: number, ys: number, rise: number, r: number, n: number, c: number): V2[] {
  const raw: V2[] = []; for (let i = -n; i <= n; i++) { const u = i / n, s = Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.6); raw.push([m + s * half, ys + rise * curve(s, c)]); }
  return raw.map((p, i) => { if (i === n) { const q = raw[n - 1], a = Math.atan2(p[1] - q[1], p[0] - q[0]); return [p[0], p[1] + r / Math.max(0.35, Math.cos(a))] as V2; } const a = raw[Math.max(0, i - 1)], b = raw[Math.min(2 * n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i === 0) return [p[0] - r, p[1]] as V2; if (i === 2 * n) return [p[0] + r, p[1]] as V2; return [p[0] - (b[1] - a[1]) / l * r, p[1] + (b[0] - a[0]) / l * r] as V2; });
}
/** A section [away from the opening, out of the wall] swept over the arch. */
export function sweep(P: Pen, mat: Mat, m: number, half: number, ys: number, rise: number, sec: V2[], o: Ink & { c?: number } = {}) {
  const n = P.fine ? 14 : 5, L = sec.map(([r]) => line(m, half, ys, rise, r, n, o.c ?? 0.45));
  for (let k = 1; k < sec.length; k++) for (let i = 0; i < 2 * n; i++) { const a = L[k - 1][i], b = L[k - 1][i + 1], c = L[k][i + 1], d = L[k][i], z = sec[k - 1][1], w = sec[k][1]; P.quad(mat, [a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], w], [d[0], d[1], w], o); }
}
/** Snow that has settled on a ledge standing out of the wall, its edge a little over. */
export function snow(P: Pen, x0: number, x1: number, y: number, out: number, h = 0.07, a: End = null, b: End = null) { P.run('snow', P.fine ? [[out - 0.02, y - 0.004], [out + 0.018, y + h * 0.18], [out + 0.02, y + h * 0.5], [out * 0.86, y + h * 0.86], [out * 0.45, y + h], [0, y + h * 1.35]] : [[out + 0.015, y - 0.004], [out * 0.9, y + h], [0, y + h * 1.3]], x0, x1, a, b); }
/** Drip course: hollow below, sloped on top. Its upper edge is at y + h. */
export const drip = (y: number, h: number, out: number): Prof => [[0, y], [out * 0.35, y + h * 0.05], [out * 0.5, y + h * 0.22], [out * 0.85, y + h * 0.36], [out, y + h * 0.4], [out, y + h * 0.62], [0, y + h]];
/** Dressings of a pointed window: long and short jamb stones, voussoirs, hood mould with label stops, sill with a drip. y is its foot. */
export function gothic(P: Pen, mat: Mat, x0: number, x1: number, y: number, h: number, o: { tint?: number; snow?: boolean; sill?: boolean; rise?: number } = {}) {
  const w = x1 - x0, m = (x0 + x1) / 2, rise = o.rise ?? w * 0.86, ys = y + h - rise, t = o.tint ?? 1, r = Math.min(0.24, 0.13 + w * 0.06), z = 0.028;
  sweep(P, mat, m, w / 2, ys, rise, [[0, -0.05], [0.045, z], [r, z], [r, 0]], { tint: t });
  sweep(P, mat, m, w / 2, ys, rise, [[r, 0], [r + 0.012, 0.05], [r + 0.035, 0.1], [r + 0.075, 0.1], [r + 0.115, 0]], { tint: t * 0.96 });
  if (P.fine) for (const s of [-1, 1]) for (let i = 1; i < 6; i++) { const u = 1 - (1 - i / 6) ** 1.6, p = line(m, w / 2, ys, rise, 0.05, 6, 0.45), q = line(m, w / 2, ys, rise, r - 0.004, 6, 0.45), k = 6 + s * i; void u; P.bar('concrete_stained', [p[k][0], p[k][1], z], [q[k][0], q[k][1], z], 0.007, 0.004, { tint: 0.35, flat: true }); }
  for (const s of [-1, 1]) {
    const e = s < 0 ? x0 : x1, n = Math.max(2, Math.round((ys - y) / 0.36)), H = (ys - y) / n; for (let i = 0; i < n; i++) { const l = i % 2 ? r + 0.02 : r + 0.15, a = Math.min(e + s * 0.045, e + s * l), b = Math.max(e + s * 0.045, e + s * l); P.block(mat, a, b, y + i * H + 0.004, y + (i + 1) * H - 0.004, 0, z, { ch: 0.008, tint: t * (0.92 + 0.14 * P.h(i + e, y)) }); }
    P.quad(mat, s < 0 ? [e - 0.045, y, z] : [e, y, -0.05], s < 0 ? [e, y, -0.05] : [e + 0.045, y, z], s < 0 ? [e, ys, -0.05] : [e + 0.045, ys, z], s < 0 ? [e - 0.045, ys, z] : [e, ys, -0.05], { tint: t * 0.95 });
    // label stop: a worn boss under the end of the mould
    P.knob(mat, P.fine ? [[0.075, 0], [0.085, 0.05], [0.07, 0.1], [0.035, 0.125], [0, 0.13]] : [[0.08, 0], [0.07, 0.1], [0, 0.12]], e + s * (r + 0.055), ys - 0.03, 0, { tint: t * 0.9 });
  }
  if (o.sill !== false) { P.run(mat, drip(y - 0.16, 0.17, 0.1), x0 - 0.14, x1 + 0.14, null, null, { tint: t }); if (o.snow) snow(P, x0 - 0.12, x1 + 0.12, y - 0.05, 0.095, 0.06); }
  if (o.snow) { const n = P.fine ? 10 : 5, A = line(m, w / 2, ys, rise, r + 0.06, n, 0.45), B = line(m, w / 2, ys, rise, r + 0.06, n, 0.45); for (let i = 0; i < 2 * n; i++) { const a = A[i], b = A[i + 1], sl = Math.abs((b[1] - a[1]) / Math.max(0.01, Math.abs(b[0] - a[0]))), f = Math.max(0, 1 - sl / 1.6) * 0.075; if (f < 0.008) continue; const c = B[i + 1], d = B[i]; P.quad('snow', [a[0], a[1], 0.112], [b[0], b[1], 0.112], [c[0], c[1] + f, 0.07], [d[0], d[1] + f, 0.07]).quad('snow', [d[0], d[1] + f, 0.07], [c[0], c[1] + f, 0.07], [c[0], c[1] + f + 0.02, 0], [d[0], d[1] + f + 0.02, 0]); } }
}
/** Corbels with quarter-round faces that carry a parapet, and the string course on them. y is the course's upper edge. */
export function corbelTable(P: Pen, mat: Mat, x0: number, x1: number, y: number, o: { step?: number; w?: number; out?: number; h?: number; a?: End; b?: End; tint?: number; snow?: boolean } = {}) {
  const out = o.out ?? 0.24, h = o.h ?? 0.5, w = o.w ?? 0.26, n = Math.max(1, Math.round((x1 - x0) / (o.step ?? 0.8))), t = o.tint ?? 1, c = 0.2, y0 = y - c;
  if (!P.fine) P.quad(mat, [x0, y0 - h * 0.8, 0.012], [x1, y0 - h * 0.8, 0.012], [x1, y0, 0.012], [x0, y0, 0.012], { tint: t * 0.42 }); // their shade
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n, q = t * (P.fine ? 1 : 1.15) * (0.88 + 0.2 * P.h(x, y)), p: Prof = P.fine ? [[0, y0 - h], [out * 0.3, y0 - h * 0.97], [out * 0.42, y0 - h * 0.82], [out * 0.46, y0 - h * 0.56], [out * 0.62, y0 - h * 0.52], [out * 0.82, y0 - h * 0.36], [out * 0.9, y0 - h * 0.12], [out * 0.9, y0]] : [[0, y0 - h], [out * 0.45, y0 - h * 0.8], [out * 0.9, y0 - h * 0.2], [out * 0.9, y0]]; P.run(mat, p, x - w / 2, x + w / 2, null, null, { tint: q }); }
  P.run(mat, [[0, y0], [out, y0], [out + 0.03, y0 + c * 0.35], [out + 0.03, y0 + c * 0.7], [0, y0 + c]], x0, x1, o.a ?? null, o.b ?? null, { tint: t }); if (o.snow) snow(P, x0, x1, y - c * 0.22, out + 0.02, 0.08, o.a ?? null, o.b ?? null);
}
/** Arrow loop: a slit with a round foot, in a dressed surround. Nothing behind it. */
export function loop(P: Pen, mat: Mat, x: number, y: number, h = 1.3, o: { cross?: boolean; tint?: number } = {}) {
  const t = o.tint ?? 1; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.block(mat, x + (s < 0 ? -(i % 2 ? 0.34 : 0.24) : 0.04), x + (s < 0 ? -0.04 : (i % 2 ? 0.34 : 0.24)), y + h * i / 4 + 0.004, y + h * (i + 1) / 4 - 0.004, 0, 0.03, { ch: 0.012, tint: t * (0.9 + 0.16 * P.h(i, x)) });
  P.block(mat, x - 0.28, x + 0.28, y + h, y + h + 0.2, 0, 0.03, { ch: 0.012, tint: t }); P.block(mat, x - 0.28, x + 0.28, y - 0.16, y, 0, 0.03, { ch: 0.012, tint: t }); P.quad('hull_black', [x - 0.045, y, 0.004], [x + 0.045, y, 0.004], [x + 0.045, y + h, 0.004], [x - 0.045, y + h, 0.004], { tint: 0.3 });
  P.knob('hull_black', [[0.085, 0.0315], [0, 0.0315]], x, y + 0.08, 0, { tint: 0.3 }); if (o.cross) P.quad('hull_black', [x - 0.2, y + h * 0.58, 0.0315], [x + 0.2, y + h * 0.58, 0.0315], [x + 0.2, y + h * 0.58 + 0.07, 0.0315], [x - 0.2, y + h * 0.58 + 0.07, 0.0315], { tint: 0.3 });
}
/** Square lead pipe under a gargoyle's successor: hopper with a date, ears every two metres. From y1 down to y0. */
export function leadPipe(P: Pen, x: number, y0: number, y1: number, o: { mat?: Mat; year?: boolean } = {}) {
  const M = o.mat ?? 'galvanised_b', t = 0.5; P.block(M, x - 0.055, x + 0.055, y0, y1, 0.012, 0.1, { own: true, turn: true, ch: 0.012, tint: t }); P.run(M, [[0.02, y1 - 0.12], [0.13, y1 - 0.1], [0.2, y1 + 0.08], [0.2, y1 + 0.26], [0.225, y1 + 0.27], [0.225, y1 + 0.32], [0.02, y1 + 0.32]], x - 0.2, x + 0.2, null, null, { own: true, tint: t * 1.1 });
  for (let y = y0 + 0.9; y < y1 - 0.3; y += 1.9) { P.block(M, x - 0.17, x + 0.17, y, y + 0.09, 0, 0.026, { own: true, ch: 0.004, tint: t }); P.block(M, x - 0.07, x + 0.07, y - 0.02, y + 0.11, 0.012, 0.114, { own: true, ch: 0.01, tint: t * 1.2 }); }
  P.tube(M, [[x, y0 + 0.05, 0.056], [x, y0 - 0.05, 0.06], [x, y0 - 0.1, 0.09]], 0.045, { own: true, tint: t });
}
/** Pointed doorway in three orders with shafts, capitals and a hood. y is the threshold; the opening itself stays free. */
export function portal(P: Pen, mat: Mat, x0: number, x1: number, y: number, h: number, o: { tint?: number; snow?: boolean; rise?: number; orders?: number; /** height of a square opening under the arch: the field above it is filled and carries a shield */ field?: number; fieldTint?: number } = {}) {
  const w = x1 - x0, m = (x0 + x1) / 2, rise = o.rise ?? w * 0.5, ys = y + h - rise, t = o.tint ?? 1, N = o.orders ?? 2, d = 0.15;
  for (let k = 0; k < N; k++) { const r = k * d, z = 0.012 + k * 0.012; sweep(P, mat, m, w / 2, ys, rise, [[r, 0], [r + 0.012, z + 0.02], [r + 0.05, z + 0.055], [r + 0.09, z + 0.03], [r + d, z + 0.03]], { tint: t * (k % 2 ? 1 : 0.9), c: 0.3 });
    for (const s of [-1, 1]) { const x = (s < 0 ? x0 : x1) + s * (r + 0.055); P.pot(mat, P.fine ? [[0.068, 0], [0.068, 0.09], [0.056, 0.12], [0.042, 0.16], [0.042, ys - y - 0.24], [0.052, ys - y - 0.22], [0.046, ys - y - 0.19], [0.08, ys - y - 0.05], [0.08, ys - y]] : [[0.07, 0], [0.05, 0.14], [0.05, ys - y - 0.2], [0.08, ys - y]], [x, y, z + 0.01], { tint: t }); P.block(mat, Math.min(x - s * 0.055, x + s * (d - 0.055)), Math.max(x - s * 0.055, x + s * (d - 0.055)), y, ys, 0, z, { ch: 0.006, tint: t * 0.9 }); } }
  const R = N * d; sweep(P, mat, m, w / 2, ys, rise, [[R, 0], [R + 0.015, 0.09], [R + 0.05, 0.16], [R + 0.1, 0.16], [R + 0.16, 0]], { tint: t, c: 0.3 }); for (const s of [-1, 1]) P.knob(mat, [[0.09, 0], [0.1, 0.07], [0.07, 0.15], [0, 0.17]], (s < 0 ? x0 : x1) + s * (R + 0.08), ys - 0.02, 0, { tint: t });
  if (o.field) { // tympanum on a lintel
    const L = line(m, w / 2, ys, rise, 0, 6, 0.3), y0 = y + o.field; P.block(mat, x0, x1, y0, y0 + 0.2, -0.04, 0.03, { ch: 0.012, tint: t }); P.poly(mat, [[x0, y0 + 0.2, 0.006], [x1, y0 + 0.2, 0.006], ...L.slice().reverse().filter(([, v]) => v > y0 + 0.21).map(([u, v]) => [u, v, 0.006] as V3)], { tint: t * (o.fieldTint ?? 0.8) });
    const c = (y0 + 0.2 + ys + rise) / 2 - 0.05, k = Math.min(0.42, (ys + rise - y0 - 0.2) * 0.32), S: V2[] = [[-0.8, 1], [0.8, 1], [0.8, 0.1], [0.5, -0.6], [0, -1.1], [-0.5, -0.6], [-0.8, 0.1]]; for (const [f, z, q] of [[1.12, 0.03, 0.85], [1, 0.05, 1.05]]) { P.poly(mat, S.map(([u, v]) => [m + u * k * f, c + v * k * f, z] as V3).reverse(), { tint: t * q * (o.fieldTint ?? 1) }); S.forEach(([u, v], i) => { const [a, b] = S[(i + 1) % S.length]; P.quad(mat, [m + a * k * f, c + b * k * f, 0], [m + u * k * f, c + v * k * f, 0], [m + u * k * f, c + v * k * f, z], [m + a * k * f, c + b * k * f, z], { tint: t * 0.8 }); }); }
    P.bar(mat, [m - 0.6 * k, c - 0.5 * k, 0.052], [m + 0.7 * k, c + 0.8 * k, 0.052], k * 0.3, 0.02, { tint: t * 0.75 });
  }
}
/** Tracery in the plane of the glass, z deep in the wall: two lights under pointed heads, a ring with four cusps over them. */
export function tracery(P: Pen, mat: Mat, x0: number, x1: number, y: number, h: number, z: number, o: { rise?: number; tint?: number } = {}) {
  const w = x1 - x0, m = (x0 + x1) / 2, rise = o.rise ?? w * 0.86, ys = y + h - rise, t = { tint: o.tint ?? 0.9 }, sec: V2[] = [[-0.045, -0.02], [-0.03, 0.05], [0.03, 0.05], [0.045, -0.02]], n = P.fine ? 24 : 8, R = w * 0.17, c = ys + rise * 0.56;
  P.at([0, 0, z], [0, 0, 0], () => {
    P.block(mat, m - 0.045, m + 0.045, y, ys + 0.02, -0.02, 0.06, { ch: 0.012, skip: 'tb', ...t }); for (const s of [-1, 1]) sweep(P, mat, m + s * w / 4, w / 4 - 0.03, ys - w * 0.1, w * 0.36, sec, t);
    for (let k = 1; k < sec.length; k++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, q = (g: number, j: number): V3 => [m - Math.cos(g) * (R + sec[j][0]), c + Math.sin(g) * (R + sec[j][0]), sec[j][1]]; P.quad(mat, q(a, k - 1), q(b, k - 1), q(b, k), q(a, k), t); }
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, u = Math.cos(a), v = Math.sin(a); P.bar(mat, [m + u * R, c + v * R, 0.015], [m + u * R * 0.45, c + v * R * 0.45, 0.015], 0.05, 0.06, t); }
  });
}
/** Belt round the three free faces of a buttress, in its own frame: x across, z out of the wall. */
export function belt(P: Pen, mat: Mat, w: number, d: number, prof: Prof, o: Ink = {}) { P.at([0, 0, d], [0, 0, 0], () => P.run(mat, prof, -w / 2, w / 2, 'out', 'out', o)); P.at([-w / 2, 0, 0], [0, -Math.PI / 2, 0], () => P.run(mat, prof, 0, d, 'open', 'out', o)); P.at([w / 2, 0, d], [0, Math.PI / 2, 0], () => P.run(mat, prof, 0, d, 'out', 'open', o)); }
/** What a buttress of the castle's kind lacks: drip courses under both weatherings, a gablet on its head, snow. Same measures as `buttress` in m5/kit.ts. */
export function buttressCap(P: Pen, mat: Mat, w: number, d0: number, y0: number, y1: number, o: { tint?: number; snow?: boolean } = {}) {
  const k = y0 + (y1 - y0) * 0.55, d = d0 * 0.6, t = o.tint ?? 1, a = w / 2 + 0.05, e = y1 - 0.86, r = y1 - 0.08, z = d + 0.07; belt(P, mat, w, d0, drip(k - 0.2, 0.2, 0.07), { tint: t }); belt(P, mat, w, d, drip(y1 - 1.1, 0.2, 0.07), { tint: t });
  P.poly(mat, [[-a, e, z], [a, e, z], [0, r, z]], { tint: t }); for (const s of [-1, 1]) { const A: V3 = [s * a, e, z], B: V3 = [0, r, z], C: V3 = [0, r, 0.08], D: V3 = [s * a, e, d - 0.04]; if (s > 0) P.quad(mat, A, D, C, B, { tint: t }); else P.quad(mat, D, A, B, C, { tint: t });
    P.bar(mat, [s * a * 1.04, e - 0.02, z - 0.01], [0, r + 0.03, z - 0.01], 0.1, 0.11, { tint: t * 1.05 }); if (o.snow) { const u = 0.06, f = (p: V3): V3 => [p[0] * 1.03, p[1] + u, p[2] + (p === A || p === B ? 0.05 : 0)]; if (s > 0) P.quad('snow', f(A), f(D), f(C), f(B)); else P.quad('snow', f(D), f(A), f(B), f(C)); } }
  P.pot(mat, [[0.05, 0], [0.05, 0.08], [0.1, 0.14], [0.11, 0.2], [0.05, 0.26], [0.04, 0.3], [0, 0.36]], [0, r + 0.02, z - 0.06], { seg: 10, tint: t }); if (P.fine) { P.block(mat, -0.09, 0.09, (e + r) / 2 - 0.22, (e + r) / 2 + 0.04, z, z + 0.03, { ch: 0.02, tint: t * 1.05 }); }
}

export interface Masonry { /** split face of the blocks; each is cut from another part of the picture */ mat?: Mat; joint?: Mat; tint?: number; /** height of a course and usual length of a block */ course?: number; long?: number; /** buttresses: this far apart, this far out at the foot */ butt?: { every: number; out: number; w?: number; from?: number } | null; cope?: Mat; /** the ground in front, by place along the wall */ ground?: (x: number) => number; /** weep pipes this far apart */ weep?: number; moss?: boolean }
/** Retaining wall of split blocks in courses, between x0 and x1 and up to y1: every block a stone of its own, buttresses, coping, weep pipes with their lime, moss from the foot. Draws the wall anew: the plain face behind it is taken away by the caller (Wall.cut). */
export function masonry(P: Pen, x0: number, x1: number, y1: number, o: Masonry = {}) {
  const M = o.mat ?? 'rock', t = o.tint ?? 1, g = o.ground ?? (() => 0), k = P.fine ? 1 : 2, C = (o.course ?? 0.56) * k, W = (o.long ?? 1.0) * k, low = Math.min(...Array.from({ length: 40 }, (_, i) => g(x0 + (x1 - x0) * i / 39))), top = y1 - 0.16, n = Math.max(1, Math.round((top - low) / C)), c = (top - low) / n, B = o.butt === null ? null : o.butt ?? { every: 5, out: 0.3 }, J = P.fine ? 0.013 : 0.02;
  // classic: stones and joints lie side by side in one plane. Two planes a centimetre apart would fight each other as soon as the corners snap to the picture's dots
  const line = (a: number, b: number, c: number, e: number) => P.quad(o.joint ?? 'concrete_stained', [a, c, 0.012], [b, c, 0.012], [b, e, 0.012], [a, e, 0.012], { tint: 0.4 * t });
  if (P.fine) P.quad(o.joint ?? 'concrete_stained', [x0, low, 0], [x1, low, 0], [x1, top, 0], [x0, top, 0], { tint: 0.4 * t });
  for (let j = 0; j < n; j++) { // courses are not quite alike, and break their joints
    const wob = (i: number) => (i <= 0 || i >= n ? 0 : (P.h(i * 3.1, y1) - 0.5) * c * 0.34), a = low + j * c + wob(j), b = low + (j + 1) * c + wob(j + 1); let x = x0, i = 0; if (!P.fine) line(x0, x1, a - (j ? J : 0), a + J);
    while (x < x1 - 0.02) {
      let w = W * (0.55 + 0.95 * P.h(i * 1.7 + j * 5.3, j * 2.9 + x0)); if (x1 - x - w < W * 0.4) w = x1 - x; i++;
      const m = x + w / 2; if (b > g(m) - 0.05) { const h = P.h(m * 3.7, a * 2.3), z = 0.018 + 0.045 * h, tn = t * (0.72 + 0.45 * P.h(a * 7.1, m)); if (P.fine) P.block(M, x + J, x + w - J, a + J, b - J, 0, z, { own: true, seed: 1 + 9 * h, ch: 0.012 + 0.012 * h, tint: tn }); else P.quad(M, [x + J, a + J, 0.012], [x + w - J, a + J, 0.012], [x + w - J, b - J, 0.012], [x + J, b - J, 0.012], { own: true, seed: 1 + 9 * h, tint: tn }); } if (!P.fine) line(x + w - J, Math.min(x1, x + w + J), a + J, b - J);
      x += w;
    }
  }
  if (B && (P.fine || B.out > 0.2)) { const m = Math.max(1, Math.round((x1 - x0) / B.every)), bw = B.w ?? 0.95; for (let i = 0; i <= m; i++) { const x = Math.min(x1 - bw / 2, Math.max(x0 + bw / 2, x0 + (x1 - x0) * i / m)), f = Math.max(g(x), B.from ?? -1e9), Z = (y: number) => 0.07 + (B.out - 0.07) * (y1 - 0.55 - y) / Math.max(0.5, y1 - 0.55 - f), hs = Math.max(1, Math.round((y1 - 0.55 - f) / (c * 1.15)));
    for (let j = 0; j < hs; j++) { const a = f + (y1 - 0.55 - f) * j / hs, b = f + (y1 - 0.55 - f) * (j + 1) / hs, e = j % 2 ? 0.05 : 0, L = x - bw / 2 + e, R = x + bw / 2 - e, q = { own: true, seed: 3 + j * 1.31 + i * 0.77, tint: t * (0.9 + 0.25 * P.h(i, j)) }, l = a + J, u = b - J; P.quad(M, [L, l, Z(l)], [R, l, Z(l)], [R, u, Z(u)], [L, u, Z(u)], q).quad(M, [L, l, 0], [L, l, Z(l)], [L, u, Z(u)], [L, u, 0], q).quad(M, [R, l, Z(l)], [R, l, 0], [R, u, 0], [R, u, Z(u)], q); if (P.fine) P.quad(M, [L, u, Z(u)], [R, u, Z(u)], [R, u, 0], [L, u, 0], q).quad(M, [L, l, 0], [R, l, 0], [R, l, Z(l)], [L, l, Z(l)], { ...q, tint: q.tint * 0.7 }); }
    const y = y1 - 0.55, H = 0.38; P.quad(o.cope ?? 'concrete_stained', [x - bw / 2 - 0.03, y, 0.12], [x + bw / 2 + 0.03, y, 0.12], [x + bw / 2 + 0.03, y + H, 0.02], [x - bw / 2 - 0.03, y + H, 0.02], { tint: 0.95 * t }); for (const s of [-1, 1]) P.poly(o.cope ?? 'concrete_stained', s < 0 ? [[x - bw / 2 - 0.03, y, 0], [x - bw / 2 - 0.03, y, 0.12], [x - bw / 2 - 0.03, y + H, 0.02]] : [[x + bw / 2 + 0.03, y, 0.12], [x + bw / 2 + 0.03, y, 0], [x + bw / 2 + 0.03, y + H, 0.02]], { tint: 0.9 * t }); } }
  { const K = o.cope ?? 'concrete_stained', q = Math.max(1, Math.round((x1 - x0) / (P.fine ? 1.9 : 7))), l = (x1 - x0) / q; for (let i = 0; i < q; i++) P.block(K, x0 + i * l + 0.006, x0 + (i + 1) * l - 0.006, top, y1 + 0.03, 0, 0.1, { ch: 0.012, tint: t * (0.88 + 0.2 * P.h(i, 5)) }); }
  if (o.weep) for (let x = x0 + o.weep * 0.6, i = 0; x < x1 - 0.5; x += o.weep, i++) for (let y = g(x) + 0.7 + (i % 2) * 1.1; y < y1 - 1.2; y += 2.9) { if (P.fine) { P.tube('terracotta', [[x, y + 0.02, 0], [x, y, 0.13]], 0.05, { seg: 9, tint: 0.7 }); P.knob('hull_black', [[0.036, 0.131], [0, 0.131]], x, y, 0, { tint: 0.3 }); } else P.quad('hull_black', [x - 0.05, y - 0.05, 0.024], [x + 0.05, y - 0.05, 0.024], [x + 0.05, y + 0.05, 0.024], [x - 0.05, y + 0.05, 0.024], { tint: 0.3 }); part.washed(P, x, y - 0.03, 0.5, Math.min(y - g(x), 1.1 + P.h(x, y)), P.h(y, x) > 0.45 ? 'lime' : 'runs', { z: P.fine ? 0.068 : 0.03 }); }
  if (o.moss !== false) for (let x = x0 + 1, i = 0; x < x1 - 0.8; x += 2.1, i++) { const h = 0.5 + 1.1 * P.h(i, x0); P.decal(part.MOSS[0], part.MOSS[1], x, g(x) + h * 0.45, 2.5, h, { rep: 0.4, u: P.h(i, 3.3), z: P.fine ? 0.07 : 0.034 }); }
}
