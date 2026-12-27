/** King Aurel's hound for the realistic look: one rough-coated skin with tufts of hair on 22 bones (tools/hd-people/hound.py and hound_coat.py), in place of the classic one's parts (src/missions/m5/dog.ts).
 *  Where he is, which way he looks, how far he has lain down and where he is in his step all come from the classic one. Only how the legs get there is worked out here: the paws are set on the floor, and shoulder, elbow, knee and hock follow. */
import * as THREE from 'three';
import { url } from '../core/assets';
import { bytes } from '../core/unzip';

/** What the classic one tells every picture, in `root.userData.hound`: `ph` place in the step, `w` 0 stands .. 1 walks, `run`, `k` 0 up .. 1 lying */
export interface HoundPose { ph: number; w: number; run: number; k: number; eat: boolean; body: THREE.Object3D; neck: THREE.Object3D; tail: THREE.Object3D; mat: THREE.Material }
interface Head { bones: string[]; rest: Record<string, number[]>; ends: Record<string, number[]>; lods: { n: number; i: number; skin: number; p: number; nor: number; uv: number; ix: number; w: number; lay: number; cls: number; idx: number; wide: number }[] }
interface Kit { head: Head; geo: THREE.BufferGeometry[]; shade: THREE.BufferGeometry; mat: THREE.Material }
export interface HoundMaps { map: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; ppm: number; size: number; cut: true }
const FAR = [4.5, 11], V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), ONE = new THREE.Vector3(1, 1, 1), a = V(), b = V(), c = V(), q = Q(), m = new THREE.Matrix4(), e = new THREE.Euler();
const shade = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); shade.name = 'shade';
const mix = (x: number, y: number, t: number) => x + (y - x) * t, soft = (t: number) => t * t * (3 - 2 * t);
/** where a paw rests when he lies: height and place of the last joint, how far out, and which way the bone above it points */
const LAID = { F: { y: 0.050, z: -0.600, x: 0.118, dir: V().set(0, 0.10, -1).normalize() }, H: { y: 0.052, z: 0.150, x: 0.150, dir: V().set(0, 0.04, -1).normalize() } };

export class HdHounds {
  private kit: Promise<Kit | null> | null = null; private got: Kit | null = null; private on = new WeakMap<THREE.Object3D, HdHound>(); private all: HdHound[] = [];
  constructor(private load: (file: string, colour: boolean) => Promise<THREE.Texture>, private make: (m: HoundMaps) => THREE.Material) {}
  /** before the mission starts */
  fetch() { return (this.kit ??= this.build().then((k) => (this.got = k), (x) => { console.warn('hd hound: he keeps his classic coat:', (x as Error)?.message ?? x); return null; })); }
  dress(root: THREE.Object3D): HdHound | null { let h = this.on.get(root); if (!h && this.got) { this.on.set(root, (h = new HdHound(root, this.got))); this.all.push(h); } return h ?? null; }
  /** another mission: he stays behind */
  forget() { for (const h of this.all) h.dispose(); this.all.length = 0; this.on = new WeakMap(); if (this.got) for (const g of [...this.got.geo, this.got.shade]) g.dispose(); this.got = null; this.kit = null; }
  private async build(): Promise<Kit> {
    const pic = (k: string) => this.load(`hd/people/hound_${k}.ktx2`, k === 'c'), [f, map, normal, orm] = await Promise.all([bytes(url('hd/people/hound.bin')), pic('c'), pic('n'), pic('o')]), n = new DataView(f).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(f, 4, n))) as Head, at = 4 + n;
    const real = (src: ArrayLike<number>, of: number, take: number, k: number) => { const cnt = src.length / of, o = new Float32Array(cnt * take); for (let i = 0; i < cnt; i++) for (let j = 0; j < take; j++) o[i * take + j] = src[i * of + j] / k; return new THREE.BufferAttribute(o, take); };
    const geo = head.lods.map((l) => {
      const g = new THREE.BufferGeometry(), k = new Uint8Array(f, at + l.cls, l.n * 2), cls = new Float32Array(l.n * 3); for (let i = 0; i < l.n; i++) { cls[i * 3] = k[i * 2]; cls[i * 3 + 1] = k[i * 2 + 1] / 255; }
      g.setAttribute('position', real(new Int16Array(f, at + l.p, l.n * 3), 3, 3, 20000)); g.setAttribute('normal', real(new Int8Array(f, at + l.nor, l.n * 4), 4, 3, 127)); g.setAttribute('uv', real(new Uint16Array(f, at + l.uv, l.n * 2), 2, 2, 65535)); g.setAttribute('lay', real(new Int8Array(f, at + l.lay, l.n * 4), 4, 3, 127)); g.setAttribute('cls', new THREE.BufferAttribute(cls, 3));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint32Array(new Uint8Array(f, at + l.ix, l.n * 4)), 4)); g.setAttribute('skinWeight', real(new Uint8Array(f, at + l.w, l.n * 4), 4, 4, 255)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(l.wide ? new Uint32Array(f, at + l.idx, l.i) : new Uint16Array(f, at + l.idx, l.i)), 1)); return g;
    });
    // his shadow: the skin alone, a finger's breadth fuller for the hair on it
    const s = new THREE.BufferGeometry(), g = geo[1], p = (g.getAttribute('position') as THREE.BufferAttribute).clone(), nr = g.getAttribute('normal'), cnt = head.lods[1].skin; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + nr.getX(i) * 0.010, Math.max(0.004, p.getY(i) + nr.getY(i) * 0.010), p.getZ(i) + nr.getZ(i) * 0.010); s.setAttribute('position', p); s.setAttribute('skinIndex', g.getAttribute('skinIndex')); s.setAttribute('skinWeight', g.getAttribute('skinWeight')); s.setIndex(new THREE.BufferAttribute((g.index!.array as Uint32Array).slice(0, cnt), 1));
    const mat = this.make({ map, normal, orm, ppm: 1, size: 1, cut: true }); mat.name = 'hound'; return { head, geo, shade: s, mat };
  }
}

