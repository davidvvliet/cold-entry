/**
 * Mends what a surface does wrong in the realistic picture without touching the level: another picture on a face, wood along its beam, joists under a boarded ceiling, plaster frames on a plain one.
 * Faces keep their places and corners, so the baked light fits. Everything drawn here goes through k.m and throws no shadow. Used from own(k) in a mission's hdrooms.ts.
 */
import type { LevelBuilder, LmFace, Vol } from '../../world/builder';
import { matInfo, type Mat, type MeshBuilder, type V2, type V3 } from '../mesh';
import type { Kit } from './fitout';
import { around } from './joinery';

/** Metres that a picture covers which only the realistic pack has (src/core/materials.json does not know it). */
const ONLY: Record<string, number> = { opera_plaster: 1.8, drop_linen: 1.8 }, sizeOf = (m: Mat) => ONLY[m.split('#')[0]] ?? matInfo(m).size;
/** The room that a face looks into. */
export const inside = (b: LevelBuilder, f: LmFace): Vol | null => b.volAt([0, 1, 2].map((q) => (f.a[q] + f.c[q]) / 2 + f.n[q] * 0.06) as V3);
/** Another surface on walls, floors and ceilings that `of` picks, at that surface's own size. */
export function reface(b: LevelBuilder, from: Mat, to: Mat, of: (f: LmFace, v: Vol | null) => boolean) {
  const s = sizeOf(from) / sizeOf(to); for (const f of b.faces) if (f.mat === from && of(f, inside(b, f))) { f.mat = to; f.uv = f.uv.map((q) => [q[0] * s, q[1] * s]) as typeof f.uv; }
}
/** The same for everything a mesh holds of one material. of: by the middle of each triangle. */
export function repart(m: MeshBuilder, from: Mat, to: Mat, tint = 1, of?: (p: V3) => boolean) {
  const p = m.parts.get(from); if (!p) return; const q = m.part(to), s = sizeOf(from) / sizeOf(to), map = new Map<number, number>(), keep: number[] = [];
  for (let i = 0; i < p.idx.length; i += 3) {
    const t = [p.idx[i], p.idx[i + 1], p.idx[i + 2]]; if (of && !of([0, 1, 2].map((k) => (p.pos[t[0] * 3 + k] + p.pos[t[1] * 3 + k] + p.pos[t[2] * 3 + k]) / 3) as V3)) { keep.push(...t); continue; }
    for (const v of t) { let j = map.get(v); if (j === undefined) { j = q.pos.length / 3; map.set(v, j); q.pos.push(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]); q.nor.push(p.nor[v * 3], p.nor[v * 3 + 1], p.nor[v * 3 + 2]); q.uv.push(p.uv[v * 2] * s, p.uv[v * 2 + 1] * s); q.tint.push(p.tint[v] * tint); } q.idx.push(j); }
  } p.idx = keep;
}
/** Takes triangles out whose middle `of` picks: a classic piece that a better one stands in for. */
export function cutOut(m: MeshBuilder, of: (p: V3, mat: Mat) => boolean) {
  for (const [mat, p] of m.parts) { const keep: number[] = []; for (let i = 0; i < p.idx.length; i += 3) { const t = [p.idx[i], p.idx[i + 1], p.idx[i + 2]]; if (!of([0, 1, 2].map((k) => (p.pos[t[0] * 3 + k] + p.pos[t[1] * 3 + k] + p.pos[t[2] * 3 + k]) / 3) as V3, mat)) keep.push(...t); } p.idx = keep; }
}
/** Beams and boards under a flat ceiling. main: heavy ones that carry the joists, at these places across. Nothing where `not` says so (lamps, a hole). */
export function joists(k: Kit, v: Vol, o: { along: 'x' | 'z'; step?: number; w?: number; h?: number; mat?: Mat; main?: number[]; mw?: number; mh?: number; tint?: number; not?: (x: number, z: number) => boolean }) {
  const { m } = k, y = v.max[1], A = o.along === 'x' ? 0 : 2, B = A ? 0 : 2, w = o.w ?? 0.12, h = o.h ?? 0.15, mat = o.mat ?? 'castle_beam', T = o.tint ?? 1, step = o.step ?? 0.46, n = Math.max(1, Math.round((v.max[B] - v.min[B]) / step)), sp = (v.max[B] - v.min[B]) / n;
  const beam = (ax: 0 | 2, c: number, a0: number, a1: number, bw: number, bh: number, t: number) => { let from: number | null = null; const N = Math.max(1, Math.round((a1 - a0) / 0.1)), P = (a: number): [number, number] => (ax ? [c, a] : [a, c]); for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, ok = i < N && !o.not?.(...P(a + 0.05)); if (ok && from === null) from = a; if (!ok && from !== null) { const l = a - from; if (l > 0.25) m.box(mat, ax ? [bw, bh, l] : [l, bh, bw], ax ? [c, y - bh / 2, from + l / 2] : [from + l / 2, y - bh / 2, c], { skip: 'py', bevel: 0.008, tint: t }); from = null; } } };
  for (let i = 0; i < n; i++) beam(A, v.min[B] + (i + 0.5) * sp, v.min[A], v.max[A], w, h, T * (0.86 + 0.28 * Math.abs(Math.sin(i * 12.9 + v.min[0]))));
  for (const c of o.main ?? []) beam(B, c, v.min[B], v.max[B], o.mw ?? 0.28, o.mh ?? 0.32, T);
}
/** Run plaster round a field: a flat band between two ogees. */
export const PLASTER: V2[] = [[0, 0], [0.003, -0.012], [0.012, -0.02], [0.024, -0.03], [0.034, -0.026], [0.038, -0.02], [0.074, -0.02], [0.078, -0.027], [0.088, -0.024], [0.097, -0.01], [0.1, 0]];
/** A frame of plaster on a ceiling, a gilt bead inside it. */
export function field(m: MeshBuilder, x0: number, z0: number, x1: number, z1: number, y: number, paint: Mat, gold: Mat, tint = 1) {
  m.at([x0, y - 0.0005, z0], [Math.PI / 2, 0, 0], () => { around(m, paint, PLASTER, x1 - x0, z1 - z0, undefined, tint); m.at([0.16, 0.16, 0], [0, 0, 0], () => around(m, gold, [[0, 0], [0.002, -0.006], [0.008, -0.0105], [0.015, -0.0105], [0.021, -0.006], [0.023, 0]], x1 - x0 - 0.32, z1 - z0 - 0.32, undefined, 1.2)); });
}
/** Posts and the cheeks of openings: wood stands along them, as FineBuilder.box has it for loose timber. */
export function grain(b: LevelBuilder) { for (const f of b.faces) if (/^castle_beam(#|$)/.test(f.mat) && Math.abs(f.n[1]) < 0.3) { const P = [f.a, f.b, f.c, f.d], e = [0, 1, 2].map((q) => Math.max(...P.map((p) => p[q])) - Math.min(...P.map((p) => p[q]))); if (e[1] > Math.hypot(e[0], e[2]) * 1.2) f.uv = f.uv.map((q) => [q[1], q[0]]) as typeof f.uv; } }
/** A picture that is no tile (a puddle, a stain) laid on a quad without uv shows only a corner of itself and ends in a straight line. Stretches it over the whole quad; every other one is turned about, so that they do not look alike. */
export function whole(m: MeshBuilder, mat: Mat) {
  const p = m.parts.get(mat); if (!p) return; const at = new Map<number, number>(), up = (i: number): number => { let r = i; while (at.get(r) !== undefined && at.get(r) !== r) r = at.get(r)!; return r; };
  for (let i = 0; i < p.pos.length / 3; i++) at.set(i, i); for (let i = 0; i < p.idx.length; i += 3) for (const k of [1, 2]) { const a = up(p.idx[i]), c = up(p.idx[i + k]); if (a !== c) at.set(c, a); }
  const box = new Map<number, [number, number, number, number, number]>(); for (let i = 0; i < p.pos.length / 3; i++) { const r = up(i), u = p.uv[i * 2], v = p.uv[i * 2 + 1], q = box.get(r); if (!q) box.set(r, [u, v, u, v, box.size]); else { q[0] = Math.min(q[0], u); q[1] = Math.min(q[1], v); q[2] = Math.max(q[2], u); q[3] = Math.max(q[3], v); } }
  for (let i = 0; i < p.pos.length / 3; i++) { const q = box.get(up(i))!, u = (p.uv[i * 2] - q[0]) / Math.max(1e-6, q[2] - q[0]), v = (p.uv[i * 2 + 1] - q[1]) / Math.max(1e-6, q[3] - q[1]); p.uv[i * 2] = q[4] & 1 ? 1 - u : u; p.uv[i * 2 + 1] = q[4] & 2 ? 1 - v : v; }
}
