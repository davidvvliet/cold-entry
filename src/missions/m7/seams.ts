/** Where the round skin of the pod, its windows and the straight walls of the rooms meet, some edges of the wall stay open: beside the porch to the ledge, in the reveals of the windows of the
 *  studio floor, and where a wall between two rooms ends behind a pane. One would look into the wall, and through it into other rooms. These pieces close them. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { RI, RO, S, T, WIN_S, WIN_T, ring } from './plan';

export function seams(b: LevelBuilder) {
  const put = (id: string, at: V3, m: string, q: V3[][]) => { void id; b.prop('m7_seam', at[0], at[1], at[2], 0, { nocol: true, m, q: q.map((l) => l.map((p) => [p[0] - at[0], p[1] - at[1], p[2] - at[2]])) }); };
  /** upright piece from one point of the plan to another, seen with a on the left */
  const wall = (a: readonly [number, number], c: readonly [number, number], y0: number, y1: number): V3[] => [[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]];
  // ---- porch to the ledge, a straight box in a slanting bay
  { const a = ring(1, RO), c = ring(2, RO), h = T + 2.742, y = T - 0.004; put('ends', [13.4, T, 5.4], 'concrete_stained', [wall([12.95, 3.61], a, T, h), wall(c, [12.62, 7.0], T, h), [[12.3, h, 3.6], [a[0], h, 3.6], [a[0], h, a[1]], [12.3, h, 7.2]], [[12.3, y, 7.2], [12.9, y, 7.2], [a[0], y, a[1]], [12.3, y, a[1]]]]); }
  // the same bay from the apparatus room: a slit beside the porch and the piece over it, up to the ceiling. Without them one looks out into the night
  { const a = ring(1, RI), c = ring(2, RI), t = (4.53 - a[1]) / (c[1] - a[1]), e: [number, number] = [a[0] + (c[0] - a[0]) * t, 4.53]; put('slit', [12.8, T + 1.6, 3.4], 'm7_acoustic', [wall([a[0], a[1] - 0.02], [a[0] + 0.005, 3.62], T, 2.76), wall([a[0], a[1] - 0.02], e, 2.74, 3.26)]); }
  // ---- windows of the studio floor, and the glass bands of the technical floor
  for (const [F, W] of [[S, WIN_S], [T, WIN_T]] as const) for (const [n, w] of Object.entries(W)) {
    const k = +n, y0 = F + w.sill, y1 = F + w.top, i0 = ring(k, RI), i1 = ring(k + 1, RI), q: V3[][] = [], caps: V3[][] = [], [mx, mz] = ring(k + 0.5, 13.3); if (!W[k - 1]) q.push(wall(i0, ring(k, RO), y0, y1)); if (!W[k + 1]) q.push(wall(ring(k + 1, RO), i1, y0, y1));
    /* where a wall between two rooms meets the window there is a closed panel, in line with the skin, instead of glass */
    const o0 = ring(k, RO), o1 = ring(k + 1, RO), at = (t: number, r = 1): [number, number] => [(o0[0] + (o1[0] - o0[0]) * t) * r, (o0[1] + (o1[1] - o0[1]) * t) * r], air = (t: number) => { const [x, z] = at(t, 0.985); const v = b.volAt([x, F + 1.4, z]); return !!v?.air && v.o.name !== 'outside'; };
    const edge = (a: number, c: number) => { const was = air(a); for (let n = 0; n < 12; n++) { const m = (a + c) / 2; if (air(m) === was) a = m; else c = m; } return (a + c) / 2; };
    /* from a point of the skin straight inwards, along the wall between the rooms, to the inner face of the bay */ const inner = (p: [number, number]): [number, number] => { const [ex, ez] = [i1[0] - i0[0], i1[1] - i0[1]]; return Math.abs(p[0]) > Math.abs(p[1]) ? [i0[0] + ex * (p[1] - i0[1]) / ez, p[1]] : [p[0], i0[1] + ez * (p[0] - i0[0]) / ex]; };
    for (let i = 0, from = -1; i <= 200; i++) { const open = i === 200 || air((i + 0.5) / 200); if (!open && from < 0) from = i ? edge((i - 0.5) / 200, (i + 0.5) / 200) : 0; if (open && from >= 0) {
      const to = i < 200 ? edge((i - 0.5) / 200, (i + 0.5) / 200) : 1, w = 0.05 / 3.7, u = Math.max(0, from - w), v = Math.min(1, to + w); caps.push(wall(at(v, 1.001), at(u, 1.001), y0, y1), wall(at(u, 1.0006), at(v, 1.0006), y0, y1)); if (to < 1) q.push(wall(inner(at(to)), at(to), y0, y1), wall(at(to), inner(at(to)), y0, y1)); if (from > 0) q.push(wall(at(from), inner(at(from)), y0, y1), wall(inner(at(from)), at(from), y0, y1)); from = -1; } }
    put(F + 'reveal' + k, [mx, F + 1.4, mz], 'plastic_cream', q); if (caps.length) put(F + 'panel' + k, [ring(k + 0.5, RO + 0.4)[0], F + 1.4, ring(k + 0.5, RO + 0.4)[1]], 'm7_alu', caps);
  }
}
