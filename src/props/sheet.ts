/** Development only: lays many props on a grid beside 1.8 m reference posts. view.html?mod=/src/props/sheet.ts&fn=sheet&args=["desk","sofa"] */
import { MeshBuilder, bx } from './kit';
import { props } from './index';
type Item = string | [string, any];
export function sheet(b: MeshBuilder, items: Item[], cols = 0, gap = 0.5) {
  const built = items.map((it) => { const [n, o] = typeof it === 'string' ? [it, undefined] : it, t = new MeshBuilder(); props[n](t, o); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of t.parts.values()) for (let i = 0; i < p.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p.pos[i]); hi[i % 3] = Math.max(hi[i % 3], p.pos[i]); } return { t, lo, hi }; });
  const total = built.reduce((a, q) => a + q.hi[0] - q.lo[0] + gap, 0), depth = Math.max(...built.map((q) => q.hi[2] - q.lo[2])), W = cols ? Infinity : Math.max(...built.map((q) => q.hi[0] - q.lo[0] + gap), Math.sqrt(total * depth * 2.2)); let x = 0, z = 0, d = 0, c = 0, mx = 0;
  const rows: { q: (typeof built)[0]; x: number; z: number }[] = [];
  for (const q of built) { const w = q.hi[0] - q.lo[0]; if (c && (cols ? c >= cols : x + w > W)) { x = 0; z += d + gap; d = 0; c = 0; } rows.push({ q, x: x - q.lo[0], z: z - q.lo[2] }); x += w + gap; mx = Math.max(mx, x); d = Math.max(d, q.hi[2] - q.lo[2]); c++; }
  for (const r of rows) b.add(r.q.t, [r.x, Math.max(0, r.q.lo[1] < -0.3 ? -r.q.lo[1] + 0.05 : 0), r.z]);
  if (gap > 0.15) { for (let i = 0; i < 6; i++) bx(b, i % 2 ? 'painted_metal_red' : 'plastic_white', 0.05, 0.3, 0.05, -0.35, i * 0.3, 0); }
  b.quad('concrete_floor', [-0.6, -0.002, z + d + 0.4], [mx + 0.1, -0.002, z + d + 0.4], [mx + 0.1, -0.002, -0.4], [-0.6, -0.002, -0.4], { tess: 2 });
}
/** A single prop on a bit of floor. */
export function one(b: MeshBuilder, name: string, o?: any) { props[name](b, o); }
