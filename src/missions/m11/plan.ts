/**
 * CABIN ALTITUDE: all measures of the aircraft in one place, for the map, its people, the robots and the drawing (tools/m11-plan.ts). The design is docs/M11-CARGO.md.
 * +X is the tail, y = 0 the hold floor. Three sections: the fore and the aft half of the hold, each with its part of the keel crawl, and the tail behind the rear pressure door, which lies open to the night.
 */
import type { V3 } from '../../core/mesh';
import type { Skill } from '../../game';

export type Who = 'hadek' | 'orban';
/** The four heights a half can be set to: thick air, as usual, half way, open to the night. */ export const STEP = [1200, 2400, 4500, 7600]; /** the pilots' seats, from the middle: near enough to the throttles */ export const PILOT = 0.66;
/** What the cabin keeps, and the height outside, metres. */ export const CABIN = 2400, OUTSIDE = 7600;
/** Tired from here on; masks or sleep from here on. */ export const TIRED = 3500, THIN = 5500;
/** The engineer has one needle for both halves: the bell rings when their mean is over this. One half open to the night and the other as usual make 5,000: with the middle door down it stays quiet. */ export const HORN = 5150;
/** At this height he goes for his mask. Hadek is careful, Orban is not. */ export const MASK: Record<Who, number> = { hadek: 4700, orban: 5300 };
/** Up to this difference a door between two sections moves. */ export const EVEN = 400;
/** Metres a second: air let out, air pumped in; seconds the other half lags behind while the middle door is up. */ export const CLIMB = 100, SINK = 70, LAG = 10; /** With the middle door down only half as much air has to go: so much faster. */ export const ALONE = 1.7;
/** The player's bottle, seconds; how long he keeps going without. */ export const BOTTLE = 720, LAST = 120;
/** A man without air: his head sinks, he sits down, he is asleep. Counted in seconds on his feet; sitting they count two thirds. */ export const NOD = 20, SIT = 45, ASLEEP = 70, RESTING = 0.65; /** The sick man goes faster, he has breathed badly all night: half a minute. Between these two he is on his feet, feels along his hose for the tap and does not find it. */ export const SICKLY = 2.5, FEELS = [36, 57];
/** Hose, metres from the wall socket. */ export const HOSE = 4;
/** So long they believe in a frozen valve, the first time and every time after it; so long the man forward puts up with a middle door that does not move. */
export const excuse = (s: Skill, again: boolean) => (again ? (s.easy ? 300 : 130) : s.easy ? 600 /* the way over the sleeping Orban takes that long here, he leaves his cabin a minute later than on Hard */ : s.expert ? 235 : 250), patience = (s: Skill) => (s.easy ? 240 : s.expert ? 160 : 170);

