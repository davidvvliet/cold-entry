/**
 * What rain and salt water do to a plastered front, for the realistic picture: a damp foot with its line of salt, streaks under sills and string courses, bare brick where the plaster has come down.
 * All of it is one sheet (`front_marks`) and one mesh, a finger's breadth before the wall. The rule reads the openings and the stone that the mission wrote down while it built the fronts; dice are fixed for every front, so that it looks the same each time.
 */
import { matInfo, MeshBuilder, type Mat, type V3 } from '../mesh';

/** u0, v0, u1, v1 in metres, as one looks at the front: u to the right from its middle, v the height in the level. */
export type Rect = [number, number, number, number];
/** A flat piece of cut stone, `out` before the wall. `under`: something juts out above it, and black runs hang from the `joints` of that; `soot`: dirty from above, as every stone below a ledge; `edge`: rain beats on it and washes it white; `tide`: its foot stands in the water. */
export interface Face { r: Rect; out: number; is: 'under' | 'edge' | 'tide' | 'soot'; /** where water comes through, u */ joints?: number[] }
export interface Front {
  /** the middle of the front at height 0, and the way it looks */ at: V3; /** marks somebody painted by hand: the rule keeps away from them. A front with this list also takes part in the draw which walls stay clean */ busy?: Rect[]; /** `at` is its left end instead, and the middle this far to the right */ mid?: number; /** 0 new, 1 forty winters without paint (that is what is meant if it is not given) */ wear?: number; yaw: number; w: number; /** where the plaster begins and ends */ foot: number; top: number;
  /** false: brick or fine stucco. It gets wet, but nothing falls off */ plaster: boolean; /** the wall begins with stone, so no damp foot to be seen */ dry?: boolean;
  /** glass, shutters, doors: never a mark on them, and a fall keeps away */ holes: Rect[]; /** stone that stands out: marks go behind it */ stone: Rect[];
  /** undersides of sills: middle, height, width */ sills: V3[]; /** runs somebody hung there by hand: middle, height, width, length */ hung?: Rect[]; /** undersides of string courses and eaves */ ledges: number[]; /** faces of stone that take marks of their own */ faces?: Face[]; /** where a downpipe stands: damp climbs higher beside it */ pipes?: number[]; /** middle of the door on the water */ door?: number; /** plinth and its cap (classic: one long box each), which the realistic picture lays in blocks: heights, how far they stand out, joints */ plinth?: { y: [number, number, number]; out: [number, number]; w: number; joints: number[] };
}
/** The stone round an arch over an opening of half width r (outside), as boxes that stay inside it. */
export const arched = (u: number, v: number, r: number, rise = 1.15): Rect[] => [0.2, 0.42, 0.62, 0.8, 0.94].map((q, i, a) => { const x = r * Math.sqrt(1 - q * q); return [u - x, v + (i ? a[i - 1] : 0) * r * rise, u + x, v + q * r * rise]; });

/** Fields of the sheet, in points of 2048 for 4 metres: x, y from the top, width, height. */
const SHEET = 2048, PT = 512, F = { foot: [0, 1344, 2048, 512], tide: [0, 1856, 2048, 192], crust: [0, 576, 768, 256], wash: [768, 576, 512, 256], fall_foot: [0, 832, 1280, 512], fall_cornice: [1280, 0, 768, 576], fall_free: [1280, 576, 768, 768], sill_a: [0, 0, 640, 576], sill_b: [640, 0, 640, 576] } as const;
type Field = keyof typeof F;
interface Mark { f: Field; r: Rect; flip: boolean; run?: number; /** damp comes and goes along the wall, from here in its wave */ phase?: number }
const hits = (a: Rect, b: Rect, gap = 0) => a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap, IN = 0.012;

