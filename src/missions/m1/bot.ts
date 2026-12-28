/** Four plans, picked with ?plan=: careful (ducts, nobody hurt), kill (tunes and radios), silence (the control room first), reckless (must fail), doorway (a newcomer who shoots whoever comes into the staff room: what does he hear of the tunes?), counter (down for the duty sheet, then back up from the kitchen counter, as the guide on Normal says). */
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import { live } from './rules';
import { ROOF, GY, DUCT } from './shell';
import { PLANT } from './plant';

type G = Generator<unknown, void, unknown>;
export function* bot(g: Game, b: Bot): G {
  const route = typeof location === 'undefined' ? 'careful' : new URLSearchParams(location.search).get('plan') ?? 'careful'; b.say('route ' + route);
  const way = { careful, kill, silence, reckless, watch, fan, doorway, counter, patience }[route]; if (!way) throw new Error(`m1 has no route "${route}"`); yield* answering(g, b, way(g, b));
}
/** Whatever the plan, answer when the dead man's tune plays. */
function* answering(g: Game, b: Bot, plan: G): G {
  let last = -1; for (;;) { const m = live.m!, r = m.r; if (m.v.radio && r.man === m.v.radio && !r.answered && g.time > r.at + 0.9 && g.time < r.open && r.at !== last && !g.get(r.man)!.alive) { last = r.at; if (g.drag) { g.input.press('use'); yield; yield; } b.say(`answering for ${r.man}`); g.input.held.delete('use'); yield; g.input.press('use'); for (let i = 0; i < 6; i++) yield; b.say(r.answered ? 'answered' : 'ANSWER MISSED'); continue; } if (plan.next().done) return; yield; }
}
const m = () => live.m!, grate = (g: Game, id: string) => g.level.grates.find((q) => q.d.id === id)!;
/** Roof to the grille over the staff room. */
function* enter(g: Game, b: Bot): G {
  yield* b.to([33.6, ROOF, 9.4]); yield* b.to([36, ROOF, 8.2]); yield* b.use([36, 5.0, 7], () => grate(g, 'roof').open); yield* b.to([36, 4.5, 6.2], { mode: 'crouch' }); yield* b.to([36, 4.5, 4.5], { mode: 'crouch' }); yield* b.to([36, 4.5, 3.4], { mode: 'crouch', until: () => !!g.player.hang }); yield* b.rungs(DUCT); b.say(`at the foot of the shaft, y ${g.player.pos.y.toFixed(2)}`); yield* b.to([25.7, 3, 3.6], { mode: 'crouch' }); yield* b.look([24.94, 2.7, 3.6]); b.say('over the staff room');
}
const at = (g: Game, id: string, p: string, near = 0.6) => { const n = g.get(id)!, q = g.where(p); return Math.hypot(n.pos.x - q.x, n.pos.z - q.z) < near; };
const farFrom = (g: Game, d: number, ...ids: string[]) => ids.every((id) => { const n = g.get(id)!; return !n.alive || n.pos.distanceTo(g.player.pos) > d; });
function* sheet(g: Game, b: Bot): G { yield* b.go([29.9, 0, 5.9]); yield* b.use([30, 1.47, 6.64], () => m().v.sheet); }
function* photos(g: Game, b: Bot, hides = false): G {
  yield* b.to([2.4, 0, 5.0]); yield* b.use([3.72, 0.88, 4.42], () => m().v.combo); yield* b.to([1.2, 0, 7]); yield* b.to([1.05, 0, 8.45]); for (let k = 0; k < 3; k++) yield* b.use([1, 0.5, 9.08], () => m().v.dials > k, 2.4, 30); yield* b.wait(1.4); b.say('safe open');
  yield* b.use([1, 0.5, 9.2], () => m().v.ledger === 'hand'); if (hides) yield* sitOut(g, b); yield* b.to([1.2, 0, 7]); yield* b.to([2.45, 0, 4.4]); yield* b.use([3.3, 0.78, 4.42], () => m().v.ledger === 'desk'); yield* b.use([3.35, 1.05, 3.75], () => g.level.lamps.find((l) => l.d.id === 'desk')!.on);
  for (let k = 0; k < 3; k++) yield* b.use([3.3, 0.78, 4.42], () => m().v.pages > k, 1.2, 30); yield* b.use([3.35, 1.05, 3.75], () => !g.level.lamps.find((l) => l.d.id === 'desk')!.on); yield* b.use([3.3, 0.78, 4.42], () => !g.level.dyn.ledgerC.visible); yield* b.to([1.2, 0, 7]); yield* b.to([1.05, 0, 8.4]); yield* b.use([1, 0.5, 9.08], () => m().v.ledger === 'back'); b.say('ledger back, safe shut');
}
/** With the ledger in his hand and Kessler due: into the low duct beside the safe until he has looked in and gone. */
function* sitOut(g: Game, b: Bot): G {
  const k = g.get('kessler')!, s = () => k.stop % 11; yield* b.wait(1.5); b.say(`ledger in hand, Kessler at stop ${s()}. The game says: ${g.lastNote?.text}`); yield* b.to([2.2, 0, 8.9], { mode: 'crouch' }); yield* b.to([2.2, 0.2, 10.5], { mode: 'crouch' }); yield* b.to([3.4, 0.2, 10.5], { mode: 'crouch' });
  yield* b.wait(() => k.dead || k.mode === 'routine' && k.pos.x < 10.1 && k.pos.z < 9.9, 260); b.say(`Kessler looks in; noticed so far ${g.stats.noticed}`); yield* b.wait(() => k.dead || [8, 9, 10].includes(s()) && k.pos.x > 10.4, 60); yield* b.to([2.2, 0.2, 10.5], { mode: 'crouch' }); yield* b.to([2.2, 0, 8.8], { mode: 'crouch' }); yield* b.wait(0.6); b.say(`Kessler has gone. The game says: ${g.lastNote?.text}`);
}
/** Pull a door shut behind me. */
function* shut(g: Game, b: Bot, id: string): G { const d = g.level.doors.find((q) => q.d.id === id)!; if (d.target < 0.5) return; yield* b.wait(0.4); const h = g.player.pos.clone().set(d.d.w - 0.1, 1.05, 0).applyMatrix4(d.group.matrixWorld); yield* b.to([h.x, h.y, h.z], { near: 0.95 }); yield* b.use(h, () => d.target < 0.5); }
/** Ruhl walks to the goods lift once a lap. */
function* clearGoods(g: Game, b: Bot): G { const n = g.get('ruhl')!; yield* b.wait(() => { const by = n.pos.x > 30 || n.d.route[n.stop % n.d.route.length].p === 'r_goods'; return n.dead || !by; }, 90); }
/** From the goods lobby: call the lift, wait in the dark corner, ride, and leave past the booth while the late car is checked. */
function* leave(g: Game, b: Bot): G {
  yield* b.go([37.3, 0, 28.9]); yield* b.use([37.6, 1.15, 29.7], () => m().lift.state !== 'away', 1.0); // Ruhl looks in once a lap: wait behind the crates by the button until the lift is there and he is not on his way
  yield* b.to([37.95, 0, 29.4], { mode: 'crouch' }); yield* b.to([39.05, 0, 29.15], { mode: 'crouch' }); const ru = g.get('ruhl')!, off = () => ru.dead || m().v.sent === 'ruhl' || ru.mode === 'routine' && !m().bell.on && (ru.stop % 4 < 2 || ru.stop % 4 === 3 && ru.pos.x < 32);
  const called = () => ru.alive && (m().bell.on || ru.mode === 'investigate' && ru.pos.z > 29.7); yield* b.wait(() => m().lift.state === 'open' && m().lift.gap > 0.9 && off() || called(), 90);
  if (called()) { // the bell brought him: while he looks into the cabin, out of the corner and behind the crates at the other end
    b.say('Ruhl is in the cabin: out of the corner'); yield* b.to([37.5, 0, 29.2], { mode: 'walk', near: 0.35 }); yield* b.to([37.1, 0, 28], { mode: 'walk', near: 0.4 }); yield* b.to([35.9, 0, 24.1], { mode: 'walk', near: 0.35 }); yield* b.to([34.4, 0, 23.5], { mode: 'walk', near: 0.2 }); yield* b.to([33.5, 0, 23.5], { mode: 'crouch', near: 0.2 }); yield* b.wait(() => m().lift.state === 'open' && off(), 90); yield* b.to([35.6, 0, 23.7], { mode: 'crouch' }); yield* b.to([36.9, 0, 24.4], { mode: 'walk' }); yield* b.to([36.6, 0, 28.6], { mode: 'walk' });
  } else yield* b.to([37.95, 0, 29.4], { mode: 'crouch' }); yield* b.to([36.2, 0, 29.2]); yield* b.to([36.2, 0, 31.2]); yield* b.use([37.34, 1.25, 31], () => m().lift.state !== 'open'); /* the doors open on a lit cabin: be behind the crates before that */ yield* b.to([36.2, 0, 31.9], { mode: 'crouch' }); yield* b.to([35.45, 0, 31.6], { mode: 'crouch' }); yield* b.wait(() => m().lift.state === 'below' && m().lift.gapG > 0.7, 40); b.say('garage');
  // the exhaust duct runs from the back wall to the ramp
  const ma = g.get('maurer')!, far = () => ma.dead || ma.pos.x < 24 && Math.sin(ma.yaw) > -0.2; 
  // if he notices me in the doorway: back inside, shut the doors, and wait until he has gone back to his round
  const curious = () => ma.alive && ma.mode !== 'routine', panel = [37.34, GY + 1.25, 31] as [number, number, number];
  for (let k = 0; k < 6; k++) {
    yield* b.wait(() => far() || curious(), 60); if (!curious()) { yield* b.to([36.2, GY, 31.6], { mode: 'crouch', until: curious }); yield* b.to([36.2, GY, 30], { mode: 'crouch', until: curious }); if (!curious()) break; }
    b.say('Maurer is curious: doors shut'); yield* b.to([36.3, GY, 31.2], { mode: 'walk' }); yield* b.use(panel, () => m().lift.gapG < 0.9); yield* b.wait(() => !curious() && ma.pos.distanceTo(g.player.pos) > 10, 90); yield* b.use(panel, () => m().lift.gapG > 0.05); yield* b.to([36.2, GY, 31.9], { mode: 'crouch' }); yield* b.to([35.45, GY, 31.6], { mode: 'crouch' }); yield* b.wait(1.5);
  } yield* b.to([36.6, GY, 28.6], { mode: 'walk' }); yield* b.go([36.4, GY, 14.2], { mode: 'walk' }); yield* b.go([34.4, GY, 13.3], { mode: 'crouch' });
  yield* b.wait(() => ma.dead || at(g, 'maurer', 'g_m2', 0.5), 90); yield* b.go([25, GY, 13.5], { mode: 'walk' }); yield* b.use([25, GY + 0.7, 12.4], () => grate(g, 'gExh').open); yield* b.to([25, GY + 0.2, 11.2], { mode: 'crouch' }); yield* b.to([-1.45, GY + 0.2, 11.0], { mode: 'crouch' }); yield* b.climb([-1.5, GY + 1.2, 12.4]); yield* b.to([-1.5, GY + 1.2, 15.2], { mode: 'crouch' }); yield* b.use([-1.5, GY + 1.7, 16], () => grate(g, 'gRamp').open); b.say('on the ramp'); yield* b.to([-1.9, GY + 1.2, 16.8], { mode: 'crouch' }); yield* b.to([-7, GY + 2.2, 17], { mode: 'crouch' });
}
/** Goes in with Kessler on his way, as a newcomer does, and lets him have his look before the photographs. */
function* patience(g: Game, b: Bot): G { yield* careful(g, b, true); }
function* careful(g: Game, b: Bot, hides = false): G {
  yield* enter(g, b); yield* b.wait(() => at(g, 'dorn', 'd_table') || g.get('dorn')!.dead || g.get('dorn')!.pos.z > 9.8, 90); yield* b.to([26.1, 3, 3.6], { mode: 'crouch' }); yield* b.to([26.1, 3, 13.6], { mode: 'crouch' });
  yield* suite(g, b, hides); yield* key(g, b); yield* leave(g, b);
}
/** Tries the air plant: down through its ceiling, stop the fan, back up before the man comes, look down at him, and on with the careful plan. */
function* fan(g: Game, b: Bot): G {
  yield* b.to([33.6, ROOF, 9.4]); yield* b.to([36, ROOF, 8.2]); yield* b.use([36, 5.0, 7], () => grate(g, 'roof').open); yield* b.to([36, 4.5, 4.5], { mode: 'crouch' }); yield* b.to([36, 4.5, 3.4], { mode: 'crouch', until: () => !!g.player.hang }); yield* b.rungs(DUCT); yield* b.to([35.45, DUCT, 3.6], { mode: 'crouch' });
  yield* b.use([PLANT.x, 2.7, 3.6], () => grate(g, 'gPlant').open); yield* b.to([PLANT.x, 1.3, 3.55], { mode: 'crouch' }); yield* b.wait(0.4); yield* b.to([34.7, 0, 4.7], { mode: 'crouch' }); yield* b.use(PLANT.box, () => !!m().v.still); b.say(`fan stopped ${m().v.still}`);
  yield* b.to([34.6, 0, 4.5]); yield* b.climb([PLANT.x, 1.7, 3.5], { near: 0.12 }); yield* b.wait(0.3); yield* b.look([33.9, 3.4, 3.6]); yield* b.climb([33.9, DUCT, 3.6]); b.say(`back in the duct at y ${g.player.pos.y.toFixed(2)}`); yield* b.to([31.5, DUCT, 3.6], { mode: 'crouch' }); yield* b.wait(() => !m().v.still, 90); b.say(`fan runs again ${!m().v.still}`); yield* b.wait(12); yield* b.to([26.1, DUCT, 3.6], { mode: 'crouch' }); yield* b.to([26.1, DUCT, 13.6], { mode: 'crouch' }); yield* suite(g, b); yield* key(g, b); yield* leave(g, b);
}
/** From the duct at x 26: down into the archive, low duct to the suite, photographs, and back up. */
function* suite(g: Game, b: Bot, hides = false): G {
  yield* b.to([3.9, 3, 13.6], { mode: 'crouch' }); b.say('over the archive');
  yield* b.wait(() => at(g, 'weiss', 'w_south', 3), 90); yield* b.use([3, 2.7, 13.6], () => grate(g, 'gArch').open); yield* b.to([3, 1.7, 13.6], { mode: 'crouch' }); yield* b.wait(0.4); yield* b.to([2.8, 1.3, 12.8], { mode: 'crouch' }); yield* b.to([3.6, 0, 12.2], { mode: 'crouch' });
  yield* low(g, b, hides);
}
/** From the archive floor through the low duct to the suite, photographs, and back up into the duct at x 3.9. */
function* low(g: Game, b: Bot, hides = false): G {
  yield* b.go([8.6, 0, 12.0], { mode: 'crouch' }); yield* b.use([8.6, 0.7, 11.2], () => grate(g, 'gLowA').open); yield* b.to([8.6, 0.2, 10.5], { mode: 'crouch' }); yield* b.to([2.9, 0.3, 10.5], { mode: 'crouch' }); yield* b.to([2.2, 0.3, 10.5], { mode: 'crouch', look: [2.2, 0.7, 9.8] }); const k = g.get('kessler')!; yield* b.wait(() => k.dead || (hides ? k.stop % 11 === 3 : [8, 9, 10, 2, 3, 4].includes(k.stop % 11) || !hides && k.stop % 11 === 0 && k.pos.z > 8) && k.pos.x > 10.4, 260); yield* b.use([2.2, 0.7, 9.8], () => grate(g, 'gLowS').open); yield* b.to([2.2, 0, 8.8], { mode: 'crouch' }); b.say('in the suite');
  yield* photos(g, b, hides);
  yield* b.to([2.2, 0, 8.9], { mode: 'crouch' }); yield* b.to([2.2, 0.2, 10.5], { mode: 'crouch' }); yield* b.to([4, 0.2, 10.5], { mode: 'crouch' }); yield* b.wait(() => at(g, 'weiss', 'w_south', 3), 90); yield* b.to([8.6, 0.2, 10.5], { mode: 'crouch' }); yield* b.to([8.6, 0, 11.8], { mode: 'crouch' });
  yield* b.go([3.9, 0, 12.2], { mode: 'crouch' }); yield* b.climb([2.8, 1.32, 12.75]); yield* b.climb([3, 1.72, 13.6], { near: 0.12 }); yield* b.look([3.6, 3.4, 13.6]); yield* b.climb([3.9, 2.9, 13.6]); b.say('back in the duct');
}
/** Up to the grille over the corridor, and across it when there is nobody under it, nobody walking towards it, and nobody getting up behind the control room door. */
function* overCorridor(g: Game, b: Bot): G {
  yield* b.to([26.1, 3, 18.2], { mode: 'crouch' }); const near = (n: Game['npcs'][number]) => { if (n.dead || n.pos.y < -1) return false; const dx = 26.1 - n.pos.x, dz = 20.8 - n.pos.z, d = Math.hypot(dx, dz), to = (-Math.sin(n.yaw) * dx - Math.cos(n.yaw) * dz) / (d || 1); return d < 3 || n.state.speed > 0.2 && d < (to > 0.2 ? 8 : 4.5); };
  yield* b.wait(() => !g.npcs.some(near), 90); yield* b.to([26.1, 3, 21], { mode: 'crouch' });
}
/** Through the ceiling of the control room while Hoff is at the coffee machine; Brandt watches his pictures. */
function* key(g: Game, b: Bot): G {
  yield* b.to([26.1, 3, 13.6], { mode: 'crouch' }); /* the corridor lights the duct through the grille: not over a man's head */ yield* overCorridor(g, b); yield* b.to([28.4, 3, 21], { mode: 'crouch' }); yield* b.to([28.4, 3, 25.2], { mode: 'crouch' }); yield* b.to([31.1, 3, 25.2], { mode: 'crouch' }); b.say('over the control room');
  /** on his way to the coffee, not back from it */ const goes = () => { const h = g.get('hoff')!; return h.dead || h.mode === 'routine' && h.d.route[h.stop % h.d.route.length]?.p === 'h_coffee'; }; yield* b.wait(() => goes() && g.get('hoff')!.pos.z < 20 && g.get('hoff')!.pos.distanceTo(g.where('h_coffee')) > 3 && (g.get('ruhl')!.dead || (g.get('ruhl')!.stop % 4 === 3 && g.get('ruhl')!.pos.x < 24.5 || g.get('ruhl')!.stop % 4 === 0)), 330); /* he walks through on the third leg of his lap and looks in: be out again long before */ yield* b.use([31.98, 2.7, 25.2], () => grate(g, 'gCtrl').open); yield* b.to([31.98, 1.6, 25.2], { mode: 'crouch' }); yield* b.wait(0.3); yield* b.to([31.6, 0, 26.6], { mode: 'crouch' }); yield* b.use([32.42, 1.53, 26.95], () => m().v.key); b.say('lift key'); yield* clearGoods(g, b);
  yield* b.go([33.6, 0, 28.2], { mode: 'walk' }); yield* shut(g, b, 'ctrlE');
}
/** Dorn in the washroom, his radio, his tune. */
function* dorn(g: Game, b: Bot): G {
  yield* enter(g, b); yield* b.to([26.1, 3, 3.6], { mode: 'crouch' }); yield* b.to([26.1, 3, 13.6], { mode: 'crouch' }); yield* b.to([14.9, 3, 13.6], { mode: 'crouch' }); yield* b.to([14.2, 3, 13.5], { mode: 'crouch' });
  // he washes his hands after every visit, and the tap drowns the grille and the drop
  yield* b.wait(() => ['d_table', 'd_coffee'].some((p) => at(g, 'dorn', p)), 120); yield* b.use([14.2, 2.5, 12.74], () => grate(g, 'gWc').open); yield* b.wait(() => at(g, 'dorn', 'd_basin', 0.4) && g.get('dorn')!.state.speed < 0.1, 120);
  yield* b.to([14.2, 1.56, 12.74], { mode: 'crouch' }); yield* b.to([14.6, 0, 13.4], { mode: 'crouch' }); yield* b.choke('dorn'); yield* b.wait(2);
  { const c = g.get('dorn')!.model.chestPos(g.player.pos.clone()), t0 = g.time; yield* b.to([c.x, 0, c.z], { near: 0.75, mode: 'crouch', until: () => g.time - t0 > 2.5 }); }
  yield* b.use(g.get('dorn')!.model.chestPos(g.player.pos.clone()), () => m().v.radio === 'dorn'); b.say('radio taken'); yield* b.drag('dorn', [16.3, 0, 18.0]);
}
/** From the washroom back into the duct, by the cupboard. */
function* up(g: Game, b: Bot): G { yield* b.go([14.3, 0, 13.3], { mode: 'walk' }); yield* b.wait(0.4); yield* b.climb([14.2, 1.56, 12.72], { near: 0.06 }); yield* b.look([14.2, 3.4, 13.5]); yield* b.climb([14.2, 2.9, 13.6]); if (g.player.pos.y < 2.5) b.failed = 'did not get up'; }
function* kill(g: Game, b: Bot): G {
  yield* dorn(g, b); yield* up(g, b); b.say('up again');
  yield* suite(g, b); yield* key(g, b); yield* leave(g, b);
}
/** Take hold of a body, by the shoulders or by the legs. */
function* take(g: Game, b: Bot, id: string): G {
  const n = g.get(id)!, has = () => (g as unknown as { drag: unknown }).drag === n;
  for (let k = 0; k < 8 && !has(); k++) { const p = k % 2 ? n.pos.clone().setY(n.pos.y + 0.45) : n.model.chestPos(n.pos.clone()); yield* b.look(p, 0.05); yield* b.wait(0.15); if (g.canReach === n) { g.input.press('use'); yield* b.wait(0.2); } if (k === 3) yield* b.go([n.pos.x, 0, n.pos.z - 1], { mode: 'walk', near: 0.3, timeout: 6 }); }
  if (!has()) b.failed = `cannot take ${id}`;
}
/** Into the lockers of the control room. */
function* stow(g: Game, b: Bot, id: string): G {
  yield* b.wait(1.8); yield* take(g, b, id); yield* b.go([25.75, 0, 27.9], { mode: 'walk' }); yield* b.look([25.0, 0.6, 28.8]); yield* b.wait(0.7); g.input.press('use'); yield* b.wait(0.4); if (!g.get(id)!.hidden) b.failed = 'the locker did not take ' + id; b.say(id + ' is in the locker');
}
/** Through the crawl hole into the store, out of the line of the opening. */
function* store(g: Game, b: Bot): G { yield* b.go([30.5, 0, 28.7], { mode: 'walk' }); yield* b.use([30.5, 0.55, 29.68], () => grate(g, 'gStore').open); yield* b.to([30.5, 0, 30.6], { mode: 'crouch' }); yield* b.to([28.1, 0, 30.8], { mode: 'crouch' }); }
/** Out of the store and behind the man at the desk. */
function* pounce(g: Game, b: Bot, id: string): G { yield* b.to([30.5, 0, 30.4], { mode: 'crouch' }); yield* b.to([30.5, 0, 28.7], { mode: 'crouch' }); yield* b.choke(id); }
/** No more calls: Brandt while Hoff fetches coffee, Hoff when he sits down again, then the man who comes to look, whose radio I keep to answer the next one. */
function* silence(g: Game, b: Bot): G {
  yield* enter(g, b); yield* b.wait(() => at(g, 'dorn', 'd_table') || g.get('dorn')!.dead || g.get('dorn')!.pos.z > 9.8, 90); yield* b.to([26.1, 3, 3.6], { mode: 'crouch' }); const n = (id: string) => g.get(id)!;
  yield* b.to([26.1, 3, 13.6], { mode: 'crouch' }); yield* b.to([26.1, 3, 21], { mode: 'crouch' }); yield* b.to([28.4, 3, 21], { mode: 'crouch' }); yield* b.to([28.4, 3, 25.2], { mode: 'crouch' }); yield* b.to([31.1, 3, 25.2], { mode: 'crouch' });
  // Ruhl walks through here on his way back from the goods lift, and the corridor looks in through the glass
  const north = () => n('ruhl').dead || n('ruhl').pos.z < 17, sits = (id: string, p: string) => at(g, id, p, 0.5) && n(id).state.speed < 0.1;
  yield* b.wait(() => n('hoff').pos.z < 14 && n('hoff').d.route[n('hoff').stop]?.p === 'h_coffee' && north(), 1300); b.say('Brandt is alone');
  // no blood on the desk, and one noise at a time: he forgets them
  yield* b.use([31.98, 2.7, 25.2], () => grate(g, 'gCtrl').open); yield* b.to([31.98, 1.6, 25.2], { mode: 'crouch' }); yield* b.wait(2.6); yield* b.to([31.3, 0, 25.2], { mode: 'crouch' }); yield* b.wait(2.2); yield* b.choke('brandt'); yield* stow(g, b, 'brandt'); /* and nobody looks in from the corridor any more */ yield* b.go([27.6, 0, 23.0], { mode: 'walk' }); yield* b.use([27.75, 1.3, 22.4], () => m().blind.down);
  // the house telephone brings the man at the desk to the wall set, back to the room; Ruhl and Adler must not be near the glass
  const hush = () => (n('ruhl').dead || m().v.sent === 'ruhl' || n('ruhl').stop % 4 < 2 || n('ruhl').stop % 4 === 3 && n('ruhl').pos.x < 25) && (n('adler').dead || m().v.sent === 'adler' || n('adler').stop % 5 !== 4);
  const ring = function* (id: string, desk: string): G { yield* b.wait(() => sits(id, desk) && hush(), 200); const c0 = m().phone.calls; yield* b.use([28.2, 1.3, 29.86], () => m().phone.calls > c0, 0.9); yield* b.to([30.5, 0, 30.4], { mode: 'crouch' }); yield* b.wait(() => at(g, id, 'c_phone', 0.4) && n(id).state.speed < 0.1, 20); yield* pounce(g, b, id); };
  yield* store(g, b); yield* ring('hoff', 'c_hoff'); yield* stow(g, b, 'hoff'); b.say('nobody at the desk');
  // somebody is on his way as soon as a round stays silent: back into the store, the key can wait
  yield* store(g, b); yield* b.wait(() => !!m().v.sent, 200); const s = m().v.sent!; b.say(`${s} comes to look`);
  yield* ring(s, 'c_brandt'); yield* b.wait(1.8); yield* b.use(n(s).model.chestPos(g.player.pos.clone()), () => m().v.radio === s); if (s === 'adler') yield* b.use(n(s).model.chestPos(g.player.pos.clone()), () => m().v.key, 0.7); /* he has a lift key on him */ yield* stow(g, b, s); b.say('nobody calls any more');
  // the corridor can see the grille by the desk lamp: put it out, and let Ruhl walk through first if he is on his way
  yield* store(g, b); yield* b.wait(() => { const q = m().v.sent!; if (n(q).alive) return sits(q, 'c_brandt'); return n('ruhl').dead || n('ruhl').stop % 4 < 2 || n('ruhl').stop % 4 === 3 && n('ruhl').pos.x < 24; }, 90); yield* b.to([30.5, 0, 30.4], { mode: 'crouch' }); yield* b.to([30.5, 0, 28.7], { mode: 'crouch' }); if (!m().v.key) { yield* b.go([31.6, 0, 26.6], { mode: 'crouch' }); yield* b.use([32.42, 1.53, 26.95], () => m().v.key); } yield* b.go([30.1, 0, 23.9], { mode: 'crouch' }); yield* b.use([30.83, 1.05, 23.05], () => !g.level.lamps.find((l) => l.d.id === 'ctl1')!.on);
  yield* b.go([31.2, 0, 25.2], { mode: 'walk' }); yield* b.climb([31.98, 1.62, 25.2]); yield* b.look([31.2, 3.4, 25.2]); yield* b.climb([31.0, 2.9, 25.2]); yield* b.to([28.4, 3, 25.2], { mode: 'crouch' }); yield* b.to([28.4, 3, 21], { mode: 'crouch' }); yield* b.to([26.1, 3, 21], { mode: 'crouch' }); yield* b.to([26.1, 3, 13.6], { mode: 'crouch' });
  yield* suite(g, b); yield* b.to([26.1, 3, 13.6], { mode: 'crouch' }); yield* b.to([26.1, 3, 21], { mode: 'crouch' }); yield* b.to([28.4, 3, 21], { mode: 'crouch' }); yield* b.to([28.4, 3, 25.2], { mode: 'crouch' }); yield* b.to([31.1, 3, 25.2], { mode: 'crouch' });
  yield* b.wait(() => n('ruhl').dead || m().v.sent === 'ruhl' || n('ruhl').pos.x < 24.5 && n('ruhl').stop % 4 !== 2, 330); yield* b.to([31.98, 1.6, 25.2], { mode: 'crouch' }); yield* b.wait(2.6); yield* b.to([31.3, 0, 26.0], { mode: 'crouch' }); yield* b.wait(1.5); yield* clearGoods(g, b); yield* b.go([33.6, 0, 28.2], { mode: 'walk' }); yield* shut(g, b, 'ctrlE'); yield* leave(g, b);
}
/** Down into the staff room, the sheet, and from its dark corner a bullet for whoever comes through the door. Says what control does meanwhile. */
function* doorway(g: Game, b: Bot): G {
  let was = ''; g.every(0.1, () => { const r = m().r, t = `${r.phase} ${r.man ?? ''}`; if (t !== was) { was = t; b.say(`control: ${t}`); } });
  yield* enter(g, b); yield* b.wait(() => g.time > 48 && g.get('dorn')!.pos.z > 11, 120); yield* b.use([24.94, 2.7, 3.6], () => grate(g, 'gStaff').open); yield* b.to([24.94, 1.4, 3.6], { mode: 'crouch' }); yield* b.to([26.2, 0, 3.6]); yield* sheet(g, b); yield* b.to([31.6, 0, 5.2], { mode: 'crouch' });
  const eye = g.player.pos.clone(), c = eye.clone(), end = g.time + 150; while (g.time < end) { yield* b.look([27.75, 1.3, 6.8]); const n = g.npcs.find((q) => q.alive && !q.frozen && q.pos.y > -1 && q.pos.distanceTo(g.player.pos) < 9 && g.level.physics.clear('sight', g.player.head(eye), q.model.chestPos(c))); if (n) yield* b.shoot(n.id, { part: 'chest' }); if (b.failed) { b.say(b.failed); b.failed = null; } yield* b.wait(0.1); }
  b.say(g.npcs.map((n) => `${n.id} ${n.mode}`).join(', '));
}
/** Down through the grille of the staff room while Dorn is in the washroom, and the duty sheet read. */
function* down(g: Game, b: Bot): G { const d = g.get('dorn')!; yield* enter(g, b); yield* b.wait(() => g.time > 48 && d.pos.z > 11 && g.get('hoff')!.pos.z > 22, 150); yield* b.use([24.94, 2.7, 3.6], () => grate(g, 'gStaff').open); yield* b.to([24.94, 1.4, 3.6], { mode: 'crouch' }); yield* b.to([26.2, 0, 3.6]); yield* sheet(g, b); b.say('sheet read'); }
function* counter(g: Game, b: Bot): G {
  yield* down(g, b); yield* b.go([25.4, 0, 3.6]); yield* b.climb([24.93, 0.92, 3.6], { near: 0.12 }); g.input.crouchOn = false; /* upright he gets his hands over the edge */ yield* b.look([25.9, 3.4, 3.6]); yield* b.wait(0.4); yield* b.climb([25.7, DUCT, 3.6]); b.say(`back in the duct at y ${g.player.pos.y.toFixed(2)}`); yield* b.to([26.1, 3, 3.6], { mode: 'crouch' }); yield* b.to([26.1, 3, 13.6], { mode: 'crouch' }); yield* suite(g, b); yield* key(g, b); yield* leave(g, b);
}
function* reckless(g: Game, b: Bot): G { yield* enter(g, b); yield* b.use([24.94, 2.7, 3.6], () => grate(g, 'gStaff').open); yield* b.to([24.94, 0.9, 3.6]); yield* b.to([26.2, 0, 3.6]); for (const id of ['dorn', 'kessler', 'ruhl', 'adler', 'weiss']) { yield* b.go(g.get(id)!.pos.clone(), { mode: 'run', near: 6, timeout: 25 }); yield* b.shoot(id, { part: 'chest' }); } yield* b.go([37.3, 0, 28.9], { mode: 'run' }); }
/** Nobody plays: prints where everyone is, to tune the loops. */
function* watch(g: Game, b: Bot): G { for (let i = 0; i < 48; i++) { b.say(g.npcs.map((n) => `${n.id.slice(0, 2)} ${n.pos.x.toFixed(0)},${n.pos.z.toFixed(0)}${n.mode === 'routine' ? '' : '!' + n.mode}`).join(' | ') + ` | round ${m().v.round} ${m().r.phase} ${m().r.man ?? ''}`); yield* b.wait(5); } }
