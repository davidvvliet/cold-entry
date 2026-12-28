/** WGSL shared by every pass of the realistic view. Frame data lives in one small float texture `F`, one vec4 per texel. */
import * as THREE from 'three/webgpu'; import { code, buffer } from 'three/tsl';

/** Where things sit in the frame texture. */
export const FR = {
  VP: 0, PREV_VP: 4, VP_J: 8, INV_VP: 12, GVP: 16, GPREV_VP: 20, GVP_J: 24, GINV_VP: 28,
  CAM: 32, SIZE: 33, JITTER: 34, RIGHT: 35, UP: 36, FWD: 37, NEARFAR: 38, FOG_COL: 39, FOG: 40, FLASH: 41, ATLAS: 42,
  GRID0: 43, GRID1: 44, GRID2: 45, PT_POS: 46, PT_COL: 47, COUNTS: 48, SUN_DIR: 49, SUN_COL: 50, SUN_SPLIT: 51, SUN_M0: 52, SUN_M1: 56, MISC: 60, AMB: 61, ROOF: 62, WET: 63,
  LAMPS: 64, LAMP_STRIDE: 8, SPOTS: 160, SPOT_STRIDE: 8, PROBES: 192, PROBE_STRIDE: 4, SKY: 224, VIEW: 230, FEET: 232, FEET_MAX: 40, SLATS: 272, SLAT_STRIDE: 6, SLATS_MAX: 4, HAZE: 296, /** the drawn curve (bend.ts), now and in the last frame */ BEND: 297, /** how much of the flash light is left far beside the light grid */ AFAR: 299, /** where a train has come apart (bend.ts): x, metres gone now and in the last frame */ PART: 300, /** finest size of each surface that may be read by now, in pixels, four to a texel; 0: all of it (stream.ts) */ FINE: 301, FINE_N: 256, /** small hollows in the box of the outdoors: least corner and 1, greatest corner and which of its sides open on the outdoors (probes.ts) */ HOLLOWS: 557, HOLLOW_MAX: 16, /** the two looking-glasses that show the room (glass.ts), five for each: its corner and how much it shows, its two sides and their lengths, which way it faces, how much of the picture is in use and half a dot of it */ MIRROR: 589, /** where the eye was when each of the two was drawn, and in the last frame */ MIRROR_EYE: 599, /** the grid of rooms (reach.ts): its corner and step, how many slices along x and z and how wide its picture is, then for every room which lamps reach it, a bit each, four rooms to a texel */ ROOMS: 602, ROOM_MAX: 255, /** its blocks: how many along x and z and how long, then the same bits for every zone */ ZONE_BOX: 668, ZONES: 669, ZONE_MAX: 4096, WIDTH: 1693,
} as const;
export const MAX_LAMPS = 12, MAX_HD_SPOTS = 4, MAX_PROBES = 8;

const c = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => `const ${k}: i32 = ${v};`).join('\n');

/** The same numbers as in F, in a buffer the chip keeps at hand, for the passes over the whole screen. A look into a texture of whole floats is one of the dearest there is, and a pixel under ten lamps takes sixty of them. The buffer is written together with F and from the same numbers (`frameToo`, gpu.ts).
 * The shader compiler rounds a sum differently once it knows a number to be the same for the whole picture, so a look into a shadow that hit by a hair's breadth may miss: no worse, and less than another grain of the film changes. What is drawn as triangles still reads F: there it gained nothing.
 * `on`: false where a chip or browser cannot have the buffer, or with `?frame=texture` in the address; set before the first shader is built */
