/** npx tsx tools/test-pistol.ts : the pistol's state machine must never lose a round or lock up. */
import assert from 'node:assert/strict';
import { Pistol, MIN_SHOT, type PistolInput, type PistolContext, type PistolOptions, type PistolEvent, type Jam } from '../src/weapon/pistol.ts';
import { Rng } from '../src/core/rng.ts';

const DT = 1 / 120;
const none: PistolInput = { firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, checkPressed: false };
const calm: PistolContext = { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false };
const opts = (o: Partial<PistolOptions> = {}): PistolOptions => ({ mags: [13, 13, 13], chambered: true, suppressor: 'good', jams: 1, ...o });

class Rig {
  p: Pistol; log: PistolEvent[] = []; fired = 0; ejectedLive = 0; start: number; t = 0;
  constructor(o: PistolOptions, seed = 1) { this.p = new Pistol(o, new Rng(seed)); this.start = this.p.roundsTotal; }
  step(i: Partial<PistolInput> = {}, c: Partial<PistolContext> = {}) {
    this.p.step(DT, { ...none, ...i }, { ...calm, ...c }); this.t += DT;
    for (const e of this.p.events.splice(0)) { this.log.push(e); if (e.type === 'fire') this.fired++; if (e.type === 'eject' && e.live) this.ejectedLive++; }
    assert.equal(this.p.roundsTotal + this.fired + this.ejectedLive, this.start, `rounds conserved at ${this.t.toFixed(3)} in ${this.p.state}`);
    for (const v of [this.p.slide, this.p.ads, this.p.lower, this.p.hammer]) assert.ok(v >= -1e-9 && v <= 1 + 1e-9, 'range');
    assert.ok(Number.isFinite(this.p.aimOffset.pitch + this.p.aimOffset.yaw + this.p.viewPunch.pitch + this.p.viewPunch.roll));
    assert.ok(Math.abs(this.p.aimOffset.pitch) < 0.35 && Math.abs(this.p.aimOffset.yaw) < 0.3, 'bore stays in front');
  }
  run(s: number, i: Partial<PistolInput> = {}, c: Partial<PistolContext> = {}) { for (let k = 0; k < Math.round(s / DT); k++) this.step(i, c); }
  tap(i: Partial<PistolInput>, after: number, c: Partial<PistolContext> = {}) { this.step(i, c); this.run(after, {}, c); }
}
const test = (name: string, f: () => void) => { f(); console.log('ok   ' + name); };

