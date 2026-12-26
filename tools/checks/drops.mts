// Edges one can fall from: from every place a man can stand on, half a step towards ground he cannot stand on. Lists where it goes down more than 1.1 m and nothing stands in between at the height of the hip (no rail), or something does at the knee only (a low one).
import { LIMIT, type Find, type Ground } from './limits.mts'; import { Vector3 } from 'three';
export default function (g: Ground): Find[] {
  const nav = g.nav, ph = g.physics, hits: { x: number; y: number; z: number; d: number; low: boolean }[] = [];
  for (let n = 0; n < nav.x.length; n++) {
    const x = nav.x[n], y = nav.y[n], z = nav.z[n];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = new Vector3(x + dx * 0.75, y, z + dz * 0.75); if (nav.nearest({ x: c.x, y, z: c.z }, 0.35) >= 0) continue; const at = (h: number, r: number) => ph.clear('move', new Vector3(x, y + h, z), new Vector3(x + dx * r, y + h, z + dz * r)); if (!at(0.95, 0.75) || !at(1.6, 0.75)) continue;
      const deep = ph.ray('move', c.clone().setY(y + 0.94) /* from above whatever stands there */, new Vector3(0, -1, 0), 31), d = deep ? deep.t - 0.94 : 30; if (d < LIMIT.edge) continue; hits.push({ x: c.x, y, z: c.z, d, low: !at(0.5, 0.75) });
    }
  }
  const out: Find[] = [], left = new Set(hits); for (const h of hits) { if (!left.has(h)) continue; const q = [h], l = [h]; left.delete(h); while (q.length) { const a = q.pop()!; for (const e of left) if (Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z) < 0.7) { left.delete(e); q.push(e); l.push(e); } } if (l.length < 3 || l.filter((e) => e.low).length > l.length / 2 /* a parapet to the hip */) continue; const v = (k: 'x' | 'y' | 'z') => { const a = Math.min(...l.map((e) => e[k])), b = Math.max(...l.map((e) => e[k])); return b - a < 0.15 ? a.toFixed(1) : `${a.toFixed(1)}..${b.toFixed(1)}`; }; out.push({ kind: 'edge', at: [l[0].x, l[0].y, l[0].z], text: `${l.length} places, x ${v('x')} y ${v('y')} z ${v('z')}: down ${Math.max(...l.map((e) => e.d)).toFixed(1)} m and no rail` }); }
  return out;
}
