/** Relief for walls and doors whose panels are only painted on: boards that stand out of their frames, beads and rails lying exactly on the lines of the picture. Realistic picture only, at most 14 mm deep. */
import { matInfo, type Mat, type MeshBuilder, type V2, type V3 } from '../mesh';
import type { DoorDef, LmFace, Vol } from '../../world/builder';
import type { Kit, Leaves, Run } from './fitout';
import { along } from './joinery';
import { on, screw } from './rooms';

type UV = (x: number, y: number) => V2;
/**
 * A rectangle x0..x1, y0..y1 on the face z = z0, worked in steps: [inset, height] from its edge inwards, mitred, and a flat field in the middle. The picture under it goes on over it.
 */
export function field(m: MeshBuilder, mat: Mat, uv: UV, x0: number, y0: number, x1: number, y1: number, prof: V2[], z0 = 0, tint = 1, open = false) {
  const R = prof.map(([i, h]) => ({ a: x0 + i, b: x1 - i, c: y0 + i, d: y1 - i, z: z0 + h })), q = (P: V3[], t: number) => m.quad(mat, P[0], P[1], P[2], P[3], { uv: P.map((p) => uv(p[0], p[1])) as [V2, V2, V2, V2], tint: tint * t });
  for (let i = 1; i < R.length; i++) { const o = R[i - 1], n = R[i]; if (n.b - n.a < 0.004 || n.d - n.c < 0.004) return; const t = n.z < o.z - 0.0005 ? 0.88 : 1;
    q([[o.a, o.c, o.z], [o.b, o.c, o.z], [n.b, n.c, n.z], [n.a, n.c, n.z]], t); q([[o.b, o.c, o.z], [o.b, o.d, o.z], [n.b, n.d, n.z], [n.b, n.c, n.z]], t); q([[o.b, o.d, o.z], [o.a, o.d, o.z], [n.a, n.d, n.z], [n.b, n.d, n.z]], t); q([[o.a, o.d, o.z], [o.a, o.c, o.z], [n.a, n.c, n.z], [n.a, n.d, n.z]], t); }
  const l = R[R.length - 1]; if (!open) q([[l.a, l.c, l.z], [l.b, l.c, l.z], [l.b, l.d, l.z], [l.a, l.d, l.z]], 1);
}
/** Half-round section for along(): r wide to each side, h high, middle at 0. */
export const half = (r: number, h: number, n = 6): V2[] => [[0, -r], ...Array.from({ length: n - 1 }, (_, i): V2 => { const a = (-0.5 + (i + 1) / n) * Math.PI; return [h * Math.cos(a), r * Math.sin(a)]; }), [0, r]];

