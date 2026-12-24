/** Long coats and rain capes: a net of extra bones round the hips or the shoulders. Heavy cloth: it keeps most of its cut, hangs, comes along late, is pushed out by knees and elbows, and lies on the floor when he does. */
import * as THREE from 'three';
import { B } from './charRig';
import type { CharacterModel } from './characterModel';

/** first bone; columns round the body, rows downwards (row by row); the bone it hangs from; where it is sewn on, one point per column */
export interface ClothData { first: number; cols: number; rows: number; from: string; top: number[] }
/** limbs that push it out: from, to, how thick at each end (with the clothes on them) */
const LIMBS: Record<string, [string, string, number, number][]> = {
  hips: [['thighL', 'shinL', 0.112, 0.090], ['thighR', 'shinR', 0.112, 0.090], ['shinL', 'footL', 0.090, 0.075], ['shinR', 'footR', 0.090, 0.075]],
  chest: [['uarmL', 'farmL', 0.092, 0.074], ['uarmR', 'farmR', 0.092, 0.074], ['farmL', 'handL', 0.074, 0.060], ['farmR', 'handR', 0.074, 0.060]],
};
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), h0 = V(), t0 = V(), n0 = V(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), id = (n: string) => B[n as keyof typeof B] as number;
/** a turned frame from "along the hem" and "down the cloth" */
function frame(o: THREE.Quaternion, h: THREE.Vector3, t: THREE.Vector3) { t.normalize(); n0.crossVectors(h, t); if (n0.lengthSq() < 1e-9) n0.set(0, 0, 1); n0.normalize(); h0.crossVectors(t, n0); return o.setFromRotationMatrix(m.makeBasis(h0, t, n0)); }

