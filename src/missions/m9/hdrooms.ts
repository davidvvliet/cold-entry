import type { Kit, RoomTable } from '../../core/hd/fitout';
import type { V3 } from '../../core/mesh';
import { cableLadder, pipe, Plating, steelLeaf, stringers, type Word } from '../../core/hd/plating';
import { A, C } from './plan';
import { GREEN, GY, LOW, PAINT, PIPE, RU, Y } from './kit';

/** What a yard welds in and nobody would model for the small picture: ribs in the plates, cables on ladders, lines with flanges, dogs on the doors, stencils. */
function own(k: Kit) {
  const P = new Plating(k), say = (room: string, t: Word, near: V3, h: number, tint?: number, z?: number) => P.write(k.room(room), t, near, h, tint, z);
  P.spare([18.4, 12.6, 8.14], 0.9, 1.2); // the flame lamp that is hung when the mission starts
  // lettering first: ribs keep clear of it
  say('mud pits', 'pit1', [24.5, A + 1.95, 1], 0.13); say('mud pits', 'pit2', [30, A + 1.95, 1], 0.13); say('mud pits', 'mud', [32.5, A + 1.95, 8.6], 0.075); say('mud pumps', 'mud', [24.4, A + 1.95, 20], 0.08); say('mud pumps', 'ears', [22, A + 1.7, 17], 0.065); say('shale shakers', 'wash', [14.6, A + 1.95, 7], 0.075);
  say('generator room', 'volts', [39, A + 1.95, 15.6], 0.085); say('generator room', 'ears', [33, A + 1.75, 16.2], 0.065); say('fan room', 'clear', [35, A + 1.95, 9.2], 0.08); say('moon pool', 'swl', [14, A + 3.4, 8], 0.16); say('moon pool', 'watertight', [17, A + 2.28, 20], 0.06); say('store', 'clear', [7.4, A + 1.9, 17], 0.07); say('doghouse', 'head', [22.8, 21, 11.4], 0.06);
  for (const [r, n] of [['mud pits', 24], ['mud pumps', 24], ['generator room', 36], ['fan room', 36], ['shale shakers', 9], ['machine corridor', 3], ['moon pool', 9]] as const) P.frames(k.room(r), 2.13, 0.055, n, 3);
  for (const n of ['shale shakers', 'mud pits', 'mud pumps', 'fan room', 'generator room']) { const v = k.room(n); P.swages(v, 1.3, 2.3); P.swages(v, 2.76, 3.42); P.swages(v, 0.18, 0.92, { mat: LOW, base: 0.014 }); }
  for (const n of ['machine corridor', 'store', 'drying room', 'doghouse', 'west stair']) { const v = k.room(n), H = v.max[1] - v.min[1]; P.swages(v, 1.32, Math.min(H - 0.12, 2.75)); if (H > 4) P.swages(v, 3.0, H - 0.2); P.swages(v, 0.18, 1.1, { mat: LOW, base: 0.014 }); }
  k.m.box(LOW, [2.2, 1.2, 0.014], [2.1, A + 0.6, 15.307]); k.m.box('hull_black', [2.2, 0.055, 0.024], [2.1, A + 1.2075, 15.312]); // the west stair's blind end is a block put in later, which the band of green in plant.ts passes by
  stringers(k, k.room('moon pool'), [3.2, 4.7, 6.2], 0.75, PAINT);
  // under the beams: power on one side, what the rig drinks and burns on the other
  const top = (n: string) => { const v = k.room(n); return v.max[1] - v.min[1]; };
  const wires = (n: string, off: number, seed: number, w = 0.3, y = top(n) - 0.36, a?: 'x' | 'z') => P.overhead(k.room(n), y, off, w / 2 + 0.06, (m, l, e, up) => cableLadder(m, l, e, up, { w, seed }), a);
  const line = (n: string, off: number, r: number, mat: string, band: string, name: Word, o: { back?: boolean; y?: number; a?: 'x' | 'z' } = {}) => P.overhead(k.room(n), o.y ?? top(n) - 0.34 - r, off, r + 0.05, (m, l, e, up) => pipe(m, l, e, up, { r, mat, band, name, back: o.back, ink: mat === PAINT ? 0.1 : 0.95 }), o.a);
  wires('shale shakers', -0.7, 3); wires('mud pits', -1.1, 5, 0.4); wires('mud pumps', -1.1, 7, 0.4); wires('fan room', -0.8, 9); wires('generator room', -0.8, 11, 0.45); wires('machine corridor', -0.55, 13, 0.3);
  line('shale shakers', 1.5, 0.11, PIPE, Y, 'mud'); line('mud pits', 2.4, 0.11, PIPE, Y, 'mud'); line('mud pits', -2.6, 0.075, PAINT, GREEN, 'sea', { back: true }); line('mud pumps', 2.2, 0.13, PIPE, Y, 'mud', { back: true }); line('generator room', 1.4, 0.05, PAINT, RU, 'diesel'); line('fan room', 1.5, 0.05, PAINT, GREEN, 'air'); line('machine corridor', 0.5, 0.07, PAINT, GREEN, 'sea');
  // where people live: a rail for the hand on both sides
  for (const v of k.rooms()) if (/^quarters (corridor|stair)$/.test(v.o.name ?? '')) P.grab(v);
  // doors of the machine deck and the way out to the weather
  for (const d of k.b.doors) if (d.mat.startsWith('door_steel') || d.mat.startsWith('rig_door')) steelLeaf(k, d, GY, { text: d.pos[1] < C && !d.glass ? 'watertight' : undefined });
}
/** The machine rooms carry their frames, beams, pipes and lamps in both pictures (plant.ts), so the table only adds feet, switches and wear there; the quarters are fitted out like a ship's offices. */
const quarters = { style: 'office', wear: 0.55 } as const;
export default {
  own,
  style: 'steel',
  rooms: { 'quarters corridor': quarters, cinema: quarters, mess: quarters, cabin: quarters, 'radio room': quarters, 'control room': quarters, galley: 'tile' },
} satisfies RoomTable;
