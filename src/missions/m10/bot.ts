/**
 * Plays the mission with the hands of a player. Routes:
 *   pistol  overall, the book, own rounds among the blanks; the tenor does it before the whole house; gondola
 *   bow     the same, but out in cloak and mask, with the chorus, before the curtain
 *   sun     overall, the west gallery: the gilded sun comes down on the throne; gondola
 *   shot    overall, gridiron, winch room: one shot through the rose of the chandelier in the applause; gondola
 *   drink   overall, tails, waiter's jacket: his champagne; back the same way; gondola
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import type { V3 } from '../../core/mesh';
import { RULES, place } from './rules';
import { B, BLANKS, C, CUE, DESK, F, G_, GONDOLA, JACKETS, LINE, ROSE, S, TAILS, TRAY, U } from './plan';

type Gen = Generator<unknown, void, unknown>;
export function* bot(g: Game, x: unknown): Gen {
  const b = x as Bot, q = new URLSearchParams(location.search), route = q.get('route') ?? q.get('plan') ?? 'pistol', r = RULES.get(g)!, v = r.v; if (!['pistol', 'bow', 'sun', 'shot', 'drink'].includes(route)) throw new Error('no route ' + route);
  const N = (id: string) => g.get(id)!, walk = { mode: 'walk' as const }, dead = () => !!b.failed;
  const idle = function* (what: string, ok: () => boolean, max = 90): Gen { if (dead()) return; const t = g.time; yield* b.wait(ok, max); const w = g.time - t; if (w > 3) b.say(`waited ${w.toFixed(0)} s: ${what}`); };
  const press = function* (id: string, p: V3 | THREE.Vector3, done: () => boolean): Gen { if (dead()) return; const i = g.interacts.find((e) => e.id === id)!; yield* b.use(p, done, i.hold, 12); };
  const go = function* (...l: (V3 | string)[]): Gen { for (const p of l) if (!dead()) yield* b.go(p, walk); };
  const wear = function* (id: string, to: string): Gen { yield* press('wear_' + id, place(id), () => r.rule.s.on === to); if (!dead()) b.say('wearing ' + to); };
  const boat = function* (): Gen { yield* go([GONDOLA[0], C, -19.9]); yield* press('gondola', [GONDOLA[0], C + 0.35, -20.75], () => g.isDone('out')); };
  // ashore, behind the crates until the guard looks at the water
  yield* b.wait(() => !!v.ashore && !g.player.mantle, 30); yield* go([-13.1, C, -22.7]);
  const k = N('kass'); yield* idle('the guard looks at the canal', () => k.stop === 1 && k.state.speed < 0.1 && k.state.pose === 'smoke', 60); yield* go([-13.1, C, -18.2]); yield* wear('locker', 'stagehand');
  if (route === 'drink') {
    yield* go([-10.4, U, -7.6], [TAILS[0], U, TAILS[2] - 0.95]); yield* wear('tails', 'tails'); yield* go([-10.4, U, -7.6], [-11.0, S, -9.0], [-8.6, S, -12.4], [-3, S, -12.4], [3, S, -12.4], [8.6, S, -12.4], [12.9, S, -4.6], [10.8, B, 2.6], [10.8, B, 19.0], [0, B, 22.6], [-5.2, C, 27.6], [-8.4, C, 25.4], [JACKETS[0] + 0.1, C, JACKETS[2] + 0.95]);
    yield* wear('jackets', 'waiter'); yield* go([-10.6, C, 25.3], [-11.4, B, 28.2]); /* straight at the door: its leaf stands into the pantry */ yield* press('dose', [TRAY[0], B + 1.0, TRAY[2]], () => !!v.dosed); yield* press('tray', [TRAY[0] - 0.75, B + 1.0, TRAY[2]], () => !!v.tray); const him = N('sarkany');
    if (g.time > CUE.fromBar - 12) yield* idle('he sits down again', () => g.time > CUE.fromBar && him.state.pose === 'sit' && him.state.speed < 0.1, 80); const c = him.model.chestPos(new THREE.Vector3()), seat = c.x > 6.5 && c.z < 20; yield* go(seat ? [8.9, B, 13.9] : [him.pos.x - 1.0, B, him.pos.z]); if (seat && g.player.pos.distanceTo(him.pos) > 1.7) { yield* b.wait(1.5); yield* go([8.7, B, 13.7]); } /* his shadow stands in the door now and then */ yield* press('serve', him.model.chestPos(new THREE.Vector3()), () => !!v.served); b.say('served');
    yield* go([10.8, B, 19.0], [0, B, 22.6], [-5.2, C, 27.6], [JACKETS[0] + 0.1, C, JACKETS[2] + 0.95]); yield* idle('he falls asleep', () => !!v.how, 60); yield* wear('jackets', 'tails'); yield* go([-10.6, C, 25.3], [-8.4, C, 25.4], [0, B, 22.6], [10.8, B, 19.0], [10.8, B, 2.6], [12.9, S, -4.6], [8.6, S, -12.4], [3, S, -12.4], [-3, S, -12.4], [-8.6, S, -12.4], [-11.0, S, -9.0], [-10.4, U, -7.6], [TAILS[0], U, TAILS[2] - 0.95]); yield* wear('tails', 'stagehand'); yield* boat(); return;
  }
  yield* go([-13.3, C, -14.4]); yield* idle('the desk is free', () => g.time > 41, 60); yield* go([DESK[0], S, DESK[2] - 0.95]); yield* press('score', [DESK[0], S + 1.1, DESK[2]], () => !!v.score);
  if (route === 'sun') { yield* go([-11.0, F, -11.6]); yield* idle('the flyman goes to the east side', () => g.time > CUE.ball + 16 && r.onThrone(), CUE.shot); yield* go([LINE[0] - 0.85, F, LINE[2]]); yield* press('line', [LINE[0], LINE[1] + 1.0, LINE[2]], () => !!v.fell); yield* go([-13.3, C, -14.4]); yield* idle('he is dead', () => !!v.how, 10); yield* boat(); return; }
  if (route === 'shot') {
    yield* go([-11.0, G_, -11.6], [0.4, G_, -2.0], [ROSE[0] - 1.95, G_, ROSE[2] - 0.8]); yield* idle('the applause covers the shot', () => g.time > CUE.thunder[0] - 1.4, CUE.applause); g.stow(false); yield* b.wait(0.7);
    yield* b.shoot('sarkany', { when: () => g.masking(g.player.pos) > 0.6 }); g.stow(true); yield* b.wait(0.7); if (dead()) return; yield* boat(); return;
  }
  yield* go([-9.6, U, -7.6], [BLANKS[0], U, BLANKS[2] - 0.95]); yield* press('blanks', [BLANKS[0], BLANKS[1] + 0.95, BLANKS[2]], () => !!v.live); if (!dead()) b.say('live rounds in the box');
  if (route === 'bow') { yield* idle('the change of scene, when masks go everywhere', () => g.time > CUE.change + 4, CUE.shot); yield* go([-13.2, B, -21.6]); yield* wear('cloaks2', 'domino'); yield* go([-6.4, S, -6.2]); yield* idle('the bows', () => g.time > CUE.curtain + 9 && !!v.how, CUE.shot); yield* go([0, S, -1.5]); yield* press('bow', [0, S + 1.0, -0.4], () => g.isDone('out')); return; }
  yield* go([-10.6, B, -14.6]); yield* idle('the tenor fires', () => g.time > CUE.shot + 2, CUE.shot); yield* boat();
}
