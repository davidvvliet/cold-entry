// npx tsx tools/test-ferrant.ts   the shotgun as a machine: firing to empty, cartridges one by one, broken off, from empty, chamber check, stoppages, snapshots, pellets
import { FEED, TubeGun, longGun } from '../src/weapon/tubegun';
import type { GunLoad } from '../src/weapon/longgun';
import type { PistolContext, PistolInput } from '../src/weapon/pistol';
import { Rng } from '../src/core/rng';
const DT = 1 / 120, ctx: PistolContext = { speed: 0, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false };
const none: PistolInput = { firePressed: false, fireHeld: false, ads: false, reloadPressed: false, reloadHeld: false, rackPressed: false, checkPressed: false, lockPressed: false };
let bad = 0; const ok = (c: boolean, s: string) => { console.log((c ? '  ok   ' : '  FAIL ') + s); if (!c) bad++; };
const make = (o: Partial<GunLoad> = {}, seed = 5) => longGun({ name: 'ferrant', mag: 5, spare: [6], chambered: true, ...o }, 0, new Rng(seed)) as TubeGun;
type Ev = TubeGun['events'][number];
const run = (g: TubeGun, sec: number, i: Partial<PistolInput> = {}, log?: (e: Ev, t: number) => void) => { for (let k = 0; k < Math.round(sec / DT); k++) { g.step(DT, { ...none, ...i, firePressed: !!i.firePressed && !k, reloadPressed: !!i.reloadPressed && !k, rackPressed: !!i.rackPressed && !k, checkPressed: !!i.checkPressed && !k, lockPressed: !!i.lockPressed && !k }, ctx); for (const e of g.events.splice(0)) log?.(e, g.clock); } };
const shot = (g: TubeGun, wait = 0.6) => { let n = 0; run(g, wait, { firePressed: true, fireHeld: false }, (e) => { if (e.type === 'fire') n++; }); return n; };

