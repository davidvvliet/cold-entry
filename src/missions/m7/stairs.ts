/** Flights as they are cast and welded: two cheeks from landing to landing that cover the ends of the steps, a smooth underside that runs into the landing, a steel edge on every step. */
import { Matrix4 } from 'three';
import type { LevelBuilder } from '../../world/builder';
import { matInfo, type V3 } from '../../core/mesh';

export interface Flight { mat: string; side: string; riser?: string; edge?: string; /** thickness of the slab below the steps, as thick as the landing it meets */ slab?: number; /** width of a cheek */ cheek?: number; /** it stands on a floor: nothing of it below */ foot?: boolean }
/** Same place, same feet as b.stairs(..., { solid: false }). (x, y, z) is the middle of the lowest edge, `dir` the way up. */
export function flight(b: LevelBuilder, x: number, y: number, z: number, dir: number, w: number, rise: number, run: number, o: Flight) {
  const n = Math.max(1, Math.round(rise / 0.175)), r = rise / n, t = run / n, d = b.detail, q = o.slab ?? 0.2, c = o.cheek ?? 0.07, up = 0.035, W = w / 2, I = W - c, yr = dir * Math.PI / 180, side = o.side, edge = o.edge ?? 'galvanised_b';
  const top = (s: number) => Math.min(r + s * r / t, rise) + up, bot = (s: number) => Math.max(o.foot ? 0 : -9, s * rise / run - q), cut = [0, ...(o.foot ? [q * run / rise] : []), (n - 1) * t, run];
  d.push([x, y, z], [0, yr, 0]);
  for (let i = 0; i < n; i++) {
    const z0 = -i * t, y1 = (i + 1) * r; // worn in the middle: a paler strip where everybody treads
    for (const [a, e] of [[0, 0.72], [0.72, 1]]) d.quad(o.mat, [-I, y1, z0 - t * a], [I, y1, z0 - t * a], [I, y1, z0 - t * e], [-I, y1, z0 - t * e]); /* two strips: the dark of the corner stays in the corner */ d.quad(o.riser ?? o.mat, [-I, y1 - r, z0], [I, y1 - r, z0], [I, y1, z0], [-I, y1, z0], { tint: 0.86 });
    d.box(edge, [I * 2 - 0.02, 0.005, 0.038], [0, y1 + 0.0022, z0 - 0.017], { tess: 9 }); d.box(edge, [I * 2 - 0.02, 0.026, 0.005], [0, y1 - 0.0085, z0 + 0.0022], { tess: 9 });
  }
  for (const s of [-1, 1]) for (let i = 0; i + 1 < cut.length; i++) { // one face from landing to landing: the light runs over it without a seam
    const a = cut[i], e = cut[i + 1], X = s * W, J = s * I, quad = (m: string, p: V3, u: V3, v: V3, k: V3, tint = 1) => (s > 0 ? d.quad(m, p, u, v, k, { tess: 0.45, tint }) : d.quad(m, u, p, k, v, { tess: 0.45, tint }));
    quad(side, [X, bot(a), -a], [X, bot(e), -e], [X, top(e), -e], [X, top(a), -a]); quad(side, [X, top(a), -a], [X, top(e), -e], [J, top(e), -e], [J, top(a), -a], 1.08);
    const low = (v: number) => Math.min(v * r / t, rise - 0.01); quad(side, [J, top(a), -a], [J, top(e), -e], [J, low(e), -e], [J, low(a), -a], 0.94);
  }
  for (const s of [-1, 1]) { const A = Math.min(s * W, s * I), B = Math.max(s * W, s * I); d.quad(side, [A, bot(0), 0], [B, bot(0), 0], [B, top(0), 0], [A, top(0), 0]); d.quad(side, [B, rise - 0.02, -run], [A, rise - 0.02, -run], [A, top(run), -run], [B, top(run), -run]); }
  { const s0 = o.foot ? q * run / rise : 0; d.quad(side, [-W, bot(run), -run], [W, bot(run), -run], [W, bot(s0), -s0], [-W, bot(s0), -s0], { tess: 0.45, tint: 0.92 }); }
  d.pop();
  // the ramp for the feet, exactly the one of b.stairs
  const len = Math.hypot(rise, run), th = 0.3, a = Math.atan2(rise, run), M = new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(yr)).multiply(new Matrix4().makeTranslation(0, rise / 2 + r * 0.5, -run / 2)).multiply(new Matrix4().makeRotationX(a)).multiply(new Matrix4().makeTranslation(0, -th / 2, 0));
  b.clips.push({ m: M, half: [W, th / 2, len / 2 + 0.12], surface: matInfo(o.mat).surface, sight: true, bullet: true, move: true });
  // that ramp ends half a step above the landing, a lip the walking grid does not cross: it stops a little sooner, and a thin piece leads onto the landing (as in m4 and m8). Without it no man changes storey
  const l = b.clips[b.clips.length - 1], k = run - 0.07, e = l.m.elements; l.half[2] -= 0.145; for (const i of [0, 1, 2]) e[12 + i] += e[8 + i] * 0.145;
  b.clipBox([w, 0.1, 0.26], [x - Math.sin(yr) * k, y + rise - 0.036, z - Math.cos(yr) * k], dir, { surface: l.surface });
}
