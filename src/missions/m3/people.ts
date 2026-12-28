/** Who is in the building, and what the player can put his hands on. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { Siege, TIMER } from './siege';
import { F, B, ROOF, DUCT, FLUE } from './house';
import { BEDS } from './prep';

export function people(g: Game): Siege {
  let s: Siege | null = null; const x = g.skill.expert;
  const man = (id: string, name: string, face: number, hair: number, weapon: 'mp5' | 'skorpion' | 'uzi' | 'akms' | 'p1', route: Parameters<Game['npc']>[0]['route'], o: Partial<Parameters<Game['npc']>[0]> = {}) => g.npc({ id, name, look: { outfit: id === 'mercer' ? 'castle' : 'gunman', face, hair, weapon, seed: face * 7 + hair + name.length, torch: o.torch }, route, radio: false, ...o });
  // telex room: they face each other over the table. When the machine chatters, Pike gets up and reads it
  man('pike', 'Pike', 0, 1, 'uzi', [{ p: 'pike', pose: 'sit_desk', wait: 9999, until: () => !!s?.telexCall }, { p: 'telexm', wait: 8, pose: 'read' }]);
  man('stroud', 'Stroud', 3, 0, 'skorpion', [{ p: 'stroud', pose: 'sit_desk', wait: 9999 }]);
  // ballroom: one above, one below
  man('crewe', 'Crewe', 1, 2, 'akms', [{ p: 'crewe1', wait: x ? 23 : 15 }, { p: 'crewe2', wait: 11, pose: 'smoke' }, { p: 'crewe3', wait: 7 }, { p: 'crewe2', wait: 7 }], { speed: 1.1 });
  man('tull', 'Tull', 4, 3, 'uzi', [{ p: 'tull1', wait: 9 }, ...(x ? [{ p: 'tull5', wait: 13, pose: 'sit' as const }] : []), { p: 'tull2', wait: 10, pose: 'smoke' }, { p: 'tull3', wait: 6 }, { p: 'tull4', wait: 7 }], { speed: 1.05 });
  // study: the leader sits with a girl in front of him and a mirror behind him
  man('mercer', 'Mercer', 2, 1, 'p1', [{ p: 'mercer', pose: 'sit', wait: 9999 }]);
  man('lomax', 'Lomax', 1, 0, 'mp5', [{ p: 'lomax1', wait: 9 }, { p: 'lomax2', wait: 7 }, { p: 'lomax3', wait: 6.5 }, { p: 'lomax2', wait: 5 }], { torch: true, speed: 1.15 });
  // the three who walk and answer the calls
  man('dace', 'Dace', 0, 3, 'akms', [{ p: 'dace1', wait: 6, pose: 'smoke' }, { p: 'dace2', wait: 4 }, { p: 'dace5', wait: 5 }, { p: 'dace4', wait: 6, pose: 'drink' }, { p: 'dace3', wait: 5 }], { start: x ? (g.vars.d0 ??= (Math.random() * 5) | 0) as number : 0 });
  man('kell', 'Kell', 4, 1, 'skorpion', [{ p: 'kell1', wait: 4 }, { p: 'kell2', wait: 6 }, { p: 'kell3', wait: 3 }, { p: 'kell4', wait: 5 }, { p: 'kell3', wait: 1 }, { p: 'kell5', wait: 6 }], { torch: true, start: x ? (g.vars.k0 ??= (Math.random() * 6) | 0) as number : 1 });
  const asleep = () => !!s && !s.varneyUp; const bed = () => BEDS[s?.s.prep.bed ?? 'boiler'], route = [{ p: 'varney1', pose: 'sleep_chair' as const, wait: 9999, until: () => !asleep() && !!s }, { p: x ? 'varney4' : 'varney2', wait: 9999, until: asleep }, ...(x ? [] : [{ p: 'varney3', wait: 11, pose: 'drink' as const }])] as Parameters<Game['npc']>[0]['route'];
  const v = man('varney', 'Varney', 3, 2, 'uzi', route, { hearing: 1 });
  const e = v as unknown as { sight(): number; lookAround(): void }, see = e.sight.bind(v), look = e.lookAround.bind(v), shut = () => v.state.pose === 'sleep_chair' && v.mode === 'routine'; e.sight = () => (shut() ? 0 : see()); e.lookAround = () => { if (!shut()) look(); }; // asleep: no eyes
  // the eleven
  const h = (id: string, name: string, outfit: 'hostage_m' | 'hostage_f' | 'suit' | 'suit_grey' | 'waiter', face: number, hair: number, pose: 'kneel' | 'cuffed' | 'cower' | 'sit' | 'sit_desk' | 'pray') => { const f = outfit === 'hostage_f'; g.npc({ id, name, look: { outfit, face, hair, weapon: 'none', seed: id.charCodeAt(2) + face * 3 }, route: [{ p: id, wait: 9999, pose }], armed: false, passive: true, hp: 1, tag: 'ignore' }); void f; };
  h('ht1', 'Anna Reiss, the telex operator', 'hostage_f', 0, 1, 'cuffed'); h('ht2', 'Mr Doyle, the clerk', 'hostage_m', 2, 0, 'cuffed'); h('ht3', 'Mr Farrow, the porter', 'hostage_m', 4, 2, 'cuffed');
  h('hb1', 'Mrs Lindqvist, a visitor', 'hostage_f', 1, 0, 'cower'); h('hb2', 'Mr Osei, a visitor', 'hostage_m', 3, 1, 'cower'); h('hb3', 'Constable Webb', 'hostage_m', 0, 2, 'cuffed'); h('hb4', 'Tomas, the cook', 'waiter', 1, 1, 'cower'); h('hb5', 'Miss Adair, a visitor', 'hostage_f', 2, 2, 'cower'); h('hb6', 'Mr Quill, the attache', 'suit_grey', 4, 0, 'cower');
  h('hs1', 'Ilse Marr, the secretary', 'hostage_f', 2, 1, 'kneel'); h('hs2', 'Ambassador Hollin', 'suit', 3, 2, 'cuffed');
  s = new Siege(g); { const q = bed(); if (s.s.prep.bed !== 'boiler') { v.d.route = [{ ...route[0], p: q.at, yaw: q.yaw }, { ...route[1], p: q.up, yaw: q.upYaw }]; const at = g.where(q.at); v.pos.copy(at); v.prev.copy(at); v.yaw = v.prevYaw = q.yaw * Math.PI / 180; } } g.masking = s.mask; const q = s; g.on('shot', (e) => q.shot((e as { pos: THREE.Vector3 }).pos)); g.on('shot', () => g.after(0.09, () => { if (g.gun.locked) { g.sound('gun_slide_lock', undefined, 1); g.sound('gun_slide_back', undefined, 0.8); } })); // no counter on the screen: the last round must be heard, above all in the dark
  things(g, q); return q;
}
function things(g: Game, s: Siege) {
  s.prep.things();
  // Normal: study the rooms in the order in which they are easiest
  g.guide(() => {
    const p = g.player.pos, done = (k: string) => s.s.cleared.includes(k), duct = p.y > DUCT - 0.3 && p.y < F - 0.2 && p.z < 15;
    if (s.s.out) return null; if (s.s.free) return 'All of them are down. To the front door on the ground floor. Hold {use} to take the bar off.';
    if (!done('telex')) return p.y > ROOF - 0.4 && p.z > 4.5 ? 'The big chimney stack in the north-east of the roof has an iron door for the sweep. Behind it, climbing irons lead down the old boiler flue to a duct over the telex room.' : p.x > 24.9 && p.z < 4.6 && p.y > DUCT + 0.4 ? 'Down the irons: {back} goes down, {forward} goes up. Halfway there is an iron door on the west side. Open it, look into the duct and press {forward}.' : p.x > 23.5 && p.z < 4.6 && p.y > DUCT - 0.4 ? 'The duct runs west, then south, to a grille in the ceiling of the telex room.' : duct ? 'The grille over the telex room is at the south end. Wait back in the dark until both men sit at the table. Then slide forward: one head, and the other at once.' : 'First the telex room, on the ground floor in the east. The best place is the duct in its ceiling: you see both men from there.';
    if (!done('study')) return duct ? 'The study is right above. Climb out of the duct into the listening closet behind its mirror. You can see and shoot through that glass.' : p.y > F - 0.3 && p.y < ROOF - 1 && p.x > 22.3 && p.x < 25.5 && p.z > 11.6 && p.z < 13.55 ? 'Behind the mirror. Mercer sits by the fire. Wait until the other, Lomax, stands still. Then both heads, quickly, straight through the glass.' : p.y > F - 0.3 && p.y < ROOF - 1 && p.x > 20.3 && p.x < 27.3 && p.z >= 13.55 ? 'You are in the study itself. Two men, and they see each other: both heads, quickly.' : 'Now the study, first floor, east. The listening closet behind its mirror is the place for it.';
    /* at the door to the gallery: he hears where Crewe is, before he opens it */ if (!done('ball') && p.y > F - 0.3 && p.y < ROOF - 1 && p.x > 11.7 && p.x < 13.8 && p.z > 12.2 && p.z < 14.6 && !(s.s.quiet && g.get('dace')!.alive)) { const c = g.get('crewe')!; if (c.alive && c.mode === 'routine') return c.stop === 0 && c.state.speed < 0.1 ? 'The steps have stopped at the far end of the gallery, in the south. Now, through the door.' : 'Steps behind this door: the man on the gallery walks up and down. Wait here until they stop far off.'; }
    if (!done('ball') && s.s.quiet) { /* nobody answers from the study: one of the two comes up, and what he finds there ends it */ const d = [g.get('dace')!, g.get('kell')!].find((n) => n.alive); if (d && p.y > F - 0.3 && p.y < ROOF - 1) return `${d.id === 'dace' ? 'Dace' : 'Kell'} will come to look into the study. Be at the head of the stairs before him, and have him there: once he finds a body he warns the whole house.`; if (!d) return 'Nobody comes to look any more. Now the ballroom, in the west: the door on the west side of the landing leads to its gallery. One man up there, one below.'; }
    if (!done('ball')) return 'Last the ballroom, in the west. One man on the gallery upstairs, one below. The door on the west side of the landing leads to the gallery. Watch for the men who walk the house.';
    const up = ['dace', 'kell', 'varney'].map((q) => g.get(q)!).filter((n) => n.alive).map((n) => ({ dace: 'Dace usually walks the ground floor and smokes in the hall.', kell: 'Kell walks the first floor with a torch.', varney: 'Varney had lain down to sleep, in the boiler room or the dining room.' })[n.id as 'dace']); return up.length ? `The three rooms are safe. ${up.join(' ')}` : null;
  });
  // the clockwork: 30, 60, 90; it runs three seconds after your last touch
  const show = () => { g.level.removeDyn('timer'); g.level.addDyn('timer', 'm3_timer', TIMER, 0, { set: s.s.set }, false); }; if (s.s.set) show();
  g.interact({ id: 'timer', word: () => `wind the timer to ${(s.s.set % 3 + 1) * 30} seconds`, pos: [TIMER[0], TIMER[1] + 0.1, TIMER[2] + 0.06], r: 0.4, once: false, sound: 'timer_wind', noise: 1.2, when: () => s.s.timer <= 0 && !s.s.red && s.s.dark <= 0, use: () => { s.s.set = (s.s.set % 3) + 1; s.s.wind = 3; show(); g.complete('timer'); } });
  g.targets.push({ pos: new THREE.Vector3(TIMER[0], TIMER[1], 4.7), r: 0.55, on: true, hit(p) { if (s.s.red || s.s.dark > 0) return; g.sound('power_arc', p, 1); g.noise(p, 13, 'break'); s.blackout('shot'); } });
  // from inside the flue whoever stands upright has the brick over the opening between his eye and the ash door: a chain at his chest draws the bolt
  { const ash = g.level.grates.find((q) => q.d.id === 'ash')!, z = FLUE.z + FLUE.r; g.level.addDyn('ashpull', 'm3_ashpull', [FLUE.low, FLUE.foot, z], 0, undefined, false); g.interact({ id: 'ashpull', word: 'pull the chain: ash door', pos: [FLUE.low + 0.265, FLUE.foot + 1.275, z - 0.05], r: 0.42, once: false, when: () => !ash.open && g.player.pos.z < z && g.player.pos.y < FLUE.foot + 1, use: () => { ash.setOpen(); g.level.sound.closed.set('ash', 0); g.sound('vent_grate_off', ash.group.position, 0.7); g.noise(ash.group.position, 3.4, 'odd'); } }); }
  g.interact({ id: 'winch', word: 'let the chandelier fall', pos: [4.75, 8.05, 15.3], r: 0.5, hold: 2.6, holdSound: 'chain_hoist', noise: 1.5, use: () => s.dropChandelier() });
  g.targets.push({ pos: new THREE.Vector3(4.6, 6.85, 14.6), r: 0.13, on: true, hit(p) { this.on = false; g.sound('bullet_metal', p, 1); s.dropChandelier(); } });
  // the dumb waiter: look up and pull to go up, look down and pull to go down; from outside, the rope brings it
  const car = new THREE.Vector3(17.08, 1, 0.8); g.every(0.05, () => { const c = g.level.dyn.lift; if (c) car.set(17.08, c.position.y + 0.55, 0.8); });
  g.interact({ id: 'rope', word: () => (g.player.pitch > -0.02 ? 'pull yourself up' : 'let yourself down'), pos: car, r: 0.55, once: false, sound: 'rope_slide', noise: 1.5, when: () => s.inCar() && (g.player.pitch > -0.02 ? s.s.lift < 2 : s.s.lift > 0) /* at the top there is no further up */, use: () => { s.s.lift = Math.max(0, Math.min(2, s.s.lift + (g.player.pitch > -0.02 ? 1 : -1))); } });
  for (const [i, y] of [B, 0, F].entries()) g.interact({ id: 'bell' + i, word: 'fetch the dumb waiter', pos: [17.42, y + 1.35, 1.24], r: 0.22, once: false, sound: 'rope_slide', noise: 2.5, when: () => s.s.lift !== i, use: () => { s.s.lift = i; } });
  // the way out
  g.interact({ id: 'front', word: 'take the bar off the door', pos: [15.5, 1.1, 21.55], r: 0.7, hold: 1.8, noise: 3, when: () => s.s.free && !s.s.out, use: () => { g.level.removeDyn('bar'); s.openFront(); } });
  g.on('door', (x) => { const d = x as { d: { id: string }; locked: boolean }; if (d.locked && d.d.id.startsWith('front')) g.tell('A bar lies across the front door. It comes off when all nine are down.'); });
  if (s.s.free) s.gather();
  // sound of the place
  g.loop('amb_city', [15, 6, 30], 0.35, { r: 60 }); g.loop('police_crowd_far', [15, 3, 34], 0.5, { r: 45 }); s.hum = g.loop('amb_fluorescent', [25.6, 2.6, 19.2], 0.25, { r: 9 }); g.loop('amb_fire', [23.8, F + 0.4, 14], 0.5, { r: 9 }); g.loop('amb_generator', [24, B + 1, 6], 0.14, { r: 10 }); g.loop('amb_vent', [22.9, 3.4, 10], 0.25, { r: 12 }); g.loop('hostage_whimper', [2.2, 0.6, 18], 0.12, { r: 14, rate: 0.95 });
}
