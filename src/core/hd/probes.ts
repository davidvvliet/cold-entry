/** What each room looks like from its middle, for reflections. Taken by the engine itself: at loading for the rooms near the player, then a side a frame when lamps change. */
import * as THREE from 'three/webgpu';
import type { Lamp } from '../../world/level';
import type { HdLevel } from './hdlevel';
import { curve } from './bend';
import { FR, MAX_PROBES } from './wgsl';
import type { Vol } from '../../world/builder';
import type { V3 } from '../mesh';
import { Pass, smp, T, target, tex, type N } from './gpu';
import { surfaceLib } from './shade';
import { G } from '../psmaterial';
import { AXES } from './lamps';

export const ENV_LODS = 5; const FACE = 64, ENV = 96, KEEP = 32, TAN = 1 / 0.9004;
interface Room { min: number[]; max: number[]; at: THREE.Vector3; out: boolean; layer: number; /** the lamps it was taken with, '' = never */ seen: string; /** lamps that reach it */ lamps: Lamp[]; used: number; size: number }
export interface Shooter { r: THREE.WebGPURenderer; data: Float32Array; touch(): void; solid: THREE.Object3D[]; /** while a mission is made ready every surface counts as seen, so that each is prepared once for these pictures too. `once`: only that, no picture is kept, since shaders are still being built */ ready?: 'once' | 'all'; mrt: N; repoint(g: THREE.RenderTarget, d: THREE.DepthTexture): void; back(): void; light: Pass }

const gatherFn = /* wgsl */`fn gather(A: texture_2d_array<f32>, s: sampler, uv: vec2f, rough: f32) -> vec4f {
  let q = uv * 2. - 1.; var d = vec3f(q.x, 1. - abs(q.x) - abs(q.y), q.y); if (d.y < 0.) { let k = (1. - abs(d.zx)) * select(vec2f(-1.), vec2f(1.), d.xz >= vec2f(0.)); d.x = k.x; d.z = k.y; } d = normalize(d); let b = basis(d); var o = vec3f(0.); var w = 0.; let n = select(64, 1, rough < .02); let a = rough * rough;
  for (var i = 0; i < n; i++) { let u = (f32(i) + .5) / f32(n); let t = f32(i) * 2.399963; let ct = sqrt((1. - u) / (1. + (a * a - 1.) * u)); let st = sqrt(1. - ct * ct); let h = b * vec3f(cos(t) * st, sin(t) * st, ct); let l = select(reflect(-d, h), d, n == 1); let nl = dot(l, d); if (nl <= 0.) { continue; } let f = faceOf(l); let c = textureSampleLevel(A, s, faceUV(l, f).xy, f, 0.).rgb; o += min(c, vec3f(12.)) * nl; w += nl; }
  return vec4f(o / max(w, 1e-4), 1.);
}`;

