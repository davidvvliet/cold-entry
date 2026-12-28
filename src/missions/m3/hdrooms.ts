import type { RoomTable } from '../../core/hd/fitout';
import { crumble, lumps } from '../../core/hd/crumble';
import { reface } from '../../core/hd/repaint';
import { embassy } from '../../core/hd/rooms_m3';
/** Nobody has plastered the closet behind the mirror since 1920: the lime comes off the bricks in islands, more of it low down. Before all else, so that marks lie over it. */
const closet: NonNullable<RoomTable['own']> = (k) => {
  reface(k.b, 'plaster_cracked_b', 'brick_stock', () => true);
  crumble(k, { of: (f) => f.mat === 'brick_stock', fill: 'lon_plaster', size: 3, edge: 'thick', seed: 7, field: (u, y, s) => lumps(u, y, s, 0.72) + 0.12 + 0.1 * Math.min(1, Math.max(0, (y - 4.4) / 1.6)), shade: () => 0.84 });
};
/** Papers, wear, switches and the ways between the rooms are placed by hand; its joinery is in the mission itself (kit.ts). */
export default { style: 'none', own: (k) => { closet(k); embassy(k.b, k.m); } } satisfies RoomTable;
