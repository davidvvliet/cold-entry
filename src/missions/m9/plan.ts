/**
 * FLASHPOINT. Drilling rig HARROW DEEP, North Sea, November 1982, a full gale out of the west.
 *
 * Metres. x east, z south, y over the sea. The well is at (14, 14).
 *   0     sea, waves to 1.6
 *   L 1.5 boat landing outside the hull in the west, 5.5 x 4, awash. One comes in by rubber boat from the south-west and sees the whole rig on the way
 *   S 6   spider deck: gratings round the moon pool, 16 x 16; walks to the landing and to the west ladder, to the air trunk (east)
 *   A 11  machine deck in the hull (40 x 30): moon pool hall 12 x 12 x 7.6 with the blowout preventer, shale shakers 12 x 6, mud pits 10 x 10, mud pumps 10 x 8, fan room 6 x 8, generators 6 x 9, corridor along the south
 *   B 15.4 weather deck: pipe deck (south), flare boom 13.5 out (west), quarters 12 x 20 (cabin, cinema, mess, galley, drying room), lifeboat (east)
 *   U 18.2 ventilation duct 1 x 1 over the quarters and under the control room
 *   D 19  drill floor 14 x 14 with wind walls and doghouse; derrick from here to 53
 *   C 19.8 control room with windows on the derrick, radio room, terrace
 *   H 25  helideck, 16 across
 *   K 38  monkeyboard: racking platform in the derrick, 19 m of ladder over the drill floor
 *
 * GAS (gas.ts). One number from 0 to 1 in every room. It comes up with the mud: shakers, then pits, moon pool, pumps. From 0.35 on a shot or a lamp shot to pieces sets it off, and with it every room joined to that one that has gas.
 *   Controls: degasser valve (shakers), flare valve (end of the boom: shut, the decks go dark and the gas doubles), extract fan and air intake (fan room), damper in the duct (quarters or control room).
 *   Signs: flame lamps, wall detectors, haze, ribbons, painted board with lamps in fan room and control room.
 *
 * MEN (people.ts). Eight. In gas from 0.35 they walk to clean air and come back when it has cleared; in gas they do not fire.
 * WAYS. Below: landing, spider deck, trunk, fan room, duct, floor of the control room. Above: west ladder, drill floor, derrick, escape line to the helideck.
 * GOALS. Four charges: blowout preventer, mud pump, generator tank, monkeyboard. The detonator in the control room. The crew in the cinema. Out by the freefall lifeboat.
 */
import type { V3 } from '../../core/mesh';

export const L = 1.5, S = 6, A = 11, B = 15.4, U = 18.2, D = 19, C = 19.8, ROOF = 23, H = 25, K = 38, CROWN = 53.2;
export const WELL: [number, number] = [14, 14];
/** Half the width of the derrick at height y. */
export const half = (y: number) => 5 - (y - D) * 3.9 / 35;
export const START: V3 = [-6.2, L, 17.4];
export const LEGS: [number, number][] = [[4, 4], [4, 26], [36, 4], [36, 26]];

export type Room = 'shake' | 'pits' | 'pump' | 'moon' | 'fan' | 'gen' | 'cora' | 'supply' | 'corb' | 'mess' | 'cine' | 'ctrl' | 'radio' | 'drill';
/** Boxes of the rooms gas can lie in; the first that fits counts. */
export const ROOMS: { id: Room; name: string; lo: V3; hi: V3 }[] = [
  { id: 'shake', name: 'SHAKERS', lo: [8, A - 0.2, 1], hi: [21, 14.9, 7.2] }, { id: 'pits', name: 'MUD PITS', lo: [21, A - 0.2, 1], hi: [32.6, 14.9, 11.2] }, { id: 'pump', name: 'MUD PUMPS', lo: [22, A - 0.2, 11.2], hi: [32.6, 14.9, 20.4] },
  { id: 'moon', name: 'MOON POOL', lo: [7.9, S - 0.5, 7.2], hi: [20.1, 18.7, 20.4] }, { id: 'fan', name: 'FAN ROOM', lo: [32.6, A - 0.2, 1], hi: [39, 14.9, 9.3] }, { id: 'gen', name: 'GENERATORS', lo: [32.6, A - 0.2, 10.7], hi: [39, 14.9, 20.4] }, { id: 'cora', name: 'CORRIDOR', lo: [1, A - 0.2, 13.4], hi: [39, 14.9, 23] },
  { id: 'supply', name: 'AIR DUCT', lo: [28, U - 0.25, 4], hi: [37, 19.6, 20] }, { id: 'supply', name: 'AIR DUCT', lo: [33.2, A - 0.2, 9.3], hi: [34.8, U, 10.7] },
  { id: 'cine', name: 'CINEMA', lo: [31.9, B - 0.2, 2], hi: [39, 18, 9.4] }, { id: 'mess', name: 'MESS', lo: [31.9, B - 0.2, 10.6], hi: [39, 18, 22] }, { id: 'corb', name: 'QUARTERS', lo: [27, B - 0.2, 2], hi: [31.9, 18, 22] },
  { id: 'ctrl', name: 'CONTROL ROOM', lo: [27, C - 0.35, 2], hi: [37.4, 22.8, 9] }, { id: 'radio', name: 'RADIO ROOM', lo: [27, 18, 9], hi: [37.4, 22.8, 15.4] },
  { id: 'drill', name: 'DRILL FLOOR', lo: [7, D - 0.2, 7], hi: [24.5, D + 4, 21] },
];

export interface Charge { id: 'bop' | 'mud' | 'tank' | 'top'; pos: V3; yaw: number; at: V3; name: string; room: Room | null }
/** Charges: where they sit, which way they face, where one kneels. */
export const CHARGES: Charge[] = [
  { id: 'bop', pos: [14, S + 1.25, 15.08], yaw: 0, at: [14, S, 15.75], name: 'blowout preventer', room: 'moon' },
  { id: 'mud', pos: [27.4, A + 0.95, 17.86], yaw: 0, at: [27.4, A, 18.5], name: 'mud pump', room: 'pump' },
  { id: 'tank', pos: [37.72, A + 1.1, 13.2], yaw: -90, at: [37.1, A, 13.2], name: 'fuel tank', room: 'gen' },
  { id: 'top', pos: [14, K + 1.1, 16.42], yaw: 0, at: [14, K, 17.1], name: 'derrick', room: null },
];
export const DET: V3 = [34.6, C + 0.86, 3.05];
export const VALVE: V3 = [8.35, A + 1.15, 4.2], FLARE: V3 = [-13.1, B + 1.05, 10.5];
export const EXTRACT: V3 = [33.12, A + 1.35, 6.2], INTAKE: V3 = [33.12, A + 1.35, 7.0], DAMPER: V3 = [31.42, U + 0.5, 10.42];
export const CHAIN: V3 = [39.12, B + 1.05, 6.3], CHAIN2: V3 = [38.7, B + 1.05, 6.3], BOAT: V3 = [44.3, B + 1.2, 12];
/** Escape line of the derrickman. */
export const LINE: [V3, V3] = [[17.3, K + 2.05, 17.5], [30.6, H + 2.1, 7.6]];
/** The flame at the end of the boom. */
export const FLAME: V3 = [-20.5, 23, 10.5];
