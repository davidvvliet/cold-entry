/** Long coats and rain capes: a net of extra bones round the hips or the shoulders. Heavy cloth: it keeps most of its cut, hangs, comes along late, is pushed out by knees and elbows, and lies on the floor when he does. */
import * as THREE from 'three';
import { B } from './charRig';
import type { CharacterModel } from './characterModel';

/** first bone; columns round the body, rows downwards (row by row); the bone it hangs from; where it is sewn on, one point per column */
export interface ClothData { first: number; cols: number; rows: number; from: string; top: number[]; /** a cape, open in front: the first and the last column are its edges */ open?: boolean; /** a skirt: closed in front, it lies over the knees of someone who sits or crouches */ lap?: boolean }
/** limbs that push it out: from, to, how thick at each end (with the clothes on them) */
const LIMBS: Record<string, [string, string, number, number][]> = {
  hips: [['thighL', 'shinL', 0.112, 0.090], ['thighR', 'shinR', 0.112, 0.090], ['shinL', 'footL', 0.090, 0.075], ['shinR', 'footR', 0.090, 0.075]],
  chest: [['uarmL', 'farmL', 0.092, 0.074], ['uarmR', 'farmR', 0.092, 0.074], ['farmL', 'handL', 0.074, 0.060], ['farmR', 'handR', 0.074, 0.060]],
};
LIMBS.cape = [['uarmL', 'farmL', 0.122, 0.112], ['uarmR', 'farmR', 0.122, 0.112], ['farmL', 'handL', 0.112, 0.085], ['farmR', 'handR', 0.112, 0.085], /* round the coat's sleeves */ ['hips', 'chest', 0.150, 0.150], ['thighL', 'shinL', 0.140, 0.150], ['thighR', 'shinR', 0.140, 0.150], ['shinL', 'footL', 0.130, 0.10], ['shinR', 'footR', 0.130, 0.10]];
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), h0 = V(), t0 = V(), n0 = V(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), id = (n: string) => B[n as keyof typeof B] as number;
/** a turned frame from "along the hem" and "down the cloth" */
function frame(o: THREE.Quaternion, h: THREE.Vector3, t: THREE.Vector3) { t.normalize(); n0.crossVectors(h, t); if (n0.lengthSq() < 1e-9) n0.set(0, 0, 1); n0.normalize(); h0.crossVectors(t, n0); return o.setFromRotationMatrix(m.makeBasis(h0, t, n0)); }

