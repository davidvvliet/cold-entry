/** The underside of the hull and the floor of the weather deck: girder grid, trays, hanging pipes with valves; walkways, drains, puddles. Picture only. */
import type { LevelBuilder } from '../../world/builder';
import type { V2, V3 } from '../../core/mesh';
import { puddle } from '../../world/outside/wet';
import { A, B, S } from './plan';
import { CHQ, DECK, GAL, GY, PAINT, PIPE, RED, Y, beam, line } from './kit';
/** Standing water on the weather deck: middle, width and length. */
const POOLS = [[12.4, 25.9, 2.2, 0.8], [30.6, 25.8, 2.6, 1.3], [36.2, 27.2, 1.7, 1.1], [25.3, 6.4, 1.1, 1.9], [3.1, 10.4, 1.2, 1.7], [11.2, 2.4, 2.3, 1.0], [24.9, 17.4, 0.9, 1.5]] as const;

/** Sheet metal trunk: flanged joints every metre with bolts, stiffening bars across the sheets, the seam at the corner. `sides`: which of w e n s are seen; `gap`: heights of the grille in the middle of the west or north side. */
function trunk(b: LevelBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sides: string, open: string, gap: [number, number]) {
  const d = b.detail, n = Math.max(1, Math.round((y1 - y0) / 1.05)), h = (y1 - y0) / n;
  for (const k of sides) {
    const ax = k === 'w' || k === 'e' ? 'z' : 'x', at = k === 'w' ? x0 : k === 'e' ? x1 : k === 'n' ? z0 : z1, o = k === 'w' || k === 'n' ? -1 : 1, a = ax === 'z' ? z0 : x0, e = ax === 'z' ? z1 : x1, m = (a + e) / 2;
    const box = (mt: string, u: number, y: number, w: number, hh: number, t: number, q = t / 2) => { if (k === open && y > gap[0] - 0.05 && y < gap[1] && Math.abs(u - m) < 0.55 + w / 2) return; d.box(mt, ax === 'z' ? [t, hh, w] : [w, hh, t], ax === 'z' ? [at + o * q, y, u] : [u, y, at + o * q], { tess: 2 }); };
    for (let i = 0; i <= n; i++) { const y = Math.min(y1 - 0.03, Math.max(y0 + 0.03, y0 + i * h)); box(GY, m, y, e - a + 0.1, 0.05, 0.055); for (let u = a + 0.12; u < e; u += 0.28) box(GAL, u, y, 0.028, 0.028, 0.02, 0.06); if (i < n) { box(GAL, m, y0 + (i + 0.5) * h, e - a - 0.16, 0.035, 0.03); for (const u of [a + 0.03, e - 0.03]) box(GAL, u, y0 + (i + 0.5) * h, 0.06, h - 0.06, 0.012); } }
  }
}

