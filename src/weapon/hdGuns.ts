/**
 * Realistic guns in other people's hands: public/hd/guns, built by tools/hd-guns. The classic gun mesh stays the only thing that moves; the realistic
 * one hangs on its matrix, in the same frame and size, so grips, slings and muzzle flashes stay right.
 *   const lib = new HdGuns(load, make);  await lib.open();  await lib.fetch(['akms', 'aks74u']);
 *   const g = lib.carry(model.joints.mesh);   // null: still loading, or this gun has no realistic model
 *   each frame, if it is drawn: g.pick(distance); draw g.mesh instead of the classic one
 * No renderer in here: `load` fetches a KTX2 picture, `make` turns the maps into a material (once per set).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { url } from '../core/assets';

/** normalXY: X in red, Y in alpha, z = sqrt(1 - x*x - y*y). ppm: texels per metre */
export interface GunMaps { map: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; normalXY: boolean; ppm: number }
interface Index { guns: Record<string, { set: string; tris: number[] }>; sets: Record<string, { ppm: number; normalXY: boolean }> }
interface Kit { geo: THREE.BufferGeometry[]; mat: THREE.Material }
/** metres from the eye at which the middle and the far size take over */
const FAR = [6, 16];

export class HdGuns {
  private index: Index | null = null; private sets = new Map<string, Promise<THREE.Material>>(); private kits = new Map<string, Promise<void>>(); private ready = new Map<string, Kit>(); private gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); private on = new WeakMap<THREE.Object3D, HdCarried>();
  constructor(private load: (file: string, srgb: boolean) => Promise<THREE.Texture>, private make: (set: string, maps: GunMaps) => THREE.Material) {}
  async open() { try { const r = await fetch(url('hd/guns/index.json')); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) this.index = await r.json(); } catch { /* none yet */ } }
  has(name: string) { return !!this.index?.guns[name]; }
  /** Fetch these guns before the mission starts. One that fails stays classic. */
  async fetch(names: Iterable<string>) { await Promise.all([...new Set(names)].filter((n) => this.has(n)).map((n) => this.kit(n))); }
  private kit(n: string) { let k = this.kits.get(n); if (!k) this.kits.set(n, (k = this.build(n).catch((e) => console.warn('hd guns:', n, e)))); return k; }
  private set(s: string) { let q = this.sets.get(s); if (!q) this.sets.set(s, (q = Promise.all([this.load(`hd/guns/${s}_map.ktx2`, true), this.load(`hd/guns/${s}_normal.ktx2`, false), this.load(`hd/guns/${s}_orm.ktx2`, false)]).then(([map, normal, orm]) => this.make(s, { map, normal, orm, ...this.index!.sets[s] })))); return q; }
  private async build(n: string) {
    const [g, mat] = await Promise.all([this.gltf.loadAsync(url(`hd/guns/${n}.glb`)), this.set(this.index!.guns[n].set)]), geo: THREE.BufferGeometry[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const [k, a] of Object.entries(m.geometry.attributes)) { const t = a as THREE.BufferAttribute, f = new Float32Array(t.count * t.itemSize); for (let i = 0; i < t.count; i++) for (let c = 0; c < t.itemSize; c++) f[i * t.itemSize + c] = t.getComponent(i, c); m.geometry.setAttribute(k, new THREE.BufferAttribute(f, t.itemSize)); } geo[+m.name.slice(3)] = m.geometry; });
    for (const q of geo) q.boundingSphere = geo[0].boundingSphere ?? (geo[0].computeBoundingSphere(), geo[0].boundingSphere); this.ready.set(n, { geo, mat });
  }
  /** The realistic twin of a classic gun mesh ('gun:<name>'); null while it loads (asks for it) or if there is none. */
  carry(classic: THREE.Mesh | null | undefined): HdCarried | null {
    if (!classic) return null; const had = this.on.get(classic); if (had) return had; const n = classic.name.replace(/^gun:/, ''); if (!this.has(n)) return null;
    const k = this.ready.get(n); if (!k) { void this.kit(n); return null; } const c = new HdCarried(classic, k, n); this.on.set(classic, c); return c;
  }
}
export class HdCarried {
  mesh: THREE.Mesh;
  constructor(classic: THREE.Mesh, private k: Kit, name: string) { this.mesh = new THREE.Mesh(k.geo[0], k.mat); this.mesh.name = 'hd_gun_' + name; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; this.mesh.matrixWorld = classic.matrixWorld; }
  pick(distance: number) { this.mesh.geometry = this.k.geo[distance < FAR[0] ? 0 : distance < FAR[1] ? 1 : 2]; }
}
