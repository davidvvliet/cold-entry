/** Ways through, chosen with ?route=: `ghost` (default) and `major` win on Hard and are the ones to test with. `careful` (radar, radio, Orlov, power; on Expert the same as `major`, see there) and `loud` (power first, shots under the diesels and the thunder) are older than the final rules: the first is now too slow, the second wins only sometimes. `reckless` must lose. */
import * as THREE from 'three';
import { Rng } from '../../core/rng';
import type { Game } from '../../game';
import type { Bot } from '../../bot';
import { CABS, type Thunder } from './script';
import type { V3 } from '../../core/mesh';

type G = Generator<unknown, any, unknown>;
export function* bot(g: Game, b: Bot): Generator<unknown, void, unknown> {
  const plan = new URLSearchParams(location.search).get('route') ?? 'ghost'; b.say('plan ' + plan); const p = new Player(g, b); for (const n of g.npcs) { const inv = n.investigate.bind(n); n.investigate = (q, k, w) => { if (k !== 'hear') b.say(`  ${n.id} goes to look at ${q.toArray().map((z) => z.toFixed(1))} (${k}) from ${n.pos.toArray().map((z) => z.toFixed(1))}, me ${g.player.pos.toArray().map((z) => z.toFixed(1))}`); return inv(q, k, w); }; }
  g.on('alarm', () => { for (const n of g.npcs) if (n.alive && n.mode !== 'routine') b.say(`  ${n.id} ${n.mode} at ${n.pos.toArray().map((q) => q.toFixed(1))}`); });
  if (plan === 'reckless') yield* p.reckless(); else if (plan === 'loud') yield* p.loud(); else if (plan === 'major') yield* p.major(); else if (plan === 'ghost') yield* p.ghost(); else if (plan === 'away') yield* p.away(); else if (plan === 'careful') yield* p.careful(); else throw new Error(`m2 has no route "${plan}"`);
}
class Player {
  t: Thunder; constructor(private g: Game, private b: Bot) { this.t = (g as unknown as { thunder: Thunder }).thunder; }
  private get storm() { return this.t.storm; }
  /** seconds until the next flash */
  private dark() { return this.storm.s.flash - this.t.v.T; }
  *line(pts: V3[], mode: 'run' | 'walk' | 'crouch' = 'crouch'): G { for (const p of pts) { const ok = yield* this.b.to(p, { mode, near: 0.3 }); if (!ok) return false; } return true; }
  /** Fire while it rolls. */
  *onThunder(id: string, part: 'head' | 'chest' = 'head', near = 1.2): G { return yield* this.b.shoot(id, { part, when: () => this.storm.left() > near, max: 3 }); }
/** Wait for a dark spell of at least `sec`; the next strike is only known once the last thunder has died. */
  *clear(sec: number): G { return yield* this.b.wait(() => this.dark() > sec); }
  /** Is anybody near looking along this leg? */
  private watched(a: V3, c: V3, far: number) { const f = new THREE.Vector3(), q = new THREE.Vector3(); return this.g.npcs.some((n) => n.alive && n.hostile && n.id !== 'vasin' && [0, 0.5, 1].some((t) => { q.set(a[0] + (c[0] - a[0]) * t, a[1] + 0.9, a[2] + (c[2] - a[2]) * t).sub(n.head()); const d = q.length(); if (d > far || !this.g.level.physics.clear('sight', n.head(), f.copy(n.head()).add(q))) return false; n.face(f); return d < 5 || q.setY(0).normalize().dot(f) > 0.6; })); }
  *into(): G { const b = this.b; yield* b.wait(() => this.storm.s.n >= 1); yield* this.line([[4.4, 0, 54], [4.1, 0, 51], [3.5, 0, 48.6]], 'walk'); yield* this.line([[3.3, 0, 46.8], [3.3, 0, 38]]); }
  /** Telephones have rung or a runner is about: keep still until he has been and gone. */
  *lull(room = 50): G { const v = this.t.v; if (!this.g.get('orlov')!.dead) yield* this.b.wait(() => !v.runner && v.report - v.T > room || this.g.alarmed, 300); }
  *lid(p: V3, id: string, out: V3): G { const b = this.b, q = this.g.level.grates.find((x) => x.d.id === id)!; if (!q.open) yield* b.use(p, () => q.open); yield* b.climb(out, { mode: 'crouch' }); }
  *cabinet(k: 'radar' | 'radio' | 'power', stand: V3): G { const b = this.b; yield* b.to(stand, { mode: 'crouch', near: 0.2 }); yield* b.use(CABS[k].hold, () => !!this.t.v.cut[k], this.g.skill.expert ? 7.8 : 6.3, 30); b.say(`${k} wrecked at ${this.t.v.T.toFixed(0)}`); }

