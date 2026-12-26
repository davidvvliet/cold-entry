/**
 * What makes rooms of plain walls: the ground tier of the auditorium, the balustrade of the great stair, working lights behind the scenes, the gate of the dock, a screen to change behind.
 * Every piece touches the wall or the floor it belongs to; what a man can walk into has a clip box.
 */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { props } from '../../props/index';
import { B, C, F, HZ, S, U, edge } from './plan';
import { X, sheet } from './kit';

const STUCCO = X.stucco, GOLD = X.gold, WOOD = 'desk_wood_b';
export function trim(b: LevelBuilder) { tier(b); stair(b); rigs(b); gate(b); screen(b); }

/** The wall under the first tier: plinth, panelled dado, pilasters between the bays, arched silk panels, doors to the house, a moulding under the boxes. */
function tier(b: LevelBuilder) {
  const d = b.detail, H = B - 0.28 - C, DO = [2, 6, 13, 17], SC = [1, 4, 8, 11, 15, 18];
  for (let i = 0; i < 20; i++) {
    let f0 = edge(i).f, f1 = edge(i + 1).f; if (i === 9) f1 = [-0.95, f1[1] - 0.12]; if (i === 10) f0 = [0.95, f0[1] - 0.12];
    const L = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]), mx = (f0[0] + f1[0]) / 2, mz = (f0[1] + f1[1]) / 2; let nx = (f1[1] - f0[1]) / L, nz = (f0[0] - f1[0]) / L; if (nx * -mx + nz * (HZ - 2 - mz) < 0) { nx = -nx; nz = -nz; }
    const bx = (m: string, w: number, h: number, t: number, x: number, y: number, z = 0) => d.box(m, [w, h, t], [x, y + h / 2, z + t / 2], { skip: 'nz', tess: 2 });
    d.at([mx, C, mz], [0, Math.atan2(nx, nz), 0], () => {
      const door = DO.includes(i), whole = L > 1.6, gap = door ? 1.06 : 0;
      // plinth and dado; at a door they stop on both sides of it
      for (const [x, w] of (gap ? [[-(L + gap) / 4, (L - gap) / 2], [(L + gap) / 4, (L - gap) / 2]] : [[0, L]]) as [number, number][]) { bx(WOOD, w, 0.2, 0.09, x, 0); bx(WOOD, w, 0.72, 0.045, x, 0.2); bx(GOLD, w, 0.05, 0.085, x, 0.92); if (w > 0.8) for (const q of w > 1.9 ? [-0.25, 0.25] : [0]) { const pw = (w > 1.9 ? w / 2 : w) - 0.3; bx(WOOD, pw, 0.44, 0.075, x + q * w, 0.34); bx(GOLD, pw - 0.08, 0.018, 0.082, x + q * w, 0.4); bx(GOLD, pw - 0.08, 0.018, 0.082, x + q * w, 0.71); } }
      // moulding under the boxes, with a row of teeth
      bx(STUCCO, L + 0.04, 0.16, 0.16, 0, H - 0.16); bx(GOLD, L + 0.02, 0.045, 0.12, 0, H - 0.205); const n = Math.round(L / 0.2); for (let k = 0; k < n; k++) bx(STUCCO, 0.09, 0.07, 0.1, -L / 2 + (k + 0.5) * L / n, H - 0.275);
      // a pilaster at the left end of every bay
      if (i !== 10) { bx(STUCCO, 0.3, 0.98, 0.12, -L / 2, 0); bx(STUCCO, 0.24, H - 0.98 - 0.5, 0.095, -L / 2, 0.98); for (const q of [-0.06, 0.06]) bx(GOLD, 0.02, H - 1.75, 0.105, -L / 2 + q, 1.15); bx(GOLD, 0.3, 0.06, 0.125, -L / 2, H - 0.52); bx(GOLD, 0.34, 0.16, 0.13, -L / 2, H - 0.45); bx(GOLD, 0.4, 0.05, 0.16, -L / 2, H - 0.29); }
      // the one beside the way to the foyer stands half over the opening: from there one looks at its back, which is open (drawn outside the bake, like `mend` in build.ts)
      if (i === 9) b.outer.at([mx, C, mz], [0, Math.atan2(nx, nz), 0], () => { for (const [m, w, y0, y1] of [[STUCCO, 0.15, 0, 0.98], [STUCCO, 0.12, 0.98, H - 0.52], [GOLD, 0.17, H - 0.52, H - 0.29], [GOLD, 0.2, H - 0.29, H - 0.24]] as [string, number, number, number][]) b.outer.quad(m, [-L / 2, y0, 0.001], [-L / 2 - w, y0, 0.001], [-L / 2 - w, y1, 0.001], [-L / 2, y1, 0.001]); });
      if (door) { // a door to the corridor of the parterre, shut during the act
        d.quad(X.boxdoor, [-0.47, 0, 0.035], [0.47, 0, 0.035], [0.47, 2.1, 0.035], [-0.47, 2.1, 0.035], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tess: 3 }); for (const q of [-1, 1]) bx(STUCCO, 0.12, 2.16, 0.12, q * 0.53, 0); bx(STUCCO, 1.3, 0.16, 0.14, 0, 2.14); bx(GOLD, 1.42, 0.05, 0.19, 0, 2.3);
        d.sphere('brass', [0.028, 0.028, 0.028], [0.38, 1.0, 0.07], { seg: 6, rings: 4 }); d.box('brass', [0.16, 0.06, 0.012], [0, 1.72, 0.045]); d.quad(STUCCO, [-0.68, 2.35, 0.1], [0.68, 2.35, 0.1], [0, 2.7, 0.1], [0, 2.7, 0.1]); for (const q of [-1, 1]) d.tube(GOLD, [[q * 0.71, 2.35, 0.09], [0, 2.72, 0.09]], 0.03, { seg: 5 }); d.sphere(GOLD, [0.07, 0.07, 0.03], [0, 2.47, 0.1], { seg: 8, rings: 4 });
      } else if (whole) { // silk in a gilt frame with a round head
        const w = Math.min(1.5, L - 0.72), y0 = 1.12, y1 = H - 0.95, R = w / 2, e = 0.32, A = (r: number, a: number, z: number): V3 => [Math.cos(a) * r, y1 + Math.sin(a) * r * e / R, z], K = 10;
        d.quad(X.damask, [-R, y0, 0.02], [R, y0, 0.02], [R, y1, 0.02], [-R, y1, 0.02], { tess: 2 }); for (let k = 0; k < K; k++) { const a = Math.PI * k / K, c = Math.PI * (k + 1) / K; d.quad(X.damask, [0, y1, 0.02], A(R, a, 0.02), A(R, c, 0.02), [0, y1, 0.02]); }
        d.tube(GOLD, [[-R, y0, 0.03], ...Array.from({ length: K + 1 }, (_, k) => A(R, Math.PI * (1 - k / K), 0.03)), [R, y0, 0.03]], 0.026, { seg: 5 }); d.tube(GOLD, [[-R, y0, 0.03], [R, y0, 0.03]], 0.026, { seg: 5 });
        if (SC.includes(i)) d.at([0, 1.62, 0.02], [0, 0, 0], () => props['op_sconce'](d, {}));
      }
    });
    if (SC.includes(i)) b.light({ id: 'tier' + i, pos: [mx + nx * 0.34, C + 1.98, mz + nz * 0.34], color: [1, 0.68, 0.36], power: 0.8, radius: 0.1, group: 'boxes', range: 6, breakable: false });
  }
}