/** What is left of a rectangle between the things that stand before it. */
function cut([u0, v0, u1, v1]: Rect, off: Rect[]): Rect[] {
  const l = off.map((q): Rect => [q[0] + IN, q[1] + IN, q[2] - IN, q[3] - IN]).filter((q) => q[2] > q[0] && q[3] > q[1] && hits([u0, v0, u1, v1], q)); if (!l.length) return [[u0, v0, u1, v1]];
  const line = (a: number, b: number, k: 0 | 1) => [...new Set([a, b, ...l.flatMap((q) => [q[k], q[k + 2]]).filter((x) => x > a && x < b)])].sort((x, y) => x - y), U = line(u0, u1, 0), V = line(v0, v1, 1), out: Rect[] = [];
  for (let j = 0; j + 1 < V.length; j++) { const y = (V[j] + V[j + 1]) / 2; let a = -1; for (let i = 0; i < U.length; i++) { const x = i + 1 < U.length ? (U[i] + U[i + 1]) / 2 : 1e9, free = x < 1e8 && !l.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]); if (free && a < 0) a = i; if (!free && a >= 0) { const p = out.find((q) => q[0] === U[a] && q[2] === U[i] && q[3] === V[j]); if (p) p[3] = V[j + 1]; else out.push([U[a], V[j], U[i], V[j + 1]]); a = -1; } } }
  return out;
}
const area = (l: Rect[]) => l.reduce((s, q) => s + (q[2] - q[0]) * (q[3] - q[1]), 0);

