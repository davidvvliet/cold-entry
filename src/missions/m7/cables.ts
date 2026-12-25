/**
 * What runs under the floors of a television station: bundles from every machine to the riser, feeders as thick as an arm up the shaft, posts under the raised floor.
 * Nothing here stops anybody: the lanes one crawls in stay free, the rest lies along the walls.
 */
import type { LevelBuilder } from '../../world/builder';
import type { MeshBuilder, V3 } from '../../core/mesh';
import { D_LAND, K, R } from './plan';

const SKIN = ['plastic_black', 'plastic_black', 'painted_metal_red', 'plastic_black', 'painted_metal_green', 'plastic_white', 'plastic_black', 'painted_metal_yellow', 'painted_metal_blue', 'plastic_black'];
/** The ways through the crawl, for keeping them free: [x, z]. */
const LANES: [number, number][][] = [[[2.5, 2.9], [6.9, 2.6], [6.9, -5], [-2.9, -5.2], [-2.9, -2.4]], [[6.9, 2.6], [8.3, -3.3], [11, 0], [11.7, 3.1]], [[7.4, 7.6], [7.4, 3], [11.2, 1.6], [11.7, 3.1]], [[11.2, 1.6], [6.9, -5]]];
const off = (x: number, z: number) => Math.min(...LANES.flatMap((l) => l.slice(1).map((q, i) => { const p = l[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); })));

