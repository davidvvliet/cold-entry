/**
 * Old plaster that comes off a wall, drawn line by line and never the same twice: islands of thick lime on bare brick (`thick`), or patches of a sound wall whose white finish has gone (`finish`).
 * A field of noise over the wall says where. The face is cut along its zero line into two surfaces in one plane (`cut`, drawn by hdlevel.ts), so nothing is painted twice, and the broken edge is a ribbon from the sheet `wall_rims`
 * (tools/hd-textures/falls_hd.py) laid along that line. The wall stays where it is: baked light, shadows and bullet holes fit.
 */
import { ShapeUtils, Vector2 } from 'three';
import type { FaceCut, LmFace, Vol } from '../../world/builder';
import type { Mat, V2, V3 } from '../mesh';
import type { Kit } from './fitout';
import { inside } from './repaint';

const hash = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t: number) => t * t * (3 - 2 * t);
const value = (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v - 0.5; };
/** Lumps from a metre down to a hand's breadth, pulled about a little so that they do not look round. About -0.5 to 0.5. */
export const lumps = (x: number, y: number, s: number, size = 1) => { const X = x / size, Y = y / size, p = X + 0.5 * value(X * 2.1, Y * 2.1, s + 11), q = Y + 0.5 * value(X * 2.1, Y * 2.1, s + 12); return value(p * 0.9, q * 0.9, s) * 0.95 + value(p * 2.3, q * 2.3, s + 1) * 0.5 + value(p * 5.1, q * 5.1, s + 2) * 0.27 + value(p * 11, q * 11, s + 3) * 0.13; };

export interface Crumble {
  /** which faces */ of: (f: LmFace, v: Vol | null) => boolean;
  /** what the shape is filled with, and the metres that picture covers */ fill: Mat; size: number;
  /** thick: plaster stands on brick; finish: the brown coat shows in a patch */ edge: 'thick' | 'finish';
  /** above nought: inside. u along the wall, y the height in the level, both in metres; s: a number of the wall's own */ field: (u: number, y: number, s: number, f: LmFace) => number;
  /** fineness of the outline, metres */ step?: number; seed?: number;
  /** how dark it is at a place, 1 as painted, and the heights between which that changes evenly */ shade?: (u: number, y: number, s: number) => number; bands?: number[];
}
/** A number of the wall's own: the same for all faces in one plane. */
export const seedOf = (f: LmFace) => { const ax = Math.abs(f.n[0]) > 0.9 ? 0 : 2; return Math.round(f.a[ax] * 50) * 4 + (ax ? 1 : 0) + (f.n[ax] > 0 ? 2 : 0); };
/** How far the ribbon reaches inwards and outwards of the line. Every centimetre is laid over the wall and costs. */
const REACH = { thick: [0.027, 0.024], finish: [0.013, 0.026] } as const, SHEET = 1.6, OUT = 0.001, SMALL = 0.007;

