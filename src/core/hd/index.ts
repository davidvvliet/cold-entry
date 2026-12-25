/** The realistic picture. See docs/HD.md. Only ever loaded when the player asks for it. */
import { HdGun } from './gun';
import * as THREE from 'three/webgpu';
import type { Pipeline } from '../pipeline';
import { NotReady, Unsupported, type Quality, type RealView } from '../mode'; import { NOT_YET, released } from '../released';
import { gear, gearAtlas } from '../../actors/charGear';
import { G, psMaterial, type PsInfo, type PsMaterial } from '../psmaterial';
import type { Level } from '../../world/level';
import { HdLevel } from './hdlevel';
import { loadLand } from './land';
import { Arch } from './arch';
import { ownTwins } from './gale';
import { SlatLight, slatLib } from './slats';
import { Still } from './still';
import { Cull } from './cull';
import { BONES } from '../../actors/charRig';
import { HdProps, type PropGroup } from './props';
import { Lamps, type Mover } from './lamps';
import { HdWeather } from './weather';
import { bentBy, curve, putBend, shiftWhole } from './bend';
import { Rings } from './ring';
import { Probes, type Shooter } from './probes';
import { gleams, nextFrame, pass, Twins, type Shared, type Twin, type Ground } from './materials';
import { TextureLibrary } from './textures';
import { FR } from './wgsl';
import type { ViewModel } from '../../weapon/viewmodel';
import type { Fx } from '../../fx';
import { HandMesh } from '../../weapon/hands';
import { Group, thrifty, Pass, smp, T, target, tex, type N } from './gpu';
import { airFn, airPutFn, aoBlurFn, aoFn, downFn, filmFn, focusFn, lightFn, meterFn, resolveFn, ssrFn, upFn } from './passes';
import { surfaceLib } from './shade';
import { loadView, putView, viewLib, type Far } from './view';
import { HdPeople, type HdPerson } from '../../actors/hdPeople';
import { gunMaterial, personMaterial, visorMaterial } from '../../actors/hdPeopleMat';
import { HdGuns } from '../../weapon/hdGuns';
import type { CharacterModel } from '../../actors/characterModel';

const lin = (x: number) => Math.pow(Math.max(0, x), 2.2);
const STEPS: Record<Quality, { px: number; lamps: number; ssr: boolean; air: boolean; ratio: number }> = { high: { px: 1.35e6, lamps: 10, ssr: true, air: true, ratio: 0.67 }, medium: { px: 0.95e6, lamps: 7, ssr: true, air: true, ratio: 0.58 }, low: { px: 0.6e6, lamps: 5, ssr: false, air: true, ratio: 0.5 } };

export async function createRealView(pipe: Pipeline, progress: (f: number, what: string) => void): Promise<RealView> {
  const gpu = (navigator as { gpu?: GPU }).gpu; if (!gpu) throw new Unsupported('The realistic picture needs WebGPU, which this browser does not offer. Staying in classic.');
  const ad = await gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!ad) throw new Unsupported('The realistic picture found no usable graphics chip. Staying in classic.');
  if ((ad as unknown as { info?: { isFallbackAdapter?: boolean } }).info?.isFallbackAdapter || ad.limits.maxTextureDimension2D < 8192) throw new Unsupported('This graphics chip is too slow for the realistic picture. Staying in classic.');
  progress(0.2, 'the realistic picture'); const v = new Real(pipe); await v.open(ad); progress(1, 'the realistic picture'); return v;
}

/** the list three.js keeps of everything it has prepared for drawing */
interface DrawnThings { get(...a: unknown[]): { object: object; dispose(): void }; _renderObjects: Set<{ object: object; dispose(): void }> }
/** uFlash is lightning on Thunder, but the hearth fires in the castle: that mission takes it away from its classic sky, and then the realistic sky and snowfall must not see it either. */
const skyFlashes = (l: Level) => { const s = (l as unknown as { sky: THREE.Mesh | null }).sky; return !s || (s.material as THREE.ShaderMaterial).uniforms.uFlash === G.uFlash; };
class Real implements RealView {
  canvas = document.createElement('canvas'); r!: THREE.WebGPURenderer; lib!: TextureLibrary; twins!: Twins; lamps!: Lamps; private hist!: THREE.RenderTarget[]; private soft!: THREE.RenderTarget; /** follow the machine's speed by drawing fewer pixels; tools switch it off */ dynamic = !new URLSearchParams(location.search).has('manual'); weather!: HdWeather; private sky0: THREE.Object3D | null = null; probes!: Probes; hl: HdLevel | null = null; quality: Quality = 'high'; scale = 1;
  people!: HdPeople; arms!: HdGuns; props!: HdProps; cull!: Cull; private data = new Float32Array(FR.WIDTH * 4); private slats = new SlatLight(); private F!: THREE.DataTexture; private sh!: Shared; private levels = new Map<Level, HdLevel>(); w = 0; h = 0; dw = 0; dh = 0; private frame = 0; private last = 0; private jump = true;
  private g!: THREE.RenderTarget; private gd!: THREE.DepthTexture; private gd2!: THREE.DepthTexture; private hdr!: THREE.RenderTarget; private aoA!: THREE.RenderTarget; private aoB!: THREE.RenderTarget; private air!: THREE.RenderTarget; private ssr!: THREE.RenderTarget; private old!: THREE.RenderTarget; private meter!: THREE.RenderTarget[]; private bl: THREE.RenderTarget[] = [];
  private cam = new THREE.PerspectiveCamera(); private gunCam = new THREE.PerspectiveCamera(); private clean = new THREE.PerspectiveCamera(); private prevVP = new THREE.Matrix4(); private prevGVP = new THREE.Matrix4();
  private p!: Record<string, Pass>; private t!: Record<string, N>; private u!: Record<string, N>; private S = { solid: scene(), decal: scene(), clear: scene(), gun: scene(), gunClear: scene() };
  private gmrt: N; private dmrt: N; private fmrt: N; private downs: Pass[] = []; private ups: Pass[] = []; stats: Record<string, number> = {}; private swaps: { m: THREE.Mesh; mat: THREE.Material | THREE.Material[]; geo: THREE.BufferGeometry; kids: THREE.Object3D[] }[] = []; private blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  constructor(private pipe: Pipeline) {}