export class HdHound {
  readonly solid: THREE.SkinnedMesh; readonly shade: THREE.SkinnedMesh; readonly bounds = new THREE.Sphere(new THREE.Vector3(0, 0.5, -0.08), 1.0);
  private sk: THREE.Skeleton; private id: Map<string, number>; private P: THREE.Vector3[]; private O: THREE.Quaternion[]; private rest: THREE.Vector3[]; private len: number[]; private dir: THREE.Vector3[]; private lod = -1; private eat = 0; private rev = 0; private mark = ''; private t = performance.now(); private soon = 0;
  constructor(private root: THREE.Object3D, private k: Kit) {
    const B = k.head.bones; this.id = new Map(B.map((x, i) => [x, i])); this.rest = B.map((x) => V().fromArray(k.head.rest[x])); this.P = this.rest.map((r) => r.clone()); this.O = B.map(Q); this.dir = B.map((x, i) => V().fromArray(k.head.ends[x]).sub(this.rest[i])); this.len = this.dir.map((d) => d.length()); this.dir.forEach((d) => d.normalize()); this.fold = B.map((x) => ({ th: 0.80, sh: 0.22, ua: 0.12 } as Record<string, number>)[x.slice(3)] ?? 0);
    const bones = B.map((x) => { const o = new THREE.Bone(); o.name = x; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; }); this.sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); this.sk.update = () => this.pose();
    const mk = (g: THREE.BufferGeometry, mt: THREE.Material) => { const o = new THREE.SkinnedMesh(g, mt); o.name = 'hd_hound'; o.bindMode = 'detached'; o.bind(this.sk, new THREE.Matrix4()); o.boundingSphere = this.bounds; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.parent = root; o.userData.flex = [new THREE.Vector4(), new THREE.Vector4()]; o.userData.hdPs = (root.userData.hound as HoundPose).mat; return o; }; this.solid = mk(k.geo[0], k.mat); this.shade = mk(k.shade, shade); this.pose();
  }
  dispose() { this.sk.dispose(); for (const o of [this.solid, this.shade]) (o as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); }
  /** size by distance, and his place in the world */
  pick(d: number) { const l = d < FAR[0] ? 0 : d < FAR[1] ? 1 : 2; if (l !== this.lod) { this.lod = l; this.solid.geometry = this.k.geo[l]; } this.solid.matrixWorld.copy(this.root.matrixWorld); this.shade.matrixWorld.copy(this.root.matrixWorld); }
  /** another number each time some part of him has moved about a centimetre: then his shadow is out of date */
  stirred() { const h = this.root.userData.hound as HoundPose, w = this.root.matrixWorld.elements, s = [w[12] * 80, w[13] * 80, w[14] * 80, w[0] * 60, w[2] * 60, h.k * 50, h.neck.rotation.x * 25, h.neck.rotation.y * 25, h.w > 0.02 ? h.ph * 12 : 0, this.eat * 40].map(Math.round).join(); if (s !== this.mark) { this.mark = s; this.rev++; } return this.rev; }
  /** A folded thigh spreads: by how much each bone gets broader from front to back when he lies. */
  private fold: number[]; private wide = new THREE.Matrix4();
  private broad(i: number, g: number) { const d = this.dir[i], n = Math.hypot(d.y, d.z), y = -d.z / n, z = d.y / n; return this.wide.set(1 + g * 0.25, 0, 0, 0, 0, 1 + g * y * y, g * y * z, 0, 0, g * y * z, 1 + g * z * z, 0, 0, 0, 0, 1); }
  /** a bone turned from how it rests to where it should point */
  private point(i: number, to: THREE.Vector3) { this.O[i].setFromUnitVectors(this.dir[i], to); }
  private pose() {
    const h = this.root.userData.hound as HoundPose, { P, O, rest, len, id } = this, now = performance.now(), dt = Math.min(0.1, (now - this.t) / 1000); this.t = now; this.eat += ((h.eat ? 1 : 0) - this.eat) * Math.min(1, dt * 3); const k = h.k, up = 1 - k, eat = this.eat * up, w = h.w * up, I = (n: string) => id.get(n)!;
    // the trunk: lies on his breastbone with the hips lower and a little over on one side; eating, he goes down in front
    const body = I('body'), nk = I('neck'), hd = I('head'), pitch = k * 0.13 - eat * 0.20, off = h.body.position.y - 0.72 + k * 0.055 - w * 0.022, piv = b.set(0, 0.55, -0.15 + eat * 0.48); O[body].setFromEuler(e.set(pitch + Math.sin(h.ph * 2) * 0.012 * w, 0, h.body.rotation.z * 0.7 + Math.sin(h.ph) * 0.025 * w)); const px = piv.x, py = piv.y, pz = piv.z;
    const trunk = (r: THREE.Vector3, out: THREE.Vector3) => { out.copy(r); out.x -= px; out.y -= py; out.z -= pz; out.applyQuaternion(O[body]); out.x += px; out.y += py + off; out.z += pz; return out; }; trunk(rest[body], P[body]);
    // neck and head share what the classic neck does; near the ground and at rest the neck comes down
    const rx = h.neck.rotation.x + (h.eat ? 1 : 0), ry = h.neck.rotation.y; trunk(rest[nk], P[nk]); O[nk].copy(O[body]).multiply(q.setFromEuler(e.set(rx * 0.6 - k * 0.30 - eat * 1.75 - w * 0.10 - h.run * 0.22 + Math.sin(h.ph * 2 + 0.6) * 0.03 * w, ry * 0.55, 0, 'YXZ')));
    P[hd].copy(rest[hd]).sub(rest[nk]).applyQuaternion(O[nk]).add(P[nk]); O[hd].copy(O[nk]).multiply(q.setFromEuler(e.set(rx * 0.4 + k * 0.10 + eat * 0.95 + w * 0.06 + h.run * 0.14, ry * 0.45, ry * -0.10, 'YXZ')));
    // the tail hangs, swings after his step, and lies on the floor behind him
    { const t1 = I('tail1'); trunk(rest[t1], P[t1]); const sw = h.tail.rotation.z, rise = h.tail.rotation.x - k * 0.4 - h.run * 0.5; ['tail1', 'tail2', 'tail3'].forEach((n, j) => { const i = I(n); if (j) P[i].copy(P[i - 1]).addScaledVector(a, len[i - 1]); a.copy(this.dir[i]).applyQuaternion(q.setFromEuler(e.set(rise * (0.8 + j * 0.25), 0, sw * (0.5 + j * 0.5)))); c.set([0.05, 0.30, 0.62][j], [-0.80, -0.42, 0.0][j], [0.62, 0.86, 0.80][j]).normalize(); a.lerp(c, k).normalize(); this.point(i, a); }); }
    for (const [l, s, front, off] of [['FR', -1, true, 0], ['FL', 1, true, Math.PI], ['HR', -1, false, Math.PI * 0.9], ['HL', 1, false, -Math.PI * 0.1]] as const) this.leg(l, s, front, h.ph + off, w, h.run, k, trunk);
    const M = this.sk.boneMatrices as Float32Array; for (let i = 0; i < rest.length; i++) { m.compose(P[i], O[i], ONE); if (k > 0.001 && this.fold[i]) m.multiply(this.broad(i, this.fold[i] * soft(k))); b.copy(rest[i]).negate().applyMatrix4(m); m.setPosition(b); m.toArray(M, i * 16); } if (this.sk.boneTexture) this.sk.boneTexture.needsUpdate = true;
  }
  private leg(l: string, s: number, front: boolean, ph: number, w: number, run: number, k: number, trunk: (r: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3) {
    const { P, O, rest, len, dir } = this, i = this.id.get(l + (front ? '_ua' : '_th'))!, laid = LAID[front ? 'F' : 'H'], TAU = Math.PI * 2;
    // on the floor half of the time, going back as fast as he walks on; then lifted and brought forward
    const u = (((ph + Math.PI / 2) % TAU) + TAU) % TAU / Math.PI, air = u < 1 ? u : 0, reach = 0.27, z = (u < 1 ? mix(1, -1, soft(u)) : mix(-1, 1, u - 1)) * reach * w, lift = u < 1 ? Math.sin(air * Math.PI) * (0.065 + 0.05 * run) * w : 0, curl = u < 1 ? Math.sin(Math.min(1, air * 1.35) * Math.PI) * w : Math.max(0, u - 1.72) * 1.6 * w;
    const foot = P[i + 3].copy(rest[i + 3]); foot.y += lift + (u >= 1 ? Math.max(0, u - 1.72) * 0.10 * w : 0); foot.z += z; const down = Math.sin(Math.min(1, k) * Math.PI) * 0.02; foot.x = mix(foot.x, s * laid.x, k); foot.y = mix(foot.y, laid.y, k) + down; foot.z = mix(foot.z, laid.z, k);
    O[i + 3].setFromAxisAngle(X, -curl * (front ? 0.95 : 0.70)); // toes hang while the paw is in the air
    // the bone above the paw leans with the step
    const low = a.copy(dir[i + 2]).applyAxisAngle(X, z / 0.62 * (front ? -0.55 : -0.75) - (u < 1 ? Math.sin(air * Math.PI) * (front ? 1.05 : 0.45) * w : 0)).lerp(laid.dir, soft(k)).normalize(); this.point(i + 2, low); const ankle = P[i + 2].copy(foot).addScaledVector(low, -len[i + 2]);
    const top = trunk(rest[i], P[i]); if (front) { top.z += z * 0.26; top.y += Math.abs(z) * 0.05; } else top.z += z * 0.06;
    // two bones between: the elbow bends back, the knee forward and, lying, out
    const d = b.subVectors(ankle, top), L1 = len[i], L2 = len[i + 1], far = (L1 + L2) * 0.997, D = d.length(); if (D > far) { const over = D - far; d.multiplyScalar(1 / D); ankle.addScaledVector(d, -over); foot.addScaledVector(d, -over); } else d.multiplyScalar(1 / D); const r = Math.max(Math.abs(L1 - L2) + 0.002, Math.min(D, far)), x = (L1 * L1 - L2 * L2 + r * r) / (2 * r), y = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    c.set(s * (front ? 0.10 : 0.12 + 0.16 * k), 0, front ? 1 : -1); c.addScaledVector(d, -c.dot(d)).normalize(); const mid = P[i + 1].copy(top).addScaledVector(d, x).addScaledVector(c, y); this.point(i, c.subVectors(mid, top).normalize()); this.point(i + 1, c.subVectors(ankle, mid).normalize());
  }
}
