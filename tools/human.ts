import * as THREE from 'three';
import { Bot } from '../src/bot';

/**
 * A person's faults for any mission's own robot:   npx tsx tools/sim.ts <mission> --route x --human 1 [--seed n]
 * The robots act on the very step something becomes true, turn at once and walk on a line. A person sees it, understands it and only then moves.
 * `--human k`: k = 1 is an ordinary person, 0.5 a quick one, 1.5 a slow one; everything below grows with it.
 *   - after everything he waited for, before every choke, shot, handle and before he sets off from standing: 0.25 to 0.6 s, one time in twelve another second
 *   - turns at half the robot's speed, steadies longer before a shot, and the shot lies off by about a degree
 *   - walks up to 5 cm beside the point he means
 * His dice are his own, so the guards' evening begins as in the exact game with the same seed. How long he lost is counted in `lost`.
 */
export const lost = { waits: 0, seconds: 0, long: 0, /** times he had to walk round something he ran into */ aside: 0, tight: [] as { t: number; who: string; at: number[]; me: number[]; d: number; /** seconds from the first moment he could see him in his picture or hear his steps to the alarm */ slack: number; /** the same if he had looked everywhere */ looked: number; /** seconds the guard needed */ took: number; why: string }[] };
/** How long before a guard is sure of him he could have known of the guard: in his picture with nothing between, or steps within ten metres on his floor. A break of up to five seconds counts as one. */
function slack(g: Bot['g']) {
  const S = new Map<string, { a: number; la: number; b: number; lb: number; sus: number; mode: string }>(), eye = new THREE.Vector3(), him = new THREE.Vector3(), to = new THREE.Vector3(), fwd = new THREE.Vector3();
  return () => {
    const t = g.time, p = g.player; if (p.dead) return; p.head(eye); g.cam.getWorldDirection(fwd);
    for (const n of g.npcs) {
      if (!n.alive || !n.hostile && !n.d.civilian) continue; const s = S.get(n.id) ?? { a: -1, la: -99, b: -1, lb: -99, sus: -1, mode: n.mode }; S.set(n.id, s); const d = n.pos.distanceTo(p.pos);
      const line = d < 45 && g.level.physics.clear('sight', eye, n.head(him)), steps = d < 10 && Math.abs(n.pos.y - p.pos.y) < 2 && n.state.speed > 0.2, pic = line && to.subVectors(him, eye).normalize().dot(fwd) > 0.6;
      if (pic || steps) { if (t - s.la > 5) s.a = t; s.la = t; } if (line || steps) { if (t - s.lb > 5) s.b = t; s.lb = t; }
      if (n.sus > 0 && s.sus < 0) s.sus = t; if (n.sus <= 0) s.sus = -1;
      if ((n.mode === 'alert' && s.mode !== 'alert' || n.d.civilian && n.mode === 'flee' && s.mode !== 'flee') && n.seesPlayer) lost.tight.push({ t: +t.toFixed(1), who: n.id, at: n.pos.toArray().map((q) => +q.toFixed(1)), me: p.pos.toArray().map((q) => +q.toFixed(1)), d: +d.toFixed(1), slack: t - s.la > 5 ? 0 : +(t - s.a).toFixed(1), looked: t - s.lb > 5 ? 0 : +(t - s.b).toFixed(1), took: s.sus < 0 ? 0 : +(t - s.sus).toFixed(1), why: String((n as unknown as { why?: string }).why ?? '') });
      s.mode = n.mode;
    }
  };
}
export function human(k: number, seed: number) {
  let own = (seed * 7919 + 101) | 0, around = false, steady = false, look: (() => void) | null = null, nth = 0; const die = () => { own = (Math.imul(own, 1103515245) + 12345) & 0x7fffffff; return (own >>> 8) / 8388608; }, slow = () => { const long = die() < 1 / 12, t = (0.25 + die() * 0.35 + (long ? 1 : 0)) * k; lost.waits++; lost.seconds += t; if (long) lost.long++; return t; };
  type Gen = Generator<unknown, unknown, unknown>; type Rest = Generator<unknown, void, unknown>; const P = Bot.prototype as unknown as Record<string, (this: Bot, ...a: never[]) => Gen>, was = { wait: P.wait, to: P.to, use: P.use, shoot: P.shoot, choke: P.choke } as unknown as { wait(this: Bot, t: number | (() => boolean), o?: number): Gen; to(this: Bot, p: unknown, o?: { near?: number }): Gen; use(this: Bot, ...a: unknown[]): Gen; shoot(this: Bot, id: string, o?: { settle?: number }): Gen; choke(this: Bot, id: string, t?: number): Gen };
  const pause = function* (b: Bot, t = slow()): Rest { const g = b.g, t0 = g.time; while (g.time - t0 < t && !g.over) yield; };
  // only what he had to wait for: what is true already he has seen coming
  P.wait = function* (this: Bot, t: number | (() => boolean), o?: number): Gen { if (typeof t === 'number') return yield* was.wait.call(this, t, o); const at = this.g.time, r = yield* was.wait.call(this, t, o); if (this.g.time - at > 0.3 && r) yield* pause(this); return r; } as never;
  P.to = function* (this: Bot, p: unknown, o?: { near?: number }): Gen { const g = this.g; if (g.player.speed < 0.3 && !g.player.hang) yield* pause(this); const v = this.v(p as never).clone(), a = die() * Math.PI * 2, r = die() * 0.05 * k; if (!g.player.inVent) v.add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); const at = g.player.pos.y, done = yield* was.to.call(this, v, o);
    // against a door frame a person takes a step aside and walks round it
    if (!done && !around && !g.player.inVent && this.failed?.startsWith('stuck') && Math.abs(v.y - at) < 1.2) { this.failed = null; this.stuckFor = 0; around = true; lost.aside++; const ok = yield* (this as unknown as { go(p: unknown, o?: unknown): Gen }).go(p, o); around = false; return ok; } return done; } as never;
  P.use = function* (this: Bot, ...a: unknown[]): Gen { yield* pause(this); steady = true; /* he looks until the prompt is there, and keeps it while he holds the key */ try { return yield* was.use.apply(this, a as []); } finally { steady = false; } } as never;
  P.choke = function* (this: Bot, id: string, t?: number): Gen { yield* pause(this); return yield* was.choke.call(this, id, t); } as never;
  P.shoot = function* (this: Bot, id: string, o: { settle?: number } = {}): Gen { yield* pause(this); return yield* was.shoot.call(this, id, { ...o, settle: (o.settle ?? 0.16) + (0.1 + die() * 0.25) * k }); } as never;
  // his aim: the point he looks at lies a little off, new every time he looks anew
  const face = (P as unknown as { face(p: THREE.Vector3): number }).face; let ex = 0, ey = 0, last: Bot | null = null, since = 0; (P as unknown as { face: unknown }).face = function (this: Bot, p: THREE.Vector3) { const g = this.g; if (steady) return face.call(this, p); if (last !== this || g.time - since > 0.6) { const l = Math.sqrt(-2 * Math.log(1 - die() * 0.999)) * 0.014 * k, a = die() * Math.PI * 2; ex = Math.cos(a) * l; ey = Math.sin(a) * l; last = this; since = g.time; } const e = face.call(this, p) as number, q = this as unknown as { yawGoal: number; pitchGoal: number }; q.yawGoal += ex; q.pitchGoal += ey; return Math.max(0, e - Math.abs(ex) - Math.abs(ey)); };
  const tick = P.tick as unknown as (this: Bot, dt: number) => void; (P as unknown as { tick: unknown }).tick = function (this: Bot, dt: number) { this.turn = 7 / (1 + k); tick.call(this, dt); look ??= slack(this.g); if (nth++ % 3 === 0) look(); };
}
