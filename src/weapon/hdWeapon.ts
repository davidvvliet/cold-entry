import { bytes } from '../core/unzip';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DIM, PART_NAMES } from './pistolDim';
import { digit, type HandMesh, type HandPose } from './hands';

/**
 * The realistic pistol, gloves and sleeves (public/hd/weapon, built by tools/hd-weapon). No renderer and no shader in here: the caller turns
 * three maps into a material. The classic model keeps doing all the moving; `sync` follows its parts and hand poses once a frame.
 *   const w = await HdWeapon.load(ktx2, base + 'hd/weapon/', (name, maps, skinned) => myNodeMaterial(maps));  viewScene.add(w.group);
 *   each frame, after ViewModel.update:  w.sync(vm.scene, vm.right, vm.left);  and draw everything except what carries userData.classicOnly.
 * Hands carry a vertex attribute `contact`, 0..1: how much light still reaches the glove where it touches the gun. Multiply it into the occlusion, and by half into direct light.
 */
export type SheetName = 'a' | 'b' | 'g' | 's' | 'k';
/** map: sRGB colour. normal: tangent space, +Y up; with normalXY X is in red and Y in ALPHA, z = sqrt(1 - x*x - y*y), as in public/hd/materials.json. orm: R occlusion, G roughness, B metalness. */
export interface HdMaps { map: THREE.Texture; normal: THREE.Texture; normalXY: boolean; orm: THREE.Texture }
export type MakeMaterial = (sheet: SheetName, maps: HdMaps, skinned: boolean) => THREE.Material;
interface Info { sheets: Record<Exclude<SheetName, 'k'>, { map: string; normal: string; normalXY?: boolean; orm: string; px?: number }>; hands: { bind?: number[]; bones?: string[] } }

const SEAT = DIM.magTop, Z = new THREE.Vector3(0, 0, 1), ONE = new THREE.Vector3(1, 1, 1), MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);
interface Joint { p: THREE.Vector3; q: THREE.Quaternion }
const basis = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
/** place and turn of the 15 finger bones, metres */
function joints(pz: HandPose): Joint[] {
  const out: Joint[] = [];
  for (let f = 0; f < 5; f++) for (const b of digit(pz, f)) out.push({ p: new THREE.Vector3(...b.p).multiplyScalar(0.001), q: new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(va.set(...b.s), vb.set(...b.n), vc.set(...b.d).negate())) });
  return out;
}

