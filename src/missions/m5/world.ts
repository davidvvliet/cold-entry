import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder, type V3, type V2 } from '../../core/mesh';
import { props } from '../../props';
import { texture } from '../../core/assets';
import { G } from '../../core/psmaterial';
import { land, drift } from './castle';
import { lying } from './kit';

/**
 * What lies round the castle: the lake running on to a wooded shore, slopes, the ring of mountains, the ditch and the bridge before the gate, the road
 * up the far side, a village with the lower station of the cable car. Classic picture only.
 *
 * It stands beside the level, not in it: no colliders and no baked light, so walking, sight, sound and the bake know nothing of it. Its light is reckoned
 * here (moon, sky, the castle's shadow) and taken over from the baked snow where the two meet. The vertices of the first ring are those of the level's ground.
 */
const X0 = -16, X1 = 52, Z0 = -38, Z1 = 58, CX = 18, CZ = 10;
const cl = (a: number, b: number, x: number) => Math.min(b, Math.max(a, x)), sm = (a: number, b: number, x: number) => { const t = cl(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (x: number, z: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** value noise, 0..1 */
const vn = (x: number, z: number, s: number) => { const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, k, s), hash(i + 1, k, s), u), mix(hash(i, k + 1, s), hash(i + 1, k + 1, s), u), v); };
const fbm = (x: number, z: number, s: number, n = 4) => { let a = 0.5, r = 0, w = 0; for (let i = 0; i < n; i++) { r += a * vn(x, z, s + i); w += a; a *= 0.5; const t = x * 1.62 - z * 1.18; z = x * 1.18 + z * 1.62; x = t; } return r / w; };
const ridged = (x: number, z: number, s: number, n = 5) => { let a = 0.5, r = 0, w = 0, p = 1; for (let i = 0; i < n; i++) { const q = 1 - Math.abs(2 * vn(x, z, s + i) - 1), k = q * q * p; r += a * k; w += a; p = cl(0.25, 1, q * 1.5); a *= 0.5; const t = x * 1.7 - z * 1.05; z = x * 1.05 + z * 1.7; x = t; } return r / w; };

// ---------------------------------------------------------------- the shape of the land
/** metres from the lake's shore, below 0 on the ice */
export const shore = (x: number, z: number) => (Math.hypot((x - 18) / 105, (z - 135) / 118) - 1) * 110 + (fbm(x * 0.021, z * 0.021, 5, 3) - 0.5) * 34;
/** the castle's ditch, dug where the level has no ground of its own: 0..1 */
export const ditch = (x: number, z: number) => { const w = (vn(x * 0.21, z * 0.21, 9) - 0.5) * 4; return sm(0, 4.5, Math.min(x + 3.6 + w * 0.4, 39.6 - x + w * 0.4, -33.6 - z, z + 61 + w)); };
/** height of the level's own ground at its border */
const own = (x: number, z: number) => { let h = z <= 24 ? land(x, z) : 0; if (z >= 12) h = Math.max(h, drift(x, z)); return Math.max(0.012, mix(h, 0.7 + vn(x * 0.4, z * 0.4, 3) * 0.7, ditch(x, z))); };
/** where the forest stands, about 0.3..0.7 */
export const wood = (x: number, z: number) => fbm(x * 0.018, z * 0.018, 61, 3);
export const outside = (x: number, z: number) => Math.hypot(Math.max(X0 - x, 0, x - X1), Math.max(Z0 - z, 0, z - Z1));
/** The ring: peaks with ridges running down from them. The two that stand alone (south-east over the village, north-west behind the castle) are the marks to know the place by. */
const PEAKS = (() => { const q: { x: number; z: number; h: number; s: number; n: number; p: number }[] = []; for (let i = 0; i < 46; i++) { const row = i % 2, a = i / 46 * Math.PI * 2 + (hash(i, 1, 90) - 0.5) * 0.13, r = (row ? 760 : 540) + (hash(i, 2, 90) - 0.5) * 130, mark = i === 10 || i === 32; q.push({ x: CX + Math.cos(a) * r, z: CZ + 40 + Math.sin(a) * r, h: (mark ? 285 : (row ? 165 : 95) + hash(i, 3, 90) ** 1.6 * 135), s: 0.62 + hash(i, 4, 90) * 0.35, n: 3 + Math.floor(hash(i, 5, 90) * 3), p: hash(i, 6, 90) * 6.28 }); } return q; })();
function alps(x: number, z: number) {
  const wx = x + (fbm(x * 0.012, z * 0.012, 71, 3) - 0.5) * 70, wz = z + (fbm(x * 0.012, z * 0.012, 76, 3) - 0.5) * 70; let h = 0;
  for (const p of PEAKS) { const dx = wx - p.x, dz = wz - p.z, d = Math.hypot(dx, dz); if (d > 420) continue; const e = Math.abs(Math.sin((Math.atan2(dz, dx) * p.n) / 2 + p.p)); h = Math.max(h, p.h - d * p.s * (0.62 + 0.62 * e * sm(0, 60, d)) * (1 - d / 1100)); }
  return h + (ridged(x * 0.011, z * 0.011, 31, 4) - 0.4) * 46 * sm(20, 130, h);
}
function wild(x: number, z: number): number {
  const d = shore(x, z); if (d < 0) return 0.03 + Math.max(0, fbm(x * 0.05, z * 0.09, 14, 3) - 0.42) * 0.9 * sm(0, -6, d) ;
  const s = Math.max(0, d - 6), far = Math.hypot(x - CX, z - CZ), n = fbm(x * 0.012, z * 0.012, 21, 4) - 0.5;
  let h = 1.3 * sm(0, 5, d) + s * 0.13 + Math.min(s, 230) ** 2 * 0.0011 + n * Math.min(s, 160) * 0.34;
  const bench = Math.exp(-(((x - 20) / 62) ** 2) - (((z + 66) / 46) ** 2)); h = mix(h, 8.1 + n * 2, sm(0.12, 0.62, bench)); // level ground before the gate
  if (far > 190) h = Math.max(h * mix(1, 0.8, sm(300, 600, far)), h * 0.35 + alps(x, z) * sm(190, 420, far));
  h += sm(120, 300, far) * (ridged(x * 0.013, z * 0.013, 47, 3) - 0.35) * 24; return h;
}
export function height(x: number, z: number): number {
  const o = outside(x, z), h = o > 40 ? wild(x, z) : mix(own(cl(X0, X1, x), cl(Z0, Z1, z)), wild(x, z), sm(0, 30, o)); if (o <= 0) return own(x, z);
  const lake = shore(x, z) < 0 || own(cl(X0, X1, x), cl(Z0, Z1, z)) < 0.5; return mix(lake ? Math.max(0.03, h) : h, 0.8 + vn(x * 0.4, z * 0.4, 3) * 0.9, ditch(x, z));
}

