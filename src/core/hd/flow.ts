/** White water on its way (a flood over a spillway, a jet from a mouth) for the realistic picture. The mission draws the sheet in classic with a shader of its own and tags it with `userData.hdOwn` of kind 'flow'; its twin lies on the same mesh. uv.x runs across from 0 to 1, uv.y down the stream in metres. */
import * as THREE from 'three/webgpu';
import { G } from '../psmaterial';
import type { Shared } from './materials';
import { common } from './wgsl';
import { T, tex, type N } from './gpu';

export interface Flow { kind: 'flow'; /** metres across */ wide: number; /** 0 a torn jet, 1 a sheet that covers what lies under it */ body: number; /** metres after which it runs out, 0 never */ fade: number; /** metres a second */ speed: number; /** how strong it runs just now, 0 to 1 */ on: () => number; /** light where it is, as the game tells it */ lit: () => THREE.Color; /** the sky stands over it */ open: boolean; /** lamps that shine on it: place, linear colour at 1 m, whether it burns */ lamps: { at: [number, number, number]; col: [number, number, number]; on: () => boolean }[] }

const live = (get: () => number) => T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = get(); });
const lib = T.wgsl(/* wgsl */`
var<private> gFlow: vec4f;
fn streaks(u: f32, s: f32, t: f32, px: f32) -> f32 {
  let mid = 1. - smoothstep(.25, .9, px * 9.); let fine = 1. - smoothstep(.25, .9, px * 34.); let w = (vnoise(vec3f(u * .9, s * .5 - t * .8, 4.)) - .5) * .5;
  // torn into threads: the large shapes only lean on it, the lace between them is the finer noise folded at its middle
  let lace = 1. - abs(2. * vnoise(vec3f(u * 9. + w * 6., s * 2.6 - t * 2.9, 6.)) - 1.); let thread = 1. - abs(2. * vnoise(vec3f(u * 27. + w * 9., s * 6.5 - t * 7., 7.)) - 1.);
  return vnoise(vec3f(u * 1.3, s * .35 - t * .55, 1.)) * .20 + vnoise(vec3f(u * 6. + w * 3., s * 1.3 - t * 1.6, 2.)) * .20 + mix(.5, lace, mid) * .24 + mix(.5, thread, mid) * .20 + mix(.5, vnoise(vec3f(u * 60., s * 14. - t * 15., 5.)), fine) * .16; }
`, [common]);
const drawFn = (n: number) => T.wgslFn(/* wgsl */`fn flowing(F: texture_2d<f32>, P: vec3f, uv: vec2f, t: f32, on: f32, wide: f32, body: f32, fade: f32, open: f32, lit: vec3f, side: vec3f${Array.from({ length: n }, (_, i) => `, l${i}: vec4f, c${i}: vec3f`).join('')}) -> vec4f {
  let cam = fr(F, CAM).xyz; var V = cam - P; let dist = length(V); V /= dist; var Ng = normalize(cross(dpdx(P), dpdy(P))); Ng *= sign(dot(Ng, V) + 1e-5); let u = uv.x * wide; let s = uv.y; let px = max(length(dpdx(P)), length(dpdy(P)));
  let e = max(.015, px * .7); let a = streaks(u, s, t, px); let gu = (streaks(u + e, s, t, px) - streaks(u - e, s, t, px)) / (2. * e); let rim = min(.16, .3 / wide); let edge = smoothstep(0., rim, uv.x) * smoothstep(1., 1. - rim, uv.x);
  let torn = smoothstep(1.05 - on * .75, 1.25 - on * .5, a + .35 * edge) * edge; let foam = smoothstep(.36, .70, a + .10 * (1. - edge)); var n = normalize(Ng - side * clamp(gu * .16, -1.2, 1.2)); n = normalize(n + V * max(0., .05 - dot(n, V))); let nv = max(dot(n, V), .02);
  let amb = lit + skyAt(F, normalize(n + vec3f(0., .5, 0.)), 0.) * .7 * open + fr(F, FLASH).rgb * fr(F, FLASH).w * .3 * open; var L = amb; var glint = vec3f(0.); let rough = mix(.16, .55, foam);
  ${Array.from({ length: n }, (_, i) => `if (l${i}.w > 0.) { let d = l${i}.xyz - P; let r2 = dot(d, d); let l = d / sqrt(r2); let h = normalize(l + V); let nl = max(dot(n, l), 0.); let q = c${i} * l${i}.w / (r2 + 1.); L += q * (nl * .75 + .25); glint += q * nl * min(dggx(max(dot(n, h), 0.), rough * rough) * vsmith(nv, max(nl, .02), rough * rough), 60.) * (.02 + .98 * pow(1. - max(dot(V, h), 0.), 5.)); }`).join('\n  ')}
  let F0 = .02 + .98 * pow(1. - nv, 5.); let R = reflect(-V, n); let green = vec3f(.034, .050, .042) * L; let white = vec3f(.70, .76, .77) * L * .32 * (.72 + .28 * smoothstep(.35, .9, a)); var c = mix(green + skyAt(F, normalize(vec3f(R.x, abs(R.y) + .02, R.z)), 0.) * F0 * open, white, foam) + glint;
  c *= mix(1., .55 + .45 * torn, body); let run = select(1., smoothstep(fade, fade * .2, s), fade > 0.); let al = max(torn * .85, body * .97 * smoothstep(0., rim * .35, uv.x) * smoothstep(1., 1. - rim * .35, uv.x)) * run * min(1., on * 3.); if (al < .004) { discard; }
  let fog = fr(F, FOG); let q = sat((dist - fog.x * .5) / (fog.y * 1.4)); let haze = skyAt(F, normalize(vec3f(-V.x, .02, -V.z)), 0.); c = mix(c, haze, q * (2. - q) * .97 * open); gFlow = vec4f(al * .85); return vec4f(max(c, vec3f(0.)) * al, 1. - al);
}`, [common, lib]);

export function flow(o: Flow, src: THREE.Mesh, sh: Shared): THREE.Mesh {
  src.updateWorldMatrix(true, false); const g = new THREE.BufferGeometry(), M = src.matrixWorld; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(src.geometry.attributes.position.array), 3)); g.applyMatrix4(M as never); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(src.geometry.attributes.uv.array), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(src.geometry.index!.array), 1));
  const m = new THREE.NodeMaterial(); m.name = 'flow'; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; const side = new THREE.Vector3(1, 0, 0).transformDirection(M as never);
  const args: Record<string, N> = { F: tex(sh.F), P: T.positionWorld, uv: T.uv(), t: live(() => G.uTime.value * o.speed * 0.42), on: live(o.on), wide: T.float(o.wide), body: T.float(o.body), fade: T.float(o.fade), open: T.float(o.open ? 1 : 0), lit: T.uniform(new THREE.Color()).onRenderUpdate((_: unknown, s: N) => { const c = o.lit(); s.value.setRGB(c.r ** 2.2, c.g ** 2.2, c.b ** 2.2); }), side: T.vec3(side.x, side.y, side.z) };
  o.lamps.forEach((l, i) => { args['l' + i] = T.vec4(T.vec3(...l.at), live(() => (l.on() ? 1 : 0))); args['c' + i] = T.vec3(...l.col); });
  m.fragmentNode = T.outputStruct(drawFn(o.lamps.length)(args), T.expression('gFlow', 'vec4')); const mesh = new THREE.Mesh(g, m); mesh.name = 'flow'; mesh.renderOrder = 3; return mesh;
}
