/** Flames for hearths, braziers, candles: a box in which the picture is marched through a moving field, so a flame has depth from every side. Lays light over the picture; casts none and throws no shadow (lamps.ts has the light of a fire). One draw call for all fires of a group. */
import * as THREE from 'three/webgpu';
import { G } from '../psmaterial';
import { type Shared, type Twin } from './materials';
import { common } from './wgsl';
import { T, tex, type N } from './gpu';

/** [kind: 0 wood fire, 1 candle; x, y, z of the middle of the foot; width, height, depth; seed], metres, in the axes of the prop: P.fire in tools/hd-props/kit.py */
export type Fire = [number, number, number, number, number, number, number, number];

const lib = T.wgsl(/* wgsl */`
fn fh(i: vec3i) -> f32 { let u = vec3u(bitcast<vec3u>(i)); var n = (u.x * 1597334677u) ^ (u.y * 3812015801u) ^ (u.z * 2798796415u); n = (n ^ (n >> 16u)) * 2246822519u; n = n ^ (n >> 13u); return f32(n) / 4294967295.; }
fn fn3(p: vec3f) -> f32 { let c = floor(p); var f = p - c; f = f * f * f * (f * (f * 6. - 15.) + 10.); let i = vec3i(c);
  let a = mix(mix(fh(i), fh(i + vec3i(1, 0, 0)), f.x), mix(fh(i + vec3i(0, 1, 0)), fh(i + vec3i(1, 1, 0)), f.x), f.y);
  let b = mix(mix(fh(i + vec3i(0, 0, 1)), fh(i + vec3i(1, 0, 1)), f.x), mix(fh(i + vec3i(0, 1, 1)), fh(i + vec3i(1, 1, 1)), f.x), f.y); return mix(a, b, f.z); }
// how much a place in a wood fire gives off (x) and how hot it is (y): tongues that come and go, hollow, dragged aside by the draught
fn hearthAt(p: vec3f, t: f32, h: vec3f, sd: f32) -> vec2f {
  let v = clamp(p.y / h.y, 0., 1.); let up = pow(v, .8); let r0 = length(p.xz / h.xz); if (r0 > 1.25) { return vec2f(0.); }
  let w = fn3(vec3f(p.x * 5. + sd, p.y * 6. - t * 1.9, p.z * 5.)) - .5; let w2 = fn3(vec3f(p.x * 13., p.y * 13. - t * 3.4, p.z * 13. + sd)) - .5;
  let X = p.x + (w * .16 + w2 * .11) * up * h.y / .45; let Z = p.z + (fn3(vec3f(p.x * 5., p.y * 6. - t * 1.9, p.z * 5. + 17.)) - .5) * .10 * v;
  let cell = fn3(vec3f(X * 17. + sd, t * .55, Z * 11.)); let big = fn3(vec3f(X * 5. + sd, t * .35, 7.)); let edge = 1. - smoothstep(.62, 1., length(vec2f(X, Z) / h.xz));
  let top = (pow(cell, 2.2) * 1.15 + .16) * (.45 + .95 * big) * edge * (.75 + .5 * fn3(vec3f(sd, t * 1.1, 3.))); let d0 = (top - v) * 1.7 + w2 * .35 * v - .02; if (d0 < -.25) { return vec2f(0.); }
  let d = d0 + (fn3(vec3f(p.x * 31. + 3., p.y * 24. - t * 5.5, p.z * 31.)) - .5) * .20; let q = (d - .07) / .06; let core = smoothstep(.04, .6, d) * .20;
  let fade = (smoothstep(0., .22, v) * (1. - smoothstep(.72, .98, v)) * .95 + .05 * smoothstep(0., .03, v) * edge) * (1. - smoothstep(.95, 1.2, r0)); return vec2f((exp(-q * q) + core) * fade, clamp(.80 - v * 1.15 + core * 1.3, 0., 1.));
}
var<private> gCover: vec4f;
fn hot(h: f32) -> vec3f { let a = vec3f(1., .13, .010); let b = vec3f(1., .30, .035); let c = vec3f(1., .50, .12); return select(mix(b, c, h * 2. - 1.), mix(a, b, h * 2.), h < .5); }
fn candleAt(p: vec3f, t: f32, sd: f32, Hf: f32) -> vec2f {
  let y = p.y / Hf; let bend = (fn3(vec3f(sd, t * 1.6, 0.)) - .5) * .0167 * y * y + (fn3(vec3f(sd, t * 5. + y * 2., 9.)) - .5) * .003 * y * y; let r = length(p.xz - vec2f(bend, bend * .4)); let v = max(y, 0.) / (.80 + .10 * (fn3(vec3f(sd, t * 2.2, 5.)) - .5)); if (v > 1.) { return vec2f(0.); }
  let u = clamp((v - .30) / .70, 0., 1.); let R = .0066 * Hf / .045 * pow(clamp(v / .30, 0., 1.), .55) * select(pow(max(cos(u * 1.5708), 0.), .80) * (1. - .25 * u), 1., v < .30); let d = 1. - r / max(R, 1e-5); let g = (v - .22) / .12;
  return vec2f(smoothstep(0., .7, d) * (.10 + 1.05 * smoothstep(.16, .55, v)) * (1. - .30 * smoothstep(.7, 1., v)) * (1. - .55 * exp(-g * g) * smoothstep(.3, .9, d)), v);
}
`);
const flameFn = T.wgslFn(/* wgsl */`fn flame(F: texture_2d<f32>, dep: texture_depth_2d, px: vec2f, W: vec3f, o: vec3f, size: vec4f, ax: vec3f, t: f32, k: f32) -> vec4f {
  // from the world into the box: the prop is only ever turned about the vertical
  let X = normalize(vec3f(ax.x, 0., ax.z)); let Z = vec3f(-X.z, 0., X.x); let cam = fr(F, CAM).xyz; let D = W - cam; let far = length(D); let rd0 = D / far; let kind = floor(size.w / 1000.); let sd = size.w - kind * 1000.; let time = t + sd * 3.7;
  let rd = vec3f(dot(rd0, X), rd0.y, dot(rd0, Z)); let ro = o - rd * far; let h = size.xyz; let iv = 1. / select(rd, vec3f(1e-6), abs(rd) < vec3f(1e-6)); let a = (vec3f(-h.x, 0., -h.z) - ro) * iv; let b = (h - ro) * iv; let n3 = min(a, b);
  let near = max(max(max(n3.x, n3.y), n3.z), .03); let scene = length(worldAt(F, px / fr(F, SIZE).xy, textureLoad(dep, vec2i(px), 0)) - cam); let end = min(far, scene); if (end <= near) { discard; }
  let L = end - near; let fog = fr(F, FOG); let q = sat((near - fog.x) / (fog.y - fog.x)); let clear = 1. - q * (2. - q) * fog.z; let j = ign(px, fr(F, SIZE).w); var c = vec3f(0.);
  if (kind < .5) {
    let N = i32(clamp(26. - near * 1.6, 10., 24.)); let dt = L / f32(N); for (var i = 0; i < N; i++) { let e = hearthAt(ro + rd * (near + (f32(i) + j) * dt), time, h, sd); c += hot(e.y) * e.x; } c *= dt * 80.;
    for (var i = 0; i < 5; i++) { // sparks: thrown up one after the other, dying as they climb
      let life = .9 + .8 * fh(vec3i(i, 3, i32(sd))); let u = time / life + fh(vec3i(i, 7, 1)); let g = i32(floor(u)); let f = fract(u); if (fh(vec3i(i, g, 5)) > .30) { continue; }
      let p0 = vec3f((fh(vec3i(i, g, 1)) - .5) * h.x * 1.1, f * h.y * (.8 + .6 * fh(vec3i(i, g, 2))) + .02, (fh(vec3i(i, g, 3)) - .5) * h.z); let p = p0 + vec3f(sin(f * 7. + f32(g)) * .03 * f, 0., cos(f * 5. + f32(i)) * .02 * f); let s = dot(p - ro, rd); if (s < near || s > end) { continue; }
      let r = length(p - ro - rd * s); let w = max(.0011, s * .0007); c += vec3f(1., .36, .06) * exp(-r * r / (w * w)) * (1. - f) * 9. * sq(.0011 / w); }
  } else {
    let N = 12; let dt = L / f32(N); for (var i = 0; i < N; i++) { let e = candleAt(ro + rd * (near + (f32(i) + j) * dt), time, sd, h.y); c += vec3f(1., .56, .16) * e.x * 620. + vec3f(.05, .16, 1.) * e.x * 420. * (1. - smoothstep(.04, .26, e.y)); } c *= dt * .045 / h.y;
  }
  c *= k * clear; if (max(c.r, c.b) < .003) { discard; } gCover = vec4f(min(lum(c) * 1.5, .9)); return vec4f(c, 1.);
}`, [common, lib]);

