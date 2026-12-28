/** Baked light on the GPU: one colour and one direction atlas, summed from per-lamp tiles whenever a lamp changes. */
import { BEAM, CIRCUIT, POWER } from './power';
import * as THREE from 'three/webgpu';
import type { Level } from '../../world/level';
import { fingerprint } from '../../world/soup';
import { url } from '../assets';
import { hdLayout, layerOf, TILE, type HdHead, type HdLayout } from './layout';
import type { LevelBuilder } from '../../world/builder';
import { G } from '../psmaterial';
import { NotReady } from '../mode';
import { common } from './wgsl';
import { T, target, tex } from './gpu';

interface Block { name: string; first: number; n: number; w: [number, number, number] }
/** Is this circuit of flashing lamps the one that flashes now? Thunder strikes from two sides in turn, and tells so by the weight of the layer in the classic bake, not by the lamps. */
export const strikes = (l: Level, layer: string): boolean => { const q = (l as unknown as { layers: { name: string; w: number }[] }).layers; for (const y of q) if (y.name === layer) return y.w > 0; return true; };
/** classic flash strength is applied after the display curve; light adds up before it */
export const flashPow = (x: number) => Math.pow(Math.max(0, x), 2.2);

export class BakedLight {
  layout: HdLayout; rt: THREE.RenderTarget; ok = false; bytes = 0; version = 0;
  private ind: Block[] = []; private dir: Block[] = []; private meshI: THREE.Mesh | null = null; private meshD: THREE.Mesh | null = null; private wI!: THREE.DataTexture; private wD!: THREE.DataTexture; /** summed whenever it changes; others may add to it */ readonly scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private dirty = true; private tex: THREE.Texture[] = [];
  constructor(private level: Level, private b: LevelBuilder) { this.layout = hdLayout(b); const { w, h } = this.layout; this.rt = target(w, h, THREE.HalfFloatType, { count: 2, names: ['lit', 'way'] }); }
  get color() { return this.rt.textures[0]; }
  get way() { return this.rt.textures[1]; }

