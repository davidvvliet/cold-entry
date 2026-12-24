/** Which lamps are drawn in real time, and their shadow maps. */
import { layerOf } from './layout';
import * as THREE from 'three/webgpu';
import type { Lamp, Level } from '../../world/level';
import { G } from '../psmaterial';
import type { HdLevel } from './hdlevel';
import { flashPow } from './light';
import { FR, MAX_LAMPS } from './wgsl';
import { depthTarget, T } from './gpu';

export const AXES: [THREE.Vector3, THREE.Vector3][] = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, -1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]].map((q) => q.map((v) => new THREE.Vector3(...v as [number, number, number])) as [THREE.Vector3, THREE.Vector3]);
const side = AXES.map(([d, u]) => new THREE.Vector3().crossVectors(d, u));
const TAN = 1 / 0.9004, DYN = 64, SLOTS = 14;
export interface Mover { mesh: THREE.Mesh; c: THREE.Vector3; r: number; /** the person it is or hangs on */ man?: THREE.Object3D; /** the thing it is a part of */ o?: THREE.Object3D; sig?: string; /** a person: another word as soon as he has moved enough for his shadow to be drawn again; without it he is drawn all the time */ rev?: string }
interface Thing { ms: Mover[]; sig: string; c: THREE.Vector3; r: number; rest: boolean }
interface Slot { lamp: Lamp | null; drawn: boolean; mask: number; w: number; used: number; /** things at rest that are part of its still picture */ rest: Map<THREE.Object3D, { sig: string; c: THREE.Vector3; r: number }> }
const col = new THREE.Color(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), quat = new THREE.Quaternion();
export const depthMat = (() => { const m = new THREE.NodeMaterial(); m.name = 'shadow'; m.side = THREE.DoubleSide; m.fragmentNode = T.vec4(0); m.lights = false; m.fog = false; return m; })();

export class Lamps {
  still = depthTarget(512, 512, SLOTS * 6); live = depthTarget(512, 512, DYN); torch = depthTarget(1024, 1024, 4); sun = depthTarget(2048, 2048, 2);
  private slots: Slot[] = Array.from({ length: SLOTS }, () => ({ lamp: null, drawn: false, mask: 63, w: 0, used: 0, rest: new Map() })); private cam = new THREE.PerspectiveCamera(); private ortho = new THREE.OrthographicCamera(-28, 28, 28, -28, 0.1, 160); private scene = new THREE.Scene(); private solo = new THREE.Scene(); max = 10; shadowDraws = 0;
  private level: HdLevel | null = null; private clear = new Map<Lamp, number>(); private tick = 0; live_ = new Map<string, number>(); private sunAt = new THREE.Vector3(1e9, 0, 0); private sunId = '';
  constructor() { this.cam.coordinateSystem = this.ortho.coordinateSystem = THREE.WebGPUCoordinateSystem; this.cam.matrixAutoUpdate = this.ortho.matrixAutoUpdate = false; for (const s of [this.scene, this.solo]) { s.matrixWorldAutoUpdate = false; s.overrideMaterial = depthMat; } }
  setLevel(l: HdLevel) { this.level = l; for (const s of this.slots) { s.lamp = null; s.drawn = false; s.w = 0; s.rest.clear(); } this.seen.clear(); this.clear.clear(); this.live_.clear(); this.sunId = ''; this.sunMen.clear(); this.sunRest.clear(); this.views.clear(); this.scene.children = l.casters; }

