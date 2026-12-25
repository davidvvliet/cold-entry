import type { RoomTable } from '../../core/hd/fitout';
export default {
  style: 'office',
  skins: [
    { mat: 'woodchip', size: 0.45 }, // chips of 5 to 10 mm
    { mat: 'garage_wall_stripe', size: [2.6, 2.9], top: -5.1 }, // grey paint to 1.3 m with the red stripe over it, bare concrete above; the picture used to start again at eye height
    { mat: 'tread_plate', size: 0.4 }, { mat: 'tread_plate_b', size: 0.6 }, // bars of 3 cm
    { mat: 'carpet_exec', to: 'carpet_exec_b', in: ['suite'] }, // green to the walnut: with red wool and warm lamps the whole room was one pink
  ],
  rooms: { lobby: 'hall', wc: 'tile', plant: 'concrete', store: 'concrete', goods: 'concrete', garage: 'concrete', ramp: { style: 'concrete', switch: 'none', socket: 'none' }, server: { wear: 0.2, litter: 0 }, corrN: { litter: 0.15 }, corrW: { litter: 0 }, corrS: { litter: 0.3 }, pool: { litter: 0.9 }, archive: { litter: 0.9 }, suite: { style: 'palace', case: 'none', sill: 'none', top: 'cove', switchAt: 1.1, wall: 'panels' }, ante: { foot: 'high', wear: 0.2, litter: 0.15 }, meeting: { foot: 'high', wear: 0.2, litter: 0.2 } },
  own: (k) => { k.b.prop('persian_rug', 5.7, 0, 7.35, 0, { w: 3.4, d: 2.8 }); }, // the empty half of the director's suite
} satisfies RoomTable;
