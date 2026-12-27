/** Bot routes: one per way of doing it, plus a reckless one that has to fail. Chosen with ?route= */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import type { V3 } from '../../core/mesh';
import { DAMPER, CHAND, Y0, Y1, Y2, Y3 } from './castle';
import { T, type M5 } from './script';
import type { Npc } from '../../actors/npc';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Gen = Generator<unknown, any, unknown>;
const m5 = (g: Game) => (g as unknown as { m5: M5 }).m5;
/** Seconds until the house clock reads t. */
const until = (g: Game, t: number) => (t - m5(g).ph() + T) % T;
const within = (g: Game, a: number, c: number) => { const p = m5(g).ph(); return a <= c ? p >= a && p < c : p >= a || p < c; };
const clear = (g: Game, id: string, p: V3, d: number) => { const n = g.get(id)!; return !n.alive || Math.hypot(n.pos.x - p[0], (n.pos.y - p[1]) * 2, n.pos.z - p[2]) > d; };

/** True only for the first seconds of something: a gap is worth nothing at its end. */
const fresh = (g: Game, f: () => boolean, max: number) => { let t0 = -1; return () => { if (!f()) { t0 = -1; return false; } if (t0 < 0) t0 = g.time; return g.time - t0 < max; }; };
/** The steward is upstairs and stays there for a while; the cook has her back to the west end. */
const quiet = (g: Game) => { const st = g.get('steward')!, c = g.get('cook')!; return (!st.alive || (st.pos.y > 6.5 && !within(g, 40, 60) && !within(g, 190, 212))) && (!c.alive || ((c.stop === 3 && c.state.pose === 'operate') || c.stop === 0)); };
/** Kessel at the far end of the long gallery with his back turned, Vogt in the hall. */
const gone = (g: Game) => { const K = g.get('kessel')!, V = g.get('vogt')!; return (!K.alive || ((K.stop === 1 || K.stop === 2) && K.pos.x > 17.4)) && (!V.alive || (V.stop !== 3 && V.pos.z > -11)); };
/** Over the ice, up the dark rocks, through the drain. Ends in the cellar. */
function* drain(g: Game, b: Bot): Gen {
  const Z = g.get('lenz')!; yield* b.wait(() => !Z.alive || Z.stop === 3 || (Z.stop === 4 && Z.pos.x < 27), 120);
  yield* b.to([13, 0, 40], { mode: 'run' }); yield* b.to([9, 0, 27], { mode: 'run' }); yield* b.to([5, 0, 19.5], { mode: 'walk' });
  const L = g.get('lenz')!; yield* b.wait(() => (L.stop === 3 || L.stop === 4) && L.pos.x > 11 || !L.alive, 120);
  yield* b.to([2.4, 0, 14.6], { mode: 'walk' }); for (const p of [[2.4, 0, 11.6], [3.0, 0, 9.4], [1.9, 0, 7.2], [2.9, 0, 4.9], [2.2, 0, 1.6]] as V3[]) yield* step(g, b, p);
  yield* b.to([2.2, Y0, 1.0]); yield* open(g, b, 'drain'); yield* b.to([2.2, Y0, -0.6], { mode: 'crouch' }); yield* b.to([2.2, Y0, -2.6], { mode: 'crouch' }); g.input.crouchOn = false; b.say('in the cellar, clock ' + m5(g).ph().toFixed(0));
}
/** One rock step: walk if it is low, climb if it is not. */
function* step(g: Game, b: Bot, p: V3): Gen { const t0 = g.time, far = () => Math.hypot(g.player.pos.x - p[0], g.player.pos.z - p[2]) > 0.45; while (g.time - t0 < 12 && far()) { const last = g.player.pos.clone(), t1 = g.time; yield* b.to(p, { near: 0.4, timeout: 1.6 }); b.failed = null; if (far() && last.distanceTo(g.player.pos) < 0.5) { void t1; yield* b.climb(p, { near: 0.4, timeout: 2 }); b.failed = null; } } g.input.crouchOn = false; if (far()) b.failed = `rock step ${p} from ${g.player.pos.toArray().map((q) => q.toFixed(2))}`; }
function* open(g: Game, b: Bot, id: string): Gen { const q = g.level.grates.find((x) => x.d.id === id)!; if (!q.open) yield* b.use(q.d.pos, () => q.open); yield* b.wait(0.4); }
/** Hand over hand up or down a chimney whose foot or edge he stands at. `from`: where to step onto the irons. */
function* flue(g: Game, b: Bot, f: readonly [number, number], to: number): Gen {
  if (!g.player.hang) { g.input.crouchOn = true; /* the opening is under a metre high */ if (g.player.pos.y > to + 0.5) yield* b.look([f[0], g.player.pos.y - 0.6, f[1]]); const y = g.player.pos.y, t0 = g.time; while (!g.player.hang && g.time - t0 < 6) { if (y < to + 0.5) { yield* b.to([f[0], y, f[1]], { mode: 'crouch', near: 0.3, timeout: 2, until: () => !!g.player.hang }); b.failed = null; if (g.player.hang) break; if (y < to - 0.5 || y < Y0 + 0.5) yield* b.look([f[0], y + 1, f[1] - 2]); } g.input.script = { f: 1, s: 0 }; yield; } }
  yield* b.rungs(to); if (Math.abs(g.player.pos.y - to) > 0.2) b.failed = `flue: at ${g.player.pos.y.toFixed(2)}, not ${to}`;
}
const BC = Y0 + 1, WF = [-1.05, -5.54] as const, KF = [13.06, -10.55] as const;
function* backOverIce(g: Game, b: Bot): Gen {
  yield* b.to([2.2, Y0, -2.4], { mode: 'crouch' }); yield* b.to([2.2, Y0, 0.9], { mode: 'crouch' }); const L = g.get('lenz')!; yield* b.wait(() => (L.stop === 3 && L.pos.x > 11) || (L.stop === 4 && L.pos.x < 30) || !L.alive || (L.mode === 'alert' && clear(g, 'lenz', [2.4, 0, 8], 16)) || L.pos.z < -1 /* called into the house: the ice is empty */, 120); g.input.crouchOn = false;
  for (const p of [[2.4, 0, 4.9], [2.2, 0, 7.4], [2.8, 0, 9.6], [2.4, 0, 12], [3, 0, 17], [8, 0, 27]] as V3[]) yield* b.to(p, { mode: g.alarmed && p[2] > 9 ? 'run' : 'walk', near: 0.5 }); /* once the house is up Lenz looks round: over the open ice at a run */ yield* b.to([14, 0, 42], { mode: 'run', near: 1 });
}
/** A bullet for something that is not a man. */
function* shootAt(g: Game, b: Bot, p: V3, done: () => boolean, max = 6): Gen {
  b.stop(); g.input.held.add('ads'); let still = 0; const t = new THREE.Vector3(...p), t0 = g.time, n0 = g.stats.shots, face = (b as unknown as { face(p: THREE.Vector3): number; yawGoal: number; pitchGoal: number });
  while (!done() && g.time - t0 < 30 && g.stats.shots - n0 < max) { const e = face.face(t), a = g.pistol.aimOffset; face.yawGoal -= a.yaw + g.pistol.viewPunch.yaw; face.pitchGoal -= a.pitch + g.pistol.viewPunch.pitch; still = e < 0.03 && g.pistol.ads > 0.95 ? still + 1 / 60 : 0; if (still > 0.22) { const n = g.stats.shots; g.input.press('fire'); yield* b.wait(0.4); if (g.stats.shots === n) { g.input.press(g.pistol.state === 'empty' ? 'reload' : 'rack'); yield* b.wait(1); } still = 0; } yield; }
  g.input.held.delete('ads'); b.say(`chain: ${done() ? 'cut' : 'still up'} after ${g.stats.shots - n0} shots`);
}

