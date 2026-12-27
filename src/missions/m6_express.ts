// NIGHT EXPRESS. The paper plan (coaches, routes, tunnels, people, light, tools) is the comment at the top of ./m6/plan.ts
import type { LevelBuilder } from '../world/builder';
import { DT, type Game, type MissionInfo } from '../game';
import type { Bot } from '../bot';
import { build as train } from './m6/build';
import { LOOSE_CUT, P } from './m6/plan';
import { People } from './m6/people';
import { rng } from '../core/rng';
import { rules } from './m6/rules';
import { World } from './m6/world';
import { play } from './m6/bot';
import { cullCoaches } from './m6/cull';
import { guide } from './m6/guide';
import { busy, chance } from './m6/chance';
import { sway } from './m6/sway';

export const info: MissionInfo = {
  id: 'm6_express', order: 6, title: 'NIGHT EXPRESS', place: 'Sleeping car train 311, over the Alps', date: '12 February 1985, 01:40', line: 'Early version. Forty names in a locked case, eight coaches ahead of you, and a mountain full of tunnels.',
  brief: [
    'A courier called Rehm is carrying a list over the border tonight: the names of forty of our people. The case never leaves his coach, or his sight. The train does not stop before the border, at 02:30.',
    'You are in the mail van behind the engine. Rehm travels at the other end, in the last coach. Between you and him are a mail coach, the sleepers, the dining car and a coach full of his guards. The mail coach is bolted, but the canvas between the coaches is only laced. The baggage master sits in the van with you. Every few minutes he walks through the hold with a torch: crouch behind the crates until he is back at his desk.',
    'The timetable of the tunnels is in your notebook. In a tunnel nobody hears a door, a scuffle or a shot. But outside there are thirty centimetres between the train and the rock. On the roof or on the footboard a tunnel kills you. Between two coaches it passes over you: lying low on the bellows, or in the pocket, the narrow gap beside the bellows between the two end walls, where the ladder is.',
    'Rehm is at supper until ten to two, with the case in the cloakroom behind him, and his own coach stands empty. Then he goes to bed and chains it to the frame. The telephone in his parlour would call him home sooner. The light of the dining car hangs on a panel at the front end of the kitchen coach, behind the sleepers. In the dark he will not sit that long. His coach can also be uncoupled from the rest of the train, with him in it.',
    'You leave where the train climbs. On the ramps it goes at walking pace, for less than a minute at a time. Jump into the snow there, or let the last coach roll out and step off.',
  ],
  tip: 'Look at the notebook before every climb: the watch is at the top and the next tunnels are under it. Wait for the end of one tunnel, then go. Between two coaches you are safe. Cross the roofs to the last coach while Rehm is at supper and climb in at its first window, which stands open. Loosen the ring under his bed. Then lift the telephone in his parlour: it rings in the dining car, and he comes home. Wait behind the bedroom curtain, still, until he sleeps and Kolb has looked in. Take the case, go out to the tail platform, and jump on the next ramp, or pull the brake valve there.',
  strictNote: 'At 02:30 the train is over the border and the names are lost.',
  expertNote: 'The train is running late, and nobody knows by how much. The notebook has the kilometre of every tunnel. White boards beside the line show the kilometre. Read one, look at the watch, and correct the rest yourself.',
  fog: { color: '#0b1019', near: 45, far: 230, max: 0.9 }, grade: { sat: 0.95, contrast: 1.06, tint: [0.98, 1, 1.04] }, sky: { top: '#050912', horizon: '#1a2436', ground: '#141b28', stars: 0.8, moon: [-0.3, 0.66, -0.78], clouds: 0.35, curved: true, apart: LOOSE_CUT } as never, weather: 'snow', weatherAmount: 0.35, cold: 0.5,
  pistol: { mags: [8, 8], chambered: true, suppressor: 'good', jams: 0.6 }, start: 'start', par: 780,
};
export function build(b: LevelBuilder) { train(b); }

export function start(g: Game) {
  const v = g.vars; if (v.late === undefined) v.late = g.skill.expert ? 25 + Math.floor(rng.next() * 45) : 0;
  const w = new World(g); w.step(); g.every(DT, () => w.step(), 0); const pp = new People(g, w), r = rules(g, w, pp); guide(g, w, pp); cullCoaches(g, () => !!w.loose); sway(g, w); busy.until = -1; chance(g, w, pp);
  // men stay inside the train: the footboards are the player's. The snow is for one man, once
  g.after(0, () => fence(g));
  const safe = (min: [number, number, number], max: [number, number, number]) => g.zone(min, max, () => g.after(0.4, () => { if (!g.alarmed && !v.missed) g.saveCheckpoint(); }));
  safe(P(1, 15.5, -0.4, -1.9), P(1, 16.7, 3.2, 1.9)); safe(P(2, 10.2, 0, -0.4), P(2, 12.5, 2, 1.4)); safe(P(3, 15.5, -0.4, -1.9), P(3, 16.7, 3.2, 1.9)); safe(P(5, 15.5, -0.4, -1.9), P(5, 16.7, 3.2, 1.9)); safe(P(7, 1.4, 0, -0.4), P(7, 3.6, 2, 1.4));
  if (typeof window !== 'undefined') Object.assign(window, { m6: { w, pp, r } });
}
function fence(g: Game) { const n = g.level.nav as unknown as { x: number[]; y: number[]; z: number[]; links: number[][]; cols: Map<number, number[]> }, out = n.z.map((z, i) => Math.abs(z) > 1.3 && n.y[i] > -1); n.links = n.links.map((l, i) => (out[i] ? [] : l.filter((m) => !out[m]))); for (const [k, c] of n.cols) n.cols.set(k, c.filter((m) => !out[m])); }

export function* bot(g: Game, b: unknown) { yield* play(g, b as Bot); }
