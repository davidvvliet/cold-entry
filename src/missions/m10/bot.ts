/**
 * Plays the mission with the hands of a player. Routes:
 *   pistol  overall, the book, own rounds among the blanks; the stool in the west gallery until the masked ball; from the rail there he watches while the tenor does it; gondola
 *   bow     the same, but out in cloak and mask, with the chorus, before the curtain
 *   list    pistol, and in the long wait: through the air channel to the pantry, waiter's jacket, his overcoat in the cloakroom, and back
 *   sun     overall, the west gallery: the gilded sun comes down on the throne; gondola
 *   shot    overall, gridiron, winch room: one shot through the rose of the chandelier in the applause; gondola
 *   hands   overall, the microphone calls his shadow away; air channel, waiter's jacket, with an empty tray into box 14; back the same way; gondola
 *   drink   overall, air channel, waiter's jacket: his champagne; back the same way; gondola
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import type { V3 } from '../../core/mesh';
import { RULES, place } from './rules';
import { B, BLANKS, C, COAT, CUE, DESK, F, G_, GONDOLA, JACKETS, LINE, MIC, ROSE, S, STOOL, TRAY, U, box } from './plan';

type Gen = Generator<unknown, void, unknown>;
export function* bot(g: Game, x: unknown): Gen {
  const b = x as Bot, q = new URLSearchParams(location.search), route = q.get('route') ?? q.get('plan') ?? 'pistol', r = RULES.get(g)!, v = r.v; if (!['pistol', 'list', 'bow', 'sun', 'shot', 'drink', 'hands'].includes(route)) throw new Error('no route ' + route);
  const N = (id: string) => g.get(id)!, walk = { mode: 'walk' as const }, dead = () => !!b.failed;
  const idle = function* (what: string, ok: () => boolean, max = 90): Gen { if (dead()) return; const t = g.time; yield* b.wait(ok, max); const w = g.time - t; if (w > 3) b.say(`waited ${w.toFixed(0)} s: ${what}`); };
  const press = function* (id: string, p: V3 | THREE.Vector3, done: () => boolean): Gen { if (dead()) return; const i = g.interacts.find((e) => e.id === id)!; yield* b.use(p, done, i.hold, 12); };
  const go = function* (...l: (V3 | string)[]): Gen { for (const p of l) if (!dead()) yield* b.go(p, walk); };
  const wear = function* (id: string, to: string): Gen { yield* press('wear_' + id, place(id), () => r.rule.s.on === to); if (!dead()) b.say('wearing ' + to); };
  // what a player sees from the door of the pantry: the maitre is upstairs, and not about to come down
  const alone = function* (): Gen { const o = N('orsini'); yield* idle('the maitre is upstairs', () => o.pos.y > 2 && o.stop !== 4, 150); };
  const boat = function* (): Gen { yield* go([GONDOLA[0], C, -19.9]); yield* press('gondola', [GONDOLA[0], C + 0.35, -20.75], () => g.isDone('out')); };
  // ashore, behind the crates until the guard looks at the water
  yield* b.wait(() => !!v.ashore && !g.player.mantle, 30); yield* go([-13.1, C, -22.7]);
  const k = N('kass'); yield* idle('the guard looks at the canal', () => k.stop === 1 && k.state.speed < 0.1 && k.state.pose === 'smoke', 60); yield* go([-13.1, C, -18.2]); yield* wear('locker', 'stagehand');
  // from the band room through the air channel under the stalls into the pantry, and back
  const crawl = { mode: 'crouch' as const }, grate = g.level.grates.find((q) => q.d.id === 'drain')!;
  const under = function* (): Gen {
    yield* go([-10.4, U, -7.6], [-8.0, U, -3.2], [-8.5, U, 1.4]); yield* idle('nobody behind him', () => !r.rule.seen(), 40); if (dead()) return;
    yield* b.climb([-8.6, -2.5, 4.4]); yield* b.to([-8.6, -2.5, 21.8], crawl); yield* b.to([-8.9, -2.5, 22.4], crawl); yield* b.to([-10.9, -2.5, 22.4], crawl);
    yield* idle('the pantry is empty', () => !g.npcs.some((n) => n.alive && r.rule.area(n.pos) === 'pantry'), 60); yield* b.use([-11, C, 22.4], () => grate.open); yield* b.climb([-11, C, 23.3]); yield* go([JACKETS[0] + 0.1, C, JACKETS[2] + 0.95]); yield* wear('jackets', 'waiter');
  };
  const back = function* (): Gen {
    yield* go([JACKETS[0] + 0.1, C, JACKETS[2] + 0.95]); if (!g.skill.expert) yield* wear('jackets', 'stagehand'); if (dead()) return; if (!grate.open) yield* b.use([-11, C, 22.4], () => grate.open); yield* b.to([-11, C, 23.2], walk); yield* b.to([-11, -2.5, 22.4], { ...crawl, near: 0.25, timeout: 6 }); yield* b.to([-8.7, -2.5, 22.4], crawl); yield* b.to([-8.6, -2.5, 4.0], crawl);
    yield* idle('the passage is empty', () => !r.rule.seen(), 30); yield* b.to([-8.6, U, 1.8], crawl); if (g.skill.expert) { yield* go([-8.5, U, 0], [-8.5, U, -2.3], [-9.5, U, -2.1]); yield* wear('tails', 'tails'); } yield* go([-8.0, U, -3.2], [-10.4, U, -7.6]);
  };
  // the waiters' own stair, and from box 14 back to it
  const up = function* (): Gen { yield* go([-12.2, C, 28.2], [-12.3, C, 29.7], [-13.4, C, 29.6], [-13.4, B, 22.9], [-11.8, B, 22.7], [-11.4, B, 28.2]); };
  const down = function* (): Gen {
    yield* go([10.8, B, 19.6]); const ors = N('orsini'); yield* idle('the maitre is out of the way', () => ors.pos.x > -4 && ors.pos.distanceTo(new THREE.Vector3(0, B, 22.6)) > 5.5 || ors.pos.y < 0, 60); yield* go([0, B, 20.2], [-2.6, B, 23.6], [-8.1, B, 25.3]); const leaf = g.door('serve')!; if (leaf.target < 0.5) yield* b.use([-9.1, B + 1.1, 25.2], () => leaf.target > 0.5); yield* b.wait(0.6); yield* b.to([-10.7, B, 25.3], walk); /* straight through, before somebody shuts it */ yield* go([-11.8, B, 22.9], [-13.4, B, 22.9], [-13.4, C, 29.6], [-12.3, C, 29.7], [-12.2, C, 28.2]);
  };
  const him = N('sarkany');
  if (route === 'hands') {
    yield* go([-13.2, C, -15.4]); for (const t of [CUE.dark, CUE.fetch]) if (g.time < t - 12) yield* press('rest0', [-13.9, C + 0.5, -15.4], () => g.time > t - 8); yield* go([-13.3, C, -14.4]); yield* idle('the stage manager fetches the soprano', () => g.time > CUE.fetch + 6, 200); yield* go([MIC[0], S, MIC[2] - 0.75]); yield* press('mic', MIC, () => !!v.called); yield* under(); yield* up(); yield* press('tray', [TRAY[0] - 0.75, B + 1.0, TRAY[2]], () => !!v.tray);
    const racz = N('racz'); yield* go([10.2, B, 15.4]); yield* idle('his shadow is at the telephone', () => racz.pos.y < 1.5 || racz.pos.distanceTo(him.pos) > 12, 30); yield* go([9.6, B, 14.6]); yield* idle('nobody looks', () => !r.rule.seen(), 30); if (!dead()) { yield* b.choke('sarkany'); b.say('done'); }
    yield* down(); yield* back(); yield* boat(); return;
  }
  if (route === 'drink') {
    yield* under(); yield* up(); yield* idle('nobody looks at his hands', () => !r.rule.seen(), 60); yield* press('dose', [TRAY[0], B + 1.0, TRAY[2]], () => !!v.dosed); yield* press('tray', [TRAY[0] - 0.75, B + 1.0, TRAY[2]], () => !!v.tray);
    yield* idle('he sits down again', () => g.time > CUE.fromBar && him.state.pose === 'sit' && him.state.speed < 0.1, 140); yield* go([10.2, B, 15.4]); yield* idle('what they say in box 14', () => !!v.heard, 15); yield* go([8.9, B, 13.9]); if (g.player.pos.distanceTo(him.pos) > 1.7) { yield* b.wait(1.5); yield* go([8.7, B, 13.7]); } /* his shadow stands in the door now and then */ yield* press('serve', him.model.chestPos(new THREE.Vector3()), () => !!v.served); b.say('served');
    yield* down(); yield* back(); yield* idle('he falls asleep', () => !!v.how, 60); yield* boat(); return;
  }
  yield* go([-13.3, C, -14.4]); yield* idle('the desk is free', () => g.time > 41, 60); yield* go([DESK[0], S, DESK[2] - 0.95]); yield* press('score', [DESK[0], S + 1.1, DESK[2]], () => !!v.score);
  if (route === 'sun') { yield* go([-11.0, F, -11.6], [(STOOL as V3)[0] - 0.75, F, STOOL[2]]); yield* press('rest5', [STOOL[0], F + 0.5, STOOL[2]], () => g.time > CUE.shot - 45); yield* idle('the flyman goes to the east side', () => g.time > CUE.ball + 16 && r.onThrone(), CUE.shot); yield* go([LINE[0] - 0.85, F, LINE[2]]); yield* press('line', [LINE[0], LINE[1] + 1.0, LINE[2]], () => !!v.fell); yield* go([-13.3, C, -14.4]); yield* idle('he is dead', () => !!v.how, 10); yield* boat(); return; }
  if (route === 'shot') {
    yield* go([-11.0, G_, -11.6], [0.4, G_, -2.0], [ROSE[0] - 1.95, G_, ROSE[2] - 0.8]); if (g.time < CUE.thunder[0] - 20) yield* press('rest6', [-2.6, G_ + 0.5, 8.4], () => g.time > CUE.thunder[0] - 8); yield* idle('the thunder covers the shot', () => g.time > CUE.thunder[0] - 1.4, CUE.applause); g.stow(false); yield* b.wait(0.7);
    yield* b.shoot('sarkany', { when: () => g.masking(g.player.pos) > 0.6 }); g.stow(true); yield* b.wait(0.7); if (dead()) return; yield* boat(); return;
  }
  yield* go([-9.6, U, -7.6], [BLANKS[0], U, BLANKS[2] - 0.95]); yield* press('blanks', [BLANKS[0], BLANKS[1] + 0.95, BLANKS[2]], () => !!v.live); if (!dead()) b.say('live rounds in the box');
  if (route === 'list') {
    const pia = N('pia'), dobos = N('dobos'), halmi = N('halmi'), coat = new THREE.Vector3(...COAT); yield* under(); yield* alone(); yield* go([-8.0, C, 25.4], [7.6, C, 26.3]); yield* go([COAT[0] - 0.75, C, COAT[2] - 0.2]);
    // the girl out for her cigarette, and neither of the two men on his way past the counter
    yield* idle('nobody looks at his hands', () => pia.pos.distanceTo(coat) > 5.5 && !r.rule.seen() && dobos.state.speed < 0.1 && halmi.state.speed < 0.1, 150); yield* press('coat', COAT, () => !!v.list); if (!dead()) b.say('the second list');
    if (g.skill.expert) {
      // every costume works once: from here on he is a guest. A seat in box 4, and out with the chorus
      yield* go([12.4, C, 24.2], [12.7, C, 22.15]); /* the corner beside the counter: from the foyer one looks through it at the rest of the room */ yield* idle('nobody sees him change', () => !r.rule.seen() && halmi.stop !== 3 && halmi.state.speed < 0.1, 90); yield* wear('cloaks', 'domino'); yield* go([12.4, C, 24.4]); const seat = box(4, 0.5); yield* go([10.4, C, 26.3], [7.6, C, 26.3], [0, B, 24.6], [-0.5, B, 20.85], [-11.5, B, 20.6], [-11.6, B, 7.4], [seat[0], B, seat[1]]); /* along the wall: Imre walks in the middle */ yield* press('rest4', [seat[0], B + 0.5, seat[1]], () => g.time > CUE.shot - 65);
      yield* idle('the tenor fires', () => !!v.how, 90); yield* go([12.9, B, 1.0], [12.9, S, -4.6], [6.4, S, -6.2]); yield* idle('the bows', () => g.time > CUE.curtain + 5, 90); yield* go([0, S, -1.5]); yield* press('bow', [0, S + 1.0, -0.4], () => g.isDone('out')); return;
    }
    yield* alone(); yield* go([7.6, C, 26.3], [-8.0, C, 25.4]); yield* back();
  }
  if (route === 'bow') { yield* go([-13.1, B, -17.9]); yield* press('rest3', [-13.9, B + 0.5, -17.9], () => g.time > CUE.shot - 50); yield* go([-13.2, B, -21.6]); yield* wear('cloaks2', 'domino'); yield* go([-6.4, S, -3.4], [-3.4, S, -2.6]); /* among the masks, in the light: this once he may */ yield* idle('the tenor fires', () => !!v.how, 90); yield* go([-6.4, S, -3.4]); yield* idle('the bows', () => g.time > CUE.curtain + 5 && !!v.how, CUE.shot); yield* go([0, S, -1.5]); yield* press('bow', [0, S + 1.0, -0.4], () => g.isDone('out')); return; }
  const sp = STOOL as V3; yield* go([-11.0, F, -11.6], [sp[0] - 0.75, F, sp[2]]); if (g.time < CUE.shot - 55) { yield* press('rest5', [sp[0], F + 0.5, sp[2]], () => g.time > CUE.shot - 45); b.say('the masked ball'); }
  yield* b.wait(3); yield* go([-10.5, F, -8.7]); yield* b.look([0, S + 1.2, -6.2]); yield* idle('the tenor fires', () => g.time > CUE.shot + 2, CUE.shot); yield* go([-11.0, F, -11.6]); yield* boat();
}
