/**
 * Mission 7: DEAD AIR. Television tower of the Moravan capital, 9 March 1989, 05:10. At six a coup is read out from Studio 2.
 *
 * THE IDEA. Six cameras watch the corridors, and the men watch the monitors, not the doors. But this is a television station: what a monitor shows
 * is only what is plugged into it. In the apparatus room are three recorders and a patch bay. Record a quiet corridor, plug the tape into the guards' desks,
 * and walk through while they look at an empty floor. What gives a tape away: the clock in the picture, a colleague who turns his key there and is not to be seen,
 * a man who walks by twice, a loop that is too short.
 *
 * PLAN. Origin: the middle of the tower, x east, z south, y up. Round pod, outside radius 14.3, inside 13.5. Core 8.5 x 8.5 with stair (south), lift (north-east), cable riser (north-west).
 * Round the core on two floors runs a square corridor, 2 m wide.
 *
 *   y -7.6  landing in the open shaft: START. South of it the lamp niche: a passage through the cone to the floodlights, the city below it (NICHE in build.ts). Stair to y -4.2, ladder into the cable floor (y -1.55, 1.1 m high)
 *   T  y 0    north TRANSMITTER HALL | east APPARATUS ROOM (recorders, patch bay) | south TAPE ARCHIVE with the locked cage | west PLANT (switchboard, fans)
 *             south-east passage to the outside ledge, where the engineer smokes; the ledge runs round the south side to the outside stair in the west
 *   S  y 4.4  north LOBBY with the glass BOOTH of the duty officer | north-west GUARDROOM | north-east GREEN ROOM | east MAKE-UP, CONTROL ROOM (window to the studio)
 *             south STUDIO 2 | west THE GENERAL'S ROOM with a balcony door to the outside stair | WASHROOM
 *   R  y 8.8  RESTAURANT, a full ring of windows over the fog, chairs on the tables; bar and kitchen round the core
 *   P  y 12.8 AERIAL PLATFORM in the wind; the window cleaners' davit in the east: EXIT
 *
 * WAYS. Stair in the core: doors under cameras 3 and 5. Cable riser: ladder from the cable floor to the crawlways over both corridors and to the restaurant kitchen; from the crawl grilles
 *       lead down to the west corridor, the plant, the transmitter hall, the lobby and the washroom, and a trolley, a crate and a shelf help back up. The plate in the archive cage and the pit in the transmitter hall open from inside, down to the cable floor.
 *       Outside: ledge and stair, no camera, but the way to the ledge leads past camera 2, or through the plant. No tape is needed for the riser, the restaurant and the outside stair.
 *
 * CAMERAS (desks: officer all six, hall guard 1-3 while he sits, major in the control room 4 and 5)
 *   1 T north, 2 T east, 3 T south, 4 S lobby, 5 S south (no clock in the picture), 6 S west. T west and S east have none.
 *
 * TIMES (seconds at the stops; people.ts is what counts). Engineer: 13 records, 5 patches it to the desks, 55 away for a cigarette on the ledge, 5 pulls his cords, 22 at his desk: the player sees the trick done, from under the floor.
 *   Rover T: 12 of his ring at the boiler in the plant, turns his key under camera 3 only. Rover S: keys under 4, 6 and 5, then a cigarette.
 *   Officer: 58 at the monitors, 9 at the coffee machine with his back to them. Hall guard: 62 sitting, then round his transmitters; he sits with his back to the grille over the crate.
 *   General: desk 14, balcony 24, desk 18, balcony 22, studio 8. Announcer: 20 make-up, 24 studio, and after each of them 22 at the basin in the washroom: he has been sick with nerves all night.
 *
 * GOALS, any one: the general and the only copy of the proclamation on his desk | the announcer | both transmitters | the rehearsal tape from the archive cage on the air line, set to start at six. Then the rope.
 */
import type { V3 } from '../../core/mesh';

export const T = 0, S = 4.4, R = 8.8, P = 12.8, /** cable floor */ K = -1.55, /** crawlways over the corridors */ DT_ = 2.85, DS = 7.25;
export const RO = 14.3, RI = 13.5, N = 24;
/** The square corridor. */ export const C0 = 4.25, C1 = 6.25, W0 = 6.45;
/** Last landing of the shaft, under the hatch. */ export const D_LAND = -4.2;
export const START: V3 = [-2.4, -7.6, 2.7];
/** Points of the round wall: k counts 15 degrees from east over south. */
export const ring = (k: number, r: number): [number, number] => [Math.cos(k * Math.PI / 12) * r, Math.sin(k * Math.PI / 12) * r];

