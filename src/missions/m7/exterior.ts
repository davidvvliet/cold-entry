/**
 * The tower from outside, and what it needs to be a building: bands where the floors are, seams of the cladding, louvres where the machines breathe, the name of the station,
 * a plant house with plinth, gutter and cat ladder, the cooler of the transmitter, gullies, lightning conductor, and the lift shaft going down through the open shaft.
 */
import type { LevelBuilder } from '../../world/builder';
import { hangers, risers, upTo } from '../../world/outside/hangers';
import type { MeshBuilder, V3 } from '../../core/mesh';
import { C0, N, P, R, RO, S, T, ring } from './plan';

const ALU = 'm7_alu', DARK = 'hull_black', GALV = 'galvanised_b', LAMP = 'painted_metal_red#glow1';
const D2 = Math.PI / 180;
/** Runs `f` in the frame of segment `k` (may be a fraction): x along the wall, z outwards, origin on the skin. */
const seg = (d: MeshBuilder, k: number, y: number, f: () => void, r = RO * Math.cos(Math.PI / N)) => { const a = (k + 0.5) * Math.PI / 12; d.at([Math.cos(a) * r, y, Math.sin(a) * r], [0, Math.PI / 2 - a, 0], f); };

export function exterior(b: LevelBuilder) {
  const d = b.detail, W = 2 * RO * Math.tan(Math.PI / N);
  // ---- edges of the floors: a band all round, with a drip nose, and the seams of the cladding between them
  const band = (y0: number, y1: number, out: number, m: string) => { for (let k = 0; k < N; k++) { const [a, c, e, f] = [ring(k, RO + out), ring(k + 1, RO + out), ring(k, RO - 0.05), ring(k + 1, RO - 0.05)], o = { tess: 4 }; d.quad(m, [c[0], y0, c[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [c[0], y1, c[1]], o); d.quad(m, [e[0], y1, e[1]], [f[0], y1, f[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], o); d.quad(m, [f[0], y0, f[1]], [e[0], y0, e[1]], [a[0], y0, a[1]], [c[0], y0, c[1]], o); } };
  band(-2.0, -1.72, 0.1, 'concrete_stained'); band(T - 0.62, T - 0.2, 0.14, ALU); band(S - 0.45, S - 0.12, 0.14, ALU); band(R - 0.45, R - 0.12, 0.16, ALU); band(R + 2.86, R + 3.05, 0.1, ALU);
  for (let k = 0; k < N; k++) for (const [y0, y1] of [[-1.7, T - 0.62], [T - 0.2, S - 0.45], [S - 0.12, R - 0.45]]) { const p = ring(k, RO + 0.03), a = -k * Math.PI / 12; if (y0 > -1 && y0 < 1 && k === 2) continue; d.at([p[0], (y0 + y1) / 2, p[1]], [0, a, 0], () => d.box(ALU, [0.09, y1 - y0, 0.07], [0, 0, 0])); }
  // streaks of rust below the brackets of the ledge are in the skin; the machines breathe through louvres
  const louvre = (k: number, y: number, w: number, h: number) => seg(d, k, y, () => { d.box(DARK, [w, h, 0.02], [0, h / 2, 0.02], { tint: 0.4 }); for (const x of [-w / 2, 0, w / 2]) d.box(ALU, [0.06, h + 0.06, 0.12], [x, h / 2, 0.06]); for (const q of [0, h]) d.box(ALU, [w + 0.06, 0.06, 0.14], [0, q, 0.07]); const n = Math.round(h / 0.14); for (let i = 0; i < n; i++) d.box(GALV, [w - 0.06, 0.012, 0.13], [0, (i + 0.5) * h / n, 0.06], { rot: [0.7, 0, 0] }); });
  for (const k of [9, 10, 14]) louvre(k, 1.1, 2.6, 1.5); for (const k of [15.02, 21, 22]) louvre(Math.round(k), 1.4, 2.4, 1.1);
  // ---- the name, in neon tubes on a frame of rails, north side; the last letter has been dark for years
  const GLYPH: Record<string, [number, number][][]> = { M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]], O: [[[0.2, 0], [0, 0.2], [0, 0.8], [0.2, 1], [0.8, 1], [1, 0.8], [1, 0.2], [0.8, 0], [0.2, 0]]], R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.5], [0, 0.5]], [[0.5, 0.5], [1, 0]]], A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.38], [0.8, 0.38]]], V: [[[0, 1], [0.5, 0], [1, 1]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]] };
  const word = 'TV MORAVA', step = 1.62, r = RO + 0.32, mid = 18.4; for (const y of [0.9, 2.5]) for (let i = 0; i < 9; i++) { const a = ring(mid - 2.05 + i * 0.5, r - 0.1), c = ring(mid - 2.05 + (i + 1) * 0.5, r - 0.1); d.tube(GALV, [[a[0], y, a[1]], [c[0], y, c[1]]], 0.03, { seg: 5 }); const e = ring(mid - 2.05 + i * 0.5, RO); d.tube(GALV, [[a[0], y, a[1]], [e[0], y, e[1]]], 0.022, { seg: 4 }); }
  for (const [i, ch] of [...word].entries()) for (const line of GLYPH[ch] ?? []) { const at = (u: number, v: number): V3 => { const a = (i - (word.length - 1) / 2) * step + (u - 0.5) * 1.05, w = mid - a / r * 12 / Math.PI, p = ring(w, r); return [p[0], 0.85 + v * 1.7, p[1]]; }, pts = line.map(([u, v]) => at(u, v)); d.tube(ch === 'T' && i === 0 || i === 1 ? 'plastic_white#glow1' : LAMP, pts, 0.035, { seg: 6, tint: i === 8 ? 0.25 : 1.6 }); d.tube(DARK, line.map(([u, v]) => { const q = at(u, v), l = Math.hypot(q[0], q[2]), s = (l - 0.07) / l; return [q[0] * s, q[1], q[2] * s] as V3; }), 0.06, { seg: 5 }); }
  // ---- the column below: windows of its stair, lamps that warn aircraft
  for (let i = 0; i < 6; i++) for (const k of [3, 9, 15, 21]) { const y = -13 - i * 6 - (k % 6), a = k * Math.PI / 12; d.at([Math.cos(a) * 5.25, y, Math.sin(a) * 5.25], [0, Math.PI / 2 - a, 0], () => { d.box('concrete_stained', [0.7, 1.7, 0.16], [0, 0, 0.05], { tint: 0.8 }); d.box(DARK, [0.42, 1.4, 0.02], [0, 0, 0.135], { tint: 0.6 }); }); }
  for (const k of [0, 6, 12, 18]) for (const y of [-11, -30]) { const a = ring(k, 5.55); d.box(ALU, [0.2, 0.08, 0.2], [a[0], y - 0.1, a[1]]); d.cyl(LAMP, 0.09, 0.09, 0.2, [a[0], y - 0.06, a[1]], { seg: 8, tint: 2 }); }

  // ---- plant house on the platform: plinth, corners, gutter, downpipes, louvres, a ladder to the mast
  const H = P + 2.9, c = C0, side = (yaw: number, f: () => void) => d.at([0, P, 0], [0, yaw * D2, 0], () => d.at([0, 0, c], [0, 0, 0], f));
  for (const yaw of [0, 90, 180, 270]) side(yaw, () => {
    const door = yaw === 0; for (const [x, w] of door ? [[-1.42, 5.8], [3.52, 1.6]] : [[0, 2 * c + 0.16]]) d.box('concrete_stained', [w, 0.26, 0.08], [x, 0.13, 0.04]); d.box(ALU, [0.16, 2.9, 0.05], [c - 0.05, 1.45, 0.02]); d.box(ALU, [0.05, 2.9, 0.16], [c + 0.02, 1.45, -0.05]);
    d.box(ALU, [2 * c + 0.4, 0.22, 0.04], [0, 2.86, 0.2]); d.box('tread_plate', [2 * c + 0.4, 0.03, 0.24], [0, 2.93, 0.1]); d.box(GALV, [2 * c + 0.4, 0.02, 0.24], [0, 2.74, 0.1]); for (let x = -3.6; x <= 3.7; x += 1.8) d.box(ALU, [0.05, 2.45, 0.025], [x, 1.5, 0.012]);
  });
  const lou = (yaw: number, x: number, y: number, w: number, h: number) => side(yaw, () => d.at([x, y, 0], [0, 0, 0], () => { d.box(DARK, [w, h, 0.02], [0, h / 2, 0.02], { tint: 0.4 }); for (const q of [-w / 2, w / 2]) d.box(ALU, [0.05, h + 0.05, 0.09], [q, h / 2, 0.045]); for (const q of [0, h]) d.box(ALU, [w + 0.05, 0.05, 0.1], [0, q, 0.05]); const n = Math.round(h / 0.11); for (let i = 0; i < n; i++) d.box(GALV, [w - 0.05, 0.01, 0.1], [0, (i + 0.5) * h / n, 0.05], { rot: [0.7, 0, 0] }); }));
  lou(180, -2.4, 0.7, 1.6, 1.3); lou(180, -0.4, 0.7, 1.6, 1.3); lou(90, 1.6, 1.5, 1.2, 0.8); lou(270, -1.9, 1.5, 1.2, 0.8);
  for (const [yaw, x] of [[90, -3.9], [270, 3.9]]) side(yaw, () => { d.tube(GALV, [[x, 2.75, 0.12], [x, 2.55, 0.09], [x, 0.2, 0.09], [x, 0.06, 0.28]], 0.05, { seg: 7 }); for (const y of [0.6, 1.9]) d.box(ALU, [0.16, 0.04, 0.1], [x, y, 0.06]); d.box('grating_floor', [0.42, 0.02, 0.42], [x, 0.012, 0.42]); });
  side(0, () => { d.box(ALU, [1.5, 0.05, 0.7], [2.2, 2.42, 0.35]); for (const x of [1.55, 2.85]) d.tube(ALU, [[x, 2.44, 0.66], [x, 2.7, 0.03]], 0.014, { seg: 5 }); d.box('concrete_stained', [1.3, 0.05, 0.6], [2.2, 0.025, 0.3]); d.box('m7_hammer', [0.45, 0.6, 0.16], [0.75, 1.35, 0.08]); d.tube('pipe', [[0.75, 1.65, 0.05], [0.75, 2.5, 0.05], [0.4, 2.55, 0.05]], 0.016, { seg: 6 }); });
  side(90, () => { for (const x of [-0.24, 0.24]) d.box('ladder_metal', [0.05, 3.9, 0.03], [x - 1.2, 1.95 + 0.2, 0.22]); for (let y = 0.4; y < 4; y += 0.3) d.tube('ladder_metal', [[-1.44, y, 0.22], [-0.96, y, 0.22]], 0.012, { seg: 5 }); for (const y of [0.8, 2.4]) for (const x of [-1.44, -0.96]) d.box('ladder_metal', [0.04, 0.03, 0.22], [x, y, 0.11]); });
  // foot of the mast, its feeders over the edge and down to the riser, a rail for whoever goes up
  for (const x of [-0.65, 0.65]) for (const z of [-0.65, 0.65]) { d.box('concrete_stained', [0.5, 0.3, 0.5], [x, H + 0.15, z]); d.box(GALV, [0.3, 0.03, 0.3], [x, H + 0.31, z]); }
  for (let i = 0; i < 5; i++) { const x = -2.9 + i * 0.13; d.tube('plastic_black', [[0.1 + i * 0.06, H + 4, -0.5], [0.05 + i * 0.05, H + 0.5, -0.6], [-0.6 + i * 0.05, H + 0.14, -1.2 - i * 0.1], [x, H + 0.14, -2.6], [x, H + 0.14, -c - 0.2], [x, H - 0.1, -c - 0.32], [x, P + 0.3, -c - 0.14], [x, P + 0.02, -c - 0.12]], 0.035, { seg: 6 }); } for (const y of [0.6, 1.5, 2.3]) d.box(GALV, [0.8, 0.04, 0.1], [-2.64, P + y, -c - 0.12]);
  for (const s of [-1, 1]) { d.tube('ladder_metal', [[s * 0.17, H + 0.3, 0.68], [s * 0.17, H + 14, 0.24]], 0.016, { seg: 5 }); } for (let y = 0.5; y < 13.6; y += 0.42) d.tube('ladder_metal', [[-0.17, H + y, 0.674 - y * 0.0317], [0.17, H + y, 0.674 - y * 0.0317]], 0.01, { seg: 4 });

  // ---- cooler of the water-cooled transmitter: two fans on a frame, pipes with jackets into the plant house
  d.at([0.2, P, -7.7], [0, 0, 0], () => {
    for (const x of [-1.35, 0, 1.35]) for (const z of [-0.5, 0.5]) { d.box(GALV, [0.08, 0.4, 0.08], [x, 0.2, z]); d.box(GALV, [0.2, 0.015, 0.2], [x, 0.008, z]); } d.box('m7_hammer', [2.9, 0.75, 1.16], [0, 0.4 + 0.375, 0]); for (const z of [-0.59, 0.59]) { d.box(DARK, [2.7, 0.55, 0.01], [0, 0.78, z], { tint: 0.5 }); for (let i = 0; i < 34; i++) d.box(ALU, [0.012, 0.55, 0.03], [-1.32 + i * 0.08, 0.78, z * 1.02]); }
    for (const x of [-0.7, 0.7]) { d.cyl('m7_hammer', 0.52, 0.5, 0.16, [x, 1.15, 0], { seg: 18, caps: false }); d.cyl(DARK, 0.48, 0.48, 0.02, [x, 1.17, 0], { seg: 18, tint: 0.4 }); for (let i = 0; i < 4; i++) d.box(GALV, [0.44, 0.012, 0.13], [x + Math.cos(i * 1.571 + x) * 0.24, 1.235, Math.sin(i * 1.571 + x) * 0.24], { rot: [0.35, -(i * 1.571 + x), 0] }); for (const q of [0.16, 0.3, 0.44, 0.5]) { const ps: V3[] = []; for (let i = 0; i <= 14; i++) ps.push([x + Math.cos(i * 0.4488) * q, 1.32, Math.sin(i * 0.4488) * q]); d.tube(ALU, ps, 0.007, { seg: 4 }); } for (const a of [0, 1.571]) d.box(ALU, [1.04, 0.012, 0.02], [x, 1.315, 0], { rot: [0, a, 0] }); for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) d.box(ALU, [0.02, 0.11, 0.02], [x + u * 0.505, 1.268, w * 0.505]); }
    for (const [i, x] of [-1.0, -0.7].entries()) { d.tube('galvanised#spec0.35', [[x, 0.62 + i * 0.2, 0.55], [x, 0.62 + i * 0.2, 1.0], [x, 0.35, 1.2], [x, 0.35, 3.44]], 0.085, { seg: 9 }); for (const z of [1.6, 2.7]) d.box(GALV, [0.24, 0.3, 0.05], [x, 0.15, z]); d.cyl('painted_metal_blue', 0.09, 0.09, 0.02, [x, 0.53 + i * 0.2, 0.86], { seg: 10 }); }
  }); b.clipBox([2.9, 1.35, 1.16], [0.2, P + 0.675, -7.7], 0, { surface: 'metal' }); b.clipBox([0.55, 0.45, 2.7], [-0.65, P + 0.22, -5.6], 0, { surface: 'metal' });

  // air for the floors below: mushroom cowls on upstands
  for (const [x, z] of [[7.1, 0.9], [7.1, -0.5], [-7.6, -1.6]]) { d.cyl('concrete_stained', 0.36, 0.34, 0.24, [x, P, z], { seg: 12 }); d.cyl(GALV, 0.24, 0.24, 0.64, [x, P + 0.41, z], { seg: 14, caps: false }); d.cyl(DARK, 0.235, 0.235, 0.01, [x, P + 0.725, z], { seg: 14, tint: 0.3 }); d.cyl(DARK, 0.2, 0.2, 0.16, [x, P + 0.8, z], { seg: 12, tint: 0.4 }); d.cyl(GALV, 0.44, 0.2, 0.18, [x, P + 0.92, z], { seg: 16 }); d.cyl(GALV, 0.44, 0.44, 0.05, [x, P + 0.87, z], { seg: 16 }); b.clipBox([0.62, 1.1, 0.62], [x, P + 0.55, z], 0, { surface: 'metal' }); }
  // ---- deck: gullies, the strip of the lightning conductor along the rail and down
  for (const k of [1.5, 7.5, 13.5, 19.5]) { const [x, z] = ring(k, 12.7); d.box('concrete_stained', [0.6, 0.012, 0.6], [x, P + 0.006, z], { tint: 0.6 }); d.box('grating_floor', [0.36, 0.02, 0.36], [x, P + 0.012, z]); }
  { const ps: V3[] = []; for (let k = 13; k <= 35.5; k += 0.5) { const [x, z] = ring(k, 13.5); ps.push([x, P + 0.03, z]); } d.tube('copper_bullet', ps, 0.012, { seg: 4 }); d.tube('copper_bullet', [[0.6, H + 0.3, 0.6], [2.2, H + 0.05, 2.2], [c + 0.25, H, 2.4], [c + 0.1, H - 0.4, 2.4], [c + 0.1, P + 0.05, 2.4], [13.0, P + 0.03, 3.3], [13.1, P + 0.03, 3.4]], 0.012, { seg: 4 }); }

  // ---- lift shaft through the open shaft below: guides, screen, ropes, the counterweight
  const x0 = 0.8, x1 = 3.2, z0 = -3.55, z1 = -2.12, top = -2, low = -45; for (const x of [x0, x1]) for (const z of [z0, z1]) d.box(GALV, [0.09, top - low, 0.09], [x, (top + low) / 2, z]);
  for (let y = -3.2; y > low; y -= 2.4) { for (const z of [z0, z1]) d.box(GALV, [x1 - x0, 0.07, 0.07], [(x0 + x1) / 2, y, z]); for (const x of [x0, x1]) d.box(GALV, [0.07, 0.07, z1 - z0], [x, y, (z0 + z1) / 2]); }
  for (let y = top; y > -26; y -= 2.4) { const o = { tint: 0.9 }; d.quad('chain_link#two', [x0, y - 2.4, z1], [x1, y - 2.4, z1], [x1, y, z1], [x0, y, z1], o); for (const x of [x0, x1]) d.quad('chain_link#two', [x, y - 2.4, z0], [x, y - 2.4, z1], [x, y, z1], [x, y, z0], o); }
  for (const x of [x0 + 0.16, x1 - 0.16]) d.box('galvanised#spec0.35', [0.03, top - low, 0.07], [x, (top + low) / 2, -2.8]); for (const x of [1.92, 2.0, 2.08]) d.tube('galvanised#spec0.35', [[x, top, -2.75], [x, low, -2.75]], 0.011, { seg: 4 }); for (const x of [1.5, 2.5]) d.box('galvanised#spec0.35', [0.025, top - low, 0.05], [x, (top + low) / 2, -3.42]); d.box('hull_black', [0.9, 2.6, 0.16], [2.0, -10.6, -3.4]); d.tube('plastic_black', [[2.9, top, -3.3], [2.88, -14, -3.3], [2.7, -14.6, -3.25], [2.5, -14, -3.2], [2.5, low, -3.2]], 0.018, { seg: 5 });
  b.clipBox([x1 - x0, 10, z1 - z0], [(x0 + x1) / 2, -7, (z0 + z1) / 2], 0, { surface: 'metal', sight: false }); void S;
  // rods of the trays and pipes in the transmitter's floor, up to the slab
  hangers(b, 3.9, [[-5.8, 3.4, -8.2, 90, 3], [-5.8, 3.4, -10.2, 90, 3], [-9.4, 3.3, 2, 0, 3], [-11.4, 3.3, 2, 0, 3], ...[-6, -4, -2, 0, 2, 4, 6].map((x) => [x, 3.35, -6.74, 0] as const)]);
  // their ends, the boiler's flue and blow-off, the engine's exhaust and the riser by the valve go on through the slab
  risers(b, 3.9, -10.4, 3.3, 2, 0, 4); risers(b, 3.9, -5.8, 3.4, -9.2, 90, 5); upTo(b, 3.9, 'hull_black', 0.165, -10.675, 2.6, 4.376); upTo(b, 3.9, 'pipe_b', 0.045, -10.886, 2.6, 3.503); upTo(b, 3.9, 'rust_metal', 0.04, -10.826, 1.62, 1.64); upTo(b, 3.9, 'pipe', 0.05, -8.7, 2.2, 5.78);
}
