import type { RoomTable } from '../../core/hd/fitout';
/** A keep that was wired in the thirties and again in the seventies: rubble walls keep their stone foot and get pipes on the surface, the papered rooms have wood along the floor and brass on the wall. */
export default {
  style: 'stone',
  skins: [
    { mat: 'plaster_cracked_b', to: 'plaster_cracked_c', size: 3.4, in: ['landing', 'east lobby', 'musicians'] }, // whole old plaster; where it has come off the brick is laid by fall below, at corners and along the foot
    { mat: 'castle_stone_b', to: 'castle_stone_c', size: 2, in: ['bone crawl'] }, // rubble in pale mortar reads as camouflage from an arm's length; coursed stone does not
    { mat: 'snow_stone', to: 'castle_stone_b', in: ['larder'] }], // the block under the courtyard reaches into the larder with its outer stone; no snow on the hams
  rooms: {
    robing: { style: 'palace', top: 'none', case: 'none', sill: 'none' }, bedchamber: { style: 'palace', top: 'none', case: 'none', sill: 'none' }, library: { style: 'palace', top: 'none', case: 'none', sill: 'none' },
    valet: { style: 'palace', foot: 'board', top: 'none', case: 'none', sill: 'none' },
    landing: { fall: 0.5 }, 'east lobby': { fall: 0.5 }, musicians: { fall: 0.35 },
    crypt: { switch: 'none', supply: 'none' }, chapel: { switch: 'none', supply: 'none', wear: 0.4 }, hall: { supply: 'none', wear: 0.5 },
    boathouse: { style: 'barracks', foot: 'none', case: 'none', sill: 'none', strip: false, wear: 0.4 },
  },
} satisfies RoomTable;
