import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import type { V3 } from '../../core/mesh';
import { BODY, LIST, NAVZ, P, PART, RAMPS, STEP, X } from './plan';
import type { World } from './world';
import type { People } from './people';
import type { Vars } from './rules';
type Gen = Generator<unknown, any, unknown>;
interface Live { w: World; pp: People; r: { spot(): string } }
const live = () => (window as never as { m6: Live }).m6;
/** Test pilots: ?route=sleep (roofs, bath window, the bed) | dark (the same, after the dining car's light has been cut) | swap (the cloakroom, with the double) | loose (uncouple) | missed (takes it, misses the ramp, sits the search out) */
export function* play(g: Game, b: Bot): Generator<unknown, void, unknown> {
  const route = (typeof location !== 'undefined' ? new URLSearchParams(location.search).get('route') : null) ?? 'sleep'; b.say('route ' + route); watch(g);
  if (route === 'swap') yield* swap(g, b); else if (route === 'loose') yield* loose(g, b); else if (route === 'missed') yield* missed(g, b); else yield* sleep(g, b, route === 'dark', route === 'niche');
}
const V = (g: Game) => g.vars as unknown as Vars, ROOF = 3.25, TOP = 2.32;
/** No tunnel here for so many seconds. */
const clear = (g: Game, sec: number) => () => { const w = live().w; return !w.bore && w.until(g.player.pos.x) > sec && w.platformIn(g.player.pos.x) > sec; };
const at = (g: Game, id: string) => g.get(id)!;
const far = (g: Game, r: number, ...ids: string[]) => ids.every((i) => { const n = g.get(i); return !n || n.dead || n.pos.distanceTo(g.player.pos) > r; });