/** Marble balusters along the open side of the great stair in the foyer. */
function stair(b: LevelBuilder) {
  const d = b.detail, x0 = -3, run = 6.5, rise = B - C, n = 22, z = 27.7, M = 'marble_floor', Y = (x: number) => C + (x - x0) / run * rise;
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * run / n, y = C + (i + 1) * rise / n; if (y > B - 0.02) continue; d.lathe(M, [[0.055, 0], [0.055, 0.05], [0.03, 0.1], [0.06, 0.32], [0.028, 0.56], [0.05, 0.66], [0.05, 0.72 + rise / n * 0.5]], [x, y, z], { seg: 7, tess: 9 }); }
  d.tube(M, [[x0 - 0.1, Y(x0) + 0.98, z], [x0 + run, Y(x0 + run) + 0.98, z]], 0.075, { seg: 8 });
  d.box(M, [0.34, 1.16, 0.34], [x0 - 0.2, C + 0.58, z], { tess: 2 }); d.box(M, [0.42, 0.08, 0.42], [x0 - 0.2, C + 1.2, z]); d.lathe(GOLD, [[0.1, 0], [0.05, 0.08], [0.12, 0.3], [0.05, 0.44], [0.001, 0.46]], [x0 - 0.2, C + 1.24, z], { seg: 10 }); b.clipBox([0.36, 1.3, 0.36], [x0 - 0.2, C + 0.65, z], 0, { surface: 'stone' });
  for (let i = 0; i < 6; i++) { const w = run / 6, x = x0 + (i + 0.5) * w, lo = Y(x - w / 2), hi = Math.min(B + 1, Y(x + w / 2) + 0.95); b.clipBox([w, hi - lo, 0.1], [x, (lo + hi) / 2, z], 0, { surface: 'stone', sight: false, bullet: false }); }
}

