/*
THUNDER  -  paper plan  (metres; +X east, +Z south, yard at y = 0; the wire runs x 0..68, z 0..46, cliff corner to z 56)

        N                      rock face
   +----------------------------------------------------------------------+
   |          RADAR MOUND (top 2.2)        RADIO HOUSE x32-60 z5-18        |
   |  rocks   hut x9-19 z6-14   stairs     barracks | store | equipment B  |  mast
   |          cabinet A, dish on roof      ---------+ corridor ----------  | east door
   |          vault under the floor        drying   | canteen|telex|ORLOV  |
   |------------- cable trench z28, grating at y 0, x3..44 --------------  |  hut  GATE x67 z27
   | alley    GENERATOR HALL x10-28 z34-48   lean-to  TOWER 49,33          |
   | pit 3,37 two diesels, switchboard C     (rock)   searchlight y 6      |
   +--culvert--+  catwalk y 2.9, booth       cairn, rope 57,55  (cliff)    |
   START 4,56  goat path                   +-------------------------------+

Three cabinets, any order, plus Major Orlov.
 A radar hut:   trench branch north -> vault -> lid in the cabinet-room side; or stairs and the lit south door; or rocks on the west, roof, gantry.
 B radio house: trench branch -> lid in the store -> steel door; or crates on the north wall -> loft duct over the corridor; or a door, past the bunks.
 C power:       trench branch -> lid behind the engines; or alley louvre -> catwalk; or back door; or under the roller door, in the light.
 Orlov:         through his window from the yard, on the thunder; from the loft grille; at his desk with the headphones on, from the telex room.

Light. Yard: one street lamp mid-yard, a flood on the hall, a flood on the radio house, the gate flood, the tower beam: pools with black between them.
 The trench is the dark road, but the flash falls through the grating in bars. The hall is bright and deafening. The house is warm windows; the storm looks in.
 The power cut takes away all of it, and the diesels' cover with it.
People: tower Vasin (beam), gate Belov, yard Gorin (torch), perimeter Tarsky (torch), mound Dragan, radar Ilin (back to the door), mechanic Rybak (deaf by trade),
 Orlov, clerk Sedov, runner Lukin and Mirov at cards, Barin, Kostin and Zubov asleep.
Loops: Gorin 70 s hall - truck - house front; Tarsky 85 s north wall - east door - tower; Dragan 50 s round the mound. Gorin and Dragan both face away for about 9 s in every round.

Learnt from playing it (bot routes: careful, loud, major, reckless):
 Bodies matter most. Ilin shows through the hut window, Rybak through the truck bay, Orlov through his own lit window when Tarsky passes. Drag them.
 Orlov first is the cleverest order: no reports, so no runner. At the height of the storm the count is 1.5 s: be at his door during the hum, not after the flash.
 The grating hides the trench from anybody not standing nearly over it. The tower cannot see the ground east of x 40, under its own platform.
 After the lights go out, wait: the first rush spreads towards the cliff, and the truck bay and the open shed are then the quiet way.

Storm: hum in the wires (2 s warning) -> flash -> count -> thunder, 3 s of cover. The gap shrinks 5 s -> 1.5 s over seven minutes, then grows again.
*/
import { hang, sheet, write } from './hung';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import { build as station } from './m2/build';
import { Thunder } from './m2/script';

