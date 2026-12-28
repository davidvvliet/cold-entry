import * as THREE from 'three';
import type { Level } from '../world/level';
import type { ClimbDef } from '../world/builder';
import type { Surface } from '../core/mesh';

export const R = 0.28, STAND = 1.78, CROUCH = 0.92;
const REACH: [number[], number[]][] = [[[0.62, 0.78], [0]], [[0.5, 0.4], [0]], [[0.62, 0.5, 0.4], [0.16, -0.16, 0.3, -0.3]]];
/** Speed on leaving a climb, and the part of its time in which he moves forward. */
const EXIT = 1.5, FORE = 0.7, ease = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
const NOISE: Partial<Record<Surface, number>> = { carpet: 0.5, fabric: 0.5, metal: 1.5, snow: 0.75, gravel: 1.35, tile: 1.1, wood: 1.05, grass: 0.6, dirt: 0.65, water: 1.4, ice: 0.9 };
export interface MoveCmd { f: number; s: number; walk: boolean; crouch: boolean; jump: boolean; lean: number; ads: boolean; slow: number }
export type PlayerEvent = { type: 'step'; surface: Surface; soft: boolean; vent: boolean; loud: number } | { type: 'land'; speed: number; surface: Surface } | { type: 'jump' } | { type: 'mantle'; dur: number; over: boolean; rise: number };

export class Player {
  pos = new THREE.Vector3(); prev = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0; pitch = 0;
  crouchT = 0; prevCrouch = 0; lean = 0; prevLean = 0; grounded = true; surface: Surface = 'concrete'; inVent = false; speed = 0; eyeLag = 0; prevEyeLag = 0; private lagV = 0;
  dist = 0; foot = 0; events: PlayerEvent[] = []; hp = 1; hurtT = 0; dead = false; still = 0; /** how long he has been walking against something */ pushT = 0;
  /** Pulling himself up: from, the top of the edge, and through a window also the floor behind it. */
  mantle: { from: THREE.Vector3; to: THREE.Vector3; over?: THREE.Vector3 | null; t: number; dur: number; low?: number; /** missing: moved by a script, up a ladder, and he stands still at the end */ slope?: number; /** share of the way per whole duration he already has when it begins: no stop before a swing */ enter?: number; /** carried by something: he is where `to` is, until whoever set it takes it away */ held?: boolean } | null = null; mustCrouch = false; private onSill = false; private easy = 0;
  private air = 0;
  /** Hanging on rungs. `key`: the direction kept while W stays down after he stepped on, 0 until he lets go of the key once: on stepping on, and at a way out. */
  hang: { c: ClimbDef; y: number; v: number; key: 0 | -1 | null; way: number; /** which way the stick was pushed when `key` was set */ was: number } | null = null; private off = false; private rung = 0;
  constructor(private level: Level) {}
  place(p: { x: number; y: number; z: number }, yaw: number) { this.pos.set(p.x, p.y + 0.02, p.z); this.prev.copy(this.pos); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.eyeLag = this.prevEyeLag = this.lagV = 0; this.mantle = null; this.hang = null; this.off = false; this.onSill = false; this.easy = 0; if (this.level.physics.overlaps(this.pos, R - 0.02, STAND, 0.2)) this.crouchT = this.prevCrouch = 1; /* put back under a low ceiling: standing up there would push him out through it */ }
  /** 0..1: flat on his belly, set by a mission where a crawl is too low for hands and knees. */ flat = 0;
  get height() { return STAND + (CROUCH - STAND) * this.crouchT - 0.42 * this.flat; }
  eyeHeight(c = this.crouchT) { return 1.65 + (0.78 - 1.65) * (c * c * (3 - 2 * c)) - 0.36 * this.flat; }
  /** Interpolated eye. */
  eye(a: number, out: THREE.Vector3) {
    out.lerpVectors(this.prev, this.pos, a); const c = this.prevCrouch + (this.crouchT - this.prevCrouch) * a, l = this.prevLean + (this.lean - this.prevLean) * a;
    out.y += this.eyeHeight(c) + this.prevEyeLag + (this.eyeLag - this.prevEyeLag) * a - Math.abs(l) * 0.07; out.x += Math.cos(this.yaw) * l * 0.42; out.z += -Math.sin(this.yaw) * l * 0.42; return out;
  }
  head(out = new THREE.Vector3()) { return this.eye(1, out); }
  chest(out = new THREE.Vector3()) { return out.copy(this.pos).setY(this.pos.y + this.height * 0.62); }