/** One wall picture: panels repeat every `every` metres of it, heights as in the picture. */
export interface Motif {
  /** pictures it belongs to */ mat: RegExp; every: number;
  boards?: { u: V2; y: V2; prof: V2[]; /** a bead on its edge */ bead?: Mat; tint?: number }[];
  /** level lines: height, half width, how far out */ rails?: { y: number; r: number; h: number; mat: Mat; tint?: number }[];
  /** upright strips: place, half width, height */ strips?: { u: number; r: number; h: number; y: V2; mat: Mat }[];
}
/** Lays a motif on every wall of these rooms that carries its picture; stops at doors, windows and whatever hangs there. */
export function panelled(k: Kit, v: Vol, list: Motif[]): number {
  const { m, b } = k; let n = 0; const seen = new Set<string>(), lines = new Map<number, Run[]>(), at = (y: number) => { const q = Math.round(y * 50) / 50; let l = lines.get(q); if (!l) lines.set(q, (l = k.runs(v, q))); return l; }, H = v.max[1] - v.min[1];
  const walls = [0.5, 1.4, 1.85].flatMap((y) => (y < H ? at(y) : []));
  for (const w0 of walls) {
    const M = list.find((q) => q.mat.test(w0.mat)), id = `${w0.ax}|${w0.n}|${w0.plane.toFixed(3)}`; if (!M || seen.has(id)) continue; seen.add(id);
    const o = w0.ax ? 0 : 2, f = b.faces.find((q: LmFace) => q.mat === w0.mat && Math.abs(q.n[w0.ax]) > 0.99 && q.n[w0.ax] * w0.n > 0 && Math.abs(q.a[w0.ax] - w0.plane) < 0.004 && b.volAt([0, 1, 2].map((i) => (q.a[i] + q.c[i]) / 2 + q.n[i] * 0.06) as V3) === v); if (!f) continue;
    // the whole wall as one run, from one end of the room to the other; what is really there is asked for piece by piece
    const lo = v.min[o], hi = v.max[o], flip = (w0.ax === 2) !== (w0.n > 0), p0 = [0, v.min[1], 0] as V3; p0[w0.ax] = w0.plane; p0[o] = flip ? hi : lo; const w: Run = { ...w0, at: p0, l: hi - lo, u: (p) => (flip ? hi - p[o] : p[o] - lo) };
    const S = matSize(f), P = [f.a, f.b, f.c, f.d], h = P.findIndex((q, i) => Math.abs(q[o] - P[(i + 1) % 4][o]) > 0.02), e = P.findIndex((q, i) => Math.abs(q[1] - P[(i + 1) % 4][1]) > 0.02); if (h < 0 || e < 0) continue; const A = P[h], B = P[(h + 1) % 4], C = P[e], E = P[(e + 1) % 4], gu = (f.uv[(h + 1) % 4][0] - f.uv[h][0]) / (B[o] - A[o]), gv = (f.uv[(e + 1) % 4][1] - f.uv[e][1]) / (E[1] - C[1]);
    if (!isFinite(gu) || !isFinite(gv) || Math.abs(gu) < 0.01) continue; const g = flip ? -gu : gu, uv: UV = (x, y) => [f.uv[h][0] + ((flip ? hi - x : lo + x) - A[o]) * gu, f.uv[e][1] + (v.min[1] + y - C[1]) * gv], U = (x: number) => uv(x, 0)[0] * S, X = (u: number) => (u - U(0)) / (g * S), Y = (y: number) => (y / S - uv(0, 0)[1]) / gv; if (Math.abs(Y(1) - Y(0) - 1) > 0.02) continue;
    const wall = (x: number, y: number) => y > 0.01 && y < H - 0.004 && at(y).some((r) => r.ax === w.ax && r.n === w.n && Math.abs(r.plane - w.plane) < 0.004 && r.mat === w0.mat && (() => { const c = [0, 0, 0] as V3; c[o] = flip ? hi - x : lo + x; const q = r.u(c); return q > 0.004 && q < r.l - 0.004; })()), free = (x: number, y: number, r = 0.012) => wall(x, y) && k.clear(w, x, y, 2 * r, 2 * r, 0.018);
    const from = Math.floor(Math.min(U(0), U(w.l)) / M.every) - 1, to = Math.ceil(Math.max(U(0), U(w.l)) / M.every) + 1;
    on(m, w, () => {
      for (let i = from; i <= to; i++) {
        for (const q of M.boards ?? []) { const [x0, x1] = [X(i * M.every + q.u[0]), X(i * M.every + q.u[1])].sort((a, c) => a - c), y0 = Y(q.y[0]), y1 = Y(q.y[1]); if (x1 < 0.02 || x0 > w.l - 0.02) continue;
          let ok = true; for (let a = 0; a <= 4 && ok; a++) for (let c = 0; c <= 5 && ok; c++) ok = free(x0 + (x1 - x0) * a / 4, y0 + (y1 - y0) * c / 5, 0.03);
          if (ok) { field(m, w0.mat, uv, x0, y0, x1, y1, q.prof, 0.0003, q.tint ?? 1); n++; }
          if (q.bead) for (const [x, y, r, l] of [[x0, y0, 0, x1 - x0], [x1, y0, 1, y1 - y0], [x1, y1, 2, x1 - x0], [x0, y1, 3, y1 - y0]] as const) { const c = [1, 0, -1, 0][r], s = [0, 1, 0, -1][r]; pieces(0, l, (t) => free(x + c * t, y + s * t), (a, e) => m.at([x + c * a, y + s * a, 0], [0, 0, r * Math.PI / 2], () => m.at([0, 0, 0], [-Math.PI / 2, 0, 0], () => along(m, q.bead!, BEAD, e - a, a < 0.001 ? 1 : null, e > l - 0.001 ? 1 : null, { seed: r }))), 0.02); } }
        for (const q of M.strips ?? []) { const x = X(i * M.every + q.u), y0 = Y(q.y[0]), y1 = Math.min(Y(q.y[1]), H); if (x < 0.02 || x > w.l - 0.02) continue; pieces(y0, y1, (y) => free(x, y), (a, c) => { m.at([x, a, 0], [0, 0, Math.PI / 2], () => along(m, q.mat, flatStrip(q.r, q.h), c - a, null, null)); n++; }); }
      }
      for (const q of M.rails ?? []) { const y = Y(q.y); pieces(0, w.l, (x) => free(x, y), (a, c) => { m.at([a, y, 0], [0, 0, 0], () => along(m, q.mat, half(q.r, q.h), c - a, null, null, { tint: q.tint ?? 1 })); n++; }); }
    });
  }
  return n;
}
const BEAD: V2[] = [[-0.0045, 0], [-0.0036, -0.0022], [-0.0014, -0.0036], [0.0014, -0.0036], [0.0036, -0.0022], [0.0045, 0]], flatStrip = (r: number, h: number): V2[] => [[0, -r], [h * 0.8, -r], [h, -r + 0.0006], [h, r - 0.0006], [h * 0.8, r], [0, r]];
const pieces = (a: number, b: number, ok: (x: number) => boolean, put: (a: number, b: number) => void, s = 0.05) => { const n = Math.max(1, Math.round((b - a) / s)); let from = -1; for (let i = 0; i <= n; i++) { const good = i < n && ok(a + (i + 0.5) * (b - a) / n); if (good && from < 0) from = i; if (!good && from >= 0) { const l = a + from * (b - a) / n, r = a + i * (b - a) / n; if (r - l > 0.09) put(l, r); from = -1; } } };
const matSize = (f: LmFace) => matInfo(f.mat).size;

