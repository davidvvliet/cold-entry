import * as THREE from 'three';
import { LevelBuilder, rad, type DoorDef, type LightDef, type GrateDef, type Vol, type Space } from './builder';
import { buildCollision, layoutSamples, fingerprint, type SampleLayout } from './soup';
import { Physics, dynBox, type DynBox } from './physics';
import { Nav } from './nav';
import { SoundGraph } from './soundgraph';
import { MeshBuilder, matInfo, type Part, type V3 } from '../core/mesh';
import { OuterLight } from './outerlight';
import { materialFromKey, setProbe, G, type Probe, type PsMaterial } from '../core/psmaterial';
import { toDynamic } from '../core/toMesh';
import { url } from '../core/assets';
import { props } from '../props/index';

interface Layer { name: string; max: number; mono: boolean; runs: Uint8Array; data: Uint8Array; count: number; w: number }
export interface SkyDef { top: string; horizon: string; ground?: string; stars?: number; moon?: V3; clouds?: number; glow?: string; glowDir?: V3; /** 0..1: the animated light in the sky comes from glowDir (a fire) and not from everywhere (lightning) */ flashFrom?: number; /** the picture bends far ahead (G.uBend): a train on its line */ curved?: boolean; /** at this x a train can come apart (scene.userData.apart) */ apart?: number }

