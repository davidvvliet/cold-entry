import type { MeshBuilder, V3 } from '../core/mesh';
import { sub, cross, dot, norm, len } from '../core/mesh';

/**
 * Turns MeshBuilder soup into finished geometry: normals smoothed below a crease angle, and every surface
 * given its own patch of one texture atlas. Deterministic, so the offline painter and the game agree on the layout.
 */
export interface Tri { p: [V3, V3, V3]; kind: string; n: V3; area: number; part: string; nor: [V3, V3, V3]; uv: [number, number][]; chart: number }
export interface Chart { kind: string; part: string; tris: number[]; u: V3; v: V3; n: V3; min: [number, number]; w: number; h: number; d: number; x: number; y: number }
export interface Atlas { tris: Tri[]; charts: Chart[]; size: [number, number]; density: number }

const key = (p: V3) => `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e4)}`;

export function collect(part: string, b: MeshBuilder): Tri[] {
  const out: Tri[] = [];
  for (const [kind, q] of b.parts) for (let i = 0; i < q.idx.length; i += 3) {
    const p = [0, 1, 2].map((k) => { const j = q.idx[i + k] * 3; return [q.pos[j], q.pos[j + 1], q.pos[j + 2]] as V3; }) as [V3, V3, V3];
    const c = cross(sub(p[1], p[0]), sub(p[2], p[0])), a = len(c) / 2;
    if (a < 1e-11) continue;
    out.push({ p, kind, n: norm(c), area: a, part, nor: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], uv: [], chart: -1 });
  }
  return out;
}

export function smoothNormals(tris: Tri[], creaseDeg: number) {
  const at = new Map<string, number[]>(), cos = Math.cos(creaseDeg * Math.PI / 180);
  tris.forEach((t, i) => t.p.forEach((p) => { const k = t.part + key(p); let l = at.get(k); if (!l) at.set(k, (l = [])); l.push(i); }));
  for (const t of tris) t.p.forEach((p, c) => {
    const s: V3 = [0, 0, 0];
    for (const j of at.get(t.part + key(p))!) { const o = tris[j]; if (dot(o.n, t.n) >= cos) for (let k = 0; k < 3; k++) s[k] += o.n[k] * o.area; }
    t.nor[c] = norm(s);
  });
}

/** Groups neighbouring faces that point roughly the same way, flattens each group and packs the lot. */
export function unwrap(tris: Tri[], size: [number, number], density: (kind: string, part: string) => number, spread = 48, pad = 2): Atlas {
  const edge = new Map<string, number[]>(), cos = Math.cos(spread * Math.PI / 180);
  tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = key(t.p[k]), b = key(t.p[(k + 1) % 3]), e = t.part + t.kind + (a < b ? a + '|' + b : b + '|' + a); let l = edge.get(e); if (!l) edge.set(e, (l = [])); l.push(i); } });
  const charts: Chart[] = [];
  // big faces first: they set the direction a patch is flattened along
  const order = tris.map((_, i) => i).sort((a, b) => tris[b].area - tris[a].area || a - b);
  for (const s of order) {
    if (tris[s].chart >= 0) continue;
    const id = charts.length, n = tris[s].n, mine: number[] = [s]; tris[s].chart = id;
    for (let q = 0; q < mine.length; q++) {
      const t = tris[mine[q]];
      for (let k = 0; k < 3; k++) {
        const a = key(t.p[k]), b = key(t.p[(k + 1) % 3]);
        for (const j of edge.get(t.part + t.kind + (a < b ? a + '|' + b : b + '|' + a))!) if (tris[j].chart < 0 && dot(tris[j].n, n) > cos) { tris[j].chart = id; mine.push(j); }
      }
    }
    // u runs along the barrel wherever it can, so scratches and lettering follow the gun
    let u: V3 = Math.abs(n[2]) > 0.8 ? [n[2] > 0 ? 1 : -1, 0, 0] : [0, 0, -1];
    u = norm(sub(u, [n[0] * dot(u, n), n[1] * dot(u, n), n[2] * dot(u, n)]));
    const v = cross(n, u), min: [number, number] = [1e9, 1e9], max = [-1e9, -1e9];
    for (const j of mine) for (const p of tris[j].p) { const a = dot(p, u), b = dot(p, v); min[0] = Math.min(min[0], a); min[1] = Math.min(min[1], b); max[0] = Math.max(max[0], a); max[1] = Math.max(max[1], b); }
    charts.push({ kind: tris[s].kind, part: tris[s].part, tris: mine, u, v, n, min, w: max[0] - min[0], h: max[1] - min[1], d: density(tris[s].kind, tris[s].part), x: 0, y: 0 });
  }
  const place = (d: number) => {
    const px = charts.map((c) => [Math.ceil(c.w * 1000 * d * c.d) + 1 + pad * 2, Math.ceil(c.h * 1000 * d * c.d) + 1 + pad * 2]);
    const ord = charts.map((_, i) => i).sort((a, b) => px[b][1] - px[a][1] || px[b][0] - px[a][0] || a - b);
    // skyline packing
    const sky = new Int32Array(size[0]);
    for (const i of ord) {
      const [w, h] = px[i]; if (w > size[0]) return false;
      let bx = -1, by = 1e9;
      for (let x = 0; x + w <= size[0]; x++) { let m = 0; for (let k = x; k < x + w && m < by; k++) if (sky[k] > m) m = sky[k]; if (m < by) { by = m; bx = x; } }
      if (by + h > size[1]) return false;
      for (let k = bx; k < bx + w; k++) sky[k] = by + h;
      charts[i].x = bx + pad; charts[i].y = by + pad;
    }
    return true;
  };
  let lo = 0.2, hi = 8;
  for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (place(m)) lo = m; else hi = m; }
  place(lo);
  for (const c of charts) { const s = 1000 * lo * c.d; for (const j of c.tris) tris[j].uv = tris[j].p.map((p) => [(c.x + 0.5 + (dot(p, c.u) - c.min[0]) * s) / size[0], (c.y + 0.5 + (dot(p, c.v) - c.min[1]) * s) / size[1]]); }
  return { tris, charts, size, density: lo };
}
