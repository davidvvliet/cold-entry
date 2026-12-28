/** Open sea in a gale and a gas flare for the realistic picture. A mission draws both itself in classic, with shaders of its own; it tags the object with `userData.hdOwn` (interface Own) and this file draws its twin: same waves, so whoever stands on a wet landing gets wet by the wave he sees. */
import * as THREE from 'three/webgpu';
import { G } from '../psmaterial';
import type { Shared } from './materials';
import { common } from './wgsl';
import { T, tex, type N } from './gpu';
import { cityTwin, type CityOwn } from './city';
import { flow, type Flow } from './flow';
import { glowTwin, type GlowOwn } from './glow';
import { below, belowQuality, campTwin, shore, type BelowOwn, type CampOwn, type ShoreOwn } from './below';
import type { Quality } from '../mode';

/** What a mission leaves on its classic object. Numbers in metres and seconds; `now` values are read every frame. */
export type Own =
  | CityOwn
  | BelowOwn
  | ShoreOwn
  | CampOwn
  | GlowOwn
  | Flow
  | { kind: 'sea'; /** wave: direction times 2 pi / length (x, z), height, speed of phase */ swell: number[][]; /** middle, and from where to where the swell dies out */ calm: [number, number, number, number]; /** lamps over the water: x, y, z, r, g, b (linear, at 1 m) */ lamps: number[][]; /** a flame that shines on it: place, and its strength just now */ fire: [number, number, number]; burn: () => number; /** body that stands over the water, x0, y0, z0, x1, z1, and its round legs x, z, radius */ hull: number[]; legs: number[][] }
  | { kind: 'flare'; /** foot of the flame in the world, and height */ foot: [number, number, number]; high: number; burn: () => number; /** -1..1: which way the wind lays it, along x */ lean: () => number };

const f = (x: number) => { const s = x.toFixed(5); return s.includes('.') ? s : s + '.'; }, v3 = (a: number[]) => `vec3f(${a.slice(0, 3).map(f).join(', ')})`;
const live = (get: () => number) => T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = get(); });