/** One gloved hand with its sleeve: a skin whose bones are movements away from the sculpted pose. */
class HdHand {
  meshes: THREE.SkinnedMesh[]; private bones: THREE.Bone[]; private rest: Joint[]; private bind: number[]; private inv: THREE.Quaternion[]; private rel = new THREE.Matrix4(); private world = new THREE.Matrix4(); private from: { ix: Uint16Array; w: Float32Array; seen: number }[] = [];
  constructor(src: [THREE.BufferGeometry, THREE.Material][], bind: number[], names: string[], private left: boolean) {
    this.bones = names.map((n) => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; }); this.bind = bind.map((a) => a * Math.PI / 180); this.rest = joints(this.bind); this.inv = this.rest.map((j) => j.q.clone().invert());
    const sk = new THREE.Skeleton(this.bones, names.map(() => new THREE.Matrix4()));
    this.meshes = src.map(([g, m]) => { const s = new THREE.SkinnedMesh(left ? mirrored(g) : g.clone(), m); s.bindMode = THREE.DetachedBindMode; s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; s.matrixAutoUpdate = false; return s; });
  }
  /** The classic hand knows how dark each spot is where it touches the gun; every fine vertex takes that from its three nearest neighbours there. */
  private contact(h: HandMesh) {
    const src = [h.mesh, h.sleeve];
    if (!this.from.length) {
      const pose = h.pose, fore = h.fore.clone(); h.pose = this.bind; h.fore.set(0, 0, 1); h.update(true);
      this.from = this.meshes.map((m, k) => {
        const P = m.geometry.getAttribute('position'), N = m.geometry.getAttribute('normal'), p = src[k].geometry.getAttribute('position'), n = src[k].geometry.getAttribute('normal'), ix = new Uint16Array(P.count * 3), w = new Float32Array(P.count * 3); m.geometry.setAttribute('contact', new THREE.BufferAttribute(new Float32Array(P.count).fill(1), 1));
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = N.getX(i), b = N.getY(i), c = N.getZ(i), d = [1e9, 1e9, 1e9], o = [0, 0, 0];
          for (let j = 0; j < p.count; j++) { const e = ((p.getX(j) - x) ** 2 + (p.getY(j) - y) ** 2 + (p.getZ(j) - z) ** 2 + 4e-6) * (1.6 - n.getX(j) * a - n.getY(j) * b - n.getZ(j) * c); if (e < d[2]) { const q = e < d[0] ? 0 : e < d[1] ? 1 : 2; for (let t = 2; t > q; t--) { d[t] = d[t - 1]; o[t] = o[t - 1]; } d[q] = e; o[q] = j; } }
          const s = 1 / d[0] + 1 / d[1] + 1 / d[2]; for (let t = 0; t < 3; t++) { ix[i * 3 + t] = o[t]; w[i * 3 + t] = 1 / d[t] / s; }
        }
        return { ix, w, seen: -1 };
      });
      h.pose = pose; h.fore.copy(fore); h.update(true);
    }
    this.from.forEach((f, k) => { const t = src[k].geometry.getAttribute('tint') as THREE.BufferAttribute; if (t.version === f.seen) return; f.seen = t.version; const c = this.meshes[k].geometry.getAttribute('contact') as THREE.BufferAttribute, C = c.array as Float32Array, T = t.array; for (let i = 0; i < C.length; i++) C[i] = Math.min(1, f.w[i * 3] * T[f.ix[i * 3]] + f.w[i * 3 + 1] * T[f.ix[i * 3 + 1]] + f.w[i * 3 + 2] * T[f.ix[i * 3 + 2]]); c.needsUpdate = true; });
  }
  private was: number[] = []; private wasFore = new THREE.Vector3(); private rels: THREE.Matrix4[] = [];
  sync(h: HandMesh) {
    const on = shown(h.group); for (const m of this.meshes) m.visible = on; if (!on) return; this.contact(h); const W = this.world.copy(h.group.matrixWorld); if (this.left) W.multiply(MIRROR);
    const put = (i: number, at: THREE.Vector3, from: THREE.Vector3, q: THREE.Quaternion) => { this.rel.compose(at, q, ONE).multiply(basis.makeTranslation(-from.x, -from.y, -from.z)); (this.rels[i] ??= new THREE.Matrix4()).copy(this.rel); const b = this.bones[i].matrixWorld.multiplyMatrices(W, this.rel); if (this.left) b.multiply(MIRROR); };
    let same = this.was.length > 0; for (let i = 0; i < h.pose.length; i++) if (!(Math.abs(this.was[i] - h.pose[i]) < 0.001)) same = false; /* a tenth of a millimetre at the fingertip */ if (this.wasFore.distanceToSquared(h.fore) > 1e-6) same = false; if (!same) { for (let i = 0; i < h.pose.length; i++) this.was[i] = h.pose[i]; this.wasFore.copy(h.fore); }
    if (same) { for (let i = 0; i < this.rels.length; i++) { const b = this.bones[i].matrixWorld.multiplyMatrices(W, this.rels[i]); if (this.left) b.multiply(MIRROR); } return; } // the fingers rest most of the time
    const o = vc.set(0, 0, 0), id = new THREE.Quaternion(), F = new THREE.Vector3(this.left ? -h.fore.x : h.fore.x, h.fore.y, Math.max(0.25, h.fore.z)).normalize(), fq = new THREE.Quaternion().setFromUnitVectors(Z, F);
    put(0, o, o, id); put(1, o, o, id.clone().slerp(fq, 0.5)); put(2, o, o, fq); const now = joints(h.pose); vc.set(0, 0, 0);
    for (let f = 0; f < 5; f++) { let up = id; for (let k = 0; k < 3; k++) { const i = f * 3 + k, a = now[i], r = this.rest[i], q = a.q.clone().multiply(this.inv[i]); put(3 + i * 2, a.p, r.p, up.clone().slerp(q, 0.5)); put(4 + i * 2, a.p, r.p, q); up = q; } }
  }
}
/** Only the rim and base of the cartridge: all that shows through a hole in the magazine. */
function headOf(k: { geo: THREE.BufferGeometry; own: THREE.Matrix4 }): THREE.BufferGeometry {
  const g = k.geo.clone(), p = g.getAttribute('position'), ix = g.index!, out: number[] = [], ok = (i: number) => va.fromBufferAttribute(p, i).applyMatrix4(k.own).z > -0.0026;
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (ok(a) && ok(b) && ok(c)) out.push(a, b, c); } g.setIndex(out); return g;
}
/** knife.bin as written by bakeKnifeHd.ts */
function knifeShape(raw: ArrayBuffer) {
  const [nv, ni] = new Uint32Array(raw, 0, 2), g = new THREE.BufferGeometry(), q = new Int16Array(raw, 8 + nv * 8, nv * 3), p = new Float32Array(nv * 3); for (let i = 0; i < p.length; i++) p[i] = q[i] / 18e4;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(raw, 8 + nv * 4, nv * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(raw, 8, nv * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, 8 + nv * 14, ni), 1)); return g;
}
/** The left hand is the right one in a mirror: a real mirrored mesh, so that culling and the normal map stay right. */
function mirrored(g: THREE.BufferGeometry) {
  const q = g.clone(); for (const n of ['position', 'normal', 'tangent']) { const a = q.getAttribute(n); for (let i = 0; i < a.count; i++) { a.setX(i, -a.getX(i)); if (n === 'tangent') a.setW(i, -a.getW(i)); } }
  const ix = q.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } return q;
}
const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));

