import type { RoomTable } from '../../core/hd/fitout';
export default {
  style: 'office',
  skins: [
    { mat: 'woodchip', size: 0.45 }, // chips of 5 to 10 mm
    { mat: 'tread_plate', size: 0.4 }, { mat: 'tread_plate_b', size: 0.6 }, // bars of 3 cm
    { mat: 'carpet_exec', to: 'carpet_exec_b', in: ['suite'] }, // green to the walnut: with red wool and warm lamps the whole room was one pink
  ],
  rooms: { lobby: 'hall', wc: 'tile', plant: 'concrete', store: 'concrete', goods: 'concrete', garage: 'concrete', ramp: { style: 'concrete', switch: 'none', socket: 'none' }, server: { wear: 0.2 }, suite: { style: 'palace', case: 'none', sill: 'none', top: 'cove', switchAt: 1.1, wall: 'panels' }, ante: { foot: 'high', wear: 0.2 }, meeting: { foot: 'high', wear: 0.2 } },
} satisfies RoomTable;