/** How strong the fire burns just now: the castle flickers all its fire lamps together, and the flames go with them. */
export const burning = (mission: string) => (mission.startsWith('m5') ? 0.45 + 0.55 * Math.min(1.5, G.uFlash.value.r / 0.98) : 0.92 + 0.08 * Math.sin(G.uTime.value * 7.3) * Math.sin(G.uTime.value * 3.1));

/** What candles, and the little bulbs of a chandelier on its own arms and glass, throw on the things around them: no shadow but the one a candle has under itself, no part in the baked light, the guards know nothing of it. It shines through things, so it ends at REACH. Unit as in lamps.ts: power over distance squared. */
const shineFn = T.wgslFn(/* wgsl */`fn shine(F: texture_2d<f32>, dep: texture_depth_2d, gA: texture_2d<f32>, gN: texture_2d<f32>, gM: texture_2d<f32>, px: vec2f, at: vec4f, n: f32, wide: f32, bulb: f32, t: f32, k: f32) -> vec4f {
  let ip = vec2i(px); let z = textureLoad(dep, ip, 0); if (z < .01 || z >= 1.) { discard; } /* the gun, the sky */ let cam = fr(F, CAM).xyz; let seen = 1. - smoothstep(12., 15., length(at.xyz - cam)); if (seen <= 0.) { discard; } let P = worldAt(F, px / fr(F, SIZE).xy, z); let D = at.xyz - P; let d2 = dot(D, D); if (d2 > at.w * at.w) { discard; } let d = sqrt(d2); let l = D / max(d, 1e-4); let N = normalize(textureLoad(gN, ip, 0).xyz); let c = dot(N, l); if (c <= 0.) { discard; }
  let A = textureLoad(gA, ip, 0).rgb; let M = textureLoad(gM, ip, 0); let h = normalize(l + normalize(cam - P)); let g = 2. / sq(sq(clamp(M.r + (.02 + wide) / max(d, .03), .12, 1.))) - 2.; let glint = min(pow(max(dot(N, h), 0.), g) * (g + 8.) * .125, 40.); /* cloth and stone scatter it, metal only mirrors it */ let back = A * A * (1. - M.g) + mix(vec3f(.04), A * A, M.g) * glint; let edge = sq(1. - sq(d2 / (at.w * at.w))); let low = smoothstep(.2, .4, D.y); let foot = mix(1., smoothstep(mix(.05, .15, low), mix(.2, .5, low), length(D.xz) / max(D.y, 1e-3)), step(0., D.y)); // the candle, and more so its pan, stand in their own light: on the table it is brightest in a ring a hand's breadth away
  let s = dot(at.xyz, vec3f(3.1, 7.7, 5.3)); let draught = 1. + (1. - bulb) * (.05 * (fn3(vec3f(s, t * 5.5, 1.)) - .5) + .10 * (fn3(vec3f(s, t * 1.3, 4.)) - .5));
  let fog = fr(F, FOG); let q = sat((length(P - cam) - fog.x) / (fog.y - fog.x)); let v = back * mix(vec3f(1., .60, .27) * .22, vec3f(1., .76, .45) * .45, bulb) * (n * c / (d2 + .02 + wide * wide) * seen * edge * foot * draught * k * (1. - q * (2. - q) * fog.z)); if (v.r < .0006) { discard; } gCover = vec4f(0.); return vec4f(v, 1.); }`, [common, lib]);