/** Everything on one front, lowest first. `n` counts through the fronts: seed and mirror. */
export function marksOf(f: Front, n: number, turn: Record<string, number> = {}): Mark[] {
  let s = (n * 7349 + 1931) % 233280; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 5; i++) R();
  const h = f.w / 2, all = [...f.holes, ...f.stone], out: Mark[] = [], falls: { f: Field; r: Rect }[] = [], flip = (k: Field) => (turn[k] = (turn[k] ?? Math.floor(R() * 2)) + 1) % 2 === 0, clip = ([a, b, c, d]: Rect): Rect => [Math.max(a, -h), Math.max(b, f.foot), Math.min(c, h), Math.min(d, f.top)];
  // every wall has had its own forty years: a third of them stayed clean, on the others damp comes up in places
  const own = f.busy !== undefined || f.mid !== undefined, clean = own && R() < 0.4 - 0.12 * (f.wear ?? 1), few = clean ? 0.22 : own ? 0.55 + R() * 0.6 : 1, busy = f.busy ?? [], phase = own ? R() * 20 : undefined;
  if (f.plaster && !clean) {
    // where a fall would show best: much of it to be seen, little of it at an opening, near corners and water, never two alike side by side
    const best = (k: Field, spots: () => [number, number][], like: (u: number, v: number) => number) => {
      const [, , w, t] = F[k], q = 0.86 + R() * 0.3, W = w / PT * q, T = t / PT * q; let top = -1, r: Rect | null = null;
      for (const [u, v] of spots()) { const e: Rect = k === 'fall_foot' ? [u - W / 2, v, u + W / 2, v + T] : k === 'fall_cornice' ? [u - W / 2, v - T, u + W / 2, v] : [u - W / 2, v - T / 2, u + W / 2, v + T / 2], c = clip(e), all0 = W * T, see = area(cut(c, all)) / all0, bad = 1 - area(cut(c, f.holes)) / Math.max(1e-6, area([c]));
        if (see < 0.42 || busy.some((p) => hits(p, e)) || bad > (k === 'fall_foot' ? 0.12 : 0.02) || falls.some((p) => hits(p.r, e, 0.5) || (Math.abs(p.r[1] - e[1]) < 0.9 && Math.abs(p.r[0] + p.r[2] - e[0] - e[2]) < 7))) continue; const g = see + like(u, v) + R() * 0.55 - (own && falls.some((p) => Math.abs(p.r[0] + p.r[2] - e[0] - e[2]) < 2.6) ? 0.5 : 0) /* not one above the other */; if (g > top) { top = g; r = e; } }
      if (r) { falls.push({ f: k, r }); out.push({ f: k, r, flip: flip(k) }); } return !!r;
    };
    const across = (step: number) => { const l: number[] = []; for (let u = -h + 0.2; u <= h - 0.2; u += step) l.push(u); return l; }, corner = (u: number) => (Math.abs(u) > h - 1.1 ? 0.16 : 0), big = f.w * (f.top - f.foot) > 105, want = R() > (f.wear ?? 1) * 1.15 ? 0 : big ? 2 + Math.floor(R() * 2) : 1 + Math.floor(R() * 1.6);
    const foot = () => best('fall_foot', () => across(0.1).map((u) => [u, f.foot]), corner), under = () => best('fall_cornice', () => f.ledges.flatMap((v) => across(0.15).map((u): [number, number] => [u, v])), (u, v) => corner(u) - 0.03 * (v - f.foot)), free = () => best('fall_free', () => { const l: [number, number][] = []; for (let v = f.foot + 0.8; v < f.top - 0.8; v += 0.2) for (const u of across(0.2)) l.push([u, v]); return l; }, (u, v) => corner(u) - 0.03 * (v - f.foot));
    const order = R() < 0.72 ? [foot, under, free, foot] : [free, under, foot, free]; for (const g of order) if (falls.length < want) g();
  }
  const wet: Rect[] = [], streak = (k: Field, u: number, v: number, w: number, t: number) => { const r: Rect = [u - w / 2, v - t, u + w / 2, v]; if (R() > (f.wear ?? 1) * 1.1 * few || busy.some((q) => hits(q, r)) || wet.some((q) => hits(q, r)) || area(cut(clip(r), all)) < 0.3) return; wet.push(r); out.push({ f: k, r, flip: R() < 0.5 }); };
  for (const [u, y, w, l] of f.hung ?? []) { const v = f.ledges.find((q) => q >= y - 0.05 && q < y + 0.7) ?? y, t = l * (0.6 + R() * 0.3), W = Math.max(w * (0.8 + R() * 0.35), t * 0.62), r: Rect = [u - W / 2, v - t, u + W / 2, v]; wet.push(r); out.push({ f: R() < 0.5 ? 'sill_a' : 'sill_b', r, flip: R() < 0.5 }); }
  for (const [u, v, w] of f.sills) { const p = R(), k: Field = R() < 0.5 ? 'sill_a' : 'sill_b', t = 1.125 * (0.85 + R() * 0.5); if (p < (v > f.foot + 2 ? 0.66 : 0.45)) streak(k, u, v, w - 0.04, t); }
  for (const v of f.ledges) for (let i = 0; i < f.w / 6; i++) if (R() < 0.6) streak(R() < 0.6 ? 'sill_b' : 'sill_a', -h + 0.8 + R() * (f.w - 1.6), v, 1.25 * (0.85 + R() * 0.35), 1.125 * (0.85 + R() * 0.5));
  if (!f.dry && !clean) out.push({ f: 'foot', r: [-h, f.foot, h, f.foot + (own ? 0.55 + 0.6 * R() * (f.wear ?? 1) : 1.0 + R() * 0.2)], flip: R() < 0.5, run: R() * 4, phase });
  return out;
}

/** Work in a front's own measure. */
const stand = (m: MeshBuilder, f: Front, fn: () => void) => m.at(f.at, [0, f.yaw, 0], () => { if (f.mid) m.at([f.mid, 0, 0], [0, 0, 0], fn); else fn(); });

