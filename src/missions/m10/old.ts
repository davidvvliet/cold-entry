/** Realistic picture only: what a hundred and fifty years by the canal did to the plaster behind the scenes. The front of the house (foyer, salon, boxes) stays whole. Called first from own() in hdrooms.ts, so that damp and dirt lie over it. */
import type { V3 } from '../../core/mesh';
import { crumble, lumps, saltLine, seedOf } from '../../core/hd/crumble';
import type { Kit } from '../../core/hd/fitout';
import { fall, mark, on } from '../../core/hd/rooms';
import { inside, reface } from '../../core/hd/repaint';
import type { LmFace } from '../../world/builder';
import { B, C, F, G_, S, U } from './plan';

const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Where the finish of a sound wall goes, and why. x or z: the plane of the wall. at: the middle along it and its height; size: half its width and height; rise: metres up per metre along, on a stair. */
interface Worn { x?: number; z?: number; /** which way the wall looks */ n: 1 | -1; at: [number, number]; size: [number, number]; rise?: number }
const N0 = -8.3, N1 = -11.99, RUN = N0 - N1, /** height of the steps of a flight of the back stair at z; the flights by the west wall climb north, the others south */ west = (z: number, a: number, b: number) => a + (b - a) * (N0 - z) / RUN, east = (z: number, a: number, b: number) => a + (b - a) * (z - N1) / RUN;
const WORN: Worn[] = [
  // damp from the canal comes up at the foot of the walls below: stair, instruments, band room, cloakroom
  { x: -14.4, n: 1, at: [-7.7, U + 0.05], size: [0.85, 0.5] }, { x: -12, n: 1, at: [-12.25, U + 0.05], size: [0.75, 0.5] }, { x: -12, n: 1, at: [-3.6, U + 0.05], size: [0.9, 0.5] }, { z: -1, n: -1, at: [-11.6, U + 0.05], size: [0.5, 0.36] }, { x: 14, n: -1, at: [25.0, C + 0.05], size: [0.95, 0.48] }, { z: 27.4, n: -1, at: [13.75, C + 0.05], size: [0.42, 0.34] },
  // cases scrape along under the handrail: one long place a flight, on one side only
  { x: -13.3, n: -1, at: [-10.2, west(-10.2, U, C) + 0.6], size: [0.8, 0.17], rise: -(C - U) / RUN }, { x: -12.2, n: -1, at: [-9.7, east(-9.7, C, S) + 0.58], size: [0.62, 0.15], rise: (S - C) / RUN }, { x: -14.4, n: 1, at: [-10.7, west(-10.7, S, B) + 0.6], size: [0.75, 0.17], rise: -(B - S) / RUN }, { x: -12.2, n: -1, at: [-10.6, east(-10.6, B, 4.8) + 0.6], size: [0.7, 0.15], rise: (4.8 - B) / RUN }, { x: -13.3, n: -1, at: [-9.9, west(-9.9, 4.8, F) + 0.6], size: [0.6, 0.15], rise: -(F - 4.8) / RUN }, { x: -14.4, n: 1, at: [-9.9, west(-9.9, 8.9, G_) + 0.58], size: [0.8, 0.17], rise: -(G_ - 8.9) / RUN },
  { x: 13.6, n: -1, at: [-1.6, S + (B - S) * 1.8 / 4.4 + 0.6], size: [0.8, 0.17], rise: (B - S) / 4.4 },
  // and knock at the outer corners of the wall between the flights, on the landings
  ...[U, S, 4.8, 8.9].flatMap((y, i): Worn[] => [{ x: i % 2 ? -13.3 : -13.1, n: i % 2 ? -1 : 1, at: [N0, y + 0.42 + 0.1 * i], size: [0.17, 0.42] }, { z: N0, n: 1, at: [i % 2 ? -13.3 : -13.1, y + 0.4 + 0.1 * i], size: [0.12, 0.42] }]),
  ...[B, G_].flatMap((y): Worn[] => [{ x: -13.3, n: -1, at: [N1, y + 0.5], size: [0.16, 0.45] }, { z: N1, n: -1, at: [-13.3, y + 0.5], size: [0.11, 0.42] }]),
  // beside doors, where a foot holds them open and a trolley misses them
  { x: -12.2, n: -1, at: [-7.05, U + 0.3], size: [0.2, 0.42] }, { x: -12.2, n: -1, at: [-8.18, S + 0.25], size: [0.2, 0.34] }, { z: -13, n: 1, at: [-13.86, C + 0.25], size: [0.18, 0.36] }, { x: 12.2, n: 1, at: [-3.86, S + 0.28], size: [0.2, 0.4] }, { z: -8.4, n: -1, at: [-8.82, U + 0.25], size: [0.2, 0.36] }, { z: -6.8, n: 1, at: [-9.78, U + 0.3], size: [0.2, 0.4] }, { x: 9.2, n: 1, at: [25.72, C + 0.3], size: [0.18, 0.4] },
];
const axis = (f: LmFace) => (Math.abs(f.n[0]) > 0.9 ? 0 : 2), list = new Map<LmFace, Worn[]>();
/** The worn places that reach into this face. */
const worn = (f: LmFace) => { let l = list.get(f); if (l) return l; const ax = axis(f), t = 2 - ax, P = [f.a, f.b, f.c, f.d], lo = (i: number) => Math.min(...P.map((p) => p[i])), hi = (i: number) => Math.max(...P.map((p) => p[i])); l = WORN.filter((w) => { const at = ax ? w.z : w.x; if (at === undefined || Math.abs(at - f.a[ax]) > 0.02 || w.n * f.n[ax] < 0) return false; const h = w.size[1] + Math.abs(w.rise ?? 0) * w.size[0]; return w.at[0] + w.size[0] > lo(t) && w.at[0] - w.size[0] < hi(t) && w.at[1] + h > lo(1) && w.at[1] - h < hi(1); }); list.set(f, l); return l; };
/** 1 in the middle of a worn place, 0 at its border, less further out. u as crumble() counts it: to the right as one faces the wall. */
const inOne = (l: Worn[], u: number, y: number) => l.reduce((m, w) => { const sg = w.z !== undefined ? w.n : -w.n, a = (u * sg - w.at[0]) / w.size[0], b = (y - w.at[1] - (w.rise ?? 0) * (u * sg - w.at[0])) / w.size[1]; return Math.max(m, 1 - Math.hypot(a, b)); }, -9), deep = (f: LmFace, u: number, y: number) => inOne(worn(f), u, y);
export function old(k: Kit) {
  list.clear();
  const { b } = k;
  // the boathouse: thin old bricks, and what is left of the lime on them. Water from below has taken it off up to the hip but for a few pieces
  reface(b, 'canal_brick', 'brick_bare', (_, v) => v?.o.name === 'water gate');
  const a = crumble(k, { of: (f, v) => f.mat === 'brick_bare' && v?.o.name === 'water gate', fill: 'lime_old', size: 1.8, edge: 'thick', field: (u, y, s) => y < C + 0.03 ? -1 : lumps(u, y, s, 1.05) - 0.2 + 0.2 * soft(C + 0.2, C + 1.5, y) + 0.06 * soft(C + 2.6, C + 3.4, y),
    bands: [C, C + 0.35, C + 0.75, C + 1.15], shade: (u, y, s) => 1 - 0.55 * soft(1.25, 0.2, (y - C) / wet(u, s)) });
  for (const n of ['back stair', 'pass stair']) reface(b, 'plaster_cracked', 'house_lime', (_, v) => v?.o.name === n); // as pale as before on the whole: what the patches take, the rest gives
  // the stairs and the rooms below: sound walls. The white finish has gone only where something wears it off
  const c = crumble(k, { of: (f, v) => /^(house_lime|plaster_cracked|office_wall_c)/.test(f.mat) && /^(back stair|pass stair|band room|instruments|cloakroom)$/.test(v?.o.name ?? '') && worn(f).length > 0, fill: 'lime_grey', size: 1.6, edge: 'finish', step: 0.034, seed: 3, field: (u, y, s, f) => { const d = deep(f, u, y); return d < -0.5 ? -1 : d + lumps(u, y, s, 0.42) * 0.85; } });
  if (globalThis.location?.search.includes('log')) console.log('crumble', a, c);
  for (const f of b.faces) if (f.mat === 'brick_bare' && Math.abs(f.n[1]) < 0.01 && inside(b, f)?.o.name === 'water gate') { const y = [f.a, f.b, f.c, f.d].map((p) => p[1]); if (Math.abs(Math.min(...y) - C) < 0.05 && Math.max(...y) > C + 1.2) saltLine(k, f, (u) => C + wet(u, seedOf(f))); }
  // twice the undercoat is gone too, down to the brick
  for (const [room, at, d, w] of [['band room', [-9.0, U, -1], 'foot_b', 0.8], ['back stair', [-13.75, U, -7], 'foot_a', 0.8]] as const) { const v = k.room(room), q = k.runs(v, 0.4).find((r) => r.ax === 2 && Math.abs(r.plane - at[2]) < 0.02 && r.u(at as unknown as V3) > 0 && r.u(at as unknown as V3) < r.l); if (q) on(k.m, q, () => fall(k.m, d, q.u(at as unknown as V3), 0.25 * w, w)); }
  // hands beside the ways out of the boathouse
  for (const v of b.vols) if (v.air && v.o.name === 'water gate' && v.max[1] > C + 1) k.runs(v, 1.2).forEach((w, i) => { if (w.l > 0.8) for (const [e, x] of [[w.a, 0.2], [w.b, w.l - 0.2]] as const) if (e !== 'in' && k.clear(w, x, 1.2, 0.3, 0.4, 0.05)) on(k.m, w, () => mark(k.m, 'hands', x, 1.18 + 0.05 * (i % 3), 0.34, 0.46, i % 2 === 0)); });
}
/** How high damp has climbed at this place, above the floor of the boathouse. */
const wet = (u: number, s: number) => 0.62 + 0.55 * lumps(u, 0.5, 91 + s, 2.4);
