/**
 * MISSION 1: THE CHECK-IN
 *
 * Plan (x east, z south, metres). Outer walls x 0..40, z 0..33. Roof at 4.4, ducts above the ceilings at 2.9, garage at -8.
 *
 *   z 0  +--SUITE--+-ANTE-+--MEETING----+--STAFF--+-PLANT-+     ledge and cradle outside the north wall
 *   10   +=========+======= north corridor =======+       |
 *   12   | ARCHIVE | WC  | TAPE ROOM (loud)       | LOBBY |     ring corridor round a core of washroom and tapes
 *   20   |         +------ south corridor --------+       |
 *   22   +-TYPING POOL (dark, city light)-+CONTROL+-GOODS-+     control room is glass to the north
 *   33   +--------------------------------+-STORE-+-LIFT--+     lift: down to the garage, ramp out to the west
 *
 * Learning, in this order, nobody forced: roof (gun, dark, rain hides noise) -> duct over the staff room (all five tunes on the desk
 * set, one man, his loop, the duty sheet on the wall) -> Dorn alone in the washroom with his back turned, right after his call:
 * first radio, first answer -> tape room (noise hides noise) -> then the floor proper.
 *
 * Loops: Dorn staff room / washroom 80 s. Kessler ring north, anteroom, every second lap into the suite, 2 x 75 s.
 * Weiss pool and archive with a torch 70 s. Ruhl tape room, south corridor, goods lobby 70 s. Adler lobby 90 s.
 * Brandt never leaves the pictures; Hoff goes for coffee after every round.
 *
 * To the suite: anteroom door (Kessler), duct archive -> bar (Weiss), window ledge from the cradle (nerve; Kessler smokes at the window).
 * To the control room: door, goods-side door behind their backs, ceiling duct (creaks), wall vent from the store.
 * Out of the garage: past the booth, exhaust duct to the ramp, or behind Lenz while he checks the late car.
 * Light: every lamp has a reason, pools with dark between; breakers in the plant room bring one man with a torch.
 */
import { teach } from '../teach';
import { doorSigns } from './m1/signs';
import { hunt } from '../actors/hunt';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import { shell } from './m1/shell';
import { city } from './m1/city';
import { outsides } from './m1/outside';
import { dress } from './m1/dress';
import { light } from './m1/light';
import { marks } from './m1/marks';
import { rules } from './m1/rules';
export { bot } from './m1/bot';

export const info: MissionInfo = {
  id: 'm1_checkin', order: 1, title: 'THE CHECK-IN', place: 'Halberg Treuhand, Frankfurt, 14th floor', date: '17 November 1984, 02:10',
  line: 'Every man on the floor answers to a tune. Dead men do not answer.',
  brief: [
    'Halberg Treuhand is a private bank that washes money for an arms broker. The client ledger is in the director\'s safe on the 14th floor. Photograph three pages and go. Nobody may know until morning.',
    'Seven guards on the floor, two more down in the garage. The control room calls five of them by radio, one after the other, every {80|80|60} seconds. Each man has his own five-note tune. He hears it, he answers.',
    'If a man does not answer, control calls him once more. If he still does not answer, control sounds the alarm and we have lost you.',
    'So: leave them alive, or take the dead man\'s radio ({use} at the body) and when HIS tune plays, press {use} again within four seconds. You can carry one radio. Answer the wrong tune twice and they will know.',
    'Or silence the control room. Then nobody calls. But when a round stays silent, somebody will walk over to ask why.',
    'You are on the roof. The ventilation unit, the long grey cabinet in the north-east corner, leads into the ducts. Watch before you move: the staff room has a radio set that plays every call, and a duty sheet with the tunes.',
    'The director\'s office is in the north-west corner of the floor. Afterwards take the goods lift in the south-east corner down to the garage: it needs a key. One hangs in the control room, the guard Adler in the lobby carries another on his belt.',
    '{use} opens, uses and takes whatever is in reach. Hold {notebook} for the notebook. All keys are under CONTROLS and can be changed there.',
  ],
  notes: [],
  fog: { color: '#0b0c10', near: 14, far: 130, max: 0.82 }, sky: { top: '#07080d', horizon: '#2a1d16', ground: '#0c0a0a', stars: 0, clouds: 0.8, glow: '#2a160c', glowDir: [0, 0.1, -1] }, weather: 'rain', weatherAmount: 1,
  pistol: { mags: [13, 13], chambered: true, suppressor: 'good', jams: 1 }, start: 'start', par: 720, cleaner: 'Nobody had to die: the ducts pass over every man on this floor.',
  tip: 'Take the duct to the grille over the staff room and read the duty sheet there: it says which tune is whose. The guard Dorn goes to the washroom alone, right after his call, and turns his back. His radio is the easiest to take, and the easiest to answer. Leave the two men in the control room alone. The lift key hangs on the board behind them: come down through the grille there when one of them goes for coffee. The safe is in the north-west corner. Its numbers are behind the photograph on the desk there.',
  expertNote: 'The round comes every 60 seconds. The order and the tunes change every time.',
};
export function build(b: LevelBuilder) { shell(b); city(b); dress(b); light(b); marks(b); outsides(b); }
export function start(g: Game) { rules(g); doorSigns(g); teach(g); hunt(g); }
