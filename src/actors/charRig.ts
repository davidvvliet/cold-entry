/** Skeleton layout and small maths for people. Model space: feet on y = 0, facing -Z, right hand on +X. */
import * as THREE from 'three';

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'fingL', 'clavR', 'uarmR', 'farmR', 'handR', 'fingR',
  'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'] as const;
export const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<(typeof BONES)[number], number>;
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 2, 10, 11, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21];
export const NB = BONES.length;

/** Rest joints: one xyz per bone, then crown, knuckle/palm/across for both hands, toe tips. Everything is in metres. */
export interface RigData { j: number[][]; crown: number[]; face: number[]; knuckL: number[]; knuckR: number[]; palmL: number[]; palmR: number[] }

const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();

/** Rotation whose X axis is `u` and whose Y axis is as close to `n` as possible. */
export function basisQ(u: THREE.Vector3, n: THREE.Vector3, out: THREE.Quaternion) {
  _x.copy(u).normalize(); _y.copy(n).addScaledVector(_x, -n.dot(_x));
  if (_y.lengthSq() < 1e-8) { _y.set(Math.abs(_x.y) < 0.9 ? 0 : 1, Math.abs(_x.y) < 0.9 ? 1 : 0, 0); _y.addScaledVector(_x, -_y.dot(_x)); }
  _y.normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z);
  return out.setFromRotationMatrix(_m);
}

export interface Limb { a: number; b: number; c: number; l1: number; l2: number; r1: THREE.Quaternion; r2: THREE.Quaternion; dir2: THREE.Vector3 }
export class Rig {
  rest: THREE.Vector3[]; /** offset from the parent joint */ off: THREE.Vector3[];
  crown: THREE.Vector3; face: THREE.Vector3; armL: Limb; armR: Limb; legL: Limb; legR: Limb;
  handL: { q: THREE.Quaternion; across: THREE.Vector3; palm: THREE.Vector3; fwd: THREE.Vector3 }; handR: Rig['handL'];
  hipH: number; ankleH: number; scale: THREE.Vector3;
  constructor(d: RigData, w: number, h: number) {
    this.scale = new THREE.Vector3(w, h, w); const s = (a: number[]) => V(a).multiply(this.scale);
    this.rest = d.j.map(s); this.off = this.rest.map((p, i) => PARENT[i] < 0 ? p.clone() : p.clone().sub(this.rest[PARENT[i]]));
    this.crown = s(d.crown); this.face = s(d.face);
    const limb = (a: number, leg: boolean): Limb => {
      const p = this.rest, u = p[a + 1].clone().sub(p[a]), f = p[a + 2].clone().sub(p[a + 1]), l1 = u.length(), l2 = f.length(); u.normalize(); f.normalize();
      const n = leg ? new THREE.Vector3(-1, 0, 0) : u.clone().cross(f).normalize();
      return { a, b: a + 1, c: a + 2, l1, l2, r1: basisQ(u, n, new THREE.Quaternion()).conjugate(), r2: basisQ(f, n, new THREE.Quaternion()).conjugate(), dir2: f };
    };
    this.armL = limb(B.uarmL, false); this.armR = limb(B.uarmR, false); this.legL = limb(B.thighL, true); this.legR = limb(B.thighR, true);
    const hand = (k: number[], pn: number[], b: number) => {
      const fwd = s(k).sub(this.rest[b]).normalize(), palm = V(pn).normalize(); palm.addScaledVector(fwd, -palm.dot(fwd)).normalize();
      // turning by +angle about `across` curls the fingers towards the palm
      return { q: basisQ(fwd, palm, new THREE.Quaternion()).conjugate(), fwd, palm, across: fwd.clone().cross(palm).normalize() };
    };
    this.handL = hand(d.knuckL, d.palmL, B.handL); this.handR = hand(d.knuckR, d.palmR, B.handR);
    this.hipH = this.rest[0].y; this.ankleH = (this.rest[B.footL].y + this.rest[B.footR].y) / 2;
  }
}

const _d = new THREE.Vector3(), _p = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion();
/** Two-bone reach. Writes both rotations; `mid` and `end` receive the joint positions reached. */
export function reach(l: Limb, from: THREE.Vector3, to: THREE.Vector3, pole: THREE.Vector3, q1: THREE.Quaternion, q2: THREE.Quaternion, mid: THREE.Vector3, end: THREE.Vector3) {
  _d.subVectors(to, from); let L = _d.length(); if (L < 1e-5) { _d.set(0, -1, 0); L = 1e-5; } else _d.multiplyScalar(1 / L);
  L = Math.min(Math.max(L, Math.abs(l.l1 - l.l2) + 0.02, 0.16), (l.l1 + l.l2) * 0.9985);
  const c = Math.min(1, Math.max(-1, (l.l1 * l.l1 + L * L - l.l2 * l.l2) / (2 * l.l1 * L))), s = Math.sqrt(1 - c * c);
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) _p.set(0, 0, -1).addScaledVector(_d, _d.z); _p.normalize();
  _n.crossVectors(_p, _d).normalize();
  mid.copy(from).addScaledVector(_d, l.l1 * c).addScaledVector(_p, l.l1 * s); end.copy(from).addScaledVector(_d, L);
  _u.subVectors(mid, from); _f.subVectors(end, mid);
  basisQ(_u, _n, q1).multiply(l.r1); basisQ(_f, _n, q2).multiply(l.r2);
}
/** Limb rotations from two directions and a hinge axis (ragdoll). */
export function limbFrom(l: Limb, u: THREE.Vector3, f: THREE.Vector3, n: THREE.Vector3, q1: THREE.Quaternion, q2: THREE.Quaternion) { basisQ(u, n, q1).multiply(l.r1); basisQ(f, n, q2).multiply(l.r2); }

/** Part of `q` that turns about `axis`, scaled by `k`. */
export function twistOf(q: THREE.Quaternion, axis: THREE.Vector3, k: number, out: THREE.Quaternion) {
  const d = q.x * axis.x + q.y * axis.y + q.z * axis.z; let a = 2 * Math.atan2(d, q.w); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2;
  return out.setFromAxisAngle(axis, Math.max(-1.6, Math.min(1.6, a)) * k);
}
export const eq = (x: number, y: number, z: number, out = _q) => {
  // yaw (Y), then pitch (X), then roll (Z)
  const a = Math.cos(x / 2), b = Math.sin(x / 2), c = Math.cos(y / 2), d = Math.sin(y / 2), e = Math.cos(z / 2), f = Math.sin(z / 2);
  return out.set(b * c * e + a * d * f, a * d * e - b * c * f, a * c * f - b * d * e, a * c * e + b * d * f);
};
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Bank of critically damped springs, exact for any time step. */
export class Springs {
  x: Float64Array; v: Float64Array; t: Float64Array; w: Float64Array;
  constructor(n: number, w = 10) { this.x = new Float64Array(n); this.v = new Float64Array(n); this.t = new Float64Array(n); this.w = new Float64Array(n).fill(w); }
  step(dt: number) {
    const { x, v, t, w } = this; let lw = -1, e = 0;
    for (let i = 0; i < x.length; i++) { if (w[i] !== lw) { lw = w[i]; e = Math.exp(-lw * dt); } const a = x[i] - t[i], b = v[i] + lw * a; x[i] = t[i] + (a + b * dt) * e; v[i] = (v[i] - lw * b * dt) * e; }
  }
  snap() { this.x.set(this.t); this.v.fill(0); }
}
