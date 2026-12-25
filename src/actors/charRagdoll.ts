/** Point-mass body for deaths and dragging. World space; the floor is a plane at `floor`. */
import * as THREE from 'three';
import { clamp, sstep } from './charRig';

export const R = { head: 0, face: 1, neck: 2, shL: 3, shR: 4, elL: 5, elR: 6, wrL: 7, wrR: 8, hipL: 9, hipR: 10, knL: 11, knR: 12, anL: 13, anR: 14, toeL: 15, toeR: 16 } as const;
export const RN = 17;
//                 head  face  neck  sh          el            wr            hip         kn            an            toe
const RAD = [0.092, 0.05, 0.075, 0.085, 0.085, 0.045, 0.045, 0.035, 0.035, 0.10, 0.10, 0.06, 0.06, 0.05, 0.05, 0.03, 0.03];
const MASS = [1.3, 0.6, 2, 2.2, 2.2, 1, 1, 0.6, 0.6, 3, 3, 1.6, 1.6, 1, 1, 0.5, 0.5];

/** what hangs on what, from the trunk outwards */ const LIMB = [[R.neck, R.head], [R.shL, R.elL], [R.shR, R.elR], [R.elL, R.wrL], [R.elR, R.wrR], [R.hipL, R.knL], [R.hipR, R.knR], [R.knL, R.anL], [R.knR, R.anR], [R.anL, R.toeL], [R.anR, R.toeR]];

export class Ragdoll {
  p = new Float64Array(RN * 3); q = new Float64Array(RN * 3); // now, before
  private inv = MASS.map((m) => 1 / m); private c: number[][] = []; // a, b, min, max, stiffness, min once settled
  /** direction he goes over in, world (x, z) */ topple = [0, 0]; /** legs give way: 0 at once .. 1 slowly */ legs: number[][] = [];
  private grip = 0; private open = 0; /** has been dragged: comes to rest gently */ private hauled = false;
  /** He sits on something and has a table before him: his hips stay on the seat, only the trunk goes over. Until somebody hauls him off. */ seat = false; private hips = new Float64Array(6);
  t = 0; asleep = false; floor = 0; private acc = 0; private still = 0; pin: THREE.Vector3 | null = null;
  /** optional: push a point (radius r) out of walls */ collide?: (p: THREE.Vector3, r: number) => void;
  private v = new THREE.Vector3(); private pinAt = new THREE.Vector3(); damp = 0.6;

