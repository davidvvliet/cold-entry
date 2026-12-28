/** Which lamps are drawn in real time, and their shadow maps. */
import { parted } from './bend';
import { layerOf } from './layout';
import * as THREE from 'three/webgpu';
import type { Lamp, Level } from '../../world/level';
import { G } from '../psmaterial';
import type { HdLevel } from './hdlevel';
import { flashPow, strikes } from './light';
import { GLARE, WIDTH } from './power';
import { FR, MAX_LAMPS } from './wgsl';
import { depthTarget, T } from './gpu';
import type { Reach } from './reach';

export const AXES: [THREE.Vector3, THREE.Vector3][] = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, -1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]].map((q) => q.map((v) => new THREE.Vector3(...v as [number, number, number])) as [THREE.Vector3, THREE.Vector3]);
const side = AXES.map(([d, u]) => new THREE.Vector3().crossVectors(d, u));
const PARTS = [0, 2, 5, 12, 13, 14]; // of a matrix: enough to see that something turned, tipped or went
const TAN = 1 / 0.9004, DYN = 64, SLOTS = 14;
export interface Mover { mesh: THREE.Mesh; c: THREE.Vector3; r: number; /** the person it is or hangs on */ man?: THREE.Object3D; /** the thing it is a part of */ o?: THREE.Object3D; /** another number after every move */ sig?: number; /** a person: another number as soon as he has moved enough for his shadow to be drawn again; without it he is drawn all the time */ rev?: number; /** never part of the still picture, however long he stands: his own shadow, which he must not wear in the looking-glass */ live?: boolean }
/** What can move and is not a person. It is kept from frame to frame, since all this is asked in every frame and must not leave garbage; `tick` tells whether it is there now. */
interface Thing { o: THREE.Object3D; ms: Mover[]; sig: number; c: THREE.Vector3; r: number; rest: boolean; tick: number; since: number; /** began to move */ from: number; /** how often it has begun to stir or has come back out of nothing */ n: number; /** so small, or so restless for its size, that nobody misses its shadow */ mute: boolean; e: Float64Array }
interface Slot { lamp: Lamp | null; drawn: boolean; /** views of its still picture that are to be drawn again, one bit each */ todo: number; mask: number; w: number; used: number; /** things at rest that are part of its still picture */ rest: Map<THREE.Object3D, { o: THREE.Object3D; sig: number; c: THREE.Vector3; r: number }> }
/** One view of a lamp in the live picture. `sig`: what is drawn there and how it stood, as pairs of numbers. */
interface View { key: number; layer: number; sig: number[]; used: number; /** who threw a shadow here: in which turn he was last asked, and how he stood */ men: Map<number, [number, number]> }
/** Emptying an array gives its memory away, so the lists that are written anew all the time keep their length and are counted. */
let nows = 0; const now: number[] = [], note = (a: number, b: number) => { now[nows++] = a; now[nows++] = b; }, a_ = new THREE.Vector3(), b_ = new THREE.Vector3(), x_ = new THREE.Vector3(), t_ = new THREE.Vector3(), d_ = new THREE.Vector3(), g_ = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0), M = new THREE.Matrix4();
/** Is the list the one of last time? If not it is taken over. */
const same = (was: number[]) => { let ok = was.length === nows; for (let i = 0; ok && i < nows; i++) ok = was[i] === now[i]; if (!ok) { if (was.length > nows) was.length = nows; for (let i = 0; i < nows; i++) was[i] = now[i]; } return ok; };
const four = (d: Float32Array, o: number, a: number, b: number, c: number, e: number) => { d[o] = a; d[o + 1] = b; d[o + 2] = c; d[o + 3] = e; };
/** A little in front of the lamp, from where it is asked what it sees. */
const before = (l: Lamp, out: THREE.Vector3) => { const d = l.d; if (d.dir && d.type !== 'point') out.set(d.dir[0], d.dir[1], d.dir[2]).normalize().multiplyScalar(0.25); else out.set(0, -0.2, 0); out.x += d.pos[0]; out.y += d.pos[1]; out.z += d.pos[2]; return out; };
const facing = (l: Lamp, out: THREE.Vector3) => { const d = l.d.dir; return (d ? out.set(d[0], d[1], d[2]) : out.set(0, -1, 0)).normalize(); };
/** Points on a man that are asked for: sideways and up from his middle. */
const SPOTS_ = [[0, 0], [0, 0.75], [0, -0.7], [0.5, 0.2], [-0.5, 0.2]];
const col = new THREE.Color(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), quat = new THREE.Quaternion();
export const depthMat = (() => { const m = new THREE.NodeMaterial(); m.name = 'shadow'; m.side = THREE.DoubleSide; m.fragmentNode = T.vec4(0); m.lights = false; m.fog = false; return m; })();

/** The still picture of the moon or of a flash of lightning: where it was taken, and what lay still in it. */
interface Moon { id: string; layer: number; at: THREE.Vector3; m: THREE.Matrix4; rest: Map<THREE.Object3D, number>; list: THREE.Object3D[]; /** taken with the coaches gone (bend.ts) */ gone: boolean }
const weight = (o: THREE.Object3D) => { const g = (o as THREE.Mesh).geometry; return 3000 + (g.index?.count ?? g.attributes.position.count) * ((o as THREE.InstancedMesh).count ?? 1); };
/**
 * A narrow spot far away (a floodlight, a searchlight) uses only a corner of the six views, and there a square of the picture is a hand wide: the edge of a sill comes out as torn patches. It gets a view along its own axis, no wider than its cone, in four pieces of the size of one of the six (0 1 above, 2 3 below).
 * t: half the width of that view one metre ahead. null: the lamp is too wide to gain by it.
 */
