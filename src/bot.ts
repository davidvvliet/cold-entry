import * as THREE from 'three';
import type { Game } from './game';
import { DT } from './game';
import type { V3 } from './core/mesh';
import type { Npc } from './actors/npc';

type P = V3 | string | THREE.Vector3;
type Gen = Generator<unknown, unknown, unknown>;
/**
 * Plays with the same inputs a person has: stick, mouse, buttons. It cannot teleport, see through walls or edit state.
 * Missions export `bot(g, b)` as a generator: `yield* b.go('mark')`, `yield* b.shoot('weiss')`.
 */
export class Bot {
  log: string[] = []; private yawGoal: number | null = null; private pitchGoal = 0; turn = 7; stuckFor = 0; failed: string | null = null;
  constructor(public g: Game) {}
  say(s: string) { this.log.push(`${this.g.time.toFixed(1)}s ${s}`); }
  v(p: P): THREE.Vector3 { return p instanceof THREE.Vector3 ? p : this.g.where(p as string | V3); }
  private aim(dt: number) { if (this.yawGoal === null) return; const pl = this.g.player, d = Math.atan2(Math.sin(this.yawGoal - pl.yaw), Math.cos(this.yawGoal - pl.yaw)), m = this.turn * dt; pl.yaw += Math.max(-m, Math.min(m, d * Math.min(1, dt * 14))); const e = this.pitchGoal - pl.pitch; pl.pitch += Math.max(-m, Math.min(m, e * Math.min(1, dt * 14))); }
  private face(p: THREE.Vector3) { const e = this.g.player.head(new THREE.Vector3()), dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z; this.yawGoal = Math.atan2(-dx, -dz); this.pitchGoal = Math.max(-1.5, Math.min(1.5, Math.atan2(dy, Math.hypot(dx, dz)))); return Math.abs(Math.atan2(Math.sin(this.yawGoal - this.g.player.yaw), Math.cos(this.yawGoal - this.g.player.yaw))) + Math.abs(this.pitchGoal - this.g.player.pitch); }
  private steer(dx: number, dz: number, k = 1) { const y = this.g.player.yaw, L = Math.hypot(dx, dz) || 1, x = dx / L, z = dz / L; this.g.input.script = { f: (-Math.sin(y) * x - Math.cos(y) * z) * k, s: (Math.cos(y) * x - Math.sin(y) * z) * k }; }
  hold(a: 'walk' | 'crouch' | 'ads' | 'fire' | 'use' | 'leanL' | 'leanR' | 'reload', on: boolean) { if (on) this.g.input.held.add(a); else this.g.input.held.delete(a); }
  stop() { this.g.input.script = { f: 0, s: 0 }; }
  /** Straight line to a point: works in ducts too. mode: run | walk (silent) | crouch. */
  *to(p: P, o: { mode?: 'run' | 'walk' | 'crouch'; near?: number; look?: P; until?: () => boolean; timeout?: number } = {}): Gen {
    const t = this.v(p).clone(), pl = this.g.player; this.hold('walk', (o.mode ?? 'walk') === 'walk' || o.mode === 'crouch'); this.g.input.crouchOn = o.mode === 'crouch'; let last = pl.pos.clone(), lt = this.g.time; const t0 = this.g.time;
    for (;;) { const dx = t.x - pl.pos.x, dz = t.z - pl.pos.z, L = Math.hypot(dx, dz); if (L < (o.near ?? 0.22) || o.until?.()) break; if (o.look) this.face(this.v(o.look)); else if (L > 0.4) { this.yawGoal = Math.atan2(-dx, -dz); this.pitchGoal = -0.05; } this.steer(dx, dz, Math.min(1, L * 3 + 0.25)); if (this.g.time - lt > 1.2) { if (last.distanceTo(pl.pos) < 0.08 && !pl.mantle) { this.stuckFor++; if (this.stuckFor > 4) { this.failed = `stuck at ${pl.pos.toArray().map((x) => x.toFixed(2))} going to ${t.toArray().map((x) => x.toFixed(2))}`; this.stop(); return false; } } else this.stuckFor = 0; last = pl.pos.clone(); lt = this.g.time; } if (this.g.time - t0 > (o.timeout ?? 60)) { this.failed = `timeout going to ${t.toArray()}`; this.stop(); return false; } yield; }
    this.stop(); return true;
  }
  /** Walk the guards' route network, opening doors on the way. */
  *go(p: P, o: Parameters<Bot['to']>[1] = {}): Gen {
    const g = this.g, path = g.level.nav.path(g.player.pos, this.v(p)); if (!path) { this.failed = `no route to ${JSON.stringify(p)}`; return false; }
    for (let i = 1; i < path.length; i++) { const q = path[i]; for (const d of g.level.doors) { const c = d.d.pos, near = segDist(g.player.pos, q, c); if (near < 0.5 && Math.abs(c[1] - g.player.pos.y) < 1.2 && d.target < 0.5) { const n = d.d.axis === 'x' ? [0, Math.sign(g.player.pos.z - c[2])] : [Math.sign(g.player.pos.x - c[0]), 0]; yield* this.to([c[0] + n[0] * 0.95, c[1], c[2] + n[1] * 0.95], o); yield* this.use([c[0], c[1] + 1.1, c[2]], () => d.target > 0.5); yield* this.wait(0.5); yield* this.to([c[0] - n[0] * 0.9, c[1], c[2] - n[1] * 0.9], o); } } const ok = yield* this.to(q, { ...o, near: i < path.length - 1 ? 0.35 : o.near }); if (!ok || o.until?.()) return ok; }
    return true;
  }
  *look(p: P, tol = 0.02, timeout = 3): Gen { const t0 = this.g.time; while (this.face(this.v(p)) > tol && this.g.time - t0 < timeout) yield; return true; }
  *wait(t: number | (() => boolean), timeout = 90): Gen { const g = this.g, t0 = g.time; if (typeof t === 'number') { while (g.time - t0 < t) yield; return true; } while (!t()) { if (g.time - t0 > timeout) { this.failed = 'waited too long for ' + t.toString().slice(0, 120); return false; } yield; } return true; }
  /** Look at something and press or hold F until `done`. */
  *use(p: P, done?: () => boolean, hold = 0, timeout = 8): Gen { const g = this.g; yield* this.look(p, 0.05); yield* this.wait(0.1); const t0 = g.time; if (done?.()) return true; do { this.face(this.v(p)); g.input.press('use'); this.hold('use', true); const t1 = g.time; while (g.time - t1 < Math.max(0.12, hold + 0.15)) { this.face(this.v(p)); yield; } this.hold('use', false); yield* this.wait(0.12); if (!done || done()) return true; } while (g.time - t0 < timeout); this.failed = `could not use ${JSON.stringify(p)} from ${g.player.pos.toArray().map((x) => x.toFixed(2))}`; return false; }
  *press(a: 'takedown' | 'throw' | 'jump' | 'reload' | 'rack' | 'lock' | 'notebook'): Gen { this.g.input.press(a); yield* this.wait(0.05); return true; }
  *climb(p: P, o: Parameters<Bot['to']>[1] = {}): Gen { const g = this.g, t = this.v(p); yield* this.look([t.x, g.player.pos.y + 1.2, t.z]); const t0 = g.time; while (g.time - t0 < 6) { this.face(new THREE.Vector3(t.x, g.player.pos.y + 1.2, t.z)); const dx = t.x - g.player.pos.x, dz = t.z - g.player.pos.z; this.steer(dx, dz); if (!g.player.mantle) g.input.press('jump'); yield* this.wait(0.12); if (g.player.mantle) { while (g.player.mantle) yield; break; } } g.input.crouchOn = true; yield* this.to(t, { mode: 'crouch', ...o }); return true; }
  /** Hand over hand to a height, on rungs he already holds. */
  *rungs(y: number, o: { quiet?: boolean; timeout?: number } = {}): Gen { const g = this.g, pl = g.player, t0 = g.time; this.hold('walk', o.quiet !== false); this.pitchGoal = 0; while (pl.hang && Math.abs(pl.pos.y - y) > 0.05) { g.input.script = { f: pl.hang.key !== null ? 0 : pl.pos.y < y ? 1 : -1, s: 0 }; if (g.time - t0 > (o.timeout ?? 40)) { this.failed = `rungs: at ${pl.pos.y.toFixed(2)}, not ${y}`; break; } yield; } this.stop(); yield; return !this.failed; }
  /** Says what a shot that hit nobody ran into, so that a log shows whether a player would have missed too. */
  private miss(id: string, tp: THREE.Vector3) { const g = this.g, o = g.player.head(), d = tp.clone().sub(o), L = d.length(), h = g.level.physics.ray('bullet', o, d.normalize(), L); const f = (v: THREE.Vector3) => v.toArray().map((x) => x.toFixed(2)).join(','); this.say(`missed ${id} (head ${f(tp)}, eye ${f(o)}): ${h ? `${h.surface} in the way at ${f(h.point)}, ${(L - h.t).toFixed(2)} m before him` : 'nothing in the way'}`); }
  /** Aim down the sights at the head and fire until he is down, clearing stoppages like a person would. */
  *shoot(id: string, o: { part?: 'head' | 'chest'; max?: number; when?: () => boolean; settle?: number } = {}): Gen {
    const g = this.g, n = g.get(id) as Npc; if (!n || n.dead) return true; this.stop(); this.hold('ads', true); const tp = new THREE.Vector3(); let shots = 0, still = 0; const t0 = g.time; const aim = () => { if (o.part === 'chest') n.model.chestPos(tp); else n.model.headPos(tp); const e = this.face(tp); const a = g.pistol.aimOffset; if (this.yawGoal !== null) { this.yawGoal -= a.yaw + g.pistol.viewPunch.yaw; this.pitchGoal -= a.pitch + g.pistol.viewPunch.pitch; } return e; };
    while (!n.dead && shots < (o.max ?? 8) && g.time - t0 < 25) { const e = aim(); still = e < 0.03 && g.pistol.ads > 0.95 ? still + DT * 2 : 0; if (o.when && !o.when()) { yield; continue; } if (still > (o.settle ?? 0.16)) { const before = g.stats.shots, hits = g.stats.hits; g.input.press('fire'); yield; yield; this.hold('fire', false); if (g.stats.shots > before && g.stats.hits === hits) this.miss(id, tp); const t1 = g.time; while (g.time - t1 < 0.28) { aim(); yield; } if (g.stats.shots === before) { this.say('gun did not fire: ' + g.pistol.state); g.input.press(g.pistol.state === 'empty' ? 'reload' : 'rack'); yield* this.wait(g.pistol.state === 'empty' ? 2.4 : 0.8); } else shots++; still = 0; } yield; }
    this.hold('ads', false); this.say(`${n.dead ? 'killed' : 'FAILED to kill'} ${id} with ${shots} shots at ${g.player.pos.distanceTo(n.pos).toFixed(1)} m`); if (!n.dead) this.failed = 'could not kill ' + id; return n.dead;
  }
  /** Come up behind him and choke him out. */
  *choke(id: string, timeout = 40): Gen { const g = this.g, n = g.get(id)!; const t0 = g.time; this.hold('walk', true); while (!n.dead && g.time - t0 < timeout) { const bx = n.pos.x + Math.sin(n.yaw) * 0.75, bz = n.pos.z + Math.cos(n.yaw) * 0.75, dx = bx - g.player.pos.x, dz = bz - g.player.pos.z; this.face(new THREE.Vector3(n.pos.x, n.pos.y + 1.2, n.pos.z)); if (Math.hypot(dx, dz) > 0.12) this.steer(dx, dz); else this.stop(); if (g.takedownTarget() === n) { g.input.press('takedown'); yield* this.wait(1.1); break; } yield; } this.stop(); this.say(`${n.dead ? 'choked' : 'FAILED to choke'} ${id}`); if (!n.dead) this.failed = 'could not choke ' + id; return n.dead; }
  /** Drag the nearest body to a point and drop it. */
  *drag(id: string, to: P): Gen { const g = this.g, n = g.get(id)!; yield* this.wait(2.2); /* let him fall first */ yield* this.use(n.model.chestPos(new THREE.Vector3()), () => g.drag === n); yield* this.go(to, { mode: 'walk' }); g.input.press('use'); yield* this.wait(0.3); return true; }
  /** Drive a whole mission; one call per simulation tick. */
  tick(dt: number) { this.aim(dt); }
}
function segDist(a: THREE.Vector3, b: THREE.Vector3, p: V3) { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a.x) * dx + (p[2] - a.z) * dz) / L)); return Math.hypot(a.x + dx * t - p[0], a.z + dz * t - p[2]); }

