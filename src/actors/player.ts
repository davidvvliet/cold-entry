import * as THREE from 'three';
import type { Level } from '../world/level';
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
  dist = 0; foot = 0; events: PlayerEvent[] = []; hp = 1; hurtT = 0; dead = false; still = 0;
  /** Pulling himself up: from, the top of the edge, and through a window also the floor behind it. */
  mantle: { from: THREE.Vector3; to: THREE.Vector3; over?: THREE.Vector3 | null; t: number; dur: number; low?: number; /** missing: moved by a script, up a ladder, and he stands still at the end */ slope?: number } | null = null; mustCrouch = false; private onSill = false; private easy = 0;
  private air = 0;
  constructor(private level: Level) {}
  place(p: { x: number; y: number; z: number }, yaw: number) { this.pos.set(p.x, p.y + 0.02, p.z); this.prev.copy(this.pos); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.eyeLag = this.prevEyeLag = this.lagV = 0; this.mantle = null; this.onSill = false; this.easy = 0; if (this.level.physics.overlaps(this.pos, R - 0.02, STAND, 0.2)) this.crouchT = this.prevCrouch = 1; /* put back under a low ceiling: standing up there would push him out through it */ }
  get height() { return STAND + (CROUCH - STAND) * this.crouchT; }
  eyeHeight(c = this.crouchT) { return 1.65 + (0.78 - 1.65) * (c * c * (3 - 2 * c)); }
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
  step(dt: number, m: MoveCmd) {
    const ph = this.level.physics; this.prev.copy(this.pos); this.prevCrouch = this.crouchT; this.prevLean = this.lean; this.prevEyeLag = this.eyeLag;
    if (this.dead) return this.deadStep(dt);
    if (this.mantle) return this.climb(dt);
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
    const wanted = Math.hypot(wx, wz) * dt, got = Math.hypot(this.pos.x - bx, this.pos.z - bz);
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
  private tryMantle(m: MoveCmd): boolean {
    if (m.f <= 0.1) return false; const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), ph = this.level.physics; const maxUp = this.crouchT > 0.5 ? 1.35 : 2.25;
    // first as far as an arm reaches; then nearer, for a sill narrower than that when one stands right against the wall; last a hand's breadth to either side
    for (const [reach, sides] of REACH) for (let y = 0.4; y <= maxUp; y += 0.08) for (const f of reach) for (const s of sides) {
      up.set(this.pos.x + fx * f - fz * s, this.pos.y + y, this.pos.z + fz * f + fx * s);
      if (!this.level.b.isAir([up.x, up.y + 0.3, up.z]) || !this.level.b.isAir([up.x, up.y + 0.85, up.z])) continue;
      const fl = ph.floor(up, 0.05, 0.16); if (!fl || fl.ny < 0.7) continue; up.y = fl.y + 0.01; if (up.y - this.pos.y < 0.38) continue;
      if (ph.overlaps(up, R - 0.03, CROUCH, 0.06)) continue;
      tmp.set(this.pos.x, up.y + 0.45, this.pos.z); tmp2.copy(up).setY(up.y + 0.45); if (!ph.clear('move', tmp, tmp2)) continue;
      // never through a floor: free straight up over his own head, or free up under the place he climbs to
      const free = (x: number, z: number) => { tmp.set(x, this.pos.y + 0.5, z); tmp2.set(x, up.y + 0.45, z); return tmp2.y <= tmp.y || this.level.b.isAir([x, tmp.y, z]) && ph.clear('move', tmp, tmp2); }; if (!free(this.pos.x, this.pos.z) && !free(up.x, up.z)) continue;
      const over = m.walk ? null : this.behind(up, fx, fz), rise = up.y - this.pos.y, dur = 0.52 + rise * 0.28 + (over ? 0.28 : 0), way = Math.hypot(up.x - this.pos.x, up.z - this.pos.z) + (over ? Math.hypot(over.x - up.x, over.z - up.z) : 0);
      this.mantle = { from: this.pos.clone(), to: up.clone(), over, t: 0, dur, low: this.crouchT, slope: Math.min(2.6, EXIT * dur * FORE / Math.max(0.2, way)) }; this.events.push({ type: 'mantle', dur, over: !!over, rise }); this.vel.set(0, 0, 0); this.grounded = true; return true;
    }
    return false;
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
    const q = this.mantle!; q.t = Math.min(1, q.t + dt / q.dur); const t = q.t;
    if (q.slope === undefined) { const u = sm(Math.min(1, t * 1.7)), f = sm(Math.max(0, (t - 0.38) / 0.62)); this.crouchT = Math.min(1, this.crouchT + dt * 5); this.pos.set(q.from.x + (q.to.x - q.from.x) * f, q.from.y + (q.to.y - q.from.y) * u, q.from.z + (q.to.z - q.from.z) * f); this.vel.set(0, 0, 0); if (t >= 1) { this.mantle = null; this.grounded = true; } return; }
    const low = q.low ?? 0, up = ease((t + 0.02) / (q.over ? 0.46 : 0.62)), x = Math.max(0, (t - 1 + FORE) / FORE), fore = x * x * (3 - 2 * x) + q.slope * (x * x * x - x * x), l1 = Math.hypot(q.to.x - q.from.x, q.to.z - q.from.z), l2 = q.over ? Math.hypot(q.over.x - q.to.x, q.over.z - q.to.z) : 0, s = fore * (l1 + l2);
    if (s <= l1 || !q.over) this.pos.copy(q.from).lerp(q.to, l1 > 1e-4 ? Math.min(1, s / l1) : 1); else this.pos.copy(q.to).lerp(q.over, (s - l1) / l2);
    const down = q.over ? ease((t - 0.56) / 0.44) : 0; this.pos.y = q.from.y + (q.to.y - q.from.y) * up + (q.over ? (q.over.y - q.to.y) * down : 0);
    this.crouchT = low + (1 - low) * ease((t + 0.06) / (q.over ? 0.44 : 0.56)); if (q.over) this.crouchT -= 0.5 * ease((t - 0.6) / 0.4); this.vel.set(0, 0, 0); this.lean *= Math.max(0, 1 - dt * 10);
    if (t < 1) return; const e = q.over ?? q.to, k = EXIT / Math.max(0.01, Math.hypot(e.x - q.from.x, e.z - q.from.z)); this.vel.set((e.x - q.from.x) * k, 0, (e.z - q.from.z) * k); this.mantle = null; this.grounded = true; this.easy = 0.45;
    if (q.over) { this.onSill = false; const f = this.level.physics.floor(this.pos, 0.35, 0.4); if (f) this.surface = f.surface; this.events.push({ type: 'land', speed: 2.8, surface: this.surface }); }
  }
  /** 0 to 1 and back while climbing, for the camera. */
  strain(a: number, dt: number) { const q = this.mantle; if (!q || q.slope === undefined) return 0; const t = Math.max(0, Math.min(1, q.t + (a - 1) * dt / q.dur)); return (Math.sin(Math.PI * t)) ** 2; }
  private deadStep(dt: number) { this.crouchT = Math.min(1.35, this.crouchT + dt * 2.6); this.lean += (0.9 - this.lean) * dt * 3; }
}
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), hd = new THREE.Vector3(), HEAD = 0.2, LAG = 17;
const sm = (t: number) => t * t * (3 - 2 * t);
function accel(v: THREE.Vector3, wx: number, wz: number, k: number) { const w = Math.hypot(wx, wz); if (w < 1e-5) return; const nx = wx / w, nz = wz / w, add = w - (v.x * nx + v.z * nz); if (add <= 0) return; const a = Math.min(add, Math.max(w, 1.6) * k); v.x += nx * a; v.z += nz * a; }
function accelAir(v: THREE.Vector3, wx: number, wz: number, dt: number) { v.x += (wx - v.x) * dt * 1.4; v.z += (wz - v.z) * dt * 1.4; }
