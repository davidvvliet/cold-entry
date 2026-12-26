/**
 * Realistic picture only: what the plain level paints with one sheet and a real house does not. `opera_stucco` is a picture of a panelled wall with its dado and a marble rail; on ceilings, cornices, pilasters and a wall
 * three storeys high it repeated its rail like a computer. Those are plain plaster here, and their frames are run in plaster and gilt. Called from own() in hdrooms.ts; faces keep their corners, so the light fits.
 */
import type { Kit } from '../../core/hd/fitout';
import { GOLD, SHINE } from '../../core/hd/gala';
import { around } from '../../core/hd/joinery';
import { cutOut, field, joists, PLASTER, reface, repart } from '../../core/hd/repaint';
import { MeshBuilder, type V2, type V3 } from '../../core/mesh';
import { AZ, B, C, DOORS, HX, edge } from './plan';

const PL = 'opera_plaster', OLD = 'gilt_old', WOOD = 'desk_wood_b', ST = 'opera_stucco', LOW = 'opera_stucco_low';
/** A small gilt bead round a field. */
const BEAD: V2[] = [[0, 0], [0.002, -0.006], [0.008, -0.0105], [0.015, -0.0105], [0.021, -0.006], [0.023, 0]];
/** Bays of the ground tier with a bracket lamp (SC in trim.ts). */
const LAMPS = [1, 4, 8, 11, 15, 18];

export function repaint(k: Kit) { plaster(k); proscenium(k); entrance(k); ceilings(k); balustrade(k); brackets(k); timber(k); }

