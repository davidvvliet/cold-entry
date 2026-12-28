/** The realistic twin of each classic material: writes the surface into the G-buffer, or shades it at once if it is see-through. */
import * as THREE from 'three/webgpu';
import { G, type PsInfo, type PsMaterial } from '../psmaterial';
import { matInfo } from '../mesh';
import { bent, curve, lastBend, rolled, sided, straight } from './bend';
import { common } from './wgsl';
import { surfaceLib } from './shade';
import means from './means.json';
import { reflectOf } from './reflect';
import { smp, T, tex, type N } from './gpu';
import { recordable } from './still';
import { ASHLAR, CRAG, FIRN_CUT, POWDER, POWDER_CUT, RINK, RINK_CUT } from './winter';
import { bumpOf, FLAT, guessLook, KIND, type MapSet, type TextureLibrary } from './textures';

export type Way = 'solid' | 'decal' | 'glass' | 'air';
export interface Twin { mat: THREE.NodeMaterial; way: Way; name: string; sets: MapSet[]; /** its detail picture is in */ fine?: Promise<void>; /** the mission it was last asked for in, as `Stream.turn` counts them */ used: number; /** pictures beside those of its sets */ files: string[] }
/** What every shader reads. Textures are repointed, never rebuilt. */
export interface Shared { F: THREE.Texture; lit: N; dir: N; shS: N; shD: N; sun: N; torch: N; env: N; /** height of the first thing under the open sky, from the game's own weather */ roof: N; depth: N; /** the same, for things drawn while the depth itself is in use */ depthCopy: N; /** colour (its root), normal and finish of what is seen, for light laid on after the lamps (candles in fire.ts) */ gA: N; gN: N; gM: N }

export const surface = T.code(/* wgsl */`
var<private> gN: vec4f; var<private> gM: vec4f; var<private> gL: vec4f; var<private> gV: vec4f;
// screen y runs down here, and a picture may be mirrored: the sign of the area keeps raised things raised
fn frame(N: vec3f, p: vec3f, uv: vec2f) -> mat3x3f { let dp1 = dpdx(p); let dp2 = dpdy(p); let d1 = dpdx(uv); let d2 = dpdy(uv); let a = cross(dp2, N); let b = cross(N, dp1); let t = a * d1.x + b * d2.x; let q = a * d1.y + b * d2.y; let m = inverseSqrt(max(max(dot(t, t), dot(q, q)), 1e-20)) * select(-1., 1., dot(dp1, a) > 0.); return mat3x3f(t * m, q * m, N); }
// breaks up visible repeats: two shifted copies of the picture, chosen by slow noise. on = 1: shifted anyhow. on = 2 + a + 256 b: by whole a-ths across and b-ths up, so that rows of rivets and ribs stay in line, and chosen by the place in the world, for on many small faces the picture begins anew each time
struct Tile { a: vec2f, b: vec2f, k: f32, dx: vec2f, dy: vec2f, on: f32, p: f32 };
fn tiler(uv: vec2f, on: f32, bias: f32, P: vec3f) -> Tile { var t: Tile; t.dx = dpdx(uv) * bias; t.dy = dpdy(uv) * bias; t.on = on; t.a = uv; t.b = uv; if (on > 1.5) { let q = on - 2.; let st = vec2f(q % 256., floor(q / 256.)); let k = vnoise(P * 1.1 + 3.7) * 7.; let i = floor(k); t.k = smoothstep(.3, .7, fract(k)); t.a = uv + floor(fract(sin(vec2f(3., 7.) * i + 1.3) * 91.7) * st) / max(st, vec2f(1.)); t.b = uv + floor(fract(sin(vec2f(3., 7.) * (i + 1.) + 1.3) * 91.7) * st) / max(st, vec2f(1.)); } else if (on > .5) { let k = vnoise(vec3f(uv * .9, 3.7)) * 7.; let i = floor(k); t.k = smoothstep(.25, .75, fract(k)); t.a = uv + sin(vec2f(3., 7.) * i) * 3.1; t.b = uv + sin(vec2f(3., 7.) * (i + 1.)) * 3.1; } return t; }
fn pick(m: texture_2d<f32>, s: sampler, t: Tile) -> vec4f { let a = finer(m, s, t.a, t.dx, t.dy, t.p); if (t.on < .5) { return a; } return mix(a, finer(m, s, t.b, t.dx, t.dy, t.p), t.k); }
// normal maps come as plain xyz, or (kind 2) with x in red and y in alpha
fn bumps(q: vec4f, kind: f32) -> vec3f { if (kind < 1.5) { return q.xyz * 2. - 1.; } let xy = vec2f(q.r, q.a) * 2. - 1.; return vec3f(xy, sqrt(max(1. - dot(xy, xy), 0.))); }
fn gammaIn(c: vec3f) -> vec3f { return pow(max(c, vec3f(0.)), vec3f(2.2)); }
fn arriving(F: texture_2d<f32>, C: texture_2d<f32>, D: texture_2d<f32>, S: sampler, lit: vec4f, n0: vec3f, n: vec3f) -> vec3f {
  if (lit.w > .5) { return volIrr(volume(F, C, D, S, lit.xyz), n); }
  let e = textureSampleLevel(C, S, lit.xy, 0.).rgb; let d = textureSampleLevel(D, S, lit.xy, 0.).rgb / max(lum(e), 1e-5); return e * clamp((1. + 1.7 * dot(n, d)) / max(1. + 1.7 * dot(n0, d), .2), .36, 1.82);
}
// how far a place lies open to the rain: 0 under a roof, 1 outside
fn openSky(R: texture_2d<f32>, F: texture_2d<f32>, p: vec3f) -> f32 {
  let g = fr(F, ROOF); let sz = vec2f(textureDimensions(R)); let q = (p.xz - g.xy) / g.zw * sz - .5; let i = floor(q); let f = q - i; var s = 0.;
  for (var k = 0; k < 4; k++) { let o = vec2f(f32(k & 1), f32(k >> 1)); let c = i + o; if (any(c < vec2f(0.)) || any(c >= sz)) { continue; } let w = mix(1. - f, f, o); s += w.x * w.y * step(textureLoad(R, vec2i(c), 0).r, p.y + .12); } return s;
}
// rings spreading from drops on standing water
fn rings(p: vec2f, t: f32) -> vec2f {
  var s = vec2f(0.); for (var k = 0; k < 3; k++) { let q = p * (3.1 + f32(k) * 1.3) + f32(k) * 17.3; let i = floor(q); let h = hash22(i + f32(k) * 7.); let time = t * 1.35 + h.x * 9.; let j = floor(time); let a = fract(time); let c = .3 + .4 * hash22(i + j * 3.7); let d = q - i - c; let r = length(d); let w = r - a * .32; s += d / max(r, 1e-3) * sin(w * 95.) * exp(-w * w * 900.) * (1. - a) * (1. - a); } return s;
}
// people are never much darker than the game itself reckons they are lit by, which is also what classic shows and what the player must be able to see
// The game's walls reflect a third of what real paint does and its lamps are brighter to make up for it, so what a lit room throws back at people is about half of the real thing: they get it back, but only where a room is lit
fn shade(e: vec3f) -> f32 { let l = lum(e); return smoothstep(.02, .10, l) * (1. - .8 * smoothstep(.14, .32, l)); }   // 1 in the shade of a lit room, little in the dark and near a lamp
// people in realistic clothes have true colours and need little help: a third more bounced light in the shade of a lit room, and never less than a quarter of what the game shows (which has the lamps in it already)
fn asWorn(e0: vec3f, n: vec3f, pa: vec4f, pk: vec4f, pd: vec4f) -> vec3f { let e = e0 * (1. + .35 * shade(e0)); if (pa.w < .5) { return e; } let g = pow(max(pa.rgb * (.72 + .28 * n.y) + pk.rgb * pow(dot(n, pd.xyz) * .5 + .5, 1.8), vec3f(0.)), vec3f(2.2)) * .25; return max(e, g * clamp(.25 / max(lum(g), 1e-4), 1., max(pa.w, 1.))); }   // the lift (KNOWN_BY, SNOWMEN) is for the dark: under a follow spot it would burn him out
fn asPlayed(e0: vec3f, n: vec3f, pa: vec4f, pk: vec4f, pd: vec4f) -> vec3f { if (pa.w < .5) { return e0; } let e = e0 * (1. + shade(e0)); return max(e, pow(max(pa.rgb * (.72 + .28 * n.y) + pk.rgb * pow(dot(n, pd.xyz) * .5 + .5, 1.8), vec3f(0.)), vec3f(2.2)) * .8); }
struct Damp { alb: f32, n: vec3f, rough: f32, film: f32 };
fn rained(R: texture_2d<f32>, F: texture_2d<f32>, P: vec3f, n0: vec3f, n: vec3f, rough: f32, metal: f32, low: f32) -> Damp {
  var o: Damp; o.alb = 1.; o.film = 0.; o.n = n; o.rough = rough; let on = fr(F, WET).x; if (on < .01) { return o; } let open = openSky(R, F, P + vec3f(n0.x, 0., n0.z) * .5) * on; if (open < .01) { return o; }
  let up = sat(n0.y); let soak = sat((rough - .35) * 2.5) * (1. - metal); var w = open * smoothstep(-.3, .3, n0.y + .25);
  if (up < .5) { let run = vnoise(vec3f(P.x * 5.5, P.y * .5, P.z * 5.5)) * .65 + vnoise(vec3f(P.x * 1.3, P.y * .7, P.z * 1.3)) * .5; w *= smoothstep(.42, .75, run); }
  o.film = w * (1. - metal); o.alb = 1. - .38 * soak * w; o.rough = mix(rough, .34 + .3 * rough, w * .85);
  if (up > .93) { // water stands where the ground dips
    let dip = fbm3(vec3f(P.xz * .16, 2.3)) + (vnoise(vec3f(P.xz * .8, 5.1)) - .5) * .07 + (vnoise(vec3f(P.xz * 3.1, 7.7)) - .5) * .022 - low * .08; /* few, wide and joined: ground sags over metres, not over hand's breadths */ let far = length(dpdx(P)) + length(dpdy(P)); let pool = smoothstep(.585, .612, dip) * w; let edge = smoothstep(.52, .6, dip) * w; o.alb *= 1. - .3 * edge * (.4 + .6 * soak); o.rough = mix(mix(o.rough, o.rough * .75, edge), .05, pool);
    let r = rings(P.xz, fr(F, CAM).w) * .085 * smoothstep(.03, .008, far); o.n = normalize(mix(o.n, normalize(n0 + vec3f(r.x, 0., r.y)), pool)); }
  return o;
}
`, [common]);

