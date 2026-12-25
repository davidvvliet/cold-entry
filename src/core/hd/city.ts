/** The city round the television tower and the fog it stands in, for the realistic picture. src/missions/m7/city.ts builds both and draws them in classic; this is the same drawing in the other shader language, with relief in the fog and soft edges where it meets the tower. */
import * as THREE from 'three/webgpu';
import { SQUARES, STREETS, TOP } from '../../missions/m7/city';
import { G } from '../psmaterial';
import type { Shared } from './materials';
import { common } from './wgsl';
import { T, tex, type N } from './gpu';

export interface CityOwn { /** beam: the search light of a helicopter, an open cone with its lamp at y 0 that follows `at` */ kind: 'fog' | 'city' | 'beam'; at?: THREE.Matrix4; /** 0 night to 1 morning */ day: () => number; /** colour of the horizon, as the classic picture writes it */ hor: () => THREE.Color }
const f = (x: number) => { const s = x.toFixed(5); return s.includes('.') ? s : s + '.'; };
const lib = T.wgsl(/* wgsl */`
fn cH(q: vec2f) -> f32 { let p = q - 311. * floor(q / 311.); return fract(sin(dot(p, vec2f(41.3, 289.1))) * 43758.5); }
fn cN(p: vec2f) -> f32 { let i = floor(p); var g = p - i; g = g * g * (3. - 2. * g); return mix(mix(cH(i), cH(i + vec2f(1., 0.)), g.x), mix(cH(i + vec2f(0., 1.)), cH(i + vec2f(1., 1.)), g.x), g.y); }
fn cF(p: vec2f) -> f32 { return cN(p) * .5 + cN(p * 2.1 + 7.) * .27 + cN(p * 4.3 + 3.) * .15 + cN(p * 9.1) * .08; }
fn cBox(x: f32, a: f32, b: f32, s: f32) -> f32 { return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
fn cLight(c: vec3f) -> vec3f { return pow(max(c, vec3f(0.)), vec3f(2.2)) * 1.15; }
var<private> gCity: vec4f;
`, [common]);