/** Working lights: a tin shade on a cable, a bulb, a pool of light on the boards and dust in the cone. They hang so low that the house never sees them. */
export const RIGS: { id: string; at: V3; hang: number; reach: number; power: number }[] = [
  { id: 'rope', at: [-10.75, F + 2.35, -5.0], hang: 1.1, reach: 2.3, power: 11 }, { id: 'rope2', at: [-10.75, F + 2.35, -9.4], hang: 1.1, reach: 2.3, power: 9 }, { id: 'eastg', at: [10.75, F + 2.35, -5.6], hang: 1.1, reach: 2.3, power: 10 }, { id: 'eastg2', at: [10.75, F + 2.35, -10.4], hang: 1.1, reach: 2.3, power: 8 }, { id: 'bridge', at: [-3.6, F + 2.35, -12.45], hang: 1.1, reach: 2.3, power: 8 }, { id: 'bridge2', at: [4.2, F + 2.35, -12.45], hang: 1.1, reach: 2.3, power: 8 },
  { id: 'wing1', at: [-9.15, S + 3.2, -6.6], hang: 3.5, reach: 3.1, power: 15 }, { id: 'wing2', at: [-9.15, S + 3.2, -11.4], hang: 3.5, reach: 3.1, power: 13 }, { id: 'wing3', at: [8.8, S + 3.2, -6.4], hang: 3.5, reach: 3.1, power: 15 }, { id: 'wing4', at: [8.8, S + 3.2, -11.6], hang: 3.5, reach: 3.1, power: 13 }, { id: 'props', at: [8.8, S + 2.7, -2.55], hang: 4.0, reach: 1.8, power: 9 }, { id: 'behind', at: [0.2, S + 3.2, -12.3], hang: 3.5, reach: 3.1, power: 12 },
  // workplaces: the bench where the round is changed, the table of the band
  { id: 'band', at: [-9.3, U + 1.95, -3.8], hang: 0.81, reach: 1.9, power: 8 },
  { id: 'bench', at: [9.1, U + 1.85, -1.85], hang: 0.91, reach: 1.8, power: 9 },
];
function rigs(b: LevelBuilder) {
  const d = b.detail; // what the wing lights hang on: a pipe on each side, two lines each up to the gridiron
  for (const [x, z0, z1] of [[-9.15, -11.9, -6.1], [8.8, -12.1, -2.0]] as const) { d.tube('galvanised', [[x, 6.96, z0], [x, 6.96, z1]], 0.028, { seg: 7 }); for (const z of [z0 + 0.6, z1 - 0.6]) d.cyl('hull_black', 0.01, 0.01, 3.86, [x, 8.89, z], { seg: 4, caps: false }); } d.tube('galvanised', [[-0.5, 6.96, -12.3], [0.9, 6.96, -12.3]], 0.028, { seg: 7 });
  // the first pipe, straight behind the curtain, on four lines from the gridiron
  d.tube('galvanised', [[-6.4, 6.96, -1.0], [6.4, 6.96, -1.0]], 0.028, { seg: 7 }); for (const x of [-6, -2, 2, 6]) d.cyl('hull_black', 0.01, 0.01, 3.54, [x, 8.73, -1.0], { seg: 5 });
  for (const r of RIGS) {
    const [x, y, z] = r.at; d.cyl('suit_black', 0.012, 0.012, r.hang, [x, y + 0.24 + r.hang / 2, z], { seg: 4, caps: false }); d.lathe('painted_metal_green', [[0.03, 0.26], [0.05, 0.2], [0.21, 0.02], [0.215, 0]], [x, y, z], { seg: 10 }); d.lathe('plastic_white', [[0.205, 0.004], [0.045, 0.19]], [x, y, z], { seg: 10 }); d.sphere('plastic_white#glow1', [0.035, 0.045, 0.035], [x, y + 0.07, z], { seg: 6, rings: 4 });
    b.light({ id: 'rig_' + r.id, type: 'spot', pos: [x, y + 0.02, z], dir: [0, -1, 0], angle: 46, color: [1, 0.82, 0.56], power: r.power, radius: 0.1, group: 'back', breakable: false });
    for (const a of [0.4, 0.4 + Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), R = r.reach * 0.62; b.noshadow.quad('light_cone#add#two#glow0.08', [x - c * 0.2, y, z - s * 0.2], [x + c * 0.2, y, z + s * 0.2], [x + c * R, y - r.reach, z + s * R], [x - c * R, y - r.reach, z - s * R], { uv: [[0.4, 1], [0.6, 1], [1, 0], [0, 0]] }); }
  }
}