let g = make(), n = 0; const total = g.roundsTotal; ok(total === 12, `twelve cartridges in all: ${total}`);
run(g, 2, { firePressed: true, fireHeld: true }, (e) => { if (e.type === 'fire') n++; }); ok(n === 1, `held trigger: ${n} shot`);
for (let k = 0; k < 8; k++) n += shot(g); ok(n === 6, `${n} shots till empty`); ok(g.state === 'empty' && g.slide === 1, `bolt stays open: ${g.state}`);
{ const q = make(), t: number[] = []; for (let k = 0; k < 400; k++) { q.step(DT, { ...none, firePressed: k % 4 === 0 }, ctx); for (const e of q.events.splice(0)) if (e.type === 'fire') t.push(q.clock); } ok(t.length === 6 && t.every((x, i) => !i || x - t[i - 1] > 0.34), `hammering the trigger: ${t.slice(1).map((x, i) => (x - t[i]).toFixed(2))} s apart`); }
// from empty: one through the port, bolt, then the tube
let fed = 0; const heard: string[] = []; run(g, 0.1, { reloadPressed: true }); ok(g.state === 'port', `empty: ${g.state}`); run(g, FEED.port.rel + 0.05); ok(g.chamber === 'live' && !g.locked && g.slide < 1, 'one in the chamber, bolt closed'); run(g, 7, {}, (e) => { if (e.type === 'sound') { heard.push(e.name); if (e.name === 'ferrant_shell') fed++; } });
ok(g.magIn === 5 && g.loose === 0 && g.state === 'ready' && fed === 5, `then the tube: ${g.magIn} in it, ${g.loose} loose, ${fed} heard, ${g.state}`);
// half full: topped up and no more
g = make(); shot(g); shot(g); run(g, 0.1, { reloadPressed: true }); run(g, 4); ok(g.magIn === 5 && g.loose === 4 && !g.action, `topped up: ${g.magIn} + ${g.loose}`);
// broken off by a shot, at every moment of it
{ let worst = 0, lost = 0, miss = 0; for (let t = 0.02; t < 3; t += 0.043) { const q = make(); shot(q); shot(q); shot(q); const had = q.roundsTotal; run(q, t, { reloadPressed: true }); let at = -1; const t0 = q.clock; run(q, 1, { firePressed: true }, (e) => { if (e.type === 'fire') at = q.clock - t0; }); if (at < 0) miss++; else worst = Math.max(worst, at); if (q.roundsTotal !== had - 1) lost++; } ok(!miss && !lost && worst < 0.36, `broken off at any moment: the shot comes after at most ${worst.toFixed(2)} s, ${miss} missed, ${lost} cartridges lost`); }
{ const q = make(); for (let k = 0; k < 6; k++) shot(q); const had = q.roundsTotal; run(q, 0.9, { reloadPressed: true }); shot(q); run(q, 0.6); ok(q.roundsTotal === had && q.state === 'empty', `empty and called back before the cartridge is in: ${q.state}, none lost`); run(q, FEED.port.drop + 0.05, { reloadPressed: true }); let f = 0; run(q, 1.2, { firePressed: true }, (e) => { if (e.type === 'fire') f++; }); ok(f === 1 && q.roundsTotal === had - 1, 'pulled when it lies in the port: bolt closes, it fires'); }
// key again: enough
g = make({ mag: 0, chambered: true }); run(g, FEED.start + FEED.each + 0.2, { reloadPressed: true }); run(g, 0.05, { reloadPressed: true }); run(g, 2); ok(g.magIn! >= 1 && g.magIn! < 5 && !g.action, `the key again ends it: ${g.magIn}`);
// feel how full, chamber check, bolt by hand
g = make({ mag: 3 }); run(g, 2, { reloadPressed: true, reloadHeld: true }); ok(g.state === 'magcheck' && g.magIn === 3, `held: he feels it (${g.state})`); run(g, 1); ok(!g.action && g.magIn === 3, 'and lets go');
run(g, 1, { checkPressed: true }); ok(g.state === 'presscheck' && g.slide > 0.2 && g.slide < 0.4, `chamber check, bolt ${g.slide.toFixed(2)} back`); run(g, 1.5); ok(g.state === 'ready' && g.roundsTotal === 10, 'nothing lost by it');
run(g, 1.6, { rackPressed: true }); ok(g.state === 'ready' && g.magIn === 2 && g.roundsTotal === 9, `bolt drawn: one thrown out, ${g.magIn} in the tube`);
g = make({ mag: 4, chambered: false }); run(g, 1.6, { rackPressed: true }); ok(g.state === 'ready' && g.magIn === 3, 'loaded by hand');
g = make({ mag: 0, spare: [], chambered: false }); ok(g.state === 'empty', 'picked up empty: bolt open'); run(g, 2, { reloadPressed: true }); ok(!g.magIn, 'nothing to load');
for (const j of ['dud', 'stovepipe', 'ftf'] as const) { g = make(); g.force(j); let k = 0; while (g.state !== 'ready' && k++ < 3) run(g, 3.2, { rackPressed: true }); ok(g.state === 'ready' && k === 1, `${j} cleared in ${k}`); }
// saved in the middle of loading
g = make({ mag: 1 }); run(g, FEED.start + FEED.nose + 0.05, { reloadPressed: true }); ok(g.hand === 1, 'one in his fingers'); const s = structuredClone(g.save()), h = make(); h.restore(s); run(g, 5); run(h, 5); ok(h.magIn === g.magIn && h.loose === g.loose && h.state === g.state && h.roundsTotal === 8, `restored: ${h.magIn} + ${h.loose}, ${h.state}`);
{ const l = make({ mag: 2, spare: [2, 3] }); ok(l.loose === 5, 'loose ones are one heap'); const u = l.unload(); ok(u.mag === 2 && u.spare[0] === 5 && u.chambered, 'laid down as it was'); }
// pellets: nine, and the same ones for the same seed
{ const cloud = (seed: number) => { const q = make({}, seed); let p: number[] = []; run(q, 0.5, { firePressed: true }, (e) => { if (e.type === 'fire') p = e.pellets ?? []; }); return p; }, a = cloud(9), b = cloud(9); ok(a.length === 18 && a.join() === b.join(), 'nine pellets, the same for the same seed'); let w = 0; const N = 400; for (let k = 0; k < N; k++) { const p = cloud(k + 1); let m = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < i; j++) m = Math.max(m, Math.hypot(p[i * 2] - p[j * 2], p[i * 2 + 1] - p[j * 2 + 1])); w += m / N; } ok(w > 0.021 && w < 0.028, `they spread ${(w * 100).toFixed(1)} cm per metre on average`); }
// how it kicks and comes back: a strike within a twentieth of a second, a heavy way down, and a little that stays for him to correct
{ const r = make(); run(r, 1); const p0 = r.aimOffset.pitch; let top = 0, at = 0, back = 0, view = 0, stay = 0, shove = 0; for (let k = 0; k < 360; k++) { r.step(DT, k ? none : { ...none, firePressed: true }, ctx); const d = (r.aimOffset.pitch - p0) * 57.3; if (d > top) { top = d; at = k * DT; } if (d > 1) back = k * DT; view = Math.max(view, r.viewPunch.pitch * 57.3); shove = Math.max(shove, r.shove); stay += r.drift.pitch * 57.3; r.drift.pitch = r.drift.yaw = 0; }
  ok(top > 8 && at <= 0.055, `the muzzle rises ${top.toFixed(1)} degrees against the view in ${(at * 1000).toFixed(0)} ms, the view ${view.toFixed(1)}`); ok(back >= 0.33 && back <= 0.5, `down again after ${back.toFixed(2)} s`); ok(shove > 0.9 && r.shove === 0, 'pushed into the shoulder and forward again'); ok(stay > 0.7 && stay < 2, `${stay.toFixed(1)} degrees stay for him to bring back`); }
console.log(bad ? `${bad} wrong` : 'all good'); process.exit(bad ? 1 : 0);
