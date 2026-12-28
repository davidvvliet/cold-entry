// DEAD AIR. The paper plan (floors, cameras, rounds, times) is the comment at the top of ./m7/plan.ts
import { hang, sheet, write } from './hung';
import { hunt } from '../actors/hunt';
import { because } from '../cause';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import { build as tower } from './m7/build';
import { cables } from './m7/cables';
import { decor } from './m7/decor';
import { dress } from './m7/dress';
import { lamps } from './m7/lamps';
import { marks, people } from './m7/people';
import { Rules } from './m7/rules';
import { Sky } from './m7/sky';
import { exterior } from './m7/exterior';
import { guide } from './m7/guide';
import { Screens } from './m7/screens';
export { bot } from './m7/bot';

export const info: MissionInfo = {
  id: 'm7_deadair', order: 7, marked: ['straka'], cleaner: 'Another tape at six stops the general, and nobody has to die for it.', title: 'DEAD AIR', place: 'Television tower, Moravan capital', date: '9 March 1989, 05:10', line: 'The guards watch monitors. A monitor shows what is plugged into it.',
  brief: [
    'At six o\'clock General Straka goes on television and takes over the country. Studio 2, two hundred metres up, over the fog. His own men hold the tower since midnight.',
    'You have come up the cable shaft. Any of these will do: the general together with the proclamation on his desk, both transmitters, or a different tape at six. An engineer we know says there is a rehearsal from 04:20 in the archive, and that it is a disaster.',
    'Six cameras watch the corridors. The men sit in front of their monitors and trust them. The same engineer goes out to smoke when he is not allowed to. Have a look how he does it.',
    'You are at the foot of the shaft: a stair and a ladder lead up under the floor of the apparatus room, where the engineer works. If the alarm goes, they will not wait for six o\'clock, and you have {two and a half minutes|a hundred seconds|seventy-five seconds} to stop them.',
    'Afterwards: the window cleaners have left a rope on the aerial platform.',
  ],
  notes: ['At six the general speaks. After an alarm they do not wait: {two and a half minutes|a hundred seconds|seventy-five seconds}, then it goes out.', 'Cameras. Floor of the transmitters: corridors north, east, south. Studio floor, one up: lobby, corridors south and west.', 'Rehearsal tape: archive, in the cage.', 'Two transmitters: the main one is cooled by water, the reserve runs on a crystal.'],
  fog: { color: '#1b2230', near: 30, far: 215, max: 0.9 }, sky: { top: '#060912', horizon: '#2a3040', stars: 0.6, clouds: 0.3 }, pistol: { mags: [8, 8], chambered: true, suppressor: 'good', jams: 0.5 }, start: 'start', par: 780, tip: 'Watch the engineer from under the floor, and when he goes out to smoke, do what he did: tape the empty south corridor and show the guards the tape. Then fetch the rehearsal from the cage in the archive, put it on recorder 3, connect that to the transmitter and set the switch clock.', expertNote: 'Every recorder records once.',
};
export function build(b: LevelBuilder) { tower(b); lamps(b); dress(b); cables(b); exterior(b); decor(b); marks(b); }
export function start(g: Game) {
  // the engineer's slip beside the switch clock, in the same hand as the one on the patch bay
  hang(g, { at: [6.455, 1.32, 1.36], yaw: 90, w: 0.15, h: 0.15, px: 2400, draw: (q, w, h) => { sheet(q, w, h, '#e6dc9a', 6); write(q, w, h, [['6:00', 0.2], ['VTR 3 = TX', 0.15], ['a hodiny!', 0.15], ['K.', 0.15]], { ink: '#20305e', top: 0.08 }); } });
  g.interact({ id: 'slip', word: 'read the slip', pos: [6.5, 1.32, 1.36], r: 0.17, use: () => g.note('The engineer\'s slip at the switch clock: "Six o\'clock: recorder 3 to the transmitter, TX on the patch bay. And set the clock! K."') });
  const rules = new Rules(g); people(g, rules.tv); new Screens(g, rules); new Sky(g, () => !!rules.show); guide(g, rules);
  hunt(g); Object.assign(window, { m7: rules }); /* the telephone in the niche of the lobby */ g.report = { at: 'a_phone', then: (n) => { g.sound('phone_pickup', n.pos, 1); g.alarm(because(n, 'got to the telephone'), undefined, true); } };
}
