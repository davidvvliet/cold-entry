/**
 * Realistic people: the clothes of public/hd/people on the classic model's skeleton. The classic CharacterModel stays the only thing that moves;
 * this reads its joints once a frame and adds what a mitten-handed classic body does not have: thirty finger bones, half-way bones that keep
 * elbows, knees and shoulders full, the visor's hinge, and the hang of coats.
 *   const lib = new HdPeople(load, make);  await lib.open();  const p = lib.dress(model);  // null: this outfit has no realistic clothes yet
 *   each frame, if it is drawn: p.pick(distance); draw p.solid and p.clear
 * Clothes come in sheets (garments that share one set of pictures: suit, kit, police ...). A sheet is fetched once however many outfits use it; index.json says who wears what.
 * No renderer in here: `load` fetches a KTX2 picture, `make` turns maps into a material.
 */
import { bytes } from '../core/unzip';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { url } from '../core/assets';
import { BONES, NB, B } from './charRig';
import type { CharacterModel, Outfit } from './characterModel';
import { Cloth, type ClothData } from './hdCloth';
import { Sling, type SlingData } from './hdSling';
import { GUN, type GunName } from '../weapon/guns';
import grips from './hdGrips.json';

export interface PersonMaps { map: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; /** a crowd on its feet */ stand?: boolean; /** the folds when knees and elbows are bent */ bent?: THREE.Texture; /** texels per metre of the whole sheet */ ppm: number; size: number; /** cloth is stored grey and dyed; a fourth number: how much of its mud is washed out */ dye?: number[]; /** clothes someone works in: see soiled() in hdPeopleMat.ts */ soil?: number; /** hair and lace: the colour picture also says where there is nothing */ cut?: boolean; /** placed once, never bent: a crowd */ still?: boolean }
export type Loader = (file: string, srgb: boolean, /** metres its sheet covers; 0: its edges are cut by the picture */ size?: number) => Promise<THREE.Texture>;
/** maps null: the visor's glass */
export type Maker = (name: string, maps: PersonMaps | null) => THREE.Material;
interface Sheet { /** where the heads of people without bones turn */ heads?: Record<string, [number, number, number]>; ppm: number; size: number; cloth: boolean; bend: boolean; cut?: boolean; tris: Record<string, number[]> }
export interface Wear { /** each kind has a head of its own, hat or no hat */ heads?: boolean; /** built on another body than the men's: its own joints and nets */ figure?: string; wear: Record<string, string[]>; /** by sheet, or by garment where one man wears two colours of the same cloth */ dye: Record<string, number[]>; /** the same, for one kind of man only */ dyes?: Record<string, number[]>[]; /** nets of extra bones his clothes hang from */ hang?: string[]; /** a skirt */ lap?: boolean; soil?: number; /** heads and headgear: one of these on top of `wear`, by the face the man was given, as in the classic picture */ kinds?: Record<string, string[]>[]; worn?: SlingData['worn']; keep?: SlingData['keep'] }
interface Index { bones: string[]; half: [string, string, string][]; joints: Record<string, number[]>; sling?: Omit<SlingData, 'worn'>; /** coats and capes: the garments that need each net of bones are named in the sheet */ cloth?: Record<string, ClothData>; sheets: Record<string, Sheet>; wear: Record<string, Wear>; figures?: Record<string, { joints: Record<string, number[]>; cloth?: Record<string, ClothData> }>; /** by mission: another costume for an outfit ('guest_f'), for one of its faces ('guest_f:3') or that face without a gun ('suit:0-'); 'livery#2' names the kind too */ cast?: Record<string, Record<string, string>> }
/** what one outfit is made of */
interface Kit { e: Index; cloth?: Record<string, ClothData>; w: Wear; /** per sheet: three sizes and the stuff */ solid: { geo: THREE.BufferGeometry[]; mat: THREE.Material; cut?: boolean }[]; clear: { geo: THREE.BufferGeometry[]; mat: THREE.Material }[]; /** all he wears as one shape without surface, middle and coarse size: what lamps draw */ shade: THREE.BufferGeometry[]; rest: THREE.Vector3[]; half: [number, number, number][]; parent: number[]; axis: THREE.Vector3[]; /** each knuckle also spreads sideways about this */ side: THREE.Vector3[] }
type Garments = Record<string, THREE.BufferGeometry[]>;
type Grip = Record<string, number[]>;
const FAR = [6, 14], V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), a = V(), b = V(), c0 = V(), q = Q(), m = new THREE.Matrix4(), one = V();
/** joint angles (knuckle, middle, tip) for five digits, thumb first: open hand at rest, and a loose fist */
/** nobody holds both hands alike: added to an empty hand, less the more it closes */ const LOOSE = [[0.50, 0.25, 0.20, -0.04, 0.16, 0.08, -0.02, 0.30, 0.12, 0.05, 0.26, 0.14, 0.00, 0.20, 0.12], [0.38, 0.38, 0.30, -0.12, 0.08, 0.06, 0.04, 0.17, 0.10, 0.12, 0.26, 0.12, 0.20, 0.32, 0.14]];
const REST = [0.05, 0.05, 0.05, 0.02, 0.05, 0.03, 0.06, 0.08, 0.05, 0.12, 0.12, 0.06, 0.18, 0.16, 0.08], FIST = [0.35, 0.45, 0.5, 1.05, 1.25, 0.7, 1.15, 1.3, 0.75, 1.2, 1.3, 0.75, 1.25, 1.25, 0.75];

/** the joints that tell whether he moved */ const MARKS = [B.hips, B.chest, B.head, B.farmL, B.farmR, B.handL, B.handR, B.shinL, B.shinR, B.footL, B.footR];

