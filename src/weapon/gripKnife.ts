/**
 * npx tsx src/weapon/gripKnife.ts   Solves how the right hand closes on the knife and prints KGRIP and KPOSE for moves.ts.
 * Sabre grip: the handle crosses the palm from the heel to the first joint of the forefinger, the thumb lies along it to the guard.
 */
import * as THREE from 'three'; import { digit, pose, wrapOn, type HandPose } from './hands.ts'; import { knifeSdf } from './knifeDim.ts'; import { inv } from './motion.ts';
const V = THREE.Vector3, D = Math.PI / 180, SLANT = Number(process.argv[2] ?? 27) * D; // handle against the line of the knuckles
const b = new V(-Math.cos(SLANT), 0, -Math.sin(SLANT)), z = b.clone().negate(), x = new V(0, 1, 0), y = new V().crossVectors(z, x), c = new V(...(process.argv[3] ?? '-5,-25.5,-63').split(',').map((n) => Number(n) / 1000) as [number, number, number]);
const knife = { p: c.clone().addScaledVector(b, 0.062), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }, G = inv(knife), t = new V();
const sdf = (a: number, e: number, f: number) => { t.set(a, e, f).applyQuaternion(G.q).add(G.p); return knifeSdf(t.x, t.y, t.z); };
let p = wrapOn(pose([3, 22, 20, 10], [1, 28, 20, 10], [2, 32, 20, 10], [6, 36, 20, 10], [30, 10, 5, 5]), sdf, false, [0, 1, 2, 3], 0.0016, [88, 100, 62]);
// the thumb: its last bone on the handle just behind the guard, pointing along it, nowhere inside
let best = 1e9, thumb: number[] = [];
const cost = (q: HandPose) => { const B = digit(q, 4); let o = 0; B.forEach((n, i) => { for (let k = 0; k <= 4; k++) { const s = n.len * k / 4, d = sdf((n.p[0] + n.d[0] * s) / 1000, (n.p[1] + n.d[1] * s) / 1000, (n.p[2] + n.d[2] * s) / 1000) * 1000 - n.r * (i === 2 && k === 4 ? 0.7 : 0.93); o += Math.max(0, -1.2 - d) ** 2 * 3; if (i === 2) o += Math.max(0, d) ** 2 * 0.25; } }); const l = B[2], e = [0, 1, 2].map((j) => (l.p[j] + l.d[j] * l.len) / 1000), at = new V(...e as [number, number, number]).applyQuaternion(G.q).add(G.p); o += ((-at.z * 1000 + 9) / 5) ** 2; o += 14 * (1 - new V(...l.d).dot(b)); return o + (Math.max(0, q[18]) + Math.max(0, q[19])) * 2; };
for (let r = 0, st = 8; r < 4; r++, st /= 2.6) { const m = r ? thumb.slice() : [34, 24, 8, 8], n = r ? 3 : 4; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) for (let l = -n; l <= n; l++) { const a = [m[0] + i * st, m[1] + j * st, Math.max(-12, m[2] + k * st), Math.max(-14, m[3] + l * st)]; if (a[0] < 0 || a[0] > 62) continue; const q = p.slice(); a.forEach((v, h) => { q[16 + h] = v * D; }); const w = cost(q); if (w < best) { best = w; thumb = a; } } }
thumb.forEach((v, h) => { p[16 + h] = v * D; }); const f = (a: number[], n: number) => a.map((v) => +v.toFixed(n)).join(', ');
console.log(`export const KGRIP: Fr = { p: new V(${f(G.p.toArray(), 5)}), q: new THREE.Quaternion(${f(G.q.toArray(), 5)}) };`); const d = p.map((v) => v / D); console.log(`export const KPOSE = pose(${[0, 1, 2, 3, 4].map((i) => `[${f(d.slice(i * 4, i * 4 + 4), 1)}]`).join(', ')});  // thumb off by ${best.toFixed(1)}`);