// ---------------------------------------------------------------- light
const LEN = Math.hypot(0.62, 0.62, 0.5), MOON: V3 = [-0.62 / LEN, 0.62 / LEN, 0.5 / LEN], MC: V3 = [0.13, 0.164, 0.239], SKY: V3 = [0.034, 0.044, 0.068], AMB: V3 = [0.006, 0.008, 0.012];
/** What throws the castle's shadow: x0, x1, z0, z1, top. */
const MASS: number[][] = [[-2, 37.6, -16.4, 0, 18], [28, 37.6, -16.4, -9, 28], [-2.2, 3, -5, 0.5, 24], [-0.6, 8.4, -32.6, -16, 17], [9, 37.4, -34.8, -33, 13], [36.6, 37.8, -34, -16, 13]];
const COARSE = 26, CN = 72; let grid: Float32Array | null = null;
const rough = (x: number, z: number) => { if (!grid) { grid = new Float32Array(CN * CN); for (let k = 0; k < CN; k++) for (let i = 0; i < CN; i++) grid[k * CN + i] = wild(CX + (i - CN / 2) * COARSE, CZ + (k - CN / 2) * COARSE); } const a = cl(0, CN - 1.01, (x - CX) / COARSE + CN / 2), b = cl(0, CN - 1.01, (z - CZ) / COARSE + CN / 2), i = Math.floor(a), k = Math.floor(b), f = a - i, g = b - k; return mix(mix(grid[k * CN + i], grid[k * CN + i + 1], f), mix(grid[(k + 1) * CN + i], grid[(k + 1) * CN + i + 1], f), g); };
/** 1 where the moon reaches */
function moonlit(x: number, y: number, z: number): number {
  for (const [a, b, c, d, top] of MASS) { let t0 = 0.3, t1 = (top - y) / MOON[1]; for (const [p, v, lo, hi] of [[x, MOON[0], a, b], [z, MOON[2], c, d]]) { const q = (lo - p) / v, r = (hi - p) / v; t0 = Math.max(t0, Math.min(q, r)); t1 = Math.min(t1, Math.max(q, r)); } if (t0 < t1) return 0; }
  let s = 1; if (y > 4 || outside(x, z) > 260) for (let t = 45; t < 700; t *= 1.28) { const over = rough(x + MOON[0] * t, z + MOON[2] * t) - (y + MOON[1] * t); if (over > 0) return 0; s = Math.min(s, 1 + over / (t * 0.09)); } return Math.max(0, s);
}
const shade = (n: V3, sh: number, open = 1): V3 => { const m = Math.max(0, n[0] * MOON[0] + n[1] * MOON[1] + n[2] * MOON[2]) * sh, u = 0.5 + 0.5 * n[1]; return [0, 1, 2].map((i) => Math.pow(AMB[i] + SKY[i] * u * open + MC[i] * m, 1 / 2.2)) as V3; };

// ---------------------------------------------------------------- how it is drawn
/** Air: near the level exactly the mission's fog. It lies in the valley, so what stands high or far shows through it, and the far ridges take the sky's colour. Depth beyond 100 m is pressed together, for the camera ends at 220. */
const AIR = /* glsl */`uniform vec3 uFogColor; uniform vec3 uFog; uniform vec3 uHaze;
vec3 air(vec3 c, vec3 w, float thin){ float d = length(w - cameraPosition), f = clamp((d - uFog.x) / (uFog.y - uFog.x), 0., 1.); f = f * (2. - f) * uFog.z;
  f *= 1. - .34 * smoothstep(4., 60., w.y) * smoothstep(90., 200., d) - .20 * smoothstep(60., 230., w.y); f = min(f, .92 - .1 * smoothstep(110., 220., d));
  // moonlit mist on the lake and in the woods' foot; the slopes stand out of it one behind the other
  float low = smoothstep(75., 230., d) * (1. - smoothstep(3., 46., w.y)); vec3 k = mix(uFogColor, uHaze, max(smoothstep(150., 760., d), low)) * (1. + .45 * low);
  return mix(c, k, f * thin); }`;
const VERT = /* glsl */`uniform vec2 uSnap; attribute float tint; attribute vec4 lit;
#ifdef INST
attribute vec3 ilit;
#endif
#ifdef GROUND
attribute vec3 kind; varying vec3 vK;
#endif
varying vec2 vU; varying vec3 vL; varying vec3 vW; varying float vT;
void main(){ vec4 w = vec4(position, 1.);
  #ifdef INST
  w = instanceMatrix * w;
  #endif
  w = modelMatrix * w; vW = w.xyz; vec4 v = viewMatrix * w; vec4 c = projectionMatrix * v;
  if (-v.z > 100.) { float q = 100. + 112. * (1. - exp(-(-v.z - 100.) / 420.)); c.z = (projectionMatrix[2][2] * -q + projectionMatrix[3][2]) / q * c.w; }
  if (uSnap.x > 0. && c.w > 0.) { vec2 g = uSnap * .5, n = c.xy / c.w, s = floor(n * g + .5) / g; c.xy = mix(n, s, clamp(c.w * .8, 0., 1.)) * c.w; }
  gl_Position = c; vU = uv; vT = lit.w; vL = lit.rgb * tint;
  #ifdef INST
  vL *= ilit;
  #endif
  #ifdef GROUND
  vK = kind;
  #endif
}`;
const FRAG = /* glsl */`precision highp float; uniform sampler2D map; varying vec2 vU; varying vec3 vL; varying vec3 vW; varying float vT; ${AIR}
#ifdef GROUND
uniform sampler2D rock; uniform sampler2D ice; varying vec3 vK;
#endif
void main(){
  #ifdef GROUND
    // near by the grain of the level's own textures, farther out the same pictures drawn larger
    float d = length(vW - cameraPosition), far = smoothstep(60., 170., d); vec2 p = vW.xz;
    float n = texture2D(rock, p / 47.).g * .6 + texture2D(rock, p.yx / 131.).g * .4, m = texture2D(rock, vec2(p.x + p.y, vW.y * 1.7) / 95.).g;
    vec3 s = mix(texture2D(map, vU).rgb, texture2D(map, vU / 11.).rgb, far);
    vec3 r = mix(texture2D(rock, vU).rgb, texture2D(rock, vec2(p.x - p.y, vW.y * 2.) / 60.).rgb * .8, far);
    vec3 c = mix(s, r, step(.5, vK.x + (mix(n, m, far) - .4) * 1.1));
    if (vK.y > 0.) { vec3 i = texture2D(ice, vU * .73).rgb * 1.15; c = mix(c, i, step(.5, vK.y * (.32 + (n - .36) * 2.4))); }
    c = mix(c, vec3(.055, .07, .07) + s * .1 * step(.62, texture2D(rock, p / 9.).g + (m - .4)), smoothstep(.42, .55, vK.z + (n - .4) * .9));
    vec4 t = vec4(c, 1.);
  #else
    vec4 t = texture2D(map, vU);
    #ifdef CUT
      if (t.a < .5) discard;
    #endif
  #endif
  #ifdef ADD
    float d = length(vW - cameraPosition); gl_FragColor = vec4(t.rgb * t.a * vL * vT * (1. - .3 * smoothstep(60., 300., d)), 1.);
  #else
    gl_FragColor = vec4(air(t.rgb * min(vL, vec3(2.2)), vW, vT), 1.);
  #endif
}`;
function mat(tex: string, defs: string[] = [], more: Record<string, string> = {}) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: Object.fromEntries(defs.map((d) => [d, ''])), side: defs.includes('CUT') || defs.includes('ADD') ? THREE.DoubleSide : THREE.FrontSide, transparent: defs.includes('ADD'), blending: defs.includes('ADD') ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !defs.includes('ADD'),
    uniforms: { uSnap: G.uSnap, uFogColor: G.uFogColor, uFog: G.uFog, uHaze: { value: new THREE.Color('#1d273a') }, map: { value: texture(tex) }, ...Object.fromEntries(Object.entries(more).map(([k, v]) => [k, { value: texture(v) }])) } });
}
const attr = (a: ArrayLike<number>, n: number) => new THREE.BufferAttribute(new Float32Array(a), n);