interface Own { d: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; t: number }
const owns = new WeakMap<Lamp, Own | null>(), own = (l: Lamp): Own | null => {
  let q = owns.get(l); if (q !== undefined) return q; const a = l.d.realAngle ?? l.d.angle ?? 45; if (l.d.type !== 'spot' || a > 50) q = null;
  else { const d = facing(l, new THREE.Vector3()), x = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? RIGHT : UP).normalize(); q = { d, x, y: new THREE.Vector3().crossVectors(x, d), t: Math.tan((a + 1) * Math.PI / 180) }; } owns.set(l, q); return q;
};
/** How far a lamp's shadow pictures go. Whoever draws them and whoever writes it down for the shader must ask here. */
const reach = (d: Lamp['d']) => Math.min(d.range ?? 40, 120);
interface Rank { l: Lamp; s: number }
const BEST = (a: Rank, b: Rank) => b.s - a.s;
/** A wide lamp behind a wall that its shadow picture does not know, because something nearer to the lamp hides it (a map keeps only the first thing): beyond z nothing gets its light above y, nor more than 2.5 m to the side of it (below, in the middle, is the way in). Venice: the great chandelier shone through the back of the house onto the salon's floor. */
const STOP: Record<string, Record<string, [number, number]>> = { m10_thirdact: { chand: [19.1, 2.45], chand2: [19.1, 2.45], chand3: [19.1, 2.45] } };
/** The train again: a shelf before a partition hides it from the lamp's picture, and light came into the next room as bright stripes on the wall. Every partition stands straight across the coach, so a lamp in a room beside the corridor lights nothing beyond its two ends: -1000 - west end, east end; lampShadow() knows the rest. */
const ENDS = new WeakMap<Lamp, [number, number] | null>(), ends = (lv: Level, l: Lamp) => { if (lv.name !== 'm6_express') return null; let q = ENDS.get(l); if (q === undefined) { const v = l.d.type === 'sun' ? null : lv.b.volAt(l.d.pos); q = v && /^[0-6](wc|[a-e]|office|crew|galley|cold)$/ /* coach 7 may roll away */.test(v.o.name ?? '') ? [-1000 - v.min[0] + 0.03, v.max[0] + 0.03] : null; ENDS.set(l, q); } return q; };
export class Lamps {
  still = depthTarget(512, 512, SLOTS * 6); live = depthTarget(512, 512, DYN); torch = depthTarget(1024, 1024, 4); /** 0 what moves; 1 to 3 what stands still, for the moon, for lightning, and one that is being drawn */ sun = depthTarget(2048, 2048, 4);
  private slots: Slot[] = Array.from({ length: SLOTS }, () => ({ lamp: null, drawn: false, todo: 0, mask: 63, w: 0, used: 0, rest: new Map() })); private cam = new THREE.PerspectiveCamera(); private ortho = new THREE.OrthographicCamera(-32, 32, 32, -32, 0.1, 160); private scene = new THREE.Scene(); private solo = new THREE.Scene(); max = 10; shadowDraws = 0; /** still pictures drawn in one frame, over all lamps; the rest wait their turn */ share = 2; private left = 0; private first = 0;
  /** which rooms each lamp gets into (reach.ts), and whether that is made use of */ reach: Reach | null = null; lists = true; private here_: (Lamp | null)[] = []; private level: HdLevel | null = null; private clear = new Map<Lamp, number>(); private tick = 0; live_ = new Map<string, number>(); 
  constructor() { this.cam.coordinateSystem = this.ortho.coordinateSystem = THREE.WebGPUCoordinateSystem; this.cam.matrixAutoUpdate = this.ortho.matrixAutoUpdate = false; for (const s of [this.scene, this.solo]) { s.matrixWorldAutoUpdate = false; s.overrideMaterial = depthMat; } }
  setLevel(l: HdLevel) { this.level = l; for (const s of this.slots) { s.lamp = null; s.drawn = false; s.todo = 0; s.w = 0; s.rest.clear(); } this.seen.clear(); this.clear.clear(); this.lit.clear(); this.live_.clear(); this.rank.length = this.ranks.length = this.act.length = this.near.length = this.hands.length = this.calm.length = 0; for (const f of this.faces) f.length = 0; this.moons.clear(); this.job = this.shown = null; this.sunMen.clear(); this.views.clear(); this.things.clear(); this.scene.children = l.casters; }

