/** Rain and snow in the realistic picture: every drop and flake is lit by the lamps, torches and lightning near it, and none falls under a roof. */
import * as THREE from 'three/webgpu';
import { common } from './wgsl';
import { surfaceLib } from './shade';
import { smp, T, tex } from './gpu';
import type { Shared } from './materials';

const lib = T.code(/* wgsl */`
fn fallen(a: vec4f, cam: vec3f, t: f32, wind: vec3f, box: f32, snow: f32) -> vec3f { var p = a.xyz * box + wind * t * (.75 + a.w * .5); if (snow > .5) { p += vec3f(sin(t * 1.3 + a.w * 40.) * .35 + sin(t * 3.1 + a.x * 60.) * .05, 0., cos(t * 1.1 + a.w * 70.) * .35); } let q = p - cam; return q - floor(q / box) * box - box * .5 + cam; }
// one drop in six is drawn where it lands: a crown that is gone in a sixth of a second
fn isSplash(a: vec4f, snow: f32) -> bool { return snow < .5 && a.w < .17; }
fn splashAge(a: vec4f, t: f32) -> f32 { return fract(t * 5.5 + a.x * 13.); }
fn splashAt(hm: texture_2d<f32>, lo: vec4f, a: vec4f, cam: vec3f, t: f32, box: f32) -> vec3f {
  let i = floor(t * 5.5 + a.x * 13.); let b = box * .7; let h = hash22(vec2f(a.y * 91.7 + i * 1.37, a.z * 57.3 + i * 2.11)); let q = h * b - cam.xz; let xz = q - floor(q / b) * b - b * .5 + cam.xz; let k = (xz - lo.xy) / lo.zw; if (any(k < vec2f(0.)) || any(k >= vec2f(1.))) { return vec3f(0., -999., 0.); }
  return vec3f(xz.x, textureLoad(hm, vec2i(k * vec2f(textureDimensions(hm))), 0).r + .004, xz.y);
}
`);
const placeFn = T.wgslFn(/* wgsl */`fn place(F: texture_2d<f32>, hm: texture_2d<f32>, lo: vec4f, a: vec4f, c: vec2f, wind: vec3f, box: f32, snow: f32, vp: mat4x4f) -> vec4f {
  let cam = fr(F, CAM);
  if (isSplash(a, snow)) { let p = splashAt(hm, lo, a, cam.xyz, cam.w, box); let d = length(p - cam.xyz); if (abs(p.y - cam.y) > 5. || d < .4) { return vec4f(2., 2., 2., 1.); } let g = splashAge(a, cam.w); let w = (.006 + .014 * g) * (1. + a.y * .7); return vp * vec4f(p + normalize(fr(F, RIGHT).xyz) * c.x * w + vec3f(0., (c.y + 1.) * .5 * (.024 * g * (1.7 - g)) * (1. + a.z), 0.), 1.); }
  let p = fallen(a, cam.xyz, cam.w, wind, box, snow); let sz = vec2f(textureDimensions(hm)); let q = (p.xz - lo.xy) / lo.zw; if (any(q < vec2f(0.)) || any(q >= vec2f(1.)) || p.y < textureLoad(hm, vec2i(q * sz), 0).r) { return vec4f(2., 2., 2., 1.); }
  let to = cam.xyz - p; let d = length(to); if (d < .25) { return vec4f(2., 2., 2., 1.); } let px = d / fr(F, NEARFAR).z / fr(F, SIZE).y * 2.; var w = 0.; var o = vec3f(0.);
  if (snow > .5) { w = max((.0060 + .0080 * a.w) , px * .55); o = (normalize(fr(F, RIGHT).xyz) * c.x + normalize(fr(F, UP).xyz) * c.y) * w * 1.4; }
  else { w = max(.0014, px * .6); let ax = normalize(wind); let sd = normalize(cross(ax, to)); o = sd * c.x * w + ax * c.y * (.1 + .07 * a.w); }
  return vp * vec4f(p + o, 1.);
}`, [common, lib]);
const litFn = T.wgslFn(/* wgsl */`fn dropLight(F: texture_2d<f32>, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, shS: texture_depth_2d_array, shD: texture_depth_2d_array, shT: texture_depth_2d_array, hm: texture_2d<f32>, lo: vec4f, a: vec4f, wind: vec3f, box: f32, snow: f32) -> vec4f {
  let cam = fr(F, CAM); let sp = isSplash(a, snow); var p = fallen(a, cam.xyz, cam.w, wind, box, snow); if (sp) { p = splashAt(hm, lo, a, cam.xyz, cam.w, box) + vec3f(0., .03, 0.); } let ray = p - cam.xyz; let d = length(ray); let dir = ray / d; let px = d / fr(F, NEARFAR).z / fr(F, SIZE).y * 2.; let real = select(.0011, .0060 + .0080 * a.w, snow > .5); var e = volume(F, C, D, Ls, p).e * select(1., .15, sp); let cnt = i32(fr(F, COUNTS).x);
  for (var i = 0; i < cnt; i++) { var l = lampOf(F, i); let b = beam(&l, p); if (lum(b.e) < .004) { continue; } if (lampBlock(&l, shS, shD, p) <= 0.) { let f = dot(-b.l, -dir); e += b.e * (.3 + 1.3 * pow(sat(f * .5 + .5), 5.)); } }
  for (var i = 0; i < 4; i++) { let t = torch(F, shT, i, p, vec3f(0.), .5, 1); if (t.w > 0.) { e += fr(F, SPOTS + i * SPOT_STRIDE + 1).rgb * t.w * (.35 + 1.4 * pow(sat(dot(-t.xyz, -dir) * .5 + .5), 5.)); } }
  e += fr(F, SUN_COL).rgb * .35 + fr(F, FLASH).rgb * fr(F, FLASH).w * .25 + fr(F, AMB).rgb * .5; var cover = min(1., real / max(px * .5, real)); if (snow < .5) { cover = sqrt(cover) * 1.5; } if (sp) { cover = (1. - splashAge(a, cam.w)) * .5 * smoothstep(9., 3., d); e = max(e - .02, vec3f(0.)); } /* a splash is only seen where a lamp lights it */ return vec4f(min(e, vec3f(30.)), cover * smoothstep(box * .5, box * .32, d) * smoothstep(.25, .8, d));
}`, [common, lib, surfaceLib]);
const drawFn = T.wgslFn(/* wgsl */`fn drop(F: texture_2d<f32>, c: vec2f, e: vec4f, snow: f32, sp: f32) -> vec4f { gR = vec4f(0.); var k = 0.; if (snow > .5) { k = smoothstep(1., .35, length(c)) * .85; } else if (sp > .5) { let q = vec2f(c.x, c.y * .5 + .5); k = smoothstep(.34, .0, abs(abs(q.x) - (.25 + .5 * q.y))) * (1. - q.y) * .5; } else { k = (1. - abs(c.x)) * (1. - c.y * c.y) * .34; } k *= e.a; gR = vec4f(min(k * 5., .9)); return vec4f(max(e.rgb, vec3f(.42, .46, .54) * step(.5, snow)) * k * select(.55, .8, snow > .5), 1. - k * select(.25, 1., snow > .5)); }`, [common, T.code('var<private> gR: vec4f;')]);