/** All marks of all fronts, as one part of the picture. */
export function dressFronts(m: MeshBuilder, l: readonly Front[], mat = 'front_marks#blend', proud = 0.008) {
  const turn: Record<string, number> = {}; let n = 0;
  l.forEach((f, i) => stand(m, f, () => { const all = [...f.holes, ...f.stone]; for (const q of marksOf(f, i, turn)) {
    const [x, y, w, h] = F[q.f], e = q.run === undefined ? 1.5 : 0, [a, b, c, d] = q.r, U = (u: number) => { if (q.run !== undefined) return (q.flip ? -1 : 1) * (u - a) * PT / SHEET + q.run / 4; const t = (u - a) / (c - a); return (x + e + (q.flip ? 1 - t : t) * (w - 2 * e)) / SHEET; }, V = (v: number) => 1 - (y + h - 1.5 - (v - b) / (d - b) * (h - 3)) / SHEET;
    if (q.run !== undefined) { // damp climbs higher at corners and beside a downpipe, in a long soft rise
      const near = (u: number, c: number, far: number) => { const t = Math.max(0, 1 - Math.abs(u - c) / far); return t * t * (3 - 2 * t); }, hi = (u: number) => (d - b) * (1 + 0.24 * near(u, -f.w / 2, 1.7) + 0.24 * near(u, f.w / 2, 1.7) + (f.pipes ?? []).reduce((s, c) => s + 0.16 * near(u, c, 1.1), 0)) * (q.phase === undefined ? 1 : Math.max(0.02, Math.min(1, 0.52 + 0.62 * Math.sin(u / 2.3 + q.phase) + 0.3 * Math.sin(u / 0.83 + q.phase * 2.7)))), n0 = Math.ceil(f.w / 0.45);
      for (let i = 0; i < n0; i++) { const p0 = -f.w / 2 + f.w * i / n0, p1 = p0 + f.w / n0; for (const [u0, v0, u1, v1] of cut([p0, b, p1, b + Math.max(hi(p0), hi(p1))], all)) { const y0 = [Math.min(v0, b + hi(u0)), Math.min(v0, b + hi(u1))], y1 = [Math.min(v1, b + hi(u0)), Math.min(v1, b + hi(u1))]; if (Math.max(y1[0] - y0[0], y1[1] - y0[1]) < 1e-3) continue; const W = (u: number, v: number) => 1 - (y + h - 1.5 - (v - b) / hi(u) * (h - 3)) / SHEET; MeshBuilder.prototype.quad.call(m, mat, [u0, y0[0], proud], [u1, y0[1], proud], [u1, y1[1], proud], [u0, y1[0], proud], { uv: [[U(u0), W(u0, y0[0])], [U(u1), W(u1, y0[1])], [U(u1), W(u1, y1[1])], [U(u0), W(u0, y1[0])]], tess: 99 }); n++; } }
      continue;
    }
    for (const [u0, v0, u1, v1] of cut([Math.max(a, -f.w / 2), Math.max(b, f.foot), Math.min(c, f.w / 2), Math.min(d, f.top)], all)) { MeshBuilder.prototype.quad.call(m, mat, [u0, v0, proud], [u1, v0, proud], [u1, v1, proud], [u0, v1, proud], { uv: [[U(u0), V(v0)], [U(u1), V(v0)], [U(u1), V(v1)], [U(u0), V(v1)]], tess: 99 }); n++; }
  } })); return n;
}

/**
 * Marks on cut stone: weed where it stands in the water, black crust in the shelter of what juts out, white where the rain beats on it. Every face shows another piece of the field, and most show nothing.
 * They keep their real size: a small face shows a part of a field. Returns how many there are.
 */