const solidSrc = /* wgsl */`fn solid(F: texture_2d<f32>, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, mD: texture_2d<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, R: texture_2d<f32>, uv: vec2f, P: vec3f, Ng: vec3f, lit: vec4f, tint: f32, front: f32, col: vec4f, a: vec4f, b: vec4f, c: vec4f, cur: vec4f, prv: vec4f, gun: f32, gain: f32, fine: f32, pa: vec4f, pk: vec4f, pd: vec4f, Pl: vec3f, hot: vec4f, hang: f32, sl: f32, sd: f32, matt: f32, cloud: f32) -> vec4f {
  // matt: how matt this is made against its own gloss map; whitewash and plaster overhead always are
  // cloud: how much of the slow variation it takes, 1 for plaster, concrete and ground, a third for sheet metal, doors and panels that came out of a spray booth
  // a: rough, metal, coat, sheen   b: glow, emission strength, normal map (0 none, 1 xyz, 2 two channels), has ORM   c: kind, tile breaking, detail repeats per uv, bump strength
  let bias = fr(F, MISC).x; var t = tiler(uv, c.y, bias, P); t.p = fineOf(F, sl); var A = pick(mA, s, t); let cutw = abs(col.a);
  if (col.a < 0.) { if (A.a < .5) { discard; } }
  var n0 = normalize(Ng) * select(-1., 1., front > .5); let fm = frame(n0, P, uv); var n = n0; var rough = a.x; var metal = a.y; var ao = 1.;
  if (b.z > .5) { var m = bumps(pick(mN, s, t), b.z); m = vec3f(m.xy * c.w, max(m.z, .1)); let px = max(dot(t.dx, t.dx), dot(t.dy, t.dy)) * c.z * c.z; /* share of the detail picture in one pixel, squared: gone where nobody could see it */ if (c.z > 0. && px < .001) { let q = finer(mD, s, uv * c.z, t.dx * c.z, t.dy * c.z, fineOf(F, sd)).xyz * 2. - 1.; m = vec3f(m.xy + q.xy * fine * smoothstep(.001, .0004, px), m.z); } n = normalize(fm * m); }
  if (b.w > .5) { let o = pick(mO, s, t).rgb; ao = o.r; rough = o.g; metal = o.b; } if (matt > 0.) { rough = mix(rough, max(rough, .92), select(matt, 1., n0.y < -.7)); }
  if (hang > 0.) { // cloth that hangs: folds by the place in the level, narrower and wider, gone where they would be finer than a pixel
    let h = normalize(vec3f(-n0.z + 1e-4, 0., n0.x)); let x = dot(P, h) / hang; let q = (x + .42 * sin(x * 1.37 + 1.3) + .24 * sin(x * .53 + P.y * .16)) * 6.2832; let on = smoothstep(2.6, .9, fwidth(q)) * step(abs(n0.y), .5); let d = .5 + .5 * sin(q); n = normalize(n - h * cos(q) * .85 * on); ao *= mix(1., .3 + .7 * d * d, on); }
  let V = normalize(fr(F, CAM).xyz - P); if (dot(n, V) < .02 && gun < .5) { n = normalize(n + V * (.02 - dot(n, V))); }
  // slow variation nothing real is without: cloudy dirt in tone, polish and dust in gloss
  if (lit.w < 1.5 && gun < .5) { let w = (fbm3(P * .55) - .5) * cloud; let w2 = (vnoise(P * 3.1) - .5) * cloud; A = vec4f(A.rgb * (1. + w * .26 + w2 * .08), A.a); rough = rough * (1. + w * .35 + w2 * .12); }
  var damp = 1.; var film = 0.; if (gun < .5 && b.x < .5) { let q = rained(R, F, P, n0, n, rough, metal, select(select(0., ao, b.w > .5), 9., lit.w > 1.05 && lit.w < 1.5)); damp = select(q.alb, 1., lit.w > 1.5); film = q.film; n = select(q.n, n, lit.w > 1.5); rough = select(q.rough, mix(rough, q.rough, .6), lit.w > 1.5); }
  if (lit.w > 1.05 && lit.w < 1.5) { film *= .3; rough = max(rough, .6); } // it runs off
  if (matt < 0.) { let dry = smoothstep(.15, .4, rough); film *= 1. - .85 * dry; rough = mix(rough, max(rough, .86), dry); } // earth and leaves drink the rain; only what stands in the hollows still shines
  /*drift*/
  // fine bumps that the pixel can no longer show become roughness, or they would glitter
  let nx = dpdx(n); let ny = dpdy(n); let v = min((dot(nx, nx) + dot(ny, ny)) * .35, .12); rough = clamp(sqrt(rough * rough + v), .045, 1.);
  let alb = clamp(A.rgb * damp * gain * gammaIn(col.rgb) * pow(max(tint, .02), 2.2), vec3f(0.), vec3f(.92)); let k = b.x;
  gN = vec4f(n, select(a.z, -film, film > .01)); gM = vec4f(rough, metal, c.x / 8., a.w);
  // the glass of a floodlight is brightest where the bulb is
  if (k > .98) { var e = b.y; if (hot.w > 0.) { let q = length(Pl - hot.xyz) / hot.w; e *= .05 + 2.2 * exp(-q * q * 9.) + .22 * exp(-q * q * 2.); } gL = vec4f(A.rgb * gammaIn(col.rgb) * e, -1.); } else { gL = vec4f(arriving(F, C, D, Ls, lit, n0, n) * (1. - k) + vec3f(k) * b.y, 1.); }
  gL = vec4f(asPlayed(gL.rgb, n, pa, pk, pd), gL.a);
  let p1 = cur.xy / cur.w; let p0 = prv.xy / prv.w; gV = vec4f(p1 - p0, 0., 0.);
  return vec4f(sqrt(alb), ao * max(cutw, 1.)); // colour goes in as its square root: 8 bits are too few for dark paint otherwise
}`;
/** Only cut-out surfaces may contain a `discard`: its mere presence stops the GPU from skipping whatever is hidden behind something else. */
const CUT = '  if (col.a < 0.) { if (A.a < .5) { discard; } }\n', DRIFT = /* wgsl */`  let px0 = length(dpdx(P)) + length(dpdy(P)); let left = (lit.w - 1.1) * 2. - (vnoise(P * 2.1) * .16 + vnoise(P * 6.3) * .1 + vnoise(P * 21.) * .05 + vnoise(P * 67.) * .07); if (left < 0.) { discard; }
`, SCREE = '  if ((lit.w - 1.1) * 2. - (vnoise(P * 3.3) * .1 + vnoise(P * 11.) * .09 + vnoise(P * 43.) * .07) < 0.) { discard; }\n', DRIFTED = /* wgsl */`{ // rough and grainy even when wet; ripples of the wind, and dirt that the rain washed down in runs or that melted out where it lies thin
    let near = smoothstep(.16, .03, px0); let bend = 5. * vnoise(P * .8) + 1.5 * vnoise(P * 2.7); let a1 = dot(P, vec3f(13., 5., 7.)) + bend; let a2 = dot(P, vec3f(31., 9., 22.)) + bend * 2.; n = normalize(n + vec3f(.8, .2, .5) * (cos(a1) * .11 * smoothstep(.4, .1, px0) + cos(a2) * .07 * near) * (.25 + vnoise(P * .37)));
    let run = vnoise(vec3f(P.x * 1.6, P.y * .3, P.z * 1.6)) * .6 + vnoise(vec3f(P.x * 5.5, P.y * .6, P.z * 5.5)) * .4; let dirt = smoothstep(.48, .8, run) * .5 + (1. - smoothstep(0., .14, left)) * .45; A = vec4f(A.rgb * mix(vec3f(1.), vec3f(.52, .47, .41), min(dirt, .8)), A.a); damp = mix(1., damp, .4); film = 0.; rough = max(rough, .74); }`;
