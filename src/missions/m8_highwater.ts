// HIGH WATER. The paper plan (levels, wheels, what every height changes) is the comment at the top of ./m8/plan.ts
import { hunt } from '../actors/hunt';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import type { Bot } from '../bot';
import { build as dam } from './m8/build';
import { water } from './m8/water';
import { people } from './m8/people';
import { rules } from './m8/rules';
import { guide } from './m8/guide';
import { pour } from './m8/pour';
import { drowned } from './m8/drowned';
import { sky } from './m8/sky';
import { puddles } from './m8/puddles';
import { play } from './m8/bot';
import { RATE, inBasin, inWorks } from './m8/plan';

export const info: MissionInfo = {
  id: 'm8_highwater', order: 8, marked: ['obando'], title: 'HIGH WATER', place: 'Agua Honda dam, Valcora', date: '19 August 1983, 22:40', line: 'He keeps his prisoners below the waterline. The wheels that fill the cells are the wheels that lift you.',
  brief: [
    'Colonel Obando holds the dam at Agua Honda with a private army. Five people sit in the cells under the turbine hall. When he wants to be rid of somebody, he turns a wheel.',
    'Everything inside the dam is one vessel: drain gallery, shaft, cells, hall. The gauges on the walls all read the same number, in metres. Every hand wheel moves the water between two marks. At 0 the gallery is dry and the cells can be opened. At 3 the shaft lifts you to the crawlway. At 7 the generator drowns. At 11 you come up through the floor of the gatehouse.',
    'OVER 4 METRES THE CELLS FILL TO THE ROOF. Get the five out first. They leave through the drain gallery, which has to stay dry until the last of them is in the open.',
    'Then Obando. He lives in the villa on the crest, and his bodyguard seldom leaves him. Only when he smokes on the veranda does the man wait in the hall. The lake reaches almost to his veranda. If somebody lets the lake down, the old church comes out of the water, and he will go to see it.',
    'At the end open the gates and take the launch down the spillway.',
  ],
  notes: ['CELLS: open at 0. Over 4 they drown.{ After an alarm the control room floods them, twenty seconds later.||}', 'In this order: river wheel to 0, cells, foot of the shaft to 3, lower valve room to 7, upper valve room to 11, gatehouse.', 'Levers for the lake and for the gates are in the gatehouse, east end of the crest.', 'The gauges on the walls all show the same water: 0, 3, 7, 11.', 'In deep water stand straight to float, crouch to dive and swim where you look. {jump} takes you up. Nobody sees or hears a man who is under.', 'Every turn of a wheel shows on the board in the control room. The engineer sends a man to look.'],
  tip: 'Start with the wheel in the hut by the river and let the water down to 0. Free the prisoners, then ride the shaft up: the water does the climbing.',
  strictNote: 'If the alarm goes before the prisoners are out, the control room floods the cells twenty seconds later. A wheel brings the water down again.',
  expertNote: 'The rain is stronger than the drains. After four minutes the water no longer goes below 1, after seven not below 3, after eleven not below 7. The prisoners walk out through the gallery at 0: they have to be out in the first four. In the first minute both men of the hall smoke in the passage by the footbridge, their backs to the river.',
  fog: { color: '#101a1b', near: 16, far: 120, max: 0.9 }, grade: { sat: 0.95, contrast: 1.05, tint: [0.98, 1.02, 0.97] }, sky: { top: '#0a0f12', horizon: '#16211f', ground: '#070a08', clouds: 0.8, glow: '#2a3a44', glowDir: [-0.5, 0.45, 0.6] }, weather: 'rain', weatherAmount: 0.9,
  pistol: { mags: [13, 13], chambered: true, suppressor: 'good', jams: 1 }, dirt: 0.4, start: 'start', par: 720,
};
export function build(b: LevelBuilder) { dam(b); }

