// THE THIRD ACT. The paper plan (rooms, clothes, timetable) is the comment at the top of ./m10/plan.ts, the rule of belonging is in ./m10/belong.ts. Robot: --route pistol
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import './m10/decor';
import { arrival } from './m10/arrival';
import { shine } from './m10/shine';
import { signs } from './m10/signs';
import { build as house } from './m10/build';
import { Crowd } from './m10/crowd';
import { dress } from './m10/dress';
import { furnish } from './m10/house';
import { foreman } from './m10/foreman';
import { guide } from './m10/guide';
import { lamps } from './m10/lamps';
import type { Wear } from './m10/belong';
import { clock } from './m10/plan';
import { marks, people } from './m10/people';
import { answer } from './m10/shot';
import { orchestra } from './m10/music';
import { Rules } from './m10/rules';
export { bot } from './m10/bot';
export const ROUTES = ['pistol', 'bow', 'sun', 'shot', 'drink', 'list', 'hands'];

export const info: MissionInfo = {
  id: 'm10_thirdact', order: 10, marked: ['sarkany'], cleaner: 'Only one man was in the order. Nobody else had to go with him.', title: 'THE THIRD ACT', place: 'Teatro San Zenobio, Venice', date: 'Carnival, 11 February 1986, 22:59', line: 'Two thousand people will see you. Make sure that none of them looks twice.',
  brief: [
    'General Sarkany sold the lists of our people in Moravan. Tonight he sits in box 14 of the Teatro San Zenobio, with six guards. At 23:09 his boat takes him to the airport and he is out of reach.',
    'It is carnival night: three guests in four wear a mask. The general does not, and neither do his men, for he wants to see faces. The house is full, and you cannot hide in it. You need not. A man in the right clothes, in the right place, walking at the right speed, is furniture. A man who creeps about in black is not.',
    'Overalls hang at the water gate, tails in the band room, waiters\' jackets in the pantry, cloaks and masks in the cloakroom and the wardrobe. Every trade has one who knows his own people. Stay away from him.',
    'In the third act the general plays a part himself: the guest of honour at the masked ball, on a throne in the middle of the stage. The tenor shoots him, with blanks. The book on the stage manager\'s desk, west side of the stage, says when. You carry drops for his champagne, should you prefer that.',
    'Leave by the gondola at the water gate. Or put on a cloak and mask and take a bow with the chorus before the curtain.',
  ],
  notes: ['The general: green uniform, cap, no mask. Box 14, and in the masked ball on the throne.', 'His men: grey suits, bare faces. Racz stands at his door and goes where he goes. Dobos walks between salon and foyer.', 'Foreman Bassan: flat cap, clipboard. Knows the stagehands.', 'Corti: grey suit, in the band room until 23:01, then at the pit. Knows the musicians.', 'Orsini: black suit, between salon and foyer. Knows the waiters.', 'The Contessa: evening dress, in salon and foyer, during the arias in box 15. Has greeted every guest.'],
  fog: { color: '#0b0d14', near: 26, far: 120, max: 0.8, air: 0.16 }, sky: { top: '#05070d', horizon: '#1a1c28', stars: 0.35, clouds: 0.35 }, pistol: { mags: [8, 8], chambered: true, suppressor: 'good', jams: 0.4 }, start: 'start', par: 620, canStow: true,
  expertNote: 'Every costume works once: what you take off has been seen.', strictNote: 'Guards ask before they shoot. Be gone, or be in place, before they ask twice.', tip: 'The tenor\'s pistol: an overall from the lockers, the stage manager\'s book, then the blanks under the stage.',
};
export function build(b: LevelBuilder) { house(b); lamps(b); dress(b); furnish(b); marks(b); }
export function start(g: Game) { const rules = new Rules(g); foreman(g, rules); people(g, rules.rule); const crowd = new Crowd(g); rules.rule.skips.push(() => crowd.skip()); arrival(g); orchestra(g); answer(g, rules, crowd); shine(g); signs(g); guide(g, rules); page(g, rules); Object.assign(window, { m10: rules }); }
/** The time at the top of the notebook, and first among the names the one who knows his people in the clothes he has on; in black, or in an overall, that is the foreman. */
function page(g: Game, r: Rules) {
  const KNOWS: Partial<Record<Wear, string>> = { tails: 'Corti', waiter: 'Orsini', domino: 'The Contessa' }; g.notebook.watch = () => clock(g.time); g.notebook.kept = (all) => { const k = KNOWS[r.rule.s.on] ?? 'Foreman Bassan'; return [...all.filter((t) => t.startsWith(k)), ...all.filter((t) => !t.startsWith(k))]; };
  let was = ''; g.every(0.5, () => { const t = clock(g.time); if (t !== was) { was = t; g.notebook.dirty = true; } });
}
