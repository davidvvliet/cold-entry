/**
 * CABIN ALTITUDE. The design is docs/M11-CARGO.md, the measured drawing comes from tools/m11-plan.ts. Hidden (src/missions/index.ts): only `?auto=m11_cabin` reaches it.
 */
import * as THREE from 'three';
import type { LevelBuilder } from '../world/builder';
import type { Game, MissionInfo } from '../game';
import { keyName } from '../core/keys';
import { Air, ENGINES, rush } from './m11/air';
import { build as aircraft } from './m11/build';
import { Lights } from './m11/light';
import { aboard as engines } from './m11/sound';
import { Body } from './m11/body';
import { Load, Sand, Ways, type Heavy } from './m11/load';
import { Man } from './m11/men';
import { Crew } from './m11/crew';
import { End } from './m11/end';
import { Below } from './m11/below';
import { Gear } from './m11/gear';
import { drosk, giveWay } from './m11/drosk';
import { Room, state } from './m11/room';
import { View } from './m11/view';
import { GRILLES, CHAMBER, HATCH, KEEL, SEATS, SOCKETS, SPINE, STEP, THIN, TIRED, TUNNEL, inFloor, inWell, section, type Sock } from './m11/plan';
import { ROUTES } from './m11/bot';
import { Marks } from './m11/marks';
import { Over } from './m11/over';
import { tips } from './m11/tips';

