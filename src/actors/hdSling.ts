/** The gun's strap: over the left shoulder, across the back, under the right arm and back to the gun (or across the chest when the gun hangs behind). A chain of bones; the free spans sag by the slack that is left and swing late. */
import * as THREE from 'three';
import { B } from './charRig';
import { GUN, type GunName } from '../weapon/guns';
import type { CharacterModel } from './characterModel';

export interface SlingData { /** first bone, how many hang in front of the body, lie on it, and hang behind */ first: number; n: [number, number, number]; length: number; /** points and outward normals on the clothes at rest: gun in front, gun on the back */ worn: [number[], number[]][]; /** pouches on the chest the hanging strap must pass in front of: bottom, top, half width, how far forward, at rest */ keep?: number[]; }
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), n0 = V(), t = V(), X = V(), Z = V(), m = new THREE.Matrix4(), b4 = new THREE.Quaternion();
const G = 9.8, /** how far in front of the left hand's place the front hook sits */ HOOK: Record<string, number> = { mp5: 0.078, akms: 0.068, aks74u: 0.076, uzi: 0.057 };
export class Sling {
  private p: THREE.Vector3[]; private n: THREE.Vector3[]; private sag = [V(), V()]; private vel = [V(), V()]; private from = [V(), V()]; private fresh = true;
  constructor(private s: SlingData) { const k = s.n[0] + s.n[1] + s.n[2]; this.p = Array.from({ length: k }, V); this.n = Array.from({ length: k }, V); }
  /** Places the chain in the group's space. dt 0: no time has passed. */
  update(man: CharacterModel, P: THREE.Vector3[], O: THREE.Quaternion[], dt: number) {
    const { s, p, n } = this, j = man.joints, [nf, nw, nr] = s.n, g = j.strap ?? j.mesh, name = j.strap ? j.strap.gun : j.gun, spec = name ? GUN[name as GunName] : null, C = P[B.chest], Q = O[B.chest], rest = j.rest[B.chest];
    if (!g || !spec) return;
    a.copy(g.position).sub(C).applyQuaternion(Q.clone().invert()); const back = THREE.MathUtils.smoothstep(a.z, 0.02, 0.14);
    for (let i = 0; i < nw; i++) { const at = (o: THREE.Vector3, k: 0 | 1) => { const f = s.worn[0][k], q = s.worn[1][k]; o.set(f[i * 3] + (q[i * 3] - f[i * 3]) * back, f[i * 3 + 1] + (q[i * 3 + 1] - f[i * 3 + 1]) * back, f[i * 3 + 2] + (q[i * 3 + 2] - f[i * 3 + 2]) * back); }; at(p[nf + i], 0); at(n[nf + i], 1); p[nf + i].multiply(j.scale).sub(rest).applyQuaternion(Q).add(C); n[nf + i].normalize().applyQuaternion(Q); }
    // where it is hooked to the gun
    const F = c.set(-0.02, spec.sight[1] - 0.046, spec.fore[2] - (HOOK[name ?? ''] ?? 0.045)).applyQuaternion(g.quaternion).add(g.position), R = d.set(-0.014, spec.sight[1] - 0.055, 0.075).applyQuaternion(g.quaternion).add(g.position), side = n0.set(-1, 0, 0).applyQuaternion(g.quaternion);
    if (name === 'ferrant') { F.set(0, -0.029, -0.602).applyQuaternion(g.quaternion).add(g.position); R.set(0, -0.1, 0.186).applyQuaternion(g.quaternion).add(g.position); } // its swivels: on the tube, under the butt
    if (j.gun === 'skorpion') { R.set(-0.004, spec.sight[1] - 0.031, 0.041).applyQuaternion(g.quaternion).add(g.position); F.copy(R); F.y -= 0.004; } // too short for two hooks: one ring at the back of the receiver
    if (j.dropped) { F.copy(p[nf]).addScaledVector(n[nf], 0.12); F.y -= 0.16; R.copy(p[nf + nw - 1]).addScaledVector(n[nf + nw - 1], 0.1); R.y -= 0.14; side.copy(n[nf]); } // let go: the ends lie by the body
    const side0 = side.clone(), d0 = F.distanceTo(p[nf]), d1 = R.distanceTo(p[nf + nw - 1]);
    let worn = 0; for (let i = 1; i < nw; i++) worn += p[nf + i].distanceTo(p[nf + i - 1]); const slack = Math.max(0.004, s.length - worn - d0 - d1);
    for (let e = 0; e < 2; e++) {
      const A = e ? p[nf + nw - 1] : F, Bq = e ? R : p[nf], D = e ? d1 : d0, w = slack * D / Math.max(0.05, d0 + d1), deep = Math.min(0.17, Math.sqrt(0.375 * w * D)), o = this.sag[e], v = this.vel[e]; a.copy(A).add(Bq).multiplyScalar(0.5);
      // a pendulum in the man's own space: drops, and stays behind when the ends move
      if (this.fresh) { o.set(0, -deep, 0); v.set(0, 0, 0); } else if (dt > 0) { b.copy(a).sub(this.from[e]); if ((b.x * b.x + b.y * b.y + b.z * b.z) < 0.09) o.addScaledVector(b, -0.55); for (let h = 0; h < 2; h++) { const q = dt / 2, w2 = G / Math.max(0.05, deep) * 0.5; v.x += (-o.x * w2 - v.x * 5) * q; v.y += ((-deep - o.y) * w2 - v.y * 5) * q; v.z += (-o.z * w2 - v.z * 5) * q; o.addScaledVector(v, q); } if (Math.sqrt(o.x * o.x + o.y * o.y + o.z * o.z) > deep * 1.05) o.setLength(deep * 1.05); }
      this.from[e].copy(a); const k = e ? nr : nf, base = e ? nf + nw : 0;
      for (let i = 0; i < k; i++) { const u = e ? (i + 1) / k : i / k; p[base + i].copy(A).lerp(Bq, u).addScaledVector(o, 4 * u * (1 - u)); const q = e ? n[nf + nw - 1] : n[nf], gunward = e ? u : 1 - u; n[base + i].copy(q).lerp(side, gunward * gunward).normalize(); }
    }
    // a strap under a hand that holds the fore-end passes below the knuckles and the wrist, not through them
    const hold = j.dropped || j.gun === 'skorpion' ? 0 : THREE.MathUtils.smoothstep(j.grip[0], 0.3, 0.9) * (1 - back); if (hold > 0) for (const [i, u, v, h, w] of [[1, B.handL, B.fingL, 0.8, 0.084], [2, B.handL, B.farmL, 0.42, 0.078]] as const) {
      a.copy(P[u]).lerp(P[v], h).addScaledVector(side0, 0.030); a.y -= w; p[i].lerp(a, hold); b.set(0, -1, 0).addScaledVector(side0, 0.35).normalize(); n[i].lerp(b, hold * 0.8).normalize(); }
    if (s.keep && !j.dropped && back < 0.5) for (let i = 0; i < nf; i++) { // over the pouches on his chest, not through them
      const [y0, y1, w, z] = s.keep; a.copy(p[i]).sub(C).applyQuaternion(b4.copy(Q).invert()).add(rest).divide(j.scale); const in_ = THREE.MathUtils.smoothstep(a.y, y0 - 0.06, y0) * (1 - THREE.MathUtils.smoothstep(a.y, y1 + 0.03, y1 + 0.13)) * (1 - THREE.MathUtils.smoothstep(Math.abs(a.x), w, w + 0.06)); if (in_ <= 0 || a.z < z) continue;
      a.z += (z - a.z) * in_; p[i].copy(a.multiply(j.scale).sub(rest).applyQuaternion(Q).add(C)); b.set(0, 0, -1).applyQuaternion(Q); n[i].lerp(b, in_).normalize(); }
    this.fresh = false;
    for (let i = 0; i < p.length; i++) { t.copy(p[Math.min(p.length - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize(); Z.copy(n[i]).negate(); Z.addScaledVector(t, -(Z.x * t.x + Z.y * t.y + Z.z * t.z)); if (Z.x * Z.x + Z.y * Z.y + Z.z * Z.z < 1e-6) Z.set(t.z, 0, -t.x); Z.normalize(); X.crossVectors(t, Z); m.makeBasis(X, t, Z); O[s.first + i].setFromRotationMatrix(m); P[s.first + i].copy(p[i]); }
  }
}