test('a magazine and the chambered round fire, then the slide locks', () => {
  const r = new Rig(opts({ jams: 0 }));
  for (let k = 0; k < 14; k++) { assert.equal(r.p.state, 'ready'); r.tap({ firePressed: true }, 0.3); }
  assert.equal(r.fired, 14); assert.equal(r.p.state, 'empty'); assert.ok(r.p.slide > 0.85);
  r.tap({ firePressed: true }, 0.2); assert.equal(r.fired, 14);
  r.tap({ reloadPressed: true }, 2); assert.equal(r.p.state, 'ready'); assert.equal(r.p.magIn, 12); assert.deepEqual(r.p.pouch, [13]);
});
test('tactical reload keeps the partial magazine and the chambered round', () => {
  const r = new Rig(opts({ jams: 0 }));
  for (let k = 0; k < 4; k++) r.tap({ firePressed: true }, 0.3);
  r.tap({ reloadPressed: true }, 2.2);
  assert.equal(r.p.magIn, 13); assert.equal(r.p.chamber, 'live'); assert.deepEqual([...r.p.pouch].sort(), [13, 9].sort());
});
test('holding R looks at the magazine and puts the same one back', () => {
  const r = new Rig(opts({ jams: 0 })); r.tap({ firePressed: true }, 0.3);
  r.step({ reloadPressed: true, reloadHeld: true }); r.run(3, { reloadHeld: true });
  assert.equal(r.p.state, 'magcheck'); assert.equal(r.p.hand, 12); r.run(1.2);
  assert.equal(r.p.magIn, 12); assert.equal(r.p.state, 'ready');
});
test('press check changes nothing', () => { const r = new Rig(opts()); r.tap({ checkPressed: true }, 1.4); assert.equal(r.p.state, 'ready'); assert.equal(r.p.magIn, 13); });
for (const j of ['stovepipe', 'dud', 'ftf'] as Jam[]) for (const [how, c, i] of [['standing', {}, {}], ['running', { speed: 4 }, {}], ['crouched and aiming', { crouched: true }, { ads: true }], ['trigger held', {}, { fireHeld: true }]] as [string, Partial<PistolContext>, Partial<PistolInput>][]) test(`${j}: one press of X clears it, ${how}`, () => {
  const r = new Rig(opts({ jams: 0 })); r.p.force(j); assert.equal(r.p.roundsTotal, r.start);
  r.tap({ firePressed: true }, 0.2); assert.equal(r.fired, 0, 'jammed gun does not fire'); assert.equal(r.p.state, j);
  r.step({ rackPressed: true, ...i }, c); r.run(1.45, i, c);
  assert.equal(r.p.state, 'ready'); r.tap({ firePressed: true }, 0.3); assert.equal(r.fired, 1);
});
test('X always works the slide: ready, twice in a hurry, empty chamber, case left in it, no magazine left', () => {
  const back = (r: Rig, n = 1) => { let top = 0; for (let k = 0; k < n; k++) { r.step({ rackPressed: true }); for (let q = 0; q < 14; q++) { r.step(); top = Math.max(top, r.p.slide); } } for (let q = 0; q < 170; q++) { r.step(); top = Math.max(top, r.p.slide); } return top; };
  let r = new Rig(opts({ jams: 0 })); assert.ok(back(r) > 0.99); assert.equal(r.ejectedLive, 1); assert.equal(r.p.state, 'ready');
  for (const j of ['stovepipe', 'dud', 'ftf'] as Jam[]) { r = new Rig(opts({ jams: 0 })); r.p.force(j); assert.ok(back(r, 4) > 0.99); assert.equal(r.p.state, 'ready', j + ' with X hammered'); }
  r = new Rig(opts({ jams: 0, chambered: false })); assert.equal(r.p.state, 'dry'); assert.ok(back(r) > 0.99); assert.equal(r.p.state, 'ready');
  r = new Rig(opts({ jams: 0 })); r.tap({ lockPressed: true }, 1); r.tap({ firePressed: true }, 0.5); assert.equal(r.p.state, 'spent'); assert.ok(back(r) > 0.99); assert.equal(r.p.state, 'ready');
});
test('early trigger presses are kept, and the cycle limits the rate', () => {
  const r = new Rig(opts({ jams: 0 })); r.step({ firePressed: true });
  while (r.t < 0.06) r.step(); r.step({ firePressed: true }); r.run(0.2); assert.equal(r.fired, 2);
  const f = new Rig(opts({ jams: 0 })); const times: number[] = []; let n = 0;
  for (let k = 0; k < 120; k++) { f.step({ firePressed: k % 2 === 0 }); if (f.fired > n) { n = f.fired; times.push(f.t); } }
  for (let k = 1; k < times.length; k++) assert.ok(times[k] - times[k - 1] >= MIN_SHOT - 1e-6);
  const e = new Rig(opts({ jams: 0 })); e.step({ reloadPressed: true }); e.run(1.47); e.step({ firePressed: true }); e.run(0.12); assert.equal(e.fired, 1, 'fires as the reload ends');
});
test('one cartridge, empty magazine', () => { const r = new Rig(opts({ mags: [0], jams: 1 })); r.tap({ firePressed: true }, 0.4); assert.equal(r.fired, 1); assert.equal(r.p.state, 'empty'); r.tap({ reloadPressed: true }, 3); assert.equal(r.p.roundsTotal, 0); r.tap({ rackPressed: true }, 1); assert.equal(r.p.state, 'empty'); });
test('no magazine at all', () => { const r = new Rig(opts({ mags: [], jams: 0 })); r.tap({ firePressed: true }, 0.4); assert.equal(r.p.state, 'dry'); r.tap({ reloadPressed: true }, 0.5); r.tap({ firePressed: true }, 0.2); assert.equal(r.fired, 1); });
test('suppressor wears from 9 m towards 16 m', () => {
  const r = new Rig(opts({ jams: 0, mags: [13, 13, 13, 13] })); const l: number[] = [];
  for (let k = 0; k < 400 && r.p.roundsTotal; k++) { r.tap({ firePressed: r.p.state === 'ready' }, 0.3); if (r.p.state === 'empty') r.tap({ reloadPressed: true }, 2.2); }
  for (const e of r.log) if (e.type === 'fire') l.push(e.loudness);
  assert.ok(Math.abs(l[0] - 9 * 1.25) < 0.1 && Math.abs(l[1] - 9) < 0.1 && l.at(-1)! > 15 && l.every((x, i) => i < 2 || x >= l[i - 1] - 1e-9), l.join());
  for (const s of ['ruined', 'none'] as const) { const q = new Rig(opts({ suppressor: s })); q.tap({ firePressed: true }, 0.2); const f = q.log.find((e) => e.type === 'fire'); assert.ok(f?.type === 'fire' && f.loudness >= 70); }
});
test('aim: the first sighted shot is true, spamming and moving are not', () => {
  const bore = (r: Rig) => Math.hypot(r.p.aimOffset.pitch, r.p.aimOffset.yaw) * 1000;
  let still = 0, walk = 0, crouch = 0;
  const a = new Rig(opts()), b = new Rig(opts()), d = new Rig(opts());
  a.run(0.5, { ads: true }); b.run(0.5, { ads: true }, { speed: 4.5 }); d.run(0.5, { ads: true }, { crouched: true });
  for (let k = 0; k < 600; k++) { a.step({ ads: true }); b.step({ ads: true }, { speed: 4.5 }); d.step({ ads: true }, { crouched: true }); still = Math.max(still, bore(a)); walk = Math.max(walk, bore(b)); crouch = Math.max(crouch, bore(d)); }
  assert.ok(still < 1.3 && crouch < still && walk > 5, `${still} ${crouch} ${walk} mrad`);
  const slow = new Rig(opts({ jams: 0 })), fast = new Rig(opts({ jams: 0 })); slow.run(0.3, { ads: true }); fast.run(0.3, { ads: true });
  const at = (r: Rig, gap: number) => { let w = 0; for (let s = 0; s < 5; s++) { w = Math.max(w, bore(r)); r.step({ ads: true, firePressed: true }); r.run(gap, { ads: true }); } return w; };
  const ws = at(slow, 0.6), wf = at(fast, MIN_SHOT); assert.ok(ws < 4 && wf > 18, `slow ${ws.toFixed(1)} fast ${wf.toFixed(1)} mrad`);
});
test('sights come up in about 180 ms and stay', () => { const r = new Rig(opts()); let t = 0; while (r.p.ads < 1) { r.step({ ads: true }); assert.ok((t += DT) < 0.23); } assert.ok(t > 0.14, String(t)); for (let k = 0; k < 60; k++) { r.step({ ads: true }); assert.equal(r.p.ads, 1); } t = 0; while (r.p.ads > 0) { r.step(); assert.ok((t += DT) < 0.23); } });
test('jams: rare when calm, common when frantic, never twice in a row', () => {
  const rate = (gap: number, c: Partial<PistolContext>) => {
    let shots = 0, jams = 0;
    for (let seed = 1; seed <= 250; seed++) {
      const r = new Rig(opts({ mags: [13, 13, 13] }), seed); let last = -99;
      while (r.p.roundsTotal > 0 && r.t < 200) {
        const s = r.p.state;
        if (s === 'ready') { r.tap({ firePressed: true }, gap, c); shots++; if (['stovepipe', 'dud', 'ftf'].includes(r.p.state)) { assert.ok(r.p.shots - last >= 5, 'jams too close'); last = r.p.shots; jams++; } }
        else if (s === 'empty' || s === 'dry') r.tap({ reloadPressed: true }, 2.5, c); else r.tap({ rackPressed: true }, 0.8, c);
      }
    }
    return jams / shots;
  };
  const c = rate(0.9, {}), f = rate(0.14, {}), x = rate(0.14, { cold: 1, dirt: 1 }); console.log(`     jam rate: calm ${(c * 100).toFixed(2)} %, fast ${(f * 100).toFixed(2)} %, fast+cold+dirty ${(x * 100).toFixed(2)} %`);
  assert.ok(c < 0.01 && f > c * 2.5 && x > f && x < 0.12);
});
function fuzz(seed: number, seconds: number) {
  const g = new Rng(seed * 7919), r = new Rig(opts({ mags: [13, 5, 13, 2], jams: 14 }), seed); let fh = false, rh = false, ads = false, busy = false, hash = 0, seen = new Set<string>();
  const c: PistolContext = { ...calm };
  for (let k = 0; k < seconds * 120; k++) {
    const fp = g.chance(0.03), rp = g.chance(0.006); if (fp) fh = true; else if (g.chance(0.1)) fh = false; if (rp) rh = true; else if (g.chance(0.02)) rh = false;
    if (g.chance(0.01)) ads = !ads; if (g.chance(busy ? 0.01 : 0.001)) busy = !busy; if (g.chance(0.01)) { c.speed = g.range(0, 5); c.crouched = g.chance(0.4); c.grounded = g.chance(0.9); c.wall = g.chance(0.2) ? g.next() : 0; }
    c.lookDX = g.range(-0.05, 0.05); c.lookDY = g.range(-0.02, 0.02); c.busy = busy;
    r.step({ firePressed: fp, fireHeld: fh, ads, reloadPressed: rp, reloadHeld: rh, rackPressed: g.chance(0.006), lockPressed: g.chance(0.003), checkPressed: g.chance(0.002) }, c);
    seen.add(r.p.state); assert.ok(rh || (r.p.action?.t ?? 0) < 14, 'action never ends: ' + r.p.state); // a check lasts as long as R is held
    hash = (Math.imul(hash, 31) + Math.round(r.p.aimOffset.pitch * 1e7) + r.p.roundsTotal * 13 + r.p.state.length) | 0;
    if (r.p.roundsTotal === 0 || k % 14400 === 14399) {
      // from any state whatever, hands off and then R/X must bring the gun back
      r.run(3); for (let q = 0; q < 6 && r.p.roundsTotal > 0 && r.p.state !== 'ready'; q++) { r.tap(r.p.state === 'empty' || (r.p.state === 'dry' && !r.p.magIn) ? { reloadPressed: true } : { rackPressed: true }, 3); }
      if (r.p.roundsTotal > 0) { assert.equal(r.p.state, 'ready', 'recoverable'); const n = r.fired; r.tap({ firePressed: true }, 0.5); assert.ok(r.fired === n + 1 || r.p.jam === 'dud'); }
      r.p.reset(opts({ mags: [13, 5, 13, 2], jams: 14 })); r.start = r.p.roundsTotal; r.fired = r.ejectedLive = 0;
    }
  }
  return { hash, seen };
}
test('ten minutes of random hands: no lost rounds, no soft lock', () => { const s = fuzz(3, 600).seen; for (const k of ['ready', 'empty', 'stovepipe', 'dud', 'ftf', 'reload', 'reloadEmpty', 'magcheck', 'rack', 'release', 'presscheck', 'slidelock', 'spent']) assert.ok(s.has(k), 'never reached ' + k); });
test('same seed, same history', () => { assert.equal(fuzz(11, 90).hash, fuzz(11, 90).hash); assert.notEqual(fuzz(11, 90).hash, fuzz(12, 90).hash); });
test('slide lock: quiet shots worked by hand, cases kept, nothing lost', () => {
  const r = new Rig(opts({ jams: 9 })); r.tap({ firePressed: true }, 0.3); r.tap({ lockPressed: true }, 0.5); assert.ok(r.p.lockOn);
  for (let k = 0; k < 5; k++) {
    const n = r.fired, e = r.log.filter((q) => q.type === 'eject').length; r.tap({ firePressed: true }, 0.3); if (r.p.state === 'dud') { r.tap({ rackPressed: true }, 0.9); continue; }
    assert.equal(r.fired, n + 1); assert.equal(r.p.state, 'spent'); assert.equal(r.p.slide, 0); assert.equal(r.p.hammer, 0);
    r.tap({ firePressed: true }, 0.2); assert.equal(r.fired, n + 1); r.tap({ rackPressed: true }, 0.9); assert.equal(r.p.state, 'ready'); assert.equal(r.log.filter((q) => q.type === 'eject').length, e); assert.equal(r.p.caught, r.fired - 1);
  }
  const f = r.log.filter((q) => q.type === 'fire'); assert.ok(f[1].type === 'fire' && f[1].loudness < 5); assert.ok(r.log.some((q) => q.type === 'sound' && q.name === 'gun_supp_locked'));
  r.tap({ lockPressed: true }, 0.5); assert.ok(!r.p.lockOn); r.tap({ firePressed: true }, 0.3); assert.notEqual(r.p.state, 'spent');
});
test('first-round pop, and only the first', () => {
  const r = new Rig(opts({ jams: 0 })), names: string[] = []; r.tap({ firePressed: true }, 1); r.tap({ firePressed: true }, 21); r.tap({ firePressed: true }, 1); for (const e of r.log) if (e.type === 'sound' && e.name.startsWith('gun_supp')) names.push(e.name);
  assert.deepEqual(names, ['gun_supp_pop', 'gun_supp', 'gun_supp_pop']);
});
test('racking a good round throws it away; 13 plus one', () => {
  const r = new Rig(opts({ jams: 0 })); assert.equal(r.p.roundsTotal, 40); r.tap({ rackPressed: true }, 0.8); assert.equal(r.ejectedLive, 1); assert.equal(r.p.roundsTotal, 39); r.tap({ reloadPressed: true }, 2.2); assert.equal(r.p.magIn, 13); assert.equal(r.p.chamber, 'live');
});
test('hammer tells the truth', () => {
  const r = new Rig(opts({ jams: 0, mags: [1] })); assert.equal(r.p.hammer, 1); r.p.force('dud'); assert.equal(r.p.hammer, 0); r.tap({ rackPressed: true }, 0.8); assert.equal(r.p.hammer, 1);
  r.tap({ firePressed: true }, 0.3); assert.equal(r.p.state, 'empty'); assert.equal(r.p.hammer, 1);
});
test('cold and contact bring failures to feed', () => {
  const count = (c: Partial<PistolContext>) => { let n = 0, f = 0; for (let s = 1; s < 200; s++) { const r = new Rig(opts(), s); for (let k = 0; k < 13; k++) { if (r.p.state !== 'ready') break; r.tap({ firePressed: true }, 0.4, c); if (r.p.jam) n++; if (r.p.jam === 'ftf') f++; } } return [n, f]; };
  const w = count({}), c = count({ cold: 1 }), k = count({ wall: 1 }); assert.ok(c[0] > w[0] * 1.8 && c[1] > c[0] * 0.5 && k[1] > w[1] * 4, `${w} ${c} ${k}`);
});
test('a checkpoint brings back the same gun', () => {
  const r = new Rig(opts({ jams: 0 })); for (let k = 0; k < 5; k++) r.tap({ firePressed: true }, 0.2); r.step({ reloadPressed: true }); r.run(0.6);
  const s = r.p.save(), total = r.p.roundsTotal, copy = JSON.stringify(s); r.run(3); for (let k = 0; k < 4; k++) r.tap({ firePressed: true }, 0.2);
  assert.equal(JSON.stringify(s), copy, 'snapshot is independent'); const q = new Pistol(opts(), new Rng(5)); q.restore(s); assert.equal(q.roundsTotal, total); assert.equal(q.state, 'reload');
  for (let k = 0; k < 240; k++) q.step(DT, none, calm); assert.equal(q.state, 'ready'); assert.equal(q.magIn, 13); assert.equal(JSON.stringify(s), copy);
});
console.log('all good');