// lengths and dot products are written out below: as calls each result becomes a number object, 34 KB a frame
export class Cloth {
  /** in the world, sewn row first */
  private x: THREE.Vector3[]; private was: THREE.Vector3[]; private want: THREE.Vector3[]; private half: THREE.Vector3[]; private soft: THREE.Vector3[]; private off: THREE.Vector3[]; private out: THREE.Vector3[]; private down: number[] = []; private round: number[] = []; private turn: THREE.Quaternion[]; private at = V(); private fresh = true; private limbs: { a: THREE.Vector3; b: THREE.Vector3; p: number; q: number; r: number; s: number; /** the same two joints when he stands, from the bone the cloth hangs from */ a0: THREE.Vector3; b0: THREE.Vector3 }[]; /** 0..1 how far the legs have come from standing to where they are */ private lift = 1; private anchor: number; /** where the seam and the limbs were when it was last worked out, and for how long it has hung still */ private last: THREE.Vector3[]; private calm = 0; private q = new THREE.Quaternion();
  constructor(private d: ClothData, rest: THREE.Vector3[]) {
    const n = d.cols * (d.rows + 1), s = rest[d.first]; void s; this.anchor = id(d.from); const o = rest[this.anchor], mk = () => Array.from({ length: n }, V); this.x = mk(); this.was = mk(); this.want = mk(); this.half = mk(); this.soft = mk(); this.out = mk();
    this.off = Array.from({ length: n }, (_, i) => (i < d.cols ? V().fromArray(d.top, i * 3) : rest[d.first + i - d.cols].clone()).sub(o)); this.limbs = LIMBS[d.open ? 'cape' : d.from].map(([p, q, r, s]) => ({ a: V(), b: V(), p: id(p), q: id(q), r, s, a0: rest[id(p)].clone().sub(o), b0: rest[id(q)].clone().sub(o) }));
    for (let i = 0; i < n; i++) { const k = i % d.cols, r = i - k; this.down.push(i < d.cols ? 0 : this.off[i].distanceTo(this.off[i - d.cols])); this.round.push(this.off[i].distanceTo(this.off[r + (k + 1) % d.cols])); this.out[i].set(this.off[i].x, 0, this.off[i].z).normalize(); }
    this.last = Array.from({ length: 2 * this.limbs.length + 3 }, V);
    this.turn = this.off.map((_, i) => { const q = new THREE.Quaternion(); this.along(this.off, i); return frame(q, a, b).clone().invert(); });
  }
  private along(x: THREE.Vector3[], i: number) { const { cols, rows, open } = this.d, k = i % cols, r = (i - k) / cols; a.subVectors(x[r * cols + (open ? Math.min(cols - 1, k + 1) : (k + 1) % cols)], x[r * cols + (open ? Math.max(0, k - 1) : (k + cols - 1) % cols)]); b.subVectors(x[Math.min(rows, r + 1) * cols + k], x[Math.max(0, r - 1) * cols + k]); }
  /** Places the bones, in the man's own space. dt 0: no time has passed. */
  update(man: CharacterModel, P: THREE.Vector3[], O: THREE.Quaternion[], dt: number, /** seen from far: carried along with him, in fewer steps */ far = false) {
    const { d, x, was, want, off, out, limbs } = this, W = man.group.matrixWorld, n = x.length, C = d.cols, E = d.open ? C - 1 : C, skirt = d.from === 'hips', keep = man.dead ? Math.max(0.03, 1 - man.deathTime * 1.8) : d.lap ? 0.4 : 1; /* let go, it no longer hangs to its cut */ this.thick = skirt && man.mirrored ? 1.3 : 1; /* the player in the glass is looked at from an arm's length: no trouser leg through his jacket */ this.q.setFromRotationMatrix(W); const floor = a.setFromMatrixPosition(W).y + 0.012; const gone = this.at.distanceToSquared(a) > (far ? 1 : 0.25); if (far && !gone) { c.subVectors(a, this.at).multiplyScalar(0.85); for (let i = 0; i < n; i++) { x[i].add(c); was[i].add(c); } } this.at.copy(a); if (gone) this.fresh = true;
    const A = P[this.anchor], Q = O[this.anchor]; for (let i = 0; i < n; i++) want[i].copy(off[i]).applyQuaternion(Q).add(A).applyMatrix4(W);
    for (const l of limbs) { l.a.copy(P[l.p]).applyMatrix4(W); l.b.copy(P[l.q]).applyMatrix4(W); if (this.lift < 1) { l.a.lerp(b.copy(l.a0).applyQuaternion(Q).add(A).applyMatrix4(W), 1 - this.lift); l.b.lerp(b.copy(l.b0).applyQuaternion(Q).add(A).applyMatrix4(W), 1 - this.lift); } }
    if (dt > 0 && !this.fresh && this.lift === 1) { // hangs still while he keeps still: nothing to work out
      const { last } = this; let stir = false; const see = (i: number, p: THREE.Vector3) => { if (last[i].distanceToSquared(p) > 1e-6) { last[i].copy(p); stir = true; } }; limbs.forEach((l, i) => { see(2 * i, l.a); see(2 * i + 1, l.b); }); for (let i = 0; i < 3; i++) see(2 * limbs.length + i, want[Math.floor(i * C / 3)]);
      if (stir) this.calm = 0; else if (this.calm > 1 && !(man.dead && man.deathTime < 4)) return; else this.calm += dt; }
    const settle = this.fresh; if (settle) { this.calm = 0; for (let i = 0; i < n; i++) { x[i].copy(want[i]); was[i].copy(want[i]); } this.fresh = false; if (d.lap && this.lift === 1) { for (let i = 0; i < 24; i++) { this.lift = i / 24; this.update(man, P, O, 1 / 30); } this.lift = 1; this.q.setFromRotationMatrix(W); for (const l of limbs) { l.a.copy(P[l.p]).applyMatrix4(W); l.b.copy(P[l.q]).applyMatrix4(W); } for (let i = 0; i < n; i++) want[i].copy(off[i]).applyQuaternion(Q).add(A).applyMatrix4(W); } } // a skirt is carried up by the knees, from standing
    const lies = man.dead ? Math.min(1, man.deathTime * 1.5) : 0, twist = 0.8 - 0.35 * lies;
    const steps = settle ? 12 : dt > 0 ? Math.min(far ? 2 : 4, Math.ceil(dt * 90)) : 0, h = settle ? 1 / 90 : dt / Math.max(1, steps), drag = Math.exp(-h * 3.2);
    for (let i = 0; i < C; i++) { was[i].copy(x[i]); if (!steps) x[i].copy(want[i]); }
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < C; i++) x[i].copy(was[i]).lerp(want[i], (s + 1) / steps);
      for (let i = C; i < n; i++) {
        const p = x[i], w = was[i]; a.subVectors(p, w).multiplyScalar(drag); if ((a.x * a.x + a.y * a.y + a.z * a.z) > 0.01) a.setLength(0.1); w.copy(p); p.add(a); p.y -= 9.8 * h * h * (man.dead ? 0.9 : 0.55); const row = (i / C | 0) / d.rows, k = 1 - Math.exp(-h * (skirt ? 26 - 17 * row : 34 - 16 * row)); p.lerp(want[i], k * 0.5 * keep);
      }
      for (let it = 0; it < 3; it++) {
        for (let i = C; i < n; i++) { const p = x[i], u = x[i - C]; a.subVectors(p, u); const l = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) || 1, e = (l - this.down[i]) / l; if (i < 2 * C) p.addScaledVector(a, -e); else { p.addScaledVector(a, -e * 0.7); u.addScaledVector(a, e * 0.3); } }
        for (let r = 1; r <= d.rows; r++) for (let k = 0; k < E; k++) { const p = x[r * C + k], q = x[r * C + (k + 1) % C]; a.subVectors(q, p); const l = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) || 1, L = this.round[r * C + k], e = l > L * 1.04 ? (l - L * 1.04) / l : l < L * 0.74 ? (l - L * 0.74) / l : 0; if (e) { p.addScaledVector(a, e * 0.4); q.addScaledVector(a, -e * 0.4); } }
        // bending: heavy cloth will not fold back on itself between two rows, nor between two gores
        for (let i = 2 * C; i < n; i++) { const p = x[i], u = x[i - 2 * C], L = (this.down[i] + this.down[i - C]) * 0.86; a.subVectors(p, u); const l = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) || 1; if (l < L) { p.addScaledVector(a, ((L - l) / l) * 0.6); if (i >= 3 * C) u.addScaledVector(a, -((L - l) / l) * 0.25); } }
        for (let r = 1; r <= d.rows; r++) for (let k = 0; k < (d.open ? C - 2 : C); k++) { const p = x[r * C + k], q = x[r * C + (k + 2) % C], L = (this.round[r * C + k] + this.round[r * C + (k + 1) % C]) * 0.62; a.subVectors(q, p); const l = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) || 1; if (l < L) { const e = ((L - l) / l) * 0.3; p.addScaledVector(a, -e); q.addScaledVector(a, e); } }
        for (let i = C; i < n; i++) this.push(x[i], out[i], 1);
        for (let r = 1; r <= d.rows; r++) for (let k = 0; k < E; k++) { const p = x[r * C + k], q = x[r * C + (k + 1) % C]; c.addVectors(p, q).multiplyScalar(0.5); b.copy(c); this.push(c, out[r * C + k], 1); c.sub(b); if ((c.x * c.x + c.y * c.y + c.z * c.z) > 0) { p.add(c); q.add(c); } } // a knee between two bones
        // sewn on, it leaves the seam the way it was cut; further down each piece bends only so far from the one above
        for (let i = C; i < n; i++) { const one = i < 2 * C; if (one) t0.subVectors(want[i], want[i - C]); else t0.subVectors(x[i - C], x[i - 2 * C]); a.subVectors(x[i], x[i - C]); const l = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) || 1, L = Math.sqrt(t0.x * t0.x + t0.y * t0.y + t0.z * t0.z) || 1, co = (a.x * t0.x + a.y * t0.y + a.z * t0.z) / (l * L), least = one ? 0.62 : 0.45; if (co < least) { t0.multiplyScalar(1 / L); a.addScaledVector(t0, -co * l); const s1 = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z); if (s1 < 1e-5) continue; a.multiplyScalar((l * Math.sqrt(1 - least * least)) / s1).addScaledVector(t0, l * least); x[i].copy(x[i - C]).add(a); } }
        for (let i = C; i < n; i++) if (x[i].y < floor) { x[i].y = floor; was[i].x += (x[i].x - was[i].x) * 0.6; was[i].z += (x[i].z - was[i].z) * 0.6; }
      }
    }
    // drawn, a fallen man's cloth lies in broad folds: each point goes part of the way to the middle of its neighbours, so no pleat is pinched until its skin stands on edge
    let y = x; if (lies) for (let pass = 0; pass < 2; pass++) { const from = y, to = pass ? this.soft : this.half; for (let i = 0; i < n; i++) { to[i].copy(from[i]); if (i < C) continue; const k = i % C, r = i - k, edge = !!d.open && (k === 0 || k === C - 1); a.copy(from[i - C]); let w = 1; if (i + C < n) { a.add(from[i + C]); w++; } else { a.addScaledVector(from[i], 1); w++; } if (!edge) { a.addScaledVector(from[r + (k + 1) % C], 1.5).addScaledVector(from[r + (k + C - 1) % C], 1.5); w += 3; } to[i].lerp(a.multiplyScalar(1 / w), (edge ? 0.2 : 0.55) * lies); } y = to; }
    inv.copy(W).invert(); this.q.invert(); const Y = this.q, G = d.first - C; for (let i = C; i < n; i++) { this.along(y, i); frame(O[G + i], a, b).multiply(this.turn[i]).premultiply(Y); P[G + i].copy(y[i]).applyMatrix4(inv); }
    // thick cloth folds, it does not wring: no bone turns far against the one above it or its neighbours, or the skin between them tears
    for (let pass = 0; pass < (lies ? 4 : 2); pass++) for (let i = C; i < n; i++) { const k = i % C, o = O[G + i]; this.near(o, i < 2 * C ? Q : O[G + i - C], i < 2 * C ? 0.95 : 0.9 - 0.3 * lies); if (k || !d.open) this.near(o, O[G + i - k + (k + C - 1) % C], twist); if (k < C - 1 || !d.open) this.near(o, O[G + i - k + (k + 1) % C], twist); }
  }
  private near(o: THREE.Quaternion, to: THREE.Quaternion, most: number) { const t = o.angleTo(to); if (t > most) o.slerp(to, 1 - most / t); }
  /** Out of the arms and legs, away from the middle of the body when it is deep inside. */
  private thick = 1; private push(p: THREE.Vector3, side: THREE.Vector3, k: number) {
    for (const l of this.limbs) { t0.subVectors(l.b, l.a); a.subVectors(p, l.a); const u = Math.min(1, Math.max(0, (a.x * t0.x + a.y * t0.y + a.z * t0.z) / Math.max(1e-6, (t0.x * t0.x + t0.y * t0.y + t0.z * t0.z)))), R = (l.r + (l.s - l.r) * u) * this.thick; h0.copy(l.a).addScaledVector(t0, u); a.subVectors(p, h0); const q = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z); if (q >= R) continue; n0.copy(side).applyQuaternion(this.q); a.multiplyScalar(1 / Math.max(q, 1e-4)); if ((a.x * n0.x + a.y * n0.y + a.z * n0.z) < 0.25) a.addScaledVector(n0, 1.0 - (a.x * n0.x + a.y * n0.y + a.z * n0.z)).normalize(); p.addScaledVector(a, (R - q) * k); }
  }
}