export function dressStone(m: MeshBuilder, l: readonly Front[], mat = 'front_marks#blend', proud = 0.005) {
  let s = 4711, n = 0, turn = 0; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (const f of l) stand(m, f, () => { for (const q of f.faces ?? []) {
    const [a, b, c, d] = q.r, W = c - a, H = d - b;
    if (q.is === 'tide') { const g = R() * 4; for (const p of cut([a, b, c, b + 0.375 * (0.9 + R() * 0.25)], [])) stoneMark(m, 'tide', [[p[0], p[1]], [p[2], p[1]], [p[2], p[3]], [p[0], p[3]]], q.out + proud, g, false, mat); n++; continue; }
    if (q.is === 'under') { for (const u of q.joints ?? []) if (R() < 0.55) { drip(m, u + (R() - 0.5) * 0.05, () => d, H, q.out + proud, turn++ * 3 + Math.floor(R() * 2), 0.8 + R() * 0.4, R() < 0.5, mat); n++; } continue; }
    if (q.is === 'soot') { for (let u = a; u < c - 0.05; ) { const len = Math.min(1.13, c - u) * (W > 1 ? 0.75 + R() * 0.25 : 1), u1 = u + len; if (R() < 0.62) { const f: Field = R() < 0.5 ? 'sill_a' : 'sill_b', [x, y, w, h] = F[f], room = w / PT - 0.12 - len, g = 0.06 + (turn++ * 0.382 % 1) * room, k = 0.8 + R() * 0.45, t = Math.min(H, (h - 8) / PT * k), flip = R() < 0.5, U = (v: number) => (x + (flip ? g + u1 - v : g + v - u) * PT) / SHEET, V = (v: number) => 1 - (y + 2 + (d - v) / k * PT) / SHEET;
      MeshBuilder.prototype.quad.call(m, mat, [u, d - t, q.out + proud], [u1, d - t, q.out + proud], [u1, d, q.out + proud], [u, d, q.out + proud], { uv: [[U(u), V(d - t)], [U(u1), V(d - t)], [U(u1), V(d)], [U(u), V(d)]], tess: 99 }); n++; } u = u1; } continue; }
    const [, , w, h] = F.wash, fw = w / PT, fh = h / PT;
    for (let u = a - R() * 0.3; u < c - 0.1; ) {
      const u0 = Math.max(a, u), u1 = Math.min(c, u0 + fw); u = u1 + 0.7 * (0.4 + R() * 1.6) * Math.max(0.5, Math.min(2, W)); if (u1 - u0 < 0.08 || R() > 0.34) continue;
      const t = Math.min(H, fh * 0.98), top = d - (H - t) * R(), g = (turn++ * 0.382 % 1) * (fw - (u1 - u0)), flip = R() < 0.5;
      for (const p of cut([u0, top - t, u1, top], f.holes)) stoneMark(m, 'wash', [[p[0], p[1]], [p[2], p[1]], [p[2], p[3]], [p[0], p[3]]], q.out + proud, g - u0, flip, mat, top + (fh - t) / 2, u0 + u1); n++;
    }
  } }); return n;
}
/** One black run that hangs from a joint, not longer than `room`. The field holds eight of them side by side, 96 points wide each. `top`: height of the edge it hangs from. */
export function drip(m: MeshBuilder, u: number, top: (u: number) => number, room: number, out: number, which: number, size: number, flip = false, mat = 'front_marks#blend') {
  const [x, y, , h] = F.crust, w = 96 / PT * size / 2, t = Math.min(room, h / PT * size), a = top(u - w), b = top(u + w), U0 = (x + (which % 8 + (flip ? 1 : 0)) * 96 + (flip ? -1 : 1)) / SHEET, U1 = (x + (which % 8 + (flip ? 0 : 1)) * 96 + (flip ? 1 : -1)) / SHEET, V1 = 1 - (y + 1) / SHEET, V0 = 1 - (y + 1 + t / size * (PT - 6)) / SHEET;
  MeshBuilder.prototype.quad.call(m, mat, [u - w, a - t, out], [u + w, b - t, out], [u + w, b, out], [u - w, a, out], { uv: [[U0, V0], [U1, V0], [U1, V1], [U0, V1]], tess: 99 });
}
/** Four corners on a stone's face, from the lower left. `shift`: metres into the field at u 0; `top`: the height at which the field begins (weed: its foot stands on the lower edge). */
export function stoneMark(m: MeshBuilder, k: 'tide' | 'wash', p: readonly (readonly [number, number])[], out: number, shift: number, flip = false, mat = 'front_marks#blend', top?: number, sum = 0) {
  const [x, y, w, h] = F[k], U = (u: number) => { const q = (flip ? sum - u : u) + shift; return k === 'tide' ? q / 4 : (x + Math.min(w - 2, Math.max(2, q * PT))) / SHEET; }, V = (v: number, i: number) => { const t = top === undefined ? h - 2 - (v - p[i < 2 ? i : i === 2 ? 1 : 0][1]) / (p[3][1] - p[0][1]) * (h - 4) : (top - v) * PT; return 1 - (y + Math.min(h - 2, Math.max(2, t))) / SHEET; };
  MeshBuilder.prototype.quad.call(m, mat, ...(p.map(([u, v]) => [u, v, out]) as [V3, V3, V3, V3]), { uv: p.map(([u, v], i) => [U(u), V(v, i)]) as [[number, number], [number, number], [number, number], [number, number]], tess: 99 });
}
/** Plinths laid in blocks with open joints, a finger's breadth round the plain ones of the classic picture. No two blocks have quite the same colour. */
export function plinths(m: MeshBuilder, l: readonly Front[], water: number, stone: Mat, dark: Mat, wet: Mat, dry: Mat) {
  l.forEach((f, n) => { const p = f.plinth; if (!p) return; const dice = (i: number) => { const x = Math.sin((n * 61 + i) * 39.7) * 43758.5; return x - Math.floor(x); }, J = 0.006, [, y1, y2] = p.y; m.at(f.at, [0, f.yaw, 0], () => {
    const at = [-p.w / 2, ...p.joints.map((u) => u + 0.31).filter((u) => u < p.w / 2 - 0.4), p.w / 2], out = p.out[1] + 0.008, back = 0.1, a = y1 - 0.003, b = y2 + 0.003, gap = f.door === undefined ? null : [f.door - 0.99, f.door + 0.99];
    // two sheets of the same stone, laid course on course: weed and wet below, dry above
    for (const [mat, lo, hi, base] of [[wet, water - 0.3, water + 0.8, water], [dry, water + 0.8, y1, water]] as const) for (const [u0, u1] of gap ? [[-p.w / 2 + 0.02, gap[0]], [gap[1], p.w / 2 - 0.02]] : [[-p.w / 2 + 0.02, p.w / 2 - 0.02]]) { if (u1 - u0 < 0.03) continue; const s = 2 /* both sheets show 2 m */, z = p.out[0] + 0.012, g = dice(3) * s; m.quad(mat, [u0, lo, z], [u1, lo, z], [u1, hi, z], [u0, hi, z], { uv: [[(u0 + g) / s, (lo - base) / s], [(u1 + g) / s, (lo - base) / s], [(u1 + g) / s, (hi - base) / s], [(u0 + g) / s, (hi - base) / s]], tess: 2 }); }
    for (let i = 0; i + 1 < at.length; i++) { let u0 = at[i] + (i ? J / 2 : 0), u1 = at[i + 1] - (i + 2 < at.length ? J / 2 : 0); if (gap) { if (u0 < gap[0] && u1 > gap[1]) { box(u0, gap[0], i); u0 = gap[1]; } else if (u1 > gap[0] && u1 <= gap[1]) u1 = gap[0]; else if (u0 >= gap[0] && u0 < gap[1]) u0 = gap[1]; } box(u0, u1, i + 40); if (i && !(gap && at[i] > gap[0] && at[i] < gap[1])) m.box(dark, [J + 0.004, b - a - 0.004, 0.002], [at[i], (a + b) / 2, p.out[1] + 0.001], { skip: 'nz', tess: 99, tint: 0.5 }); }
    function box(u0: number, u1: number, i: number) { if (u1 - u0 > 0.03) m.box(stone, [u1 - u0, b - a, out - back], [(u0 + u1) / 2, (a + b) / 2 + (dice(i) - 0.5) * 0.002, (back + out) / 2 + (dice(i * 3) - 0.5) * 0.003], { bevel: 0.012, skip: 'nz', tess: 99, tint: 0.84 + dice(i * 7) * 0.2 }); }
  }); });
}