// ---------------------------------------------------------------- the ground
const OFF = [0, 0.5, 1.1, 1.8, 2.6, 3.5, 4.5, 5.6, 6.8, 8.1, 9.6, 11.4, 13.6, 16.5, 21, 26, 31, 37, 44, 52, 61, 71, 82, 94, 107, 121, 136, 152, 170, 190, 212, 235, 258, 282, 306, 330, 355, 380, 405, 430, 455, 480, 505, 530, 556, 583, 612, 644, 680, 720, 770, 830, 900];
const RIM: V2[] = []; for (let x = X0; x < X1; x++) RIM.push([x, Z0]); for (let z = Z0; z < Z1; z++) RIM.push([X1, z]); for (let x = X1; x > X0; x--) RIM.push([x, Z1]); for (let z = Z1; z > Z0; z--) RIM.push([X0, z]);
const NC = RIM.length, NR = OFF.length, DIR = RIM.map(([x, z]) => { const l = Math.hypot(x - CX, z - CZ); return [(x - CX) / l, (z - CZ) / l] as V2; });
let HT: Float32Array;
/** height of the drawn surface, which is coarser than `height`; the realistic picture draws `height` itself */
let fine = false; function surface(x: number, z: number): number { if (fine) return height(x, z);
  const dx = x - CX, dz = z - CZ, l = Math.hypot(dx, dz) || 1, k = Math.min((dx > 0 ? X1 - CX : X0 - CX) / (dx || 1e-9), (dz > 0 ? Z1 - CZ : Z0 - CZ) / (dz || 1e-9)), ex = CX + dx * k, ez = CZ + dz * k; if (k > 1) return own(x, z);
  const o = l - l * k, onX = Math.abs(ez - Z0) < 1e-6 ? ex - X0 : Math.abs(ex - X1) < 1e-6 ? 68 + ez - Z0 : Math.abs(ez - Z1) < 1e-6 ? 164 + X1 - ex : 232 + Z1 - ez, c = Math.floor(onX) % NC, f = onX - Math.floor(onX), c2 = (c + 1) % NC; let r = 0; while (r < NR - 2 && OFF[r + 1] < o) r++; const g = cl(0, 1, (o - OFF[r]) / (OFF[r + 1] - OFF[r]));
  return mix(mix(HT[r * NC + c], HT[r * NC + c2], f), mix(HT[(r + 1) * NC + c], HT[(r + 1) * NC + c2], f), g);
}
/** is this stretch of the border ice? */
const wet = (i: number) => { const [x, z] = RIM[i]; return z >= 27 || (z > 20 && own(x, z) < 0.45) ? sm(0, 5, z - 24 + (z === Z1 ? 9 : 0)) : 0; };
/** A lead of open water winds along behind the pressed-up ice, now at the edge, now some way out: 1 in the water. */
const lead = (i: number, o: number) => { const t = i / NC * 40, mid = 3.4 + 9.5 * sm(0.3, 0.8, vn(t * 0.62, 3, 6)) + vn(t * 3.1, 5, 6) * 1.3, half = 0.35 + 2.1 * sm(0.25, 0.75, vn(t * 0.9, 8, 6)) + vn(t * 5, 9, 6) * 0.5; return o < 0.2 ? 0 : sm(half + 0.5, half - 0.2, Math.abs(o - mid)); };
/** Snow blown up along the border, over the line where the level ends. */
const bank = (i: number, o: number) => { const t = i / NC * 82; return (0.1 + 0.55 * sm(0.3, 0.8, vn(t, 4, 15)) + 0.12 * vn(t * 3.7, 6, 15)) * sm(0, 1.5, o) * sm(3.4 + 1.6 * vn(t * 1.7, 7, 15), 1.1, o); };
function ground(rimLight: (x: number, z: number) => V3 | null) {
  const N = NC * NR, pos = new Float32Array(N * 3), lit = new Float32Array(N * 4), kind = new Float32Array(N * 3), uv = new Float32Array(N * 2), idx: number[] = []; HT = new Float32Array(N);
  for (let r = 0; r < NR; r++) for (let i = 0; i < NC; i++) { const x = RIM[i][0] + DIR[i][0] * OFF[r], z = RIM[i][1] + DIR[i][1] * OFF[r]; let y = r ? height(x, z) : own(x, z); const w = wet(i); if (w > 0 && r > 0 && OFF[r] < 19) y = mix(y + bank(i, OFF[r]) * w, -0.4, w * lead(i, OFF[r])); HT[r * NC + i] = y; pos.set([x, y, z], (r * NC + i) * 3); }
  for (let r = 0; r < NR; r++) for (let i = 0; i < NC; i++) {
    const v = r * NC + i, x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], a = (r ? v - NC : v) * 3, b = (r < NR - 1 ? v + NC : v) * 3, c = (r * NC + (i + NC - 1) % NC) * 3, d = (r * NC + (i + 1) % NC) * 3;
    const u: V3 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], t: V3 = [pos[d] - pos[c], pos[d + 1] - pos[c + 1], pos[d + 2] - pos[c + 2]]; let n: V3 = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; const L = Math.hypot(...n) || 1; n = [n[0] / L, n[1] / L, n[2] / L]; if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    const o = OFF[r]; let q = shade(n, moonlit(x, y + 0.4, z), 1 + 2.6 * sm(20, 150, y)); /* high snow has the whole sky and the lit slopes opposite to look at */ if (o < 14) { const e = rimLight(RIM[i][0], RIM[i][1]); if (e) q = q.map((k, j) => mix(e[j], k, sm(0, 14, o))) as V3; }
    const s = shore(x, z), lake = (y < 0.5 && (s < 0 || o < 30) ? 1 : 0) * sm(1.2, 4.5, o + (vn(i * 0.4, 3, 18) - 0.5) * 3), slope = 1 - n[1], tree = s > 0 && o > 40 ? sm(8, 30, s) * sm(150, 90, y + (vn(x * 0.02, z * 0.02, 4) - 0.5) * 50) * sm(0.5, 0.34, slope) * 0.8 * sm(110, 260, o) * sm(0.38, 0.5, wood(x, z)) : 0;
    lit.set([...q, 1], v * 4); kind.set([sm(0.1, 0.5, slope) * (o > 100 ? 1 : 0.9) + (o < 30 && slope > 0.3 ? 0.3 : 0) - (o < 24 ? wet(i) * 2 : 0), lake, tree], v * 3); uv.set([x / 3, -z / 3], v * 2);
    if (r < NR - 1) { const e = r * NC + (i + 1) % NC; idx.push(v, e + NC, v + NC, v, e, e + NC); }
  }
  // the strip under the north wall, where the level has none
  const P = [...pos], K = [...kind], I = [...lit], U = [...uv], W = 45, base = P.length / 3; for (let k = 0; k <= 22; k++) for (let i = 0; i < W; i++) { const x = -4 + i, z = -38 + k, y = own(x, z), gx = own(x + 0.7, z) - own(x - 0.7, z), gz = own(x, z + 0.7) - own(x, z - 0.7), l = Math.hypot(gx, 1.4, gz), n: V3 = [-gx / l, 1.4 / l, -gz / l]; P.push(x, y, z); I.push(...shade(n, moonlit(x, y + 0.4, z)), 1); K.push(sm(0.06, 0.4, 1 - n[1]), 0, 0); U.push(x / 3, -z / 3); if (k < 22 && i < W - 1 && !(z >= -33 && x >= 0 && x < 36)) { const v = base + k * W + i; idx.push(v, v + W, v + W + 1, v, v + W + 1, v + 1); } }
  // and a sheet just under the east shore, where the level's ice and bank do not quite meet
  { const v0 = P.length / 3; for (let k = 0; k <= 13; k++) for (let i = 0; i <= 14; i++) { const x = 40 + i, z = 12 + k, y = height(x, z) - 0.09; P.push(x, y, z); I.push(...shade([0, 1, 0], moonlit(x, y + 0.5, z)), 1); K.push(0, 0, 0); U.push(x / 3, -z / 3); if (k < 13 && i < 14) { const v = v0 + k * 15 + i; idx.push(v, v + 15, v + 16, v, v + 16, v + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('uv', attr(U, 2)); g.setAttribute('lit', attr(I, 4)); g.setAttribute('kind', attr(K, 3)); g.setAttribute('tint', attr(new Float32Array(P.length / 3).fill(1), 1)); g.setIndex(idx);
  const M = mat('snow', ['GROUND'], { rock: 'snow_rock', ice: 'ice_b' }), cut: number[][] = Array.from({ length: SECTORS }, () => []); for (let i = 0; i < idx.length; i += 3) cut[sector(P[idx[i] * 3], P[idx[i] * 3 + 2])].push(idx[i], idx[i + 1], idx[i + 2]);
  return cut.map((ix) => { const q = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) q.setAttribute(n, g.attributes[n]); q.setIndex(ix); const bb = new THREE.Box3(), v = new THREE.Vector3(); for (const i of ix) bb.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); q.boundingBox = bb; q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); return new THREE.Mesh(q, M); });
}

