import * as THREE from 'three';
import { texture } from '../core/assets';
import { materialFromKey, type PsMaterial } from '../core/psmaterial';

/**
 * Gloved hands as posable low-poly skins, rebuilt from joint angles whenever the pose changes.
 * Hand frame (right hand, palm down): x towards the little finger, y out of the back of the hand, -z along the fingers,
 * origin at the wrist. The left hand is the mirror image, so its thumb is on +x.
 */
type V = [number, number, number];
/** 20 angles in radians: index, middle, ring, little = [spread, knuckle, middle joint, end joint]; thumb = [out, down, middle, end]. */
export type HandPose = number[];
const D = Math.PI / 180;
export const pose = (i: number[], m: number[], r: number[], l: number[], t: number[]): HandPose => [...i, ...m, ...r, ...l, ...t].map((a) => a * D);
export const POSES = {
  open: pose([-6, 10, 14, 8], [-1, 8, 12, 8], [4, 10, 14, 8], [10, 14, 18, 10], [52, 18, 8, 8]),
  relaxed: pose([-3, 24, 34, 18], [0, 30, 40, 20], [2, 36, 44, 22], [5, 42, 46, 24], [38, 30, 16, 14]),
  fist: pose([-2, 70, 85, 45], [0, 75, 90, 48], [1, 78, 90, 48], [2, 80, 90, 48], [22, 48, 40, 38]),
};
/** mm: knuckle position, bone lengths, radius */
const FINGERS: { a: V; l: V; r: number }[] = [
  { a: [-31.5, 0.5, -93], l: [46, 27, 25], r: 10.6 }, { a: [-10.5, 2.5, -97], l: [50, 31, 26], r: 10.9 },
  { a: [10.5, 1, -92.5], l: [46, 29, 25], r: 10.3 }, { a: [30, -3, -83], l: [36, 22, 22], r: 9.2 },
];
const THUMB = { a: [-17, -7, -16] as V, l: [47, 35, 29] as V, r: 12 };
const SEG = 8, PSEG = 12;

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const nrm = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const crs = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

interface Bone { p: V; d: V; n: V; s: V; len: number; r: number }
/** Joint positions and directions for one digit; 0..3 fingers, 4 thumb. */
export function digit(pz: HandPose, f: number): Bone[] {
  const out: Bone[] = [], q = f * 4;
  if (f < 4) {
    const F = FINGERS[f], y = -pz[q], fw: V = [-Math.sin(y), 0, -Math.cos(y)], s: V = [Math.cos(y), 0, -Math.sin(y)]; let c = 0, p = F.a;
    for (let k = 0; k < 3; k++) { c += pz[q + 1 + k]; const C = Math.cos(c), S = Math.sin(c), d: V = [fw[0] * C, -S, fw[2] * C], n: V = [fw[0] * S, C, fw[2] * S]; out.push({ p, d, n, s, len: F.l[k], r: F.r * [1, 0.93, 0.85][k] }); p = add(p, d, F.l[k]); }
    return out;
  }
  const y = pz[q], dn = pz[q + 1]; let d: V = [-Math.sin(y) * Math.cos(dn), -Math.sin(dn), -Math.cos(y) * Math.cos(dn)];
  const want: V = [0.72, -0.62, -0.1], k0 = want[0] * d[0] + want[1] * d[1] + want[2] * d[2]; let g = nrm(add(want, d, -k0)); let p: V = THUMB.a;
  for (let k = 0; k < 3; k++) {
    if (k) { const c = pz[q + 1 + k], C = Math.cos(c), S = Math.sin(c), nd = add([d[0] * C, d[1] * C, d[2] * C], g, S), ng = add([g[0] * C, g[1] * C, g[2] * C], d, -S); d = nd; g = ng; }
    const n: V = [-g[0], -g[1], -g[2]]; out.push({ p, d, n, s: crs(d, n), len: THUMB.l[k], r: THUMB.r * [1.18, 1, 0.92][k] }); p = add(p, d, THUMB.l[k]);
  }
  return out;
}

