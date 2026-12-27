import * as THREE from 'three';
import { MeshBuilder, type V3 } from '../core/mesh';
import { materialFromKey, type PsMaterial } from '../core/psmaterial';
import { block, button, plate, turned } from './gunKit';
import { GUN, gunKey, gunPiece, stockPiece, traced, type GunName, type Stock } from './guns';
import { partMesh } from './pistolModel';
import type { Fr } from './motion';

/**
 * A guard's gun taken apart for the hands that hold it: body, what moves with the cocking handle, magazine. Sights that were closed at a distance get their
 * holes and notches here. All regions in the tracing's millimetres (x right, y up, f forward), everything built in the gun's frame of guns.ts.
 */
type Box = [x0: number, x1: number, y0: number, y1: number, f0: number, f1: number];
interface Take {
  stock: Stock; /** what travels, and how far back, mm */ moves: Box[]; travel: number;
  /** solid sights cut away, and open ones put there */ cut: Box[]; sights: (b: MeshBuilder) => void;
  /** line of sight: height and place of rear and front, mm */ rear: [y: number, f: number]; front: [y: number, f: number]; /** metres from the eye to the rear sight */ eye: number;
  /** a place on the sheet with plain dark steel: the triangle nearest to it lends its colour */ steel: V3;
  /** the part of the magazine that stands in the grip, built here */ mag?: (b: MeshBuilder) => void; /** how it slides out: degrees its foot goes back */ rake?: number;
  /** cartridge against the pistol's: length and thickness */ round: [number, number];
  /** selector that is seen to move: its triangles, its axis, degrees down from safe for bursts and for single shots */ lever?: { is: Box; axis: [y: number, f: number]; auto: number; semi: number }; /** axis of the trigger, for the realistic one */ trigger?: [y: number, f: number];
}
export const TAKE: Record<GunName, Take> = {
  mp5: { stock: 'out', moves: [[-40, -6.5, 18, 38, 308, 338]], travel: 104, cut: [[-14, 14, 33.5, 60, 48, 92]], rear: [49, 72], front: [49, 416], eye: 0.165, steel: [7, 10, 416], round: [1, 1], lever: { is: [0, 0, 0, 0, 0, 0], axis: [-30, 98], auto: 35, semi: 0 }, trigger: [-66, 129],
    mag: (b) => { block(b, 's', 198, 227, -42, -19, -10.4, 10.4, 1.2); for (const s of [-1, 1]) plate(b, 's', [[198, -20], [218, -20], [216, -15.5], [199, -15.5]], s * 6.4, s * 10.2, 0.8); },
    sights: (b) => { turned(b, 's', [[4.3, 62], [9, 62], [10.2, 63.4], [10.2, 80.6], [9, 82], [4.3, 82], [4.3, 62]], 14, { y: 49 }); plate(b, 's', [[54, 34], [88, 34], [86, 43], [58, 43]], -7.5, 7.5, 1.2); button(b, 's', 72, 45, 7, -9, -13, 10); button(b, 's', 72, 45, 7, 9, 13, 10); } },
  akms: { stock: 'out', moves: [[11.9, 40, 5, 24, 149, 233]], travel: 108, cut: [[-7, 7, 43.5, 50, 217, 227]], rear: [47.6, 222], front: [43, 586], eye: 0.3, steel: [9, 0, 415], round: [1.5, 1.15], lever: { is: [15.5, 24, -14, 9, 45, 152], axis: [-5, 56], auto: 9, semi: 19 }, trigger: [-29, 80],
    mag: (b) => { block(b, 's', 146, 204, -33, -9, -11.4, 11.4, 1.5); for (const s of [-1, 1]) plate(b, 's', [[147, -10], [203, -10], [190, -4], [149, -4]], s * 6.6, s * 11.2, 1); },
    sights: (b) => { plate(b, 's', [[47, -12], [66, -13], [150, -5.5], [150, 8], [47, 8]], 14, 16.15); /* the receiver where the lever hid it */ block(b, 's', 219, 225, 43.5, 45.4, -7, 7); for (const s of [-1, 1]) block(b, 's', 219, 225, 45.2, 48.6, s * 1.5, s * 7); } },
  aks74u: { stock: 'out', moves: [[11.9, 40, 5, 26, 159, 250]], travel: 110, cut: [[-5.2, 5.2, 44, 62, 241, 252], [-10.5, 10.5, 41.5, 62.5, 149, 188]], rear: [57, 170], front: [57, 411], eye: 0.3, steel: [15.7, -28, 100], round: [1.5, 1], lever: { is: [15.5, 24, -17, 16, 44, 160], axis: [-8, 55], auto: 9, semi: 19 }, trigger: [-33, 85],
    mag: (b) => { block(b, 's', 145, 211, -36, -11, -11.6, 11.6, 1.5); for (const s of [-1, 1]) plate(b, 's', [[146, -12], [210, -12], [196, -6], [148, -6]], s * 6.6, s * 11.4, 1); },
    sights: (b) => { plate(b, 's', [[46, -15], [64, -16], [158, 1], [158, 8.6], [46, 8.6]], 14, 16.15); /* on the hinged cover: a drum leaf between two ears */ block(b, 's', 160, 176, 41, 53.4, -5, 5); for (const s of [-1, 1]) { block(b, 's', 166, 174, 53.2, 57, s * 1.3, s * 5); plate(b, 's', [[150, 42], [187, 42], [181, 56], [172, 62], [164, 61], [156, 52]], s * 7.2, s * 9.8, 0.6); } } },
  skorpion: { stock: 'in', moves: [[-22, -12.9, -4, 14, 172, 190], [12.9, 22, -4, 14, 172, 190]], travel: 52, cut: [[-9, 9, 13.9, 20, 38, 53]], rear: [21, 45], front: [21, 188.5], eye: 0.3, lever: { is: [0, 0, 0, 0, 0, 0], axis: [-26, 31], auto: -35, semi: 0 }, trigger: [-42, 64], steel: [13, -7.5, 200], round: [0.88, 0.9],
    sights: (b) => { block(b, 's', 39, 52, 14, 18.4, -8, 8, 0.6); for (const s of [-1, 1]) block(b, 's', 41, 46, 18.2, 22, s * 1.3, s * 7); } },
  uzi: { stock: 'in', moves: [[-11, 11, 33.9, 48, 254, 282]], travel: 70, cut: [[-6.2, 6.2, 28.9, 56, 12, 36]], rear: [48.6, 24], front: [48.6, 350], eye: 0.16, trigger: [-28, 195], steel: [14, -0.5, 372], round: [1, 1], mag: (b) => block(b, 's', 139, 171, -121, -12, -10.6, 10.6, 1), rake: 0,
    sights: (b) => { plate(b, 's', [[14, 29], [34, 29], [30, 40], [18, 40]], -6, 6); turned(b, 's', [[3.2, 21], [7.4, 21], [7.4, 27], [3.2, 27], [3.2, 21]], 12, { y: 48.6 }); block(b, 's', 21, 27, 38, 42.4, -5, 5); } },
  p1: { stock: 'in', moves: [[-19, 19, -18.2, 15, 7.5, 142]], travel: 42, cut: [[-5.2, 5.2, 8.9, 15, 13.5, 24], [-12, 12, -123, -114.6, -5, 54]], rear: [14.4, 19], front: [14.4, 197], eye: 0.31, trigger: [-32, 82], steel: [0, 7.6, 200], round: [1, 1], rake: 13,
    mag: (b) => { plate(b, 's', [[1, -116], [40, -116], [57.5, -34], [55, -28], [23, -24], [20.5, -30]], -8, 8, 1.4); plate(b, 's', [[-3, -114], [-3, -120], [4, -122.5], [12, -122], [13, -119.8], [53, -119.4], [53, -117.2], [30, -115]], -11.5, 11.5, 1); },
    sights: (b) => { for (const s of [-1, 1]) plate(b, 's', [[14, 9], [23.5, 9.6], [20.5, 14.8], [14, 14.8]], s * 1.4, s * 5.2); block(b, 's', 14, 23, 9, 11.6, -5, 5); } },
  // baked in pieces, so nothing has to be cut out of it: a bead on the barrel, looked at along the groove in the receiver
  ferrant: { stock: 'out', moves: [[16, 37, -6, 6, 163, 179]], travel: 66, cut: [], rear: [25.5, 34], front: [21, 652], eye: 0.235, trigger: [-42, 62], steel: [0, 0, 0], round: [1, 1], sights: () => {} },
};