/** What the pictures of the coach doors show, in metres of a leaf 0.76 by 1.98: two sunk panels, a kick plate. */
const COACH = { u: [0.09, 0.67], low: [0.14, 0.82], high: [0.98, 1.86], kick: [0.02, 0.74, 0.02, 0.125] } as const;
/** The leaf of a coach door with its joinery built: moulded frames, raised fields or a glazing bead, a screwed kick plate, the handles the classic leaf has. The picture on it, and what one sees of its glass, stay the same. */
export function coachLeaf(k: Kit, d: DoorDef, o: { glass?: boolean; wood: Mat; metal: Mat }) {
  ((k.b as typeof k.b & { leaves?: Leaves }).leaves ??= {})[d.id] = (m) => {
    const { w, h, t } = d, sx = w / 0.76, sy = h / 1.98; m.box({ pz: d.mat, nz: d.mat, all: o.wood }, [w, h, t], [w / 2, h / 2, 0], { uv: 'fit', bevel: 0.0015 });
    for (const s of [1, -1]) m.at(s > 0 ? [0, 0, 0] : [w, 0, 0], [0, s > 0 ? 0 : Math.PI, 0], () => {
      const uv: UV = (x, y) => [x / w, y / h], z = t / 2 + 0.0002, x0 = COACH.u[0] * sx, x1 = COACH.u[1] * sx;
      for (const [y0, y1, pane] of [[COACH.low[0], COACH.low[1], false], [COACH.high[0], COACH.high[1], !!o.glass]] as const) field(m, d.mat, uv, x0 - 0.012, y0 * sy - 0.012, x1 + 0.012, y1 * sy + 0.012, pane ? [[0, 0], [0.002, 0.005], [0.009, 0.0075], [0.016, 0.006], [0.021, 0.001], [0.0235, 0]] : [[0, 0], [0.002, 0.005], [0.009, 0.007], [0.0145, 0.0045], [0.017, 0.0004], [0.034, 0.0004], [0.05, 0.0045]], z, 1, pane);
      const [a, b, c, e] = COACH.kick; m.box(o.metal, [(b - a) * sx, (e - c) * sy, 0.002], [w / 2, (c + e) / 2 * sy, z + 0.001], { bevel: 0.0008, tint: 0.95 }); for (const x of [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95]) for (const y of [c + 0.011, e - 0.011]) screw(m, (a + (b - a) * x) * sx, y * sy, z + 0.002, 0.004, x * 40 + y * 90 + s, 0.8);
      const hx = s > 0 ? w - 0.08 : 0.08, q = s > 0 ? -1 : 1, turn = (x: number, y: number, z1: number, prof: V2[], seg = 20, tint = 1) => m.at([x, y, z1], [Math.PI / 2, 0, 0], () => m.lathe(o.metal, prof, [0, 0, 0], { seg, tint }));
      if (d.metal) { const X = s > 0 ? w - 0.09 : 0.09; m.tube('galvanised#spec0.5', [[X, 0.88, z], [X, 0.88, z + 0.032], [X, 0.895, z + 0.045], [X, 1.205, z + 0.045], [X, 1.22, z + 0.032], [X, 1.22, z]], 0.0125, { seg: 12 }); for (const y of [0.88, 1.22]) m.at([X, y, z], [Math.PI / 2, 0, 0], () => m.lathe('galvanised#spec0.5', [[0.026, 0], [0.026, 0.003], [0.018, 0.006], [0.0125, 0.007]], [0, 0, 0], { seg: 18 })); }
      else { m.box(o.metal, [0.044, 0.17, 0.003], [hx, 1.02, z + 0.0015], { bevel: 0.0012 }); for (const y of [0.948, 1.092]) screw(m, hx, y, z + 0.003, 0.004, y * 30, 0.8); turn(hx, 1.05, z + 0.003, [[0.0165, 0], [0.0165, 0.003], [0.0115, 0.006], [0.0095, 0.012], [0.0095, 0.046], [0.0105, 0.05], [0.0001, 0.053]]);
        m.tube(o.metal, [[hx, 1.05, z + 0.044], [hx + q * 0.02, 1.05, z + 0.05], [hx + q * 0.06, 1.048, z + 0.052], [hx + q * 0.1, 1.05, z + 0.05], [hx + q * 0.112, 1.052, z + 0.044]], [0.0085, 0.0085, 0.0075, 0.0082, 0.006], { seg: 12 }); m.box('plastic_black', [0.005, 0.013, 0.0006], [hx, 0.982, z + 0.0032], { bevel: 0 }); m.at([hx, 0.99, z + 0.003], [Math.PI / 2, 0, 0], () => m.lathe('plastic_black', [[0.0046, 0], [0.0046, 0.0005], [0.0001, 0.0005]], [0, 0, 0], { seg: 12 })); }
    });
    if (!d.slide) for (const y of [0.25, h / 2, h - 0.25]) m.cyl(o.metal, 0.0085, 0.0085, 0.09, [0.001, y, -d.swing * (t / 2 + 0.005)], { seg: 12 });
  };
}
