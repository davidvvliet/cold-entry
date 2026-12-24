import * as THREE from 'three';
import type { HandPose } from './hands';

/** Small tools for moving hands and weapons: frames, smooth paths through keyed frames, and blends that never jump. Metres, seconds; the camera looks along -z. */
const D = Math.PI / 180, V = THREE.Vector3, Q = THREE.Quaternion;
export type V3 = [number, number, number];
export interface Fr { p: THREE.Vector3; q: THREE.Quaternion }
export const fr = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): Fr => ({ p: new V(x, y, z), q: new Q().setFromEuler(new THREE.Euler(rx * D, ry * D, rz * D, 'YXZ')) });
export const mul = (a: Fr, b: Fr): Fr => ({ p: b.p.clone().applyQuaternion(a.q).add(a.p), q: a.q.clone().multiply(b.q) });
export const inv = (a: Fr): Fr => { const q = a.q.clone().invert(); return { p: a.p.clone().negate().applyQuaternion(q), q }; };
/** Frame from hand axes: where the back of the hand and the fingers point. */
export const axes = (p: THREE.Vector3, fingers: V3, back: V3): Fr => { const z = new V(...fingers).normalize().negate(), y = new V(...back), x = new V().crossVectors(y, z).normalize(); y.crossVectors(z, x); return { p, q: new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; };
export const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), sm = (x: number) => { x = c01(x); return x * x * (3 - 2 * x); }, mixN = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixPose = (a: HandPose, b: HandPose, k: number): HandPose => a.map((x, i) => x + (b[i] - x) * k);
export const mixFr = (a: Fr, b: Fr, k: number): Fr => ({ p: a.p.clone().lerp(b.p, k), q: a.q.clone().slerp(b.q, k) });

