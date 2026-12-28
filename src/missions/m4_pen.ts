// ONE ROUND. The paper plan (levels, routes, the Commodore's timetable, light, tools) is the comment at the top of ./m4/plan.ts
import { hang, sheet, write } from './hung';
import { place } from '../cause';
import { lastCall } from './m4/end';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo, Shot } from '../game';
import type { Bot } from '../bot';
import { build as pen } from './m4/build';
import { machines } from './m4/machines';
import { outsides } from './m4/outside';
import { people, PLACE, timetable } from './m4/people';
import { water, inDock } from './m4/water';
import { play } from './m4/bot';
import { F, L2, BOAT, SAIL, waterAt } from './m4/plan';

export const info: MissionInfo = {
  id: 'm4_pen', order: 4, marked: ['varga'], cleaner: 'Only Varga was in the order. The others can be passed in the dark.', title: 'ONE ROUND', place: 'Kovsk-9 submarine pen', date: '19 January 1986, 23:48', line: 'The sea took your magazines. There is one round left in the pistol, and it has a name on it.',
  brief: [
    'Commodore Varga sails tonight with the launch codes in his head. He must not board. The boat leaves at midnight, in twelve minutes, with or without a tide: they are flooding the dock to float her.',
    'You came in through the outfall, the big drain at the north end of the dock, and the sea kept your magazines. You have ONE ROUND in the pistol, and it will not jam. The shotgun on your back holds one shell. There is nothing to reload either with. The shotgun is louder: if anybody hears it, the alarm goes. Everybody else you deal with by hand, by dark, or by machine.',
    'Varga wears a plate under his coat, so the round goes in the head. He is too big and too well watched to be taken by hand. {He makes the same tour before every sailing: control cabin until the bell at 4 minutes, the gantry over his boat, the mess, bell at 8, a few minutes alone in the chapel corner, the landing square, bell at 11|He makes the same tour before every sailing: control cabin until the bell at 4 minutes, the gantry over his boat, the mess, bell at 8, a few minutes alone in the chapel corner, the landing square, bell at 11|He makes a tour before every sailing, moved on by the bell at 4, 8 and 11 minutes: the control cabin, the gantry over his boat and the mess, the chapel corner and the landing square, in another order every night}. Last comes the brow, the gangway over to the boat. There he says goodbye and goes aboard.',
    'They are testing the horn. The lamp on the crane turns red for six seconds, then the horn sounds for four. A shot under the horn is a shot nobody hears.',
    'If you miss, they hide him, but he still has to walk up that brow, and there is a torpedo hanging over it. That is your second chance.',
    'The dock floor runs beneath the boat to a stair near her bow, and the stair comes up on the west quay. When he is dead, leave by the outfall under her stern, the way you came.',
  ],
  notes: [
    'ONE ROUND in the pistol, one shell in the shotgun, nothing else. Head only: he wears a plate.', 'Red lamp turns 6 s, then the horn, 4 s. Fire under the horn.', 'Bells after 4, 8 and 11 minutes. Sails after 12. Everything here runs by the bell on the west wall, whoever strikes it. Ring it early and Varga moves on early{: cabin, gantry, chapel|: cabin, gantry, chapel|}. After the bell at 11 he boards. The divers have a push for it in their store, west quay, south end, by the crawlway to the chapel. There is another in the cable loft.',
    'Hoist release: upper catwalk, on the spur, the short arm that ends over the brow. A dropped weight is an accident. Nobody sounds an alarm for an accident.', 
    'The cabin glass is 20 mm. A pistol will not go through it. They only open it when they are too hot: their heating comes from the plant room.',
    'Hold the slide shut ({lock}) and the shot is quieter still. The pistol has no second round to feed.',
  ],
  tip: 'Do not fire at anybody but Varga. Take the others from behind, or go round them. The best place for the shot is the chapel corner: he goes there after the bell at 8 and stands still for a while. Be there first, in the dark. When the lamp on the crane turns red, aim at his head and fire as the horn begins.',
  strictNote: 'Every rifle in the pen is on a count, by radio, man by man. Take one from a guard and the count begins at once. Half a minute later they know one is missing, and they keep Varga in the duty office.',
  expertNote: 'He changes his tour every night: find the watch bill. The horn sounds only twice.',
  fog: { color: '#1f160c', near: 12, far: 92, max: 0.8 }, grade: { sat: 0.94, contrast: 1.05, tint: [1.02, 1, 0.96] }, cold: 0.4,
  pistol: { mags: [], chambered: true, suppressor: 'good', jams: 0 }, start: 'start', par: 560,
};
export function build(b: LevelBuilder) { pen(b); outsides(b); }

