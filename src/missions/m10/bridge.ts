/**
 * The bridge at the west end for the realistic picture: ring of cut stone, vault of brick laid across, parapets with a stone coping, low steps with a pale nosing, green up to where the tide comes, iron ties through the masonry.
 * It stands round the classic one (canal.ts), whose ten straight pieces lie inside it everywhere; nobody walks here.
 */
import type { Kit } from '../../core/hd/fitout';
import { drip, type Front, type Rect } from '../../core/hd/fronts';
import { matInfo, type Mat, type MeshBuilder, type V2, type V3 } from '../../core/mesh';
import { WL } from './canal';
import { T, X } from './kit';

const STONE = T('istria', 'marble_wall'), GREEN = 'waterline_concrete', IRON = 'rust_metal', L = 15.6, H = L / 2, X0 = -35.5, X1 = -31.8, ZM = -32.4, TIDE = WL + 0.4;
/** Heights over the place `u` from the middle, as in canal.ts; the vault a hand lower, because the classic one cuts its curve short. */
const top = (u: number) => 0.3 + Math.sin(Math.PI * Math.min(1, Math.max(0, 0.5 + u / L))) * 1.9, SPRING = 0.38 * L, und = (u: number) => -1.775 + Math.sin(Math.PI * Math.min(1, Math.max(0, 0.5 + u / (2 * SPRING)))) * 3.0;
const RING = 0.36, WALL = 0.21, RISE = 1.9 / 12;
const dice = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
/** Flat piece with its picture laid out in metres. */
const flat = (m: MeshBuilder, mat: Mat, p: [V3, V3, V3, V3], uv: [V2, V2, V2, V2], tint = 1) => { const s = matInfo(mat).size; m.quad(mat, ...p, { uv: uv.map(([a, b]) => [a / s, b / s]) as [V2, V2, V2, V2], tint, tess: 99 }); };