export class HdWeapon {
  /** Belongs at the root of the gun's own scene, untransformed. */ group = new THREE.Group();
  right?: HdHand; left?: HdHand; private kinds = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material; own: THREE.Matrix4 }>(); private pool = new Map<string, THREE.Mesh[]>(); private used = new Map<string, number>();
  constructor(meshes: Map<string, THREE.Mesh>, info: Info, mats: Record<string, THREE.Material>) {
    for (const [n, m] of meshes) if (n !== 'glove' && n !== 'sleeve') { m.updateMatrix(); this.kinds.set(n, { geo: m.geometry, mat: mats[(m.material as THREE.Material).name], own: m.matrix.clone() }); } this.kinds.set('nextRound', this.kinds.get('round')!); this.kinds.set('head', { ...this.kinds.get('round')!, geo: headOf(this.kinds.get('round')!) }); this.take('head').visible = false;
    for (const n of [...PART_NAMES, 'knife']) { if (!this.kinds.has(n)) throw new Error('hd weapon: no part ' + n); this.take(n).visible = false; }                  // one of each from the start, so shaders can be warmed
    this.group.name = 'hd_weapon'; const g = meshes.get('glove'), s = meshes.get('sleeve'), { bind, bones } = info.hands; if (!g || !s || !bind || !bones) return; const src: [THREE.BufferGeometry, THREE.Material][] = [[g.geometry, mats.hd_skin_g], [s.geometry, mats.hd_skin_s]];
    this.right = new HdHand(src, bind, bones, false); this.left = new HdHand(src, bind, bones, true); this.group.add(...this.right.meshes, ...this.left.meshes);
  }
  static async load(ktx2: { loadAsync(file: string): Promise<THREE.Texture> }, base: string, make: MakeMaterial, progress: (f: number) => void = () => {}): Promise<HdWeapon> {
    const info = await (await fetch(base + 'weapon.json')).json() as Info; let done = 0; const step = <T>(p: Promise<T>) => p.then((v) => { progress(++done / 17); return v; });
    const tex = async (f: string, srgb: boolean) => { const t = await step(ktx2.loadAsync(base + f)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
    const knifeMaps = Promise.all([tex('knife_map.ktx2', true), tex('knife_normal.ktx2', false), tex('knife_orm.ktx2', false)]), knifeRaw = step(bytes(base + 'knife.bin')); knifeMaps.catch(() => {}); knifeRaw.catch(() => {}); // reported when they are waited for
    const names = (Object.keys(info.sheets) as (keyof Info['sheets'])[]).filter((k) => info.sheets[k].px), [gltf, ...sheets] = await Promise.all([step(bytes(base + 'weapon.glb').then((b) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b, ''))), ...names.map(async (k) => { const s = info.sheets[k], [map, normal, orm] = await Promise.all([tex(s.map, true), tex(s.normal, false), tex(s.orm, false)]); return { map, normal, normalXY: !!s.normalXY, orm }; })]);
    const mats: Record<string, THREE.Material> = {}; names.forEach((k, i) => { const skin = k === 'g' || k === 's'; const m = make(k, sheets[i], skin); if (k === 's') m.side = THREE.DoubleSide; mats[(skin ? 'hd_skin_' : 'hd_weapon_') + k] = m; });
    const meshes = new Map<string, THREE.Mesh>(); gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.set(o.name, o as THREE.Mesh); });
    const [map, normal, orm] = await knifeMaps, raw = await knifeRaw, km = make('k', { map, normal, normalXY: true, orm }, false); km.name = 'hd_weapon_k'; mats.hd_weapon_k = km; const knife = new THREE.Mesh(knifeShape(raw), km); knife.name = 'knife'; meshes.set('knife', knife); return new HdWeapon(meshes, info, mats);
  }
  /** Asked in every frame in which a captured gun is in his hands without its realistic twin. */ wanted: ((gun: string) => void) | null = null;
  /** A guard's gun for the player's own hands: its parts as they come from tools/hd-guns/held.py, all in the gun's frame; `round` is moved to its own rim. Returns the new meshes, none of them drawn yet. */
  addHeld(gun: string, parts: Map<string, THREE.BufferGeometry>, mat: THREE.Material, roundSize: [number, number], inPort?: [number, number, number]): THREE.Mesh[] {
    const all: THREE.Mesh[] = [], add = (k: string) => { const q = this.take(k); q.visible = false; all.push(q); };
    for (const [n, geo] of parts) { const own = new THREE.Matrix4(); if (n === 'round') { geo.computeBoundingBox(); const b = geo.boundingBox!; geo.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.max.z); own.makeScale(1 / roundSize[1], 1 / roundSize[1], 1 / roundSize[0]); } this.kinds.set(`held:${gun}:${n}`, { geo, mat, own }); add(`held:${gun}:${n}`); }
    // the pistol cartridge in an open port: the hollow gun lets it lie in the bore, the flat classic one shows it in the wall
    const r = this.kinds.get('round'); if (inPort && r && !parts.has('round')) { this.kinds.set(`held:${gun}:inport`, { ...r, own: new THREE.Matrix4().makeTranslation(...inPort).multiply(r.own) }); add(`held:${gun}:inport`); }
    return all;
  }
  /** Lets a captured gun go, with its shapes. The cartridge in the port belongs to the pistol and stays. */
  dropHeld(gun: string) {
    const own = `held:${gun}:`; for (const k of [...this.kinds.keys()]) if (k.startsWith(own)) { for (const q of this.pool.get(k) ?? []) q.removeFromParent(); this.pool.delete(k); this.used.delete(k); if (k !== own + 'inport') this.kinds.get(k)!.geo.dispose(); this.kinds.delete(k); }
  }
  private take(n: string): THREE.Mesh {
    const i = this.used.get(n) ?? 0, l = this.pool.get(n) ?? []; this.pool.set(n, l); this.used.set(n, i + 1); if (l[i]) return l[i];
    const k = this.kinds.get(n)!, q = new THREE.Mesh(k.geo, k.mat); q.name = 'hd_' + n; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.frustumCulled = false; l.push(q); this.group.add(q); return q;
  }
  /**
   * Call after the classic model and hands have been posed for this frame. Finds every classic part in the scene (the gun, a falling magazine,
   * flying cases), puts the realistic one in its place and marks the classic one `userData.classicOnly`; skip those when drawing.
   */
  sync(scene: THREE.Object3D, right?: HandMesh, left?: HandMesh) {
    scene.updateMatrixWorld(); this.used.clear();
    const walk = (o: THREE.Object3D) => {
      if (!o.visible || o === this.group) return; const n = o.userData.part as string | undefined;
      if (n && this.kinds.has(n)) { let own: THREE.Object3D | undefined; for (const c of o.children) if ((c as THREE.Mesh).isMesh) { own ??= c; c.userData.classicOnly = true; } const q = this.take(n); q.visible = true; q.matrixWorld.copy(o.matrixWorld); if (own) q.matrixWorld.multiply(basis.makeTranslation(own.position)); q.matrixWorld.multiply(this.kinds.get(n)!.own); q.matrix.copy(q.matrixWorld); }
      else if (n?.startsWith('held:') && this.wanted) { this.wanted(n.split(':')[1]); }
      // the rounds behind the count holes of a magazine that is out of the gun: this is how the player counts them
      if (o.userData.holes) { const m = o.parent!; if (o.children[1]?.visible && Math.hypot(m.position.x - SEAT[0], m.position.y - SEAT[1], m.position.z - SEAT[2]) > 0.006) { const q = this.take('head'); q.visible = true; q.matrixWorld.copy(o.matrixWorld).multiply(basis.makeTranslation(-Math.sign(o.position.x) * 0.0012, 0, 0.0152)).multiply(this.kinds.get('head')!.own); q.matrix.copy(q.matrixWorld); } return; }
      for (const c of o.children) walk(c);
    };
    walk(scene); for (const [n, l] of this.pool) for (let i = this.used.get(n) ?? 0; i < l.length; i++) l[i].visible = false;
    for (const [hd, h] of [[this.right, right], [this.left, left]] as const) { if (!hd) continue; if (h) { h.mesh.userData.classicOnly = h.sleeve.userData.classicOnly = true; hd.sync(h); } else for (const m of hd.meshes) m.visible = false; }
  }
}