export function start(g: Game) {
  // over the door of the divers' store
  hang(g, { at: [-12.492, 2.66, 9.7], yaw: 90, w: 1.44, h: 0.4, px: 900, draw: (q, w, h) => { sheet(q, w, h, '#16242b', 4); write(q, w, h, [['DIVERS', 0.66]], { font: '"Arial Narrow", Arial, sans-serif', ink: '#fbf5df', top: 0.17 }); } });
  const v = g.vars, X = g.skill.expert; v.clock ??= 0;
  g.objective('kill', 'Kill Commodore Varga before the boat sails at midnight, in 12 minutes. One round in the pistol, one shell in the shotgun.');
  // one round: say plainly where it went
  g.on('shot', (x) => {
    if (!(x as Shot).own) return; // his own round, not a rifle he took
    const t = g.get('varga'); if (!t || t.dead) return; const o = g.cam.position.clone(), d = g.view.boreWorld(g.cam).dir.clone(), hp = new Map(g.npcs.map((n) => [n, n.hp])), hit = g.level.physics.ray('bullet', o, d, 140), away = t.pos.distanceTo(o);
    g.after(0.1, () => {
      if (t.dead) { g.after(1.3, () => { if (!g.over) g.tell(mc.horn ? 'He is down. The horn had the sound of it.' : 'He is down.'); }); return; } const other = g.npcs.find((n) => n !== t && (n.dead || n.hp < hp.get(n)!) && hp.get(n)! > 0);
      const what = t.hp < hp.get(t)! ? 'The round hit him in the body and the plate stopped it. It had to be the head.' : other ? `The round hit ${other.d.name}, not Varga.` : !hit ? 'The round went wide.' : hit.surface === 'ice' ? 'The round hit the cabin glass. It is 20 mm thick and it held.' : hit.t < away - 0.6 ? `The round struck ${hit.surface === 'metal' ? 'steel' : hit.surface} ${hit.t.toFixed(1)} m in front of me. He was behind it.` : 'The round went past him.';
      g.note(`${what} The pistol is empty. What is left is ${g.arms.shotgun?.charged ? 'the shell in the shotgun, hands,' : 'hands,'} and the hoist over the brow.`);
    });
  });
  const mc = machines(g), w = water(g), pp = people(g, mc), clock = () => v.clock as number;

  // ---- the watch bill: tonight's order, in the pump room and in the duty office ----------------------------------
  const bill = () => { const f = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; g.note('Watch bill, the Commodore tonight: ' + timetable(v.order as never).map((q) => `${PLACE[q.at]} until ${f(q.until)}`).join('; ') + `; the brow, and aboard.${X ? ` Horn tests: ${(v.horns as number[]).map(f).join(' and ')}.` : ''}`); v.bill = true; };
  for (const [id, p] of [['bill1', [-10.86, -2.1, -37.4]], ['bill2', [16, 1.5, -3.9]]] as [string, [number, number, number]][]) g.interact({ id, word: 'read the watch bill', pos: p, r: 0.4, when: () => !v.bill, use: bill });

  g.interact({ id: 'set', word: 'take the breathing set', pos: [-16.3, 0.85, 7.1], r: 0.45, sound: 'pickup', use: () => { v.set = true; g.level.removeDyn('set'); g.note('A breathing set. In deep water, crouch to go right under. Nobody sees a swimmer who is not there.'); } });

  if (v.set) g.level.removeDyn('set');

  // Normal: to the chapel corner, one round, and out by the well
  g.guide(() => {
    const p = g.player.pos, t = pp.varga, at = t.d.route![t.stop].p, store = p.x < -12.9 && p.z > 4 && p.z < 10.7 && p.y > -1, crawl = p.x < -12.9 && p.z >= 10.7 && p.z < 19.2 && p.y > -1;
    if (v.killed) return store ? 'Down the well in this store. It leads under the quay into the dock.' : p.y < -1 ? 'North along the dock, under her stern, and out by the outfall.' : 'Varga is dead. Back to the divers\' store. The well in there leads into the dock, and the outfall is at its north end.';
    if (v.torp) return null; if (v.spent || at === 'v_brow' || at === 'v_land' || v.scare !== undefined) return 'He still has to walk up the brow, the gangway to the boat. A torpedo hangs over it. The hoist release is on the upper catwalk, on the short arm above the brow.';
    /* the clock can be put forward from here: nobody has to lie in the crawlway for six minutes */ const bells = (v.clock as number) < 226 ? 2 : (v.clock as number) < 466 && at !== 'v_chapel' && at !== 'v_land' ? 1 : 0;
    if (crawl) return at === 'v_chapel' ? v.prayed === undefined ? 'He is on his way to the chapel. Stay back in the dark.' : 'There he is. Wait for the red lamp. It turns for six seconds. Aim at his head and fire as the horn begins.' : 'The crawlway to the chapel. Open the far grille and stay back in the dark. After the bell at 8 he comes and stands in the chapel alone.' + (bells ? ' You need not wait for it: the push in the store strikes the bell.' : '');
    if (store) return `${bells ? `The push beside the grille in the south wall strikes the pen's bell. Strike it ${bells === 2 ? 'twice' : 'once'}, and Varga goes to the chapel now. ` : v.set ? '' : 'The breathing set on the bench is worth taking. '}The grille in the south wall opens into the crawlway to the chapel.`;
    if (p.y < -1) return p.z < -31.5 && p.x < -1.7 ? 'Out by the steel door into the outfall, and south into the dry dock.' : p.z < -27 ? 'South through the outfall into the dry dock, and along its floor beneath the boat to the stair on the west side, near her bow.' : 'South along the dock floor beneath the boat. The stair up to the west quay is near her bow.';
    if (p.x > 4) return 'The divers\' store is in the west wall, across the dock. The stair in the east quay leads down into the dock, and under the boat to the stair of the west quay.';
    if (p.y > 2) return 'Down from the catwalks: the steel stair at the south end of the lower one, on the west side, ends close to the door of the divers\' store.';
    return p.z > 0 ? 'The divers\' store is in the west wall, with DIVERS over the door. Wait until nobody looks, cross the quay, and shut the door behind you.' : 'To the divers\' store, in the west wall towards the south end of the quay.';
  });

  // ---- ways out -----------------------------------------------------------------------------------------------------
  const gone = () => !!v.killed && !g.done;
  g.zone([1.6, F - 1, -70], [4.4, -2, -27.4], () => lastCall(g, 'Out through the outfall, the way you came in.'), { when: gone });
  g.every(0.2, () => { const p = g.player.pos; if (gone() && w.depth > 0.4 && w.level > F + 1.6 && p.x > 1.2 && p.x < 4.8 && p.z < -25.2 && inDock(p.x, p.z)) lastCall(g, 'One breath, and down through the outfall under her stern.'); });
  g.interact({ id: 'trunk', word: 'into the escape trunk', pos: [0, BOAT + 1.62, 14.5], r: 0.6, hold: 2.6, holdSound: 'valve_turn', when: gone, use: () => lastCall(g, 'Into her escape trunk, flood, and out through the bottom of the dock.') });

  // ---- checkpoints: the first quiet corners, and only while the round is still yours ----------------------------------
  const safe = (min: [number, number, number], max: [number, number, number]) => g.zone(min, max, () => g.after(0.4, () => { if (!v.spent && !g.alarmed) g.saveCheckpoint(); }), { when: () => clock() > 40 && !v.spent });
  safe([-12.9, -1.2, -38], [-11.4, 2, -31]); safe([-18.6, L2, -25], [-12.9, 9, -20.6]); safe([-19, 0, 3.4], [-12.9, 2.6, 10.6]); safe([9.4, -3, -12], [11, 0.4, -5.6]); safe([12.9, 2.8, -8.8], [16, 4.2, 5]);
  g.on('shot', (x) => { if ((x as Shot).own) v.spent = true; else if (!v.rifle && g.ears.length) { /* somebody has to hear it: the horn and the distance count */ v.rifle = true; const at = (x as Shot).pos.clone(), what = (x as Shot).loud > 40 ? 'Rifle fire' : 'A shotgun'; g.after(1.1, () => g.alarm(`${what}${place(g, at) || ' in the pen'}. Everybody near it heard that.`, at, true)); } });
  // every rifle here is on the count: one that is taken is missed before long, and then nobody lets Varga near a corner any more
  g.on('armed', (x) => { const n = (x as { from: { d: { name?: string } } | null }).from; if (!n || v.missed !== undefined) return; const name = n.d.name ?? 'He';
    if (g.skill.easy) { v.missed = 1e9; g.note(`${name}'s rifle has no silencer. The horn will not cover it, and one shot brings them all. Varga's plate stops it too, unless it is the head.`); return; }
    v.missed = clock() + 25; g.tell(`They have begun to count weapons by radio, man by man. ${name} will not answer. In half a minute they will know.`); count();
  });
  /** The count is heard on the dead man's own set, a call and no answer, closer together towards the end. */
  const count = () => { const n = g.npcs.find((q) => q.taken); if (!n) return; const left = (v.missed as number) - clock(); for (const k of [24, 17.5, 12, 7.5, 4, 1.5]) if (left >= k - 0.1) g.after(left - k + 0.01, () => { if (g.alarmed || v.killed) return; const p = n.pos.clone(); p.y += 0.3; g.sound('radio_squelch', p, 1, { ref: 3.5 }); g.after(0.35, () => g.sound('radio_chatter', p, 0.9, { ref: 3.5 })); }); };
  if (typeof v.missed === 'number' && v.missed < 1e8 && !v.counted) count();
  g.every(0.5, () => { if (v.missed !== undefined && clock() > (v.missed as number) && !v.counted) { v.counted = true; if (!v.killed) g.alarm('A weapon was missing at the count.', undefined, true); } });
  // bodies go under water
  for (const z of [-16.6, -14.5, -12.4]) g.hides.push({ p: g.where([-18.9, -1.1, z]), r: 1.35, fn: () => g.sound('water_splash', [-18.9, -0.4, z], 0.6) });
  g.on('kill', (x) => { const n = x as (typeof pp)['varga']; g.every(0.5, () => { if (!n.hidden && inDock(n.pos.x, n.pos.z) && (v.level as number) > n.pos.y + 0.7) n.hidden = true; }); });

  // ---- sound of the place ------------------------------------------------------------------------------------------------
  g.loop('amb_pen', undefined, 0.8); g.loop('amb_rain_heavy', [0, -3, 26], 0.55, { r: 34, ref: 5 }); g.loop('amb_generator', [17.8, 1, 17], 0.9, { r: 20 }); g.loop('amb_generator', [-7, -3, -39], 0.45, { r: 16 }); g.loop('amb_vent', [9, 4.5, -5], 0.3, { r: 9 }); g.loop('amb_fluorescent', [-17, 2.6, 1], 0.4, { r: 9 }); g.loop('amb_fire', [-10.9, 0.8, -4.6], 0.7, { r: 12 });
  g.every(1.7, () => { const p = g.player.pos, a = Math.random() * 6.28, d = 3 + Math.random() * 9; g.sound('water_drip', [p.x + Math.cos(a) * d, p.y + 0.4, p.z + Math.sin(a) * d], 0.8); });
  g.every(23, () => g.sound('metal_groan', [0, -2, -10 + Math.random() * 20], 0.6)); g.every(31, () => { if (clock() < SAIL) g.sound('radio_chatter', [9, 4.4, -5], 0.4); });
  if (typeof window !== 'undefined') Object.assign(window, { m4: { mc, w, pp }, m4wa: waterAt });
}

export function* bot(g: Game, b: unknown) { yield* play(g, b as Bot); }