export const FRAME = 'FRAME', framed = { on: typeof location === 'undefined' || new URLSearchParams(location.search).get('frame') !== 'texture' };
class Fr extends THREE.CodeNode {
  private at = (buffer(new Float32Array(FR.WIDTH * 4), 'vec4', FR.WIDTH) as unknown as { setName(n: string): THREE.Node & { generate(b: THREE.NodeBuilder): string } }).setName(FRAME);
  generate(b: THREE.NodeBuilder, out?: string) {
    const near = framed.on && !!(b as unknown as { object: { isQuadMesh?: boolean } | null }).object?.isQuadMesh;
    (this as unknown as { code: string }).code = `fn fr(F: texture_2d<f32>, i: i32) -> vec4f { return ${near ? `${this.at.generate(b)}[i]` : 'textureLoad(F, vec2i(i, 0), 0)'}; }`; return (super.generate as (b: THREE.NodeBuilder, o?: string) => string).call(this, b, out);
  }
}
const fr = new Fr('', [], 'wgsl') as unknown as ReturnType<typeof code>;
export const common = code(/* wgsl */`
${c(FR)}
const PI: f32 = 3.14159265;
fn frm(F: texture_2d<f32>, i: i32) -> mat4x4f { return mat4x4f(fr(F, i), fr(F, i + 1), fr(F, i + 2), fr(F, i + 3)); }
fn fineOf(F: texture_2d<f32>, slot: f32) -> f32 { if (slot < .5) { return 0.; } let i = i32(slot); return fr(F, FINE + i / 4)[i % 4]; }
// A picture whose finest sizes have not come yet: never reads a size of more than p pixels. What needs no such size is read as ever; for the rest the samples along the slant are taken one by one, each from a size that is there.
fn finer(m: texture_2d<f32>, s: sampler, uv: vec2f, dx: vec2f, dy: vec2f, p: f32) -> vec4f {
  if (p < .5) { return textureSampleGrad(m, s, uv, dx, dy); } let a = dot(dx, dx); let b = dot(dx, dy); let c = dot(dy, dy); let h = (a + c) * .5; let d = sqrt(max(h * h - (a * c - b * b), 0.)); let least = sqrt(max(h - d, 0.));
  if (least * p > 2.) { return textureSampleGrad(m, s, uv, dx, dy); }
  let l = h + d; let w = select(vec2f(l - c, b), vec2f(b, l - a), a < c); let k = length(w); var ax = dx; if (k > 1e-20) { ax = (dx * w.x + dy * w.y) / k; } let z = textureDimensions(m); let one = max(least, 1. / p); let long = sqrt(l); let n = clamp(i32(ceil(long / one - .01)), 1, 8); let lod = log2(max(one, long / f32(n)) * f32(max(z.x, z.y)));
  var o = vec4f(0.); for (var i = 0; i < n; i++) { o += textureSampleLevel(m, s, uv + ax * ((f32(i) + .5) / f32(n) - .5), lod); } return o / f32(n);
}
fn lum(c: vec3f) -> f32 { return dot(c, vec3f(.2126, .7152, .0722)); }
fn sat(x: f32) -> f32 { return clamp(x, 0., 1.); }
fn sq(x: f32) -> f32 { return x * x; }
// interleaved gradient noise: neighbours differ as much as they can, which the temporal filter likes
fn ign(p: vec2f, frame: f32) -> f32 { let q = p + 5.588238 * (frame % 64.); return fract(52.9829189 * fract(dot(q, vec2f(.06711056, .00583715)))); }
fn hash13(p: vec3f) -> f32 { var q = fract(p * .1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }
fn hash12(p: vec2f) -> f32 { var q = fract(vec3f(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
fn hash22(p: vec2f) -> vec2f { var q = fract(vec3f(p.xyx) * vec3f(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
fn vnoise(p: vec3f) -> f32 {
  let i = floor(p); var f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3f(1., 0., 0.)), f.x), mix(hash13(i + vec3f(0., 1., 0.)), hash13(i + vec3f(1., 1., 0.)), f.x), f.y),
    mix(mix(hash13(i + vec3f(0., 0., 1.)), hash13(i + vec3f(1., 0., 1.)), f.x), mix(hash13(i + vec3f(0., 1., 1.)), hash13(i + vec3f(1., 1., 1.)), f.x), f.y), f.z);
}
fn fbm3(p: vec3f) -> f32 { return vnoise(p) * .55 + vnoise(p * 2.13 + 7.1) * .29 + vnoise(p * 4.37 + 3.7) * .16; }
// the same field cut at a whole height k: half the work, and the very same values as vnoise(vec3f(x, k, z)); flat3 is its fbm3, near enough
fn flat2(x: f32, k: f32, z: f32) -> f32 { let p = vec2f(x, z); let i = floor(p); var f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash13(vec3f(i.x, k, i.y)), hash13(vec3f(i.x + 1., k, i.y)), f.x), mix(hash13(vec3f(i.x, k, i.y + 1.)), hash13(vec3f(i.x + 1., k, i.y + 1.)), f.x), f.y); }
fn flat3(x: f32, k: f32, z: f32) -> f32 { return flat2(x, k, z) * .55 + (flat2(x * 2.13 + 7.1, k + 20., z * 2.13 + 7.1) - .5) * .25 + (flat2(x * 4.37 + 3.7, k + 40., z * 4.37 + 3.7) - .5) * .14 + .225; }
fn basis(n: vec3f) -> mat3x3f { let s = select(-1., 1., n.z >= 0.); let a = -1. / (s + n.z); let b = n.x * n.y * a; return mat3x3f(vec3f(1. + s * n.x * n.x * a, s * b, -s * n.x), vec3f(b, s + n.y * n.y * a, -n.y), n); }
/** Which way the hair lies on the head, from root to tip, as one number: the angle in the surface. Kept where other stuffs keep their sheen */
fn strandCode(n: vec3f, t: vec3f) -> f32 { let b = basis(n); return atan2(dot(t, b[1]), dot(t, b[0]) + 1e-9) / 6.2831853 + .5; }
fn strandOf(n: vec3f, c: f32) -> vec3f { let a = (c - .5) * 6.2831853; let b = basis(n); return b[0] * cos(a) + b[1] * sin(a); }
fn disk(u: vec2f) -> vec2f { let r = sqrt(u.x); let a = u.y * 6.2831853; return vec2f(cos(a), sin(a)) * r; }

// ---- where a pixel is. The gun is drawn with its own lens into the first hundredth of the depth range.
fn isGun(d: f32) -> bool { return d < .01; }
fn worldAt(F: texture_2d<f32>, uv: vec2f, d: f32) -> vec3f {
  let ndc = vec2f(uv.x * 2. - 1., 1. - uv.y * 2.);
  var h: vec4f; if (d < .01) { h = frm(F, GINV_VP) * vec4f(ndc, d * 100., 1.); } else { h = frm(F, INV_VP) * vec4f(ndc, d, 1.); }
  return h.xyz / h.w;
}
fn viewRay(F: texture_2d<f32>, uv: vec2f) -> vec3f { return fr(F, FWD).xyz + fr(F, RIGHT).xyz * (uv.x * 2. - 1.) + fr(F, UP).xyz * (1. - uv.y * 2.); }

// ---- surface reflection
fn dggx(nh: f32, a: f32) -> f32 { let a2 = a * a; let d = (nh * a2 - nh) * nh + 1.; return a2 / (PI * d * d + 1e-7); }
fn vsmith(nv: f32, nl: f32, a: f32) -> f32 { let a2 = a * a; return .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2) + 1e-5); }
fn fres(f0: vec3f, vh: f32) -> vec3f { let k = pow(1. - vh, 5.); return f0 + (max(vec3f(1.), f0 * 0. + 1.) - f0) * k * sat(50. * f0.g); }
/** scale and bias of F0 for light from all round (Karis' fit) */
fn envBrdf(rough: f32, nv: f32) -> vec2f { let c0 = vec4f(-1., -.0275, -.572, .022); let c1 = vec4f(1., .0425, 1.04, -.04); let r = rough * c0 + c1; let a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return vec2f(-1.04, 1.04) * a + r.zw; }

// ---- baked light: one atlas holds the wall lightmaps and the slices of the light grid. C = colour, D = where it comes from (times its luminance)
fn volUV(F: texture_2d<f32>, g: vec3f, k: f32) -> vec2f { let o = fr(F, GRID2); let n = fr(F, GRID1); let at = fr(F, ATLAS); let row = floor(k / n.w); return (o.xy + vec2f((k - row * n.w) * (n.x + 1.), row * (n.z + 1.)) + g.xz + .5) / at.xy; }
struct Vol { e: vec3f, d: vec3f };
fn volume(F: texture_2d<f32>, C: texture_2d<f32>, D: texture_2d<f32>, S: sampler, p: vec3f) -> Vol {
  let g0 = fr(F, GRID0); let n = fr(F, GRID1).xyz; let o = fr(F, GRID2);
  let g = clamp((p - g0.xyz) / vec3f(g0.w, o.z, g0.w), vec3f(0.), n - vec3f(1., 1. + fr(F, AFAR).w, 1.)); /* beside a train the topmost points of the grid lie outside the air that was baked and are black: hills above them had lost the light of the snow */ let y0 = floor(g.y); let y1 = min(y0 + 1., n.y - 1.); let f = g.y - y0;
  let a = volUV(F, g, y0); let b = volUV(F, g, y1); var v: Vol;
  v.e = mix(textureSampleLevel(C, S, a, 0.).rgb, textureSampleLevel(C, S, b, 0.).rgb, f); v.d = mix(textureSampleLevel(D, S, a, 0.).rgb, textureSampleLevel(D, S, b, 0.).rgb, f) / max(lum(v.e), 1e-5); let k = fr(F, AFAR); if (k.w > .5) { let q = (p - g0.xyz) / vec3f(g0.w, o.z, g0.w); let off = length(max(max(-q, q - (n - 1.)), vec3f(0.)) * vec3f(g0.w, o.z, g0.w)); v.e *= mix(vec3f(1.), k.rgb, smoothstep(0., 4., off)); } return v;
}
/** light arriving at a surface facing n, from the light grid */
fn volIrr(v: Vol, n: vec3f) -> vec3f { let l = length(v.d); if (l < 1e-4) { return v.e; } let r = min(l, .98); let q = .5 * (1. + dot(v.d / l, n)); let p = 1. + 2. * r; let a = (1. - r) / (1. + r); return v.e * (a + (1. - a) * (p + 1.) * pow(max(q, 0.), p)); }

// ---- sky
// Colours are mixed after the display curve, as classic does, so that the night is exactly as deep; moon, stars and lightning are added as light.
fn skyAt(F: texture_2d<f32>, v: vec3f, sharp: f32) -> vec3f {
  let top = fr(F, SKY); let hor = fr(F, SKY + 1); let gnd = fr(F, SKY + 2); let moon = fr(F, SKY + 3); let glow = fr(F, SKY + 4); let gd = fr(F, SKY + 5); let fl = fr(F, FLASH).rgb * fr(F, FLASH).w; let t = fr(F, CAM).w; if (top.w <= 0.) { return vec3f(0.); }
  var c = mix(hor.rgb, top.rgb, smoothstep(0., .55, v.y)); c = mix(c, gnd.rgb, smoothstep(0., -.08, v.y)); c += glow.rgb * pow(max(dot(normalize(v * vec3f(1., .6, 1.)), gd.xyz), 0.), 6.);
  var light = vec3f(0.); var cl = 0.; let up = step(0., moon.y); let m = dot(v, moon.xyz);
  if (v.y > -.05) {
    let q = v.xz / (abs(v.y) + .22); var a = .5; var p = vec3f(q * 1.4 + t * .008, t * .004); for (var i = 0; i < 5; i++) { cl += a * vnoise(p); p = p * 2.07 + vec3f(3.1, 1.7, .3); a *= .5; }
    let body = cl; cl = smoothstep(.36, .78, cl) * top.w * smoothstep(-.03, .14, v.y);
    if (sharp > 0.) {
      let s = normalize(v) * 190.; let id = floor(s); let h = hash13(id); let ctr = id + .5 + (vec3f(hash13(id + 3.), hash13(id + 5.), hash13(id + 9.)) - .5) * .7; light += vec3f(.85, .92, 1.1) * step(.984, h) * exp(-dot(s - ctr, s - ctr) * 60.) * pow(hash13(id + 7.), 3.) * smoothstep(.03, .3, v.y) * hor.w * 2.6 * (1. - cl);
      light += vec3f(.9, .93, 1.) * smoothstep(.99955, .99975, m) * 2.4 * (1. - cl * .92) * up;
    }
    light += vec3f(.12, .14, .19) * (pow(max(m, 0.), 260.) * .4 + pow(max(m, 0.), 24.) * .02 * (1. + cl * body * 2.)) * up; c = mix(c, hor.rgb * 1.25 * (.72 + body * .5) + .008, cl); light += fl * mix(1., .05 + 1.5 * pow(max(dot(normalize(v * vec3f(1., .6, 1.)), gd.xyz), 0.), 5.), gd.w) * (.12 + cl * .9) * smoothstep(-.1, .2, v.y);
  }
  return pow(max(c, vec3f(0.)), vec3f(2.2)) * 1.15 + max(light, vec3f(0.));
}

// ---- shadow maps: every lamp looks along the six axes, each view a little wider than 90 degrees
const FACE_S: f32 = .9004; const SH_NEAR: f32 = .04;
fn faceOf(d: vec3f) -> i32 { let a = abs(d); if (a.y >= a.x && a.y >= a.z) { return select(3, 2, d.y > 0.); } if (a.x >= a.z) { return select(1, 0, d.x > 0.); } return select(5, 4, d.z > 0.); }
fn faceUV(d: vec3f, f: i32) -> vec3f {
  var m = 0.; var p = vec2f(0.);
  switch f { case 0: { m = d.x; p = vec2f(d.z, d.y); } case 1: { m = -d.x; p = vec2f(-d.z, d.y); } case 2: { m = d.y; p = vec2f(-d.x, -d.z); } case 3: { m = -d.y; p = vec2f(-d.x, d.z); } case 4: { m = d.z; p = vec2f(-d.x, d.y); } default: { m = -d.z; p = vec2f(d.x, d.y); } }
  let q = p / max(m, 1e-4) * FACE_S; return vec3f(q.x * .5 + .5, .5 - q.y * .5, m);
}
`, [fr]);