/** Out of the hold and into the first gap, past the office. */
function* van(g: Game, b: Bot): Gen {
  const w = live().w, t = at(g, 'toller'); yield* b.look([X(0, 2.45), 1.4, 1.6]); let sat = -1; /* he has just sat down, so there is time to pass his window */ yield* b.wait(() => { const s = t.stop % 2 === 0 && t.stop < 3 && t.state.pose === 'sit_desk' && t.state.speed < 0.1; sat = s ? (sat < 0 ? g.time : sat) : -1; return w.time() > 80 && s && g.time - sat < 6; }, 400); if (b.failed) return;
  yield* b.to(P(0, 2.2, 0, -0.6), { mode: 'walk' }); yield* b.to(P(0, 5.3, 0, -0.9), { mode: 'walk' }); yield* b.to(P(0, 5.3, 0, 0.3), { mode: 'walk' }); yield* b.use(P(0, 5.25, 0.5, 1.08), () => V(g).twin === 'mine'); yield* b.to(P(0, 5.3, 0, -0.9), { mode: 'walk' });
  yield* b.to(P(0, 8.4, 0, NAVZ), { mode: 'walk' }); yield* b.use([X(0, 9.33), 1.05, -0.96], () => g.door('d0h').target > 0.5); yield* b.wait(0.4); yield* b.to(P(0, 13.1, 0, NAVZ), { mode: 'crouch' }); yield* b.use([X(0, 14.03), 1.05, -0.96], () => g.door('d0v').target > 0.5); yield* b.wait(0.4);
  yield* b.to(P(0, 14.6, 0, -0.5), { mode: 'walk' }); yield* b.to(P(0, 14.6, 0, 0), { mode: 'walk' }); yield* b.use([X(0, BODY - 0.04), 1.05, 0], () => g.door('e0').target > 0.5); yield* b.wait(0.4); yield* b.to(P(0, BODY + 0.6, 0, -0.1), { mode: 'walk' }); b.say('in the first gap');
}
/** From inside gap i, through the laced flap, and up onto the bellows. */
function* outAndUp(g: Game, b: Bot, i: number): Gen {
  const z = i % 2 ? -1 : 1, gr = g.level.grates.find((q) => q.d.id === 'flap' + i)!, x = X(i, BODY + 0.7); yield* b.to([x, 0, -0.15 * z], { mode: 'crouch' }); yield* b.use([x, 0.5, z * 0.6], () => gr.open); yield* b.to([x, STEP, z * 1.2], { mode: 'crouch', timeout: 10 }); yield* up(g, b, i, z);
}
function* up(g: Game, b: Bot, i: number, z: number): Gen { const x = X(i, BODY); yield* b.to([x + 0.7, STEP, z * 1.25], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.wait(0.3); yield* b.use([x + 0.12, STEP + 1.37, z * 1.05], () => !!g.player.mantle || g.player.pos.y > 1.8); yield* b.wait(() => !g.player.mantle, 4); g.input.crouchOn = true; b.say('on the bellows ' + i); }
function* down(g: Game, b: Bot, i: number, z: number): Gen { const x = X(i, BODY); yield* b.to([x + 0.7, TOP, z * 0.25], { mode: 'crouch' }); yield* b.use([x + 0.12, TOP + 0.15, z * 1.05], () => !!g.player.mantle || g.player.pos.y < 1.5); yield* b.wait(() => !g.player.mantle, 4); b.say('in the pocket ' + i); }
/** Over the roof of coach i, from the bellows before it to the bellows after it. */
function* roof(g: Game, b: Bot, i: number, mode: 'crouch' | 'walk' | 'run' = 'crouch'): Gen {
  yield* b.to([X(i) - 0.75, TOP, 0], { mode: 'crouch' }); yield* b.wait(clear(g, mode === 'run' ? 8 : 17), 200); if (b.failed) return; g.input.crouchOn = false; yield* b.wait(0.2); yield* b.climb([X(i, 0.7), ROOF, 0]); yield* b.to([X(i, 14.8), ROOF, 0], { mode }); yield* b.to([X(i, BODY + 0.7), TOP, 0], { mode: 'crouch' }); yield* b.wait(0.4); b.say(`over coach ${i}, light ${g.playerLight.toFixed(2)}`);
}
/** A tunnel comes to coach 7 in 25 to 100 s, and a ramp less than a minute after it. */
const goodBore = (w: World) => { const t = w.time(), q = LIST.find((k) => k.at + 7 > t + 25); return !!q && q.at + 7 < t + 100 && RAMPS.some((r) => r.at + r.dur > q.at + q.dur + 25 && r.at < q.at + q.dur + 60); };
/** Or a ramp comes soon: with the key the chain only clinks, and one noise he sleeps through. */
const soon = (w: World) => { const t = w.time(); return goodBore(w) || RAMPS.some((r) => r.at > t + 25 && r.at < t + 100); };
function* sleep(g: Game, b: Bot, dark = false, niche = false): Gen {
  const { pp, w } = live(), v = V(g); yield* van(g, b); if (b.failed) return; yield* outAndUp(g, b, 0); if (b.failed) return;
  if (dark) { yield* roofs(g, b, 1, 3); if (b.failed || g.over) return; const lz = at(g, 'laszlo'); yield* inside(g, b, 3, () => (lz.stop === 1 || lz.stop === 2) && nobodyIn(g, X(4) - 3, X(4, 3))()); yield* b.to([X(4) - 0.3, 0, 0], { mode: 'crouch' }); yield* b.to(P(4, 0.75, 0, 0.6), { mode: 'crouch' }); yield* b.use(P(4, 1.24, 1.5, 0.84), () => pp.early < 600, 1.2); if (b.failed) return; b.say(`supper is over at ${w.time().toFixed(0)}s`); yield* b.to([X(4) - 0.3, 0, 0], { mode: 'crouch' }); yield* b.to([X(3, BODY + 0.7), 0, 0.1], { mode: 'crouch' }); yield* b.to([X(3, BODY + 0.7), STEP, -1.25], { mode: 'crouch', timeout: 8 }); yield* up(g, b, 3, -1); }
  yield* roofs(g, b, dark ? 4 : 1, 6); if (b.failed || g.over) return; const early = pp.part === 'supper' && niche;
  yield* down(g, b, 6, 1); if (!early) { g.input.held.add('notebook'); yield* b.wait(() => pp.part === 'bed' && !!pp.lying, 900); g.input.held.delete('notebook'); } b.say(early ? `the saloon is empty, ${w.time().toFixed(0)}s` : 'he is in bed'); const kolb = pp.kolb; yield* b.wait(() => live().w.until(g.player.pos.x) > 16 && !live().w.bore, 200);
  yield* b.to([X(7) - 0.3, STEP, 1.82], { mode: "crouch" }); yield* b.to([X(7, 2.45), STEP, 1.82], { mode: "crouch" }); g.input.crouchOn = false; yield* b.wait(0.2); yield* b.climb([X(7, 2.45), 0, 0.6]); if (g.player.pos.y < -0.1) { b.failed = 'did not get in at the bath window'; return; } b.say('in the bath');
  if (early) { // nobody at home: through to the bedroom, and behind the curtain before they come
    const db = g.door('d7bath'), d = g.door('d7bed'); yield* b.to(P(7, 2.75, 0, 0.35), { mode: 'crouch' }); yield* b.use(P(7, 2.45, 1.05, -0.47), () => db.target > 0.5); yield* b.wait(0.4); yield* b.to(P(7, 2.45, 0, NAVZ), { mode: 'crouch' }); yield* b.use(P(7, 2.45, 1.05, -0.47), () => db.target < 0.5); yield* b.to(P(7, 6.65, 0, NAVZ), { mode: 'crouch' }); yield* b.use(P(7, 6.65, 1.05, -0.47), () => d.target > 0.5); yield* b.wait(0.4); yield* b.to(P(7, 6.6, 0, 0.3), { mode: 'crouch' }); yield* b.use(P(7, 6.65, 1.05, -0.47), () => d.target < 0.5);
    yield* b.to(P(7, 5.45, 0, 0.6), { mode: 'crouch' }); yield* b.use(P(7, 4.85, 0.2, 0.98), () => !!v.ring, 5, 20); if (b.failed) return; b.say('the ring is loose'); yield* b.to(P(7, 7.5, 0, 0.0), { mode: 'crouch' }); yield* b.to(P(7, 8.3, 0, -0.12), { mode: 'crouch', timeout: 8 }); b.say(`behind the curtain, ${w.time().toFixed(0)}s, light ${g.playerLight.toFixed(2)}`); yield* b.look(P(7, 6, 1, 0.2)); g.input.held.add('notebook'); yield* b.wait(() => pp.part === 'home', 400); b.say('they come home'); yield* b.wait(() => pp.part === 'bed' && !!pp.lying, 400); b.say(`he lies down, ${w.time().toFixed(0)}s`);
    yield* b.wait(() => soon(w) && kolb.stop === 4 && kolb.pos.x > X(7, 3.5), 500); g.input.held.delete('notebook'); yield* b.wait(() => kolb.stop === 4 && kolb.pos.x < X(7, 1) && kolb.state.speed < 0.1, 60); if (b.failed) return; b.say('out from behind the curtain'); yield* b.to(P(7, 7.5, 0, 0.0), { mode: 'crouch' });
  } else {
  // out of the bath when Kolb has looked in and gone forward again
  yield* b.to(P(7, 2.75, 0, 0.35), { mode: 'crouch' }); const stopOf = () => kolb.stop; /* the tunnel at 01:55 is the one just before the ramp */ yield* b.wait(() => soon(w) && stopOf() === 4 && kolb.pos.x > X(7, 3.5), 500); yield* b.wait(() => stopOf() === 4 && kolb.pos.x < X(7, 1) && kolb.state.speed < 0.1, 60); if (b.failed) return;
  b.say('to the bedroom'); yield* b.use(P(7, 2.45, 1.05, -0.47), () => g.door('d7bath').target > 0.5); yield* b.wait(0.5); yield* b.to(P(7, 2.45, 0, NAVZ), { mode: 'crouch' }); yield* b.to(P(7, 6.65, 0, NAVZ), { mode: 'crouch' }); yield* b.use(P(7, 6.65, 1.05, -0.47), () => g.door('d7bed').target > 0.5); yield* b.wait(0.5); yield* b.to(P(7, 6.6, 0, 0.3), { mode: 'crouch' }); yield* b.use(P(7, 6.65, 1.05, -0.47), () => g.door('d7bed').target < 0.5);
  }
  yield* b.to(P(7, 6.1, 0, 0.6), { mode: 'crouch' }); if (!v.ring) { yield* b.use(P(7, 6.05, 0.8, 1.2), () => v.chainkey); if (w.until(g.player.pos.x) < 60) yield* b.wait(() => !!live().w.bore, 62); } yield* b.to(P(7, 5.45, 0, 0.75), { mode: 'crouch' }); yield* b.use(P(7, 4.85, 0.16, 1.05), () => v.chain === 'off', 1.5); yield* b.use(P(7, 5.02, 0.14, 1.1), () => v.mine, 0.5); if (b.failed) return;
  b.say(`has it, ${w.time().toFixed(0)}s`); const gone = () => kolb.dead || (kolb.pos.x < X(7, 1) && kolb.state.speed < 0.1 && g.time - fore.t < (kolb.stop === 4 ? 9 : 19));
  yield* b.to(P(7, 6.9, 0, 0.1), { mode: 'crouch' }); if (!gone()) { yield* b.to(P(7, 7.5, 0, 0.0), { mode: 'crouch' }); yield* b.to(P(7, 8.3, 0, -0.12), { mode: 'crouch', timeout: 8 }); b.say('behind the curtain until he has been to the parlour'); } yield* b.wait(gone, 90); if (b.failed) return; yield* b.to(P(7, 7.5, 0, 0.05), { mode: 'crouch' }); b.say(`Kolb is forward, ${w.time().toFixed(0)}s, tunnel ${!!w.bore}`); yield* b.to(P(7, 7.8, 0, 0.5), { mode: 'crouch' }); yield* b.use(P(7, 8.63, 1.05, 0.7), () => g.door('d7mid').target > 0.5); yield* b.wait(0.4); yield* b.to(P(7, 9.4, 0, 0.5), { mode: 'crouch' }); /* a door that stands open is news to Kolb */ yield* b.use(P(7, 8.63, 1.05, 0.7), () => g.door('d7mid').target < 0.5); yield* b.to(P(7, 9.7, 0, 0), { mode: 'walk', timeout: 6 }); yield* b.to(P(7, 12.6, 0, 0), { mode: 'walk' });
  const rear = g.door('rear'); yield* b.use(P(7, 13.26, 1.32, 0), () => !rear.locked, v.key ? 0.7 : 2.6); b.say(`rear door open, tunnel ${!!w.bore}`); yield* b.use(P(7, 13.26, 1.05, 0), () => rear.target > 0.5); yield* b.wait(0.5); yield* b.to(P(7, 14.2, 0, 0), { mode: 'walk' }); yield* b.use(P(7, 13.26, 1.05, 0), () => rear.target < 0.5); yield* b.to(P(7, 14.0, 0, 1.0), { mode: 'crouch', timeout: 5 }); /* the stations are on the other side */ b.say('on the platform');
  yield* b.wait(() => w.v < 9 && !w.bore, 700); if (b.failed) return; b.say('on the ramp'); yield* b.use(new THREE.Vector3(g.player.pos.x + 4, g.player.pos.y + 1.2, 0), () => !!g.over, 0.6, 20);
}
/** Out of the window of the bath, along to the pocket if there is time to wait, and off on the ramp. */
function* leave(g: Game, b: Bot): Gen {
  const w = live().w; yield* b.wait(() => w.v < 9 && !w.bore && w.until(g.player.pos.x) > 12, 700); if (b.failed) return; b.say('on the ramp'); g.input.crouchOn = false; yield* b.to(P(7, 2.45, 0, 0.75), { mode: 'walk' }); yield* b.climb([X(7, 2.45), STEP, 1.82]); yield* off(g, b);
}
function* off(g: Game, b: Bot): Gen { const p = g.player.pos; yield* b.use(new THREE.Vector3(p.x, p.y + 1.2, p.z + 4 * Math.sign(p.z)), () => !!g.over, 0.6, 20); }

/** Along the roofs as far as the gap behind coach `to`. */
function* roofs(g: Game, b: Bot, from: number, to: number): Gen { for (let i = from; i <= to; i++) { if (i === 6) { const f = at(g, 'fink'), d = at(g, 'dressler'); yield* b.wait(() => clear(g, 17)() && !live().pp.up6 && (f.dead || (f.stop > 0 && f.stop < 4) || (f.stop === 4 && g.time - read.t < 1.5)) && (d.stop === 0 || d.dead), 400); } else if (i === 5) yield* b.wait(() => { const f = at(g, 'fink'); return clear(g, 17)() && (f.dead || (!live().pp.up6 && (f.stop < 4 || (f.stop === 4 && g.time - read.t < 1.5)))); }, 300); yield* roof(g, b, i); if (b.failed || g.over) return; } }
/** The conductor is not about to come through here: he is well past, or two coaches away. */
const conductorOff = (g: Game, x: number) => { const n = at(g, 'wenzel'), r = n.d.route, side = Math.sign(n.pos.x - x), away = Math.abs(n.pos.x - x), to = (k: number) => Math.sign(g.where(r[(n.stop + k) % r.length].p).x - x) === side; return n.dead || (away > 6 && to(0) && (to(1) || away > 22)); };
/** Through the flap into the gangway of gap i. */
function* inside(g: Game, b: Bot, i: number, and: () => boolean = () => true): Gen { const z = i % 2 ? -1 : 1, x = X(i, BODY + 0.7), gr = g.level.grates.find((q) => q.d.id === 'flap' + i)!; yield* down(g, b, i, z); yield* b.to([x, STEP, z * 1.25], { mode: 'crouch' }); yield* b.use([x, 0.5, z * 0.6], () => gr.open); yield* b.wait(() => and() && (i !== 5 || dresslerIn(g)()) && nobodyIn(g, x - (i === 3 ? 1.9 : 3), x + 1.6)() && conductorOff(g, x), 330); yield* b.to([x, 0, 0], { mode: 'crouch', timeout: 8 }); b.say(`inside gap ${i}, y ${g.player.pos.y.toFixed(2)}`); }
/** Dressler is behind his closed door again, with most of his 24 seconds there before him. */
const dresslerIn = (g: Game, used = 11) => () => { const d = at(g, 'dressler'); return d.dead || (d.stop === 0 && d.state.speed < 0.1 && g.door('p6w').target < 0.5 && g.time - dres.t < used); };
/** Kolb is on his chair with his back to the cloakroom, and has just sat down. */
const sat = { t: -99 }, dres = { t: -99 }, /** when Fink opened his paper: he reads for a quarter of a minute, then he climbs to his lookout */ read = { t: -99 }, /** when Kolb last came to rest at the front end of the saloon */ fore = { t: -99 }; const watch = (g: Game) => { let was = false, last = 0, lf = 0, ahead = false; g.every(0.1, () => { const f = at(g, 'fink'); if (f.stop === 4 && lf !== 4) read.t = g.time; lf = f.stop; const kb = at(g, 'kolb'), a = (kb.stop === 0 || kb.stop === 4) && kb.pos.x < X(7, 1) && kb.state.speed < 0.1; if (a && !ahead) fore.t = g.time; ahead = a; const d = at(g, 'dressler'); if (d.stop === 0 && last !== 0) dres.t = g.time; last = d.stop; const k = at(g, 'kolb'), on = k.stop === 1 && k.state.pose === 'eat'; if (on && !was) sat.t = g.time; was = on; }); };
const kolbSits = (g: Game, left = 7) => () => { const k = at(g, 'kolb'); return k.dead || (k.stop === 1 && k.state.pose === 'eat' && g.time - sat.t < 11 - left); };
const nobodyIn = (g: Game, x0: number, x1: number, ...skip: string[]) => () => g.npcs.every((n) => n.dead || skip.includes(n.id) || n.pos.x < x0 || n.pos.x > x1);

/** The waiter is behind his bar or in the kitchen, and stays there a while. */
const waiterOff = (g: Game) => { const n = at(g, 'laszlo'); return n.dead || ((n.stop === 3 || n.stop === 4) && n.pos.x < X(5, 5)); };
function* swap(g: Game, b: Bot, late = false): Gen {
  const v = V(g), { w } = live(); yield* van(g, b); if (b.failed) return; yield* outAndUp(g, b, 0); yield* roofs(g, b, 1, 5); if (b.failed) return; yield* inside(g, b, 5, () => waiterOff(g) && (at(g, 'kolb').stop === 1 || at(g, 'kolb').stop === 2)); if (b.failed) return;
  yield* b.wait(() => nobodyIn(g, X(5, 12.4), X(6, 1.4))() && kolbSits(g)() && waiterOff(g), 200); if (b.failed) return; yield* b.to([X(5, BODY + 0.5), 0, 0], { mode: 'crouch' }); const e5 = g.door('e5'); if (e5.target < 0.5) yield* b.use([X(5, BODY - 0.04), 1.05, 0], () => e5.target > 0.5); yield* b.wait(0.3); yield* b.to(P(5, 14.7, 0, 0.04), { mode: 'crouch' }); const p5 = g.door('p5e'); /* behind the shut door, until he has just sat down again */ yield* b.wait(() => kolbSits(g, 8)() && waiterOff(g), 120); if (b.failed) return; if (p5.target < 0.5) yield* b.use([X(5, 14.03), 1.05, -0.96], () => p5.target > 0.5);
  yield* b.to(P(5, 14.55, 0, -0.96), { mode: 'crouch' }); yield* b.to(P(5, 13.4, 0, -0.9), { mode: 'crouch' }); yield* b.to(P(5, 13.3, 0, -0.75), { mode: 'crouch' }); const c = g.door('cloak'); if (c.target < 0.5) yield* b.use(P(5, 13.3, 1.05, 0.01), () => c.target > 0.5); yield* b.wait(0.3); yield* b.to(P(5, 13.3, 0, 0.5), { mode: 'crouch' }); yield* b.use(P(5, 13.3, 1.05, 0.01), () => c.target < 0.5); yield* b.use(P(5, 13.35, 0.56, 1.1), () => v.mine, 0.5); if (b.failed) return; b.say(`swapped, ${w.time().toFixed(0)}s`);
  yield* b.wait(() => kolbSits(g, 5)() && dresslerIn(g, 14)() && nobodyIn(g, X(5, 12.2), X(6, 1.4))() && conductorOff(g, X(5, 14)) && waiterOff(g), 200); yield* b.use(P(5, 13.3, 1.05, 0.01), () => c.target > 0.5); yield* b.wait(0.3); yield* b.to(P(5, 13.3, 0, -0.75), { mode: 'crouch' }); if (p5.target < 0.5) yield* b.use([X(5, 14.03), 1.05, -0.96], () => p5.target > 0.5); yield* b.to(P(5, 13.4, 0, -0.95), { mode: 'crouch' }); yield* b.to(P(5, 14.6, 0, -0.95), { mode: 'crouch' }); yield* b.to(P(5, 14.7, 0, 0), { mode: 'crouch' }); if (e5.target < 0.5) yield* b.use([X(5, BODY - 0.04), 1.05, 0], () => e5.target > 0.5); yield* b.wait(0.3); yield* b.to([X(5, BODY + 0.7), 0, 0.1], { mode: 'crouch' }); yield* b.to([X(5, BODY + 0.7), STEP, -1.25], { mode: 'crouch', timeout: 8 });
  if (late) return; yield* b.wait(() => w.v < 9 && !w.bore && w.until(g.player.pos.x) > 6, 700); if (b.failed) return; b.say('on the ramp'); yield* b.to([X(5, BODY + 0.7), STEP, -1.8], { mode: 'crouch' }); yield* off(g, b);
}
/** The case swapped, the ramp let go: the search comes up the train. Out of the way in the pocket the torch does not reach while it is open, over the roofs once they are past, and off behind them. */
function* missed(g: Game, b: Bot): Gen {
  const { w, pp } = live(), v = V(g); yield* swap(g, b, true); if (b.failed || g.over) return; const cm = X(5, BODY + 0.7);
  yield* up(g, b, 5, -1); yield* down(g, b, 5, 1); yield* b.to([cm, STEP, 1.2], { mode: 'crouch' }); b.say('in the pocket nobody looks into'); yield* b.wait(() => v.missed, 700); b.say('missed'); const men = [pp.kolb, pp.dressler, pp.fink];
  yield* b.wait(() => men.every((n) => n.dead || n.pos.x < cm - 4), 260); if (b.failed) return; b.say(`they are past, ${w.time().toFixed(0)}s`); yield* b.wait(() => w.v < 9 && !w.bore && w.until(cm) > 6, 700); if (b.failed) return; b.say('on the ramp'); yield* b.to([cm, STEP, 1.8], { mode: 'crouch' }); yield* off(g, b);
}
function* loose(g: Game, b: Bot): Gen {
  const v = V(g), { w, pp } = live(), cm = X(6, BODY + 0.7), up = () => w.until(cm); yield* van(g, b); if (b.failed) return; yield* outAndUp(g, b, 0); yield* roofs(g, b, 1, 6); if (b.failed) return; yield* down(g, b, 6, 1); yield* b.to([cm, STEP, 1.25], { mode: 'crouch' });
  yield* b.wait(() => pp.part === 'bed' && !!pp.lying, 900); const work = (x: number, done: () => boolean, hold: number): Gen => b.use([x, -0.35, 0.8], done, hold, 14); yield* work(X(6, BODY) + 0.14, () => v.c.a, 0.8); yield* work(X(7) - 0.14, () => v.c.b, 0.8); if (b.failed) return; b.say('both cocks shut');
  yield* b.wait(() => !!w.bore, 200); yield* work(cm, () => v.c.hose, 1.6); b.say('hose parted'); yield* work(cm, () => v.c.screw, 5); if (b.failed) return; b.say(`screw slack, tunnel ${!!w.bore}`); void up; yield* work(cm, () => !!w.loose, 1.2); if (b.failed) return; b.say('LOOSE');
  yield* b.wait(() => w.v < 0.05, 200); b.say(`standing still at ${w.time().toFixed(0)}, gone ${w.gone.toFixed(0)} m`);
  // Kolb walks round the coach with his torch: along the footboard behind his back, in at the bath, and to the case while Rehm stands at the open end
  const k = pp.kolb, r = pp.rehm; yield* b.wait(() => k.pos.y < -1, 80); b.say('Kolb is in the snow'); yield* b.wait(() => k.pos.x > X(7, 5), 90); b.say(`Kolb goes down the far side, Rehm at ${(r.pos.x - X(7)).toFixed(1)}`);
  yield* b.to([X(7) - 0.3, STEP, 1.82], { mode: 'crouch' }); yield* b.to([X(7, 2.45), STEP, 1.82], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.wait(0.2); yield* b.climb([X(7, 2.45), 0, 0.6]); g.input.crouchOn = true; b.say('in the bath');
  const front = () => r.pos.x < X(7, 1.2) && r.state.speed < 0.1; yield* b.to(P(7, 2.75, 0, 0.35), { mode: 'crouch' }); yield* b.wait(() => !front(), 60); yield* b.wait(front, 120); if (b.failed) return; b.say('Rehm is at the open end'); const d2 = g.door('d7bath'), d = g.door('d7bed');
  if (d2.target < 0.5) yield* b.use(P(7, 2.45, 1.05, -0.47), () => d2.target > 0.5); yield* b.wait(0.4); yield* b.to(P(7, 2.45, 0, NAVZ), { mode: 'crouch' }); yield* b.to(P(7, 6.65, 0, NAVZ), { mode: 'crouch' }); if (d.target < 0.5) yield* b.use(P(7, 6.65, 1.05, -0.47), () => d.target > 0.5); yield* b.wait(0.4); yield* b.to(P(7, 6.6, 0, 0.3), { mode: 'crouch' }); yield* b.use(P(7, 6.65, 1.05, -0.47), () => d.target < 0.5);
  yield* b.to(P(7, 6.1, 0, 0.6), { mode: 'crouch' }); yield* b.use(P(7, 6.05, 0.8, 1.2), () => v.chainkey); yield* b.to(P(7, 5.45, 0, 0.75), { mode: 'crouch' }); yield* b.use(P(7, 4.85, 0.16, 1.05), () => v.chain === 'off', 1.5); yield* b.use(P(7, 5.02, 0.14, 1.1), () => v.mine, 0.5); if (b.failed) return; b.say(`has it, Rehm at ${(r.pos.x - X(7)).toFixed(1)}, Kolb ${k.pos.x.toFixed(0)},${k.pos.z.toFixed(0)}`);
  yield* b.to(P(7, 6.9, 0, 0.1), { mode: 'crouch' }); yield* b.wait(() => (r.pos.x > X(7, 8.8) && g.door('d7mid').target < 0.5) || (front() && g.door('p7w').target < 0.5), 90); yield* b.use(P(7, 6.65, 1.05, -0.47), () => d.target > 0.5); yield* b.wait(0.4); yield* b.to(P(7, 6.65, 0, NAVZ), { mode: 'crouch' }); yield* b.to(P(7, 2.45, 0, NAVZ), { mode: 'crouch' }); if (d2.target < 0.5) yield* b.use(P(7, 2.45, 1.05, -0.47), () => d2.target > 0.5); yield* b.wait(0.4); yield* b.to(P(7, 2.6, 0, 0.4), { mode: 'crouch' }); yield* b.wait(() => k.pos.z < 0 && k.pos.x > X(7, 3), 120); g.input.crouchOn = false; yield* b.wait(0.2); yield* b.climb([X(7, 2.45), STEP, 1.82]); yield* off(g, b);
}
void PART; export type { V3 };