export class HdWeather {
  mesh: THREE.Mesh; private from: THREE.Object3D | null = null; isSnow = false; private hm = tex(new THREE.DataTexture(new Float32Array([1e3]), 1, 1, THREE.RedFormat, THREE.FloatType)); lo = T.uniform(new THREE.Vector4(0, 0, 1, 1)); private wind = T.uniform(new THREE.Vector3()); private snow = T.uniform(0); private box = T.uniform(24); private vp = T.uniform(new THREE.Matrix4()); private g = new THREE.InstancedBufferGeometry(); /** the roofs of this mission; the last one's go when it comes */ private roofs: THREE.DataTexture | null = null;
  constructor(private sh: Shared) {
    const g = this.g, N = 14000, a = new Float32Array(N * 4); let s = 11; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = 0;
    const m = new THREE.NodeMaterial(), F = tex(sh.F), at = T.attribute('a', 'vec4'), c = T.attribute('position', 'vec3').xy, { wind, box, snow } = this; m.name = 'weather'; m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide;
    m.vertexNode = placeFn({ F, hm: this.hm, lo: this.lo, a: at, c, wind, box, snow, vp: this.vp }); const e = litFn({ F, C: sh.lit, D: sh.dir, Ls: smp(sh.lit), shS: sh.shS, shD: sh.shD, shT: sh.torch, hm: this.hm, lo: this.lo, a: at, wind, box, snow }).toVarying();
    m.fragmentNode = T.outputStruct(drawFn({ F, c: c.toVarying(), e, snow, sp: T.select(at.w.lessThan(0.17), T.float(1), T.float(0)).toVarying() }), T.expression('gR', 'vec4')); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.matrixAutoUpdate = false;
  }
  /** Follow the game's own weather object: same roofs, same wind. */
  follow(o: THREE.Object3D, vp: THREE.Matrix4) {
    this.vp.value.copy(vp); this.wind.value.copy(((o as THREE.Points).material as THREE.ShaderMaterial).uniforms.wind.value); if (o === this.from) return; this.from = o; const p = o as THREE.Points, u = (p.material as THREE.ShaderMaterial).uniforms, src = u.hm.value as THREE.DataTexture, img = src.image as { data: Float32Array; width: number; height: number }, t = new THREE.DataTexture(img.data, img.width, img.height, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; this.hm.value = t; this.sh.roof.value = t; this.roofs?.dispose(); this.roofs = t; this.lo.value.copy(u.lo.value); this.wind.value.copy(u.wind.value); const snow = Math.abs(u.wind.value.y) < 5; this.snow.value = snow ? 1 : 0; this.isSnow = snow; this.box.value = snow ? 26 : 22; this.g.instanceCount = Math.min(14000, Math.round(p.geometry.attributes.a.count * (snow ? 6 : 5)));
  }
}
