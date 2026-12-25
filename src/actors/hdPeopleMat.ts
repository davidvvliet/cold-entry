/** The surface of a realistic person for the G-buffer: maps from the sheet, plus what each stuff does with light, and its weave when one stands close. */
import * as THREE from 'three/webgpu';
import { common } from '../core/hd/wgsl';
import { smp, T, tex, type N } from '../core/hd/gpu';
import { surfaceLib } from '../core/hd/shade';
import { gameLight, surface, type Shared } from '../core/hd/materials';
import type { PersonMaps } from './hdPeople';
import { woundWgsl } from './charWounds';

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

/** Work on a dock leaves marks no sheet of cloth shared by several outfits can carry. Each has a cause and a place on the resting body (metres, y up, -z in front): eight for each of the four kinds of man, mirrored and shifted a little from one man to the next.
 *  Forearms are unrolled first: x = 1 at the elbow and grows along the arm. Per mark: middle and stuff (0 grey dirt, 1 rust, 2 oil), then its three half widths and how strong. */
const M = (x: number, y: number, z: number, stuff: number, rx: number, ry: number, rz: number, k: number) => `vec4f(${[x, y, z, stuff].map((q) => q.toFixed(3))}), vec4f(${[rx, ry, rz, k].map((q) => q.toFixed(3))})`, MARKS = [
  /* leans on wet rails, kneels on one knee */ M(.02, 1.045, -.17, 1, .150, .020, .12, .75), M(1.14, 0, 0, 2, .055, .045, .2, .8), M(-1.17, -.02, 0, 0, .040, .07, .2, .8), M(.15, .535, -.08, 0, .062, .070, .10, .9), M(.16, .50, -.08, 2, .024, .030, .10, .7), M(-.09, .93, .12, 0, .085, .060, .09, .7), M(-.12, 1.28, -.16, 2, .018, .026, .1, .75), M(.20, .30, 0, 0, .10, .035, .2, .5),
  /* carries drums against his chest */ M(-.03, 1.21, -.17, 1, .085, .050, .12, .7), M(.09, 1.10, -.17, 0, .070, .085, .12, .7), M(1.08, .02, 0, 1, .070, .040, .2, .75), M(-1.10, .02, 0, 1, .085, .036, .2, .7), M(-1.19, 0, 0, 2, .026, .07, .2, .8), M(.13, .74, -.10, 0, .040, .095, .09, .6), M(-.15, .55, -.08, 0, .050, .045, .10, .7), M(.02, .90, .13, 0, .11, .040, .09, .6),
  /* greases winches, wipes his hands on his thigh */ M(1.16, 0, 0, 2, .060, .07, .2, .9), M(-1.18, 0, 0, 2, .034, .07, .2, .85), M(.17, .82, -.09, 2, .036, .070, .09, .85), M(-.05, 1.075, -.17, 2, .034, .028, .12, .8), M(.06, 1.02, -.17, 0, .11, .030, .12, .65), M(-.15, .53, -.08, 2, .040, .034, .10, .6), M(.15, .54, -.08, 0, .055, .060, .10, .8), M(.10, 1.36, .10, 0, .06, .05, .09, .5),
  /* sits on whatever there is, works on his knees */ M(0, .915, .12, 0, .16, .075, .10, .9), M(.15, .54, -.08, 0, .070, .090, .10, 1), M(-.15, .53, -.08, 0, .066, .080, .10, 1), M(-.14, .47, -.08, 1, .036, .034, .10, .7), M(1.18, 0, 0, 0, .032, .07, .2, .85), M(-1.18, 0, 0, 0, .038, .07, .2, .8), M(-1.02, .03, 0, 0, .034, .030, .2, .8), M(.10, 1.17, -.17, 2, .020, .032, .12, .7),
];
const soil = /* wgsl */`const STAINS = array<vec4f, 64>(${MARKS.join(', ')});
fn soiled(p: vec3f, k: f32, low: f32, who: vec4f) -> vec4f {
  var q = p; if (abs(p.x) > .27) { let ax = abs(p.x) - .375; let ay = p.y - 1.249; q = vec3f(sign(p.x) * (1. + ax * .726 - ay * .688), ax * .688 + ay * .726, p.z + .02); }
  let f = select(1., -1., who.y > .5); let r0 = p * 31. + who.y * 40.; let ragged = (fbm3(r0) - .5) * 1.5 + (vnoise(p * 150. + who.y * 9.) - .5) * .34; let thin = fbm3(p * vec3f(70., 34., 70.) + who.y * 17.);
  var c = vec3f(mix(.68, .86, smoothstep(.40, .60, fbm3(p * 5. + who.y * 23.)))); var wet = 0.; let first = i32(who.x + .5) * 16;
  for (var i = 0; i < 8; i++) {
    let a = STAINS[first + i * 2]; let b = STAINS[first + i * 2 + 1]; let h = fract(sin(vec2f(f32(i) * 12.99 + who.y * 311.7, f32(i) * 78.23 + who.y * 127.1)) * 43758.5) - .5; let on_arm = abs(a.x) > .9; if (on_arm != (abs(p.x) > .27)) { continue; }
    let mid = vec3f(a.x * f + h.x * select(.045, .03, on_arm), a.y + h.y * select(.045, .02, on_arm), a.z); if (a.z * p.z < 0.) { continue; } let d = length((q.xy - mid.xy) / b.xy) + ragged; let m = smoothstep(1., .86, d) * b.w; if (m <= 0.) { continue; }
    let rim = smoothstep(.70, .95, d); // liquids dry darkest at their edge, dirt is rubbed thin there
    if (a.w > 1.5) { let t = m * (.80 + .20 * thin); c *= mix(vec3f(1.), vec3f(.16, .14, .12), t); wet = max(wet, t); } else if (a.w > .5) { c *= mix(vec3f(1.), vec3f(.66, .43, .27), m * (.45 + .55 * rim) * (.6 + .6 * thin)); } else { c *= mix(vec3f(1.), vec3f(.50, .47, .41), m * smoothstep(.22, .62, thin + .25 * (1. - rim))); }
  }
  let cuff = smoothstep(1.150, 1.185, abs(q.x) + (thin - .5) * .03) * step(.27, abs(p.x)); let hem = smoothstep(.27, .19, p.y + (thin - .5) * .07); c *= mix(vec3f(1.), vec3f(.62, .59, .53), max(cuff, hem) * .8); c *= mix(.60, 1., smoothstep(.45, .93, low)); return vec4f(mix(vec3f(1.), c, k), wet * k);
}
/** creases that stay in stiff cotton where it is folded all day: inside the elbow, round the waist, behind the knee. Height in metres */
fn creased(p: vec3f, who: f32) -> f32 {
  let x = abs(p.x); let q = p + who * vec3f(1.7, 4.3, 2.9); let at = (x - .375) * .8 - (p.y - 1.249) * .6; let elbow = exp(-pow(at / .062, 2.)) * smoothstep(.24, .30, x); let trunk = 1. - smoothstep(.20, .26, x); let waist = exp(-pow((p.y - 1.075) / .055, 2.)) * trunk; let knee = exp(-pow((p.y - .55) / .085, 2.)) * trunk; let s = max(max(elbow, waist), knee * .8);
  let r1 = 1. - abs(2. * vnoise(vec3f(at * 40. + 1.6 * vnoise(q * 26.), p.z * 24., p.y * 17.) + who) - 1.); let r2 = 1. - abs(2. * vnoise(q * vec3f(12., 46., 12.)) - 1.); let r = mix(r2, r1, step(.24, x)); return s * (pow(r, 3.) * .0017 - pow(1. - r, 4.) * .0006);
}`;
/** People who only sit there differ in the colour of gown and hair; both are painted grey (.18) and marked in the metal channel, .5 and 1. */
const tints = /* wgsl */`fn locks(h: f32) -> vec3f { const C = array<vec3f, 7>(vec3f(.013, .010, .009), vec3f(.030, .018, .012), vec3f(.055, .032, .019), vec3f(.095, .055, .030), vec3f(.125, .042, .018), vec3f(.28, .18, .085), vec3f(.27, .26, .25)); return C[min(6, i32(h * 7.))] / .18; }`;
const chosen = T.wgslFn(/* wgsl */`fn chosen(w: f32) -> vec4f { const G = array<vec3f, 9>(vec3f(.200, .012, .022), vec3f(.018, .085, .052), vec3f(.020, .046, .160), vec3f(.50, .44, .34), vec3f(.016, .015, .018), vec3f(.33, .21, .08), vec3f(.36, .15, .15), vec3f(.075, .022, .10), vec3f(.13, .17, .22)); return vec4f(G[min(8, i32(fract(w * 7.31) * 9.))] / .18, -1. - min(w, .999)); }`);
const personSrc = (worn: boolean, cut = false) => /* wgsl */`fn person(F: texture_2d<f32>, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, mB: texture_2d<f32>, mW: texture_2d_array<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, R: texture_2d<f32>, uv: vec2f, P: vec3f, Ng: vec3f, cls: vec2f, dye: vec4f, bend: f32, front: f32, size: f32, cur: vec4f, prv: vec4f, pa: vec4f, pk: vec4f, pd: vec4f, his: vec4f, wet: vec2f${worn ? ', pb: vec3f, stain: vec4f' : ''}) -> vec4f {
${worn ? '  let dPx = dpdx(P); let dPy = dpdy(P); let cr = creased(pb, stain.y * 9.); let hx = dpdx(cr); let hy = dpdy(cr);\n' : ''}  // stuffs: 0 cotton 1 nylon 2 leather 3 rubber 4 paint 5 metal 6 knit 7 skin 8 eye 9 wool 10 fur 12 hair 13 silk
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
  else if (k == 13) { sheen = .55; layer = 0; tile = .0065; deep = .07; tone = .05; }
${cut ? `  let cov = textureSampleGrad(mA, s, uv, dx * .7, dy * .7).a; let px = fr(F, CAM).w * 0. + fract(52.9829189 * fract(dot(floor(cur.xy / cur.w * vec2f(4096.)), vec2f(.06711056, .00583715)))); if (cov < .30 + .40 * px) { discard; } // strands: half covered pixels are there half of the time, the picture's own smoothing does the rest\n` : ''}  var A = textureSampleGrad(mA, s, uv, dx, dy).rgb; var o = textureSampleGrad(mO, s, uv, dx, dy).rgb; o.r *= .25 + .75 * cls.y; var m = bumps(textureSampleGrad(mN, s, uv, dx, dy), 2.);
  if (bend > .01) { m = normalize(mix(m, bumps(textureSampleGrad(mB, s, uv, dx, dy), 2.), bend)); }                      // folds gather behind a bent knee and across the lap
  if (dye.w < -.5) { let hair = smoothstep(.65, .80, o.b); let gown = smoothstep(.25, .40, o.b) * (1. - hair); A *= mix(vec3f(1.), dye.rgb, gown) * mix(vec3f(1.), locks(-1. - dye.w), hair); o.b = 0.; } else if (dye.w > 2.5) { A *= dye.rgb; o.b = 0.; tile = .011; deep = .30; sheen = .15; tone = .30; o.g = .77 + (o.g - .9) * .4; o.r = mix(o.r, 1., .35); m = vec3f(m.xy * .38, m.z); /* worsted: the heavy coat's cloth pressed smooth, a fine weave with a little gloss */ } else if (dye.w > .5) { A *= mix(dye.rgb, vec3f(1.), o.b * (2. - dye.w)); o.b = 0.; } if (k == 0 || k == 9) { A *= his.x * (1. + his.y * vec3f(1., .15, -1.)); } else if (k == 1) { A *= his.z * (1. + his.w * vec3f(1., .1, -1.)); } ${worn ? 'let so = soiled(pb, select(0., 1., k == 0 || k == 1 || k == 9), o.r, stain); A *= so.rgb; o.g = mix(o.g, .42, so.a * .7);' : ''} A = mix(A, A * vec3f(.30, .04, .035) + vec3f(.015, .0012, .001), wet.x * .95) * (1. - .7 * wet.y); o.g = mix(o.g, .36, wet.x * .8); o.b *= 1. - wet.x; let q = size / tile; let w = textureSampleGrad(mW, s, uv * q, layer, dx * q, dy * q).rgb;
  let see = 1. - smoothstep(.25, .9, max(length(dx), length(dy)) * q * 256. / 14.);                                   // threads that the pixel can no longer hold fade out
  m = vec3f(m.xy + (w.xy * 2. - 1.) * deep * see, max(m.z, .12)); let n0 = normalize(Ng) * select(-1., 1., front > .5 || dot(Ng, fr(F, CAM).xyz - P) > 0.); /* a sliver folded over in a fallen coat is still its outside: lit like the cloth round it */ var n = normalize(frame(n0, P, uv) * m);
