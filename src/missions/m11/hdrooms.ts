import type { RoomEntry, RoomTable } from '../../core/hd/fitout';

/** The hold, the crawls and the wells carry ribs, quilts, frames and pipes of their own in both pictures: nothing is added there. What a yard fits where people live and work: kick plates, angles, a switch by the door, steel on the steps. */
const bare: RoomEntry = 'none';
export default {
  style: 'none',
  rooms: {
    fore: bare, aft: bare, tail: bare, keel: bare, spine: bare, well_l: bare, well_r: bare, cabin: bare,
    crew: { style: 'train', top: 'none', switch: 'toggle', switchAt: 1.3, sill: 'none', wear: 0.55 },
    toilet: { style: 'train', foot: 'cove', top: 'none', switch: 'none', sill: 'none', wear: 0.6 },
    flightdeck: { style: 'train', foot: 'kick', top: 'none', switch: 'none', sill: 'none', strip: false, wear: 0.6 },
    plant: { style: 'steel', top: 'none', supply: 'conduit', switch: 'sealed', socket: 'none', wall: 'none', sill: 'none', wear: 0.8 },
    front: bare, // its angle iron would stand in the lower door of the stair
    lock: { style: 'steel', foot: 'none', case: 'none', top: 'none', supply: 'none', switch: 'none', socket: 'none', wall: 'none', sill: 'none', nosing: 'steel', wear: 0.7 },
  },
} satisfies RoomTable;
