/** Side plates of an open flight. The stepped ends of `b.stairs(..., { solid: false })` hang below its underside, so from below one saw their backs. Real stairs carry their steps between two plates. Drawing only, outside the light's fingerprint. */
import type { MeshBuilder, V3 } from '../../core/mesh';

export function cheeks(m: MeshBuilder, mat: string, x: number, y: number, z: number, dir: number, w: number, rise: number, run: number, n: number) {
  const r = rise / n, t = run / n, h = w / 2, lo = 2.25, T: [number, number][] = [[0.3 * t, 0.006], [lo * t, 0.006], [run, rise - lo * r]], top = (d: number) => Math.min(rise - 0.004, d / t * r + 0.2 * r);
  m.at([x, y, z], [0, dir * Math.PI / 180, 0], () => {
    for (const s of [-1, 1]) {
      const i = s * (h - 0.004), o = s * (h + 0.018), q = (a: V3, c: V3, e: V3, f: V3) => (s < 0 ? m.quad(mat, c, a, f, e, { tess: 2 }) : m.quad(mat, a, c, e, f, { tess: 2 }));
      for (let k = 0; k < 2; k++) { const [d0, y0] = T[k], [d1, y1] = T[k + 1];
        q([o, y0, -d0], [o, y1, -d1], [o, top(d1), -d1], [o, top(d0), -d0]); q([i, y1, -d1], [i, y0, -d0], [i, top(d0), -d0], [i, top(d1), -d1]);
        q([i, y1, -d1], [o, y1, -d1], [o, y0, -d0], [i, y0, -d0]); q([i, top(d0), -d0], [o, top(d0), -d0], [o, top(d1), -d1], [i, top(d1), -d1]);
        if (!k) q([i, y0, -d0], [o, y0, -d0], [o, top(d0), -d0], [i, top(d0), -d0]); }
    }
    m.quad(mat, [h, rise - lo * r, -run - 0.002], [-h, rise - lo * r, -run - 0.002], [-h, rise - 0.004, -run - 0.002], [h, rise - 0.004, -run - 0.002], { tess: 2 }); // the upper end, where it hangs lower than the landing
  });
}
