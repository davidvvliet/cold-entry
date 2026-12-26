/** THE WINTER KING's castle from outside: dressings of pale stone on walls of rubble, everything a mason of about 1390 or his heir of 1880 would have put there, with the snow that lies on it. */
import { Pen, outside, part, stone, top, type House } from '../../world/outside';
import type { LevelBuilder } from '../../world/builder';
import { hangers, risers } from '../../world/outside/hangers';
import type { V2 } from '../../core/mesh';
import { nz2 } from './kit';
import { Y1, Y3 } from './castle';

const S = 'castle_stone_b', T = Math.PI / 2;
const gothic = { window: { head: 'gothic' as const, snow: true }, splash: false, wear: 0.25, stuff: { trim: S, stone: S } };
const course = (...ys: number[]) => ys.map((y) => ({ y, h: 0.2, out: 0.09, mat: S, snow: true }));
const HOUSES: Record<string, House> = {
  west: { ...gothic, box: [-2.4, 0, -16.2, 9.2, 19.6, 0], sides: 'sw', bands: course(8.75, 12.35), corner: null, on: { w: { bands: course(12.35) } },
    own: {
      s: ({ P }) => { stone.corbelTable(P, S, 0, 11.6, 18.44, { step: 0.75, out: 0.17 }); stone.snow(P, 0, 11.6, 18.74, 0.23); stone.loop(P, S, 8.9, 16.0, 1.2, { cross: true }); stone.loop(P, S, 2.9, 16.0, 1.2, { cross: true }); stone.leadPipe(P, 11.2, 4.4, 17.2); },
      w: ({ P }) => { stone.corbelTable(P, S, 0, 16.2, 18.44, { step: 0.75, out: 0.17 }); for (const y of [9.6, 13.2, 20.4]) stone.loop(P, S, 3.4, y, 1.3); stone.loop(P, S, 12, 13.4, 1.3, { cross: true }); },
    } },
  hall: { ...gothic, box: [9.2, 0, -11.2, 28.4, 19.2, 0], sides: 's', bands: course(7.6, 9.95),
    own: { s: ({ P }) => { stone.corbelTable(P, S, 0, 19.2, 17.74, { step: 0.8, out: 0.18 }); stone.snow(P, 0, 19.2, 18.04, 0.23); for (const x of [1.0, 13.55]) stone.leadPipe(P, x, 4.6, 16.6);
      for (const x of [3.05, 7.55, 12.05]) stone.tracery(P, S, x - 0.85, x + 0.85, 10.5, 5.6, -0.5); for (const x of [3.05, 7.55, 12.05]) stone.loop(P, S, x, 5.4 + 0.0 * x, 1.0); } } },
  // the front to the court: library over the long gallery, the everyday door
  library: { ...gothic, box: [9.2, Y1, -16.6, 28.4, Y3, 0], sides: 'n', plinth: { h: 0.55, out: 0.09, mat: S }, bays: { every: 3.7, w: 0.5, out: 0.1, mat: S, to: 8.2 }, bands: course(4.15),
    own: { n: (w) => { const { P } = w, d = w.x(18.7); stone.corbelTable(P, S, 0, 19.2, 8.82, { step: 0.7, out: 0.2, snow: true }); stone.portal(P, S, d - 0.65, d + 0.65, 0, 3.5, { rise: 0.85, field: 2.32 }); for (const x of [0.5, 18.5]) stone.leadPipe(P, x, 0.15, 7.9); } } },
  east: { ...gothic, box: [28.4, 0, -9.4, 37.6, Y3, 0], sides: 'se', bands: course(8.75, 12.35),
    own: { s: ({ P }) => { stone.corbelTable(P, S, 0, 9.2, 16.34, { step: 0.75, out: 0.17 }); stone.snow(P, 0, 9.2, 16.64, 0.23); stone.portal(P, S, 3.45, 4.55, 3.5, 2.82, { rise: 0.52, field: 2.12, orders: 1, fieldTint: 0.4 }); stone.loop(P, S, 7.6, 9.6, 1.2); stone.loop(P, S, 7.6, 13.3, 1.2, { cross: true }); } } },
  keep: { ...gothic, box: [28.4, 0, -16.2, 37.6, 27, -9.4], sides: 'nsew', bands: [],
    on: { n: { bands: course(12.4, 17.1, 22.1) }, e: { bands: course(12.4, 17.1, 22.1) }, s: { bands: course(22.1) }, w: { bands: course(22.1) } },
    own: {
      s: ({ P }) => { for (const [x, y] of [[2.8, 23.2], [6.4, 23.2], [4.6, 20.6]]) stone.gothic(P, S, x - 0.22, x + 0.22, y, 1.3, { rise: 0.26, snow: true }); stone.corbelTable(P, S, 0, 9.2, 26.96, { step: 0.62, w: 0.28, out: 0.26, h: 0.62, a: 'out', b: 'out', snow: true }); },
      n: ({ P }) => { stone.corbelTable(P, S, 0, 9.2, 26.96, { step: 0.62, w: 0.28, out: 0.26, h: 0.62, a: 'out', b: 'out', snow: true }); for (const [x, y] of [[2.4, 13.6], [6.8, 13.6], [4.6, 18.6], [2.4, 23.4], [6.8, 23.4]]) stone.loop(P, S, x, y, 1.4, { cross: y > 18 }); stone.leadPipe(P, 8.7, 8.2, 21.6); },
      e: ({ P }) => { stone.corbelTable(P, S, 0, 6.8, 26.96, { step: 0.62, w: 0.28, out: 0.26, h: 0.62, a: 'out', b: 'out', snow: true }); for (const y of [13.6, 18.6, 23.4]) stone.loop(P, S, 3.4, y, 1.4, { cross: y > 18 }); },
      w: ({ P }) => { stone.corbelTable(P, S, 0, 6.8, 26.96, { step: 0.62, w: 0.28, out: 0.26, h: 0.62, a: 'out', b: 'out', snow: true }); for (const x of [1.8, 5.0]) stone.loop(P, S, x, 23.4, 1.4, { cross: true }); },
    } },
  tower: { ...gothic, box: [-2.4, 0, -16.2, 5.2, 24.5, -9.4], sides: 'nsew', bands: [],
    own: Object.fromEntries((['n', 's', 'e', 'w'] as const).map((sd) => [sd, ({ P, L }) => { stone.corbelTable(P, S, 0, L, 24.46, { step: 0.62, w: 0.28, out: 0.24, h: 0.6, a: 'out', b: 'out', snow: true }); stone.loop(P, S, L / 2, 21.6, 1.3, { cross: true }); }])) as House['own'] },
  chapel: { ...gothic, box: [-1.4, 0, -33.4, 9.2, 18, -16.2], sides: 'wne', bands: course(9.4), on: { e: { bands: course(12.4), plinth: null } },
    own: {
      w: (w) => { const { P } = w; stone.corbelTable(P, S, 0, w.L, 17.9, { step: 0.72, out: 0.18, snow: true }); for (const z of [-19.3, -24.3, -29.3]) stone.tracery(P, S, w.x(z) - 0.75, w.x(z) + 0.75, 10, 5, -0.6); },
      e: (w) => { const { P } = w; stone.corbelTable(P, S, 0, w.L, 17.9, { step: 0.72, out: 0.18, snow: true }); for (const z of [-20, -24, -28]) stone.loop(P, S, w.x(z), 13.4, 1.4, { cross: true }); stone.leadPipe(P, w.x(-31.8), 8.15, 17.0); },
      n: (w) => { stone.tracery(w.P, S, w.x(4) - 1, w.x(4) + 1, 10.4, 5.6, -0.7); },
    } },
  // the gatehouse wall, outside and to the court
  gate: { ...gothic, box: [9.2, Y1, -36.2, 38.4, 13, -33], sides: 'ns', window: undefined, plinth: { h: 0.5, out: 0.09, mat: S }, door: {}, bays: { every: 4.2, w: 0.6, out: 0.1, mat: S, to: 4.3 }, top: null,
    own: {
      n: (w) => { const { P } = w, m = w.x(23.4); stone.corbelTable(P, S, 0, w.L, 4.96, { step: 0.8, out: 0.2, snow: true }); stone.portal(P, S, m - 2, m + 2, 0, 4.55, { rise: 1.3, field: 3.6, orders: 2 }); for (const q of [-4.4, 4.4]) stone.loop(P, S, m + q, 1.7, 1.4, { cross: true }); },
      s: (w) => { const { P } = w, m = w.x(23.4); stone.corbelTable(P, S, 0, w.L, 4.96, { step: 0.8, out: 0.2, snow: true }); stone.portal(P, S, m - 2, m + 2, 0, 4.55, { rise: 1.3, field: 3.6, orders: 2 }); },
    } },
  yard: { ...gothic, box: [36.8, Y1, -36.2, 38.4, 13, -16.2], sides: 'w', plinth: { h: 0.5, out: 0.09, mat: S }, bays: { every: 3.3, w: 0.6, out: 0.1, mat: S, to: 4.3 },
    own: { w: ({ P, L }) => stone.corbelTable(P, S, 0, L, 4.96, { step: 0.8, out: 0.2, snow: true }) } },
};
/** Timber by the shore: 1890, when the lake steamer still called. Boards with battens on a stone foot, shingles, a hoist over the slip. */
const W = 'castle_wood_c', B = 'castle_beam', SHORE: Record<string, House> = {
  boathouse: {
    box: [-13.6, 0, 11.6, -5.8, 3.1, 19.4], skin: W, stuff: { stone: 'castle_stone_c', wood: B, trim: B, iron: 'rust_metal' }, plinth: { h: 0.42, out: 0.08 }, corner: { kind: 'pier', w: 0.2, out: 0.045, mat: B }, boards: { every: 0.36, mat: W, tint: 0.75 }, splash: false, wear: 0.3,
    window: { head: 'board', sill: 'board', shutters: 'castle_wood_b' }, door: { head: 'board' }, roof: { kind: 'gable', ridge: 'z', y: 3.16, rise: 2.4, over: 0.46, verge: 0.44, cover: 'slate', mat: 'castle_wood', tint: 0.75, gable: W, gutter: false, trim: B, rafters: B, snow: false, lies: 0.5 },
    own: {
      s: ({ P }) => { P.bar(B, [3.9, 4.55, -0.05], [3.9, 4.55, 1.05], 0.16, 0.2); P.bar(B, [3.9, 3.95, 0.02], [3.9, 4.46, 0.62], 0.09, 0.11); P.knob('rust_metal', [[0.13, 0], [0.13, 0.03], [0.1, 0.045], [0.13, 0.06], [0.13, 0.09], [0, 0.09]], 3.9, 4.36, 0.88, { seg: 16 }); P.tube('hull_black', [[3.9, 4.24, 0.93], [3.9, 3.6, 0.93]], 0.008); P.tube('rust_metal', [[3.9, 3.6, 0.93], [3.9, 3.48, 0.93], [3.95, 3.44, 0.93], [3.99, 3.48, 0.93], [3.98, 3.52, 0.93]], 0.013);
        P.block(B, 2.2, 5.6, 2.62, 2.84, 0, 0.055, { own: true, ch: 0.008 }); P.quad('hull_black', [3.35, 4.62, 0.01], [4.45, 4.62, 0.01], [4.45, 4.95, 0.01], [3.35, 4.95, 0.01], { tint: 0.4 }); for (let i = 0; i < 4; i++) P.block(W, 3.35, 4.45, 4.62 + i * 0.085, 4.68 + i * 0.085, 0.01, 0.045, { own: true, ch: 0.004, tint: 0.8 }); part.number(P, 'de', 1, 6.5, 2.2, 0.5, { tint: 0.7 }); },
      // oars laid on pegs
      e: ({ P }) => { for (const y of [1.62, 1.86]) for (const x of [0.75, 2.3]) P.bar(B, [x, y - 0.03, 0], [x, y, 0.1], 0.035, 0.035); for (const [y, q] of [[1.65, 1], [1.89, -1]]) { P.tube('castle_wood_b', [[0.3, y, 0.07], [2.4, y, 0.07]], 0.021); P.block('castle_wood_b', q > 0 ? 2.4 : 0.05, q > 0 ? 2.95 : 0.3, y - 0.07, y + 0.07, 0.05, 0.085, { own: true, ch: 0.01 }); } },
      n: ({ P }) => { part.anchor(P, 3.9, 3.7, 'plate'); },
    },
    crown: (P, k) => { top.flue(P, -7.0, 12.5, k.y(-7.0, 12.5) - 0.1, 6.2, { r: 0.08 }); },
  },
};
/** Snow in the court, the way feet, shovels and wheels leave it: it sinks into the paving at its edges, stands in ridges beside the cleared ways and is heaped at the walls. The bare places are those of the squares in castle.ts, by which footsteps sound. */
function yard(b: LevelBuilder) {
  const sat = (x: number) => Math.max(0, Math.min(1, x)), m = b.outer, st = m.fine ? 0.22 : 0.65, X0 = 9.2, X1 = 36.8, Z0 = -33, Z1 = -16.6, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), N = (x: number, z: number, k: number) => nz2(x, z, k);
  // wheels: from the gate to the van and to the car
  const T: V2[][] = [[[23.4, -34], [23.6, -31.2], [26.5, -29.2], [31, -29.8], [34, -30.4]], [[23.4, -34], [23.7, -30.5], [26, -28], [30, -27.3]]], seg = (x: number, z: number, a: V2, c: V2) => { const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz), t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / l / l); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), l]; };
  const h = (x: number, z: number) => {
    const j = 0.5 * (N(x * 0.9, z * 0.9, 3) - 0.5) + 0.22 * (N(x * 3.1, z * 3.1, 5) - 0.5), way = Math.min(z < -20 ? Math.abs(x - 23.4) - 1.75 : 9, x > 11 ? Math.abs(z + 20.2 - (x - 23) * 0.1) - 1.35 : Math.hypot(x - 11, z + 21.4) - 1.35, z > -21 ? Math.abs(x - 18.7) - 1.25 : 9, Math.hypot(x - 21.8, z + 23.6) - 1.75, (0.47 - nz2(x * 0.4, z * 0.4, 8)) * 4) + j;
    const wall = Math.min(x - X0, X1 - x, Z1 - z, z - Z0), track = Math.min(...T.map((p) => { let d = 9; for (let i = 1; i < p.length; i++) d = Math.min(d, seg(x, z, p[i - 1], p[i])[0]); return Math.abs(d - 0.72); }));
    return -0.045 + 0.095 * sat(way / 0.45) + 0.075 * Math.exp(-(((way - 0.62) / 0.24) ** 2)) * (0.4 + N(x * 1.7, z * 1.7, 9)) + (way > 0 ? 0.13 * Math.exp(-wall / 0.45) * (0.5 + N(x, z, 11)) : 0) + 0.018 * (N(x * 2.2, z * 2.2, 13) - 0.5) - (m.fine ? 0.05 * sat((0.17 - track) / 0.06) * sat(way / 0.2) : 0);
  };
  const base: Record<string, number> = {}, idx = new Map<string, number>(), vert = (mat: string, i: number, k: number) => { const id = mat + i + ':' + k; let v = idx.get(id); if (v === undefined) { const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * k / nz, e = 0.09; v = base[mat] = (base[mat] ?? -1) + 1; idx.set(id, v); m.vert(m.part(mat), [x, Y1 + h(x, z), z], [(h(x - e, z) - h(x + e, z)) / (2 * e), 1, (h(x, z - e) - h(x, z + e)) / (2 * e)], [x / 3, z / 3], 0.5 + 0.5 * sat((h(x, z) - 0.004) / 0.05)); } return v; };
  const from: Record<string, number> = {}; for (const mat of ['snow', 'snow_b']) from[mat] = m.part(mat).pos.length / 3;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const c = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]].map(([a, d]) => h(X0 + (X1 - X0) * a / nx, Z0 + (Z1 - Z0) * d / nz)), top = Math.max(...c); if (top < 0) continue; const mat = 'snow', q = m.part(mat), o = from[mat], [a, d, e, f] = [vert(mat, i, k), vert(mat, i + 1, k), vert(mat, i + 1, k + 1), vert(mat, i, k + 1)].map((v) => v + o); q.idx.push(a, f, e, a, e, d); }
}
export function outsides(b: LevelBuilder) {
  yard(b); outside(b, HOUSES); outside(b, SHORE); const P = new Pen(b.outer, b.outerFlat), roof = { cover: 'slate' as const, mat: 'roof_slate_b', gutter: false, rafters: false as const, coping: S, lies: 0.4 }, stuff = { ...part.STUFF, wall: 'castle_stone', stone: S, wood: B };
  top.roof(P, stuff, [9.3, 0, -11.1, 28.3, 19.25, -0.9], { ...roof, kind: 'gable', ridge: 'x', rise: 5.95, over: 0.12, ends: ['parapet', 'parapet'], up: 0.3 }); top.roof(P, stuff, [-1.4, 0, -33.4, 9.2, 18, -16.2], { ...roof, kind: 'gable', ridge: 'z', rise: 6.1, over: 0.3, ends: ['parapet', 'wall'], up: 0.35 });
  top.roof(P, { ...stuff, wall: W }, [32.2, 0, -4.8, 37.1, Y3 + 3.45, 0.3], { kind: 'gable', ridge: 'z', rise: 1.55, over: 0.4, verge: 0.4, cover: 'slate', mat: 'castle_wood', tint: 0.75, gable: W, gutter: false, trim: B, rafters: B, snow: false, lies: 0.5 });
  // lead over the hips of the spires
  for (const [x0, x1, z0, z1, y0, y1] of [[-1.6, 8.4, -8.8, -0.8, 19.6, 27.5], [-1.6, 4.4, -15.4, -10.2, 24.5, 31.5], [29.4, 36.6, -15.2, -10.4, 27, 36.5]]) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) P.tube('galvanised_b', [[x, y0 + 0.05, z], [(x0 + x1) / 2, y1, (z0 + z1) / 2]], 0.06, { seg: 8, tint: 0.6 });
  // the fishermen's hut on the ice: posts, battens, a stove pipe, wood for the night
  P.at([18.6, 0, 50.2], [0, -0.35, 0], () => {
    for (const x of [-0.98, 0.98]) for (const z of [-0.93, 0.93]) P.box(B, [0.11, 2.06, 0.11], [x, 1.0, z], { own: true, turn: true, bevel: 0.008 }); for (let i = 0; i < 6; i++) { const u = -0.8 + i * 0.32; P.box(W, [0.05, 1.95, 0.02], [u, 1, -0.935], { own: true, turn: true, tint: 0.75 }); for (const s of [-1, 1]) P.box(W, [0.02, 1.95, 0.05], [s * 0.985, 1, u], { own: true, turn: true, tint: 0.75 }); }
    for (const s of [-1, 0, 1]) P.bar(B, [s * 0.9, 2.05, -1.15], [s * 0.9, 1.88, 1.2], 0.07, 0.1); P.bar(B, [-1.12, 1.93, 1.13], [1.12, 1.93, 1.13], 0.03, 0.15); top.flue(P, 0.62, -0.55, 2.0, 2.95, { r: 0.055 });
  });
  for (const x of [9.6, 14.5, 19, 23.5, 28]) P.at([x, 0, 0], [0, 0, 0], () => stone.buttressCap(P, S, 0.9, 1.5, 1, 15.6, { snow: true })); for (const z of [-21.8, -26.8]) P.at([-1.4, 0, z], [0, -T, 0], () => stone.buttressCap(P, S, 0.9, 1.3, 6, 15, { snow: true }));
  // kitchen: the pipes' rods reach the ceiling, and the rack of pans hangs from the vault on two irons, not from the air
  hangers(b, 6.2, [[14, 5.95, -11.6, 0, 3], [22, 5.95, -11.6, 0, 3]]); for (const x of [14, 22]) risers(b, 6.2, x, 5.95, -11.6, 0); for (const s of [-1, 1]) { for (const q of [-1, 1]) b.outer.tube('suit_black', [[24.6 + q * 0.132, 5.24, -6.4 + s * 0.55], [24.6, 5.55, -6.4 + s * 0.55]], 0.007, { seg: 5 }); b.outer.tube('suit_black', [[24.6, 5.54, -6.4 + s * 0.55], [24.6, 7.62, -6.4 + s * 0.55]], 0.011, { seg: 6 }); b.outer.box('suit_black', [0.14, 0.014, 0.14], [24.6, 7.593, -6.4 + s * 0.55], { skip: 'py' }); }
  // the two ranges' stove pipes ended below the vault: a bend and a collar into the flue in the east wall
  for (const z of [-6.68, -4.68]) { b.outer.tube('hull_black', [[26.98, 6.04, z], [26.98, 6.22, z], [27.0, 6.31, z], [27.06, 6.37, z], [27.14, 6.39, z], [27.23, 6.39, z]], 0.09, { seg: 10 }); b.outer.cyl('hull_black', 0.15, 0.15, 0.02, [27.19, 6.39, z], { rot: [0, 0, Math.PI / 2], seg: 14 }); }
}
