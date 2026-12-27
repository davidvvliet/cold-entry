import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import { BOAT, F, L2, waterAt } from './plan';
import { timetable } from './people';
type Gen = Generator<unknown, void, unknown>;
/** Test pilots: ?route=shot (chapel, under the horn) | torpedo (never fires) | miss (throws the round away, then the hoist) | crane | bell (rings the watch on, then as shot) | reckless | tools */
export function* play(g: Game, b: Bot): Generator<unknown, void, unknown> {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('route') : null, route = q ?? 'shot'; b.say('route ' + route);
  if (route === 'torpedo') yield* upper(g, b, false); else if (route === 'miss') yield* upper(g, b, true); else if (route === 'crane') yield* crane(g, b); else if (route === 'reckless') yield* reckless(g, b); else if (route === 'bell') yield* shot(g, b, true); else if (route === 'tools') yield* tools(g, b); else if (route === 'shot') yield* shot(g, b); else throw new Error(`m4 has no route "${route}"`);
}
const clock = (g: Game) => g.vars.clock as number;
const far = (g: Game, r: number, ...ids: string[]) => ids.every((i) => { const n = g.get(i); return !n || n.dead || n.pos.distanceTo(g.player.pos) > r; });
/** Nobody near is looking this way. */
const clear = (g: Game, r = 11, ignore: string[] = []) => g.npcs.every((n) => { if (n.dead || ignore.includes(n.id) || Math.abs(n.pos.y - g.player.pos.y) > 4) return true; const d = n.pos.clone().sub(g.player.pos); const L = Math.hypot(d.x, d.z); if (L > r) return true; return (Math.sin(n.yaw) * d.x + Math.cos(n.yaw) * d.z) / L < 0.25 && L > 2.5; });