  async load() {
    const { level: L, layout: lay } = this;
    const r = await fetch(url(`hd/bake/${L.name}.bin`) + `?h=${fingerprint(L.b)}`); if (!r.ok || (r.headers.get('content-type') ?? '').includes('html')) if (new URLSearchParams(location.search).has('nobake')) { this.ok = true; return; /* for authors: look at a mission before its light is made */ } else throw new NotReady('The realistic picture is not ready for this mission yet. Staying in classic.');
    let raw = new Uint8Array(await r.arrayBuffer()); if (raw[0] === 0x1f && raw[1] === 0x8b) raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const hl = new DataView(raw.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))) as HdHead; const known = new Set(L.b.lights.map((l) => l.id)); if (head.w !== lay.w || head.h !== lay.h || head.lamps.some((l) => !known.has(l.id))) throw new NotReady('This mission has changed since its realistic light was made. Staying in classic.'); if (head.hash !== fingerprint(L.b)) console.warn('realistic light is stale for', L.name);
    const n = head.layers.reduce((s, l) => s + l.n, 0), m = head.lamps.reduce((s, l) => s + l.n, 0), S = TILE * TILE; let o = 4 + hl; const u32 = (c: number) => { const a = new Uint32Array(raw.buffer.slice(o, o + c * 4)); o += c * 4; return a; }, f32 = (c: number) => { const a = new Float32Array(raw.buffer.slice(o, o + c * 4)); o += c * 4; return a; };
    const t1 = u32(n), s1 = f32(n), pl = raw.subarray(o, o + n * S * 6); o += n * S * 6; const t2 = u32(m), s2 = f32(m), pd = raw.subarray(o, o + m * S); let at = 0; for (const l of head.layers) { if (l.k) this.k.set(l.name, [l.k, l.kd ?? l.k]); this.ind.push({ name: l.name, first: at, n: l.n, w: [0, 0, 0] }); at += l.n; } at = 0; for (const l of head.lamps) { this.dir.push({ name: l.id, first: at, n: l.n, w: [0, 0, 0] }); at += l.n; }
    // tiles side by side in a texture 2048 wide
    const W = 2048, per = W / TILE, sheet = (cnt: number, ch: number, f: (d: Uint8Array, tile: number, q: number, at: number) => void) => { const h = Math.max(1, Math.ceil(cnt / per)) * TILE, d = new Uint8Array(W * h * ch); for (let i = 0; i < cnt; i++) { const x = (i % per) * TILE, y = Math.floor(i / per) * TILE; for (let q = 0; q < S; q++) f(d, i, q, ((y + (q >> 3)) * W + x + (q & 7)) * ch); } const t = new THREE.DataTexture(d, W, h, ch === 4 ? THREE.RGBAFormat : THREE.RedFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; this.bytes += d.length; this.tex.push(t); return t; };
    const P = n * S, A = sheet(n, 4, (d, i, q, a) => { const k = i * S + q; d[a] = pl[k]; d[a + 1] = pl[P + k]; d[a + 2] = pl[P * 2 + k]; d[a + 3] = 255; }), B = sheet(n, 4, (d, i, q, a) => { const k = P * 3 + i * S + q; d[a] = pl[k]; d[a + 1] = pl[P + k]; d[a + 2] = pl[P * 2 + k]; d[a + 3] = 255; }), D = sheet(m, 1, (d, i, q, a) => { d[a] = pd[i * S + q]; });
    const lampPos = new Map(this.b.lights.map((l) => [l.id, l]));
    [this.meshI, this.wI] = this.tiles(n, t1, s1, this.ind, null, [A, B]); if (m) [this.meshD, this.wD] = this.tiles(m, t2, s2, this.dir, (i) => { const k = this.dir.findIndex((q) => i >= q.first && i < q.first + q.n), l = lampPos.get(this.dir[k].name)!; return l.type === 'sun' ? [-l.dir![0], -l.dir![1], -l.dir![2], 0] : [...l.pos, 1]; }, [D]);
    this.scene.add(this.meshI); if (this.meshD) this.scene.add(this.meshD); this.ok = true; this.weigh(new Map());
  }
  /** One small picture holds the strength of every lamp and circuit: when one of them changes, sixteen bytes go to the graphics card and not a list as long as all tiles, and tiles without light are not drawn. */
  private tiles(n: number, at: Uint32Array, scale: Float32Array, blocks: Block[], lamp: ((i: number) => number[]) | null, sheets: THREE.Texture[]): [THREE.Mesh, THREE.DataTexture] {
    const lay = this.layout, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.instanceCount = n;
    const a = new Float32Array(n * 4), own = new Float32Array(n), w = new THREE.DataTexture(new Float32Array(Math.max(1, blocks.length) * 4), Math.max(1, blocks.length), 1, THREE.RGBAFormat, THREE.FloatType), TW = lay.w / TILE; w.magFilter = w.minFilter = THREE.NearestFilter; w.needsUpdate = true; this.tex.push(w); blocks.forEach((b, k) => own.fill(k, b.first, b.first + b.n)); for (let i = 0; i < n; i++) a.set([(at[i] % TW) * TILE, Math.floor(at[i] / TW) * TILE, i, scale[i]], i * 4); g.setAttribute('tile', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('block', new THREE.InstancedBufferAttribute(own, 1));
    if (lamp) { const p = new Float32Array(n * 4); for (let i = 0; i < n; i++) p.set(lamp(i), i * 4); g.setAttribute('lamp', new THREE.InstancedBufferAttribute(p, 4)); }
    const m = new THREE.NodeMaterial(); m.name = 'light tiles'; m.depthTest = m.depthWrite = false; m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = m.blendDst = m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor; m.side = THREE.DoubleSide;
    const pos = T.attribute('position', 'vec3'), tl = T.attribute('tile', 'vec4'), px = tl.xy.add(pos.xy.mul(TILE)); const power = T.wgslFn('fn power(W: texture_2d<f32>, k: f32) -> vec3f { return textureLoad(W, vec2i(i32(k + .5), 0), 0).rgb; }')({ W: tex(w), k: T.attribute('block', 'float') }); m.vertexNode = T.wgslFn('fn corner(x: f32, y: f32, w: vec3f) -> vec4f { if (dot(w, w) == 0.) { return vec4f(-2., -2., .5, 1.); } return vec4f(x, y, .5, 1.); }')({ x: px.x.div(lay.w).mul(2).sub(1), y: T.float(1).sub(px.y.div(lay.h).mul(2)), w: power });
    const q = pos.xy.mul(TILE).toVarying(), i = tl.toFlat ? tl.toVarying().setInterpolation('flat') : tl, wt = power.toVarying().setInterpolation('flat'), gr = lay.grid, grid = [T.vec4(gr.min[0], gr.min[1], gr.min[2], gr.sx), T.vec4(gr.n[0], gr.n[1], gr.n[2], gr.perRow), T.vec4(gr.sy, lay.chartsH, 0, 0)], decl = T.code('var<private> tileWay: vec4f;');
    const f = lamp ? T.wgslFn(`fn directTile(A: texture_2d<f32>, q: vec2f, tile: vec4f, w: vec3f, lamp: vec4f, g0: vec4f, g1: vec4f, g2: vec4f) -> vec4f {
      let k = i32(tile.z + .5); let p = min(vec2i(q), vec2i(7)); let v = textureLoad(A, vec2i((k % 256) * 8, (k / 256) * 8) + p, 0).r; let e = v * v * tile.w; let at = tile.xy + vec2f(p); tileWay = vec4f(0.); var c = e * w;
      // points of the light grid store the mean over all directions: a lamp seen from one side counts a quarter of what a surface facing it gets, and the baker halved it already
      if (at.y >= g2.y) { c *= .5; let r = floor((at.y - g2.y) / (g1.z + 1.)); let col = floor(at.x / (g1.x + 1.)); let cell = vec3f(at.x - col * (g1.x + 1.), r * g1.w + col, at.y - g2.y - r * (g1.z + 1.)); let P = g0.xyz + cell * vec3f(g0.w, g2.x, g0.w); let d = select(lamp.xyz, lamp.xyz - P, lamp.w > .5); tileWay = vec4f(normalize(d + vec3f(1e-5)) * lum(c), 0.); }
      return vec4f(c, 0.); }`, [common, decl]) : T.wgslFn(`fn bounceTile(A: texture_2d<f32>, B: texture_2d<f32>, q: vec2f, tile: vec4f, w: vec3f) -> vec4f {
      let k = i32(tile.z + .5); let at = vec2i((k % 256) * 8, (k / 256) * 8) + min(vec2i(q), vec2i(7)); let v = textureLoad(A, at, 0).rgb; let c = v * v * tile.w * w; tileWay = vec4f((textureLoad(B, at, 0).rgb * 2. - 1.) * lum(c), 0.); return vec4f(c, 0.); }`, [common, decl]);
    m.fragmentNode = T.outputStruct((lamp ? f({ A: tex(sheets[0]), q, tile: i, w: wt, lamp: T.attribute('lamp', 'vec4').toVarying().setInterpolation('flat'), g0: grid[0], g1: grid[1], g2: grid[2] }) : f({ A: tex(sheets[0]), B: tex(sheets[1]), q, tile: i, w: wt })), T.expression('tileWay', 'vec4'));
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return [mesh, w];
  }
  private k = new Map<string, [bounced: number, direct: number]>();
  /** Lamp power in the realistic picture as a share of the classic one: per circuit from the bake, times what was fitted for the mission. */
  power(circuit: string, direct = true) { return (this.k.get(circuit)?.[+direct] ?? 1) * (POWER[this.level.name] ?? 1) * (CIRCUIT[this.level.name]?.[circuit] ?? 1) * (direct ? BEAM[this.level.name]?.[circuit] ?? 1 : 1); }
  /** `live` gives, for lamps drawn in real time, the share (0..1) that is taken over; their baked direct light gives way by as much. */
  weigh(live: Map<string, number>) {
    if (!this.ok) return; const x = this.b.exposure, f = G.uFlash.value, own = this.level.scene.userData.flashReal as THREE.Color | undefined /* what the flash layers are worth in this picture (linear), if a mission says so: moonlight beside a train is much weaker here than in classic */, fl: [number, number, number] = own ? [own.r, own.g, own.b] : [flashPow(f.r), flashPow(f.g), flashPow(f.b)]; let ch = false;
    const set = (k: Block, at: number, a: THREE.DataTexture, r: number, g: number, b: number) => { if (Math.abs(k.w[0] - r) + Math.abs(k.w[1] - g) + Math.abs(k.w[2] - b) < 1e-4) return; k.w = [r, g, b]; const q = a.image.data as Float32Array; q[at * 4] = r; q[at * 4 + 1] = g; q[at * 4 + 2] = b; a.needsUpdate = true; ch = true; };
    const on = new Map<string, boolean>(); for (const l of this.level.lamps) { const k = layerOf(l.d); on.set(k, on.get(k) || l.on); }
    for (let i = 0; i < this.ind.length; i++) { const k = this.ind[i], flash = k.name[0] === '!', w = k.name === '@ambient' || (flash ? strikes(this.level, k.name) : on.get(k.name)) ? x * this.power(k.name, false) : 0; if (flash) set(k, i, this.wI, fl[0] * w, fl[1] * w, fl[2] * w); else set(k, i, this.wI, w, w, w); }
    for (const l of this.level.lamps) { const i = this.dir.findIndex((q) => q.name === l.d.id), k = this.dir[i]; if (!k || !k.n) continue; const w = ((l.d.flash ? strikes(this.level, layerOf(l.d)) : l.on) ? x * this.power(layerOf(l.d)) * (l.d.real ?? 1) : 0) * (1 - (live.get(l.d.id) ?? 0)), c = l.d.flash ? fl : l.d.color; set(k, i, this.wD, c[0] * w, c[1] * w, c[2] * w); }
    if (ch) this.dirty = true;
  }
  /** Something added to the scene has changed. */ touch() { this.dirty = true; }
  /** Sum the tiles again if anything changed. */
  update(r: THREE.WebGPURenderer): boolean { if (!this.dirty || !this.ok) return false; this.dirty = false; this.version++; r.setMRT(null); r.setRenderTarget(this.rt); const a = r.autoClear; r.autoClear = false; r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(this.scene, this.cam); r.autoClear = a; return true; }
  dispose() { this.rt.dispose(); for (const t of this.tex) t.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); /* also what the ducts have put there */ }
}
