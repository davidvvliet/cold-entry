/** The Moravan embassy, its neighbours and the terrace opposite, from outside: Alder Mews, stucco of 1846, soot of every year since. */
import type { LevelBuilder } from '../../world/builder';
import { Pen, far, outside, part, puddle, top, type House } from '../../world/outside';
import { post, selfLit, townhouse, type Front } from '../../world/outside/street';
import { CITY } from './kit';

const F = 4.4, ROOF = 8.9, G = 0.06; // the pavement lies 6 cm under the ground floor
const STUCCO = 'stucco_london', STOCK = 'brick_stock', PAINT = 'plastic_white';
const cornice = { kind: 'cornice' as const, out: 0.5, h: 0.42 };
const house: Record<string, House> = {
  embassy: {
    box: [-0.4, -G, 0, 30, ROOF + 0.02, 22], sides: 's', skin: STUCCO, stuff: { stone: 'concrete_stained_b', trim: STUCCO, tin: 'painted_metal_grey' }, lang: 'en', wear: 0.25,
    plinth: { h: 0.55, out: 0.07, mat: STUCCO, tint: 0.8 }, rustic: { from: 0.57, to: 3.62, h: 0.38 }, corner: { kind: 'quoin', out: 0.034, tint: 1 }, top: cornice, bands: [{ y: 3.62, h: 0.24, out: 0.1 }, { y: 7.62, h: 0.14, out: 0.05 }],
    window: { head: 'frame', sill: 'stone' }, pipes: [0.75, 18.1], hopper: true,
    fake: [
      { at: [10.9, 0.81, 1.7, 4.4], lit: 'curtain_red', tint: 0.12, cols: 3, rows: 8 }, ...[3.1, 7.0, 10.9].map((x) => ({ at: [x, 6.08, 1.15, 1.25] as [number, number, number, number], blind: 0.5 })),
      { at: [19.35, 1.01, 1.2, 1.6], blind: 1 }, { at: [19.35, F + 0.51, 1.25, 2.1], lit: 'curtain_green', tint: 0.1 }, { at: [28.95, 1.01, 0.7, 1.6] }, { at: [13.6, 1.4, 0.55, 1.2] },
    ],
    own: { s: (w) => {
      const { P } = w; for (const h of w.holes) if (h.kind === 'window' && !h.fake && h.y < 1.1 && h.x1 < w.x(11.7)) P.quad(PAINT, [h.x0, h.y, -0.394], [h.x1, h.y, -0.394], [h.x1, 1.11, -0.394], [h.x0, 1.11, -0.394], { own: true, tint: 0.7 }); // back of the ballroom's panelling, seen over the sill
      part.doorcase(P, PAINT, w.x(14.55), w.x(16.45), 0, 2.98, { w: 0.34, hood: 0.72 }); part.balcony(P, STUCCO, w.x(13.9), w.x(17.1), F + 0.28, 0.95); part.balcony(P, STUCCO, w.x(20.9), w.x(26.7), F + 0.28, 0.95); for (const x of [2.7, 6.6, 10.5]) part.balcony(P, STUCCO, w.x(x - 1.15), w.x(x + 1.15), 0.72, 0.42, { h: 0.62, brackets: 2 });
      // the flagstaff over the door, the flag heavy with rain; the bell push, the plate, an alarm box, a lamp on each side of the door
      P.tube(PAINT, [[w.x(15.5), F + 0.9, 0.9], [w.x(15.5), F + 3.3, 2.5]], 0.032, { seg: 10 }); P.pot('gold_frame', [[0, 0], [0.05, 0.03], [0.05, 0.07], [0, 0.1]], [w.x(15.5), F + 3.29, 2.5]); { const a = [[2.35, 3.1], [2.05, 2.65], [1.75, 2.2], [1.5, 1.82]], q = (i: number, k: number): [number, number, number] => [w.x(15.5) + 0.05 * Math.sin(i * 2.1 + k * 3) * (0.3 + k), F + a[i][1] - k * (1.35 - i * 0.08), a[i][0] - k * 0.16]; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) for (const s of [0, 1]) { const A = q(i, k / 3), B = q(i + 1, k / 3), C = q(i + 1, (k + 1) / 3), D = q(i, (k + 1) / 3); if (s) P.quad('flag_fictional', D, C, B, A, { own: true, tint: 0.7 }); else P.quad('flag_fictional', A, B, C, D, { own: true, tint: 0.7 }); } }
      for (const x of [14.0, 17.0]) { P.tube('hull_black', [[w.x(x), 2.35, 0], [w.x(x), 2.42, 0.18], [w.x(x), 2.3, 0.24]], 0.012); P.pot('glass_dirty', [[0.055, 0], [0.085, 0.24], [0, 0.24]], [w.x(x), 2.02, 0.24], { seg: 6, tint: 0.4 }); P.pot('hull_black', [[0.095, 0], [0.06, 0.05], [0.02, 0.09], [0, 0.12]], [w.x(x), 2.26, 0.24], { seg: 6 }); }
      P.block('brass', w.x(16.98), w.x(17.42), 1.45, 1.75, 0.03, 0.045, { own: true, ch: 0.004, tint: 0.7 }); P.block('painted_metal_red', w.x(20.3), w.x(20.62), 6.9, 7.25, 0, 0.12, { own: true, ch: 0.02 }); part.cable(P, [[w.x(20.46), 6.9], [w.x(20.46), 4.9]], {});
      for (const x of [1.0, 8.6, 12.7, 18.0, 27.0]) part.washed(P, w.x(x), 8.4, 1.3, 2.4);
    } },
  },
  west: { box: [-6, -G, 0, -0.4, ROOF + 0.02, 22], sides: 's', skin: STOCK, stuff: { brick: STOCK, trim: STUCCO, stone: STUCCO, bt: 1 }, plinth: { h: 0.55, out: 0.05, mat: STUCCO, tint: 0.7 }, rustic: { from: 0.57, to: 3.5, mat: STUCCO, tint: 0.85 }, top: { ...cornice, out: 0.42 }, bands: [{ y: 3.5, h: 0.2, out: 0.08 }], window: { head: 'jack', sill: 'stone' }, fake: [{ at: [1.2, 0.9, 1.1, 2.0] }, { at: [1.2, 4.2, 1.1, 2.3] }, { at: [3.4, 4.2, 1.1, 2.3], blind: 0.3 }, { at: [1.2, 7.1, 1.0, 1.1] }, { at: [3.4, 7.1, 1.0, 1.1] }], wear: 0.8 },
  east: { box: [30, -G, 0, 36, ROOF + 0.02, 22], sides: 's', skin: STOCK, stuff: { brick: STOCK, trim: STUCCO, stone: STUCCO, bt: 1 }, plinth: { h: 0.55, out: 0.05, mat: STUCCO, tint: 0.7 }, rustic: { from: 0.57, to: 3.5, mat: STUCCO, tint: 0.85 }, top: { ...cornice, out: 0.42 }, bands: [{ y: 3.5, h: 0.2, out: 0.08 }], window: { head: 'jack', sill: 'stone' }, fake: [{ at: [1.5, 0.9, 1.1, 2.0], blind: 1 }, { at: [4.4, 0.9, 1.1, 2.0] }, { at: [1.5, 4.2, 1.1, 2.3] }, { at: [4.4, 4.2, 1.1, 2.3] }, { at: [1.5, 7.1, 1.0, 1.1] }, { at: [4.4, 7.1, 1.0, 1.1] }], wear: 0.8, pipes: [0.25] },
};
const DOORS = ['painted_door', 'painted_door_c', 'painted_metal_red', 'painted_door_b', 'hull_black', 'painted_metal_blue', 'painted_door_c'], LIT = ['curtain_net#glow0.55', 'curtain_red#glow0.5'];
/** Seven houses opposite, each 6 m wide: the same builder, seven fortunes. */
function terrace(i: number): House {
  const x0 = -6 + i * 6, shut = i === 4, lit = (k: number) => ((i * 7 + k * 5) % 11 === 0 ? { lit: LIT[k % 2] } : (i * 3 + k) % 4 === 0 ? { blind: 0.35 + 0.15 * (k % 4) } : {}), at = (u: number, y: number, w: number, h: number, k: number) => ({ at: [6 - u, y, w, h] as [number, number, number, number], ...(shut && k < 3 ? { kind: 'brick' as const, fill: 'castle_wood_b', depth: 0.05 } : lit(k)) });
  return {
    box: [x0, -0.2, 34.4, x0 + 6, 11.5, 36], sides: 'n', skin: i === 2 ? STUCCO : STOCK, lang: 'en', stuff: { trim: STUCCO, stone: STUCCO, brick: STOCK, bt: [1, 0.72, 1, 0.9, 0.66, 1, 0.82][i], tin: 'painted_metal_grey' }, wear: shut ? 0.8 : 0.35,
    made: [[5, 0.14, 1.0, 2.61]], plinth: { h: 0.62, out: 0.05, mat: STUCCO, tint: 0.75 }, rustic: { from: 0.64, to: 3.55, mat: STUCCO, tint: 0.9 - 0.12 * (i % 3) }, bands: [{ y: 3.55, h: 0.2, out: 0.09 }, { y: 10.1, h: 0.16, out: 0.06 }], top: { kind: 'cornice', out: 0.42, h: 0.4 }, window: { head: i === 2 ? 'frame' : 'jack', sill: 'stone' }, pipes: [0.12],
    fake: [at(3.0, 1.1, 1.05, 1.9, 1), at(5.0, 1.1, 1.05, 1.9, 2), ...[1, 3, 5].flatMap((u, k) => [at(u, 4.25, 1.1, 2.45, 3 + k), at(u, 7.8, 1.05, 1.6, 6 + k)])],
    own: { n: (w) => {
      const { P } = w, d = 5; w.cut(d - 0.5, d + 0.5, 0.14, 2.75); part.streetDoor(P, w.stuff.wall, d - 0.5, d + 0.5, 0.14, 2.75, DOORS[i], { lit: i === 1 || i === 5 }); for (const q of [-1, 1]) { P.pot(STUCCO, P.fine ? [[0.19, 0], [0.19, 0.06], [0.16, 0.1], [0.145, 0.14], [0.125, 2.35], [0.14, 2.38], [0.14, 2.42], [0.19, 2.5], [0.19, 2.56]] : [[0.18, 0], [0.13, 0.15], [0.12, 2.4], [0.18, 2.55]], [d + q * 0.78, 0.3, 0.78], { seg: 18 }); P.block(STUCCO, d + q * 0.78 - 0.13, d + q * 0.78 + 0.13, 0.3, 2.86, 0, 0.05, { ch: 0.006 }); } P.box(STUCCO, [2.0, 0.3, 1.02], [d, 3.01, 0.5], { bevel: 0.012 }); P.box(STUCCO, [2.14, 0.08, 1.1], [d, 3.2, 0.53], { bevel: 0.015 }); if (P.fine) for (let k = 0; k < 18; k++) P.box(STUCCO, [0.055, 0.07, 0.05], [d - 0.95 + k * 0.112, 3.12, 1.02]);
      for (let q = 0; q < 3; q++) P.box('concrete_stained', [2.2 - q * 0.1, 0.11, 1.35 - q * 0.36], [d, 0.055 + q * 0.11, 0.66 - q * 0.18], { bevel: 0.012 });
      if (i !== 2 && i !== 6) part.balcony(P, STUCCO, 0.35, 5.65, 4.12, 0.55, { brackets: 4, h: 0.85 });
      // area railings with spear heads
      const I = 'hull_black'; for (let x = 0.08; x < 3.72; x += P.fine ? 0.13 : 0.4) { P.tube(I, [[x, 0.2, 1.15], [x, 1.28, 1.15]], 0.0085, { seg: 6 }); if (P.fine) P.pot(I, [[0.008, 0], [0.02, 0.03], [0, 0.11]], [x, 1.27, 1.15], { seg: 6 }); } for (const y of [0.32, 1.14]) P.bar(I, [0, y, 1.15], [3.75, y, 1.15], 0.035, 0.012); P.box('concrete_stained', [3.8, 0.2, 0.2], [1.88, 0.1, 1.15], { bevel: 0.01 });
      if (i === 3) part.sign(P, 'en', 'house', 1.95, 3.25, 0.8); if (shut) { part.sign(P, 'en', 'danger', 3.0, 2.0, 0.55, { z: 0.004 }); part.bare(P, 1.9, 1.0, 0.8, 0.5, STOCK, STUCCO, 4); } if (i % 3 === 0) { P.at([0.55, 9.4, 0.1], [0, 0, 0], () => { P.tube('galvanised_b', [[0, -0.4, 0.05], [0, 0.9, 0.05]], 0.016); for (let k = 0; k < 6; k++) P.tube('galvanised_b', [[-0.24 + 0.02 * k, 0.85, 0.02 + k * 0.11], [0.24 - 0.02 * k, 0.85, 0.02 + k * 0.11]], 0.005, { seg: 4 }); P.tube('galvanised_b', [[0, 0.85, 0], [0, 0.85, 0.62]], 0.009, { seg: 5 }); }); part.cable(P, [[0.55, 9.0], [0.55, 6.6], [1.4, 6.6]], {}); }
    } },
    roof: { kind: 'shed', fall: 'n', y: 11.42, rise: 2.5, over: -0.32, cover: 'slate', mat: 'roof_slate_b', face: 'slate_face', ends: ['wall', 'wall'], gutter: false, rafters: false, snow: false },
    crown: (P, k) => { top.stack(P, STOCK, x0 + 0.02, 35.95, 0.62, 1.7, 11.4, 14.4 + 0.2 * (i % 2), { pots: 5, foot: 1.1 }); { const T = 'painted_metal_grey', x1 = x0 + 6; /* lead gutter behind the parapet, turned up under the slates */ P.quad(T, [x1, 11.46, 34.38], [x0, 11.46, 34.38], [x0, 11.46, 34.8], [x1, 11.46, 34.8], { own: true, tint: 0.5 }); P.quad(T, [x1, 11.46, 34.8], [x0, 11.46, 34.8], [x0, 12.08, 34.8], [x1, 12.08, 34.8], { own: true, tint: 0.55 }); } for (const u of i === 6 ? [] : [2.0, 4.2]) { const f = P; f.at([x0 + 6 - u, 11.75, 34.75], [0, Math.PI, 0], () => { f.block('painted_metal_grey', -0.55, 0.55, 0, 1.25, -1.2, 0, { own: true, ch: 0.01, tint: 0.6 }); part.pane(f, PAINT, -0.38, 0.38, 0.12, 1.0, { depth: -0.04, ...(i === 5 && u < 3 ? { lit: LIT[0] } : {}) }); f.block(PAINT, -0.45, 0.45, 1.12, 1.2, 0, 0.06, { own: true, ch: 0.005 }); f.run('painted_metal_grey', [[0.12, 1.25], [0.13, 1.28], [-0.6, 1.36], [-1.3, 1.34]], -0.62, 0.62, 'open', 'open', { own: true, tint: 0.7 }); }); } void k; },
  };
}
for (let i = 0; i < 7; i++) house['terrace' + i] = terrace(i);

