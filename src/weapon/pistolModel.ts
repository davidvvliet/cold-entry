import * as THREE from 'three';
import { materialFromKey, type PsMaterial } from '../core/psmaterial';
import { DIM, PART_NAMES, REST_POSE, type PartName } from './pistolDim';
import baked from './pistol.baked.json';

/** Which sheen each painted surface gets. Everything shares the one painted atlas (see bake.ts). */
const FLAG: Record<string, string> = { panel: '#spec0.3', supp: '#spec0.3', knurl: '#spec0.35', dark: '', lume: '#glow0.4', brass: '#spec0.9', primer: '#spec0.7', copper: '#spec0.8', sight: '#spec0.15', chequer: '#spec0.5', grooved: '#spec0.5', steelin: '#spec0.2', frame: '#spec0.5', magbase: '#spec0.4', barrel: '#spec0.8' };
export const ATLAS = '../models/pistol';
const mats = new Map<string, PsMaterial>();
export function gunMaterial(kind: string): PsMaterial {
  const k = ATLAS + (FLAG[kind] ?? '#spec0.62'); let m = mats.get(k);
  if (!m) { m = materialFromKey(k, 'dynamic'); mats.set(k, m); }
  return m;
}
export const gunMaterials = () => mats.values();

const data = baked as Record<string, Record<string, string>>;
export function unpacked(b64: string): THREE.BufferGeometry {
  const raw = atob(b64), d = new DataView(new ArrayBuffer(raw.length)); for (let i = 0; i < raw.length; i++) d.setUint8(i, raw.charCodeAt(i));
  const n = raw.length / 13, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0, o = 0; i < n; i++) { for (let k = 0; k < 3; k++, o += 2) pos[i * 3 + k] = d.getInt16(o, true) / 4e4; for (let k = 0; k < 3; k++) nor[i * 3 + k] = d.getInt8(o++) / 127; for (let k = 0; k < 2; k++, o += 2) uv[i * 2 + k] = d.getUint16(o, true) / 65535; }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  q.setIndex([...Array(n).keys()]); return q;
}
const cache = new Map<string, THREE.BufferGeometry>();
export function partMesh(name: PartName): THREE.Group {
  const g = new THREE.Group();
  for (const [kind, b] of Object.entries(data[name])) { const k = name + kind; let q = cache.get(k); if (!q) cache.set(k, (q = unpacked(b))); const m = new THREE.Mesh(q, gunMaterial(kind)); m.frustumCulled = false; g.add(m); }
  g.userData.part = name; return g;
}

/** The assembled gun. Every moving part is its own group; drive them with the setters. */
export class PistolModel {
  root = new THREE.Group();
  parts = {} as Record<PartName, THREE.Group>;
  private magHoles: THREE.Object3D[] = [];
  constructor() {
    for (const n of PART_NAMES) { const g = partMesh(n); this.parts[n] = g; g.name = n; }
    const p = this.parts;
    // hinges: children are shifted so the group turns about its pin
    for (const [n, v] of [['hammer', DIM.hammerPivot], ['trigger', DIM.triggerPivot], ['slidestop', DIM.slidestopPivot], ['safety', DIM.safetyPivot], ['lock', DIM.lockPivot]] as const) { for (const c of p[n].children) c.position.set(-v[0], -v[1], -v[2]); p[n].position.set(...v); }
    p.barrel.add(p.can); for (const c of p.barrel.children) c.position.set(0, 0, 0.19); p.barrel.position.z = -0.19; // tilts about the muzzle end
    for (const n of ['mag', 'round', 'nextRound', 'case'] as const) { const r = REST_POSE[n]!; p[n].position.set(...r.pos); p[n].rotation.x = r.rx; }
    this.root.add(p.slide, p.barrel, p.frame, p.trigger, p.hammer, p.slidestop, p.safety, p.lock, p.mag, p.round, p.case);
    p.mag.add(p.nextRound); p.nextRound.position.set(0, -0.004, 0.0145);
    // witness holes in the back of the magazine: brass shows where there is a round
    for (let k = 0; k < 13; k++) {
      const h = new THREE.Group(), x = (k % 2 ? 1 : -1) * 0.0045, y = -0.094 + k * 0.0064;
      const ring = (r: number, z: number, kind: string) => { const g = new THREE.CircleGeometry(r, 8); const uv = g.getAttribute('uv') as THREE.BufferAttribute, src = unpacked(data.round[kind]).getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, src.getX(0), src.getY(0)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(uv.count).fill(kind === 'brass' ? 1.5 : 1), 1)); const m = new THREE.Mesh(g, gunMaterial(kind)); m.position.z = z; return m; };
      const dark = new THREE.Mesh(ring(0.0029, 0, 'brass').geometry, gunMaterial('dark')); (dark.geometry.getAttribute('tint') as THREE.BufferAttribute).array.fill(0.07); dark.position.z = 0.01668;
      const br = ring(0.0022, 0.01674, 'brass'); h.add(dark, br); dark.userData.classicOnly = br.userData.classicOnly = h.userData.holes = true; h.position.set(x, y, 0); p.mag.add(h); this.magHoles.push(br);
    }
    this.setSlide(0); this.setHammer(1); this.setLock(0); this.setMag(13); this.setChamber(null);
  }
  /** The parts are shared by every pistol; the rings behind the witness holes are not. */
  dispose() { for (const o of this.parts.mag.children) if (o.userData.holes) for (const m of o.children) (m as THREE.Mesh).geometry.dispose(); }
  /** 0 closed .. 1 fully back; the barrel drops as it unlocks. */
  setSlide(s: number) {
    this.parts.slide.position.z = s * DIM.slideTravel;
    const u = Math.min(1, s / 0.16), k = u * u * (3 - 2 * u); this.parts.barrel.rotation.x = -k * 0.021; this.parts.barrel.position.y = -k * 0.0003;
  }
  setHammer(c: number) { this.parts.hammer.rotation.x = c * 1.05; }
  setTrigger(t: number) { this.parts.trigger.rotation.x = -t * 0.17; }
  setSlideStop(up: number) { this.parts.slidestop.rotation.x = -up * 0.14; }
  /** 1: nose of the lock up in the slide. */
  setLock(on: number) { this.parts.lock.rotation.x = 0.34 * (1 - on); }
  /** 1: turned up, on */
  setSafety(on: number) { this.parts.safety.rotation.x = on * 0.3; }
  /** null: no magazine shown. */
  setMag(n: number | null) { this.parts.mag.visible = n !== null; this.parts.nextRound.visible = !!n; this.magHoles.forEach((h, k) => { h.visible = (n ?? 0) > 12 - k; }); }
  setChamber(c: 'live' | 'case' | null) { this.parts.round.visible = c === 'live'; this.parts.case.visible = c === 'case'; }
}
/** For view.html */
export function assembled(b: unknown, opts: { slide?: number; hammer?: number; open?: boolean } = {}) { void b; const m = new PistolModel(); m.setSlide(opts.slide ?? 0); m.setHammer(opts.hammer ?? 1); m.setChamber(opts.slide ? null : 'live'); return m.root; }
export { DIM };
/** The gun at rest on its left side, muzzle to -z, touching y = 0. For a menu backdrop. */
export function displayPistol(b?: unknown): THREE.Object3D {
  void b; const m = new PistolModel(), g = new THREE.Group(); m.setHammer(0); m.root.rotation.z = Math.PI / 2; m.root.position.set(0.055, 0.0175, 0.18); g.add(m.root); g.userData.mats = [...gunMaterials()]; return g;
}
