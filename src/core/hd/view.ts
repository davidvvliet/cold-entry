/** What lies beyond the ground one can walk to, as one picture right round (tools/hd-land/view.py): colour, and in alpha how far away it is. Looked up where nothing nearer was drawn; costs no draw call. */
import * as THREE from 'three/webgpu';
import { code } from 'three/tsl';
import type { TextureLibrary } from './textures';
import { FR } from './wgsl';

/** where the picture was taken from, the angle of its first row in degrees, its brightest value, nearest and furthest metre: view.json */
const VIEWS: Record<string, { eye: [number, number, number]; top: number; gain: number; near: number; far: number }> = { m5_castle: { eye: [16, 5, 28], top: 33.5, gain: 0.5 * 0.5 /* as bright as the snow at one's feet; set anew when the moon is */, near: 150, far: 980 } };
export interface Far { tex: THREE.Texture; row: number[] }
/** The far view of a mission, or null if it has none or it cannot be had; then there is only sky, as before. */
export async function loadView(mission: string, lib: TextureLibrary): Promise<Far | null> {
  const v = VIEWS[mission]; if (!v) return null; try { const t = await lib.load(`hd/land/${mission}.view.ktx2`, true), { width: w, height: h } = t.image as { width: number; height: number }; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; return { tex: t, row: [...v.eye, v.gain, w, h, v.top * Math.PI / 180, Math.log(v.far / v.near)] }; } catch (e) { console.warn('no far view for', mission, e); return null; }
}
export const putView = (data: Float32Array, f: Far | null) => { data.fill(0, FR.VIEW * 4, FR.VIEW * 4 + 8); if (f) data.set(f.row, FR.VIEW * 4); };
/** `farView`: colour in linear light without any air, and coverage. `farAt` is the way to it in metres, over level ground. The picture was taken from one place; the distance in it moves things as they would move for a walker. */
export const viewLib = code(/* wgsl */`
fn farCell(V: texture_2d<f32>, c: vec2i, size: vec2i) -> vec4f { if (c.y < 0) { return vec4f(0.); } return textureLoad(V, vec2i(((c.x % size.x) + size.x) % size.x, min(c.y, size.y - 1)), 0); }
fn farDist(a: f32, span: f32) -> f32 { return 150. * exp(span * sat((1. - a) * 255. / 191.)); }
fn farPlace(F: texture_2d<f32>, d: vec3f) -> vec2f { let q = fr(F, VIEW + 1); let k = q.x / 6.2831853; return vec2f(fract(atan2(d.x, -d.z) / 6.2831853 + 1.) * q.x - .5, (q.z - atan2(d.y, length(d.xz))) * k - .5); }
struct FarView { rgb: vec3f, cover: f32, way: f32 };
// the same air as air() of passes.ts gives the slopes that are built (HAZE), taken as it is for all beyond 220 m; what that pass lays over every pixel without anything in it is taken off beforehand
fn farHaze(F: texture_2d<f32>, o: vec3f, v: vec3f, way: f32) -> vec3f { let hz = fr(F, HAZE); if (hz.w <= 0.) { return o; } let fog = fr(F, FOG); let y = fr(F, CAM).y + v.y / max(length(v.xz), .05) * way; let g = min(fog.z * (1. - .34 * smoothstep(4., 60., y) - .2 * smoothstep(60., 230., y)), .82); let low = 1. - smoothstep(3., 46., y);
  let air_ = mix(fr(F, FOG_COL).rgb, hz.rgb, max(smoothstep(150., 760., way), low)) * (1. + .45 * low); let k = fog.z * .35; return max(o * (1. - g) + air_ * g - fr(F, FOG_COL).rgb * k, vec3f(0.)) / max(1. - k, .1); }
fn farStep(k: f32) -> f32 { return 1. / mix(1. / 150., 1. / 980., k); }
// how far the line of sight is behind the land the picture shows in that direction, in metres; below 0 it is still before it, or in the sky
fn farInto(F: texture_2d<f32>, V: texture_2d<f32>, e: vec3f, v: vec3f, k: f32, size: vec2i, span: f32) -> f32 { let P = e + v * farStep(k); let c = vec2i(floor(farPlace(F, P) + .5)); var a = farCell(V, c, size).a; if (a > .02 && a < .249) { a = farCell(V, c + vec2i(0, 1), size).a; } /* the soft edge of a ridge is as far as the ridge */ if (a < .249) { return -1.; } return length(P.xz) - farDist(a, span); }
fn farView(F: texture_2d<f32>, V: texture_2d<f32>, v: vec3f) -> FarView {
  var o: FarView; o.rgb = vec3f(0.); o.cover = 0.; o.way = 980.; let e = fr(F, VIEW); let q = fr(F, VIEW + 1); if (e.w <= 0. || v.y > .62) { return o; } let size = vec2i(q.xy); let from_ = fr(F, CAM).xyz - e.xyz; let flat = max(length(v.xz), .05); var p = farPlace(F, v);
  // outwards along the line of sight in steps of the shift they cause (none at the place the picture was taken from), to the first point where it goes into what the picture shows there; then halved to the pixel. Where it only passes behind a ridge it goes on, and if nothing comes after, it shows what lay free beside the ridge last. Guessing the distance instead tears pieces off a ridge that has only sky behind it
  let last = farPlace(F, from_ + v * (980. / flat)); var turn = farPlace(F, from_ + v * (150. / flat)) - last; turn.x -= q.x * round(turn.x / q.x); let steps = clamp(ceil(length(turn) / 2.5), 1., 28.); let u = v / flat; var free = 0.; var k = 1.;
  for (var i = 1.; i <= steps; i += 1.) { let t = i / steps; let into = farInto(F, V, from_, u, t, size, q.w);
    if (into < 0.) { free = t; k = t; continue; } k = free; if (into > farStep(t) - farStep((i - 1.) / steps) + 60.) { continue; }
    var lo = (i - 1.) / steps; var hi = t; for (var n = 0; n < 5; n++) { let m = (lo + hi) * .5; if (farInto(F, V, from_, u, m, size, q.w) >= 0.) { hi = m; } else { lo = m; } }
    if (farInto(F, V, from_, u, hi, size, q.w) < 45.) { k = hi; break; } free = lo; k = lo; }
  p = farPlace(F, from_ + u * farStep(k));
  let b = floor(p); let f = p - b; var far = 0.; var sum = 0.;
  for (var i = 0; i < 4; i++) { let c = vec2i(i & 1, i >> 1u); let t = farCell(V, vec2i(b) + c, size); let g = select(1. - f, f, vec2<bool>(c)); let w = g.x * g.y * min(t.a * 3.984, 1.); o.rgb += t.rgb * w; o.cover += w; if (t.a >= .249) { far += farDist(t.a, q.w) * w; sum += w; } }
  if (o.cover > 1e-4) { o.rgb *= e.w / o.cover; } if (sum > 1e-4) { o.way = far / sum; } return o;
}`);
