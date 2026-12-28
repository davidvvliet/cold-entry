/** Lamps seen from outside, one drawing for every mission: a small bright point and a soft rim, as damp air gives it, and nothing else: no star, no ring, no flare. And the strokes of lightning.
 *  A mission draws both itself in classic; it tags the object with `userData.hdOwn` and gale.ts asks here for the twin. The lamps light nothing: what they throw on walls is the business of their lamp. */
import * as THREE from 'three/webgpu';
import type { Shared } from './materials';
import { common } from './wgsl';
import { T, tex, type N } from './gpu';

export type GlowOwn =
  | { kind: 'glows'; /** the classic Points: position, and by these names colour, width of the halo in metres and strength 0..1 of each */ c: string | [number, number, number]; s: string | number; k: string | (() => number); /** how much rim, 1 is a rainy night */ damp?: number; /** 0..1: how much the light trembles, for what is miles away behind rain */ shiver?: number }
  | { kind: 'bolt'; /** strength now */ k: () => number }
  | { kind: 'shaft'; /** strength now, and how far it gets */ k: () => number; len: () => number }
  | { kind: 'film'; /** the lens of the projector */ from: [number, number, number] };

const live = (f: () => number) => T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = f(); });
const atFn = T.wgslFn(/* wgsl */`fn glowAt(F: texture_2d<f32>, dep: texture_depth_2d, vp: mat4x4f, p: vec3f, q: vec2f, s: f32, k: f32) -> vec4f {
  let cam = fr(F, CAM).xyz; let to = cam - p; let d = length(to); if (k < .01 || d < .25) { return vec4f(2., 2., 2., 1.); }
  let one = d / fr(F, NEARFAR).z / fr(F, SIZE).y * 2.; let w = max(s * .5, one * 3.); return vp * vec4f(p + to / d * min(.3, d * .3) + (normalize(fr(F, RIGHT).xyz) * q.x + normalize(fr(F, UP).xyz) * q.y) * w, 1.);
}`, [common]);
/** how much of the lamp itself is free to the eye: nine looks at the picture's depth where it hangs */
const freeFn = T.wgslFn(/* wgsl */`fn glowFree(F: texture_2d<f32>, dep: texture_depth_2d, vp: mat4x4f, p: vec3f) -> f32 {
  let c = vp * vec4f(p, 1.); if (c.w <= 0.) { return 0.; } let sz = fr(F, SIZE).xy; let uv = vec2f(c.x, -c.y) / c.w * .5 + .5; let d = length(p - fr(F, CAM).xyz); let r = max(.05 / d * fr(F, NEARFAR).z * .5 * sz.y, 1.); var n = 0.; var all = 0.;
  for (var y = -1; y < 2; y++) { for (var x = -1; x < 2; x++) { let at = uv + vec2f(f32(x), f32(y)) * r / sz; if (any(at < vec2f(0.)) || any(at >= vec2f(1.))) { continue; } all += 1.; let z = length(worldAt(F, at, textureLoad(dep, vec2i(at * sz), 0)) - fr(F, CAM).xyz); n += step(d - .35, z); } } return select(n / max(all, 1.), 1., all < .5);
}`, [common]);
const lookFn = T.wgslFn(/* wgsl */`fn glowLook(F: texture_2d<f32>, q: vec2f, p: vec3f, col: vec3f, s: f32, k: f32, free: f32, damp: f32, shiver: f32) -> vec4f {
  let r = length(q); if (r >= 1. || free * k < .004) { discard; } let d = length(fr(F, CAM).xyz - p); let one = d / fr(F, NEARFAR).z / fr(F, SIZE).y * 2.; let w = max(s * .5, one * 3.);
  let real = .030 + .012 * s; let core = max(real, one * .9); let e = r * w; let dot_ = exp(-sq(e / core) * 1.3) * mix(1., .35, smoothstep(1., 6., core / real)); // a lamp far off stays a point: it loses light before it loses its place
  let rim = (exp(-r * 4.6) - .010) * (1. - r) * .36 * damp * smoothstep(.5, 3.5, d); let mist = .85 + .3 * vnoise(vec3f(q * 1.7 + p.xz, fr(F, CAM).w * .6)); let quake = 1. - shiver * (.5 + .5 * sin(fr(F, CAM).w * (1.5 + fract(p.x * 7.3) * 3.) + p.z * 40.));
  let fog = fr(F, FOG); let far = 1. - .8 * sat((d - fog.x) / (fog.y * 1.6)); var c = (mix(col, vec3f(lum(col)) * 1.25, .45) * dot_ * 2.6 + col * rim * mist) * k * free * far * quake; if (max(c.r, max(c.g, c.b)) < .0008) { discard; } gGl = vec4f(min(lum(c) * .8, .85)); return vec4f(c, 1.);
}`, [common, T.wgsl('var<private> gGl: vec4f;')]);
const strokeFn = T.wgslFn(/* wgsl */`fn stroke(q: vec2f, k: f32) -> vec4f { let e = 1. - abs(q.x); let c = mix(vec3f(.42, .52, 1.), vec3f(1.), sat(q.y)) * e * sqrt(e) * q.y * (1. + 2.5 * sat(q.y)) * k; if (c.b < .001) { discard; } gBo = vec4f(min(c.b, .9)); return vec4f(c, 1.); }`, [common, T.wgsl('var<private> gBo: vec4f;')]);
/** How much of the light in the air stands before the wall behind it: without this a beam ends on a wall in a hard line. */
const soft = T.wgsl('fn softTo(F: texture_2d<f32>, dep: texture_depth_2d, w: vec3f, at: vec4f, room: f32) -> f32 { let e = fr(F, CAM).xyz; let uv = at.xy / fr(F, SIZE).xy; return smoothstep(0., room, length(worldAt(F, uv, textureLoad(dep, vec2i(at.xy), 0)) - e) - length(w - e)); }', [common]);
/** A searchlight in rain: as bright and as wide as the classic one, for a player reads from it where the lamp looks. Fine rain falls through it, and mist drifts. */
const beamFn = T.wgslFn(/* wgsl */`fn beamLook(F: texture_2d<f32>, dep: texture_depth_2d, d: f32, n: vec3f, w: vec3f, at: vec4f, k: f32, len: f32) -> vec4f {
  let e = fr(F, CAM).xyz - w; let far = length(e); let t = fr(F, CAM).w; let f = pow(abs(dot(normalize(n), e / far)), 1.5); let own = smoothstep(0., .5, d) * (1. - smoothstep(len - 1.5, len + .5, d)) * smoothstep(1.5, 9., far); if (f * own * k < .002) { discard; }
  let mist = .72 + .56 * vnoise(vec3f(w.x * .55 + t * .9, w.y * .55, w.z * .55 - t * .4)); let fine = 1. - smoothstep(14., 40., far); let rain = 1. + fine * .22 * (vnoise(vec3f(w.x * 26., w.y * 1.1 + t * 14., w.z * 26.)) - .5);
  let a = f * k * own * (.36 * exp(-d * .085) + .02) * mist * rain * softTo(F, dep, w, at, .8); let c = vec3f(.46, .60, .89) * a * .62; gBm = vec4f(min(a, .6)); return vec4f(c, 1.);
}`, [common, soft, T.wgsl('var<private> gBm: vec4f;')]);
const filmFn = T.wgslFn(/* wgsl */`fn filmLook(F: texture_2d<f32>, dep: texture_depth_2d, q: f32, w: vec3f, at: vec4f, o: vec3f) -> vec4f {
  let t = fr(F, CAM).w; let T18 = floor(t * 18.) / 18.; let smoke = .45 + .8 * (.65 * vnoise(vec3f(w.xy * 3. + vec2f(t * .12, -t * .2), w.z * 1.7)) + .35 * vnoise(vec3f(w.xy * 9. - t * .3, w.z * 5.))); let ray = .7 + .6 * vnoise(vec3f((w.xy - o.xy) / max(.05, q) * 7., T18 * 2.)); let a = smoke * ray * (.86 + .14 * fract(sin(T18 * 91.7) * 43758.5)) * mix(.15, .022, sqrt(q)) * smoothstep(0., .03, q) * softTo(F, dep, w, at, .25); gBm = vec4f(min(a, .6)); return vec4f(vec3f(.49, .70, 1.) * a * .3, 1.);
}`, [common, soft, T.wgsl('var<private> gBm: vec4f;')]);
const plain = (name: string) => { const m = new THREE.NodeMaterial(); m.name = name; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; return m; };