  async open(ad: GPUAdapter) {
    const c = this.canvas, main = pipeCanvas(this.pipe); c.style.cssText = main.style.cssText; c.id = 'real'; c.style.position = 'fixed'; c.style.inset = '0'; c.style.width = '100%'; c.style.height = '100%'; c.style.pointerEvents = 'none'; c.style.imageRendering = 'auto'; c.style.display = 'none'; main.after(c);
    const lim = ad.limits as unknown as Record<string, number>, need: Record<string, number> = {}; for (const k of ['maxSampledTexturesPerShaderStage', 'maxSamplersPerShaderStage', 'maxColorAttachmentBytesPerSample', 'maxStorageTexturesPerShaderStage', 'maxBufferSize', 'maxStorageBufferBindingSize', 'maxTextureDimension2D', 'maxTextureArrayLayers']) if (lim[k]) need[k] = lim[k];
    const device = await ad.requestDevice({ requiredFeatures: [...ad.features].filter((f) => WANT.has(f)) as GPUFeatureName[], requiredLimits: need }); void device.lost.then((l) => { if (l.reason !== 'destroyed') { console.warn('graphics device lost:', l.message); this.pipe.setMode('classic'); this.pipe.real = null; c.remove(); } });
    this.r = new THREE.WebGPURenderer({ device, canvas: c, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', } as never);
    const r = this.r; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = true; r.setPixelRatio(1); r.sortObjects = true; (r as unknown as { frameAutoUpdate: boolean }).frameAutoUpdate = false; await r.init(); r.info.autoReset = false; (r.backend as unknown as { compatibilityMode: boolean }).compatibilityMode = false; THREE.ColorManagement.enabled = false;
    if ((r.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend !== true) throw new Unsupported('The realistic picture needs WebGPU, which did not start. Staying in classic.');
    this.F = new THREE.DataTexture(this.data, FR.WIDTH, 1, THREE.RGBAFormat, THREE.FloatType); this.F.magFilter = this.F.minFilter = THREE.NearestFilter; this.F.needsUpdate = true; this.blank.needsUpdate = true; this.lib = new TextureLibrary(r); await this.lib.open(); this.lamps = new Lamps();
    this.probes = new Probes(); const lit = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); lit.magFilter = lit.minFilter = THREE.LinearFilter; lit.needsUpdate = true;
    this.gd = new THREE.DepthTexture(16, 16, THREE.FloatType); this.gd.compareFunction = null as never; this.gd.magFilter = this.gd.minFilter = THREE.NearestFilter;
    this.gd2 = this.gd.clone();
    this.sh = { roof: tex(NOROOF), F: this.F, lit: tex(lit), dir: tex(lit), shS: tex(this.lamps.still.depthTexture!), shD: tex(this.lamps.live.depthTexture!), torch: tex(this.lamps.torch.depthTexture!), sun: tex(this.lamps.sun.depthTexture!), env: tex(this.probes.env.texture), depth: tex(this.gd), depthCopy: tex(this.gd2), gA: tex(this.blank), gN: tex(this.blank), gM: tex(this.blank) }; this.twins = new Twins(this.lib, this.sh); this.gun = new HdGun(this.lib, this.sh, (t) => this.r.initTexture(t)); this.weather = new HdWeather(this.sh); this.people = new HdPeople((f, c) => this.lib.load(f, c), (n, m) => m ? personMaterial(this.sh, m, () => this.frame) : visorMaterial(this.sh)); await this.people.open(); this.arms = new HdGuns((f, c) => this.lib.load(f, c), (_, m) => gunMaterial(this.sh, m, () => this.frame)); await this.arms.open(); this.props = new HdProps(this.lib, this.sh, this.twins); await this.props.open();
    this.group = new Group(device); thrifty(this.r); this.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)); this.make();
  }
  private build() {
    const { w, h } = this, H = THREE.HalfFloatType; for (const t of [this.g, this.hdr, this.lightRT, this.reactRT, this.aoA, this.aoB, this.air, this.ssr, this.old, ...this.bl]) t?.dispose(); this.gd.dispose(); this.gd2.dispose(); const deep = () => { const q = new THREE.DepthTexture(w, h, THREE.FloatType); q.compareFunction = null as never; q.magFilter = q.minFilter = THREE.NearestFilter; return q; }; this.gd = deep(); this.gd2 = deep(); this.sh.depth.value = this.gd; this.sh.depthCopy.value = this.gd2; /* new ones, never resized: a resized one sometimes kept its old size on the graphics chip */ const hw = w >> 1, hh = h >> 1;
    this.g = target(w, h, H, { count: 5, depth: this.gd, filter: THREE.NearestFilter, names: ['albedo', 'normal', 'surface', 'light', 'velocity'] }); this.g.textures[0].type = this.g.textures[2].type = THREE.UnsignedByteType; this.g.textures[4].format = THREE.RGFormat;
    this.sh.gA.value = this.g.textures[0]; this.sh.gN.value = this.g.textures[1]; this.sh.gM.value = this.g.textures[2]; this.hdr = target(w, h, H, { count: 2, depth: this.gd, names: ['hdr', 'react'] }); this.lightRT = target(w, h, H, { name: 'hdr' }); this.reactRT = target(w, h, THREE.UnsignedByteType, { format: THREE.RedFormat, name: 'react' }); this.hdr.textures[0] = this.lightRT.texture; this.hdr.textures[1] = this.reactRT.texture; for (const t of [this.lightRT, this.reactRT, this.g, this.hdr]) this.r.initRenderTarget(t); const sized = this.hist?.[0].width === this.dw && this.hist[0].height === this.dh; if (!sized) { for (const q of [...(this.hist ?? []), this.soft]) q?.dispose(); this.hist = [0, 1].map(() => target(this.dw, this.dh, H, { name: 'picture' })); this.soft = target(this.dw, this.dh, H); this.jump = true; } this.old = target(hw, hh, H); this.aoA = target(hw, hh, H, { format: THREE.RedFormat }); this.aoB = target(hw, hh, H, { format: THREE.RedFormat }); this.ssr = target(hw, hh, H); this.air = target(w >> 2, h >> 2, H); this.bl = []; let bw = this.dw >> 1, bh = this.dh >> 1; for (let i = 0; i < 6; i++) { this.bl.push(target(Math.max(2, bw), Math.max(2, bh), H)); bw >>= 1; bh >>= 1; }
  }
  private make() {
    const { F } = this, f = tex(F), px = T.screenCoordinate.xy, s = this.sh; this.cull = new Cull(s.depth, px); const lib = [surfaceLib, bentBy], blank = this.blank; this.meter ??= [target(1, 1, THREE.HalfFloatType), target(1, 1, THREE.HalfFloatType)];
    const t = this.t = { gA: tex(this.g.textures[0]), gN: tex(this.g.textures[1]), gM: tex(this.g.textures[2]), gL: tex(this.g.textures[3]), aoA: tex(this.aoA.texture), aoB: tex(this.aoB.texture), ssr: tex(blank), air: tex(this.air.texture), old: tex(this.old.texture), hdr: tex(this.lightRT.texture), out: tex(blank), last: tex(blank), react: tex(this.reactRT.texture), vel: tex(this.g.textures[4]), ex: tex(this.meter[0].texture), exOld: tex(this.meter[1].texture), bloom: tex(this.bl[0].texture) } as Record<string, N>;
    const u = this.u = { dt: T.uniform(0.016), reset: T.uniform(1), night: T.uniform(1), p0: T.uniform(new THREE.Vector4()), tint: T.uniform(new THREE.Vector4(1, 1, 1, 1)), lift: T.uniform(new THREE.Vector4()), jit: T.uniform(new THREE.Vector4()), foc: T.uniform(new THREE.Vector4()), foc2: T.uniform(new THREE.Vector4()), p1: T.uniform(new THREE.Vector4()), time: T.uniform(0) } as Record<string, N>, Ls = smp(s.lit);
    this.p = {
      ao: new Pass('occlusion', aoFn, { F: f, dep: s.depth, nor: t.gN, px }), aoBlur: new Pass('occlusion blur', aoBlurFn, { F: f, A: t.aoA, dep: s.depth, px }),
      ssr: new Pass('mirror', ssrFn, { F: f, dep: s.depth, gN: t.gN, gM: t.gM, last: t.old, Ls, px }),
      light: new Pass('light', lightFn, { F: f, gA: t.gA, gN: t.gN, gM: t.gM, gL: t.gL, dep: s.depth, shS: s.shS, shD: s.shD, shT: s.torch, shU: s.sun, aoT: t.aoB, ssT: t.ssr, E: s.env, View: this.farTex, Ls, px }, { includes: [...lib, viewLib] }),
      air: new Pass('air', airFn, { F: f, C: s.lit, D: s.dir, dep: s.depth, shS: s.shS, shD: s.shD, shT: s.torch, shU: s.sun, Ls, px }, { includes: [...lib, slatLib] }), airPut: new Pass('air laid on', airPutFn, { F: f, A: t.air, dep: s.depth, px }, { blending: 'over' }),
      copy: new Pass('keep', 'fn keep(A: texture_2d<f32>, s: sampler, uv: vec2f) -> vec4f { return vec4f(clamp(textureSampleLevel(A, s, uv, 0.).rgb, vec3f(0.), vec3f(64.)), 1.); }', { A: t.hdr, s: Ls, uv: T.uv() }),
      meter: new Pass('light meter', meterFn, { F: f, H: t.old, last: t.exOld, Ls, dt: u.dt, reset: u.reset, night: u.night }),
      resolve: new Pass('rebuild', resolveFn, { F: f, H: t.hdr, K: t.react, V: t.vel, dep: s.depth, last: t.last, Ls, uv: T.uv(), jit: u.jit }),
      focus: new Pass('focus', focusFn, { F: f, A: t.out, dep: s.depth, s: Ls, uv: T.uv(), f: u.foc, g: u.foc2 }),
      film: new Pass('film', filmFn, { A: t.out, B: t.bloom, ex: t.ex, s: Ls, uv: T.uv(), px, p0: u.p0, tint: u.tint, lift: u.lift, p1: u.p1, time: u.time }),
    };
    this.t.dn = this.bl.map((_, i) => tex(i ? this.bl[i - 1].texture : blank)); this.t.un = this.bl.map((b) => tex(b.texture)); this.downs = this.bl.map((_, i) => new Pass('bloom down', downFn, { A: this.t.dn[i], s: Ls, px, first: T.float(i ? 0 : 1), ex: t.ex })); this.ups = this.bl.slice(1).map((_, i) => new Pass('bloom up', upFn, { A: this.t.un[i + 1], s: Ls, px, k: T.float(0.75) }, { blending: 'add' }));
    const keep = new THREE.BlendMode(THREE.CustomBlending), over = new THREE.BlendMode(THREE.CustomBlending), laid = new THREE.BlendMode(THREE.CustomBlending), most = new THREE.BlendMode(THREE.CustomBlending); keep.blendSrc = THREE.ZeroFactor; keep.blendDst = THREE.OneFactor; keep.blendSrcAlpha = THREE.ZeroFactor; keep.blendDstAlpha = THREE.OneFactor; over.blendSrc = THREE.SrcAlphaFactor; over.blendDst = THREE.OneMinusSrcAlphaFactor; over.blendSrcAlpha = THREE.ZeroFactor; over.blendDstAlpha = THREE.OneFactor; laid.blendSrc = THREE.OneFactor; laid.blendDst = THREE.SrcAlphaFactor; laid.blendSrcAlpha = THREE.ZeroFactor; laid.blendDstAlpha = THREE.OneFactor; most.blendSrc = THREE.OneFactor; most.blendDst = THREE.OneFactor; most.blendEquation = THREE.MaxEquation;
    const zero = T.vec4(0); this.gmrt = T.mrt({ albedo: zero, normal: zero, surface: zero, light: zero, velocity: zero }); for (const k of ['albedo', 'normal', 'surface', 'light', 'velocity']) this.gmrt.setBlendMode(k, new THREE.BlendMode(THREE.NoBlending));
    this.dmrt = T.mrt({ albedo: zero, normal: zero, surface: zero, light: zero, velocity: zero }); this.dmrt.setBlendMode('albedo', over).setBlendMode('normal', over).setBlendMode('surface', over).setBlendMode('light', keep).setBlendMode('velocity', keep); this.fmrt = T.mrt({ hdr: zero, react: zero }); this.fmrt.setBlendMode('hdr', laid).setBlendMode('react', most);
  }
  private aim() { const t = this.t; t.gA.value = this.g.textures[0]; t.gN.value = this.g.textures[1]; t.gM.value = this.g.textures[2]; t.gL.value = this.g.textures[3]; t.aoA.value = this.aoA.texture; t.aoB.value = this.aoB.texture; t.air.value = this.air.texture; t.old.value = this.old.texture; t.hdr.value = this.lightRT.texture; t.react.value = this.reactRT.texture; t.vel.value = this.g.textures[4]; t.bloom.value = this.bl[0].texture; this.bl.forEach((b, i) => { (t.un as N[])[i].value = b.texture; if (i) (t.dn as N[])[i].value = this.bl[i - 1].texture; }); }
  resize(W: number, H: number, dpr: number) {
    if (!this.r) return; const st = STEPS[this.quality], full = W * dpr * H * dpr, k = Math.min(1, Math.sqrt(3.7e6 / full)); this.dw = Math.max(16, Math.round(W * dpr * k)); this.dh = Math.max(16, Math.round(H * dpr * k)); const q = Math.min(st.ratio, Math.sqrt(st.px / (this.dw * this.dh))) * this.scale; const w = Math.max(16, Math.round(this.dw * q) & ~7), h = Math.max(16, Math.round(this.dh * q) & ~7); this.r.setSize(this.dw, this.dh, false); this.w = w; this.h = h;
    this.build(); if (this.t) this.aim();
  }
  /** Drawn size follows the refreshes that are missed: a small step down after several close together, up again after a calm while. How long the chip takes only tells whether it is to blame, for a chip with time to spare runs slower and looks busier than it is. A larger size that did not hold is tried again later and later. History is kept, so the change is not seen. */
  private busy = false; private took = 10; private seen = 0; private gaps = new Uint8Array(120); private frames = 0; private missed = 0; private calm = 0; private rose = -1e9; private wait = 300;
  readonly tidy = new Tidy(this.stats);
  private pace() {
    if (!this.dynamic) return; const now = performance.now(), frame = Number(document.timeline.currentTime), gap = frame - this.seen; this.seen = frame; /* the frame's own time: the moment of this call wanders by milliseconds, and that would count as refreshes missed */
    if (!this.busy) { this.busy = true; void (this.r.backend as unknown as { device: GPUDevice }).device.queue.onSubmittedWorkDone().then(() => { this.busy = false; this.took += (Math.min(60, performance.now() - now) - this.took) * 0.08; }); }
    if (gap > 250) { this.settle(); return; } /* paused, or another window was in front */ if (++this.frames < 12) return; // a change of size costs a little itself
    const k = this.frames % 120, late = gap > 21 ? 1 : 0; this.missed += late - this.gaps[k]; this.gaps[k] = late; this.calm = late ? Math.max(0, this.calm - 60) : this.calm + 1; const i = SCALES.indexOf(this.scale); let to = i;
    if (this.missed >= 4 /* within two seconds: at six in one second it hovered for minutes at two or three missed every second */ && this.took > 11 && i < SCALES.length - 1) { to = Math.min(SCALES.length - 1, i + (this.frames < 30 && this.took > 20 ? 2 : 1) /* nearly every one missed: far off */); this.wait = this.frames < 900 && this.rose > -1e8 ? Math.min(7200, this.wait * 2) : 300; this.rose = -1e9; }
    else if (this.calm > this.wait && i > 0) { to = i - 1; this.rose = now; }
    if (to !== i) { this.scale = SCALES[to]; this.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)); this.settle(); }
  }
  /** Something else is using the graphics chip as well (or it is too weak): before the picture is drawn smaller still, what hardly anyone sees goes: half the steps through the air, in mirror images and in the dark of corners, and the shadows of the weakest lamps. */
  get thrift() { return this.forced ?? this.scale <= SHARED; } /** for tests */ forced: boolean | null = null;
  private settle() { this.frames = this.missed = this.calm = 0; this.gaps.fill(0); }
  hidden() { HandMesh.wake(); }
  setQuality(q: Quality) { if (q === this.quality) return; this.quality = q; this.scale = 1; this.settle(); this.wait = 300; this.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)); }
  cut() { this.jump = true; }

  async prepare(world: THREE.Scene, view: THREE.Scene | undefined, progress: (f: number, what: string) => void) {
    const lv = world.userData.level as Level | undefined, breath = () => new Promise((r) => setTimeout(r, 0)); progress(0, 'finer geometry'); this.tidy.ready = false; this.gun.asleep = true; await breath(); if (lv && !released(lv.name)) throw new NotReady(NOT_YET);
    curve.on = !!lv?.skyDef?.curved; this.rings.keep(world); if (lv) this.lib.mission = this.props.mission = this.people.mission = lv.name; if (lv?.source) { let h = this.levels.get(lv); if (!h) { const [land, arch, far] = await Promise.all([loadLand(lv.name), Arch.load(lv.name, this.lib), this.fars.has(lv.name) ? this.fars.get(lv.name)! : loadView(lv.name, this.lib)]); for (const [k, q] of this.fars) if (k !== lv.name) { q?.tex.dispose(); this.fars.delete(k); } this.fars.set(lv.name, far); do h = new HdLevel(lv, this.props, land, arch); while (!await h.build(breath)); for (const [k, q] of this.levels) if (k !== lv) { q.dispose(); this.levels.delete(k); } this.levels.set(lv, h); for (const m of h.meshes) { if (m.key === 'arch') { m.mesh.material = arch!.material(m.mesh.userData.arch as number, this.sh); m.mesh.userData.hdWay = 'solid'; continue; } const t = this.twins.get(parse(m.key), true); m.mesh.material = t.mat; m.mesh.userData.hdWay = t.way; const sc = parse(m.key).scroll; m.mesh.userData.hdStill = !sc || (!sc[0] && !sc[1]); } } if (this.hl !== h) { /* lists that are written over from the front keep the last mission's things behind their end, and through one of them the whole mission */ this.restore(); this.swaps.length = this.pool.length = this.movers.length = 0; HandMesh.forget(); this.people.forget(); for (const g of this.loose) for (const l of g.lods) for (const q of l) { q.mesh.geometry.dispose(); q.mesh.dispose(); } this.loose.length = 0; /* only now that everything is drawn anew: their shapes share buffers with what stands still */ } const vm = view?.userData.vm as ViewModel | undefined; if (vm && this.vm !== vm) { this.vm?.dispose(); this.vm = vm; } this.hl = h; this.lamps.setLevel(h); this.probes.setLevel(h); this.sh.lit.value = h.light.color; this.sh.dir.value = h.light.way; } else this.hl = null;
    const rare = this.rare(world, view), hidden: THREE.Object3D[] = []; for (const q of [world, view]) q?.traverse((o) => { if (!o.visible) { o.visible = true; hidden.push(o); } }); this.collect(world, view, undefined); this.restore(); for (const o of hidden) o.visible = false; world.remove(rare); progress(0.3, 'surfaces'); await this.twins.settle((f) => progress(0.3 + f * 0.5, 'surfaces')); await this.props.settle(); if (view) await this.gun.load(); const guns: string[] = [], who: CharacterModel[] = []; world.traverse((o) => { const m = o.userData.person as CharacterModel | undefined; if (m) who.push(m); if (o.name.startsWith('gun:')) guns.push(o.name.slice(4)); }); const crowds: THREE.InstancedMesh[] = []; world.traverse((o) => { if (o.userData.crowd) crowds.push(o as THREE.InstancedMesh); }); await Promise.all([...crowds.map((o) => this.people.muster(o)), this.people.fetch(who), this.arms.fetch(guns), view ? this.gun.fetch(guns, view) : null]); /* before warm(): his captured gun must not be prepared in the middle of play */ progress(0.85, 'shaders'); await breath(); this.warm(world, view); progress(0.95, 'shaders'); await (this.r.backend as unknown as { device: GPUDevice }).device.queue.onSubmittedWorkDone(); await this.tidy.now(); this.jump = true; this.gun.asleep = false;
  }
  /** One frame with everything in it, seen or not, plus the things that only appear in a fight, so that nothing is compiled in the middle of play. Drawn black. */
  private free: THREE.Object3D[] = []; private warmed = new WeakSet<THREE.Scene>(); private extras: THREE.Group | null = null;
  /** things this mission can move or switch: they go with it */ private loose: PropGroup[] = []; private vm: ViewModel | null = null;
  private spares: { name: string; o: Record<string, unknown>; g: PropGroup }[] = [];
  /** A prop the mission puts in during play, if one like it was made ready. */
  private spare(name: string, o: Record<string, unknown> | undefined): PropGroup | null { const i = this.spares.findIndex((s) => s.name === name && JSON.stringify(s.o) === JSON.stringify(o)); if (i < 0) return null; const [s] = this.spares.splice(i, 1); for (const l of s.g.lods) for (const q of l) delete q.mesh.userData.was, delete q.mesh.userData.now; /* it has not moved here from anywhere */ return s.g; }
  /** What only comes up in play or in a fight, put into the world to be drawn once beforehand. Its pictures have to be asked for before the others are waited for, or they arrive too late and go to the graphics card in the middle of a shot. */
  private always = 0; private rare(world: THREE.Scene, view: THREE.Scene | undefined): THREE.Group {
    const first = !this.extras, add = (this.extras ??= new THREE.Group()), quad = new THREE.PlaneGeometry(0.01, 0.01); if (!first) add.children.length = this.always;
    if (first) for (const [tex, o, off] of [...['blood_spray', 'blood_pool', 'shadow_blob', 'bullet_hole_metal', 'bullet_hole_wood', 'bullet_hole_glass', 'bullet_hole_concrete'].map((t) => [t, { blend: true, depthWrite: false }, true] as const), ['blood_spray', { blend: true, depthWrite: false }, false] as const, ['smoke_puff', { blend: true, depthWrite: false }, false] as const, ['spark', { add: true, depthWrite: false }, false] as const, ['gun_steel', { spec: 0.4 }, false] as const, ['brass_case', { spec: 0.9 }, false] as const, ['copper_bullet', { spec: 0.6 }, false] as const]) { const m = psMaterial({ tex, light: 'dynamic', ...o }); m.polygonOffset = off; add.add(new THREE.Mesh(quad, m as unknown as THREE.Material)); }
    if (first) add.add(new THREE.Mesh(gear('board'), psMaterial({ tex: gearAtlas(), spec: 0.35 }) as unknown as THREE.Material)); /* what people take into their hands: made when they take it */
    this.always = add.children.length; const smoke = (view?.userData.vm as ViewModel | undefined)?.smokeMat, puff = smoke && new THREE.Mesh(quad, smoke as unknown as THREE.Material); if (puff) add.add(puff);
    (view?.userData.vm as ViewModel | undefined)?.stock(); const once: THREE.Object3D[] = [...(world.userData.fx as Fx | undefined)?.stock() ?? []]; /* what comes up in play, drawn once beforehand: the first drawing of a mesh takes about a millisecond */
    for (const [name, o, n] of LATER[(world.userData.level as Level | undefined)?.name.slice(0, 2) ?? ''] ?? []) for (let i = this.spares.filter((s) => s.name === name && s.o === o).length; i < n; i++) { const g = this.props.loose(name, o); if (g) this.spares.push({ name, o, g }); }
    for (const s of this.spares) { const q = new THREE.Object3D(); q.userData = { prop: s, hdProp: s.g }; once.push(q); } if (once.length) add.add(...once);
    world.add(add); return add;
  }
  private warm(world: THREE.Scene, view: THREE.Scene | undefined) {
    if (this.warmed.has(world)) return; this.free.length = 0; this.warmed.add(world); const was: [THREE.Object3D, boolean, boolean][] = [], rare = this.rare(world, view), fade = this.pipe.fade, dyn = this.dynamic; this.dynamic = false;
    for (const s of [world, view]) s?.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); for (const m of this.hl?.meshes ?? []) { was.push([m.mesh, m.mesh.visible, m.mesh.frustumCulled]); m.mesh.frustumCulled = false; }
    const a = new THREE.PerspectiveCamera(65, 16 / 9, 0.05, 200), b = new THREE.PerspectiveCamera(31, 16 / 9, 0.02, 10); a.updateMatrixWorld(); b.updateMatrixWorld();
    const objs = (this.r as unknown as { _objects: DrawnThings })._objects, used = new Set<object>(), get = objs.get; objs.get = function (...a) { const q = get.apply(this, a); used.add(q); return q; };
    try { this.warming = true; this.pipe.fade = 0; this.jump = true; for (this.size = 0; this.size < 3; this.size++) this.render(world, a, view, b); } finally { objs.get = get; this.warming = false; this.size = -1; for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } for (const o of this.free) o.frustumCulled = true; world.remove(rare); rare.children.length = this.always; this.pipe.fade = fade; this.dynamic = dyn; }
    // three.js keeps what it prepared for each mesh as long as the mesh's material lives, and ours are shared by all missions: the last mission would stay in memory for ever, 300 MB of script and more. Everything of this one has just been drawn, so whatever was not is left over. The full-screen passes are few and stay
    for (const q of [...objs._renderObjects]) if (!used.has(q) && !(q.object as { isQuadMesh?: boolean }).isQuadMesh) q.dispose();
  }

  /** while warming up: the size every prop is drawn in, whatever the distance */ private size = -1; private lod(g: PropGroup, d: number) { return this.size < 0 ? HdLevel.lod(g, d) : g.lods[Math.min(g.lods.length - 1, this.size)] ?? []; }
  private rings = new Rings(); private still = new Still(); private view = new THREE.Matrix4(); private warming = false;
  /** 1: the eye opens in the dark; 0: it stays as in the light, for comparisons. */
  eye = 1; private skyward = true; /** under the open sky, as far as the level knows; between two spaces the last one counts */
  knows(world: THREE.Scene) { return !!this.hl && this.hl.level === world.userData.level; }
  private manBox = new THREE.Box3();
  /** Could he be seen? With room for the steps he took since the depth was read. */
  private manSeen(man: CharacterModel, o: THREE.Object3D) { if (this.warming) return true; const c = man.bounds.center, r = man.bounds.radius + 0.25; this.manBox.min.copy(c).applyMatrix4(o.matrixWorld); this.manBox.max.copy(this.manBox.min).addScalar(r); this.manBox.min.addScalar(-r); return this.cull.sees(this.manBox); }

  // ---- one frame ------------------------------------------------------------------------------------
  private collect(world: THREE.Scene, view: THREE.Scene | undefined, movers: Mover[] | undefined) {
    this.sky0 = null; const S = this.S; for (const k in S) S[k as keyof typeof S].children.length = 0; const hl = this.hl; const C = this.cull, all = this.warming, Q = this.still; Q.begin(this.view, [this.sh.lit.value, this.sh.dir.value, this.sh.roof.value]); if (hl) for (const m of Q.level(hl, (b) => C.sees(b), this.cam.position, S.solid.children, all)) { if (!C.sees(m.mesh.geometry.boundingBox!)) continue; const w = m.mesh.userData.hdWay as string; (w === 'solid' ? S.solid : w === 'decal' ? S.decal : S.clear).children.push(m.mesh); }
    const E = this.cam.position, put = (g: PropGroup, d: number) => { for (const q of this.lod(g, d)) (q.way === 'solid' ? S.solid : q.way === 'decal' ? S.decal : S.clear).children.push(q.mesh); }; if (hl) for (const g of hl.props) if (C.sees(g.box)) { const d = g.c.distanceTo(E), l = this.lod(g, d); if (!Q.prop(l, g.box, S.solid.children, all)) put(g, d); else for (const q of l) if (q.way !== 'solid') (q.way === 'decal' ? S.decal : S.clear).children.push(q.mesh); }
    if (this.lampsOf !== hl) { this.lampsOf = hl; this.lampOf.clear(); if (hl) for (const l of hl.level.lamps) for (const o of [l.onObj, l.offObj]) if (o) this.lampOf.set(o, l); } const lampOf = this.lampOf;
    let bearer: THREE.Object3D | undefined, /** he is behind a wall: he and his gun only cast shadows */ gone = false; const walk = (o: THREE.Object3D, solid: THREE.Scene, decal: THREE.Scene | null, clear: THREE.Scene, lamp: unknown) => {
      if (o.userData.gleams) gleams(o.userData.gleams); if (!o.visible || o.userData.classicOnly) return; if (o.userData.hdTwin && hl) { for (const k of (o.userData.hdTwin as THREE.Object3D).children) { k.matrixWorld.copy(o.matrixWorld); walk(k, solid, decal, clear, lamp); } return; } if (o.userData.hdRing) { const q = this.rings.of(o as THREE.Mesh); if (q) clear.children.push(q); return; } if ((o as THREE.Points).isPoints && ((o as THREE.Points).material as THREE.ShaderMaterial).uniforms?.hm) { this.sky0 = o; return; } if (o.userData.hdOwn) { S.clear.children.push(...ownTwins(o, this.sh, this.quality)); return; } /* a sea, a flare: gale.ts */ lamp ??= lampOf.get(o); const pr = o.userData.prop as { name: string; o?: Record<string, unknown> } | undefined;
      const crowd = o.userData.crowd ? this.people.crowd(o as THREE.InstancedMesh) : null; if (crowd) { crowd.update(E, this.frame, all ? this.size : -1); if (all || (o as THREE.InstancedMesh).count && C.sees(crowd.box)) for (const q of crowd.meshes) if (q.count) solid.children.push(q); return; }
      const man = o.userData.person as CharacterModel | undefined, dressed: HdPerson | null = man ? this.people.dress(man) : null;
      if (dressed) {
        const d = o.matrixWorld.elements; const seen = this.manSeen(man!, o); dressed.pick(this.size < 0 ? Math.hypot(d[12] - E.x, d[13] + 1 - E.y, d[14] - E.z) : this.size * 10, seen); for (const l of [dressed.solid, dressed.clear]) for (const m of l) shiftWhole(m, o.matrixWorld); if (all) for (const l of [dressed.solid, dressed.clear, dressed.shade]) for (const m of l) wide(m.geometry); const old = o.children.find((k) => (k as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh | undefined; if (old) for (const m of [...dressed.solid, ...dressed.clear]) m.userData.hdPs = old.material; /* the light the game gives him */ if (seen) { solid.children.push(...dressed.solid); clear.children.push(...dressed.clear); } else gone = true;
        if (movers) { const r = man!.bounds.radius, rev = +dressed.stirred(); for (const mesh of dressed.shade) this.mover(movers, mesh, r, o, undefined, rev).c.copy(man!.bounds.center).applyMatrix4(o.matrixWorld); }
        bearer = o; for (const k of o.children) if (!(k as THREE.SkinnedMesh).isSkinnedMesh) walk(k, solid, decal, clear, lamp); bearer = undefined; gone = false; return;
      }
      const gun = o.name.startsWith('gun:') ? this.arms.carry(o as THREE.Mesh) : null; // in his hands, on his back or on the floor
      if (gun && view && (!bearer || (bearer.userData.person as CharacterModel).dead)) this.gun.soon(o.name.slice(4));
      if (gun) { const c = GC.setFromMatrixPosition(o.matrixWorld); gun.pick(c.distanceTo(E)); gun.mesh.userData.hdPs = (o as THREE.Mesh).material; shiftWhole(gun.mesh, o.matrixWorld); if (!gone) solid.children.push(gun.mesh); if (movers) this.mover(movers, gun.mesh, 0.6, bearer, o, this.moved(o, c)).c.copy(c); for (const k of o.children) walk(k, solid, decal, clear, lamp); return; }
      if (pr && hl) {
        let g = o.userData.hdProp as PropGroup | 0 | undefined; if (g === undefined) { g = o.userData.hdProp = this.spare(pr.name, pr.o) ?? this.props.loose(pr.name, pr.o) ?? 0; if (g && !this.spares.some((q) => q.g === g)) this.loose.push(g); }
        if (g) {
          const M = o.matrixWorld, at = GC.copy(g.c).applyMatrix4(M);
          for (const q of this.lod(g, at.distanceTo(E))) { const m = q.mesh; const u = m.userData as { was?: THREE.Matrix4; now?: THREE.Matrix4 }; if (u.now && u.was) { u.was.copy(u.now); u.now.copy(M); } else { u.was = M.clone(); u.now = M.clone(); } m.matrixWorld.copy(M); (q.way === 'solid' ? solid : q.way === 'decal' && decal ? decal : clear).children.push(m); if (movers && q.way === 'solid' && !lamp) this.mover(movers, m, g.r, bearer, o).c.copy(at); }
          return;
        }
      }
      const m = o as THREE.Mesh, mt = m.material as PsMaterial | undefined, ps = mt?.userData?.ps as PsInfo | undefined, kids = o.children;
      if (m.isMesh && ps) {
        const skin = !!(m as unknown as THREE.SkinnedMesh).isSkinnedMesh, tw: Twin = this.twins.get(ps, false, mt!.polygonOffset, skin); { let w = this.swaps[this.swapped]; if (!w) this.swaps.push((w = { m, mat: mt!, geo: m.geometry, kids })); else { w.m = m; w.mat = mt!; w.geo = m.geometry; w.kids = kids; } this.swapped++; } m.userData.hdPs = mt; m.userData.hdLampOf = lamp; if (lamp && (ps.glow ?? 0) > 0.98) { m.userData.hdGlow = 9; if ((lamp as { d: { type: string } }).d.type === 'spot') { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.userData.hdHot = m.geometry.boundingSphere; } } const fine = !skin && hl ? (m.userData.hdFine ??= hl.fineOf(m, ps.key) ?? 0) : 0; m.geometry = own(fine || m.geometry); m.material = fine && fine.attributes.pa ? hl!.arch!.material(2, this.sh) : tw.mat; /** many of one kind, moved by the level itself (what runs past a train, what swings in it): their places are not where the mesh stands */ const many = !m.frustumCulled && !!(m as unknown as THREE.InstancedMesh).isInstancedMesh, seen = !hl || solid !== S.solid || many || C.sees(boxOf(m, skin)); if (seen) (tw.way === 'solid' ? solid : tw.way === 'decal' && decal ? decal : clear).children.push(m);
        if (movers && !many && tw.way === 'solid' && !ps.cut && solid === S.solid && !lamp) { const c = GC; let r = 1.25; if (skin) { const q = (m as unknown as THREE.SkinnedMesh).boundingSphere!; c.copy(q.center).applyMatrix4(m.matrixWorld); r = q.radius; } else { m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere(); c.copy(m.geometry.boundingSphere!.center).applyMatrix4(m.matrixWorld); r = m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis(); } this.mover(movers, m, r, bearer).c.copy(c); }
      }
      if (man) bearer = o; for (const k of kids) walk(k, solid, decal, clear, lamp); if (man) bearer = undefined; if (m.isMesh && ps && kids.length) o.children = NONE;
    };
    for (const o of world.children) walk(o, S.solid, S.decal, S.clear, null); if (view) { S.gun.children.push(...this.gun.follow(view)); for (const o of view.children) walk(o, S.gun, null, S.gunClear, null); }
  }
  private group!: Group;
  private restore() { for (let i = 0; i < this.swapped; i++) { const s = this.swaps[i]; s.m.material = s.mat; s.m.geometry = s.geo; s.m.children = s.kids; } this.swapped = 0; }
  private swapped = 0; private lampsOf: HdLevel | null = null; private lampOf = new Map<THREE.Object3D, unknown>(); private pool: Mover[] = []; private movers: Mover[] = []; private steps = new WeakMap<THREE.Object3D, { q: Int32Array; n: number }>();
  /** Writes one more thing that can move into the list; the entries are the ones of the last frame, so they may not be kept. */
  private mover(out: Mover[], mesh: THREE.Mesh, r: number, man?: THREE.Object3D, o?: THREE.Object3D, rev?: number): Mover { let m = this.pool[out.length]; if (!m) this.pool.push((m = { mesh, c: new THREE.Vector3(), r })); m.mesh = mesh; m.r = r; m.man = man; m.o = o; m.rev = rev; m.sig = undefined; out.push(m); return m; }
  /** A gun: another number as soon as it has moved by a centimetre or turned by a degree or two. */
  private moved(o: THREE.Object3D, c: THREE.Vector3): number { let s = this.steps.get(o); if (!s) this.steps.set(o, (s = { q: new Int32Array(7), n: 0 })); const g = o.matrixWorld.elements, q = s.q, a = Math.round(c.x * 90), b = Math.round(c.y * 90), d = Math.round(c.z * 90), e = Math.round(g[0] * 40), f = Math.round(g[1] * 40), h = Math.round(g[8] * 40), i = Math.round(g[9] * 40); if (q[0] !== a || q[1] !== b || q[2] !== d || q[3] !== e || q[4] !== f || q[5] !== h || q[6] !== i) { q[0] = a; q[1] = b; q[2] = d; q[3] = e; q[4] = f; q[5] = h; q[6] = i; s.n++; } return s.n; }

  render(world: THREE.Scene, cam0: THREE.Camera, view?: THREE.Scene, view0?: THREE.Camera) {
    (world.onBeforeRender as (...a: unknown[]) => void)(this.r, world, cam0, null); // what a level moves for every picture; three calls it only for the scene it draws itself
    const { r, data: d, p, t, u, pipe } = this, now = performance.now(), dt = Math.min(0.1, Math.max(0.001, (now - this.last) / 1000)); this.last = now; const cut = this.jump; this.jump = false; this.frame++; nextFrame(); r.updateFrame?.(dt as never); r.info.reset(); const T0 = now;
    world.updateMatrixWorld(); view?.updateMatrixWorld(); const src = cam0 as THREE.PerspectiveCamera, c = this.cam, gc = this.gunCam, st = STEPS[this.quality];
    const copy = (a: THREE.PerspectiveCamera, b: THREE.PerspectiveCamera) => { if (!a.parent) a.updateMatrixWorld(); b.fov = a.fov; b.near = a.near; b.far = a.far; b.aspect = this.dw / this.dh; b.position.setFromMatrixPosition(a.matrixWorld); b.quaternion.setFromRotationMatrix(a.matrixWorld); b.updateMatrixWorld(); b.coordinateSystem = THREE.WebGPUCoordinateSystem; b.updateProjectionMatrix(); }; copy(src, c); copy(src, this.clean); if (view0) copy(view0 as THREE.PerspectiveCamera, gc);
    const VP = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), GP = gc.projectionMatrix.clone(), GVP = new THREE.Matrix4().multiplyMatrices(GP, gc.matrixWorldInverse);
    if (cut) { this.prevVP.copy(VP); this.prevGVP.copy(GVP); } const phase = 1 + (this.frame % 32), jx = (halton(phase, 2) - 0.5) * 2 / this.w, jy = (halton(phase, 3) - 0.5) * 2 / this.h, J = new THREE.Matrix4().makeTranslation(jx, jy, 0); u.jit.value.set(jx / 2, -jy / 2, cut ? 1 : 0, 0); c.projectionMatrix.premultiply(J); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); const VPJ = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), GVPJ = new THREE.Matrix4().multiplyMatrices(J, GVP); gc.projectionMatrix.copy(new THREE.Matrix4().makeScale(1, 1, 0.01)).multiply(J).multiply(GP); gc.projectionMatrixInverse.copy(gc.projectionMatrix).invert();
    const put = (i: number, ...x: number[]) => d.set(x, i * 4), e = c.matrixWorld.elements, ty = Math.tan(c.fov * Math.PI / 360), tx = ty * c.aspect, E = c.position; VP.toArray(d, FR.VP * 4); this.prevVP.toArray(d, FR.PREV_VP * 4); VPJ.toArray(d, FR.VP_J * 4); VPJ.clone().invert().toArray(d, FR.INV_VP * 4); GVP.toArray(d, FR.GVP * 4); this.prevGVP.toArray(d, FR.GPREV_VP * 4); GVPJ.toArray(d, FR.GVP_J * 4); GVPJ.clone().invert().toArray(d, FR.GINV_VP * 4);
    put(FR.CAM, E.x, E.y, E.z, G.uTime.value); put(FR.SIZE, this.w, this.h, this.thrift ? 1 : 0, this.frame % 64); put(FR.RIGHT, e[0] * tx, e[1] * tx, e[2] * tx, 0); put(FR.UP, e[4] * ty, e[5] * ty, e[6] * ty, 0); put(FR.FWD, -e[8], -e[9], -e[10], 0); put(FR.NEARFAR, c.near, c.far, 1 / ty, 0); const fc = G.uFogColor.value, fg = G.uFog.value; put(FR.FOG_COL, lin(fc.r), lin(fc.g), lin(fc.b), 0); put(FR.FOG, fg.x, fg.y, fg.z, pipe.air * 0.03); const fl = G.uFlash.value; put(FR.FLASH, lin(fl.r), lin(fl.g), lin(fl.b), curve.on ? 0 /* moonlight beside a moving train, not lightning */ : 1);
    const pc = G.uPointCol.value, pp = G.uPointPos.value; put(FR.PT_POS, pp.x, pp.y, pp.z, 0); put(FR.PT_COL, lin(pc.r) * 1.6, lin(pc.g) * 1.6, lin(pc.b) * 1.6, G.uPointRange.value); put(FR.MISC, this.w / this.dw, G.uSpotCol.value.some((q: THREE.Color) => q.r + q.g + q.b > 0) ? 0.002 : 0, this.debug, 0); put(FR.ROOF, ...this.weather.lo.value.toArray()); putBend(d, cut); put(FR.WET, this.sky0 && !this.weather.isSnow ? 1 : 0, this.sky0 && this.weather.isSnow ? 1 : 0, 0, 0);
    if (cut) this.cull.forget(); this.cull.begin(E); this.view.copy(VPJ); const movers = this.movers; movers.length = 0; const b0 = pipe.casts[0]?.obj ?? null; this.collect(world, view, movers); const own: THREE.Object3D[] = b0 && !b0.parent ? [b0] : []; for (const o of own) { o.updateMatrixWorld(true); o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) this.mover(movers, m, 1.2).c.setFromMatrixPosition(o.matrixWorld).setY(o.position.y + 0.9); }); }
    if (this.warming) { for (const k in this.S) for (const o of this.S[k as keyof typeof this.S].children) if (o.frustumCulled) { o.frustumCulled = false; this.free.push(o); } if (this.hl) this.lamps.warm(r, movers); }
    this.mark('shadows'); if (this.sky0) { this.weather.follow(this.sky0, VPJ); this.S.clear.children.push(this.weather.mesh); } this.twins.sync(); const hl = this.hl; r.setMRT(null); if (hl) {
      const g = hl.light.layout.grid; put(FR.ATLAS, hl.light.layout.w, hl.light.layout.h, 0, 0); put(FR.GRID0, ...g.min, g.sx); put(FR.GRID1, ...g.n, g.perRow); put(FR.GRID2, 0, hl.light.layout.chartsH, g.sy, 0); this.sky(hl.level); d[FR.FLASH * 4 + 3] = skyFlashes(hl.level) ? 1 : 0; this.lamps.max = this.thrift ? Math.min(st.lamps, 7) : st.lamps; this.lamps.view = this.warming ? null : this.still.frustum; this.lamps.update(r, d, c, movers, dt, cut); this.reflect(hl, E, cut); hl.light.weigh(this.lamps.live_); if (hl.arch?.frame(hl.level, r)) hl.light.touch(); hl.light.update(r); this.lamps.torches(r, d, movers);
    } else d[FR.COUNTS * 4] = 0;
    // the nearest people as balls at their joints: first where the man is with minus the number of his balls, so that the light can skip him where he is far away, then the balls
    const men: [number, THREE.Vector4[]][] = [], seen = new Set<THREE.Object3D>(); for (const m of movers) { const o = m.mesh.parent, P = o?.userData.joints as THREE.Vector3[] | undefined; if (!o || !P || seen.has(o)) continue; seen.add(o); const far = m.c.distanceToSquared(c.position); if (far > 400 || !this.still.frustum.intersectsSphere(new THREE.Sphere(m.c, m.r + 1))) continue; const l: THREE.Vector4[] = []; for (let i = 0; i < P.length; i++) { const r = BALL[BONES[i]]; if (!r) continue; const q = P[i].clone().applyMatrix4(o.matrixWorld); l.push(new THREE.Vector4(q.x, q.y, q.z, r)); } if (l.length) { const a = new THREE.Vector4(); for (const q of l) a.add(q); a.divideScalar(l.length); let w = 0; for (const q of l) w = Math.max(w, Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z)); if (w < 1.25) men.push([far, [a.setW(-l.length), ...l]]); } }
    let nf = 0; for (const [, l] of men.sort((a, b) => a[0] - b[0])) { if (nf + l.length > FR.FEET_MAX) break; for (const q of l) q.toArray(d, (FR.FEET + nf++) * 4); } d[FR.COUNTS * 4 + 3] = nf;
    { const h = FAR_AIR[hl?.level.name ?? '']; put(FR.HAZE, h ? h[0] : 0, h ? h[1] : 0, h ? h[2] : 0, h ? 1 : 0); } this.slats.put(hl?.level ?? null, hl?.arch ?? null, E, d, now);
    this.F.needsUpdate = true; r.initTexture(this.F); /* recorded things do not ask for it themselves */
    // surfaces
    this.mark('surfaces'); r.setMRT(this.gmrt); r.setRenderTarget(this.g); r.setClearColor(0, 0); r.autoClear = true; pass.gun = 0; r.render(this.S.solid, c); r.autoClear = false; if (this.S.gun.children.length) { pass.gun = 1; r.render(this.S.gun, gc); pass.gun = 0; } if (this.S.decal.children.length) { r.setMRT(this.dmrt); r.render(this.S.decal, c); } r.setMRT(null);
    this.cull.take(r, VP, E); if (!this.measure) this.group.begin(); this.mark('occlusion'); p.ao.render(r, this.aoA); p.aoBlur.render(r, this.aoB); this.mark('mirror'); if (st.ssr) { p.ssr.render(r, this.ssr); t.ssr.value = this.ssr.texture; } else t.ssr.value = this.blank;
    // light, then air, then what is see-through
    this.mark('light'); p.light.render(r, this.lightRT); this.mark('air'); p.air.render(r, this.air); p.airPut.render(r, this.lightRT); this.group.end(); this.mark('clear'); if (this.S.clear.children.length + this.S.gunClear.children.length) r.copyTextureToTexture(this.gd, this.gd2); r.setRenderTarget(this.reactRT); r.setClearColor(0, 0); r.clear(true, false, false); r.setMRT(this.fmrt); r.setRenderTarget(this.hdr); if (this.S.clear.children.length) r.render(this.S.clear, c); if (this.S.gunClear.children.length) { pass.gun = 1; r.render(this.S.gunClear, gc); pass.gun = 0; } r.setMRT(null); this.restore(); if (!this.measure) this.group.begin();
    this.mark('meter'); p.copy.render(r, this.old); this.meter.reverse(); t.ex.value = this.meter[0].texture; t.exOld.value = this.meter[1].texture; u.dt.value = dt; u.reset.value = cut ? 1 : 0; const at = hl?.level.volAt(c.position); if (at) this.skyward = OPEN.has(at.o.space ?? 'smallroom'); else if (cut) this.skyward = true; u.night.value = this.eye * (this.skyward ? NIGHT_OPEN : 1); /* under the open sky the eye has the sky to look at and hardly opens */ p.meter.render(r, this.meter[0]); r.setRenderTarget(null);
    this.mark('upscale'); this.hist.reverse(); t.last.value = this.hist[1].texture; p.resolve.render(r, this.hist[0]); let out = this.hist[0].texture; t.out.value = out;
    const ads = view0 ? Math.min(1, Math.max(0, (50 - (view0 as THREE.PerspectiveCamera).fov) / 20)) : 0; if (ads > 0.04 && st.ssr) { u.foc.value.set(ads * ads * 8.5 * this.dh / 1440, 0.4, 9, this.frame % 7); u.foc2.value.set(gc.near, gc.far, c.near, c.far); p.focus.render(r, this.soft); out = this.soft.texture; t.out.value = out; } this.mark('film'); (t.dn as N[])[0].value = out; this.downs.forEach((q, i) => q.render(r, this.bl[i])); for (let i = this.ups.length - 1; i >= 0; i--) this.ups[i].render(r, this.bl[i]);
    const q = pipe.grade; u.p0.value.set(q.sat, q.contrast, q.vignette, q.grain); u.tint.value.set(...q.tint, pipe.brightness); u.lift.value.set(...q.lift, 0); u.p1.value.set(pipe.hurt, pipe.dim, pipe.fade * pipe.modeFade, Math.max(q.gamma, 1)); /* below 1 the classic picture opens its own eye, in the castle's chimneys; here the light meter does that */ u.time.value = (now * 0.001) % 97; p.film.render(r, null); this.group.end(); this.mark(''); this.prevVP.copy(VP); this.prevGVP.copy(GVP); r.autoClear = true;
    this.stats.cpu = performance.now() - T0; this.tidy.tick(now, G.uTime.value, pipe.calm()); this.stats.calls = r.info.render.drawCalls; this.stats.still = this.still.things; this.stats.bundles = this.still.bundles; this.stats.tris = r.info.render.triangles; this.stats.lamps = d[FR.COUNTS * 4]; this.stats.shadowDraws = this.lamps.shadowDraws; this.stats.noShadow = this.lamps.dropped; this.stats.hidden = this.cull.hidden; this.pace();
  }
  /** GPU milliseconds per part of the frame, last few frames; filled while `measure` is on. */
  /** look at one part: 1 baked light, 2 occlusion, 3 without reflections, 4 normals, 5 roughness metal coat, 6 colour, 7 reflections only */
  debug = 0; measure = false; gpuMs: Record<string, number[]> = {}; private tm: Record<string, THREE.GPUTimer> = {}; private at = '';
  private mark(k: string) { if (!this.measure) return; if (this.at) { const a = this.at; void this.tm[a].end().then((q: { delta: number } | null) => { if (q) { const l = (this.gpuMs[a] ??= []); l.push(q.delta); if (l.length > 60) l.shift(); } }); } this.at = k; if (k) (this.tm[k] ??= new THREE.GPUTimer(this.r)).begin(); }
  private gun!: HdGun; private lightRT!: THREE.RenderTarget; private reactRT!: THREE.RenderTarget;
  /** Pictures of the rooms: taken with every lamp's light read from the bake, so they do not depend on where the player stands. */
  private reflect(hl: HdLevel, eye: THREE.Vector3, all: boolean) {
    if (!hl.light.ok) { this.data[FR.COUNTS * 4 + 2] = 0; return; } const { t, sh } = this;
    const s: Shooter = { r: this.r, data: this.data, touch: () => { this.F.needsUpdate = true; }, solid: hl.meshes.filter((m) => m.mesh.userData.hdWay === 'solid').map((m) => m.mesh), mrt: this.gmrt, light: this.p.light, repoint: (g, d) => { t.gA.value = g.textures[0]; t.gN.value = g.textures[1]; t.gM.value = g.textures[2]; t.gL.value = g.textures[3]; sh.depth.value = d; t.aoB.value = this.white; t.ssr.value = this.blank; }, back: () => { this.aim(); sh.depth.value = this.gd; } };
    this.probes.update(s, eye, () => { hl.light.weigh(NOBODY); hl.light.update(this.r); }, all);
  }
  private white = (() => { const q = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); q.needsUpdate = true; return q; })();
  /** the picture of what is far away (view.ts), or one empty dot */ private fars = new Map<string, Far | null>(); private farTex = tex(this.blank);
  private sky(l: Level) { const far = this.fars.get(l.name) ?? null; this.farTex.value = far?.tex ?? this.blank; putView(this.data, far); const s = l.skyDef, d = this.data, c = (h?: string) => { const q = new THREE.Color(h ?? '#000'); return [q.r, q.g, q.b]; }, n = (a: number[]) => { const k = Math.hypot(...a) || 1; return a.map((x) => x / k); }; if (!s) { d.fill(0, FR.SKY * 4, (FR.SKY + 6) * 4); return; } d.set([...c(s.top), s.clouds ?? 0, ...c(s.horizon), s.stars ?? 0, ...c(s.ground ?? s.horizon), 0, ...n(s.moon ?? [0, -1, 0]), 0, ...c(s.glow), 0, ...n(s.glowDir ?? [0, 0, -1]), s.flashFrom ?? 0], FR.SKY * 4); if (!s.clouds) d[FR.SKY * 4 + 3] = 0.02; }
}
const WANT = new Set(['core-features-and-limits', 'texture-compression-bc', 'texture-compression-astc', 'texture-compression-etc2', 'timestamp-query', 'float32-filterable', 'rg11b10ufloat-renderable', 'shader-f16', 'float32-blendable']);
const SCALES = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.71, 0.67], SHARED = 0.71; // no smaller ones: when another program keeps the chip for many milliseconds at a time, even 432 lines missed more than a third of the refreshes
const halton = (i: number, b: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const BALL: Record<string, number> = { footL: 0.115, footR: 0.115, toeL: 0.1, toeR: 0.1, shinL: 0.08, shinR: 0.08, hips: 0.17 };
const NOBODY = new Map<string, number>();
/** The two renderers may never share a geometry: WebGPU swaps small number types inside attributes for larger ones, after which WebGL no longer draws them. The numbers themselves are shared. */
const owned = new WeakMap<THREE.BufferGeometry, { g: THREE.BufferGeometry; v: number }>();
function own(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const list = Object.entries(src.attributes) as [string, THREE.BufferAttribute][]; let v = src.index?.version ?? 0; for (const [, a] of list) v += a.version; let q = owned.get(src); const twin = (a: THREE.BufferAttribute) => ((a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute ? a.clone() : new THREE.BufferAttribute(a.array, a.itemSize, a.normalized));
  if (!q) { const g = new THREE.BufferGeometry(); for (const [k, a] of list) g.setAttribute(k, twin(a)); if (!src.attributes.tint) g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(src.attributes.position.count).fill(1), 1)); if (src.index) g.setIndex(twin(src.index)); for (const p of src.groups) g.addGroup(p.start, p.count, p.materialIndex); owned.set(src, (q = { g, v })); src.addEventListener('dispose', () => { q!.g.dispose(); owned.delete(src); }); }
  if (q.v !== v) { q.v = v; for (const [k, a] of list) { const b = q.g.attributes[k] as THREE.BufferAttribute; if (b.array.constructor === a.array.constructor) { b.array = a.array; b.needsUpdate = true; } else { b.array.set(a.array); b.needsUpdate = true; } } }
  q.g.drawRange = src.drawRange; if (!src.boundingSphere) src.computeBoundingSphere(); q.g.boundingSphere = src.boundingSphere; q.g.boundingBox = src.boundingBox; return q.g;
}
/** three widens these numbers when it first uploads them, after which it takes the shape for another kind and builds its shader again: so do it before. */
const wide = (g: THREE.BufferGeometry) => { const a = g.attributes.skinIndex; if (a && a.array instanceof Uint16Array) g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint32Array(a.array), a.itemSize)); };
const GC = new THREE.Vector3(), BOX = new THREE.Box3(), C3 = new THREE.Vector3();
/** Room a movable thing takes up right now. */
const boxOf = (m: THREE.Mesh, skin: boolean) => { let r: number; if (skin) { const q = (m as unknown as THREE.SkinnedMesh).boundingSphere!; C3.copy(q.center).applyMatrix4(m.matrixWorld); r = q.radius; } else { const s = m.geometry.boundingSphere!; C3.copy(s.center).applyMatrix4(m.matrixWorld); r = s.radius * m.matrixWorld.getMaxScaleOnAxis(); } BOX.min.copy(C3).subScalar(r); BOX.max.copy(C3).addScalar(r); return BOX; };
/** Props that missions put in while playing, with the options they use and how many at most: made and drawn once before play. */
const LATER: Record<string, [string, Record<string, unknown>, number][]> = { m2: [['m2_cabinet', { dead: true }, 3]] };
const NOROOF = new THREE.DataTexture(new Float32Array([1e3]), 1, 1, THREE.RedFormat, THREE.FloatType); NOROOF.needsUpdate = true;
const NONE: THREE.Object3D[] = [];
const scene = () => { const s = new THREE.Scene(); s.matrixWorldAutoUpdate = false; return s; };
const pipeCanvas = (p: Pipeline) => p.renderer.domElement;
export const parse = (key: string): PsInfo & { drift?: Ground } => { const [t, ...f] = key.split('#'), num = (p: string) => { const q = f.find((x) => x.startsWith(p)); return q ? (q.length > p.length ? parseFloat(q.slice(p.length)) : 1) : undefined; }, blend = f.includes('blend'), add = f.includes('add'), al = isAlphaName(t); return { tex: t, key, glow: num('glow'), spec: num('spec'), opacity: num('op'), drift: (['drift', 'scree', 'powder', 'rink', 'ashlar', 'crag'] as const).find((x) => f.includes(x)), blend, add, double: f.includes('two') || al, cut: al && !blend && !add }; };
import { isAlphaName } from '../alpha';