/** Open water at night: waves of eight lengths, each as fast as such a wave runs, in patches as the wind touches it. What a pixel can no longer show makes the mirror rougher instead, by the slope it stands for: seen flat over the water, that draws every lamp and lit window out into a long upright streak. */
const WATER = /* wgsl */`if (n0.y > .9) { let tw = fr(F, CAM).w; let px1 = length(dpdx(P)) + length(dpdy(P)); var g = vec2f(0.); var lost = 0.; let bend = vec2f(vnoise(vec3f(P.xz * .23, 1.7)), vnoise(vec3f(P.xz * .23, 6.1))) * 5.; let gust = .55 + .9 * vnoise(vec3f(P.xz * .11 + tw * .02, 3.3));
    for (var i = 0; i < 8; i++) { let h = f32(i); let len = 3.1 * pow(.58, h); let k = 6.28318 / len; let an = 1.1 + h * 2.4 + sin(h * 5.1) * .7; let dir = vec2f(cos(an), sin(an)); let own = vnoise(vec3f(P.xz / (len * 2.6) + h * 7.3, h + tw * .12)); let st = (.017 + .003 * h) * gust * (.35 + 1.3 * vnoise(vec3f(P.zx / (len * 3.7) - h * 3.1, h * 2.7 + tw * .09))); let w = smoothstep(.5, .16, px1 / len); g += dir * cos(dot(dir, P.xz) * k + dot(dir, bend) * (.6 + h * .5) + own * (5. + h) - sqrt(9.81 * k) * tw * .8 + h * 1.9) * st * w; lost += st * st * .25 * (1. - w); }
    n = normalize(vec3f(-g.x, 1., -g.y)); rough = pow(.0000026 + 2. * (lost + .0006), .25); metal = 0.; damp = 1.; film = 0.; ao = 1.;
    let R = reflect(-V, n); let sg = 4. * (lost + .0006); let cnt = i32(textureDimensions(gl).x); for (var i = 0; i < cnt; i++) { let w = textureLoad(gl, vec2i(i, 0), 0); if (w.w <= 0.) { break; } let to = w.xyz - P; let t = dot(to, R); if (t <= 0.) { continue; } let o = R * t - to; let d2 = dot(to, to); let up = vec2f(.42, w.w * w.w * .08); let sp = up + sg * d2 * vec2f(1., R.y * R.y); let q = vec2f(o.y * o.y, max(dot(o, o) - o.y * o.y, 0.)) / sp; if (q.x + q.y < 18.) { shine += textureLoad(gl, vec2i(i, 1), 0).rgb * exp(-.5 * (q.x + q.y)) * sqrt(up.x * up.y / (sp.x * sp.y)); } }
    shine *= .02 + .98 * pow(1. - sat(dot(n, V)), 5.); }`;
