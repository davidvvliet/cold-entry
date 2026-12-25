import type { RoomTable } from '../../core/hd/fitout';
import { embassy } from '../../core/hd/rooms_m3';
/** Papers, wear, switches and the ways between the rooms are placed by hand; its joinery is in the mission itself (kit.ts). */
export default { style: 'none', own: (k) => embassy(k.b, k.m) } satisfies RoomTable;