export const HOLD = { x0: 10, x1: 33, z: 2.1, y: 3.7 }, TAIL = { x0: 33.2, x1: 39.5 }, KEEL = { y: -1.25, x0: 6, x1: 35.1 };
/** Middle door and rear pressure door. The middle one closes the crawl under it too. */ export const MD = { x: 21.25, w: 3.0, h: 2.9 }, RD = { x: 33.1, w: 3.0, h: 2.9 }, HATCH = { x: 33.1 };
/** The window of the middle door: z and y, from and to. */ export const WINDOW = { z0: -1.15, z1: -0.75, y0: 1.3, y1: 1.75 };
/** Fixed loads: x0, x1, height. All 2 m wide, on the rail in the middle. The third is the escort's cabin, with a pressure of its own. */
export const LOADS: [number, number, number][] = [[10.6, 12.4, 1.9], [13.8, 16.2, 2.2], [17.45, 20.05, 2.3], [22.4, 23.55, 1.45]];
/** The loads stand on feet so high over the floor. */ export const FEET = 0.5;
/** The one that moves. */ export const CRATE = { l: 2.4, w: 2.0, h: 2.0 };
/** Webbing across both ends of it, to pull by: metres over the floor. */ export const STRAP = 1.08;
/** The sand that keeps the tail down: narrow, as heavy as the crate, its sheet as high. */ export const SAND = { l: 2.4, w: 1.0, h: 2.0 };
export type Place = 'rail' | 'mat' | 'tail'; /** The sand: on the mat behind the crate, turned to the right wall, and on the place the crate has left. */ export type SandPlace = 'home' | 'aside' | 'rail';
export const PLACES: Record<Place, [number, number]> = { rail: [26.6, 0], mat: [30.0, 0], tail: [36.4, 0] }, SAND_AT: Record<SandPlace, [number, number]> = { home: [30.0, 0], aside: [29.85, 1.6], rail: [26.6, 0] };
export type Face = 'fore' | 'aft' | 'left';
/** What can be done to it: from, to, which face he works at, and what the key says. */
export const MOVES: { from: Place; to: Place; face: Face; word: string }[] = [
  /* pushed he stands before it, pulled by the strap he has it between himself and the men forward */ { from: 'rail', to: 'mat', face: 'aft', word: 'pull it aft' }, { from: 'mat', to: 'tail', face: 'aft', word: 'pull it aft' },
  { from: 'rail', to: 'mat', face: 'fore', word: 'push it aft' }, { from: 'mat', to: 'tail', face: 'fore', word: 'push it aft' }, { from: 'mat', to: 'rail', face: 'aft', word: 'push it forward' }, { from: 'tail', to: 'mat', face: 'aft', word: 'push it forward' }];