const fogFn = T.wgslFn(/* wgsl */`fn cityFog(F: texture_2d<f32>, dep: texture_depth_2d, px: vec2f, w: vec3f, t: f32, day: f32, hor: vec3f) -> vec4f {
  let cam = fr(F, CAM).xyz; let rd = normalize(w - cam); let d = length(w.xz - cam.xz); let fine = 1. - smoothstep(160., 520., d); let deep = 7.;
  // banks of fog have height: along the line of sight down to where it goes into them
  var p3 = w; var hit = 0.; if (fine > 0.) { let run = min(deep / max(-rd.y, .06), 90.); var was = 0.; for (var i = 1; i <= 10; i++) { let s = run * f32(i) / 10.; let q = w + rd * s; let y = ${f(TOP)} - deep * (1. - cF(q.xz * .035 + vec2f(t * .006, t * .002))); if (q.y < y) { hit = 1.; var lo = was; var hi = s; for (var j = 0; j < 4; j++) { let m = (lo + hi) * .5; let r = w + rd * m; if (r.y < ${f(TOP)} - deep * (1. - cF(r.xz * .035 + vec2f(t * .006, t * .002)))) { hi = m; } else { lo = m; } } p3 = w + rd * hi; break; } was = s; } p3 = mix(w, p3, fine * hit); }
  let o = p3.xz; var q = o * .035 + vec2f(t * .006, t * .002); q += .6 * vec2f(cN(q * .7 + 4.), cN(q * .7 + 11.)); let a = cF(q); let e = cF(q + vec2f(.16, .02)); let lit = clamp((a - e) * 3.4 + .5, 0., 1.); let big = cN(o * .006 + vec2f(t * .0012, 3.)); let wisp = cN(o * .55 + vec2f(t * .05, 0.)) * .6 + cN(o * 1.3 - vec2f(0., t * .06)) * .4;
  let near = 1. - smoothstep(50., 380., d); let puff = cN(o * .013 + vec2f(t * .003, 7.)); let s0 = clamp(mix(.5, smoothstep(.2, .8, a), .25 + .6 * near) * .5 + puff * .35 + big * .2 + (lit - .5) * .24 * near, 0., 1.);
  let night = mix(vec3f(.075, .087, .12), vec3f(.150, .171, .226), s0) * (.93 + .14 * wisp * fine); let morn = mix(vec3f(.37, .38, .44), vec3f(.68, .59, .53), s0) * (.96 + .08 * wisp * fine); var c = mix(night, morn, day);
  let p = o + 22. * (vec2f(cN(q * .9), cN(q * .9 + 20.)) - .5); var g = 0.; var k = 0.; var b = 0.;
  ${STREETS.map(([x0, z0, x1, z1], i) => { const L = Math.hypot(x1 - x0, z1 - z0), e = [(x1 - x0) / L, (z1 - z0) / L]; return `{ let r = p - vec2f(${f(x0)}, ${f(z0)}); let s = dot(r, vec2f(${f(e[0])}, ${f(e[1])})); let x = dot(r, vec2f(${f(-e[1])}, ${f(e[0])})); let on = smoothstep(-40., 20., s) * (1. - smoothstep(${f(L - 20)}, ${f(L + 40)}, s)); g += on * exp(-x * x / 260.) * .8; let l = s - 32. * floor(s / 32.) - 16.; let r1 = abs(x) - 9.; b += on * exp(-(l * l + r1 * r1) / 13.); let m = s - t * ${f(9 + i % 3 * 2)}; let c0 = m - ${f(210 + i * 37)} * floor(m / ${f(210 + i * 37)}) - 60.; k += on * exp(-(x - 7.) * (x - 7.) / 60. - c0 * c0 / 110.); }`; }).join('\n  ')}
  ${SQUARES.map(([x, z, r]) => `{ let s = p - vec2f(${f(x)}, ${f(z)}); g += 1.1 * exp(-dot(s, s) / ${f(r * r)}); }`).join(' ')}
  let s2 = vec2f(.93 * p.x - .37 * p.y, .37 * p.x + .93 * p.y); let m1 = vec2f(36., 78.); let m2 = vec2f(92., 36.); let q1 = (fract(s2 / m1) - .5) * m1; let q2 = (fract(s2 / m2 + .3) - .5) * m2; let town = smoothstep(.36, .72, cN(o * .009 + 5.)); b += town * .6 * (exp(-dot(q1, q1) / 11.) * step(.35, cH(floor(s2 / vec2f(108., 78.)))) + exp(-dot(q2, q2) / 11.) * step(.45, cH(floor(s2 / vec2f(92., 108.)) + 3.))); g += .20 * town;
  let thin = 1. - smoothstep(.34, .72, a); let fade = (1. - day * .85) * (1. - smoothstep(250., 1300., d)); c += vec3f(1., .64, .34) * min(g, 1.5) * .17 * (.45 + .75 * thin) * fade; let spark = (vec3f(1., .60, .28) * min(b, 1.3) * (.05 + .40 * thin) + vec3f(1., .86, .62) * min(k, 1.) * .16 * thin) * fade;
  let rt = length(o); c += vec3f(.95, .84, .64) * (exp(-rt / 17.) * .42 + exp(-rt / 62.) * .13) * (.55 + .5 * lit + .5 * a) * (1. - day * .85);
  let z = 1. - exp(-d * d / 1.1e6); let scene = length(worldAt(F, px / fr(F, SIZE).xy, textureLoad(dep, vec2i(px), 0)) - cam); let soft = select(smoothstep(0., 5., scene - length(w - cam)), 1., scene > 120.); /* the sky has a depth too, it is no wall */ let A = smoothstep(5.2, 12., length(o) + 4. * (a - .5)) * soft;
  gCity = vec4f(.25 * fine); return vec4f((cLight(mix(c, hor, z)) + spark * spark * 1.9 * (1. - z)) * A, 1. - A);
}`, [common, lib]);