/** Lit windows by open water: middle and width, in the second row their colour. They hang above the edge of the picture when one looks down on their mirror images, so the water reckons those itself. */
const gleamMap = new THREE.DataTexture(new Float32Array(48 * 8), 48, 2, THREE.RGBAFormat, THREE.FloatType), GLEAMS = T.texture(gleamMap); let gleamsOf: unknown = null;
const AMBER = [1.3, 0.728, 0.26]; /** col: colour and strength, linear; without it the amber of a window in Venice */
export function gleams(l: readonly { x: number; y: number; z: number; w: number; col?: readonly number[] }[] | null) { if (l === gleamsOf) return; gleamsOf = l; const d = gleamMap.image.data as Float32Array; d.fill(0); (l ?? []).filter((q) => q.w > 0).slice(0, 48).forEach((q, i) => { d.set([q.x, q.y, q.z, q.w], i * 4); d.set(q.col ?? AMBER, (48 + i) * 4); }); gleamMap.needsUpdate = true; }
/** Gratings to walk on: bars on edge, 30 mm deep, with thin rods across. The picture has them too, but its smaller sizes blur them away, so at a few metres a whole floor was gone; here they are reckoned. What looks slantwise at them meets the sides of the bars, so far away a grating closes, though never quite.
 * Numbers in the measure of the picture: spacing and thickness of the bars, of the rods, depth, and how much of itself it hides at most seen slantwise; the bars stand side by side along u. Canes lie side by side along v, with the grain, and are broad enough to show their wood: each its own tone, dark towards its round edges. */
const grate = (bars: [number, number], rods: [number, number], deep: number, most: number, cane = false) => T.wgslFn(solidSrc.replace(CUT, () => {
  const f = (x: number) => x.toFixed(6), soft = Math.min(0.22, (1 - bars[1] / bars[0]) * 0.4); // sharp only while a pixel is finer than a gap
  return /* wgsl */`  { let gn = normalize(Ng) * select(-1., 1., front > .5); let gv = normalize(fr(F, CAM).xyz - P) * frame(gn, P, uv); let q = uv${cane ? '.yx' : ''}; let go = -gv.${cane ? 'yx' : 'xy'} / max(gv.z, .05); let px = fwidth(q) / vec2f(${f(bars[0])}, ${f(rods[0])});
    let hb = ${f(bars[1] / bars[0] / 2)}; let hr = ${f(rods[1] / rods[0] / 2)}; let sb = min(abs(go.x) * ${f(deep / bars[0])}, max(${f(most)} - 2. * hb, 0.)); let sr = min(abs(go.y) * ${f(deep * 0.3 / rods[0])}, .06);
    let xb = fract(q.x / ${f(bars[0])}) - .5; let xr = fract(q.y / ${f(rods[0])}) - .5; let top = max(step(abs(xb), hb), step(abs(xr), hr)); let side = max(step(fract(-xb * sign(go.x) - hb), sb), step(fract(-xr * sign(go.y) - hr), sr));
    let all = 1. - (1. - 2. * hb - sb) * (1. - 2. * hr - sr); let away = smoothstep(${f(soft)}, ${f(soft * 2.5)}, px.x); let share = 1. - (1. - 2. * hb) * (1. - 2. * hr);
    let hid = vec2f(hb + sb * .5, hr + sr * .5); let w = max(px * .8, vec2f(1e-4)); let mid = q / vec2f(${f(bars[0])}, ${f(rods[0])}) - .5 + sign(go) * vec2f(sb, sr) * .5; let e0 = mid - w * .5; let e1 = mid + w * .5; let r0 = round(e0); let r1 = round(e1); let solid = ((r1 - r0) * 2. * hid + clamp(e1 - r1, -hid, hid) - clamp(e0 - r0, -hid, hid)) / w; /* how much of this pixel bars and rods cover, summed exactly */
    if (1. - (1. - solid.x) * (1. - solid.y) < .02 + .96 * ign(floor((cur.xy / cur.w * .5 + .5) * fr(F, SIZE).xy) + .5, fr(F, SIZE).w)) { discard; }
    let c0 = (floor(q.x / ${f(bars[0])}) + .5) * ${f(bars[0])}; let on = ${cane ? 'A.rgb * (.72 + .5 * fract(sin(c0 * 917.3) * 43.7)) * (1. - .55 * smoothstep(.55, 1., abs(xb) / hb) * (1. - away))' : 'textureSampleLevel(mA, s, vec2f(c0, uv.y), 1.).rgb'}; A = vec4f(mix(on, A.rgb, away) * mix(mix(.42, 1., top), mix(.42, 1., share / max(all, .01)), away), 1.); }\n`; }), [common, surface]);
const GRATES: Record<string, N> = { rig_grating: grate([1 / 30, 0.0052], [0.1, 0.0076], 0.03, 0.38), /* a blind of split cane, let down: see villa() in m8/build.ts */ cane_blind: grate([0.09, 0.076], [1000, 0], 0.014, 0.97, true) }; // grating_floor is coarse enough for its picture
/** Old snow and loose stones on a slope: they thin out pixel by pixel towards their edge. */
const firnFn = T.wgslFn(solidSrc.replace(CUT, () => FIRN_CUT).replace('/*drift*/', () => POWDER), [common, surface]), driftFn = T.wgslFn(solidSrc.replace(CUT, DRIFT).replace('/*drift*/', DRIFTED), [common, surface]), screeFn = T.wgslFn(solidSrc.replace(CUT, SCREE), [common, surface]), powderFn = T.wgslFn(solidSrc.replace(CUT, () => POWDER_CUT).replace('/*drift*/', () => POWDER), [common, surface]), rinkFn = T.wgslFn(solidSrc.replace(CUT, () => RINK_CUT).replace('/*drift*/', () => RINK), [common, surface]), ashlarFn = T.wgslFn(solidSrc.replace(CUT, '').replace('/*drift*/', () => ASHLAR), [common, surface]), cragFn = T.wgslFn(solidSrc.replace(CUT, '').replace('/*drift*/', () => CRAG), [common, surface]), waterFn = T.wgslFn(solidSrc.replace(CUT, '').replace('cloud: f32) ->', 'cloud: f32, gl: texture_2d<f32>) ->').replace('/*drift*/', () => 'var shine = vec3f(0.); ' + WATER).replace('  gL = vec4f(asPlayed(', () => '  gL = vec4f(gL.rgb + shine / max(alb, vec3f(.004)), gL.a);\n  gL = vec4f(asPlayed('), [common, surface]), cutFn = T.wgslFn(solidSrc, [common, surface]), solidFn = T.wgslFn(solidSrc.replace(CUT, ''), [common, surface]);