/** Beyond the cordon: Alder Mews runs on for three houses each way and ends at a street across. East of it a public house looks down the street, west a carriage arch leads to a mews. s: 1 east, -1 west. */
function streetEnd(b: LevelBuilder, s: 1 | -1) {
  const x0 = s > 0 ? 36 : -6, X = (u: number) => x0 + s * u, lamps = [{ at: [X(20.6), 5.3, 24.4] as [number, number, number], k: 2.4 }, { at: [X(25.6), 5.3, 36.6] as [number, number, number], k: 2.2 }], box = (u0: number, u1: number, z0: number, z1: number, h: number): [number, number, number, number, number, number] => [Math.min(X(u0), X(u1)), -0.2, z0, Math.max(X(u0), X(u1)), h, z1], q = s > 0 ? 0 : 10;
  const D = ['painted_door', 'painted_metal_red', 'hull_black', 'painted_metal_blue', 'painted_door_b'], f = (i: number, top: number, o: Partial<Front> = {}): Front => ({ skin: i % 4 === 2 ? STUCCO : STOCK, trim: STUCCO, top, seed: i + q, door: D[(i + q) % 5], ...o });
  selfLit(b, lamps, (P) => {
    for (let i = 0; i < 3; i++) { townhouse(P, box(i * 6, i * 6 + 6, 34.4, 42, 11.5), 'n', f(i + 1, 11.5)); townhouse(P, box(i * 6, i * 6 + 6, 14.6, 22, i === 1 ? 9.6 : 8.92), 's', f(i + 4, i === 1 ? 9.6 : 8.92, { storeys: i === 1 ? 3 : 2, odds: 0.09 })); }
    // the street across: a terrace that closes the view, its middle house looks down ours
    const side = s > 0 ? 'w' : 'e'; let z = -2; [6, 6, 6.2, 6.2, 9.2, 6.2, 6, 6, 6].forEach((w, i) => { const mid = i === 4, h = mid ? 10.6 : 11 + 0.5 * ((i * 7 + q) % 3); townhouse(P, box(27, 35, z, z + w, h), side, f(i + 7, h, { ...(mid ? { kind: s > 0 ? 'pub' as const : 'arch' as const, skin: s > 0 ? STOCK : STUCCO, base: s > 0 ? 'castle_wood_b' : STUCCO, odds: 0.26, bays: 4 } : {}) })); z += w; });
    // road, pavements with their kerbs, the crown of the crossing a little wet; posts of the two lamps
    const R = 'asphalt_damp', K = 'concrete_stained', flat = (m: string, u0: number, u1: number, za: number, zb: number, y: number) => { const a = Math.min(X(u0), X(u1)), c = Math.max(X(u0), X(u1)); P.quad(m, [a, y, zb], [c, y, zb], [c, y, za], [a, y, za]); }, slab = (u0: number, u1: number, za: number, zb: number) => P.box(K, [Math.abs(u1 - u0), 0.16, zb - za], [X((u0 + u1) / 2), -0.14, (za + zb) / 2], { bevel: 0.02 });
    flat(R, 0, 19.5, 24.6, 33.1, -0.2); flat(R, 19.5, 25.2, -14, 62, -0.2); slab(0, 19.5, 22, 24.6); slab(0, 19.5, 33.1, 34.5); slab(18, 19.5, -14, 22); slab(18, 19.5, 34.4, 62); slab(25.2, 27, -14, 62);
    post(P, X(19.1), -0.06, 24.0, s, 0); post(P, X(26.2), -0.06, 36.6, -s, 0);
  });
}
/** Dark ground under the town: seen from the roof the houses beyond stood in the sky. */
function ground(b: LevelBuilder) {
  selfLit(b, [], (P) => { const g = (xa: number, za: number, xc: number, zc: number) => P.quad('asphalt', [xa, -0.34, zc], [xc, -0.34, zc], [xc, -0.34, za], [xa, -0.34, za], { flat: true }); g(-150, -175, 175, -4.2); g(-150, 36.2, 175, 190); g(-150, -4.2, -6.2, 36.2); g(36.2, -4.2, 175, 36.2); }, { glow: 0.03, air: 0.8, tess: 24 });
}