${worn ? '  { let r1 = cross(dPy, n0); let r2 = cross(n0, dPx); let det = dot(dPx, r1); let g = sign(det) * (hx * r1 + hy * r2) * (1. - smoothstep(.002, .006, length(dPx))); n = normalize(abs(det) * n - g + n * 1e-9); }\n' : ''}  let V = normalize(fr(F, CAM).xyz - P); if (dot(n, V) < .02) { n = normalize(n + V * (.02 - dot(n, V))); }
  var rough = o.g; if (k == 2) { coat *= 1. - smoothstep(.30, .50, o.g); } /* only polished leather has a gloss on top; worn leather has none */ let metal = o.b; if (deep > 0.) { rough = rough + (.5 - w.b) * .12 * see * (1. - metal); }
  let damp = rained(R, F, P, n0, n, rough, metal, o.r); n = damp.n; rough = damp.rough; let nx = dpdx(n); let ny = dpdy(n); rough = clamp(sqrt(rough * rough + min((dot(nx, nx) + dot(ny, ny)) * .35, .14) + deep * (1. - see) * .02), .05, 1.);
  let alb = clamp(A * damp.alb * (1. + (w.b - .55) * tone * see), vec3f(0.), vec3f(.9)); gN = vec4f(n, coat * (1. - metal)); gM = vec4f(rough, metal, kind / 8., sheen * (1. - metal)); let got = arriving(F, C, D, Ls, vec4f(P + n0 * .12, 2.), n0, n); gL = vec4f(asWorn(got, n, pa, pk, pd), 2.);
  let p1 = cur.xy / cur.w; let p0 = prv.xy / prv.w; gV = vec4f(p1 - p0, 0., 0.); return vec4f(sqrt(alb), o.r); // the G-buffer keeps colour as its square root
}`, hairFn = T.wgsl(tints), personFn = T.wgslFn(personSrc(false), [common, surface, hairFn]), cutFn = T.wgslFn(personSrc(false, true), [common, surface, hairFn]), soilFn = T.wgslFn(personSrc(true), [common, surface, hairFn, T.wgsl(soil, [common])]);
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
/** Blood in the clothes, see charWounds.ts: the wounds are the ones the classic material carries. */
const woundFn = T.wgslFn(woundWgsl, [common]), dry = new THREE.Vector4(), wounds = (at: number) => T.uniform(new THREE.Matrix4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { const w = object.userData.hdPs?.uniforms?.uWound?.value as THREE.Vector4[] | undefined; for (let i = 0; i < 4; i++) (w?.[at + i] ?? dry).toArray(self.value.elements, i * 4); });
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
  const cur = clipFn({ F, p: T.modelWorldMatrix.mul(T.vec4(T.positionLocal, 1)).xyz, i: T.int(0) }).toVarying(), prv = clipFn({ F, p: old.mul(T.vec4(maps.still ? T.positionLocal.add(T.attribute('was', 'vec4').xyz) : over ? T.positionPrevious.add(over) : T.positionPrevious, 1)).xyz, i: T.int(4) }).toVarying(), rep: N = tex(weaves());
  const stain = maps.soil ? T.uniform(new THREE.Vector4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { self.value.copy(object.userData.stain); }) : null; m.fragmentNode = T.outputStruct((stain ? soilFn : maps.cut ? cutFn : personFn)({ ...(stain ? { pb: T.positionGeometry.toVarying(), stain } : {}), F, mA, mN: tex(maps.normal), mO: tex(maps.orm), mB: tex(maps.bent ?? maps.normal), mW: rep, s: smp(rep), C: sh.lit, D: sh.dir, Ls: smp(sh.lit), R: sh.roof, uv: T.uv(), P: T.positionWorld, Ng: T.normalWorldGeometry ?? T.normalWorld, cls: all === undefined ? T.attribute('cls', 'vec3').xy.toVarying() : T.vec2(all, 1), dye: maps.still ? chosen({ w: T.attribute('was', 'vec4').w }).toVarying() : T.vec4(...(maps.dye ?? [1, 1, 1]).slice(0, 3), maps.dye ? 1 + (maps.dye[3] ?? 0) : 0), bend: maps.bent ? bendFn({ p: T.positionGeometry, a: flex(0), b: flex(1) }).toVarying() : T.float(0), front: T.select(T.frontFacing, T.float(1), T.float(0)), size: T.float(maps.size / maps.ppm), cur, prv, pa: gameLight('uAmb'), pk: gameLight('uKeyCol'), pd: gameLight('uKeyDir'), his, wet: all === undefined ? woundFn({ p: T.positionGeometry.toVarying(), a: wounds(0), b: wounds(4) }) : T.vec2(0, 0) }), T.expression('gN', 'vec4'), T.expression('gM', 'vec4'), T.expression('gL', 'vec4'), T.expression('gV', 'vec4')); m.blending = THREE.NoBlending; return m;
}