export type Ground = 'drift' | 'scree' | 'powder' | 'firn' | 'rink' | 'ashlar' | 'crag'; const GROUNDS: Record<Ground, typeof solidFn> = { drift: driftFn, scree: screeFn, powder: powderFn, firn: firnFn, rink: rinkFn, ashlar: ashlarFn, crag: cragFn };
const decalFn = T.wgslFn(/* wgsl */`fn stain(F: texture_2d<f32>, sl: f32, mA: texture_2d<f32>, mN: texture_2d<f32>, mO: texture_2d<f32>, s: sampler, uv: vec2f, P: vec3f, Ng: vec3f, front: f32, col: vec4f, a: vec4f, b: vec4f, c: vec4f, pool: f32) -> vec4f {
  let dx = dpdx(uv); let dy = dpdy(uv); let p = fineOf(F, sl); let A = finer(mA, s, uv, dx, dy, p); let n0 = normalize(Ng) * select(-1., 1., front > .5); let fm = frame(n0, P, uv); let q = finer(mN, s, uv, dx, dy, p); let o = finer(mO, s, uv, dx, dy, p).rgb; let k = min(A.a * col.a, 1.); if (k < .004) { discard; }
  // standing water: the ground shows through it, darker and damp a little beyond its edge, and the water itself is a mirror with the rain's rings in it
  if (pool > .5) { let w = smoothstep(.4, .75, k); let far = length(dpdx(P)) + length(dpdy(P)); let r = rings(P.xz, fr(F, CAM).w) * .085 * smoothstep(.03, .008, far) * fr(F, WET).x; let g = normalize(n0 + vec3f(r.x, 0., r.y)); gN = vec4f(g, w); gM = vec4f(.05, 0., 0., w); gL = vec4f(0.); gV = vec4f(0.); return vec4f(sqrt(A.rgb * gammaIn(col.rgb)), smoothstep(0., .55, k) * .45); }
  // a hole or a fall of plaster has a shape of its own and hides the wall's; a stain lets it through
  var n = n0; var over = .35; var shade = 1.; if (b.z > 1.5) { let m = bumps(q, b.z); n = normalize(fm * vec3f(m.xy * c.w, max(m.z, .1))); over = 1.; } var rough = a.x; if (b.w > .5) { rough = o.g; if (b.z > 1.5) { shade = o.r; } }
  gN = vec4f(n, k * over); gM = vec4f(rough, 0., c.x / 8., k); gL = vec4f(0.); gV = vec4f(0.); return vec4f(sqrt(A.rgb * gammaIn(col.rgb) * shade), k);
}`, [common, surface]);

/** the colour a thing's own glass carries in its `tint`, see glassOf() in props.ts; w 0: none */
const glassPaint = T.wgslFn('fn glassPaint(x: f32) -> vec4f { if (x > -.5) { return vec4f(1., 1., 1., 0.); } let k = floor(-x - .5); return vec4f(vec3f(floor(k / 1024.), floor(k / 32.) % 32., k % 32.) / 31., 1.); }');
/** Glass, smoke, sparks: lit where they are, laid over the finished picture. Second output marks pixels whose history cannot be trusted. */
const clearFn = T.wgslFn(/* wgsl */`fn seeThrough(F: texture_2d<f32>, sl: f32, mA: texture_2d<f32>, s: sampler, C: texture_2d<f32>, D: texture_2d<f32>, Ls: sampler, shS: texture_depth_2d_array, shD: texture_depth_2d_array, shT: texture_depth_2d_array, E: texture_2d_array<f32>, dep: texture_depth_2d, px: vec2f, uv: vec2f, P: vec3f, Ng: vec3f, tint: f32, own: vec4f, front: f32, col: vec4f, a: vec4f, b: vec4f, c: vec4f, mode: f32) -> vec4f {
  let A = finer(mA, s, uv, dpdx(uv), dpdy(uv), fineOf(F, sl)); var al = A.a * col.a; let cam = fr(F, CAM).xyz; let V = normalize(cam - P); var n = normalize(Ng) * select(-1., 1., front > .5); let base = A.rgb * gammaIn(col.rgb) * pow(max(tint, .02), 2.2); let noise = ign(px, fr(F, SIZE).w);
  let fog = fr(F, FOG); let dist = length(cam - P); let q = sat((dist - fog.x) / (fog.y - fog.x)); let clear = 1. - q * (2. - q) * fog.z;
  if (mode > 1.5) { gM = vec4f(min(al * lum(base) * 4., .9)); let dim = select(1., pow(b.x, 1.5), b.x > 0. && b.x < .98); return vec4f(base * al * b.y * dim * clear, 1.); }          // adds light; a faint glow is given as the classic picture adds it, on top of its gamma
  if (mode > .5) {                                                                                              // smoke, dust, steam: soft where it meets things
    let zw = worldAt(F, px / fr(F, SIZE).xy, textureLoad(dep, vec2i(px), 0)); al *= sat((length(cam - zw) - dist) * 5.) * sat((dist - .15) * 3.);
    let v = volume(F, C, D, Ls, P); var e = v.e * 1.5; let cnt = i32(fr(F, COUNTS).x);
    for (var i = 0; i < cnt; i++) { var l = lampOf(F, i); let bm = beam(&l, P); if (lum(bm.e) < .004) { continue; } if (lampBlock(&l, shS, shD, P) <= 0.) { e += bm.e * .5; } }
    for (var i = 0; i < 4; i++) { let t = torch(F, shT, i, P, vec3f(0.), noise, 1); e += fr(F, SPOTS + i * SPOT_STRIDE + 1).rgb * t.w * .6; } let pc = fr(F, PT_COL); let pd = length(fr(F, PT_POS).xyz - P); e += pc.rgb * sq(sat(1. - pd / pc.w)) * .7;
    gM = vec4f(sat(al * 1.5)); return vec4f(mix(e * base, base * b.y, b.x) * clear * al, 1. - al);
  }
  if (mode < -.5) {                                                                                             // net curtains: thin cloth, lit from the front and shone through from behind
    let v = volume(F, C, D, Ls, P); var e = volIrr(v, n) * .6 + volIrr(v, -n) * .4; let cnt = i32(fr(F, COUNTS).x);
    for (var i = 0; i < cnt; i++) { var l = lampOf(F, i); let bm = beam(&l, P); if (lum(bm.e) < .004) { continue; } let nl = dot(n, bm.l); e += bm.e * (max(nl, 0.) * .6 + max(-nl, 0.) * .4) * lampSoft(&l, shS, shD, P + n * sign(nl) * .03, noise); }
    for (var i = 0; i < 4; i++) { let t = torch(F, shT, i, P, vec3f(0.), noise, 1); let nl = dot(n, t.xyz); e += fr(F, SPOTS + i * SPOT_STRIDE + 1).rgb * t.w * (max(nl, 0.) * .6 + max(-nl, 0.) * .4); } let edge = sat(al / max(sqrt(sat(abs(dot(n, V)))), .35)); // seen at a slant the threads close up
    gM = vec4f(edge); return vec4f(mix(e, vec3f(b.y), b.x) * base * edge * clear, 1. - edge);
  }
  // glass: mostly what it mirrors, plus the dirt on it
  let nv = sat(dot(n, V)); if (nv < .001) { n = V; } let R = reflect(-V, n); let f = .04 + .96 * pow(1. - nv, 5.); let v = volume(F, C, D, Ls, P + n * .1); let irr = volIrr(v, n); let env = roomEnv(F, E, Ls, P, R, .08); var sp = mix(irr * .6, env.rgb, sat(env.w)) * f; var df = irr;
  var S: Surf; S.alb = base; S.n = n; S.v = V; S.f0 = vec3f(.04); S.rough = .09; S.nv = max(nv, .02); let cnt = i32(fr(F, COUNTS).x);
  for (var i = 0; i < cnt; i++) { var l = lampOf(F, i); let bm = beam(&l, P); if (lum(bm.e) < .004) { continue; } let sh = lampSoft(&l, shS, shD, P + n * .03, noise); if (sh <= 0.) { continue; } let d = base * bm.e * max(dot(n, bm.l), 0.); if (l.kind < .5 && (l.fire < .1 || (l.fire > .3 && l.fire < .5))) { sp += inPane(&l, P, V, n) * f * sh; } else { sp += max(lampLit(&l, P, S, bm) - d, vec3f(0.)) * sh; } df += bm.e * abs(dot(n, bm.l)) * sh; }
  for (var i = 0; i < 4; i++) { let t = torch(F, shT, i, P, n * .5, noise, 1); if (t.w > 0.) { let e = fr(F, SPOTS + i * SPOT_STRIDE + 1).rgb * t.w; df += e; sp += spec(S, t.xyz, e, .0005) * max(dot(n, t.xyz), 0.); } }
  if (own.w > .5) {                                                                                             // a bottle, a tumbler, the red cap of a lamp: glass with a colour of its own and hardly any dirt. What it swallows it shows in its colour; the longer the way through it, the more
    let g = pow(own.rgb, vec3f(2.2)); let k = (1. - pow(clamp(lum(g), .02, 1.), .9 / max(nv, .5))) * select(1., .2, front > .5); /* the far wall shows the colour: the near one lies over the label too, and what is inside has its colour of its own */ gM = vec4f(sat(k * .4 + lum(sp)));
    return vec4f((sp + df * (g * k * .28 + base * al * .07)) * clear, 1. - sat(k + al * .15 + f));
  }
  gM = vec4f(sat(al * .4 + lum(sp))); let cover = sat(al + f); return vec4f((sp + df * base * al * .3) * clear, 1. - cover); // a thin film of dirt catches far less light than a painted wall
}`, [common, surface, surfaceLib]);