// ---------------------------------------------------------------- things that stand on it
/** The road: over the bridge, then up the slope that faces the castle. */
const ROAD: V2[] = [[23.4, -60], [23.2, -72], [30, -88], [50, -99], [78, -106], [92, -114], [88, -124], [60, -127], [22, -131], [-16, -139], [-34, -149], [-30, -160], [0, -164], [40, -168], [74, -178], [84, -190], [66, -200], [30, -207]];
const road: V2[] = []; { const q = ROAD; for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(q.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4); for (let k = 0; k < n; k++) { const t = k / n, f = (p: number) => 0.5 * (2 * b[p] + (c[p] - a[p]) * t + (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * t * t + (3 * b[p] - a[p] - 3 * c[p] + d[p]) * t ** 3); road.push([f(0), f(1)]); } } }
export const offRoad = (x: number, z: number) => { let d = 1e9; if (z < -52) for (const p of road) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); return d; };
const MAST: V3 = [44.65 + 0.8, 0, 75.4], LOWER: V3 = [66, 0, 262], VILLAGE: V3 = [92, 0, 276];
/** Wall, bridge, road, mast and broken ice for the realistic picture; houses further off are in its far view (tools/hd-land/view.py). */
export function near(d: MeshBuilder) { const t = d.tess; fine = true; try { things(d); } finally { fine = false; d.tess = t; } }
function things(into?: MeshBuilder) {
  const m = into ?? new MeshBuilder(), glow = new MeshBuilder(), out_ = (x: number, z: number) => !!into && Math.hypot(x - CX, z - CZ) > 176; m.tess = glow.tess = 60; const R = (i: number, s = 3) => hash(i, 11, s);
  const lamp = (x: number, y: number, z: number, r: number, tint = 1) => { const l = Math.hypot(x - CX, z - CZ), a = -(z - CZ) / l * r, b = (x - CX) / l * r; glow.quad('light_glow', [x - a, y - r, z - b], [x + a, y - r, z + b], [x + a, y + r, z + b], [x - a, y + r, z - b], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tint, tess: 999 }); };
  // the park wall along the land border, stepping with the slope
  const wall = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.4), nx = -(z1 - z0) / L * 0.25, nz = (x1 - x0) / L * 0.25, at = (i: number) => { const x = mix(x0, x1, i / n), z = mix(z0, z1, i / n); return { x, z, y: surface(x, z), t: 2.15 + (vn(i * 0.33, z0, 51) - 0.5) * 0.7 }; };
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), S = (p: typeof a, k: number, y: number, w = 1): V3 => [p.x + nx * k * w, y, p.z + nz * k * w], u = (p: number, q: number): V2 => [p * 2.4 / 3, q / 3]; for (const k of [1, -1]) { const [p, q, e, f] = k > 0 ? [a, b, i, i + 1] : [b, a, i + 1, i]; m.quad((into ? 'rock_b#ashlar' : 'snow_stone_b'), S(p, k, p.y - 0.7), S(q, k, q.y - 0.7), S(q, k, q.y + q.t), S(p, k, p.y + p.t), { uv: [u(e, -0.7), u(f, -0.7), u(f, q.t), u(e, p.t)], tint: 0.95 }); const c = 0.2; m.quad('snow', S(p, k, p.y + p.t - 0.05, 1.35), S(q, k, q.y + q.t - 0.05, 1.35), S(q, k, q.y + q.t + c, 0.7), S(p, k, p.y + p.t + c, 0.7)); } m.quad('snow', S(a, 1, a.y + a.t + 0.2, 0.7), S(b, 1, b.y + b.t + 0.2, 0.7), S(b, -1, b.y + b.t + 0.2, 0.7), S(a, -1, a.y + a.t + 0.2, 0.7)); } };
  const post = (x: number, z: number) => { const y = surface(x, z); m.box((into ? 'rock_b#ashlar' : 'snow_stone_b'), [0.95, 3.4, 0.95], [x, y + 1.1, z]); if (into) lying(m, 0.95, 0.95, 0.26, [x, y + 2.8, z], 0, x + z, 0.06); else m.box('snow', [1.1, 0.3, 1.1], [x, y + 2.93, z], { bevel: 0.1 }); if (!into) m.at([x, y - 0.15, z], [0, x, 0], () => props.rock(m, { s: 2.6, seed: Math.round(x + 90), collide: false })); };
  for (const [x, z] of [[-16.6, 19], [52.6, 17], [-5.5, -38.6], [41.5, -38.6], [-16.6, -38.6], [52.6, -38.6]]) post(x, z);
  wall(-16.45, 19, -16.45, -38.4); wall(52.45, -38.4, 52.45, 17); wall(-16.4, -38.45, -5.5, -38.45); wall(41.5, -38.45, 52.4, -38.45);
  // the bridge: three arches, parapets, snow on them, a lantern at each end
  { const xa = 21.0, xb = 25.8, za = -35.2, S = 3, W = 8.8, low = 0.2, stone = into ? 'rock_b#ashlar' : 'castle_stone_c', K = into ? 24 : 10; for (let s = 0; s < S; s++) { const z1 = za - s * W, r = 3.55, zc = z1 - W / 2; const arc = (k: number): V2 => { const a = Math.PI * k / K; return [zc + Math.cos(a) * r, 3.2 + Math.sin(a) * 3.5]; };
      for (const [x, q] of [[xa, -1], [xb, 1]]) { const Q = (a: V3, b: V3, c: V3, d: V3) => { const U = (p: V3): V2 => [p[2] / 3, p[1] / 3]; if (q > 0) m.quad(stone, a, b, c, d, { uv: [U(a), U(b), U(c), U(d)] }); else m.quad(stone, b, a, d, c, { uv: [U(b), U(a), U(d), U(c)] }); };
        Q([x, low, z1], [x, low, zc + r], [x, 8.9, zc + r], [x, 8.9, z1]); Q([x, low, zc - r], [x, low, z1 - W], [x, 8.9, z1 - W], [x, 8.9, zc - r]); for (let k = 0; k < K; k++) { const a = arc(k), b = arc(k + 1); Q([x, a[1], a[0]], [x, b[1], b[0]], [x, 8.9, b[0]], [x, 8.9, a[0]]); }
        m.box(stone, [0.4, 0.95, W], [x - q * 0.2, 8.45, zc]); if (into) lying(m, 0.4, W, 0.14, [x - q * 0.2, 8.93, zc], 0, s * 5 + x, 0.04); else m.box('snow', [0.56, 0.16, W], [x - q * 0.2, 8.98, zc], { bevel: 0.05 }); }
      for (let k = 0; k < K; k++) { const a = arc(k), b = arc(k + 1); m.quad(stone, [xa, a[1], a[0]], [xa, b[1], b[0]], [xb, b[1], b[0]], [xb, a[1], a[0]], { tint: 0.7 }); } m.quad(stone, [xa, low, zc + r], [xa, 3.2, zc + r], [xb, 3.2, zc + r], [xb, low, zc + r]); m.quad(stone, [xa, 3.2, zc - r], [xa, low, zc - r], [xb, low, zc - r], [xb, 3.2, zc - r]);
      // the realistic picture: the arch is carried by a ring of wedge stones, each cut a little differently; the piers split the ice with a pointed foot, snow on its slope
      if (into) { const N = 23; for (const [x, q] of [[xa, -1], [xb, 1]]) for (let k = 0; k < N; k++) { const id = s * 100 + k + (q > 0 ? 50 : 0), g = 0.012, a0 = Math.PI * k / N + g / 3.5, a1 = Math.PI * (k + 1) / N - g / 3.5, d = 0.52 + 0.14 * R(id, 71) + (k === (N - 1) / 2 ? 0.16 : 0), f = x + q * (0.05 + 0.035 * R(id, 72)), at = (a: number, e: number, X: number): V3 => [X, 3.2 + Math.sin(a) * (3.5 + e), zc + Math.cos(a) * (3.55 + e)], t = 0.8 + 0.35 * R(id, 73), face = (A: V3, B: V3, C: V3, D: V3) => { if (q > 0) m.quad('rock_b', A, B, C, D, { tint: t }); else m.quad('rock_b', B, A, D, C, { tint: t }); };
          face(at(a0, -0.03, f), at(a1, -0.03, f), at(a1, d, f), at(a0, d, f)); face(at(a0, d, f), at(a1, d, f), at(a1, d, x), at(a0, d, x)); face(at(a1, -0.03, f), at(a0, -0.03, f), at(a0, -0.03, x), at(a1, -0.03, x)); face(at(a1, d, f), at(a1, -0.03, f), at(a1, -0.03, x), at(a1, d, x)); face(at(a0, -0.03, f), at(a0, d, f), at(a0, d, x), at(a0, -0.03, x)); }
        if (s < S - 1) for (const [x, q] of [[xa, -1], [xb, 1]]) { const zp = z1 - W, h = 3.0, h2 = 3.4, w = 0.85, T: V3 = [x + q * 1.1, h, zp], F: V3 = [x + q * 1.1, low, zp], A: V3 = [x, low, zp + w], B: V3 = [x, h, zp + w], C: V3 = [x, low, zp - w], D: V3 = [x, h, zp - w], E: V3 = [x, h2, zp]; if (q > 0) { m.quad(stone, A, F, T, B); m.quad(stone, F, C, D, T); m.tri('snow', B, T, E); m.tri('snow', T, D, E); } else { m.quad(stone, F, A, B, T); m.quad(stone, C, F, T, D); m.tri('snow', T, B, E); m.tri('snow', D, T, E); } } }
      m.quad('snow_dirty', [xa, 8.02, z1], [xb, 8.02, z1], [xb, 8.02, z1 - W], [xa, 8.02, z1 - W]); }
    for (const x of [xa + 0.2, xb - 0.2]) { m.box(into ? 'rock_b#ashlar' : 'castle_stone', [0.62, 1.9, 0.62], [x, 8.9, -61.4]); m.box('snow', [0.76, 0.16, 0.76], [x, 9.92, -61.4], { bevel: 0.05 }); m.box(into ? 'candle_wax#glow3' : 'lamp_on', [0.2, 0.28, 0.2], [x, 10.2, -61.4]); lamp(x, 10.2, -61.4, 2.4); } }
  // the road, cleared, with a bank either side and stakes
  for (let i = 0; i < road.length - 1; i++) { if (out_(...road[i + 1])) continue; const N = (k: number): V2 => { const a = road[Math.max(0, k - 1)], b = road[Math.min(road.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, n0 = N(i), n1 = N(i + 1), P = (k: number, n: V2, w: number, up: number): V3 => { const x = road[k][0] + n[0] * w, z = road[k][1] + n[1] * w; return [x, Math.max(surface(x, z), surface(road[k][0], road[k][1])) + up, z]; };
    for (const [w0, u0, w1, u1, mk, t] of [[-4.6, -0.6, -2.6, 0.85, 'snow', 1.05], [-2.6, 0.85, -2.1, 0.3, 'snow', 0.9], [-2.1, 0.3, 2.1, 0.3, 'snow_dirty', 0.62], [2.1, 0.3, 2.6, 0.85, 'snow', 0.9], [2.6, 0.85, 4.6, -0.6, 'snow', 1.05]] as [number, number, number, number, string, number][]) m.quad(mk, P(i, n0, w0, u0), P(i, n0, w1, u1), P(i + 1, n1, w1, u1), P(i + 1, n1, w0, u0), { tint: t }); if (i % 13 === 6) { const p = P(i, n0, 3.2, 0.4); m.box('castle_wood_b', [0.14, 4.6, 0.14], [p[0], p[1] + 2.3, p[2]]); lamp(p[0], p[1] + 4.7, p[2], 3.4, 0.8); } }
  // broken ice pushed up beyond the open water
  /** A broken piece: uneven outline, thicker on one side, snow on what lies flat. */
  /** The same for the realistic picture: an outline broken in many short steps, sides in the layers the ice froze in, and snow lying on top as a pillow with an edge of its own. */
  const slab = (x: number, y: number, z: number, size: number, th: number, rot: V3, id: number, snow: boolean) => { const far = outside(x, z) > 45, c = 4 + Math.floor(R(id, 31) * 3), n = far ? c * 2 : c * 5, lay = far ? 1 : 4, st = 0.75 + R(id, 33) * 0.6, lean = (R(id, 34) - 0.5) * 0.9, rad: number[] = [], A: number[] = []; const C = Array.from({ length: c }, (_, k) => ({ a: (k + (R(id * 9 + k, 35) - 0.5) * 0.7) / c * 6.283, r: 0.4 + R(id * 9 + k, 36) * 0.24 })).sort((p, q) => p.a - q.a);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; let r = 9; for (const e of C) { const d = Math.cos(a - e.a); if (d > 0.05) r = Math.min(r, e.r / d); } A.push(a); rad.push(Math.min(0.72, r) * size * (1 + (R(id * 31 + i, 41) - 0.5) * (far ? 0.03 : 0.09))); }
    const P = (i: number, k: number, up: number): V3 => { const j = i % n, a = A[j], r = rad[j] * k; return [Math.cos(a) * r * st, up, -Math.sin(a) * r / st]; }, t = (i: number) => th * (1 + lean * Math.cos(A[i % n]));
    m.at([x, y, z], rot, () => { const step = (i: number, l: number) => 1 - 0.05 * R(id * 17 + (i % n), 50 + l) - (l === 0 ? 0.03 : 0) - 0.05 * (l / lay) * R(id + l, 47); 
      for (let l = 0; l < lay; l++) for (let i = 0; i < n; i++) m.quad('ice', P(i, step(i, l + 1), -t(i) * (l + 1) / lay), P(i + 1, step(i + 1, l + 1), -t(i + 1) * (l + 1) / lay), P(i + 1, step(i + 1, l), -t(i + 1) * l / lay), P(i, step(i, l), -t(i) * l / lay), { tint: 1.25 - 0.35 * l / lay, uv: [[i, l + 1], [i + 1, l + 1], [i + 1, l], [i, l]].map(([a, b]) => [(a / n * size * 3.6 + id * 0.37) / 2, (b / lay * th + id * 0.21) / 2]) as [V2, V2, V2, V2] }); { const q = m.part(snow ? 'snow' : 'ice'), k = m.vert(q, [0, 0, 0], [0, 1, 0], [x / 2, z / 2], snow ? 0.9 : 1.2); for (let i = 0; i <= n; i++) { const e = P(i, step(i, 0), 0); m.vert(q, e, [0, 1, 0], [(x + e[0]) / 2, (z + e[2]) / 2], snow ? 0.9 : 1.2); } for (let i = 1; i <= n; i++) q.idx.push(k, k + i, k + i + 1); }
      if (snow) { const H = 0.035 + th * 0.35 + size * 0.03, rings = far ? 2 : 5, q = m.part('snow'), base = q.pos.length / 3, top = (i: number, k: number): V3 => { const f = 1 - k / rings, g = 0.985 - 0.13 * R(id * 13 + (i % n), 60) * (k === rings ? 1 : 0.4); return P(i, f === 1 && !k ? 0 : (k / rings) * g, H * Math.sqrt(1 - (k / rings) ** 3) * (0.8 + 0.4 * vn(Math.cos(A[i % n]) * k * 0.6 + id, Math.sin(A[i % n]) * k * 0.6, 63)) - (k === rings ? 0.012 : 0)); };
        for (let k = 0; k <= rings; k++) for (let i = 0; i <= n; i++) { const p = top(i, k), u = Math.min(1, (k / rings) ** 4 * 1.2), a = A[i % n]; m.vert(q, p, [Math.cos(a) * u, 1 - u * 0.6, -Math.sin(a) * u], [(x + p[0]) / 3, (z + p[2]) / 3]); }
        for (let k = 0; k < rings; k++) for (let i = 0; i < n; i++) { const a = base + k * (n + 1) + i, b = a + n + 1; q.idx.push(a, b, b + 1, a, b + 1, a + 1); } } }); };
  const floe = (x: number, y: number, z: number, size: number, th: number, rot: V3, id: number, snow: boolean) => { if (into) { slab(x, y, z, size, th, rot, id, snow || R(id, 44) < 0.7); return; } const n = 5 + Math.floor(R(id, 31) * 3), top: V3[] = [], bot: V3[] = [], cap: V3[] = []; let a = R(id, 32) * 6; const st = 0.75 + R(id, 33) * 0.6, lean = (R(id, 34) - 0.5) * 0.9;
    for (let k = 0; k < n; k++) { a += 6.283 / n * (0.62 + R(id * 9 + k, 35) * 0.76) ; const r = size * (0.36 + R(id * 9 + k, 36) * 0.3), X = Math.cos(a) * r * st, Z = -Math.sin(a) * r / st, t = th * (1 + lean * Math.cos(a)); top.push([X, 0, Z]); bot.push([X * (0.86 + R(id * 9 + k, 37) * 0.24), -t, Z * (0.86 + R(id * 9 + k, 38) * 0.24)]); cap.push([X * 0.84, 0.03 + th * 0.35, Z * 0.84]); }
    m.at([x, y, z], rot, () => { m.poly('ice_b', top, { tint: 1.25 }); for (let k = 0; k < n; k++) { const q = (k + 1) % n; m.quad('ice_b', bot[k], bot[q], top[q], top[k], { tint: 0.95 + R(id + k, 39) * 0.5 }); if (snow) m.quad('snow', top[k].map((v, j) => (j === 1 ? 0.004 : v * 0.97)) as V3, top[q].map((v, j) => (j === 1 ? 0.004 : v * 0.97)) as V3, cap[q], cap[k]); } if (snow) m.poly('snow', cap); }); };
  for (let i = 0; i < NC; i++) { const w = wet(i); if (w < 0.3) continue; const [x, z] = RIM[i], [a, b] = DIR[i], heap = sm(0.3, 0.72, vn(i * 0.09, 2, 12)); for (let k = 0; k < 6; k++) { const id = i * 6 + k, h = R(id), q = R(id, 5), big = k === 0 && h < 0.2 + heap * 0.55, mid = k === 1 || k === 2; if (!big && (mid ? h > 0.22 + heap * 0.6 : h > 0.4 + heap * 0.35)) continue;
      if (into && (k > 3 || (!big && h > 0.1 + heap * 0.45))) continue; // the realistic picture: fewer, pushed up along one line where the lake has cracked
      const o = into ? 2.6 + 2.8 * vn(i * 0.07, 7, 8) + (R(id, 6) - 0.5) * (big ? 0.8 : mid ? 1.8 : 3.4) : big ? 0.9 + R(id, 6) * (1.2 + heap * 1.5) : mid ? 0.7 + R(id, 6) * (2 + heap * 2) : 0.6 + R(id, 6) ** 2 * 15, wat = lead(i, o) > 0.5, out = sm(3, 14, o), lies = surface(x + a * o, z + b * o), y = wat ? -0.02 : into && lies < 0.9 ? 0.01 + lies * (1 - sm(0, 14, o)) * sm(0, 5, o) /* the wind has swept the realistic lake, as in tools/hd-land/m5.py */ : Math.max(0.02, lies), size = (big ? 0.9 + q * 1.1 : mid ? 0.45 + q * 0.5 : 0.14 + q * 0.3) * (wat ? 0.8 : 1), up = !wat && (big || mid) && R(id, 8) < 0.16 + heap * 0.14, tilt = wat ? 0.06 : up ? 0 : (0.25 + heap * 0.75) * (1 - out), th = (big ? 0.16 : 0.09) + R(id, 12) * (big ? 0.24 : 0.12);
      floe(x + a * o, y + (wat ? 0.04 : into ? (up ? size * 0.10 : th * 0.45 + tilt * size * 0.10) : up ? size * 0.18 : 0.02 + tilt * size * 0.16 + th * 0.3), z + b * o, size, th, up ? [into ? 0.35 + R(id, 7) * 0.45 : 1.05 + R(id, 7) * 0.45, h * 6, (R(id, 9) - 0.5) * 0.5] : [(R(id, 7) - 0.5) * tilt, h * 6, (R(id, 9) - 0.5) * tilt], id, !up && (big || (mid && q > 0.35))); } }
  // the mast of the cable car on its rock in the lake, and the cable running on
  { const [x, , z] = MAST, y = 6.0; if (!into) m.at([x, -0.3, z], [0, 0.4, 0], () => props.rock(m, { s: 7, h: 0.35, seed: 4, collide: false })); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.tube('painted_metal_green', [[x + a * 1.1, 0.6, z + b * 1.1], [x + a * 0.35, y + 0.6, z + b * 0.35]], 0.09, { seg: into ? 8 : 4 }); for (const h of [1.8, 3.4, 5]) { const w = 1.1 - 0.75 * (h - 0.6) / 6; for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.tube('painted_metal_green', [[x + a * w, h, z + b * w], [x + c * w, h + 0.0, z + d * w]], 0.05, { seg: into ? 6 : 4 }); if (into) { const h2 = h + 1.6, w2 = 1.1 - 0.75 * (h2 - 0.6) / 6; if (h2 < 6.7) for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, 1, 1, -1], [1, 1, -1, 1], [-1, -1, -1, 1]]) m.tube('painted_metal_green', [[x + a * w, h, z + b * w], [x + c * w2, h2, z + d * w2]], 0.032, { seg: 6 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box('painted_metal_green', [0.24, 0.2, 0.24], [x + a * w, h, z + b * w], { bevel: 0.02 }); } } m.box('hull_black', [3.6, 0.25, 0.5], [x, y - 0.05, z]); m.box('snow', [3.6, 0.12, 0.5], [x, y + 0.14, z]); m.box(into ? 'candle_wax#glow3' : 'lamp_on', [0.16, 0.2, 0.16], [x, y + 0.8, z]); lamp(x, y + 0.8, z, 1.1, 0.5);
    const top = surface(LOWER[0], LOWER[2]) + 9.4; for (const q of [-1.3, 1.3]) { const P: V3[] = [[44.65 + q, 7, 70]]; for (let i = 0; i <= 18; i++) { const u = i / 18; P.push([mix(x + q, LOWER[0] + q, u), mix(y + 0.1, top, u) - 4 * 2.2 * u * (1 - u), mix(z, LOWER[2] - 5, u)]); } m.tube('hull_black', P, 0.05, { seg: 3 }); } }
  // houses: box, steep snowed roof, lit windows
  const house = (x: number, z: number, a: number, w: number, d: number, h: number, i: number, mk = 'castle_wood_c') => { if (out_(x, z)) return; const y = Math.min(surface(x - w / 2, z), surface(x + w / 2, z), surface(x, z - d / 2)) - 0.3; m.at([x, y, z], [0, a, 0], () => { m.box({ all: mk, py: 'snow' }, [w, h, d], [0, h / 2, 0], { tint: 0.8 }); const r = w * 0.48, o = 0.7; for (const s of [-1, 1]) { const A: V3 = [s * (w / 2 + o), h - 0.35, d / 2 + o], B: V3 = [0, h + r, d / 2 + o], C: V3 = [0, h + r, -d / 2 - o], D: V3 = [s * (w / 2 + o), h - 0.35, -d / 2 - o]; if (s > 0) m.quad('snow', A, D, C, B); else m.quad('snow', D, A, B, C); } for (const s of [-1, 1]) { const A: V3 = [-w / 2, h, s * d / 2], B: V3 = [w / 2, h, s * d / 2], C: V3 = [0, h + r, s * d / 2]; if (s > 0) m.tri(mk, A, B, C, { tint: 0.8 }); else m.tri(mk, B, A, C, { tint: 0.8 }); }
      m.box('castle_stone_c', [0.7, 1.8, 0.7], [w * 0.22, h + r * 0.75, 0]); for (let k = 0; k < 4; k++) if (R(i * 7 + k, 13) < 0.55) { const X = (k % 2 ? 1 : -1) * w * 0.24, Y = k < 2 ? 1.5 : 3.6; if (Y + 0.6 > h) continue; m.quad(into ? 'candle_wax#glow3' : 'lamp_on', [X + 0.5, Y - 0.55, -d / 2 - 0.05], [X - 0.5, Y - 0.55, -d / 2 - 0.05], [X - 0.5, Y + 0.55, -d / 2 - 0.05], [X + 0.5, Y + 0.55, -d / 2 - 0.05]); } }); if (R(i, 17) < 0.75) lamp(x - Math.sin(a) * (d / 2 + 0.6), y + 2, z - Math.cos(a) * (d / 2 + 0.6), 6.5, 0.9); };
  for (let i = 0; i < 17; i++) { const a = R(i, 21) * 6.28, q = 10 + R(i, 22) * 44, x = VILLAGE[0] + Math.cos(a) * q * 1.25, z = VILLAGE[2] + Math.sin(a) * q * 0.55; if (shore(x, z) < 7 || Math.hypot(x - LOWER[0], z - LOWER[2]) < 14) continue; house(x, z, (R(i, 23) - 0.5) * 1.3, 7 + R(i, 24) * 3, 9 + R(i, 25) * 4, 4.6 + R(i, 26) * 1.4, i, i % 3 ? 'castle_wood_c' : 'castle_stone_c'); }
  house(LOWER[0], LOWER[2], 0, 9, 12, 9, 40, 'castle_wood_c'); lamp(LOWER[0], surface(LOWER[0], LOWER[2]) + 9, LOWER[2] - 7, 7); // the lower station
  if (!into) { const x = VILLAGE[0] + 8, z = VILLAGE[2] + 4, y = surface(x, z) - 0.3; house(x + 8, z + 2, 1.4, 8, 15, 6.5, 41, 'castle_stone_c'); m.box('castle_stone_c', [4.4, 17, 4.4], [x, y + 8.5, z]); m.lathe('hull_black', [[3.3, 17], [1.5, 20], [0.02, 30]], [x, y, z], { seg: 4, flat: true }); lamp(x, y + 13, z - 2.6, 3.5, 0.6); }
  for (const [x, z, a] of [[-96, 38, 1.9], [-104, 56, 1.4], [128, 60, -1.2], [-70, -62, 2.6], [104, -66, -2.2]] as number[][]) house(x, z, a, 8, 10, 4.6, Math.round(x) + 200); // lone farms
  return { m, glow };
}
/** cut like a cake, so that what lies behind the camera is left out */
const SECTORS = 6, sector = (x: number, z: number) => Math.min(SECTORS - 1, Math.floor((Math.atan2(z - CZ, x - CX) / 6.2832 + 0.5) * SECTORS));
function trees(scene: THREE.Object3D) {
  type T = { x: number; y: number; z: number; h: number; a: number; q: V3 }; const near: T[][] = [[], []], far: T[] = []; let id = 0;
  const plant = (step: number, lo: number, hi: number, dense: (o: number, x: number, z: number) => number) => { const M = hi + 70; for (let gz = CZ - M; gz < CZ + M; gz += step) for (let gx = CX - M; gx < CX + M; gx += step) { id++; const x = gx + (hash(id, 1, 1) - 0.5) * step * 1.7, z = gz + (hash(id, 2, 1) - 0.5) * step * 1.7, o = outside(x, z); if (o < lo || o >= hi) continue; if (hash(id, 3, 1) > dense(o, x, z) || shore(x, z) < 4 || ditch(x, z) > 0 || offRoad(x, z) < 7 || (z < -36 && z > -66 && x > 14 && x < 33) || Math.hypot((x - VILLAGE[0]) / 1.6, z - VILLAGE[2]) < 30 || Math.hypot(x - LOWER[0], z - LOWER[2]) < 16) continue; const y = surface(x, z); if (y < 0.7 || y > 118) continue; const sl = Math.hypot(surface(x + 3, z) - surface(x - 3, z), surface(x, z + 3) - surface(x, z - 3)) / 6; if (sl > 1.1) continue; const h = (7 + hash(id, 4, 1) * 7) * (o < 40 ? 0.9 : 1.15), s = moonlit(x, y + h * 0.6, z), k = 0.75 + hash(id, 5, 1) * 0.4, e = shade([MOON[0] * 0.5, 0.8, MOON[2] * 0.5], s); (o < 62 ? near[id % 2] : far).push({ x, y: y - 0.25, z, h, a: hash(id, 6, 1) * 6.28, q: [e[0] * k, e[1] * k, e[2] * k] }); } };
  plant(6.5, 1.6, 62, (o, x, z) => mix(0.16, 0.7, sm(2, 45, o)) * sm(0.36, 0.52, wood(x, z) + sm(4, 40, o) * 0.1)); plant(9.2, 62, 300, (o, x, z) => mix(0.95, 0.6, sm(140, 300, o)) * sm(0.38, 0.47, wood(x, z)));
  const put = (list: T[], tall: number, geo: MeshBuilder, card: boolean) => { if (!list.length) return; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), L = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3); list.forEach((t, i) => L.setXYZ(i, ...t.q)); for (const [mk, p] of geo.parts) { const n = p.pos.length / 3, lit = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const y = p.pos[i * 3 + 1] / tall, r = Math.hypot(p.pos[i * 3], p.pos[i * 3 + 2]) / tall, k = 1.45 * (card ? mix(0.55, 1, y) : mix(0.45, 1.05, cl(0, 1, y * 0.55 + r * 2.8))); lit.set([k, k, k, 1], i * 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(p.pos, 3)); g.setAttribute('uv', attr(p.uv, 2)); g.setAttribute('tint', attr(p.tint, 1)); g.setAttribute('lit', attr(lit, 4)); g.setAttribute('ilit', L); g.setIndex(p.idx); const I = new THREE.InstancedMesh(g, mat(mk.split('#')[0], mk.startsWith('bark') ? ['INST'] : ['INST', 'CUT']), list.length); list.forEach((t, i) => I.setMatrixAt(i, M.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(Y, t.a), new THREE.Vector3().setScalar(t.h / tall)))); scene.add(I); } };
  near.forEach((l, i) => { const b = new MeshBuilder(); props.pine_tree(b, { h: 9, kind: i, seed: 11 + i * 7, lod: true, collide: false }); put(l, 9, b, false); }); { const b = new MeshBuilder(); props.pine_far(b, { h: 9, seed: 5 }); for (let k = 0; k < SECTORS; k++) put(far.filter((t) => sector(t.x, t.z) === k), 9, b, true); }
  return [near.reduce((n, l) => n + l.length, 0), far.length];
}

