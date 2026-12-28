/**
 * Mission 3: TWO SECONDS. Moravan Embassy, London, May 1982, day six of the siege, 03:00.
 *
 * THE IDEA. Gunmen hold the hostages in pairs and watch each other. When one drops, the other understands, shouts,
 * raises and fires: two seconds on Hard, one and a half on Expert. Two heads, one breath.
 * A clockwork timer on the mains board buys one stretch of darkness. Choose the room to spend it on.
 *
 * PLAN (x east, z south to the street; basement y -3.6, ground 0, first 4.4, loft 7.5, roof 8.9)
 *            x0        12     19 20.4      27  29.6
 *   z1   | dining    | pantry   |                |      above: bedroom | linen
 *   z5   |           | [lift]   | visa office | servants' stair (basement to first floor)
 *   z9   +-----------+--hall----+-------------+--+      above: landing | corridor | [listening closet z11.7-13.4]
 *   z11  | ballroom  | grand    | chancery corridor
 *   z13  | gallery   | stair    | TELEX (ground)  | strongroom
 *        | over the  | and      | STUDY (first)   | washroom
 *   z21  | east side | galleries|                 |
 *   z22  ================ street, police floodlights ================
 *   basement: larder | kitchen | passage | boiler room with the mains board (south-west corner z4.6)
 *
 * WAYS. Roof -> soot door in the stack -> the old boiler flue, 90 cm square, on climbing irons (W up, S down) -> iron door at DUCT height into the
 *       ventilation duct, or all the way down to the ash door in the boiler room. Straight, but for one slope beside the first floor (house.ts, FLUE).
 *       Roof -> hatch -> loft crawl -> winch over the ballroom | grilles over the gallery | linen room.
 *       Duct -> trap in the listening closet (mirror, study) | grille over the telex table | visa office | hall.
 *       Hall -> floor return at z19.6 -> telex room behind the machine. Dumb waiter: kitchen, pantry, linen room. Stairs: two.
 *
 * GUARDS. Telex: Pike and Stroud sit face to face; every 46 s the telex chatters and Pike reads it, back turned, 8 s.
 *         Ballroom: Crewe walks the gallery (40 s, behind the north column 7 s); Tull the floor (32 s, under the chandelier 10 s).
 *         Study: Mercer sits, back to the mirror, Ilse Marr in front of him; Lomax window / facing him / washroom 6 s, out of sight.
 *         Dace: ground loop. Kell: first-floor loop with torch. Varney: asleep by the mains board, in the kitchen or the dining room, wakes for each call.
 *
 * BEFORE THE FIRST SHOT (prep.ts, drawn once per attempt). House telephone: ring a man away from the table, the desk or his round.
 *         Supper tray: one of a pair comes to the pantry. Supper list and number card tell which, who and where.
 *
 *         Every 90 s (70) Mercer calls the three up the stairwell. No answer: Lomax goes to look. Two missing: the order.
 *
 * LIGHT. `mains`: warm sconces, cold tubes, the chandelier; `police`: two floods through the windows, always on;
 *        `candles` and the study fire, always on; `red`: battery lamps 25 s after the blackout; `white`: the front door at the end.
 *        Helicopter: flash layer through the street windows and skylight, and 12 s of cover for noise.
 */
import { plan1911 } from './m3/plan1911';
import { hunt } from '../actors/hunt';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import { house, F, B, ROOF } from './m3/house';
import { dress } from './m3/dress';
import { lamps } from './m3/lamps';
import { outsides } from './m3/outside';
import { people } from './m3/people';
import { play } from './m3/bot';
import { ROAMERS, type Siege } from './m3/siege';