/** Walls and ceilings whose sets shine more than paper and whitewash do, and how far they are taken back; the names also serve things of plastic, so only what is built into the level. */
/** Classic pictures without a finer twin that are too bright in true light: the crowd in the stalls has skin of one flat tone. */
const DIM: Record<string, number> = { opera_people: 0.5 };
/** Sprayed, enamelled or printed in a works: as even as a car door. Dirt and handling are in their pictures; clouds two metres wide, as whitewash and concrete have them, look like a bad job. */
const EVEN = /^(painted_|enamel_|car_paint|tin_painted|plastic_|file_cabinet|desk_metal|(server|computer)_front|(control|electrical|machinery)_panel|breaker_box|light_switch|door_|box_door|office_panel|wall_partition|whiteboard|elevator_door|vent_metal|blinds|sign_|poster_|map_wall|cork_board|armor_steel|m7_(alu|bay|door|enamel|hammer|laminate|label|louvre|poster|rota|signs|vtr|veneer|emblem|acoustic)|m8_(board|gauge|label|plate)|m9_(board|signs)|rig_(blue|cabinet|cladding|door|duct|foil|green|grey|inner|inox|module|orange|panel_quarter|red|wall|yellow)|coach_(door|laminate|mahogany|maple|notices|painted|plates|roof|skin|walnut)|m11_(skin|rib|stringer|pallet|cradle|panel|wrinkle|rubber|deckplate))/;
const MATT: [RegExp, number][] = [[/^stage_black$/, 0.85], [/^wallpaper/, 0.6], [/^(plastic_white|plaster|ceiling)/, 0.01]];
/** water that lies open */ const WAVES = /^(canal|m8)_water$/;
const GLASS = /glass|water|ice_clear|window/, VEIL = /curtain_net/, AIR = /smoke|puff|steam|fog|dust|breath|spark|flame|fire|beam|halo|glow|cone|mist|spray|flash/;
let frameNo = 0; export const nextFrame = () => { frameNo++; }; export const pass = { gun: 0 };
const prev = new WeakMap<THREE.Object3D, { f: number; now: THREE.Matrix4; old: THREE.Matrix4 }>();
/** What the game reckons this person is lit by: uAmb, uKeyCol or uKeyDir of the classic material left in `userData.hdPs`; the fourth number says how strongly asWorn takes it (`userData.lift`, power.ts KNOWN_BY), with uKeyCol how much of his colour he keeps under stage light (`userData.glare`, GLARE). */
export const gameLight = (k: string): N => T.uniform(new THREE.Vector4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { const q = psOf(object)?.uniforms[k]?.value as { r?: number; g?: number; b?: number; x?: number; y?: number; z?: number } | undefined; if (q) self.value.set(q.r ?? q.x, q.g ?? q.y, q.b ?? q.z, object.userData.lift ?? 1); if (k === 'uKeyCol') self.value.w = object.userData.glare ?? 1; });
/** Where the object being drawn stood in the last frame. */
export const lastPlace = (): N => T.uniform(new THREE.Matrix4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { let q = prev.get(object); if (!q) prev.set(object, (q = { f: frameNo, now: object.matrixWorld.clone(), old: object.matrixWorld.clone() })); if (q.f !== frameNo) { if (frameNo - q.f > 1) q.old.copy(object.matrixWorld); else q.old.copy(q.now); q.now.copy(object.matrixWorld); q.f = frameNo; } self.value.copy(q.old); if (object.userData.rail) self.value.elements[12] -= rolled.x; });
const psOf = (o: THREE.Object3D) => (o as { userData: { hdPs?: PsMaterial } }).userData.hdPs;