/** Spaces under the open sky, and how much of the eye's opening is left there. */
/** the haze of far slopes, as AIR in the mission's world.ts paints it in classic */ const FAR_AIR: Record<string, number[]> = { m5_castle: [0x1d, 0x27, 0x3a].map((v) => lin(v / 255)) };
const OPEN = new Set(['outdoor', 'forest']), NIGHT_OPEN = .18;
/**
 * Makes the browser clear up its memory. There is no way to ask for it, but buffers count as memory in use from the moment they are made, and the browser clears up when they grow quickly; never written to, they take none in truth. An object nobody holds shows when it has happened. If it does not happen, no harm done.
 * Needed twice. Loading leaves some 350 MB of unpacked files and used-up helpers behind. And in play every frame makes about 75 small objects for the graphics chip, which only a big clearing sets free: left alone, the first comes after 100 s, with half a million of them, and stops the picture for a fifth of a second.
 */
class Tidy {
  private heap: ArrayBuffer[] = []; private turn = 0; private heard = 0; private frame = 0; private from = 0; private last = 0; private before = 0; private clock = -1; private usual = 17; private long = 0; private deaf = 0; private slow = 0;
  private seen = typeof FinalizationRegistry === 'undefined' ? null : new FinalizationRegistry((n: number) => { this.heard = Math.max(this.heard, n); });
  /** asking: buffers are being made. ends: the frame after which this clearing is judged. */ private asking = false; private ends = 0; ready = false; off = this.seen ? '' : 'not possible here';
  /** due after `every`, then in the first moment in which the view has stood still for a third of a second, but after `late` in any case: a stopped picture is seen when it turns, hardly when it stands */ every = 12000; late = 25000; private rest = 0; private wasCalm = false; private longCalm = false; piece = 16; most = 12; pace = 6;
  constructor(private stats: Record<string, number>) {}
  private ask() { this.turn++; (() => this.seen!.register({}, this.turn))(); }
  private push(mb: number, most: number) { if (this.heap.length >= most) return false; try { this.heap.push(new ArrayBuffer(mb << 20)); return true; } catch { return false; } }
  /** behind the loading picture */
  async now() {
    if (!this.seen) return; const t0 = performance.now(), rest = () => new Promise((r) => setTimeout(r, 30)); this.asking = false; this.ends = 0; this.heap = []; this.ask(); await rest();
    while (this.heard < this.turn && performance.now() - t0 < 2500) { if (!this.push(48, 8)) this.heap = []; await rest(); } this.heap = []; this.last = performance.now(); this.ready = true;
  }
  /** In play, once a frame; `clock` stands still while the game is paused. It stops for good when the browser does not react twice running, or when the clearings themselves make for long frames three times running. */
  tick(t: number, clock: number, calm: boolean) {
    const gap = t - this.before, still = clock === this.clock; this.before = t; this.clock = clock; this.frame++; if (this.off || !this.ready) return;
    if (still || document.hidden || gap > 1000) { if (this.asking || this.ends) { this.heap = []; this.asking = false; this.ends = 0; } this.last = Math.max(this.last, t - this.every + 2000); this.rest = 0; return; }
    const was = this.wasCalm; this.wasCalm = calm; this.rest = calm ? this.rest + gap : 0;
    if (!this.asking && !this.ends) { this.usual += (gap - this.usual) * 0.02; if (t - this.last > (this.rest > 330 ? this.every : this.late)) { this.pace = this.rest > 330 ? 2 : 6; /* before he moves again */ this.asking = true; this.long = 0; this.from = this.frame; this.ask(); } return; }
    if (gap > this.long) { this.long = gap; this.longCalm = was; } const heard = this.heard >= this.turn;
    if (this.asking) { if (heard) { this.asking = false; this.ends = this.frame + 4; } else if ((this.frame - this.from) % this.pace === 0 && !this.push(this.piece, this.most)) { this.asking = false; this.ends = this.frame + 60; /* the sign may still come */ } if (!this.asking) this.heap = []; return; }
    if (this.frame < this.ends && !(heard && this.ends - this.frame > 4)) return; this.ends = 0; this.last = t; const S = this.stats;
    if (!heard) { S.tidyDeaf = (S.tidyDeaf ?? 0) + 1; if (++this.deaf >= 2) this.off = 'the browser does not react'; return; }
    this.deaf = 0; S.tidied = (S.tidied ?? 0) + 1; S.tidyLongest = Math.max(S.tidyLongest ?? 0, this.long); if (this.long > 40) { S.tidyLong = (S.tidyLong ?? 0) + 1; if (this.longCalm) S.tidyLongCalm = (S.tidyLongCalm ?? 0) + 1; } if (this.long > 40 && this.long > this.usual + 15) { if (++this.slow >= 3) this.off = 'it makes for long frames itself'; } else this.slow = 0;
  }
}
