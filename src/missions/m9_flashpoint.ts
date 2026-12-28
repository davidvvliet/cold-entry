// FLASHPOINT. The paper plan (decks, gas, men, ways) is the comment at the top of ./m9/plan.ts
import { hunt } from '../actors/hunt';
import { because } from '../cause';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import { build as rig } from './m9/build';
import { plant } from './m9/plant';
import { under } from './m9/under';
import { steel } from './m9/steel';
import { ties } from './m9/ties';
import { shell } from './m9/shell';
import { lamps } from './m9/lamps';
import { dress } from './m9/dress';
import { marks, people } from './m9/people';
import { Rules } from './m9/rules';
import { film } from './m9/film';
import { hang } from './m9/lifeboat';
import { chains } from './m9/chain';
import { onAir, onAirBox } from './m9/onair';
import { glow } from './m9/glow';
import { guide } from './m9/guide';
import { Sea } from './m9/sea';
import { Signs, signs } from './m9/signs';
export { bot } from './m9/bot';

export const info: MissionInfo = {
  id: 'm9_flashpoint', order: 9, marked: 'all', title: 'FLASHPOINT', place: 'Drilling rig Harrow Deep, North Sea', date: '19 November 1982, 02:40', line: 'Eight men have wired a drilling rig. Gas is coming up with the mud, and one shot in the wrong room does their work for them.',
  brief: [
    'Harrow Deep, a hundred and forty miles out, a full gale. Eight men came aboard with the relief crew. They have wired the rig and want it seen from three countries.',
    'Four charges: on the blowout preventer, the red and yellow iron tower over the well, on a mud pump, on the fuel tank, and one in the derrick, nineteen metres over the drill floor. Maddern sits at the detonator in the control room. The crew is locked in the cinema.',
    'The well is leaking. Gas comes up with the mud, and wind and fans carry it through the rig. A shot in it, or into it, or a lamp shot to pieces, sets it off. That goes for them as well: in gas they do not fire, and they do not stay.',
    'A shout carries through the gratings from one deck to the next. Leave nobody lying where the next man opens a door. If they raise the alarm, Maddern goes to the handle, and you have {a minute and a half|a minute|three quarters of a minute} to pull the leads off his box. He does not push it while he stands in gas.',
    'You come aboard at the boat landing in the west: up the ladder to the spider deck, the gratings round the well, where the first charge is. All four charges, the detonator and the crew, then out with them in the lifeboat. The fan room decides where the air goes.',
  ],
  notes: ['After an alarm Maddern goes to the detonator in the control room: {90|60|45} seconds.', 'Harle, the tool pusher, was a miner once and hangs his old safety lamps in every room. A yellow flame means clean air, a blue one means gas: do not fire in that room, nor into it. The same when the detector on your belt rattles.', 'Fan room, machine deck: extract fan, air intake. In the duct above it a damper: quarters or control room.', 'The crew leaves by the steel door of the cinema, east side.'],
  fog: { color: '#0c1118', near: 25, far: 150, max: 0.93 }, sky: { top: '#04060a', horizon: '#121820', stars: 0, clouds: 0.8, glowDir: [-1, 0.2, 0], flashFrom: 1 }, weather: 'rain', weatherAmount: 1, pistol: { mags: [8, 8], chambered: true, suppressor: 'good', jams: 0.5 }, start: 'start', par: 720, tip: 'Stay below decks at first: blowout preventer, mud pump, fuel tank. Then let the gas work. In the fan room stop the extract fan, take the air from the mud pits and climb into the duct: its damper sends the gas to the control room or to the quarters, and the men there leave by themselves. The derrick comes last. A rope leads from its board to the helideck.', expertNote: 'The wind will turn before morning.',
};
export function build(b: LevelBuilder) { rig(b); shell(b); steel(b); ties(b); onAirBox(b); under(b); plant(b); lamps(b); dress(b); signs(b); marks(b); }
export function start(g: Game) { const rules = new Rules(g); people(g, rules.gas); g.report = { at: 'ma2', then: (n) => g.alarm(because(n, 'ran up to Maddern'), undefined, true) }; new Sea(g, rules); new Signs(g, rules.gas); guide(g, rules); glow(g); film(g); onAir(g); hang(g); chains(g); hunt(g); Object.assign(window, { m9: rules }); }
