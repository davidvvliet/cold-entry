import type { V2 } from '../../core/mesh';
import type { LevelBuilder } from '../builder';
import { hash } from '../../core/rng';
/**
 * Water that stood when the rain was over: few, long and joined, where the ground falls to (a gutter, a parapet, the seam of two lanes), never a pattern all over.
 * line: along the middle of the water; w: how wide at its widest. `ground` is what it lies on, drawn wet and dark round its edge.
 */
export function puddle(b: LevelBuilder, line: V2[], y: number, w: number, ground: string, o: { rim?: number; /** straight on this side (1: right of the line, -1: left): a kerb */ kerb?: 1 | -1; seed?: number } = {}) {
  const m = b.outerFlat, F = m.fine, s = (o.seed ?? 0) + line[0][0] * 1.3 + line[0][1] * 2.1, at: number[] = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const L = at[at.length - 1], n = Math.max(8, Math.round(L / (F ? 0.14 : 0.27))), wave = (t: number, k: number) => { const q = (f: number, j: number) => { const x = t * L * f, i = Math.floor(x), g = x - i, e = g * g * (3 - 2 * g); return hash(i * 1.7 + j * 9.1 + s) * (1 - e) + hash((i + 1) * 1.7 + j * 9.1 + s) * e; }; return 0.5 * q(0.55, k) + 0.32 * q(1.4, k + 3) + (F ? 0.18 * q(3.7, k + 7) : 0.09); };
  const P = (t: number): [V2, V2] => { const d = t * L; let i = 1; while (i < line.length - 1 && at[i] < d) i++; const a = line[i - 1], c = line[i], l = at[i] - at[i - 1], k = (d - at[i - 1]) / l, u: V2 = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return [[a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], u]; };
  const rows = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [p, u] = P(t), end = Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 5)), side = (q: 1 | -1) => (o.kerb === q ? w * 0.5 * Math.min(1, end * 1.6) : w * 0.5 * end * (0.35 + 1.1 * wave(t, q + 2))), r = side(1), l = side(-1), g = (o.rim ?? 0.16) * (0.6 + 0.8 * wave(t, 6)), X = (d: number): V2 => [p[0] - u[1] * d, p[1] + u[0] * d]; return { t, in: [X(-l), X(r)], out: [X(-l - (o.kerb === -1 ? 0 : g)), X(r + (o.kerb === 1 ? 0 : g))] }; });
  const strip = (mat: string, h: number, A: V2[], B: V2[], ta: number, tb: number, size: number) => { const p = m.part(mat); let v = p.pos.length / 3; for (let i = 1; i < A.length; i++) { for (const [q, t] of [[A[i - 1], ta], [A[i], ta], [B[i], tb], [B[i - 1], tb]] as const) m.vert(p, [q[0], y + h, q[1]], [0, 1, 0], [q[0] / size, q[1] / size], t); const up = (a: V2, c: V2, d: V2) => (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]) < 0; if (up(A[i - 1], A[i], B[i])) p.idx.push(v, v + 1, v + 2); else p.idx.push(v, v + 2, v + 1); if (up(A[i - 1], B[i], B[i - 1])) p.idx.push(v, v + 2, v + 3); else p.idx.push(v, v + 3, v + 2); v += 4; } };
  const a = rows.map((r) => r.in[0]), c = rows.map((r) => r.in[1]); strip(F ? 'puddle' : 'puddle#spec0.8', F ? 0.004 : 0.014, a, c, 1, 1, 3);
  if (!F) { const wet = ground.split('#')[0] + '#spec0.35', o0 = rows.map((r) => r.out[0]), o1 = rows.map((r) => r.out[1]); strip(wet, 0.011, o0, a, 0.42, 0.42, 3); strip(wet, 0.011, c, o1, 0.42, 0.42, 3); }
  if (F) { strip(ground, 0.003, rows.map((r) => r.out[0]), a, 1, 0.55, 3); strip(ground, 0.003, c, rows.map((r) => r.out[1]), 0.55, 1, 3); }
}