/** Which built leaf (tools/hd-props/sets/doors.py) the realistic picture shows for a door finish; the classic picture does not use it. */
const LEAF: Record<string, string> = { door_office: 'leaf_office', door_steel: 'leaf_steel', door_steel_b: 'leaf_steel_b', painted_metal_grey: 'leaf_metal', painted_metal_grey_b: 'leaf_metal', painted_door: 'leaf_painted', painted_door_b: 'leaf_painted_b', painted_door_c: 'leaf_painted_c', castle_door: 'leaf_castle' };
/** A portal's ironwork: three bands with a pair of scrolls each and rows of studs. It lies over the straps of the built leaf, so it fits both pictures. */
function ironwork(d: DoorDef, s: 1 | -1): [MeshBuilder, (b: MeshBuilder) => void] {
  const w = d.w, h = d.h, z = s * 0.03, M = 'hull_black';
  const make = (b: MeshBuilder) => {
    const bands = b.fine ? [0.3, h * 0.54, h - 0.3] : [h * 0.158, h * 0.518, h * 0.84]; // the classic leaf has its bands in the picture
    const bar = (x0: number, y0: number, x1: number, y1: number, k: number, t = 0.014) => b.box(M, [Math.hypot(x1 - x0, y1 - y0) + k * 0.4, k, t], [(x0 + x1) / 2, (y0 + y1) / 2, z], { rot: [0, 0, Math.atan2(y1 - y0, x1 - x0)], tess: 9 });
    const stud = (x: number, y: number, r = 0.013) => b.cyl(M, r, r * 0.45, 0.014, [x, y, z + s * 0.009], { rot: [s * Math.PI / 2, 0, 0], seg: 6 });
    for (const y of bands) {
      if (b.fine) bar(0.01, y, w - 0.07, y, 0.07, 0.02); if (b.fine) bar(w - 0.12, y - 0.035, w - 0.045, y, 0.03); if (b.fine) bar(w - 0.12, y + 0.035, w - 0.045, y, 0.03);
      if (b.fine) for (let i = 0; i < 6; i++) stud(0.06 + i * (w - 0.2) / 5, y);
      for (const v of [1, -1]) for (const at of [0.16, 0.52]) { // scroll: leaves the band, runs along it and curls back
        const c: [number, number][] = [[0, 0.03], [0.07, 0.115], [0.16, 0.15], [0.225, 0.115], [0.215, 0.065], [0.165, 0.07]];
        for (let i = 0; i < c.length - 1; i++) bar(w * at + c[i][0], y + v * c[i][1], w * at + c[i + 1][0], y + v * c[i + 1][1], 0.026 - i * 0.002);
      }
    }
    if (!b.fine) return; const n = Math.max(4, Math.round(w / 0.24)); for (const y of [0.09, (bands[0] + bands[1]) / 2, (bands[1] + bands[2]) / 2, h - 0.09]) for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; if (Math.abs(y - 1.03) > 0.14 || x < w - 0.2) stud(x, y, 0.021); }
  }, b = new MeshBuilder(); make(b); return [b, make];
}
export class Door {
  group = new THREE.Group(); box: DynBox; angle = 0; target = 0; speed = 2.6; locked: boolean; leaf: THREE.Group; private pivot = new THREE.Vector3(); private yaw0: number; private closedAt = 0;
  lastProbe = -1; /** something keeps it shut for everybody, the crew too: people wait before it */ held = false; /** which side of it the player looks at, see Level.frame */ seen = 0;
  constructor(public d: DoorDef) {
    this.locked = !!d.locked;
    const w = d.w, make = (b: MeshBuilder) => {
    if (b.fine && d.fineLeaf) return d.fineLeaf(b, w, d.h, d.t);
    b.box({ pz: d.mat, nz: d.mat, all: d.metal ? 'painted_metal_grey' : 'desk_wood' }, [w, d.h, d.t], [w / 2, d.h / 2, 0], { uv: 'fit', tess: 1.2 });
    for (const s of [1, -1]) {
      if (d.metal) { b.box('galvanised#spec0.5', [0.03, 0.34, 0.03], [w - 0.09, 1.05, s * (d.t / 2 + 0.045)], { tess: 9 }); for (const y of [0.9, 1.2]) b.box('galvanised', [0.03, 0.03, 0.05], [w - 0.09, y, s * (d.t / 2 + 0.02)], { tess: 9 }); }
      else { b.box('brass#spec0.6', [0.045, 0.16, 0.008], [w - 0.08, 1.02, s * (d.t / 2 + 0.004)], { tess: 9 }); b.cyl('brass#spec0.6', 0.011, 0.011, 0.05, [w - 0.08, 1.05, s * (d.t / 2 + 0.028)], { rot: [Math.PI / 2, 0, 0], seg: 6 }); b.box('brass#spec0.6', [0.12, 0.02, 0.018], [w - 0.13, 1.05, s * (d.t / 2 + 0.055)], { tess: 9, bevel: 0.004 }); }
    }
    }, b = new MeshBuilder(); make(b);
    this.leaf = toDynamic(b, make); this.group.add(this.leaf); const hd = LEAF[d.mat]; if (hd && !d.fineLeaf) this.leaf.userData.prop = { name: hd, o: { w: +d.w.toFixed(3), h: +d.h.toFixed(3), ...(d.mat === 'painted_metal_grey_b' ? { worn: true } : {}) } };
    const lo = d.hinge === 'lo', half = w / 2;
    // leaf geometry runs from the hinge along local +X
    if (d.axis === 'x') { this.pivot.set(d.pos[0] + (lo ? -half : half), d.pos[1] + 0.008, d.pos[2]); this.yaw0 = lo ? 0 : Math.PI; }
    else { this.pivot.set(d.pos[0], d.pos[1] + 0.008, d.pos[2] + (lo ? -half : half)); this.yaw0 = lo ? -Math.PI / 2 : Math.PI / 2; }
    if (d.iron) this.group.add(toDynamic(...ironwork(d, d.iron * (d.axis === 'x' ? Math.cos(this.yaw0) : Math.sin(this.yaw0)) > 0 ? 1 : -1)));
    this.box = dynBox([w / 2 + 0.018, d.h / 2, d.t / 2 + 0.01] /* a little into the frame: else men see, and bullets pass, through a 1 cm crack each side of a shut door */, d.metal ? 'metal' : 'wood', { tag: this, sight: !d.glass });
    if (d.open) { this.angle = this.target = 1; }
    this.place();
  }
  get isOpen() { return this.angle > 0.35; }
  get center() { return new THREE.Vector3(this.d.pos[0], this.d.pos[1] + 1.05, this.d.pos[2]); }
  place() {
    const y = this.yaw0 + (this.d.slide ? 0 : this.angle * this.d.swing * rad(98));
    this.group.position.copy(this.pivot); if (this.d.slide) this.group.position[this.d.axis] -= (this.d.hinge === 'lo' ? 1 : -1) * this.angle * (this.d.w - 0.06); this.group.rotation.set(0, y, 0); this.group.updateMatrixWorld(true);
    this.box.m.compose(new THREE.Vector3(this.d.w / 2, this.d.h / 2, 0).applyMatrix4(this.group.matrixWorld), this.group.quaternion, new THREE.Vector3(1, 1, 1)); this.box.inv.copy(this.box.m).invert();
  }
  /** How far along his gaze it meets the leaf, anywhere on it; 0 when it passes by. */
  gaze(o: THREE.Vector3, d: THREE.Vector3): number {
    const e = this.group.matrixWorld.elements, x = o.x - e[12], y = o.y - e[13], z = o.z - e[14], T = 0.05, oz = e[8] * x + e[9] * y + e[10] * z, dz = e[8] * d.x + e[9] * d.y + e[10] * d.z; if (Math.abs(dz) < 0.02) return 0;
    const t = (Math.sign(oz) * this.d.t / 2 - oz) / dz; if (t <= 0) return 0; const u = e[0] * x + e[1] * y + e[2] * z + t * (e[0] * d.x + e[1] * d.y + e[2] * d.z), w = y + t * d.y; return u > -T && u < this.d.w + T && w > -T && w < this.d.h + T ? t : 0;
  }
  /** Returns 'opened' | 'closed' on the frame it finishes moving. */
  update(dt: number, blocked: () => boolean): 'opened' | 'closed' | null {
    if (this.angle === this.target) return null;
    const old = this.angle, dir = Math.sign(this.target - this.angle); this.angle = dir > 0 ? Math.min(this.target, this.angle + this.speed * dt * (1.15 - this.angle * 0.5)) : Math.max(this.target, this.angle - this.speed * dt * (0.55 + this.angle * 0.6));
    this.place(); if (!(this.d.slide && dir > 0) /* a sliding leaf goes into its wall: whoever stands close beside it does not stop it */ && blocked()) { this.angle = old; this.place(); return null; }
    void this.closedAt; return this.angle === this.target ? (dir > 0 ? 'opened' : 'closed') : null;
  }
}

