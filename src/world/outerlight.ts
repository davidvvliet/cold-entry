import * as THREE from 'three';
import type { LevelBuilder, Chart } from './builder';
import type { SampleLayout } from './soup';
import type { Part, V3 } from '../core/mesh';

type On = LevelBuilder['outerOn'][number];
/**
 * Light of the classic picture on the outside of buildings, which the bake knows nothing of. What hangs on a wall takes the baked light of that wall behind it, brighter above and darker below;
 * everything else (roofs, chimneys) reads the grid that also lights people. Up to eight samples and their weights per vertex, so a lamp shot out goes dark here, too.
 */
export class OuterLight {
  attr: THREE.BufferAttribute; private at: Int32Array; private w: Float32Array;
  constructor(b: LevelBuilder, lay: SampleLayout, p: Part, on: On[]) {
    const n = p.pos.length / 3, at = this.at = new Int32Array(n * 8), w = this.w = new Float32Array(n * 8), g = lay.probes; this.attr = new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true);
    const charts = new Map<On, Chart[]>(), air = new Map<number, ReturnType<LevelBuilder['volAt']> | null>(); let k = 0, o: On | undefined = on[0];
    const sky = b.vols.some((v) => v.air && v.o.sky); // under a sky only cells in the open count: the nearest one to a chimney may lie in a dark room
    const vol = (i: number, x: number, y: number, z: number) => { let v = air.get(i); if (v === undefined) { v = b.volAt([g.min[0] + x * g.step, g.min[1] + y, g.min[2] + z * g.step]) ?? null; air.set(i, v); } return v; };
    let room = false; // what hangs in a room (a coat, a cloth) takes the light of rooms, everything else that of the open
    const free = (i: number, x: number, y: number, z: number) => { const q = vol(i, x, y, z); return !!q && (!sky || !!q.o.sky !== room); };
    for (let i = 0; i < n; i++) {
      while (o && i >= o.to) o = on[++k]; const P: V3 = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]], N: V3 = [p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]], e = i * 8;
      if (o && i >= o.from) {
        let l = charts.get(o); if (!l) charts.set(o, (l = b.charts.filter((c) => c.n[o!.ax] * o!.n > 0.99 && Math.abs(c.o[o!.ax] - o!.plane) < 0.02)));
        let best: Chart | null = null, bd = 4, ba = 0, bb = 0;
        for (const c of l) { const x = P[0] - c.o[0], y = P[1] - c.o[1], z = P[2] - c.o[2], a = (x * c.u[0] + y * c.u[1] + z * c.u[2]) / (c.w * c.w), q = (x * c.v[0] + y * c.v[1] + z * c.v[2]) / (c.h * c.h), d = Math.max(0, -a, a - 1) * c.w + Math.max(0, -q, q - 1) * c.h; if (d < bd) { bd = d; best = c; ba = a; bb = q; } }
        if (best) {
          const c = best, a = Math.min(0.9999, Math.max(0, ba)) * (c.tw - 1), q = Math.min(0.9999, Math.max(0, bb)) * (c.th - 1), x = Math.floor(a), y = Math.floor(q), f = a - x, h = q - y, s = c.first + y * c.tw + x, out = N[o.ax] * o.n, t = Math.max(0.3, 0.8 + 0.2 * out + 0.16 * N[1] - (N[1] < -0.3 ? 0.22 : 0));
          at.set([s, s + 1, s + c.tw, s + c.tw + 1], e); w.set([(1 - f) * (1 - h) * t, f * (1 - h) * t, (1 - f) * h * t, f * h * t], e); continue;
        }
      }
      const here = sky ? b.volAt(P) : null; room = !!here && !here.o.sky && (here.max[0] - here.min[0]) * (here.max[1] - here.min[1]) * (here.max[2] - here.min[2]) > 20;
      const fx = (P[0] + N[0] * 0.3 - g.min[0]) / g.step, fy = P[1] + N[1] * 0.3 - g.min[1], fz = (P[2] + N[2] * 0.3 - g.min[2]) / g.step, x0 = Math.floor(fx), y0 = Math.min(g.n[1] - 2, Math.floor(fy)), z0 = Math.floor(fz), t = 0.82 + 0.2 * N[1]; let W = 0;
      for (let c = 0; c < 8; c++) {
        const x = x0 + (c & 1), y = y0 + ((c >> 1) & 1), z = z0 + (c >> 2); if (x < 0 || y < 0 || z < 0 || x >= g.n[0] || y >= g.n[1] || z >= g.n[2]) continue; const q = y * g.n[0] * g.n[2] + z * g.n[0] + x; if (!free(q, x, y, z)) continue;
        const v = (c & 1 ? fx - x0 : 1 - fx + x0) * Math.min(1, Math.max(0, c & 2 ? fy - y0 : 1 - fy + y0)) * (c & 4 ? fz - z0 : 1 - fz + z0) + 1e-4; at[e + c] = g.first + q; w[e + c] = v; W += v;
      }
      if (W === 0) { // beyond the grid or walled in: the nearest free cell of the grid, looking upwards first, then wider and wider
        const cx = Math.min(g.n[0] - 1, Math.max(0, Math.round(fx))), cz = Math.min(g.n[2] - 1, Math.max(0, Math.round(fz))), cy = Math.min(g.n[1] - 1, Math.max(0, Math.round(fy)));
        search: for (let r = 0; r < 9; r++) for (let y = cy; y < g.n[1] && y < cy + 12; y++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx += Math.abs(dz) === r ? 1 : Math.max(1, 2 * r)) { const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= g.n[0] || z >= g.n[2]) continue; const q = y * g.n[0] * g.n[2] + z * g.n[0] + x; if (free(q, x, y, z)) { at[e] = g.first + q; w[e] = t; break search; } }
      } else for (let c = 0; c < 8; c++) w[e + c] *= t / W;
    }
  }
  fill(lin: Float32Array, flash: Float32Array, byte: (x: number) => number) {
    const { at, w } = this, a = this.attr.array as Uint8Array;
    for (let i = 0, k = 0; i < a.length; i += 4) { let r = 0, g = 0, b = 0, f = 0; for (let c = 0; c < 8; c++, k++) { const q = w[k]; if (!q) continue; const s = at[k]; r += lin[s * 3] * q; g += lin[s * 3 + 1] * q; b += lin[s * 3 + 2] * q; f += flash[s] * q; } a[i] = byte(r); a[i + 1] = byte(g); a[i + 2] = byte(b); a[i + 3] = byte(f); }
    this.attr.needsUpdate = true;
  }
}