  init(pts: THREE.Vector3[], vel: (i: number, out: THREE.Vector3) => void) {
    const v = this.v;
    for (let i = 0; i < RN; i++) { const a = pts[i]; vel(i, v); for (let k = 0; k < 3; k++) { const c = a.getComponent(k); this.p[i * 3 + k] = c; this.q[i * 3 + k] = c - v.getComponent(k) * STEP; } }
    for (let k = 0; k < 6; k++) this.hips[k] = this.p[R.hipL * 3 + k]; this.t = 0; this.open = 0; this.hauled = false; this.asleep = false; this.still = 0; this.c.length = 0;
  }
  dist(a: number, b: number, lo: number, hi: number, k = 1, lo2 = lo) { const q = [a, b, lo, hi, k, lo2]; this.c.push(q); return q; }
  get(i: number, out: THREE.Vector3) { return out.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); }
  wake() { this.asleep = false; this.still = 0; }
  shift(d: THREE.Vector3) { for (let i = 0; i < RN; i++) { this.p[i * 3] += d.x; this.p[i * 3 + 1] += d.y; this.p[i * 3 + 2] += d.z; this.q[i * 3] += d.x; this.q[i * 3 + 1] += d.y; this.q[i * 3 + 2] += d.z; } }

  update(dt: number) {
    if (this.asleep && !this.pin) return;
    this.acc = Math.min(this.acc + dt, 0.12); while (this.acc >= STEP) { this.acc -= STEP; this.step(); if (this.asleep) { this.acc = 0; break; } }
  }
  private step() {
    const { p, q } = this; this.t += STEP; this.open += clamp((this.pin ? 0 : sstep(0.4, 0.95, this.t)) - this.open, -STEP * 5, STEP * (this.hauled ? 0.9 : 9)); const open = this.open; if (this.pin) { this.hauled = true; this.seat = false; } const sh = (p[R.shL * 3 + 1] + p[R.shR * 3 + 1]) / 2 - this.floor, tip = this.pin ? 0 : clamp((sh - 0.2) * 4, 0, 1) * sstep(0.05, 0.4, this.t) * (this.hauled ? 2.2 : this.seat ? 5 * clamp((this.lean() - 0.42) * 5, 0, 1) : 6.5) * STEP * STEP; const late = this.pin ? 0.35 : clamp((this.t - 0.75) / 0.55, 0, 1), air = 1 - STEP * (this.damp + late * 9); let e = 0;
    for (let i = 0; i < RN * 3; i += 3) {
      let vx = (p[i] - q[i]) * air, vy = (p[i + 1] - q[i + 1]) * air, vz = (p[i + 2] - q[i + 2]) * air; const s = Math.hypot(vx, vy, vz), mx = 9 * STEP; if (s > mx) { vx *= mx / s; vy *= mx / s; vz *= mx / s; }
      q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2]; p[i] += vx; p[i + 1] += vy - 9.81 * STEP * STEP; p[i + 2] += vz; e = Math.max(e, s);
      if (i < R.elL * 3) { p[i] += this.topple[0] * tip; p[i + 2] += this.topple[1] * tip; } // the weight goes over
      else if (i >= R.hipL * 3 && i < R.knL * 3) { p[i] -= this.topple[0] * tip * 0.3; p[i + 2] -= this.topple[1] * tip * 0.3; }
    }
    if (this.pin) { // collar in a fist: follow smoothly, never faster than a person can haul
      const d = this.v.subVectors(this.pin, this.pinAt); if (this.pinAt.lengthSq() === 0 || d.length() > 2) { this.get(R.neck, this.pinAt); this.grip = 0; } else { this.grip = Math.min(1, this.grip + STEP * 1.6); this.pinAt.addScaledVector(d, 1 - Math.exp(-STEP * (2.5 + 11.5 * this.grip))); }
    } else this.pinAt.set(0, 0, 0);
    { const g = this.pin || this.hauled ? 1 : 1 - 0.5 * sstep(0, 0.34, this.t) + 0.5 * sstep(0.45, 0.7, this.t); for (const l of this.legs) l[3] = l[6] * g; } // knees give, then the legs are free again
    for (let it = 0; it < 7; it++) {
      for (const [a, b, lo1, hi, k, lo2] of this.c) {
        const lo = lo2 === lo1 ? lo1 : lo1 + (lo2 - lo1) * open;
        const i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, w = L < lo ? lo : L > hi ? hi : 0; if (!w) continue;
        const wa = this.inv[a], wb = this.inv[b], g = (L - w) / L / (wa + wb) * k; p[i] += dx * g * wa; p[i + 1] += dy * g * wa; p[i + 2] += dz * g * wa; p[j] -= dx * g * wb; p[j + 1] -= dy * g * wb; p[j + 2] -= dz * g * wb;
      }
      this.hinges();
      if (this.pin && this.pinAt.lengthSq() > 0) { p[R.neck * 3] = this.pinAt.x; p[R.neck * 3 + 1] = Math.max(this.pinAt.y, this.floor + 0.1); p[R.neck * 3 + 2] = this.pinAt.z; }
      for (let i = 0; i < RN; i++) { const y = this.floor + RAD[i]; if (p[i * 3 + 1] < y) p[i * 3 + 1] = y; }
      if (this.seat) this.sit();
    }
    if (this.collide) for (let i = 0; i < RN; i++) { if (this.seat && (i === R.hipL || i === R.hipR)) continue; this.get(i, this.v); this.collide(this.v, RAD[i] * 0.8); p[i * 3] = this.v.x; p[i * 3 + 1] = Math.max(this.v.y, this.floor + RAD[i]); p[i * 3 + 2] = this.v.z; }
    if (this.collide && ++this.beat % 6 === 0) this.fence();
    // floor friction, and no bounce
    for (let i = 0; i < RN; i++) { const j = i * 3; if (p[j + 1] < this.floor + RAD[i] + 0.004) { const heel = i >= R.anL && !this.pin ? 0.75 : 1, f = this.pin ? 0.12 : (0.24 + late * 0.35) * heel; q[j] += (p[j] - q[j]) * f; q[j + 2] += (p[j + 2] - q[j + 2]) * f; if (q[j + 1] > p[j + 1]) q[j + 1] = p[j + 1] + (q[j + 1] - p[j + 1]) * 0; } }
    if (!this.pin) { this.still = e < 0.05 * STEP * 1.6 ? this.still + STEP : 0; const down = Math.max(sh, (p[R.hipL * 3 + 1] + p[R.hipR * 3 + 1]) / 2 - this.floor) < 0.34, foot = Math.max(p[R.anL * 3 + 1], p[R.anR * 3 + 1]) - this.floor; /* a foot still in the air has not finished falling */ if ((this.t > 0.6 && this.still > 0.12 && down) || (this.t > 1.55 && down && foot < 0.16) || this.t > 3) { this.asleep = true; this.q.set(this.p); } }
  }
  /** 1 upright, 0 lying: the trunk against the plumb line. */
  private lean() { const p = this.p, x = p[6] - (p[27] + p[30]) / 2, y = p[7] - (p[28] + p[31]) / 2, z = p[8] - (p[29] + p[32]) / 2; return y / (Math.hypot(x, y, z) || 1); }
  /** The seat bears his hips, and cloth on it does not slide far. */
  private sit() { const { p, hips } = this; for (let k = 0; k < 6; k += 3) { const i = R.hipL * 3 + k, dx = p[i] - hips[k], dz = p[i + 2] - hips[k + 2], L = Math.hypot(dx, dz), m = 0.05; if (L > m) { p[i] -= dx * (1 - m / L); p[i + 2] -= dz * (1 - m / L); } if (p[i + 1] < hips[k + 1] - 0.03) p[i + 1] = hips[k + 1] - 0.03; } }
  private beat = 0; private w = new THREE.Vector3();
  /** Pushing a point out of a wall fails once it is past the middle: it comes out on the far side. So feel along each limb from the trunk, and where a wall is in the way bring its end back to the near side. */
  private fence() {
    const { p, q, v, w } = this; for (const [a, b] of LIMB) {
      const A = a * 3, B = b * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], n = Math.ceil(Math.hypot(dx, dz) / 0.05);
      for (let i = 1; i < n; i++) { const f = i / n; w.set(p[A] + dx * f, p[A + 1] + dy * f, p[A + 2] + dz * f); v.copy(w); this.collide!(v, 0.02); if (Math.hypot(v.x - w.x, v.z - w.z) < 0.012) continue; p[B] = q[B] = v.x; p[B + 2] = q[B + 2] = v.z; break; }
    }
  }
  /** Knees fold back, elbows fold forward. */
  private hinges() {
    const p = this.p, H = (a: number, m: number, b: number, fx: number, fy: number, fz: number, k: number) => {
      // the middle joint may not sit behind the line a-b as seen along f
      const A = a * 3, M = m * 3, C = b * 3; const mx = p[M] - (p[A] + p[C]) / 2, my = p[M + 1] - (p[A + 1] + p[C + 1]) / 2, mz = p[M + 2] - (p[A + 2] + p[C + 2]) / 2, d = mx * fx + my * fy + mz * fz;
      if (d < 0) { const g = d * k; p[M] -= fx * g * 0.6; p[M + 1] -= fy * g * 0.6; p[M + 2] -= fz * g * 0.6; p[A] += fx * g * 0.1; p[A + 1] += fy * g * 0.1; p[A + 2] += fz * g * 0.1; p[C] += fx * g * 0.3; p[C + 1] += fy * g * 0.3; p[C + 2] += fz * g * 0.3; }
    };
    const s = (i: number, j: number, k: number) => p[i * 3 + k] - p[j * 3 + k];
    // forward of the pelvis = right x up, with up = neck - hips
    const f = (l: number, r: number, sign: number) => {
      const rx = s(r, l, 0), ry = s(r, l, 1), rz = s(r, l, 2), ux = p[6] - (p[l * 3] + p[r * 3]) / 2, uy = p[7] - (p[l * 3 + 1] + p[r * 3 + 1]) / 2, uz = p[8] - (p[l * 3 + 2] + p[r * 3 + 2]) / 2;
      const x = uy * rz - uz * ry, y = uz * rx - ux * rz, z = ux * ry - uy * rx, L = (Math.hypot(x, y, z) || 1) * sign; return [x / L, y / L, z / L] as const;
    };
    const [x, y, z] = f(R.hipL, R.hipR, 1); H(R.hipL, R.knL, R.anL, x, y, z, 0.9); H(R.hipR, R.knR, R.anR, x, y, z, 0.9);
    H(R.shL, R.elL, R.wrL, -x, -y, -z, 0.5); H(R.shR, R.elR, R.wrR, -x, -y, -z, 0.5);
  }
}
export const STEP = 1 / 120;