const cityFn = T.wgslFn(/* wgsl */`fn cityBody(F: texture_2d<f32>, w: vec3f, nn: vec3f, fc: vec4f, pc: vec3f, t: f32, day: f32, hor: vec3f) -> vec4f {
  let kind = i32(floor(fc.z + .5)); let sd = fc.w; let uv = fc.xy; let fw = max(fwidth(uv), vec2f(1e-4)); let ds = max(length(dpdx(w)), 1e-4); var N = normalize(nn); var alb = pc; var glow = vec3f(0.); var al = 1.; let y = w.y - ${f(TOP)}; let dist = length(w - fr(F, CAM).xyz); gCity = vec4f(0.);
  if (kind == 6) { let r = length(vec2f(uv.x, uv.y * 2. - 1.)); var b = 1.; if (sd > 0.) { b = step(fract(t * .7 + sd), .5) * .9 + .1; gCity = vec4f(.6); } let s = (smoothstep(.20, .05, r) * 1.7 + .30 * pow(max(1. - r, 0.), 2.6)) * b * (1. - day * .55) * smoothstep(-6., 3., y + select(0., 6., abs(N.y) > .5)) * exp(-dist / 1900.); return vec4f(cLight(pc * min(s, 1.)) + pc * max(s - .8, 0.) * 2.2, 1.); }
  if (kind == 8) { let r = length(vec2f(uv.x, uv.y * 2. - 1.)); let q = vec2f(dot(w.xz, vec2f(.572, .82)) - t * 2.2, w.y * 1.25 - t * .5); let e = cN(q * .032 + sd * 9.) * .48 + cN(q * .083 + sd * 5.) * .30 + cN(q * .19) * .15 + cN(q * .47 + sd) * .07; let A = smoothstep(.0, .8, 1. - r) * smoothstep(.22, .62, e + .35 * (1. - r)) * pc.r; let up = clamp(e * 1.3 - .25, 0., 1.); let s = mix(mix(vec3f(.045, .046, .058), mix(vec3f(.13, .12, .13), vec3f(.19, .20, .245), up), pc.g), mix(mix(vec3f(.34, .33, .38), vec3f(.86, .62, .5), up), mix(vec3f(.56, .53, .55), vec3f(.95, .82, .72), up), pc.g), day); gCity = vec4f(.2); return vec4f(cLight(mix(s, hor, (1. - exp(-dist / 1500.)) * .8)) * A, 1. - A); }
  if (kind == 10) { let q = vec2f(uv.x * sd, uv.y); let e = cN(vec2f(q.x * 3. + sd * 5. - t * .012, q.y * 2.6 + sd)) * .5 + cN(vec2f(q.x * 7.3 + sd - t * .02, q.y * 6.)) * .3 + cN(vec2f(q.x * 17. - t * .03, q.y * 13. + sd)) * .2; let r = length(vec2f(uv.x, (uv.y - .3) * 1.35)); let A = (1. - smoothstep(.35, 1., r + (e - .5) * .75)) * smoothstep(.0, .24, uv.y) * .82; let top = clamp(uv.y * 1.3 + (e - .5) * 1.1, 0., 1.); let town = smoothstep(.36, .72, cN(w.xz * .009 + 5.));
    var s = mix(vec3f(.085, .098, .135), vec3f(.158, .179, .235), top) + (vec3f(.20, .11, .045) * (.45 + town) * (1. - top) + vec3f(.95, .84, .64) * exp(-dist / 75.) * .30 * e) * (1. - day * .85); s = mix(s, mix(vec3f(.47, .455, .48), vec3f(.71, .615, .555), top), day); gCity = vec4f(.25); return vec4f(cLight(mix(s, hor, (1. - exp(-dist / 1500.)) * .8)) * A, 1. - A); }
  if (kind == 5) { let e = cN(vec2f(uv.x * 3.5, uv.y * 4.) + sd * 7.) * .45 + cN(vec2f(uv.x * 9., uv.y * 9.) + sd) * .35 + cN(vec2f(uv.x * 23., uv.y * 21.) + sd) * .2; let r = length(vec2f(uv.x * 1.05, (uv.y - .52) * 2.1)); al = smoothstep(.0, .10, 1.02 - r - e * .55); al = max(al, cBox(uv.x, -.04, .04, .02) * step(uv.y, .4)); alb *= .6 + .8 * e; N = normalize(vec3f(uv.x * N.z, .7, -uv.x * N.x) + N * .6); }
  else if (kind == 7) { let a = cN(w.xz * .05); let b = cN(w.xz * .21) * .6 + cN(w.xz * .73) * .4; if (sd <= 1.) { alb = mix(pc, vec3f(.33, .34, .36), smoothstep(.62, .72, a * .7 + b * .3)) * (.7 + .6 * b); } }
  else if (kind == 9) { alb *= .78 + .3 * cN(uv * vec2f(.5, 1.7) + sd) + .16 * cN(uv * vec2f(3.1, 5.) + sd); }
  else if (kind > 0) {
    var m = vec2f(4.6, 40.); if (kind == 1) { m = vec2f(3.6, 2.8); } else if (kind == 2) { m = vec2f(2.85, 3.9); } else if (kind == 3) { m = vec2f(2.7, 3.); }
    let c = uv / m; let id = floor(c); let g = c - id; let s = min(fw / m, vec2f(.45)); let r = cH(id + floor(sd * 17.)); let hm = id.x + floor(sd); let hall = kind == 1 && hm - 6. * floor(hm / 6.) == 0.; let detail = 1. - smoothstep(.12, .4, max(s.x, s.y));
    var win = 0.; if (kind == 1) { win = cBox(g.x, .2, .8, s.x) * cBox(g.y, .34, .84, s.y); } else if (kind == 2) { win = cBox(g.x, .27, .73, s.x) * cBox(g.y, .16, .84, s.y); } else if (kind == 3) { win = cBox(g.x, .3, .7, s.x) * cBox(g.y, .3, .8, s.y); } else { win = cBox(g.x, .34, .66, s.x) * smoothstep(3., 4., uv.y) * (1. - smoothstep(14., 15., uv.y + 9. * abs(g.x - .5))); } if (uv.y < .3) { win = 0.; }
    // streaks below the sills, panels that never had quite the same colour
    alb *= .88 + .18 * cN(uv * vec2f(.35, .05) + sd * 3.) + .10 * cN(uv * vec2f(2.3, .22) + sd) * detail + .08 * (cH(id + 5.) - .5);
    if (kind == 1) { alb *= 1. - .3 * detail * (1. - cBox(g.x, .012, .988, s.x) * cBox(g.y, .016, .984, s.y)); if (id.x - 3. * floor(id.x / 3.) == 1.) { let b = cBox(g.y, .02, .36, s.y) * cBox(g.x, .06, .94, s.x); alb = mix(alb, mix(vec3f(.5, .47, .4), vec3f(.3, .4, .42), step(.5, cH(vec2f(floor(sd), 3.)))) * (.8 + .4 * cH(id + 2.)), b * .75); win *= 1. - b; alb *= 1. - .4 * cBox(g.y, .84, .98, s.y); } }
    else if (kind == 2) { alb *= 1. + .16 * cBox(g.x, .0, .16, s.x) - .25 * cBox(g.y, .84, .97, s.y); }
    var on = 0.; if (kind == 2) { on = step(r, select(.025, .86, id.y == 3. || id.y == 8.)); } else if (hall) { on = .4; } else if (kind != 4) { on = step(r, mix(select(.27, .24, kind == 1), .34, day)); }
    let q = cH(id * 1.7 + 9. + floor(sd * 17.)); var lamp = mix(vec3f(1., .66, .32), vec3f(.72, .8, .92), step(.86, q)); if (kind == 2) { lamp = vec3f(1., .84, .56); } else if (hall) { lamp = vec3f(.72, .8, .62); }
    let bar = 1. - .7 * detail * max(cBox(g.x, .488, .512, s.x), cBox(g.y, .66, .69, s.y)); let room = .75 + .5 * (1. - g.y) - .35 * step(g.x, .36) * step(.4, cH(id + 31.)) * detail; // a curtain, and the light of a ceiling lamp falls off towards the sill
    glow = lamp * win * on * (.7 + .6 * q) * bar * room * (1. - day * .35); alb = mix(alb, vec3f(.05, .06, .075) + hor * .35, win); if (kind == 4) { glow += vec3f(1., .68, .38) * pc * (1. - win * .8) * exp(-max(uv.y, 0.) / 26.) * 1.35 * (1. - day * .85) * (.8 + .4 * cN(uv * 1.7)); } if (kind == 2 && y > 19.) { glow += vec3f(1., .76, .5) * pc * (1. - win * .7) * exp(-select(y - 40., y - 19., y < 40.) / 14.) * .95 * (1. - day * .85); }
  }
  let sun = normalize(vec3f(.92, .16, .3)); let light = vec3f(.125, .145, .2) * (.62 + .38 * N.y) + vec3f(.50, .26, .11) * exp(-max(y, 0.) / 13.) * (.75 - .45 * N.y) * (1. - day * .8) + vec3f(.44, .5, .62) * day * (.62 + .38 * N.y) + vec3f(1.15, .66, .4) * day * day * max(dot(N, sun), 0.);
  var c = alb * light; let roll = 5. * (cN(w.xz * .03 + t * .02) - .5) + 2.5 * (cN(vec2f(w.x + w.z, w.y * 1.6) * .13 + t * .05) - .5); let mist = 1. - smoothstep(-.5, 9., y + roll); let air = 1. - exp(-dist / 1500.); let fogc = mix(hor * .72, mix(vec3f(.09, .062, .05), vec3f(.42, .38, .38), day), .45);
  c = mix(c, fogc, mist * .85); c = mix(c, hor, air * .85); let A = al * smoothstep(-.5, 3.5, y + roll); return vec4f((cLight(c) + cLight(glow) * 1.6 * (1. - mist * .8) * (1. - air * .7)) * A, 1. - A);
}`, [common, lib]);

