import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import type { V3 } from '../../core/mesh';
import { WHEELS, Y, type Mark } from './plan';
type Gen = Generator<unknown, void, unknown>;
/** Test pilots: ?route=shaft (the quiet way, on the water) | church (the lake kills him in his church) | hall (on foot: footbridge, turbine hall, stairs, and over the crest) | levels (up and down again with every wheel, no way may be closed) */
export function* play(g: Game, b: Bot): Gen {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('route') : null, route = q ?? 'shaft'; b.say('route ' + route); const seen = g.bodySeen.bind(g); g.bodySeen = (n, m) => { b.say(`${n.d.id} at ${n.pos.toArray().map((x) => x.toFixed(1))} finds ${m.d.id}`); seen(n, m); };
  if (route === 'shaft') yield* shaft(g, b); /* the second half, from the checkpoint in the lower valve room (tools/checks/resume.mts) */ else if (route === 'after') { yield* rideTo7(g, b); if (!b.failed) yield* upper(g, b); } else if (route === 'church') yield* church(g, b); else if (route === 'hall') yield* hall(g, b); else if (route === 'ways') yield* ways(g, b); else if (route === 'levels') yield* levels(g, b); else throw new Error(`m8 has no route "${route}"`);
}
const level = (g: Game) => g.vars.level as number, grate = (g: Game, id: string) => g.level.grates.find((x) => x.d.id === id)!;
const far = (g: Game, r: number, ...ids: string[]) => ids.every((i) => { const n = g.get(i); return !n || n.dead || n.pos.distanceTo(g.player.pos) > r; });
const away = (g: Game, r: number, ...ids: string[]) => ids.every((i) => { const n = g.get(i); if (!n || n.dead) return true; const dx = g.player.pos.x - n.pos.x, dz = g.player.pos.z - n.pos.z, L = Math.hypot(dx, dz); return L > r || (Math.sin(n.yaw) * dx + Math.cos(n.yaw) * dz) / (L + 0.01) < -0.1; });
function* wheel(g: Game, b: Bot, id: string, want: Mark): Gen { const w = WHEELS.find((x) => x.id === id)!; for (let i = 0; i < 3 && g.vars.goal !== want; i++) { yield* b.use(w.pos, () => g.vars.goal === want, 2.0, 5); if (g.vars.goal !== want) b.failed = null; } if (g.vars.goal !== want) b.failed = `wheel ${id} did not go to ${want}`; else b.say(`wheel ${id}: to ${want}`); }
const rise = (g: Game, m: Mark) => () => Math.abs(level(g) - Y[m]) < 0.08;
function* open(g: Game, b: Bot, id: string, at: V3): Gen { const q = grate(g, id); if (!q.open) yield* b.use(at, () => q.open); }

