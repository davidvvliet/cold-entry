import type { RoomTable } from '../../core/hd/fitout';
/** The machine rooms carry their frames, beams, pipes and lamps in both pictures (plant.ts), so the table only adds feet, switches and wear there; the quarters are fitted out like a ship's offices. */
const quarters = { style: 'office', wear: 0.55 } as const;
export default {
  style: 'steel',
  rooms: { 'quarters corridor': quarters, cinema: quarters, mess: quarters, cabin: quarters, 'radio room': quarters, 'control room': quarters, galley: 'tile' },
} satisfies RoomTable;
