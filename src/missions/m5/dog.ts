import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder, type V3 } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { setProbe, type Probe, type PsMaterial } from '../../core/psmaterial';
import type { Npc } from '../../actors/npc';
import type { HoundPose } from '../../actors/hdHound';

/** King Aurel's wolfhound: keeps to his master's heel, lies down when he settles, and does not like strangers. */
export class Hound {
  root = new THREE.Group(); private body: THREE.Group; private neck: THREE.Group; private tail: THREE.Group; private legs: THREE.Group[] = []; private mats: PsMaterial[] = [];
  pos = new THREE.Vector3(); yaw = 0; private trail: THREE.Vector3[] = []; private down = 0; private ph = 0; private speed = 0; private t = 0; private look = 0;
  private growl = 0; private cool = 0; calmUntil = -1; probe: Probe | undefined; still = 0; eating = false;
  constructor(private g: Game, public master: Npc | null, at: THREE.Vector3, private onBark: () => void) {
    const mk = (fn: (b: MeshBuilder) => void, p: [number, number, number], to: THREE.Object3D) => { const b = new MeshBuilder(); fn(b); const o = toDynamic(b); o.position.set(...p); to.add(o); this.mats.push(...(o.userData.mats as PsMaterial[])); return o; };
    const F = 'fur', BALL = [-90, -60, -30, 0, 30, 60, 90].map((d) => d * Math.PI / 180);
    // hip, shoulder and skull: balls drawn as tubes along the bone, so that the coat's picture keeps its size and direction (on a sphere it is repeated until it looks studded)
    const ham = (b: MeshBuilder, [rx, ry, rz]: V3, at: V3) => { b.push(at, [0, 0, 0], [rx / rz, 1, 1]); const uv = b.part(F).uv, n = uv.length; b.tube(F, BALL.map((q): V3 => [0, -Math.sin(q) * ry, 0]), BALL.map((q) => Math.max(0.001, Math.cos(q)) * rz), { seg: 8 }); for (let i = n + 1; i < uv.length; i += 2) uv[i] += 0.3; /* past the picture's dark corner */ b.pop(); };
    this.body = mk((b) => { b.tube(F, [[0, 0.02, 0.44], [0, 0.03, 0.34], [0, 0, 0.12], [0, -0.03, -0.14], [0, 0, -0.32], [0, 0.03, -0.42]], [0.07, 0.12, 0.115, 0.16, 0.145, 0.07], { seg: 9 }); ham(b, [0.075, 0.13, 0.11], [-0.09, -0.06, 0.32]); ham(b, [0.075, 0.13, 0.11], [0.09, -0.06, 0.32]); ham(b, [0.065, 0.13, 0.09], [-0.1, -0.05, -0.28]); ham(b, [0.065, 0.13, 0.09], [0.1, -0.05, -0.28]); }, [0, 0.72, 0], this.root);
    this.neck = mk((b) => { b.tube(F, [[0, -0.05, 0.08], [0, 0.1, -0.06], [0, 0.24, -0.16]], [0.12, 0.095, 0.075], { seg: 8 }); b.tube(F, BALL.map((q): V3 => [0, 0.28, -0.2 - Math.sin(q) * 0.1]), BALL.map((q) => Math.max(0.001, Math.cos(q)) * 0.075), { seg: 8 }); b.tube(F, [[0, 0.265, -0.26], [0, 0.25, -0.36], [0, 0.245, -0.42]], [0.052, 0.042, 0.032], { seg: 7 }); b.sphere('hull_black', 0.018, [0, 0.262, -0.445], { seg: 5, rings: 3 }); for (const s of [-1, 1]) { b.sphere('hull_black#spec0.6', 0.011, [s * 0.047, 0.305, -0.265], { seg: 5, rings: 3 }); b.tri(F + '#two', [s * 0.03, 0.34, -0.17], [s * 0.075, 0.32, -0.17], [s * 0.09, 0.24, -0.13]); } b.tube('leather_brown', Array.from({ length: 9 }, (_, i) => [Math.cos(i / 4 * Math.PI) * 0.1, 0.11 + Math.sin(i / 4 * Math.PI) * 0.03, -0.07 + Math.sin(i / 4 * Math.PI) * 0.09] as [number, number, number]), 0.013, { seg: 4 }); }, [0, 0.06, -0.38], this.body);
    this.tail = mk((b) => b.tube(F, [[0, 0, 0], [0, -0.14, 0.1], [0, -0.32, 0.15], [0, -0.42, 0.24]], [0.03, 0.028, 0.024, 0.008], { seg: 5 }), [0, 0.05, 0.44], this.body);
    for (const [x, z, f] of [[-0.1, -0.29, 1], [0.1, -0.29, 1], [-0.1, 0.33, 0], [0.1, 0.33, 0]]) this.legs.push(mk((b) => { b.tube(F, f ? [[0, 0, 0], [0, -0.24, 0.05], [0, -0.42, 0], [0, -0.58, 0]] : [[0, 0, 0], [0, -0.22, -0.07], [0, -0.4, 0.1], [0, -0.58, 0.02]], [0.055, 0.036, 0.024, 0.024], { seg: 6 }); b.sphere(F, [0.036, 0.025, 0.055], [0, -0.63, f ? -0.02 : 0], { seg: 6, rings: 4 }); }, [x, -0.07, z], this.body));
    this.root.userData.hound = this.pose = { ph: 0, w: 0, run: 0, k: 0, eat: false, body: this.body, neck: this.neck, tail: this.tail, mat: this.mats[0] as unknown as THREE.Material };
    this.pos.copy(at); this.root.position.copy(at); g.level.scene.add(this.root);
  }
  /** for the realistic one, src/actors/hdHound.ts */ private pose: HoundPose;
  private wake: THREE.Vector3[] | null = null;
  /** Not allowed up to the altar: he waits inside the chapel door until his master comes back. */
  private stays(q: THREE.Vector3) { return q.y > 7 && q.y < 12 && q.z < -19.5 && this.pos.z < -17.2 && this.pos.distanceTo(q) < 9 || q.y > 7 && q.y < 12 && q.z < -19.5 && this.pos.z < -18.6; }
  /** One simulation tick. */
  step(dt: number) {
    const g = this.g, m = this.master; this.t += dt; this.cool -= dt; let goal: THREE.Vector3 | null = null, sp = 0;
    if (m && !m.alive) { // he goes to his master and stays there
      if (!this.wake) { this.wake = this.g.level.nav.path(this.pos, m.pos) ?? [m.pos.clone()]; } while (this.wake.length && Math.hypot(this.wake[0].x - this.pos.x, this.wake[0].z - this.pos.z) < 0.3) this.wake.shift(); if (this.wake.length && Math.hypot(m.pos.x - this.pos.x, m.pos.z - this.pos.z) > 0.8) { goal = this.wake[0]; sp = 1.5; }
    } else if (m && !this.eating) {
      if (this.stays(m.pos)) { this.trail.length = 0; } else {
        const l = this.trail[this.trail.length - 1]; if (!l || l.distanceTo(m.pos) > 0.3) { this.trail.push(m.pos.clone()); if (this.trail.length > 300) this.trail.shift(); }
      }
      if (this.pos.distanceTo(m.pos) < 1.2) this.trail.length = 0;
      while (this.trail.length > 4 && Math.hypot(this.trail[0].x - this.pos.x, this.trail[0].z - this.pos.z) < 0.35) this.trail.shift();
      const left = this.trail.length * 0.3; if (left > 1.35 && this.pos.distanceTo(m.pos) > 1.15) { goal = this.trail[0]; sp = Math.min(3.2, 0.9 + left * 0.38); }
      if (this.pos.distanceTo(m.pos) > 14 && this.trail.length > 200) this.trail.splice(0, 60);
    }
    this.speed += ((goal ? sp : 0) - this.speed) * Math.min(1, dt * 5);
    if (goal) { const dx = goal.x - this.pos.x, dz = goal.z - this.pos.z, L = Math.hypot(dx, dz) || 1, s = Math.min(L, this.speed * dt); this.pos.x += dx / L * s; this.pos.z += dz / L * s; const a = Math.atan2(-dx, -dz), d = Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)); this.yaw += d * Math.min(1, dt * 6); this.still = 0; if (Math.abs(goal.y - this.pos.y) > 1.6) this.pos.y = goal.y; } else this.still += dt;
    const f = g.level.physics.floor(this.pos, 0.32, 0.9); if (f) this.pos.y += (f.y - this.pos.y) * Math.min(1, dt * 14);
    // nose and ears
    const p = g.player, d = p.pos.distanceTo(this.pos); let sense = 0;
    if (!p.dead && (!m || m.alive) && d < 5 && g.time > this.calmUntil && Math.abs(p.pos.y - this.pos.y) < 2) { const see = g.level.physics.clear('sight', new THREE.Vector3(this.pos.x, this.pos.y + 0.75, this.pos.z), p.chest(new THREE.Vector3())), quiet = p.speed < 1.1 ? 0.72 : 1; if ((see && d < 4.4 * quiet) || (d < 1.5 && see)) sense = 1; }
    this.growl = Math.max(0, Math.min(1, this.growl + dt * (sense ? 0.62 : -0.5))); this.look += ((sense ? 1 : 0) - this.look) * Math.min(1, dt * 5);
    if (sense && this.growl > 0.35 && !this.warned) { this.warned = true; g.sound('metal_groan', this.pos, 0.22, { rate: 1.7, bus: 'voice', ref: 1.5 }); } if (!sense && this.growl < 0.1) this.warned = false;
    if (this.growl >= 1 && this.cool <= 0) { this.cool = 5; this.growl = 0.4; g.sound('dog_bark_far', this.pos.clone().setY(this.pos.y + 0.8), 1, { bus: 'voice', ref: 5 }); g.noise(this.pos.clone().setY(this.pos.y + 0.6), 13, 'odd', m ?? undefined); this.onBark(); }
  }
  warned = false;
  draw(dt: number) {
    const lie = this.still > 4 && this.look < 0.3 ? 1 : 0; this.down += (lie - this.down) * Math.min(1, dt * 1.6); this.ph += dt * this.speed * 5.2; const w = Math.min(1, this.speed / 1.0), run = Math.max(0, Math.min(1, (this.speed - 1.7) / 1)), k = this.down;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; this.body.position.y = 0.72 - k * 0.5 + Math.abs(Math.sin(this.ph)) * 0.025 * w + Math.sin(this.t * 1.6) * 0.004; this.body.rotation.z = k * 0.12;
    Object.assign(this.pose, { ph: this.ph, w, run, k, eat: this.eating });
    this.legs.forEach((l, i) => { const off = [0, Math.PI, Math.PI * 0.9, -Math.PI * 0.1][i]; l.rotation.x = Math.sin(this.ph + off) * (0.42 + run * 0.25) * w * (1 - k) + k * (i < 2 ? 1.45 : 1.25); l.position.y = -0.07 + k * -0.03; });
    this.neck.rotation.x = k * -0.12 + Math.sin(this.t * 0.7) * 0.05 + this.look * 0.12 + (this.eating ? -1.0 : 0); const p = this.g.player.pos, a = Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)) - this.yaw; this.neck.rotation.y = Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)))) * this.look + Math.sin(this.t * 0.31) * 0.25 * (1 - this.look); this.tail.rotation.x = -this.look * 0.5 + k * 0.4; this.tail.rotation.z = Math.sin(this.t * 3) * 0.12 * w;
    this.root.visible = this.pos.distanceTo(p) < 60; this.probe = this.g.level.probe(new THREE.Vector3(this.pos.x, this.pos.y + 0.7, this.pos.z), this.probe); setProbe(this.mats, this.probe);
  }
}