/** One shader per distinct surface; colour, glow, opacity and the like are read from the object being drawn, so spawning a new one costs nothing. */
const THIN = 0.3;
/** Takes out of `all` what was last asked for before `turn` and not drawn either; what stays. */
export function left(all: Map<string, Twin>, turn: number, drawn: Set<THREE.Material>) { for (const [k, t] of all) if (t.used < turn && !drawn.has(t.mat)) { all.delete(k); t.mat.dispose(); } return all.values(); }
export class Twins {
  private all = new Map<string, Twin>(); private samplers: N;
  constructor(private lib: TextureLibrary, private sh: Shared) { this.samplers = null; void this.samplers; }
  wayOf(p: PsInfo, polyOffset: boolean): Way { if (p.add) return 'air'; if (!p.blend) return 'solid'; const n = typeof p.tex === 'string' ? p.tex : p.tex.name; if (AIR.test(n) && !/burn|soot/.test(n)) return 'air'; return !polyOffset && (GLASS.test(n) || VEIL.test(n)) ? 'glass' : 'decal'; }
  /** `lit` = baked level geometry with its own `lit` attribute; otherwise a movable thing read from the light grid. */
  get(p: PsInfo & { drift?: Ground }, lit: boolean, polyOffset = false, skinned = false): Twin {
    if (typeof p.tex === 'string' && GRATES[p.tex] && !p.cut) p = { ...p, cut: true };
    const own = typeof p.tex !== 'string', name = own ? 'canvas' + (p.tex as THREE.Texture).id : p.tex as string, way = this.wayOf(p, polyOffset), tone = own ? undefined : reflectOf(this.lib.table, name, this.lib.mission), glow = (p.glow ?? 0) > 0.98, id = [name, way, p.cut ? 'c' : '', p.add ? '+' : '', p.double ? '2' : '', p.drift ?? '', lit ? 'L' : 'D', skinned ? 's' : '', way === 'solid' && lit ? `${p.glow ?? 0}|${p.spec ?? 0}` : lit && (p.opacity ?? 0) > 1 ? 'o' + p.opacity : '', own || this.lib.real(name) === name ? '' : this.lib.real(name), tone ?? ''].join('|') + (curve.on ? '|bent' : '');
    let t = this.all.get(id); if (t) { if (t.used < this.lib.stream.turn) t.used = this.lib.stream.turn; for (const q of t.sets) this.lib.again(q); return t; } const set = own ? null : this.lib.get(name, way !== 'air' && !p.cut), look = own ? { rough: 0.85, metal: 0, coat: 0, sheen: 0, kind: 0, bump: 0, fixed: false } : guessLook(name), e = set?.entry, /** the entry whose pictures it wears in this mission */ worn = own ? null : this.lib.entry(this.lib.real(name)) ?? e, m = recordable(new THREE.NodeMaterial()); m.name = id; m.lights = false; m.fog = false; m.toneMapped = false; m.side = p.double || way === 'glass' ? THREE.DoubleSide : THREE.FrontSide;
    const F = tex(this.sh.F), mA = tex(own ? this.fix(p.tex as THREE.Texture) : FLAT.map), mN = tex(FLAT.normal), mO = tex(FLAT.orm), mD = tex(FLAT.normal), u = (x: number[]) => T.uniform(new THREE.Vector4(...x)), s = smp(mA), Ls = smp(this.sh.lit);
    const shine = !set?.hd && (p.spec ?? 0) > 0 && !look.metal && !look.fixed ? Math.min(look.rough, 0.62 - Math.min(0.45, p.spec! * 0.5)) : look.rough;
    const A = u([shine, look.metal, (e?.coat as number) ?? look.coat, (worn?.sheen as number) ?? look.sheen]), B = u([0, 1, 0, 0]), C = u([name.startsWith('snow') ? KIND.snow : look.kind, Array.isArray(e?.stochastic) ? 2 + e.stochastic[0] + 256 * e.stochastic[1] : e?.stochastic ? 1 : 0, 0, set?.hd ? bumpOf(set) : look.bump]);
    const mean = (means as Record<string, number[]>)[name], want = T.uniform(0); // overall tone: what such a surface really throws back (reflect.ts), otherwise that of the classic picture
    let fine: Promise<void> | undefined; const sets = set ? [set] : []; if (set) { const put = () => { mA.value = set.map; want.value = !set.hd || p.cut ? 0 : tone ?? (mean ? mean[0] * 0.2126 + mean[1] * 0.7152 + mean[2] * 0.0722 : 0); if (set.normal) { mN.value = set.normal; B.value.z = set.normalXY ? 2 : 1; } if (set.orm) { mO.value = set.orm; B.value.w = 1; } }; put(); void set.ready.then(put); if (e?.detail) { fine = this.lib.detail(e.detail as string).then((d) => { if (d) { mD.value = d; C.value.z = set.size / ((e.detailSize as number) ?? 0.1); } }); } }
    const thin = own && (p.tex as THREE.Texture).name === 'smoke_dot' ? THIN : 1; // gun smoke is laid over the picture in linear light here, where the same share of white hides far more than in the classic picture
    // per object: colour with opacity (negative = cut out), glow and its strength, scrolling, last frame's place
    const hue = (e?.hue as number[] | undefined) ?? [1, 1, 1]; // the same pictures in another paint: `hue` of an entry, as one sees it (sRGB)
    const colr = T.uniform(new THREE.Vector4(1, 1, 1, 1)).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { const q = psOf(object); if (q) { const c = q.uniforms.uColor.value as THREE.Color; self.value.set(c.r * hue[0], c.g * hue[1], c.b * hue[2], way === 'solid' ? (p.cut ? -1 : 1) : q.uniforms.uOpacity.value * thin * ((object.userData.thick as number | undefined) ?? 1)); } else self.value.set(hue[0], hue[1], hue[2], way === 'solid' ? (p.cut ? -1 : 1) : p.opacity ?? 1); });
    const gl = T.uniform(new THREE.Vector4(p.glow ?? 0, 1, 0, 0)).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { const q = psOf(object); self.value.x = q ? q.uniforms.uGlow.value : p.glow ?? 0; self.value.y = (object.userData.hdGlow as number) ?? (glow ? 1.6 : 1); });
    const old = lastPlace(), side = sided(T.attribute('tint', 'float')), still = lit ? side.goes : undefined; bent(m, F, undefined, still);
    const gun = T.uniform(0).onObjectUpdate((_: unknown, self: N) => { self.value = pass.gun; }), scroll = G.uTime, sc = p.scroll ?? [0, 0]; const time = T.uniform(0).onObjectUpdate((_: unknown, self: N) => { self.value = scroll.value; });
    const game = (k: string) => skinned ? gameLight(k) : T.vec4(0);
    const q4 = e?.part, uv = (q4 && !own ? T.uv().mul(T.vec2(q4[0], q4[1])).add(T.vec2(q4[2], q4[3])) : T.uv()).add(T.vec2(sc[0], sc[1]).mul(time)), W = straight(F, T.positionWorld, still?.toVarying()), Ng = T.normalWorldGeometry ?? T.normalWorld, tint0 = side.tint, tint = T.select(tint0.lessThanEqual(0), T.float(1), tint0).toVarying(), front = T.select(T.frontFacing, T.float(1), T.float(0));
    if (way === 'solid') {
      const litN = lit ? T.attribute('lit', 'vec4').toVarying() : T.vec4(W.add(Ng.mul(0.12)), 2);
      const mats = T.wgslFn('fn clipOf(F: texture_2d<f32>, p: vec3f, i: i32, j: i32, gun: f32) -> vec4f { return frm(F, select(i, j, gun > .5)) * vec4f(p, 1.); }', [common]);
      const gain = set?.hd !== undefined ? T.wgslFn('fn toneOf(m: texture_2d<f32>, s: sampler, want: f32) -> f32 { if (want <= 0.) { return 1.; } let c = textureSampleLevel(m, s, vec2f(.5), 20.); return clamp(want / max(lum(c.rgb), .003), .55, 4.); }', [common])({ m: mA, s, want }).toVarying() : T.float(DIM[name] ?? 1);
      const cur = mats({ F, p: T.modelWorldMatrix.mul(T.vec4(T.positionLocal, 1)).xyz, i: T.int(0), j: T.int(16), gun }).toVarying(), prv = mats({ F, p: lastBend(F, old.mul(T.vec4(T.positionPrevious, 1)).xyz, false, still), i: T.int(4), j: T.int(20), gun }).toVarying();
      m.fragmentNode = T.outputStruct((p.drift ? GROUNDS[p.drift] : p.cut ? GRATES[name] ?? cutFn : WAVES.test(name) ? waterFn : solidFn)({ F, mA, mN, mO, mD, s, C: this.sh.lit, D: this.sh.dir, Ls, R: this.sh.roof, uv, P: W, Ng, lit: litN, tint, front, col: colr, a: A, b: T.vec4(gl.x, gl.y, B.z, B.w), c: C, cur, prv, gun, gain, fine: (m.userData.look = C, m.userData.fine = T.uniform((e?.detailStrength as number) ?? 0.6)), pa: game('uAmb'), pk: game('uKeyCol'), pd: game('uKeyDir'), ...(WAVES.test(name) && !p.drift && !p.cut ? { gl: GLEAMS } : {}), hang: T.float((worn?.folds as number) ?? 0), sl: T.uniform(set?.unit?.slot ?? 0), sd: T.uniform(e?.detail ? this.lib.detailUnit(e.detail as string)?.slot ?? 0 : 0), matt: T.float(lit ? MATT.find(([q]) => q.test(name))?.[1] ?? (/^(grass|dirt|gravel)$/.test(String(worn?.surface)) ? -1 : 0) : 0), cloud: (m.userData.cloud = T.uniform(EVEN.test(name) ? 0.3 : 1)), Pl: T.positionLocal.toVarying(), hot: T.uniform(new THREE.Vector4()).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: N) => { const l = object.userData.hdHot as THREE.Sphere | undefined; if (l) self.value.set(l.center.x, l.center.y, l.center.z, l.radius); else self.value.w = 0; }) }), T.expression('gN', 'vec4'), T.expression('gM', 'vec4'), T.expression('gL', 'vec4'), T.expression('gV', 'vec4')); m.blending = THREE.NoBlending;
    } else if (way === 'decal') {
      m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
      m.fragmentNode = T.outputStruct(decalFn({ F, sl: T.uniform(set?.unit?.slot ?? 0), mA, mN, mO, s, uv, P: W, Ng, front, col: colr, a: A, b: B, c: C, pool: T.uniform(e?.surface === 'water' ? 1 : 0) }), T.expression('gN', 'vec4'), T.expression('gM', 'vec4'), T.expression('gL', 'vec4'), T.expression('gV', 'vec4'));
    } else {
      m.transparent = true; m.depthWrite = false; const mode = p.add ? 2 : way === 'air' ? 1 : VEIL.test(name) ? -1 : 0;
      m.fragmentNode = T.outputStruct(clearFn({ F, sl: T.uniform(set?.unit?.slot ?? 0), mA, s, C: this.sh.lit, D: this.sh.dir, Ls, shS: this.sh.shS, shD: this.sh.shD, shT: this.sh.torch, E: this.sh.env, dep: this.sh.depthCopy, px: T.screenCoordinate.xy, uv, P: W, Ng, tint, own: glassPaint({ x: tint0 }).toVarying(), front, col: colr, a: A, b: T.vec4(gl.x, gl.y, B.z, B.w), c: C, mode: T.float(mode) }), T.expression('gM', 'vec4'));
    }
    m.userData.unit = set?.unit; m.userData.unit2 = e?.detail ? this.lib.detailUnit(e.detail as string) : undefined; t = { mat: m, way, name, sets, fine, used: own ? Infinity : this.lib.stream.turn, files: e?.detail ? this.lib.detailFiles(e.detail as string) : [] }; this.all.set(id, t); if (own) { /* a picture drawn by the game, not fetched: its copy here and what is painted with it go when it goes */ const from = p.tex as THREE.Texture, gone = () => { from.removeEventListener('dispose', gone); this.all.delete(id); m.dispose(); this.copies = this.copies.filter((c) => c.to !== mA.value || (c.to.dispose(), false)); }; from.addEventListener('dispose', gone); } return t;
  }
  private fix(t: THREE.Texture) { const c = t as THREE.CanvasTexture; const raw = (t as THREE.DataTexture).isDataTexture, q: THREE.Texture = raw ? new THREE.DataTexture((t as THREE.DataTexture).image.data, (t as THREE.DataTexture).image.width, (t as THREE.DataTexture).image.height) : new THREE.CanvasTexture(c.image as HTMLCanvasElement); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; q.wrapS = t.wrapS; q.wrapT = t.wrapT; q.repeat.copy(t.repeat); q.flipY = t.flipY; q.generateMipmaps = true; q.minFilter = THREE.LinearMipmapLinearFilter; q.needsUpdate = true; this.copies.push({ from: c, to: q, v: c.version }); return q; }
  private copies: { from: THREE.Texture; to: THREE.Texture; v: number }[] = [];
  /** Drawn pictures (notebook, screens) that changed since last frame. */
  sync() { for (const c of this.copies) if (c.v !== c.from.version) { c.v = c.from.version; c.to.needsUpdate = true; } }
  async settle(progress: (f: number) => void) { const s = [...new Set([...this.all.values()].flatMap((t) => t.sets))]; let n = 0; await Promise.all(s.map((q) => q.ready.then(() => progress(++n / s.length)))); await Promise.all([...this.all.values()].map((t) => t.fine)); }
  /** Another mission is ready: what it did not ask for goes, unless it was drawn all the same. Its pictures: TextureLibrary.sweep. */
  sweep(drawn: Set<THREE.Material>) { return left(this.all, this.lib.stream.turn, drawn); }
  get count() { return this.all.size; }
}
export { matInfo };