export function start(g: Game) {
  const v = g.vars;
  g.objective('cells', 'Open the three cells and get all five prisoners out through the drain gallery.'); g.objective('kill', 'Kill Colonel Obando.'); g.objective('gates', 'Open the gates and leave by the launch.');
  const w = water(g), pp = people(g, w); rules(g, w, pp); pour(g, w); drowned(g, w, pp.obando); sky(g, w); puddles(g); guide(g, w, pp);
  hunt(g); g.on('kill', (x) => { if (x !== pp.obando) { if (pp.cap.includes(x as never) && !g.over) g.fail(`I killed ${(x as typeof pp.obando).d.name}, one of the prisoners.`); return; } g.complete('kill'); g.tell(v.churchKill ? 'The lake has him, in his own church.' : 'Obando is dead. Now the gates.'); });
  g.every(0.5, () => { if (pp.obando.dead && !g.isDone('kill')) g.complete('kill'); });
  // ladder from the basin to the footbridge
  const p = g.player; g.interact({ id: 'ladder_up', word: 'climb', pos: [22.3, 0.5, 18.6], r: 0.8, once: false, los: false, when: () => !p.mantle && p.pos.y < 1, use: () => { p.mantle = { from: p.pos.clone(), to: g.where([22.3, 4.02, 17.7]), t: 0, dur: 2.6 }; } });
  g.interact({ id: 'crane_up', word: 'climb', pos: [8.75, 9.4, 14.05], r: 0.8, once: false, los: false, when: () => !p.mantle && p.pos.y < 9.5 && p.pos.y > 7.5, use: () => { p.mantle = { from: p.pos.clone(), to: g.where([8.75, 11.32, 13.3]), t: 0, dur: 2.2 }; } });
  g.interact({ id: 'crane_down', word: 'climb down', pos: [8.75, 11.7, 13.8], r: 0.7, once: false, los: false, when: () => !p.mantle && p.pos.y > 11, use: () => { p.mantle = { from: p.pos.clone(), to: g.where([8.75, 8.03, 14.45]), t: 0, dur: 2.0 }; } });
  g.interact({ id: 'ladder_down', word: 'climb down', pos: [22.3, 4.3, 18.3], r: 0.7, once: false, los: false, when: () => !p.mantle && p.pos.y > 3.5 && !inBasin(p.pos.x, p.pos.y, p.pos.z), use: () => { p.mantle = { from: p.pos.clone(), to: g.where([22.3, -0.85, 18.95]), t: 0, dur: 2.2 }; } });
  // the one checkpoint: on the floor of the lower valve room, out of the crawlway and past its hatch, with the hard half behind him
  g.every(1, () => { if (v.saved || !v.out || g.alarmed) return; const q = p.pos; if (q.y > 3.9 && q.y < 5 && q.x > 4.2 && q.x < 7.7 && q.z > -0.3 && q.z < 4.6 || /* or on the stairs, for who walks */ q.y > 5 && q.y < 11 && q.x > -12.4 && q.x < -9.2 && q.z > 1.6 && q.z < 8.4) { v.saved = true; g.saveCheckpoint(); } });
  // the leak over the bucket in the middle gallery
  g.every(0.8, () => { if (p.pos.distanceTo(g.where([7.6, 8, -0.3])) > 14 || (v.level as number) > 8) return; g.fx.puff('raindrop', g.where([7.6, 10.3, -0.3]), g.where([0, -0.5, 0]), 0.02, 0.6, { op: 0.6, g: 9.8, grow: 0 }); g.after(0.62, () => g.sound('water_drip', [7.6, 8.3, -0.3], 0.8, { ref: 3 })); });
  // rain swallows a third of every noise in the open; moving water and open gates more, close by
  g.masking = (q) => Math.max(g.level.volAt(q)?.o.sky ? 0.35 : 0, inWorks(q.x, q.y, q.z) && q.y < 11 ? 0.45 * Math.min(1, Math.abs(w.rate) / RATE) : 0, Math.hypot(q.x - 19, q.z - 6) < 14 ? 0.6 * Math.min(1, v.gates as number) : 0);
  // ---- sound of the place
  g.loop('amb_rain_heavy', [2, 14, 0], 0.7, { r: 46, ref: 12 }); g.loop('amb_rain_heavy', [19, 2, 22], 0.6, { r: 24, ref: 8 }); g.loop('gramophone_waltz', [-19.4, 13.2, -8.2], 0.8, { r: 24, ref: 3 }); g.loop('amb_rain_window', [-17, 14, -7], 0.4, { r: 10 });
  g.every(19, () => { if (p.pos.y < 11.5) g.sound('metal_groan', [0, 3, 4], 0.5, { ref: 8 }); });
  if (typeof window !== 'undefined') Object.assign(window, { m8: { w, pp } });
}
export function* bot(g: Game, b: unknown) { yield* play(g, b as Bot); }