function sea(o: Extract<Own, { kind: 'sea' }>, src: THREE.BufferGeometry, sh: Shared): THREE.Mesh {
  const waveFn = T.wgslFn(/* wgsl */`fn swell(p: vec2f, t: f32) -> vec3f { var y = 0.; var d = vec2f(0.); ${o.swell.map((s) => `{ let a = dot(p, vec2f(${f(s[0])}, ${f(s[1])})) - t * ${f(s[3])}; y += ${f(s[2])} * sin(a); d += vec2f(${f(s[0])}, ${f(s[1])}) * ${f(s[2])} * cos(a); }`).join(' ')} let k = smoothstep(${f(o.calm[3])}, ${f(o.calm[2])}, length(p - vec2f(${f(o.calm[0])}, ${f(o.calm[1])}))); return vec3f(y, d) * k; }`);
  const H = o.hull, lamps = o.lamps.map((l) => `glint += lampOn(${v3(l)}, ${v3(l.slice(3))}, P, n, V, rough, foamN, &foamL);`).join('\n  ');
  const legs = o.legs.map(([x, z, r]) => `{ let c = P.xz - vec2f(${f(x)}, ${f(z)}); let a = dot(R.xz, R.xz); let b = dot(c, R.xz); let q = b * b - a * (dot(c, c) - ${f(r * r)}); if (q > 0. && b < 0.) { let s = (-b - sqrt(q)) / max(a, 1e-5); let h = P.y + R.y * s; if (h < ${f(H[1])} && s < hit) { hit = s; let nn = normalize(vec3f(c.x + R.x * s, 0., c.y + R.z * s)); env = mix(vec3f(.30), vec3f(.16, .035, .02), smoothstep(3.6, 3.2, h)) * lightAt(P + R * s, nn, burn, amb); } } ring = min(ring, length(c) - ${f(r)}); tail = max(tail, wake(P.xz - vec2f(${f(x)}, ${f(z)}), ${f(r)})); }`).join('\n  ');
  const lib = T.wgsl(/* wgsl */`
var<private> gSea: vec4f;
fn lampOn(L: vec3f, col: vec3f, P: vec3f, n: vec3f, V: vec3f, rough: f32, fn_: vec3f, foam: ptr<function, vec3f>) -> vec3f {
  let d = L - P; let r2 = dot(d, d); let l = d / sqrt(r2); let h = normalize(l + V); let nl = max(dot(n, l), 0.); let nv = max(dot(n, V), .02); let a = rough * rough; let e = col / (r2 + 1.);
  *foam += e * max(dot(fn_, l) * .7 + .3, 0.); return e * nl * min(dggx(max(dot(n, h), 0.), a) * vsmith(nv, max(nl, .02), a), 400.) * (.02 + .98 * pow(1. - max(dot(V, h), 0.), 5.));
}
fn lightAt(p: vec3f, n: vec3f, burn: f32, amb: vec3f) -> vec3f { let d = ${v3(o.fire)} - p; let r2 = dot(d, d); return amb + vec3f(1., .42, .11) * burn * 60. / (r2 + 20.) * max(dot(n, d / sqrt(r2)), 0.); }
fn wake(r: vec2f, rad: f32) -> f32 { return smoothstep(24., 1., r.x) * step(0., r.x) * smoothstep(1.5 + r.x * .03, 0., abs(abs(r.y) - rad * .9 - r.x * .07)); }
// height of the chop that the wind raises on the swell: ridges, sharp at the crest, running with the wind
fn chop(p: vec2f, t: f32, px: f32) -> f32 {
  var y = 0.; var a = .15; var q = p * .42; for (var i = 0; i < 5; i++) { let w = 1. - smoothstep(.25, .6, px * .42 * exp2(f32(i) * 1.02)); if (w <= 0.) { break; } let m = q + vec2f(-t * (.55 + .22 * f32(i)), t * .07 * f32(i)); let s = 1. - abs(2. * vnoise(vec3f(m.x, m.y * .62, t * .22 + f32(i) * 7.)) - 1.); y += a * w * s * s; a *= .46; q = vec2f(q.x * 1.83 - q.y * .82, q.x * .82 + q.y * 1.83); } return y; }
`, [common]);
  const drawFn = T.wgslFn(/* wgsl */`fn sea(F: texture_2d<f32>, P0: vec3f, sw: vec3f, t: f32, burn: f32) -> vec4f {
  let P = P0; let cam = fr(F, CAM).xyz; var V = cam - P; let dist = length(V); V /= dist; let px = length(dpdx(P.xz)) + length(dpdy(P.xz)); let e = max(.03, px * .7); let y0 = chop(P.xz, t, px); let gx = (chop(P.xz + vec2f(e, 0.), t, px) - y0) / e; let gz = (chop(P.xz + vec2f(0., e), t, px) - y0) / e;
  let rip = smoothstep(.05, .012, px); let q9 = P.xz * 9. - vec2f(t * 3.1, 0.); let fine = (vec2f(vnoise(vec3f(q9, t)), vnoise(vec3f(q9 + 31., t))) - .5) * .16 * rip;
  var n = normalize(vec3f(-sw.y - gx - fine.x, 1., -sw.z - gz - fine.y)); n = normalize(n + V * max(0., .03 - dot(n, V))); let nv = max(dot(n, V), .02); let rough = clamp(.10 + .20 * sqrt(sat(px * 1.6)), .10, .36);
  var R = reflect(-V, n); R.y = abs(R.y) + .01; R = normalize(R); let amb = skyAt(F, vec3f(0., 1., 0.), 0.) * .8 + fr(F, FLASH).rgb * fr(F, FLASH).w * .12;
  // what the water mirrors: the sky, or the rig that stands in it
  var env = skyAt(F, normalize(vec3f(R.x, R.y + .12 * rough, R.z)), 0.); var hit = 1e5; var ring = 1e5; var tail = 0.; let up = (${f(H[1])} - P.y) / max(R.y, .01); let at = P.xz + R.xz * up; let over = smoothstep(0., 2.5, min(min(at.x - ${f(H[0])}, ${f(H[3])} - at.x), min(at.y - ${f(H[2])}, ${f(H[4])} - at.y))); env = mix(env, amb * .10 + vec3f(1., .62, .3) * .006, over); if (over > .5) { hit = up; }
  ${legs}
  let F0 = .02 + .98 * pow(1. - nv, 5.) / (1. + 3. * rough); var foamL = amb; let foamN = normalize(n + vec3f(0., .6, 0.)); var glint = vec3f(0.);
  ${lamps}
  { // the fire is no point: metres of it, so its image in the water is broad and soft
    let L = ${v3(o.fire)}; let col = vec3f(1., .42, .11) * burn * 620.; glint += lampOn(L, col * .5, P, n, V, max(rough, .17), foamN, &foamL); glint += lampOn(L + vec3f(2., 4., 0.), col * .5, P, n, V, max(rough, .24), foamN, &foamL); }
  // light that goes into a wave and comes out green on the thin side of its crest
  let thin = smoothstep(.35, 1.5, P.y + y0) * pow(sat(1. - nv), 1.5); let body = vec3f(.004, .012, .013) * (lum(foamL) * 1.5 + .2 * lum(amb)) + vec3f(.05, .20, .16) * thin * foamL * .30;
  var c = body * (1. - F0) + env * F0 + glint;
  // foam: born on breaking crests, torn into threads down the wind. It is a net of bubbles with holes at every size: how much there is moves the threshold, so thin foam is lace and never a film
  let w = P.xz - vec2f(t * 1.1, t * .16); let warp = vec2f(vnoise(vec3f(w * .7, t * .1)), vnoise(vec3f(w * .7 + 19., t * .1))) - .5; let thread = vnoise(vec3f(w.x * .15 + warp.x * .6, w.y * 1.35 + warp.y * 1.4, 3.));
  let r1 = 1. - abs(2. * vnoise(vec3f(w.x * 1.5 + warp.x * 2.2, w.y * 2.5 + warp.y * 2.2, t * .16)) - 1.); let r2 = 1. - abs(2. * vnoise(vec3f(vec2f(w.x * .80 - w.y * .60, w.x * .60 + w.y * .80) * 6.3 + warp * 6., t * .3)) - 1.); let r3 = 1. - abs(2. * vnoise(vec3f(vec2f(w.x * .45 - w.y * .89, w.x * .89 + w.y * .45) * 17. + warp * 16., t * .5)) - 1.);
  let lace = mix(.62, r1, smoothstep(.9, .3, px)) * .40 + mix(.62, r2, smoothstep(.22, .07, px)) * .36 + mix(.62, r3, smoothstep(.07, .02, px)) * .24;
  let crest = smoothstep(.78, 1.55, P.y + y0 * 1.5 + (thread - .5) * 1.1); let much = sat(crest * .85 + smoothstep(.70, .92, thread) * .34 * smoothstep(-.9, .6, P.y) + smoothstep(2.2, 0., ring) * .75 + tail * .55); let soft = .10 + .25 * smoothstep(.04, .5, px);
  let near = smoothstep(.09, .02, px); let edge = .98 - much * .52;
  // close by: a thin film at the rim, the body only further in, and the finest net as bubbles that have come loose
  let body2 = mix(smoothstep(edge - soft, edge + soft, lace), .38 * smoothstep(edge - soft - .06, edge, lace) + .62 * smoothstep(edge, edge + .20, lace) + .24 * smoothstep(.74, 1., r3) * smoothstep(edge - .30, edge - .04, lace), near);
  let foam = min(1., smoothstep(0., .25, much) * body2 * (.3 + .5 * much + .45 * smoothstep(.6, .95, lace))) * smoothstep(420., 90., dist);
  // the fire dyes it, but white water stays paler than what it is lit by
  let white = mix(vec3f(lum(foamL)), foamL, .5); let bub = mix(.72 + .5 * r3 * rip + .14 * (1. - rip), .44 + .34 * r2 + .46 * r3 * r3, near); c = mix(c, vec3f(.62, .67, .69) * white * .32 * bub, foam * .9);
  // spray and rain between him and it
  let fog = fr(F, FOG); let q = sat((dist - fog.x * .5) / (fog.y * 1.4)); let haze = skyAt(F, normalize(vec3f(-V.x, .02, -V.z)), 0.); c = mix(c, haze, q * (2. - q) * .97); gSea = vec4f(.85); return vec4f(max(c, vec3f(0.)), 0.);
}`, [common, lib]);
  const m = new THREE.NodeMaterial(), F = tex(sh.F), t = live(() => G.uTime.value), b = live(o.burn); m.name = 'sea'; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide;
  const p = T.positionGeometry, sw = waveFn({ p: p.xz, t }), W = T.vec3(p.x, p.y.add(sw.x), p.z).toVar(), clip = T.cameraProjectionMatrix.mul(T.cameraViewMatrix).mul(T.vec4(W, 1)).toVar();
  m.vertexNode = T.vec4(clip.xy, T.min(clip.z, clip.w.mul(0.99999)), clip.w); // out to the horizon, past the far plane
  m.fragmentNode = T.outputStruct(drawFn({ F, P0: W.toVarying(), sw: sw.toVarying(), t, burn: b }), T.expression('gSea', 'vec4'));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(src.attributes.position.array, 3)); g.setIndex(new THREE.BufferAttribute(src.index!.array, 1)); const mesh = new THREE.Mesh(g, m); mesh.name = 'sea'; mesh.renderOrder = -20; return mesh;
}