export class Probes {
  env = target(ENV, ENV, THREE.HalfFloatType, { name: 'env', layers: KEEP * ENV_LODS }); private faces = target(FACE, FACE, THREE.HalfFloatType, { name: 'faces', layers: 6 }); private g: THREE.RenderTarget; private gd = new THREE.DepthTexture(FACE, FACE, THREE.FloatType); private cam = new THREE.PerspectiveCamera(); private scene = new THREE.Scene(); private gather: Pass; private rough = T.uniform(0);
  private rooms: Room[] = []; /** too small for a picture of their own, but not outdoors either */ private hollows: { min: number[]; max: number[]; bits: number }[] = []; private job: { room: Room; face: number; key: string } | null = null; private stamp = 0; private frame = 0; private calm = 0; shots = 0;
  constructor() {
    this.gd.compareFunction = null as never; this.gd.magFilter = this.gd.minFilter = THREE.NearestFilter; this.g = target(FACE, FACE, THREE.HalfFloatType, { count: 5, depth: this.gd, filter: THREE.NearestFilter, names: ['albedo', 'normal', 'surface', 'light', 'velocity'] }); this.g.textures[0].type = this.g.textures[2].type = THREE.UnsignedByteType; this.g.textures[4].format = THREE.RGFormat;
    this.cam.coordinateSystem = THREE.WebGPUCoordinateSystem; this.cam.matrixAutoUpdate = false; this.scene.matrixWorldAutoUpdate = false; const A = tex(this.faces.texture); this.gather = new Pass('room picture', gatherFn, { A, s: smp(A), uv: T.uv(), rough: this.rough }, { includes: [surfaceLib] });
  }
  /** every surface of this level has been drawn once */ private whole = false;
  setLevel(l: HdLevel) {
    this.job = null; this.whole = false; this.stamp++; const own = (q: Vol) => { const [x, y, z] = [0, 1, 2].map((k) => q.max[k] - q.min[k]); return Math.min(x, z) > 0.8 && y > 0.85 && x * y * z > 3.5; }, v = l.b.vols.filter((q) => q.air && own(q)) /* a crawl space or the side corridor of a coach is a room as well */;
    const open = (p: number[]) => !!l.b.volAt(p as V3)?.o.sky, skies = v.filter((q) => q.o.sky);
    this.hollows = l.b.vols.filter((q) => { if (!q.air || q.o.sky || own(q)) return false; const m = q.min.map((x, k) => (x + q.max[k]) / 2); return l.b.volAt(m as V3) === q && skies.some((s) => m.every((x, k) => x > s.min[k] && x < s.max[k])); }).map((q) => {
      let bits = 0; for (let f = 0; f < 6; f++) { const k = f >> 1, i = (k + 1) % 3, j = (k + 2) % 3; let n = 0; for (const [a, c] of [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) { const p = [0, 0, 0]; p[k] = f & 1 ? q.max[k] + 0.12 : q.min[k] - 0.12; p[i] = q.min[i] + (q.max[i] - q.min[i]) * a; p[j] = q.min[j] + (q.max[j] - q.min[j]) * c; if (open(p)) n++; } if (n > 2) bits |= 1 << f; } return { min: [...q.min], max: [...q.max], bits }; });
    this.rooms = v.map((q) => { const top = q.o.sky ? Math.min(q.max[1], q.min[1] + 12) : q.max[1], min = [...q.min], max = [q.max[0], top, q.max[2]], at = new THREE.Vector3((min[0] + max[0]) / 2, min[1] + Math.min(1.7, (top - min[1]) * 0.6), (min[2] + max[2]) / 2); return { min, max, at: q.o.sky ? this.wide(l, at, min, max) : this.clear(l, at, min, max), out: !!q.o.sky, layer: -1, seen: '', lamps: l.level.lamps.filter((k) => !k.d.flash && k.d.type !== 'sun' && k.d.pos.every((x, i) => x > min[i] - 9 && x < max[i] + 9)), used: 0, size: (max[0] - min[0]) * (max[1] - min[1]) * (max[2] - min[2]) }; });
  }
  /** One picture serves a whole yard or lake, as if everything in it were far away: take it where the view is widest, not beside a rock that would then be mirrored everywhere. */
  private wide(l: HdLevel, at: THREE.Vector3, min: number[], max: number[]) {
    const ph = l.level.physics, d = new THREE.Vector3(), open = (p: THREE.Vector3) => { if (!l.b.isAir([p.x, p.y, p.z])) return -1; let s = 0; for (const [n, up] of [[12, 0.12], [8, 0.5]]) for (let i = 0; i < n; i++) { const a = (i + up) / n * 6.2832; d.set(Math.cos(a), up, Math.sin(a)).normalize(); const h = ph.ray('sight', p, d, 45); s += h && h.t < 45 ? Math.sqrt(h.t / 45) : 1; } return s / 20; };
    let best = at, s = open(at); if (s > 0.95) return at;
    for (let i = 0; i < 60; i++) { const p = new THREE.Vector3(min[0] + (max[0] - min[0]) * (0.12 + 0.76 * ((i * 0.618034) % 1)), at.y, min[2] + (max[2] - min[2]) * (0.12 + 0.76 * ((i * 0.7548777) % 1))), g = ph.ray('move', p.clone().setY(min[1] + 11), new THREE.Vector3(0, -1, 0), 14); if (g) p.y = min[1] + 11 - g.t + 1.7; const q = open(p) - (g && p.y - min[1] > 6 ? 0.3 : 0); if (q > s + 0.02) { s = q; best = p; } } return best;
  }
  /** not inside a pillar or a cupboard */
  private clear(l: HdLevel, at: THREE.Vector3, min: number[], max: number[]) {
    const ph = l.level.physics, open = (p: THREE.Vector3) => { let m = 1e9; for (const [d] of AXES) { const h = ph.ray('sight', p, d, 4); m = Math.min(m, h ? h.t : 4); } return l.b.isAir([p.x, p.y, p.z]) ? m : -1; }; let best = at, s = open(at); if (s > 0.8) return at;
    for (let i = 0; i < 24; i++) { const p = new THREE.Vector3(min[0] + (max[0] - min[0]) * (0.15 + 0.7 * ((i * 0.618) % 1)), at.y, min[2] + (max[2] - min[2]) * (0.15 + 0.7 * ((i * 0.381) % 1))), q = open(p); if (q > s + 0.1) { s = q; best = p; if (s > 1) break; } } return best;
  }
  /** Rooms that matter from here go into the frame data; one side of one stale room is taken again. `all` takes every near room at once. */
  update(s: Shooter, eye: THREE.Vector3, bake: () => void, all: boolean) {
    if (s.ready === 'once') { bake(); if (this.rooms[0]) { this.shoot(s, this.rooms[0].at, 0, this.rooms[0].out); for (let i = 0; i < 2; i++) this.gather.render(s.r, this.env, i); } return true; }
    this.frame++; const z = s.data.subarray(FR.RIGHT * 4 + 8), zl = Math.hypot(z[0], z[2]) || 1, ahead = [eye.x + z[0] / zl * 6, eye.y, eye.z + z[2] / zl * 6]; /* six metres on, where he looks: the room at the end of the corridor counts more than the one behind the wall beside him */ const near = this.rooms.map((r) => { let d = 0; for (let k = 0; k < 3; k++) { const x = eye.getComponent(k); d += (Math.max(0, r.min[k] - x, x - r.max[k]) * (k === 1 ? 3 : 1)) ** 2; /* a room below the floor is two metres off and out of sight: counted like the rest it pushed the far end of the corridor out of the eight, whose ceiling then mirrored the night sky */ } let e = 0; for (let k = 0; k < 3; k++) e += (Math.max(0, r.min[k] - ahead[k], ahead[k] - r.max[k]) * (k === 1 ? 3 : 1)) ** 2; return { r, d: d === 0 ? 0 : 0.3 * Math.sqrt(d) + 0.7 * Math.sqrt(e) }; }).filter((q) => q.d < 30).sort((a, b) => a.d - b.d || a.r.size - b.r.size).slice(0, 12), key = (r: Room) => '=' + r.lamps.map((l) => +l.on).join('');
    for (const q of near) q.r.used = this.frame; let n = all ? 72 : this.frame % 3 ? 0 : 1; const todo = near.filter((q) => q.r.seen !== key(q.r)); let baked = false;
    // the moment the lamps change is dear enough by itself (the light is summed anew, shadows, often something broken): the pictures follow a sixth of a second later
    if (!todo.length && !this.job) this.calm = this.frame; if (!all && !this.job && this.frame - this.calm < 10) n = 0;
    // while a strike or the helicopter lights the sky, a picture would keep that light: it waits, though not for ever; one that cannot wait is taken again afterwards. The blue lamps' faint pulse does not count
    const fl = G.uFlash.value, bright = !curve.on /* there it is the moon beside the line */ && fl.r + fl.g + fl.b > 0.2, lit = bright && this.held < 1200; if (!bright) this.held = 0; else if (todo.length || this.job) { this.held++; if (!all && lit) n = 0; }
    while (n-- > 0) {
      if (!this.job) { const t = todo.shift(); if (!t) break; if (t.r.layer < 0) t.r.layer = this.slot(); this.job = { room: t.r, face: 0, key: key(t.r) }; } if (!baked) { bake(); baked = true; }
      const j = this.job; this.shoot(s, j.room.at, j.face, j.room.out); if (++j.face === 6) { for (let i = 0; i < ENV_LODS; i++) { this.rough.value = i / (ENV_LODS - 1) * 0.9; this.gather.render(s.r, this.env, j.room.layer * ENV_LODS + i); } j.room.seen = lit ? j.key + '!' : j.key; this.job = null; }
    }
    const d = s.data, ok = near.filter((q) => q.r.seen).slice(0, MAX_PROBES).sort((a, b) => a.r.size - b.r.size); d[FR.COUNTS * 4 + 2] = ok.length; ok.forEach(({ r }, i) => { d.set([...r.min, 1, ...r.max, r.out ? 1 : 0, r.at.x, r.at.y, r.at.z, r.layer], (FR.PROBES + i * FR.PROBE_STRIDE) * 4); });
    const far = (h: { min: number[]; max: number[] }) => [0, 1, 2].reduce((t, k) => t + Math.max(0, h.min[k] - eye.getComponent(k), eye.getComponent(k) - h.max[k]) ** 2, 0), hol = this.hollows.map((h) => ({ h, d: far(h) })).sort((a, b) => a.d - b.d).slice(0, FR.HOLLOW_MAX); d.fill(0, FR.HOLLOWS * 4, (FR.HOLLOWS + FR.HOLLOW_MAX * 2) * 4); hol.forEach(({ h }, i) => d.set([...h.min, 1, ...h.max, h.bits], (FR.HOLLOWS + i * 2) * 4)); return baked;
  }
  /** frames a picture has waited for the sky to go dark */ private held = 0;
  private slot() { const used = new Set(this.rooms.map((r) => r.layer)); for (let i = 0; i < KEEP; i++) if (!used.has(i)) return i; const old = this.rooms.filter((r) => r.layer >= 0 && r.used < this.frame).sort((a, b) => a.used - b.used)[0] ?? this.rooms.find((r) => r.layer >= 0)!; const l = old.layer; old.layer = -1; old.seen = ''; return l; }
  private shoot(s: Shooter, p: THREE.Vector3, f: number, out: boolean) {
    const { r, data: d } = s, keep = d.slice(), c = this.cam, [z, u] = AXES[f], near = 0.05, far = out ? 160 : 60, t = TAN * near; c.near = near; c.far = far; c.projectionMatrix.makePerspective(-t, t, t, -t, near, far, THREE.WebGPUCoordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); const x = new THREE.Vector3().crossVectors(z, u).normalize(), y = new THREE.Vector3().crossVectors(x, z); c.matrixWorld.makeBasis(x, y, z.clone().negate()).setPosition(p); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    const vp = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), inv = vp.clone().invert(); for (const k of [FR.VP, FR.PREV_VP, FR.VP_J, FR.GVP, FR.GPREV_VP, FR.GVP_J]) vp.toArray(d, k * 4); inv.toArray(d, FR.INV_VP * 4); inv.toArray(d, FR.GINV_VP * 4);
    d.set([p.x, p.y, p.z], FR.CAM * 4); d.set([FACE, FACE], FR.SIZE * 4); d.set([x.x * TAN, x.y * TAN, x.z * TAN, 0, y.x * TAN, y.y * TAN, y.z * TAN, 0, z.x, z.y, z.z, 0, near, far, 1 / TAN, 0], FR.RIGHT * 4); d.fill(0, FR.COUNTS * 4, FR.COUNTS * 4 + 4); d.fill(0, FR.SUN_COL * 4, FR.SUN_COL * 4 + 4); d.fill(0, FR.PT_COL * 4, FR.PT_COL * 4 + 4); d.fill(0, FR.SPOTS * 4, FR.PROBES * 4); d.fill(0, FR.BEND * 4, FR.BEND * 4 + 8); d[FR.PART * 4] = -1e6; d[FR.MISC * 4] = 1; d[FR.MIRROR * 4 + 3] = 0; s.touch();
    /* the first one draws every surface of the level, the others what lies before the camera: the picture is the same, and there are up to 72 of them */ const few = s.ready === 'all' && this.whole; if (few) for (const o of s.solid) o.frustumCulled = true; this.whole = true;
    this.scene.children = s.solid; r.setMRT(s.mrt); r.setRenderTarget(this.g); r.setClearColor(0, 0); const ac = r.autoClear; r.autoClear = true; r.render(this.scene, c); if (few) for (const o of s.solid) o.frustumCulled = false; r.setMRT(null); r.autoClear = ac; s.repoint(this.g, this.gd); s.light.render(r, this.faces, f); s.back(); d.set(keep); s.touch(); this.shots++;
  }
  dispose() { for (const t of [this.env, this.faces, this.g]) t.dispose(); }
}