/** Atlas layout in 0..1 of the 512 px sheet, v from the bottom. */
export const UV = { finger: (f: number) => ({ x: f * 0.125, y: 0, w: 0.125, h: 0.34 }), palm: { x: 0, y: 0.35, w: 0.6, h: 0.45 }, sleeve: { x: 0.64, y: 0, w: 0.36, h: 0.9 } };
export const HANDS_TEX = '../models/hands';
let GM: PsMaterial | undefined, SM: PsMaterial | undefined;
export const gloveMat = (): PsMaterial => (GM ??= materialFromKey(HANDS_TEX + '#spec0.2', 'dynamic'));
export const sleeveMat = (): PsMaterial => (SM ??= materialFromKey(HANDS_TEX, 'dynamic'));
/** What he wears on hands and arms: his own kit; a blue overall and bare hands; a black tailcoat with a white cuff and bare hands; a waiter's white jacket and gloves; a black cloak and black gloves. */
export type Dress = 'kit' | 'overall' | 'tails' | 'waiter' | 'cloak';
export function dress(d: Dress) { const t = texture(HANDS_TEX + (d === 'kit' ? '' : '_' + d)); gloveMat().uniforms.map.value = sleeveMat().uniforms.map.value = t; gloveMat().uniforms.uSpec.value = { kit: 0.2, overall: 0.12, tails: 0.12, waiter: 0, cloak: 0.35 }[d]; }

class Skin {
  pos: number[] = []; uv: number[] = []; idx: number[] = []; same: number[] = [];
  constructor(private mirror: boolean) {}
  begin() { this.pos.length = 0; }
  v(p: V) { this.pos.push((this.mirror ? -p[0] : p[0]) / 1000, p[1] / 1000, p[2] / 1000); return this.pos.length / 3 - 1; }
}