const beamFn = T.wgslFn(/* wgsl */`fn cityBeam(F: texture_2d<f32>, w: vec3f, n: vec3f, y: f32, t: f32, day: f32) -> vec4f {
  let v = normalize(fr(F, CAM).xyz - w); let edge = pow(abs(dot(normalize(n), v)), 1.6); let far = -y; let dust = .7 + .6 * cN(w.xz * .16 + vec2f(w.y * .11 - t * .5, t * .2)); let fall = (.10 + 1.3 / (1. + far * .32)) * (1. - smoothstep(27., 34., far)); gCity = vec4f(.6);
  return vec4f(vec3f(.62, .74, .95) * edge * dust * fall * .05 * (1. - day * .85), 1.);
}`, [common, lib]);

function beam(o: CityOwn, src: THREE.BufferGeometry, sh: Shared): THREE.Mesh {
  const F = tex(sh.F), m = new THREE.NodeMaterial(), g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) { const a = src.attributes[n]; g.setAttribute(n, new THREE.BufferAttribute((a.array as Float32Array).slice(), a.itemSize)); } g.setIndex(new THREE.BufferAttribute(Uint32Array.from(src.index!.array), 1));
  const M = T.uniform(new THREE.Matrix4()).onRenderUpdate((_: unknown, s: N) => { s.value.copy(o.at!); }), t = T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = G.uTime.value; }), day = T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = o.day(); });
  m.name = 'search light'; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; const W = M.mul(T.vec4(T.positionGeometry, 1)).toVar(), clip = T.cameraProjectionMatrix.mul(T.cameraViewMatrix).mul(W).toVar(); m.vertexNode = T.vec4(clip.xy, T.min(clip.z, clip.w.mul(0.99999)), clip.w);
  m.fragmentNode = T.outputStruct(beamFn({ F, w: W.xyz.toVarying(), n: M.mul(T.vec4(T.attribute('normal', 'vec3'), 0)).xyz.toVarying(), y: T.positionGeometry.y.toVarying(), t, day }), T.expression('gCity', 'vec4')); const mesh = new THREE.Mesh(g, m); mesh.name = m.name; mesh.renderOrder = -19; return mesh;
}