/** One side, seen from the water: u to the right, w out of the wall. */
function face(m: MeshBuilder, ends: number[]) {
  const n = 40, U = (i: number) => -H + L * i / n;
  // brick from the vault up to the coping, on the outside; inside only the parapet
  for (let i = 0; i < n; i++) {
    const a = U(i), b = U(i + 1), arch = Math.abs((a + b) / 2) < SPRING, y0 = (u: number) => (arch ? und(u) : WL - 0.5), y1 = (u: number) => top(u) + 0.96, w = 0.012;
    flat(m, X.canal, [[a, y0(a), w], [b, y0(b), w], [b, y1(b), w], [a, y1(a), w]], [[a, y0(a)], [b, y0(b)], [b, y1(b)], [a, y1(a)]]);
    flat(m, X.canal, [[b, top(b) - 0.05, -WALL], [a, top(a) - 0.05, -WALL], [a, y1(a), -WALL], [b, y1(b), -WALL]], [[-b, top(b)], [-a, top(a)], [-a, y1(a)], [-b, y1(b)]], 0.95);
  }
  // the ring: blocks of equal length along the curve, a little out of line with one another, the keystone longer
  const pts: V2[] = []; let len = 0; const at: number[] = [0]; for (let i = 0; i <= 400; i++) { const u = -SPRING + 2 * SPRING * i / 400; pts.push([u, und(u)]); if (i) at.push((len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))); }
  const P = (s: number): { p: V2; n: V2 } => { let i = 1; while (i < 400 && at[i] < s) i++; const q = (s - at[i - 1]) / (at[i] - at[i - 1]), [a, b] = [pts[i - 1], pts[i]], d: V2 = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return { p: [a[0] + d[0] * q, a[1] + d[1] * q], n: [-d[1] / l, d[0] / l] }; };
  const N = 33, J = 0.0035;
  for (let i = 0; i < N; i++) {
    const s0 = len * i / N + J, s1 = len * (i + 1) / N - J, key = i === (N - 1) / 2, out = (key ? 0.085 : 0.05) + (dice(i + ends.length * 40) - 0.5) * 0.012, R = RING + (key ? 0.1 : (dice(i * 3 + 1) - 0.5) * 0.03), c = 0.009, A = P(s0), B = P(s1), A1 = P(s0 + c), B1 = P(s1 - c), low = (A.p[1] + B.p[1]) / 2 < TIDE, mat = low ? GREEN : STONE, tint = 0.9 + dice(i * 7 + 2) * 0.16, sh = dice(i * 5) * 1.7, into = 0.42; /* every stone reaches equally far under the vault: with different depths the edge towards the brick stepped like shingles, and it is the first picture of the mission */
    const pt = (q: { p: V2; n: V2 }, r: number, w: number): V3 => [q.p[0] + q.n[0] * (r - 0.004), q.p[1] + q.n[1] * (r - 0.004), w], put = (p: [V3, V3, V3, V3], W: number, h: number, t = 1) => flat(m, mat, p, [[sh, sh * 2], [sh + W, sh * 2], [sh + W, sh * 2 + h], [sh, sh * 2 + h]], tint * t), W = s1 - s0;
    put([pt(A1, c, out), pt(B1, c, out), pt(B1, R - c, out), pt(A1, R - c, out)], W, R);
    put([pt(A, 0, out - c), pt(B, 0, out - c), pt(B1, c, out), pt(A1, c, out)], W, c, 0.96); put([pt(A1, R - c, out), pt(B1, R - c, out), pt(B, R, out - c), pt(A, R, out - c)], W, c, 1.06); put([pt(A, 0, out - c), pt(A1, c, out), pt(A1, R - c, out), pt(A, R, out - c)], c, R); put([pt(B1, c, out), pt(B, 0, out - c), pt(B, R, out - c), pt(B1, R - c, out)], c, R);
    put([pt(A, R, out - c), pt(B, R, out - c), pt(B, R, 0), pt(A, R, 0)], W, out); put([pt(A, 0, -into), pt(B, 0, -into), pt(B, 0, out - c), pt(A, 0, out - c)], W, 0.4, 0.95);
    put([pt(A, 0, 0), pt(A, 0, out - c), pt(A, R, out - c), pt(A, R, 0)], out, R, 0.8); put([pt(B, 0, out - c), pt(B, 0, 0), pt(B, R, 0), pt(B, R, out - c)], out, R, 0.8);
  }
  // string course at the height of the steps, coping on the parapet: blocks with open joints, laid along the slope
  const hung: V2[] = [], row = (dy: number, long: number, size: [number, number], w: number, seed: number) => { let u = -H + 0.02, i = 0; while (u < H - 0.1) { const e = Math.min(H - 0.02, u + long * (0.85 + dice(i + seed) * 0.3)), v = e > H - 0.3 ? H - 0.02 : e, c = (u + v) / 2, a = Math.atan2(top(v) - top(u), v - u), l = Math.hypot(v - u, top(v) - top(u)); m.at([c, (top(u) + top(v)) / 2 + dy + (dice(i * 3 + seed) - 0.5) * 0.004, w], [0, 0, a], () => m.box(STONE, [l - 0.006, size[0], size[1]], [0, 0, 0], { bevel: 0.014, tess: 99, tint: 0.92 + dice(i * 9 + seed) * 0.14 })); if (i) hung.push([u, dy - size[0] / 2]); u = v; i++; } };
  row(-0.02, 1.15, [0.2, 0.15], 0.02, ends[0]); row(1.02, 0.95, [0.13, 0.36], -0.1, ends[0] + 50);
  // piers where the parapet meets the houses; the foot of the abutments, green as far as the tide comes
  for (const q of [-1, 1]) { m.box(STONE, [0.42, 1.36, 0.42], [q * (H - 0.23), top(H) + 0.62, -0.1], { bevel: 0.015, tess: 99 }); m.box(STONE, [0.5, 0.09, 0.5], [q * (H - 0.25), top(H) + 1.345, -0.1], { bevel: 0.02, tess: 99 }); const a = SPRING - 0.02, w = H - a; for (let i = 0; i < 2; i++) m.box(i ? STONE : GREEN, [w, 0.4, 0.09 - i * 0.02], [q * (a + w / 2), TIDE - 0.2 + i * 0.404, 0.03], { bevel: 0.012, tess: 99, tint: i ? 0.9 : 1 }); }
  // black runs under some joints of the coping and of the string course
  hung.forEach(([u, dy], i) => { const g = i + ends[0]; if (dice(g * 13) > 0.45) return; const t = 0.35 + dice(g) * 0.2, y = (q: number) => top(q) + dy; if (dy < 0 && y(u) - t < und(u) + RING && Math.abs(u) < SPRING) return; drip(m, u, y, t, 0.018, i * 3 + ends[0], 0.8 + dice(g * 5) * 0.4, dice(g * 3) < 0.5); });
  // ties: a flat bar on edge behind the wall, held by an iron cross-piece and its wedge
  for (const [u, v] of TIES) { m.box(IRON, [0.05, 0.72, 0.028], [u, v, 0.03], { bevel: 0.005, tess: 99, rot: [0, 0, 0.05 * (u > 0 ? 1 : -1)] }); m.box(IRON, [0.13, 0.075, 0.05], [u, v, 0.038], { bevel: 0.006, tess: 99 }); m.box(IRON, [0.024, 0.15, 0.034], [u, v, 0.075], { bevel: 0.004, tess: 99 }); }
}
const TIES: V2[] = [[-4.35, 0.92], [4.35, 0.92], [-2.0, 1.63], [2.0, 1.63]];