/** Slope that never overshoots a key. */
const tang = (a: number, b: number) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));
/** Smooth curve through keyed rows [t, ...values]; still at both ends. */
export function curve(t: number, k: number[][]): number[] {
  const n = k.length; if (t <= k[0][0]) return k[0].slice(1); if (t >= k[n - 1][0]) return k[n - 1].slice(1);
  let i = 0; while (t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, out: number[] = [];
  for (let c = 1; c < a.length; c++) {
    const sl = (b[c] - a[c]) / h, t0 = i ? tang((a[c] - k[i - 1][c]) / (a[0] - k[i - 1][0]), sl) : 0, t1 = i + 2 < n ? tang(sl, (k[i + 2][c] - b[c]) / (k[i + 2][0] - b[0])) : 0;
    out.push((2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * t0 + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * t1);
  }
  return out;
}

/** When, where, and with what fingers (an empty pose: none). */
export type Key = [number, Fr, HandPose];
export const NOPOSE: HandPose = [];
/** Glide through keyed frames without stopping at them: place, turn and fingers all run through the same kind of curve. */
export function alongFrames(t: number, k: Key[]): { f: Fr; pose: HandPose } {
  const n = k.length; if (t <= k[0][0]) return { f: k[0][1], pose: k[0][2] }; if (t >= k[n - 1][0]) return { f: k[n - 1][1], pose: k[n - 1][2] };
  let i = 0; while (t > k[i + 1][0]) i++;
  const A = k[i], B = k[i + 1], Z = i ? k[i - 1] : null, N = i + 2 < n ? k[i + 2] : null, h = B[0] - A[0], hz = Z ? A[0] - Z[0] : 1, hn = N ? N[0] - B[0] : 1;
  const u = (t - A[0]) / h, u2 = u * u, u3 = u2 * u, w0 = 2 * u3 - 3 * u2 + 1, m0 = (u3 - 2 * u2 + u) * h, w1 = 3 * u2 - 2 * u3, m1 = (u3 - u2) * h;
  const go = (z: number, a: number, b: number, c: number) => { const s = (b - a) / h; return w0 * a + w1 * b + (Z ? m0 * tang((a - z) / hz, s) : 0) + (N ? m1 * tang(s, (c - b) / hn) : 0); };
  const a = A[1], b = B[1], z = (Z ?? A)[1], c = (N ?? B)[1], sb = a.q.dot(b.q) < 0 ? -1 : 1, sz = a.q.dot(z.q) < 0 ? -1 : 1, sc = (b.q.dot(c.q) < 0 ? -1 : 1) * sb;
  const f: Fr = { p: new V(go(z.p.x, a.p.x, b.p.x, c.p.x), go(z.p.y, a.p.y, b.p.y, c.p.y), go(z.p.z, a.p.z, b.p.z, c.p.z)), q: new Q(go(z.q.x * sz, a.q.x, b.q.x * sb, c.q.x * sc), go(z.q.y * sz, a.q.y, b.q.y * sb, c.q.y * sc), go(z.q.z * sz, a.q.z, b.q.z * sb, c.q.z * sc), go(z.q.w * sz, a.q.w, b.q.w * sb, c.q.w * sc)).normalize() };
  const P = A[2], R = B[2]; if (!P.length) return { f, pose: NOPOSE };
  const zp = (Z ?? A)[2], np = (N ?? B)[2], pose: HandPose = new Array(P.length); for (let j = 0; j < P.length; j++) pose[j] = go(zp[j], P[j], R[j], np[j]);
  return { f, pose };
}

/** Jump-free switching: whatever was shown keeps going and melts into the new motion. */
export class Blend {
  private off: number[] = []; private vel: number[] = []; private last: number[] = []; private v: number[] = [];
  constructor(private w: number, private top = 60) {}
  cut(target: number[]) { this.off = this.last.length ? this.last.map((x, i) => x - target[i]) : target.map(() => 0); this.vel = this.last.map((_, i) => Math.max(-this.top, Math.min(this.top, this.v[i] ?? 0))); }
  run(target: number[], dt: number): number[] {
    const w = this.w, e = Math.exp(-w * dt), was = this.last;
    const now = target.map((x, i) => { const o = this.off[i] ?? 0, v = this.vel[i] ?? 0, k = v + w * o; this.off[i] = (o + k * dt) * e; this.vel[i] = (v - k * w * dt) * e; return x + this.off[i]; });
    if (dt > 0) this.v = was.length ? now.map((x, i) => (x - was[i]) / dt) : now.map(() => 0); this.last = now; return now;
  }
  /** An angle in degrees that went right round is the same as none. */
  unwind() { this.last = this.last.map((x) => x - 360 * Math.round(x / 360)); return this; }
  forget() { this.last = []; this.off = []; this.vel = []; this.v = []; }
}
const ID = new Q();
/** The same for a frame: place and turn both keep the speed they had. */
export class FrameBlend {
  private p = new V(); private pv = new V(); private r = new V(); private rv = new V(); private a = 99; private last: Fr | null = null; private vel = new V(); private spin = new V();
  constructor(private w: number) {}
  cut(t: Fr) {
    if (!this.last) return; this.p.copy(this.last.p).sub(t.p); this.pv.copy(this.vel).clampLength(0, 4); this.r.copy(turn(new Q().copy(this.last.q).multiply(t.q.clone().invert()))); this.rv.copy(this.spin).clampLength(0, 14); this.a = 0;
    this.pv.addScaledVector(this.p, this.w); this.rv.addScaledVector(this.r, this.w); // critically damped: x = (x0 + (v0 + w x0) t) e^-wt
  }
  run(t: Fr, dt: number): Fr {
    this.a += dt; const e = Math.exp(-this.w * this.a), o: Fr = { p: t.p.clone().addScaledVector(this.p, e).addScaledVector(this.pv, this.a * e), q: t.q.clone() };
    if (this.a < 2) { const r = this.r.clone().multiplyScalar(e).addScaledVector(this.rv, this.a * e), l = r.length(); if (l > 1e-6) o.q.premultiply(new Q().setFromAxisAngle(r.divideScalar(l), l)); }
    if (this.last && dt > 0) { this.vel.copy(o.p).sub(this.last.p).divideScalar(dt); this.spin.copy(turn(o.q.clone().multiply(this.last.q.clone().invert()))).divideScalar(dt); } this.last = o; return o;
  }
  /** Start afresh where nobody sees it. */
  forget() { this.last = null; this.a = 99; this.vel.set(0, 0, 0); this.spin.set(0, 0, 0); }
}
/** Rotation as axis times angle, the short way round. */
const turn = (q: THREE.Quaternion) => { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(l, q.w * s); return l < 1e-9 ? new V() : new V(q.x, q.y, q.z).multiplyScalar(s * a / l); };
export class Spring { x = 0; v = 0; constructor(private w: number) {} to(t: number, dt: number) { const e = Math.exp(-this.w * dt), o = this.x - t, k = this.v + this.w * o; this.x = t + (o + k * dt) * e; this.v = (this.v - k * this.w * dt) * e; return this.x; } }
export { ID };