export class HandMesh {
  group = new THREE.Group(); mesh: THREE.Mesh; sleeve: THREE.Mesh;
  /** where the forearm goes from the wrist, in the hand's frame */ fore = new THREE.Vector3(0, 0, 1); /** so many mm longer than usual, for arms stretched out where he can look along them; normally 0 */ reach = 0;
  pose: HandPose = POSES.relaxed.slice();
  private sk: Skin; private slk: Skin; private built = false; private nor!: Float32Array; private snor!: Float32Array; private last = '';
  constructor(public left: boolean) {
    this.sk = new Skin(left); this.slk = new Skin(left);
    this.build(); this.mesh = this.make(this.sk, gloveMat(), this.nor); this.sleeve = this.make(this.slk, sleeveMat(), this.snor); this.group.add(this.mesh, this.sleeve); this.built = true; this.update(true);
  }
  private make(s: Skin, m: PsMaterial, nor: Float32Array) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(s.uv), 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(s.pos.length / 3).fill(1), 1)); g.setIndex(s.idx);
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; return q;
  }
  /** Darken by contact: fn gives 0..1 light for a point and normal in the hand's frame (metres). */
  shade(fn: (p: THREE.Vector3, n: THREE.Vector3) => number) {
    for (const m of [this.mesh, this.sleeve]) { const g = m.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('tint') as THREE.BufferAttribute, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < p.count; i++) t.setX(i, Math.max(0.02, fn(a.fromBufferAttribute(p, i), b.fromBufferAttribute(n, i)))); t.needsUpdate = true; }
  }
  /** While the realistic hands are drawn nobody sees these; only their pose is read. `wake` shapes them again. */ static asleep = false; private static missed = new Set<HandMesh>();
  dispose() { this.mesh.geometry.dispose(); this.sleeve.geometry.dispose(); HandMesh.missed.delete(this); }
  /** A new mission has new hands; the old ones would keep theirs in memory. */ static forget() { HandMesh.missed.clear(); }
  static wake() { if (!HandMesh.asleep) return; HandMesh.asleep = false; for (const h of HandMesh.missed) h.update(true); HandMesh.missed.clear(); }
  update(force = false) {
    if (HandMesh.asleep && !force) { HandMesh.missed.add(this); return; }
    const k = this.pose.map((x) => Math.round(x * 500)).join() + Math.round(this.fore.x * 200) + ',' + Math.round(this.fore.y * 200) + ',' + Math.round(this.fore.z * 200) + (this.reach ? ',' + Math.round(this.reach / 5) : '');
    if (!force && k === this.last) return; this.last = k; this.build();
    for (const [m, s] of [[this.mesh, this.sk], [this.sleeve, this.slk]] as const) { const p = m.geometry.getAttribute('position') as THREE.BufferAttribute; (p.array as Float32Array).set(s.pos); p.needsUpdate = true; m.geometry.getAttribute('normal').needsUpdate = true; }
  }

  private build() {
    const s = this.sk; s.begin(); const first = !this.built, pz = this.pose, L = this.left;
    const grid = (rings: V[][], seg: number, sk: Skin, uv: (i: number, k: number) => [number, number]) => {
      // each ring gets one extra vertex where the texture wraps
      const b = sk.pos.length / 3; rings.forEach((r, i) => { for (let k = 0; k <= seg; k++) { sk.v(r[k % seg]); if (first) { sk.uv.push(...uv(i, k)); sk.same.push(b + i * (seg + 1) + (k % seg)); } } });
      if (first) for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) { const a = b + i * (seg + 1) + k, c = a + seg + 1; if (!L) sk.idx.push(a, c, c + 1, a, c + 1, a + 1); else sk.idx.push(a, c + 1, c, a, a + 1, c + 1); }
      return b;
    };
    const cap = (sk: Skin, b: number, i: number, seg: number, tip: V, uv: [number, number]) => { const t = sk.v(tip); if (first) { sk.uv.push(...uv); sk.same.push(t); for (let k = 0; k < seg; k++) { const a = b + i * (seg + 1) + k; if (!L) sk.idx.push(a, t, a + 1); else sk.idx.push(a, a + 1, t); } } };
    const ring = (c: V, sd: V, n: V, rx: number, ry: number, seg = SEG): V[] => Array.from({ length: seg }, (_, k) => { const a = k / seg * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), q = 1 + 0.07 * Math.sin(a * 2) ** 2; return [0, 1, 2].map((j) => c[j] + sd[j] * C * rx * q + n[j] * S * ry * q) as V; });
    const mid = (a: V, b: V): V => nrm(add(a, b));

    for (let f = 0; f < 5; f++) {
      const B = digit(pz, f), [a, b, c] = B, th = f === 4, R = th ? THUMB.r : FINGERS[f].r, rs: V[][] = [];
      const joint = (p: Bone, q: Bone, r: number, bump: number) => { const n = mid(p.n, q.n), co = Math.max(0.5, p.n[0] * n[0] + p.n[1] * n[1] + p.n[2] * n[2]), k = Math.min(1.16, 1 / co); return ring(add(q.p, n, bump), q.s, n, r, r * k * 0.97); };
      if (!th) {
        const pal: Bone = { ...a, d: [0, 0, -1], n: [0, 1, 0], s: [1, 0, 0] };
        rs.push(ring(add(a.p, [0, -0.6, 19]), pal.s, pal.n, R * 0.95, R * 0.98), joint(pal, a, R, 0.9));
        rs.push(ring(add(a.p, a.d, a.len * 0.52), a.s, a.n, R * 0.93, R * 0.93), joint(a, b, R * 0.95, 0.7));
      } else {
        rs.push(ring(add(a.p, a.d, -4), a.s, a.n, R * 1.25, R * 1.1), ring(add(a.p, a.d, a.len * 0.55), a.s, a.n, R * 1.22, R * 1.12), joint(a, b, R * 1.02, 0.8), ring(add(b.p, b.d, b.len * 0.5), b.s, b.n, R * 0.95, R * 0.92));
      }
      rs.push(...(th ? [joint(b, c, R * 0.94, 0.6)] : [ring(add(b.p, b.d, b.len * 0.5), b.s, b.n, R * 0.88, R * 0.86), joint(b, c, R * 0.87, 0.4)]));
      rs.push(ring(add(add(c.p, c.d, c.len * 0.5), c.n, -0.4), c.s, c.n, R * (th ? 0.93 : 0.85), R * (th ? 0.82 : 0.8)), ring(add(add(c.p, c.d, c.len * 0.87), c.n, -1), c.s, c.n, R * 0.6, R * 0.54));
      // back of the hand ends behind the knuckles, so that they stay round when the fingers bend
      const u = UV.finger(f), vs = th ? [0, 0.22, 0.42, 0.55, 0.68, 0.84, 0.96] : [0, 0.1, 0.29, 0.47, 0.6, 0.72, 0.85, 0.96];
      const g = grid(rs, SEG, s, (i, k) => [u.x + u.w * (0.03 + 0.94 * k / SEG), u.y + u.h * (0.02 + 0.94 * vs[i])]);
      cap(s, g, rs.length - 1, SEG, add(add(c.p, c.d, c.len), c.n, -1.6), [u.x + u.w / 2, u.y + u.h * 0.985]);
    }

    // palm and back of the hand, from the cuff to the knuckles
    let F: V = nrm([L ? -this.fore.x : this.fore.x, this.fore.y, this.fore.z]); if (F[2] < 0.25) F = nrm([F[0], F[1], 0.25]);
    const wx = nrm(crs([0, 1, 0], F)), wy = crs(F, wx), mz = nrm(add(F, [0, 0, 1])), mx = nrm(crs([0, 1, 0], mz)), my = crs(mz, mx);
    const pr = (o: V, ax: V, ay: V, hw: number, top: number, bot: number, arc = 0): V[] => Array.from({ length: PSEG }, (_, k) => {
      const a = k / PSEG * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), e = (z: number, p: number) => Math.sign(z) * Math.abs(z) ** p, x = e(C, 0.8) * hw, y = e(S, 0.85) * (S > 0 ? top : bot), q: V = add(add(o, ax, x), ay, y);
      if (arc) { const w = x / hw; q[2] += arc * (w > 0 ? w * w * 11 : w * w * 2); q[1] -= arc * w * w * 3; } return q;
    });
    const X: V = [1, 0, 0], Y: V = [0, 1, 0], O: V = [0, 0, 0];
    const P = [pr(add(O, F, 52), wx, wy, 35, 29, 27), pr(add(O, F, 26), wx, wy, 31, 24, 22), pr([0, 0, 2], mx, my, 29, 20, 19), pr([0, 0, -30], X, Y, 36, 16.5, 18, 0.2), pr([-0.5, 0, -64], X, Y, 42.5, 15, 16, 0.6), pr([-0.5, 0.6, -83], X, Y, 41.5, 11, 12.5, 1), pr([-0.5, 0, -94], X, Y, 37, 4, 8, 1)];
    const u = UV.palm, vs = [0, 0.17, 0.34, 0.55, 0.78, 0.94, 1];
    const g = grid(P, PSEG, s, (i, k) => [u.x + u.w * (0.01 + 0.98 * k / PSEG), u.y + u.h * (0.01 + 0.97 * vs[i])]);
    cap(s, g, P.length - 1, PSEG, [-0.5, -1.5, -96], [u.x + u.w * 0.75, u.y + u.h * 0.985]);
    // web of skin between thumb and first finger: it comes out of the inside of the palm, never along its surface, and is closed at the root of the thumb
    const t = digit(pz, 4), T1 = add(add(t[0].p, t[0].d, t[0].len * 0.96), t[0].n, -1), up = nrm(add(t[0].n, Y, 1.2)), W: V[][] = [], B1: V = [-37, 0.5, -97], Cp: V = [-40, -2.5, -58];
    for (let i = 0; i < 7; i++) { // first along the thumb, then the free edge sags between the two knuckles
      const k = Math.max(0, i - 2) / 4, e: V = [-13, 0, -12 - 13 * i], q = i < 2 ? add(t[0].p, t[0].d, t[0].len * (0.1 + 0.45 * i)) : [0, 1, 2].map((j) => T1[j] * (1 - k) ** 2 + 2 * Cp[j] * k * (1 - k) + B1[j] * k * k) as V, h = i < 2 ? 11 : 9 - 2 * k, m = add([0, 1, 2].map((j) => (e[j] + q[j]) / 2) as V, up, 0.6);
      W.push([add(e, Y, 9), add(m, up, h + 1), add(q, up, h - 1.5), add(q, up, -h + 1.5), add(m, up, -h - 1), add(e, Y, -9)]);
    }
    const wb = grid(W, 6, s, (i, k) => [u.x + u.w * (0.42 + 0.02 * k), u.y + u.h * (0.55 + 0.04 * i)]);
    if (first) for (const [r, f] of [[0, 1], [6, 0]] as const) { const a = wb + r * 7; for (let k = 1; k < 5; k++) if (L === !!f) s.idx.push(a, a + k, a + k + 1); else s.idx.push(a, a + k + 1, a + k); }
    this.nor = normals(s, first ? undefined : this.nor);

    // sleeve: heavy cloth, bunched at the cuff
    const k = this.slk; k.begin(); const n = 10, rs: V[][] = [], pf: [number, number][] = [[30, 30], [27, 39.5], [33, 42.5], [52, 43], [74, 47.5], [92, 45.5], [126, 51], [170, 53], [240, 58], [330, 62]];
    pf.forEach(([z, r], i) => { const o = add(O, F, z + (i === 8 ? this.reach * 0.5 : i === 9 ? this.reach : 0)), droop = Math.min(1, z / 120) * -3; rs.push(Array.from({ length: n }, (_, j) => { const a = j / n * Math.PI * 2, fold = i < 3 ? 1 : 1 + 0.035 * Math.sin(a * 3 + i * 2.1) + 0.03 * Math.sin(a * 2 - i * 1.3); return add(add(o, wx, Math.cos(a) * r * fold), wy, Math.sin(a) * r * 0.9 * fold + droop + (i > 3 ? -2.5 * (i & 1) : 0)); })); });
    const su = UV.sleeve; grid(rs.reverse(), n, k, (i, j) => [su.x + su.w * (0.01 + 0.98 * j / n), su.y + su.h * (0.01 + 0.98 * (1 - pf[pf.length - 1 - i][0] / 330))]);
    this.snor = normals(k, first ? undefined : this.snor);
  }
}
function normals(s: Skin, into?: Float32Array): Float32Array {
  const p = s.pos, n = into ?? new Float32Array(p.length); n.fill(0);
  for (let i = 0; i < s.idx.length; i += 3) {
    const a = s.idx[i] * 3, b = s.idx[i + 1] * 3, c = s.idx[i + 2] * 3, x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2];
    const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const q of [a, b, c]) { const w = s.same[q / 3] * 3; n[w] += x; n[w + 1] += y; n[w + 2] += z; }
  }
  for (let i = 0; i < s.same.length; i++) { const w = s.same[i] * 3; if (w !== i * 3) { n[i * 3] = n[w]; n[i * 3 + 1] = n[w + 1]; n[i * 3 + 2] = n[w + 2]; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

// ---------------------------------------------------------------- closing a hand on something
/** Distance in metres to whatever is being held, in the hand group's frame. */
export type Sdf = (x: number, y: number, z: number) => number;
/** Curl each digit until glove meets surface. `only` lists digits to solve; others keep their pose. */
export function closeOn(start: HandPose, sdf: Sdf, left: boolean, only = [0, 1, 2, 3, 4], squash = 0.0012): HandPose {
  const pz = start.slice(), S = 1.6 * D, mx = [88, 105, 70].map((a) => a * D);
  const hit = (f: number, bone: number) => { const b = digit(pz, f)[bone]; for (let k = 1; k <= 5; k++) { const t = b.len * k / 5, r = b.r * (bone === 2 && k === 5 ? 0.6 : 0.93) / 1000, x = (b.p[0] + b.d[0] * t) / 1000; if (sdf(left ? -x : x, (b.p[1] + b.d[1] * t) / 1000, (b.p[2] + b.d[2] * t) / 1000) < r - squash) return true; } return false; };
  for (const f of only) for (let j = f === 4 ? 1 : 0; j < 3; j++) { const q = f * 4 + 1 + j; let g = 0; while (pz[q] < mx[j] && g++ < 80) { pz[q] += S; if (hit(f, j)) { pz[q] -= S; break; } } }
  return pz;
}
/** Wraps fingers round a shape the way a hand does it: the knuckle turns until any part of the finger touches, then the middle joint, then the last. */
export function wrapOn(start: HandPose, sdf: Sdf, left: boolean, only = [0, 1, 2, 3, 4], squash = 0.0012, max = [88, 100, 62]): HandPose {
  const pz = start.slice(), S = 1 * D;
  const deep = (f: number, from: number) => { let m = 1; const B = digit(pz, f); for (let i = from; i < 3; i++) { const b = B[i]; for (let k = 1; k <= 6; k++) { const t = b.len * k / 6 * (i === 2 ? 0.8 : 1), x = (b.p[0] + b.d[0] * t) / 1000; m = Math.min(m, sdf(left ? -x : x, (b.p[1] + b.d[1] * t) / 1000, (b.p[2] + b.d[2] * t) / 1000) - b.r * 0.95 / 1000 + squash); } } return m; };
  for (const f of only) for (let j = f === 4 ? 1 : 0; j < 3; j++) { const q = f * 4 + 1 + j; let g = 0; while (pz[q] < max[j] * D && g++ < 110) { pz[q] += S; if (deep(f, j) < 0) { pz[q] -= S; break; } } }
  return pz;
}
export function handCapsules(pz: HandPose, left: boolean): { a: THREE.Vector3; b: THREE.Vector3; r: number }[] {
  const o: { a: THREE.Vector3; b: THREE.Vector3; r: number }[] = [], v = (p: V) => new THREE.Vector3((left ? -p[0] : p[0]) / 1000, p[1] / 1000, p[2] / 1000);
  for (let f = 0; f < 5; f++) for (const b of digit(pz, f)) o.push({ a: v(b.p), b: v(add(b.p, b.d, b.len * 0.9)), r: b.r / 1000 });
  for (const f of FINGERS) o.push({ a: v([f.a[0] * 0.75, 0, -8]), b: v(f.a), r: 0.0145 });
  return o;
}
