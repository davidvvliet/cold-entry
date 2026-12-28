/**
 * Ducts of the realistic view: sheet metal built by tools/hd-arch, one packed file for a mission. It stands where the game's own walls stand; those stay, unseen, for shadows.
 * The bake holds next to nothing in a duct, so these surfaces bring light of their own: what comes through each grille (its spreading worked out beforehand, the bars of light worked out here), as strong as the room behind is lit in the game right now.
 * Only the picture: what guards see by is the classic light, which this reads and never writes.
 */
import { ductsFit, type DuctLevel } from './ductfit';
import * as THREE from 'three/webgpu';
import type { Level } from '../../world/level';
import { url } from '../assets';
import { G } from '../psmaterial';
import type { HdLayout } from './layout';
import { smp, T, tex, type N } from './gpu';
import { surface, type Shared } from './materials';
import { surfaceLib } from './shade';
import type { TextureLibrary } from './textures';
import { common } from './wgsl';

type V = [number, number, number];
/** A grille between a room and a duct. `into` points into the duct; blades run along axis `run`, stand side by side along axis `across`, and are tilted: half a blade reaches (cos tilt · width/2) along `across` and (sin tilt · width/2) along `into`. */
export interface Grille { id: string; pos: V; n: V; into: V; /** along the blades, across them */ size: [number, number]; key: { /** the light behind it that throws the bars */ pos: V; size: number; power: number; color: V }; blades: { run: number; across: number; pitch: number; width: number; tilt: number; thick: number; /** bars both ways instead of blades */ mesh?: number }; probe: V; gain: number; seg: number; /** set every frame: how bright the room behind is, linear; 0 when dark */ light: THREE.Color; open: boolean }
interface Seg { lo: V; hi: V; ax: number; tiles: number[][]; four: number[]; run: boolean; joints: number[]; kinds: number[] }
interface Piece { n: number; t: number; lo: V; hi: V; p: number; o: number; a: number; b: number; u: number; i: number }
interface Head { v: number; mission: string; segs: Seg[]; grates: Grille[]; map: [number, number]; alb: number; open: number; parts: Piece[][]; light: number }

/** Missions whose ducts are built; others are not asked for. */
const HAS = new Set(['m1_checkin', 'm2_thunder', 'm3_embassy', 'm8_highwater', 'm9_flashpoint']);
const SEG = 12, GRI = 8, WIDE = 512, PICS = ['zinc', 'grime', 'dust', 'trail', 'cards'] as const;

