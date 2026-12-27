// npx tsx tools/test-longgun.ts   the captured guns as machines: rates, counts, reloads, stoppages, snapshots
import { LongGun, WORK, type GunLoad, type GunName } from '../src/weapon/longgun';
import { GUN } from '../src/weapon/guns';
import type { PistolContext, PistolInput } from '../src/weapon/pistol';
import { Rng } from '../src/core/rng';
const DT = 1 / 120, ctx: PistolContext = { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false };
const none: PistolInput = { firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, checkPressed: false, lockPressed: false };
let bad = 0; const ok = (c: boolean, s: string) => { if (!c) { bad++; console.log('  FAIL ' + s); } };
const make = (name: GunName, o: Partial<GunLoad> = {}) => new LongGun({ name, mag: GUN[name].rounds, spare: [GUN[name].rounds], chambered: true, ...o }, 0, new Rng(5));
const run = (g: LongGun, sec: number, i: Partial<PistolInput> = {}, log?: (e: LongGun['events'][number], t: number) => void) => { for (let k = 0; k < Math.round(sec / DT); k++) { g.step(DT, { ...none, ...i, firePressed: !!i.firePressed && !k, reloadPressed: !!i.reloadPressed && !k, rackPressed: !!i.rackPressed && !k, checkPressed: !!i.checkPressed && !k, lockPressed: !!i.lockPressed && !k }, ctx); for (const e of g.events.splice(0)) log?.(e, g.clock); } };
for (const n of (Object.keys(WORK) as GunName[]).filter((k) => k !== 'ferrant' /* tools/test-ferrant.ts */)) {
  const R = GUN[n].rounds, W = WORK[n], open = W.bolt === 'open'; let g = make(n); const total = g.roundsTotal; const shots: number[] = []; let climb = 0;
  run(g, 4, { firePressed: true, fireHeld: true }, (e, t) => { if (e.type === 'fire') shots.push(t); }); climb = g.aimOffset.pitch;
  if (n !== 'p1') { const rate = 60 * (shots.length - 1) / (shots[shots.length - 1] - shots[0]); ok(Math.abs(rate - GUN[n].rpm) < GUN[n].rpm * 0.05, `${n} rate ${rate.toFixed(0)}`); ok(shots.length === R + (open ? 0 : 1), `${n} ${shots.length} shots from ${R}${open ? '' : '+1'}`); console.log(n, 'rate', rate.toFixed(0), 'shots', shots.length, 'state', g.state, 'hammer', g.hammer); } else ok(shots.length === 1, 'p1 fires once');
  ok(g.state === (n === 'p1' ? 'ready' : W.stays ? 'empty' : 'dry'), `${n} dry state ${g.state}`);
  if (n !== 'p1') { run(g, 0.3); run(g, 0.2, { reloadPressed: true }); ok(g.state === 'reloadEmpty', `${n} empty reload: ${g.state}`); run(g, 4); ok(g.state === 'ready', `${n} ready after it: ${g.state}`); ok(g.roundsTotal === R, `${n} rounds ${g.roundsTotal}`); ok(!g.pouch.length, 'pouch empty'); }
  // semi
  g = make(n); if (W.modes.length > 1) { run(g, 0.5, { lockPressed: true }); ok(g.mode === 'semi', n + ' semi'); } let c = 0; run(g, 1, { firePressed: true, fireHeld: true }, (e) => { if (e.type === 'fire') c++; }); ok(c === 1, `${n} semi gave ${c}`);
  // magazine check, tactical change, cocking
  const left = g.magIn! + 0; run(g, 1.9, { reloadPressed: true, reloadHeld: true }); ok(g.state === 'magcheck' && g.hand === left, `${n} magazine in the hand ${g.state} ${g.hand}`); run(g, 1.6); ok(g.magIn === left && !g.action, n + ' back in'); run(g, 0.1, { reloadPressed: true }); run(g, 3.4); ok(g.magIn === R && g.pouch[0] === left, `${n} tactical ${g.magIn} ${g.pouch}`);
  const before = g.roundsTotal; run(g, 1.3, { rackPressed: true }); ok(g.roundsTotal === before - (open ? 0 : 1) && g.state === 'ready', `${n} cocking loses one: ${before} ${g.roundsTotal}`);
  // empty chamber: a click, then cocked
  g = make(n, { chambered: false }); c = 0; run(g, 0.4, { firePressed: true, fireHeld: true }, (e) => { if (e.type === 'fire') c++; }); ok(c === 0, n + ' does not fire uncocked'); run(g, 1.3, { rackPressed: true }); ok(g.state === 'ready', n + ' cocked: ' + g.state);
  for (const j of ['dud', 'stovepipe', 'ftf'] as const) { if (open && j === 'dud') continue; g = make(n); g.force(j); ok(g.state === j, `${n} ${j}: ${g.state}`); let k = 0; while (g.state !== 'ready' && k++ < 3) run(g, 2.6, { rackPressed: true }); ok(g.state === 'ready' && k === 1, `${n} ${j} cleared in ${k}, ${g.state}`); }
  // snapshot in the middle of a burst
  g = make(n); run(g, 0.4, { firePressed: true, fireHeld: true }); const s = structuredClone(g.save()), h = make('p1'); h.restore(s); run(g, 1); run(h, 1); ok(h.name === n && h.roundsTotal === g.roundsTotal && h.state === g.state, `${n} restored ${h.name} ${h.roundsTotal}/${g.roundsTotal} ${h.state}/${g.state}`);
  // same trouble as often as meant
  let shot = 0, jam = 0; const q = new LongGun({ name: n, mag: R, spare: [], chambered: true }, 4, new Rng(R + n.length)); for (let m = 0; m < 60; m++) { q.magIn = R; if (!q.charged) run(q, 1.2, { rackPressed: true }); if (q.jam) run(q, 1.2, { rackPressed: true }); run(q, n === 'p1' ? 0.3 : 3.4, { firePressed: true, fireHeld: true }, (e) => { if (e.type === 'fire') shot++; if (e.type === 'sound' && e.name === 'gun_jam') jam++; }); run(q, 0.1); }
  console.log(`${n}: total ${total}, climb after a magazine ${(climb * 57.3).toFixed(1)} deg, ${jam} stoppages in ${shot}`);
}
console.log(bad ? bad + ' wrong' : 'all good'); process.exit(bad ? 1 : 0);
