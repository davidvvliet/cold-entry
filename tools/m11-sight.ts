/** Mission 11, sight lines of the real cargo bay in plan: from every place where one can stand to every other, 1.62 m over the floor. Used by tools/m11-plan.ts; alone it prints the longest. */
import { CLOTH, CRATE, HOLD, LOADS, MD, RD, SAND, SAND_AT, TAIL } from '../src/missions/m11/plan';
export type Box = [number, number, number, number];
export const boxes = (o: { md: boolean; rd: boolean; cloth: boolean; crate?: [number, number] | null }): Box[] => {
  const r: Box[] = LOADS.filter((l) => l[2] > 1.62).map(([a, b]) => [a, b, -1, 1]); const c = o.crate === undefined ? [26.6, 0] : o.crate; if (c) r.push([c[0] - CRATE.l / 2, c[0] + CRATE.l / 2, c[1] - 1, c[1] + 1]);
  r.push([SAND_AT.home[0] - SAND.l / 2, SAND_AT.home[0] + SAND.l / 2, -SAND.w / 2, SAND.w / 2]);
  for (const [x, up, w] of [[MD.x, o.md, MD.w], [RD.x, o.rd, RD.w]] as [number, boolean, number][]) { r.push([x - 0.1, x + 0.1, -3, -w / 2], [x - 0.1, x + 0.1, w / 2, 3]); if (!up) r.push([x - 0.05, x + 0.05, -w / 2, w / 2]); }
  if (o.cloth) for (const [x, a, b] of CLOTH) r.push([x - 0.02, x + 0.02, a, b], [x - 0.02, x + 0.02, -b, -a]); return r;
};
const hits = (b: Box, x: number, z: number, dx: number, dz: number) => { let t0 = 0, t1 = 1; for (const [p, d, a, c] of [[x, dx, b[0], b[1]], [z, dz, b[2], b[3]]]) { if (Math.abs(d) < 1e-9) { if (p <= a || p >= c) return false; continue; } let u = (a - p) / d, v = (c - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; } return true; };
export type Line = [number, number, number, number, number];
export function longest(bs: Box[], min = 12): { best: Line[]; share: number; n: number } {
  const P: [number, number][] = []; for (let x = HOLD.x0 + 0.3; x <= TAIL.x1 - 0.2; x += 0.3) for (let z = -1.8; z <= 1.81; z += 0.2) if (!bs.some((b) => b[1] - b[0] > 0.05 && x > b[0] - 0.22 && x < b[1] + 0.22 && z > b[2] - 0.22 && z < b[3] + 0.22)) P.push([x, z]);
  let n = 0, all = 0; const L: Line[] = []; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const [x, z] = P[i], dx = P[j][0] - x, dz = P[j][1] - z, d = Math.hypot(dx, dz); if (d < min) continue; all++; if (bs.some((b) => hits(b, x, z, dx, dz))) continue; n++; L.push([x, z, P[j][0], P[j][1], d]); }
  L.sort((a, b) => b[4] - a[4]); const best: Line[] = []; for (const l of L) { if (best.length >= 8) break; if (best.every((q) => Math.abs(q[0] - l[0]) + Math.abs(q[2] - l[2]) > 5 || Math.abs(q[1] - l[1]) + Math.abs(q[3] - l[3]) > 1.4)) best.push(l); } return { best, share: n / all, n };
}
if (process.argv[1]?.endsWith('m11-sight.ts')) for (const cloth of [false, true]) for (const [md, rd] of [[true, false], [false, false], [true, true]]) { const r = longest(boxes({ md, rd, cloth })); console.log(`${cloth ? 'with cloth' : 'bare'}, middle door ${md ? 'up' : 'down'}, rear door ${rd ? 'up' : 'down'}: ${r.n} pairs over 12 m see each other (${(r.share * 100).toFixed(1)} %)`); for (const l of r.best) console.log('    ' + l.map((v) => v.toFixed(1)).join(' ')); }