const flareFn = T.wgslFn(/* wgsl */`fn flareOf(F: texture_2d<f32>, dep: texture_depth_2d, px: vec2f, W: vec3f, foot: vec3f, high: f32, t: f32, burn: f32, lean: f32, steps: f32) -> vec4f {
  let cam = fr(F, CAM).xyz; let D = W - cam; let rd = normalize(D); let ro = cam - foot; let lo = vec3f(-10., -.4, -3.4); let hi = vec3f(10., high, 3.4); let iv = 1. / select(rd, vec3f(1e-6), abs(rd) < vec3f(1e-6)); let a = (lo - ro) * iv; let b = (hi - ro) * iv; let n3 = min(a, b); let f3 = max(a, b); let near = max(max(max(n3.x, n3.y), n3.z), .05); var end = min(min(f3.x, f3.y), f3.z);
  let scene = length(worldAt(F, px / fr(F, SIZE).xy, textureLoad(dep, vec2i(px), 0)) - cam); end = min(end, scene); if (end <= near) { discard; }
  let L = end - near; let N = i32(steps); let dt = L / steps; let j = ign(px, fr(F, SIZE).w); var c = vec3f(0.);
  for (var i = 0; i < N; i++) { let p = ro + rd * (near + (f32(i) + j) * dt); let v = p.y / high; if (v < 0. || v > 1.) { continue; }
    // the wind lays it over, the more the higher; rolling lobes climb along it
    let q = vec3f(p.x - lean * pow(v, 1.35) * high * .85, p.y, p.z); let k = high / 9.; let up = t * 9.; let wide = k * (.16 + 1.25 * pow(v, .55) * (1. - .55 * v)); let give = .45 * v + .35 * sqrt(v);
    // what the noises could add at most: outside of that there is no flame, and none of them is reckoned
    if (length(q.xz) > wide * (1. + give) + 2.05 * k * v) { continue; }
    let big = vnoise(vec3f(q.x * .62 / k, (p.y - up) * .42 / k, q.z * .62 / k + t * .7)) - .5; if (length(q.xz + vec2f(2.4, 1.6) * big * k * v) > wide * (1. + give - .55 * smoothstep(.45, 1., v + big * .5)) + .61 * k * v) { continue; }
    let mid = vnoise(vec3f(q.x * 1.7 / k + 5., (p.y - up * 1.25) * 1.05 / k, q.z * 1.7 / k)) - .5; let small = vnoise(vec3f(q.x * 4.6 / k, (p.y - up * 1.5) * 2.6 / k, q.z * 4.6 / k + 3.)) - .5;
    let r = length(vec2f(q.x + (big * 2.4 + mid * .9) * k * v, q.z + (big * 1.6 - mid * .8) * k * v)) / wide; let d = 1. - r + mid * .9 * v + small * .7 * sqrt(v) - .55 * smoothstep(.45, 1., v + big * .5); if (d <= 0.) { continue; }
    let body = smoothstep(0., .55, d); let skin = body * (1. - .55 * smoothstep(.5, 1.1, d)); let heat = sat(1.05 - v * .8 + small * .6 + d * .25); let gap = smoothstep(0., .10, v); // just over the nozzle it is still gas: blue and thin
    c += (mix(vec3f(1., .17, .018), vec3f(1., .52, .13), heat) * skin * gap * (1.5 - v) + vec3f(.05, .14, .5) * body * (1. - gap) * .35) * dt; }
  c *= burn * 7.5 / (high / 9.); let fog = fr(F, FOG); let q = sat((near - fog.x) / (fog.y * 1.3)); c *= 1. - q * .7; if (max(c.r, c.b) < .002) { discard; } gFl = vec4f(min(lum(c), .95)); return vec4f(c, 1. - sat(lum(c)) * .5);
}`, [common, T.wgsl('var<private> gFl: vec4f;')]);
/** Its shine in the rain round it: light scattered once on the way to the eye, reckoned exactly along the line of sight. */
const shineFn = T.wgslFn(/* wgsl */`fn shine(F: texture_2d<f32>, dep: texture_depth_2d, px: vec2f, W: vec3f, at: vec3f, rad: f32, burn: f32) -> vec4f {
  let cam = fr(F, CAM).xyz; let rd = normalize(W - cam); let o = cam - at; let b = dot(o, rd); let h = sqrt(max(dot(o, o) - b * b, .3)); let scene = length(worldAt(F, px / fr(F, SIZE).xy, textureLoad(dep, vec2i(px), 0)) - cam); let s = (atan((scene + b) / h) - atan(b / h)) / h; let edge = sq(1. - sat(h / rad));
  let c = vec3f(1., .40, .10) * s * burn * .16 * edge; if (c.r < .0004) { discard; } gSh = vec4f(0.); return vec4f(c, 1.); }`, [common, T.wgsl('var<private> gSh: vec4f;')]);