export function under(b: LevelBuilder) {
  trunk(b, 36.6, S, 7.1, 38.8, 10.4, 9.1, 'wens', 'w', [S, S + 1.15]); trunk(b, 36.5, A, 7.1, 39, 14.8, 9.2, 'wn', 'w', [A, A + 1.1]);
  const d = b.detail, hole = (x: number, z: number) => x > 7.6 && x < 20.4 && z > 9.6 && z < 18.4;
  // deep plate girders both ways, webs darker than their flanges, so that the grid reads from the water
  const web = (p: V3, q: V3, h: number) => { const x = p[0] !== q[0], l = x ? q[0] - p[0] : q[2] - p[2], c: V3 = [(p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2]; d.box(PAINT, x ? [l, h, 0.04] : [0.04, h, l], [c[0], 10.4 - h / 2, c[2]], { tess: 2.4, tint: 0.5 }); d.box(PAINT, x ? [l, 0.04, 0.34] : [0.34, 0.04, l], [c[0], 10.4 - h, c[2]], { tess: 2.4 }); };
  for (const z of [1.2, 7.0, 9.4, 18.6, 22.6, 28.8]) web([0.3, 0, z], [39.7, 0, z], 0.62); for (const z of [12, 15.4]) { web([0.3, 0, z], [7.4, 0, z], 0.62); web([20.6, 0, z], [39.7, 0, z], 0.62); }
  for (const x of [2, 7.3, 20.7, 24.6, 28.4, 32.2, 38]) web([x, 0, 0.3], [x, 0, 29.7], 0.62);
  // small stiffeners between them
  for (let z = 0.6; z < 29.6; z += 0.85) for (const [a, c] of hole(14, z) ? [[2, 7.3], [20.7, 24.6], [24.6, 28.4], [28.4, 32.2], [32.2, 38]] : [[2, 7.3], [7.3, 20.7], [20.7, 24.6], [24.6, 28.4], [28.4, 32.2], [32.2, 38]]) d.box(PAINT, [c - a, 0.16, 0.03], [(a + c) / 2, 10.32, z], { tess: 9, tint: 0.62 });
  b.clear(PAINT, [37.31, S, 7.61], [38.49, 12.3, 8.59]); // the trunk's shaft: the girder at x 38 and the stiffeners end at the cross girders on both sides of it
  // cable trays with their hangers
  for (const [z, x0, x1] of [[5.2, 6.6, 33], [24.2, 6.6, 33.4]] as const) { d.box(GAL, [x1 - x0, 0.02, 0.5], [(x0 + x1) / 2, 9.5, z], { tess: 3 }); for (const s of [-1, 1]) { d.box(GAL, [x1 - x0, 0.09, 0.02], [(x0 + x1) / 2, 9.54, z + s * 0.25], { tess: 3 }); } for (const [k, o] of [-0.14, -0.05, 0.06, 0.15].entries()) line(d, k === 2 ? RED : 'hull_black', [[x0, 9.53, z + o], [x1, 9.53, z + o]], 0.024 + k * 0.004, false); for (let x = x0 + 0.6; x < x1; x += 2.6) for (const s of [-1, 1]) d.box(GAL, [0.03, 0.88, 0.03], [x, 9.94, z + s * 0.24], { tess: 9 }); }
  // pipes that hang below, drains that drop, valves with hand wheels
  const valve = (x: number, y: number, z: number, r: number) => { d.box(GY, [r * 3.4, r * 2.6, r * 2.6], [x, y, z], { bevel: 0.03, tess: 9 }); d.cyl(GAL, 0.018, 0.018, 0.4, [x, y - r - 0.2, z], { seg: 5 }); const w: V3[] = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; w.push([x + Math.cos(a) * 0.17, y - r - 0.38, z + Math.sin(a) * 0.17]); } d.tube(RED, w, 0.014, { seg: 4 }); for (const s of [0, Math.PI / 2]) d.box(RED, [0.32, 0.02, 0.02], [x, y - r - 0.38, z], { rot: [0, s, 0], tess: 9 }); };
  for (const [z, y, r, m, vx] of [[20.4, 9.45, 0.16, PIPE, [11, 27]], [20.9, 9.5, 0.09, 'painted_metal_green', [17.5]], [6.4, 9.4, 0.13, PIPE, [16, 29.4]]] as const) { line(d, m, [[1.8, y, z], [37.6, y, z]], r); for (let x = 3; x < 37; x += 3.8) d.box(GAL, [0.05, 10.4 - y, 0.05], [x, (10.4 + y) / 2, z], { tess: 9 }); for (const x of vx) valve(x, y, z, r); }
  for (const [x, z, y] of [[25.4, 20.4, 7.6], [30.6, 20.4, 8.2], [23.4, 13, 7.9], [34.6, 17.4, 7.2]] as const) line(d, PIPE, [[x, 10.4, z], [x, y, z], [x + 0.22, y - 0.16, z]], 0.075);
  void [beam, S];

  // ---- weather deck: chequer plates let into the painted deck, walkways between yellow lines, drains, standing water
  const f = B + 0.012; const walk = (x0: number, z0: number, x1: number, z1: number) => { d.quad(CHQ, [x0, f, z1], [x1, f, z1], [x1, f, z0], [x0, f, z0], { tess: 1.6 }); const x = x1 - x0 > z1 - z0; for (const s of [0, 1]) { const q = x ? [x0, s ? z1 - 0.08 : z0, x1, s ? z1 : z0 + 0.08] : [s ? x1 - 0.08 : x0, z0, s ? x1 : x0 + 0.08, z1]; d.quad(Y, [q[0], f + 0.004, q[3]], [q[2], f + 0.004, q[3]], [q[2], f + 0.004, q[1]], [q[0], f + 0.004, q[1]], { tess: 2.4 }); } };
  walk(4.4, 21.5, 26.6, 22.5); walk(26.6, 23.0, 39.6, 24.1); walk(4.4, 7.4, 5.5, 21.5); walk(22.9, 2.4, 24.1, 20.2); walk(5.5, 4.2, 22.9, 5.3);
  b.hull(() => { for (const [x, z, w, l] of POOLS) { const p: V3[] = []; for (let k = 0; k < 11; k++) { const i = x === 3.1 ? (k + 1) % 11 : k /* the first three points give the normal: here they would turn it down */, a = -i / 11 * Math.PI * 2, r = 0.8 + 0.2 * Math.sin(i * 2.7 + x); p.push([x + Math.cos(a) * w * r / 2, f + 0.006, z + Math.sin(a) * l * r / 2]); } d.poly(DECK + '#spec1', p, { tint: 0.34 }); } }); // black stars in the picture: they stay for the baked light only, until the next bake of the rig
  for (const [i, [x, z, w, l]] of POOLS.entries()) { const X = w > l, L = Math.max(w, l) * 0.58, e = Math.min(w, l) * (i % 2 ? 0.14 : -0.14), at = (u: number, v: number): V2 => X ? [x + u, z + v] : [x + v, z + u]; puddle(b, [at(-L, e), at(-L * 0.2, -e), at(L, e * 0.6)], B + 0.004, Math.min(w, l) * 1.25, DECK, { seed: i * 3.7, rim: b.outer.fine ? 0.12 : 0.08, damp: 0.74 }); }
}