export class Grate {
  group: THREE.Group; box: DynBox; open = false; t = 0; /** something keeps it shut: it rattles, and the mission is told ('door') */ held = false;
  constructor(public d: GrateDef) {
    const [w, h] = d.size, m = d.mat ?? 'vent_grate', make = (b: MeshBuilder) => {
    b.box({ pz: m + '#two', nz: m + '#two' }, [d.size[0], d.size[1], 0.012], [0, 0, 0], { uv: 'fit', tess: 9 });
    for (const s of [-1, 1]) { b.box('galvanised', [w + 0.04, 0.045, 0.03], [0, s * h / 2, 0], { tess: 9 }); b.box('galvanised', [0.045, h, 0.03], [s * w / 2, 0, 0], { tess: 9 }); }
    }, b = new MeshBuilder(); make(b);
    this.group = toDynamic(b, make); this.group.position.set(...d.pos); const n = new THREE.Vector3(...d.n); this.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); if (Math.abs(n.y) < 0.5) this.group.rotation.set(0, Math.atan2(n.x, n.z), 0); this.group.updateMatrixWorld(true);
    this.box = dynBox([w / 2, h / 2, 0.03], 'metal', { sight: false, bullet: false, tag: this }); this.box.m.copy(this.group.matrixWorld); this.box.inv.copy(this.box.m).invert();
  }
  /** Slide aside and hang by one corner. */
  setOpen() { this.open = true; this.box.on = false; if (this.d.up) { const h = this.d.size[1] / 2; this.group.position.addScaledVector(tmpD.set(...this.d.n), h).add(tmpD.set(0, h - 0.03, 0)); this.group.rotateX(-Math.PI / 2); this.group.updateMatrixWorld(true); return; } const n = new THREE.Vector3(...this.d.n), side = Math.abs(n.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(n.z, 0, -n.x), s = this.d.flip ? -1 : 1; this.group.position.addScaledVector(side, this.d.size[0] * (this.d.side ?? 0.86) * s).addScaledVector(n, this.d.out ?? 0.03); if (Math.abs(n.y) < 0.5) this.group.rotateZ(0.12 * s); else this.group.rotateZ(0.5 * s); this.group.updateMatrixWorld(true); }
}

export class Lamp {
  on: boolean; broken = false; onObj: THREE.Group | null = null; offObj: THREE.Group | null = null; flickerUntil = 0;
  constructor(public d: LightDef, public index: number) { this.on = d.on !== false; }
}

const tmpD = new THREE.Vector3(), tmp = new THREE.Vector3(), tmpC = new THREE.Color();
const enc = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) enc[i] = Math.min(255, Math.round(Math.pow((i / 4096) * 4, 1 / 2.2) / 2 * 255));
const toByte = (x: number) => enc[Math.max(0, Math.min(4096, Math.round(x * 1024)))];

export class Level {
  scene = new THREE.Scene(); lay: SampleLayout; physics!: Physics; nav!: Nav; sound!: SoundGraph;
  doors: Door[] = []; grates: Grate[] = []; lamps: Lamp[] = []; dyn: Record<string, THREE.Group> = {}; dynBoxes: Record<string, DynBox[]> = {};
  private layers: Layer[] = []; private lin!: Float32Array; private flash!: Float32Array; private bytes!: Uint8Array; private lm!: THREE.DataTexture;
  private vertAttr: { attr: THREE.BufferAttribute; first: number; count: number }[] = []; private sky: THREE.Mesh | null = null;
  baked = false;
  /** `source` is the mission's own build function: the realistic view runs it again with finer geometry. */
  constructor(public name: string, public b: LevelBuilder, public source?: (b: LevelBuilder) => void) { this.lay = layoutSamples(b); this.scene.userData.level = this; }

