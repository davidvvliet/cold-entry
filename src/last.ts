import * as THREE from 'three';
import type { Game } from './game';
import { settings } from './core/input';
import type { V3 } from './core/mesh';
import type { Npc } from './actors/npc';
import { B } from './actors/charRig';

/** One place, or two: then it goes from the first to the second while the scene lasts. */
export type Way = V3 | [V3, V3];
/** What the last look of a mission does on every step. `t` runs from 0 to its length in seconds. */
export type LastRun = (t: number, dt: number, s: LastLook) => void;
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7]].map((d) => new THREE.Vector3(...d as V3).normalize());
const /** how near to a wall it may come */ GAP = 0.16, low1 = new THREE.Vector3(), d = new THREE.Vector3(), want = new THREE.Vector3(), aim = new THREE.Vector3(), m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

/** The moment between "he has done it" and the report: the player sees what came of it. The world goes on, his hands are empty, nothing can happen to him any more,
 *  and a key or a click ends it. The clock and the report stand still from its first moment. Start it with g.last(). */
export class LastLook {
  t = 0; /** the scene looks from somewhere else than from his eyes */ away = false; cutAt = 0; private was = -1;
  readonly pos = new THREE.Vector3(); readonly rot = new THREE.Quaternion(); fov = settings.fov; private p0 = new THREE.Vector3(); private asked = new THREE.Vector3(); private r0 = new THREE.Quaternion(); private f0 = settings.fov;
  /** a line under the picture, on every difficulty: what somebody says in another language, never what to do */ text = '';
  /** steps on which a wall stopped the camera or refused it a place: must be 0 */ blocked = 0;
  /** out in the open, where the only wall is the edge of the level: it goes through */ open = false;
  constructor(private g: Game, readonly sec: number, private run: LastRun, readonly reason: string) {}
  /** 0 to 1 over the whole scene, gently at both ends */ get k() { const x = Math.min(1, this.t / this.sec); return x * x * (3 - 2 * x); }
  /** Once, `sec` seconds into the scene. */
  at(sec: number, fn: () => void) { if (this.was < sec && this.t >= sec) fn(); }
  /** Look from this place at that one. Call it on every step. The camera goes through no wall: it stops in front of it. A step of more than half a metre is a cut. */
  view(from: Way, to: Way, fov = settings.fov, k = this.k) {
    const on = (w: Way, o: THREE.Vector3) => (Array.isArray(w[0]) ? o.set(...(w as [V3, V3])[0]).lerp(d.set(...(w as [V3, V3])[1]), k) : o.set(...(w as V3))); on(from, want); on(to, aim);
    const ph = this.g.level.physics, L = want.distanceTo(this.pos), cut = !this.away || want.distanceTo(this.asked) > 0.5; let ok = true; /* judged by where it was asked to be: a camera held back by a wall must not jump through it */ this.asked.copy(want);
    if (!this.open && (cut || L > 1e-6)) { if (!cut) { d.subVectors(want, this.pos).divideScalar(L); ok = !ph.ray('move', this.pos, d, L + GAP); } if (ok) ok = !DIRS.some((q) => ph.ray('move', want, q, GAP - 0.02)); }
    if (!ok) { if (!this.blocked++) console.warn(`last look: a wall at ${want.toArray().map((q) => q.toFixed(2))}`); if (!this.away) return; } else this.pos.copy(want);
    if (this.pos.distanceToSquared(aim) > 1e-6) this.rot.setFromRotationMatrix(m.lookAt(this.pos, aim, UP)); this.fov = fov; if (cut && ok) { if (!this.away) this.cutAt = this.t; this.away = true; this.keep(); this.g.pipe.real?.cut(); }
  }
  /** A free place at about `r` metres from this one, from which it can be seen, in front of `yaw` where possible, and rather where it is light. `low`: how much below it should be seen as well. `all`: points of a body of which at least two thirds must be free to see. Null if there is none: then show something else. */
  beside(p: THREE.Vector3, r = 1.9, up = 0.35, yaw?: number, low = 0, all: THREE.Vector3[] = []): V3 | null {
    const ph = this.g.level.physics; let best: V3 | null = null, top = -1; for (const e of [r, r * 0.75, r * 1.3]) for (let i = 0; i < 16; i++) for (const h of [up, up * 0.4, up + 0.35]) {
      const a = i * Math.PI / 8, q = new THREE.Vector3(p.x - Math.sin(a) * e, p.y + h, p.z - Math.cos(a) * e); if (!ph.clear('sight', p, q) || !ph.clear('move', p, q) || DIRS.some((v) => ph.ray('move', q, v, GAP + 0.06))) continue;
      // the realistic furniture can be a little larger than the shape that stops rays: so not from above a table, and with a hand's breadth to spare over its edge
      let free = 0, wide = 0; if (all.length) { const f = ph.floor(q, 0, 3); if (!f || f.y > p.y + 0.15) continue; low1.copy(q).y -= 0.22; for (const w of all) if (ph.clear('sight', d.copy(w).setY(w.y + 0.12), q) && ph.clear('sight', d, low1)) free++; if (free * 3 < all.length * 2) continue;
        // and nothing large beside the line of sight, that would fill half the picture
        for (const s of [-1, 1]) for (const y of [0.1, 0.65]) if (ph.clear('sight', d.set(p.x + Math.cos(a) * s * 0.75, p.y + y, p.z - Math.sin(a) * s * 0.75), q)) wide++; }
      let seen = 0; for (const y of [0.4, 0.8, 1.2]) if (y < low && ph.clear('sight', d.set(p.x, p.y - y, p.z), q)) seen++; const v = 1 + seen * 0.5 + (all.length ? free / all.length * 1.5 + wide * 0.4 : 0) + (yaw === undefined ? 0 : Math.cos(a - yaw) * 1.4) + Math.min(1, this.g.level.brightness(q)) - Math.abs(e - r) * 0.5 - Math.abs(h - up) * 0.4; if (v > top) { top = v; best = [q.x, q.y, q.z]; }
    } return best;
  }
  /** The same for somebody who lies there: head, chest, hips and knees. */
  over(n: Npc, r = 1.9, up = 1.05) { const c = n.model, p = c.chestPos(new THREE.Vector3()); return this.beside(p, r, up, undefined, 0, [c.headPos(new THREE.Vector3()), p, ...[B.hips, B.shinL, B.shinR].map((b) => c.jointPos(b, new THREE.Vector3()))]); }
  /** His own eyes turn to this place. Call it on every step. */
  turn(to: V3, dt: number, quick = 2.4) { const p = this.g.player; p.eye(1, want); d.set(...to).sub(want); const y = Math.atan2(-d.x, -d.z) - p.yaw, s = Math.min(1, dt * quick * Math.min(1, this.t / 0.7)); p.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * s; p.pitch += (Math.atan2(d.y, Math.hypot(d.x, d.z)) - p.pitch) * s; }
  private keep() { this.p0.copy(this.pos); this.r0.copy(this.rot); this.f0 = this.fov; }
  step(dt: number) { this.keep(); this.run(this.t, dt, this); this.was = this.t; this.t += dt; }
  /** Where the camera is between two steps. */
  place(a: number, c: THREE.PerspectiveCamera) { c.position.lerpVectors(this.p0, this.pos, a); c.quaternion.slerpQuaternions(this.r0, this.rot, a); return this.f0 + (this.fov - this.f0) * a; }
}