  *radar(): G {
    const b = this.b, g = this.g; yield* this.line([[3.3, 0, 28], [10.2, 0, 28], [10.2, 0, 16.4]]); yield* this.lull(120); // back in the dark of the trench, not under the hatch: he looks down when he walks past
    /* after a shot he stands with the others in the hall for the rest of the night: the hut is empty then */ const gone = () => { const n = g.get('ilin')!; return n.dead || n.mode !== 'routine' && n.pos.distanceTo(new THREE.Vector3(14, 2.2, 9)) > 12; };
    let sat = -99, was = 0; yield* b.wait(() => { const n = g.get('ilin')!, now = n.stop === 0 && n.state.speed < 0.1 ? 0 : 1; if (now === 0 && was !== 0) sat = this.t.v.T; was = now; return gone() || (n.stop === 0 && n.state.speed < 0.1 && this.t.v.T - sat < (g.skill.expert ? 12 : 5) && !this.t.v.runner && (g.get('orlov')!.dead || this.t.v.report - this.t.v.T > 100) && (g.get('dragan')!.dead || g.get('dragan')!.stop === 0 || g.get('dragan')!.stop === 1 && (!g.skill.expert || g.get('dragan')!.state.speed > 0.3) /* he smokes seven seconds and then walks past the window */)); }, g.skill.expert ? 900 : 400); yield* this.line([[10.2, 0, 14]]); yield* b.climb([10.2, 0, 12.9]); g.input.crouchOn = false; yield* b.wait(0.2); yield* this.lid([10.2, 2.2, 12.8], 'lid_hut', [11.3, 2.2, 12.3]); yield* b.wait(0.5); if (!gone()) { yield* b.choke('ilin'); yield* b.drag('ilin', [10.0, 2.2, 11.0]); } yield* b.go([14.0, 2.2, 8.4], { mode: 'crouch' }); yield* this.cabinet('radar', [17.4, 2.2, 9.6]);
  }
  *backDown(): G { const b = this.b, D = this.g.get('dragan')!; yield* b.go([11.4, 2.2, 11.4], { mode: 'crouch' }); /* on Expert not while he walks the deck towards the open hatch: he looks down, sees somebody under it, comes in and finds Ilin */ yield* b.wait(() => !this.watched([11.4, 2.2, 12.8], [10.2, 1.4, 12.8], 16) && (!this.g.skill.expert || D.dead || D.pos.x > 18 && (D.stop === 0 || D.stop === 1 && D.state.speed > 0.3)) /* past the hut already: as he sets out he still has the whole deck before him, with the hatch */, 90); b.failed = null; yield* b.go([11.4, 2.2, 12.8], { mode: 'crouch' }); yield* b.to([10.2, 0, 12.8], { mode: 'crouch' }); yield* b.wait(0.6); yield* this.line([[10.2, 0, 14.1], [10.2, 0, 15.2], [10.2, 0, 28]]); }
  *house(): G { yield* this.line([[44, 0, 28], [44, 0, 9.2], [44, 0, 8.2]]); yield* this.lid([44, 0, 8.15], 'lid_store', [45.3, 0, 8.0]); yield* this.b.go([49, 0, 6.6], { mode: 'crouch' }); }
  *radio(): G { const b = this.b, g = this.g; yield* b.go([58.4, 0, 9.3], { mode: 'crouch' }); yield* this.cabinet('radio', [58.5, 0, 9.3]); void g; }
*orlov(): G {
    const b = this.b, g = this.g, d = g.door('orlov'), o = g.get('orlov')!, l = g.get('lukin')!, t = g.get('tarsky')!, c = g.get('sedov')!, hurry = () => Object.keys(this.t.v.cut).length > 0 && this.t.v.report - this.t.v.T < 40, /* he counts to the thunder, not to the flash; six to seven seconds from here to the Major's door, whether the first one is open or not */ lead = () => 6, sits = () => o.stop === 0 && o.state.speed < 0.1 && (hurry() || (t.dead || t.stop >= 1 && t.stop <= (g.skill.expert ? 5 : 6) /* from the sixth stop he comes straight past this door */) && (c.dead || c.stop === 0 && c.state.speed < 0.1)); yield* b.go([55, 0, 9.9], { mode: 'crouch' });
    // at his door before the flash; through it on the thunder, but only while he is at the desk
    yield* b.wait(() => sits() && (l.dead || l.pos.x < 46) && this.storm.s.roll - this.t.v.T < lead() + 1.2 && this.storm.s.roll - this.t.v.T > lead() && !this.watched([57.7, 0, 11.7], [50, 0, 11.7], 13), 600); yield* b.go([57.7, 0, 11.7], { mode: 'crouch' }); let why = ''; yield* b.wait(() => { const left = this.storm.left() > (g.skill.expert ? 1.7 : this.storm.loud - 0.6) /* with the crack, not into the middle of a roll */, sat = o.stop === 0 && o.state.speed < 0.1, seen = this.watched([57.7, 0, 11.7], [57.6, 0, 12.4], 12); if (left) why = `sat ${sat} seen ${seen}`; return left && sat && !seen || this.dark() > 5; }, 200); if (this.storm.left() < 1.5) b.say(`missed it: ${why || 'the roll was too short'}, watched by ${g.npcs.filter((n) => n.alive && n.pos.distanceTo(g.player.pos) < 12).map((n) => n.id + ' ' + n.stop)}`); b.say(`at Orlov's door: left ${this.storm.left().toFixed(1)}, Orlov ${o.stop} ${o.mode}, clerk ${c.stop}, Tarsky ${t.stop}, me ${g.player.pos.toArray().map((q) => q.toFixed(1))}`); if (this.storm.left() < 1.5) { yield* b.go([55, 0, 9.9], { mode: 'crouch' }); return yield* this.orlov(); } yield* b.use([57.6, 1.1, 12.7], () => d.target > 0.5); yield* b.wait(() => d.angle > 0.7); yield* b.shoot('orlov', { part: 'head', when: () => this.storm.left() > 0.3 || o.sus > 0.2 /* the roll is over and he looks up: nobody stands in the open door and waits for the next one */, max: 5 });
    // the corner office is a lit shop window: get him out of it before Tarsky comes round
    if (o.dead) { yield* b.go([o.pos.x - 0.6, 0, o.pos.z - 0.6], { mode: 'walk' }); yield* b.drag('orlov', [57.0, 0, 9.5]); yield* this.shut('orlov', [57.6, 0, 12.1]); }
  }
  /** An open door is a clue: pull it to by the handle, wherever the leaf stands. */
  *shut(id: string, from: V3): G { const b = this.b, d = this.g.door(id); if (d.target < 0.5) return; yield* b.go(from, { mode: 'crouch' }); b.failed = null; const h = new THREE.Vector3(d.d.w - 0.1, 1.05, 0).applyMatrix4(d.group.matrixWorld); yield* b.use(h.toArray() as V3, () => d.target < 0.5, 0, 2); if (d.target > 0.5) b.say(`could not shut ${id} at ${h.toArray().map((q) => q.toFixed(1))}`); b.failed = null; }
  *toTrench(): G { const b = this.b; yield* this.shut('equip', [54.4, 0, 10.0]); yield* b.go([49, 0, 6.6], { mode: 'crouch' }); yield* b.go([45.4, 0, 8.1], { mode: 'crouch' }); yield* b.to([44, 0, 8.2], { mode: 'crouch' }); yield* this.line([[44, 0, 10], [44, 0, 28]]); }
*power(): G {
    const b = this.b, g = this.g, r = g.get('rybak')!, gorin = g.get('gorin')!; yield* this.line([[19, 0, 28], [19, 0, 35.6], [19, 0, 36.4]]);
    // he bends over the workbench with his side to the hatch
    if (!r.dead) { yield* this.lull(120); const t0 = g.time; let bent = -99, was = false; /* he stays fifteen seconds: up through the hatch only when he has just begun, or he turns round as it opens */ yield* b.wait(() => { const now = r.stop === 3 && r.state.speed < 0.1 && Math.hypot(r.pos.x - 12.4, r.pos.z - 35.7) < 1 /* the stop counts on before he sets out: standing alone does not say that he is there */; if (now && !was) bent = g.time; was = now; return r.dead || now && g.time - bent < 6 && (gorin.dead || gorin.stop >= 1 && gorin.stop <= 3 && gorin.pos.x > 27 || g.time - t0 > 90 && gorin.stop !== 0 && gorin.pos.distanceTo(g.player.pos) > 9) /* his first stop looks into the hall from five metres */ && !this.watched([19, 0, 36.6], [20.4, 0, 36.6], 14); }, 450); } yield* this.lid([19, 0, 36.65], 'lid_hall', [20.4, 0, 36.6]); if (!r.dead) { yield* b.wait(() => r.dead || r.pos.distanceTo(g.player.pos) < 9 && g.level.physics.clear('bullet', g.player.head(), r.head())); yield* b.shoot('rybak'); yield* b.go([r.pos.x + 0.5, 0, r.pos.z + 0.5], { mode: 'crouch' }); yield* b.drag('rybak', [14.6, 0, 47.0]); b.say(`Rybak lies at ${r.model.chestPos(new THREE.Vector3()).toArray().map((q) => q.toFixed(1))}`); }
    // the truck bay stands open: wait in the dark behind the first engine until Gorin has looked in and gone
    yield* b.go([14.6, 0, 42.7], { mode: 'crouch' }); yield* b.wait(() => gorin.dead || gorin.stop === 1 || gorin.stop === 2 && gorin.pos.x > 30, 120); if (g.skill.expert && !g.get('orlov')!.dead) yield* this.lull(150); /* on Expert a man goes round after every report and is back 165 s before the next: wreck it then, and be at the Major's in time */ yield* this.cabinet('power', [26.5, 0, 38.44]);
  }
  /** The man most likely to see him now: near, in line, looking this way. */
  private threat(far = 15) { const g = this.g, f = new THREE.Vector3(), q = new THREE.Vector3(), h = g.player.head(); return g.npcs.filter((n) => n.alive && n.hostile && n.id !== 'vasin' && g.level.physics.clear('sight', n.head(), h) && (q.subVectors(h, n.head()).length() < far) && (n.face(f), q.setY(0).normalize().dot(f) > 0.45)).sort((a, c) => a.pos.distanceTo(h) - c.pos.distanceTo(h))[0]; }
  /** What it costs to be at a spot: who has a line to it, how near, which way he looks. In a flash everybody counts. */
  private risk(x: number, y: number, z: number, flash: boolean) {
    const f = new THREE.Vector3(), q = new THREE.Vector3(), a = new THREE.Vector3(), ph = this.g.level.physics; let r = 0;
    for (const n of this.g.npcs) { if (!n.alive || !n.hostile || n.frozen || n.id === 'vasin' && !flash) continue; const h = n.head(); q.set(x, y + 0.85, z); const d = q.distanceTo(h), far = flash ? 40 : 20; if (d > far) continue; if (!ph.clear('sight', h, q)) { if (d < 4) r += 6; continue; } n.face(f); const c = a.subVectors(q, h).setY(0).normalize().dot(f), k = 1 - d / far; r += c > 0.55 ? 3 + 14 * k : c > 0 ? 1 + 7 * k : 4 * k * k; if (d < 4) r += 14; }
    // also where a walking man will be in three seconds: his lamp and his boots tell
    if (!this.g.skill.easy && !flash) for (const n of this.g.npcs) { if (!n.alive || !n.hostile || n.frozen || n.state.speed < 0.3) continue; const h = n.head(); n.face(f); h.addScaledVector(f, 4); q.set(x, y + 0.85, z); const d = q.distanceTo(h); if (d > 13 || !ph.clear('sight', h, q)) continue; const c = a.subVectors(q, h).setY(0).normalize().dot(f); if (c > 0.3 || d < 3) r += 7 * (1 - d / 13); }
    return r;
  }
  /** Somebody near looks towards that place or walks to it: let him turn round first. */
  private comes(p: V3) { const f = new THREE.Vector3(), q = new THREE.Vector3(); return this.g.npcs.some((n) => { if (!n.alive || !n.hostile || n.frozen || n.id === 'vasin') return false; q.set(p[0], 0, p[2]).sub(n.pos).setY(0); const d = q.length(); return d < 17 && (d < 5 || n.face(f).dot(q.normalize()) > 0.3); }); }
  /** Reads the ground like a careful man: the cheapest way to the goal, counted in who could see him; stops when the next step is worse than this one; is behind something when it flashes. */
  private *shadow(goal: V3): G {
    const b = this.b, g = this.g, ph = g.level.physics, S = 1.2, X0 = 28, Z0 = 27.6, NX = 33, NZ = 24, Y: number[] = [], at = (i: number): V3 => [X0 + (i % NX) * S, Y[i], Z0 + ((i / NX) | 0) * S], dn = new THREE.Vector3(0, -1, 0), A = new THREE.Vector3(), B = new THREE.Vector3();
    for (let i = 0; i < NX * NZ; i++) { Y.push(0); const p = at(i), h = ph.ray('move', A.set(p[0], 2.4, p[2]), dn, 6), n = h && g.level.nav.near(B.set(p[0], 2.4 - h.t, p[2]), 0.1, () => 0.5); Y[i] = h && 2.4 - h.t < 1.3 && 2.4 - h.t > -0.3 && n && n.distanceTo(B) < 0.7 ? 2.4 - h.t : NaN; }
    const link: number[][] = Y.map((y, i) => { if (Number.isNaN(y)) return []; const o: number[] = []; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = i % NX + dx, z = ((i / NX) | 0) + dz, j = z * NX + x; if (x < 0 || z < 0 || x >= NX || z >= NZ || Number.isNaN(Y[j]) || Math.abs(Y[j] - y) > 0.5) continue; const p = at(i), q = at(j); if (ph.clear('move', A.set(p[0], y + 0.6, p[2]), B.set(q[0], Y[j] + 0.6, q[2]))) o.push(j); } return o; });
    const near = (x: number, z: number) => { let k = 0, d = 1e9; for (let i = 0; i < Y.length; i++) if (link[i].length) { const p = at(i), e = Math.hypot(p[0] - x, p[2] - z); if (e < d) { d = e; k = i; } } return k; }, end = near(goal[0], goal[2]); let still = 0, held = 0;
    for (const t0 = g.time; g.time - t0 < 420 && !g.over;) {
      const me = g.player.pos, src = near(me.x, me.z), flash = this.dark() < 2.6 && !(g.skill.expert && this.dark() < -0.7) /* it has flashed: until the thunder has died there is no second one */, hot = this.threat(20); if (hot && hot.seesPlayer && (hot.mode === 'alert' || hot.sus > 0.75)) { yield* b.shoot(hot.id, { part: 'head', max: 4 }); b.failed = null; continue; }
      const left = Math.hypot(me.x - goal[0], me.z - goal[2]); if (left < 1.4 || !g.skill.expert && left < 3.4 && this.risk(me.x, me.y, me.z, false) < 5 /* so near the rope nobody runs back to hide from a flash */) return; if (!g.skill.easy && !flash && left < 9 && left > 3.5 && held < 100 && this.comes(goal) && this.risk(me.x, me.y, me.z, false) < 5) { g.input.crouchOn = true; held += 0.3; yield* b.wait(0.3); continue; } const R = new Map<number, number>(), risk = (i: number) => { let r = R.get(i); if (r === undefined) { const p = at(i); R.set(i, r = this.risk(p[0], p[1], p[2], flash)); } return r; };
      const D = new Map<number, number>([[src, 0]]), from = new Map<number, number>(), open = [src], done = new Set<number>(); let to = -1, best = 1e9; const reach = flash ? 5 : 99;
      while (open.length) { open.sort((p, q) => D.get(q)! - D.get(p)!); const i = open.pop()!; if (done.has(i)) continue; done.add(i); if (!flash && i === end) { to = i; break; } if (flash) { const c = risk(i) * 3 + D.get(i)! * 0.15; if (c < best) { best = c; to = i; } if (done.size > 60) break; } for (const j of link[i]) { const p = at(i), q = at(j), c = D.get(i)! + Math.hypot(p[0] - q[0], p[2] - q[2]) * (flash ? 1 : 1 + risk(j) * 0.55); if (c < (D.get(j) ?? 1e9) && c < reach + 1e4) { D.set(j, c); from.set(j, i); open.push(j); } } }
      if (to < 0 || to === src) { g.input.crouchOn = true; yield* b.wait(0.3); continue; } let step = to; while (from.get(step) !== src && from.has(step)) step = from.get(step)!;
      const here = this.risk(me.x, me.y, me.z, flash), there = risk(step); if (!flash && there > 5 && there > here + 0.5 && still < 40) { g.input.crouchOn = true; still += 0.3; yield* b.wait(0.3); continue; } still = Math.max(0, still - 0.5);
      yield* b.to(at(step), { mode: here + there > 2 ? 'crouch' : 'walk', near: 0.3, timeout: 3 }); b.failed = null;
    }
  }
  /** Lie under the grating and keep away from the boots. */
  private *under(sec: number, ok: () => boolean): G {
    const g = this.g, t0 = g.time, X = [36.4, 41.6, 31, 25.5, 14.5], gap = (x: number) => Math.min(...g.npcs.filter((n) => n.alive && n.pos.y < 1).map((n) => Math.hypot(n.pos.x - x, n.pos.z - 28)));
    while (g.time - t0 < sec + 400) { const x = g.player.pos.x; if (g.time - t0 >= sec && ok()) return true; if (gap(x) < 5.5 || g.time - t0 >= sec && Math.abs(x - 36.4) > 0.5 && gap(36.4) > 7) { const to = gap(36.4) > 7 ? 36.4 : X.slice().sort((a, c) => (Math.min(gap(c), 9) - Math.abs(c - x) * 0.3) - (Math.min(gap(a), 9) - Math.abs(a - x) * 0.3))[0]; yield* this.b.to([to, 0, 28], { mode: 'crouch', near: 0.25, until: () => gap(g.player.pos.x) < 2.5 && Math.abs(to - g.player.pos.x) < 1 }); } yield* this.b.wait(0.3); }
    return false;
  }
  private rnd = new Rng(5);
  /** One shot for the Major, one for a cabinet, one man choked. Nobody else ever knows. */
  *ghost(): G {
    const b = this.b, g = this.g; yield* this.into(); yield* this.line([[3.3, 0, 28]]); yield* this.house(); yield* this.orlov(); yield* this.radio(); yield* this.toTrench(); yield* this.line([[10.2, 0, 28]]); yield* this.radar(); yield* this.backDown();
    // the switchboard: from the hatch, under the diesels, while Rybak sits in his booth with his back to it; then down again before anybody runs
    yield* this.line([[19, 0, 28], [19, 0, 35.6], [19, 0, 36.4]]); const r = g.get('rybak')!, c = new THREE.Vector3(...CABS.power.hold); yield* b.wait(() => r.stop === 0 && r.state.speed < 0.1 && r.pos.z > 43.4 && !this.watched([19, 0, 36.6], [20.4, 0, 36.6], 16), 400); yield* this.lid([19, 0, 36.65], 'lid_hall', [20.4, 0, 36.6]);
    g.input.held.add('ads'); for (let i = 0; i < 4 && !this.t.v.cut.power; i++) { yield* b.look(c, 0.01, 2); yield* b.wait(0.5); g.input.press('fire'); yield* b.wait(0.4); } g.input.held.delete('ads');
    yield* this.away();
  }
  /** From the switchboard back under the floor, wait in the trench until the search has thinned out, then from shadow to shadow to the rope. */
  *away(): G {
    const b = this.b, g = this.g;
    yield* b.to([19, 0, 36.6], { mode: 'crouch' }); yield* this.line([[19, 0, 34], [19, 0, 28], [36.4, 0, 28]]); b.say('under the grating, waiting for them to spread out'); yield* this.under(Math.max(20, Math.min(g.skill.expert ? 265 : 185, 1490 - this.t.v.T)), () => true);
    const out: V3 = [36.2, 0, 28.9]; yield* this.under(0, () => this.dark() > 5 && Math.abs(g.player.pos.x - 36.4) < 0.5 && !this.watched(out, [40.8, 0, 28.9], 15)); yield* this.lid([36, 0, 28], 'lid_jeep', out);
    b.say('out of the trench'); yield* this.shadow([56.3, 0, 54]); yield* b.go([56.4, 0, 54.1], { mode: 'crouch' }); b.failed = null; yield* b.use([56.7, 0.35, 54.9], () => !!g.over, 2.4);
  }
  *home(from: 'hall' | 'house'): G {
    const b = this.b;
    // From the trench: four metres in the open, then the tower's own platform hides him.
    if (from === 'hall') { yield* b.go([20.4, 0, 36.6], { mode: 'crouch' }); return yield* this.away(); } // the whole post is in the yard now: under the floor until they have spread out
    const out: V3 = [36.2, 0, 28.9]; yield* this.line([[44, 0, 28], [36.4, 0, 28]]); yield* b.wait(3); yield* b.wait(() => this.dark() > 6 && !this.watched(out, [40.8, 0, 28.9], 14), 240); yield* this.lid([36, 0, 28], 'lid_jeep', out); yield* this.shadow([56.3, 0, 54]);
    if (b.failed) return; yield* b.go([56.4, 0, 54.1], { mode: 'crouch' }); b.failed = null; yield* b.use([56.7, 0.35, 54.9], () => !!this.g.over, 2.4);
  }
  *careful(): G { /* on Expert a runner looks at the stations after every report: whoever begins with the radar is some fifteen seconds late at the Major's, every time */ if (this.g.skill.expert) return yield* this.major(); yield* this.into(); yield* this.radar(); yield* this.backDown(); yield* this.house(); yield* this.orlov(); yield* this.radio(); yield* this.toTrench(); yield* this.power(); yield* this.home('hall'); }
  *loud(): G { yield* this.into(); yield* this.line([[3.3, 0, 28]]); yield* this.power(); yield* this.b.go([20.4, 0, 36.6], { mode: 'crouch' }); yield* this.b.to([19, 0, 36.6], { mode: 'crouch' }); yield* this.line([[19, 0, 34], [19, 0, 28]]); yield* this.house(); yield* this.orlov(); yield* this.radio(); yield* this.toTrench(); yield* this.line([[10.2, 0, 28]]); yield* this.radar(); yield* this.backDown(); yield* this.home('house'); }
  /** The Major first: no reports, so nobody is ever sent to look. The Expert way. */
  *major(): G { yield* this.into(); yield* this.line([[3.3, 0, 28]]); yield* this.house(); yield* this.orlov(); yield* this.radio(); yield* this.toTrench(); yield* this.line([[10.2, 0, 28]]); yield* this.radar(); yield* this.backDown(); yield* this.power(); yield* this.home('hall'); }
  /** Runs in through the wire, shoots whoever he sees, when he sees him. No counting, no hiding. */
  *reckless(): G {
    const b = this.b, g = this.g; yield* this.line([[4.4, 0, 54], [4.1, 0, 51], [3.5, 0, 48.6]], 'run'); yield* this.line([[3.3, 0, 46.8], [3.3, 0, 38]]); yield* b.climb([5.4, 0, 37.5]); g.input.crouchOn = false;
    const seen = () => g.npcs.filter((n) => n.alive && n.hostile && n.pos.distanceTo(g.player.pos) < 22 && g.level.physics.clear('bullet', g.player.head(), n.head())).sort((x, y) => x.pos.distanceTo(g.player.pos) - y.pos.distanceTo(g.player.pos))[0];
    const way: V3[] = [[7.4, 0, 30.6], [20, 0, 25], [30, 0, 27], [34.6, 0, 19.6], [34.6, 0, 16.4], [40, 0, 11.7], [57.6, 0, 11.7], [57.4, 0, 14], [54.4, 0, 9.6], [57, 0, 9.3]]; for (const p of way) for (let k = 0; k < 9; k++) { yield* b.go(p, { mode: 'run', until: () => !!seen() }); b.failed = null; const n = seen(); if (!n) break; yield* b.shoot(n.id, { part: 'chest', max: 6 }); b.failed = null; }
    yield* this.cabinet('radio', [58.5, 0, 9.3]);
  }
}