export function cityTwin(o: CityOwn, src: THREE.BufferGeometry, sh: Shared): THREE.Mesh {
  if (o.kind === 'beam') return beam(o, src, sh);
  const F = tex(sh.F), t = T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = G.uTime.value; }), day = T.uniform(0).onRenderUpdate((_: unknown, s: N) => { s.value = o.day(); }), hor = T.uniform(new THREE.Vector3()).onRenderUpdate((_: unknown, s: N) => { const c = o.hor(); s.value.set(c.r, c.g, c.b); });
  const m = new THREE.NodeMaterial(); m.name = o.kind === 'fog' ? 'city fog' : 'city'; m.lights = m.fog = m.toneMapped = false; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide;
  const g = new THREE.BufferGeometry(); for (const n of ['position', ...(o.kind === 'city' ? ['normal', 'face', 'paint'] : [])]) { const a = src.attributes[n]; g.setAttribute(n, new THREE.BufferAttribute((a.array as Float32Array).slice(), a.itemSize)); } g.setIndex(new THREE.BufferAttribute(Uint32Array.from(src.index!.array), 1));
  const W = T.positionGeometry, clip = T.cameraProjectionMatrix.mul(T.cameraViewMatrix).mul(T.vec4(W, 1)).toVar(); m.vertexNode = T.vec4(clip.xy, T.min(clip.z, clip.w.mul(0.99999)), clip.w); const w = W.toVarying();
  m.fragmentNode = T.outputStruct(o.kind === 'fog' ? fogFn({ F, dep: sh.depthCopy, px: T.screenCoordinate.xy, w, t, day, hor }) : cityFn({ F, w, nn: T.attribute('normal', 'vec3').toVarying(), fc: T.attribute('face', 'vec4').toVarying(), pc: T.attribute('paint', 'vec3').toVarying(), t, day, hor }), T.expression('gCity', 'vec4'));
  const mesh = new THREE.Mesh(g, m); mesh.name = m.name; mesh.renderOrder = o.kind === 'fog' ? -21 : -20; return mesh;
}
