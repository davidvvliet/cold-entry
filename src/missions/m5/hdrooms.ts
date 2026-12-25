import type { RoomTable } from '../../core/hd/fitout';
/** A keep that was wired in the thirties and again in the seventies: rubble walls keep their stone foot and get pipes on the surface, the papered rooms have wood along the floor and brass on the wall. */
export default {
  style: 'stone',
  rooms: {
    robing: { style: 'palace', top: 'none', case: 'none', sill: 'none' }, bedchamber: { style: 'palace', top: 'none', case: 'none', sill: 'none' }, library: { style: 'palace', top: 'none', case: 'none', sill: 'none' },
    valet: { style: 'palace', foot: 'board', top: 'none', case: 'none', sill: 'none' },
    crypt: { switch: 'none', supply: 'none' }, chapel: { switch: 'none', supply: 'none', wear: 0.4 }, hall: { supply: 'none', wear: 0.5 },
    boathouse: { style: 'barracks', foot: 'none', case: 'none', sill: 'none', strip: false, wear: 0.4 },
  },
} satisfies RoomTable;
