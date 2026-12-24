/** The surface of a realistic person for the G-buffer: maps from the sheet, plus what each stuff does with light, and its weave when one stands close. */
import * as THREE from 'three/webgpu';
import { common } from '../core/hd/wgsl';
import { smp, T, tex, type N } from '../core/hd/gpu';
import { surfaceLib } from '../core/hd/shade';
import { gameLight, surface, type Shared } from '../core/hd/materials';
import type { PersonMaps } from './hdPeople';

/** Fine relief no 2K sheet can hold, 256 texels each, drawn here so nothing has to be downloaded: 0 twill, 1 heavy nylon, 2 leather grain, 3 ribbed knit. Slopes in xy. */
let weave: THREE.DataArrayTexture | null = null;
function weaves() {
  if (weave) return weave; const n = 256, d = new Uint8Array(n * n * 4 * 4), H = new Float32Array(n * n), TAU = Math.PI * 2; let r = 7; const rnd = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pts = Array.from({ length: 900 }, () => [rnd() * n, rnd() * n]), cells = Array.from({ length: 32 * 32 }, () => [] as number[][]); for (const p of pts) cells[((p[1] >> 3) % 32) * 32 + ((p[0] >> 3) % 32)].push(p);
  const f: ((x: number, y: number) => number)[] = [
    (x, y) => { const u = x / 8, v = y / 8, k = ((Math.floor(u) + Math.floor(v)) % 3 + 3) % 3, a = Math.abs(Math.sin(u * Math.PI)), b = Math.abs(Math.sin(v * Math.PI)); return k ? a * 0.9 + 0.1 * b : 0.35 + b * 0.55; },
    (x, y) => { const u = x / 16, v = y / 16, k = (Math.floor(u) + Math.floor(v)) & 1, a = Math.sqrt(Math.abs(Math.sin(u * Math.PI))), b = Math.sqrt(Math.abs(Math.sin(v * Math.PI))), s = 0.1 * Math.sin((k ? x : y) * TAU / 4); return (k ? a * (0.55 + 0.45 * b) : b * (0.55 + 0.45 * a)) + s; },
    (x, y) => { let a = 1e9, b = 1e9; const cx = x >> 3, cy = y >> 3; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) for (const p of cells[((cy + j + 32) % 32) * 32 + ((cx + i + 32) % 32)]) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const q = dx * dx + dy * dy; if (q < a) { b = a; a = q; } else if (q < b) b = q; } return Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 3.2); },
    (x, y) => { const u = x / 32, w = u - Math.floor(u), side = w < 0.5 ? 1 : -1, v = y / 16 + side * (Math.abs(w - 0.5) - 0.25) * 1.6, t = v - Math.floor(v); return Math.sqrt(Math.max(0, 1 - (Math.abs(w - (side > 0 ? 0.25 : 0.75)) * 4) ** 2)) * (0.6 + 0.4 * Math.sin(t * Math.PI)) + 0.06 * Math.sin((x + y * 3) * TAU / 8); },
  ], K = [2.2, 2.6, 1.5, 3.2];
  f.forEach((h, l) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = h(x, y); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (H[y * n + ((x + 1) % n)] - H[y * n + ((x + n - 1) % n)]) * K[l] * 0.5, Y = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * K[l] * 0.5, o = (l * n * n + y * n + x) * 4; d[o] = 127.5 - Math.max(-1, Math.min(1, X)) * 127; d[o + 1] = 127.5 - Math.max(-1, Math.min(1, Y)) * 127; d[o + 2] = Math.max(0, Math.min(255, H[y * n + x] * 255)); d[o + 3] = 255; } });
  const t = new THREE.DataArrayTexture(d, n, n, 4); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return (weave = t);
}

