import * as THREE from 'three';
import { psMaterial, G, setProbe, type PsMaterial } from './core/psmaterial';
import { MeshBuilder, type Surface } from './core/mesh';
import { toDynamic } from './core/toMesh';
import type { Level } from './world/level';
import type { CharacterModel } from './actors/characterModel';
import { Blood } from './blood';
import { cartridge } from './weapon/guns';

/** Decals, puffs, bouncing cases, snow and rain. All cosmetic. */
export class Fx {
  private decals: { m: THREE.Mesh; t: number }[] = []; private di = 0; private puffs: { m: THREE.Mesh; t: number; life: number; v: THREE.Vector3; grow: number; g: number }[] = [];
  private cases: { m: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; t: number; n: number; heavy: boolean; kind: string; done: ((p: THREE.Vector3, s: Surface) => void) | null }[] = []; private mats = new Map<string, PsMaterial>(); private plane = new THREE.PlaneGeometry(1, 1);
  onBounce: (p: THREE.Vector3, s: Surface, v: number, first: boolean) => void = () => {}; /** a mission may change its wind */ weather: { m: THREE.Points; kind: 'snow' | 'rain'; box: number } | null = null;
  private bleeding: Blood; constructor(private level: Level) { this.bleeding = new Blood(level); level.scene.userData.fx = this; }
  /** A man is hit at `point` by something going along `dir`: what flies, what lands, what soaks into his clothes. `blade`: a stab. `quiet`: nothing in the air. */
  blood(point: THREE.Vector3, dir: THREE.Vector3, part: 'head' | 'torso' | 'limb', model: CharacterModel, opts?: { blade?: boolean; quiet?: boolean }) { this.bleeding.hit(point, dir, part, model, opts); }
  /** The body lying at `p` begins to bleed out on the floor. */
  pool(p: THREE.Vector3) { this.bleeding.pool(p); }
  /** Used pictures and cases wait here for the next: the realistic renderer keeps notes for every mesh it has ever drawn, so a new one per spark would add up. */
  private spare = new Map<string, THREE.Object3D[]>();
  /** What waits for its turn is in no scene, so the level does not find it when it goes. */
  dispose() { for (const l of this.spare.values()) for (const o of l) o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (m.material as THREE.Material).dispose(); }); this.spare.clear(); this.plane.dispose(); for (const m of this.mats.values()) m.dispose(); if (this.weather) (this.weather.m.material as THREE.ShaderMaterial).uniforms.hm.value.dispose(); }
  /** Sparks, puffs and cases for the first burst, made and drawn once before play. */
  stock(): THREE.Object3D[] {
    for (const [k, n, add] of [['spark', 16, true], ['smoke_puff', 8, undefined]] as const) { const mt = psMaterial({ tex: k, blend: !add, add, light: 'dynamic', depthWrite: false, glow: add ? 1 : 0 }); for (let i = this.spare.get(k)?.length ?? 0; i < n; i++) this.keep(k, new THREE.Mesh(this.plane, mt)); }
    for (let i = this.spare.get('case')?.length ?? 0; i < 6; i++) this.keep('case', this.thing('case')); return ['spark', 'smoke_puff', 'case'].flatMap((k) => this.spare.get(k)!);
  }
  private quad(tex: string, mt: THREE.Material) { const m = (this.spare.get(tex)?.pop() as THREE.Mesh | undefined) ?? new THREE.Mesh(this.plane, mt); m.material = mt; m.quaternion.identity(); m.userData = { tex }; return m; }
  private drop(m: THREE.Mesh) { this.level.scene.remove(m); (m.material as THREE.Material).dispose(); this.keep(m.userData.tex, m); }
  private keep(k: string, m: THREE.Object3D) { const l = this.spare.get(k); if (l) l.push(m); else this.spare.set(k, [m]); }
  private mat(k: string, o: Partial<Parameters<typeof psMaterial>[0]>) { let m = this.mats.get(k); if (!m) { m = psMaterial({ tex: k.split('|')[0], ...o }); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; this.mats.set(k, m); } return m; }
  decal(tex: string, p: THREE.Vector3, n: THREE.Vector3, size: number, glow = 0) {
    const mt = this.mat(tex, { blend: true, light: 'dynamic', depthWrite: false }).clone(); Object.assign(mt.uniforms, G); mt.uniforms.uGlow.value = glow; setProbe([mt], this.level.probe(tmp.copy(p).addScaledVector(n, 0.3)));
    const m = this.quad(tex, mt); m.position.copy(p).addScaledVector(n, 0.006); m.quaternion.setFromUnitVectors(Z, n); m.rotateZ(Math.random() * 6.28); m.scale.setScalar(size); m.renderOrder = 1; this.level.scene.add(m);
    if (this.decals.length < 90) this.decals.push({ m, t: 0 }); else { const o = this.decals[this.di]; this.drop(o.m); this.decals[this.di] = { m, t: 0 }; this.di = (this.di + 1) % 90; } return m;
  }
  puff(tex: string, p: THREE.Vector3, v: THREE.Vector3, size: number, life: number, o: { grow?: number; g?: number; op?: number; add?: boolean; glow?: number } = {}) {
    if (this.puffs.length > 60) return; const mt = psMaterial({ tex, blend: !o.add, add: o.add, light: 'dynamic', depthWrite: false, opacity: o.op ?? 0.6, glow: o.glow ?? 0 }); setProbe([mt], this.level.probe(p)); const m = this.quad(tex, mt); m.position.copy(p); m.scale.setScalar(size); m.renderOrder = 3; m.userData.r = Math.random() * 6.28; this.level.scene.add(m); this.puffs.push({ m, t: 0, life, v: v.clone(), grow: o.grow ?? 1.5, g: o.g ?? 0 });
  }
  impact(s: Surface, p: THREE.Vector3, n: THREE.Vector3, /** one of a handful of shot: a small hole */ small = false) {
    if (s === 'flesh') return; const tex = s === 'metal' ? 'bullet_hole_metal' : s === 'wood' ? 'bullet_hole_wood' : s === 'glass' ? 'bullet_hole_glass' : 'bullet_hole_concrete'; if (!['snow', 'water', 'carpet', 'fabric', 'grass', 'dirt'].includes(s)) this.decal(tex, p, n, (s === 'glass' ? 0.16 : 0.07) * (small ? 0.62 : 1));
    for (let i = 0; i < 3; i++) this.puff('smoke_puff', p, tmp.copy(n).multiplyScalar(0.5 + Math.random()).add(rnd(0.35)), 0.07, 0.45 + Math.random() * 0.3, { op: s === 'snow' ? 0.9 : 0.45, grow: 5 });
    if (s === 'metal') for (let i = 0; i < 5; i++) this.puff('spark', p, tmp.copy(n).multiplyScalar(1.5).add(rnd(2.2)), 0.035, 0.22, { add: true, glow: 1, op: 1, g: 9, grow: 0 });
  }
  /** Small thrown or ejected thing that bounces. */
  toss(kind: Tossed, p: THREE.Vector3, v: THREE.Vector3, done: ((p: THREE.Vector3, s: Surface) => void) | null = null) {
    const m = this.spare.get(kind)?.pop() ?? this.thing(kind); m.rotation.set(0, 0, 0); m.position.copy(p); setProbe(m.userData.mats, this.level.probe(p)); this.level.scene.add(m); this.cases.push({ m, v: v.clone(), w: rnd(24), t: 0, n: 0, heavy: kind === 'mag', done, kind }); if (this.cases.length > 40) { const o = this.cases.shift()!; this.level.scene.remove(o.m); this.keep(o.kind, o.m); }
  }
  private thing(kind: Tossed): THREE.Object3D {
    if (kind === 'shell' || kind === 'hull') { const m = cartridge(kind === 'shell'); m.userData.mats = [m.material]; return m; }
    const make = (b: MeshBuilder) => { if (kind === 'mag') b.box('gun_steel#spec0.4', [0.022, 0.12, 0.034], [0, 0, 0], { tess: 9 }); else { b.cyl('brass_case#spec0.9', 0.0049, 0.0049, 0.019, [0, 0, 0], { seg: 7 }); if (kind === 'live') b.sphere('copper_bullet#spec0.6', [0.0045, 0.008, 0.0045], [0, 0.011, 0], { seg: 6, rings: 4 }); } }, b = new MeshBuilder(); make(b); return toDynamic(b, make);
  }
  setWeather(kind: 'snow' | 'rain' | null, density = 1) {
    if (this.weather) { this.level.scene.remove(this.weather.m); this.weather = null; } if (!kind) return; const n = Math.round((kind === 'snow' ? 2600 : 2200) * density), box = kind === 'snow' ? 24 : 20, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = Math.random() * box; a[i * 4 + 1] = Math.random() * box; a[i * 4 + 2] = Math.random() * box; a[i * 4 + 3] = Math.random(); }
    // roofs: a height map of what is under open sky keeps weather outdoors
    const vols = this.level.b.vols, sky = vols.filter((v) => v.air && v.o.sky); const S = 128, lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (const v of sky) { lo[0] = Math.min(lo[0], v.min[0]); lo[1] = Math.min(lo[1], v.min[2]); hi[0] = Math.max(hi[0], v.max[0]); hi[1] = Math.max(hi[1], v.max[2]); }
    const h = new Float32Array(S * S).fill(1e3), o = new THREE.Vector3(), top = Math.max(...sky.map((v) => v.max[1])) - 0.05; if (sky.length) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { o.set(lo[0] + (i + 0.5) / S * (hi[0] - lo[0]), top, lo[1] + (j + 0.5) / S * (hi[1] - lo[1])); if (!this.level.b.isAir([o.x, o.y, o.z])) continue; const r = this.level.physics.soups.move.first(o, DOWN, 300); h[j * S + i] = r ? o.y - r.distance : -1e3; }
    const ht = new THREE.DataTexture(h, S, S, THREE.RedFormat, THREE.FloatType); ht.needsUpdate = true;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: G.uTime, uFlash: G.uFlash, box: { value: box }, hm: { value: ht }, lo: { value: new THREE.Vector4(lo[0], lo[1], hi[0] - lo[0], hi[1] - lo[1]) }, col: { value: new THREE.Color(kind === 'snow' ? 0x8c96a6 : 0x5d6878) }, H: { value: 360 }, wind: { value: new THREE.Vector3(...(kind === 'snow' ? [1.6, -1.7, 0.7] : [1.5, -15, 0.8])) } },
      vertexShader: `attribute vec4 a; uniform float uTime, box, H; uniform vec3 wind; uniform sampler2D hm; uniform vec4 lo; varying float vA; varying float vK; void main(){ vec3 p = a.xyz + wind * uTime * (.75 + a.w * .5); ${kind === 'snow' ? 'p.x += sin(uTime * 1.3 + a.w * 40.) * .35; p.z += cos(uTime * 1.1 + a.w * 70.) * .35;' : ''} p = mod(p - cameraPosition, box) - box * .5 + cameraPosition; float h = texture2D(hm, (p.xz - lo.xy) / lo.zw).r; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float d = -v.z; vA = p.y < h ? 0. : smoothstep(box * .5, box * .3, d) * smoothstep(.2, .7, d); if (vA <= 0.) gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = clamp(${kind === 'snow' ? 'H * .034 * (.5 + a.w)' : 'H * .2'} / d, 1., ${kind === 'snow' ? '7.' : '34.'}); vK = a.w; }`,
      fragmentShader: `uniform vec3 col, uFlash; varying float vA; varying float vK; void main(){ vec2 q = gl_PointCoord - .5; ${kind === 'snow' ? 'if (dot(q,q) > .25) discard; float k = .75;' : 'if (abs(q.x + q.y * .1) > .035) discard; float k = .3 * (1. - abs(q.y) * 2.);'} gl_FragColor = vec4(col * (.7 + vK * .6) + uFlash * .5, vA * k); }` })); m.frustumCulled = false; m.renderOrder = 4; this.level.scene.add(m); this.weather = { m, kind, box };
  }
  update(dt: number, cam: THREE.Camera) {
    for (let i = this.puffs.length - 1; i >= 0; i--) { const p = this.puffs[i]; p.t += dt; const k = p.t / p.life; if (k >= 1) { this.drop(p.m); this.puffs.splice(i, 1); continue; } p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 3); p.m.scale.multiplyScalar(1 + p.grow * dt * (1 - k)); p.m.quaternion.copy(cam.quaternion); p.m.rotateZ(p.m.userData.r); const u = (p.m.material as PsMaterial).uniforms.uOpacity; p.m.userData.o ??= u.value; u.value = p.m.userData.o * (1 - k); }
    for (const c of this.cases) { if (c.t < 0) continue; c.t += dt; c.v.y -= 9.8 * dt; const L = c.v.length() * dt; if (L > 1e-5) { tmp.copy(c.v).normalize(); const h = this.level.physics.ray('bullet', c.m.position, tmp, L + 0.01); if (h) { const s = -c.v.dot(h.normal); c.m.position.copy(h.point).addScaledVector(h.normal, 0.008); c.v.addScaledVector(h.normal, s * 1.35).multiplyScalar(h.surface === 'carpet' || h.surface === 'snow' ? 0.25 : 0.55); c.w.copy(rnd(s * 9)); if (s > 0.35) { this.onBounce(c.m.position, h.surface, s, c.n === 0); } if (h.normal.y > 0.6 && c.n === 0 && c.done) { c.done(c.m.position.clone(), h.surface); c.done = null; } c.n++; if (h.normal.y > 0.6 && c.v.length() < 0.35) { c.t = -1; c.m.rotation.set(Math.PI / 2, 0, Math.random() * 6); } } else c.m.position.addScaledVector(c.v, dt); } c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt; if (c.t > 6) c.t = -1; }
    this.bleeding.update(dt, cam);
    if (this.weather) (this.weather.m.material as THREE.ShaderMaterial).uniforms.H.value = G.uSnap.value.y || 480;
  }
}
/** `shell`, `hull`: the shotgun's, whole and fired */ type Tossed = 'case' | 'live' | 'coin' | 'mag' | 'shell' | 'hull';
const tmp = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0);
const rnd = (k: number) => new THREE.Vector3((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