/** Run the mission's own bot script to the end. `shot` is called every `every` seconds for film strips. */
export async function playthrough(g: Game, o: { max?: number; every?: number; shot?: (label: string) => Promise<void>; /** draw all along, seven or eight pictures a second: smoke ages and the eye opens only while one draws. Waits for the card */ live?: () => Promise<void> } = {}) {
  const b = new Bot(g), it = g.mission.bot!(g, b) as Gen; g.silent = true; let nextShot = 0, n = 0, finished = false; const max = o.max ?? 900;
  g.on('notice', (x) => b.say(`noticed by ${(x as Npc).id} sus ${(x as Npc).sus.toFixed(2)} at ${g.player.pos.toArray().map((q) => q.toFixed(1))}`)); g.on('spotted', (x) => b.say(`SPOTTED by ${(x as Npc).id}`)); g.on('alarm', (x) => b.say(`ALARM ${x}`)); g.on('objective', (x) => b.say(`objective ${x}`)); g.on('kill', (x) => b.say(`${(x as Npc).id} dead (${(x as Npc).deathBy})`));
  while ((g.time < max || g.ending) && !b.failed) { if (!finished && !g.ending) { finished = !!it.next().done; b.tick(DT * 2); } g.step(DT); g.step(DT); for (const q of g.npcs) if ((n & 3) === 0) { q.sync(1); q.model.update(DT * 8, q.state); } if ((n++ & 3) === 0) g.view.update(DT * 8, g.pistol, { speed: g.player.speed, crouched: false, grounded: true, lean: 0, lookDX: 0, lookDY: 0, busy: false, cold: 0, dirt: 0, expert: false } as never, { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(0, 1, 0), flash: 0 }); if (g.over && g.overT > 0.5) break; if (finished && !g.done && g.time > (fin ||= g.time) + 6) { b.failed = 'script ended without finishing the mission'; } if (o.live && (n & 3) === 0) { if (!g.over && !g.ending) (g as unknown as { pipe: { fade: number } }).pipe.fade = 1; g.silent = false; g.draw(DT * 8, 1); g.silent = true; if ((n & 15) === 0) await o.live(); } if (o.shot && g.time >= nextShot) { nextShot = g.time + (o.every ?? 10); g.silent = false; if (!g.over && !g.ending) (g as unknown as { pipe: { fade: number } }).pipe.fade = 1; /* in play the page itself brings the picture back out of black (main.ts); nobody does it here */ g.draw(1 / 60, 1); { const c = g.cam, y = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'), D = 180 / Math.PI; await o.shot(`${g.time.toFixed(0)}s  ${c.position.x.toFixed(2)},${c.position.y.toFixed(2)},${c.position.z.toFixed(2)},${(y.y * D).toFixed(0)},${(y.x * D).toFixed(0)}`); /* the place as hd-shot.mjs takes it */ } g.silent = true; } if ((n & 1023) === 0) await new Promise((r) => setTimeout(r)); }
  g.silent = false; return { won: !!g.over?.won, reason: g.over?.reason ?? b.failed ?? 'time ran out', time: g.over ? g.stats.time : g.time, ...(g.ending ? { last: `${g.ending.t.toFixed(1)} s, ${g.ending.away ? 'another place' : 'his eyes'}, ${g.ending.blocked} steps against a wall` } : {}), stats: g.stats, log: b.log, objectives: g.objectives.map((q) => `${q.done ? 'x' : ' '} ${q.text}`) };
}
let fin = 0;