  async load(progress: (f: number, what: string) => void) {
    const { b } = this; const breath = () => new Promise((r) => setTimeout(r, 0));
    progress(0.1, 'geometry'); await breath();
    this.lin = new Float32Array(this.lay.total * 3); this.flash = new Float32Array(this.lay.total);
    await this.loadBake();
    progress(0.4, 'light'); await breath();
    this.buildMeshes(); progress(0.55, 'collision'); await breath();
    this.physics = new Physics(buildCollision(b)); progress(0.7, 'doors'); await breath();
    for (const d of b.doors) { const o = new Door(d); this.doors.push(o); this.scene.add(o.group); this.physics.boxes.push(o.box); this.lightObj(o.group, o.center); }
    for (const g of b.grates) { const o = new Grate(g); this.grates.push(o); this.scene.add(o.group); this.physics.boxes.push(o.box); this.lightObj(o.group, tmp.set(...g.pos).addScaledVector(new THREE.Vector3(...g.n), 0.4)); }
    b.lights.forEach((l, i) => this.lamps.push(this.makeLamp(l, i)));
    for (const p of b.dyn) this.addDyn(p.id, p.prop, p.pos, p.yaw, p.o, p.collide);
    this.sound = new SoundGraph(b); progress(0.8, 'routes'); await breath();
    this.nav = new Nav(this.physics);
  }
  addDyn(id: string, prop: string, pos: V3, yaw: number, o?: Record<string, unknown>, collide = true) {
    const make = (q: MeshBuilder) => props[prop]?.(q, o ?? {}), mb = new MeshBuilder(); if (!props[prop]) console.warn('no prop', prop); make(mb);
    const g = toDynamic(mb, make); g.userData.prop = { name: prop, o }; g.position.set(...pos); g.rotation.y = rad(yaw); this.scene.add(g); g.updateMatrixWorld(true); this.dyn[id] = g;
    this.lightObj(g, tmp.set(pos[0], pos[1] + 0.5, pos[2]));
    this.dynBoxes[id] = collide ? mb.colliders.map((c) => { const q = dynBox(c.half, c.surface, { sight: c.sight, bullet: c.bullet, move: c.move, tag: id }); q.m.multiplyMatrices(g.matrixWorld, c.m); q.inv.copy(q.m).invert(); this.physics.boxes.push(q); return q; }) : [];
    return g;
  }
  removeDyn(id: string) { const g = this.dyn[id]; if (g) this.scene.remove(g); for (const q of this.dynBoxes[id] ?? []) q.on = false; }

