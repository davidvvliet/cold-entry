/**
 * Plays the mission with the hands of a player. Routes:
 *   tape    unseen, nobody touched: watch the engineer from under the floor, tape camera 3, fetch the rehearsal, put it on
 *   valve   unseen, nobody touched: from the crawl through the grille into the transmitter hall while the man there sits with his back to it, both transmitters, out by the cable pit
 *   general without a tape: riser, restaurant, outside stair, the general at his cigarette, in by his balcony door for the proclamation
 *   hala    the announcer, from the crawl over the washroom
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import type { V3 } from '../../core/mesh';
import { RULES, jackPos, keyPos, slotPos } from './rules';
import { DS, DT_, D_LAND, K, MAIN, P, R, RESERVE, ROPE, S, T, TAPE, TIMER } from './plan';

type Gen = Generator<unknown, void, unknown>;
export function* bot(g: Game, x: unknown): Gen {
  const b = x as Bot, q = new URLSearchParams(location.search), route = q.get('route') ?? q.get('plan') ?? 'tape', rules = RULES.get(g)!, tv = rules.tv, s = tv.s, pl = g.player; if (!['tape', 'valve', 'general', 'hala'].includes(route)) throw new Error('no route ' + route);
  const N = (id: string) => g.get(id)!, walk = { mode: 'walk' as const }, cr = { mode: 'crouch' as const }, dead = () => !!b.failed, y = () => pl.pos.y;
  let since = 0; const idle = function* (what: string, ok: () => boolean, max = 90): Gen { since = g.time; yield* b.wait(ok, max); const w = g.time - since; if (w > 3) b.say(`waited ${w.toFixed(0)} s: ${what}`); };
  const pts = function* (l: V3[], o: Parameters<Bot['to']>[1]): Gen { for (const p of l) { if (dead()) return; yield* b.to(p, o); } };
  const press = function* (id: string, p: V3, done: () => boolean, hold = 0): Gen { if (dead()) return; const i = g.interacts.find((e) => e.id === id)!; if (i) yield* b.use(p, done, hold || i.hold, 9); };
  const cord = function* (from: string, to: string): Gen { if (s.cords[to] === from) return; yield* press('jack_' + from, jackPos(from), () => s.hand === from); yield* press('jack_' + to, jackPos(to), () => s.cords[to] === from); };
  const ladder = function* (id: string, p: V3, there: () => boolean): Gen { yield* press(id, p, () => !!pl.mantle || there()); yield* b.wait(() => there() && !pl.mantle, 25); yield* b.wait(0.7); };
  const grate = function* (id: string): Gen { const e = g.level.grates.find((w) => w.d.id === id)!; if (e.open) return; yield* b.use(e.d.pos, () => e.open); yield* b.wait(0.5); };
  /** Shut a door behind him: at the leaf where it is now, at the edge or nearer to the hinge, whatever his hand can reach. */
  const shut = function* (id: string): Gen { const d = g.door(id); for (let i = 0; i < 12 && d.target > 0.5 && !dead(); i++) { const at = new THREE.Vector3([d.d.w - 0.1, 0.6, 0.45, 0.3][i % 4], 1.05, 0).applyMatrix4(d.group.matrixWorld); yield* b.use(at, () => d.target < 0.5, 0, 0.3); if (d.target > 0.5 && i < 11) b.failed = null; } };
  const open = function* (id: string): Gen { const d = g.door(id); if (d.target < 0.5) { yield* b.use([d.d.pos[0], d.d.pos[1] + 1.1, d.d.pos[2]], () => d.target > 0.5); yield* b.wait(0.45); } };

  /** Up through the open tile: one has to stand up in the hole first. */
  const hatch = function* (): Gen { yield* pts([[11.7, 0, 3.1]], cr); g.input.crouchOn = false; yield* b.wait(0.6); for (let i = 0; i < 3 && y() < T - 0.2; i++) { g.input.crouchOn = false; yield* b.wait(0.3); yield* b.climb([11.0, T, 2.4], { timeout: 3 }); } g.input.crouchOn = false; if (y() < T - 0.2 && !b.failed) b.failed = 'did not get up through the tile'; };

  tv.onSlip = (k, n, last) => b.say(`they doubt camera ${n}: ${k}${last ? ', alarm' : ''}`);

  // ---- up the shaft and into the crawl
  yield* pts([[0.5, -7.6, 2.7], [2.75, -7.6, 2.5], [2.75, 0, 1.5], [2.75, 0, -1.3], [1.2, 0, -1.4], [1.2, 0, -0.4], [1.2, 0, 2.6], [2.85, 0, 2.9]], walk); yield* ladder('l_up', [3.4, D_LAND + 1.3, 2.9], () => y() > K - 0.1); b.say('in the cable floor');
  const toRiser = function* (): Gen { yield* pts([[6.9, 0, 2.6], [6.9, 0, -5.0], [-2.9, 0, -5.2], [-2.9, 0, -3.0]], cr); };
  const up = function* (i: number): Gen { const l = [K, DT_, DS, R]; yield* ladder('r_up' + i, [-2.9, l[i] + 1.0, -2.3], () => y() > l[i + 1] - 0.1); };

  // ---- the end of every route: kitchen, restaurant, outside stair, roof, rope
  const kitchen = function* (): Gen { const n = N('pichler'); /* through the slats first: is he on this side? */ yield* idle('nobody on this side of the restaurant', () => n.dead || (n.pos.x > -1 && (n.stop !== 2 || n.pos.x > 5)), 60); yield* grate('g_kitchen'); yield* pts([[-5.0, 0, -2.95], [-6.0, 0, -1.6], [-6.4, 0, 2.6]], walk); };
  const past = function* (): Gen { const n = N('pichler'); yield* idle('the man in the restaurant on the far side', () => n.dead || (n.pos.x > -3 && n.pos.z < 3) || (n.stop === 3 && n.pos.z < -7), 90); yield* b.go([-6.5, R, 5.0], walk); yield* pts([[-7.6, 0, 5.2], [-10.3, 0, 3.4], [-11.6, 0, -1.87], [-12.5, 0, -1.87]], walk); yield* open('outR'); yield* pts([[-14.75, 0, -1.87]], walk); yield* shut('outR'); b.say('outside'); };
  const roof = function* (): Gen {
    const z = N('zima'); yield* pts([[-15.1, 0, -1.9]], cr); g.input.crouchOn = true; // beside the door, under the deck: neither from the windows nor from above can anybody look here
    const free = () => z.dead || z.mode === 'routine', south = () => z.dead || (z.stop === 3 && z.pos.z < -7) || (z.stop === 4 && z.pos.x < -6), north = () => z.stop === 1 && z.pos.x < 8;
    yield* idle('the sentry is on one side, the other one is free', () => g.alarmed || (free() && (south() || north())), 90); /* the house is up, and the sentry's way down leads over this stair: he is waited for in the dark below it, pistol up, and then nobody is left on the roof */ if (g.alarmed && !z.dead) { b.say('the sentry has to come down here'); const near = () => z.pos.distanceTo(pl.pos) < 7 && g.level.physics.clear('bullet', pl.head(), z.head()); yield* b.look([-15.7, S + 2.2, -5.6]); yield* b.wait(() => near() || free(), 40); if (!free()) { yield* b.shoot('zima', { when: near }); g.input.crouchOn = false; } } const s = south(); yield* pts([[-15.25, 0, -2.2], [-15.25, 0, -6.4], [-16.55, 0, -6.4], [-16.55, 0, -2.0], [-14.6, 0, -1.8], [-12.9, 0, -1.7]], walk);
    yield* pts([...(s ? [[-11.4, 0, 4.4], [-7.8, 0, 9.8], [0, 0, 11.0], [8.6, 0, 6.6]] : [[-12.0, 0, -4.8], [-9.5, 0, -8.9], [-4.0, 0, -11.6], [0, 0, -11.5], [7.4, 0, -11.0], [11.6, 0, -6.0], [12.4, 0, -3.4], [12.3, 0, -0.5]]) as V3[], [ROPE[0] - 1.3, 0, ROPE[2] + 0.3]], walk); yield* press('rope', [ROPE[0] - 0.55, P + 1.15, ROPE[2] - 0.08], () => g.isDone('out'));
  };

  if (route === 'general') {
    yield* toRiser(); yield* up(0); yield* up(1); yield* up(2); b.say('top of the riser'); yield* kitchen(); yield* past(); const n = N('straka'), balc = () => n.d.route[n.stop]?.p === 'g_balc';
    yield* idle('he is not on the balcony below', () => n.dead || !balc(), 40); yield* pts([[-16.55, 0, -2.2], [-16.55, 0, -6.4], [-15.3, 0, -6.4]], cr); g.input.crouchOn = true; yield* idle('the general comes out to smoke', () => balc() && n.state.pose === 'smoke', 90); yield* b.wait(1); yield* b.shoot('straka'); g.input.crouchOn = false;
    yield* pts([[-15.25, 0, -2.2], [-14.6, 0, -1.87]], walk); yield* open('balcony'); yield* pts([[-15.0, 0, -1.87], [-12.5, 0, -1.87], [-11.3, 0, -2.6], [-10.95, 0, -3.15]], walk); yield* press('text', [-11.9, S + 0.8, -3.98], () => !!rules.v.text); b.say('he has the proclamation'); yield* pts([[-11.3, 0, -2.4], [-12.5, 0, -1.87], [-14.9, 0, -1.87]], walk); yield* shut('balcony'); yield* pts([[-15.25, 0, -2.2], [-15.3, 0, -6.4]], walk);
    yield* pts([[-16.55, 0, -6.4], [-16.55, 0, -2.0]], cr); yield* pts([[-15.25, 0, -2.2]], cr); yield* roof(); return;
  }
  if (route === 'hala') {
    yield* toRiser(); yield* up(0); yield* up(1); yield* pts([[-2.9, 0, -5.25], [-5.25, 0, -5.25], [-5.25, 0, 4.1], [-6.7, 0, 4.1]], cr); yield* grate('g_wash'); b.say('over the washroom'); const n = N('hala');
    yield* idle('the announcer comes to wash his face', () => rules.tap(), 90); yield* b.wait(1.5); yield* b.to([-7.6, 0, 4.1], { ...cr, until: () => y() < S + 1 }); yield* b.wait(0.4); yield* b.choke('hala'); yield* b.drag('hala', [-11.6, S, 5.75]); /* behind the cubicles, out of sight from the basin: from two places out of five in the room he is still seen there, and a better one there is not (tools/ways/hide.mts) */ b.say('put away');
    yield* pts([[-11.6, 0, 4.15], [-8.0, 0, 4.0]], walk); yield* press('s_up', [-7.6, S + 1.0, 3.25], () => !!pl.mantle || y() > S + 0.4); yield* b.wait(() => y() > DS - 0.1 && !pl.mantle, 20); yield* b.wait(0.6); yield* pts([[-5.25, 0, 4.1], [-5.25, 0, -5.25], [-2.9, 0, -5.25], [-2.9, 0, -3.45]], cr); yield* up(2); yield* kitchen(); yield* past(); yield* roof(); return;
  }

  if (route === 'valve') { // riser, along the crawl to the grille over the transmitter hall, down behind the man at the desk, out by the cable pit
    yield* toRiser(); yield* up(0); yield* pts([[-2.9, 0, -5.25], [-2.0, 0, -5.25]], cr); /* well round the corner from the grille: nearer than this he can be seen through the slats from the far end of the hall. One hears him sit down */ const m = N('marek'); let sat = m.stop === 0 && m.state.pose === 'sit_desk' ? -99 : 0; /* one who sat there before he came may get up at any moment */
    yield* idle('he sits down at his desk in the hall', () => { const sits = m.stop === 0 && m.state.pose === 'sit_desk'; if (!sits) sat = 0; else if (!sat) sat = g.time; return m.dead || (sits && g.time - sat < 12); }, 120); yield* pts([[-0.2, 0, -5.25], [-0.2, 0, -5.85]], cr); yield* grate('g_hall');
    yield* b.to([-0.2, 0, -6.85], { ...cr, until: () => y() < 2 }); yield* b.wait(0.5); yield* b.to([-0.2, 0, -7.75], { ...cr, until: () => y() < 0.3 }); yield* b.wait(0.4); b.say('down in the hall'); yield* pts([[-0.9, 0, -7.9]], cr); yield* press('pit', [-1.4, 0.02, -7.45], () => !!rules.v.pit);
    yield* pts([[-0.9, 0, -8.7], [-0.9, 0, -11.9], [RESERVE[0], 0, -12.1]], cr); yield* press('reserve', [RESERVE[0], RESERVE[1], RESERVE[2] + 0.2], () => !!rules.v.reserve); yield* pts([[MAIN[0], 0, -12.1]], cr); yield* press('main', [MAIN[0], 0.35, MAIN[2] - 0.06], () => !!rules.v.main);
    yield* pts([[-0.9, 0, -11.9], [-0.9, 0, -8.7], [-1.4, 0, -8.2]], cr); yield* b.to([-1.4, 0, -7.45], { ...cr, until: () => y() < -1 }); yield* b.wait(0.6); b.say('down the pit'); yield* pts([[-1.4, 0, -5.3], [-2.9, 0, -5.2], [-2.9, 0, -3.0]], cr); yield* up(0); yield* up(1); yield* up(2); yield* kitchen(); yield* past(); yield* roof(); return;
  }

  // ---- the lesson: what the engineer does when he wants to smoke
  const e = N('kubat'), away = () => e.dead || (e.stop === 3 && e.pos.x > 9 && e.pos.z > 4.6); // out in the passage
  yield* pts([[6.9, 0, 2.6], [8.3, 0, -3.3]], cr); { let at = -1; yield* idle('the engineer records and goes', () => { const works = e.stop === 0 && e.state.pose === 'operate' && e.state.speed < 0.1; if (!works) at = -1; else if (at < 0) at = g.time; return e.dead || e.stop >= 1 && e.stop <= 3 || works && at >= 0 && g.time - at > 9.5 /* he records for thirteen seconds: off just before he turns round, for then he sees through the grilles who is below */; }, 90); } yield* pts([[11.0, 0, 0], [11.7, 0, 3.0]], cr); yield* idle('the engineer goes out', away, 90); const left = g.time;
  const cam = 3, i = 'I2', v = 1, empty = () => tv.seen[cam - 1].who.length === 0;
  yield* grate('tile'); yield* hatch(); b.say('in the apparatus room'); yield* pts([[10.9, 0, 0.6], [7.45, 0, -0.35]], walk); yield* cord('C' + cam, i); /* first the recording, while the corridor is empty; the desk is patched over afterwards */
  yield* pts([[8.65, 0, -2.9]], walk); const key = N('hron'); /* or he has just set out for the next corner: ten seconds are left, and ten are enough */ const gone = () => (key.stop >= 3 || key.stop === 0 || (key.stop === 1 && key.pos.z < -2)) && empty(); yield* idle('the corridor is empty', gone, 80); yield* press('rec1', keyPos(v, 'rec'), () => s.vtr[v].mode === 'rec'); { const t0 = g.time; yield* b.wait(() => g.time - t0 > 12.5 || (g.time - t0 > 10.05 && key.stop === 2 && key.pos.x < 4.6 && key.pos.z > 3), 14); } yield* press('rec1', keyPos(v, 'rec'), () => s.vtr[v].mode !== 'rec'); yield* pts([[7.45, 0, -0.35]], walk); yield* cord('V2', 'D' + cam); yield* pts([[8.65, 0, -2.9]], walk); yield* idle('the watchman goes into the plant, or north with his back to us', () => (key.stop === 4 && key.pos.x < -5.8 && key.pos.x > -8.8) || (key.stop === 0 && key.pos.x < -4 && key.pos.z < 2 && key.pos.z > -4.5), 75);
  yield* press('play1', keyPos(v, 'play'), () => s.vtr[v].mode === 'play'); b.say(`tape on the air at ${tv.onAir(v)}, frames with people ${s.vtr[v].frames.filter((f) => f.who.length).length}`);

  yield* pts([[7.2, 0, 2.2]], walk); yield* open('zgr'); yield* pts([[5.45, 0, 2.2]], walk); /* clear of the leaf on whichever side it hangs */ { const z = g.door('zgr'), q = new THREE.Vector3(0.5, 1, 0).applyMatrix4(z.group.matrixWorld); yield* pts([[q.x > 6.3 ? 5.6 : 5.05, 0, q.x > 6.3 ? 2.2 : 2.0]], walk); } yield* shut('zgr'); /* after 48 seconds his cigarette is nearly out, and he comes back along this passage: then quickly */ yield* pts([[5.2, 0, 5.2], [-3.4, 0, 5.4]], g.time - left < 48 ? walk : { mode: 'run' }); yield* open('archive'); yield* pts([[-3.4, 0, 7.3]], walk); yield* shut('archive'); b.say('in the archive');
  yield* pts([[0, 0, 7.9], [2.2, 0, 8.4], [4.52, 0, 9.14]], walk); yield* press('cage', [5.02, 1.05, 9.16], () => !g.door('cage').locked); yield* b.wait(0.8); yield* pts([[5.9, 0, 8.8], [7.6, 0, 9.9]], walk); yield* press('tape', TAPE, () => !!rules.v.tape);
  yield* pts([[7.4, 0, 8.35]], cr); yield* press('plate', [7.4, 0.02, 7.6], () => !!rules.v.plate); yield* b.wait(0.5); yield* b.to([7.4, 0, 7.6], { ...cr, until: () => y() < -1 }); yield* b.wait(0.6); yield* pts([[7.4, 0, 6.6], [7.4, 0, 3.0], [11.2, 0, 1.6], [11.7, 0, 3.0]], cr); b.say('back under the apparatus room');
  yield* pts([[11.75, 0, 2.55]], cr); const scared = () => (e.mode as string) === 'flee'; /* he has seen a stranger and cowers in a corner: nobody works at the bay any more, and nobody takes his own tape off camera 2 before its clock is noticed */
  if (!e.dead) yield* idle('the engineer is back in the room', () => scared() || e.pos.x > 6.6 && e.pos.z < 4.5 && !tv.s.cords.D3 || e.stop === 5 && e.pos.x > 6.6 && e.pos.z < 4.5, 60); if (!e.dead && !scared()) { yield* press('wall', [12.42, K + 0.55, 2.55], () => (rules.v.wallOff ?? 0) > g.time); yield* idle('the engineer goes to the fuses', () => e.d.route[e.stop]?.p === 'k_fuse' && e.pos.x < 5.6, 60); } yield* hatch(); if (scared() && s.cords.D2 === 'V1') { yield* pts([[10.9, 0, 0.6], [7.45, 0, 0.1]], walk); yield* press('jack_D2', jackPos('D2'), () => !s.cords.D2); } yield* pts([[10.9, 0, 0.6], [8.6, 0, -1.8]], walk); yield* press('load', slotPos, () => !!s.vtr[2].air); yield* pts([[7.45, 0, 0.1]], walk); yield* cord('V3', 'TX'); yield* press('timer', [TIMER[0] + 0.06, TIMER[1], TIMER[2]], () => !!rules.v.timer);
  yield* pts([[10.9, 0, 0.6], [11.0, 0, 2.4]], walk); yield* b.to([11.7, 0, 3.1], { ...cr, until: () => y() < -1 }); yield* b.wait(0.6); yield* pts([[11.2, 0, 1.6], [6.9, 0, -5.0]], cr); yield* toRiser(); yield* up(0); yield* up(1); yield* up(2); yield* kitchen(); yield* past(); yield* roof(); return;
}