const lib = T.code(/* wgsl */`
const SEG: i32 = ${SEG}; const GRI: i32 = ${GRI}; const GR0: i32 = 300;
fn ar(A: texture_2d<f32>, i: i32) -> vec4f { return textureLoad(A, vec2i(i, 0), 0); }
struct Run { id: i32, lo: vec3f, hi: vec3f, ax: i32, four: vec4i, j: vec4f };
fn runOf(A: texture_2d<f32>, i: i32) -> Run { let a = ar(A, i * SEG); let b = ar(A, i * SEG + 1); return Run(i, a.xyz, b.xyz, i32(a.w), vec4i(ar(A, i * SEG + 8)), ar(A, i * SEG + 9)); }
fn seen(A: texture_2d<f32>, M: texture_2d<f32>, S: sampler, r: ptr<function, Run>, p: vec3f, k: i32, up: bool, half: f32) -> vec4f {
  let t = ar(A, (*r).id * SEG + 2 + k * 2 + select(1, 0, up)); let e = (p - (*r).lo) / ((*r).hi - (*r).lo); var q = e.yz; if (k == 1) { q = e.xz; } if (k == 2) { q = e.xy; }
  let size = vec2f(textureDimensions(M)); let at = (t.xy + clamp(q * t.zw, vec2f(.5), t.zw - .5)) / size; return textureSampleLevel(M, S, at + vec2f(0., half), 0.); // the lower half of the map (.5) is the same light with the bars in it, spread over 0.7 m
}
// how bright the (at most four) grilles are that matter in this run: one column each. Kept small on purpose: big arrays that are read by a changing index cost the graphics chip dearly
var<private> GW: mat4x4f; var<private> REST: vec3f;
fn grilles(A: texture_2d<f32>, r: ptr<function, Run>) { let f = (*r).four; REST = ar(A, 298).rgb; GW = mat4x4f(rowOf(A, f.x), rowOf(A, f.y), rowOf(A, f.z), rowOf(A, f.w)); }
fn rowOf(A: texture_2d<f32>, g: i32) -> vec4f { if (g < 0) { return vec4f(0.); } return ar(A, GR0 + g * GRI + 4); }
fn glow(w: vec4f) -> vec3f { return (GW * w).rgb; }
// one of them: a = middle, b = way in, c = size and blades, q = the light behind, W = how bright, v = blades, strength, run. False if it does not open into the place P
struct Gr { a: vec4f, b: vec4f, c: vec4f, q: vec4f, W: vec4f, v: vec4f };
fn grille(A: texture_2d<f32>, r: ptr<function, Run>, i: i32, P: vec3f, o: ptr<function, Gr>) -> bool {
  let g = (*r).four[i]; if (g < 0) { return false; } let at = GR0 + g * GRI; let W = ar(A, at + 4); if (W.r + W.g + W.b <= 0.) { return false; } let v = ar(A, at + 5); let id = i32(v.w);
  if (id != (*r).id) { if (any(P < ar(A, id * SEG).xyz - .02) || any(P > ar(A, id * SEG + 1).xyz + .02)) { return false; } } // where two runs meet the light of both counts
  *o = Gr(ar(A, at), ar(A, at + 1), ar(A, at + 2), ar(A, at + 3), W, v); return true;
}
// light that has spread, arriving at a surface facing n: the six walls as seen from here
fn around(A: texture_2d<f32>, M: texture_2d<f32>, S: sampler, r: ptr<function, Run>, p: vec3f, n: vec3f) -> vec3f {
  let w = n * n; var o = vec4f(0.); for (var k = 0; k < 3; k++) { if (w[k] > .015) { o += seen(A, M, S, r, p, k, n[k] > 0., 0.) * w[k]; } } return glow(o) + REST * (.7 + .2 * n.y + .3 * dot(n, normalize(((*r).lo + (*r).hi) * .5 - p + 1e-3)));
}
// how much of a spot that reaches w to either side of e lies within c of the middle
fn part(e: vec2f, c: vec2f, w: f32) -> f32 { let o = max(min(e + w, c) - max(e - w, -c), vec2f(0.)) / (2. * w); return o.x * o.y; }
// how much of a ray that crosses the grille gets past the blades. x: where, in blades; m: how much it drifts sideways on the way in; w: softness, in blades
fn past(x: f32, half: f32, w: f32) -> f32 { let b = min(half * 2., 1.); let a = x + w; let c = x - w; let f = (floor(a) - floor(c)) * b + clamp(fract(a) - .5 + b * .5, 0., b) - clamp(fract(c) - .5 + b * .5, 0., b); return 1. - f / (2. * w); }
struct Ray { l: vec3f, d: f32, open: f32 };
/** the light behind a grille, seen from P: which way, how far, and how much of it. wide: extra softness for blurred reflections */
fn keyAt(g: ptr<function, Gr>, P: vec3f, wide: f32) -> Ray {
  let a = (*g).a; let b = (*g).b; let c = (*g).c; let q = (*g).q; let k = i32(a.w); let ac = i32(b.w); let ru = 3 - k - ac; let d = q.xyz - P; let len = length(d); var o = Ray(d / len, len, 0.);
  let t = (a[k] - P[k]) / select(d[k], 1e-5, abs(d[k]) < 1e-5); if (t <= 0. || t >= 1. || d[k] * b[k] >= 0.) { return o; } let X = P + d * t - a.xyz; let soft = q.w * t + wide + .0012; let e = vec2f(X[ru], X[ac]); var s = part(e, c.xy, soft); if (s <= 0.) { return o; }
  let v = (*g).v; if ((*g).W.w < .5) { let m = d[ac] / (d[k] * sign(b[k])) ; s *= past((e.y + c.y) / c.z, abs(v.x - m * v.y) / c.z, max(soft / c.z, .02)); } o.open = s; return o;
}
// a rib between here and the light keeps the light off the sheet behind it. up: axis of the wall, h: height over it
fn ribs(A: texture_2d<f32>, r: ptr<function, Run>, P: vec3f, L: vec3f, k: i32, to: f32, soft: f32, floors: bool) -> f32 {
  let n = i32((*r).j.z); if (n < 1 || k == (*r).ax) { return 1.; } let la = L[(*r).ax]; if (abs(la) < .02) { return 1.; } let q = (P[(*r).ax] - (*r).j.x) / (*r).j.y; let e = .03 / (*r).j.y; let i = i32(select(floor(q - e), ceil(q + e), la > 0.)); if (i < 0 || i >= n) { return 1.; }
  let d = abs((*r).j.x + f32(i) * (*r).j.y - P[(*r).ax]) - .02; if (d > to * abs(la)) { return 1.; } let h = d * abs(L[k] / la); let big = ((i + i32((*r).j.w)) & 1) == 1; let H = select(select(.0068, .0346, big), .0036, floors); let w = max(d / max(abs(la), .05) * soft, .0008); return smoothstep(H - w, H + w, h + .0004);
}
// nearest joint: signed distance along the run, and whether it is a framed one
fn joint(r: ptr<function, Run>, p: vec3f) -> vec2f { let n = (*r).j.z; if (n < 1.) { return vec2f(9., 0.); } let i = clamp(round((p[(*r).ax] - (*r).j.x) / (*r).j.y), 0., n - 1.); return vec2f(p[(*r).ax] - (*r).j.x - i * (*r).j.y, f32((i32(i) + i32((*r).j.w)) & 1)); }
/** What dull metal shows of its own duct: the walls the ray may meet, from the softened half of the map, and the grilles with the rooms behind them. cone: how fast the ray widens */
fn mirror(A: texture_2d<f32>, M: texture_2d<f32>, S: sampler, r: ptr<function, Run>, P: vec3f, R: vec3f, cone: f32, alb: f32, E: vec3f) -> vec3f {
  let R1 = select(R, vec3f(1e-4), abs(R) < vec3f(1e-4)); let te = max(max(((*r).lo - P) / R1, ((*r).hi - P) / R1), vec3f(0.)); let tm = min(te.x, min(te.y, te.z)); let cap = .8 / cone; let q3 = tm / cap; let t0 = tm / pow(1. + q3 * q3 * q3, .3333); /* a wide ray meets the walls long before its middle reaches the end of the duct */ let reach = 2.2 * cone * t0 + .01; var e = vec4f(0.); var sum = 1e-4; var rest = 0.;
  let H = P + R1 * t0; for (var q = 0; q < 6; q++) { let k = q >> 1u; let up = (q & 1) == 1; let far = select(vec2f((*r).hi[k] - H[k], (*r).hi[k] - P[k]), vec2f(H[k] - (*r).lo[k], P[k] - (*r).lo[k]), up); // up: the wall that looks towards plus, at lo
    var w = 1. - smoothstep(0., reach, far.x); if (w < .02) { continue; } let away = select(-R1[k], R1[k], up); w *= mix(1., smoothstep(0., .3, far.y), smoothstep(0., .15, away)); let give = w * select(1., .5, k == 1 && up); /* the floor is all dust: little comes back from it */ e += seen(A, M, S, r, H, k, up, .5) * give; rest += give; sum += w; } // a dull mirror shows every wall near the place its ray meets; choosing one by the ray's direction alone would leave a line at eye height
  var o = mix((glow(e) + REST * rest) / sum * alb, E * .62, .75 * smoothstep(.25, 1.2, cone * t0));
  return o;
}
// the room behind a grille in the same reflection: colour, and how much of the ray goes there. Nothing can stand in between: the duct is a box
fn beyond(g: ptr<function, Gr>, P: vec3f, R: vec3f, cone: f32) -> vec4f {
  let R1 = select(R, vec3f(1e-4), abs(R) < vec3f(1e-4)); let a = (*g).a; let gk = i32(a.w); if (R1[gk] * (*g).b[gk] >= 0.) { return vec4f(0.); } let s = (a[gk] - P[gk]) / R1[gk]; if (s < 0.) { return vec4f(0.); }
  let c = (*g).c; let v = (*g).v; let ac = i32((*g).b.w); let ru = 3 - gk - ac; let X = P + R1 * s - a.xyz; let w = cone * s * 1.7 + .003; let f0 = part(vec2f(X[ru], X[ac]), c.xy, w); if (f0 <= 0.) { return vec4f(0.); } let f = f0 * f0 * (3. - 2. * f0) * .5 + f0 * .5; // fades wider and softer than the ray itself: a hard edge at one height all along the wall gives the trick away
  var cl = 1.; if ((*g).W.w < .5) { cl = past((X[ac] + c.y) / c.z, abs(v.x - R1[ac] / abs(R1[gk]) * v.y) / c.z, max(w / c.z, .02)); } return vec4f((*g).W.rgb * (cl * .9 + .10), f);
}
`, [common, surfaceLib]);

