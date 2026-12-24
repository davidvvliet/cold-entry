/** Which lamps are drawn in real time, and their shadow maps. */
import * as THREE from 'three/webgpu';
import type { Lamp, Level } from '../../world/level';
import { G } from '../psmaterial';
import type { HdLevel } from './hdlevel';
import { flashPow } from './light';
import { FR, MAX_LAMPS } from './wgsl';
import { depthTarget, T } from './gpu';

export const AXES: [THREE.Vector3, THREE.Vector3][] = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, -1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]].map((q) => q.map((v) => new THREE.Vector3(...v as [number, number, number])) as [THREE.Vector3, THREE.Vector3]);
const TAN = 1 / 0.9004, DYN = 64, SLOTS = 14;
export interface Mover { mesh: THREE.Mesh; c: THREE.Vector3; r: number }
interface Slot { lamp: Lamp | null; drawn: boolean; mask: number; w: number; used: number }
const col = new THREE.Color(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), quat = new THREE.Quaternion();
export const depthMat = (() => { const m = new THREE.NodeMaterial(); m.name = 'shadow'; m.side = THREE.DoubleSide; m.fragmentNode = T.vec4(0); m.lights = false; m.fog = false; return m; })();

export class Lamps {
  still = depthTarget(512, 512, SLOTS * 6); live = depthTarget(512, 512, DYN); torch = depthTarget(1024, 1024, 4); sun = depthTarget(2048, 2048, 2);
  private slots: Slot[] = Array.from({ length: SLOTS }, () => ({ lamp: null, drawn: false, mask: 63, w: 0, used: 0 })); private cam = new THREE.PerspectiveCamera(); private ortho = new THREE.OrthographicCamera(-28, 28, 28, -28, 0.1, 160); private scene = new THREE.Scene(); private solo = new THREE.Scene(); max = 10; shadowDraws = 0;
  private level: HdLevel | null = null; private clear = new Map<Lamp, number>(); private tick = 0; live_ = new Map<string, number>(); private sunAt = new THREE.Vector3(1e9, 0, 0); private sunId = '';
  constructor() { this.cam.coordinateSystem = this.ortho.coordinateSystem = THREE.WebGPUCoordinateSystem; this.cam.matrixAutoUpdate = this.ortho.matrixAutoUpdate = false; for (const s of [this.scene, this.solo]) { s.matrixWorldAutoUpdate = false; s.overrideMaterial = depthMat; } }
  setLevel(l: HdLevel) { this.level = l; for (const s of this.slots) { s.lamp = null; s.drawn = false; s.w = 0; } this.clear.clear(); this.live_.clear(); this.sunId = ''; this.views.clear(); this.scene.children = l.casters; }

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
    this.live_.clear(); const act: { s: Slot; i: number }[] = [];
    this.slots.forEach((s, i) => {
      const l = s.lamp; if (!l) return; const on = want.has(l), off = !l.on && !(l.d.flash && flash); if (!s.drawn && on) { this.still_(r, s, i); s.drawn = true; } s.w = off ? 0 : cut ? (on ? 1 : 0) : Math.max(0, Math.min(1, s.w + (on && s.drawn ? dt : -dt) * 3)); if (s.w > 0) { s.used = this.tick; this.live_.set(l.d.id, s.w); act.push({ s, i }); }
    });
    act.sort((a, b) => b.s.lamp!.d.power - a.s.lamp!.d.power); if (act.length > MAX_LAMPS) act.length = MAX_LAMPS; this.dropped = 0;
    act.forEach(({ s, i }, n) => {
      const d = s.lamp!.d, o = (FR.LAMPS + n * FR.LAMP_STRIDE) * 4, dir = new THREE.Vector3(...(d.dir ?? [0, -1, 0])).normalize(), type = d.type === 'spot' ? 1 : d.type === 'area' ? 2 : 0, far = Math.min(d.range ?? 40, 40), k = d.power * ex * s.w, c = d.flash ? [flashPow(fl.r), flashPow(fl.g), flashPow(fl.b)] : d.color;
      data.set([...bulb(s.lamp!), type, c[0] * k, c[1] * k, c[2] * k, d.range ?? 40, dir.x, dir.y, dir.z, Math.cos((d.angle ?? 45) * Math.PI / 180)], o); const [w, h] = d.size ?? [0, 0], t = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(dir).normalize(), b = new THREE.Vector3().crossVectors(dir, t).normalize(); t.multiplyScalar(w / 2); b.multiplyScalar(h / 2); if (type === 2) { data[o] += dir.x * 0.04; data[o + 1] += dir.y * 0.04; data[o + 2] += dir.z * 0.04; }
      data.set([t.x, t.y, t.z, Math.cos((d.angle ?? 45) * 0.6 * Math.PI / 180), b.x, b.y, b.z, Math.max(d.radius ?? 0.05, glow.get(s.lamp!) ?? 0)], o + 12); const lay = [-1, -1, -1, -1, -1, -1, -1, -1]; this.moving(r, spot(s.lamp!), far, s.mask, movers, lay, s.lamp!); data.set([i * 6, far, s.mask, 0, ...lay], o + 20);
    });
    data[FR.COUNTS * 4] = act.length; this.doSun(r, data, E, movers, flash);
  }
  private still_(r: THREE.WebGPURenderer, s: Slot, i: number) {
    const d = s.lamp!.d, p = spot(s.lamp!), far = Math.min(d.range ?? 40, 40), dir = new THREE.Vector3(...(d.dir ?? [0, -1, 0])).normalize(); s.mask = 0;
    for (let f = 0; f < 6; f++) { const a = AXES[f][0].dot(dir); if ((d.type === 'area' && a < -0.9) || (d.type === 'spot' && a < Math.cos(Math.min(Math.PI, (d.angle ?? 45) * Math.PI / 180 + 0.96)))) continue; s.mask |= 1 << f; this.draw(r, this.still, i * 6 + f, this.scene, this.face(p, f, far)); }
  }
  /** Shadows of what can move: people, doors, things lying about. A view is drawn again only when something in it has moved, so most frames draw none for doors and furniture. */
  private at = new THREE.Vector3(); private views = new Map<string, { layer: number; sig: string; used: number }>(); /** views that found no layer; must stay 0, or light shines through shut doors */ dropped = 0;
  private moving(r: THREE.WebGPURenderer, p: THREE.Vector3, far: number, mask: number, movers: Mover[], out: number[], lamp: Lamp) {
    for (let f = 0; f < 6; f++) {
      if (!((mask >> f) & 1)) continue; const [d, u] = AXES[f], x = new THREE.Vector3().crossVectors(d, u), hit = movers.filter((m) => { if (m.mesh.userData.hdLampOf === lamp) return false; const q = v.copy(m.c).sub(p), z = q.dot(d); if (z < -m.r || z > far) return false; const k = m.r * 1.49 + z * TAN; return Math.abs(q.dot(x)) < k && Math.abs(q.dot(u)) < k && q.lengthSq() < 220; });
      if (!hit.length) continue; const key = lamp.index + ':' + f; let w = this.views.get(key);
      if (!w) {
        let layer = -1; if (this.views.size < DYN) { const taken = new Set([...this.views.values()].map((q) => q.layer)); for (let i = 0; i < DYN && layer < 0; i++) if (!taken.has(i)) layer = i; }
        else { let old = '', when = this.tick; for (const [k, q] of this.views) if (q.used < when) { when = q.used; old = k; } if (old) { layer = this.views.get(old)!.layer; this.views.delete(old); } }
        if (layer < 0) { this.dropped++; continue; } this.views.set(key, (w = { layer, sig: '', used: 0 }));
      }
      let sig = ''; for (const m of hit) { const e = m.mesh.matrixWorld.elements; sig += (m.mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh ? 't' + ((this.tick + lamp.index * 3 + f) >> (m.c.distanceToSquared(this.at) > 200 ? 2 : m.c.distanceToSquared(this.at) > 40 ? 1 : 0)) : `${m.mesh.id},${e[0].toFixed(4)},${e[2].toFixed(4)},${e[5].toFixed(4)},${e[12].toFixed(4)},${e[13].toFixed(4)},${e[14].toFixed(4)};`; }
      w.used = this.tick; out[f] = w.layer; if (w.sig === sig) continue; w.sig = sig; this.solo.children = hit.map((m) => m.mesh); this.draw(r, this.live, w.layer, this.solo, this.face(p, f, far));
    }
  }
  private doSun(r: THREE.WebGPURenderer, data: Float32Array, E: THREE.Vector3, movers: Mover[], flash: boolean) {
    const L = this.level!, suns = L.level.lamps.filter((l) => l.d.type === 'sun' && (l.d.flash ? flash : l.on)), s = suns.sort((a, b) => (b.d.flash ? 9 : b.d.power) - (a.d.flash ? 9 : a.d.power))[0]; data.fill(0, FR.SUN_DIR * 4, (FR.SUN_COL + 1) * 4); if (!s) return; this.live_.set(s.d.id, 1);
    const dir = new THREE.Vector3(...s.d.dir!).normalize(), c = this.ortho, move = this.sunId !== s.d.id || this.sunAt.distanceToSquared(E) > 36, fl = G.uFlash.value, k = s.d.power * L.b.exposure, q = s.d.flash ? [flashPow(fl.r), flashPow(fl.g), flashPow(fl.b)] : s.d.color; data.set([-dir.x, -dir.y, -dir.z, 0, q[0] * k, q[1] * k, q[2] * k, 0], FR.SUN_DIR * 4);
    if (move) { this.sunId = s.d.id; this.sunAt.copy(E); c.updateProjectionMatrix(); const z = dir.clone().negate(), x = new THREE.Vector3().crossVectors(Math.abs(z.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), z).normalize(), y = new THREE.Vector3().crossVectors(z, x); c.matrixWorld.makeBasis(x, y, z).setPosition(E.clone().addScaledVector(z, 80)); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.draw(r, this.sun, 0, this.scene, c); }
    const near = movers.filter((m) => m.c.distanceToSquared(E) < 700); this.solo.children = near.map((m) => m.mesh); this.draw(r, this.sun, 1, this.solo, c); new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).toArray(data, FR.SUN_M0 * 4);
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