/** The iron over the high table. Cellar, servants' stair, gallery, winch; then the cable car. */
function* chandelier(g: Game, b: Bot, car = false, sled = false): Gen {
  yield* kitchenFlue(g, b); const real = m5(g).real;
  yield* b.to([15.4, Y2, -10.6], { mode: 'crouch' }); yield* b.to([25.2, Y2, -10.6], { mode: 'crouch' }); yield* open(g, b, 'panel'); yield* b.to([25.2, Y2, -9.2], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([25.9, Y2, -7.75], { mode: 'walk' });
  yield* b.use([25.5, Y2 + 0.9, -8.15], () => !!g.vars.pawl, 6.2, 20); yield* b.go([25.2, Y2, -9.2]); yield* b.to([25.2, Y2, -10.6], { mode: 'crouch' });
  yield* b.wait(() => real.state.pose === 'eat' && real.state.speed < 0.1 && real.pos.distanceTo(g.where('seat')) < 0.5 && (!car || g.get('ott')!.stop === 0), 640); yield* b.to([25.2, Y2, -9.2], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([25.0, Y2, -7.0]);
  yield* shootAt(g, b, [CHAND[0], 14.8, CHAND[2]], () => !!g.vars.dropped); yield* b.wait(2.5);
  if (car) return void (yield* cableCar(g, b)); if (sled) return void (yield* snowmobile(g, b));
  yield* b.go([25.2, Y2, -9.2]); yield* b.to([25.2, Y2, -10.6], { mode: 'crouch' }); yield* b.to([15.4, Y2, -10.6], { mode: 'crouch' }); yield* flue(g, b, KF, Y0);
  yield* b.wait(() => clear(g, 'cook', [13, Y0, -8], 5) && clear(g, 'steward', [13, Y0, -6], 12), 90); yield* b.to([13.06, Y0, -9.2], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([12.9, Y0, -2.8]); yield* b.go([10, Y0, -3.0]); yield* b.go([2.2, Y0, -2.6]); yield* backOverIce(g, b);
}
function* cableCar(g: Game, b: Bot): Gen {
  yield* b.go([29.7, Y2, -5.0]); yield* b.go([29.9, Y2, -10.4]); yield* b.go([33.4, Y2 + 2, -13.8], { near: 0.8 }); const o = g.get('ott')!; yield* b.wait(() => !o.alive || (o.stop === 1 && o.pos.x < 27.5), 90); yield* b.go([30.2, Y3, -11.0]); yield* b.go([33.3, Y3, -4.9], { mode: 'walk' });
  yield* b.use([33.35, Y3 + 1.1, -4.0], () => !!g.vars.car, 2.6, 12); yield* b.wait(4.2); yield* b.go([34.65, Y3, -0.75], { mode: 'run' }); yield* b.use([34.65, Y3 + 1.15, 0.15], () => !!g.over, 0.6, 12);
}
/** Down through the house while it looks at the wreck: the key from the guards' room, then the court. Haas is dealt with if he stands beside it. */
function* snowmobile(g: Game, b: Bot): Gen {
  /* a man of the house who goes about his round with his back turned is let go by: his body would lie in the way of the others */ const back = (n: Npc) => { const f = n.face(new THREE.Vector3()); const x = g.player.pos.x - n.pos.x, z = g.player.pos.z - n.pos.z, L = Math.hypot(x, z); /* beyond 62 degrees to the side he hardly notices anybody: from four metres on that is as good as his back */ return n.mode === 'routine' && n.sus < 0.2 && f.x * x + f.z * z < (L > 4 ? 0.47 * L : 0); };
  const seen = (id: string) => { const n = g.get(id)!; return n.alive && !((id === 'vogt' || id === 'kessel') && back(n)) && g.level.physics.clear('bullet', g.player.head(), n.head()); }, any = () => ['haas', 'ott', 'dietz', 'moser', 'brandl', 'vogt', 'kessel', 'rausch'].find((i) => g.get(i) && seen(i) && g.get(i)!.pos.distanceTo(g.player.pos) < 14);
  const walk = function* (p: V3): Gen { for (let i = 0; i < 12 && !g.over; i++) { yield* b.go(p, { mode: 'crouch', until: () => !!any() }); if (Math.hypot(g.player.pos.x - p[0], g.player.pos.z - p[2]) < 0.8) return; const id = any(); if (id) { yield* b.shoot(id); b.failed = null; } } };
  /* the captain's round takes him to the head of the east stairs: behind the panel until he has gone back to the library */ const R = g.get('rausch')!, r0 = g.time; yield* b.go([25.2, Y2, -9.2], { mode: 'crouch' }); yield* b.to([25.2, Y2, -10.6], { mode: 'crouch' }); yield* b.wait(() => !R.alive || (R.mode === 'routine' && (R.stop === 5 || R.stop === 0) && R.pos.x < 23) || g.time - r0 > 90, 100); yield* b.to([25.2, Y2, -9.2], { mode: 'crouch' });
  yield* walk([31.2, Y1, -8.0]); yield* b.use([31.6, Y1 + 1.5, -8.9], () => !!g.vars.snowKey, 0, 8); b.say('key ' + !!g.vars.snowKey);
  /* the long gallery: Kessel walks it from end to end, Vogt looks in once a round. He waits by the keys until the one goes west and the other is back in the hall, then crosses behind them to the court door */ const K = g.get('kessel')!, V = g.get('vogt')!, w0 = g.time;
  /* Vogt's body in the great hall is found within two seconds, and from the screen he looks through the opening into the gallery. It takes five seconds to that opening: off a moment before Vogt leaves the door, so that he walks away to the screen while somebody crosses behind him. Kessel on his way west. After seven minutes any moment with Vogt in the hall has to do */
  const west = () => !K.alive || (K.mode === 'routine' && K.stop === 0 && K.pos.x < 17.5 && K.pos.x > 11.5 && K.state.speed > 0.3), turns = () => !V.alive || (V.mode === 'routine' && V.stop === 0 && V.pos.distanceTo(g.where('h_door')) < 0.6 && V.wait > 1.2 && V.wait < 3.6);
  yield* b.wait(() => west() && (turns() || (g.time - w0 > 420 && (V.stop === 0 || V.stop === 1) && V.pos.z > -9.2)), 700); g.input.crouchOn = false; b.say('Kessel goes west');
  const far = () => K.alive && K.mode === 'routine' && K.sus < 0.3 && K.pos.distanceTo(g.player.pos) > 9.5; /* a shot from here Vogt hears in the hall: Kessel is let go as long as he suspects nothing */ yield* b.go([18.8, Y1, -14.8], { mode: 'walk', until: () => { const id = any(); return !!id && !(id === 'kessel' && far()); } }); /* from the gate Haas looks straight at this door: out while he goes away from it or smokes at the car */ /* Kessel turns round at the west window and looks down the gallery, which is lit: nobody can wait here while he lives, and at that end nobody finds him for a while */ if (K.alive && K.pos.x < 15 && g.level.physics.clear('bullet', g.player.head(), K.head())) { yield* b.shoot('kessel'); b.failed = null; /* Vogt has heard it and comes to look: he is met with the weapon up, not with the back */ const v0 = g.time, comes = () => V.alive && V.mode !== 'routine'; if (comes() && V.pos.distanceTo(g.player.pos) < 16) { yield* b.wait(() => !comes() || g.level.physics.clear('bullet', g.player.head(), V.head()) || g.time - v0 > 9, 10); b.failed = null; if (comes() && g.level.physics.clear('bullet', g.player.head(), V.head())) { yield* b.shoot('vogt'); b.failed = null; } } } const H = g.get('haas')!, h0 = g.time; yield* b.wait(() => !H.alive || H.stop === 3 || (H.stop === 0 && H.state.speed > 0.3) || (H.stop === 1 && H.pos.distanceTo(g.where('c_car')) < 0.6) || (K.alive && K.stop !== 0) /* Kessel comes back: nobody waits here for him */ || !!any() || g.time - h0 > 14, 20); yield* b.go([19.0, Y1, -17.6], { mode: 'walk', until: () => !!any() });
  yield* walk([19.6, Y1, -27.6]); yield* walk([19.6, Y1, -28.6]); yield* b.use([19.6, Y1 + 0.85, -29.6], () => !!g.over, 3.1, 14);
}
/** The one vial in the one bottle, then back the way he came while the house is still at table. */
function* wine(g: Game, b: Bot): Gen { yield* drain(g, b); yield* dose(g, b, '1961'); }
/** From the cellar: into the bin of that year, and away. */
function* dose(g: Game, b: Bot, year: string): Gen {
  const bin = m5(g).bins.find((q) => q.year === year)!, north = bin.pos[2] < -5; yield* b.wait(() => clear(g, 'steward', [6, Y0, -5], 7), 90);
  yield* b.go([bin.pos[0], Y0, north ? -7.7 : -2.5]); yield* b.use(bin.pos, () => !!g.vars.dosed, 2.6, 12); yield* b.go([2.2, Y0, -2.4]) /* round the barrels */; yield* b.to([2.2, Y0, -0.4], { mode: 'crouch' });
  yield* b.wait(() => !!g.vars.deadReal, 640); yield* b.wait(3); yield* backOverIce(g, b);
}
/** What the notes say and nothing else: Tobias's diary in his room while he is with the king or at his books, then the cellar book, then the bottle it names. The diary lies elsewhere on some Expert evenings; then the book alone has to do. */
function* read(g: Game, b: Bot): Gen {
  const said = () => g.lastNote?.text ?? '', rausch = () => clear(g, 'rausch', [29.6, Y2, -6], 7), away = () => within(g, 252, 112) && clear(g, 'valet', [33, Y2, -7], 7);
  yield* kitchenFlue(g, b); yield* b.to([15.4, Y2, -10.6], { mode: 'crouch' }); yield* b.to([25.2, Y2, -10.6], { mode: 'crouch' }); yield* b.wait(() => away() && rausch(), 330); yield* open(g, b, 'panel'); yield* b.to([25.2, Y2, -9.2], { mode: 'crouch' }); g.input.crouchOn = false;
  /* whoever sits in the king's chair looks up at this gallery: low, behind the rail */ yield* b.go([27.2, Y2, -4.2], { mode: 'crouch' }); g.input.crouchOn = true; yield* b.wait(() => away() && rausch(), 330); yield* b.go([32.6, Y2, -7.2], { mode: 'walk' }); const d = g.interacts.find((q) => q.id === 'diary')!, here = d.pos.distanceTo(g.player.pos) < 3;
  if (here) { yield* b.go([33.6, Y2, -7.75], { mode: 'walk' }); yield* b.use(d.pos, () => !!g.vars.read); yield* b.wait(0.2); b.say('diary: ' + said()); if (!/diary: .*the king/i.test(said())) b.failed = 'the diary says nothing of the king'; } else b.say('the diary is not in his room this evening');
  yield* b.wait(rausch, 60); yield* b.go([30.0, Y2, -6.6], { mode: 'walk' }); /* round the open door of the gallery */ yield* b.to([30.05, Y2, -5.0], { mode: 'walk' }); yield* b.to([30.0, Y2, -4.0], { mode: 'walk' }); yield* b.to([28.6, Y2, -4.15], { mode: 'walk' }); yield* b.go([27.2, Y2, -4.2], { mode: 'crouch' }); yield* b.go([25.2, Y2, -9.2], { mode: 'crouch' }); yield* b.to([25.2, Y2, -10.6], { mode: 'crouch' }); yield* b.to([15.4, Y2, -10.6], { mode: 'crouch' }); yield* flue(g, b, KF, Y0);
  /* not while the cook walks up to the fire with her face to him, nor from her table, where she sees the cellar door open: only while she has just turned to the range */ yield* b.wait(fresh(g, () => quiet(g) && (!g.get('cook')!.alive || g.get('cook')!.stop === 0), 7), 330); yield* b.to([13.06, Y0, -9.2], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([12.9, Y0, -2.8]); yield* b.go([10, Y0, -3.0]);
  yield* b.wait(() => clear(g, 'steward', [8, Y0, -5], 7), 90); yield* b.go([8.5, Y0, -4.0]); yield* b.use([8.5, Y0 + 0.88, -5.0], () => /[Cc]ellar book/.test(said())); b.say('cellar book: ' + said());
  const y = /'(\d\d) for the king/.exec(said())?.[1]; if (!y) { b.failed = 'the cellar book names no year'; return; } yield* dose(g, b, '19' + y);
}
/** No lamp: he hides behind the curtain before the single stroke, and takes the king from behind while he prays before the altar. */
function* chapel(g: Game, b: Bot): Gen {
  yield* intoChapel(g, b); yield* b.go([6.4, Y1, -25.4]); yield* b.to([7.45, Y1, -25.35], { mode: 'crouch', near: 0.2 }); g.input.crouchOn = true;
  const real = m5(g).real; yield* b.wait(() => real.state.pose === 'pray' && real.state.speed < 0.1, 330); yield* b.wait(2.5); b.say('he prays, clock ' + m5(g).ph().toFixed(0)); yield* b.to([6.2, Y1, -25.4], { mode: 'crouch' }); yield* b.to([4.0, Y1, -26.0], { mode: 'crouch' }); yield* b.choke('aurel', 12); yield* b.wait(1);
  yield* outOfChapel(g, b);
}
/** Pins out of the balustrade, up the chimney, and a coin on the floor behind him. */
function* balcony(g: Game, b: Bot): Gen {
  yield* drain(g, b); yield* b.wait(() => clear(g, 'steward', [3, Y0, -6], 6), 70); yield* b.go([0.6, Y0, -5.54]); yield* open(g, b, 'f_cellar'); yield* flue(g, b, WF, Y2);
  const bed: V3 = [4, Y2, -4], L = g.get('lenz')!; yield* b.wait(() => (!L.alive || (L.stop === 3 && L.pos.x > 9) || L.stop === 4) && (within(g, 88, 196) || within(g, 272, 20)) && clear(g, 'aurel', bed, 9) && clear(g, 'double', bed, 9) && clear(g, 'valet', bed, 6) && clear(g, 'rausch', bed, 7), 330);
  yield* open(g, b, 'f_bed'); yield* b.to([0.7, Y2, -5.54], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([4.2, Y2, 0.9]); yield* b.use([4.2, Y2 + 0.75, 1.8], () => !!g.vars.pins, 7.2, 20);
  yield* b.go([0.75, Y2, -5.54]); yield* flue(g, b, WF, Y2); const real = m5(g).real; yield* b.wait(() => real.state.pose === 'smoke' && real.state.speed < 0.1, 330); yield* b.wait(2);
  yield* b.to([0.8, Y2, -5.54], { mode: 'crouch' }); yield* b.look([4.0, Y2 + 0.6, -1.4], 0.03); yield* b.press('throw'); { const t0 = g.time; while (!real.dead && g.time - t0 < 14) { if (g.silent) g.fx.update(1 / 60, g.cam); yield; } if (!real.dead) b.failed = 'he did not turn round'; } 
  yield* flue(g, b, WF, Y0); yield* b.to([0.7, Y0, -5.54], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.wait(() => clear(g, 'steward', [3, Y0, -4], 6), 60); yield* b.go([2.2, Y0, -2.6]); yield* backOverIce(g, b);
}
/** By the drain and the dead chimney to the robing room, and through the lobby into the chapel. */
function* intoChapel(g: Game, b: Bot): Gen {
  yield* drain(g, b); yield* b.wait(() => clear(g, 'steward', [3, Y0, -6], 6), 70); yield* b.go([0.6, Y0, -5.54]); yield* open(g, b, 'f_cellar'); yield* flue(g, b, WF, Y1);
  const room: V3 = [4.5, Y1, -6]; yield* b.wait(() => clear(g, 'valet', room, 7) && clear(g, 'double', room, 7) && clear(g, 'aurel', room, 7) && (within(g, 212, 262) || within(g, 294, 82) || within(g, 112, 134)) && gone(g), 640);
  yield* open(g, b, 'f_robe'); yield* b.to([0.7, Y1, -5.54], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([6.4, Y1, -8.4]); yield* b.go([6.2, Y1, -18.0]);
}
/** And the same way out. */
function* outOfChapel(g: Game, b: Bot): Gen {
  yield* b.to([6.3, Y1, -25.4]); g.input.crouchOn = false; yield* b.go([6.2, Y1, -18.0]); yield* b.wait(() => gone(g) && clear(g, 'aurel', [5, Y1, -12], 7) && clear(g, 'double', [5, Y1, -10], 7), 200); yield* b.go([6.4, Y1, -8.0]); yield* b.go([0.75, Y1, -5.54]);
  yield* flue(g, b, WF, Y0); yield* b.to([0.7, Y0, -5.54], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([2.2, Y0, -2.6]); yield* backOverIce(g, b);
}
/** Light the priest's lamp, sit in the priest's chair. */
function* confession(g: Game, b: Bot): Gen {
  yield* intoChapel(g, b); yield* b.go([6.1, Y1, -26.1]); if (!g.vars.lamp) yield* b.use([6.9, Y1 + 1.45, -25.95], () => !!g.vars.lamp); yield* b.go([6.4, Y1, -25.4]); yield* b.to([7.45, Y1, -25.35], { mode: 'crouch', near: 0.2 }); g.input.crouchOn = true;
  const real = m5(g).real; yield* b.wait(() => real.state.pose === 'kneel' && real.state.speed < 0.1, 330); yield* b.wait(1.5); yield* b.use([7.35, Y1 + 1.15, -24.85], () => real.dead, 1.1, 8); yield* b.wait(2);
  yield* outOfChapel(g, b);
}
/** Past the cook to the dead chimney, and up it to the passage behind the shelves. */
function* kitchenFlue(g: Game, b: Bot): Gen {
  yield* drain(g, b); const f = fresh(g, () => quiet(g), 14); yield* b.wait(f, 330); yield* b.go([9.6, Y0, -3.0]); yield* b.wait(f, 120); yield* b.go([13.5, Y0, -9.2], { mode: 'walk' }); if (!g.vars.damper) yield* b.use(DAMPER, () => !!g.vars.damper); yield* b.to([13.06, Y0, -9.2], { mode: 'walk' }); yield* open(g, b, 'f_kitchen'); yield* flue(g, b, KF, Y2);
}
/** The passage behind the shelves, and one round at the writing desk. */
function* pistol(g: Game, b: Bot): Gen {
  yield* kitchenFlue(g, b);
  yield* b.to([11.7, Y2, -10.7], { mode: 'crouch' }); const real = m5(g).real; /* the king shouts when the shelf opens, or his fall is heard: on Expert only in a round in which Rausch is not next door */ const t0 = g.time; yield* b.wait(() => within(g, 108, 118) && (!g.skill.expert || g.time - t0 > 900 || clear(g, 'rausch', [13, Y2, -13], 9)), 1300); if (!clear(g, 'rausch', [5, Y2, -7], 5)) yield* b.use([12.9, Y2 + 1.2, -10.35]); yield* b.to([11.7, Y2, -10.7], { mode: 'crouch' }); yield* b.wait(() => real.state.pose === 'sit_desk' && real.state.speed < 0.1 && clear(g, 'rausch', [13, Y2, -13], 5), 30); yield* open(g, b, 'shelf');
  yield* b.to([11.7, Y2, -11.15], { mode: 'crouch', look: [12.6, Y2 + 1.2, -13.9] }); yield* b.shoot('aurel'); yield* b.to([11.7, Y2, -10.6], { mode: 'crouch' }); yield* flue(g, b, KF, Y0);
  yield* b.wait(() => clear(g, 'cook', [13, Y0, -8], 5) && clear(g, 'steward', [13, Y0, -6], 12), 90); yield* b.to([13.06, Y0, -9.2], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.go([12.9, Y0, -2.8]); yield* b.go([10, Y0, -3.0]); yield* b.go([2.2, Y0, -2.6]); yield* backOverIce(g, b);
}
/** The mistake most people make first: the man on the balcony wears the mask, so he is shot, and he is the wrong one. Aurel goes to ground; after him through the bone crawl. */
function* crypt(g: Game, b: Bot): Gen {
  yield* drain(g, b); yield* b.wait(() => clear(g, 'steward', [3, Y0, -6], 6), 70); yield* b.go([0.6, Y0, -5.54]); yield* open(g, b, 'f_cellar'); yield* flue(g, b, WF, Y2);
  const { real, dbl } = m5(g); /* he is late at the balcony and smokes for three seconds only: out behind his back as he walks to it */ /* and Rausch hears the shot from the lobby outside the door: rather the next round, if there is one */ const t0 = g.time; yield* b.wait(() => dbl.stop === 1 && dbl.pos.y > Y2 - 0.5 && dbl.pos.z > -3.4 && dbl.pos.z < -0.5 && dbl.pos.x < 6 && clear(g, 'rausch', [4, Y2, -4], g.time - t0 < 400 ? 11 : 7), 960); yield* open(g, b, 'f_bed'); yield* b.to([0.8, Y2, -5.54], { mode: 'crouch' }); /* the balcony is open from x 3.45 to 4.95, beside it is wall */ yield* b.to([3.1, Y2, -4.1], { mode: 'crouch' }); yield* b.shoot('double'); b.say('the wrong man, clock ' + m5(g).ph().toFixed(0)); yield* b.to([0.8, Y2, -5.54], { mode: 'crouch' });
  yield* flue(g, b, WF, Y0); yield* b.wait(() => !!g.vars.ground, 30); yield* b.wait(() => real.pos.y < 6 && real.pos.z < -20 && real.state.speed < 0.1, 90); b.say('Aurel is in the crypt');
  yield* b.wait(() => clear(g, 'steward', [3, Y0, -7], 6), 90); yield* b.to([0.7, Y0, -5.54], { mode: 'crouch' }); yield* b.to([1.1, Y0, -8.0], { mode: 'crouch' }); yield* open(g, b, 'b_cellar'); /* the crawl lies a metre above both floors */ yield* b.to([0.75, Y0, -8.0], { mode: 'crouch' }); yield* b.climb([-0.6, BC, -8.0]); for (const p of [[-1.2, BC, -8.0], [-1.2, BC, -18.6], [-0.55, BC, -18.6]] as V3[]) yield* b.to(p, { mode: 'crouch', near: 0.15 });
  // from the dark of the crawl: Moser, who lives down here, and the two who came with the king; then the king
  const men = ['moser', 'kessel', 'rausch'].map((i) => g.get(i)!), near = (n: Npc) => n.alive && n.pos.y < 6 && n.pos.z < -16.8, e = new THREE.Vector3(), h = new THREE.Vector3(), sees = (n: Npc) => g.level.physics.clear('bullet', g.player.head(e), n.model.headPos(h)) && near(n), turned = (n: Npc) => { const f = n.face(new THREE.Vector3()); return f.x * (g.player.pos.x - n.pos.x) + f.z * (g.player.pos.z - n.pos.z) < 0; };
  yield* b.wait(() => men.every((n) => !near(n) || turned(n)), 60); yield* open(g, b, 'b_crypt'); g.input.crouchOn = true;
  for (let i = 0; i < 9 && men.some(near) && !g.over; i++) { const ready = (n: Npc) => sees(n) && (turned(n) || n.mode !== 'routine'); yield* b.wait(() => men.some(ready) || !men.some(near), 40); const n = men.find(ready) ?? men.find(sees); if (n) { yield* b.shoot(n.id); b.failed = null; b.say(`${n.id} ${n.dead ? 'down' : 'still up'}`); } else yield* b.to([i % 2 ? -0.6 : -0.15, BC, -18.6], { mode: 'crouch', near: 0.1 }); }
  yield* b.to([1.0, Y0, -18.8], { mode: 'crouch' }); yield* b.to([3.0, Y0, -19.4], { mode: 'crouch' }); if (!sees(real)) yield* b.go([3.2, Y0, -23.0], { mode: 'crouch' }); yield* b.shoot('aurel'); b.say('Aurel ' + (real.dead ? 'dead' : 'alive')); yield* b.wait(1);
  yield* b.go([1.0, Y0, -18.8]); yield* b.to([0.75, Y0, -18.6], { mode: 'crouch' }); yield* b.climb([-0.6, BC, -18.6]); for (const p of [[-1.2, BC, -18.6], [-1.2, BC, -8.0], [1.1, Y0, -8.0]] as V3[]) yield* b.to(p, { mode: 'crouch', near: 0.15 }); yield* b.wait(() => clear(g, 'steward', [2, Y0, -5], 6), 60); g.input.crouchOn = false; yield* b.go([2.2, Y0, -2.6]); yield* backOverIce(g, b);
}
/** Straight up the path, in at the front, shooting. Has to lose. */
function* reckless(g: Game, b: Bot): Gen { yield* b.go('p_boat', { mode: 'run' }); yield* b.go([-8.6, 0.15, 13.0], { mode: 'run' }); yield* b.use([-8.6, 1.5, 12.0], () => !!g.vars.key); yield* b.go('p_post', { mode: 'run' }); yield* b.go('b_lobby', { mode: 'run' }); yield* b.go('h_gal', { mode: 'run' }); yield* b.go('h_screen', { mode: 'run' }); yield* b.shoot(m5(g).real.id); yield* b.go('cook_table', { mode: 'run' }); yield* b.go('p_mid', { mode: 'run' }); yield* b.to([14, 0, 44], { mode: 'run' }); }

export const ROUTES: Record<string, (g: Game, b: Bot) => Gen> = { chandelier, car: (g, b) => chandelier(g, b, true), sled: (g, b) => chandelier(g, b, false, true), wine, balcony, confession, chapel, read, pistol, crypt, reckless };
export function* bot(g: Game, b: Bot): Generator<unknown, void, unknown> { const k = new URLSearchParams(location.search).get('route') ?? 'wine'; b.say('route ' + k); const way = ROUTES[k]; if (!way) throw new Error(`m5 has no route "${k}"`); yield* way(g, b); }
