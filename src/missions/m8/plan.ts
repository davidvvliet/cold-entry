/**
 * Mission 8: HIGH WATER. The dam of Agua Honda, republic of Valcora, 19 August 1983, 22:40, the rains.
 *
 * THE IDEA. The water is the lift. Drain gallery, shaft, cells, turbine hall and the galleries above are one connected vessel with ONE level.
 * Gauges on every wall read metres above the drain; metres are also the height y of this map. Four marks: 0, 3, 7, 11. Every wheel moves the level between two of them.
 *
 * PLAN  x east, z south, y up. Dam z -3.2 to 3.2 from west to east, lake in the north, turbine hall in the south, spillway in the east.
 *  y 0   GALLERY  outfall (14.9, 21.4) in the spillway basin, west, north along x 11.5, west along z 0.3 to the stairs of the cells. SHAFT 2.4 x 2.2 at (9.8, -1.9), y 0 to 12
 *  y 2   CELLS    three in the north, one in the south of a corridor along z 8; the warder's room; STAIRWELL (-10.8, 5) y 2 to 12, landings south 2, 6, 10 and north 4, 8, 12
 *  y 4   HALL     x -8 to 9.4, z 5 to 19.4, its floor 8 m under the terrace, up to 15.4: brick, tall windows from 12.4 above every flood level, crane on rails at 11.9; PIT with the turbine down to 1.2; lower VALVE ROOM; passage east to the FOOTBRIDGE over the basin
 *  y 8   WALK round the hall, CONTROL ROOM with the board, upper VALVE ROOM, MIDDLE GALLERY to the shaft
 *  y 12  CREST road, GATEHOUSE in the east, the colonel's VILLA with its veranda in the west. LAKE BED y 5 with the CHURCH
 *
 * WHEELS  drain: 0 or 3 (in the valve house by the river, and at the foot of the shaft). Lower valve room: 3 or 7. Upper valve room: 7 or 11. Gatehouse: the lake 11 or 5; the gates.
 * LEVELS  0  gallery dry, outfall open, the cells can be opened           3  (start) gallery full, cells waist-deep and held shut by the water, shaft floats him to the crawlway into the lower valve room
 *         7  hall 3 m under water, generator dead, men on the walk, cells full to the roof     11  walk and control room under water, everybody up on the crest, shaft floats him into the gatehouse
 * WHY IT STANDS  Built 1938 to 1941 by the province, straight concrete gravity dam in 4.6 m blocks. The lake enters by the intake tower under the gatehouse (trash rack, sluice, drop shaft). Seepage runs through the
 *         galleries to the outfall flap. The turbine sits in the pit, its penstock cast into the dam. Spillway with ogee crest, three piers, two lift gates. The gates in the shaft are what lets the seepage galleries be drowned: the army asked for that.
 *         lake 5: church and bed dry; the colonel goes down to look at the village he was born in
 */
import type { V3 } from '../../core/mesh';

/** Painted marks and where the water really stands: a hand under the edges it lifts to. */
export type Mark = 0 | 3 | 7 | 11;
export const MARKS: Mark[] = [0, 3, 7, 11];
export const Y: Record<Mark, number> = { 0: 0.07, 3: 3.0, 7: 7.2, 11: 11.2 };
export const LAKE_HIGH = 11.3, LAKE_LOW = 4.93, RIVER = -0.14;
/** Metres a second inside, and for the lake. */
export const RATE = 0.3, LAKE_RATE = 0.42;
/** Water over this in the cells drowns people who cannot get out. */ export const CELL_TOP = 4.0;

/** The inside of the dam: everything in this box below y 12 is one vessel. */
export const inWorks = (x: number, y: number, z: number) => x > -24 && x < 14.93 && z > -3.19 && z < 23 && y < 11.99;
export const inLake = (x: number, y: number, z: number) => z < -3.19 && y < 11.99 && x < 23;
export const inBasin = (x: number, y: number, z: number) => x >= 14.93 && z > 14.9 && y < 3;
export const inApron = (x: number, y: number, z: number) => x >= 14.93 && z > -1.7 && z <= 14.9 && y < 11.5;

/** Profile of the spillway from the sill to the lip: z, y. A drop of water leaving the sill would fly this curve; the concrete lies just under it. */
export const OGEE: [number, number][] = [[4, 8], [5.4, 7.78], [6.8, 7.1], [8.4, 6.0], [10.4, 4.5], [12, 3.5], [13.4, 2.9], [15, 2.6]];
/** Middle of the shaft. */ export const SHAFT: V3 = [9.8, 0, -1.9];
export type WheelId = 'river' | 'foot' | 'lower' | 'upper';
/** Hand wheels: centre of the rim, the side they are turned from (degrees, 0 = south of it), the two marks. `look`: where the man who is sent to see stands. */
export const WHEELS: { id: WheelId; pos: V3; yaw: number; a: Mark; b: Mark; name: string }[] = [
  { id: 'river', pos: [15.55, 1.2, 25.6], yaw: 90, a: 0, b: 3, name: 'drain' },
  { id: 'foot', pos: [8.05, 1.0, -0.1], yaw: 0, a: 0, b: 3, name: 'drain' },
  { id: 'lower', pos: [5.4, 5.0, 2.15], yaw: 0, a: 3, b: 7, name: 'lower inlet' },
  { id: 'upper', pos: [2.55, 9.0, 2.9], yaw: 90, a: 7, b: 11, name: 'upper inlet' },
];
export const OUTLET: V3 = [10.6, 13.05, -2.55], GATES: V3 = [13.2, 13.05, -2.55];
/** Outside the breach in the east wall of the church, on the bed: at the edge of the lake's floodlight, in full view of the winch and clear of every rail. */ export const BREACH: V3 = [-0.8, 5, -19.4]; /** Seconds the colonel keeps his head up there once he has lost the ground. */ export const HOLDS = 12;
export const LAUNCH: V3 = [19, 8, 1.2];
/** Doors of the cells: middle of the leaf, who sits behind. */
export const CELLS: { id: string; x: number; z: number; n: number }[] = [{ id: 'cell1', x: -21.1, z: 6.9, n: 2 }, { id: 'cell2', x: -18.3, z: 6.9, n: 1 }, { id: 'cell3', x: -15.5, z: 6.9, n: 2 }];