export class Cloth {
  /** in the world, sewn row first */
  private x: THREE.Vector3[]; private was: THREE.Vector3[]; private want: THREE.Vector3[]; private off: THREE.Vector3[]; private out: THREE.Vector3[]; private down: number[] = []; private round: number[] = []; private turn: THREE.Quaternion[]; private at = V(); private fresh = true; private limbs: { a: THREE.Vector3; b: THREE.Vector3; p: number; q: number; r: number; s: number }[]; private anchor: number; private q = new THREE.Quaternion();
  constructor(private d: ClothData, rest: THREE.Vector3[]) {
    const n = d.cols * (d.rows + 1), s = rest[d.first]; void s; this.anchor = id(d.from); const o = rest[this.anchor], mk = () => Array.from({ length: n }, V); this.x = mk(); this.was = mk(); this.want = mk(); this.out = mk();
    this.off = Array.from({ length: n }, (_, i) => (i < d.cols ? V().fromArray(d.top, i * 3) : rest[d.first + i - d.cols].clone()).sub(o)); this.limbs = LIMBS[d.from].map(([p, q, r, s]) => ({ a: V(), b: V(), p: id(p), q: id(q), r, s }));
    for (let i = 0; i < n; i++) { const k = i % d.cols, r = i - k; this.down.push(i < d.cols ? 0 : this.off[i].distanceTo(this.off[i - d.cols])); this.round.push(this.off[i].distanceTo(this.off[r + (k + 1) % d.cols])); this.out[i].set(this.off[i].x, 0, this.off[i].z).normalize(); }
    this.turn = this.off.map((_, i) => { const q = new THREE.Quaternion(); this.along(this.off, i); return frame(q, a, b).clone().invert(); });
  }
  private along(x: THREE.Vector3[], i: number) { const { cols, rows } = this.d, k = i % cols, r = (i - k) / cols; a.subVectors(x[r * cols + (k + 1) % cols], x[r * cols + (k + cols - 1) % cols]); b.subVectors(x[Math.min(rows, r + 1) * cols + k], x[Math.max(0, r - 1) * cols + k]); }
  /** Places the bones, in the man's own space. dt 0: no time has passed. */
  update(man: CharacterModel, P: THREE.Vector3[], O: THREE.Quaternion[], dt: number) {
    const { d, x, was, want, off, out, limbs } = this, W = man.group.matrixWorld, n = x.length, C = d.cols, skirt = d.from === 'hips'; this.q.setFromRotationMatrix(W); const floor = a.setFromMatrixPosition(W).y + 0.012; const far = this.at.distanceToSquared(a) > 0.25; this.at.copy(a); if (far) this.fresh = true;
    const A = P[this.anchor], Q = O[this.anchor]; for (let i = 0; i < n; i++) want[i].copy(off[i]).applyQuaternion(Q).add(A).applyMatrix4(W);
    for (const l of limbs) { l.a.copy(P[l.p]).applyMatrix4(W); l.b.copy(P[l.q]).applyMatrix4(W); }
    const settle = this.fresh; if (settle) { for (let i = 0; i < n; i++) { x[i].copy(want[i]); was[i].copy(want[i]); } this.fresh = false; }
    const steps = settle ? 12 : dt > 0 ? Math.min(4, Math.ceil(dt * 90)) : 0, h = settle ? 1 / 90 : dt / Math.max(1, steps), drag = Math.exp(-h * 3.2);
    for (let i = 0; i < C; i++) { was[i].copy(x[i]); if (!steps) x[i].copy(want[i]); }
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < C; i++) x[i].copy(was[i]).lerp(want[i], (s + 1) / steps);
      for (let i = C; i < n; i++) {
        const p = x[i], w = was[i]; a.subVectors(p, w).multiplyScalar(drag); if (a.lengthSq() > 0.01) a.setLength(0.1); w.copy(p); p.add(a); p.y -= 9.8 * h * h * 0.55; const row = (i / C | 0) / d.rows, k = 1 - Math.exp(-h * (skirt ? 26 - 17 * row : 34 - 16 * row)); p.lerp(want[i], k * 0.5);
      }
      for (let it = 0; it < 3; it++) {
        for (let i = C; i < n; i++) { const p = x[i], u = x[i - C]; a.subVectors(p, u); const l = a.length() || 1, e = (l - this.down[i]) / l; if (i < 2 * C) p.addScaledVector(a, -e); else { p.addScaledVector(a, -e * 0.7); u.addScaledVector(a, e * 0.3); } }
        for (let r = 1; r <= d.rows; r++) for (let k = 0; k < C; k++) { const p = x[r * C + k], q = x[r * C + (k + 1) % C]; a.subVectors(q, p); const l = a.length() || 1, L = this.round[r * C + k], e = l > L * 1.04 ? (l - L * 1.04) / l : l < L * 0.62 ? (l - L * 0.62) / l : 0; if (e) { p.addScaledVector(a, e * 0.4); q.addScaledVector(a, -e * 0.4); } }
        for (let i = C; i < n; i++) this.push(x[i], out[i], 1);
        for (let r = 1; r <= d.rows; r++) for (let k = 0; k < C; k++) { const p = x[r * C + k], q = x[r * C + (k + 1) % C]; c.addVectors(p, q).multiplyScalar(0.5); b.copy(c); this.push(c, out[r * C + k], 1); c.sub(b); if (c.lengthSq() > 0) { p.add(c); q.add(c); } } // a knee between two bones
        for (let i = C; i < n; i++) if (x[i].y < floor) { x[i].y = floor; was[i].x += (x[i].x - was[i].x) * 0.6; was[i].z += (x[i].z - was[i].z) * 0.6; }
      }
    }
    inv.copy(W).invert(); this.q.invert(); const Y = this.q, G = d.first - C; for (let i = C; i < n; i++) { this.along(x, i); frame(O[G + i], a, b).multiply(this.turn[i]).premultiply(Y); P[G + i].copy(x[i]).applyMatrix4(inv); }
  }
  /** Out of the arms and legs, away from the middle of the body when it is deep inside. */
  private push(p: THREE.Vector3, side: THREE.Vector3, k: number) {
    for (const l of this.limbs) { t0.subVectors(l.b, l.a); const u = Math.min(1, Math.max(0, a.subVectors(p, l.a).dot(t0) / Math.max(1e-6, t0.lengthSq()))), R = l.r + (l.s - l.r) * u; h0.copy(l.a).addScaledVector(t0, u); a.subVectors(p, h0); const q = a.length(); if (q >= R) continue; n0.copy(side).applyQuaternion(this.q); a.multiplyScalar(1 / Math.max(q, 1e-4)); if (a.dot(n0) < 0.25) a.addScaledVector(n0, 1.0 - a.dot(n0)).normalize(); p.addScaledVector(a, (R - q) * k); }
  }
}
