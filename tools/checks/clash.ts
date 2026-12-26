// npx tsx tools/checks/clash.ts [mission ...] [--all]   Furniture that stands in other furniture: boxes that stop people, of two different props, more than 4 cm deep in each other. A second or two each, no browser.
// The depth is the shortest way out, measured on the turned boxes themselves. A round thing is as big as its box, so a small depth may be none: look before you move anything. What has no colliders (bottles, carpets) is not seen. --all: also a prop inside a wall by more than 12 cm.
import { readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { LevelBuilder } from '../../src/world/builder'; import type { V3 } from '../../src/core/mesh';
const a = process.argv.slice(2), dir = fileURLToPath(new URL('../../src/missions/', import.meta.url)), ids = a.filter((x) => !x.startsWith('--')), list = ids.length ? ids : readdirSync(dir).filter((f) => /^m\d+_.*\.ts$/.test(f)).map((f) => f.slice(0, -3)).sort((p, q) => parseInt(p.slice(1)) - parseInt(q.slice(1)));
interface Box { who: number; n: string; c: number[]; ax: number[][]; h: number[]; lo: number[]; hi: number[] }
const dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
/** the shortest way out of each other, 0 or less: apart */
const depth = (p: Box, q: Box) => { const d = p.c.map((v, i) => q.c[i] - v); let best = 9; for (const n of [...p.ax, ...q.ax, ...p.ax.flatMap((u) => q.ax.map((v) => cross(u, v)))]) { const l = Math.hypot(...n); if (l < 1e-3) continue; const r = [p, q].reduce((s, b) => s + b.ax.reduce((t, u, i) => t + b.h[i] * Math.abs(dot(u, n)), 0), 0); best = Math.min(best, (r - Math.abs(dot(d, n))) / l); if (best <= 0) break; } return best; };
for (const id of list) {
  const b = new LevelBuilder(), L: Box[] = []; let who = 0;
  const prop = b.prop.bind(b); b.prop = (n, x, y, z, yaw, o) => {
    const k0 = b.detail.colliders.length; prop(n, x, y, z, yaw, o); who++;
    for (const c of b.detail.colliders.slice(k0)) { const e = c.m.elements, ax = [0, 1, 2].map((i) => [e[i * 4], e[i * 4 + 1], e[i * 4 + 2]]), s = ax.map((u) => Math.hypot(...u)), h = [0, 1, 2].map((i) => c.half[i as 0 | 1 | 2] * s[i]), u = ax.map((v, i) => v.map((t) => t / s[i])), at = [e[12], e[13], e[14]], ext = [0, 1, 2].map((k) => u.reduce((t, v, i) => t + h[i] * Math.abs(v[k]), 0)); L.push({ who, n: `${n} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`, c: at, ax: u, h, lo: at.map((v, i) => v - ext[i]), hi: at.map((v, i) => v + ext[i]) }); }
    return b;
  };
  const { build } = await import(`../../src/missions/${id}.ts`); build(b); const best = new Map<string, number>();
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j]; if (p.who === q.who || [0, 1, 2].some((k) => p.hi[k] < q.lo[k] || q.hi[k] < p.lo[k])) continue; const m = depth(p, q); if (m < 0.04) continue; const key = `${p.n}  in  ${q.n}`; best.set(key, Math.max(best.get(key) ?? 0, m)); }
  console.log(`\n${id}: ${who} props, ${L.length} boxes, ${best.size} pairs in each other`); for (const [k, d] of [...best].sort((x, y) => y[1] - x[1])) console.log(`  ${d.toFixed(2)} m  ${k}`);
  if (a.includes('--all')) for (const p of L) { const c = [0, 2].flatMap((k) => [p.lo[k], p.hi[k]].map((v) => { const m = p.c.slice(); m[k] = v + (v === p.lo[k] ? 0.12 : -0.12); return m as V3; })); if (c.some((m) => !b.isAir(m))) console.log(`  in the wall: ${p.n}`); }
}
process.exit(0);