const src = /* wgsl */`fn duct(F: texture_2d<f32>, A: texture_2d<f32>, M: texture_2d<f32>, mZ: texture_2d<f32>, mG: texture_2d<f32>, mD: texture_2d<f32>, mT: texture_2d<f32>, mC: texture_2d<f32>, s: sampler, s2: sampler, Ls: sampler, shT: texture_depth_2d_array, P: vec3f, Ng: vec3f, uv: vec2f, a: vec4f, b: vec4f, cur: vec4f, prv: vec4f, px: vec2f, front: f32) -> vec4f {
  let kind = i32(a.x * 255. + .5); var r = runOf(A, i32(a.y * 255. + .5)); grilles(A, &r); let id = a.z; let cam = fr(F, CAM).xyz; let toC = cam - P; let dist = length(toC); let V = toC / dist; let noise = ign(px, fr(F, SIZE).w); let bias = fr(F, MISC).x;
  var n = normalize(Ng) * select(-1., 1., front > .5); let n0 = n; let an = abs(n0); let k = select(select(2, 1, an.y >= an.z), 0, an.x >= an.y && an.x >= an.z); let ax = r.ax; let floors = k == 1 && n0.y > 0.; let paint = kind == 8;
  // where on the wall: x along the run, y the other way (up, on side walls)
  var u = ax; if (k == ax) { u = select(0, 2, k == 0); } let v = 3 - k - u; let q = vec2f(P[u], P[v]); var eu = vec3f(0.); eu[u] = 1.; var ev = vec3f(0.); ev[v] = 1.; let shift = vec2f(id * 7.31, id * 3.77); let j = joint(&r, P); let jd = abs(j.x); let edge = min(min(P - r.lo, r.hi - P), vec3f(1.)); let e2 = select(select(min(edge.x, edge.y), min(edge.x, edge.z), k == 1), min(edge.y, edge.z), k == 0);
  /*card*/
  // ---- the metal
  let qz = (q + shift) / .40; let lb = log2(bias); let Z = textureSampleBias(mZ, s, qz, lb); let qg = (q + shift * 1.7) / 1.23; let GA = textureSampleBias(mG, s2, qg, lb); let GV = textureSampleBias(mG, s2, qg.yx * vec2f(.7, 1.) + .37, lb); let cloud = (textureSampleLevel(mT, s, vec2f(q.x / 3.1, q.y / 4.7) + shift, 3.).a - .5) * 1.1;
  var tone = .76 + .24 * (Z.r - .5) + cloud * .20 + (id - .5) * .12; var rough = .37 + .20 * (Z.g - .5) + cloud * .12; var metal = 1.; var alb = vec3f(.60, .625, .645) * tone; var tilt = Z.ba * 2. - 1.; var bump = 1.; var ao = a.w;
  if (kind == 1 || kind == 2) { rough += .04; tone *= .95; bump = .6; } if (kind == 4) { alb = vec3f(.62, .60, .55) * (.75 + .3 * id); rough = .36; bump = .15; let ru = smoothstep(.72, .95, id + cloud * .3); alb = mix(alb, vec3f(.16, .075, .035), ru); metal = 1. - ru; rough = mix(rough, .85, ru); }
  if (kind == 3) { alb = vec3f(.27, .255, .22) * (.85 + .3 * vnoise(P * 60.)); rough = .78; metal = 0.; bump = 0.; } if (kind == 5) { alb = vec3f(.022); rough = .72; metal = 0.; bump = 0.; } if (kind == 7) { alb = vec3f(.016); rough = .42; metal = 0.; bump = 0.; }
  if (kind == 8 && !PAINTED) { alb = vec3f(.50, .45, .36); rough = .9; metal = 0.; bump = 0.; } if (kind == 9) { alb = vec3f(0.); rough = 1.; metal = 0.; }
  if (kind < 3 || paint) { let skin = sat(.26 + .5 * cloud + .10 * (Z.r - .5)); alb = mix(alb, vec3f(.36, .375, .385), skin * .6); metal *= 1. - skin * .55; }
  // scratches show bare metal; white rust where water stood: at joints, low on the walls, by the way out
  let scr = GA.b * smoothstep(.004, .0012, length(dpdx(q)) + length(dpdy(q))); if (metal > .5) { alb = mix(alb, vec3f(.80, .81, .82), scr * .5); rough = mix(rough, .27, scr * .5); }
  let nearj = exp(-max(jd - .03, 0.) / .05) * f32(k != ax); let low = select(0., exp(-(P.y - r.lo.y) / .10), k != 1);
  let white = .8 * smoothstep(.15, 1.05, GA.r * (.02 + 1.0 * nearj + .45 * low * GV.g + .9 * b.y) + b.y * GV.g * .55) * f32(kind < 3 || kind == 8); alb = mix(alb, vec3f(.46, .47, .465) * (.85 + .3 * GA.r), white * .5); rough = mix(rough, .55, white); metal *= 1. - white * .15; /* a bloom on the zinc, not chalk: dull and without metal it stood on the walls like limewash */
  let brown = smoothstep(.45, .95, b.y * (.45 + .9 * GV.g) + nearj * GV.g * GA.a * .5) * f32(kind < 3); alb = mix(alb, vec3f(.17, .075, .032), brown * .75); rough = mix(rough, .9, brown); metal *= 1. - brown;
  // soot carried by the air, streaming away from leaks at the joints; a thin film of dirt everywhere
  let along = GA.g; let soot = sat(nearj * (.42 + .5 * along) * select(1., .6, floors) + exp(-e2 / .035) * .35 * GV.g + .10 * along * f32(k == 1)) * f32(kind < 4 || kind == 8); alb *= 1. - .62 * soot; rough = mix(rough, .85, soot * .7); metal *= 1. - soot * .35;
  if (floors) { rough += .16; } let film = sat(.05 + .07 * GV.g * f32(k != 1) + .10 * cloud + max(n0.y, 0.) * .3) * f32(kind != 9); alb = mix(alb, vec3f(.21, .19, .165), film); rough = mix(rough, .8, film * .8); metal *= 1. - film * .9;
  n = normalize(n0 + (eu * tilt.x + ev * tilt.y) * bump * .034 * (1. - film));
  /*paint*/
  // ---- dust: thick on the floor but for where a man has crawled, a line on every ledge
  var deep = 0.; if (n0.y > .35 && kind != 9) {
    let qd = P.xz / .4; let dx = dpdx(qd) * bias; let dy = dpdy(qd) * bias; var D = vec4f(.5); if (dist < 6.) { D = mix(textureSampleGrad(mD, s, qd, dx, dy), D, smoothstep(3.5, 6., dist)); } let o = 3 - 1 - ax; var put = .92; var pile = 0.; var hand = 0.;
    if (floors && ax != 1 && P.y < r.lo.y + .06) { let c = (P[o] - r.lo[o]) / (r.hi[o] - r.lo[o]); let wv = vec2f(c + .02 * sin(P[ax] * 1.7), P[ax] * .25 + f32(r.id) * .37); let tr = textureSampleGrad(mT, s, wv, vec2f(dpdx(P[o]), dpdx(P[ax]) * .25) * bias, vec2f(dpdy(P[o]), dpdy(P[ax]) * .25) * bias); let left = c < .5; let cell = floor(wv.y * 9.3 + select(-.25, .2, left)); let clear = select(.22, 1.15, fract(sin(cell * 12.99 + select(4.1, 7.7, left)) * 437.58) > .66); let drift = .55 * exp(-min(c, 1. - c) * (r.hi[o] - r.lo[o]) / .07) + .4 * exp(-max(jd - .02, 0.) / .07); put = .74 + .7 * cloud + drift - .92 * tr.r; pile = tr.g; hand = tr.b * clear; put = min(put, 1.1) - .9 * hand; }
    put = (put + pile * .25) * smoothstep(.3, .75, n0.y); deep = sat(.10 * put + .90 * smoothstep(.02, .85, put + (D.g - .5) * .22)); if (kind == 6) { deep = 1.; } if (kind == 4 || kind == 5) { deep *= .75; } let g = D.ba * 2. - 1.;
    let da = vec3f(.34, .326, .303) * max(1. + .9 * (D.r - .5) + .7 * cloud + .18 * (put - .7), .25) * (1. - .30 * soot) * (1. + pile * .25) * (1. - .45 * b.y); alb = mix(alb, da, deep); rough = mix(rough, 1., deep); metal *= 1. - deep; n = normalize(mix(n, normalize(n0 + vec3f(g.x, 0., g.y) * 1.2), deep * .95)); ao *= 1. - .35 * deep * sat(.55 - D.g) * 2.;
  }
  if (dot(n, V) < .02) { n = normalize(n + V * (.02 - dot(n, V))); }
  // fine bumps that the pixel can no longer show become roughness
  let nx = dpdx(n); let ny = dpdy(n); rough = clamp(sqrt(rough * rough + min((dot(nx, nx) + dot(ny, ny)) * .35, .12)), .12, 1.); alb = clamp(alb, vec3f(0.), vec3f(.9));
  // where things meet it is darker than the coarse map of light can know
  if (kind == 0 || kind == 6 || paint) { let hw = select(select(.026, select(.0045, .0364, j.x > 0.), j.y > .5), .020, floors); if (k != ax) { ao *= 1. - .60 * exp(-max(jd - hw, 0.) / select(.006, .014, j.y > .5 && !floors)); } } ao *= 1. - .42 * exp(-max(e2, 0.) / .018) - .22 * exp(-max(e2, 0.) / .12);
  let o3 = max(P - r.hi, r.lo - P); let off = max(max(o3.x, max(o3.y, o3.z)) - .05, 0.); let down = smoothstep(.01, .05, off); alb = mix(alb, vec3f(.40, .415, .425), down); rough = mix(rough, .62, down); metal *= 1. - .6 * down; ao = mix(ao, 1., down); // down a branch pipe nobody sees stains: it soon gets dark, that is all
  // ---- light
  var S: Surf; S.alb = alb; S.n = n; S.v = V; S.rough = rough; S.metal = metal; S.f0 = mix(vec3f(.04), alb, metal); S.nv = max(dot(n, V), .03); S.kind = 0; S.coat = 0.; S.sheen = 0.; let a2 = rough * rough;
  var E = around(A, M, Ls, &r, P, n); E *= exp(-off / .22); var o = alb * (1. - metal) * E * ao;
  let R = reflect(-V, n); let R2 = normalize(mix(R, n, a2 * .6)); let ab = envBrdf(rough, S.nv); let so = sat(pow(S.nv + ao, exp2(-16. * rough - 1.)) - 1. + ao); let wide = a2 * 2.1 + .03; let dull = sat(a2 * 1.3); let shiny = dull < .96; let P1 = P + n0 * .004; var win = vec3f(0.); var keep = 1.;
  for (var i = 0; i < 4; i++) { var g: Gr; if (!grille(A, &r, i, P, &g)) { continue; } if (shiny) { let b = beyond(&g, P1, R2, wide); win = mix(win, b.rgb, b.a); keep *= 1. - b.a; } if (down >= 1.) { continue; }
    let y = keyAt(&g, P + n0 * .001, 0.); if (y.open <= 0. || dot(n0, y.l) <= 0.) { continue; } let nl = max(dot(n, y.l), 0.); let sz = g.q.w; var sh = y.open * (1. - down); if (kind == 0 || kind == 6 || kind >= 8) { sh *= ribs(A, &r, P, y.l, k, length(g.a.xyz - P), sz / y.d, floors); } let e = g.W.rgb * g.v.z / (y.d * y.d) * sh * mix(1., ao, .35); o += (alb * (1. - metal) * e + spec(S, y.l, e, 3.14 * sz * sz / (y.d * y.d))) * nl; }
  var env = E * .62; if (shiny) { env = mix((mirror(A, M, Ls, &r, P1, R2, wide, ar(A, 299).x, E) * keep + win) * exp(-off / .22), env, dull); } o += env * (S.f0 * ab.x + ab.y) * so;
  var beam = vec3f(0.); for (var i = 0; i < 4; i++) { let t = torch(F, shT, i, P, n0, noise, 3); if (t.w > 0.) { beam += lobe(S, t.xyz, fr(F, SPOTS + i * SPOT_STRIDE + 1).rgb * t.w, .0006) * ao; } } o += beam / (1. + max(beam.r, max(beam.g, beam.b)) * 1.6); // in the middle of a torch's beam one still sees seams and stains
  let pc = fr(F, PT_COL); if (pc.r > 0.) { let t = fr(F, PT_POS).xyz - P; let pd = length(t); let f = sq(sat(1. - pd / pc.w)) / (pd * pd + .25); let tl = t / max(pd, .01); if (fr(F, PT_POS).w > .5) { o += eyed(S, tl, pc.rgb * f) * mix(1., .12, S.metal) * ao; /* as dark as these ducts were tuned with the shine */ } else { o += lobe(S, tl, pc.rgb * f, .02) * ao; } o += alb * pc.rgb * exp(-pd * .9) * .12 * ao; }
  gN = vec4f(n, 0.); gM = vec4f(max(rough, .61), metal, 0., 0.); gL = vec4f(min(o, vec3f(300.)), -1.); let dbg = fr(F, MISC).z; if (dbg > 0.) { if (dbg < 1.5) { gL = vec4f(E * .4, -1.); } else if (dbg < 2.5) { gL = vec4f(vec3f(pow(ao, 2.2)), -1.); } else if (dbg < 3.5) { gL = vec4f(o - env * (S.f0 * ab.x + ab.y) * so, -1.); } else if (dbg < 4.5) { gL = vec4f(pow(n * .5 + .5, vec3f(2.2)), -1.); } else if (dbg < 5.5) { gL = vec4f(pow(vec3f(rough, metal, deep), vec3f(2.2)), -1.); } else if (dbg < 6.5) { gL = vec4f(alb, -1.); } else { gL = vec4f(env, -1.); } }
  gV = vec4f(cur.xy / cur.w - prv.xy / prv.w, 0., 0.); return vec4f(sqrt(alb), ao);
}`;
/** The second kind: flat pictures (cobwebs, fluff, a moth) and paint. Only these may leave out pixels, or the graphics chip could no longer skip what is hidden. */
const CARD = /* wgsl */`let C = textureSampleBias(mC, s, uv, log2(bias) - .5); if (kind == 10) {
    let thin = C.a; if (thin < .04 + .9 * ign(px, fr(F, SIZE).w)) { discard; } let up = n; var c = C.rgb; if (uv.x < .5 && uv.y > .25 && uv.y < .5) { c = mix(c, vec3f(.30, .285, .26), .15 + .75 * id); } /* fluff: from soot to wool */ var e = (around(A, M, Ls, &r, P, up) + around(A, M, Ls, &r, P, -up)) * .5; var o = vec3f(0.);
    for (var i = 0; i < 4; i++) { var g: Gr; if (!grille(A, &r, i, P, &g)) { continue; } let y = keyAt(&g, P, 0.); if (y.open > 0.) { let c0 = dot(up, y.l); e += g.W.rgb * g.v.z / (y.d * y.d) * y.open * (max(c0, 0.) * .7 + max(-c0, 0.) * .5 + .5 * pow(sat(-dot(V, y.l)), 6.)); } }
    for (var i = 0; i < 4; i++) { let t = torch(F, shT, i, P, vec3f(0.), noise, 1); e += fr(F, SPOTS + i * SPOT_STRIDE + 1).rgb * t.w * (.3 + .5 * abs(dot(up, t.xyz))); } let pc = fr(F, PT_COL); let pd = length(fr(F, PT_POS).xyz - P); e += pc.rgb * sq(sat(1. - pd / pc.w)) / (pd * pd + .25) * .6; o = c * e;
    gN = vec4f(up, 0.); gM = vec4f(1., 0., 0., 0.); gL = vec4f(min(o, vec3f(300.)), -1.); gV = vec4f(cur.xy / cur.w - prv.xy / prv.w, 0., 0.); return vec4f(sqrt(c), 1.);
  } if (C.a < .03) { discard; }`;