/** all strokes share one, or every flash would have to build its program first */ const bolts = new WeakMap<object, THREE.NodeMaterial>(); let strength: () => number = () => 0;
export function glowTwin(w: GlowOwn, of: THREE.Object3D, sh: Shared): THREE.Mesh {
  const src = (of as THREE.Mesh).geometry;
  if (w.kind === 'shaft' || w.kind === 'film') {
    const g = new THREE.BufferGeometry(), F = tex(sh.F), dep = sh.depthCopy; for (const n of Object.keys(src.attributes)) g.setAttribute(n, new THREE.BufferAttribute(src.attributes[n].array, src.attributes[n].itemSize)); if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array, 1));
    const m = plain(w.kind), M = T.uniform(new THREE.Matrix4()).onRenderUpdate((_: unknown, s: N) => { s.value.copy(of.matrixWorld); }) as N, p = T.attribute('position', 'vec3') as N, W = M.mul(T.vec4(p, 1)).xyz; m.vertexNode = T.cameraProjectionMatrix.mul(T.cameraViewMatrix).mul(T.vec4(W, 1)); const at = T.screenCoordinate as N;
    const xy = T.vec4(at.x, at.y, 0, 1); m.fragmentNode = T.outputStruct(w.kind === 'shaft' ? beamFn({ F, dep, d: p.z.negate().toVarying(), n: M.mul(T.vec4(T.attribute('normal', 'vec3'), 0)).xyz.toVarying(), w: W.toVarying(), at: xy, k: live(w.k), len: live(w.len) }) : filmFn({ F, dep, q: (T.attribute('t', 'float') as N).toVarying(), w: W.toVarying(), at: xy, o: T.vec3(...w.from) }), T.expression('gBm', 'vec4')); const o = new THREE.Mesh(g, m); o.name = w.kind; o.renderOrder = 7; return o;
  }
  if (w.kind === 'bolt') {
    strength = w.k; let m = bolts.get(sh); if (!m) { m = plain('lightning'); m.fragmentNode = T.outputStruct(strokeFn({ q: T.uv(), k: live(() => strength()) }), T.expression('gBo', 'vec4')); bolts.set(sh, m); }
    const g = new THREE.BufferGeometry(); for (const n of ['position', 'uv']) g.setAttribute(n, new THREE.BufferAttribute(src.attributes[n].array, src.attributes[n].itemSize)); g.setIndex(new THREE.BufferAttribute(src.index!.array, 1)); const o = new THREE.Mesh(g, m); o.name = 'lightning'; o.renderOrder = -19; return o;
  }
  const n = src.attributes.position.count, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const own = (name: string, k: number, of: string | number | readonly number[]) => { const a = typeof of === 'string' ? src.attributes[of].array as Float32Array : Float32Array.from({ length: n * k }, (_, i) => (typeof of === 'number' ? of : of[i % k])); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, k)); return T.attribute(name, k === 3 ? 'vec3' : 'float') as N; };
  const p = own('gp', 3, 'position'), c = own('gc', 3, w.c), s = own('gs', 1, w.s), each = typeof w.k === 'string' ? w.k : null, own1 = own('gk', 1, each ?? 1), all = live(typeof w.k === 'string' ? () => { const a = src.attributes[each!] as THREE.BufferAttribute, b = g.attributes.gk as THREE.InstancedBufferAttribute; if (b.version !== a.version) b.version = a.version; return 1; } : w.k), k = own1.mul(all);
  const m = plain('glow'), F = tex(sh.F), q = (T.attribute('position', 'vec3') as N).xy, vp = T.cameraProjectionMatrix.mul(T.cameraViewMatrix), dep = sh.depthCopy; m.depthTest = false;
  m.vertexNode = atFn({ F, dep, vp, p, q, s, k }); m.fragmentNode = T.outputStruct(lookFn({ F, q: q.toVarying(), p: p.toVarying(), col: c.toVarying(), s: s.toVarying(), k: k.toVarying(), free: freeFn({ F, dep, vp, p }).toVarying(), damp: T.float(w.damp ?? 1), shiver: T.float(w.shiver ?? 0) }), T.expression('gGl', 'vec4'));
  const o = new THREE.Mesh(g, m); o.name = 'glow'; o.renderOrder = 8; return o;
}