/** These men are far, or have their backs to us. */
const away = (g: Game, r: number, ...ids: string[]) => ids.every((i) => { const n = g.get(i); if (!n || n.dead) return true; const dx = g.player.pos.x - n.pos.x, dz = g.player.pos.z - n.pos.z, L = Math.hypot(dx, dz); return L > r || (Math.sin(n.yaw) * dx + Math.cos(n.yaw) * dz) / (L + 0.01) > 0.1; });
/** Nobody on the west quay or across the water is looking at the crossing between the dock stair and the divers' door. */
const sees = (g: Game, id: string) => { const n = g.get(id); if (!n || n.dead) return false; const h = n.head(new THREE.Vector3()), at = new THREE.Vector3(-7, 1.2, 10); return g.level.physics.clear('sight', h, at) !== false; };
/** The quay from the dock stair to the divers' door is his: nobody who could see it is looking, and the aide is not standing on it. */
/** He looks at the open piece in front of the divers' door, from near enough to make somebody out there. */
const faces = (g: Game, id: string, r: number) => { const n = g.get(id); if (!n || n.dead) return false; const dx = -10 - n.pos.x, dz = 9.6 - n.pos.z, L = Math.hypot(dx, dz); return L < r && (Math.sin(n.yaw) * dx + Math.cos(n.yaw) * dz) / (L + 0.01) < 0.1; };
/** By the timetable on the wall Varga and his aide stay where they are for another s seconds, and they are not on their way just now. */
const stay = (g: Game, s: number) => { const so = g.get('sorin')!, q = timetable(g.vars.order as Parameters<typeof timetable>[0])[so.stop]; return so.dead || (q ? so.pos.distanceTo(g.where('s_' + q.at)) < 0.8 && q.until - clock(g) > s : so.state.speed < 0.1); };
const gap = (g: Game) => { const il = g.get('ilic')!, so = g.get('sorin')!; return (il.dead || il.pos.z < -7 || (il.stop === 0 && il.pos.z < 1)) && far(g, 13, 'lund') && (far(g, 14, 'lund') || away(g, 30, 'lund')) && ['bruno', 'petar', 'belov', 'varga'].every((n) => !sees(g, n) || !faces(g, n, 16) /* it is dim here: across the water, twenty metres and more, nobody makes out a running man */) && clear(g, 14) && (so.pos.y > 1 || !sees(g, 'sorin') || so.pos.distanceTo(g.player.pos) > 24); };
/** Along the dock floor beneath the boat, dry shod, and up the west dock stair. */
function* underBoat(g: Game, b: Bot): Gen {
  yield* b.to([3, F, -29], { mode: 'run' }); yield* b.to([1.6, F, -25.6], { mode: 'walk', look: [0, -1.4, -20] }); yield* b.wait(1); yield* b.wait(() => away(g, 16, 'dragan'), 40); yield* b.to([-2.3, F, -19], { mode: 'run' }); yield* b.to([-2.3, F, -13], { mode: 'walk' }); yield* b.wait(() => away(g, 14, 'dragan'), 30); yield* b.to([-2.3, F, -2], { mode: 'run' }); yield* b.to([-2.3, F, 16], { mode: 'run', timeout: 40 }); yield* b.to([-3.9, F, 17.3]); yield* b.to([-6.3, F, 17.4]); yield* b.to([-6.3, 0, 14.8], { mode: 'crouch' });
}
/** Down the divers' well, through the tunnel into the dock, and north along the hull to the outfall. */
function* wellOut(g: Game, b: Bot): Gen {
  g.input.crouchOn = false; yield* b.to([-14.45, -2, 6.1], { mode: 'walk', until: () => g.player.pos.y < -0.8, timeout: 5 }); yield* b.to([-13.2, -2, 6], { mode: 'walk' }); yield* b.to([-3.9, -2, 6], { mode: 'crouch', timeout: 25 }); yield* b.to([-4.1, 0, 0], { mode: 'crouch' }); if ((g.vars.level as number) < -1.8) { yield* b.to([-4.1, 0, -12], { mode: 'crouch' }); yield* b.to([-2.7, 0, -13.2], { mode: 'crouch' }); yield* b.to([-2.7, 0, -16.4], { mode: 'crouch' }); } yield* b.to([-4.1, 0, -23.8], { mode: 'crouch' }); yield* b.to([2.6, 0, -26.4], { mode: 'crouch', until: () => !!g.over }); b.say('water ' + (g.vars.level as number).toFixed(2));
}
function* toDivers(g: Game, b: Bot, patient = false): Gen {
  yield* b.wait(() => gap(g) && (!patient || g.get('lund')!.dead || g.get('lund')!.pos.z < -1) /* he has only just turned to go: he would hear somebody run eight metres behind him */, 460); yield* b.to([-6.3, 0, 11.2], { mode: 'run' }); yield* b.to([-6.6, 0, 9.4], { mode: 'run' }); yield* b.to([-11.6, 0, 9.6], { mode: 'run' }); yield* b.go('nav_divers', { mode: 'walk' }); const d = g.door('divers'); yield* b.to([-13.7, 0, 9.4], { mode: 'walk' }); yield* b.use([-12.7, 1.1, 9.7], () => d.target < 0.5);
}
function* ringOn(g: Game, b: Bot, at: [number, number, number], list: number[]): Gen { for (const n of list) { if (clock(g) > n - 14) continue; yield* b.use(at, () => clock(g) >= n - 0.1); if (b.failed) return; b.say('rang the bell, clock ' + clock(g).toFixed(0)); yield* b.wait(2); } }
function* shot(g: Game, b: Bot, bell = false): Gen {
  // Expert may start him in the chapel, before any horn: then the way is the hoist, which every order leads to
  if ((g.vars.order as string[])[0] === 'chapel') { b.say('chapel first: taking the high road'); yield* upper(g, b, false); return; }
  yield* underBoat(g, b); yield* toDivers(g, b); const d = g.door('divers'); yield* b.to([-16.3, 0, 7.8]); yield* b.use([-16.3, 0.85, 7.1], () => !!g.vars.set);
  yield* b.to([-17.2, 0, 9.2]); const gr = g.level.grates.find((x) => x.d.id === 'diversduct')!, gc = g.level.grates.find((x) => x.d.id === 'chapelduct')!; yield* b.use([-17.2, 1.4, 10.6], () => gr.open); yield* b.climb([-17.2, 0.9, 11.5]); yield* b.to([-17.2, 0.9, 11.9], { mode: 'crouch' }); yield* b.use([-17.2, 1.4, 13], () => gc.open);
  const v = g.get('varga')!, at = () => v.mode === 'routine' && v.pos.distanceTo(g.where('v_chapel')) < 0.5; const m = (window as never as { m4: { mc: { horn: boolean; warn: boolean } } }).m4.mc;
  yield* b.to([-17.2, 0.9, 11.0], { mode: 'crouch' }); if (bell) { yield* b.to([-17.2, 0.9, 10.2], { mode: 'crouch' }); yield* b.to([-15.9, 0, 9.5]); yield* ringOn(g, b, [-15.9, 1.45, 10.48], [240, 480].slice(0, (g.vars.order as string[]).indexOf('chapel'))); if (b.failed) return; yield* b.to([-17.2, 0, 9.4]); yield* b.climb([-17.2, 0.9, 11.0]); } yield* b.wait(at, 620); if (b.failed) return; b.say('Varga in the chapel at ' + clock(g).toFixed(0)); g.input.crouchOn = true; g.input.press('lock'); yield* b.wait(() => m.warn && at(), 140); /* not at once: at the grille Varga has him before his eyes when he looks round, and it takes only two seconds to get there and aim */ yield* b.wait(() => (g.vars.horns as number[]).some((h) => h - clock(g) < 2.6 && h - clock(g) > -1), 8); yield* b.to([-17.47, 0.9, 11.75], { mode: 'crouch', near: 0.08 }); yield* b.shoot('varga', { max: 1, when: () => m.horn }); if (b.failed) return;
  yield* b.wait(1.5); yield* b.to([-17.2, 0.9, 10.2], { mode: 'crouch' }); yield* b.to([-15.2, 0, 8.9]); yield* b.to([-14.45, 0, 7.6], { mode: 'walk' }); yield* wellOut(g, b);
}
/** Pump room, stair, ducts, cable loft: ready above the brow. */
function* loft(g: Game, b: Bot): Gen {
  yield* b.to([3, F, -39], { mode: 'run' }); yield* b.to([2.6, F, -37.3]); yield* b.to([-0.7, -3.6, -37.3]); const n = g.get('yanko')!; yield* b.use([-1.75, -2.5, -37.3], () => g.door('pump').target > 0.5); yield* b.wait(() => n.stop === 0 && n.state.pose === 'operate' && n.state.speed < 0.1, 60); yield* b.go('nav_pump', { mode: 'walk' }); yield* b.choke('yanko'); yield* b.go([-10.0, -3.6, -37.4], { mode: 'walk' }); yield* b.use([-10.86, -2.1, -37.4], () => !!g.vars.bill);
  yield* b.go([-12.1, 0, -33], { mode: 'walk' }); const gr = g.level.grates.find((x) => x.d.id === 'stairduct')!; yield* b.use([-12.9, 1.7, -33], () => gr.open); yield* b.climb([-14.2, 1.2, -33]); yield* b.to([-18.1, 1.2, -33], { mode: 'crouch', near: 0.1, until: () => !!g.player.hang }); b.failed = null; yield* b.rungs(4.7); b.say(`top of the riser, y ${g.player.pos.y.toFixed(2)}`); yield* b.to([-18, 4.7, -31.5], { mode: 'crouch' }); yield* b.to([-18, 4.7, -24.7], { mode: 'crouch' }); yield* b.climb([-16.9, L2, -23.6]); yield* b.to([-14.6, L2, -22.9]);
}
function* dropIt(g: Game, b: Bot): Gen {
  const v = g.get('varga')!; const d = g.get('dragan')!; yield* b.wait(() => v.dead || v.d.route[v.stop].p === 'v_brow' || g.skill.expert && v.pos.y < 2 && v.d.route[v.stop + 1]?.p === 'v_brow' /* his last stop before he boards: deal with the gantry man on this visit, the next one is too late */ || (v.d.route[v.stop].p === 'v_land' && clock(g) > 590) || (v.d.route[v.stop].p === 'v_safe' && clock(g) > (g.vars.scare as number) + 8), 720); if (b.failed) return;
  yield* b.to([-13.6, L2, -22.9]); if (g.door('loft').target < 0.5) yield* b.use([-12.7, L2 + 1.1, -22.9], () => g.door('loft').target > 0.5); // the gantry man comes to this end and turns his back on the door
  if (!d.dead) { yield* b.wait(() => d.d.route![d.stop].p === 'dragan1' && d.mode === 'routine' && d.pos.distanceTo(g.where('dragan1')) < 0.5 && (!g.skill.expert || Math.abs(d.state.lookYaw) < 0.3), 110); yield* b.to([-12, L2, -22.6], { mode: 'walk' }); yield* b.choke('dragan'); if (b.failed) return; /* into the loft with him: out on the gantry Oksa finds him from below */ yield* b.drag('dragan', [-14.2, L2, -22.9]); yield* b.to([-13.6, L2, -22.9], { mode: 'crouch' }); yield* b.to([-12, L2, -22.6], { mode: 'crouch' }); if (b.failed) return; }
  const il = g.get('ilic')!; if (g.player.pos.x > -11.5) yield* b.to([-11.9, L2, -12.4], { mode: 'crouch', timeout: 20 }); yield* b.to([-12.1, L2, -17], { mode: 'crouch', timeout: 30 }); yield* b.wait(() => v.d.route![v.stop].p === 'v_brow' && v.pos.distanceTo(g.where('v_brow')) < 9 && (il.dead || away(g, 9, 'ilic')), 300);
  yield* b.to([-12.1, L2, -9], { mode: 'crouch', timeout: 30 }); yield* b.to([-11.3, L2, -8], { mode: 'crouch' }); yield* b.to([-9.1, L2, -8], { mode: 'crouch' });
  yield* b.look([-8.46, L2 + 0.98, -8]); yield* b.wait(() => v.pos.distanceTo(g.where('v_brow')) < 0.5, 90); b.say('Varga at the brow at ' + clock(g).toFixed(0)); yield* b.use([-8.46, L2 + 0.98, -8], () => !!g.vars.torp, 1.1); yield* b.wait(1.2); if (!v.dead) { b.failed = 'the torpedo missed him'; return; }
  // he is dead and nobody is counting any more: back into the dark until they have stopped looking
  yield* b.to([-11.4, L2, -8.1], { mode: 'crouch' }); yield* b.to([-12.1, L2, -9.5], { mode: 'crouch' }); yield* b.to([-12.1, L2, -22.8], { mode: 'crouch', timeout: 40 }); yield* b.to([-15.5, L2, -22.9], { mode: 'crouch' }); yield* b.wait(55);
  yield* b.wait(() => ['lund', 'belov', 'sorin', 'ilic'].every((i) => g.get(i)!.mode === 'routine' || g.get(i)!.dead), 90); b.failed = null; yield* b.to([-12.3, L2, -22.6], { mode: 'crouch' }); yield* b.to([-11.9, L2, -13.4], { mode: 'crouch', timeout: 40 });
  // Ilic has to be walking away below, and Lund down at the south end
  const lu = g.get('lund')!; yield* b.wait(() => (il.dead || (il.stop === 1 && il.pos.z > -9)) && (lu.dead || (lu.pos.z > -4 && (lu.stop === 3 || lu.stop === 2 || lu.pos.z > 8))), 260); b.failed = null;
  // off the gantry into the dock: she draws enough water to dive now
  yield* b.to([-11.3, L2, -12.6], { mode: 'crouch' }); yield* b.to([-3.9, L2, -12.7], { mode: 'crouch', timeout: 20 }); yield* b.to([-3.9, L2, -14.6], { mode: 'walk', until: () => g.player.pos.y < 1, timeout: 8 });
  yield* b.to([-3.7, 0, -23.8], { mode: 'walk', timeout: 25 }); yield* b.to([2.6, 0, -26.4], { mode: 'walk', until: () => !!g.over });
}
function* upper(g: Game, b: Bot, miss: boolean): Gen {
  yield* loft(g, b); if (b.failed) return; const v = g.get('varga')!;
  if (miss) { yield* b.wait(() => v.d.route[v.stop].p === 'v_gantry' && v.pos.distanceTo(g.where('v_gantry')) < 0.5 && (!g.skill.expert || g.get('dragan')!.pos.x > 5), 520); const h = v.head(new THREE.Vector3()); yield* b.to([-13.4, L2, -21.5]); g.input.held.add('ads'); yield* b.look(h.setY(h.y + 0.7)); yield* b.wait(0.8); g.input.press('fire'); yield* b.wait(0.2); g.input.held.delete('ads'); b.say('missed on purpose at ' + clock(g).toFixed(0)); yield* b.to([-16.5, L2, -23.8], { mode: 'crouch' }); }
  // nobody has to sit out his whole tour: two watches struck early, and the third left to come by itself or he walks straight aboard
  else { yield* b.to([-14.1, L2, -21.6]); yield* ringOn(g, b, [-14.1, L2 + 1.45, -20.72], [240, 480]); }
  yield* dropIt(g, b);
}
function* crane(g: Game, b: Bot): Gen {
  if ((g.vars.order as string[])[0] === 'chapel') { b.say('chapel first: taking the high road'); yield* upper(g, b, false); return; }
  yield* underBoat(g, b); yield* toDivers(g, b, g.skill.expert); const d = g.door('divers'), v = g.get('varga')!; yield* b.to([-16.3, 0, 7.8]); yield* b.use([-16.3, 0.85, 7.1], () => !!g.vars.set); yield* b.to([-15.9, 0, 9.5]); yield* ringOn(g, b, [-15.9, 1.45, 10.48], (g.vars.order as string[]).indexOf('chapel') > 1 ? [240] : [] /* he and his aide are on the quay after the second bell */); if (b.failed) return; yield* b.wait(20); let ilicAt = 0; yield* b.wait(() => clock(g) > [0, 95, g.skill.expert ? 300 : 415 /* there it was too late: his way is free about every two minutes, and whoever misses the first time is not done before she sails */][(g.vars.order as string[]).indexOf('chapel')] && g.get('lund')!.pos.z < -6 && far(g, 9, 'sorin') && stay(g, 16) && clear(g, 9) && (!g.skill.expert || g.get('ilic')!.pos.z < -4 || /* or he has just come to the rail above and looks out over the water */ (ilicAt = g.get('ilic')!.pos.z > 2.2 && g.get('ilic')!.state.speed < 0.1 && Math.sin(g.get('ilic')!.yaw) < -0.9 ? ilicAt || g.time : 0) > 0 && g.time - ilicAt < 3), 620); if (b.failed) return;
  yield* b.to([-13.7, 0, 9.4]); yield* b.use([-12.7, 1.1, 9.7], () => d.target > 0.5); yield* b.to([-11.9, 0, 9.7]); yield* b.to([-12.0, 0, 20.3], { mode: 'walk' });
  yield* b.use([-12.32, 1.3, 20.2], () => !!g.vars.craneRun); yield* b.wait(() => (g.vars.craneZ as number) < 11.5); yield* b.use([-12.32, 1.3, 20.2], () => !g.vars.craneRun); b.say('load at ' + (g.vars.craneZ as number).toFixed(2)); { /* they stand four metres from the lever while he prays, and may come round by the south end: wait in the black corner */ yield* b.go([-11.8, 0, 26.9], { mode: 'walk' }); g.input.crouchOn = true; yield* b.wait(() => v.d.route![v.stop].p === 'v_land' && v.pos.distanceTo(g.where('v_land')) < 0.45, 420); if (b.failed) return; yield* b.go([-11.9, 0, 21.6], { mode: 'walk' }); g.input.crouchOn = true; } yield* b.to([-12.05, 0, 20.7], { mode: 'crouch' });
  yield* b.wait(() => v.mode === 'routine' && v.d.route[v.stop].p === 'v_land' && v.pos.distanceTo(g.where('v_land')) < 0.45, 400); if (b.failed) return; b.say('Varga under the load at ' + clock(g).toFixed(0)); yield* b.use([-12.32, 1.3, 20.95], () => !!g.vars.load, 0.7); yield* b.wait(1.4); if (!v.dead) { b.failed = 'the load missed him'; return; }
  // the south end is lit and Petar stands in it: go to ground in the black corner by the lever, then home the way he came, through the chapel and the crawlway to the well
  yield* b.go([-10.9, 0, 25.4], { mode: 'walk' }); g.input.crouchOn = true; yield* b.wait(30); const calm = () => g.npcs.every((n) => n.dead || n.mode === 'routine' || n.pos.distanceTo(g.player.pos) > 24);
  yield* b.wait(() => calm() && far(g, 14, 'lund', 'sorin', 'petar') && away(g, 30, 'lund', 'sorin', 'belov', 'petar', 'ilic'), 90); b.failed = null; yield* b.to([-11.9, 0, 18.6], { mode: 'crouch' }); /* Lund's round passes the chapel door: go as long as he is up at the north end. The men on the west quay are too far to see him here */ const lu = g.get('lund')!; yield* b.wait(() => (lu.dead || lu.pos.z < -2) && far(g, 11, 'sorin', 'petar') && away(g, 15, 'belov', 'ilic', 'petar', 'sorin'), 150); b.failed = null;
  yield* b.to([-12.2, 0, 17.1], { mode: 'walk' }); yield* b.to([-14.0, 0, 16.2], { mode: 'walk' }); yield* b.to([-17.2, 0, 14.0], { mode: 'crouch' });
  const gc = g.level.grates.find((x) => x.d.id === 'chapelduct')!, gr = g.level.grates.find((x) => x.d.id === 'diversduct')!; yield* b.use([-17.2, 1.4, 13], () => gc.open); yield* b.climb([-17.2, 0.9, 12.2]); yield* b.to([-17.2, 0.9, 11.4], { mode: 'crouch' }); if (!gr.open) yield* b.use([-17.2, 1.4, 10.6], () => gr.open);
  yield* b.to([-17.2, 0.9, 10.2], { mode: 'crouch' }); yield* b.to([-15.2, 0, 8.9]); yield* b.to([-14.45, 0, 7.6], { mode: 'walk' }); yield* wellOut(g, b);
}
function* reckless(g: Game, b: Bot): Gen {
  yield* underBoat(g, b); yield* b.to([-6.3, 0, 8.6], { mode: 'run' }); yield* b.go([-9.5, 0, -2.5], { mode: 'run' }); yield* b.shoot('varga', { max: 1 }); b.failed = null; for (let i = 0; i < 40 && !g.over; i++) { yield* b.go('belov1', { mode: 'run' }); b.failed = null; yield* b.wait(3); } yield* b.wait(() => !!g.over, 800);
}
/** Works every machine once and says what it did. Set down beside each one: this tests the machines, not the way to them. */
function* tools(g: Game, b: Bot): Gen {
  const v = g.vars, L = g.level; type P3 = [number, number, number];
  const at = (x: number, y: number, z: number) => g.player.place({ x, y, z } as THREE.Vector3, 0);
  function* step(name: string, stand: P3, p: P3, hold: number, done: () => boolean, after: number, result: () => string): Gen { at(...stand); g.input.crouchOn = false; yield* b.wait(0.4); yield* b.use(p, done, hold, 6); const bad = b.failed; b.failed = null; if (after) yield* b.wait(after); b.failed = null; b.say((bad ? 'FAIL ' : 'ok   ') + name + ': ' + (bad ?? result())); }
  const lit = () => L.lamps.filter((l) => l.d.group === 'vault' && l.on).length, lit0 = lit();
  yield* step('sluice', [-2.9, -3.6, -33.7], [-2.35, -2.5, -33.2], 1.6, () => !!v.sluice, 20, () => 'level ' + (v.level as number).toFixed(2) + ' at ' + clock(g).toFixed(0));
  yield* step('heating', [13.9, 0, 10.4], [13.12, 1.25, 10.4], 1.4, () => v.heat !== undefined, 33, () => 'window open ' + !!v.window);
  const ray = () => L.physics.ray('bullet', new THREE.Vector3(5, 4.5, -4), new THREE.Vector3(1, 0, 0), 4); b.say('     bullet at the pane meets ' + (ray()?.surface ?? 'nothing'));
  yield* step('breaker', [19.9, 0, 13.2], [20.78, 1.45, 13.2], 1.2, () => lit() < lit0, 1, () => `vault lamps ${lit0} to ${lit()}`); yield* b.wait(48); b.say('     lamps after 49 s: ' + lit());
  yield* step('chock', [17.1, 0, -18.4], [16.23, 0.25, -18.55], 0, () => !!v.cart, 14, () => 'trolley state ' + v.cart);
  yield* step('steam', [-11.8, L2 - 2.8, -10.4], [-12.3, 4.05, -10.4], 0.8, () => (window as never as { m4: { mc: { steam: number } } }).m4.mc.steam > 0, 3, () => 'sight along the catwalk ' + (L.physics.ray('sight', new THREE.Vector3(-11.9, 4.5, -2), new THREE.Vector3(0, 0, -1), 14) ? 'blocked' : 'CLEAR'));
  yield* step('crane run', [-11.7, 0, 20.2], [-12.32, 1.3, 20.2], 0, () => !!v.craneRun, 4, () => 'load at ' + (v.craneZ as number).toFixed(1));
  yield* step('crane drop', [-11.7, 0, 20.95], [-12.32, 1.3, 20.95], 0.7, () => !!v.load, 2, () => 'load state ' + v.load);
  yield* step('hoist', [-9.1, L2, -8], [-8.46, L2 + 0.98, -8], 1.1, () => !!v.torp, 2, () => 'torpedo state ' + v.torp);
  const c0 = clock(g); yield* step('bell', [-11.6, 0, -9.4], [-12.2, 1.85, -9.4], 0, () => !!v.rang, 2, () => `clock ${c0.toFixed(0)} to ${clock(g).toFixed(0)}, Varga goes to ${g.get('varga')!.d.route![g.get('varga')!.stop].p}, Belov ${g.get('belov')!.mode}`);
  yield* step('breathing set', [-16.3, 0, 7.8], [-16.3, 0.85, 7.1], 0, () => !!v.set, 0, () => 'taken');
  for (const [id, x, z] of [['ladder_w', -5, -20.6], ['ladder_e', 5, 13.4], ['ladder_w2', -5, 22.4]] as [string, number, number][]) { at(x, (v.level as number) - 1.2, z); yield* b.wait(2); const y0 = g.player.pos.y; yield* b.use([Math.sign(x) * 5.4, Math.min(-0.25, g.player.pos.y + 1.2), z], () => !!g.player.mantle || g.player.pos.y > -0.1, 0, 5); const bad = b.failed; b.failed = null; yield* b.wait(4); b.say(`${bad ? 'FAIL' : 'ok  '} ${id}: ${y0.toFixed(2)} to ${g.player.pos.y.toFixed(2)}`); }
  v.killed = true; yield* b.wait(0.5); at(0.9, 0.95, 14.5); yield* b.wait(0.4); yield* b.use([0, BOAT + 1.62, 14.5], () => !!g.over, 2.6, 8);
}