const personFn = T.wgslFn(/* wgsl */`fn person(F: texture_2d<f32>, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, mB: texture_2d<f32>, mW: texture_2d_array<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, R: texture_2d<f32>, uv: vec2f, P: vec3f, Ng: vec3f, cls: vec2f, dye: vec4f, bend: f32, front: f32, size: f32, cur: vec4f, prv: vec4f, pa: vec4f, pk: vec4f, pd: vec4f, his: vec4f) -> vec4f {
  // stuffs: 0 cotton 1 nylon 2 leather 3 rubber 4 paint 5 metal 6 knit 7 skin 8 eye 9 wool 10 fur
  let k = i32(cls.x + .5); let bias = fr(F, MISC).x; let dx = dpdx(uv) * bias; let dy = dpdy(uv) * bias;
  var sheen = 0.; var coat = 0.; var kind = 0.; var layer = 0; var tile = .02; var deep = 0.; var tone = 0.;
  if (k == 0) { sheen = .09; kind = 1.; layer = 0; tile = .021; deep = .55; tone = .22; }
  else if (k == 1) { sheen = .05; kind = 1.; layer = 1; tile = .016; deep = .50; tone = .20; }
  else if (k == 2) { coat = .10; layer = 2; tile = .034; deep = .30; tone = .10; }
  else if (k == 3) { layer = 2; tile = .012; deep = .10; }
  else if (k == 4) { coat = .30; layer = 2; tile = .020; deep = .035; }
  else if (k == 6) { sheen = .16; kind = 1.; layer = 3; tile = .0272; deep = .60; tone = .40; }
  else if (k == 7) { kind = 2.; layer = 2; tile = .010; deep = .10; }
  else if (k == 8) { coat = 1.; }
  else if (k == 9) { sheen = .22; kind = 1.; layer = 0; tile = .034; deep = .40; tone = .18; }
  else if (k == 10) { sheen = .5; kind = 1.; }
  var A = textureSampleGrad(mA, s, uv, dx, dy).rgb; var o = textureSampleGrad(mO, s, uv, dx, dy).rgb; o.r *= .25 + .75 * cls.y; var m = bumps(textureSampleGrad(mN, s, uv, dx, dy), 2.);
  if (bend > .01) { m = normalize(mix(m, bumps(textureSampleGrad(mB, s, uv, dx, dy), 2.), bend)); }                      // folds gather behind a bent knee and across the lap
  if (dye.w > .5) { A *= mix(dye.rgb, vec3f(1.), o.b * (2. - dye.w)); o.b = 0.; } if (k == 0 || k == 9) { A *= his.x * (1. + his.y * vec3f(1., .15, -1.)); } else if (k == 1) { A *= his.z * (1. + his.w * vec3f(1., .1, -1.)); } let q = size / tile; let w = textureSampleGrad(mW, s, uv * q, layer, dx * q, dy * q).rgb;
  let see = 1. - smoothstep(.25, .9, max(length(dx), length(dy)) * q * 256. / 14.);                                   // threads that the pixel can no longer hold fade out
  m = vec3f(m.xy + (w.xy * 2. - 1.) * deep * see, max(m.z, .12)); let n0 = normalize(Ng) * select(-1., 1., front > .5 || dot(Ng, fr(F, CAM).xyz - P) > 0.); /* a sliver folded over in a fallen coat is still its outside: lit like the cloth round it */ var n = normalize(frame(n0, P, uv) * m);
  let V = normalize(fr(F, CAM).xyz - P); if (dot(n, V) < .02) { n = normalize(n + V * (.02 - dot(n, V))); }
  var rough = o.g; if (k == 2) { coat *= 1. - smoothstep(.30, .50, o.g); } /* only polished leather has a gloss on top; worn leather has none */ let metal = o.b; if (deep > 0.) { rough = rough + (.5 - w.b) * .12 * see * (1. - metal); }
  let damp = rained(R, F, P, n0, n, rough, metal, o.r); n = damp.n; rough = damp.rough; let nx = dpdx(n); let ny = dpdy(n); rough = clamp(sqrt(rough * rough + min((dot(nx, nx) + dot(ny, ny)) * .35, .14) + deep * (1. - see) * .02), .05, 1.);
  let alb = clamp(A * damp.alb * (1. + (w.b - .55) * tone * see), vec3f(0.), vec3f(.9)); gN = vec4f(n, coat * (1. - metal)); gM = vec4f(rough, metal, kind / 8., sheen * (1. - metal)); let got = arriving(F, C, D, Ls, vec4f(P + n0 * .12, 2.), n0, n); gL = vec4f(asWorn(got, n, pa, pk, pd), 1.);
  let p1 = cur.xy / cur.w; let p0 = prv.xy / prv.w; gV = vec4f(p1 - p0, 0., 0.); return vec4f(sqrt(alb), o.r); // the G-buffer keeps colour as its square root
}`, [common, surface]);
const clipFn = T.wgslFn('fn clipAt(F: texture_2d<f32>, p: vec3f, i: i32) -> vec4f { return frm(F, i) * vec4f(p, 1.); }', [common]);