/** Under a blouse the skin of shoulders and upper back lies a centimetre deeper: it came through behind the collar. In front, where the blouse is open, it stays. */
function tucked(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.clone(), P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), pos = new Float32Array(P.count * 3), p = V(), n = V(), own = [B.neck, B.head] as number[];
  for (let i = 0; i < P.count; i++) { let up = 0; for (let k = 0; k < 4; k++) if (own.includes(I.getComponent(i, k))) up += W.getComponent(i, k); p.fromBufferAttribute(P, i).addScaledVector(n.fromBufferAttribute(N, i).normalize(), -0.012 * Math.min(1, Math.max(0, (0.75 - up) / 0.35)) * Math.min(1, Math.max(0, p.z / 0.03))).toArray(pos, i * 3); }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return out;
}
/** A narrow skirt is one tube round two legs. Its left half hung wholly on the left thigh, its right half on the right, a single row in front on the hips: it tore open at every step and at every knee. Now it goes over from one leg to the other across its width. */
function skirted(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.clone(), P = g.getAttribute('position'), I = g.getAttribute('skinIndex').clone(), W = g.getAttribute('skinWeight').clone(), id = (n: string) => BONES.indexOf(n as (typeof BONES)[number]), hips = id('hips'), TL = id('thighL'), TR = id('thighR'), up = [id('spine'), id('chest')], step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < P.count; i++) { let high = 0, leg = 0; for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k), w = W.getComponent(i, k); if (up.includes(b)) high += w; else if (b === TL || b === TR) leg += w; else if (b !== hips) leg += w * 0.5; /* a half-way bone */ } if (high > 0.02) continue;
    const y = P.getY(i), T = Math.min(1, Math.max(leg, step(0.86, 0.66, y))), l = step(0.115, -0.115, P.getX(i)); [[TL, T * l], [TR, T * (1 - l)], [hips, 1 - T], [hips, 0]].forEach(([b, w], k) => { I.setComponent(i, k, b); W.setComponent(i, k, w); }); }
  out.setAttribute('skinIndex', I); out.setAttribute('skinWeight', W); return out;
}
/** Stockings and flat shoes were cut on the men's figure. For a woman's own figure they follow her bones: every point keeps its place along its bone, a little closer to it, and the soles stay on the floor. The band that closes the other skirt at the waist is left out, hers has one. */
function legsOf(g: THREE.BufferGeometry, e: Index, to: Record<string, number[]>): THREE.BufferGeometry {
  const at = (n: string, j: Record<string, number[]>) => V().fromArray(j[n] ?? e.joints[n] ?? [0, 0, 0]), low = (n: string) => e.half.find(([h]) => h === n)?.[2] ?? n, next: Record<string, string> = { hips: 'spine', thigh: 'shin', shin: 'foot', foot: 'toe' };
  const bone = e.bones.map((n0) => { const n = low(n0), k = n.replace(/[LR]$/, ''), c = next[k] && next[k] + (n === 'hips' ? '' : n.slice(-1)), p = at(n, e.joints), q = at(n, to); return { p, q, d: c ? at(c, e.joints).sub(p) : null, f: c ? at(c, to).sub(q) : null, slim: k === 'thigh' || k === 'shin' ? 0.9 : 0.94 }; });
  const out = g.clone(), P = out.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), pos = new Float32Array(P.count * 3), p = V(), sum = V(), r = V(), was = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); was[i] = p.y; sum.set(0, 0, 0); let all = 0; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w <= 0) continue; const b = bone[I.getComponent(i, k)]; all += w; r.copy(p).sub(b.p); let t = 0; if (b.d && b.f) { t = r.dot(b.d) / b.d.lengthSq(); r.addScaledVector(b.d, -t); } r.multiplyScalar(b.slim).add(b.q); if (b.f) r.addScaledVector(b.f, t); sum.addScaledVector(r, w); } sum.multiplyScalar(1 / Math.max(all, 1e-6)); const foot = Math.min(1, Math.max(0, (0.14 - p.y) / 0.08)); sum.y += (p.y * 0.96 - sum.y) * foot; sum.toArray(pos, i * 3); }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const ix = g.index!, keep: number[] = []; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (t.every((v) => was[v] < 0.9)) keep.push(...t); } out.setIndex(keep); out.computeBoundingSphere(); return out;
}
export class HdPeople {
  private index: Index | null = null; private sheets = new Map<string, Promise<[Garments, Omit<PersonMaps, 'dye'>]>>(); private kits = new Map<string, Promise<Kit | null>>(); /** a file missing or half written: this outfit keeps its classic clothes */ private bad = new Set<string>(); private ready = new Map<string, Kit>(); private gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); private on = new WeakMap<CharacterModel, HdPerson | null>(); bytes = 0; /** which play they are dressed for */ mission = '';
  constructor(private load: Loader, private make: Maker) {}
  /** clothes that are not in the list: put together from the same garments */ add(name: string, w: Wear, /** a strap lies on it as on this outfit */ like?: string) { if (this.index) this.index.wear[name] ??= like ? { ...w, worn: this.index.wear[like]?.worn } : w; }
  async open() { try { const r = await fetch(url('hd/people/index.json')); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) this.index = await r.json(); } catch { /* none yet */ } }
  /** the costume he wears in this mission */
  private cast(o: string, face?: number, bare = false) { const c = this.index?.cast?.[this.mission.split('_')[0]], k = `${o}:${face}`; return (face === undefined ? undefined : (bare ? c?.[k + '-'] : undefined) ?? c?.[k]) ?? c?.[o] ?? o; }
  private castOf(m: CharacterModel) { return m.look.wear ?? this.cast(m.look.outfit, m.look.face ?? m.seed % 97, (m.look.weapon ?? 'none') === 'none'); }
  private costume(o: string) { return this.cast(o).split('#')[0]; }
  private ofMan(m: CharacterModel) { return this.castOf(m).split('#')[0]; }
  has(o: string) { const w = this.index?.wear?.[o]?.wear; return !!w && !this.bad.has(o) && !!this.index!.bones && !!this.index!.joints && Object.keys(w).every((n) => this.index!.sheets?.[n]); }
  /** which of an outfit's heads he wears; -1: hat off */
  private kindOf(m: CharacterModel) { const own = this.castOf(m).split('#')[1]; if (own !== undefined) return +own; const w = this.index!.wear[this.ofMan(m)], n = w.kinds?.length ?? 1; if (m.look.hat === false && !w.heads) return -1 - Math.max(0, BARE.findIndex(([, l]) => l.includes(m.look.face ?? m.seed % 7))); let k = (m.look.face ?? m.seed % 97) % n; if (this.mission.startsWith('m10_')) for (let i = 0; i < n && w.kinds?.[k]?.civil?.includes('sack'); i++) k = (k + 1) % n; /* nobody at the opera has a sack over his head */ return k; }
  /** Fetch what these people need, before the mission starts. Named by outfit alone, every kind of it is fetched. */
  async fetch(who: Iterable<Outfit | CharacterModel>) { await Promise.all([...new Set([...who].map((o) => (typeof o === 'string' ? this.costume(o) : o)))].filter((o) => this.has(typeof o === 'string' ? o : this.ofMan(o))).flatMap((o) => typeof o !== 'string' ? [this.kit(this.ofMan(o), this.kindOf(o))] : [...(this.index!.wear[o].kinds ?? [0]).map((_, i) => this.kit(o, i)), this.kit(o, -1)])); }
  private kit(o: string, kind: number) { const id = o + kind; let k = this.kits.get(id); if (!k) this.kits.set(id, (k = this.build(o, kind).then((x) => { this.ready.set(id, x); return x; }, (e) => { this.bad.add(o); console.warn(`hd people: ${o} stays in classic clothes:`, (e as Error)?.message ?? e); return null; }))); return k; }
  private sheet(n: string) { let q = this.sheets.get(n); if (!q) this.sheets.set(n, (q = this.fetchSheet(n))); return q; }
  private async fetchSheet(n: string): Promise<[Garments, Omit<PersonMaps, 'dye'>]> {
    const h = this.index!.sheets[n], pic = (k: string) => this.load(`hd/people/${n}_${k}.ktx2`, k === 'c', h.cut ? 0 : h.size / h.ppm), [g, map, normal, orm, bent] = await Promise.all([bytes(url(`hd/people/${n}.glb`)).then((b) => this.gltf.parseAsync(b, '')), pic('c'), pic('n'), pic('o'), h.bend ? pic('b') : undefined]), geo: Garments = {};
    g.scene.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const [name, l] = m.name.replace(/\.?lod(\d)$/, '|$1').split('|'), q = m.geometry, c = q.getAttribute('_cls') ?? q.getAttribute('_CLS'), cls = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { cls[i * 3] = c.getX(i); cls[i * 3 + 1] = c.getZ(i) / 255 + (name === 'wool' && (cls[i * 3] === 7 || cls[i * 3] === 8) ? 2 : 0) /* 2 more: skin and eyes in the slit of a mask */; cls[i * 3 + 2] = c.getW(i) / 1000; /* how far outside he wears it, in metres */ } q.deleteAttribute('_cls'); q.deleteAttribute('_CLS'); q.setAttribute('cls', new THREE.BufferAttribute(cls, 3)); plain(q); (geo[name] ??= [])[+l] = q; });
    return [geo, { map, normal, orm, bent, ppm: h.ppm, size: h.size, cut: h.cut }];
  }
  private async build(o: string, kind: number): Promise<Kit> {
    const e = this.index!, w0 = e.wear[o], bare = kind < 0 && e.sheets.folk && e.sheets.crop ? BARE[-1 - kind] : null, own = w0.kinds?.[kind] ?? (bare ? { folk: ['face_' + bare[0]], crop: ['crop_' + bare[0]] } : kind < 0 && !w0.wear.kit?.includes('wool') ? { kit: ['wool'] } : {}) /* below 0: he has nothing on his head, see BARE */, w: Wear = { ...w0, wear: { ...w0.wear } }; for (const n in own) w.wear[n] = [...(w.wear[n] ?? []), ...own[n]]; if (kind < 0) for (const n in w.wear) w.wear[n] = w.wear[n].filter((g) => g !== 'helmet' && !(bare && (g === 'wool' || g === 'gaze'))); for (const n in w.wear) if (!w.wear[n].length) delete w.wear[n]; const names = Object.keys(w.wear), got = await Promise.all(names.map((n) => this.sheet(n))), solid: Kit['solid'] = [], clear: Kit['clear'] = [];
    names.forEach((n, i) => { const [geo, maps] = got[i], cut = (q: string, l: number) => (q === 'lady' && w0.figure && e.figures?.[w0.figure] ? legsOf(geo[q][l], e, e.figures[w0.figure].joints) : q === 'skirt_' ? skirted(geo[q][l]) : q.startsWith('face_') && w.wear.plain?.includes('blouse_') ? tucked(geo[q][l]) : geo[q][l]), join = (sets: string[]) => [0, 1, 2].map((l) => (sets.length > 1 ? join1(sets.map((q) => cut(q, l))) : cut(sets[0], l))); for (const q of w.wear[n]) if (!geo[q]) throw new Error(`hd people: no ${q} on sheet ${n}`); const dye = { ...w.dye, ...w0.dyes?.[kind], ...(bare ? { ['crop_' + bare[0]]: bare[2] } : {}) }, tint = (g: string) => (e.sheets[n].cloth ? (dye[g] ?? dye[n] ?? [1, 1, 1]) : dye[g]); for (const t of new Set(w.wear[n].map((g) => `${tint(g)}`))) { const own = w.wear[n].filter((g) => `${tint(g)}` === t); solid.push({ geo: join(own), mat: this.make(`${o}_${n}`, { ...maps, dye: tint(own[0]), soil: w0.soil }), cut: maps.cut }); } const gl = w.wear[n].map((q) => q + '_glass').filter((q) => geo[q]); if (gl.length) clear.push({ geo: join(gl), mat: this.make(`${o}_glass`, null) }); });
    const id = new Map(e.bones.map((n, i) => [n, i])), fig = w0.figure ? e.figures?.[w0.figure] : undefined, rest = e.bones.map((n) => V().fromArray(fig?.joints[n] ?? e.joints[n] ?? [0, 0, 0])), half = e.half.map(([n, x, y]) => [id.get(n)!, id.get(x)!, id.get(y)!] as [number, number, number]); if (e.bones.slice(0, NB).join() !== BONES.join()) throw new Error('hd people: other skeleton');
    for (const [h, , y] of half) rest[h].copy(rest[y]); // a half-way bone turns where its child does
    const parent = e.bones.map((n) => (/^f\d\d[LR]$/.test(n) ? id.get(n[2] === '1' ? 'hand' + n[3] : `f${n[1]}${+n[2] - 1}${n[3]}`)! : -1));
    // every digit bends about the line across it, thumb towards the palm's middle
    const axis = e.bones.map((n) => { const w = V(); if (!/^f\d\d[LR]$/.test(n)) return w; const s = n[3], f = +n[1], J = (k: string) => rest[id.get(k)!], tip = J(`f${f}3${s}`).clone().sub(J(`f${f}1${s}`)).normalize(), across = J(`f21${s}`).clone().sub(J(`f51${s}`)).normalize(), fwd = J(`f31${s}`).clone().sub(J('hand' + s)).normalize(), palm = across.clone().cross(fwd).multiplyScalar(s === 'R' ? 1 : -1).normalize(); if (f === 1) { const want = palm.clone().multiplyScalar(0.62).addScaledVector(across, -0.78); w.crossVectors(tip, want.addScaledVector(tip, -want.dot(tip))).normalize(); } else w.crossVectors(tip, palm).normalize(); return w; });
    const side = e.bones.map((n, i) => (/^f\d1[LR]$/.test(n) ? axis[i].clone().cross(rest[id.get(n[0] + n[1] + '3' + n[3])!].clone().sub(rest[i]).normalize()).normalize() : V()));
    const uncut = (l: number) => join1(solid.filter((q) => !q.cut).map(({ geo }) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'skinIndex', 'skinWeight']) g.setAttribute(n, geo[l].getAttribute(n)); return g.setIndex(geo[l].index); }));
    return { e, cloth: fig?.cloth ?? e.cloth, w, solid, clear, shade: [uncut(1), uncut(2)], rest, half, parent, axis, side };
  }
  private crowds = new Map<THREE.InstancedMesh, HdCrowd | null>();
  /** another mission: the crowds of the last one go */
  forget() { for (const c of this.crowds.values()) c?.dispose(); this.crowds.clear(); }
  /** Fetch the figures of a classic crowd before the mission starts. */
  async muster(o: THREE.InstancedMesh) {
    const names = o.userData.crowd as string[], by = (n: string) => (n.startsWith('sit') ? 'stalls' : 'foyer'); if (this.crowds.has(o)) return; this.crowds.set(o, null); if (!names.every((n) => this.index?.sheets?.[by(n)])) return;
    try { const kinds = await Promise.all(names.map(async (n) => { const [geo, maps] = await this.sheet(by(n)); if (!geo[n]) throw new Error('no figure ' + n); const own = geo[n]; return { geo: [own[0], own[1], own[2] ?? geo[n.slice(0, 4)][2]], head: new THREE.Vector3(...(this.index!.sheets[by(n)].heads?.[n] ?? [0, 1.24, 0])), mat: (this.crowdMats[by(n)] ??= this.make('crowd', { ...maps, still: true, stand: by(n) === 'foyer' })), stand: n.startsWith('sit') ? 0 : /^sta[01]/.test(n) ? 2 : 1 }; })); this.crowds.set(o, new HdCrowd(o, kinds)); } catch (e) { console.warn('hd people: this crowd stays classic:', (e as Error)?.message ?? e); }
  }
  private crowdMats: Record<string, THREE.Material> = {};
  crowd(o: THREE.InstancedMesh) { return this.crowds.get(o) ?? null; }
  /** Clothes for one man; null while loading (asks for them) or when the outfit has none. */
  dress(model: CharacterModel): HdPerson | null {
    const had = this.on.get(model); if (had) return had; const o = this.ofMan(model); if (!this.has(o)) return null; const kind = this.kindOf(model), k = this.ready.get(o + kind); if (!k) { void this.kit(o, kind); return null; } const p = new HdPerson(model, k); this.on.set(model, p); model.heirs.push(() => { this.on.delete(model); p.dispose(); }); return p;
  }
}
/** People who only sit or stand there, drawn many times: takes the places of a classic crowd (`userData.crowd`: which figures of ours, by turns) and shares them out by distance. */
export class HdCrowd {
  private one = new THREE.Box3();   /** what to draw */ meshes: THREE.InstancedMesh[] = []; /** who, and which size: always `kinds.length * 3` long, the same draw may stand here twice */ private slots: THREE.InstancedMesh[] = []; readonly box = new THREE.Box3(); private version = -1; private count = -1; private eye = new THREE.Vector3(1e9, 0, 0); private frame = -1; /** where each of them stood in the last picture; `was` also carries a number of his own, which picks the colour of gown and hair */ private last: Float32Array; private moved = false; private look = new THREE.Vector3(); private ball = new THREE.Sphere();
  constructor(private o: THREE.InstancedMesh, private kinds: { geo: THREE.BufferGeometry[]; /** where the head turns */ head: THREE.Vector3; mat: THREE.Material; /** 0 he sits, 1 a gown or a long cloak swings after its wearer, 2 trousers step */ stand: number }[]) {
    const shared = kinds.length > new Set(kinds.map((k) => k.geo[2])).size, room = shared ? o.instanceMatrix.count : Math.ceil(o.instanceMatrix.count / kinds.length), cap = room <= 32 ? 32 : room <= 128 ? 128 : room; /* few sizes, few shaders */ this.last = new Float32Array(o.instanceMatrix.count * 3).fill(1e9);
    for (const k of kinds) for (let l = 0; l < 3; l++) { const twin = l === 2 ? kinds.findIndex((x) => x.geo[2] === k.geo[2]) : -1; if (twin >= 0 && twin < kinds.indexOf(k)) { this.slots.push(this.slots[twin * 3 + 2]); continue; } /* from afar they are one figure, one draw */ const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'cls']) g.setAttribute(n, k.geo[l].getAttribute(n)); g.setIndex(k.geo[l].index); g.setAttribute('was', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage)); const q = new THREE.InstancedMesh(g, k.mat, cap); q.name = 'hd_crowd'; q.frustumCulled = false; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.userData.flex = [new THREE.Vector4(k.head.x, k.head.y, k.head.z, 0), new THREE.Vector4(k.stand, 0, 0, 0)]; if (k.stand) g.setAttribute('swing', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('poise', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage)); q.userData.hdPs = o.material; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.slots.push(q); }
    this.meshes = [...new Set(this.slots)];
  }
  update(eye: THREE.Vector3, frame: number, /** draw one of each in this size, to have it prepared */ size = -1, /** the picture's edges and the way it looks: who sits behind the camera is not drawn */ view?: { frustum: THREE.Frustum; cam: THREE.Camera; /** a mirror or another eye that sees him too: can only say yes */ sees?: (box: THREE.Box3) => boolean }): this {
    const { o, meshes, kinds, last } = this, n0 = o.instanceMatrix.count, M = o.instanceMatrix, n = o.count; for (const q of meshes) q.matrixWorld.copy(o.matrixWorld);
    if (size >= 0) { this.slots.forEach((q, i) => { q.count = +(i % 3 === size); q.setMatrixAt(0, m.identity()); q.instanceMatrix.needsUpdate = true; }); this.version = this.frame = -1; return this; }
    if (this.frame === frame) return this; const next = this.frame === frame - 1; this.frame = frame; const same = this.version === M.version && this.count === n; if (view) c0.setFromMatrixColumn(view.cam.matrixWorld, 2); if (same && !this.moved && this.eye.distanceToSquared(eye) < 0.12 && (!view || c0.dot(this.look) > 0.9994 /* 2 degrees */)) return this; if (view) this.look.copy(c0);
    this.version = M.version; this.count = n; this.eye.copy(eye); this.moved = false; for (const q of meshes) q.count = 0; if (!same) this.box.makeEmpty();
    for (let i = 0; i < n; i++) {
      o.getMatrixAt(i, m); b.setFromMatrixPosition(m); a.copy(b).applyMatrix4(o.matrixWorld); if (!same) this.box.expandByPoint(a); const d = a.distanceTo(eye); this.ball.center.copy(a).y += 0.6; this.ball.radius = 1.3 + d * 0.05; /* room until the next sorting */ const st = kinds[i % kinds.length].stand ? 1.8 : 0 /* few, and one walks among them */, q = this.slots[i % kinds.length * 3 + (d < CROWD_FAR[0] + st ? 0 : d < CROWD_FAR[1] + st ? 1 : 2)], w = q.geometry.getAttribute('was') as THREE.BufferAttribute;
      const gait = kinds[i % kinds.length].stand ? this.gait(i, m, b, q) : null, from = gait?.at ?? last, j = gait ? 0 : i * 3, x = from[j] - b.x, y = from[j + 1] - b.y, z = from[j + 2] - b.z, far = !next || Math.abs(x) + Math.abs(y) + Math.abs(z) > 0.3 /* another one took his place in the list */; const h = Math.sin(i * 12.9898 + n0 * 4.1 + 1) * 43758.5453; w.setXYZW(q.count, far ? 0 : x, far ? 0 : y, far ? 0 : z, h - Math.floor(h)); const e = m.elements, t = Math.sin(i * 78.233 + n0 * 1.7 + 2) * 43758.5453, f = (t - Math.floor(t)) * 2 - 1; (q.geometry.getAttribute('poise') as THREE.BufferAttribute).setXYZW(q.count, e[0], e[8], Math.sign(f) * Math.abs(f) ** 1.6 * 0.62 /* most look at the stage, some at their neighbour */, Math.sin(i * 3.7 + n0) * 0.11); if (!far && (x || y || z)) this.moved = true; b.toArray(from as number[], j); if (!view || view.frustum.intersectsSphere(this.ball) || view.sees?.(this.ball.getBoundingBox(this.one))) q.setMatrixAt(q.count++, m);
    }
    if (!same && n) { this.box.min.addScalar(-0.7); this.box.max.addScalar(0.7); this.box.max.y += 1.4; } for (const q of meshes) { q.instanceMatrix.needsUpdate = true; q.geometry.getAttribute('was').needsUpdate = q.geometry.getAttribute('poise').needsUpdate = true; } return this;
  }
  /** How somebody who walks carries his clothes: they stay behind when he sets off, turn after him when he turns; a deep bow comes from the hip, not by getting shorter. */
  private gait(i: number, m: THREE.Matrix4, b: THREE.Vector3, q: THREE.InstancedMesh): Gait {
    const W = (this.o.userData.who as Walks[] | undefined)?.[i], w = W ?? this, e = m.elements, k = Math.hypot(e[0], e[8]), now = performance.now() / 1000; let g = gaits.get(w); if (!g) gaits.set(w, (g = { at: [1e9, 0, 0], v: [0, 0], turn: 0, yaw: 0, t: now, step: 0 })); const dt = Math.min(0.1, now - g.t);
    if (dt > 1e-4) { const c = e[0] / k, s = e[8] / k, dx = b.x - g.at[0], dz = b.z - g.at[2], jump = Math.hypot(dx, dz) > 0.5, ease = 1 - Math.exp(-dt * 5), yaw = W?.yaw ?? 0, vx = jump ? 0 : (c * dx - s * dz) / dt / k, vz = jump ? 0 : (s * dx + c * dz) / dt / k, d = Math.atan2(Math.sin(yaw - g.yaw), Math.cos(yaw - g.yaw)); g.v[0] += (vx - g.v[0]) * ease; g.v[1] += (vz - g.v[1]) * ease; g.turn += ((jump ? 0 : d / dt) - g.turn) * ease; g.yaw = yaw; g.t = now; g.step += ((W && W.speed > 0.2 ? Math.min(1, W.speed) * 0.46 : 0) - g.step) * ease; }
    const lim = (x: number, y: number) => Math.max(-y, Math.min(y, x)), bow = Math.max(0, 1 - e[5] / k) / 0.16; e[5] = k; const ph = W?.phase ?? 0, a = q.geometry.getAttribute('swing') as THREE.BufferAttribute; a.setXYZW(q.count, lim(-g.v[0] * 0.07 + Math.sin(ph) * g.step * 0.05, 0.16), lim(-g.v[1] * 0.07, 0.18), lim(-g.turn * 0.16, 0.6), (q.userData.flex as THREE.Vector4[])[1].x === 2 ? Math.sin(ph) * g.step : bow * 0.72); a.needsUpdate = true; return g;
  }
  dispose() { for (const q of this.meshes) { q.dispose(); q.geometry.dispose(); } }
}
const CROWD_FAR = [2.6, 8]; interface Gait { at: number[]; v: [number, number]; turn: number; yaw: number; t: number; step: number } interface Walks { yaw: number; phase: number; speed: number } const gaits = new WeakMap<object, Gait>();
/** Several garments as one draw. All have been through plain(), so they carry the same attributes. */
function join1(l: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry(), n = l.reduce((a, g) => a + g.attributes.position.count, 0), idx = new Uint32Array(l.reduce((a, g) => a + g.index!.count, 0)); let v = 0, t = 0;
  for (const k of Object.keys(l[0].attributes)) { const s = l[0].attributes[k].itemSize, C = l[0].attributes[k].array.constructor as Float32ArrayConstructor, q = new C(n * s); let at = 0; for (const g of l) { q.set(g.attributes[k].array as Float32Array, at); at += g.attributes[k].count * s; } o.setAttribute(k, new THREE.BufferAttribute(q, s)); }
  for (const g of l) { const x = g.index!; for (let i = 0; i < x.count; i++) idx[t++] = x.getX(i) + v; v += g.attributes.position.count; } o.setIndex(new THREE.BufferAttribute(idx, 1)); return o;
}
/** Plain, unshared numbers: every renderer may then keep them as it likes. */
function plain(g: THREE.BufferGeometry) { for (const [k, x] of Object.entries(g.attributes)) { const t = x as THREE.BufferAttribute, n = new Float32Array(t.count * t.itemSize); if (k === 'skinIndex') { const u = new Uint16Array(t.count * 4); for (let i = 0; i < t.count; i++) for (let c = 0; c < 4; c++) u[i * 4 + c] = t.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(u, 4)); continue; } for (let i = 0; i < t.count; i++) for (let c = 0; c < t.itemSize; c++) n[i * t.itemSize + c] = t.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(n, t.itemSize)); } }