  // ---- light ---------------------------------------------------------------------------------
  private async loadBake() {
    try {
      const r = await fetch(url(`bake/${this.name}.bin`) + `?h=${fingerprint(this.b)}`); if (!r.ok || !(r.headers.get('content-type') ?? '').match(/octet|bin|gzip|^$/)) throw new Error('no bake');
      let raw = new Uint8Array(await r.arrayBuffer());
      if (raw[0] === 0x1f && raw[1] === 0x8b) raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      const dv = new DataView(raw.buffer), hl = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))) as { hash: string; total: number; layers: { name: string; max: number; bytes: number; mono: boolean }[] };
      if (head.total !== this.lay.total) throw new Error(`bake is for ${head.total} samples, level has ${this.lay.total}`);
      if (head.hash !== fingerprint(this.b)) console.warn('bake is stale for', this.name);
      let o = 4 + hl;
      for (const m of head.layers) { const rl = dv.getUint32(o, true), dl = dv.getUint32(o + 4, true); this.layers.push({ name: m.name, max: m.max, mono: m.mono, runs: raw.subarray(o + 8, o + 8 + rl), data: raw.subarray(o + 8 + rl, o + 8 + rl + dl), count: m.mono ? dl : dl / 3, w: 0 }); o += m.bytes; }
      for (const l of this.layers) { const def = this.b.lights.filter((q) => layerName(q) === l.name); this.addLayer(l, l.name === '@ambient' || def.some((q) => q.on !== false) ? 1 : 0); }
      this.baked = true;
    } catch (e) {
      console.warn('No baked light:', String(e)); this.lin.fill(0.35);
    }
  }
  private addLayer(l: Layer, w: number) {
    const dw = w - l.w; l.w = w; if (Math.abs(dw) < 1e-4) return; const { runs, data, count: n } = l, k = l.max * dw / 65025 * this.b.exposure; let r = 0, s = 0, i = 0;
    const vi = () => { let x = 0, sh = 0, c; do { c = runs[r++]; x |= (c & 127) << sh; sh += 7; } while (c & 128); return x; };
    while (r < runs.length) {
      s += vi(); const len = vi();
      if (l.mono) for (let e = 0; e < len; e++, i++, s++) this.flash[s] += data[i] * data[i] * k;
      else for (let e = 0; e < len; e++, i++, s++) { const a = data[i], b = data[i + n], c = data[i + n * 2]; this.lin[s * 3] += a * a * k; this.lin[s * 3 + 1] += b * b * k; this.lin[s * 3 + 2] += c * c * k; }
    }
  }
  /** Rebuild lightmap and vertex colours from the summed layers. About 10-20 ms; call after switching lamps. */
  private compose() {
    const { lin, flash, bytes } = this, W = this.b.atlas.w;
    for (const c of this.b.charts) for (let j = 0; j < c.th; j++) { let s = c.first + j * c.tw, o = ((c.y + j) * W + c.x) * 4; for (let i = 0; i < c.tw; i++, s++, o += 4) { bytes[o] = toByte(lin[s * 3]); bytes[o + 1] = toByte(lin[s * 3 + 1]); bytes[o + 2] = toByte(lin[s * 3 + 2]); bytes[o + 3] = toByte(flash[s]); } }
    this.lm.needsUpdate = true;
    for (const v of this.vertAttr) { const a = v.attr.array as Uint8Array; for (let i = 0, s = v.first; i < v.count; i++, s++) { a[i * 4] = toByte(lin[s * 3]); a[i * 4 + 1] = toByte(lin[s * 3 + 1]); a[i * 4 + 2] = toByte(lin[s * 3 + 2]); a[i * 4 + 3] = toByte(flash[s]); } v.attr.needsUpdate = true; }
    for (const o of this.outerLight) o.fill(lin, flash, toByte);
  }
  private outerLight: OuterLight[] = []; private dirty = false;
  /** Switch a lamp or a whole group. */
  setLight(idOrGroup: string, on: boolean, broken = false) {
    for (const l of this.lamps) {
      if (l.d.id !== idOrGroup && l.d.group !== idOrGroup) continue; if (l.broken || l.on === on) { if (broken) l.broken = true; continue; }
      l.on = on; if (broken) l.broken = true; if (l.onObj) l.onObj.visible = on; if (l.offObj) l.offObj.visible = !on;
    }
    for (const y of this.layers) { const ls = this.lamps.filter((l) => layerName(l.d) === y.name); if (ls.length && !y.mono) { const w = ls.some((l) => l.on) ? 1 : 0; if (w !== y.w) { this.addLayer(y, w); this.dirty = true; } } }
  }
  lampAt(o: THREE.Vector3, d: THREE.Vector3, max: number): { lamp: Lamp; t: number } | null {
    let best: { lamp: Lamp; t: number } | null = null;
    for (const l of this.lamps) { if (!l.d.breakable || l.broken || l.d.type === 'sun') continue; tmp.set(...l.d.pos).sub(o); const t = tmp.dot(d); if (t < 0 || t > max + 0.4) continue; const miss = Math.sqrt(Math.max(0, tmp.lengthSq() - t * t)), r = l.d.type === 'area' ? Math.max(0.2, Math.max(...l.d.size!) * 0.45) : l.d.hitR ?? 0.25; if (miss < r && (!best || t < best.t)) best = { lamp: l, t }; }
    return best;
  }
  private makeLamp(l: LightDef, i: number) {
    const lamp = new Lamp(l, i), f = l.fixture; if (!f || !props[f.prop]) return lamp;
    for (const on of [true, false]) { const make = (q: MeshBuilder) => props[f.prop](q, { ...(f.o ?? {}), on }), mb = new MeshBuilder(); make(mb); const g = toDynamic(mb, make); g.userData.prop = { name: f.prop, o: { ...(f.o ?? {}), on } }; g.position.set(...f.pos); g.rotation.y = rad(f.yaw); g.visible = on === lamp.on; g.updateMatrixWorld(true); this.scene.add(g); this.lightObj(g, tmp.set(...l.pos).add(new THREE.Vector3(0, -0.3, 0))); if (on) lamp.onObj = g; else lamp.offObj = g; }
    return lamp;
  }

  // ---- probes ---------------------------------------------------------------------------------
  private pv = new Map<number, boolean>();
  private probeOk(k: number, x: number, y: number, z: number) { let v = this.pv.get(k); if (v === undefined) { const g = this.lay.probes; v = this.b.isAir([g.min[0] + x * g.step, g.min[1] + y, g.min[2] + z * g.step]); this.pv.set(k, v); } return v; }
  private acc = [0, 0, 0, 0];
  private sampleLin(p: THREE.Vector3) {
    const g = this.lay.probes, a = this.acc; a[0] = a[1] = a[2] = a[3] = 0;
    const fx = (p.x - g.min[0]) / g.step, fy = p.y - g.min[1], fz = (p.z - g.min[2]) / g.step, x0 = Math.floor(fx), y0 = Math.floor(fy), z0 = Math.floor(fz); let W = 0;
    for (let c = 0; c < 8; c++) {
      const x = x0 + (c & 1), y = y0 + ((c >> 1) & 1), z = z0 + (c >> 2); if (x < 0 || y < 0 || z < 0 || x >= g.n[0] || y >= g.n[1] || z >= g.n[2]) continue;
      const w = (c & 1 ? fx - x0 : 1 - fx + x0) * (c & 2 ? fy - y0 : 1 - fy + y0) * (c & 4 ? fz - z0 : 1 - fz + z0) + 1e-4, k = y * g.n[0] * g.n[2] + z * g.n[0] + x; if (!this.probeOk(k, x, y, z)) continue;
      const s = g.first + k; a[0] += this.lin[s * 3] * w; a[1] += this.lin[s * 3 + 1] * w; a[2] += this.lin[s * 3 + 2] * w; a[3] += this.flash[s] * w; W += w;
    }
    if (W > 0) for (let i = 0; i < 4; i++) a[i] /= W; return a;
  }
  /** How lit a point is, 0 black .. about 1 under a lamp. Perceptual scale: matches what the screen shows. */
  brightness(p: THREE.Vector3): number { const a = this.sampleLin(p), f = G.uFlash.value; return Math.pow(a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11, 1 / 2.2) + Math.pow(a[3], 1 / 2.2) * (f.r * 0.3 + f.g * 0.59 + f.b * 0.11); }
  probe(p: THREE.Vector3, out: Probe = { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(), flash: 0 }): Probe {
    const a = this.sampleLin(p), e = (x: number) => Math.pow(x, 1 / 2.2); out.flash = e(a[3]);
    // strongest visible lamp gives the shading direction
    let bs = 0, bl: Lamp | null = null;
    for (const l of this.lamps) { if (!l.on || l.d.flash) continue; let s = 0; if (l.d.type === 'sun') s = l.d.power * 0.6; else { const d2 = (l.d.pos[0] - p.x) ** 2 + (l.d.pos[1] - p.y) ** 2 + (l.d.pos[2] - p.z) ** 2; s = l.d.power / (d2 + 0.2); if (d2 > (l.d.range ?? 40) ** 2) s = 0; } if (s > bs) { tmp.set(...l.d.pos); if (l.d.type === 'sun' || this.physics.clear('sight', p, tmp)) { bs = s; bl = l; } } }
    const tot = a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11, f = bl ? Math.min(0.8, bs * 0.45 / (tot + 1e-3)) : 0.15;
    if (bl) { if (bl.d.type === 'sun') out.dir.set(...bl.d.dir!).negate().normalize(); else out.dir.set(bl.d.pos[0] - p.x, bl.d.pos[1] - p.y, bl.d.pos[2] - p.z).normalize(); } else out.dir.set(0.3, 0.9, 0.2).normalize();
    tmpC.setRGB(e(a[0]), e(a[1]), e(a[2])); out.amb.copy(tmpC).multiplyScalar(1.05 - f * 0.65); out.key.copy(tmpC).multiplyScalar(0.25 + f * 1.25); return out;
  }
  /** The wall or floor of the shell a hit lies on, for `lightOn`; -1 for furniture and doors, -2 for a boundary or a slope nobody sees. */
  shellAt(p: THREE.Vector3, n: THREE.Vector3): number { const h = this.physics.soups.bullet.first(tmp.copy(p).addScaledVector(n, 0.03), tmpD.copy(n).negate(), 0.06), f = h ? h.faceIndex! >> 1 : 1e9, B = this.b; if (f < B.faces.length) return B.faces[f].mat.startsWith('sky') ? -2 : B.faces[f].chart; const m = B.faces.length * 2 + (this.meshTris ??= B.meshColliders.reduce((a, q) => a + q.tris.length / 9, 0)), k = h ? h.faceIndex! : 0; return k >= m && k < m + B.clips.filter((c) => c.bullet).length * 12 ? -2 : -1; }
  private meshTris: number | undefined;
  /** The baked light on that wall at a point, exactly as drawn in the classic picture: as a `light` attribute wants it. */
  lightOn(chart: number, p: THREE.Vector3, out: THREE.Vector4): THREE.Vector4 {
    const c = this.b.charts[chart], x = p.x - c.o[0], y = p.y - c.o[1], z = p.z - c.o[2], a = Math.min(0.9999, Math.max(0, (x * c.u[0] + y * c.u[1] + z * c.u[2]) / (c.w * c.w))) * (c.tw - 1), b = Math.min(0.9999, Math.max(0, (x * c.v[0] + y * c.v[1] + z * c.v[2]) / (c.h * c.h))) * (c.th - 1), i = Math.floor(a), j = Math.floor(b), W = this.b.atlas.w, B = this.bytes, o = ((c.y + j) * W + c.x + i) * 4, q = o + W * 4, f = a - i, g = b - j, at = (k: number) => ((B[o + k] * (1 - f) + B[o + 4 + k] * f) * (1 - g) + (B[q + k] * (1 - f) + B[q + 4 + k] * f) * g) / 255; return out.set(at(0), at(1), at(2), at(3));
  }
  private lit: { g: THREE.Group; p: THREE.Vector3 }[] = [];
  /** Light a static-ish object from the probes now and whenever lamps change. */
  lightObj(g: THREE.Group, p: THREE.Vector3) { this.lit = this.lit.filter((q) => q.g !== g); this.lit.push({ g, p: p.clone() }); if (this.physics) setProbe(matsOf(g), this.probe(p)); }
  relight() { for (const l of this.lit) setProbe(matsOf(l.g), this.probe(l.p)); }

  // ---- meshes ---------------------------------------------------------------------------------
  private buildMeshes() {
    const { b } = this, W = b.atlas.w, H = b.atlas.h;
    this.bytes = new Uint8Array(W * H * 4); this.lm = new THREE.DataTexture(this.bytes, W, H, THREE.RGBAFormat); this.lm.magFilter = this.lm.minFilter = THREE.LinearFilter; this.lm.colorSpace = THREE.NoColorSpace; this.lm.generateMipmaps = false;
    const cell = 14, bucket = new Map<string, { mat: string; f: number[] }>();
    const twice = b.doubled(); const shell = b.faces.flatMap((f, i) => (f.mat.startsWith('sky') || twice.has(i) ? [] : b.skinned(f))); shell.forEach((f, i) => { const k = `${f.mat}|${Math.floor(f.a[0] / cell)}|${Math.floor(f.a[2] / cell)}`; let q = bucket.get(k); if (!q) bucket.set(k, (q = { mat: f.mat, f: [] })); q.f.push(i); });
    const mats = new Map<string, PsMaterial>(), mat = (k: string, l: 'lightmap' | 'vertex') => { const id = l + k; let m = mats.get(id); if (!m) mats.set(id, (m = materialFromKey(k, l, this.lm))); return m; };
    for (const { mat: mk, f } of bucket.values()) {
      const n = f.length * 4, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), lu = new Float32Array(n * 2), idx: number[] = []; let v = 0;
      for (const i of f) {
        const q = shell[i], c = b.charts[q.chart];
        [q.a, q.b, q.c, q.d].forEach((p, k) => { pos.set(p, v * 3); nor.set(q.n, v * 3); uv.set(q.uv[k], v * 2); lu[v * 2] = (c.x + 0.5 + q.l[k][0] * (c.tw - 1)) / W; lu[v * 2 + 1] = (c.y + 0.5 + q.l[k][1] * (c.th - 1)) / H; v++; });
        idx.push(v - 4, v - 3, v - 2, v - 4, v - 2, v - 1);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('lmuv', new THREE.BufferAttribute(lu, 2)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat(mk, 'lightmap')); m.matrixAutoUpdate = false; m.userData.classicOnly = true; this.scene.add(m);
    }
    const parts = [...b.detail.parts.entries(), ...b.noshadow.parts.entries()], own = b.detail.parts.size, out = [...b.outer.parts].map((q) => [...q, false] as const).concat([...b.outerFlat.parts].map((q) => [...q, true] as const) as never);
    const put = (mk: string, p: Part, idx0: number[], light: THREE.BufferAttribute) => {
      const pos = new THREE.BufferAttribute(new Float32Array(p.pos), 3), nor = new THREE.BufferAttribute(new Float32Array(p.nor), 3), uv = new THREE.BufferAttribute(new Float32Array(p.uv), 2), tint = new THREE.BufferAttribute(new Float32Array(p.tint), 1);
      const cells = new Map<string, number[]>(); for (let i = 0; i < idx0.length; i += 3) { const a = idx0[i] * 3, key = `${Math.floor(p.pos[a] / cell)}|${Math.floor(p.pos[a + 2] / cell)}`; let c = cells.get(key); if (!c) cells.set(key, (c = [])); c.push(idx0[i], idx0[i + 1], idx0[i + 2]); }
      for (const idx of cells.values()) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('uv', uv); g.setAttribute('tint', tint); g.setAttribute('light', light); g.setIndex(idx);
        const bb = new THREE.Box3(); for (const i of idx) bb.expandByPoint(tmp.set(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2])); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
        const m = new THREE.Mesh(g, mat(mk, 'vertex')); m.matrixAutoUpdate = false; m.userData.classicOnly = true; if (mk.includes('#blend') || mk.includes('#add')) m.renderOrder = 2; this.scene.add(m);
      }
    };
    parts.forEach(([mk, p], k) => { const lay = this.lay.verts[k], idx = b.seen(k >= own, mk, p.idx); if (!idx.length) return; const light = new THREE.BufferAttribute(new Uint8Array(lay.count * 4), 4, true); this.vertAttr.push({ attr: light, first: lay.first, count: lay.count }); put(mk, p, idx, light); });
    for (const [mk, p, flat] of out) if (p.idx.length) { const o = new OuterLight(b, this.lay, p, b.outerOn.filter((q) => q.flat === flat && q.mat === mk)); this.outerLight.push(o); put(mk, p, p.idx, o.attr); }
    this.compose();
  }

  skyDef: SkyDef | null = null;
  setSky(s: SkyDef) {
    this.skyDef = s;
    const c = (h?: string) => new THREE.Color(h ?? '#000'); const g = new THREE.SphereGeometry(1, 24, 14);
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { top: { value: c(s.top) }, hor: { value: c(s.horizon) }, gnd: { value: c(s.ground ?? s.horizon) }, stars: { value: s.stars ?? 0 }, moon: { value: new THREE.Vector3(...(s.moon ?? [0, -1, 0])).normalize() }, clouds: { value: s.clouds ?? 0 }, glow: { value: c(s.glow) }, gd: { value: new THREE.Vector3(...(s.glowDir ?? [0, 0, -1])).normalize() }, uTime: G.uTime, uFlash: G.uFlash, from: { value: s.flashFrom ?? 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,hor,gnd,moon,glow,gd,uFlash; uniform float stars,clouds,uTime,from;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1))) * 43758.5); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec3 v = normalize(d); float y = v.y; vec3 c = mix(hor, top, smoothstep(0., .55, y)); c = mix(c, gnd, smoothstep(0., -.08, y));
          c += glow * pow(max(dot(normalize(v * vec3(1.,.6,1.)), gd), 0.), 6.);
          vec2 q = v.xz / (abs(y) + .22); float cl = n(q * 1.6 + uTime * .012) * .55 + n(q * 3.7 - uTime * .02) * .3 + n(q * 8.) * .15; cl = smoothstep(.42, .8, cl) * clouds * smoothstep(-.02, .12, y);
          vec2 g = floor(vec2(atan(v.z, v.x) * 120., y * 150.)); float st = step(.9965, h(g)) * h(g + 7.) * smoothstep(.04, .3, y); c += st * stars * (1. - cl);
          float m = dot(v, moon); c += vec3(.85,.88,.95) * smoothstep(.9994, .9997, m) * (1. - cl * .8) + vec3(.2,.23,.3) * pow(max(m, 0.), 220.) * step(0., moon.y);
          c = mix(c, hor * 1.25 + .012, cl); c += uFlash * mix(1., .05 + 1.5 * pow(max(dot(normalize(v * vec3(1.,.6,1.)), gd), 0.), 5.), from) * (.25 + cl * .7) * smoothstep(-.1, .2, y);
          gl_FragColor = vec4(c, 1.); }` });
    if (this.sky) this.scene.remove(this.sky); this.sky = new THREE.Mesh(g, m); this.sky.name = 'sky'; this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
  }

  /** Call once a frame. `eye`: a sliding leaf stands between a lit corridor and a dark room, and one looks at it from one side at a time: it gets the light of that side (a hinged one stands in the light of its middle). */
  frame(eye?: THREE.Vector3) {
    if (this.dirty) { this.dirty = false; this.compose(); this.relight(); } if (!eye) return;
    for (const o of this.doors) { if (!o.d.slide) continue; const k = o.d.axis === 'x' ? 2 : 0, s = eye.getComponent(k) > o.d.pos[k] ? 1 : -1; if (o.seen === s) continue; o.seen = s; const p = o.center; p.setComponent(k, p.getComponent(k) + s * 0.3); this.lightObj(o.group, p); }
  }
  space(p: THREE.Vector3): Space { const v = this.volAt(p); return v?.o.space ?? 'smallroom'; }
  volAt(p: THREE.Vector3): Vol | null { return this.b.volAt([p.x, p.y, p.z]); }
  surfaceOf(mat: string) { return matInfo(mat).surface; }
  dispose() { this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mt = m.material as THREE.Material | undefined; mt?.dispose?.(); }); this.lm.dispose(); }
}
function matsOf(g: THREE.Object3D): PsMaterial[] { if (!g.userData.mats) { const m: PsMaterial[] = []; g.traverse((o) => { const x = (o as THREE.Mesh).material as PsMaterial | undefined; if (x?.uniforms?.uAmb) m.push(x); }); g.userData.mats = m; } return g.userData.mats as PsMaterial[]; }
const layerName = (l: LightDef) => (l.flash ? '!' : '') + (l.group && !l.breakable ? l.group : l.id);
