/**
 * Realistic people: the clothes of public/hd/people on the classic model's skeleton. The classic CharacterModel stays the only thing that moves;
 * this reads its joints once a frame and adds what a mitten-handed classic body does not have: thirty finger bones, half-way bones that keep
 * elbows, knees and shoulders full, the visor's hinge, and the hang of coats.
 *   const lib = new HdPeople(load, make);  await lib.open();  const p = lib.dress(model);  // null: this outfit has no realistic clothes yet
 *   each frame, if it is drawn: p.pick(distance); draw p.meshes
 * No renderer in here: `load` fetches a KTX2 picture, `make` turns maps into a material.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { url } from '../core/assets';
import { BONES, NB, B } from './charRig';
import type { CharacterModel, Outfit } from './characterModel';
import { Sling, type SlingData } from './hdSling';
import grips from './hdGrips.json';

export interface PersonMaps { map: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; /** texels per metre of the 2048 sheet */ ppm: number }
export type Loader = (file: string, srgb: boolean) => Promise<THREE.Texture>;
/** maps null: the visor's glass */
export type Maker = (name: string, maps: PersonMaps | null) => THREE.Material;
interface Entry { bones: string[]; half: [string, string, string][]; joints: Record<string, number[]>; tris: Record<string, number[]>; ppm: Record<string, number>; sling?: SlingData }
interface Kit { e: Entry; geo: Record<string, THREE.BufferGeometry[]>; mats: Record<string, THREE.Material>; rest: THREE.Vector3[]; half: [number, number, number][]; parent: number[]; axis: THREE.Vector3[]; /** each knuckle also spreads sideways about this */ side: THREE.Vector3[] }
type Grip = Record<string, number[]>;
const FAR = [7, 18], V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), a = V(), b = V(), q = Q(), m = new THREE.Matrix4(), one = V();
/** joint angles (knuckle, middle, tip) for five digits, thumb first: open hand at rest, and a loose fist */
const REST = [0.05, 0.05, 0.05, 0.02, 0.05, 0.03, 0.06, 0.08, 0.05, 0.12, 0.12, 0.06, 0.18, 0.16, 0.08], FIST = [0.35, 0.45, 0.5, 1.05, 1.25, 0.7, 1.15, 1.3, 0.75, 1.2, 1.3, 0.75, 1.25, 1.25, 0.75];