interface Loop { p: Vector2[]; /** on the border of the face */ edge: boolean[]; /** stays whatever is left out: every so far along the border, for the shade */ post: boolean[] }
/** Is q inside this ring? */
const has = (l: Vector2[], q: Vector2) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i].y > q.y !== l[j].y > q.y && q.x < (l[j].x - l[i].x) * (q.y - l[i].y) / (l[j].y - l[i].y) + l[i].x) c = !c; return c; };
/** The zero line of a field: every cell joins its crossed sides, inside on the left. A ring of cells round the face has no width, so what is cut off there ends on its border. */
function trace(F: Float32Array, W: number, H: number, px: (i: number) => number, py: (j: number) => number): Loop[] {
  const next = new Map<number, number>(), out: Loop[] = [];
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const c = j * W + i, q = (F[c] > 0 ? 1 : 0) | (F[c + 1] > 0 ? 2 : 0) | (F[c + W + 1] > 0 ? 4 : 0) | (F[c + W] > 0 ? 8 : 0); if (!q || q === 15) continue; const B = 2 * c, T = 2 * (c + W), L = 2 * c + 1, R = 2 * (c + 1) + 1;
    switch (q) { case 1: next.set(B, L); break; case 2: next.set(R, B); break; case 3: next.set(R, L); break; case 4: next.set(T, R); break; case 6: next.set(T, B); break; case 7: next.set(T, L); break; case 8: next.set(L, T); break; case 9: next.set(B, T); break; case 11: next.set(R, T); break; case 12: next.set(L, R); break; case 13: next.set(B, R); break; case 14: next.set(L, B); break;
      // two corners across from each other: always the same way, whichever side is asked for
      case 5: next.set(B, L); next.set(T, R); break; case 10: next.set(R, T); next.set(L, B); break; }
  }
  const x0 = px(0), x1 = px(W - 1), y0 = py(0), y1 = py(H - 1);
  while (next.size) {
    const first = next.keys().next().value!, p: Vector2[] = [], edge: boolean[] = [], post: boolean[] = []; let e = first;
    do { const i = (e >> 1) % W, j = Math.floor((e >> 1) / W), up = e & 1, a = F[j * W + i], z = up ? F[(j + 1) * W + i] : F[j * W + i + 1], r = a / (a - z), q = new Vector2(px(i) + (up ? 0 : (px(i + 1) - px(i)) * r), py(j) + (up ? (py(j + 1) - py(j)) * r : 0)); if (!p.length || p[p.length - 1].distanceTo(q) > 1e-6) { const on = q.x < x0 + 1e-5 || q.x > x1 - 1e-5 || q.y < y0 + 1e-5 || q.y > y1 - 1e-5; p.push(q); edge.push(on); post.push(on && i % 14 === 0 && q.x === px(i)); } const n = next.get(e)!; next.delete(e); e = n; } while (e !== first && next.has(e));
    if (p.length > 2) out.push({ p, edge, post });
  }
  return out;
}
/** The same line with as few points as `off` metres allow. A piece of line gives the same points in both directions, so the two sides of it fit without a gap. */
function plain({ p, edge, post }: Loop, off: number): Vector2[] {
  const n = p.length, keep = new Uint8Array(n), far = (a: number, b: number) => { const A = p[a % n], B = p[b % n], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy); let best = -1, top = off; for (let i = a + 1; i < b; i++) { const q = p[i % n], d = l > 1e-9 ? Math.abs((q.x - A.x) * dy - (q.y - A.y) * dx) / l : Math.hypot(q.x - A.x, q.y - A.y); if (d > top + 1e-9) { top = d; best = i; } } return best; }, stack: [number, number][] = [];
  const less = (a: Vector2, b: Vector2) => a.x < b.x || (a.x === b.x && a.y < b.y); let fix = p.flatMap((_, i) => (edge[i] && (post[i] || !edge[(i + 1) % n] || !edge[(i + n - 1) % n] || Math.abs((p[(i + 1) % n].x - p[(i + n - 1) % n].x) * (p[(i + 1) % n].y - p[(i + n - 1) % n].y)) > 1e-9) ? [i] : [])); // where it leaves the border, and corners
  if (fix.length < 2) { let a = 0; p.forEach((q, i) => { if (less(q, p[a])) a = i; }); let b = a, d = -1; p.forEach((q, i) => { const e = q.distanceTo(p[a]); if (e > d + 1e-9 || (Math.abs(e - d) <= 1e-9 && less(q, p[b]))) { d = e; b = i; } }); fix = [Math.min(a, b), Math.max(a, b)]; }
  fix.forEach((a, i) => { keep[a] = 1; const b = fix[(i + 1) % fix.length]; stack.push([a, b > a ? b : b + n]); });
  while (stack.length) { const [a, b] = stack.pop()!, k = far(a, b); if (k < 0) continue; keep[k % n] = 1; stack.push([a, k], [k, b]); }
  return p.filter((_, i) => keep[i]);
}
/** Turns the common side of two triangles wherever that makes them less thin: long splinters cost the card far more than their area. */
function fatter(at: V2[], idx: number[]) {
  const N = at.length, key = (a: number, b: number) => (a < b ? a * N + b : b * N + a), of = new Map<number, number[]>(), add = (t: number) => { for (let k = 0; k < 3; k++) { const e = key(idx[t * 3 + k], idx[t * 3 + (k + 1) % 3]), l = of.get(e); if (l) l.push(t); else of.set(e, [t]); } }, T = idx.length / 3; for (let t = 0; t < T; t++) add(t);
  const drop = (t: number) => { for (let k = 0; k < 3; k++) { const l = of.get(key(idx[t * 3 + k], idx[t * 3 + (k + 1) % 3]))!; l.splice(l.indexOf(t), 1); } }, cross = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), work = [...of.keys()]; let n = work.length * 12;
  while (work.length && n-- > 0) {
    const l = of.get(work.pop()!); if (l?.length !== 2) continue; const [t, u] = l, A = idx.slice(t * 3, t * 3 + 3), B = idx.slice(u * 3, u * 3 + 3), i = A.findIndex((x) => !B.includes(x)), c = B.find((x) => !A.includes(x)); if (i < 0 || c === undefined) continue; const a = A[i], p = A[(i + 1) % 3], q = A[(i + 2) % 3], [pa, pp, pq, pc] = [a, p, q, c].map((x) => at[x]);
    if (cross(pa, pp, pc) < 1e-9 || cross(pa, pc, pq) < 1e-9) continue; const ang = (o: V2, x: V2, y: V2) => { const ax = x[0] - o[0], ay = x[1] - o[1], bx = y[0] - o[0], by = y[1] - o[1]; return Math.atan2(Math.abs(ax * by - ay * bx), ax * bx + ay * by); }; if (ang(pa, pp, pq) + ang(pc, pp, pq) < Math.PI + 1e-6) continue;
    drop(t); drop(u); idx.splice(t * 3, 3, a, p, c); idx.splice(u * 3, 3, a, c, q); add(t); add(u); work.push(key(a, p), key(p, c), key(c, q), key(q, a));
  }
}
/** Points of a coarse net inside, so that a small step of the outline does not reach across the whole wall as a splinter. */
function mesh(p: Vector2[], idx: number[], step: number) {
  const n = p.length, x0 = Math.min(...p.map((q) => q.x)), x1 = Math.max(...p.map((q) => q.x)), y0 = Math.min(...p.map((q) => q.y)), y1 = Math.max(...p.map((q) => q.y)), c = (a: Vector2, b: Vector2, q: Vector2) => (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x), least = (step * 0.35) ** 2;
  for (let j = Math.ceil(y0 / step); j * step < y1; j++) for (let i = Math.ceil(x0 / step); i * step < x1; i++) {
    const q = new Vector2((i + (j & 1) / 2) * step, j * step); let near = false; for (let k = 0; k < n; k++) if ((p[k].x - q.x) ** 2 + (p[k].y - q.y) ** 2 < least) { near = true; break; } if (near) continue;
    for (let t = 0; t < idx.length; t += 3) { const [A, B, C] = [idx[t], idx[t + 1], idx[t + 2]]; if (c(p[A], p[B], q) < 1e-5 || c(p[B], p[C], q) < 1e-5 || c(p[C], p[A], q) < 1e-5) continue; const v = p.push(q) - 1; idx.splice(t, 3, A, B, v, B, C, v, C, A, v); break; }
  }
}
/** Fewer points, none too close to the last: a ribbon needs room to turn. */
const thin = (l: Loop, gap: number): Loop => { const p: Vector2[] = [], edge: boolean[] = [], on = new Set(l.p.filter((_, i) => l.edge[i])); for (const q of plain(l, 0.008)) { const e = on.has(q); if (!p.length || e || e !== edge[edge.length - 1] || p[p.length - 1].distanceTo(q) > gap) { p.push(q); edge.push(e); } } return { p, edge, post: [] }; };