/** Blades of a grille: from inside lit by the duct and, on their under sides, by the room behind; from the room by the room's own light. */
const BLADE = /* wgsl */`let gg = GR0 + i32(b.z * 255. + .5) * GRI; let into = ar(A, gg + 1).xyz; let far = dot(V, into) < 0.; var E = volIrr(volume(F, C, D, Ls, P - into * .15), n); if (!far) { E = around(A, M, Ls, &r, P + into * .1, n) + ar(A, gg + 4).rgb * (.10 + .35 * max(-dot(n, into), 0.)); }`;
const PAINT = /* wgsl */`{ let c = C.a * sat(1.15 - scr - white * .7 - GA.a * .5); alb = mix(alb, C.rgb * (.8 + .4 * Z.r) * (1. - .3 * soot), c); rough = mix(rough, .62, c); metal *= 1. - c; }`;
const bladeFn = T.wgslFn(src.replace('!PAINTED', 'true').replace('shT: texture_depth_2d_array,', 'shT: texture_depth_2d_array, C: texture_2d<f32>, D: texture_2d<f32>,').replace('var E = around(A, M, Ls, &r, P, n);', BLADE), [common, surface, surfaceLib, lib]), sheetFn = T.wgslFn(src.replace('!PAINTED', 'true'), [common, surface, surfaceLib, lib]), cardFn = T.wgslFn(src.replace('!PAINTED', 'false').replace('/*card*/', CARD).replace('/*paint*/', PAINT), [common, surface, surfaceLib, lib]);