/** Windows of the studio floor: bay, sill and head above the floor. */
/** What the round wall is covered with on the studio floor, bay by bay; `Parts`: a bay that reaches into the next room changes its covering where the wall between the two meets it (0 to 1 along the bay). */
export type Part = [from: number, to: number, mat: string];
const parts = (base: (k: number) => string, cut: Record<number, [at: number, before: string, after: string]>) => (k: number): Part[] => { const c = cut[k]; return c ? [[0, c[0], c[1]], [c[0], 1, c[2]]] : [[0, 1, base(k)]]; };
export const wS = parts((k) => (k <= 1 ? 'm7_slats' : k <= 8 ? 'm7_cyc' : k <= 11 ? 'bathroom_tile_green' : k <= 13 ? 'm7_veneer' : k <= 15 ? 'office_wall_lower' : k <= 18 ? 'm7_veneer' : k <= 21 ? 'm7_slats' : 'm7_laminate'),
  { 1: [0.91, 'm7_slats', 'm7_cyc'], 9: [0.1, 'm7_cyc', 'bathroom_tile_green'], 11: [0.545, 'bathroom_tile_green', 'm7_veneer'], 13: [0.91, 'm7_veneer', 'office_wall_lower'], 16: [0.72, 'office_wall_lower', 'm7_veneer'], 22: [0.1, 'm7_slats', 'm7_laminate'], 23: [0.835, 'm7_laminate', 'm7_slats'] });
/** The same on the technical floor. */
export const wT = parts((k) => (k <= 1 || k >= 21 ? 'm7_acoustic' : k <= 6 ? 'office_wall_c' : k <= 14 ? 'brick_painted_b' : 'm7_enamel'), { 7: [0.9, 'office_wall_c', 'brick_painted_b'] });
export const WIN_S: Record<number, { sill: number; top: number }> = { 11: { sill: 0.8, top: 2.3 }, 13: { sill: 0.8, top: 2.3 }, 15: { sill: 1.0, top: 2.2 }, 19: { sill: 0.7, top: 2.3 }, 20: { sill: 0.7, top: 2.3 }, 22: { sill: 1.1, top: 2.2 } };
/** On the technical floor a band of glass high under the ceiling, over the racks: it lets daylight in and no eyes, and at night one sees from outside that somebody is on duty. */
export const WIN_T: Record<number, { sill: number; top: number }> = Object.fromEntries([3, 5, 7, 11, 23].map((k) => [k, { sill: 2.35, top: 3.05 }]));
export interface Cam { id: number; pos: V3; at: V3; fov: number; name: string; /** a clock is in the picture */ clock: boolean; /** where the rover turns his key */ key?: V3 }
export const CAMS: Cam[] = [
  { id: 1, pos: [-5.95, 2.4, -4.55], at: [1.6, 0.6, -5.5], fov: 62, name: 'CHODBA T SEVER', clock: true },
  { id: 2, pos: [4.5, 2.4, -5.95], at: [5.4, 0.5, 1.2], fov: 62, name: 'CHODBA T VÝCHOD', clock: true },
  { id: 3, pos: [5.95, 2.4, 4.55], at: [-1.6, 0.6, 5.5], fov: 62, name: 'CHODBA T JIH', clock: true, key: [-1.4, 1.25, 6.2] },
  { id: 4, pos: [3.95, S + 2.45, -4.6], at: [-1.6, S + 0.7, -6.9], fov: 72, name: 'VESTIBUL S', clock: true, key: [-4.2, S + 1.25, -6.6] },
  { id: 5, pos: [-5.95, S + 2.4, 4.55], at: [1.6, S + 0.6, 5.5], fov: 62, name: 'CHODBA S JIH', clock: false, key: [4.6, S + 1.25, 6.2] },
  { id: 6, pos: [-4.5, S + 2.4, 5.95], at: [-5.4, S + 0.5, -1.2], fov: 62, name: 'CHODBA S ZÁPAD', clock: true, key: [-6.2, S + 1.25, -3.4] },
];
/** Clocks that can be read in a picture: [x, y, z, yaw]. */
export const CLOCKS: [number, number, number, number][] = [[1.0, 2.1, -6.23, 0], [4.27, 2.1, 0.4, 90], [-0.6, 2.1, 4.27, 0], [-3.0, S + 2.35, -8.18, 0], [-4.27, S + 2.1, -0.4, -90], [6.47, 2.55, 1.0, 90], [-2.0, S + 2.95, 6.47, 0]];

/** Apparatus room: everything the player works with. */
export const VTR: V3[] = [[9.6, 0, -4.9], [9.6, 0, -3.35], [9.6, 0, -1.8]];
/** Patch bay, on the west wall, facing east. Centre of the panel. */
export const BAY: V3 = [6.5, 1.3, -0.35];
/** Small monitor on an arm at the end of the bay, turned to the man at the cords: it shows what he has just plugged. */
export const CHECK: V3 = [6.86, 1.72, 0.86], CHECK_YAW = 160;
/** Television set of the restaurant, by the south windows, turned to the man who comes out of the kitchen. It shows what the station sends. */
export const SET: V3 = [-4.05, R, 10.01], SET_YAW = -154;
export const TILE: V3 = [11.7, 0, 3.1];
export const TIMER: V3 = [6.52, 1.35, 1.0];
export const TAPE: V3 = [8.1, 0.8, 10.72];
export const MAIN: V3 = [2.2, 1.1, -11.35], RESERVE: V3 = [-3.4, 1.2, -11.35];
export const ROPE: V3 = [13.35, P + 1.1, 1.9];
/** Start of the mission and the broadcast, seconds of the clock on the wall. */
export const T0 = 5 * 3600 + 10 * 60, AIR = 6 * 3600;
export const clock = (t: number) => { const s = Math.floor(T0 + t), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