export function cables(b: LevelBuilder) {
  let n = 0; const d = b.detail, rnd = () => { n = (Math.imul(n + 7, 1103515245) + 12345) & 0x7fffffff; return (n >>> 8) % 1000 / 1000; };
  /** A loose bundle along a way: `k` cables beside and on each other, none quite straight. */
  const run = (m: MeshBuilder, way: V3[], k: number, r: number, wide: V3 = [0, 0, 1]) => { for (let i = 0; i < k; i++) { const row = Math.ceil(k * 0.6), a = i < row ? i - (row - 1) / 2 : i - row - (k - row - 1) / 2, h = i < row ? 0 : r * 1.7, c = SKIN[(rnd() * SKIN.length) | 0], path: V3[] = []; for (const [j, p] of way.entries()) { const end = j === 0 || j === way.length - 1, w = (a * 2.15 + (end ? 0 : (rnd() - 0.5) * 1.6)) * r; path.push([p[0] + wide[0] * w, p[1] + h + (wide[1] ? wide[1] * w : 0), p[2] + wide[2] * w]); } m.tube(c, path, r * (0.7 + rnd() * 0.5), { seg: 5 }); } };
  const along = (p: V3, q: V3, step = 0.8): V3[] => { const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), k = Math.max(1, Math.round(L / step)); return Array.from({ length: k + 1 }, (_, i) => [p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k, p[2] + (q[2] - p[2]) * i / k]); };
  const F = K + 0.025, C = -0.47;

  // ---- under the apparatus room: from the machines down, along the walls, north to the riser
  for (const z of [-4.9, -3.35, -1.8]) { run(d, [[9.75, C, z], [9.78, K + 0.5, z + 0.05], [9.95, K + 0.12, z + 0.1], [10.7, F, z + 0.16], [11.9, F, z + 0.05], [12.3, F, z - 0.35]], 6, 0.016, [0, 0, 1]); d.box('painted_metal_grey', [0.36, 0.05, 0.3], [9.75, C - 0.01, z]); }
  run(d, along([12.36, F, 1.9], [12.36, F, -5.1]), 14, 0.02, [-1, 0, 0]); run(d, along([12.4, F, -5.24], [6.7, F, -5.24]), 14, 0.02); for (const z of [-0.2, 0.55, 1.3]) run(d, [[12.45, C, z], [12.42, K + 0.4, z], [12.38, F + 0.04, z - 0.2]], 5, 0.018, [0, 0, 1]);
  run(d, [[6.68, C, -0.35], [6.68, K + 0.35, -0.38], [6.72, F, -0.7], [6.7, F, -2.6], [6.68, F, -4.6]], 9, 0.013, [0, 0, 1]); run(d, along([10.1, C, -5.34], [10.1, F + 0.05, -5.3], 0.5), 8, 0.014, [1, 0, 0]);
  // the lane to the riser: trays on brackets left, a water pipe of the transmitter right
  for (const [y, k] of [[F, 12], [K + 0.42, 9]] as const) { run(d, y === F ? along([6.7, y, -5.72], [-3.5, y, -5.72]) : [...along([6.7, y, -5.72], [-0.5, y, -5.72]), [-0.75, C - 0.03, -5.72], [-2.05, C - 0.03, -5.72], [-2.3, y, -5.72], [-3.5, y, -5.72]], k, 0.02); if (y !== F) for (let x = 6.2; x > -3.6; x -= 1.15) { if (x < -0.6 && x > -2.2) continue; d.box('galvanised', [0.03, 0.03, 0.3], [x, y - 0.045, -5.75]); d.box('galvanised', [0.03, 0.2, 0.03], [x, y - 0.13, -5.88]); } }
  d.tube('copper_bullet', along([6.5, C - 0.08, -4.8], [-3.5, C - 0.08, -4.8], 2), 0.035, { seg: 8 }); d.tube('pipe', along([6.5, K + 0.12, -4.79], [-2.0, K + 0.12, -4.79], 2), 0.06, { seg: 9 }); for (let x = -2.9; x <= 6.3; x += 1.84) { d.box('galvanised_b', [0.03, 0.055, 0.09], [x, C - 0.022, -4.8]); if (x > -1.9) d.box('galvanised_b', [0.05, 0.08, 0.17], [x, K + 0.04, -4.79]); }
  // the lane from the hatch, and the old one to the archive
  run(d, along([2.2, F, 3.5], [6.7, F, 3.5]), 8, 0.018); run(d, along([2.2, K + 0.55, 2.16], [6.5, K + 0.55, 2.16]), 6, 0.018); for (let x = 2.6; x < 6.6; x += 1) d.box('galvanised', [0.03, 0.03, 0.2], [x, K + 0.51, 2.2]);
  run(d, along([7.82, F, 3.7], [7.82, F, 8.0]), 6, 0.016, [1, 0, 0]);
  run(d, [[-1.75, F, -5.95], [-1.75, F, -7.3], [-1.76, C - 0.2, -7.85], [-1.76, 0, -7.86]], 5, 0.022, [1, 0, 0]); // up to the transmitters
  // posts of the raised floor
  for (let x = 7.5; x < 12.6; x += 0.9) for (let z = -4.65; z < 3.6; z += 0.9) { if (off(x, z) < 0.5) continue; d.box('galvanised', [0.13, 0.012, 0.13], [x, K + 0.006, z]); d.tube('galvanised', [[x, K, z], [x, C + 0.02, z]], 0.017, { seg: 6 }); d.tube('galvanised#spec0.35', [[x, C - 0.13, z], [x, C - 0.1, z]], 0.028, { seg: 6 }); d.box('galvanised', [0.11, 0.012, 0.11], [x, C + 0.012, z]); }
  // ---- riser: a ladder of cables up the east side, tied every so often
  run(d, along([-2.25, K, -3.0], [-2.25, R + 0.9, -3.0], 1.1), 11, 0.024, [0, 0, 1]); for (let y = K + 0.6; y < R + 0.8; y += 1.4) d.box('galvanised', [0.03, 0.035, 0.66], [-2.215, y, -3.0]); run(d, [[-3.4, F, -5.7], [-3.52, F, -5.2], [-3.52, F, -3.9], [-3.3, F, -3.0], [-2.5, F, -2.95], [-2.27, F + 0.2, -3.0]], 9, 0.02, [1, 0, 0]);
  // ---- shaft: the feeders of the aerials, clamped to the north wall, and what the fitters left on the landing
  for (const [i, r] of [0.062, 0.062, 0.045, 0.045, 0.03].entries()) d.tube(i === 4 ? 'copper_bullet' : 'plastic_black', along([-2.9 + i * 0.2, -45, -3.5], [-2.9 + i * 0.2, -2, -3.5], 6), r, { seg: 8 });
  run(d, along([-1.55, -45, -3.52], [-1.55, -2, -3.52], 4), 8, 0.022, [1, 0, 0]); for (let y = -2.8; y > -40; y -= 1.8) { d.box('galvanised', [1.7, 0.05, 0.03], [-2.2, y, -3.44]); d.box('galvanised', [0.05, 0.05, 0.16], [-3.05, y, -3.52]); d.box('galvanised', [0.05, 0.05, 0.16], [-1.35, y, -3.52]); }
  const p = (q: string, x: number, y: number, z: number, yaw = 0, o: Record<string, unknown> = {}) => b.prop(q, x, y, z, yaw, o);
  p('toolbox', -3.25, -7.6, 3.32, 12); p('cable_reel', -0.4, -7.6, 3.2, 90); p('mug', -3.3, -7.6, 2.85, 40, { nocol: true }); p('newspaper', -2.75, -7.6, 3.35, 70, { nocol: true }); p('cardboard_box', 0.95, D_LAND, 3.3, 8); p('stool', 1.45, -7.6, 5.7, 20); p('bottle', 1.68, -7.6, 5.45, 0, { nocol: true }); p('ashtray', 1.2, -7.6, 5.35, 0, { nocol: true });
  // ---- things that fell under the floor in twenty years
  p('newspaper', 9.0, K, -4.4, 25, { nocol: true }); p('bottle', 9.35, K, -4.75, 0, { nocol: true }); p('cardboard_box', 11.75, K, -3.9, 15); p('toolbox', 11.9, K, -1.3, 80); p('cable_reel', 8.5, K, 1.45, 60); p('mug', 12.1, K, -1.75, 0, { nocol: true });
  // the breaker of the monitor wall, and the lead up to it; the labels of all six cameras say what hangs on it, and a small lamp lets the man at the grille read them
  for (let i = 0; i < 6; i++) p('m7_sign', 12.592, K + 0.72 - Math.floor(i / 2) * 0.095, 2.97 + (i % 2) * 0.17, -90, { k: 'KAM' + (i + 1), w: 0.15 });
  p('breaker_panel', 12.585, K + 0.12, 2.55, -90, { nocol: true }); d.tube('pipe', [[12.54, K + 1.0, 2.55], [12.54, C + 0.02, 2.55]], 0.02, { seg: 7 }); run(d, [[12.5, K + 0.14, 2.4], [12.45, F, 2.2], [12.36, F, 1.7]], 3, 0.014, [0, 0, 1]);
}