/** Called once when the mission starts. */
export function surround(g: Game) {
  const L = g.level, S = L.scene as THREE.Scene & { world5?: THREE.Group }; if (S.world5) return; const t0 = performance.now(), all = new THREE.Group(); S.world5 = all; all.userData.classicOnly = true;
  // the baked light on the snow along the border
  const rim = new Map<number, number[]>(); S.traverse((o) => { const q = (o as THREE.Mesh).geometry?.attributes, l = q?.light; if (!l || !q.tint || q.position.count !== l.count || (l as THREE.BufferAttribute & { seen?: boolean }).seen) return; (l as THREE.BufferAttribute & { seen?: boolean }).seen = true; for (let i = 0; i < l.count; i++) { const x = q.position.getX(i), z = q.position.getZ(i); if (Math.abs(x - X0) > 0.01 && Math.abs(x - X1) > 0.01 && Math.abs(z - Z0) > 0.01 && Math.abs(z - Z1) > 0.01) continue; if (q.normal.getY(i) < 0.5) continue; const k = Math.round(x) * 1000 + Math.round(z), e = rim.get(k) ?? [0, 0, 0, 0]; e[0] += l.getX(i) * 2; e[1] += l.getY(i) * 2; e[2] += l.getZ(i) * 2; e[3]++; rim.set(k, e); } });
  all.add(...ground((x, z) => { const e = rim.get(x * 1000 + z); return e ? [e[0] / e[3], e[1] / e[3], e[2] / e[3]] : null; }));
  const n = trees(all), { m, glow } = things();
  for (const [mk, p] of m.parts) { const c = p.pos.length / 3, lit = new Float32Array(c * 4), on = mk === 'lamp_on'; for (let i = 0; i < c; i++) { const P: V3 = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]], N: V3 = [p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]]; lit.set(on ? [2.2, 1.5, 0.72, 0.15] : [...shade(N, moonlit(P[0] + N[0] * 0.2, P[1] + 0.3, P[2] + N[2] * 0.2)), 1], i * 4); } const q = new THREE.BufferGeometry(); q.setAttribute('position', attr(p.pos, 3)); q.setAttribute('uv', attr(p.uv, 2)); q.setAttribute('tint', attr(p.tint, 1)); q.setAttribute('lit', attr(lit, 4)); q.setIndex(p.idx); all.add(new THREE.Mesh(q, mat(on ? 'snow' : mk.split('#')[0]))); }
  for (const [mk, p] of glow.parts) { const c = p.pos.length / 3, lit = new Float32Array(c * 4); for (let i = 0; i < c; i++) lit.set([1.5, 0.9, 0.38, 1], i * 4); const q = new THREE.BufferGeometry(); q.setAttribute('position', attr(p.pos, 3)); q.setAttribute('uv', attr(p.uv, 2)); q.setAttribute('tint', attr(p.tint, 1)); q.setAttribute('lit', attr(lit, 4)); q.setIndex(p.idx); const o = new THREE.Mesh(q, mat(mk, ['ADD'])); o.renderOrder = 2; all.add(o); }
  // open water under the broken edge
  { const P: number[] = [], I: number[] = []; for (const [a, b, c, d] of [[X0 - 15, Z1, X1 + 15, Z1 + 15], [X0 - 15, 25, X0, Z1], [X1, 25, X1 + 15, Z1]]) { const v = P.length / 3; P.push(a, -0.06, b, c, -0.06, b, c, -0.06, d, a, -0.06, d); I.push(v, v + 3, v + 2, v, v + 2, v + 1); } const c = P.length / 3, q = new THREE.BufferGeometry(); q.setAttribute('position', attr(P, 3)); q.setAttribute('uv', attr(new Float32Array(c * 2).map((_, i) => P[(i >> 1) * 3 + (i & 1 ? 2 : 0)] / 5), 2)); q.setAttribute('tint', attr(new Float32Array(c).fill(1), 1)); q.setAttribute('lit', attr(Array.from({ length: c }, () => [0.07, 0.09, 0.12, 1]).flat(), 4)); q.setIndex(I); all.add(new THREE.Mesh(q, mat('ice_b'))); }
  let tris = 0; all.traverse((o) => { if (!o.renderOrder) o.renderOrder = 1; /* after the castle, which hides much of it */ const q = o as THREE.InstancedMesh; if (q.isMesh) tris += q.geometry.index!.count / 3 * (q.isInstancedMesh ? q.count : 1); }); S.add(all); all.updateMatrixWorld(true); all.traverse((o) => { o.matrixAutoUpdate = false; });
  console.info(`surroundings: ${all.children.length} meshes, ${tris} triangles, trees ${n}, rim ${rim.size}, ${(performance.now() - t0).toFixed(0)} ms`);
}