function plaster(k: Kit) {
  const { b } = k; // the way from the foyer keeps its panelling, but starts it at the floor like the foyer does
  reface(b, ST, LOW, (f, v) => v?.o.name === 'foyer' && Math.abs(f.n[1]) < 0.5 && v.max[0] < 1); reface(b, ST, PL, () => true); repart(b.detail, ST, PL);
  repart(b.outer, ST, 'opera_damask', 1, (p) => Math.abs(p[0]) > 7 && p[2] < 1.2); /* the side walls of the first and the last boxes: silk like the partitions */ repart(b.outer, ST, PL);
  // the frames and reveals of the box doors wore a slice of the door's own picture: its rails came out as a step in two colours
  reface(b, 'box_door', PL, () => true); const sides = [...DOORS.map((d) => ({ at: d.at, axis: d.axis })), { at: [12.1, 1.65], axis: 'z' }];
  repart(b.detail, 'box_door', PL, 1, (p) => p[1] > B - 0.02 && p[1] < B + 2.3 && sides.some(({ at, axis }) => { const u = axis === 'x' ? p[0] - at[0] : p[2] - at[1], v = axis === 'x' ? p[2] - at[1] : p[0] - at[0]; return Math.abs(v) < 0.16 && Math.abs(u) < 0.62 && (Math.abs(u) > 0.43 || p[1] > B + 2.08); }));
  // the players' mirror hung on the bare wall without a frame and read as a grey board
  { const x = -6.4375, z = -2.6, y0 = -3.6 + 1.1, W = 0.3, H = 0.8; for (const [dy, dz, h, w] of [[-0.02, 0, 0.05, 2 * W + 0.09], [H + 0.02, 0, 0.05, 2 * W + 0.09], [H / 2, -W - 0.02, H, 0.05], [H / 2, W + 0.02, H, 0.05]]) k.m.box(WOOD, [0.075, h, w], [x, y0 + dy, z + dz], { bevel: 0.006 }); }
  // real metal mirrors the dark of a dim house and goes black in strips: leaf gold, as on everything else here
  for (const m of [b.detail, b.outer]) repart(m, 'gold_frame', OLD, 1, (p) => !(p[0] < -2.9 && p[0] > -3.5 && p[2] > 27.4 && p[2] < 28 && p[1] < 1) /* the urn on the newel is bronze */);
  // the back of the great backdrop: it is a hanging cloth, and had the frames and the stencil of small flats over and over
  for (const n of [b.detail, b.outer]) repart(n, 'scene_canvas', 'drop_linen', 1, (p) => Math.abs(p[2] + 11.4) < 0.1 && Math.abs(p[0]) < 6.85);
  for (const y of [1.45, 2.9, 4.35, 5.8]) k.m.box('drop_linen', [13.6, 0.035, 0.004], [0, y, -11.427], { skip: 'pz', tint: 0.78 }); // sewn from widths
  // the reveal of the stage: one band of ornament up each side and across, not eleven one above the other
  for (const f of b.faces) if (f.mat === 'opera_gilt' && b.volAt([0, 1, 2].map((q) => (f.a[q] + f.c[q]) / 2 + f.n[q] * 0.06) as V3)?.o.name === 'stage') f.uv = [f.a, f.b, f.c, f.d].map((p): V2 => [(Math.abs(f.n[0]) > 0.5 ? p[1] : p[0]) / 2.08, (p[2] + 1.02) / 1.04]) as typeof f.uv;
}
/** The wall round the stage: a dado, tall fields beside the opening, a frieze and a cornice under the ceiling. */
function proscenium(k: Kit) {
  const { m } = k, frame = (x0: number, y0: number, x1: number, y1: number, z: number) => m.at([x0, y0, z + 0.0005], [0, 0, 0], () => { around(m, PL, PLASTER, x1 - x0, y1 - y0); m.at([0.15, 0.15, 0], [0, 0, 0], () => around(m, GOLD, BEAD, x1 - x0 - 0.3, y1 - y0 - 0.3, undefined, SHINE)); });
  const band = (x0: number, x1: number, y: number, h: number, d: number, z: number, mat = PL) => m.box(mat, [x1 - x0, h, d], [(x0 + x1) / 2, y + h / 2, z + d / 2], { skip: 'nz', bevel: 0.006, tint: mat === GOLD ? SHINE : 1 });
  for (const s of [-1, 1]) {
    const [x0, x1] = s < 0 ? [-HX, -5.95] : [5.95, HX], z = 0; { band(x0, x1, C, 0.24, 0.05, z); band(x0, x1, -0.1, 0.06, 0.05, z); band(x0, x1, -0.04, 0.025, 0.06, z, GOLD); for (const [y0, y1] of [[C + 0.34, -0.2], [0.22, 5.1], [5.86, 9.5]]) frame(x0 + 0.17, y0, x1 - 0.17, y1, z); band(x0, x1, 5.3, 0.1, 0.05, z); band(x0, x1, 5.4, 0.03, 0.065, z, GOLD); band(x0, x1, 5.43, 0.14, 0.09, z); }
  }
  for (let i = 0; i < 5; i++) frame(-4.86 + i * 1.944 + 0.07, C + 0.12, -4.86 + (i + 1) * 1.944 - 0.07, -0.16, 0); band(-4.92, 4.92, -0.1, 0.09, 0.03, 0); // the apron under the curtain, over the pit
  { const x0 = -HX, x1 = HX, z = 0; band(x0, x1, 9.92, 0.1, 0.06, z); band(x0, x1, 10.02, 0.035, 0.08, z, GOLD); band(x0, x1, 10.055, 0.14, 0.15, z); band(x0, x1, 10.195, 0.17, 0.24, z); const n = Math.round((x1 - x0) / 0.26); for (let i = 0; i < n; i++) m.box(PL, [0.11, 0.09, 0.07], [x0 + (i + 0.5) * (x1 - x0) / n, 10.1, z + 0.185], { bevel: 0.004 }); }
}
/** The way in from the foyer: over it one looked past its ceiling at a black strip of wall, its two halves met without a joint, and only one side had a pilaster. */
function entrance(k: Kit) {
  const { m } = k, y = 1.296, z = 16.882, top = B - 0.28, z1 = 18.86, bx = (mat: string, w: number, h: number, t: number, x: number, y0: number, tint = 1) => m.box(mat, [w, h, t], [x, y0 + h / 2, t / 2], { skip: 'nz', tint });
  m.quad(PL, [-0.95, y, z], [0.95, y, z], [0.95, y, AZ], [-0.95, y, AZ]); field(m, -0.72, z + 0.2, 0.72, z1 - 0.12, y, PL, GOLD);
  // the wall over it, looking into the house, with the moulding and the teeth of the bays beside it
  m.at([0, 0, z], [0, Math.PI, 0], () => {
    m.quad(PL, [-0.95, y, 0], [0.95, y, 0], [0.95, top, 0], [-0.95, top, 0]); bx(PL, 1.98, 0.16, 0.16, 0, top - 0.16); bx(OLD, 1.96, 0.045, 0.12, 0, top - 0.205); for (let i = 0; i < 9; i++) bx(PL, 0.09, 0.07, 0.1, -0.95 + (i + 0.5) * 1.9 / 9, top - 0.275);
    bx(PL, 1.6, 0.05, 0.05, 0, y); bx(OLD, 1.6, 0.022, 0.062, 0, y + 0.05, SHINE); m.at([-0.72, y + 0.16, 0], [0, 0, 0], () => around(m, OLD, BEAD, 1.44, top - 0.42 - y, undefined, SHINE));
  });
  for (const s of [-1, 1]) {
    m.box(PL, [0.15, y - C, 0.14], [s * 0.875, (y + C) / 2, z + 0.072], { skip: s > 0 ? 'px' : 'nx' }); // behind the pilasters, which stand half over the opening
    m.box(PL, [0.045, y - C, 0.2], [s * 0.9275, (y + C) / 2, z1 + 0.1], { skip: s > 0 ? 'px' : 'nx' }); m.box(WOOD, [0.02, 0.2, z1 - z - 0.14], [s * 0.94, C + 0.1, (z1 + z + 0.14) / 2], { skip: s > 0 ? 'px' : 'nx' });
    m.at([s * 0.95, C, s > 0 ? z + 0.14 : z1], [0, -s * Math.PI / 2, 0], () => { const L = z1 - z - 0.14; m.at([s > 0 ? 0 : 0, 0, 0], [0, 0, 0], () => { for (const [a, c] of [[0.3, 0.86], [1.02, 2.3]]) m.at([0.14, a, 0.0005], [0, 0, 0], () => { around(m, PL, PLASTER, L - 0.28, c - a); m.at([0.13, 0.13, 0], [0, 0, 0], () => around(m, GOLD, BEAD, L - 0.54, c - a - 0.26, undefined, SHINE)); }); }); });
  }
  m.box(PL, [1.9, 0.2, 0.2], [0, y - 0.1, z1 + 0.1], { skip: 'py' });
  // pilasters that three bays lack
  for (const [i, ends] of [[0, [1]], [10, [-1, 1]]] as [number, number[]][]) {
    const f = edge(i).f, g = edge(i + 1).f, f0: V2 = i === 10 ? [0.95, f[1] - 0.12] : f, L = Math.hypot(g[0] - f0[0], g[1] - f0[1]), mx = (f0[0] + g[0]) / 2, mz = (f0[1] + g[1]) / 2; let nx = (g[1] - f0[1]) / L, nz = (f0[0] - g[0]) / L; if (nx * -mx + nz * (7 - mz) < 0) { nx = -nx; nz = -nz; } const H = top - C;
    m.at([mx, C, mz], [0, Math.atan2(nx, nz), 0], () => { for (const e of ends) { const x = e * L / 2; bx(PL, 0.3, 0.98, 0.12, x, 0); bx(PL, 0.24, H - 1.48, 0.095, x, 0.98); for (const q of [-0.06, 0.06]) bx(OLD, 0.02, H - 1.75, 0.105, x + q, 1.15); bx(OLD, 0.3, 0.06, 0.125, x, H - 0.52); bx(OLD, 0.34, 0.16, 0.13, x, H - 0.45); bx(OLD, 0.4, 0.05, 0.16, x, H - 0.29); } });
  }
}
/** Ceilings of the gala rooms. */
function ceilings(k: Kit) {
  const { m } = k; for (const [y, z] of [[2.3, 25.2], [6.6, 25.6]]) { for (const s of [-1, 1]) field(m, s * 5 - 3.05, z - 2.25, s * 5 + 3.05, z + 2.25, y, PL, GOLD); field(m, -1.6, z - 2.25, 1.6, z + 2.25, y, PL, GOLD); }
  for (const v of k.b.vols) if (v.air && v.o.name === 'box corridor') { const X = v.max[0] - v.min[0] > v.max[2] - v.min[2], [a, c] = X ? [v.min[0] + 2.4, v.max[0] - 2.4] : [v.min[2], v.max[2] - 2], n = Math.round((c - a) / 3); for (let i = 0; i < n; i++) { const p = a + (c - a) * i / n + 0.2, q = a + (c - a) * (i + 1) / n - 0.2; if (X) field(m, p, v.min[2] + 0.36, q, v.max[2] - 0.36, v.max[1], PL, GOLD); else field(m, v.min[0] + 0.36, p, v.max[0] - 0.36, q, v.max[1], PL, GOLD); } }
}
/** Round the well of the great stair the salon had a rail of thin black pipe: marble, as on the flight itself. */
function balustrade(k: Kit) {
  const { b, m } = k, M = 'marble_floor', P: V3[] = [[3.5, B, 27.55], [-2.45, B, 27.55], [-2.45, B, 29.9]]; cutOut(b.detail, (p, mat) => mat.startsWith('brass') && p[1] > B - 0.05 && p[1] < B + 1.1 && p[0] > -2.6 && p[0] < 3.6 && p[2] > 27.45 && p[2] < 30 && (p[2] < 27.65 || p[0] < -2.35));
  for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.round(L / 0.235), X = Math.abs(q[0] - p[0]) > 0.1, box = (h: number, y: number, w: number) => m.box(M, X ? [L + w, h, w] : [w, h, L], [(p[0] + q[0]) / 2, B + y, (p[2] + q[2]) / 2], { bevel: 0.012 });
    box(0.07, 0.035, 0.15); box(0.05, 0.93, 0.13); box(0.06, 0.985, 0.17); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; MeshBuilder.prototype.lathe.call(m, M, [[0.05, 0.07], [0.05, 0.1], [0.03, 0.14], [0.034, 0.17], [0.056, 0.32], [0.05, 0.42], [0.028, 0.62], [0.026, 0.72], [0.046, 0.77], [0.046, 0.8], [0.034, 0.83], [0.05, 0.87], [0.05, 0.91]], [p[0] + (q[0] - p[0]) * t, B, p[2] + (q[2] - p[2]) * t], { seg: 14, tess: 99 }); } }
  for (const [x, z] of [[3.42, 27.55], [-2.45, 27.55]]) { m.box(M, [0.2, 1.06, 0.2], [x, B + 0.53, z], { bevel: 0.01 }); m.box(M, [0.25, 0.05, 0.25], [x, B + 1.08, z], { bevel: 0.012 }); }
}
/** Lamps of the ground tier: the bracket the rest of the house has, in place of the one the plain picture draws. */
function brackets(k: Kit) {
  const { b } = k; for (const i of LAMPS) {
    const f = edge(i).f, g = edge(i + 1).f, x = (f[0] + g[0]) / 2, z = (f[1] + g[1]) / 2, L = Math.hypot(g[0] - f[0], g[1] - f[1]); let nx = (g[1] - f[1]) / L, nz = (f[0] - g[0]) / L; if (nx * -x + nz * (7 - z) < 0) { nx = -nx; nz = -nz; }
    cutOut(b.detail, (p) => { const u = (p[0] - x) * nx + (p[2] - z) * nz, w = (p[0] - x) * nz - (p[2] - z) * nx; return u > 0.0215 && u < 0.5 && Math.abs(w) < 0.3 && p[1] > C + 1.3 && p[1] < C + 2.2; }); b.prop('op_sconce', x + nx * 0.021, C + 1.62, z + nz * 0.021, Math.atan2(nx, nz) * 180 / Math.PI);
  }
}
/** Ceilings of timber: boards on joists on beams, where one picture of a beam lay across the whole room. */
function timber(k: Kit) {
  const { b } = k; reface(b, 'castle_beam', 'castle_wood_b', (f, v) => f.n[1] < -0.5 && !!v && /water gate|trap room|winch room|dock|arms store/.test(v.o.name ?? ''));
  const gate = k.b.vols.find((v) => v.air && v.o.name === 'water gate' && v.max[1] > 2)!; joists(k, gate, { along: 'x', step: 0.48, w: 0.13, h: 0.16, main: [-12.4, -9.1, -5.8, -2.5], mw: 0.3, mh: 0.34 });
  joists(k, k.room('trap room'), { along: 'z', step: 0.55, w: 0.08, h: 0.13, not: (x, z) => Math.abs(x) < 0.95 && z > -6.95 && z < -5.05 }); joists(k, k.room('winch room'), { along: 'z', step: 0.6, w: 0.09, h: 0.12 });
  joists(k, k.room('arms store'), { along: 'x', step: 0.55, w: 0.08, h: 0.11, not: (x, z) => Math.abs(z + 3.2) < 0.3 && x > 8 && x < 10.4 });
}