/** Returns the area covered, as a share of the faces picked. */
export function crumble(k: Kit, o: Crumble): number {
  const { b, m } = k, step = o.step ?? 0.028, rim = m.part('wall_rims#blend'); let all = 0, put = 0, turn = o.seed ?? 0;
  for (const f of b.faces) {
    if (Math.abs(f.n[1]) > 0.01 || !o.of(f, inside(b, f))) continue; const ax: 0 | 2 | null = Math.abs(f.n[0]) > 0.999 ? 0 : Math.abs(f.n[2]) > 0.999 ? 2 : null; if (ax === null) continue;
    const t = ax ? 0 : 2, sg = f.n[ax] > 0 === (ax === 2) ? 1 : -1 /* seen from the room, u runs to the right */, P = [f.a, f.b, f.c, f.d], U = P.map((p) => p[t] * sg), Y = P.map((p) => p[1]), u0 = Math.min(...U), u1 = Math.max(...U), y0 = Math.min(...Y), y1 = Math.max(...Y); if (u1 - u0 < 0.06 || y1 - y0 < 0.06) continue;
    if (P.some((p, i) => Math.min(Math.abs(U[i] - u0), Math.abs(U[i] - u1)) > 1e-3 || Math.min(Math.abs(Y[i] - y0), Math.abs(Y[i] - y1)) > 1e-3)) continue; // only upright rectangles
    all += (u1 - u0) * (y1 - y0); const seed = seedOf(f) + (o.seed ?? 0) * 977, nx = Math.max(2, Math.ceil((u1 - u0) / step)) + 1, ys = [y0, ...(o.bands ?? []).filter((y) => y > y0 + 0.05 && y < y1 - 0.05), y1], rows = ys.flatMap((y, i) => { if (!i) return [y]; const n = Math.max(1, Math.ceil((y - ys[i - 1]) / step)); return Array.from({ length: n }, (_, q) => (q === n - 1 ? y : ys[i - 1] + (y - ys[i - 1]) * (q + 1) / n)); }), ny = rows.length, W = nx + 2, H = ny + 2, px = (i: number) => u0 + (u1 - u0) * Math.min(nx - 1, Math.max(0, i - 1)) / (nx - 1), py = (j: number) => rows[Math.min(ny - 1, Math.max(0, j - 1))], F = new Float32Array(W * H).fill(-1);
    for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) F[j * W + i] = o.field(px(i), py(j), seed, f) || 1e-6;
    // crumbs and pinholes go: an edge as wide as a hand would cover them
    { const seen = new Uint8Array(W * H), few = SMALL / ((u1 - u0) / (nx - 1) * (y1 - y0) / (ny - 1)); for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) { const c = j * W + i; if (seen[c]) continue; const on = F[c] > 0, l = [c]; seen[c] = 1; for (let h = 0; h < l.length; h++) { const x = l[h] % W, y = Math.floor(l[h] / W); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = y + dy, q = Z * W + X; if (X < 1 || X > nx || Z < 1 || Z > ny || seen[q] || F[q] > 0 !== on) continue; seen[q] = 1; l.push(q); } } if (l.length < few) for (const q of l) F[q] = on ? -1e-3 : 1e-3; } }
    const loops = trace(F, W, H, px, py), lime: Loop[] = [], rest: Loop[] = []; if (!loops.length && !o.shade) continue;
    for (let q = 1; q < ys.length; q++) { // band by band, both sides of the line
      const j0 = rows.indexOf(ys[q - 1]) + 1, h = rows.indexOf(ys[q]) + 1 - j0 + 3, y = (j: number) => py(Math.min(j0 + h - 3, Math.max(j0, j0 + j - 1))); for (const [sg, to] of [[1, lime], [-1, rest]] as const) { const G = new Float32Array(W * h).fill(-1); for (let j = 1; j < h - 1; j++) for (let i = 1; i <= nx; i++) G[j * W + i] = sg * F[(j0 + j - 1) * W + i]; to.push(...trace(G, W, h, px, y)); }
    }
    const s0 = P.map((p, i) => [U[i], Y[i], f.uv[i][0], f.uv[i][1]]), O = s0[0], B = s0[1], D = s0[3], own = (q: Vector2): [number, number] => { const bu = Math.abs(B[0] - O[0]) > Math.abs(B[1] - O[1]), x = bu ? (q.x - O[0]) / (B[0] - O[0]) : (q.y - O[1]) / (B[1] - O[1]), y = bu ? (q.y - O[1]) / (D[1] - O[1]) : (q.x - O[0]) / (D[0] - O[0]); return [x, y]; };
    const cut = (l: Vector2[][], mat: Mat, uv: (q: Vector2, w: [number, number]) => [number, number]): FaceCut => { const c: FaceCut = { mat, at: [], uv: [], tint: [], idx: [] }, outer = l.filter((q) => ShapeUtils.area(q) > 0), holes = l.filter((q) => ShapeUtils.area(q) < 0), big = outer.map((q) => ShapeUtils.area(q)), mine = holes.map((h) => { let k = -1; outer.forEach((q, i) => { if ((k < 0 || big[i] < big[k]) && has(q, h[0])) k = i; }); return k; });
      outer.forEach((q, i) => { const inn = holes.filter((_, h) => mine[h] === i), base = c.at.length, all0 = [q, ...inn].flat(), tri = ShapeUtils.triangulateShape(q, inn).flat(); mesh(all0, tri, o.shade ? 0.4 : 0.6); fatter(all0.map((x) => [x.x, x.y] as V2), tri); for (const x of all0) { const w = own(x); c.at.push(w); c.uv.push(uv(x, w)); c.tint.push(o.shade ? o.shade(x.x, x.y, seed) : 1); } for (const g of tri) c.idx.push(base + g); put += (mat === o.fill ? 1 : 0) * (big[i] + inn.reduce((n, h) => n + ShapeUtils.area(h), 0)); }); return c; };
    f.cut = [cut(lime.map((l) => plain(l, 0.008)), o.fill, (q) => [(q.x + seed * 0.37) / o.size, q.y / o.size]), cut(rest.map((l) => plain(l, 0.008)), f.mat, (_, [x, y]) => [0, 1].map((h) => f.uv[0][h] + (f.uv[1][h] - f.uv[0][h]) * x + (f.uv[3][h] - f.uv[0][h]) * y) as [number, number])];
    const put3 = (q: ReturnType<typeof m.part>, u: number, y: number, a: number, c: number, out: number) => { const v = [0, y, 0] as V3; v[t] = u * sg; v[ax] = f.a[ax] + f.n[ax] * out; q.pos.push(...v); q.nor.push(...f.n); q.uv.push(a, c); q.tint.push(1); return q.pos.length / 3 - 1; };
    // the broken edge
    for (const { p, edge } of loops.map((l) => thin(l, 0.012))) { if (p.length < 3) continue;
      const n = p.length, row = (turn++ * 5) % 8 + (o.edge === 'thick' ? 0 : 8), at = (i: number) => p[((i % n) + n) % n], free = (i: number) => !(edge[((i % n) + n) % n] && edge[(((i + 1) % n) + n) % n]), start = p.findIndex((_, i) => !free(i - 1)); let s = hash(turn, seed, 5) * SHEET;
      const nor = p.map((q, i) => { const a = at(i - 1), c = at(i + 1), A = free(i - 1) ? a : q, C = free(i) ? c : q, dx = C.x - A.x, dy = C.y - A.y, l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }); // outwards: inside is on the left
      const turnAt = p.map((_, i) => { const a = nor[(i + n - 2) % n], c = nor[(i + 2) % n], far = at(i - 2).distanceTo(at(i - 1)) + at(i - 1).distanceTo(at(i)) + at(i).distanceTo(at(i + 1)) + at(i + 1).distanceTo(at(i + 2)); return Math.asin(Math.max(-1, Math.min(1, a[0] * c[1] - a[1] * c[0]))) / far; }); // how it bends: above nought round a bulge
      const reach = (sgn: number, RIM: number) => { const raw = turnAt.map((c) => Math.min(RIM, c * sgn > 0 ? 0.85 / (c * sgn) : RIM)); return raw.map((_, i) => { let lo = RIM; for (let d = -2; d <= 2; d++) lo = Math.min(lo, raw[(i + d + n) % n] + Math.abs(d) * 0.004); return Math.max(0.006, lo); }); }, inw = reach(1, REACH[o.edge][0]), outw = reach(-1, REACH[o.edge][1]), clampU = (x: number) => Math.min(u1, Math.max(u0, x)), clampY = (y: number) => Math.min(y1, Math.max(y0, y)), V = (d: number) => 1 - (row * 0.08 + 0.04 + d) / SHEET; let last: [number, number] | null = null;
      for (let h = 0; h <= n; h++) { const i = (Math.max(0, start) + h) % n, q = p[i]; if (h && !free(i - 1)) last = null; if (h) s += q.distanceTo(at(i - 1)); if (!last && !free(i)) continue; if (h === n && start >= 0) break;
        const [x, y] = nor[i], a = s / SHEET, v: [number, number] = [put3(rim, clampU(q.x - x * inw[i]), clampY(q.y - y * inw[i]), a, V(-inw[i]), OUT), put3(rim, clampU(q.x + x * outw[i]), clampY(q.y + y * outw[i]), a, V(outw[i]), OUT)];
        if (last) rim.idx.push(last[0], last[1], v[1], last[0], v[1], v[0]); last = v; }
    }
  }
  return all ? put / all : 0;
}
/** A line of salt along a wall, u and y in metres as in `field`. It joins left to right every 1.6 m. */
export function saltLine(k: Kit, f: LmFace, line: (u: number) => number) {
  const ax = Math.abs(f.n[0]) > 0.9 ? 0 : 2, t = ax ? 0 : 2, sg = f.n[ax] > 0 === (ax === 2) ? 1 : -1, P = [f.a, f.b, f.c, f.d], U = P.map((p) => p[t] * sg), u0 = Math.min(...U), u1 = Math.max(...U), y0 = Math.min(...P.map((p) => p[1])), n = Math.ceil((u1 - u0) / 0.4), q = k.m.part('wall_rims#blend'), b = q.pos.length / 3, V = (h: number) => 1 - (1.44 - h) / SHEET;
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, y = line(u); for (const h of [-0.16, 0.16]) { const v = [0, Math.max(y0, y + h), 0] as V3; v[t] = u * sg; v[ax] = f.a[ax] + f.n[ax] * (OUT + 0.0001); q.pos.push(...v); q.nor.push(...f.n); q.uv.push(u / SHEET, V(Math.max(y0 - y, h))); q.tint.push(1); } if (i) { const c = b + i * 2; q.idx.push(c - 2, c, c + 1, c - 2, c + 1, c - 1); } }
}