  private face(p: THREE.Vector3, f: number, far: number, o: Own | null) { const c = this.cam, [d, u] = o ? [o.d, o.y] : AXES[f]; c.near = 0.04; c.far = far; const t = (o ? o.t : TAN) * c.near, i = f & 1, j = f >> 1; if (o) c.projectionMatrix.makePerspective((i - 1) * t, i * t, (1 - j) * t, -j * t, c.near, far, THREE.WebGPUCoordinateSystem); else c.projectionMatrix.makePerspective(-t, t, t, -t, c.near, far, THREE.WebGPUCoordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.position.copy(p); const x = v.crossVectors(d, u).normalize(), y = v2.crossVectors(x, d); c.matrixWorld.makeBasis(x, y, d_.copy(d).negate()).setPosition(p); c.matrixWorldInverse.copy(c.matrixWorld).invert(); return c; }
  private draw(r: THREE.WebGPURenderer, rt: THREE.RenderTarget, layer: number, scene: THREE.Scene, cam: THREE.Camera) { r.setRenderTarget(rt, layer); r.render(scene, cam); this.shadowDraws++; }

  /** Choose lamps for this frame, draw what shadows need drawing, and write the frame data. */
  update(r: THREE.WebGPURenderer, data: Float32Array, cam: THREE.PerspectiveCamera, movers: Mover[], dt: number, cut: boolean) {
    const L = this.level!, lv: Level = L.level, eye = cam.matrixWorld, ex = L.b.exposure, E = this.at.setFromMatrixPosition(eye); this.tick++; this.shadowDraws = 0; const fl = G.uFlash.value, flash = fl.r + fl.g + fl.b > 0.02;
    // the lamps that matter most from here: bright, near, and with a clear line to the eye or nearly so
    const fwd = this.fwd.set(0, 0, -1).transformDirection(eye), rank = this.rank, want = this.want; rank.length = 0; want.clear();
    for (const l of lv.lamps) {
      if (parted.gone > 0 && l.d.type !== 'sun' && l.d.pos[0] < parted.x) continue; /* gone with its coach, which then keeps the light it was baked with */ if (l.d.type === 'sun' || (l.d.flash ? !flash || !strikes(lv, layerOf(l.d)) : !l.on)) continue; const d = v.set(l.d.pos[0], l.d.pos[1], l.d.pos[2]).distanceTo(E); if (d > 45) continue; let c = this.clear.get(l); if (c === undefined || (this.tick + l.index * 7) % 20 === 0 || cut) { c = lv.physics.clear('sight', E, before(l, a_), ONEWAY) ? 1 : 0; this.clear.set(l, c); }
      const ahead = v.sub(E).dot(fwd) > -2 ? 1 : 0.45, C = l.d.color; let q = l.d.power * (0.35 + Math.max(C[0], C[1], C[2]) * 0.65) / (d * d + 6) * (c ? 4 : this.shines(lv, l, E, cut) ? 1 : 0.06) * ahead; for (const s of this.slots) if (s.lamp === l && s.w > 0) { q *= 1.35; break; } if (q <= 0.0008) continue;
      let k = this.ranks[rank.length]; if (!k) this.ranks.push((k = { l, s: 0 })); k.l = l; k.s = q; rank.push(k);
    }
    rank.sort(BEST); rank.length = Math.min(rank.length, this.max, MAX_LAMPS); for (const q of rank) want.add(q.l);
    let fresh = 0; for (const { l } of rank) { let free: Slot | null = null, has = false; for (const q of this.slots) { if (q.lamp === l) has = true; else if (q.w <= 0 && !(q.lamp && want.has(q.lamp)) && (!free || q.used < free.used)) free = q; } if (has || !free || (fresh >= 1 && !cut)) continue; fresh++; free.lamp = l; free.drawn = false; free.todo = 63; free.rest.clear(); }
    this.live_.clear(); const act = this.act; act.length = 0; this.look(movers); let spare = true;
    this.left = cut ? 1e9 : this.share; this.first = (this.first + 1) % SLOTS; for (let k = 0; k < SLOTS; k++) {
      const i = (this.first + k) % SLOTS, s = this.slots[i], l = s.lamp; if (!l) continue; const on = want.has(l), off = l.d.flash ? !flash : !l.on; if (!s.drawn && on) { this.rested(r, s, i, true, true); s.drawn = !s.todo; } else if (s.drawn && s.w > 0 && this.rested(r, s, i, false, spare)) spare = false; s.w = off ? 0 : cut ? (on ? 1 : 0) : Math.max(0, Math.min(1, s.w + (on && s.drawn ? dt : -dt) * 3)); if (s.w > 0) { s.used = this.tick; this.live_.set(l.d.id, s.w); act.push(this.numbers[i]); }
    }
    act.sort(this.brighter); if (act.length > MAX_LAMPS) act.length = MAX_LAMPS; this.dropped = 0;
    this.best.clear(); for (const m of movers) if (m.man && !this.best.has(m.man)) { let k = 0; for (const i of act) { const s = this.slots[i]; if (this.meets(s.lamp!, m.man, m.c)) k = Math.max(k, this.onto(s.lamp!, m.c) * s.w); } this.best.set(m.man, k); }
    for (let n = 0; n < act.length; n++) {
      const i = act[n], s = this.slots[i], l = s.lamp!, d = l.d, o = (FR.LAMPS + n * FR.LAMP_STRIDE) * 4, dir = facing(l, g_), type = d.type === 'spot' ? 1 : d.type === 'area' ? 2 : 0, far = reach(d), k = d.power * (d.real ?? 1) * ex * L.light.power(layerOf(d)) * s.w, B = bulb(l), C = d.color;
      four(data, o, B[0], B[1], B[2], type); four(data, o + 4, (d.flash ? flashPow(fl.r) : C[0]) * k, (d.flash ? flashPow(fl.g) : C[1]) * k, (d.flash ? flashPow(fl.b) : C[2]) * k, d.range ?? 40); four(data, o + 8, dir.x, dir.y, dir.z, Math.cos((d.realAngle ?? d.angle ?? 45) * Math.PI / 180));
      const t = t_, b = b_; if (Math.abs(dir.y) > 0.9) t.copy(RIGHT); else t.copy(UP).cross(dir).normalize(); b.crossVectors(dir, t).normalize(); t.multiplyScalar((d.size ? d.size[0] : 0) / 2); b.multiplyScalar((d.size ? d.size[1] : 0) / 2); const w = own(l); if (w) { t.copy(w.x).divideScalar(w.t); b.copy(w.y).divideScalar(w.t); } if (type === 2) { data[o] += dir.x * 0.04; data[o + 1] += dir.y * 0.04; data[o + 2] += dir.z * 0.04; }
      four(data, o + 12, t.x, t.y, t.z, Math.cos((d.realAngle ?? d.angle ?? 45) * 0.6 * Math.PI / 180)); four(data, o + 16, b.x, b.y, b.z, wide(l, lv.name)); const lay = this.lay; lay.fill(-1); this.moving(r, spot(l), far, s, movers, lay); four(data, o + 20, i * 6, far, s.mask, type === 0 && FIRE.test(d.group === 'fire' ? 'fire' : d.id ?? '') ? 1 : type === 0 && SHADED.test(d.fixture?.prop ?? '') ? 0.4 : type === 0 && WALL.test(d.fixture?.prop ?? '') ? 0.35 : type === 0 && RING.test(d.fixture?.prop ?? '') ? 0.45 : (d.group === 'glow' || d.group === 'leak') && !d.fixture ? 0.2 : 0); for (let f = 0; f < 6; f++) data[o + 24 + f] = lay[f]; const stop = STOP[lv.name]?.[d.id ?? ''] ?? ends(lv, l); data[o + 30] = stop ? stop[0] : 1e6; data[o + 31] = stop ? stop[1] : 1e6;
    }
    data[FR.COUNTS * 4] = act.length; if (this.reach) { for (let n = 0; n < act.length; n++) this.here_[n] = this.slots[act[n]].lamp; this.reach.put(data, this.here_, act.length, this.lists); } else data[FR.ROOMS * 4 + 3] = 0; this.doSun(r, data, E, movers, flash);
  }
  private fwd = new THREE.Vector3(); private rank: Rank[] = []; private ranks: Rank[] = []; private want = new Set<Lamp>(); private act: number[] = []; private numbers = Array.from({ length: SLOTS }, (_, i) => i); private lay = [-1, -1, -1, -1, -1, -1, -1, -1]; private brighter = (a: number, b: number) => this.slots[b].lamp!.d.power - this.slots[a].lamp!.d.power;
  private stand: THREE.Mesh | null = null;
  /** Behind the loading picture: everything that can throw a shadow is drawn once for a lamp and once for the moon, so that nothing is made ready in play. */
  warm(r: THREE.WebGPURenderer, movers: Mover[]) {
    const was: THREE.Object3D[] = []; for (const o of [...this.level!.casters, ...movers.map((m) => m.mesh)]) if (o.frustumCulled) { o.frustumCulled = false; was.push(o); }
    this.ortho.updateProjectionMatrix(); const stand = (this.stand ??= standIn()); /* for things made during play, which are in no list at the start. Without a material of its own: three.js takes some settings of an object's own material over into the shadow's, and those count when it looks for finished code */ const all = [...this.level!.casters, ...movers.map((m) => m.mesh), stand]; for (const c of [this.face(this.at, 0, 10, null), this.ortho]) for (const s of [this.scene, this.solo]) { s.children = all; this.draw(r, this.sun, 0, s, c); } this.scene.children = this.level!.casters;
    for (const o of was) o.frustumCulled = true; this.views.clear(); this.moons.clear(); this.job = this.shown = null; this.sunSig.length = 0;
  }
  /** Draws views of a lamp's still picture that wait, as many as this frame still has room for. */
  private still_(r: THREE.WebGPURenderer, s: Slot, i: number) {
    const d = s.lamp!.d, p = spot(s.lamp!), far = reach(d), dir = facing(s.lamp!, g_), w = own(s.lamp!); s.mask = w ? 64 : 0; let full = false;
    for (let f = 0; f < 6; f++) {
      const a = AXES[f][0].dot(dir), bit = 1 << f; if (w ? f > 3 : (d.type === 'area' && a < -0.9) || (d.type === 'spot' && a < Math.cos(Math.min(Math.PI, (d.angle ?? 45) * Math.PI / 180 + 0.96)))) { s.todo &= ~bit; continue; } s.mask |= bit; if (!(s.todo & bit) || this.left <= 0) continue;
      if (!full && s.rest.size) { full = true; const l = this.part; l.length = 0; for (const o of this.level!.casters) l.push(o); for (const o of s.rest.keys()) for (const m of this.things.get(o)?.ms ?? []) l.push(m.mesh); this.scene.children = l; } this.left--; s.todo &= ~bit; this.draw(r, this.still, i * 6 + f, this.scene, this.face(p, f, far, w));
    } this.scene.children = this.level!.casters;
  }
  private part: THREE.Object3D[] = [];
  /**
   * Shadows of what can move. Doors and things that have come to rest are part of a lamp's still picture and are taken out of it the moment they stir.
   * The live pictures hold people and what is moving right now. A man a lamp cannot see throws no shadow in its light. His shadow from his strongest lamp is drawn every frame, those from much weaker lamps every second or fourth, in turns.
   */
  private at = new THREE.Vector3(); private views = new Map<number, View>(); private sunSig: number[] = []; private moons = new Map<string, Moon>(); private job: { q: Moon; list: THREE.Object3D[]; at: number; share: number } | null = null; private shown: Moon | null = null; private sunMen = new Map<number, [number, number]>(); /** views that found no layer; must stay 0, or light shines through shut doors */ dropped = 0;
  /** false = everything that can move is drawn for every lamp whenever it is near; only to compare with */ thrift = true;
  private things = new Map<THREE.Object3D, Thing>(); private best = new Map<THREE.Object3D, number>(); private seen = new Map<number, { t: number; ok: boolean; at: THREE.Vector3 }>();
  /** the things at rest now */ private calm: Thing[] = [];
  private here(o: THREE.Object3D) { const t = this.things.get(o); return t && t.tick === this.tick ? t : undefined; }
  private look(movers: Mover[]) {
    const tick = this.tick; this.calm.length = 0; if (this.seen.size > 900) this.seen.clear(); if (tick % 600 === 0) for (const [o, t] of this.things) if (tick - t.tick > 600) this.things.delete(o);
    for (const m of movers) {
      if (m.man) continue; const o = m.o ?? m.mesh, e = m.mesh.matrixWorld.elements; let t = this.things.get(o); if (t && t.tick === tick) { m.sig = t.sig; t.ms.push(m); t.r = Math.max(t.r, m.r + t.c.distanceTo(m.c)); continue; }
      const fresh = !t; if (!t) this.things.set(o, (t = { o, ms: [], sig: 0, c: new THREE.Vector3(), r: 0, rest: false, tick, since: -1000, from: 0, n: 0, mute: false, e: new Float64Array(6) })); let stir = false; for (let i = 0; i < 6; i++) { const x = Math.round(e[PARTS[i]] * 1e4); if (x !== t.e[i]) { t.e[i] = x; stir = true; } }
      if (!fresh && t.tick < tick - 1) stir = true; /* it was away: something that blinks by being there and not there */ if (stir) t.sig++; if (stir && !fresh) { if (tick - t.since > 30) { t.from = tick; t.n = tick - t.since > 7200 ? 1 : t.n + 1; } t.since = tick; if (m.r > 0.5 && tick - t.from < 150) for (const w of this.seen.values()) if (w.at.distanceToSquared(m.c) < 100) w.t = Math.min(w.t, tick - 18); /* a door on the move: ask at once which lamps see the men around it; not for what never stops, like a fan */ }
      m.sig = t.sig; t.tick = tick; t.ms.length = 0; t.ms.push(m); t.c.copy(m.c); t.r = m.r; t.mute = m.r < 0.045 || (m.r < 0.2 && (t.n > 3 || (tick - t.since < 30 && tick - t.from > 240))); t.rest = this.thrift && tick - t.since > 90 * (1 << Math.min(6, Math.max(0, t.n - 1))) /* what stirs again and again has to wait longer and longer, for each change costs a still picture of the whole room */ && !m.live && !(m.mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh; if (t.rest && !t.mute) this.calm.push(t);
    }
  }
  /** Which of a lamp's views a ball touches. */
  private touches(p: THREE.Vector3, c: THREE.Vector3, r: number, far: number, o: Own | null) { let k = 0; const q = v.copy(c).sub(p); if (q.lengthSq() >= 220) return 0;
    if (o) { const z = q.dot(o.d), x = q.dot(o.x), y = q.dot(o.y), e = r * Math.hypot(1, o.t), w = o.t * z; if (z < -r || z > far + r || Math.abs(x) > w + e || Math.abs(y) > w + e) return 0; const h = (x < r ? 1 : 0) | (x > -r ? 2 : 0); return (y > -r ? h : 0) | (y < r ? h << 2 : 0); }
    for (let f = 0; f < 6; f++) { const [d, u] = AXES[f], z = q.dot(d); if (z < -r || z > far) continue; const w = r * 1.49 + z * TAN; if (Math.abs(q.dot(side[f])) < w && Math.abs(q.dot(u)) < w) k |= 1 << f; } return k; }
  /** Keeps a lamp's still picture true. `all`: a lamp that was just chosen. */
  private rested(r: THREE.WebGPURenderer, s: Slot, i: number, all: boolean, spare: boolean): boolean {
    const l = s.lamp!, p = spot(l), far = reach(l.d); let more = false;
    for (const q of s.rest.values()) { const o = q.o, t = this.here(o); if (!t || !t.rest || t.sig !== q.sig) { s.todo |= this.touches(p, q.c, q.r, far, own(l)); s.rest.delete(o); } }
    if (all || spare) for (const t of this.calm) if (!s.rest.has(t.o) && t.ms[0].mesh.userData.hdLampOf !== l) { const k = this.touches(p, t.c, t.r, far, own(l)); if (!k) continue; s.rest.set(t.o, { o: t.o, sig: t.sig, c: t.c.clone(), r: t.r }); s.todo |= k; more = true; }
    if (s.todo) this.still_(r, s, i); return more && !all;
  }
  private onto(l: Lamp, c: THREE.Vector3) { const p = l.d.pos, d2 = (p[0] - c.x) ** 2 + (p[1] - c.y) ** 2 + (p[2] - c.z) ** 2; const C = l.d.color; return l.d.power * Math.max(C[0], C[1], C[2]) / (d2 + 0.3); }
  /** Can this lamp see any of him? Asked again every eighth frame, every twentieth while he keeps his place. */
  private meets(l: Lamp, man: THREE.Object3D, c: THREE.Vector3): boolean {
    const key = man.id * 1024 + l.index; let q = this.seen.get(key); if (q && this.tick - q.t < (q.at.distanceToSquared(c) < 0.0025 ? 20 : 8)) return q.ok; if (!q) this.seen.set(key, (q = { t: 0, ok: true, at: new THREE.Vector3() })); q.t = this.tick - (q.t ? 0 : man.id % 8); q.at.copy(c); const a = before(l, a_), x = x_.set(a.z - c.z, 0, c.x - a.x).normalize(), P = this.level!.level.physics;
    if (a.distanceToSquared(c) < 2.5) return (q.ok = true); for (const [k, y] of SPOTS_) if (P.clear('sight', a, b_.copy(c).addScaledVector(x, k).setY(c.y + y))) return (q.ok = true); return (q.ok = false);
  }
  private faces: Mover[][] = [[], [], [], [], [], []]; private count = [0, 0, 0, 0, 0, 0]; private hands: THREE.Object3D[] = []; private near: Mover[] = [];
  /** The meshes of these, as the only things to draw. */
  private only(l: Mover[], n = l.length) { const h = this.hands; if (h.length > n) h.length = n; for (let i = 0; i < n; i++) h[i] = l[i].mesh; this.solo.children = h; return this.solo; }
  /** what the picture shows this frame; null = everything */ view: THREE.Frustum | null = null; private to = new THREE.Vector3();
  /** Can what this ball keeps the light from lie in the picture? The dark behind it fills the space between the ball and a larger one at the end of the light's reach; if both lie outside the same edge of the picture, so does everything between them. */
  private shows(c: THREE.Vector3, r: number, end: THREE.Vector3, R: number) { if (!this.view || !this.thrift) return true; for (const q of this.view.planes) if (q.distanceToPoint(c) < -r && q.distanceToPoint(end) < -R) return false; return true; }
  private falls(p: THREE.Vector3, c: THREE.Vector3, r: number, far: number) { const d = p.distanceTo(c); if (d < r * 1.2) return true; const k = Math.max(1, far / d); return this.shows(c, r + 0.1, this.to.copy(c).sub(p).multiplyScalar(k).add(p), (r + 0.1) * k * 1.2); }
  private moving(r: THREE.WebGPURenderer, p: THREE.Vector3, far: number, s: Slot, movers: Mover[], out: number[]) {
    const lamp = s.lamp!, o_ = own(lamp), faces = this.faces, count = this.count; count.fill(0);
    for (const m of movers) { if (m.mesh.userData.hdLampOf === lamp) continue; let ok = s.mask; if (!m.man) { const o = m.o ?? m.mesh; if (this.things.get(o)?.mute) continue; if (s.rest.has(o)) ok &= s.todo; /* views still to be drawn do not hold it yet */ } if (!ok) continue; const k = this.touches(p, m.c, m.r, far, o_) & ok; if (!k || !this.falls(p, m.c, m.r, far) || (m.man && this.thrift && !this.meets(lamp, m.man, m.c))) continue; for (let f = 0; f < 6; f++) if ((k >> f) & 1) faces[f][count[f]++] = m; }
    for (let f = 0; f < 6; f++) {
      const hit = faces[f], many = count[f]; if (!many) continue; const key = lamp.index * 6 + f; let w = this.views.get(key), drawn = true;
      if (!w) {
        let layer = -1; if (this.views.size < DYN) { for (let i = 0; i < DYN && layer < 0; i++) { let taken = false; for (const q of this.views.values()) if (q.layer === i) taken = true; if (!taken) layer = i; } }
        else { let old: View | null = null, when = this.tick; for (const q of this.views.values()) if (q.used < when) { when = q.used; old = q; } if (old) { layer = old.layer; this.views.delete(old.key); } }
        if (layer < 0) { this.dropped++; continue; } drawn = false; this.views.set(key, (w = { key, layer, sig: [], used: 0, men: new Map() }));
      }
      nows = 0; for (let j = 0; j < many; j++) { const m = hit[j];
        if (!m.man && !(m.mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) { note((m.o ?? m.mesh).id, m.sig!); continue; }
        const d = m.c.distanceToSquared(this.at), k = this.thrift && m.man ? this.onto(lamp, m.c) / Math.max(1e-6, this.best.get(m.man) ?? 0) : 1; const turn = (this.tick + lamp.index * 3 + f) >> Math.max(d > 200 ? 2 : d > 40 ? 1 : 0, k < 0.15 ? 2 : k < 0.5 ? 1 : 0); if (m.rev === undefined || !this.thrift) { note((m.man ?? m.mesh).id, -1 - turn); continue; }
        let q = w.men.get(m.mesh.id); if (!q) w.men.set(m.mesh.id, (q = [turn, m.rev])); else if (q[0] !== turn) { q[0] = turn; q[1] = m.rev; } note(m.mesh.id, q[1]); // stands as he stood: the picture is still true
      }
      w.used = this.tick; out[f] = w.layer; if (same(w.sig) && drawn) continue; this.draw(r, this.live, w.layer, this.only(hit, many), this.face(p, f, far, o_));
    }
  }
  private doSun(r: THREE.WebGPURenderer, data: Float32Array, E: THREE.Vector3, movers: Mover[], flash: boolean) {
    const L = this.level!, c = this.ortho, both: (Lamp | null)[] = this.suns; both[0] = both[1] = null; for (const l of L.level.lamps) if (l.d.type === 'sun' && (l.d.flash ? strikes(L.level, layerOf(l.d)) : l.on)) { const i = l.d.flash ? 1 : 0; if (!both[i] || l.d.power > both[i]!.d.power) both[i] = l; }
    const s = ((flash && both[1]) || both[0]) as Lamp | null; data.fill(0, FR.SUN_DIR * 4, (FR.SUN_COL + 1) * 4);
    // While he walks, the next still picture is drawn over several frames into a spare layer, and both layers change over in one frame; that of the next lightning is kept ready the same way. Only what cannot wait is drawn at once: a leap, the first look. What was at rest and stirs is drawn live from that moment on, and its old shadow goes with the next still picture, an eighth of a second later.
    if (this.job && (this.stirs(this.job.q) || this.job.q.at.distanceToSquared(E) > 64)) this.job = null;
    if (this.job) {
      const j = this.job, part: THREE.Object3D[] = []; let n = 0; const first = j.at === 0; while (j.at < j.list.length && (n < j.share || !part.length)) { const o = j.list[j.at++]; part.push(o); n += weight(o); }
      this.scene.children = part; this.pose(c, j.q); const a = r.autoClear; r.autoClear = first; this.draw(r, this.sun, j.q.layer, this.scene, c); r.autoClear = a; this.scene.children = L.casters; if (j.at >= j.list.length) { this.job = null; this.moons.set(j.q.id, j.q); }
    } else for (const l of both) if (l) { const w = this.moons.get(l.d.id); if (w && w.at.distanceToSquared(E) < 20 && !this.stirs(w)) continue; if (l === s && !w) continue; const m = this.aim(l, facing(l, new THREE.Vector3()), E, this.spare()); let n = 0; for (const o of m.list) n += weight(o); this.job = { q: m, list: m.list, at: 0, share: n / 8 }; break; }
    if (!s) return; this.live_.set(s.d.id, 1); let q = this.moons.get(s.d.id); const dir = facing(s, g_), fl = (this.level!.level.scene.userData.moon as THREE.Color | undefined) ?? G.uFlash.value /* a level whose flash also carries the lamps it passes says what of it is the moon */, k = s.d.power * L.b.exposure * L.light.power(layerOf(s.d)), f = !!s.d.flash, C = s.d.color;
    if (!q || q.at.distanceToSquared(E) > 64) { if (this.job?.q.id === s.d.id) this.job = null; q = this.aim(s, dir, E, q?.layer ?? this.spare()); this.scene.children = q.list; this.pose(c, q); this.draw(r, this.sun, q.layer, this.scene, c); this.scene.children = L.casters; this.moons.set(q.id, q); this.shown = null; this.atOnce++; }
    four(data, FR.SUN_DIR * 4, -dir.x, -dir.y, -dir.z, q.layer); four(data, FR.SUN_DIR * 4 + 4, (f ? flashPow(fl.r) : C[0]) * k, (f ? flashPow(fl.g) : C[1]) * k, (f ? flashPow(fl.b) : C[2]) * k, f ? Math.min(1, fl.g / 0.6) : 0);
    const near = this.near, rest = q.rest, turned = this.shown !== q; this.shown = q; near.length = 0; for (const m of movers) if (m.c.distanceToSquared(E) < 700 && !(!m.man && (this.things.get(m.o ?? m.mesh)?.mute || this.lies(rest, m.o ?? m.mesh))) && this.shows(m.c, m.r + 0.1, this.to.copy(m.c).addScaledVector(dir, 40), m.r + 0.1)) near.push(m);
    nows = 0; if (this.thrift) for (const m of near) { const how = m.rev ?? (m.man || (m.mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh ? -1 - this.tick : m.sig!), far = m.c.distanceToSquared(E); /* further off, he is asked every fourth frame, or every twelfth */ let w = this.sunMen.get(m.mesh.id); if (!w) this.sunMen.set(m.mesh.id, (w = [this.tick, how])); else if (m.rev === undefined || this.tick % (far > 144 ? 12 : 4) === 0 || far < 40) w[1] = how; note(m.mesh.id, w[1]); }
    this.pose(c, q); if (!same(this.sunSig) || turned || !this.thrift) this.draw(r, this.sun, 0, this.only(near), c); M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).toArray(data, FR.SUN_M0 * 4);
  }
  /** Is anything this lamp lights within sight? Eight places its light falls on, spread over all sides, are looked at in turn. Without this the lamps of the floor above took half of the places in the garage. */
  private lit = new Map<Lamp, { at: THREE.Vector3[]; seen: number; next: number }>();
  private shines(lv: Level, l: Lamp, E: THREE.Vector3, cut: boolean) {
    let q = this.lit.get(l); if (!q) {
      const from = before(l, new THREE.Vector3()).clone(), d = new THREE.Vector3(), at: THREE.Vector3[] = [], down = l.d.type === 'point' ? null : facing(l, new THREE.Vector3()).clone(), co = l.d.type === 'spot' ? Math.cos((l.d.angle ?? 45) * Math.PI / 180) : 0.1, thin = !!down && l.d.type === 'spot' && co > 0.9 /* narrower than 25 degrees: of 96 looks to all sides none falls into the cone of a follow spot, which was then taken for a lamp nobody sees. Here they all go into the cone, as far as it carries */, side = new THREE.Vector3(), top = new THREE.Vector3(); if (thin) { side.set(0, 1, 0); if (Math.abs(down!.y) > 0.9) side.set(1, 0, 0); top.crossVectors(down!, side).normalize(); side.crossVectors(top, down!); }
      for (let i = 0; i < 96 && at.length < 8; i++) { const y = 1 - 2 * ((i * 0.618034 + 0.31) % 1), a = i * 2.39996, r = Math.sqrt(1 - y * y); if (thin) { const w = Math.sqrt(1 - co * co) * Math.sqrt((i % 8 + 0.3) / 8); d.copy(down!).addScaledVector(side, Math.cos(a) * w).addScaledVector(top, Math.sin(a) * w).normalize(); } else d.set(Math.cos(a) * r, y, Math.sin(a) * r); if (down && d.dot(down) < co) continue; const h = lv.physics.ray('sight', from, d, (l.d.range ?? 0) > 40 ? l.d.range! : Math.min(l.d.range ?? (thin ? 40 : 20), thin ? 40 : 20)); if (h && h.t > 0.25) at.push(from.clone().addScaledVector(d, h.t - 0.12)); }
      this.lit.set(l, (q = { at, seen: -1e9, next: 0 }));
    }
    if (!q.at.length) return (l.d.range ?? 0) > 40; /* a moon high over the houses may miss everything that can be touched */
    for (let n = cut ? q.at.length : 1; n > 0; n--) { q.next = (q.next + 1) % q.at.length; if (lv.physics.clear('sight', E, q.at[q.next], ONEWAY)) { q.seen = this.tick; break; } }
    return this.tick - q.seen < 40;
  }
  /** the moon, and what will flash next */ private suns: [Lamp | null, Lamp | null] = [null, null];
  /** still pictures that could not be spread over frames; to measure with */ atOnce = 0;
  private lies(rest: Map<THREE.Object3D, number>, o: THREE.Object3D) { const n = rest.get(o), t = n === undefined ? undefined : this.here(o); return !!t && t.rest && t.sig === n; }
  private stirs(q: Moon) { if (q.gone !== parted.gone > 0) return true; for (const [o, sig] of q.rest) { const t = this.here(o); if (!t || !t.rest || t.sig !== sig) return true; } return false; }
  private spare() { for (let i = 1; i < 4; i++) { let used = this.job?.q.layer === i; for (const m of this.moons.values()) if (m.layer === i) used = true; if (!used) return i; } const [k, m] = [...this.moons].find(([k]) => !this.suns.some((l) => l?.d.id === k)) ?? [...this.moons][0]; this.moons.delete(k); return m.layer; }
  /** Where the moon looks from, moved in whole points of its picture, so that no edge of a shadow shifts when the next picture takes over. */
  private aim(l: Lamp, dir: THREE.Vector3, E: THREE.Vector3, layer: number): Moon {
    const rest = new Map<THREE.Object3D, number>(), list: THREE.Object3D[] = parted.gone > 0 ? this.level!.casters.filter((m) => m.geometry.boundingSphere!.center.x > parted.x) : [...this.level!.casters]; for (const t of this.calm) if (t.c.distanceToSquared(E) < 1100) { rest.set(t.o, t.sig); for (const m of t.ms) list.push(m.mesh); } /* what lies still is part of the still picture until it stirs */
    const z = dir.clone().negate(), x = new THREE.Vector3().crossVectors(Math.abs(z.y) > 0.99 ? RIGHT : UP, z).normalize(), y = new THREE.Vector3().crossVectors(z, x), p = (this.ortho.right - this.ortho.left) / 2048, snap = (a: THREE.Vector3) => { const d = E.dot(a); return Math.round(d / p) * p - d; };
    return { id: l.d.id, layer, at: E.clone(), gone: parted.gone > 0, rest, list, m: new THREE.Matrix4().makeBasis(x, y, z).setPosition(E.clone().addScaledVector(z, 80).addScaledVector(x, snap(x)).addScaledVector(y, snap(y))) };
  }
  private pose(c: THREE.OrthographicCamera, q: Moon) { c.updateProjectionMatrix(); c.matrixWorld.copy(q.m); c.matrixWorldInverse.copy(q.m).invert(); }
  /** Torches: shadow maps drawn every frame, walls and people alike. */
  private all: THREE.Object3D[] = []; private allOf: THREE.Object3D[] | null = null;
  private torchM = [0, 1, 2, 3].map(() => ({ m: new THREE.Matrix4(), tick: -9 }));
  torches(r: THREE.WebGPURenderer, data: Float32Array, movers: Mover[]) {
    let lit = 0; for (const q of G.uSpotCol.value as THREE.Color[]) if (q.r + q.g + q.b > 0) lit++;
    for (let i = 0; i < 4; i++) {
      const o = (FR.SPOTS + i * FR.SPOT_STRIDE) * 4, on = i < 3 && (col.copy(G.uSpotCol.value[i]), col.r + col.g + col.b > 0); if (!on) { data.fill(0, o, o + 32); continue; }
      const p = G.uSpotPos.value[i], d = G.uSpotDir.value[i], k = G.uSpotCone.value[i], c = this.cam, far = k.z, half = Math.acos(k.x) + 0.03, t = Math.tan(half) * 0.05; c.projectionMatrix.makePerspective(-t, t, t, -t, 0.05, far, THREE.WebGPUCoordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); const z = d.clone().negate(), x = new THREE.Vector3().crossVectors(Math.abs(z.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), z).normalize(), y = new THREE.Vector3().crossVectors(z, x); c.matrixWorld.makeBasis(x, y, z).setPosition(p); c.matrixWorldInverse.copy(c.matrixWorld).invert();
      const keep = this.torchM[i]; if (lit < 2 || (this.tick + i) % 2 === 0 || this.tick - keep.tick > 2) { const all = this.all, still = this.level!.casters; if (this.allOf !== still) { this.allOf = still; all.length = 0; for (const o of still) all.push(o); } all.length = still.length; for (const m of movers) if (m.c.distanceTo(p) < far + m.r) all.push(m.mesh); this.solo.children = all; this.draw(r, this.torch, i, this.solo, c); keep.tick = this.tick; keep.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); } const B = 11; data.set([p.x, p.y, p.z, 0, flashPow(col.r) * B, flashPow(col.g) * B, flashPow(col.b) * B, far, d.x, d.y, d.z, k.x], o); keep.m.toArray(data, o + 16);
    }
  }
  dispose() { for (const t of [this.still, this.live, this.torch, this.sun]) t.dispose(); }
}
void quat;
/** Where a lamp shines from: panels a little below the ceiling they are set in, so that they wash it. */
/** The Embassy's mirror stops every guard's eye, but the player looks through it from behind: the lamps of the room beyond count for the picture. Without this the desk lamp there glowed and lit nothing. */ const ONEWAY = 'mirror';
/** Where a bulb really burns: the middle of its glowing glass. The game places some wall lamps against the wall itself, which lights it at a grazing angle and leaves a dark spot. */
/** lamps with a shade of cloth: the whole shade gives light, so shadows are soft and mirror images broad */ const SHADED = /table_lamp/; /** the same on brackets, close to a wall */ const WALL = /sconce/; /** a ring of flames: `beam` in shade.ts */ const RING = /chandelier/;
/** open fires: they stand on embers, grate and logs, and throw next to nothing straight down */ const FIRE = /^(fire|brazier|rangefire)/;
const bulbs = new WeakMap<Lamp, [number, number, number]>(), glow = new WeakMap<Lamp, number>();
const bulb = (l: Lamp): [number, number, number] => {
  let q = bulbs.get(l); if (q) return q; if (l.d.realAt) { q = l.d.realAt.slice(0, 3) as [number, number, number]; bulbs.set(l, q); return q; } q = l.d.pos as [number, number, number]; if (!l.onObj) { return q; } const box = new THREE.Box3(), one = new THREE.Box3(); l.onObj.updateMatrixWorld(true);
  if (l.d.type === 'point') { l.onObj.traverse((o) => { const m = o as unknown as THREE.Mesh, g = ((m.userData.hdPs ?? m.material) as { userData?: { ps?: { glow?: number } } } | undefined)?.userData?.ps?.glow ?? 0; if (!m.isMesh || g <= 0.98) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.union(one.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)); }); if (!box.isEmpty()) { box.getSize(v); glow.set(l, Math.min(0.2, (v.x + v.y + v.z) / 6 * 1.5)); /* the glass around a bulb glows too, which softens its shadows */ } if (!box.isEmpty() && box.getCenter(v).distanceTo(v2.set(...q)) < 0.35) q = v.toArray() as [number, number, number]; }
  if (l.d.arm) { const f = (l.d.fixture?.yaw ?? 0) * Math.PI / 180; q = [q[0] + Math.sin(f) * l.d.arm, q[1], q[2] + Math.cos(f) * l.d.arm]; } bulbs.set(l, q); return q;
};
const spots = new WeakMap<Lamp, THREE.Vector3>();
const spot = (l: Lamp) => { let p = spots.get(l); if (p) return p; const q = bulb(l); p = new THREE.Vector3(q[0], q[1], q[2]); if (l.d.type === 'area') p.addScaledVector(facing(l, d_), 0.04); if (!l.onObj || bulbs.has(l)) spots.set(l, p); return p; };
const standIn = () => { const g = new THREE.PlaneGeometry(0.01, 0.01); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(4).fill(1), 1)); const m = new THREE.Mesh(g); m.frustumCulled = false; return m; };
/** How wide what shines is, half across. */
const wide = (l: Lamp, level: string) => { const d = l.d; return d.realAt ? d.realAt[3] : Math.max(d.radius ?? 0.05, glow.get(l) ?? 0, SHADED.test(d.fixture?.prop ?? '') /* two shades or two flames side by side: one small bulb in their middle would cut out every baluster */ ? 0.17 : 0, WALL.test(d.fixture?.prop ?? '') ? WIDTH[level] ?? 0.17 : 0); };
/** Where a lamp shines from, as the shader is told: its middle, half its two sides if it is a panel, and how wide it is. */
/** How much of their own colour people keep under stage light (power.ts GLARE), at one point: 1 where no such spot falls. */
export const glare = (lv: Level, power: (circuit: string) => number, x: number, y: number, z: number) => {
  const q = GLARE[lv.name]; if (!q) return 1; let e = 0;
  for (const l of lv.lamps) { const d = l.d; if (!l.on || d.type !== 'spot') continue; const c = layerOf(d), full = q.full[c]; if (!full) continue; const n = facing(l, g_), dx = x - d.pos[0], dy = y - d.pos[1], dz = z - d.pos[2], d2 = dx * dx + dy * dy + dz * dz, a = (d.realAngle ?? d.angle ?? 45) * Math.PI / 180, co = Math.cos(a), k = Math.min(1, Math.max(0, ((dx * n.x + dy * n.y + dz * n.z) / Math.sqrt(d2) - co) / (Math.cos(a * 0.6) - co))); e += d.power * (d.real ?? 1) * power(c) * k * k * (3 - 2 * k) / (d2 + 0.12) / full; }
  return e > 1 ? e ** (q.soft - 1) : 1;
};
export const shapeOf = (l: Lamp, level: string) => { const d = l.d, dir = facing(l, new THREE.Vector3()), at = new THREE.Vector3(...bulb(l)), u = new THREE.Vector3(), v = new THREE.Vector3(); if (d.type === 'area') at.addScaledVector(dir, 0.04); if (Math.abs(dir.y) > 0.9) u.copy(RIGHT); else u.copy(UP).cross(dir).normalize(); v.crossVectors(dir, u).normalize(); return { at, u: u.multiplyScalar((d.size?.[0] ?? 0) / 2), v: v.multiplyScalar((d.size?.[1] ?? 0) / 2), r: wide(l, level) }; };