/** A scratched polycarbonate visor. Walls may shade it, the helmet it hangs on may not: at this size a shadow map's steps would show. */
const visorFn = T.wgslFn(/* wgsl */`fn visor(F: texture_2d<f32>, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, shS: texture_depth_2d_array, E: texture_2d_array<f32>, uv: vec2f, P: vec3f, Ng: vec3f, front: f32) -> vec4f {
  let V = normalize(fr(F, CAM).xyz - P); var n = normalize(Ng) * select(-1., 1., front > .5); if (dot(n, V) < .02) { n = normalize(n + V * (.02 - dot(n, V))); } let nv = sat(dot(n, V)); let far = length(fr(F, CAM).xyz - P);
  // what months of hands and a sleeve leave on it: smears, fine arcs, dust towards the rim
  let near = 1. - smoothstep(.8, 3., far); let smear = vnoise(vec3f(uv * vec2f(9., 23.), 1.3)); let a = vnoise(vec3f(uv.x * 160. + uv.y * 900., uv.x * 40. - uv.y * 7., 4.1)); let b = vnoise(vec3f(uv.x * 1100. - uv.y * 330., uv.y * 46. + uv.x * 14., 9.7)); let scratch = (smoothstep(.70, .98, a) + smoothstep(.72, .98, b)) * near * smoothstep(.35, .75, vnoise(vec3f(uv * 11., 2.2))); let haze = .012 + .030 * smear * smear + .022 * scratch;
  n = normalize(n + (vec3f(vnoise(P * 21.), vnoise(P * 21. + 5.), vnoise(P * 21. + 9.)) - .5) * .012);
  let f = .04 + .96 * pow(1. - nv, 5.); let f2 = 1.2 * f; let v = volume(F, C, D, Ls, P + n * .1); let irr = volIrr(v, n); let env = roomEnv(F, E, Ls, P, reflect(-V, n), .05); var sp = mix(irr * .6, env.rgb, sat(env.w)) * f2; var df = irr;
  var S: Surf; S.alb = vec3f(0.); S.n = n; S.v = V; S.f0 = vec3f(.05); S.rough = .045 + .05 * smear; S.nv = max(nv, .03); let cnt = i32(fr(F, COUNTS).x);
  for (var i = 0; i < cnt; i++) { var l = lampOf(F, i); l.d0 = l.d0 * 0. - 1.; l.d1 = l.d1 * 0. - 1.; let bm = beam(&l, P); if (lum(bm.e) < .004 || lampBlock(&l, shS, shS, P + n * .10) > 0.) { continue; } sp += min(lampLit(&l, P, S, bm), vec3f(14.)); let through = pow(sat(dot(-V, bm.l)), 6.); df += bm.e * (.35 * abs(dot(n, bm.l)) + 2.2 * through); }   // haze glows when the lamp is behind it
  let cover = sat(haze + f2 + .015); gM = vec4f(sat(.25 + lum(sp))); return vec4f(sp + df * haze * .45, 1. - cover);
}`, [common, surface, surfaceLib]);
export function visorMaterial(sh: Shared): THREE.NodeMaterial {
  const m = new THREE.NodeMaterial(); m.lights = m.fog = m.toneMapped = false; m.side = THREE.FrontSide; m.transparent = true; m.depthWrite = false;
  m.fragmentNode = T.outputStruct(visorFn({ F: tex(sh.F), C: sh.lit, D: sh.dir, Ls: smp(sh.lit), shS: sh.shS, E: sh.env, uv: T.uv(), P: T.positionWorld, Ng: T.normalWorldGeometry ?? T.normalWorld, front: T.select(T.frontFacing, T.float(1), T.float(0)) }), T.expression('gM', 'vec4')); return m;
}