/** The estates behind: put round the boxes that kit.ts leaves for them. x, z, width, depth, height, balconies, seen from */
const BLOCKS: [number, number, number, number, number, string, string][] = [[-46, -128, 20, 14, 52, 'office_panel', 'se'], [4, -150, 17, 17, 66, 'painted_metal_yellow', 's'], [62, -120, 24, 12, 44, 'concrete_wall_b', 'sw'], [-60, 150, 22, 14, 48, 'painted_metal_red', 'ne'], [30, 165, 18, 18, 72, 'concrete_wall_c', 'n'], [92, 140, 26, 14, 40, 'painted_metal_blue', 'nw'], [132, -10, 14, 26, 50, 'painted_metal_green', 'wsn'], [-118, 30, 14, 24, 46, 'painted_metal_yellow', 'esn']];
export function outsides(b: LevelBuilder) {
  // hours after the rain: the street and the roof are damp, water stands only in the gutters, in the rut of the near lane, and where the roof falls to its outlets
  const W = 'asphalt_damp', L = b.detail.fine ? 'lon_lead' : W; b.skins.push({ min: [-6, -0.21, 22], max: [36, -0.19, 36], mat: W, n: [0, 1, 0] }, { min: [-4, ROOF - 0.01, -4], max: [34, ROOF + 0.01, 22], mat: L, n: [0, 1, 0] }, /* above the neighbours' cornices is sky: without this the street's back wall stood there as two slabs of plaster, eight metres high */ { min: [-6, ROOF + 0.4, 21.9], max: [-4, 18, 22.1], mat: 'none', n: [0, 0, 1] }, { min: [34, ROOF + 0.4, 21.9], max: [36, 18, 22.1], mat: 'none', n: [0, 0, 1] });
  puddle(b, [[-5.5, 24.93], [2.8, 24.93]], -0.2, 0.62, W, { kerb: -1 }); puddle(b, [[11.2, 24.98], [20.6, 24.98]], -0.2, 0.74, W, { kerb: -1, seed: 3 }); puddle(b, [[25.4, 24.9], [35.6, 24.9]], -0.2, 0.55, W, { kerb: -1, seed: 5 });
  puddle(b, [[1.5, 27.9], [5.2, 28.25], [8.6, 28.05]], -0.2, 1.15, W, { seed: 1 }); puddle(b, [[16.4, 28.7], [19.4, 28.95], [23.8, 28.6]], -0.2, 0.95, W, { seed: 8 });
  puddle(b, [[6.5, 21.36], [16.2, 21.36]], ROOF, 0.62, L, { kerb: 1, seed: 2 }); puddle(b, [[24.2, 21.3], [33.5, 21.3]], ROOF, 0.75, L, { kerb: 1, seed: 4 }); puddle(b, [[4.1, 2.2], [5.0, 5.6], [4.6, 9.2]], ROOF, 1.5, L, { seed: 6 }); puddle(b, [[21.6, 13.2], [25.5, 14.1], [29.8, 13.6]], ROOF, 1.7, L, { seed: 9 });
  outside(b, house); const P = new Pen(b.outer, b.outerFlat);
  for (const { x, w, h, e, zc, f, g } of CITY) { // rear slope and party walls of the near roofs
    const S = `roof_slate#glow${g}`, B = `brick_b#glow${g}`, zb = zc - f * 4, a = f > 0 ? x + w : x, c = f > 0 ? x : x + w; P.quad(S, [a, h, zb], [c, h, zb], [c, e, zc], [a, e, zc], { flat: true });
    for (const s of [-1, 1]) { const q = s < 0 ? x + 0.01 : x + w - 0.03, z0 = zc + s * 4, z1 = zc - s * 4; P.poly(B, [[q, h, z0], [q, h, z1], [q, e, zc]], { flat: true }); }
  }
  BLOCKS.forEach(([x, z, w, d, h, panel, sides], i) => far.tower(P, { at: [x, z], w, d, y0: -8, y1: h, kind: i === 4 || i === 2 ? 'grid' : 'flats', bay: i === 4 ? 2.6 : i === 2 ? 2.0 : 3.3, frame: i === 2 ? 'concrete_wall_b' : undefined, sides, panel, seed: i + 3, odds: 0.17, dim: 0.045, out: 0.3, stair: sides[0] as 'n', plant: 'house' }));
  streetEnd(b, 1); streetEnd(b, -1); ground(b);
  // coping on the walls round the leads, and pots in their beds of cement
  const cap = (x0: number, z0: number, x1: number, z1: number, y: number, m = 'concrete_stained') => { const alongX = x1 - x0 > z1 - z0, L = alongX ? x1 - x0 : z1 - z0, n = Math.round(L / 0.9); for (let i = 0; i < n; i++) { const c = (i + 0.5) / n, h = P.h(i, y + x0); P.box(m, alongX ? [L / n - 0.008, 0.075, z1 - z0 + 0.1] : [x1 - x0 + 0.1, 0.075, L / n - 0.008], [alongX ? x0 + L * c : (x0 + x1) / 2, y + 0.037 + 0.004 * h, alongX ? (z0 + z1) / 2 : z0 + L * c], { bevel: 0.012, tint: 0.7 + 0.3 * h, own: true }); } };
  cap(-0.4, -0.34, 30, 0.0, ROOF + 0.8); cap(-0.74, 0, -0.4, 21.7, ROOF + 1.0); cap(30, 0, 30.34, 21.7, ROOF + 0.9);
}
