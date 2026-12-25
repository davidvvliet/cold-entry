// npx tsx tools/solve-roll.ts   The knife rolled in the hand: where the thumb's pad can go round the handle, and how far the fingers have to ease so that it turns without leaving them. Prints poses for moves.ts.
import * as THREE from 'three'; import './touch'; import { digit, type HandPose } from '../src/weapon/hands'; import { knifeSdf } from '../src/weapon/knifeDim'; import { KGRIP, KPOSE } from '../src/weapon/moves';
const D = Math.PI / 180, V = THREE.Vector3, t = new V(); const at = (p: number[]) => t.set(p[0] / 1000, p[1] / 1000, p[2] / 1000).applyQuaternion(KGRIP.q).add(KGRIP.p).multiplyScalar(1000);
const along = (p: HandPose, f: number) => digit(p, f).map((b) => [0.2, 0.45, 0.7, 0.9].map((u) => { const q = at([0, 1, 2].map((j) => b.p[j] + b.d[j] * b.len * u)); return { x: q.x, y: q.y, f: -q.z, d: knifeSdf(q.x / 1000, q.y / 1000, q.z / 1000) * 1000 - b.r * 0.95 }; }));
const tell = (n: string, p: HandPose, f: number) => { const b = along(p, f), k = b[2][2]; console.log(n, 'round', (Math.atan2(k.y, k.x) / D).toFixed(0), 'f', k.f.toFixed(0), 'gaps', b.map((r) => r.map((x) => x.d.toFixed(1)).join(' ')).join(' | '), p.slice(f * 4, f * 4 + 4).map((x) => (x / D).toFixed(1)).join()); };
for (let f = 0; f < 5; f++) tell(`now ${f}`, KPOSE, f);
const was = KPOSE.slice(16, 20), k0 = along(KPOSE, 4)[2][2], th0 = Math.atan2(k0.y, k0.x);
// each digit slid round the handle by so many degrees (positive: against the clock seen from the butt), a hair off or lifted; none may reach past the guard, which sweeps a disc 26 mm wide
const lims = [[-5, 65, -12, 45, -15, 60, -14, 60], [-8, 14, 20, 95, 30, 105, 5, 62]];
const solve = (f: number, dth: number, lift: number) => {
  const from = KPOSE.slice(f * 4, f * 4 + 4), k0 = along(KPOSE, f)[2][2], th0 = Math.atan2(k0.y, k0.x), lim = lims[f === 4 ? 0 : 1], fw = f === 4 ? -15 : k0.f; let best = 1e9, a = from.slice();
  const cost = (q: number[]) => { const p = KPOSE.slice(); q.forEach((v, i) => (p[f * 4 + i] = v)); const b = along(p, f), k = b[2][2]; let o = 0; b.forEach((r, i) => r.forEach((x) => { o += Math.max(0, lift - 0.9 - x.d) ** 2 * 6 + Math.max(0, x.f + 6) ** 2 * 0.6; if (i === 2 && x === k) o += (x.d - lift) ** 2 * 3; })); let e = Math.atan2(k.y, k.x) - th0 - dth * D; e = Math.atan2(Math.sin(e), Math.cos(e)); o += (e * 9) ** 2 * 0.8 + ((k.f - fw) / 6) ** 2; q.forEach((v, i) => { o += Math.max(0, lim[i * 2] - v / D, v / D - lim[i * 2 + 1]) ** 2 + ((v - from[i]) / D / 30) ** 2; }); return o; };
  for (let r = 0; r < 24; r++) { let q = r ? from.map((x) => x + (Math.random() - 0.5) * 40 * D) : from.slice(), c = cost(q), s = 9 * D; for (let i = 0; i < 2200; i++) { const n = q.map((x) => x + (Math.random() - 0.5) * s), w = cost(n); if (w < c) { c = w; q = n; } else s = Math.max(0.15 * D, s * 0.997); } if (c < best) { best = c; a = q; } }
  const p = KPOSE.slice(); a.forEach((v, i) => (p[f * 4 + i] = v)); tell(`${f}: ${dth}${lift > 1 ? ' lifted' : ''} cost ${best.toFixed(1)}`, p, f); return a.map((x) => +(x / D).toFixed(1));
};
const out = (n: string, th: number, fi: number, lt: number) => console.log(`${n} = pose(${[0, 1, 2, 3, 4].map((f) => `[${solve(f, f === 4 ? th : f > 1 ? fi * 0.5 : fi, f === 4 ? lt : 0.9).join(', ')}]`).join(', ')});`);
out('ROLL_A', -18, -22, 0); out('ROLL_B', 22, 22, 0); out('ROLL_UP', 4, 0, 6);