const inside = (p: V3, b: Box) => p[0] >= b[0] && p[0] <= b[1] && p[1] >= b[2] && p[1] <= b[3] && p[2] >= b[4] && p[2] <= b[5];
interface Soup { pos: number[]; nor: number[]; uv: number[] }
const soup = (): Soup => ({ pos: [], nor: [], uv: [] });
export function geometry(s: { pos: ArrayLike<number>; nor: ArrayLike<number>; uv: ArrayLike<number> }) {
  const g = new THREE.BufferGeometry(), n = s.pos.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(s.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(s.uv), 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setIndex([...Array(n).keys()]); return g;
}
/** Body, moving part and magazine of one gun, as loose triangles. */
export function takeApart(name: GunName): { body: Soup; moving: Soup; lever: Soup; mag: Soup | null } {
  if (gunPiece(name, 'moving')) { const s = (k: 'body' | 'moving' | 'lever' | 'shell'): Soup => { const r = gunPiece(name, k)!; return { pos: [...r.pos], nor: [...r.nor], uv: [...r.uv] }; }; const mag = s('shell'), m = GUN[name].mag[0]; for (let i = 0; i < mag.pos.length; i++) mag.pos[i] += m[i % 3]; return { body: s('body'), moving: s('moving'), lever: s('lever'), mag }; }
  const T = TAKE[name], at = traced(name), o = at(0, 0, 0), k = 1000 / (at(1000, 0, 0)[0]), back = (x: number, y: number, z: number): V3 => [x * k, (y - o[1]) * k, -(z - o[2]) * k], body = soup(), moving = soup(), lever = soup(), r = gunPiece(name, 'body')!, steel = at(...T.steel); let near = 9, su = 0, sv = 0;
  for (let i = 0; i < r.n; i += 3) {
    const p = [0, 1, 2].map((j) => back(r.pos[(i + j) * 3], r.pos[(i + j) * 3 + 1], r.pos[(i + j) * 3 + 2])), mid = [0, 1, 2].map((c) => (r.pos[i * 3 + c] + r.pos[i * 3 + 3 + c] + r.pos[i * 3 + 6 + c]) / 3), d = Math.hypot(mid[0] - steel[0], mid[1] - steel[1], mid[2] - steel[2]);
    if (d < near) { near = d; su = (r.uv[i * 2] + r.uv[i * 2 + 2] + r.uv[i * 2 + 4]) / 3; sv = (r.uv[i * 2 + 1] + r.uv[i * 2 + 3] + r.uv[i * 2 + 5]) / 3; }
    if (T.cut.some((b) => p.every((q) => inside(q, b)))) continue; const moves = T.moves.some((b) => p.every((q) => inside(q, b))) && (name !== 'p1' || slideOnly(p)), to = moves ? moving : T.lever && p.every((q) => inside(q, T.lever!.is)) ? lever : body;
    for (let c = i * 3; c < i * 3 + 9; c++) { to.pos.push(r.pos[c]); to.nor.push(r.nor[c]); } for (let c = i * 2; c < i * 2 + 6; c++) to.uv.push(r.uv[c]);
  }
  const add = (to: Soup, q: { r: { pos: Float32Array; nor: Float32Array; uv: Float32Array; n: number }; m?: THREE.Matrix4 } | null) => { if (!q) return; const v = new THREE.Vector3(); for (let i = 0; i < q.r.n; i++) { v.fromArray(q.r.pos, i * 3); if (q.m) v.applyMatrix4(q.m); to.pos.push(v.x, v.y, v.z); v.fromArray(q.r.nor, i * 3); if (q.m) v.transformDirection(q.m); to.nor.push(v.x, v.y, v.z); to.uv.push(q.r.uv[i * 2], q.r.uv[i * 2 + 1]); } };
  add(body, stockPiece(name, T.stock));
  // the open sights, in one plain colour
  const b = new MeshBuilder(); b.tess = 9; T.sights(b); const own = (b: MeshBuilder, to: Soup) => { for (const q of b.parts.values()) for (const i of q.idx) { to.pos.push(...at(q.pos[i * 3] * 1000, q.pos[i * 3 + 1] * 1000, -q.pos[i * 3 + 2] * 1000)); to.nor.push(q.nor[i * 3], q.nor[i * 3 + 1], q.nor[i * 3 + 2]); to.uv.push(su, sv); } }; own(b, name === 'p1' ? moving : body);
  const m = gunPiece(name, 'mag'), mag = m || T.mag ? soup() : null; if (m) add(mag!, { r: m }); if (T.mag) { const b = new MeshBuilder(); b.tess = 9; T.mag(b); own(b, mag!); } return { body, moving, lever, mag };
}
/** The slide of the P1 without barrel, hammer and the frame's upper edge. */
const slideOnly = (p: V3[]) => { const y = (p[0][1] + p[1][1] + p[2][1]) / 3, f = (p[0][2] + p[1][2] + p[2][2]) / 3; return y > -17.6 && !(f < 9 && p.every((q) => Math.abs(q[0]) < 3.6)) && !p.every((q) => Math.hypot(q[0], q[1] + 0.5) < 7.3 && q[2] > 79); };

const CART: Record<string, THREE.BufferGeometry> = {}, FWD = new THREE.Vector3(0, 0, 1), FLAT = new THREE.Quaternion().setFromAxisAngle(FWD, Math.PI / 2), SWIVEL = [[-222, -124], [566, -53]].map(([f, y]) => new THREE.Vector3(...traced('ferrant')(0, y, f)));
const cache = new Map<GunName, { body: THREE.BufferGeometry; moving: THREE.BufferGeometry; lever: THREE.BufferGeometry; mag: THREE.BufferGeometry | null }>();
export class LongModel {
  /* `part` names each piece for the realistic picture (core/hd/gun.ts) */
  root = new THREE.Group(); body: THREE.Group; moving: THREE.Group; /** only in the realistic gun: what is seen through an open port */ bolt = new THREE.Group(); lever: THREE.Group; trigger = new THREE.Group(); mag = new THREE.Group(); /** cartridge on top of the magazine */ top: THREE.Group = partMesh('round'); /** the one drawn out of the chamber, seen through the port */ inPort: THREE.Group = partMesh('round');
  /** mouth of the magazine, muzzle, port, where the handle is held */ readonly mouth: THREE.Vector3; readonly muzzle: THREE.Vector3; readonly port: THREE.Vector3; readonly travel: number; private lean: number; private nose: number;
  constructor(readonly name: GunName, mat: PsMaterial) {
    let g = cache.get(name); if (!g) { const t = takeApart(name); cache.set(name, (g = { body: geometry(t.body), moving: geometry(t.moving), lever: geometry(t.lever), mag: t.mag ? geometry(t.mag) : null })); }
    const mesh = (q: THREE.BufferGeometry, n: string) => { const m = new THREE.Mesh(q, mat); m.frustumCulled = false; m.name = n; return m; }, S = GUN[name], T = TAKE[name]; this.root.name = 'long:' + name; this.travel = T.travel / 1000;
    const part = (n: string, o: THREE.Object3D | null, h = new THREE.Group()) => { h.name = n; h.userData.part = `held:${name}:${n}`; if (o) h.add(o); this.root.add(h); return h; }; this.body = part('body', mesh(g.body, 'body')); this.moving = part('moving', mesh(g.moving, 'moving')); this.lever = part('lever', mesh(g.lever, 'lever')); part('trigger', null, this.trigger); part('bolt', null, this.bolt); part('mag', null, this.mag); this.mouth = new THREE.Vector3(...S.mag[0]); this.muzzle = new THREE.Vector3(...S.muzzle); this.port = new THREE.Vector3(...S.port);
    if (g.mag) { const m = mesh(g.mag, 'mag'); m.position.copy(this.mouth).negate(); this.mag.add(m); } this.mag.position.copy(this.mouth);
    const [a, b] = S.mag; this.lean = Math.atan2(b[2] - a[2], a[1] - b[1]); this.nose = name === 'uzi' || name === 'p1' ? 0 : 1; this.top.scale.set(T.round[1], T.round[1], T.round[0]); if (name[0] === 'a') this.top.userData.part = this.inPort.userData.part = `held:${name}:round`; else this.inPort.userData.part = `held:${name}:inport`; this.mag.add(this.top); this.inPort.scale.copy(this.top.scale); this.inPort.visible = false; this.root.add(this.inPort); void this.nose; this.setMag(1); if (name === 'ferrant') { // cartridges of its own, and a trigger and gate that move
      const t = gunPiece(name, 'trigger')!, tm = mesh(geometry(t), 'trigger'); this.trigger.add(tm); this.mag.remove(this.top); this.root.remove(this.inPort); this.top = this.cartridge(true); this.inPort = this.cartridge(true); this.inPort.visible = false; this.root.add(this.top, this.inPort); this.top.position.copy(this.mouth); /* the one in his fingers: rim at the origin, like every other, so that both looks put it in the same place */ this.mag.clear(); { const m = mesh(CART.shell ??= geometry(gunPiece(name, 'shell')!), 'mag'); this.mag.add(m); } this.setTube(false, 0, 0); this.makeStrap(mat, g.body); this.hang(0, new THREE.Vector3(0, -1, 0), new THREE.Vector3()); }
    if (name === 'uzi') { const c = traced(name)(21.75, 15.2, 158.5), k = traced(name)(1000, 0, 0)[0] / 1000; this.hole = new THREE.Mesh(new THREE.PlaneGeometry(44 * k, 17 * k), DARK); this.hole.position.set(...c); this.hole.rotation.y = Math.PI / 2; this.body.add(this.hole); }
  }
  /** The shotgun's sling: a chain of short pieces of strap from the swivel under the butt to the one on the tube, hanging in a bow below the gun and swinging with it. */
  private strap: THREE.Object3D[] = []; private sway = new THREE.Vector2(); private swayV = new THREE.Vector2(); private was = new THREE.Vector3();
  private makeStrap(mat: PsMaterial, from: THREE.BufferGeometry) { const bp = from.getAttribute('position'), bu = from.getAttribute('uv'); let k = 0; for (let i = 1; i < bp.count; i++) if (bp.getZ(i) > bp.getZ(k)) k = i; const STRAPUV = [bu.getX(k), bu.getY(k)]; const g = new THREE.BoxGeometry(0.0022, 0.03, 1), uv = g.getAttribute('uv') as THREE.BufferAttribute; /* the brown of the butt pad */ for (let i = 0; i < uv.count; i++) uv.setXY(i, STRAPUV[0], STRAPUV[1]); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(uv.count).fill(1), 1)); for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(g, mat), h = new THREE.Group(); m.frustumCulled = false; h.name = 'strap'; h.userData.part = 'held:ferrant:strap'; h.add(m); this.strap.push(h); this.root.add(h); } }
  /** Its parts are shared by every gun of the kind; the sling is made for this one. */
  dispose() { const m = this.strap[0]?.children[0] as THREE.Mesh | undefined; m?.geometry.dispose(); }
  /** `down`: which way things fall, seen from the gun; `at`: where the gun is, for its swing. */
  hang(dt: number, down: THREE.Vector3, at: THREE.Vector3) {
    if (!this.strap.length) return; const v = this.was.subVectors(at, this.was).clampLength(0, 0.02), s = this.sway, w = this.swayV; if (dt > 0) { w.x += (-s.x * 46 - w.x * 4.2) * dt - v.x * 26; w.y += (-s.y * 46 - w.y * 4.2) * dt - v.z * 18; s.addScaledVector(w, dt); s.clampLength(0, 0.05); } this.was.copy(at);
    const a = SWIVEL[0], b = SWIVEL[1], p = new THREE.Vector3(), q = new THREE.Vector3(), n = this.strap.length, point = (k: number, o: THREE.Vector3) => { const u = k / n, bow = 4 * u * (1 - u), d = bow * 0.12; return o.lerpVectors(a, b, u).add(new THREE.Vector3(0.016 * bow + (down.x * 0.45 + s.x) * d * 2, -d * (0.75 + 0.25 * Math.max(0, -down.y)), s.y * bow)); };
    for (let i = 0; i < n; i++) { point(i, p); point(i + 1, q); const o = this.strap[i], l = p.distanceTo(q); o.position.copy(p).add(q).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(FWD, p.sub(q).normalize()).multiply(FLAT); /* seen from the front: the other way round is half a turn, whose axis is anybody's guess */ /* leather bends over its flat side */ o.scale.set(1, 0.76, l * 1.04); }
  }
  /** One cartridge of the shotgun, whole or fired, rim at its origin. */
  cartridge(live: boolean): THREE.Group { const n = live ? 'shell' : 'hull', g = new THREE.Group(), m = new THREE.Mesh(CART[n] ??= geometry(gunPiece('ferrant', n)!), longMat('ferrant')); m.frustumCulled = false; m.name = n; g.add(m); g.name = n; g.userData.part = `held:ferrant:${live ? 'mag' : 'hull'}`; return g; }
  /** The shotgun's belly: is there one in the tube, how far does the gate stand open, how far is the last one pushed in (0..1) */
  setTube(any: boolean, open: number, pressed: number) { this.top.visible = any; this.top.position.set(this.mouth.x, this.mouth.y, this.mouth.z - 0.016 * pressed); this.about(this.lever, [-38, 101], -open * 0.4); }
  /** What the bolt draws after it. The rim is at the bolt's face; the port's front edge is the mouth of the chamber. */
  /** open breech of the Uzi with its bolt drawn back */ private hole: THREE.Mesh | null = null;
  setPort(h: number, live: boolean) { if (this.name === 'ferrant') { this.inPort.visible = live && h > 0.03; this.inPort.position.set(0, this.port.y, this.port.z + PORT.ferrant[2] + h * this.travel); return; } if (this.hole) this.hole.visible = h > 0.5; /* open bolt: what the magazine offers */ if (this.name === 'uzi') h = 0.04; const v = (this.inPort.visible = live && h > 0.03 && h < 0.9); if (v) { const f = PORT[this.name]; this.inPort.position.set(this.port.x * f[0], this.port.y + f[1], this.port.z + f[2] + (this.name === 'uzi' ? 0 : h * this.travel)); } }
  /** 0 forward .. 1 back; the Kalashnikov's carrier goes in under the cover */
  setHandle(h: number, up = 0) { this.moving.position.set(this.name[0] === 'a' && h > 0.02 ? -0.0011 : 0, 0, h * this.travel); this.moving.rotation.z = 0; if (up) { this.moving.rotation.z = -up * 0.55; const y = traced(this.name)(0, 22, 0)[1]; this.moving.position.x += Math.sin(-up * 0.55) * y; this.moving.position.y += (1 - Math.cos(up * 0.55)) * y; } }
  /** A hand on the handle, wherever that stands: goes with it, and turns half as far where it is lifted into its notch */
  onHandle(f: Fr, h: number, up = 0): Fr { const o = f.p.clone(); if (!up) { o.z += h * this.travel; return { p: o, q: f.q }; } const c = this.knob, a = -up * 0.55, y = traced(this.name)(0, 22, 0)[1], z = new THREE.Vector3(0, 0, 1), to = c.clone().setY(c.y - y).applyAxisAngle(z, a), half = new THREE.Quaternion().setFromAxisAngle(z, a / 2); to.y += y; return { p: o.sub(c).applyQuaternion(half).add(to).add(new THREE.Vector3(0, 0, h * this.travel)), q: half.multiply(f.q) }; }
  /** middle of the cocking handle, forward */
  get knob(): THREE.Vector3 { const b = TAKE[this.name].moves[0]; return new THREE.Vector3(...traced(this.name)((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2)); }
  /** Round an axis across the gun: `a` in radians, what is in front of the axis going down */
  private about(o: THREE.Object3D, [y, f]: [number, number], a: number) { const p = traced(this.name)(0, y, f), c = Math.cos(a), s = Math.sin(-a); o.rotation.x = -a; o.position.set(0, p[1] - (p[1] * c - p[2] * s), p[2] - (p[1] * s + p[2] * c)); }
  /** 0 bursts .. 1 single shots */
  setLever(k: number) { const L = TAKE[this.name].lever; if (L) this.about(this.lever, L.axis, (L.auto + (L.semi - L.auto) * k) * Math.PI / 180); }
  setBolt(h: number) { this.bolt.position.z = h * this.travel; }
  setTrigger(pull: number) { const T = TAKE[this.name].trigger; if (T) this.about(this.trigger, T, -pull * 0.2); }
  /** fill 0..1 of what it holds: the top cartridge gives way the more, the less is under it. null: empty */
  setMag(fill: number | null, pressed = 0) { this.top.visible = fill !== null; const h = TOP[this.name], r = (TAKE[this.name].rake ?? 0) * Math.PI / 180; this.top.position.set(0, h - pressed * 0.012 * (1 - (fill ?? 0)), TOPZ[this.name] - Math.tan(r) * h); this.top.rotation.x = this.lean * 0.12; }
}
/** height of the top cartridge over the magazine's recorded mouth, metres */
const TOP: Record<GunName, number> = { mp5: 0.0405, akms: 0.0218, aks74u: 0.0205, skorpion: 0.008, uzi: 0.116, p1: 0.093, ferrant: 0 };
/** cartridge in the chamber, from the middle of the port: share of the port's distance to the side, metres up and back */
export const PORT: Record<GunName, [number, number, number]> = { mp5: [0.45, 0, -0.03], akms: [0.72, 0, -0.045], aks74u: [0.72, 0, -0.045], skorpion: [0, -0.003, -0.03], uzi: [0.87, -0.005, 0.012], p1: [0, 0, 0.012], ferrant: [0, 0, -0.04] };
/** and how far behind it its rim lies */
const TOPZ: Record<GunName, number> = { mp5: 0.013, akms: 0.0252, aks74u: 0.0252, skorpion: 0.01, uzi: 0.0145, p1: 0.014, ferrant: 0 };
const DARK = new THREE.MeshBasicMaterial({ color: 0x040404 });
const MATS: Record<string, PsMaterial> = {};
/** One sheet for all captured guns in the hand, one for the shotgun: their light is the hand's light. */
export const longMat = (n: GunName = 'mp5') => (MATS[gunKey(n)] ??= made(n));
function made(n: GunName) { const m = materialFromKey(gunKey(n), 'dynamic'); if (n === 'ferrant') m.uniforms.uSoft.value = 0.5; return m; }
/** Rounds and cases thrown out: the pistol's, a little longer or shorter. */
export const roundScale = (n: GunName) => TAKE[n].round;
