/** DEAD AIR: how the rooms are fitted out in the realistic picture (docs/HD-ROOMS.md). A showpiece of 1969 above, plain technical floors below.
 *  In public/hd/materials.json `by` turns painted_metal_grey into rig_grey for this mission, the same grey whole and satin: the paint of the other comes off in flakes, and the tower is proud of its stair. */
import type { RoomTable } from '../../core/hd/fitout';
import { N, RI } from './plan';

const corridor = { style: 'office', litter: 0, wear: 0.35 } as const, show = { style: 'hall', switch: 'rocker', switchAt: 1.1, socket: 'flush', wear: 0.2 } as const;
export default {
  style: 'office',
  round: { x: 0, z: 0, r: RI * Math.cos(Math.PI / N) },
  rooms: {
    outside: 'none', porch: 'none', 'lobby door': 'none', vent: 'none', shaft: 'concrete', riser: { style: 'concrete', switch: 'none', socket: 'none' }, 'cable floor': { style: 'concrete', switch: 'none', socket: 'none', foot: 'none' }, stair: { style: 'concrete', wear: 0.7 }, passage: 'concrete',
    'T north': corridor, 'T south': corridor, 'T east': corridor, 'T west': corridor, 'S north': corridor, 'S south': corridor, 'S east': corridor, 'S west': corridor, lift: { style: 'hall', switch: 'none' }, hydrant: 'none', telephone: 'none',
    'transmitter hall': { style: 'steel', wall: 'none', wear: 0.35 }, plant: { style: 'concrete', wall: 'none' }, cupboard: { style: 'tile', wear: 0.8 }, archive: { litter: 0.8, wear: 0.6 }, 'apparatus room': { litter: 0.4 },
    lobby: show, booth: { litter: 0.2, wear: 0.3 }, guardroom: 'barracks', 'green room': { style: 'hall', foot: 'board', switch: 'rocker', switchAt: 1.1, socket: 'flush' }, 'make-up': { wear: 0.25 }, 'control room': { litter: 0.3, wear: 0.3 }, studio: { style: 'office', switch: 'none', guard: false, litter: 0.2, wear: 0.5 },
    "general's room": { style: 'palace', switch: 'rocker', switchAt: 1.1, socket: 'flush', litter: 0.1 }, washroom: 'tile', restaurant: show, kitchen: { style: 'tile', wear: 0.6 },
  },
} satisfies RoomTable;