function flare(o: Extract<Own, { kind: 'flare' }>, sh: Shared): THREE.Object3D {
  const F = tex(sh.F), t = live(() => G.uTime.value), burn = live(o.burn), mk = (name: string, node: N, extra: string) => { const m = new THREE.NodeMaterial(); m.name = name; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = m.depthTest = false; m.side = THREE.BackSide; m.fragmentNode = T.outputStruct(node, T.expression(extra, 'vec4')); return m; };
  const foot = T.vec3(...o.foot), a = new THREE.Mesh(new THREE.BoxGeometry(20, o.high + 0.4, 6.8).translate(o.foot[0], o.foot[1] + o.high / 2 - 0.2, o.foot[2]), mk('gas flare', flareFn({ F, dep: sh.depthCopy, px: T.screenCoordinate.xy, W: T.positionWorld, foot, high: T.float(o.high), t, burn, lean: live(o.lean), steps: live(() => STEPS[quality]) }), 'gFl'));
  const c: [number, number, number] = [o.foot[0] + 1, o.foot[1] + o.high * 0.45, o.foot[2]], R = 30, s = new THREE.Mesh(new THREE.BoxGeometry(R * 2, R * 2, R * 2).translate(...c), mk('flare shine', shineFn({ F, dep: sh.depthCopy, px: T.screenCoordinate.xy, W: T.positionWorld, at: T.vec3(...c), rad: T.float(R), burn }), 'gSh')); a.renderOrder = -10; s.renderOrder = -11; const g = new THREE.Group(); g.add(s, a); return g;
}