export class HdPeople {
  private index: Record<string, Entry> = {}; private kits = new Map<string, Promise<Kit>>(); private ready = new Map<string, Kit>(); private gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); private on = new WeakMap<CharacterModel, HdPerson | null>(); bytes = 0;
  constructor(private load: Loader, private make: Maker) {}
  async open() { try { const r = await fetch(url('hd/people/index.json')); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) this.index = await r.json(); } catch { /* none yet */ } }
  has(o: Outfit) { return !!this.index[o]; }
  /** Fetch what these outfits need, before the mission starts. */
  async fetch(outfits: Iterable<Outfit>) { await Promise.all([...new Set(outfits)].filter((o) => this.has(o)).map((o) => this.kit(o))); }
  private kit(o: string) { let k = this.kits.get(o); if (!k) this.kits.set(o, (k = this.build(o).then((x) => { this.ready.set(o, x); return x; }))); return k; }
  private async build(o: string): Promise<Kit> {
    const e = this.index[o], sheet = async (g: string): Promise<PersonMaps> => { const [map, normal, orm] = await Promise.all(['c', 'n', 'o'].map((k) => this.load(`hd/people/${o}_${g}_${k}.ktx2`, k === 'c'))); return { map, normal, orm, ppm: e.ppm[g] }; };
    const [g, body, gear] = await Promise.all([this.gltf.loadAsync(url(`hd/people/${o}.glb`)), sheet('body'), sheet('gear')]), geo: Kit['geo'] = {};
    g.scene.traverse((x) => { const s = x as THREE.Mesh; if (!s.isMesh) return; const [n, l] = s.name.replace('lod', '.lod').split(/\.+lod/), c = s.geometry.getAttribute('_cls') ?? s.geometry.getAttribute('_CLS'), cls = new Float32Array(c.count); for (let i = 0; i < c.count; i++) cls[i] = c.getX(i); s.geometry.deleteAttribute('_cls'); s.geometry.deleteAttribute('_CLS'); s.geometry.setAttribute('cls', new THREE.BufferAttribute(cls, 1)); plain(s.geometry); (geo[n] ??= [])[+l] = s.geometry; });
    const id = new Map(e.bones.map((n, i) => [n, i])), rest = e.bones.map((n) => V().fromArray(e.joints[n] ?? [0, 0, 0])), half = e.half.map(([n, x, y]) => [id.get(n)!, id.get(x)!, id.get(y)!] as [number, number, number]); if (e.bones.slice(0, NB).join() !== BONES.join()) throw new Error('hd people: other skeleton');
    for (const [h, , y] of half) rest[h].copy(rest[y]); // a half-way bone turns where its child does
    const parent = e.bones.map((n) => (/^f\d\d[LR]$/.test(n) ? id.get(n[2] === '1' ? 'hand' + n[3] : `f${n[1]}${+n[2] - 1}${n[3]}`)! : -1));
    // every digit bends about the line across it, thumb towards the palm's middle
    const axis = e.bones.map((n) => { const w = V(); if (!/^f\d\d[LR]$/.test(n)) return w; const s = n[3], f = +n[1], J = (k: string) => rest[id.get(k)!], tip = J(`f${f}3${s}`).clone().sub(J(`f${f}1${s}`)).normalize(), across = J(`f21${s}`).clone().sub(J(`f51${s}`)).normalize(), fwd = J(`f31${s}`).clone().sub(J('hand' + s)).normalize(), palm = across.clone().cross(fwd).multiplyScalar(s === 'R' ? 1 : -1).normalize(); if (f === 1) { const want = palm.clone().multiplyScalar(0.62).addScaledVector(across, -0.78); w.crossVectors(tip, want.addScaledVector(tip, -want.dot(tip))).normalize(); } else w.crossVectors(tip, palm).normalize(); return w; });
    const side = e.bones.map((n, i) => (/^f\d1[LR]$/.test(n) ? axis[i].clone().cross(rest[id.get(n[0] + n[1] + '3' + n[3])!].clone().sub(rest[i]).normalize()).normalize() : V()));
    return { e, geo, rest, half, parent, axis, side, mats: { body: this.make(o + '_body', body), gear: this.make(o + '_gear', gear), glass: this.make(o + '_glass', null) } };
  }
  /** Clothes for one man; null while loading (asks for them) or when the outfit has none. */
  dress(model: CharacterModel): HdPerson | null {
    const had = this.on.get(model); if (had) return had; const o = model.look.outfit; if (!this.has(o)) return null; const k = this.ready.get(o); if (!k) { void this.kit(o); return null; } const p = new HdPerson(model, k); this.on.set(model, p); return p;
  }
}
/** Plain, unshared numbers: every renderer may then keep them as it likes. */
function plain(g: THREE.BufferGeometry) { for (const [k, x] of Object.entries(g.attributes)) { const t = x as THREE.BufferAttribute, n = new Float32Array(t.count * t.itemSize); if (k === 'skinIndex') { const u = new Uint16Array(t.count * 4); for (let i = 0; i < t.count; i++) for (let c = 0; c < 4; c++) u[i * 4 + c] = t.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(u, 4)); continue; } for (let i = 0; i < t.count; i++) for (let c = 0; c < t.itemSize; c++) n[i * t.itemSize + c] = t.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(n, t.itemSize)); } }