export const info: MissionInfo = {
  id: 'm2_thunder', order: 2, marked: ['orlov'], title: 'THUNDER', place: 'Radar station Karsk Ridge, 2,140 m', date: '9 October 1983, 03:30', line: 'Your suppressor is ruined. Wait for the thunder.', spare: 1, cleaner: 'The trench reaches every building, and one dead man besides Orlov is enough.',
  brief: [
    'Karsk Ridge is a mountain radar station. Three days ago it picked up one of our aircraft, and tonight two more must pass under it. Take it off the air before 04:00. They come over then, whatever you have done.',
    'Three cabinets with a red stripe keep it running: one in the radar hut under the dish, one in the equipment room of the radio house, one on the switchboard in the generator hall. Wreck all three, in any order. By hand it takes six quiet seconds; a bullet is quicker. Then kill Major Orlov, the signals officer. He is the only man who can rebuild it from memory.',
    'Your suppressor went under in the river crossing. It is ruined, and you left it there. Every shot will be heard by the whole mountain, unless something louder covers it.',
    'The storm is louder. After each flash of lightning comes the thunder, and while it rolls, for about three seconds, nobody hears a thing. So: see the flash, count the seconds, fire on the thunder. The storm is coming closer, so the count gets shorter each time: five seconds now, less than two when it is overhead, then longer again.',
    'The flash itself is your enemy. For half a second it is daylight and anyone facing you will see you. The wires and masts hum for {two seconds|two seconds|little more than a second} before each strike. When you hear them, get behind something or be on the ground, and stay still.',
    'The diesels in the generator hall also cover shots, all the time, until the power goes. Orlov reports to his headquarters every four minutes; a red lamp burns over his windows while he is sending. If a station has stopped answering, he sends a man to look.',
    'If the alarm goes, Orlov runs to his set, and the warning is out in {a minute|less than half a minute|twenty seconds}. Then it is over. Only his death stops it, or the wrecked cabinet in the radio house.',
    'You are on the goat path below the wire. A drain leads under the fence, and the cable trench beyond it runs to all three buildings. The rope home hangs from the cliff in the south-east corner, by a white post with a green light stick on it.',
  ],
  notes: ['Off the air before 04:00. After an alarm Orlov sends his warning in {60|26|19} seconds; his death stops it, or the wrecked cabinet in the radio house.', 'Hum: hide. Flash: be still. Count. Thunder: fire.', 'Count gets shorter while the storm comes in.', 'Diesels cover shots too, while they run.'],
  fog: { color: '#0a0e15', near: 16, far: 120, max: 0.94 }, sky: { top: '#05070c', horizon: '#0d131d', ground: '#04060a', stars: 0, clouds: 1 }, weather: 'rain', weatherAmount: 1,
  pistol: { mags: [13, 13], chambered: true, suppressor: 'ruined', jams: 1 }, cold: 0.35, dirt: 0.3, start: 'start', par: 780, tip: 'Crawl through the drain and stay in the cable trench: nobody sees into it, except down through the lids, so do not wait under one. A branch leads to each building. Begin with Orlov: without him nobody sends a runner, and nobody can send a warning when the alarm goes. Leave the generator hall for last: the engines cover your shots in there, and when they stop, everybody comes out. Drag bodies away from lit windows.', expertNote: 'Strikes are rarer and the warning is shorter. A runner goes out after every report and is back about a minute later. What you wreck after that, Orlov does not miss until he reports again.',
};
export function build(b: LevelBuilder) { station(b); }
export function start(g: Game) {
  new Thunder(g);
  // in the canteen of the radio house, on the wall right of the door from the bunk room: what an alarm means here
  // on the wall beside his door, as in every barracks
  hang(g, { at: [56.86, 1.62, 12.6], yaw: 180, w: 0.34, h: 0.15, px: 760, draw: (q, w, h) => { q.fillStyle = '#ddd8c6'; q.fillRect(0, 0, w, h); q.strokeStyle = '#7d1f18'; q.lineWidth = h * 0.05; q.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88); write(q, w, h, [['MAJOR ORLOV', 0.32], ['SIGNALS', 0.2]], { font: 'Arial, sans-serif', ink: '#23201c', top: 0.17 }); } });
  hang(g, { at: [43.16, 1.58, 12.806], yaw: 0, w: 0.3, h: 0.4, draw: (q, w, h) => { sheet(q, w, h, '#d8d2bd', 26); q.strokeStyle = '#a32a20'; q.lineWidth = w * 0.02; q.strokeRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92); write(q, w, h, [['STANDING ORDER 4', 0.075]], { ink: '#a32a20', top: 0.1 }); write(q, w, h, [['On alarm Major Orlov', 0.062], ['goes to his set and', 0.062], ['sends the warning', 0.062], ['AT ONCE.', 0.075], ['Nobody else sends.', 0.062], ['No cabinet, no set.', 0.062]], { left: true, top: 0.27 }); } });
  g.interact({ id: 'order4', word: 'read the standing order', pos: [43.16, 1.58, 12.86], r: 0.35, use: () => g.note('Standing order: on alarm Major Orlov goes to his set and sends the warning at once. Nobody else sends. Without the cabinet in the equipment room the set is dead.') });
}
export { bot } from './m2/bot';