const made = new WeakMap<object, THREE.Mesh[]>(), STEPS: Record<Quality, number> = { ultra: 44, high: 34, medium: 22, low: 14 }; let quality: Quality = 'high';
/** The twins of a tagged object, made once. They stand in world coordinates, and go when the shape of the classic object goes with its level. */
export function ownTwins(o: THREE.Object3D, sh: Shared, q: Quality): THREE.Mesh[] {
  quality = q; belowQuality(q); let l = made.get(o); if (l) return l; const w = o.userData.hdOwn as Own, g = w.kind === 'sea' ? sea(w, (o as THREE.Mesh).geometry, sh) : w.kind === 'flow' ? flow(w, o as THREE.Mesh, sh) : w.kind === 'flare' ? flare(w, sh) : w.kind === 'glows' || w.kind === 'bolt' || w.kind === 'shaft' || w.kind === 'film' ? glowTwin(w, o, sh) : w.kind === 'below' ? below(w, (o as THREE.Mesh).geometry, sh) : w.kind === 'shore' ? shore(w, (o as THREE.Mesh).geometry) : w.kind === 'camp' || w.kind === 'blaze' ? campTwin(w as CampOwn, (o as THREE.Mesh).geometry) : cityTwin(w as CityOwn, (o as THREE.Mesh).geometry, sh); l = (g as THREE.Mesh).isMesh ? [g as THREE.Mesh] : [...g.children] as THREE.Mesh[]; for (const m of l) { m.frustumCulled = false; m.matrixAutoUpdate = false; } made.set(o, l);
  let src: THREE.BufferGeometry | undefined; o.traverse((c) => { src ??= (c as THREE.Mesh).geometry; }); const all = l, gone = () => { src!.removeEventListener('dispose', gone); made.delete(o); for (const m of all) { m.removeFromParent(); m.geometry.dispose(); if (m.name !== 'lightning' /* all strokes share one */) (m.material as THREE.Material).dispose(); } }; src?.addEventListener('dispose', gone); return l;
}