export class HdPerson {
  meshes: THREE.SkinnedMesh[] = []; /** 0 down, 1 up */ visor = 0; private sling: Sling | null; private at = 0; private sk: THREE.Skeleton; private P: THREE.Vector3[]; private O: THREE.Quaternion[]; private rest: THREE.Vector3[]; private lod = -1; private names = ['body', 'gear', 'glass']; private curl = [new Float32Array(15), new Float32Array(15)];
  constructor(private man: CharacterModel, private k: Kit) {
    const n = k.rest.length, bones = k.e.bones.map((x) => { const o = new THREE.Bone(); o.name = x; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; }); this.sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); this.sk.update = () => this.pose(); this.P = k.rest.map(V); this.O = k.rest.map(Q); const s = man.joints.scale; this.rest = k.rest.map((r) => r.clone().multiply(s)); this.sling = k.e.sling ? new Sling(k.e.sling) : null; void n;
    this.visor = man.seed % 5 === 0 ? 1 : 0;
    for (const g of this.names) { const o = new THREE.SkinnedMesh(k.geo[g][0], k.mats[g]); o.name = 'hd_' + g; o.bindMode = 'detached'; o.bind(this.sk, new THREE.Matrix4()); o.boundingSphere = man.bounds; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.parent = man.group; this.meshes.push(o); }
    this.pick(0); this.pose();
  }
  /** Size by distance, and the place in the world. */
  pick(d: number) { const l = d < FAR[0] ? 0 : d < FAR[1] ? 1 : 2; if (l !== this.lod) { this.lod = l; this.meshes.forEach((o, i) => { o.geometry = this.k.geo[this.names[i]][l]; }); } for (const o of this.meshes) o.matrixWorld.copy(this.man.group.matrixWorld); }
  private pose() {
    const { P, O, rest, k } = this, j = this.man.joints; for (let i = 0; i < NB; i++) { P[i].copy(j.P[i]); O[i].copy(j.O[i]); }
    for (let s = 0; s < 2; s++) this.hand(s, j);
    for (const [h, x, y] of k.half) { P[h].copy(P[y]); O[h].copy(O[x]).slerp(O[y], 0.5); }
    const v = k.e.bones.indexOf('visor'); if (v >= 0) { O[v].copy(O[B.head]).multiply(q.setFromAxisAngle(a.set(1, 0, 0), this.visor * 1.15)); P[v].copy(rest[v]).sub(rest[B.head]).applyQuaternion(O[B.head]).add(P[B.head]); }
    if (this.sling) { const T = this.man.clock; this.sling.update(this.man, P, O, Math.min(0.05, Math.max(0, T - this.at))); this.at = T; if (!this.man.joints.gun) for (let i = 0, f = k.e.sling!.first; i < k.e.sling!.n.reduce((x, y) => x + y); i++) P[f + i].copy(P[B.chest]).y -= 0.1; }
    const e = this.sk.boneMatrices as Float32Array, s = j.scale; for (let i = 0; i < rest.length; i++) { m.compose(P[i], O[i], one.set(1, 1, 1)); b.copy(rest[i]).negate().applyQuaternion(O[i]).add(P[i]); m.scale(s).setPosition(b); m.toArray(e, i * 16); }
    if (this.sk.boneTexture) this.sk.boneTexture.needsUpdate = true;
  }
  /** Fingers: from hanging to fist by the classic curl, and closed round the gun by angles measured on that gun. */
  private hand(s: number, j: CharacterModel['joints']) {
    const { P, O, rest, k } = this, L = s ? 'R' : 'L', hand = s ? B.handR : B.handL, g = j.grip[s], t = g > 0.01 && j.gun ? ((grips as unknown as Record<string, Grip>)[j.gun]?.[L] ?? FIST) : FIST, c = Math.min(1, j.curl[s] / 0.85), first = k.e.bones.indexOf('f11' + L), w = this.curl[s];
    for (let i = 0; i < 15; i++) { const f = i / 3 | 0, free = REST[i] + (FIST[i] - REST[i]) * c * c * 0.75, want = free + (t[i] - free) * g; w[i] = want; const n = first + i, p = i % 3 ? n - 1 : hand; O[n].copy(O[p]); if (i % 3 === 0 && t.length > 15 && g > 0.01) O[n].multiply(q.setFromAxisAngle(k.side[n], t[15 + f] * g)); O[n].multiply(q.setFromAxisAngle(k.axis[n], w[i])); P[n].copy(rest[n]).sub(rest[p]).applyQuaternion(O[p]).add(P[p]); }
  }
}