function* toRiverWheel(g: Game, b: Bot): Gen { yield* b.to([19.5, -0.9, 23.0]); yield* b.to([16.5, -0.9, 22.5]); yield* b.to([16.5, 0.2, 25.2]); yield* b.to([16.3, 0.2, 25.6]); void g; }
function* cells(g: Game, b: Bot): Gen {
  yield* toRiverWheel(g, b); yield* wheel(g, b, 'river', 0); if (b.failed) return; yield* b.wait(rise(g, 0), 30);
  yield* b.to([16.5, 0.2, 25.2]); yield* b.to([16.5, -0.9, 22.4]); yield* b.to([16.9, -0.9, 21.4]); yield* b.to([13.4, 0, 21.4]); yield* b.to([11.5, 0, 21.2]); yield* b.to([11.6, 0, 16.4]); yield* b.to([13.0, 0, 16.5], { mode: 'crouch' });
  const n = g.get('nieto')!, t0 = g.time; yield* b.wait(() => n.pos.y < 1 || n.dead || g.time - t0 > 60, 70); b.say('runner in the gallery: ' + (n.pos.y < 1)); yield* b.wait(() => n.dead || (n.mode === 'routine' && (n.pos.x < 2 || n.pos.y > 1.8)), 110); if (b.failed) return;
  yield* b.to([11.6, 0, 15.6]); yield* b.to([11.5, 0, 0.5]); yield* b.wait(() => n.dead || n.pos.y > 2.5, 60); yield* b.to([-13.5, 0, 0.3], { timeout: 40 }); yield* b.to([-13.5, 2, 5.4], { mode: 'crouch' });
  yield* warder(g, b); if (b.failed) return;
  yield* bolts(g, b);
}
/** At the stove he has his back to the door for 26 s */
function* warder(g: Game, b: Bot): Gen {
  const w = g.get('baltar')!, stove = () => w.dead || (w.state.pose === 'warm_hands' && w.pos.distanceTo(g.where('baltar_r')) < 0.4); yield* b.wait(() => !stove(), 60); yield* b.wait(stove, 90); if (b.failed) return; yield* b.to([-13.6, 2, 7.6], { mode: 'crouch' }); yield* b.to([-13.6, 2, 9.3], { mode: 'crouch' }); yield* b.choke('baltar'); if (b.failed) return; b.say('warder down'); yield* b.to([-13.6, 2, 9.3]); yield* b.to([-13.6, 2, 8.0]);
}
function* bolts(g: Game, b: Bot): Gen {
  for (const [i, x] of [-21.1, -18.3, -15.5].entries()) { yield* b.to([x + 0.3, 2, 7.7]); yield* b.use([x + 0.36, 3.05, 7.06], () => !!g.vars['open' + i], 0.9); if (b.failed) return; } b.say('cells open');
}
function* out(g: Game, b: Bot): Gen { yield* b.wait(() => !!g.vars.out, 120); if (!b.failed) b.say('prisoners out'); }
/** Swim there under water: crouched, looking at the goal. */
function* dive(g: Game, b: Bot, to: V3): Gen { const p = g.player.pos; g.input.crouchOn = true; const t = new THREE.Vector3(...to), t0 = g.time; while (g.time - t0 < 12 && p.distanceTo(t) > 0.45) { const e = g.player.head(new THREE.Vector3()), dx = t.x - p.x, dz = t.z - p.z; void e; yield* b.look([p.x + dx * 4, p.y + 0.78 + (t.y - p.y) * 4, p.z + dz * 4], 0.3, 0.1); g.input.held.add('walk'); g.input.held.delete('walk'); g.input.script = { f: 1, s: 0 }; yield; } b.stop(); if (p.distanceTo(t) > 0.8) b.failed = `could not dive to ${to}, at ${p.toArray().map((x) => x.toFixed(1))}`; }
function* rideTo3(g: Game, b: Bot): Gen {
  if (g.player.pos.x < 5) { yield* b.to([-13.5, 2, 7.6]); yield* b.to([-13.5, 0, 0.3]); } yield* b.to([8.05, 0, 0.72], { timeout: 40 }); yield* out(g, b); if (b.failed) return; yield* wheel(g, b, 'foot', 3); if (b.failed) return;
  yield* b.to([9.9, 0, 0.3]); yield* b.to([9.9, 0, -1.9]); yield* b.wait(rise(g, 3), 30); yield* open(g, b, 'shaft3', [9.8, 3.8, -0.8]); if (b.failed) return; yield* b.climb([9.8, 3.3, 0.2]); yield* b.to([9.8, 3.3, 2.7], { mode: 'crouch' }); yield* b.climb([9.0, 4, 3.1]); yield* open(g, b, 'valve3', [8.0, 4.5, 3.1]); yield* b.to([7.2, 4, 3.1], { mode: 'crouch' }); b.say('lower valve room');
}
function* rideTo7(g: Game, b: Bot): Gen {
  yield* b.to([5.4, 4, 2.95]); yield* wheel(g, b, 'lower', 7); if (b.failed) return; yield* b.to([7.4, 4, 3.1]); yield* b.to([9.8, 4, 3.1], { mode: 'crouch' }); yield* b.to([9.8, 3.3, -0.3], { mode: 'crouch' }); yield* b.to([9.8, 3.3, -1.8], { mode: 'crouch' }); g.input.crouchOn = false; yield* b.wait(rise(g, 7), 40); yield* open(g, b, 'shaft7', [9.8, 8.5, -0.6]); if (b.failed) return; b.say('at 7');
}
function* rideTo11(g: Game, b: Bot): Gen {
  const q = g.get('quiroz')!; yield* b.wait(() => q.dead || (q.pos.x < 0 && Math.sin(q.yaw) > 0.5) || q.pos.z > 1.5, 90); yield* b.climb([9.8, 8, 0.2]); yield* b.to([4.4, 8, 0.6], { mode: 'crouch' }); yield* b.use([4.4, 9.1, 1.4], () => g.door('valves_n').target > 0.5); yield* b.wait(0.4); yield* b.to([4.4, 8, 2.4]); yield* b.to([3.4, 8, 2.9]); yield* wheel(g, b, 'upper', 11); if (b.failed) return;
  yield* b.to([4.4, 8, 2.7]); yield* b.to([4.4, 8, 0.4]); yield* b.to([9.8, 8, 0.4], { mode: 'run' }); yield* dive(g, b, [9.8, 8.1, -1.8]); if (b.failed) return; g.input.crouchOn = false; yield* b.wait(rise(g, 11), 40); yield* open(g, b, 'shaft11', [9.8, 12, -1.9]); if (b.failed) return; b.say('at 11');
}
/** He stands at the levers for 16 s with his eyes on the lake: up through the hatch as he sets to work */
function* gatehouse(g: Game, b: Bot): Gen { const m = g.get('mora')!, busy = () => m.dead || (m.pos.distanceTo(g.where('mora1')) < 0.4 && m.state.pose === 'operate'); if (busy()) yield* b.wait(() => !busy(), 30); yield* b.wait(busy, 90); if (b.failed) return; yield* b.climb([9.8, 12, -0.9]); if (!m.dead) { yield* b.choke('mora'); if (b.failed) return; b.say('gate man down'); } }
function* leave(g: Game, b: Bot): Gen { yield* b.to([13.2, 12, -1.6]); yield* b.use([13.5, 13.4, -2.35], () => !!g.vars.gates, 1.8, 8); if (b.failed) return; yield* b.to([13.8, 12, -0.7]); yield* b.use([14.74, 13.1, -0.7], () => g.door('gate_e').target > 0.5); yield* b.wait(0.4); yield* b.to([15.65, 12, -0.7]); yield* b.to([15.65, 8, 4.6], { mode: 'run' }); yield* b.to([17.4, 8, 4.4]); yield* b.to([17.3, 8, 1.6]); yield* b.wait(() => (g.vars.gates as number) > 0.7, 10); yield* b.use([18.2, 9.0, 1.4], () => !!g.over, 1, 8); }
/** Cano is on his way to the villa end and shows his back: thirteen seconds */
function* west(g: Game, b: Bot): Gen { const c = g.get('cano')!; yield* b.wait(() => c.dead || (c.mode === 'routine' && c.pos.x < -4.2 && c.pos.x > -9 && Math.sin(c.yaw) > 0.7), 90); }
function* shaft(g: Game, b: Bot): Gen {
  yield* cells(g, b); if (b.failed) return; yield* rideTo3(g, b); if (b.failed) return; yield* rideTo7(g, b); if (b.failed) return; yield* upper(g, b);
}
function* upper(g: Game, b: Bot): Gen {
  yield* rideTo11(g, b); if (b.failed) return; yield* gatehouse(g, b); if (b.failed) return;
  yield* b.to([9.3, 12, -0.9], { mode: 'crouch' }); const d = g.door('gate_w'); yield* west(g, b); if (b.failed) return; yield* b.to([9.0, 12, 1.5]); if (d.target < 0.5) yield* b.use([8.1, 13.1, 1.6], () => d.target > 0.5); yield* b.wait(0.4); yield* b.to([7.3, 12, 1.4]); yield* b.to([7.2, 12, -3.7], { mode: 'crouch' }); yield* b.to([4.0, 10.6, -4.0], { mode: 'crouch' });
  g.input.crouchOn = false; const o = g.get('obando')!; const rail = () => o.pos.distanceTo(g.where('ob_rail')) < 0.5; yield* b.wait(() => !rail(), 60); yield* b.wait(rail, 150); if (b.failed) return;
  // under water to a spot beside the veranda, up for one shot, and down again
  for (const q of [[1.0, 8.9, -6.0], [-5.0, 8.9, -9.0], [-9.6, 8.9, -10.2]] as V3[]) { yield* dive(g, b, q); if (b.failed) return; } g.input.crouchOn = false; yield* b.wait(1.2); yield* b.shoot('obando', { part: 'head', max: 10 }); if (!o.dead) { b.failed = 'the colonel lives'; return; } b.say('the colonel is dead');
  for (const q of [[-5.0, 8.9, -9.0], [0.5, 8.9, -6.0]] as V3[]) { yield* dive(g, b, q); if (b.failed) return; } g.input.crouchOn = false; yield* b.to([1.2, 9.6, -3.95]); yield* b.to([4.0, 10.6, -3.95]); yield* west(g, b); if (b.failed) return; yield* b.to([7.2, 12, -3.9]); yield* b.to([7.2, 12, 1.4]); yield* b.to([9.2, 12, 1.6]); yield* leave(g, b);
}
const behind = (g: Game, id: string, r: number) => () => { const n = g.get(id)!; return n.dead || (n.mode === 'routine' && n.pos.distanceTo(g.player.pos) < r && away(g, 0, id)); };
/** He has really turned his back: the player is behind his shoulders and near enough */
const back = (g: Game, id: string, r: number) => () => { const n = g.get(id)!; if (n.dead) return true; const dx = g.player.pos.x - n.pos.x, dz = g.player.pos.z - n.pos.z, L = Math.hypot(dx, dz); return n.mode === 'routine' && L < r && (Math.sin(n.yaw) * dx + Math.cos(n.yaw) * dz) / (L + 0.01) > 0.35; };
function* take(g: Game, b: Bot, id: string, r = 6, max = 90): Gen { const n = g.get(id)!; if (n.dead) return; yield* b.wait(behind(g, id, r), max); if (b.failed) return; yield* b.choke(id); if (!b.failed) b.say(id + ' down'); }
/** No lift: the wheel by the river once, then ladder, hall and stairs. Five men have to go. */
function* hall(g: Game, b: Bot): Gen {
  yield* toRiverWheel(g, b); yield* wheel(g, b, 'river', 0); if (b.failed) return; yield* b.to([16.5, 0.2, 25.2]); yield* b.to([16.5, -0.9, 22.4]); yield* b.to([19.5, -0.9, 20.4], { mode: 'crouch' }); yield* b.to([22.2, -0.9, 19.3], { mode: 'crouch' });
  const i = g.get('ibarra')!; yield* b.wait(() => i.dead || (i.pos.x < 12.6 && Math.sin(i.yaw) > 0.5), 90); if (b.failed) return; yield* b.use([22.3, 0.5, 18.6], () => g.player.pos.y > 3.8, 0, 10); yield* b.wait(1); yield* b.to([19.5, 4, 17.6], { mode: 'crouch' }); yield* take(g, b, 'ibarra', 12); if (b.failed) return;
  for (const [id, q] of [['bridge', [14.82, 5.1, 17.6]], ['halleast', [9.55, 5.1, 17.6]]] as [string, V3][]) { yield* b.to([q[0] + 0.9, 4, 17.6], { mode: 'crouch' }); if (id === 'halleast') { const s = g.get('soto')!; yield* b.wait(() => s.dead || (s.pos.x < 2.5 && s.pos.z > 15.5 && g.get('vera')!.pos.z > 11), 240); if (b.failed) return; } if (g.door(id).target < 0.5) yield* b.use(q, () => g.door(id).target > 0.5); yield* b.wait(0.5); }
  yield* b.to([8.8, 4, 18.1], { mode: 'crouch' }); /* always under the walk: Vera is on it */ yield* b.wait(back(g, 'soto', 8.5), 120); yield* take(g, b, 'soto', 9); if (b.failed) return; { const t = g.get('soto')!.pos; if (t.x > 4) { yield* b.drag('soto', [8.3, 4, 13.6]); yield* b.to([7.4, 4, 16.6], { mode: 'crouch' }); } else yield* b.drag('soto', [2.2, 4, 18.3]); } yield* b.to([4.4, 4, 18.0], { mode: 'crouch' }); yield* b.to([1.2, 4, 17.9], { mode: 'crouch' }); yield* b.to([-4.4, 4, 17.9], { mode: 'crouch' });
  const e = g.get('vera')!; yield* b.wait(() => e.mode === 'routine' && e.pos.z < 9 && e.pos.x > -6.4 && e.pos.x < -4 && Math.sin(e.yaw) < -0.5, 120); /* on her way east, her back to this end */ yield* b.to([-4.5, 4, 8.2]); yield* b.to([-6.6, 4, 7.4]); yield* b.to([-7.9, 4, 5.7], { mode: 'crouch' });
  const n = g.get('nieto')!; if (g.door('hall_low').target < 0.5) yield* b.use([-7.9, 5.1, 4.9], () => g.door('hall_low').target > 0.5); yield* b.wait(0.5); yield* b.wait(() => n.dead || n.mode === 'routine', 90); yield* take(g, b, 'nieto', 9); if (b.failed) return;
  yield* b.to([-7.9, 4, 2.3], { mode: 'crouch' }); yield* b.to([-9.9, 4, 2.3], { mode: 'crouch' }); yield* b.to([-9.9, 2, 7.5], { mode: 'crouch' }); yield* b.wait(rise(g, 0), 30); yield* b.to([-11.9, 2, 7.6], { mode: 'crouch' }); yield* warder(g, b); if (b.failed) return; yield* bolts(g, b); if (b.failed) return; yield* out(g, b); if (b.failed) return;
  yield* b.to([-13, 2, 7.9]); yield* b.to([-11.3, 2, 7.8]); const up: V3[] = [[-9.95, 2, 7.6], [-9.95, 4, 2.4], [-11.6, 4, 2.4], [-11.6, 6, 7.6], [-9.95, 6, 7.4], [-9.95, 8, 2.4], [-11.6, 8, 2.4], [-11.6, 10, 7.6], [-9.95, 10, 7.6], [-9.95, 12, 2.4], [-10.8, 12, 2.3]]; for (const q of up) yield* b.to(q, { mode: 'crouch' });
  yield* b.wait(() => away(g, 8, 'cano', 'rivas'), 60); yield* b.use([-10.8, 13.1, 1.5], () => g.door('stair_top').target > 0.5); yield* b.wait(0.5); yield* b.to([-10.8, 12, 0.6], { mode: 'crouch' }); yield* take(g, b, 'rivas', 9); if (b.failed) return; yield* b.wait(() => away(g, 10, 'cano'), 60); yield* b.to([-12.8, 12, -2.6], { mode: 'crouch' }); yield* b.to([-13.6, 12, -4.2], { mode: 'crouch' });
  const o = g.get('obando')!; yield* b.wait(() => o.pos.distanceTo(g.where('ob_rail')) < 0.7 && far(g, 5, 'lujan'), 150); if (b.failed) return; yield* b.shoot('obando', { part: 'head', max: 10 }); if (!o.dead) { b.failed = 'the colonel lives'; return; }
  yield* b.to([-12.8, 12, -2.4]); yield* b.wait(behind(g, 'cano', 14), 60); yield* take(g, b, 'cano', 30); if (b.failed) return; yield* b.to([7.2, 12, 1.6], { timeout: 40 }); const d = g.door('gate_w'); if (d.target < 0.5) yield* b.use([8.1, 13.1, 1.6], () => d.target > 0.5); yield* b.wait(0.5); if (!g.get('mora')!.dead) yield* take(g, b, 'mora', 9); if (b.failed) return; yield* leave(g, b);
}
/** The levers in the gatehouse do it: the lake down, he walks to his church, the lake up again. */
function* church(g: Game, b: Bot): Gen {
  yield* cells(g, b); if (b.failed) return; yield* rideTo3(g, b); if (b.failed) return; yield* rideTo7(g, b); if (b.failed) return; yield* rideTo11(g, b); if (b.failed) return; yield* gatehouse(g, b); if (b.failed) return; const o = g.get('obando')!, at: V3 = [10.9, 13.4, -2.35];
  yield* b.to([10.9, 12, -1.5]); yield* b.use(at, () => (g.vars.lakeGoal as number) < 6, 1.6, 8); if (b.failed) return; yield* b.wait(() => o.pos.distanceTo(g.where('ob_altar')) < 1.5, 150); if (b.failed) return; b.say('he stands at the altar'); yield* b.wait(3); yield* b.use(at, () => (g.vars.lakeGoal as number) > 6, 1.6, 8); if (b.failed) return; yield* b.wait(() => o.dead, 60); if (b.failed) return; b.say('the lake has him'); yield* b.wait(() => (g.vars.lake as number) > 9.2, 30); yield* leave(g, b);
}
/** No dead end: with every wheel up and with every wheel down again. */
function* levels(g: Game, b: Bot): Gen {
  g.vars.out = true; for (const n of g.npcs) { n.frozen = true; n.d.passive = true; n.pos.set(-60, 60, 0); n.prev.copy(n.pos); }
  yield* toRiverWheel(g, b); yield* wheel(g, b, 'river', 0); if (b.failed) return; yield* b.wait(rise(g, 0), 30); yield* b.to([16.5, 0.2, 25.2]); yield* b.to([16.5, -0.9, 22.4]); yield* b.to([16.9, -0.9, 21.4]); yield* b.to([11.5, 0, 21.2]); yield* b.to([11.5, 0, 0.5]); yield* rideTo3(g, b); if (b.failed) return; yield* rideTo7(g, b); if (b.failed) return; yield* rideTo11(g, b); if (b.failed) return;
  const p = g.player.pos;
  yield* dive(g, b, [9.8, 8.05, -1.2]); yield* dive(g, b, [9.8, 8.05, 0.3]); yield* dive(g, b, [4.4, 8.05, 0.4]); yield* dive(g, b, [4.4, 8.05, 2.6]); if (b.failed) return; yield* dive(g, b, [3.4, 8.1, 2.9]); yield* wheel(g, b, 'upper', 7); if (b.failed) return; b.say('back to 7');
  yield* dive(g, b, [4.4, 8.05, 2.6]); yield* dive(g, b, [4.4, 8.05, 0.4]); g.input.crouchOn = false; yield* b.wait(rise(g, 7), 30); yield* b.to([9.8, 8, 0.2]); yield* b.to([9.8, 7, -1.7]); yield* b.wait(1.5); yield* dive(g, b, [9.8, 3.4, -1.4]); yield* dive(g, b, [9.8, 3.4, 0.4]); yield* dive(g, b, [9.8, 3.6, 3.0]); yield* dive(g, b, [7.6, 4.1, 3.1]); if (b.failed) return; yield* dive(g, b, [5.4, 4.1, 3.0]); yield* wheel(g, b, 'lower', 3); if (b.failed) return; yield* b.wait(rise(g, 3), 40); b.say('back to 3'); g.input.crouchOn = false;
  yield* b.to([7.4, 4, 3.1]); yield* b.to([9.8, 4, 3.1], { mode: 'crouch' }); yield* b.to([9.8, 3.3, -1.7], { mode: 'crouch' }); yield* dive(g, b, [9.8, 0.1, -1.6]); yield* dive(g, b, [9.8, 0.1, 0.3]); yield* dive(g, b, [8.05, 0.1, 0.72]); if (b.failed) return; yield* wheel(g, b, 'foot', 0); if (b.failed) return; yield* b.wait(rise(g, 0), 30); b.say('back to 0'); g.win('every wheel, up and down');
}
/** Can everybody walk wherever some height of the water may send him? */
function* ways(g: Game, b: Bot): Gen {
  g.vars.goal = 0; g.vars.level = Y[0]; g.vars.lake = g.vars.lakeGoal = 4.93; yield* b.wait(1); const N = g.level.nav, isle = new Int32Array(N.x.length).fill(-1), size: number[] = []; let bad = 0;
  for (let i = 0; i < isle.length; i++) if (isle[i] < 0) { const q = [i], id = size.length; isle[i] = id; for (let k = 0; k < q.length; k++) for (const m of N.links[q[k]]) if (isle[m] < 0) { isle[m] = id; q.push(m); } size.push(q.length); }
  const at = (k: string) => { const n = N.nearest(g.where(k)); return n < 0 ? -1 : isle[n]; }, apart = /^(start|out4|out5|ibarra[123]|nav_apron|nav_roof)$/, main = at('soto1');
  const groups = new Map<number, string[]>(); for (const k of Object.keys(g.level.b.marks)) { const i = at(k); if (!groups.has(i)) groups.set(i, []); groups.get(i)!.push(k); const n = N.nearest(g.where(k)), p = g.where(k), off = n < 0 ? 9 : Math.hypot(N.x[n] - p.x, N.z[n] - p.z); if (off > 0.45) { bad++; b.say(`${k}: nearest cell ${off.toFixed(2)} m off`); } if (i !== main && !apart.test(k)) bad++; }
  for (const [i, l] of groups) b.say(`island ${i} of ${size[i]} cells: ${l.join(' ')}`);
  // where two islands nearly touch, something small stands in the way
  const near = new Map<string, string>(); const cell = new Map<string, number[]>(); for (let i = 0; i < isle.length; i++) { if (size[isle[i]] < 6) continue; const k = `${Math.round(N.x[i] / 0.7)},${Math.round(N.z[i] / 0.7)}`; if (!cell.has(k)) cell.set(k, []); cell.get(k)!.push(i); }
  for (const l of cell.values()) for (const p of l) for (const q of l) if (isle[p] < isle[q] && Math.abs(N.y[p] - N.y[q]) < 0.7) near.set(`${isle[p]}-${isle[q]}`, `${isle[p]} and ${isle[q]} nearly touch at ${N.x[p].toFixed(1)},${N.y[p].toFixed(1)},${N.z[p].toFixed(1)}`); for (const t of near.values()) b.say(t);
  if (bad) b.failed = `${bad} places out of reach`; else g.win('every place can be reached');
}
