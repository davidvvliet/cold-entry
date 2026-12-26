/**
 * Mission 10: THE THIRD ACT. Teatro San Zenobio, Venice, carnival, February 1986. In box 14 sits General Sarkany.
 *
 * THE IDEA. Two thousand people are in the house: to be seen is not the trouble, to be out of place is. Clothes let you pass where such a man belongs,
 * behaviour has to fit, and everybody has somebody who knows him better. The opera runs by the clock. The rule itself is in belong.ts.
 *
 * PLAN (x east, z south; the stage is in the north, the origin is the middle of the curtain line)
 *   y -3.6 U   TRAP ROOM under the stage | west: band room (south), passage, instrument store (north) | pit corridor to the PIT | east: arms store | crawl from the corridor south to the pantry
 *   y -1.2 C   north: WATER GATE hall with the gondola | PARTERRE | south: FOYER, west of it the PANTRY (waiters' stair), east the CLOAKROOM
 *   y  0   S   STAGE 24 x 12, opening 10 x 5.8 | behind it, north-east, the DOCK
 *   y  2.6 B   north: WARDROBE over the water gate | BOX CORRIDOR in a U round twenty boxes | south: SALON over the foyer, west of it the SERVING ROOM
 *   y  7.0 F   fly galleries west and east, bridge along the back wall
 *   y 10.8 G   gridiron, and through the proscenium wall the WINCH ROOM over the auditorium
 *   Service stair (outside the west wall of the stage) joins U, C, S, B, F and G. Grand stair foyer to salon. Pass stair from the east side of the stage to the box corridor.
 *
 * ROOM NAMES are the names of the air boxes; surfaces for the realistic picture go by them:
 *   'water gate' canal_brick, canal_steps | 'canal' water | 'dock' stage_black | 'stage' stage_black, stage_boards | 'gridiron', 'winch room' gridiron | 'trap room', 'understage', 'arms store', 'instruments' stage_black
 *   'band room', 'wardrobe', 'pantry', 'serving' plain plaster | 'pit' stage_black | 'auditorium' opera_damask, opera_gilt, opera_velvet, opera_ceiling | 'box corridor', 'salon' opera_damask over opera_stucco, opera_terrazzo | 'foyer' opera_stucco, marble, opera_terrazzo
 *
 * CLOTHES lie in: water gate (stagehand), band room (tails), pantry (waiter), cloakroom and wardrobe (cloak and mask).
 * TIMETABLE, seconds from 22:59:00: see `CUE`.
 */
import type { V3 } from '../../core/mesh';

export const U = -3.6, C = -1.2, S = 0, B = 2.6, T3 = 5.4, T4 = 8.0, F = 7.0, G_ = 10.8;
/** What happens when. The stage manager's score says the same. */
export const CUE = {
  toBar: 30, fromBar: 126, dark: 150, thunder: [180, 216, 252], black: 272, fetch: 184, /** the stage manager is back at her desk */ fetched: 236, aria: 285, leave: 298, applause: 308, change: 316, check: 328, throne: 358, ball: 370, zen: 374, zenBack: 422,
  take: 434, shot: 464, trap: 475, curtain: 496, calls: 544, boat: 608,
};
export const T0 = 22 * 3600 + 59 * 60;
export const clock = (t: number) => { const s = Math.floor(T0 + t), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };

/** The horseshoe: front edge of the boxes. Boxes 1 to 5 west, 6 to 15 round the back, 16 to 20 east. */
export const HZ = 9.0, HX = 7.4, HR = 8.0, Z0 = 0.5, AX = 9.4, AZ = 19;
/** Boundary between box i and i+1 (0 to 20): front point, and the point on the wall behind. */
export function edge(i: number): { f: [number, number]; q: [number, number] } {
  if (i <= 5) { const z = Z0 + (HZ - Z0) * i / 5; return { f: [-HX, z], q: [-AX, z] }; }
  if (i >= 15) { const z = Z0 + (HZ - Z0) * (20 - i) / 5; return { f: [HX, z], q: [AX, z] }; }
  const a = (i - 5) * Math.PI / 10, dx = -Math.cos(a), dz = Math.sin(a), k = Math.min(AX / Math.max(1e-6, Math.abs(dx)), (AZ - HZ) / dz);
  return { f: [dx * HX, HZ + dz * HR], q: [dx * k, HZ + dz * k] };
}
/** Middle of box n (1 to 20): `t` 0 at the front edge, 1 at the wall. */
export function box(n: number, t: number): [number, number] { const a = edge(n - 1), b = edge(n); return [(a.f[0] + b.f[0]) / 2 * (1 - t) + (a.q[0] + b.q[0]) / 2 * t, (a.f[1] + b.f[1]) / 2 * (1 - t) + (a.q[1] + b.q[1]) / 2 * t]; }
/** Boxes with a real door: who has it, and where the door is. The others are locked. */
export const DOORS: { n: number; axis: 'x' | 'z'; at: [number, number] }[] = [{ n: 4, axis: 'z', at: [-9.5, 6.45] }, { n: 7, axis: 'z', at: [-9.5, 13.9] }, { n: 12, axis: 'x', at: [5.2, 19.1] }, { n: 14, axis: 'z', at: [9.5, 13.9] }, { n: 15, axis: 'z', at: [9.5, 10.6] }];

export const START: V3 = [-13.4, C, -23.0];
export const TRAP: V3 = [0, S, -6.0];
/** Things the player works with. */
export const LOCKER: V3 = [-14.1, C, -18.2], TAILS: V3 = [-9.5, U, -1.35], JACKETS: V3 = [-13.6, C, 21.7], CLOAKS: V3 = [13.6, C, 23.4], CLOAKS2: V3 = [-14.0, B, -21.6];
/** His overcoat, and the microphone on the stage manager's desk. */
export const COAT: V3 = [13.3, C + 1.3, 26.7], MIC: V3 = [-7.05, S + 1.12, -1.75];
/** A stool at the rail of the west gallery. */
export const STOOL: V3 = [-10.75, F, -7.9];
/** The flyman's opera glasses, on a cord over the rail beside the stool: he watches the stage for his cues. */
export const GLASSES: V3 = [-9.95, F + 0.685, -8.35];
export const TABLE: V3 = [8.6, S, -2.4], LINE: V3 = [-10.05, F, -6.0], DESK: V3 = [-7.6, S, -1.7], TRAY: V3 = [-10.9, B, 29.4], ROSE: V3 = [0, G_, 9.6], GONDOLA: V3 = [-6.6, -1.75, -22.3], BLANKS: V3 = [9.2, U, -1.5];

/** Middles of the seat rows of the parterre, five seats each, two blocks and an aisle between them. */
export const STALLS: [number, number][] = []; for (let z = 4.7; z < 15.4; z += 0.95) { const half = (z < HZ ? HX : HX * Math.sqrt(1 - ((z - HZ) / HR) ** 2)) - 0.75; for (let x = 2.3; x + 1.3 < half; x += 2.62) STALLS.push([x, z], [-x, z]); }