/** One texel of the game's light grid inside a duct: what each grille gives there, and from where. It lights the gun and the hands. */
interface Cell { u: number; v: number; e: number[]; seg: number }

export class Arch {
  grilles: Grille[]; private pics: Record<string, THREE.Texture> = {}; private data = new Float32Array(WIDE * 4); private A: THREE.DataTexture; private M: THREE.DataTexture; private mats: THREE.NodeMaterial[] = []; private cells: Cell[] = []; private glow: THREE.BufferAttribute | null = null; private way: THREE.BufferAttribute | null = null; private was: number[] = []; private map: Float32Array;
  /** how strongly the rooms are taken over into the ducts: the picture's own choice. Ducts are where he hides: at 1 they were four to eleven times as bright as in classic, now two to three times, dark but with their shapes and the bars of light */ gain = 0.06; /** by mission: at the common value the embassy's ducts came out four times darker than Thunder's, too dark to see where one crawls. Nobody sees him in there */ static GAIN: Record<string, number> = { m3_embassy: 0.35 }; /** what is left of all that light in the far corners, where the reckoning ends */ rest = 0.038;
  private constructor(private head: Head, private blob: ArrayBuffer) {
    this.grilles = head.grates.map((g) => ({ ...g, light: new THREE.Color(0, 0, 0), open: false })); const [w, h] = head.map, half = new Uint16Array(blob, head.light, w * h * 4), t = (this.M = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType)); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.map = Float32Array.from(half, (x) => THREE.DataUtils.fromHalfFloat(x));
    const d = this.data, put = (i: number, ...x: number[]) => d.set(x, i * 4); head.segs.forEach((s, i) => { const o = i * SEG; put(o, ...s.lo, s.ax); put(o + 1, ...s.hi, +s.run); s.tiles.forEach((q, k) => put(o + 2 + k, ...q)); put(o + 8, ...s.four); const n = s.joints.length; put(o + 9, s.joints[0] ?? 0, n > 1 ? s.joints[1] - s.joints[0] : 1.5, n, s.kinds[0] ?? 0); });
    if (head.segs.length * SEG > 298 || 300 + head.grates.length * GRI > WIDE) throw new Error('too many ducts for the table'); put(299, head.alb);
    this.grilles.forEach((g, i) => { const o = 300 + i * GRI, k = g.into.findIndex((x) => Math.abs(x) > 0.5), a = g.blades.tilt * Math.PI / 180; put(o, ...g.pos, k); put(o + 1, ...g.into, g.blades.across); put(o + 2, g.size[0] / 2 - 0.0225, g.size[1] / 2 - 0.0225, g.blades.pitch, 0); put(o + 3, ...g.key.pos, g.key.size); put(o + 5, Math.cos(a) * g.blades.width / 2, Math.sin(a) * g.blades.width / 2, g.key.power, g.seg); });
    this.A = new THREE.DataTexture(d, WIDE, 1, THREE.RGBAFormat, THREE.FloatType); this.A.minFilter = this.A.magFilter = THREE.NearestFilter; this.A.needsUpdate = true;
  }
  static async load(mission: string, lib: TextureLibrary): Promise<Arch | null> {
    if (!HAS.has(mission)) return null;
    try {
      const r = await fetch(url(`hd/arch/${mission}.bin`)); if (!r.ok || (r.headers.get('content-type') ?? '').includes('html')) throw new Error('not there'); let raw = new Uint8Array(await r.arrayBuffer()); if (raw[0] === 0x1f && raw[1] === 0x8b) raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      const n = new DataView(raw.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))) as Head; if (head.v !== 1) throw new Error('ducts of another version'); const a = new Arch(head, raw.buffer.slice(4 + n)); a.gain = Arch.GAIN[mission] ?? a.gain; await Promise.all(PICS.map(async (p) => { const t = await lib.load(`hd/arch/${p}.ktx2`, p === 'cards'); a.pics[p] = t; t.anisotropy = p === 'grime' ? 2 : 4; /* in a duct every wall is seen at a slant, where this costs most; stains are soft anyway */ })); return a;
    } catch (e) { console.warn('no realistic ducts for', mission, e); return null; }
  }
  /** Was it built for this level? Every run has to lie in a duct, and every duct of sheet metal needs its run: a file from before a change would hang old sheets into new shafts. */
  fits(b: DuctLevel): boolean { return ductsFit(this.head.segs, b); }
  meshes(): { at: string; mesh: THREE.Mesh; tris: number }[] {
    const B = this.blob, out: { at: string; mesh: THREE.Mesh; tris: number }[] = [];
    this.head.parts.forEach((l, part) => l.forEach((p, i) => {
      const n = p.n, sum = <X extends Uint16Array | Int16Array | Uint32Array>(a: X) => { for (let k = 1; k < a.length; k++) a[k] += a[k - 1]; return a; }, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), A = new Uint8Array(n * 4), D = new Uint8Array(n * 4);
      for (let c = 0; c < 3; c++) { const q = sum(new Uint16Array(B.slice(p.p + c * n * 2, p.p + (c + 1) * n * 2))); for (let k = 0; k < n; k++) pos[k * 3 + c] = p.lo[c] + q[k] / 65535 * (p.hi[c] - p.lo[c]); }
      const ox = sum(new Int16Array(B.slice(p.o, p.o + n * 2))), oy = sum(new Int16Array(B.slice(p.o + n * 2, p.o + n * 4))), w = new THREE.Vector3(); for (let k = 0; k < n; k++) { const x = ox[k] / 32767, y = oy[k] / 32767, z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0); w.set(x + (x >= 0 ? -t : t), y + (y >= 0 ? -t : t), z).normalize().toArray(nor, k * 3); }
      const a = new Uint8Array(B, p.a, n * 4), b = new Uint8Array(B, p.b, n * 4); for (let k = 0; k < n; k++) for (let c = 0; c < 4; c++) { A[k * 4 + c] = a[c * n + k]; D[k * 4 + c] = b[c * n + k]; } if (p.u >= 0) for (let c = 0; c < 2; c++) { const q = sum(new Uint16Array(B.slice(p.u + c * n * 2, p.u + (c + 1) * n * 2))); for (let k = 0; k < n; k++) uv[k * 2 + c] = q[k] / 65535; }
      const g = new THREE.BufferGeometry(), put = (name: string, d: Float32Array | Uint8Array, s: number, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(d, s, norm)); put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('pa', A, 4, true); put('pb', D, 4, true); g.setIndex(new THREE.BufferAttribute(sum(new Uint32Array(B.slice(p.i, p.i + p.t * 12))), 1)); g.computeBoundingBox(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g); m.matrixAutoUpdate = false; m.name = part ? 'duct cards' : 'duct'; m.userData.arch = part; out.push({ at: `arch|${part}|${i}`, mesh: m, tris: p.t });
    })); return out;
  }
  material(part: number, sh: Shared): THREE.NodeMaterial {
    if (this.mats[part]) return this.mats[part]; const m = new THREE.NodeMaterial(); m.name = ['duct', 'duct cards', 'duct grille'][part]; m.lights = m.fog = m.toneMapped = false; m.blending = THREE.NoBlending; if (part === 1) { m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; } // paint must win against the sheet it lies on
    const F = tex(sh.F), W = T.positionWorld, clip = T.wgslFn('fn clipDuct(F: texture_2d<f32>, p: vec3f, i: i32) -> vec4f { return frm(F, i) * vec4f(p, 1.); }', [common]), z = tex(this.pics.zinc), flat = (n: string): N => T.attribute(n, 'vec4').toVarying();
    m.fragmentNode = T.outputStruct((part === 2 ? bladeFn : part ? cardFn : sheetFn)({ F, ...(part === 2 ? { C: sh.lit, D: sh.dir } : {}), A: tex(this.A), M: tex(this.M), mZ: z, mG: tex(this.pics.grime), mD: tex(this.pics.dust), mT: tex(this.pics.trail), mC: tex(this.pics.cards), s: smp(z), s2: smp(tex(this.pics.grime)), Ls: smp(sh.lit), shT: sh.torch, P: W, Ng: T.normalWorldGeometry ?? T.normalWorld, uv: T.uv(), a: flat('pa'), b: flat('pb'), cur: clip({ F, p: W, i: T.int(0) }).toVarying(), prv: clip({ F, p: W, i: T.int(4) }).toVarying(), px: T.screenCoordinate.xy, front: T.select(T.frontFacing, T.float(1), T.float(0)) }), T.expression('gN', 'vec4'), T.expression('gM', 'vec4'), T.expression('gL', 'vec4'), T.expression('gV', 'vec4')); this.mats[part] = m; return m;
  }
  private at = new THREE.Vector3();
  /** Before anything is drawn: how bright the rooms behind the grilles are now, lamps shot out and lightning included. */
  frame(level: Level, r: THREE.WebGPURenderer): boolean {
    const probe = level as unknown as { sampleLin(p: THREE.Vector3): number[] }, f = G.uFlash.value, d = this.data; let ch = false;
    this.grilles.forEach((g, i) => {
      const a = probe.sampleLin(this.at.fromArray(g.probe)), k = [a[0] + a[3] * Math.pow(f.r, 2.2), a[1] + a[3] * Math.pow(f.g, 2.2), a[2] + a[3] * Math.pow(f.b, 2.2)], l = k[0] * 0.2126 + k[1] * 0.7152 + k[2] * 0.0722, s = l > 1e-5 ? this.gain * g.gain * 3 * Math.pow(Math.min(l, 4), 0.5) / l : 0; /* rooms differ by a hundredfold; the eye and film would take that in over minutes, so here it is a tenfold */
      g.light.setRGB(k[0] * s * g.key.color[0], k[1] * s * g.key.color[1], k[2] * s * g.key.color[2]); const q = level.grates.find((x) => x.d.id === g.id); g.open = !!q?.open; const o = (300 + i * GRI + 4) * 4, x = [g.light.r, g.light.g, g.light.b, +g.open]; for (let c = 0; c < 4; c++) if (Math.abs(d[o + c] - x[c]) > 0.004 * x[c]) { d[o + c] = x[c]; ch = true; }
    });
    if (ch) { const w = [0, 0, 0]; for (const g of this.grilles) { w[0] += g.light.r; w[1] += g.light.g; w[2] += g.light.b; } d.set(w.map((x) => x / this.grilles.length * this.rest), 298 * 4); this.A.needsUpdate = true; r.initTexture(this.A); this.light(); } return ch;
  }
  /** Adds a sheet to the scene in which baked light is summed: the grid cells that lie in a duct. */
  seat(lay: HdLayout, scene: THREE.Scene) {
    const g = lay.grid, S = this.head.segs, [mw] = this.head.map; this.cells = []; const read = (s: Seg, p: V, k: number, up: boolean) => { const t = s.tiles[k * 2 + (up ? 0 : 1)], o = [0, 1, 2].filter((x) => x !== k), at = (c: number) => Math.min(t[2 + c] - 1, Math.max(0, Math.floor((p[o[c]] - s.lo[o[c]]) / (s.hi[o[c]] - s.lo[o[c]]) * t[2 + c]))), q = ((t[1] + at(1)) * mw + t[0] + at(0)) * 4; return [0, 1, 2, 3].map((c) => this.map[q + c]); };
    for (let j = 0; j < g.n[1]; j++) for (let k = 0; k < g.n[2]; k++) for (let i = 0; i < g.n[0]; i++) { const p: V = [g.min[0] + i * g.sx, g.min[1] + j * g.sy, g.min[2] + k * g.sx], m = 0.3, n = S.findIndex((s) => s.run && s.lo.every((x, c) => p[c] > x - m && p[c] < s.hi[c] + m)); if (n < 0) continue; const s = S[n], c = p.map((x, q) => Math.min(s.hi[q] - 0.05, Math.max(s.lo[q] + 0.05, x))) as V, e = [0, 0, 0, 0]; for (let q = 0; q < 6; q++) read(s, c, q >> 1, !(q & 1)).forEach((x, y) => { e[y] += x / 6; }); const row = Math.floor(j / g.perRow); this.cells.push({ u: (j - row * g.perRow) * (g.n[0] + 1) + i, v: lay.chartsH + row * (g.n[2] + 1) + k, e, seg: n }); }
    const n = this.cells.length; if (!n) return; const pos = new Float32Array(n * 12), idx: number[] = []; this.cells.forEach((c, i) => { [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y], k) => { pos[(i * 4 + k) * 3] = (c.u + x) / lay.w * 2 - 1; pos[(i * 4 + k) * 3 + 1] = 1 - (c.v + y) / lay.h * 2; }); idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.glow = new THREE.BufferAttribute(new Float32Array(n * 16), 4); this.way = new THREE.BufferAttribute(new Float32Array(n * 16), 4); this.glow.setUsage(THREE.DynamicDrawUsage); this.way.setUsage(THREE.DynamicDrawUsage); q.setAttribute('glow', this.glow); q.setAttribute('way', this.way); q.setIndex(idx);
    const m = new THREE.NodeMaterial(); m.name = 'duct light'; m.depthTest = m.depthWrite = false; m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = m.blendDst = m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor; m.side = THREE.DoubleSide; m.vertexNode = T.vec4(T.attribute('position', 'vec3').xy, 0.5, 1); m.fragmentNode = T.outputStruct(T.attribute('glow', 'vec4').toVarying(), T.attribute('way', 'vec4').toVarying()); const mesh = new THREE.Mesh(q, m); mesh.frustumCulled = false; scene.add(mesh); this.light();
  }
  private light() {
    if (!this.glow || !this.way) return; const a = this.glow.array as Float32Array, b = this.way.array as Float32Array;
    this.cells.forEach((c, i) => { const s = this.head.segs[c.seg]; let R = 0, Gr = 0, B = 0; const w = [0, 0, 0]; s.four.forEach((g, q) => { if (g < 0) return; const l = this.grilles[g], e = c.e[q]; R += e * l.light.r; Gr += e * l.light.g; B += e * l.light.b; const y = e * (l.light.r * 0.2126 + l.light.g * 0.7152 + l.light.b * 0.0722) * 0.6; for (let k = 0; k < 3; k++) w[k] -= l.into[k] * y; }); for (let k = 0; k < 4; k++) { a.set([R, Gr, B, 0], (i * 4 + k) * 4); b.set([w[0], w[1], w[2], 0], (i * 4 + k) * 4); } }); this.glow.needsUpdate = this.way.needsUpdate = true;
  }
  private shapes = new Map<string, THREE.BufferGeometry>();
  /** A grille with real blades, for the movable object of the game. `key` is the part of the classic one that is being drawn; null if this grille is not ours. */
  grille(id: string, key: string): THREE.BufferGeometry | null {
    const g = this.grilles.find((q) => q.id === id); if (!g) return null; const k = `${id}|${key === 'galvanised'}`; let q = this.shapes.get(k); if (q) return q; q = key === 'galvanised' ? blades(g, this.grilles.indexOf(g)) : nothing(); this.shapes.set(k, q); return q;
  }
  dispose() { for (const t of [this.A, this.M, ...Object.values(this.pics)]) t.dispose(); for (const m of this.mats) m?.dispose(); for (const g of this.shapes.values()) g.dispose(); }
}
const nothing = () => { const g = new THREE.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2]] as const) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * s), s)); g.setIndex([0, 1, 2]); return g; };
/** In the grille's own space: x along the blades, y across, z out of the face it was mounted on (its `n`). */
function blades(g: Grille, index: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], [w, h] = g.size, a = g.blades.tilt * Math.PI / 180;
  // the game turns the grille's own axes into the world: find which way "across" and "into" point in its own space
  const m = new THREE.Matrix4(), n = new THREE.Vector3(...g.n), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); if (Math.abs(n.y) < 0.5) q.setFromEuler(new THREE.Euler(0, Math.atan2(n.x, n.z), 0)); m.makeRotationFromQuaternion(q.invert()); const ac = new THREE.Vector3().setComponent(g.blades.across, 1).applyMatrix4(m), into = new THREE.Vector3(...g.into).applyMatrix4(m);
  const quad = (p: V[], nn: V) => { const v = pos.length / 3; for (const c of p) { pos.push(...c); nor.push(...nn); uv.push((Math.abs(nn[0]) > 0.7 ? c[1] : c[0]) / 0.5, (Math.abs(nn[1]) > 0.7 || Math.abs(nn[0]) > 0.7 ? c[2] : c[1]) / 0.5); } const e = new THREE.Vector3().subVectors(new THREE.Vector3(...p[1]), new THREE.Vector3(...p[0])).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...p[2]), new THREE.Vector3(...p[0]))); if (e.dot(new THREE.Vector3(...nn)) > 0) idx.push(v, v + 1, v + 2, v, v + 2, v + 3); else idx.push(v, v + 2, v + 1, v, v + 3, v + 2); };
  /** a bar along `dir` from the mitre, cut out as a profile */ const bar = (c: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, L: number, prof: [number, number][]) => { for (let i = 0; i < prof.length; i++) { const p = prof[i], r = prof[(i + 1) % prof.length], at = (o: [number, number], s: number): V => c.clone().addScaledVector(x, s * L / 2).addScaledVector(y, o[0]).addScaledVector(z, o[1]).toArray() as V, nn = y.clone().multiplyScalar(r[1] - p[1]).addScaledVector(z, -(r[0] - p[0])).normalize(); quad([at(p, -1), at(p, 1), at(r, 1), at(r, -1)], nn.toArray() as V); } for (const s of [-1, 1]) for (let i = 1; i + 1 < prof.length; i++) { const at = (o: [number, number]): V => c.clone().addScaledVector(x, s * L / 2).addScaledVector(y, o[0]).addScaledVector(z, o[1]).toArray() as V, v = pos.length / 3; for (const o of [prof[0], prof[i], prof[i + 1]]) { pos.push(...at(o)); nor.push(...x.clone().multiplyScalar(s).toArray()); uv.push(o[0], o[1]); } idx.push(...(s > 0 ? [v, v + 1, v + 2] : [v, v + 2, v + 1])); } };
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Zz = new THREE.Vector3(0, 0, 1), O = new THREE.Vector3(), P = g.blades.pitch, he = h / 2 - 0.0225, along = ac.clone().multiplyScalar(Math.cos(a)).addScaledVector(into, Math.sin(a)).normalize(), thick = new THREE.Vector3().crossVectors(X, along).normalize(), t = g.blades.thick / 2, b = g.blades.width / 2;
  if (g.blades.mesh) { const up = ac, side = X, hw = w / 2 - 0.0225, z = into, sq: [number, number][] = [[-b, -t], [b, -t], [b, t], [-b, t]]; for (let k = 0; (k + 0.5) * P < 2 * he; k++) bar(O.clone().addScaledVector(up, (k + 0.5) * P - he), side, up, z, w - 0.03, sq); for (let k = 0; (k + 0.5) * P < 2 * hw; k++) bar(O.clone().addScaledVector(side, (k + 0.5) * P - hw), up, side, z, h - 0.03, sq); }
  else for (let k = 0; (k + 0.5) * P < 2 * he; k++) bar(O.clone().addScaledVector(ac, (k + 0.5) * P - he), X, along, thick, w - 0.03, [[-b, -t], [b - 0.006, -t], [b, 0.0025], [b, 0.0045], [b - 0.007, t], [-b, t]].map(([y, z]) => [y, -z] as [number, number]).reverse());
  const f = 0.0225, lip = 0.015; const rim: [number, number][] = [[-f, -lip], [f, -lip], [f, -lip + 0.003], [-f + 0.004, -lip + 0.003], [-f + 0.004, lip - 0.003], [f - 0.003, lip - 0.003], [f, lip - 0.001], [f - 0.002, lip], [-f, lip]]; // a folded channel, open towards the blades
  for (const s of [-1, 1]) { bar(new THREE.Vector3(0, s * h / 2, 0), X, Y.clone().multiplyScalar(-s), Zz, w + 0.045, rim); bar(new THREE.Vector3(s * w / 2, 0, 0), Y, X.clone().multiplyScalar(-s), Zz, h - 0.045, rim); }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const z of [-1, 1]) { const c = new THREE.Vector3(sx * w / 2, sy * h / 2, z * lip), N8 = 10, ring = (r: number, e: number): V[] => Array.from({ length: N8 }, (_, i) => [c.x + Math.cos(i / N8 * 6.2832) * r, c.y + Math.sin(i / N8 * 6.2832) * r, c.z + z * e] as V), r0 = ring(0.0058, 0), r1 = ring(0.0042, 0.0022); for (let i = 0; i < N8; i++) { const j = (i + 1) % N8, d = (i + 0.5) / N8 * 6.2832; quad([r0[i], r0[j], r1[j], r1[i]], [Math.cos(d) * 0.75, Math.sin(d) * 0.75, z * 0.66]); } for (let i = 1; i + 2 < N8; i += 2) quad([r1[0], r1[i], r1[i + 1], r1[i + 2]], [0, 0, z]); }
  const o = new THREE.BufferGeometry(), nv = pos.length / 3, pa = new Uint8Array(nv * 4), pb = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { pa.set([1, g.seg, 90, 255], i * 4); pb.set([255, 0, index, 0], i * 4); } o.setAttribute('pa', new THREE.BufferAttribute(pa, 4, true)); o.setAttribute('pb', new THREE.BufferAttribute(pb, 4, true)); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); o.setIndex(idx); o.computeBoundingSphere(); return o;
}
