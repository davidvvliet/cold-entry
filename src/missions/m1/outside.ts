/** THE CHECK-IN from outside: Frankfurt in November 1984 round the 14th floor. City.ts has the streets, 46 m below, and the plain boxes these towers stand over. */
import { Pen, far, outside, part, type House } from '../../world/outside';
import type { LevelBuilder } from '../../world/builder';
import { ROOF } from './shell';
import { PLANTROOM, roofscape } from './roof';
import type { TowerKind, TowerSpec } from '../../world/outside/far';

const LOW = -46;
/** Plan of the old box, top, and what stands there: banks of the seventies in concrete, those of the eighties in glass, offices with ribbon windows, slabs of flats by the river. */
const CITY: [number, number, number, number, number, TowerKind, string, Partial<TowerSpec>][] = [
  [-26, -52, 2, -24, -18, 'ribbon', 'swe', { plant: 'louvres', frame: 'concrete_wall', full: [5] }], [6, -50, 24, -26, -31, 'grid', 'swe', { frame: 'castle_stone', bay: 2.4, odds: 0.1 }],
  [28, -58, 58, -24, -9, 'curtain', 'swe', { plant: 'louvres', odds: 0.2, full: [4, 9] }], [-14, -96, 14, -62, 34, 'grid', 'swe', { plant: 'mast', bay: 2.2, storey: 3.4, frame: 'marble_wall', light: 'cold', lobby: 5, lamp: true, odds: 0.2, full: [7, 15, 16] }],
  [22, -100, 46, -68, 26, 'curtain', 'sw', { plant: 'louvres', bay: 1.3, storey: 3.8, glass: 'leather_brown', light: 'warm', dim: 0.09, lobby: 6, lamp: true, odds: 0.26, full: [11, 16] }], [54, -98, 90, -66, 4, 'ribbon', 'sw', { frame: 'terracotta', storey: 3.1, light: 'warm', odds: 0.16, full: [10] }],
  [-62, -60, -36, -30, 3, 'grid', 'se', { frame: 'castle_stone', bay: 1.9, storey: 3.9, light: 'warm', lobby: 4, odds: 0.18, full: [3] }], [-60, -22, -28, 6, -24, 'ribbon', 'nse', { odds: 0.12 }], [-96, -20, -70, 12, 12, 'flats', 'e', { odds: 0.24, panel: 'painted_metal_blue', stair: 'e' }],
  [-52, -100, -24, -70, 18, 'ribbon', 'se', { plant: 'louvres', frame: 'bathroom_tile', storey: 3.3, light: 'cold', lobby: 4, lamp: true, odds: 0.2, full: [9] }],
  // behind us, over the parapet
  [-70, 60, -38, 90, 9, 'flats', 'ne', { odds: 0.24, panel: 'painted_metal_yellow', stair: 'n' }], [-24, 66, 8, 92, 20, 'grid', 'n', { lamp: true, bay: 2.2, full: [11] }], [20, 58, 46, 84, 11, 'ribbon', 'nw', { full: [13] }], [58, -8, 84, 18, 7, 'curtain', 'w', { odds: 0.2 }], [62, 30, 88, 60, 24, 'ribbon', 'nw', { lamp: true, plant: 'mast', full: [15] }],
];
/** The bank's own house, 1971: precast panels with washed gravel between ribs, one band per storey, aluminium windows. Storeys below ours at 3.6 m. Nothing stands out more than 8 cm where the ledge runs. */
const G = 12.1, row = (n: number, L: number, y: number, s: number) => Array.from({ length: n }, (_, i) => ({ at: [L / n * (i + 0.5), y, L / n - 1.0, 1.4] as [number, number, number, number], kind: 'casement' as const, frame: 'painted_metal_grey', cols: 2, rows: 1, blind: (i * 7 + s * 3) % 5 === 0 ? 0.6 : (i * 5 + s) % 4 === 0 ? 0.25 : 0 }));
const HOUSES: Record<string, House> = {
  bank: {
    box: [0, -G, 0, 40, ROOF, 14.1], sides: 'nw', lang: 'de', stuff: { stone: 'concrete_wall_b', trim: 'concrete_wall_b', tin: 'painted_metal_grey' }, wear: 0.55, splash: false,
    bays: { every: 4, w: 0.34, out: 0.06, mat: 'concrete_wall_b' }, bands: [1.0, 4.6, 8.2, 15.0].map((y) => ({ y, h: 0.26, out: 0.075 })), top: { kind: 'cornice', out: 0.08, h: 0.22 }, window: { head: 'frame', sill: 'sheet' },
    on: { n: { fake: [...row(10, 40, 2.25, 1), ...row(10, 40, 5.85, 2), ...row(10, 40, 9.35, 3).map((q) => ({ ...q, at: [q.at[0], q.at[1], q.at[2], 1.3] as [number, number, number, number] }))] }, w: { fake: [...row(3, 14.1, 9.35, 5)] } },
    own: { n: (w) => { for (const x of [16.4, 25.2, 34.6]) part.louvre(w.P, w.x(x), 14.55, 0.6, 0.3); } },
  },
};
export function outsides(b: LevelBuilder) {
  roofscape(b); outside(b, { ...HOUSES, plant: PLANTROOM });
  const P = new Pen(b.outer, b.outerFlat);
  CITY.forEach(([x0, z0, x1, z1, y1, kind, sides, o], i) => far.tower(P, { at: [(x0 + x1) / 2, (z0 + z1) / 2], w: x1 - x0, d: z1 - z0, y0: LOW, y1, kind, sides, seed: i * 1.7 + 2, dim: 0.05, odds: 0.18, plant: 'house', ...o }));
  // the storeys of our own house below the modelled wall, and the neighbour over the ramp
  far.tower(P, { at: [20, 7.05], w: 40, d: 14.1, y0: LOW, y1: -G - 0.9, kind: 'grid', sides: 'nw', seed: 31, dim: 0.05, bay: 2, storey: 3.6, odds: 0.1, frame: 'concrete_wall_b', plant: 'none', out: 0.02 });
  // (its front ends 2.1 m before our corner: there the garage's exhaust duct comes through a blank strip of wall, city.ts)
  far.tower(P, { at: [-16.05, 28.06], w: 27.9, d: 27.88, y0: LOW, y1: 1.3, kind: 'ribbon', sides: 'nw', seed: 12, dim: 0.05, odds: 0.14, frame: 'concrete_wall_c', plant: 'none', out: 0.04 });
  far.skyline(P, { at: [20, 7], r: 150, from: -180, to: 180, y0: LOW - 32, street: LOW, lo: -24, hi: 6, seed: 5 });
  // names in glass tubes on two roofs; both firms are invented
  P.at([-52, 0, -70], [0, 0, 0], () => far.neon(P, 'INTERKOM', 14, 20.2, 3, 'plastic_cream#glow1.7', 0.5, 1.7)); P.at([28, 0, -24], [0, 0, 0], () => far.neon(P, 'VELMIRA', 13, -7.2, 1.9, 'lamp_panel_on#glow1.3'));
  far.crane(P, 72, -44, LOW, 17, 205);
  // haze: the street lamps light it from below, so the far rows stand paler than the near ones
  const haze = (x0: number, x1: number, z: number, y0: number, y1: number, tint: number) => b.outerFlat.quad('glow_sodium#add', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { uv: [[0, 0.5], [1, 0.5], [1, 1], [0, 1]], tint });
  haze(-90, 100, -61, LOW, 6, 0.22); haze(-80, 90, -104, LOW, 30, 0.35); haze(-60, 80, -22, LOW, -14, 0.14);
}