export const info: MissionInfo = {
  id: 'm3_embassy', order: 3, marked: 'all', title: 'TWO SECONDS', place: 'Moravan Embassy, London', date: 'May 1982, day six, 03:00', line: 'Nine gunmen, eleven hostages. They watch each other.', brief: [
    'Six days ago nine men took the Moravan embassy. They are hired men. Their employer is a mining financier called Ormond, who wants a signature on a concession and has stopped answering his telephone. At 02:40 their leader, Mercer, said he would shoot the first hostage at dawn.',
    'Eleven hostages in three rooms: the telex room on the ground floor, east; the ballroom on the ground floor, west; the study on the first floor, east. Two gunmen in each. Three more walk the house. Nobody knows you are here: there is time to look round the service rooms first.',
    'The two in a room watch each other. If one goes down, the other shouts, raises his weapon and fires on the hostages. From the drop to the first shot is {three seconds|two seconds|a second and a half}. Take both men inside that time, or make sure the second does not see and does not hear.',
    'If anyone raises the alarm, every room begins. {One dead hostage is a tragedy. Two and we have failed.|One dead hostage is a tragedy. Two and we have failed.|One dead hostage and we have failed.}',
    'You are on the roof, and the big chimney in the north-east corner leads down into the house. It is over when all nine are down, the three walkers too: then take the bar off the front door and lead the hostages out.',
    'Before the first shot the house can work for you. The house telephones in the kitchen, the pantry and the listening closet ring any room: tap the number and wait, and whoever answers turns his back. A supper tray sent up in the dumb waiter brings one man to the pantry, alone. None of it is needed. All of it helps. Every minute and a half the police helicopter passes over the roof: then nobody hears much, but its lamp lights you too.',
    'You have a clockwork timer. Clip it to the mains board in the basement and wind it: 30, 60 or 90 seconds. The house goes dark for {30|25|20} seconds, then red battery lamps come on. There is one timer and there are three rooms.',
    'When the lamps go, their eyes are still full of light. Until the red comes on, a man without a torch will not see you beyond two metres unless you stand in light. It is long enough for two rooms if you have chosen your place.',
    'Everyone in there has his face covered. In the dark, go by posture: gunmen stand or carry, hostages sit with their heads down.',
  ],
  notes: [
    'Rooms. TELEX: ground floor, east. BALLROOM: ground floor, west, gallery above. STUDY: first floor, east.',
    'Every {110|90|70} seconds Mercer calls three names down the stairwell: Dace, Kell, Varney. One silence and he sends Lomax. Two and it is over.',
    '{Three seconds|Two seconds|A second and a half} from the drop to the first shot. Two heads, one breath. {Two dead hostages|Two dead hostages|One dead hostage} and it is lost.',
    'Mercer: long coat, pistol, never leaves the chair by the fire. He has the secretary in front of him.',
    'Plans of 1911: listening closet behind the study mirror. Boiler flue from the stack on the roof, irons all the way; halfway an iron door into the ventilation duct, at the foot the boiler room.',
    'Telephones: kitchen, pantry, closet. Tap the number, wait; numbers on a card in the service rooms. Supper list by the kitchen hatch: tray, dumb waiter, bell, and one man comes.',
    'Dumb waiter: look up and pull to go up, look down to go down. Varney: listen for his breathing. When the telex prints, one of the two gets up. The helicopter covers noise, and its lamp lights you.',
  ],
  fog: { color: '#12131a', near: 10, far: 190, max: 0.82 }, sky: { top: '#0a0d18', horizon: '#3a2f28', stars: 0.25, clouds: 0.8, glow: '#2a2018', glowDir: [0, 0.1, 1] },
  pistol: { mags: [13, 13, 13], chambered: true, suppressor: 'good', jams: 0.35 }, start: 'start', par: 720,
  tip: 'Look round the service rooms first and use a telephone: whoever answers turns his back on the room. Clip the timer to the mains board in the basement, wind it to 60 and be in place at one of the three rooms when the lamps go out. Then aim for heads only, the man who faces you first. Between two rooms, wait until Mercer has had his answers.',
  expertNote: 'A second and a half. One dead hostage ends it. They call every 70 seconds, and one gunman sits among the hostages.',
};
export function build(b: LevelBuilder) { house(b); dress(b); lamps(b); marks(b); outsides(b); b.prop('m3_stand', 26.7, F, 18.1, 20); /* under the candle by the washroom door; last, so that no other prop changes its number */ }
function marks(b: LevelBuilder) {
  const k = (n: string, x: number, y: number, z: number, yaw = 0) => b.mark(n, x, y, z, yaw);
  k('start', 16.1, ROOF, 10.6, 160);
  // telex
  k('pike', 22.9, 0, 14.8, 180); k('stroud', 22.9, 0, 16.4, 0); k('telexm', 24.0, 0, 20.4, 180);
  k('ht1', 26.6, 0, 15.6, 90); k('ht2', 26.6, 0, 16.6, 80); k('ht3', 26.55, 0, 17.6, 100);
  // ballroom
  k('crewe1', 10.0, F, 19.2, 80); k('crewe2', 10.0, F, 15.1, 90); k('crewe3', 10.7, F, 10.4, -20); k('tull1', 5.6, 0, 18.4, 100); k('tull2', 4.6, 0, 14.6, 200); k('tull3', 1.35, 0, 11.6, 90); k('tull4', 6.6, 0, 10.6, 160); k('tull5', 3.75, 0, 17.75, -70);
  k('hb1', 2.2, 0, 17.4, -60); k('hb2', 1.4, 0, 18.3, -90); k('hb3', 2.1, 0, 19.3, -70); k('hb4', 3.4, 0, 16.7, -20); k('hb5', 4.2, 0, 20.1, -10); k('hb6', 1.2, 0, 16.2, -120);
  // study
  k('mercer', 23.8, F, 15.1, 180); k('lomax1', 21.5, F, 20.6, 180); k('lomax2', 24.6, F, 19.2, 20); k('lomax3', 28.7, F, 20.2, 180); k('hs1', 23.8, F, 15.72, 180); k('hs2', 26.5, F, 17.6, 60);
  // the three who walk
  k('dace1', 13.2, 0, 20.2, 180); k('dace2', 27.4, 0, 11.9, 90); k('dace3', 6.0, 0, 6.4, 0); k('dace4', 16.2, 0, 3.4, 0); k('dace5', 21.2, 0, 9.4, 0);
  k('kell1', 13.0, F, 18.4, 180); k('kell2', 15.4, F, 20.8, 180); k('kell3', 18.0, F, 12.4, 60); k('kell4', 25.2, F, 9.9, -90); k('kell5', 9.6, F, 5.2, 90);
  k('varney1', 20.65, B, 7.85, -70); k('varney2', 28.0, 0, 10.1, 0); k('varney4', 26.6, B, 9.6, 0); k('varney3', 15.0, B, 7.4, 20);
  k('nav_front', 15.5, 0, 20.6, 180); k('nav_strong', 28.5, 0, 15, 0); k('nav_top', 18.2, F, 17.2, 90); k('nav_linen', 16.2, F, 5, 0);
}
export function start(g: Game) {
  plan1911(g);
  g.objective('telex', 'Free the telex room. Three hostages, two men.'); g.objective('ball', 'Free the ballroom. Six hostages, two men.'); g.objective('study', 'Free the study. Two hostages. Mercer is there.'); g.objective('timer', 'Clip the clockwork timer to the mains board in the basement.', { optional: true });
  siege = people(g);
  /* the pairs stay with their hostages; the second shot is the order they have been given */ hunt(g, { goes: (n) => ROAMERS.includes(n.id), alarm: (why) => siege.order(why), heard: () => siege.threaten(), warning: 'They heard that. The men in the halls are searching, the others stay with the hostages. If they hear another one, they will start shooting them.' });
}
let siege: Siege;
export function* bot(g: Game, b: import('../bot').Bot): Generator<unknown, void, unknown> { yield* play(g, b, siege, new URLSearchParams(location.search).get('plan') ?? 'careful'); }