export const info: MissionInfo = {
  id: 'm11_cabin', order: 11, title: 'CABIN ALTITUDE', place: 'Halden HM-60, 7,600 m', date: '3 February 1988, 01:12', line: 'Every section of this aircraft has its own height. You can change it.',
  brief: [
    'The crate in the cargo bay holds the one machine that reads our cipher. Tomorrow it stands inside a mountain, and nobody will see it again. Tonight it goes out over the ramp. Two men of the escort are with it.',
    'Our people wait on a frozen lake. She circles over it until the runway is clear. Let the crate go only there: anywhere else it falls into the forest.',
    'Your parachute hangs in the wheel well where you came aboard. With it you follow the crate. Without it you ride on, and everything has to look as if nobody had been there.',
    'The bay has two halves, fore and aft, with a door between. Both are kept at the air of 2,400 m. The tail behind the rear door has the air of 7,600, like the night outside. A door moves only when the air on both sides is nearly the same.',
    'The red wheel lets air out: that half "climbs". Above 5,000 m the men need a mask, and a mask hangs on four metres of hose. The valve freezes every winter. They will believe it once, for some minutes. Air on the move is loud: do the loud work then.',
    'In the crawl beside the crate is a call button. It rings at the forward station, and everybody in the bay goes forward to answer. Nobody is on the line: do it too often, and somebody comes down to look.',
  ],
  notes: [
    'LAKE: let the crate go only over white ice. In the forest it is lost.',
    'MIDDLE DOOR: down first, then the valve. The aft half climbs alone, and the bell stays quiet.',
    'VALVE with the middle door up: the bell rings. They blame ice for a while, then somebody comes aft.',
    'SAND: pins out, push it aside. To leave no trace, it goes where the crate stood.',
    'PARACHUTE: in the wheel well you came by. Too thick for the crawl over the wing. Pull at 800 m.',
    'HOSE: follow it to its socket on the wall. Shut the tap under it, and the man falls asleep, unless the other one finds him in time.',
    'BOTTLE: twelve minutes. Wall sockets fill it.',
    'FUSE of the ramp lamp: crawl over the bay, by the drum.',
  ],
  strictNote: 'They believe in the ice for four minutes after the bell, then for two. The engineer reads his lamps every half minute. The second false call brings a man down.',
  expertNote: 'She crosses the lake six times, then she lands. The sick man at the rear door looks up sooner, and longer.',
  fog: { color: '#0b0d10', near: 14, far: 90 }, sky: { top: '#04070d', horizon: '#16202e', ground: '#0c131c', stars: 1, moon: [0.82, 0.42, -0.38], clouds: 0 }, pistol: { mags: [13, 13], chambered: true, suppressor: 'good', jams: 1 }, start: 'start',
};
export function build(b: LevelBuilder) { aircraft(b); }
/** Drosk first, at the first start only; the mission itself begins when he sits in the real well. */ export function start(g: Game) { g.objective('crate', 'Send the crate out over the ramp, on to the frozen lake.'); if (start0(g)) return aboard(g); drosk(g, () => aboard(g)); }
/** Where a tester wants to begin, from the address of the page. */ const start0 = (g: Game) => (g.restoring || g.silent || typeof location === 'undefined' ? null : new URLSearchParams(location.search ?? '').get('at'));
/** `?auto=m11_cabin&normal&at=crate`: under the floor beside the crate, the bell has rung, nothing is loosened yet. `&at=ramp`: middle door down, thin air aft, crate and sand loose, the way to the rear door free. */
function later(g: Game, air: Air, from: string) {
  const c = air.c, ramp = from === 'ramp', hole = GRILLES.find((q) => q[0] === (ramp ? 'g_aft' : 'g_crate'))!; g.vars.lain = true; c.show = 0; c.opened = 1; c.cl = c.fore;
  if (ramp) { c.md = false; c.mdT = 0; c.set.aft = 3; c.aft = STEP[3]; c.load.chains = c.sand.chains = false; c.sand.at = 'aside'; c.fuse = true; air.place(); }
  g.after(0, () => { g.player.place(new THREE.Vector3(hole[1] - 1, KEEL.y + 0.02, 0), -Math.PI / 2); g.input.crouchOn = true; });
}
function aboard(g: Game) {
  const air = new Air(g); /* he sits in the left wheel well. The first thing he sees of the bay is the rule itself, and it waits until he looks: then the valve sticks, the air runs out, and the bell rings */ if (!g.vars.lain) { air.c.show = 3; air.c.cl = air.c.well; }
  const from = start0(g); if (from && !g.vars.lain) later(g, air, from);
  const load = new Load(g, air), sand = new Sand(g, air), all = [load, sand] as unknown as Heavy<never>[]; new Ways(g, air, all); const men = [new Man(g, air, load, 'hadek', 'Hadek', 1), new Man(g, air, load, 'orban', 'Orban', 3)], c = air.c;
  men[0].mate = men[1]; men[1].mate = men[0];
  const crew = new Crew(g, air, load, sand, men), below = new Below(g, air), end = new End(g, air, load, sand, crew, below);
  const over = new Over(g, air, crew, men, load, end);
  /** From the engineer's panel both halves can be put back to 2,400 m; not while the tail stands open. */
  const level = crew.level = (say: string) => { if (c.rd) { if (crew.close()) { /* they know of it now: nobody wonders any more */ g.odd = g.odd.filter((o) => o.ignore !== 'rd'); return; } const m = men.find((q) => !q.n.dead && !q.s.asleep && !q.inside); if (m) { m.n.why = 'The rear door stood open and nobody was left who could go and shut it'; m.n.goAlert(false); } return; } air.turn('fore', 1); air.turn('aft', 1); /* and whoever is at the door knocks the pawl loose with the rod that hangs there */ c.pawl = false; g.tell(say); };
  air.onExcuse = () => { if (!crew.errand('valve', 'The bell has rung for too long. Jansa takes a bottle and goes aft to look at the valve.')) level('The bell has rung for too long. The engineer sets both halves back to 2,400 m from his panel.'); };
  /* the first time it was a bad contact. The second time somebody goes and looks who rings there */ air.onRing = (n) => { const again = n > (g.skill.easy ? 2 : 1); g.tell(again ? 'The forward station rings again, and again nobody speaks.' : 'The forward station rings. The bay has to answer: everybody who is awake goes forward.'); if (again) crew.errand('call', 'Somebody rings from the crawl and says nothing. Tessin sends Jansa down to look.'); };
  air.onShut = () => { if (c.rd) return level(''); const m = men.find((q) => !q.n.dead && !q.s.asleep); /* the pawl holds it: on the panel the door is neither up nor down, so somebody has to look before anything is levelled. Jansa goes, and is heard */ if (m && c.pawl && crew.errand('valve', `${m.n.d.name} telephones: the middle door is stuck. On the engineer's panel it is neither up nor down. Jansa takes a bottle and goes to look.`)) return; if (m) level(`${m.n.d.name} telephones: the middle door is stuck. The engineer sets both halves back to 2,400 m.`); };
  /* a dead man before him goes before the tap on the wall behind: whoever looks at him means him */ const e0 = new THREE.Vector3(), d0 = new THREE.Vector3(), q0 = new THREE.Vector3(), body = (p: [number, number, number]) => { g.player.head(e0); g.cam.getWorldDirection(d0); const at = (q: THREE.Vector3) => q.sub(e0).normalize().dot(d0), box = at(q0.set(...p)); return g.npcs.some((n) => n.dead && !n.hidden && n.pos.distanceTo(e0) < 2.7 && (at(n.model.chestPos(q0)) > box || at(q0.copy(n.pos).setY(n.pos.y + 0.3)) > box)); };
  /** whose air it is: the one who hangs on it, or nobody */ const whose = (id: Sock) => (id === 'f' ? (crew.n.yelin.dead ? '' : 'Yelin') : men.find((m) => !m.n.dead && m.s.sock === id && m.s.mask === 'hose')?.n.d.name ?? '');
  for (const [id, p] of Object.entries(SOCKETS) as [Sock, [number, number, number]][]) {
    g.interact({ id: 'cock_' + id, pos: [p[0], p[1] - 0.22, p[2]], r: 0.3, hold: 0.8, once: false, noise: 1.6, when: () => !body(p), idle: () => c[section({ x: p[0] })] < TIRED, word: () => (c[section({ x: p[0] })] < TIRED ? 'no pressure on the line below 3,500 m' : c.cocks[id] ? (whose(id) ? `shut off the air ${whose(id)} breathes` : 'shut the tap: nobody breathes here now') : 'open the tap again'), use: () => { if (c[section({ x: p[0] })] < TIRED) return void g.sound('door_locked', p, 0.4); const who = whose(id); c.cocks[id] = !c.cocks[id]; g.sound('valve_turn', p, 0.4); /* it works slowly, and without a word he believes it has failed */ if (!c.cocks[id] && id === 'f' && who && !crew.asleep('yelin') && c.aft >= THIN) g.tell('Yelin breathes from an empty hose now. In half a minute he sleeps, but first he gets up and feels for the tap. Out of his sight, and work on there.'); } });
    g.interact({ id: 'fill_' + id, pos: [p[0], p[1] + 0.12, p[2]], r: 0.24, hold: 4, once: false, noise: 1.6, idle: () => c[section({ x: p[0] })] < TIRED, word: () => (c[section({ x: p[0] })] < TIRED ? 'no pressure on the line below 3,500 m' : 'fill the bottle'), when: () => c.cocks[id] && c.bottle < 600 && !body(p), use: () => { if (c[section({ x: p[0] })] < TIRED) return void g.sound('door_locked', p, 0.4); c.bottle = 720; } });
  } void SEATS;
  if (!g.vars.lain) { g.vars.lain = true; g.input.crouchOn = false; }
  /* the bell waits for him: it rings when he looks out of a hole from which he sees Hadek and his socket, or at the latest when he stands in the bay */ g.every(0.1, () => { if (c.show !== 3) return; const p = g.player, h = p.head(new THREE.Vector3()), m = men[0].n, S = SOCKETS.d, sees = (q: THREE.Vector3) => g.level.physics.clear('sight', h, q); if ((p.pos.y > -0.1 && p.pos.y < 2 && p.pos.x > 10) || (p.pos.y < -0.5 && h.y > 0.1 && sees(m.head()) && sees(new THREE.Vector3(S[0], S[1], S[2] * 0.93)))) { c.show = 1; c.set.fore = c.set.aft = 3; g.sound('steam_burst', [33, 1.2, 1.8], 0.7); } });
  /* under the floor he stays low by himself; in an open hole he can stand up and look over the floor */ const holes = g.level.grates.filter((q) => inFloor(q.d.id)); g.every(1 / 60, () => { const p = g.player.pos; g.unlit = inWell(p) && c.fall < 0; g.player.mustCrouch = p.y < -0.5 && !inWell(p) && !hole(); /* pressed anywhere else down here the key does nothing: or he would stand up in the next hole without having meant it */ if (g.player.mustCrouch) g.input.crouchOn = true; /* he is as wide as the hole nearly: getting up he comes to the middle of it, or the edge would hold him down without a word */ else if (p.y < -0.5 && !inWell(p) && !g.input.crouch && !g.player.mantle) { const H = hole(); if (H) { const f = (a: number, b: number) => a + Math.max(-0.012, Math.min(0.012, b - a)); p.x = f(p.x, H.d.pos[0]); p.z = f(p.z, H.d.pos[2]); } } g.player.anySide = p.y < -0.5 && !!hole(); });
  /* from below he can pull a grille shut again over his head */ for (const q of holes) { const p0 = q.group.position.clone(), q0 = q.group.quaternion.clone(), shut = () => { q.open = false; q.box.on = true; q.group.position.copy(p0); q.group.quaternion.copy(q0); q.group.updateMatrixWorld(true); }; g.interact({ id: 'lid_' + q.d.id, pos: [q.d.pos[0], q.d.pos[1] - 0.05, q.d.pos[2]], r: 0.42, hold: 0.6, once: false, noise: 2, word: 'pull the grille shut', when: () => q.open && g.player.crouchT > 0.8 && hole() === q && (over.on || g.npcs.some((n) => !n.dead && !n.hidden && n.pos.y > -0.2 && n.pos.y < 1.5 && Math.hypot(n.pos.x - q.d.pos[0], n.pos.z - q.d.pos[2]) < 5)), use: () => { shut(); g.sound('vent_grate_on', q.d.pos, 0.8); } }); }
  const hole = () => { const p = g.player.pos; return p.y < -0.5 ? holes.find((q) => q.open && Math.abs(q.d.pos[0] - p.x) < 0.3 && Math.abs(q.d.pos[2] - p.z) < 0.3) : undefined; };
  g.offer = () => (g.player.mantle || !hole() ? null : { key: null, word: `${keyName('crouch')}  ${g.input.crouch ? 'look out over the floor' : 'duck'}     ${keyName('jump')}  climb out` });
  if (!g.silent) g.every(1 / 60, () => { if (g.input.held.has('jump') && !jumped && hole() && !g.player.mantle && g.player.grounded) { const at = g.player.pos.y; g.after(0.15, () => { if (!g.player.mantle && Math.abs(g.player.pos.y - at) < 0.3) g.refuse('no room to climb out here'); }); } jumped = g.input.held.has('jump'); }); let jumped = false;
  /* whoever stands over an open hole for some seconds sees that the grille is gone, and who looks out of it. Whoever only walks by does not, nor whoever fights for his breath */ { const near = new Map<string, number>(), known = new Set<string>(); g.every(0.25, () => {
    if (c.show || c.out || c.fall >= 0) return; const p = g.player, here = hole(), last = g.skill.easy ? 5 : 3.5;
    for (const n of g.npcs) {
      if (n.dead || n.hidden || n.d.passive || (n.mode !== 'routine' && n.mode !== 'investigate') || n.pos.y < -0.2 || n.pos.y > 1.5) { near.delete(n.id); continue; }
      const e = n.head(new THREE.Vector3()), sees = (o: (typeof holes)[number]) => { const x = o.d.pos[0] - n.pos.x, z = o.d.pos[2] - n.pos.z, L = Math.hypot(x, z); /* right at his feet, or a step away and before him, with nothing between */ return o.open && L < 1.9 && (L < 0.8 || (-Math.sin(n.yaw) * x - Math.cos(n.yaw) * z) / L > 0.25) && g.level.physics.clear('sight', e, new THREE.Vector3(o.d.pos[0], 0.06, o.d.pos[2])); };
      /* somebody under it counts every time, the open hole itself once for each of them */ const his = !!here && sees(here) && g.level.physics.clear('sight', e, p.head(new THREE.Vector3())), q = his ? here : n.mode === 'routine' && /* whoever has come over the bay shuts it himself (over.ts) */ !(over.on && over.s?.who === n.id) ? holes.find((o) => !known.has(n.id + o.d.id) && sees(o)) : undefined;
      if (!q) { near.delete(n.id); continue; } const t = (near.get(n.id) ?? 0) + 0.25; near.set(n.id, t); if (t < last) continue; near.delete(n.id); known.add(n.id + q.d.id);
      if (his) { n.why = `${n.d.name} looked down and saw you in the open hole`; n.lastSeen.copy(p.pos); n.goAlert(true); } else n.investigate(new THREE.Vector3(q.d.pos[0], 0, q.d.pos[2]), 'odd');
    } }); }
  /* over the wing there is room for a man flat on his belly, and no more */ g.every(1 / 60, () => { const q = g.player, to = q.pos.y > SPINE.y - 0.3 && q.pos.x > SPINE.rise - 0.45 && q.pos.x < SPINE.fall + 0.45 ? 1 : 0; q.flat = Math.max(0, Math.min(1, q.flat + (to > q.flat ? 1 : -1) * 0.05)); if (to === 0 && q.flat < 0.051) q.flat = 0; });
  // one tick: men first, then what their heads do
  let t = 0; g.every(1 / 60, () => { if ((t += 1 / 60) >= 0.1) { t -= 0.1; for (const m of men) m.step(0.1); crew.step(0.1); } for (const m of men) m.pose(); crew.pose(); });
  /* the engines, by the room he is in and dulled in thin air; the opening hands them over running */ engines(g, () => (c.fall >= 0 || air.down ? null : c[section(g.player.pos)]));
  /* the hiss lives only as long as air moves: a loop at volume nought would lose its voice to other sounds */ const hiss: Record<'fore' | 'aft', ReturnType<Game['loop']> | null> = { fore: null, aft: null }, hear = (h: 'fore' | 'aft') => { /* from the moment the wheel turns, before the needle has gathered way */ const v = Math.max(rush(c.v[h]), Math.abs(STEP[c.set[h]] - c[h]) > 150 ? 0.25 : 0); if (v > 0.04 && !hiss[h]) hiss[h] = g.loop('amb_rain_heavy', [h === 'fore' ? 20.9 : 32.7, 1.2, 1.7], 0.1, { r: 34, rate: c.v[h] > 0 ? 1.7 : 1.2, ref: 7 }); else if (v < 0.02 && hiss[h]) { hiss[h]!.stop(); hiss[h] = null; } hiss[h]?.gain(0.1 + v * 1.25, 0.25); };
  /* a loop begun before the first click has no sound device and stays dumb: begin it again */ g.every(0.5, () => { for (const l of (g as unknown as { loops: { on: boolean; r: number; h: { ended?: boolean } | null }[] }).loops) if (l.on && l.r > 0 && l.h?.ended) l.on = false; });
  /* a hatch to the night draws: one hears it before one sees it */ const night: ReturnType<Game['loop']>[] = [], draws: [() => boolean, [number, number, number]][] = [[() => c.hatch, [HATCH.x, KEEL.y + 0.5, 0]], [() => c.h.lo, [TUNNEL, KEEL.y + 0.5, -CHAMBER.z1]], [() => c.h.ro, [TUNNEL, KEEL.y + 0.5, CHAMBER.z1]]];
  g.every(0.1, () => { hear('fore'); hear('aft'); draws.forEach(([open, at], i) => { const on = open() && c.fall < 0; if (on && !night[i]) (night[i] = g.loop('amb_wind_mountain', at, 0.08, { r: 13, rate: 1.35, ref: 2.2 })).gain(0.5, 0.4); else if (!on && night[i]) { night[i].stop(); delete night[i]; } }); });
  // once: when the first height is reached and nobody looks for him
  g.every(1, () => { if (!g.vars.saved && c.aft > THIN + 400 && !g.alarmed && men.every((m) => m.n.mode !== 'alert')) { g.vars.saved = true; g.saveCheckpoint(); } });
  tips(g, air, end);
  /* his own breath in the mask: the surest sign that the air is too thin */ const own = g.loop('breath_calm', undefined, 0, { rate: 0.8, bus: 'ui' /* in his own ears, so it is not dulled with the world */ }); g.every(0.2, () => own.gain(state(c[section(g.player.pos)]) === 2 && c.bottle > 0 ? 0.35 : 0, 0.6));
  new Room(g, air); new Body(g, air, all); new View(g, air, load, sand, men).lit = () => crew.lit(); new Gear(g, air, crew, end); new Marks(g, air); new Lights(g, air); Object.assign(globalThis, { t1: { air, load, sand, men, crew, end, over } });
}
export const bot: typeof ROUTES.bot = (g, b) => { giveWay(g); return ROUTES.bot(g, b); };
