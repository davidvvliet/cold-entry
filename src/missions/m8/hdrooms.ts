/** HIGH WATER: how the rooms are fitted out in the realistic picture (docs/HD-ROOMS.md). A dam of 1941 in bare concrete that is drowned again and again; a machine hall with a tiled foot; the colonel's villa above. */
import type { Kit, Parts, RoomTable } from '../../core/hd/fitout';
import { cutOut, whole } from '../../core/hd/repaint';

/** What stands under water twice a week has no sockets, no switches and nothing on the floor that could rot. */
const drowned: Partial<Parts> = { switch: 'none', socket: 'none', supply: 'none', strip: false, litter: 0 }, works: Partial<Parts> = { litter: 0, strip: false, nosing: 'steel' };
/** Puddles whole, to their own ragged edge: they were cut off in a straight line. */
function own(k: Kit) {
  whole(k.b.detail, 'm8_puddle#blend#two');
  // the strip of plaster at x -23.6 on the lake side of the villa ran down through the study's window: it stops at the lintel and goes on under the sill
  cutOut(k.b.detail, (p, mat) => mat.startsWith('plaster_cracked_b') && Math.abs(p[0] + 23.6) < 0.2 && Math.abs(p[2] + 10.62) < 0.1); for (const [y0, y1] of [[12, 12.84], [14.46, 15.4]]) k.m.box('plaster_cracked_b', [0.3, y1 - y0, 0.12], [-23.6, (y0 + y1) / 2, -10.62]);
}
export default {
  own,
  style: 'concrete',
  skins: [{ mat: 'plaster_cracked_c', size: 3.4 }], // whole old plaster at its true size
  rooms: {
    gallery: { style: 'concrete', ...drowned, wall: 'shutter' }, gallery_upper: { style: 'concrete', ...drowned, supply: 'conduit' }, shaft: { style: 'concrete', ...drowned, foot: 'none' }, outfall: { style: 'concrete', ...drowned }, cellstair: { style: 'concrete', ...drowned },
    cells: { style: 'stone', ...drowned }, cell: { style: 'stone', ...drowned }, warder: { style: 'barracks', litter: 0, supply: 'conduit' }, stairwell: { style: 'concrete', ...works },
    valves_lower: { style: 'steel', wall: 'none', ...works }, valves_upper: { style: 'steel', wall: 'none', ...works }, passage_lower: { style: 'steel', wall: 'none', supply: 'conduit', ...works }, passage_upper: { style: 'steel', wall: 'none', supply: 'conduit', ...works }, passage_east: { style: 'steel', wall: 'none', supply: 'conduit', ...works },
    hall: { style: 'steel', wall: 'none', foot: 'none', top: 'none', supply: 'none', switch: 'none', socket: 'none', wear: 0.6 }, pit: { style: 'concrete', ...drowned, foot: 'none' },
    control: { style: 'office', litter: 0.5, wear: 0.4 }, gatehouse: { style: 'barracks', litter: 0, wear: 0.7 }, valvehouse: { style: 'stone', socket: 'none' },
    salon: { style: 'palace', wear: 0.2 }, study: { style: 'palace', wear: 0.25, litter: 0.15 }, vestibule: { style: 'palace', wear: 0.35 }, bedroom: { style: 'palace', wear: 0.25 },
    nave: { style: 'stone', ...drowned, nosing: 'worn' }, porch: { style: 'stone', ...drowned }, belfry: { style: 'stone', ...drowned },
  },
} satisfies RoomTable;
