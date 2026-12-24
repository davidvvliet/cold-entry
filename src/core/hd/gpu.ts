/** Small helpers over three's node system: full-screen passes and render targets, all through the standard WebGPURenderer. */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { common } from './wgsl';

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