const REACH = 1, BULB = 0.6, NEAR = 0.2; let ball0: THREE.BufferGeometry | null = null; const shines = new Map<string, Twin>();
/** One light for flames closer together than NEAR; how far they stand apart softens it. */
export function shine(at: { m: THREE.Matrix4; fires: Fire[] }[], sh: Shared, mission: string, name: string): { mesh: THREE.InstancedMesh; way: 'air' } | null {
  const L: { p: THREE.Vector3; n: number; w: number; bulb: boolean }[] = []; for (const { m, fires } of at) { const own: { p: THREE.Vector3; all: THREE.Vector3[]; bulb: boolean }[] = []; for (const [kind, x, y, z, , h] of fires) { if (!kind) continue; const p = new THREE.Vector3(x, y + h * 0.45, z).applyMatrix4(m), o = own.find((q) => q.bulb === (kind === 2) && q.p.distanceTo(p) < NEAR); if (o) { o.all.push(p); o.p.set(0, 0, 0); for (const q of o.all) o.p.addScaledVector(q, 1 / o.all.length); } else own.push({ p: p.clone(), all: [p], bulb: kind === 2 }); } for (const { p, all, bulb } of own) L.push({ p, bulb, n: all.length, w: Math.sqrt(all.reduce((t, q) => t + q.distanceToSquared(p), 0) / all.length) }); } if (!L.length) return null;
  const id = mission.startsWith('m5') ? 'm5' : ''; let t = shines.get(id); ball0 ??= new THREE.BoxGeometry(2, 2, 2);
  if (!t) {
    const m = new THREE.NodeMaterial(); m.name = 'candle light'; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = m.depthTest = false; m.side = THREE.BackSide; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    const now = T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = G.uTime.value; });
    m.fragmentNode = T.outputStruct(shineFn({ F: tex(sh.F), dep: sh.depthCopy, gA: sh.gA, gN: sh.gN, gM: sh.gM, px: T.screenCoordinate.xy, at: T.vec4(T.modelWorldMatrix.mul(T.vec4(T.attribute('glow', 'vec4').xyz, 1)).xyz, T.attribute('glow', 'vec4').w).toVarying(), n: T.attribute('many', 'vec3').toVarying().x, wide: T.attribute('many', 'vec3').toVarying().y, bulb: T.attribute('many', 'vec3').toVarying().z, t: now, k: T.float(1) }), T.expression('gCover', 'vec4')); shines.set(id, (t = { mat: m, way: 'air', name: 'candle light', sets: [], used: Infinity, files: [] }));
  }
  const g = new THREE.BufferGeometry(), A = new Float32Array(L.length * 4), M = new Float32Array(L.length * 3), mesh = new THREE.InstancedMesh(g, t.mat, L.length), all = new THREE.Box3(); for (const [q, x] of Object.entries(ball0.attributes)) g.setAttribute(q, x); g.setIndex(ball0.index); g.setAttribute('glow', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('many', new THREE.InstancedBufferAttribute(M, 3));
  L.forEach(({ p, n, w, bulb }, i) => { const R = bulb ? BULB : REACH; A.set([p.x, p.y, p.z, R], i * 4); M.set([n, w, +bulb], i * 3); mesh.setMatrixAt(i, one.makeTranslation(p.x, p.y, p.z).scale(new THREE.Vector3(R, R, R))); all.expandByPoint(p.clone().addScalar(R)).expandByPoint(p.clone().addScalar(-R)); });
  mesh.boundingSphere = all.getBoundingSphere(new THREE.Sphere()); mesh.matrixAutoUpdate = false; mesh.renderOrder = -1; mesh.name = name + ' light'; mesh.userData.hdWay = 'air'; return { mesh, way: 'air' };
}

