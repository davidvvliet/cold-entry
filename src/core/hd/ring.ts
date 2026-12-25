/** A picture of the far distance on a ring round the eye (the mountains of Night Express) in the realistic view. The mission's own mesh and numbers are followed; it is drawn behind everything, and nothing lights it.
 *  A mission marks such a mesh with `userData.hdRing = brightness`. Its material needs the uniforms `map` (alpha: cut out) and `k` (how bright now). */
import * as THREE from 'three/webgpu';
import { smp, T, tex, type N } from './gpu';

const paint = T.wgslFn(/* wgsl */`fn ring(m: texture_2d<f32>, s: sampler, uv: vec2f, k: f32) -> vec4f { let c = textureSample(m, s, uv); let a = smoothstep(.35, .65, c.a); gRing = vec4f(0.); return vec4f(pow(c.rgb / max(c.a, .2), vec3f(2.2)) * k * a, 1. - a); }`, [T.code('var<private> gRing: vec4f;')]);
export class Rings {
  private all = new Map<THREE.Object3D, { mesh: THREE.Mesh; map: N; k: N; from: THREE.Texture; v: number }>();
  /** What to draw for this mesh; null as long as its picture has not arrived. */
  of(o: THREE.Mesh): THREE.Mesh | null {
    const u = (o.material as unknown as THREE.ShaderMaterial).uniforms; let q = this.all.get(o);
    if (!q) {
      const m = new THREE.NodeMaterial(), t = new THREE.Texture(), g = new THREE.BufferGeometry(), map = tex(t), k = T.uniform(1), from = o.geometry; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; for (const n of ['position', 'uv']) { const a = from.attributes[n]; g.setAttribute(n, new THREE.BufferAttribute((a.array as Float32Array).slice(), a.itemSize)); } g.setIndex(new THREE.BufferAttribute(Uint32Array.from(from.index!.array), 1));
      m.name = 'ring'; m.lights = m.fog = m.toneMapped = false; m.side = THREE.BackSide; m.transparent = true; m.depthWrite = false; const c = T.cameraProjectionMatrix.mul(T.cameraViewMatrix).mul(T.modelWorldMatrix).mul(T.vec4(T.positionGeometry, 1)); m.vertexNode = T.vec4(c.xy, c.w.mul(0.9999), c.w); /* behind all there is */
      m.fragmentNode = T.outputStruct(paint({ m: map, s: smp(map), uv: T.uv(), k }), T.expression('gRing', 'vec4')); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.renderOrder = -5; mesh.name = 'ring'; this.all.set(o, (q = { mesh, map, k, from: u.map.value, v: -1 }));
    }
    if (q.v !== q.from.version && q.from.image) { q.v = q.from.version; const t = q.map.value as THREE.Texture; t.image = q.from.image; t.flipY = q.from.flipY; t.premultiplyAlpha = q.from.premultiplyAlpha; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; }
    if (q.v < 0) return null; q.k.value = u.k.value * (o.userData.hdRing as number); q.mesh.matrixWorld.copy(o.matrixWorld); return q.mesh;
  }
  /** Rings of a level that is gone. */
  keep(scene: THREE.Object3D) { for (const [o, q] of this.all) { let p: THREE.Object3D | null = o; while (p?.parent) p = p.parent; if (p !== scene) { q.mesh.geometry.dispose(); (q.mesh.material as THREE.Material).dispose(); (q.map.value as THREE.Texture).dispose(); this.all.delete(o); } } }
}