export const SAND_MOVES: { from: SandPlace; to: SandPlace; face: Face; word: string }[] = [{ from: 'home', to: 'aside', face: 'left', word: 'push the sand aside' }, { from: 'aside', to: 'home', face: 'left', word: 'pull the sand back' }, { from: 'home', to: 'rail', face: 'aft', word: 'push the sand forward' }, { from: 'rail', to: 'home', face: 'aft', word: 'pull the sand aft' }];
/** Grilles in the hold floor and one in the tail: id, x, z. None under the way of the load, or it goes over an open hole. */
export const GRILLES: [string, number, number][] = [['g_plant', 7.0, 0], ['g_fore', 13.1, 0], ['g_mid', 16.82, 0], ['g_crate', 24.08, 0], ['g_aft', 31.6, 1.55], ['g_tail', 34.6, -1.55]];
/** One of the grilles in the floor of the bay, which he can come up through. Hatches in the tunnels and louvres of the upper crawl are gratings too, but no holes in the floor. */ export const inFloor = (id: string) => GRILLES.some((q) => q[0] === id);
export type Sock = 'a' | 'b' | 'c' | 'd' | 'e' | /** the one of the man at the rear door, and nobody else's */ 'f';
/** Wall sockets, one near every place of work, and the seat beside each. */
export const SOCKETS: Record<Sock, V3> = { a: [14.6, 1.25, -2.06], b: [17.4, 1.25, 2.06], c: [23.0, 1.25, -2.06], d: [26.25, 1.25, 2.06], e: [30.6, 1.25, -2.06], f: [32.0, 1.25, -2.06] };
export const SEATS: Record<Sock, [number, number]> = { a: [16.6, -1.72], b: [19.2, 1.72], c: [24.6, -1.72], d: [27.7, 1.72], e: [29.2, -1.72], f: [31.65, -1.72] };
/** Who goes from which socket to which, and how long he stays on one, seconds. */ export const DUTY: Record<Who, Sock[]> = { hadek: ['c', 'a', 'e', 'a'], orban: ['b', 'd'] }, STAY: Record<Sock, number> = { a: 22, b: 50, c: 15, d: 22, e: 16, f: 1e9 };
/** The aircraft flies a loop over the lake and waits for its runway: seconds of each part. Only over the lake may the crate go. */ export const LOOP = { smooth: 20, turn: 10, rough: 15, lake: 100 }, ROUND = LOOP.smooth + LOOP.turn + LOOP.rough + LOOP.lake;
export type Phase = keyof typeof LOOP; export const phase = (fly: number): Phase => { const t = ((fly % ROUND) + ROUND) % ROUND; return t < LOOP.smooth ? 'smooth' : t < LOOP.smooth + LOOP.turn ? 'turn' : t < LOOP.smooth + LOOP.turn + LOOP.rough ? 'rough' : 'lake'; };
/** So often she comes over the lake before the runway is free. */ export const PASSES = (s: Skill) => (s.easy ? 99 : s.expert ? 6 : 7);
/** Before anybody goes from the crew rest into thin air he puts on mask and bottle: seconds. */ export const DON = (s: Skill) => (s.easy ? 16 : 12);
/** So long a lamp has to burn before he believes it. */ export const TAPS = 10;
/** The engineer looks at his three lamps every so many seconds. */ export const READ = (s: Skill) => (s.easy ? 55 : s.expert ? 32 : 40);
/** The man at the rear door is airsick: so long his head is down, so long he looks up. */ export const SICK = (s: Skill) => (s.easy ? [26, 3] : s.expert ? [18, 5] : [21, 4]);
/** Left of the release: the lever of the ramp. The box with the fuse of its lamp, in the crawl on top. The hook with his parachute. */ export const LEVER: V3 = [34.75, 1.2, 2.06], RELEASE: V3 = [35.6, 1.2, 2.06], FUSE: V3 = [22.7, 4.15, 0.42], HOOK: V3 = [23.86, -0.16, -2.75];
/** In the crawl on top, over the middle door: the drum of its cable, the hand valve that lets the air out of the aft half, and the cock that feeds the fore half. */ export const WINCH: V3 = [22.3, 4.2, -0.42], BLEED: V3 = [22.9, 4.2, -0.42], FEED: V3 = [23.45, 4.2, -0.42];
/** So long it takes until somebody has crawled there and knocked the pawl out, seconds. */ export const PAWL = 50;
/** In the crawl under the floor, across from the stop cock: the call button of the ground crew. It rings at the forward station, where the loadmaster's people have to answer; how long they stand there, seconds, the way included. */ export const CALL: V3 = [25.2, KEEL.y + 0.5, -0.5], STATION: V3 = [13.4, 1.45, -2.06], RING = (s: Skill) => (s.easy ? 58 : s.expert ? 42 : 48);
/** In the crawl under the floor: the stop cock of the line to the socket beside the crate. */ export const STOPCOCK: V3 = [25.4, KEEL.y + 0.55, 0.5];
export type Half = 'fore' | 'aft';
/** `top` flight deck and crew rest, `lock` the stair between them and the bay, `cl` and `cr` the short tunnels from the crawl to the wells, each between two hatches. */ export type Section = Half | 'tail' | 'top' | 'lock' | 'cl' | 'cr' | 'well';
export const section = (p: { x: number; y?: number; z?: number }): Section => { const y = p.y ?? 1, z = p.z ?? 0, a = Math.abs(z); if (y < 0.4 && a > CHAMBER.z1 && p.x > WELL.x0 - 0.2 && p.x < WELL.x1 + 0.2) return 'well'; if (y < -0.1 && a > CHAMBER.z0 && Math.abs(p.x - TUNNEL) < 0.62) return z < 0 ? 'cl' : 'cr'; if (z < -1.0 && p.x < LOCK.door && p.x > LOCK.x0 && y > -0.1 && (y < DECK.y - 0.05 || p.x < LOCK.slab)) return 'lock'; if (y > DECK.y - 0.1 && p.x < SPINE.x0 - 0.05) return 'top'; return p.x > RD.x ? 'tail' : p.x > MD.x ? 'aft' : 'fore'; };
/** Red wheel (air out) and under it the green one (air in): on both faces of each bulkhead. The middle ones work the fore half, the rear ones the aft half. */
export const PANELS: [string, Half, number, number, number][] = [['mid_f', 'fore', 21.13, 1.2, 1.8], ['mid_a', 'fore', 21.37, 1.2, 1.8], ['rear_f', 'aft', 32.93, 1.2, 1.8], ['rear_a', 'aft', 33.27, 1.2, 1.8]];
/** Yellow handles of the two doors: at the middle one over its wheels, at the rear one on the other side. */
export const HANDLES: [string, 'md' | 'rd', V3][] = [['md_f', 'md', [21.13, 1.68, 1.8]], ['md_a', 'md', [21.37, 1.68, 1.8]], ['rd_f', 'rd', [32.93, 1.25, -1.8]], ['rd_a', 'rd', [33.27, 1.25, -1.8]]];

