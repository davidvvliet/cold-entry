/** Which mission fits out its rooms how. A new mission: write src/missions/mN/hdrooms.ts and add its line here (docs/HD-ROOMS.md). */
import type { RoomTable } from './fitout';
import m1 from '../../missions/m1/hdrooms';
import m2 from '../../missions/m2/hdrooms';
import m3 from '../../missions/m3/hdrooms';
import m4 from '../../missions/m4/hdrooms';
import m5 from '../../missions/m5/hdrooms';
import m6 from '../../missions/m6/hdrooms';
import m7 from '../../missions/m7/hdrooms';
import m8 from '../../missions/m8/hdrooms';
import m9 from '../../missions/m9/hdrooms';
import m10 from '../../missions/m10/hdrooms';
import m11 from '../../missions/m11/hdrooms';

const TABLES: Record<string, RoomTable> = { m1_checkin: m1, m2_thunder: m2, m3_embassy: m3, m4_pen: m4, m5_castle: m5, m6_express: m6, m7_deadair: m7, m8_highwater: m8, m9_flashpoint: m9, m10_thirdact: m10, m11_cabin: m11 };
export function tableOf(mission: string): RoomTable | null { const t = TABLES[mission]; if (!t && /^m\d/.test(mission)) console.warn(`${mission} has no table in src/core/hd/roomtables.ts: its rooms stay bare in the realistic picture`); return t ?? null; }