/** What throws a man's shadow holds positions only. With the material of his clothes the lamps' pass took over how that one moves its points, which asks for shape data that is not there. */
const plainShade = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); plainShade.name = 'shade';
/** Men without a hat: which head of sheet `folk` stands for which classic faces, and the colour of his hair over the sheet's grey */
const BARE: [string, number[], number[]][] = [['m0', [0, 4, 8], [0.33, 0.20, 0.11]], ['m1', [1, 3, 7, 9], [0.11, 0.078, 0.061]], ['m2', [2, 6], [1.44, 1.39, 1.33]], ['m5', [5], [0.067, 0.056, 0.056]]];
export class HdPerson {
  solid: THREE.SkinnedMesh[] = []; clear: THREE.SkinnedMesh[] = []; /** what throws his shadow: one draw for each lamp */ shade: THREE.SkinnedMesh[] = []; /** 0 down, 1 up */ visor = 0; /** how bent, 0..1: knee L R, hip L R, then elbow L R. The surface moves its folds by these */ flex = [new THREE.Vector4(), new THREE.Vector4()];
  /** his own clothes: cotton and wool (light, warm), webbing (light, warm) */ readonly tone = new THREE.Vector4();
  private sling: Sling | null; private cloth: Cloth[]; private at = 0; /** metres from the eye */ private far = 0; private seen = true; private turn = 0; private hung = -1; private sk: THREE.Skeleton; private P: THREE.Vector3[]; private O: THREE.Quaternion[]; private rest: THREE.Vector3[]; private lod = -1; private curl = [new Float32Array(15), new Float32Array(15)];
  constructor(private man: CharacterModel, private k: Kit) {
    const bones = k.e.bones.map((x) => { const o = new THREE.Bone(); o.name = x; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; }), s = man.joints.scale; this.sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); this.turn = man.seed % 3; this.sk.update = () => { if (this.seen || ++this.turn % 3 === 0) this.pose(); }; this.P = k.rest.map(V); this.O = k.rest.map(Q); this.rest = k.rest.map((r) => r.clone().multiply(s)); this.sling = k.e.sling && k.w.worn ? new Sling({ ...k.e.sling, worn: k.w.worn, keep: k.w.keep }) : null;
    this.cloth = (k.w.hang ?? []).map((n) => { const d = k.cloth![n]; return new Cloth({ ...d, lap: k.w.lap, top: d.top.map((x, i) => x * s.getComponent(i % 3)) }, this.rest); });
    const stain = new THREE.Vector4(); this.visor = man.seed % 5 === 0 ? 1 : 0; { const r = (n: number) => { const x = Math.sin(man.seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; }; this.tone.set(1 + r(1) * 0.36, r(2) * 0.07, 1 + r(3) * 0.30, r(4) * 0.16); stain.set((man.look.face ?? man.seed % 97) % 4, r(5) + 0.5, 0, 0); }
    for (const [from, to] of [[k.solid, this.solid], [k.clear, this.clear], [[{ geo: k.shade, mat: plainShade }], this.shade]] as const) for (const g of from) { const o = new THREE.SkinnedMesh(g.geo[0], g.mat); o.name = 'hd_' + g.mat.name; o.bindMode = 'detached'; o.bind(this.sk, new THREE.Matrix4()); o.boundingSphere = man.bounds; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.parent = man.group; o.userData.flex = this.flex; o.userData.tone = this.tone; o.userData.stain = stain; to.push(o); }
    this.pick(0); this.pose();
  }
  /** The shapes and the cloth are shared by all who wear them; his bones, and the picture that carries them to the card, are his own. */
  dispose() { this.sk.dispose(); for (const o of [...this.solid, ...this.clear, ...this.shade]) (o as unknown as THREE.EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); /* three.js lets go of what it noted for each */ }
  /** Size by distance, and the place in the world. */
  pick(d: number, /** false: behind a wall, only his shadow may show */ seen = true) { this.far = d; this.seen = seen; const l = d < FAR[0] ? 0 : d < FAR[1] ? 1 : 2; if (l !== this.lod) { this.lod = l; this.solid.forEach((o, i) => { o.geometry = this.k.solid[i].geo[l]; }); this.clear.forEach((o, i) => { o.geometry = this.k.clear[i].geo[l]; }); } for (const o of this.shade) { o.geometry = this.k.shade[l ? 1 : 0]; o.matrixWorld.copy(this.man.group.matrixWorld); } for (const o of this.solid) o.matrixWorld.copy(this.man.group.matrixWorld); for (const o of this.clear) o.matrixWorld.copy(this.man.group.matrixWorld); }
  private marks = MARKS.map(V); private rev = 0; private quiet = 90; private since = 0;
  /** Another word each time some part of him has moved 12 mm, and now and then until his clothes have come to rest: then his shadow is out of date. */
  stirred(): string {
    const P = this.man.joints.P, W = this.man.group.matrixWorld; let far = false; for (let i = 0; i < MARKS.length && !far; i++) far = a.copy(P[MARKS[i]]).applyMatrix4(W).distanceToSquared(this.marks[i]) > 1.44e-4;
    this.since++; if (far) { this.quiet = this.since < 12 ? 0 : 90; /* a breath is not a step */ this.since = 0; this.rev++; MARKS.forEach((j, i) => this.marks[i].copy(P[j]).applyMatrix4(W)); } else if (this.quiet < 90 && ++this.quiet % 6 === 0) this.rev++; return `${this.rev}`;
  }
  private pose() {
    const { P, O, rest, k } = this, j = this.man.joints; for (let i = 0; i < NB; i++) { P[i].copy(j.P[i]); O[i].copy(j.O[i]); }
    for (let s = 0; s < 2; s++) this.hand(s, j);
    if (k.w.wear.civil?.includes('sack')) for (let s = 0; s < 2; s++) this.beside(s, j.scale);
    for (const [h, x, y] of k.half) { P[h].copy(P[y]); O[h].copy(O[x]).slerp(O[y], 0.5); const deep = y === B.shinL || y === B.shinR ? 0.030 : y === B.farmL || y === B.farmR ? 0.016 : 0; if (deep) { // a folded knee is a corner, not a bend: push it out, away from both bones
      const f = 1 - Math.abs(O[x].dot(O[y])); if (f > 0.02) { a.subVectors(P[y], P[x]).normalize(); b.subVectors(P[y], P[y === B.shinL ? B.footL : y === B.shinR ? B.footR : y === B.farmL ? B.handL : B.handR]).normalize(); a.add(b); if (a.lengthSq() > 0.01) P[h].addScaledVector(a.normalize(), deep * Math.min(1, f / 0.35)); } } }
    { const bend = (x: number, y: number) => 2 * Math.acos(Math.min(1, Math.abs(O[x].dot(O[y])))), u = (x: number, lo: number, hi: number) => { const q = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return q * q * (3 - 2 * q); }; this.flex[0].set(u(bend(B.thighL, B.shinL), 0.25, 1.1), u(bend(B.thighR, B.shinR), 0.25, 1.1), u(bend(B.hips, B.thighL), 0.2, 0.7), u(bend(B.hips, B.thighR), 0.2, 0.7)); this.flex[1].set(u(bend(B.uarmL, B.farmL), 0.9, 1.65), u(bend(B.uarmR, B.farmR), 0.9, 1.65), 0, 0); }
    const v = k.e.bones.indexOf('visor'); if (v >= 0) { O[v].copy(O[B.head]).multiply(q.setFromAxisAngle(a.set(1, 0, 0), this.visor * 1.15)); P[v].copy(rest[v]).sub(rest[B.head]).applyQuaternion(O[B.head]).add(P[B.head]); }
    if (v >= 0 && k.w.wear.ball?.includes('watch')) { // a king has no visor: his watch hangs on that bone, in the hand he does not wind it with, else inside his coat
      if (this.man.doing === 'warm_hands') { // at the tips of those fingers, dial to his face, the chain running back to his coat
        const n = k.e.bones.indexOf(j.left ? 'f23R' : 'f23L'); P[v].copy(rest[n]).sub(rest[n - 1]).multiplyScalar(0.9).applyQuaternion(O[n]).add(P[n]); a.set(j.left ? -0.05 : 0.05, 0.10, -0.13).applyQuaternion(O[B.spine]).add(P[B.spine]).sub(P[v]).normalize(); c0.subVectors(P[v], P[B.head]); c0.addScaledVector(a, -c0.dot(a)).normalize(); O[v].setFromRotationMatrix(m.makeBasis(b.crossVectors(a, c0), a, c0)); P[v].addScaledVector(c0, -0.024).addScaledVector(a, -0.016); /* above the fingers, where others see it too */ }
      else { P[v].copy(P[B.chest]); O[v].copy(O[B.chest]); } }
    this.flex[1].w = this.man.dead ? Math.min(1, this.man.deathTime * 1.4) : 0;
    const T = this.man.clock, dt = Math.min(0.05, Math.max(0, T - this.at)); this.at = T; /* far away the cloth is worked out less often; between, it moves with him as it is */ const wait = T - this.hung, every = this.far < 9 ? 0 : this.far < 18 ? 0.03 : 0.06; if (this.hung < 0 || wait < 0 || wait >= every) { this.hung = T; for (const c of this.cloth) c.update(this.man, P, O, every ? Math.min(0.05, wait) : dt, every > 0); }
    if (this.sling) { const gun = j.strap ? j.strap.gun : j.gun, long = !!gun && GUN[gun as GunName].hands === 2; if (long) this.sling.update(this.man, P, O, dt); else /* a pistol has no strap: it stays inside his chest */ for (let i = 0, f = k.e.sling!.first; i < k.e.sling!.n.reduce((x, y) => x + y); i++) P[f + i].copy(P[B.chest]).y -= 0.1; }
    const e = this.sk.boneMatrices as Float32Array, s = j.scale; for (let i = 0; i < rest.length; i++) { m.compose(P[i], O[i], one.set(1, 1, 1)); b.copy(rest[i]).negate().applyQuaternion(O[i]).add(P[i]); m.scale(s).setPosition(b); m.toArray(e, i * 16); }
    if (this.sk.boneTexture) this.sk.boneTexture.needsUpdate = true;
  }
  /** Hands held to his head lie on the sack over it, not in it. */
  private beside(s: number, scale: THREE.Vector3) {
    const { P, O, k } = this, hand = s ? B.handR : B.handL, first = k.e.bones.indexOf('f11' + (s ? 'R' : 'L')); c0.set(0, 0.063, 0.008).multiply(scale).applyQuaternion(O[B.head]).add(P[B.head]); if (P[hand].distanceToSquared(c0) > 0.09) return; let most = 0; b.set(0, 0, 0); q.copy(O[B.head]).invert();
    for (let i = -1; i < 15; i++) { a.copy(P[i < 0 ? hand : first + i]).sub(c0).applyQuaternion(q); const l = Math.hypot(a.x / 0.130, a.y / 0.165, a.z / 0.145), need = l < 1 ? Math.min(0.06, a.length() * (1 / Math.max(l, 0.3) - 1)) : 0; if (need > most) { most = need; b.copy(a).setLength(need); } }
    if (most > 0) { b.applyQuaternion(O[B.head]); P[hand].add(b); for (let i = 0; i < 15; i++) P[first + i].add(b); }
  }
  /** Fingers: from hanging to fist by the classic curl, and closed round the gun by angles measured on that gun. */
  private hand(s: number, j: CharacterModel['joints']) {
    const { P, O, rest, k } = this, L = s ? 'R' : 'L', hand = s ? B.handR : B.handL, g = j.grip[s], t = g > 0.01 && j.gun ? ((grips as unknown as Record<string, Grip>)[j.gun]?.[(s === 1) !== j.left ? 'R' : 'L'] ?? FIST) : FIST, c = Math.min(1, j.curl[s] / 0.85), first = k.e.bones.indexOf('f11' + L), w = this.curl[s];
    for (let i = 0; i < 15; i++) { const f = i / 3 | 0, free = REST[i] + (FIST[i] - REST[i]) * c * c * 0.75 + LOOSE[j.left ? 1 - s : s][i] * (1 - c * c), want = free + (t[i] - free) * g; w[i] = want; const n = first + i, p = i % 3 ? n - 1 : hand; O[n].copy(O[p]); if (i % 3 === 0 && t.length > 15 && g > 0.01) O[n].multiply(q.setFromAxisAngle(k.side[n], t[15 + f] * (j.left ? -g : g))); O[n].multiply(q.setFromAxisAngle(k.axis[n], w[i])); P[n].copy(rest[n]).sub(rest[p]).applyQuaternion(O[p]).add(P[p]); }
  }
}
