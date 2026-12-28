/** What a building has to keep to, in metres. Whoever builds a map passes these before its light is baked: npx tsx tools/checks/run.mts <mission> */
import type { V3 } from '../../src/core/mesh'; import type { LevelBuilder } from '../../src/world/builder'; import type { Physics } from '../../src/world/physics'; import type { Nav } from '../../src/world/nav';
/** A level without a game: what stands there and where one can walk. */
export interface Ground { b: LevelBuilder; physics: Physics; nav: Nav }
export const LIMIT = {
  /** height of a step */ riser: [0.155, 0.195], /** between the lowest and the highest step of one flight */ uneven: 0.025, /** depth of a tread; steel stairs of works and ships are steeper than those of houses */ going: 0.165, /** steps without a landing */ steps: 40,
  stairWidth: 0.7, /** over every step */ headroom: 1.98, /** lowest top of a rail beside a stair */ rail: 0.8, /** beside the steps it may go down so far without a rail */ beside: 0.9, /** at the edge of a floor */ edge: 1.4,
  /** width and height of the opening */ door: [0.7, 1.95], /** a leaf has to open so far, degrees */ leaf: 84,
};
export interface Find { kind: 'stair' | 'door' | 'floor' | 'walk' | 'edge' | 'duct' | 'front' | 'width' | 'leak'; /** a door, a man */ id?: string; at?: V3; text: string }
/** What is meant to be as it is, and why. `at`: within 1.5 m of it; `where`: a whole stretch. Nothing goes in here because it is hard to change. */
export const MEANT: Record<string, { kind: Find['kind']; id?: string | RegExp; at?: V3; where?: (x: number, y: number, z: number) => boolean; why: string }[]> = {
  m4_pen: [{ kind: 'edge', where: (x, y) => Math.abs(Math.abs(x) - 4.85) < 0.3 && Math.abs(y) < 0.2, why: 'the edge of the quay: boats tie up there' }],
  m1_checkin: [{ kind: 'edge', where: (x, y, z) => Math.abs(x - 18) < 0.8 && Math.abs(y - 4.4) < 0.3 && Math.abs(z + 0.8) < 0.5, why: 'the parapet is open for the window cleaners\' cradle, whose floor lies 2.45 m below' }, { kind: 'floor', id: /^(lenz|maurer|falk)$/, why: 'the garage: only the lift goes there' }],
  m6_express: [{ kind: 'door', id: /^(d\d|cloak)/, why: 'doors in a sleeping car are this narrow' }, { kind: 'door', id: /^(s\d|mail)/, why: 'outer doors of a running train' }, { kind: 'floor', id: 'toller', why: 'the men are in the train, the larger ground is the track' }, { kind: 'floor', id: 'moritz', why: 'he lies in his berth' }],
  m10_thirdact: [{ kind: 'edge', where: (_x, y, z) => y < -1.1 && z < -24, why: 'the canal steps' }],
  m2_thunder: [{ kind: 'floor', id: 'vasin', why: 'he works the lamp up on the watchtower and stays there' }, { kind: 'edge', where: (x, y, z) => x > 9.5 && x < 10.9 && Math.abs(y - 2.2) < 0.3 && z > 12.1 && z < 13.5, why: 'the floor hatch of the hut, down into the crawl space' }],
  m8_highwater: [{ kind: 'edge', where: (_x, y, z) => Math.abs(y - 2.7) < 0.3 && Math.abs(z - 15.4) < 1, why: 'the lip of the spillway' }],
  m9_flashpoint: [{ kind: 'edge', where: (_x, y) => y > 24.5, why: 'the helicopter deck has a safety net outside, no rail' }, { kind: 'edge', where: (_x, y) => y < 2, why: 'the landing stage, with fenders' }],
  m11_cabin: [{ kind: 'edge', at: [39.9, 0, 1.0], why: 'the end of the ramp: a net hangs there until the crate has gone through it, and after that it is the way out' }, { kind: 'stair', at: [11.1, 0.1, -1.5], why: 'the head of the airlock stair: the skin of the aircraft leans in over its outer edge, over the middle there are 2.0 m' }, { kind: 'duct', where: (x, y, z) => x > 26.9 && x < 28.5 && y < -0.2 && Math.abs(z) < 0.5, why: 'the waste water tank fills the crawl; the way goes round it on the left, and tools/m11-ways.ts walks it' }],
  m7_deadair: [{ kind: 'duct', at: [-2.2, -1.2, -2.9], why: 'the feeder cables that come up the shaft' }],
};
export const meant = (mission: string, f: Find) => (MEANT[mission] ?? []).find((m) => m.kind === f.kind && (m.id === undefined || (typeof m.id === 'string' ? m.id === f.id : m.id.test(f.id ?? ''))) && (!m.at || !!f.at && Math.hypot(m.at[0] - f.at[0], m.at[1] - f.at[1], m.at[2] - f.at[2]) < 1.5) && (!m.where || !!f.at && m.where(...f.at)))?.why;
/** For the search for holes: rooms to leave out, and the radius of a round building. */
export const SEE: Record<string, { leave?: string[]; round?: number }> = { m7_deadair: { leave: ['porch'], round: 13.4 } };
