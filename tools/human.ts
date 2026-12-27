import * as THREE from 'three';
import { Bot } from '../src/bot';

/**
 * A person's faults for any mission's own robot:   npx tsx tools/sim.ts <mission> --route x --human 1 [--seed n]
 * The robots act on the very step something becomes true, turn at once and walk on a line. A person sees it, understands it and only then moves.
 * `--human k`: k = 1 is an ordinary person, 0.5 a quick one, 1.5 a slow one; everything below grows with it.
 *   - after everything he waited for, before every choke, shot, handle and before he sets off from standing: 0.25 to 0.6 s, one time in twelve another second
 *   - turns at half the robot's speed, steadies longer before a shot, and the shot lies off by about a degree
 *   - walks up to 12 cm beside the point he means
 * His dice are his own, so the guards' evening begins as in the exact game with the same seed. How long he lost is counted in `lost`.
 */
export const lost = { waits: 0, seconds: 0, long: 0 };
export function human(k: number, seed: number) {
  let own = (seed * 7919 + 101) | 0; const die = () => { own = (Math.imul(own, 1103515245) + 12345) & 0x7fffffff; return (own >>> 8) / 8388608; }, slow = () => { const long = die() < 1 / 12, t = (0.25 + die() * 0.35 + (long ? 1 : 0)) * k; lost.waits++; lost.seconds += t; if (long) lost.long++; return t; };
  type Gen = Generator<unknown, unknown, unknown>; type Rest = Generator<unknown, void, unknown>; const P = Bot.prototype as unknown as Record<string, (this: Bot, ...a: never[]) => Gen>, was = { wait: P.wait, to: P.to, use: P.use, shoot: P.shoot, choke: P.choke } as unknown as { wait(this: Bot, t: number | (() => boolean), o?: number): Gen; to(this: Bot, p: unknown, o?: { near?: number }): Gen; use(this: Bot, ...a: unknown[]): Gen; shoot(this: Bot, id: string, o?: { settle?: number }): Gen; choke(this: Bot, id: string, t?: number): Gen };
  const pause = function* (b: Bot, t = slow()): Rest { const g = b.g, t0 = g.time; while (g.time - t0 < t && !g.over) yield; };
  // only what he had to wait for: what is true already he has seen coming
  P.wait = function* (this: Bot, t: number | (() => boolean), o?: number): Gen { if (typeof t === 'number') return yield* was.wait.call(this, t, o); const at = this.g.time, r = yield* was.wait.call(this, t, o); if (this.g.time - at > 0.3 && r) yield* pause(this); return r; } as never;
  P.to = function* (this: Bot, p: unknown, o?: { near?: number }): Gen { const g = this.g; if (g.player.speed < 0.3 && !g.player.hang) yield* pause(this); const v = this.v(p as never).clone(), a = die() * Math.PI * 2, r = die() * 0.12 * k; if (!g.player.inVent) v.add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); return yield* was.to.call(this, v, o); } as never;
  P.use = function* (this: Bot, ...a: unknown[]): Gen { yield* pause(this); return yield* was.use.apply(this, a as []); } as never;
  P.choke = function* (this: Bot, id: string, t?: number): Gen { yield* pause(this); return yield* was.choke.call(this, id, t); } as never;
  P.shoot = function* (this: Bot, id: string, o: { settle?: number } = {}): Gen { yield* pause(this); return yield* was.shoot.call(this, id, { ...o, settle: (o.settle ?? 0.16) + (0.1 + die() * 0.25) * k }); } as never;
  // his aim: the point he looks at lies a little off, new every time he looks anew
  const face = (P as unknown as { face(p: THREE.Vector3): number }).face; let ex = 0, ey = 0, last: Bot | null = null, since = 0; (P as unknown as { face: unknown }).face = function (this: Bot, p: THREE.Vector3) { const g = this.g; if (last !== this || g.time - since > 0.6) { const l = Math.sqrt(-2 * Math.log(1 - die() * 0.999)) * 0.014 * k, a = die() * Math.PI * 2; ex = Math.cos(a) * l; ey = Math.sin(a) * l; last = this; since = g.time; } const e = face.call(this, p) as number, q = this as unknown as { yawGoal: number; pitchGoal: number }; q.yawGoal += ex; q.pitchGoal += ey; return Math.max(0, e - Math.abs(ex) - Math.abs(ey)); };
  const tick = P.tick as unknown as (this: Bot, dt: number) => void; (P as unknown as { tick: unknown }).tick = function (this: Bot, dt: number) { this.turn = 7 / (1 + k); tick.call(this, dt); };
}