// ---- the aircraft round the bay -----------------------------------------------------------------
/** Half widths: bay floor, bay ceiling; the walls lean in from `y0` on. */ export const LEAN = { y0: 3.0, z1: 1.7 };
/** The wing goes through the body: under it the bay is only so high, and the crawl on top climbs over it. */ export const BOX = { x0: 17.4, x1: 21.14, y0: 3.1, top: 4.28 };
/** Upper deck: floor and ceiling, half width, and the inside of the forward lobe from the wall up to the ceiling (z, y). */
export const DECK = { y: 2.5, top: 4.5, under: 2.32, z: 2.2, lobe: [[2.2, 3.5], [2.07, 3.9], [1.57, 4.5]] as [number, number][] };
export const FLIGHT = { x0: 3.0, x1: 7.6 }, CREW = { x0: 7.75, x1: 12.95 }, PLANT = { x0: 4.6, x1: 9.9 };
/** The windows of the flight deck: six panes on a line round the nose, from behind one pilot to behind the other. x, z at knee height and at the top, where they lean in. */
export const GLASS = { y0: 3.0, y1: 4.2, aft: 5.0, base: [[5.0, -2.19], [4.05, -2.08], [3.3, -1.45], [3.05, 0], [3.3, 1.45], [4.05, 2.08], [5.0, 2.19]] as [number, number][], top: [[5.0, -1.85], [4.3, -1.72], [3.72, -1.15], [3.5, 0], [3.72, 1.15], [4.3, 1.72], [5.0, 1.85]] as [number, number][] };
/** The stair is an airlock with a door at its foot (x) and one at its head. Nobody walks up anything steeper than 45 degrees, so it is 2.6 m long. */
export const LOCK = { x0: 7.75, top: 8.64, foot: 11.24, door: 11.34, head: 8.12, slab: 11.06, z0: -2.1, z1: -1.05 };
/** Over the bay, from the crew rest to the rear door: floor, ceiling, half width; over the wing box from `rise` to `fall`, where he lies flat. */
export const SPINE = { x0: 13.0, x1: 32.95, y: 3.8, top: 4.75, z: 0.45, rise: 16.8, fall: 21.8, high: 4.9 };
/** Grilles in the floor of the spine: x. The last has rungs on the lintel of the rear door under it. */ export const LOUVRES: [string, number][] = [['s_phones', 15.0], ['s_plant', 24.1], ['s_sand', 28.2], ['s_door', 32.3]];
/** Wheel wells, in blisters beside the body, the crawl that leads there, and the wheels when they are up. */
export const WELL = { x0: 18, x1: 24, y0: -1.42, y1: 0.42, z0: 2.25, z1: 3.55 }, TUNNEL = 23.0, /** the two hatches of each tunnel, from the middle */ CHAMBER = { z0: 0.55, z1: 2.2 }, WHEELS = { x: [19.0, 21.0], y: -0.78, r: 0.6, z: [2.66, 3.14] };
/** In the crawl: the drain tank, and the way round it on the left. */ export const TANK = { x0: 27.0, x1: 28.4, z0: -0.3, z1: 0.5, round: -1.3 };
/** The ramp turns where the keel ends; level for the drop. */ export const RAMP = { x0: 35.2, l: 4.3 };
/** Cloth that hangs beside the loads: it stops the eye, nobody has to stop for it. x, and from where to where on both sides. */ export const CLOTH: [number, number, number][] = [[16.85, 1.0, 1.6], [24.3, 1.0, 1.6]];
/** Is this place in one of the wells? */ export const inWell = (p: { x: number; y: number; z: number }) => p.y < 0.4 && Math.abs(p.z) > WELL.z0 - 0.1;