  /** How far he can lean to this side before his head comes within 20 cm of anything, not only of what is level with his eyes: bumpers, mirrors, shelves. */
  private leanRoom(side: number, max: number) {
    const free = (l: number) => { const k = side * l * 0.42; hd.set(this.pos.x + Math.cos(this.yaw) * k, this.pos.y + this.eyeHeight() - l * 0.07 - HEAD, this.pos.z - Math.sin(this.yaw) * k); return !this.level.physics.overlaps(hd, HEAD, 0, 0); };
    let a = 0, b = max; const n = Math.max(1, Math.ceil(max / 0.2)); for (let i = 1; i <= n; i++) { const l = max * i / n; if (!free(l)) { b = l; break; } a = l; if (i === n) return max; }
    for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (free(m)) a = m; else b = m; } return a;
  }
  private stepT = 0;
  step(dt: number, m: MoveCmd): void {
    const ph = this.level.physics; this.prev.copy(this.pos); this.prevCrouch = this.crouchT; this.prevLean = this.lean; this.prevEyeLag = this.eyeLag;
    if (this.dead) return this.deadStep(dt);
    if (this.mantle) { this.reach(m); return this.climb(dt); }
    this.reach(m); if (this.hang || this.grab(m)) return this.mantle ? this.climb(dt) : this.rungs(dt, m);
    // stance
    const want = m.crouch || this.mustCrouch; let c = this.crouchT + (want ? 1 : -1) * dt * (want ? 6.5 : this.easy > 0 ? 2.4 : 5); c = Math.max(0, Math.min(1, c)); this.easy -= dt;
    // off a window sill: he straightens up once he is down, not with his head in the lintel
    if (this.onSill) { if (this.grounded && this.crouchT < 0.05) this.onSill = false; else if (!this.grounded) { c = Math.max(c, this.crouchT); this.easy = 0.4; } }
    if (c < this.crouchT && ph.overlaps(this.pos, R - 0.02, STAND + (CROUCH - STAND) * c, 0.2)) c = this.crouchT; this.crouchT = c;
    const v = this.level.volAt(tmp.set(this.pos.x, this.pos.y + 0.4, this.pos.z)); this.inVent = v?.o.space === 'vent';
    // lean, limited by walls
    let L = m.lean * (1 - this.crouchT * 0.25); if (this.inVent) L = 0;
    if (L) { tmp.copy(this.pos).setY(this.pos.y + this.eyeHeight()); dir.set(Math.cos(this.yaw) * Math.sign(L), 0, -Math.sin(this.yaw) * Math.sign(L)); const h = ph.ray('move', tmp, dir, 0.42 + 0.22); if (h) L = Math.sign(L) * Math.max(0, Math.min(Math.abs(L), (h.t - 0.22) / 0.42)); }
    const asked = Math.abs(L); if (L) L = Math.sign(L) * this.leanRoom(Math.sign(L), Math.max(asked, Math.abs(this.lean)));
    if (Math.abs(L) > asked) L = Math.sign(L) * asked; const tight = Math.abs(this.lean) > Math.abs(L) + 0.02 && m.lean !== 0;
    this.lean += (L - this.lean) * Math.min(1, dt * (tight ? 30 : 11));
    // wish velocity
    const max = (this.inVent ? 1.35 : this.crouchT > 0.5 ? (m.walk ? 1.0 : 1.75) : m.walk ? 1.75 : 4.3) * (m.ads ? 0.62 : 1) * (Math.abs(this.lean) > 0.2 ? 0.6 : 1) * m.slow * (m.f < -0.1 ? 0.82 : 1);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), wx = (-sy * m.f + cy * m.s) * max, wz = (-cy * m.f - sy * m.s) * max;
    if (this.grounded) {
      const sp = Math.hypot(this.vel.x, this.vel.z), drop = Math.max(sp, 1.2) * 9.5 * dt, k = sp > 1e-4 ? Math.max(0, sp - drop) / sp : 0; this.vel.x *= k; this.vel.z *= k;
      accel(this.vel, wx, wz, 13.5 * dt); if (m.jump && !this.tryMantle(m) && this.crouchT < 0.5) { this.vel.y = 3.9; this.grounded = false; this.events.push({ type: 'jump' }); }
    } else { accelAir(this.vel, wx, wz, dt); if (m.jump && this.air > 0.08) this.tryMantle(m); }
    this.vel.y -= 12.8 * dt;
    const oy = this.pos.y, vy = this.vel.y, was = this.grounded, bx = this.pos.x, bz = this.pos.z;
    this.pos.addScaledVector(this.vel, dt); const h = this.height; let r = ph.resolve(this.pos, R, h, this.vel);
    // step up small ledges
    const wanted = Math.hypot(wx, wz) * dt, got = Math.hypot(this.pos.x - bx, this.pos.z - bz); this.pushT = m.f > 0.1 && was && got < wanted * 0.4 ? this.pushT + dt : 0;
    // lower lifts are for low openings, where there is no headroom for the full one
    if (was && wanted > 1e-4 && got < wanted * 0.55) for (const lift of [0.36, 0.22, 0.12]) {
      up.set(bx, oy + lift, bz); const dx = wx / (max || 1), dz = wz / (max || 1); up.x += dx * Math.max(wanted, 0.03); up.z += dz * Math.max(wanted, 0.03);
      if (!ph.overlaps(up, R - 0.01, h, 0) && this.level.b.isAir([up.x, up.y + 0.4, up.z])) { const f = ph.floor(tmp.set(up.x + dx * R, up.y, up.z + dz * R), 0.02, 0.5); if (f && f.y > oy + 0.03 && f.ny > 0.7) { this.pos.set(up.x, Math.max(f.y, oy), up.z); this.vel.y = 0; r = ph.resolve(this.pos, R, h, this.vel); r.ground = 1; this.stepT = 0.12; break; } }
    }
    let g = r.ground > 0.6;
    // half over a ledge: do not get pulled back down to the floor behind it
    this.stepT -= dt; if (!g && was && this.stepT > 0) g = r.ground > 0.2;
    if (!g && was && vy <= 0 && this.stepT <= 0) { const f = ph.floor(this.pos, 0.2, 0.32); if (f && f.ny > 0.7) { this.pos.y = f.y; this.vel.y = 0; g = true; } }
    if (g) { const f = ph.floor(this.pos, 0.35, 0.4); if (f) this.surface = f.surface; }
    if (!was && g && this.air > 0.1) { this.events.push({ type: 'land', speed: -vy, surface: this.surface }); this.lagV -= Math.min(0.2, -vy * 0.028) * LAG * Math.E; }
    this.air = g ? 0 : this.air + dt; this.grounded = g;
    // camera glides over steps
    const jumpY = this.pos.y - oy; if (was && g && Math.abs(jumpY) > 0.012 && Math.abs(jumpY) < 0.45) this.eyeLag -= jumpY; /* a critically damped spring: starts and ends softly */ const k = this.lagV + LAG * this.eyeLag, e = Math.exp(-LAG * dt); this.eyeLag = (this.eyeLag + k * dt) * e; this.lagV = (this.lagV - LAG * k * dt) * e; if (Math.abs(this.eyeLag) < 1e-4 && Math.abs(this.lagV) < 1e-3) this.eyeLag = this.lagV = 0;
    // feet
    const d = Math.hypot(this.pos.x - bx, this.pos.z - bz); this.speed += (d / dt - this.speed) * Math.min(1, dt * 14); this.still = this.speed < 0.15 ? this.still + dt : 0;
    if (g) { this.dist += d; const stride = this.inVent ? 0.62 : this.crouchT > 0.5 ? 0.68 : m.walk ? 0.78 : 1.28 + this.speed * 0.06; if (this.dist > stride) { this.dist = 0; this.foot ^= 1; const soft = m.walk || this.crouchT > 0.5; this.events.push({ type: 'step', surface: this.surface, soft, vent: this.inVent, loud: (this.inVent ? (m.walk ? 1.2 : 3.6) : m.walk ? (this.crouchT > 0.5 ? 0.6 : 1.3) : this.crouchT > 0.5 ? 2.4 : 9) * (this.inVent ? 1 : NOISE[this.surface] ?? 1) }); } }
    if (this.hurtT > 0) { this.hurtT -= dt; if (this.hurtT <= 0) this.hp = 1; }
  }
  /** The iron he takes hold of to swing across a shaft: the hand is on its way before he reaches the edge, closes round it as he lets go of the floor, and leaves it when he stands on the far side. */
  iron: { at: THREE.Vector3; side: 1 | -1; /** the hand is closed */ held: boolean } | null = null;
  private reach(m: MoveCmd) {
    const p = this.pos, hx = -Math.sin(this.yaw), hz = -Math.cos(this.yaw); if (this.mantle) { if (this.iron && Math.hypot(this.iron.at.x - p.x, this.iron.at.z - p.z) > 0.85) this.iron = null; return; } this.iron = null; if (this.hang || !this.grounded || m.f <= 0.1 || this.pitch <= -0.3 || this.speed < 0.3) return;
    for (const c of this.level.b.climbs) { if (!c.cross || !c.irons) continue; const y0 = c.path[0][1]; if (p.y < y0 || p.y > c.path[c.path.length - 1][1] + 0.3) continue; const q = railAt(c, p.y), dx = q[0] - p.x, dz = q[2] - p.z, on = dx * hx + dz * hz; if (on < 0.3 || on > 0.5 + this.speed * 0.4 || Math.hypot(dx - hx * on, dz - hz * on) > 0.4) continue;
      if (!c.exits.some((e) => Math.abs(e.at - p.y) < 0.4 && (e.to[0] - p.x) * hx + (e.to[2] - p.z) * hz > on + 0.4)) continue; const [a, s, far] = c.irons, y = y0 + a + Math.round((p.y + 0.66 - y0 - a) / s) * s; this.iron = { at: new THREE.Vector3(q[0] + c.n[0] * far, y, q[2] + c.n[1] * far), side: -hz * c.n[0] + hx * c.n[1] > 0 ? 1 : -1, held: false }; return; }
  }
  /** Does he get hold of rungs? In the air always, on his feet only when he walks towards them. */
  private grab(m: MoveCmd): boolean {
    const all = this.level.b.climbs; if (!all.length) return false; if (m.f <= 0.1) this.off = false;
    for (const c of all) {
      const lo = c.path[0][1], hi = c.path[c.path.length - 1][1], p = this.pos; if (p.y < lo - 0.1 || p.y > hi + 0.3 || (c.drop && p.y < lo + 0.15)) continue;
      const q = railAt(c, p.y), d = Math.hypot(p.x - q[0], p.z - q[2]); if (d > 0.5) continue;
      // after loading he counts as standing, though he hangs in a shaft: upright in the bend, one tick of collision would push him through the wall
      const stands = this.grounded && !!this.level.physics.floor(p, 0.25, 0.4);
      if (stands && (this.off || m.f <= 0.1 || d > 0.42 || p.y > hi - 0.4 || -Math.sin(this.yaw) * c.n[0] - Math.cos(this.yaw) * c.n[1] < 0.55)) continue;
      if (c.cross && !stands && m.f > 0.1 && this.pitch > -0.3 /* who lowers his eyes to the hole wants to look or to climb down, not to swing */) for (const e of c.exits) {
        const dx = e.to[0] - p.x, dz = e.to[2] - p.z, D = Math.hypot(dx, dz); if (Math.abs(e.at - p.y) > 0.4 || D < 0.6 || D > 2 || (-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) / D < 0.72) continue;
        const dur = 0.3 + D * 0.36, pace = Math.max(0, Math.min(2, (this.vel.x * dx + this.vel.z * dz) / D)); this.mantle = { from: p.clone(), to: new THREE.Vector3(e.to[0], e.to[1] + 0.01, e.to[2]), over: null, t: 0, dur, low: this.crouchT, slope: Math.min(2.6, EXIT * dur / D), enter: pace * dur / D }; if (this.iron) this.iron.held = true; this.vel.set(0, 0, 0); this.grounded = true; this.air = 0; this.events.push({ type: 'step', surface: c.surface ?? 'metal', soft: true, vent: false, loud: m.walk ? 0.9 : 2.2 }); return true;
      }
      const fell = Math.max(-2.2, Math.min(0.8, this.vel.y)); this.hang = { c, y: Math.max(lo, Math.min(hi, p.y)), v: this.grounded ? 0 : fell, key: stands || m.f <= 0.1 ? null : p.y > hi - 0.6 ? -1 : 0, way: c.exits.findIndex((e) => Math.abs(e.at - p.y) < 0.5), was: Math.sign(m.f) }; this.rung = 0; this.off = true; return true;
    }
    return false;
  }
  private rungs(dt: number, m: MoveCmd): void {
    const h = this.hang!, c = h.c, lo = c.path[0][1], hi = c.path[c.path.length - 1][1], ph = this.level.physics, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); this.lean *= Math.max(0, 1 - dt * 10); this.inVent = false;
    if (h.key !== null && (Math.abs(m.f) <= 0.1 || Math.sign(m.f) !== h.was)) h.key = null;
    // off to the side, where he looks or steps
    const f = Math.max(0, m.f), wx = -sy * f + cy * m.s, wz = -cy * f - sy * m.s, L = Math.hypot(wx, wz);
    if (h.key === null && L > 0.2) for (const e of c.exits) {
      if (Math.abs(e.at - h.y) > 0.32) continue; const dx = e.to[0] - this.pos.x, dz = e.to[2] - this.pos.z, D = Math.hypot(dx, dz); if ((wx * dx + wz * dz) / (L * D) < 0.72) continue;
      tmp.copy(this.pos).setY(e.to[1] + 0.45); tmp2.set(e.to[0], e.to[1] + 0.45, e.to[2]); if (!ph.clear('move', tmp, tmp2)) continue;
      const dur = 0.34 + D * 0.3 + Math.abs(e.to[1] - h.y) * 0.4; this.mantle = { from: this.pos.clone(), to: new THREE.Vector3(e.to[0], e.to[1] + 0.01, e.to[2]), over: null, t: 0, dur, low: this.crouchT, slope: Math.min(2.6, EXIT * dur * FORE / D) }; this.vel.set(0, 0, 0); this.hang = null; this.grounded = true; this.air = 0; return this.climb(dt);
    }
    // at the foot he steps off wherever he likes; only towards the rungs W climbs. Without this the last hand's breadth over the floor sent him up again when he walked to the door
    if (h.key === null && h.y - lo < 0.35 && L > 0.2 && (wx * c.n[0] + wz * c.n[1]) / L < 0.55) { this.hang = null; this.off = true; this.vel.set(0, 0, 0); this.grounded = true; this.air = 0; return this.step(dt, m); }
    // W where he looks: up, or down when he looks down; S down
    const want = h.key ?? (m.f > 0.1 ? (this.pitch < -0.42 ? -1 : 1) : m.f < -0.1 ? -1 : 0); let v = want * (m.walk ? 0.62 : want < 0 ? 1.45 : 1.25) * m.slow;
    // soft stop at the ends and at every way out he comes to
    let end = want > 0 ? hi : lo; c.exits.forEach((e, i) => { if (i !== h.way && (e.at - h.y) * want > 0 && (e.at - end) * want < 0) end = e.at; }); const left = Math.abs(end - h.y); if (want) v = want * Math.min(Math.abs(v), Math.sqrt(2 * 3.2 * left) + 0.04);
    h.v += (v - h.v) * Math.min(1, dt * (want ? 9 : 13)); const y0 = h.y; h.y = Math.max(lo, Math.min(hi, h.y + h.v * dt * (1 - 0.16 * Math.cos((h.y - lo) / RUNG * Math.PI))));
    if (h.way >= 0 && Math.abs(c.exits[h.way].at - h.y) > 0.4) h.way = -1;
    if (want && Math.abs(end - h.y) < 0.012) { const i = c.exits.findIndex((e) => e.at === end); if (i >= 0 && i !== h.way) { h.way = i; h.y = end; h.v = 0; h.key = 0; h.was = Math.sign(m.f); } }
    const q = railAt(c, h.y + (c.tight ? 0.45 : 0)) /* in a shaft that bends the middle of the body keeps to the middle of it: with the feet there, the eyes were through the wall */, k = 1 - Math.exp(-dt * 9), sway = Math.sin((h.y - lo) / RUNG * Math.PI) * 0.014; q[0] -= c.n[1] * sway; q[2] += c.n[0] * sway; this.pos.set(this.pos.x + (q[0] - this.pos.x) * k, h.y, this.pos.z + (q[2] - this.pos.z) * k); this.vel.set(0, 0, 0); this.grounded = true; this.air = 0;
    const low = c.tight || m.crouch || this.mustCrouch ? 1 : 0; this.crouchT += Math.max(-dt * 3, Math.min(dt * 5, low - this.crouchT)); const o = Math.abs(h.y - y0); this.speed += (o / dt - this.speed) * Math.min(1, dt * 14); this.still = this.speed < 0.15 ? this.still + dt : 0;
    this.rung += o; if (this.rung > RUNG * 2) { this.rung = 0; this.surface = c.surface ?? 'metal'; this.foot ^= 1; this.events.push({ type: 'step', surface: this.surface, soft: true, vent: false, loud: m.walk ? 0.9 : 2.2 }); }
    if (this.hurtT > 0) { this.hurtT -= dt; if (this.hurtT <= 0) this.hp = 1; }
    if (h.y <= lo + 0.004 && want < 0) { this.hang = null; this.off = true; this.vel.set(0, 0, 0); }
  }
  /** What he would climb now if he pressed the key, or null: a place for his feet. */
  ledge(): THREE.Vector3 | null { return this.mantle || this.hang || !this.grounded ? null : this.around()?.up.clone() ?? null; }
  /** He stands in a hole in the floor: the key takes him out over whichever edge is free, wherever he looks. Set by the mission. */ anySide = false;
  private tryMantle(m: MoveCmd): boolean {
    if (m.f <= 0.1 && (m.f < -0.1 || Math.abs(m.s) > 0.1 || !this.grounded)) return false; /* forward, or standing before it */ const q = this.around(); if (!q) return false; const { fx, fz, side } = q, up = q.up;
    const over = m.walk || side ? null : this.behind(up, fx, fz), rise = up.y - this.pos.y, dur = 0.52 + rise * 0.28 + (over ? 0.28 : 0), way = Math.hypot(up.x - this.pos.x, up.z - this.pos.z) + (over ? Math.hypot(over.x - up.x, over.z - up.z) : 0);
    this.mantle = { from: this.pos.clone(), to: up.clone(), over, t: 0, dur, low: this.crouchT, slope: Math.min(2.6, EXIT * dur * FORE / Math.max(0.2, way)) }; this.events.push({ type: 'mantle', dur, over: !!over, rise }); this.vel.set(0, 0, 0); this.grounded = true; return true;
  }
  /** The ledge before him; in a hole in the floor (`anySide`) also one beside or behind him. */
  private around() { let q = this.findLedge(), side = false; if (!q && this.anySide) { const was = this.yaw; for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) { this.yaw = was + a; q = this.findLedge(); if (q) break; } this.yaw = was; side = !!q; } return q && { ...q, side }; }
  private findLedge(): { up: THREE.Vector3; fx: number; fz: number } | null {
    let hung: { y: number; f: number } | null = null; const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), ph = this.level.physics; const maxUp = this.crouchT > 0.5 ? 1.35 : 2.25;
    // first as far as an arm reaches; then nearer, for a sill narrower than that when one stands right against the wall; last a hand's breadth to either side
    for (const [reach, sides] of REACH) for (let y = 0.4; y <= maxUp; y += 0.08) for (const f of reach) for (const s of sides) {
      up.set(this.pos.x + fx * f - fz * s, this.pos.y + y, this.pos.z + fz * f + fx * s);
      if (!this.level.b.isAir([up.x, up.y + 0.3, up.z]) || !this.level.b.isAir([up.x, up.y + 0.85, up.z])) continue;
      const fl = ph.floor(up, 0.05, 0.16); if (!fl || fl.ny < 0.7) continue; up.y = fl.y + 0.01; if (up.y - this.pos.y < 0.38) continue;
      if (ph.overlaps(up, R - 0.03, CROUCH, 0.06)) { if (!s && !hung) hung = { y: up.y, f }; continue; }
      tmp.set(this.pos.x, up.y + 0.45, this.pos.z); tmp2.copy(up).setY(up.y + 0.45); if (!ph.clear('move', tmp, tmp2)) continue;
      // never through a floor: free straight up over his own head, or free up under the place he climbs to
      const free = (x: number, z: number) => { tmp.set(x, this.pos.y + 0.5, z); tmp2.set(x, up.y + 0.45, z); return tmp2.y <= tmp.y || this.level.b.isAir([x, tmp.y, z]) && ph.clear('move', tmp, tmp2); }; if (!free(this.pos.x, this.pos.z) && !free(up.x, up.z)) continue;
      return { up, fx, fz };
    }
    // something hangs over it, a cupboard over a counter: on its front edge, if he fits there
    if (hung) for (let f = hung.f - 0.06; f > 0.2; f -= 0.06) {
      up.set(this.pos.x + fx * f, hung.y, this.pos.z + fz * f); if (!this.level.b.isAir([up.x, up.y + 0.3, up.z]) || !this.level.b.isAir([up.x, up.y + 0.85, up.z])) continue;
      const fl = ph.floor(up, 0.05, 0.16); if (!fl || fl.ny < 0.7 || Math.abs(fl.y - hung.y) > 0.05 || ph.overlaps(up, R - 0.03, CROUCH, 0.06)) continue;
      tmp.set(this.pos.x, this.pos.y + 0.5, this.pos.z); tmp2.set(this.pos.x, up.y + 0.45, this.pos.z); if (ph.clear('move', tmp, tmp2)) return { up, fx, fz };
    }
    return null;
  }
  /** He knelt on a lid that opens: back to its rim, on the side behind him if there is floor. So he looks down into the room first, and goes down by his own step. `c` the middle of the lid, `w` and `d` its size along x and z. False: no floor on any side. */
  backOff(c: ArrayLike<number>, w: number, d: number): boolean {
    const p = this.pos, dx = p.x - c[0], dz = p.z - c[2]; if (this.mantle || this.hang || this.vel.y < -1.5 || p.y < c[1] - 0.15 || p.y > c[1] + 0.35 || Math.abs(dx) > w / 2 + R * 0.7 || Math.abs(dz) > d / 2 + R * 0.7) return false;
    const ph = this.level.physics, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); let best: THREE.Vector3 | null = null, least = 1e9;
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const side of [1, 0]) { // where he is across the lid, else in its middle
      const q = new THREE.Vector3(c[0] + (x ? x * (w / 2 + R + 0.03) : dx * side), 0, c[2] + (z ? z * (d / 2 + R + 0.03) : dz * side)), f = ph.floor(q.setY(p.y + 0.62) /* the lid may lie in a shallow well */, 0.02, 0.8); if (!f || f.ny < 0.7 || f.y - p.y < -0.15) continue; q.y = f.y + 0.005;
      if (!this.level.b.isAir([q.x, q.y + 0.45, q.z]) || ph.overlaps(q, R - 0.02, CROUCH, 0.06) || !ph.clear('move', tmp.set(p.x, q.y + 0.45, p.z), tmp2.copy(q).setY(q.y + 0.45))) continue; // not through the end of the duct
      const cost = Math.hypot(q.x - p.x, q.z - p.z) + (x * fx + z * fz) * 0.8; if (cost < least) { least = cost; best = q; } }
    if (!best) return false; this.mantle = { from: p.clone(), to: best, over: null, t: 0, dur: 0.45 + 0.4 * best.distanceTo(p) }; this.vel.set(0, 0, 0); return true;
  }
  /** An opening too low to stand in with a floor close behind it: a window. He goes through in one movement; SHIFT held, he stays on the sill. */
  private behind(sill: THREE.Vector3, fx: number, fz: number): THREE.Vector3 | null {
    const ph = this.level.physics; this.onSill = ph.overlaps(sill, R - 0.03, STAND - 0.1, 0.06); if (!this.onSill) return null;
    for (let d = 0.4; d <= 1.15; d += 0.08) {
      tmp.set(sill.x + fx * d, sill.y + 0.1, sill.z + fz * d); if (!this.level.b.isAir([tmp.x, tmp.y + 0.3, tmp.z])) return null;
      const f = ph.floor(tmp, 0.05, 1.6); if (!f || f.ny < 0.7 || sill.y - f.y < 0.35 || sill.y - f.y > 1.4) continue; const p = new THREE.Vector3(tmp.x, f.y + 0.01, tmp.z); if (ph.overlaps(p, R, STAND, 0.06)) continue;
      tmp.y = sill.y + 0.45; tmp2.copy(sill).setY(sill.y + 0.45); return ph.clear('move', tmp2, tmp) ? p : null;
    }
    return null;
  }
  /** One movement: the arms take the weight, up, forward and, through a window, down on the other side. Every part starts and ends softly. */
  private climb(dt: number) {
    if (this.mantle!.held) { this.pos.copy(this.mantle!.to); this.vel.set(0, 0, 0); this.lean *= Math.max(0, 1 - dt * 10); return; }
    const q = this.mantle!, late = Math.max(0, q.t + dt / q.dur - 1) * q.dur; q.t = Math.min(1, q.t + dt / q.dur); const t = q.t;
    if (q.slope === undefined) { const u = sm(Math.min(1, t * 1.7)), f = sm(Math.max(0, (t - 0.38) / 0.62)); this.crouchT = Math.min(1, this.crouchT + dt * 5); this.pos.set(q.from.x + (q.to.x - q.from.x) * f, q.from.y + (q.to.y - q.from.y) * u, q.from.z + (q.to.z - q.from.z) * f); this.vel.set(0, 0, 0); if (t >= 1) { this.mantle = null; this.grounded = true; } return; }
    const low = q.low ?? 0, up = ease((t + 0.02) / (q.over ? 0.46 : 0.62)), x = q.enter !== undefined ? t : Math.max(0, (t - 1 + FORE) / FORE), fore = x * x * (3 - 2 * x) + q.slope * (x * x * x - x * x) + (q.enter ?? 0) * (x * x * x - 2 * x * x + x), l1 = Math.hypot(q.to.x - q.from.x, q.to.z - q.from.z), l2 = q.over ? Math.hypot(q.over.x - q.to.x, q.over.z - q.to.z) : 0, s = fore * (l1 + l2);
    if (s <= l1 || !q.over) this.pos.copy(q.from).lerp(q.to, l1 > 1e-4 ? Math.min(1, s / l1) : 1); else this.pos.copy(q.to).lerp(q.over, (s - l1) / l2);
    const down = q.over ? ease((t - 0.56) / 0.44) : 0; this.pos.y = q.from.y + (q.to.y - q.from.y) * up + (q.over ? (q.over.y - q.to.y) * down : 0);
    this.crouchT = low + (1 - low) * ease((t + 0.06) / (q.over ? 0.44 : 0.56)); if (q.over) this.crouchT -= 0.5 * ease((t - 0.6) / 0.4); this.vel.set(0, 0, 0); this.lean *= Math.max(0, 1 - dt * 10);
    if (t < 1) return; const e = q.over ?? q.to, k = EXIT / Math.max(0.01, Math.hypot(e.x - q.from.x, e.z - q.from.z)); this.vel.set((e.x - q.from.x) * k, 0, (e.z - q.from.z) * k); if (q.enter !== undefined) this.pos.addScaledVector(this.vel, late); /* the rest of this tick: else one short step at the end */ this.mantle = null; this.grounded = true; this.easy = 0.45;
    if (q.over) { this.onSill = false; const f = this.level.physics.floor(this.pos, 0.35, 0.4); if (f) this.surface = f.surface; this.events.push({ type: 'land', speed: 2.8, surface: this.surface }); }
  }
  /** 0 to 1 and back while climbing, for the camera. */
  strain(a: number, dt: number) { const q = this.mantle; if (!q || q.slope === undefined) return 0; const t = Math.max(0, Math.min(1, q.t + (a - 1) * dt / q.dur)); return (Math.sin(Math.PI * t)) ** 2; }
  private deadStep(dt: number) { if (this.hang) { this.vel.y -= 12.8 * dt; this.pos.addScaledVector(this.vel, dt); if (this.level.physics.resolve(this.pos, R, CROUCH, this.vel).ground > 0.6) this.hang = null; } this.crouchT = Math.min(1.35, this.crouchT + dt * 2.6); this.lean += (0.9 - this.lean) * dt * 3; }
}
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), hd = new THREE.Vector3(), HEAD = 0.2, LAG = 17;
const sm = (t: number) => t * t * (3 - 2 * t);
/** Rungs are 30 cm apart. */ const RUNG = 0.3;
/** Where his feet are at this height. */
function railAt(c: ClimbDef, y: number): [number, number, number] { const p = c.path; let i = 1; while (i < p.length - 1 && y > p[i][1]) i++; const a = p[i - 1], b = p[i], t = Math.max(0, Math.min(1, (y - a[1]) / ((b[1] - a[1]) || 1))); return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; }
function accel(v: THREE.Vector3, wx: number, wz: number, k: number) { const w = Math.hypot(wx, wz); if (w < 1e-5) return; const nx = wx / w, nz = wz / w, add = w - (v.x * nx + v.z * nz); if (add <= 0) return; const a = Math.min(add, Math.max(w, 1.6) * k); v.x += nx * a; v.z += nz * a; }
function accelAir(v: THREE.Vector3, wx: number, wz: number, dt: number) { v.x += (wx - v.x) * dt * 1.4; v.z += (wz - v.z) * dt * 1.4; }
