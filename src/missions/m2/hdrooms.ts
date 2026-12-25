import type { RoomTable } from '../../core/hd/fitout';
import { thunder } from '../../core/hd/rooms';
/** Made by hand before there was a system; nothing of the system is added. */
export default { style: 'none', own: (k) => thunder(k.b, k.m) } satisfies RoomTable;