  private face(p: THREE.Vector3, f: number, far: number) { const c = this.cam, [d, u] = AXES[f]; c.near = 0.04; c.far = far; const t = TAN * c.near; c.projectionMatrix.makePerspective(-t, t, t, -t, c.near, far, THREE.WebGPUCoordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.position.copy(p); const x = v.crossVectors(d, u).normalize(), y = v2.crossVectors(x, d); c.matrixWorld.makeBasis(x, y, d.clone().negate()).setPosition(p); c.matrixWorldInverse.copy(c.matrixWorld).invert(); return c; }
  private draw(r: THREE.WebGPURenderer, rt: THREE.RenderTarget, layer: number, scene: THREE.Scene, cam: THREE.Camera) { r.setRenderTarget(rt, layer); r.render(scene, cam); this.shadowDraws++; }

  /** Choose lamps for this frame, draw what shadows need drawing, and write the frame data. */
  update(r: THREE.WebGPURenderer, data: Float32Array, cam: THREE.PerspectiveCamera, movers: Mover[], dt: number, cut: boolean) {
    const L = this.level!, lv: Level = L.level, eye = cam.matrixWorld, ex = L.b.exposure; const E = v2.clone().setFromMatrixPosition(eye); this.at.copy(E); this.tick++; this.shadowDraws = 0; const fl = G.uFlash.value, flash = fl.r + fl.g + fl.b > 0.02;
    // the lamps that matter most from here: bright, near, and with a clear line to the eye or nearly so
    const fwd = new THREE.Vector3(0, 0, -1).transformDirection(eye), score = (l: Lamp) => {
      if (l.d.type === 'sun' || (!l.on && !(l.d.flash && flash)) || (l.d.flash && !flash)) return 0; const d = v.set(...l.d.pos).distanceTo(E); if (d > 45) return 0; let c = this.clear.get(l); if (c === undefined || (this.tick + l.index * 7) % 20 === 0 || cut) { const n = l.d.dir && l.d.type !== 'point' ? new THREE.Vector3(...l.d.dir).normalize().multiplyScalar(0.25) : new THREE.Vector3(0, -0.2, 0); c = lv.physics.clear('sight', E, n.add(new THREE.Vector3(...l.d.pos))) ? 1 : 0; this.clear.set(l, c); }
      const ahead = v.sub(E).dot(fwd) > -2 ? 1 : 0.45; return l.d.power * (0.35 + Math.max(...l.d.color) * 0.65) / (d * d + 6) * (c ? 4 : 1) * ahead;
    };
    const rank = lv.lamps.map((l) => ({ l, s: score(l) * (this.slots.some((q) => q.lamp === l && q.w > 0) ? 1.35 : 1) })).filter((q) => q.s > 0.0008).sort((a, b) => b.s - a.s).slice(0, Math.min(this.max, MAX_LAMPS)), want = new Set(rank.map((q) => q.l));
    let fresh = 0; for (const { l } of rank) if (!this.slots.some((q) => q.lamp === l)) { const free = this.slots.filter((q) => q.w <= 0 && !(q.lamp && want.has(q.lamp))).sort((a, b) => a.used - b.used)[0]; if (!free || (fresh >= 1 && !cut)) continue; fresh++; free.lamp = l; free.drawn = false; }
    this.live_.clear(); const act: { s: Slot; i: number }[] = []; this.look(movers); let spare = true;
    this.slots.forEach((s, i) => {
      const l = s.lamp; if (!l) return; const on = want.has(l), off = !l.on && !(l.d.flash && flash); if (!s.drawn && on) { this.rested(r, s, i, true, true); s.drawn = true; } else if (s.drawn && s.w > 0 && this.rested(r, s, i, false, spare)) spare = false; s.w = off ? 0 : cut ? (on ? 1 : 0) : Math.max(0, Math.min(1, s.w + (on && s.drawn ? dt : -dt) * 3)); if (s.w > 0) { s.used = this.tick; this.live_.set(l.d.id, s.w); act.push({ s, i }); }
    });
    act.sort((a, b) => b.s.lamp!.d.power - a.s.lamp!.d.power); if (act.length > MAX_LAMPS) act.length = MAX_LAMPS; this.dropped = 0;
    this.best.clear(); for (const m of movers) if (m.man && !this.best.has(m.man)) { let k = 0; for (const { s } of act) if (this.meets(s.lamp!, m.man, m.c)) k = Math.max(k, this.onto(s.lamp!, m.c) * s.w); this.best.set(m.man, k); }
    act.forEach(({ s, i }, n) => {
      const d = s.lamp!.d, o = (FR.LAMPS + n * FR.LAMP_STRIDE) * 4, dir = new THREE.Vector3(...(d.dir ?? [0, -1, 0])).normalize(), type = d.type === 'spot' ? 1 : d.type === 'area' ? 2 : 0, far = Math.min(d.range ?? 40, 40), k = d.power * ex * L.light.power(layerOf(d)) * s.w, c = d.flash ? [flashPow(fl.r), flashPow(fl.g), flashPow(fl.b)] : d.color;
      data.set([...bulb(s.lamp!), type, c[0] * k, c[1] * k, c[2] * k, d.range ?? 40, dir.x, dir.y, dir.z, Math.cos((d.angle ?? 45) * Math.PI / 180)], o); const [w, h] = d.size ?? [0, 0], t = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(dir).normalize(), b = new THREE.Vector3().crossVectors(dir, t).normalize(); t.multiplyScalar(w / 2); b.multiplyScalar(h / 2); if (type === 2) { data[o] += dir.x * 0.04; data[o + 1] += dir.y * 0.04; data[o + 2] += dir.z * 0.04; }
      data.set([t.x, t.y, t.z, Math.cos((d.angle ?? 45) * 0.6 * Math.PI / 180), b.x, b.y, b.z, Math.max(d.radius ?? 0.05, glow.get(s.lamp!) ?? 0)], o + 12); const lay = [-1, -1, -1, -1, -1, -1, -1, -1]; this.moving(r, spot(s.lamp!), far, s, movers, lay); data.set([i * 6, far, s.mask, 0, ...lay], o + 20);
    });
    data[FR.COUNTS * 4] = act.length; this.doSun(r, data, E, movers, flash);
  }
  private still_(r: THREE.WebGPURenderer, s: Slot, i: number, faces: number) {
    const d = s.lamp!.d, p = spot(s.lamp!), far = Math.min(d.range ?? 40, 40), dir = new THREE.Vector3(...(d.dir ?? [0, -1, 0])).normalize(); s.mask = 0; if (s.rest.size) this.scene.children = [...this.level!.casters, ...[...s.rest.keys()].flatMap((o) => this.things.get(o)?.ms.map((m) => m.mesh) ?? [])];
    for (let f = 0; f < 6; f++) { const a = AXES[f][0].dot(dir); if ((d.type === 'area' && a < -0.9) || (d.type === 'spot' && a < Math.cos(Math.min(Math.PI, (d.angle ?? 45) * Math.PI / 180 + 0.96)))) continue; s.mask |= 1 << f; if ((faces >> f) & 1) this.draw(r, this.still, i * 6 + f, this.scene, this.face(p, f, far)); } this.scene.children = this.level!.casters;
  }
  /**
   * Shadows of what can move. Doors and things that have come to rest are part of a lamp's still picture and are taken out of it the moment they stir.
   * The live pictures hold people and what is moving right now. A man a lamp cannot see throws no shadow in its light. His shadow from his strongest lamp is drawn every frame, those from much weaker lamps every second or fourth, in turns.
   */
  private at = new THREE.Vector3(); private views = new Map<string, { layer: number; sig: string; used: number; /** who threw a shadow here: in which turn he was last asked, and how he stood */ men: Map<number, [number, string]> }>(); private sunSig = '?'; private sunRest = new Map<THREE.Object3D, string>(); private sunMen = new Map<number, [number, string]>(); /** views that found no layer; must stay 0, or light shines through shut doors */ dropped = 0;
  /** false = everything that can move is drawn for every lamp whenever it is near; only to compare with */ thrift = true;
  private things = new Map<THREE.Object3D, Thing>(); private quiet = new WeakMap<THREE.Object3D, { sig: string; since: number; /** began to move */ from: number }>(); private best = new Map<THREE.Object3D, number>(); private seen = new Map<string, { t: number; ok: boolean; at: THREE.Vector3 }>();
  private look(movers: Mover[]) {
    this.things.clear(); if (this.seen.size > 900) this.seen.clear();
    for (const m of movers) {
      if (m.man) continue; const o = m.o ?? m.mesh, e = m.mesh.matrixWorld.elements, sig = `${e[0].toFixed(4)},${e[2].toFixed(4)},${e[5].toFixed(4)},${e[12].toFixed(4)},${e[13].toFixed(4)},${e[14].toFixed(4)}`; m.sig = sig; const t = this.things.get(o); if (t) { t.ms.push(m); t.r = Math.max(t.r, m.r + t.c.distanceTo(m.c)); continue; }
      let q = this.quiet.get(o); if (!q) this.quiet.set(o, (q = { sig, since: -1000, from: 0 })); else if (q.sig !== sig) { q.sig = sig; if (this.tick - q.since > 30) q.from = this.tick; q.since = this.tick; if (m.r > 0.5 && this.tick - q.from < 150) for (const w of this.seen.values()) if (w.at.distanceToSquared(m.c) < 100) w.t = Math.min(w.t, this.tick - 18); /* a door on the move: ask at once which lamps see the men around it; not for what never stops, like a fan */ } this.things.set(o, { ms: [m], sig, c: m.c, r: m.r, rest: this.thrift && this.tick - q.since > 90 && !(m.mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh });
    }
  }
  /** Which of a lamp's six views a ball touches. */
  private touches(p: THREE.Vector3, c: THREE.Vector3, r: number, far: number) { let k = 0; const q = v.copy(c).sub(p); if (q.lengthSq() >= 220) return 0; for (let f = 0; f < 6; f++) { const [d, u] = AXES[f], z = q.dot(d); if (z < -r || z > far) continue; const w = r * 1.49 + z * TAN; if (Math.abs(q.dot(side[f])) < w && Math.abs(q.dot(u)) < w) k |= 1 << f; } return k; }
  /** Keeps a lamp's still picture true. `all`: a lamp that was just chosen. */
  private rested(r: THREE.WebGPURenderer, s: Slot, i: number, all: boolean, spare: boolean): boolean {
    const l = s.lamp!, p = spot(l), far = Math.min(l.d.range ?? 40, 40); let faces = all ? 63 : 0, more = false; if (all) s.rest.clear();
    for (const [o, q] of s.rest) { const t = this.things.get(o); if (!t || !t.rest || t.sig !== q.sig) { faces |= this.touches(p, q.c, q.r, far); s.rest.delete(o); } }
    if (all || spare) for (const [o, t] of this.things) if (t.rest && !s.rest.has(o) && t.ms[0].mesh.userData.hdLampOf !== l) { const k = this.touches(p, t.c, t.r, far); if (!k) continue; s.rest.set(o, { sig: t.sig, c: t.c.clone(), r: t.r }); faces |= k; more = true; }
    if (faces) this.still_(r, s, i, faces); return more && !all;
  }
  private onto(l: Lamp, c: THREE.Vector3) { const p = l.d.pos, d2 = (p[0] - c.x) ** 2 + (p[1] - c.y) ** 2 + (p[2] - c.z) ** 2; return l.d.power * Math.max(...l.d.color) / (d2 + 0.3); }
  /** Can this lamp see any of him? Asked again every eighth frame, every twentieth while he keeps his place. */
  private meets(l: Lamp, man: THREE.Object3D, c: THREE.Vector3): boolean {
    const key = l.index + ':' + man.id; let q = this.seen.get(key); if (q && this.tick - q.t < (q.at.distanceToSquared(c) < 0.0025 ? 20 : 8)) return q.ok; if (!q) this.seen.set(key, (q = { t: 0, ok: true, at: new THREE.Vector3() })); q.t = this.tick - (q.t ? 0 : man.id % 8); q.at.copy(c); const n = l.d.dir && l.d.type !== 'point' ? new THREE.Vector3(...l.d.dir).normalize().multiplyScalar(0.25) : new THREE.Vector3(0, -0.2, 0), a = n.add(new THREE.Vector3(...l.d.pos)), x = new THREE.Vector3(a.z - c.z, 0, c.x - a.x).normalize(), P = this.level!.level.physics;
    q.ok = a.distanceToSquared(c) < 2.5 || [[0, 0], [0, 0.75], [0, -0.7], [0.5, 0.2], [-0.5, 0.2]].some(([k, y]) => P.clear('sight', a, c.clone().addScaledVector(x, k).setY(c.y + y))); return q.ok;
  }
  private moving(r: THREE.WebGPURenderer, p: THREE.Vector3, far: number, s: Slot, movers: Mover[], out: number[]) {
    const lamp = s.lamp!, faces: Mover[][] = [[], [], [], [], [], []];
    for (const m of movers) { if (m.mesh.userData.hdLampOf === lamp || (!m.man && s.rest.has(m.o ?? m.mesh))) continue; const k = this.touches(p, m.c, m.r, far) & s.mask; if (!k || (m.man && this.thrift && !this.meets(lamp, m.man, m.c))) continue; for (let f = 0; f < 6; f++) if ((k >> f) & 1) faces[f].push(m); }
    for (let f = 0; f < 6; f++) {
      const hit = faces[f]; if (!hit.length) continue; const key = lamp.index + ':' + f; let w = this.views.get(key);
      if (!w) {
        let layer = -1; if (this.views.size < DYN) { const taken = new Set([...this.views.values()].map((q) => q.layer)); for (let i = 0; i < DYN && layer < 0; i++) if (!taken.has(i)) layer = i; }
        else { let old = '', when = this.tick; for (const [k, q] of this.views) if (q.used < when) { when = q.used; old = k; } if (old) { layer = this.views.get(old)!.layer; this.views.delete(old); } }
        if (layer < 0) { this.dropped++; continue; } this.views.set(key, (w = { layer, sig: '', used: 0, men: new Map() }));
      }
      let sig = ''; for (const m of hit) {
        if (!m.man && !(m.mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) { sig += `${(m.o ?? m.mesh).id},${m.sig};`; continue; }
        const d = m.c.distanceToSquared(this.at), k = this.thrift && m.man ? this.onto(lamp, m.c) / Math.max(1e-6, this.best.get(m.man) ?? 0) : 1; const turn = (this.tick + lamp.index * 3 + f) >> Math.max(d > 200 ? 2 : d > 40 ? 1 : 0, k < 0.15 ? 2 : k < 0.5 ? 1 : 0); if (m.rev === undefined || !this.thrift) { sig += `${(m.man ?? m.mesh).id}t${turn};`; continue; }
        let q = w.men.get(m.mesh.id); if (!q) w.men.set(m.mesh.id, (q = [turn, m.rev])); else if (q[0] !== turn) { q[0] = turn; q[1] = m.rev; } sig += `${m.mesh.id}r${q[1]};`; // stands as he stood: the picture is still true
      }
      w.used = this.tick; out[f] = w.layer; if (w.sig === sig) continue; w.sig = sig; this.solo.children = hit.map((m) => m.mesh); this.draw(r, this.live, w.layer, this.solo, this.face(p, f, far));
    }
  }
  private doSun(r: THREE.WebGPURenderer, data: Float32Array, E: THREE.Vector3, movers: Mover[], flash: boolean) {
    const L = this.level!, suns = L.level.lamps.filter((l) => l.d.type === 'sun' && (l.d.flash ? flash : l.on)), s = suns.sort((a, b) => (b.d.flash ? 9 : b.d.power) - (a.d.flash ? 9 : a.d.power))[0]; data.fill(0, FR.SUN_DIR * 4, (FR.SUN_COL + 1) * 4); if (!s) return; this.live_.set(s.d.id, 1);
    const dir = new THREE.Vector3(...s.d.dir!).normalize(), c = this.ortho, rest = this.sunRest, stirs = [...rest].some(([o, q]) => { const t = this.things.get(o); return !t || !t.rest || t.sig !== q; }), move = this.sunId !== s.d.id || this.sunAt.distanceToSquared(E) > 36 || stirs, fl = G.uFlash.value, k = s.d.power * L.b.exposure * L.light.power(layerOf(s.d)), q = s.d.flash ? [flashPow(fl.r), flashPow(fl.g), flashPow(fl.b)] : s.d.color; data.set([-dir.x, -dir.y, -dir.z, 0, q[0] * k, q[1] * k, q[2] * k, 0], FR.SUN_DIR * 4);
    if (move) { rest.clear(); for (const [o, t] of this.things) if (t.rest && t.c.distanceToSquared(E) < 1100) rest.set(o, t.sig); /* what lies still is part of the still picture until it stirs */ this.sunId = s.d.id; this.sunAt.copy(E); c.updateProjectionMatrix(); const z = dir.clone().negate(), x = new THREE.Vector3().crossVectors(Math.abs(z.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), z).normalize(), y = new THREE.Vector3().crossVectors(z, x); c.matrixWorld.makeBasis(x, y, z).setPosition(E.clone().addScaledVector(z, 80)); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.scene.children = [...this.level!.casters, ...[...rest.keys()].flatMap((o) => this.things.get(o)!.ms.map((m) => m.mesh))]; this.draw(r, this.sun, 0, this.scene, c); this.scene.children = this.level!.casters; }
    const near = movers.filter((m) => m.c.distanceToSquared(E) < 700 && !(!m.man && rest.has(m.o ?? m.mesh))); let sig = ''; if (this.thrift) for (const m of near) { const how = m.rev ?? (m.man || (m.mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh ? `${this.tick}` : m.sig!); /* further off, he is asked every fourth frame, or every twelfth */ let q = this.sunMen.get(m.mesh.id); if (!q) this.sunMen.set(m.mesh.id, (q = [this.tick, how])); else if (m.rev === undefined || this.tick % (m.c.distanceToSquared(E) > 144 ? 12 : 4) === 0 || m.c.distanceToSquared(E) < 40) q[1] = how; sig += `${m.mesh.id}:${q[1]};`; }
    if (move || !this.thrift || sig !== this.sunSig) { this.sunSig = sig; this.solo.children = near.map((m) => m.mesh); this.draw(r, this.sun, 1, this.solo, c); } new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).toArray(data, FR.SUN_M0 * 4);
  }
  /** Torches: shadow maps drawn every frame, walls and people alike. */
  private torchM = [0, 1, 2, 3].map(() => ({ m: new THREE.Matrix4(), tick: -9 }));
  torches(r: THREE.WebGPURenderer, data: Float32Array, movers: Mover[]) {
    const lit = G.uSpotCol.value.filter((q: THREE.Color) => q.r + q.g + q.b > 0).length;
    for (let i = 0; i < 4; i++) {
      const o = (FR.SPOTS + i * FR.SPOT_STRIDE) * 4, on = i < 3 && (col.copy(G.uSpotCol.value[i]), col.r + col.g + col.b > 0); if (!on) { data.fill(0, o, o + 32); continue; }
      const p = G.uSpotPos.value[i], d = G.uSpotDir.value[i], k = G.uSpotCone.value[i], c = this.cam, far = k.z, half = Math.acos(k.x) + 0.03, t = Math.tan(half) * 0.05; c.projectionMatrix.makePerspective(-t, t, t, -t, 0.05, far, THREE.WebGPUCoordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); const z = d.clone().negate(), x = new THREE.Vector3().crossVectors(Math.abs(z.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), z).normalize(), y = new THREE.Vector3().crossVectors(z, x); c.matrixWorld.makeBasis(x, y, z).setPosition(p); c.matrixWorldInverse.copy(c.matrixWorld).invert();
      const keep = this.torchM[i]; if (lit < 2 || (this.tick + i) % 2 === 0 || this.tick - keep.tick > 2) { const near = movers.filter((m) => m.c.distanceTo(p) < far + m.r); this.solo.children = [...this.level!.casters, ...near.map((m) => m.mesh)]; this.draw(r, this.torch, i, this.solo, c); keep.tick = this.tick; keep.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); } const B = 11; data.set([p.x, p.y, p.z, 0, flashPow(col.r) * B, flashPow(col.g) * B, flashPow(col.b) * B, far, d.x, d.y, d.z, k.x], o); keep.m.toArray(data, o + 16);
    }
  }
  dispose() { for (const t of [this.still, this.live, this.torch, this.sun]) t.dispose(); }
}
void quat;
/** Where a lamp shines from: panels a little below the ceiling they are set in, so that they wash it. */
/** Where a bulb really burns: the middle of its glowing glass. The game places some wall lamps against the wall itself, which lights it at a grazing angle and leaves a dark spot. */
const bulbs = new WeakMap<Lamp, [number, number, number]>(), glow = new WeakMap<Lamp, number>();
const bulb = (l: Lamp): [number, number, number] => {
  let q = bulbs.get(l); if (q) return q; q = l.d.pos as [number, number, number]; if (!l.onObj) { return q; } const box = new THREE.Box3(), one = new THREE.Box3(); l.onObj.updateMatrixWorld(true);
  if (l.d.type === 'point') { l.onObj.traverse((o) => { const m = o as unknown as THREE.Mesh, g = ((m.userData.hdPs ?? m.material) as { userData?: { ps?: { glow?: number } } } | undefined)?.userData?.ps?.glow ?? 0; if (!m.isMesh || g <= 0.98) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.union(one.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)); }); if (!box.isEmpty()) { box.getSize(v); glow.set(l, Math.min(0.2, (v.x + v.y + v.z) / 6 * 1.5)); /* the glass around a bulb glows too, which softens its shadows */ } if (!box.isEmpty() && box.getCenter(v).distanceTo(v2.set(...q)) < 0.35) q = v.toArray() as [number, number, number]; }
  bulbs.set(l, q); return q;
};
const spot = (l: Lamp) => { const d = l.d; const p = new THREE.Vector3(...bulb(l)); return d.type === 'area' ? p.addScaledVector(new THREE.Vector3(...(d.dir ?? [0, -1, 0])).normalize(), 0.04) : p; };