let box: THREE.BufferGeometry | null = null; const kinds = new Map<string, Twin>(), one = new THREE.Matrix4();
export function flames(at: { m: THREE.Matrix4; fires: Fire[] }[], sh: Shared, mission: string, name: string): { mesh: THREE.InstancedMesh; way: 'air' } | null {
  if (!at.some((p) => p.fires.some((f) => f[0] < 2))) return null; if (!box) { box = new THREE.BoxGeometry(2, 1, 2).translate(0, 0.5, 0); const n = box.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 1, 0, 0); /* carries the prop's x axis into the world, for the way back */ }
  const id = mission.startsWith('m5') ? 'm5' : ''; let t = kinds.get(id);
  if (!t) {
    const m = new THREE.NodeMaterial(); m.name = 'prop flame'; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = m.depthTest = false; m.side = THREE.BackSide; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    const now = T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = G.uTime.value; }), k = T.uniform(1).onRenderUpdate((_: unknown, s: N) => { s.value = burning(id); }), size = T.attribute('fire', 'vec4').toVarying();
    m.fragmentNode = T.outputStruct(flameFn({ F: tex(sh.F), dep: sh.depthCopy, px: T.screenCoordinate.xy, W: T.positionWorld, o: T.positionGeometry.mul(size.xyz).toVarying(), size, ax: (T.normalWorldGeometry ?? T.normalWorld).toVarying(), t: now, k }), T.expression('gCover', 'vec4')); kinds.set(id, (t = { mat: m, way: 'air', name: 'flame', sets: [], used: Infinity, files: [] }));
  }
  const all = at.flatMap((p) => p.fires.filter((f) => f[0] < 2).map((f) => ({ f, m: p.m }))), g = new THREE.BufferGeometry(), F = new Float32Array(all.length * 4), v = new THREE.Vector3(), mesh = new THREE.InstancedMesh(g, t.mat, all.length); for (const [q, x] of Object.entries(box.attributes)) g.setAttribute(q, x); g.setIndex(box.index); g.setAttribute('fire', new THREE.InstancedBufferAttribute(F, 4));
  const ball = new THREE.Box3(); all.forEach(({ f, m }, i) => { const [kind, x, y, z, w, h, d, sd] = f; F.set([w / 2, h, d / 2, kind * 1000 + (Math.abs(sd * 7.31 + i * 3.17) % 97)], i * 4); one.makeTranslation(x, y, z).scale(v.set(w / 2, h, d / 2)).premultiply(m); mesh.setMatrixAt(i, one); ball.union(new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1)).applyMatrix4(one)); });
  mesh.boundingSphere = ball.getBoundingSphere(new THREE.Sphere()); mesh.matrixAutoUpdate = false; mesh.name = name + ' flame'; mesh.userData.hdWay = 'air'; return { mesh, way: 'air' };
}
