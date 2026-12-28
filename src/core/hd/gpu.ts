/** Small helpers over three's node system: full-screen passes and render targets, all through the standard WebGPURenderer. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { common, FRAME } from './wgsl';

// The node types are deep generics that slow the compiler and hide nothing useful here.
export const T = TSL as unknown as Record<string, any>;
export type N = any;

export function target(w: number, h: number, type: THREE.TextureDataType, o: { format?: THREE.PixelFormat; filter?: THREE.MagnificationTextureFilter; depth?: THREE.DepthTexture; count?: number; names?: string[]; name?: string; layers?: number } = {}) {
  const rt = new THREE.RenderTarget(w, h, { type, format: o.format ?? THREE.RGBAFormat, magFilter: o.filter ?? THREE.LinearFilter, minFilter: (o.filter ?? THREE.LinearFilter) as THREE.MinificationTextureFilter, depthBuffer: !!o.depth, stencilBuffer: false, generateMipmaps: false, count: o.count ?? 1, depth: o.layers ?? 1 }); if (o.layers) (rt.texture as unknown as { isArrayTexture: boolean }).isArrayTexture = true;
  if (o.depth) rt.depthTexture = o.depth; rt.textures.forEach((t, i) => { t.name = o.names?.[i] ?? o.name ?? 'hd'; t.colorSpace = THREE.NoColorSpace; }); return rt;
}
export function depthTarget(w: number, h: number, layers = 1) {
  const d = new THREE.DepthTexture(w, h, THREE.FloatType); d.format = THREE.DepthFormat; d.magFilter = d.minFilter = THREE.NearestFilter; d.compareFunction = null as never; if (layers > 1) { (d.image as { depth: number }).depth = layers; (d as unknown as { isArrayTexture: boolean }).isArrayTexture = true; }
  const rt = new THREE.RenderTarget(w, h, { count: 0, depthBuffer: true, stencilBuffer: false, depth: layers }); rt.depthTexture = d; return rt;
}

/**
 * Several passes in one command encoder. three makes one per pass, and the browser lets go of them only at its next big collection: tens of thousands at once, for which the graphics process then stalls for up to a second.
 * Only for full-screen passes: what the page writes into a buffer meanwhile counts for the whole group, so no two passes of a group may share a uniform that changes between them.
 */
export class Group {
  private open = false; private enc: GPUCommandEncoder | null = null; private make: GPUDevice['createCommandEncoder']; private send: GPUQueue['submit']; private none = {} as GPUCommandBuffer; private list: GPUCommandBuffer[] = [];
  constructor(d: GPUDevice) {
    const q = d.queue; this.make = d.createCommandEncoder.bind(d); this.send = q.submit.bind(q);
    d.createCommandEncoder = (o) => { if (!this.open) return this.make(o); if (!this.enc) { this.enc = this.make({ label: 'group' }); this.enc.finish = () => this.none; } return this.enc; };
    q.submit = (l) => { let own = false; for (const b of l) if (b === this.none) own = true; if (!own) this.send(l); };
  }
  begin() { this.end(); this.open = true; }
  end() { this.open = false; const e = this.enc; if (!e) return; this.enc = null; this.list[0] = GPUCommandEncoder.prototype.finish.call(e); this.send(this.list); this.list.length = 0; }
}

/** Spares three two things it works out anew for every draw: a key for its own lamps, of which there are none here, and the colour formats of the target as text. */
export function thrifty(r: THREE.WebGPURenderer) {
  (r as unknown as { lighting: { enabled: boolean } }).lighting.enabled = false;
  const t = (r as unknown as { _textures: { get(q: THREE.Texture): { initialized?: boolean; version?: number; generation: number }; updateTexture(q: THREE.Texture, o?: object): number } })._textures, up = t.updateTexture; t.updateTexture = function (q, o) { const d = this.get(q); return d.initialized === true && d.version === q.version ? d.generation : up.call(this, q, o); };
  const u = (r.backend as unknown as { utils: { getCurrentColorFormats(c: object): string[] } }).utils, old = u.getCurrentColorFormats, kept = new WeakMap<object, string[]>();
  u.getCurrentColorFormats = function (c) { let l = kept.get(c); if (!l) { l = old.call(this, c); const text = l.join(); l.join = () => text; kept.set(c, l); } return l; };
}

/** One buffer on the chip with the numbers of `F` for all passes over the whole screen (`fr`, wgsl.ts), written whenever and only when F is. three.js would make and fill one of its own for each of them. */
export function frameToo(r: THREE.WebGPURenderer, F: THREE.DataTexture) {
  const be = r.backend as unknown as { device: GPUDevice; get(o: object): { buffer?: GPUBuffer }; delete(o: object): void; updateTexture(t: THREE.Texture, o: object): void; createUniformBuffer(b: object): void; updateBinding(b: object): void; destroyUniformBuffer(b: object): void }, data = F.image.data as Float32Array<ArrayBuffer>, d = be.device, own = d.createBuffer({ label: FRAME, size: data.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), is = (b: object) => (b as { name?: string }).name === `UniformBuffer_${FRAME}`;
  const { updateTexture, createUniformBuffer, updateBinding, destroyUniformBuffer } = be;
  be.updateTexture = function (t, o) { updateTexture.call(this, t, o); if (t === F) d.queue.writeBuffer(own, 0, data); };
  be.createUniformBuffer = function (b) { if (is(b)) this.get(b).buffer = own; else createUniformBuffer.call(this, b); };
  be.updateBinding = function (b) { if (!is(b)) updateBinding.call(this, b); };
  be.destroyUniformBuffer = function (b) { if (is(b)) this.delete(b); else destroyUniformBuffer.call(this, b); };
}

type Arg = N | THREE.Texture | { smp: THREE.Texture | N };
/** Turns a texture into a node once, so that `value` can be repointed between frames. */
export const tex = (t: THREE.Texture): N => T.texture(t);
export const smp = (t: N): N => T.sampler(t);

/** One full-screen draw. `body` is a WGSL function `fn name(...) -> vec4f`; `args` are its parameters by name. The result is kept as is: no tone mapping, no colour conversion. */
export class Pass {
  quad: THREE.QuadMesh; mat: THREE.NodeMaterial;
  constructor(public name: string, body: string, args: Record<string, Arg>, o: { blending?: 'add' | 'over' | 'mul'; includes?: N[] } = {}) {
    const f = T.wgslFn(body, [common, ...(o.includes ?? [])]), m = new THREE.NodeMaterial(); m.name = name; m.depthTest = m.depthWrite = false; m.toneMapped = false; m.fog = false; m.lights = false;
    m.fragmentNode = T.Fn(() => f(args))(); if (o.blending) { m.transparent = true; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; [m.blendSrc, m.blendDst] = o.blending === 'add' ? [THREE.OneFactor, THREE.OneFactor] : o.blending === 'mul' ? [THREE.ZeroFactor, THREE.SrcColorFactor] : [THREE.OneFactor, THREE.SrcAlphaFactor]; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } else { m.blending = THREE.NoBlending; }
    this.mat = m; this.quad = new THREE.QuadMesh(m); this.quad.name = name;
  }
  render(r: THREE.WebGPURenderer, rt: THREE.RenderTarget | null, layer = 0, mip = 0) { r.setRenderTarget(rt, layer, mip); this.quad.render(r); }
}