/** For the lighting pass alone: a storage buffer handed on to a function is a newer word of the language (unrestricted_pointer_parameters), and a browser that does not know it refuses every shader the word stands in. */
export const roomsLib = code(/* wgsl */`
// Which lamps can shine on what has this place's air before it, one bit each. In nobody's air: all.
fn byteOf(Rooms: ptr<storage, array<u32>, read>, i: i32) -> i32 { return i32(((*Rooms)[i >> 2u] >> (u32(i & 3) * 8u)) & 255u); }
fn lampsAt(F: texture_2d<f32>, Rooms: ptr<storage, array<u32>, read>, p: vec3f) -> u32 {
  let o = fr(F, ROOMS); if (o.w <= 0.) { return 0xffffffffu; } let s = vec4i(fr(F, ROOMS + 1)); let i = vec3i(floor((p - o.xyz) / o.w)); if (any(i < vec3i(0)) || any(i >= vec3i(s.z))) { return 0xffffffffu; }
  let c = vec3i(byteOf(Rooms, i.x), byteOf(Rooms, s.z + i.y), byteOf(Rooms, 2 * s.z + i.z)); if (any(c == vec3i(255))) { return 0xffffffffu; }
  let id = byteOf(Rooms, 3 * s.z + (c.y * s.y + c.z) * s.x + c.x); let near = u32(fr(F, ROOMS + 2 + id / 4)[id % 4]); if (near == 0u || id == 0) { return near; }
  let b = fr(F, ZONE_BOX); if (b.z <= 0.) { return near; } let m = vec3i(floor((p - o.xyz) / b.z)); let q = s.w + ((m.y * i32(b.y) + m.z) * i32(b.x) + m.x) * 2; let z = i32(((*Rooms)[q >> 2u] >> (u32(q & 2) * 8u)) & 65535u); return near & u32(fr(F, ZONES + z / 4)[z % 4]);
}
`, [common]);