export function bridge(k: Kit) {
  const { m } = k; m.at([X1, 0, ZM], [0, Math.PI / 2, 0], () => face(m, [11])); m.at([X0, 0, ZM], [0, -Math.PI / 2, 0], () => face(m, [23, 1]));
  // the vault: bricks lie along the canal, course after course from both feet to the crown
  const n = 48, W = X1 - X0; let s = 0; for (let i = 0; i < n; i++) { const a = -SPRING + 2 * SPRING * i / n, b = -SPRING + 2 * SPRING * (i + 1) / n, d = Math.hypot(b - a, und(b) - und(a)), low = (und(a) + und(b)) / 2 < TIDE, x0 = X0 - 0.01, x1 = X1 + 0.01; flat(m, low ? GREEN : X.canal, [[x1, und(a), ZM + a], [x0, und(a), ZM + a], [x0, und(b), ZM + b], [x1, und(b), ZM + b]], [[0, s], [W, s], [W, s + d], [0, s + d]], 0.95); s += d; }
  // steps between the parapets, twelve from either side, and the landing on top. The front hand of each is Istrian stone, rounded and trodden pale
  const x0 = X0 + WALL, x1 = X1 - WALL, xm = (x0 + x1) / 2, w = x1 - x0, at = (i: number) => H - Math.asin(i / 12) / Math.PI * L; // where step i begins, from the middle
  for (const q of [-1, 1]) for (let i = 0; i < 12; i++) {
    const a = at(i), b = i === 11 ? 0 : at(i + 1), y = 0.3 + RISE * (i + 1), deep = a - b, za = ZM + q * a, cut = i === 11 ? deep : deep + 0.02;
    m.at([xm, y, za], [0, q > 0 ? 0 : Math.PI, 0], () => { const c = [-w / 2, ...[1, 2].map((j) => -w / 2 + w * (j / 3 + (dice(i * 5 + j + q) - 0.5) * 0.14)), w / 2]; for (let j = 0; j < 3; j++) { const l = c[j + 1] - c[j], mid = Math.abs(j - 1) < 1; m.box(STONE, [l - 0.005, RISE + 0.004, 0.2], [(c[j] + c[j + 1]) / 2, -RISE / 2 - 0.001 - (mid ? 0.004 : 0), -0.1], { bevel: mid ? 0.022 : 0.014, tess: 99, tint: mid ? 1.12 : 1.0 }); } });
    const p: [V3, V3, V3, V3] = q > 0 ? [[x0, y - 0.006, za - 0.2], [x1, y - 0.006, za - 0.2], [x1, y - 0.006, za - cut], [x0, y - 0.006, za - cut]] : [[x1, y - 0.006, za + 0.2], [x0, y - 0.006, za + 0.2], [x0, y - 0.006, za + cut], [x1, y - 0.006, za + cut]]; flat(m, X.quay, p, [[0, za], [w, za], [w, za + deep - 0.2], [0, za + deep - 0.2]].map(([c, d]) => [c, d]) as [V2, V2, V2, V2], 0.95);
  }
}
/** Both sides for the weather (core/hd/fronts.ts): damp above the tide, a run of rust and dirt under every tie. */
export const bridgeFronts = (): Front[] => [[X1 + 0.012, Math.PI / 2], [X0 - 0.012, -Math.PI / 2]].map(([x, yaw]) => { const holes: Rect[] = []; for (let y = TIDE; y < und(0) + RING; y += 0.12) { const q = Math.min(1, (y + 0.12 - RING + 0.02 + 1.775) / 3), h = q <= 0 ? SPRING : SPRING - Math.asin(q) / Math.PI * 2 * SPRING; if (h > 0.05) holes.push([-h, y, h, y + 0.12]); } return { at: [x, 0, ZM] as V3, yaw, w: L, foot: TIDE + 0.4, top: 1.45, plaster: false, holes, stone: [], sills: TIES.map(([u, v]) => [u, v - 0.3, 0.42] as V3), ledges: [], faces: [-1, 1].map((q) => ({ r: (q < 0 ? [-H, WL, -SPRING, WL + 1] : [SPRING, WL, H, WL + 1]) as Rect, out: 0.066, is: 'tide' as const })) }; });
