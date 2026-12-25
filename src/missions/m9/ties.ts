/** What holds the things up: ties of the derrick ladder and its rest platform, hangers, brackets, stays. Picture only. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { A, B, CROWN, D, K, LEGS, ROOF, half } from './plan';
import { DER, G, GAL, GY, PAINT, WALL, Y, beam, strut } from './kit';

export function ties(b: LevelBuilder) {
  const d = b.detail, face = (y: number) => 14 + half(y), step = (CROWN - D) / 18;
  // the derrick leans in, the ladder on its south side stands upright: at every girt a pair of struts, longer the higher, braced where they get long
  for (let y = D + step * 2; y < K - 0.5; y += step) { const z = face(y); for (const s of [-0.22, 0.22]) strut(d, GY, [16.4 + s, y, 18.84], [16.4 + s, y, z - 0.03], 0.05); if (18.8 - z > 0.9) strut(d, GY, [16.18, y, 18.8], [16.62, y, z], 0.035); }
  // halfway up a platform to step aside and get one's breath back; a gate bar towards the ladder
  { const y = 28.5, x0 = 16.98, x1 = 18.0, z0 = face(y), z1 = 19.3; d.quad(G, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 1.1 }); for (const x of [x0 + 0.04, x1 - 0.04]) { beam(d, PAINT, [x, y - 0.09, z0 - 0.06], [x, y - 0.09, z1], 0.14); strut(d, PAINT, [x, y - 0.14, z1 - 0.12], [Math.min(x, 14 + half(y - 1.7) - 0.1), y - 1.7, face(y - 1.7)], 0.07); } beam(d, PAINT, [x0, y - 0.09, z1 - 0.04], [x1, y - 0.09, z1 - 0.04], 0.14); strut(d, DER, [14 + half(y) - 0.1, y - 0.03, z0], [x1, y - 0.03, z0], 0.07);
    const p: V3[] = [[x0, y, z1], [x1, y, z1], [x1, y, z0 + 0.05]]; for (const q of p) strut(d, Y, q, [q[0], y + 1.08, q[2]], 0.045); for (let i = 1; i < 3; i++) for (const k of [0.07, 0.55, 1.08]) strut(d, Y, [p[i - 1][0], y + k, p[i - 1][2]], [p[i][0], y + k, p[i][2]], k < 0.1 ? 0.09 : 0.042); strut(d, Y, [x0, y + 1.0, z1], [x0, y + 1.0, 18.75], 0.03); d.box(WALL, [0.5, 0.3, 0.012], [17.5, y + 0.8, z1 + 0.03], { tess: 9 }); }
  // cable tray along the moon pool: brackets on the wall, each with a stay under it
  for (let z = 9.2; z < 19.4; z += 1.7) { strut(d, GAL, [8.0, 14.4, z], [9.3, 14.4, z], 0.05); strut(d, GAL, [8.0, 13.7, z], [9.05, 14.38, z], 0.035); d.box(GAL, [0.02, 0.95, 0.12], [8.02, 14.05, z], { tess: 9 }); }
  // big fan: channel frame on the wall
  for (const [y, z] of [[A + 0.45, 2.75], [A + 2.05, 2.75], [A + 0.45, 4.45], [A + 2.05, 4.45]]) strut(d, GY, [38.62, y, z], [39.0, y, z], 0.09); for (const z of [2.75, 4.45]) strut(d, GY, [38.72, A, z], [38.72, A + 2.3, z], 0.09);
  // life ring boards: two hooks over the rail each
  for (const [x, z, yaw] of [[0.2, 13, 90], [0.2, 26.6, 90], [10.5, 0.2, 0], [17, 29.8, 180], [31.2, 29.8, 180], [39.8, 21.4, -90]] as const) d.at([x, B + 0.35, z], [0, yaw * Math.PI / 180, 0], () => { for (const s of [-0.34, 0.34]) for (const y of [0.2, 0.7]) d.box(GAL, [0.05, 0.05, 0.26], [s, y, -0.1], { tess: 9 }); });
  // pole of the lamp at the pipe deck
  strut(d, Y, [25.7, B, 29.8], [25.7, 18.35, 29.8], 0.07);
  // irons of the legs: a stringer on either side, held off the shell
  for (const [x, z] of LEGS) { const o = z < 15 ? 1 : -1; for (const k of [-0.18, 0.18]) { strut(d, 'ladder_metal', [x + k, 0.2, z + o * 2.7], [x + k, 9.8, z + o * 2.7], 0.05); for (const y of [1.6, 4.9, 8.2]) strut(d, 'ladder_metal', [x + k, y, z + o * 2.5], [x + k, y, z + o * 2.7], 0.04); } }
  // dish on the lattice mast: arm and stay
  strut(d, GY, [27.9, ROOF + 5.2, 14.26], [27.9, ROOF + 5.2, 14.98], 0.09); strut(d, GY, [27.9, ROOF + 5.15, 14.4], [27.9, ROOF + 4.5, 14.95], 0.05);
}
