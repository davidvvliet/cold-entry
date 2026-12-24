/** Ways to play it. `?plan=` picks: careful (default), dark (timer first, another order), house (looks round first, uses the telephone and the tray), reckless (must lose). */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import type { Npc } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import type { Siege } from './siege';
import { F, B, ROOF, DUCT, LOFT } from './house';
import { CARDS, PHONES, type Line } from './prep';
type Gen = Generator<unknown, unknown, unknown>; type Go = Generator<unknown, void, unknown>;

export function* play(g: Game, b: Bot, s: Siege, plan: string): Go {
  s.log = (q) => b.say('* ' + q); const alive = (...i: string[]) => i.some((q) => !g.get(q)!.dead); const C = { mode: 'crouch' as const }, sit = () => { g.input.crouchOn = true; };
  /** Two men, one breath: aim, fire, swing, fire. Returns the time between the first and the last. */
  function* pair(first: string, second: string, part: 'head' | 'chest' = 'head'): Go { const t0 = g.time; yield* fire(first, { part, settle: 0.1 }); const t1 = g.time; yield* fire(second, { part, settle: 0.05 }); b.say(`pair ${first}+${second}: ${(t1 - t0).toFixed(2)} s + ${(g.time - t1).toFixed(2)} s`); b.failed = null; }
  /** Would a bullet from the camera reach his head? Glass and the mirror do not count. */
  const line = (n: Npc) => { (g as unknown as { setCam(a: number): void }).setCam(1); const o = g.cam.position.clone(), t = n.model.headPos(new THREE.Vector3()), d = t.clone().sub(o); let left = d.length(); d.normalize(); for (let k = 0; k < 4; k++) { const h = g.level.physics.ray('bullet', o, d, left - 0.05); if (!h) return true; if (h.surface !== 'glass') return false; o.copy(h.point).addScaledVector(d, 0.08); left -= h.t + 0.08; } return true; };
  /** Fire only at a head that is in plain view; give up when he has been out of sight for `patience` seconds. */
  function* fire(id: string, o: { part?: 'head' | 'chest'; settle?: number; max?: number } = {}, patience = 1.2): Go {
    const n = g.get(id)!; if (n.dead) return; let last = g.time; const it = b.shoot(id, { ...o, when: () => line(n) }); while (!it.next().done) { if (line(n) || n.dead) last = g.time; else if (g.time - last > patience) { g.input.held.delete('ads'); b.say(`${id} went out of sight`); break; } yield; } b.failed = null;
  }
  /** A fresh magazine while nobody is about. */
  function* topUp(): Go { if ((g.pistol.magIn ?? 0) > 8) return; b.say(`reload, ${g.pistol.magIn} left`); yield* b.press('reload'); yield* b.wait(0.4); yield* b.wait(() => g.pistol.canFire, 5); b.failed = null; yield* b.wait(0.3); }
  function* toFlue(): Go { yield* b.to([18.4, ROOF, 9.7]); yield* b.to([24.4, ROOF, 6.4]); yield* b.to([25.4, ROOF, 5.45]); yield* b.use([25.4, 9.6, 4.6], () => g.level.grates.find((q) => q.d.id === 'soot')!.open); sit(); yield* b.wait(0.7); yield* b.to([25.4, 9.1, 3.6], C); for (const x of [24.4, 23.4, 22.4, 21.4, 20.4, 19.4]) { yield* b.to([x, 0, 3.6], { ...C, near: 0.12 }); yield* b.wait(0.5); } b.say(`flue foot y ${g.player.pos.y.toFixed(2)}`); }
  function* telexDuct(): Go {
yield* b.to([22.9, DUCT, 3.6], C); yield* b.to([22.9, DUCT, 12.7], { ...C, near: 0.08 }); yield* overTable();
  }
  /** Wait in the dark of the duct until both sit, slide to the grille, fire twice. */
  function* overTable(): Go {
    const p = g.get('pike')!, q = g.get('stroud')!, sits = (n: typeof p) => n.stop === 0 && n.state.pose === 'sit_desk' && n.state.speed < 0.05 && n.mode === 'routine'; yield* b.look([22.9, 1.2, 16.4]); yield* b.wait(() => sits(p) && sits(q) && s.s.roll > 6 && !s.telexCall, 90); yield* b.wait(0.4);
    yield* both();
  }
  /** Slide to the grille and take them both. */
  function* both(): Go {
    const p = g.get('pike')!, q = g.get('stroud')!;
    yield* b.to([22.9, DUCT, q.state.pose === 'sit_desk' ? 13.3 : 13.05], { ...C, near: 0.06, look: q.head().toArray() as V3 }); b.failed = null; b.say(`over the table, light ${g.playerLight.toFixed(2)}`);
    // the far lip hides a man who stands up beyond it (slide back), the near one hides a man right below (slide on)
    function* chase(n: Npc, settle: number, step: number): Go { for (let k = 0; k < 9 && !n.dead; k++) { yield* fire(n.id, { settle }, 0.12); if (!n.dead) yield* b.to([22.9, DUCT, Math.max(12.7, Math.min(14.3, g.player.pos.z + step))], { ...C, near: 0.04, look: n.head().toArray() as V3, timeout: 0.5, until: () => line(n) }); b.failed = null; } }
    const t0 = g.time; yield* chase(q, 0.1, -0.16); const t1 = g.time; yield* chase(p, 0.05, 0.16); b.say(`pair stroud+pike: ${(t1 - t0).toFixed(2)} s + ${(g.time - t1).toFixed(2)} s`); yield* b.wait(2.4);
  }
  function* closet(): Go {
    yield* b.to([22.9, DUCT, 12.3], { ...C, near: 0.12 }); yield* b.climb([23.7, F - 0.1, 12.45]); g.input.crouchOn = false; yield* b.to([24.0, F - 0.1, 12.55], { mode: 'walk', near: 0.1 }); const l = g.get('lomax')!, m = g.get('mercer')!; b.say(`behind the mirror, light ${g.playerLight.toFixed(2)}`); yield* b.look(m.head()); yield* b.wait(() => !l.alive || (l.stop % 4 === 1 && l.state.speed < 0.1 && l.pos.distanceTo(g.where('lomax2')) < 0.6), 60); yield* pair('mercer', 'lomax'); yield* b.wait(2);
  }
  /** Shoot the chain while Tull stands under it, then Crewe while he is still blind. */
  function* gallery(): Go {
    yield* topUp();
    const t = g.get('tull')!, c = g.get('crewe')!; yield* prowl([12.7, F, 13.4]);
    const away = () => { const f = t.face(new THREE.Vector3()); return f.x * (11 - t.pos.x) + f.z * (13 - t.pos.z) < 0 && t.state.speed < 0.1; }, hall = () => g.skill.expert && !t.dead && t.pos.x > 11.4 && t.pos.y < 3; /* he has come out to see what fell */ yield* watch(() => hall() || c.stop === 0 && c.state.speed < 0.1 && Math.hypot(c.pos.x - 10, c.pos.z - 19.2) < 0.6 && (!g.skill.expert || ((away() || t.pos.x > 12.5) && (g.get('dace')!.dead || g.get('dace')!.pos.x > 15 || g.get('dace')!.pos.z > 12.5))), [14, F + 1.4, 11], g.skill.expert ? 140 : 70); if (hall()) { yield* hold(['tull'], t.head().toArray() as V3, 9, 14); if (t.dead) { yield* crewe(); return; } } yield* b.use([11.8, F + 1.1, 13.4], () => g.door('gallery').target > 0.5); if (g.skill.expert) { yield* b.to([11.0, F, 13.0], { mode: 'walk', look: c.head().toArray() as V3 }); yield* pair('crewe', 'tull'); for (let k = 0; k < 3 && !t.dead; k++) { yield* b.go([10.4, F, 13.6 + k * 0.5], { mode: 'walk', look: t.head().toArray() as V3, timeout: 0.9, until: () => line(t) }); b.failed = null; yield* fire('tull', { settle: 0.05 }, 0.4); } yield* b.wait(1.5); return; } yield* b.to([11.0, F, 13.0], { mode: 'walk', look: [4.6, 6.85, 14.6] }); yield* b.wait(() => Math.hypot(t.pos.x - 4.6, t.pos.z - 14.6) < 0.8 || c.mode !== 'routine' || c.stop > 1, 40);
    if (c.mode === 'routine' && Math.hypot(t.pos.x - 4.6, t.pos.z - 14.6) < 0.8) { g.input.held.add('ads'); const at = new THREE.Vector3(4.6, 6.85, 14.6); for (let i = 0; i < 4 && !s.s.chandelier; i++) { const t0 = g.time; while (g.time - t0 < 0.55) { const a = g.pistol.aimOffset, e = g.player.head(new THREE.Vector3()), d = at.distanceTo(e); yield* b.look([at.x - 0, at.y - a.pitch * d, at.z], 0.004, 0.02); yield; } g.input.press('fire'); yield* b.wait(0.35); if (g.level.lamps.find((l) => l.d.id === 'chandelier')!.onObj!.position.y < 7.25) break; } g.input.held.delete('ads'); }
    yield* fire('crewe', { settle: 0.06 }); b.failed = null; yield* b.wait(1.4); if (!t.dead) { yield* fire('tull', { settle: 0.06 }); b.failed = null; } yield* b.wait(1.5);
  }
  function* roamer(id: string, spot?: V3): Go {
    const n = g.get(id)!; if (n.dead) return; const t0 = g.time, e = new THREE.Vector3(); if (spot) yield* b.go(spot, { mode: 'walk' }); while (!n.dead && g.time - t0 < 130) { g.player.head(e); const d = n.pos.distanceTo(g.player.pos), c = g.level.physics.clear('bullet', e, n.model.headPos(new THREE.Vector3())); if (d < 9 && c) { yield* fire(id, { settle: 0.08 }); b.failed = null; } else if (c || d < 6) yield* b.look(n.head(), 0.05, 0.2); yield; } b.say(`${id} ${n.dead ? 'down' : 'still walking'}`);
  }
  const seen = (n: { model: { headPos(v: THREE.Vector3): THREE.Vector3 } }) => g.level.physics.clear('bullet', g.player.head(new THREE.Vector3()), n.model.headPos(new THREE.Vector3()));
  /** Stand still where it is dark and take whoever comes past, nearest first. Ends when all of `ids` are down. */
  function* hold(ids: string[], look: V3, max: number, reach = 11, until = () => false): Go {
    const t0 = g.time; while (g.time - t0 < max && !until() && ids.some((i) => !g.get(i)!.dead)) { const l = g.npcs.filter((n) => ids.includes(n.id) && !n.dead && n.pos.distanceTo(g.player.pos) < (n.mode === 'alert' ? 25 : reach) && seen(n)).sort((a, c) => a.pos.distanceTo(g.player.pos) - c.pos.distanceTo(g.player.pos)); if (l[0]) { yield* fire(l[0].id, { settle: 0.05 }); b.failed = null; } else yield* b.look(look, 0.05, 0.2); yield; }
    b.say(`held: ${ids.map((i) => i + (g.get(i)!.dead ? ' down' : ' up')).join(', ')}`); b.failed = null;
  }
  /** The nearest roamer in plain view. */
  const threat = () => g.npcs.filter((n) => ['dace', 'kell', 'varney'].includes(n.id) && !n.dead && n.pos.distanceTo(g.player.pos) < (n.mode === 'alert' ? 25 : 9.5) && seen(n)).sort((a, c) => a.pos.distanceTo(g.player.pos) - c.pos.distanceTo(g.player.pos))[0];
  /** Walk somewhere and drop any roamer who comes into view on the way. */
  function* prowl(p: V3, mode: 'walk' | 'crouch' = 'walk'): Go { const t0 = g.time; while (g.time - t0 < 90 && Math.hypot(g.player.pos.x - p[0], g.player.pos.z - p[2]) > 0.75) { yield* b.go(p, { mode, until: () => !!threat() }); const n = threat(); if (b.failed && !n) return; b.failed = null; if (n) { yield* fire(n.id, { settle: 0.05 }); b.failed = null; } yield; } }
  /** Wait for `f`, watching `look` and shooting any roamer who turns up. */
  function* watch(f: () => boolean, look: V3, max: number): Go { const t0 = g.time; while (!f() && g.time - t0 < max) { const n = threat(); if (n) { yield* fire(n.id, { settle: 0.05 }); b.failed = null; } else yield* b.look(look, 0.05, 0.2); yield; } b.failed = null; }
  /** Into the listening closet from the corridor, and shut it behind you. */
  function* jib(open: boolean): Go { const k = g.get('kell')!; if (open && !k.dead && g.player.pos.z > 11) { yield* b.wait(() => k.dead || Math.abs(k.pos.y - F) > 2 || k.pos.distanceTo(g.player.pos) > 9.5, 60); b.failed = null; } const d = g.door('jib'); if ((d.target > 0.5) !== open) yield* b.use(new THREE.Vector3(d.d.w / 2, 1.1, 0).applyMatrix4(d.group.matrixWorld).toArray() as V3, () => (g.door('jib').target > 0.5) === open); yield* b.wait(0.5); }
  /** Leave doors as you found them. */
  function* shut(id: string): Go { const d = g.door(id); if (d.target < 0.5) return; yield* b.use(new THREE.Vector3(d.d.w / 2, 1.1, 0).applyMatrix4(d.group.matrixWorld).toArray() as V3, () => d.target < 0.5, 0, 4); b.failed = null; }
  /** Expert, from the landing: Kell on his round, the ballroom before Dace comes up to see why the study is silent, then Dace. */
  function* rest(): Go { yield* watch(() => g.get('kell')!.dead, [18, F + 1.4, 11], 45); yield* gallery(); yield* topUp(); yield* b.to([12.6, F, 13.3], { mode: 'walk' }); b.failed = null; yield* hold(['dace', 'tull'], [16.2, F + 0.9, 12.6], 70, 14); }
  function* hunt(): Go { for (const id of ['kell', 'dace', 'tull', 'varney']) { const n = g.get(id)!; let k = 0; while (!n.dead && k++ < 14) { yield* b.go(n.pos.toArray() as V3, { mode: 'walk', until: () => n.dead || (n.pos.distanceTo(g.player.pos) < 8 && g.level.physics.clear('bullet', g.player.head(new THREE.Vector3()), n.model.headPos(new THREE.Vector3()))), timeout: 40 }); b.failed = null; if (!n.dead) { yield* fire(id, { settle: 0.06, max: 5 }); b.failed = null; } } } }
  // ---- the patient way: search the service rooms, ring the men away from each other
  const P = s.s.prep, kell = g.get('kell')!, dace = g.get('dace')!, seenAt = (id: string) => g.interacts.find((i) => i.id === id)!.pos.toArray() as V3;
  /** Kell is away in the far corridor, or in the bedroom: `east` = the landing is free, `west` = the corridor is free. */
  const landing = () => kell.dead || (kell.stop === 3 && kell.pos.x > 19.2 && kell.pos.x < 21.6), hall = () => dace.dead || (dace.pos.x > 19.2 && !(dace.stop === 3 && dace.pos.x < 21)) || dace.pos.x < 11.8 || dace.pos.z < 8.8, corridor = () => kell.dead || (kell.stop === 5 && kell.pos.x < 14 && kell.pos.z < 9.2) || (kell.stop === 0 && kell.pos.z > 13), below = () => dace.dead || (dace.stop === 0 && dace.pos.z > 12 && dace.pos.x > 12) || (dace.stop === 1 && dace.pos.x < 20);
  function* read(id: string, from: V3): Go { yield* b.go(from, C); yield* b.use(seenAt(id), () => (id === 'list' ? P.list_read : P.card_read)); b.failed = null; }
  function* card(i: number, from: V3, mode: 'crouch' | 'walk' = 'crouch'): Go { if (P.card_read) return; yield* b.go(from, { mode }); const c = CARDS[i].p; g.input.crouchOn = false; yield* b.look([c[0], c[1] - 0.45, c[2]]); yield* b.wait(0.4); if (P.card !== i) { b.say(`no card in the ${CARDS[i].room}`); return; } yield* b.use(seenAt('numbers'), () => P.card_read); b.failed = null; b.say(`card ${P.card_read ? 'found' : 'OUT OF REACH'} in the ${CARDS[i].room}`); }
  /** Number for a line, once the card is read. */
  function* ring(phone: keyof typeof PHONES, to: Line): Go { const k = P.lines.indexOf(to) + 1; yield* b.wait(() => !P.call, 30); for (let i = 0; i < k; i++) { yield* b.use(seenAt('phone_' + phone)); yield* b.wait(0.15); } b.failed = null; b.say(`dialled ${k} for ${to}`); }
  /** Into the linen room, and the door shut from inside: open, it blocks the way to the presses. */
  function* linen(mode: 'crouch' | 'walk' = 'crouch'): Go { yield* b.go([17.6, F, 10.0], { mode }); yield* b.go([17.65, F, 7.85], { mode }); yield* shut('linen'); }
  /** The dumb waiter: from the counter into the car, up or down, and out. */
  function* lift(from: number, to: number): Go { const y = [B, 0, F]; if (!s.inCar()) yield* b.go([16.7, y[from], 2.0], C); if (s.s.lift !== from) yield* b.use([17.42, y[from] + 1.35, 1.24], () => s.s.lift === from); yield* b.wait(() => s.at(from), 15); if (!s.inCar()) yield* b.climb([16.7, y[from] + 0.8, 0.5], { near: 0.15 }); b.failed = null; for (let i = 0; i < 3 && s.s.lift !== to; i++) { const up = to > s.s.lift, k = s.s.lift; yield* b.use([17.08, y[from] + 0.8 + (up ? 0.95 : 0.2), 0.8], () => s.s.lift !== k, 0, 3); yield* b.wait(() => s.at(s.s.lift), 15); from = s.s.lift; } b.failed = null; b.say(`dumb waiter at ${s.s.lift}, inside ${s.inCar()}`); }
  function* outOfCar(floor: number): Go { yield* b.to([16.7, [B, 0, F][floor], 2.1], C); }
  /** Crewe has nobody left: up to the gallery door before he misses the other one. */
  function* crewe(): Go { const t0 = g.time, c = g.get('crewe')!; yield* prowl([12.7, F, 13.4]); if (g.door('gallery').target < 0.5) yield* b.use([11.8, F + 1.1, 13.4], () => g.door('gallery').target > 0.5); yield* b.to([10.9, F, 13.0], { mode: 'walk', look: c.head().toArray() as V3 }); for (let k = 0; k < 14 && !c.dead; k++) { yield* fire('crewe', { settle: 0.08 }, 0.6); if (!c.dead) { yield* b.go([10.4, F, 12.4 + k * 0.6], { mode: 'walk', timeout: 0.8, look: c.head().toArray() as V3, until: () => line(c) }); b.failed = null; } } b.say(`Crewe alone, ${(g.time - t0).toFixed(0)} s after Tull`); yield* b.wait(1.5); yield* topUp(); }
  /** From the gallery: Dace first, while he stands at the telephone with his face to the wall. Kell only when he comes close, or when Dace is down. */
  function* atPhone(): Go {
    const t0 = g.time, close = () => kell.pos.distanceTo(g.player.pos) < 7.5 || kell.mode !== 'routine'; while (g.time - t0 < 80 && !(dace.dead && kell.dead)) { const coming = !dace.dead && s.prep.busy('dace') && dace.state.pose !== 'phone' && dace.mode !== 'alert', n = !kell.dead && seen(kell) && kell.pos.distanceTo(g.player.pos) < 14 && (dace.dead || close()) ? kell : !dace.dead && !coming && seen(dace) && dace.pos.distanceTo(g.player.pos) < 14 ? dace : null; if (n) { yield* fire(n.id, { settle: 0.05 }); b.failed = null; if (dace.dead && dace.pos.y < 1.5 && !kell.dead) break; } else yield* b.look(coming || dace.dead ? [18, F + 1.4, 11] : [12.95, 1.6, 18.5], 0.05, 0.2); yield; } b.failed = null; b.say(`gallery: dace ${dace.dead ? 'down' : 'up'}, kell ${kell.dead ? 'down' : 'up'}`);
  }
  function* house(): Go {
    const tl = g.get('tull')!, vy = g.get('varney')!, asleep = () => vy.state.pose === 'sleep_chair';
    yield* toFlue(); yield* b.to([22.9, DUCT, 3.6], C); for (const x of [23.9, 24.9, 25.9, 26.9, 27.9]) { yield* b.to([x, 0, 3.6], { ...C, near: 0.12 }); yield* b.wait(0.5); } yield* b.to([25.4, 0, 3.6], C); yield* b.wait(() => s.s.roll > 32 && asleep(), 150); yield* b.use([25.4, -1.6, 4.6], () => g.level.grates.find((q) => q.d.id === 'ash')!.open); yield* b.to([25.4, 0, 5.3], C); yield* b.wait(0.4);
    // kitchen: the list by the hatch, the tray
    yield* b.go([22.5, B, 9.5], C); yield* shut('boiler'); yield* b.go([18.6, B, 9.0], C); yield* read('list', [16.3, B, 2.2]); b.say(`list: tray for ${P.turn}, Varney in ${P.bed}`); yield* card(3, [16.6, B, 3.9]);
    const supper = P.turn === 'ball';
    // the hatch: pantry first, while Dace is at the other end of his round, then the linen room, then across the landing
    if (!P.card_read) {
      yield* b.go([16.7, B, 2.0], C); yield* b.use([17.42, B + 1.35, 1.24], () => s.s.lift === 0); b.failed = null;
      if (!(asleep() && s.s.roll > 20 && below() && s.at(0))) { yield* b.go([11.4, B, 2.4], C); yield* b.look([12.9, B + 1.2, 3.6]); yield* b.wait(() => asleep() && s.s.roll > 24 && s.at(0) && (dace.stop === 4 || dace.stop === 0), 160); b.failed = null; }
      yield* b.go([16.7, B, 2.0], C); yield* b.climb([16.7, B + 0.8, 0.5], { near: 0.15 }); b.failed = null; yield* b.wait(below, 70); b.failed = null; yield* lift(0, 1); yield* outOfCar(1); yield* card(0, [15.3, 0, 4.5]); yield* lift(1, 2); yield* outOfCar(2); if (!P.card_read) yield* card(1, [16.3, F, 5.7]);
      if (!P.card_read) { yield* b.go([17.65, F, 7.85], C); yield* b.wait(() => kell.dead || (hall() && ((kell.stop === 0 && kell.pos.z > 17.8) || (kell.stop === 1 && kell.pos.z < 20))), 200); b.failed = null; yield* b.go([17.4, F, 9.8], { mode: 'walk' }); yield* shut('linen'); yield* card(2, [10.6, F, 5.1], 'walk'); yield* b.go([12.3, F, 7.0], C); yield* b.wait(landing, 40); yield* b.wait(hall, 2); b.failed = null; yield* linen('walk'); }
      yield* b.go([17.65, F, 7.85], C);
    } else {
      if (!(asleep() && s.s.roll > 26)) { yield* b.go([11.4, B, 2.4], C); yield* b.look([12.9, B + 1.2, 3.6]); yield* b.wait(() => asleep() && s.s.roll > 26, 100); b.failed = null; }
      yield* b.go([27.4, B, 9.8], C); yield* b.go([27.3, F, 9.9], C);
    }
    if (Math.abs(g.player.pos.x - 24.6) > 2) { yield* b.wait(corridor, 110); b.failed = null; }
    { const up = g.player.pos.x < 20; yield* b.go(up ? [18.6, F, 9.9] : [25.4, F, 9.9], C); yield* shut(up ? 'linen' : 'corr_stair'); }
    yield* b.go([24.6, F, 10.0], C); yield* jib(true); yield* b.to([24.6, F - 0.1, 12.0], C); yield* jib(false); b.say(`prepared at ${g.time.toFixed(0)} s, card ${P.card_read}`);
    // the telephone rings on the card table: Stroud gets up and turns away
    const st = g.get('stroud')!, pk = g.get('pike')!; yield* b.wait(() => s.s.roll > s.k.roll - 16 && !s.calling && st.stop === 0 && pk.stop === 0 && pk.state.pose === 'sit_desk' && !s.telexCall, 150); b.failed = null; yield* b.to([24.5, F - 0.1, 12.45], C); yield* ring('closet', 'telex'); yield* b.to([23.6, F - 0.1, 12.45], C); yield* b.to([22.9, DUCT, 12.45], C); yield* b.wait(() => st.state.pose === 'phone', 20); yield* b.wait(1.2);
    { const slide = function* (n: Npc, step: number): Go { for (let k = 0; k < 9 && !n.dead; k++) { yield* fire(n.id, { settle: 0.06 }, 0.12); if (!n.dead) yield* b.to([22.9, DUCT, Math.max(12.5, Math.min(14.3, g.player.pos.z + step))], { ...C, near: 0.04, look: n.head().toArray() as V3, timeout: 0.5, until: () => line(n) }); b.failed = null; } }; yield* b.to([22.9, DUCT, 13.2], { ...C, near: 0.05, look: pk.head().toArray() as V3 }); b.failed = null; const t0 = g.time; yield* slide(pk, 0.12); const t1 = g.time; yield* slide(st, -0.14); b.say(`telephone pair pike+stroud: ${(t1 - t0).toFixed(2)} s + ${(g.time - t1).toFixed(2)} s`); yield* b.wait(1.5); }
    // the study: Lomax to the desk
    yield* b.to([22.9, DUCT, 12.3], { ...C, near: 0.12 }); yield* b.climb([23.7, F - 0.1, 12.45]); yield* b.to([24.5, F - 0.1, 12.45], C); yield* ring('closet', 'study'); g.input.crouchOn = false; yield* b.to([24.0, F - 0.1, 12.55], { mode: 'walk', near: 0.1 }); const l = g.get('lomax')!; yield* b.look(g.get('mercer')!.head()); yield* b.wait(() => l.dead || (l.state.pose === 'phone' && l.state.speed < 0.1), 40); yield* b.wait(0.6); yield* pair('mercer', 'lomax'); yield* b.wait(2);
    // before Mercer's next call goes unanswered: the front hall telephone. Dace takes it with his face to the wall, right under the gallery
    yield* b.to([24.5, F - 0.1, 12.3], { mode: 'walk' }); yield* ring('closet', 'hall'); g.input.crouchOn = false; yield* b.to([24.6, F - 0.1, 12.0], { mode: 'walk' }); if (!kell.dead) { yield* b.wait(() => !(kell.pos.x > 19 && kell.pos.y > 3), 25); b.failed = null; } yield* jib(true); yield* b.to([24.6, F, 10.1], { mode: 'walk' }); yield* jib(false); yield* prowl([20.4, F, 10.2]); yield* b.go([17.7, F, 13.2], { ...C, until: () => !kell.dead && seen(kell) && kell.pos.distanceTo(g.player.pos) < 5.5 }); b.failed = null; yield* atPhone();
    // Tull heard him fall and comes to the ballroom door
    if (dace.dead && dace.pos.y < 1.5) { yield* hold(['tull', 'kell'], [12.6, 1.6, 16.4], 8, 14, () => tl.dead); if (!tl.dead) { yield* topUp(); yield* hold(['tull', 'kell'], [12.6, 1.6, 16.4], 32, 14, () => tl.dead); } } if (tl.dead) { yield* crewe(); yield* hunt(); yield* out(); return; } yield* topUp();
    if (!supper) { if (g.skill.expert) yield* rest(); else yield* gallery(); yield* topUp(); yield* hunt(); yield* out(); return; }
    // the ballroom: one of them comes for his supper
    yield* prowl([18.0, B, 8.0]); yield* b.go([15.5, B, 6.3], { mode: 'walk' }); g.input.crouchOn = false; yield* b.use(seenAt('tray'), () => P.tray === 1); b.failed = null; yield* b.go([16.7, B, 2.0], { mode: 'walk' }); if (s.s.lift !== 0) yield* b.use([17.42, B + 1.35, 1.24], () => s.s.lift === 0); yield* b.wait(() => s.at(0), 15); yield* b.use([16.7, B + 1.2, 1.0], () => P.tray === 2); b.failed = null; b.say(`tray state ${P.tray}`);
    yield* prowl([15.2, 0, 7.2]); const t = tl; yield* b.go([17.0, 0, 2.1], C); yield* b.use([17.42, 1.35, 1.24], () => s.s.lift === 1); b.failed = null; yield* b.wait(() => P.tray >= 3, 12); b.say(`tray state ${P.tray}`); b.failed = null; yield* b.go([17.3, 0, 7.6], { mode: 'walk' }); yield* b.go([12.9, 0, 9.8], { mode: 'walk' }); b.failed = null; yield* hold(['tull'], [12.6, 1.6, 16.4], 60, 14); b.say(`Tull ${t.dead ? 'down' : 'up'} in the hall`); yield* prowl([13.1, 0, 12.4]); yield* prowl([13.2, 0, 17.6]); yield* crewe(); yield* hunt(); yield* out();
  }
  function* out(): Go { yield* b.go('nav_front', { mode: 'run' }); yield* b.wait(1); yield* b.use([15.5, 1.1, 21.55], () => !!s.s.out, 1.9); yield* b.to([14.2, 0, 19.6]); yield* b.look([15.5, 1.6, 24]); yield* b.wait(12); }

  if (plan === 'reckless') { yield* toFlue(); yield* b.to([22.9, DUCT, 3.6], C); yield* b.to([22.9, DUCT, 10], C); yield* b.to([19.6, DUCT, 10], C); yield* b.use([19, DUCT + 0.5, 10], () => g.level.grates.find((q) => q.d.id === 'hall_vent')!.open); yield* b.to([17.6, 0, 9.9], C); yield* b.go([22.0, 0, 12.2], { mode: 'run' }); yield* b.go([23.4, 0, 13.9], { mode: 'run', timeout: 8 }); b.failed = null; yield* b.shoot('pike', { part: 'chest' }); b.failed = null; yield* b.shoot('stroud', { part: 'chest' }); b.failed = null; yield* b.go('nav_front', { mode: 'run' }); yield* b.go([10.5, 0, 16.6], { mode: 'run' }); b.failed = null; yield* b.shoot('tull', { part: 'chest' }); b.failed = null; yield* b.shoot('crewe', { part: 'chest' }); b.failed = null; yield* b.wait(20); return; }
  if (plan === 'house') { yield* house(); return; }
  if (plan === 'dark') {
    yield* toFlue(); yield* b.to([22.9, DUCT, 3.6], C); for (const x of [23.9, 24.9, 25.9, 26.9, 27.9]) { yield* b.to([x, 0, 3.6], { ...C, near: 0.12 }); yield* b.wait(0.5); } yield* b.to([25.4, 0, 3.6], C); { const v0 = g.get('varney')!; yield* b.wait(() => s.s.roll > (g.skill.expert ? 45 : 40) && v0.state.pose === 'sleep_chair', 150); } b.say(`ash door y ${g.player.pos.y.toFixed(2)}`); yield* b.use([25.4, -1.6, 4.6], () => g.level.grates.find((q) => q.d.id === 'ash')!.open); yield* b.to([25.4, 0, 5.3], C); yield* b.wait(0.4); const vy = g.get('varney')!, asleep = () => vy.state.pose === 'sleep_chair';
    yield* b.wait(asleep, 90); yield* b.go([21.5, B, 5.7], C); for (let i = 0; i < 2; i++) { yield* b.use([21.1, B + 1.35, 4.78]); yield* b.wait(0.4); } b.say('timer set to ' + s.s.set * 30);
    yield* b.go([22.5, B, 9.5], C); yield* shut('boiler'); yield* b.go([25.6, F, 9.95], C); yield* shut('corr_stair'); yield* b.go([24.6, F, 10.0], C); yield* jib(true); yield* b.to([24.6, F - 0.1, 12.0], C); yield* jib(false); g.input.crouchOn = false; yield* b.to([24.0, F - 0.1, 12.55], { mode: 'walk', near: 0.1 });
    if (g.skill.expert) { // twenty seconds of dark: the telex room from the duct, then up into the closet and the study
      const p = g.get('pike')!, q = g.get('stroud')!; yield* b.to([23.6, F - 0.1, 12.45], C); yield* b.to([22.9, DUCT, 12.45], C); yield* b.to([22.9, DUCT, 12.7], { ...C, near: 0.08 }); b.say(`in the duct, ${s.s.timer.toFixed(0)} s left`); yield* b.wait(() => s.s.dark > 0 && s.s.dark < s.k.dark - 0.5 && p.state.speed < 0.1 && q.state.speed < 0.1, 95); yield* both();
      yield* b.to([22.9, DUCT, 12.3], { ...C, near: 0.12 }); yield* b.climb([23.7, F - 0.1, 12.45]); g.input.crouchOn = false; yield* b.to([24.0, F - 0.1, 12.55], { mode: 'walk', near: 0.1 }); const l = g.get('lomax')!; yield* b.look(g.get('mercer')!.head()); b.say(`behind the mirror, ${s.s.dark.toFixed(0)} s of dark left`); yield* b.wait(() => l.state.speed < 0.1 && line(l), 20); yield* pair('mercer', 'lomax'); yield* b.wait(1.5);
      yield* b.to([24.6, F - 0.1, 12.0], { mode: 'walk' }); yield* jib(true); yield* b.to([24.6, F, 10.1], { mode: 'walk' }); yield* jib(false); yield* b.to([24.0, F, 9.6], { mode: 'walk' }); yield* b.to([21.8, F, 9.6], C); yield* b.to([20.4, F, 10.3], C); yield* rest(); yield* topUp(); yield* hunt(); yield* out(); return;
    }
    const l = g.get('lomax')!, m = g.get('mercer')!; yield* b.look(m.head()); b.say(`behind the mirror, ${s.s.timer.toFixed(0)} s left`); yield* b.wait(() => s.s.dark > 0 && s.s.dark < s.k.dark - 0.8, 95); yield* b.wait(() => l.state.speed < 0.1 && l.pos.x < 27 && l.pos.x > 21 && l.pos.z > 17, 24); yield* pair('mercer', 'lomax'); b.say(`study dark, ${s.s.dark.toFixed(0)} s of it left`);
    // the telex room is right below and has heard something: down into the duct, back from the grille, until they sit again
    yield* b.wait(1); yield* b.to([23.6, F - 0.1, 12.45], C); yield* b.to([22.9, DUCT, 12.45], C); yield* b.to([22.9, DUCT, 10.4], C); yield* b.wait(9); yield* b.to([22.9, DUCT, 12.7], { ...C, near: 0.08 }); yield* overTable();
    yield* b.to([22.9, DUCT, 12.3], { ...C, near: 0.12 }); yield* b.climb([23.7, F - 0.1, 12.45]); g.input.crouchOn = false; yield* b.to([24.6, F - 0.1, 12.0], { mode: 'walk' }); yield* jib(true); yield* b.to([24.6, F, 10.1], { mode: 'walk' }); yield* jib(false); yield* b.to([24.0, F, 9.6], { mode: 'walk' }); yield* b.to([21.8, F, 9.6], C); yield* b.to([20.4, F, 10.3], C); yield* hold(['dace', 'kell', 'varney'], [18, F + 1.4, 11], 110);
    yield* prowl([12.7, F, 13.4]); yield* watch(() => g.get('crewe')!.stop === 0 && g.get('crewe')!.state.speed < 0.1 && g.get('crewe')!.mode === 'routine', [14, F + 1.4, 11], 80); if (g.door('gallery').target < 0.5) yield* b.use([11.8, F + 1.1, 13.4], () => g.door('gallery').target > 0.5); yield* b.to([10.9, F, 13.0], { mode: 'walk' }); yield* b.wait(() => g.get('crewe')!.mode === 'routine' && seen(g.get('tull')!), 25); b.failed = null; yield* pair('crewe', 'tull'); yield* b.wait(1.5); yield* hunt(); yield* out(); return;
  }
  // careful
  yield* toFlue(); yield* telexDuct(); if (alive('pike', 'stroud')) b.say('telex went wrong'); yield* closet(); yield* b.to([24.6, F - 0.1, 12.0], { mode: 'walk' }); yield* jib(true); yield* b.to([24.6, F, 10.1], { mode: 'walk' }); yield* jib(false); yield* b.to([24.0, F, 9.6], { mode: 'walk' }); yield* b.to([21.8, F, 9.6], C); yield* b.to([20.4, F, 10.3], C); if (g.skill.expert) { yield* rest(); } else { yield* hold(['dace', 'kell'], [18, F + 1.4, 11], 75); yield* gallery(); if (s.s.prep.bed === 'dining') yield* hold(['varney'], [3.0, 1.4, 9.5], 16, 16); } yield* topUp(); yield* hunt(); yield* out(); void LOFT;
}