/** The gate to the lane, through which every flat and every throne has come: two sliding leaves on a rail, shut for the evening. */
function gate(b: LevelBuilder) {
  const d = b.detail, x = 11.95, z = -16.4; for (const q of [-1, 1]) { const c = z + q * 1.42; d.box('castle_wood_b', [0.09, 3.7, 2.82], [x - 0.05, S + 1.87, c], { tess: 2 }); for (const y of [0.35, 1.9, 3.4]) d.box('hull_black', [0.03, 0.14, 2.8], [x - 0.11, S + y, c], { tess: 2 }); d.box('castle_beam', [0.05, 3.9, 0.12], [x - 0.12, S + 1.87, c], { rot: [Math.atan2(2.5, 3.0) * q, 0, 0], tess: 2 }); for (const k of [-0.9, 0.9]) { d.cyl('hull_black', 0.09, 0.09, 0.04, [x - 0.13, S + 3.84, c + k], { seg: 10, rot: [0, 0, Math.PI / 2] }); d.box('hull_black', [0.02, 0.3, 0.07], [x - 0.125, S + 3.68, c + k]); } }
  d.box('hull_black', [0.05, 0.08, 6.4], [x - 0.13, S + 3.95, z], { tess: 2 }); for (const q of [-1, 1]) d.box('castle_beam', [0.14, 4.1, 0.24], [x - 0.05, S + 2.05, z + q * 2.98], { tess: 2 }); d.box('castle_beam', [0.14, 0.26, 6.2], [x - 0.05, S + 4.2, z], { tess: 2 }); d.box('hull_black', [0.06, 0.09, 0.62], [x - 0.15, S + 1.15, z]); d.box('brass', [0.05, 0.1, 0.08], [x - 0.18, S + 1.04, z + 0.12]);
}

/** Band room: a folding screen in front of the coat stand. */
function screen(b: LevelBuilder) { const P: V3[] = [[-10.6, U, -2.34], [-9.95, U, -2.5], [-9.3, U, -2.34], [-8.65, U, -2.5]]; for (let i = 1; i < P.length; i++) sheet(b, X.canvas, 'tapestry_d', P[i - 1], P[i], 1.88, { t: 0.04 }); for (const p of P) b.detail.box(WOOD, [0.05, 1.94, 0.05], [p[0], U + 0.97, p[2]]); }