/** which joint's folds a point follows, from where it sits on the resting body */
const bendFn = T.wgslFn(/* wgsl */`fn bend(p: vec3f, a: vec4f, b: vec4f) -> f32 { let r = smoothstep(-.02, .02, p.x); let arm = smoothstep(.19, .25, abs(p.x)); let low = smoothstep(.80, .62, p.y); let leg = mix(mix(a.z, a.w, r), mix(a.x, a.y, r), low) * smoothstep(1.06, .96, p.y); return mix(leg, mix(b.x, b.y, r), arm); }`);
/** The gun in a man's hands or on the floor: bare steel, wood and plastic as its maps say. */
export const gunMaterial = (sh: Shared, m: { map: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture; ppm: number }, frame: () => number) => personMaterial(sh, { ...m, size: 2048 }, frame, 5);
const last = new WeakMap<THREE.Object3D, { f: number; now: THREE.Matrix4; old: THREE.Matrix4 }>();
/** `frame` counts drawn frames. */
export function personMaterial(sh: Shared, maps: PersonMaps, frame: () => number, /** one stuff all over, for things without the attribute */ all?: number): THREE.NodeMaterial {
  const m = new THREE.NodeMaterial(); m.lights = m.fog = m.toneMapped = false; m.side = THREE.DoubleSide; /* collars, cuffs, helmets and open pouches show their inside */ const F: N = tex(sh.F), mA: N = tex(maps.map); for (const t of [maps.map, maps.normal, maps.orm, ...(maps.bent ? [maps.bent] : [])]) { t.wrapS = t.wrapT = all === undefined ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; }
  const old = T.uniform(new THREE.Matrix4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { let q = last.get(object); const f = frame(); if (!q) last.set(object, (q = { f, now: object.matrixWorld.clone(), old: object.matrixWorld.clone() })); if (q.f !== f) { if (f - q.f > 1) q.old.copy(object.matrixWorld); else q.old.copy(q.now); q.now.copy(object.matrixWorld); q.f = f; } self.value.copy(q.old); });
  const flex = (i: number) => T.uniform(new THREE.Vector4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { self.value.copy(object.userData.flex[i]); });
  const plainTone = new THREE.Vector4(1, 0, 1, 0), his = T.uniform(new THREE.Vector4(1, 0, 1, 0)).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { self.value.copy(object.userData.tone ?? plainTone); });
  // On a fallen man what is worn outside wins over what is under it: each layer comes a centimetre or two towards the eye, so no knee or trouser leg shows through the coat, no coat through the cape.
  // Of two layers of the same coat, lying flat on each other, the one that faces the eye wins.
  const eye: N = T.normalize(T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz.sub(T.positionLocal)), over: N = all === undefined ? eye.mul(T.attribute('cls', 'vec3').z).mul(flex(1).w).mul(T.mix(T.float(0.3), T.float(1), T.smoothstep(T.float(-0.35), T.float(0.25), T.dot(T.normalLocal, eye)))) : null; if (over) m.positionNode = T.positionLocal.add(over);
  const cur = clipFn({ F, p: T.modelWorldMatrix.mul(T.vec4(T.positionLocal, 1)).xyz, i: T.int(0) }).toVarying(), prv = clipFn({ F, p: old.mul(T.vec4(over ? T.positionPrevious.add(over) : T.positionPrevious, 1)).xyz, i: T.int(4) }).toVarying(), rep: N = tex(weaves());
  m.fragmentNode = T.outputStruct(personFn({ F, mA, mN: tex(maps.normal), mO: tex(maps.orm), mB: tex(maps.bent ?? maps.normal), mW: rep, s: smp(rep), C: sh.lit, D: sh.dir, Ls: smp(sh.lit), R: sh.roof, uv: T.uv(), P: T.positionWorld, Ng: T.normalWorldGeometry ?? T.normalWorld, cls: all === undefined ? T.attribute('cls', 'vec3').xy.toVarying() : T.vec2(all, 1), dye: T.vec4(...(maps.dye ?? [1, 1, 1]).slice(0, 3), maps.dye ? 1 + (maps.dye[3] ?? 0) : 0), bend: maps.bent ? bendFn({ p: T.positionGeometry, a: flex(0), b: flex(1) }).toVarying() : T.float(0), front: T.select(T.frontFacing, T.float(1), T.float(0)), size: T.float(maps.size / maps.ppm), cur, prv, pa: gameLight('uAmb'), pk: gameLight('uKeyCol'), pd: gameLight('uKeyDir'), his }), T.expression('gN', 'vec4'), T.expression('gM', 'vec4'), T.expression('gL', 'vec4'), T.expression('gV', 'vec4')); m.blending = THREE.NoBlending; return m;
}
