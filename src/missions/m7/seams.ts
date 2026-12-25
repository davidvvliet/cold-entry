/** Where the round skin of the pod, its windows and the straight walls of the rooms meet, some edges of the wall stay open: beside the porch to the ledge, in the reveals of the windows of the
 *  studio floor, and where a wall between two rooms ends behind a pane. One would look into the wall, and through it into other rooms. These pieces close them. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { VT } from './kit';
import { RI, RO, S, T, VTR, WIN_S, ring, wS } from './plan';

export function seams(b: LevelBuilder) {
  const put = (id: string, at: V3, m: string, q: V3[][]) => { b.dynProp(id, 'm7_seam', at[0], at[1], at[2], 0, { m, q: q.map((l) => l.map((p) => [p[0] - at[0], p[1] - at[1], p[2] - at[2]])) }, false); };
  /** upright piece from one point of the plan to another, seen with a on the left */
  const wall = (a: readonly [number, number], c: readonly [number, number], y0: number, y1: number): V3[] => [[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]];
  // ---- porch to the ledge, a straight box in a slanting bay
  { const a = ring(1, RO), c = ring(2, RO), h = T + 2.742, y = T - 0.004; put('ends', [13.4, T, 5.4], 'concrete_stained', [wall([12.95, 3.61], a, T, h), wall(c, [12.62, 7.0], T, h), [[12.3, h, 3.6], [a[0], h, 3.6], [a[0], h, a[1]], [12.3, h, 7.2]], [[12.3, y, 7.2], [12.9, y, 7.2], [a[0], y, a[1]], [12.3, y, a[1]]]]); }
  // the same bay from the apparatus room: a slit beside the porch and the piece over it, up to the ceiling. Without them one looks out into the night
  { const a = ring(1, RI), c = ring(2, RI), t = (4.53 - a[1]) / (c[1] - a[1]), e: [number, number] = [a[0] + (c[0] - a[0]) * t, 4.53]; put('slit', [12.8, T + 1.6, 3.4], 'm7_acoustic', [wall([a[0], a[1] - 0.02], [a[0] + 0.005, 3.62], T, 2.76), wall([a[0], a[1] - 0.02], e, 2.74, 3.26)]); }
  // the lip of the picture machines over their doors, open from below: he looks up at it through the grille in the floor
  for (const [i, [x, y, z]] of VTR.entries()) put('lip' + i, [x - 0.5, y + 0.7, z], 'm7_hammer', [[[x - 0.36, y + 0.78, z - VT.w / 2], [x - 0.28, y + 0.78, z - VT.w / 2], [x - 0.28, y + 0.78, z + VT.w / 2], [x - 0.36, y + 0.78, z + VT.w / 2]]]);
  // ---- windows of the studio floor
  for (const [n, w] of Object.entries(WIN_S)) {
    const k = +n, y0 = S + w.sill, y1 = S + w.top, i0 = ring(k, RI), i1 = ring(k + 1, RI), q: V3[][] = [], caps: V3[][] = [], [mx, mz] = ring(k + 0.5, 13.3); if (!WIN_S[k - 1]) q.push(wall(i0, ring(k, RO), y0, y1)); if (!WIN_S[k + 1]) q.push(wall(ring(k + 1, RO), i1, y0, y1));
    /* where a wall between two rooms meets the window there is a closed panel, in line with the skin, instead of glass */
    const o0 = ring(k, RO), o1 = ring(k + 1, RO), at = (t: number, r = 1): [number, number] => [(o0[0] + (o1[0] - o0[0]) * t) * r, (o0[1] + (o1[1] - o0[1]) * t) * r], air = (t: number) => { const [x, z] = at(t, 0.985); const v = b.volAt([x, S + 1.4, z]); return !!v?.air && v.o.name !== 'outside'; };
    const edge = (a: number, c: number) => { const was = air(a); for (let n = 0; n < 12; n++) { const m = (a + c) / 2; if (air(m) === was) a = m; else c = m; } return (a + c) / 2; };
    /* from a point of the skin straight inwards, along the wall between the rooms, to the inner face of the bay */ const inner = (p: [number, number]): [number, number] => { const [ex, ez] = [i1[0] - i0[0], i1[1] - i0[1]]; return Math.abs(p[0]) > Math.abs(p[1]) ? [i0[0] + ex * (p[1] - i0[1]) / ez, p[1]] : [p[0], i0[1] + ez * (p[0] - i0[0]) / ex]; };
    for (let i = 0, from = -1; i <= 200; i++) { const open = i === 200 || air((i + 0.5) / 200); if (!open && from < 0) from = i ? edge((i - 0.5) / 200, (i + 0.5) / 200) : 0; if (open && from >= 0) {
      const to = i < 200 ? edge((i - 0.5) / 200, (i + 0.5) / 200) : 1, w = 0.05 / 3.7, u = Math.max(0, from - w), v = Math.min(1, to + w); caps.push(wall(at(v, 1.001), at(u, 1.001), y0, y1), wall(at(u, 1.0006), at(v, 1.0006), y0, y1)); if (to < 1) q.push(wall(inner(at(to)), at(to), y0, y1), wall(at(to), inner(at(to)), y0, y1)); if (from > 0) q.push(wall(at(from), inner(at(from)), y0, y1), wall(inner(at(from)), at(from), y0, y1)); from = -1; } }
    put('reveal' + k, [mx, S + 1.4, mz], 'plastic_cream', q); if (caps.length) put('panel' + k, [ring(k + 0.5, RO + 0.4)[0], S + 1.4, ring(k + 0.5, RO + 0.4)[1]], 'm7_alu', caps);
  }
  // ---- a bay belongs to one room in its covering, but some reach a little way into the next one: there the covering of that room goes over it
  for (let k = 0; k < 24; k++) if (k !== 12) {
    const a = ring(k, RI), c = ring(k + 1, RI), L = Math.hypot(c[0] - a[0], c[1] - a[1]), at = (t: number, d: number): [number, number] => { const m = ring(k + 0.5, 1); return [a[0] + (c[0] - a[0]) * t - m[0] * d, a[1] + (c[1] - a[1]) * t - m[1] * d]; };
    const room = (t: number) => { const [x, z] = at(t, 0.12), v = b.volAt([x, S + 1.4, z]); return v?.air && v.o.name !== 'outside' ? v : null; }, w = WIN_S[k];
    for (let i = 0, from = -1, was = room(0.005); i <= 200; i++) { const v = i < 200 ? room((i + 0.5) / 200) : null; if (from < 0) { if (v) { from = i; was = v; } continue; } if (v === was) continue;
      const m = was!.o.name === 'studio' ? 'm7_cyc' : was!.mats.wall!, u0 = Math.max(0, from / 200 - 0.02 / L), u1 = Math.min(1, i / 200 + 0.02 / L), H = was!.max[1]; from = v ? i : -1; was = v; if (m === wS(k) || (u1 - u0) * L > 1.6) continue;
      const strip = (y0: number, y1: number) => wall(at(u0, 0.008), at(u1, 0.008), y0, y1), p = at((u0 + u1) / 2, 0.3), y = S + (w ? w.sill : 0); put(`cover${k}_${i}`, [p[0], S + 1.4, p[1]], m, w ? [strip(S, y), strip(S + w.top, H)] : [strip(S, H)]);
      if (/veneer|slats|lower/.test(m)) { const h = S + 0.09, q0 = at(u0, 0.022), q1 = at(u1, 0.022), r0 = at(u0, 0.007), r1 = at(u1, 0.007); put(`foot${k}_${i}`, [p[0], S + 0.4, p[1]], m === 'm7_veneer' ? 'desk_wood_b' : 'plastic_black', [wall(q0, q1, S, h), [[q0[0], h, q0[1]], [q1[0], h, q1[1]], [r1[0], h, r1[1]], [r0[0], h, r0[1]]]]); } }
  }
}
