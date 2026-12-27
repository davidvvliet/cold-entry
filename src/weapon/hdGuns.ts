/**
 * Realistic guns in other people's hands: public/hd/guns, built by tools/hd-guns. The classic gun mesh stays the only thing that moves; the realistic
 * one hangs on its matrix, in the same frame and size, so grips, slings and muzzle flashes stay right.
 *   const lib = new HdGuns(load, make);  await lib.open();  await lib.fetch(['akms', 'aks74u']);
 *   const g = lib.carry(model.joints.mesh);   // null: still loading, or this gun has no realistic model
 *   each frame, if it is drawn: g.pick(distance); draw g.mesh instead of the classic one
 * No renderer in here: `load` fetches a KTX2 picture, `make` turns the maps into a material (once per set).
 */
import { bytes } from '../core/unzip';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { url } from '../core/assets';
import { TAKE } from './longModel';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { GunName } from './guns';
import type { HdMaps, HdWeapon } from './hdWeapon';

/** normalXY: X in red, Y in alpha, z = sqrt(1 - x*x - y*y). ppm: texels per metre */
export interface GunMaps { map: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; normalXY: boolean; ppm: number }
interface Index { held?: Record<string, { ppm: number; tris: number }>; guns: Record<string, { set: string; tris: number[]; /** no model of its own for lying about: the one from his hands */ held?: boolean }>; sets: Record<string, { ppm: number; normalXY: boolean }> }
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
    if (this.index!.guns[n].held) { // only he ever carries it: the one from his hands lies there, in one piece and one size
      const [g, mat] = await Promise.all([bytes(url(`hd/guns/held_${n}.glb`)).then((b) => this.gltf.parseAsync(b, '')), this.set(this.index!.guns[n].set)]), l: THREE.BufferGeometry[] = []; g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && WHOLE.includes(m.name)) l.push(loose(m.geometry)); });
      const all = mergeGeometries(l)!; all.computeBoundingSphere(); this.ready.set(n, { geo: [all, all, all], mat }); return;
    }
    const [g, mat] = await Promise.all([bytes(url(`hd/guns/${n}.glb`)).then((b) => this.gltf.parseAsync(b, '')), this.set(this.index!.guns[n].set)]), geo: THREE.BufferGeometry[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; loose(m.geometry); geo[+m.name.slice(3)] = m.geometry; });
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
/** from the classic place of a cartridge in the port to the bore, metres in the cartridge's own size */
const IN_BORE: Record<string, [number, number, number]> = { mp5: [-0.0058, -0.0158, 0.0025] /* 5 mm over the bore: the port sits too high for it, and its lower edge would hide the brass */, skorpion: [0, -0.019, 0], uzi: [-0.0187, -0.02, -0.012], p1: [0, -0.0085, 0] };
/** The same guns for the hands of the player: held_<gun>.glb with one mesh per part and a sheet of their own (tools/hd-guns/held.py). */
export class HdHeld {
  private index: Promise<Index | null> | null = null; private had = new Map<string, { p: Promise<void>; gone: boolean; maps: THREE.Texture[] }>(); private gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  constructor(private load: (file: string, srgb: boolean) => Promise<THREE.Texture>, private make: (maps: HdMaps, gun: string) => THREE.Material, /** the new meshes, for whoever wants to draw them before they are needed */ private fresh?: (meshes: THREE.Mesh[], maps: THREE.Texture[]) => void) {}
  /** Which guns have one. */
  async names(): Promise<string[]> { return Object.keys((await this.list())?.held ?? {}); }
  private list() { return this.index ??= fetch(url('hd/guns/index.json')).then((r) => r.ok && (r.headers.get('content-type') ?? '').includes('json') ? r.json() as Promise<Index> : null).catch(() => null); }
  /** Let go of all but these, also of those still on their way. */
  only(w: HdWeapon, keep: Set<string>) { for (const [n, h] of this.had) if (!keep.has(n)) { h.gone = true; this.had.delete(n); w.dropHeld(n); for (const t of h.maps) t.dispose(); } }
  /** Fetch a gun and hand its parts to the weapon that draws them. Until then, or without one, the classic gun is seen. */
  into(w: HdWeapon, gun: string): Promise<void> { const had = this.had.get(gun); if (had) return had.p; const h = { p: Promise.resolve(), gone: false, maps: [] as THREE.Texture[] }; this.had.set(gun, h); return h.p = this.get(w, gun, h).catch((e) => console.warn('hd gun in hand:', gun, e)); }
  private async get(w: HdWeapon, gun: string, h: { gone: boolean; maps: THREE.Texture[] }) {
    const ix = await this.list(); if (!ix?.held?.[gun]) return; const f = `hd/guns/held_${gun}`;
    const [g, map, normal, orm] = await Promise.all([bytes(url(f + '.glb')).then((b) => this.gltf.parseAsync(b, '')), this.load(f + '_map.ktx2', true), this.load(f + '_normal.ktx2', false), this.load(f + '_orm.ktx2', false)]), parts = new Map<string, THREE.BufferGeometry>();
    const found: THREE.Mesh[] = []; h.maps = [map, normal, orm];
    for (const t of h.maps) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) found.push(o as THREE.Mesh); }); for (const m of found) { parts.set(m.name, m.name === 'strap' ? metre(loose(m.geometry)) : loose(m.geometry)); await new Promise((r) => setTimeout(r, 0)); /* play goes on meanwhile */ }
    if (h.gone) { for (const t of h.maps) t.dispose(); return; } const meshes = w.addHeld(gun, parts, this.make({ map, normal, normalXY: true, orm }, gun), TAKE[gun as GunName].round, IN_BORE[gun]); this.fresh?.(meshes, h.maps);
  }
}
/** A piece of the shotgun's sling, stretched along z to one metre round its middle: the chain in longModel.ts gives each piece its length. */
function metre(g: THREE.BufferGeometry) { g.computeBoundingBox(); const b = g.boundingBox!, z = (b.min.z + b.max.z) / 2; return g.translate(0, 0, -z).scale(1, 1, 1 / (b.max.z - b.min.z)); }
/** What of the shotgun's parts lies on the floor as one piece. */
const WHOLE = ['body', 'moving', 'lever', 'trigger'];
/** plain floats instead of packed numbers */
function loose(g: THREE.BufferGeometry) { for (const [k, a] of Object.entries(g.attributes)) { const t = a as THREE.BufferAttribute, f = new Float32Array(t.count * t.itemSize); for (let i = 0; i < t.count; i++) for (let c = 0; c < t.itemSize; c++) f[i * t.itemSize + c] = t.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(f, t.itemSize)); } return g; }
