import * as THREE from 'three';
import { texture, isAlpha } from './assets';

export const MAX_SPOTS = 3, MAX_CASTS = 3;

/** Uniforms shared by every material: one object, updated once a frame. */
export const G = {
  uTime: { value: 0 },
  uSnap: { value: new THREE.Vector2(640, 360) }, // vertex grid; 0 disables
  uSnapWorld: { value: 0 }, // walls hold still unless the coarse look is chosen: snapping opens hairline cracks between them
  uBend: { value: new THREE.Vector4(0, 0, 0, 0) }, // a long straight thing drawn in a curve: how much, round which x, straight for how many metres; 0 = off. The picture only
  uAffine: { value: 0.25 },
  uFogColor: { value: new THREE.Color(0.05, 0.06, 0.08) },
  uFog: { value: new THREE.Vector3(8, 60, 1) }, // near, far, max amount
  uFlash: { value: new THREE.Color(0, 0, 0) }, // animated light layer (lightning, fire, siren)
  uSpotPos: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Vector3()) },
  uSpotDir: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Vector3(0, -1, 0)) },
  uSpotCol: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Color(0, 0, 0)) },
  uSpotCone: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Vector3(0.9, 0.97, 18)) }, // cos outer, cos inner, range
  uSpotMat: { value: Array.from({ length: MAX_SPOTS }, () => new THREE.Matrix4()) },
  uSpotMap0: { value: null as THREE.Texture | null },
  uSpotMap1: { value: null as THREE.Texture | null },
  uSpotMap2: { value: null as THREE.Texture | null },
  uPointPos: { value: new THREE.Vector3() }, // muzzle flash and the like: one short unshadowed light
  uPointCol: { value: new THREE.Color(0, 0, 0) },
  uPointRange: { value: 6 },
  /** 1: the point light is the eye getting used to the dark (Game.used), no lamp; bare metal shows its own colour in it. Only the realistic picture asks. */ uPointEye: { value: 0 },
  // cast shadows of people: one lamp and one person per slot, darkening the baked light that lamp contributes
  uCastPos: { value: Array.from({ length: MAX_CASTS }, () => new THREE.Vector3()) },
  uCastPow: { value: Array.from({ length: MAX_CASTS }, () => new THREE.Vector2(0, 1)) }, // lamp power (0 = off), range
  uCastMat: { value: Array.from({ length: MAX_CASTS }, () => new THREE.Matrix4()) },
  uCastMap0: { value: null as THREE.Texture | null },
  uCastMap1: { value: null as THREE.Texture | null },
  uCastMap2: { value: null as THREE.Texture | null },
};

const vert = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
uniform vec2 uSnap; uniform float uTime; uniform float uSnapWorld; uniform vec4 uBend;
uniform vec2 uScroll;
#if defined(LM)
attribute vec2 lmuv; attribute float tint; varying vec2 vLm;
#elif defined(VC)
attribute vec4 light; attribute float tint;
#else
attribute float tint;
#endif
#ifdef WET
attribute vec3 kdir; attribute vec3 kcol; varying vec3 vKd; varying vec3 vKc;
#endif
#ifdef WOUND
varying vec3 vR;
#endif
varying vec4 vLight; varying vec3 vAff; varying vec2 vUvP; varying vec3 vW; varying vec3 vN; varying float vTint;
void main(){
  vec3 objectNormal = normal;
  vec3 transformed = position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef USE_INSTANCING
    transformed = (instanceMatrix * vec4(transformed,1.)).xyz;
    objectNormal = mat3(instanceMatrix) * objectNormal;
  #endif
  vec4 w = modelMatrix * vec4(transformed,1.);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal);
  if (uBend.x != 0.) { float far = max(0., abs(w.x - uBend.y) - uBend.z); w.z += uBend.x * far * far; }
  vec4 c = projectionMatrix * viewMatrix * w;
  #ifdef STILL
    // lies on something and is looked at closely: no snapping, and its depth 2 cm nearer, because the furniture under it does snap and would come through
    vec4 nearer = projectionMatrix * (viewMatrix * w + vec4(0., 0., .02, 0.)); if (nearer.w > .05) c.z = nearer.z / nearer.w * c.w;
  #endif
  #ifdef PROUD
    // a window's glass or a shutter laid a finger's breadth before its wall: both snap, each in its own way, and shards of wall came through. Its depth is 7 cm nearer
    { vec4 nearer = projectionMatrix * (viewMatrix * w + vec4(0., 0., .07, 0.)); if (nearer.w > .05) c.z = nearer.z / nearer.w * c.w; }
  #endif
  #ifdef STILL
  #elif defined(LM)
  if (uSnapWorld > .5 && uSnap.x > 0. && c.w > 0.) {
  #else
  if (uSnap.x > 0. && c.w > 0.) {
  #endif
  #ifndef STILL
    // snap to the internal pixel grid; relax with distance to the near plane so close walls do not swim
    vec2 g = uSnap * .5; vec2 n = c.xy / c.w;
    vec2 s = floor(n * g + .5) / g;
    c.xy = mix(n, s, clamp(c.w * .8, 0., 1.)) * c.w;
  }
  #endif
  gl_Position = c;
  vec2 u = uv + uScroll * uTime;
  vUvP = u; vAff = vec3(u * c.w, c.w);
  vTint = tint <= 0. ? 1. : tint;
  vLight = vec4(0.);
  #ifdef WET
    vKd = kdir; vKc = kcol;
  #endif
  #ifdef WOUND
    vR = position;
  #endif
  #if defined(LM)
    vLm = lmuv;
  #elif defined(VC)
    vLight = light;
  #endif
}`;

const frag = /* glsl */`
precision highp float;
uniform sampler2D map; uniform float uAffine; uniform vec3 uFogColor; uniform vec3 uFog; uniform vec3 uColor; uniform float uOpacity;
uniform vec3 uFlash; uniform float uGlow; uniform float uSoft; uniform float uSpec; uniform float uWet;
#ifdef LM
uniform sampler2D uLightmap; varying vec2 vLm;
#endif
uniform vec3 uAmb; uniform vec3 uKeyCol; uniform vec3 uKeyDir; uniform float uAmbFlash;
uniform vec3 uSpotPos[${MAX_SPOTS}]; uniform vec3 uSpotDir[${MAX_SPOTS}]; uniform vec3 uSpotCol[${MAX_SPOTS}]; uniform vec3 uSpotCone[${MAX_SPOTS}]; uniform mat4 uSpotMat[${MAX_SPOTS}];
uniform sampler2D uSpotMap0; uniform sampler2D uSpotMap1; uniform sampler2D uSpotMap2;
uniform vec3 uPointPos; uniform vec3 uPointCol; uniform float uPointRange;
varying vec4 vLight; varying vec3 vAff; varying vec2 vUvP; varying vec3 vW; varying vec3 vN; varying float vTint;
float sh(sampler2D m, vec4 p){ vec3 q = p.xyz / p.w * .5 + .5; if (q.x<0.||q.x>1.||q.y<0.||q.y>1.||p.w<0.) return 0.; return texture2D(m, q.xy).r + .0004 < q.z ? 0. : 1.; }
vec3 spot(int i, vec3 n, float s){
  vec3 d = vW - uSpotPos[i]; float L = length(d); d /= max(L, .001);
  float c = smoothstep(uSpotCone[i].x, uSpotCone[i].y, dot(d, uSpotDir[i]));
  float f = 1. - clamp(L / uSpotCone[i].z, 0., 1.);
  float nl = max(dot(n, -d), 0.);
  return uSpotCol[i] * c * f * f * (nl * .85 + .15) * s;
}
uniform vec3 uCastPos[${MAX_CASTS}]; uniform vec2 uCastPow[${MAX_CASTS}]; uniform mat4 uCastMat[${MAX_CASTS}];
uniform sampler2D uCastMap0; uniform sampler2D uCastMap1; uniform sampler2D uCastMap2;
float cs(sampler2D m, vec4 p){ if (p.w < 0.) return 0.; vec3 q = p.xyz / p.w * .5 + .5; if (q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 0.; vec2 e = vec2(1./160.); float s = 0.; for (int i = 0; i < 4; i++) s += step(texture2D(m, q.xy + e * (vec2(float(i&1), float(i>>1)) - .5)).r + .0005, q.z); return s * .25; }
// how much of the light here comes from that lamp
float castSh(int i, vec3 n, float have, float s){ if (s <= 0.) return 0.; vec3 d = uCastPos[i] - vW; float L2 = dot(d, d); float e = uCastPow[i].x * max(dot(n, d) / sqrt(L2), 0.) / (L2 + .12); float mine = pow(e, .4545); return s * clamp(mine / max(have, .02), 0., .82); }
#ifdef WET
varying vec3 vKd; varying vec3 vKc;
#endif
#ifdef WOUND
uniform vec4 uWound[8]; varying vec3 vR;
float wh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float wn(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(mix(wh(i), wh(i + vec3(1,0,0)), f.x), mix(wh(i + vec3(0,1,0)), wh(i + vec3(1,1,0)), f.x), f.y), mix(mix(wh(i + vec3(0,0,1)), wh(i + vec3(1,0,1)), f.x), mix(wh(i + vec3(0,1,1)), wh(i + vec3(1,1,1)), f.x), f.y), f.z); }
// blood in the clothes: x how soaked, y the hole itself. A wound is a point on the resting body, and in w the way the cloth faces there (whole numbers) and how far it has spread (metres). It creeps along threads and runs down
vec2 wounded(vec3 p){
  vec2 s = vec2(0.); if (uWound[0].w <= 0.) return s; float g = (wn(p * 46.) - .5) * .9 + (wn(p * 150.) - .5) * .45;
  for (int i = 0; i < 8; i++) { vec4 w = uWound[i]; if (w.w <= 0.) break; float k = floor(w.w), r = w.w - k, a = mod(k, 32.) * .19635, b = (floor(k / 32.) / 7. - .5) * 3.14159; vec3 d = p - w.xyz; if (dot(d, d) > .09) continue; vec3 n = vec3(sin(a) * cos(b), sin(b), cos(a) * cos(b)); d -= n * dot(d, n) * .6; d.y *= d.y < 0. ? .62 : 1.12; float l = length(d); s = max(s, vec2(smoothstep(r * 1.08, r * .80, l + g * r * .55), smoothstep(.0085, .0055, l + g * .003))); }
  return s;
}
#endif
void main(){
  // the old wobble of textures, but not close by: a triangle that reaches behind the eye would turn the wall into a whirlpool
  vec2 u = mix(vUvP, vAff.xy / vAff.z, uAffine * smoothstep(1.2, 3.5, 1. / gl_FragCoord.w));
  vec4 t = texture2D(map, u);
  #ifdef CUT
    if (t.a < .5) discard;
  #endif
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  #ifdef WOUND
    vec2 wd = wounded(vR); t.rgb = mix(t.rgb, t.rgb * vec3(.32, .045, .04) + vec3(.034, .0035, .003), wd.x * .95) * (1. - .7 * wd.y);
  #endif
  vec3 L;
  #if defined(LM)
    vec4 l = texture2D(uLightmap, vLm); L = l.rgb * 2. + uFlash * l.a * 2.;
  #elif defined(VC)
    L = vLight.rgb * 2. + uFlash * vLight.a * 2.;
  #else
    float k = dot(n, uKeyDir);
    L = uAmb * (.72 + .28 * n.y) + uKeyCol * pow(k * .5 + .5, 1.8) + uFlash * uAmbFlash * (.6 + .4 * n.y);
  #endif
  #if defined(LM) || defined(VC)
    float have = dot(L, vec3(.3,.59,.11)), sd = 0.;
    if (uCastPow[0].x > 0.) sd = max(sd, castSh(0, n, have, cs(uCastMap0, uCastMat[0] * vec4(vW, 1.))));
    if (uCastPow[1].x > 0.) sd = max(sd, castSh(1, n, have, cs(uCastMap1, uCastMat[1] * vec4(vW, 1.))));
    if (uCastPow[2].x > 0.) sd = max(sd, castSh(2, n, have, cs(uCastMap2, uCastMat[2] * vec4(vW, 1.))));
    L *= 1. - sd;
  #endif
  if (uSpotCol[0].r > 0.) L += spot(0, n, sh(uSpotMap0, uSpotMat[0] * vec4(vW + n * .03, 1.)));
  if (uSpotCol[1].r > 0.) L += spot(1, n, sh(uSpotMap1, uSpotMat[1] * vec4(vW + n * .03, 1.)));
  if (uSpotCol[2].r > 0.) L += spot(2, n, sh(uSpotMap2, uSpotMat[2] * vec4(vW + n * .03, 1.)));
  if (uPointCol.r > 0.) { vec3 d = uPointPos - vW; float D = length(d); float f = 1. - clamp(D / uPointRange, 0., 1.); L += uPointCol * f * f * (max(dot(n, d / max(D,.01)), 0.) * .8 + .2); }
  L = mix(L, vec3(1.), uGlow); L /= 1. + uSoft * dot(L, vec3(.3, .59, .11)); // bright metal close under a lamp keeps its form
  vec3 col = t.rgb * uColor * vTint * min(L, vec3(2.2));
  #ifdef SPEC
    vec3 V = normalize(cameraPosition - vW);
    float fr = pow(1. - max(dot(n, V), 0.), 3.);
    #if defined(LM) || defined(VC)
      col += L * uSpec * fr * (t.g * .8 + .2);
      { // lacquer and polished stone mirror a room that is not there: soft bright patches that slide as one walks by, as strong as the light on the spot
        vec3 R = reflect(-V, n); float m = smoothstep(.15, .95, .5 + .5 * sin(R.x * 6.3 + R.y * 2.1) * sin(R.z * 5.1 - R.y * 1.7)) * smoothstep(-.35, .6, R.y);
        col += L * uSpec * smoothstep(.3, .6, uSpec) * (.05 + .3 * m) * (t.g * .5 + .5); }
    #else
      vec3 H = normalize(V + uKeyDir);
      float own = 1. - min(uSoft * 2., 1.) * .84 * smoothstep(.5, .9, dot(n, V)); // a face turned to the eye would mirror him who looks, not a lamp behind him
      col += (uKeyCol + uAmb * .4) * uSpec * (pow(max(dot(n, H), 0.), 24.) * (t.g + .25) * 1.6 * own + fr * .35);
      if (uSoft > 0. && t.r > .82 && t.r - t.b > .45) col = max(col, t.rgb * .95); // the bead of the front sight has a little light of its own
    #endif
  #endif
  #ifdef WET
  { // fluid stands a little proud and throws back what light there is: a lamp as a glint, the room at a slant
    vec3 V = normalize(cameraPosition - vW), px = dFdx(vW), py = dFdy(vW), r1 = cross(py, n), r2 = cross(n, px); float det = dot(px, r1); vec3 g = sign(det) * (dFdx(t.a) * r1 + dFdy(t.a) * r2) * .0015, b = normalize(abs(det) * n - g + n * 1e-9);
    col += (vKc * (1. - sd) * pow(max(dot(b, normalize(V + vKd)), 0.), 26.) * .30 + L * pow(1. - max(dot(b, V), 0.), 4.) * .40) * uWet;
  }
  #endif
  #ifdef WOUND
  if (wd.x > 0.) { vec3 V = normalize(cameraPosition - vW); col += wd.x * ((uKeyCol + uAmb * .3) * pow(max(dot(n, normalize(V + uKeyDir)), 0.), 22.) * .16 + L * pow(1. - max(dot(n, V), 0.), 4.) * .06); }
  #endif
  float dist = length(vW - cameraPosition);
  float fg = clamp((dist - uFog.x) / (uFog.y - uFog.x), 0., 1.); fg = fg * (2. - fg) * uFog.z;
  #ifdef ADD
    gl_FragColor = vec4(col * t.a * uOpacity * (1. - fg), 1.);
  #else
    col = mix(col, uFogColor, fg);
    #ifdef BLEND
      gl_FragColor = vec4(col, t.a * uOpacity);
    #else
      gl_FragColor = vec4(col, 1.);
    #endif
  #endif
}`;

export interface PsOpts {
  tex: string | THREE.Texture;
  /** lightmap and vertex are baked level geometry; dynamic is lit by the probe grid (see `setProbe`). */
  light?: 'lightmap' | 'vertex' | 'dynamic';
  lightmap?: THREE.Texture;
  color?: THREE.ColorRepresentation;
  glow?: number; // 0 lit .. 1 full bright
  spec?: number; // cheap sheen for metal, wet floors
  cut?: boolean; blend?: boolean; add?: boolean; double?: boolean; opacity?: number;
  scroll?: [number, number]; affine?: number; depthWrite?: boolean;
  /** a film of fluid that shines; its shape needs `kdir` and `kcol` (src/blood.ts) */ wet?: number; /** stains on a person, see src/actors/charWounds.ts */ wounds?: THREE.Vector4[];
}

export type PsMaterial = THREE.ShaderMaterial;
/** How a material was asked for: the realistic view builds its twin from this. */
export interface PsInfo extends PsOpts { key?: string; cut: boolean }

/** Pictures of glass and shutters that lie flat before a wall (classic picture only). */
const PROUD = new Set(['canal_window', 'canal_window_lit', 'canal_shutter', 'water_gate']);
export function psMaterial(o: PsOpts): PsMaterial {
  const defines: Record<string, string> = {};
  if (o.light === 'lightmap') defines.LM = ''; else if (o.light === 'vertex') defines.VC = '';
  const cut = o.cut ?? (!o.blend && !o.add && typeof o.tex === 'string' && isAlpha(o.tex));
  if (cut) defines.CUT = '';
  if (o.blend) defines.BLEND = '';
  if (o.add) defines.ADD = '';
  if (typeof o.tex === 'string' && PROUD.has(o.tex)) defines.PROUD = '';
  if (o.spec) defines.SPEC = ''; if (o.wet) defines.WET = ''; if (o.wounds) defines.WOUND = '';
  const m = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, defines,
    uniforms: {
      ...G,
      ...(o.affine !== undefined ? { uAffine: { value: o.affine } } : {}),
      map: { value: typeof o.tex === 'string' ? texture(o.tex) : o.tex },
      uLightmap: { value: o.lightmap ?? null },
      uColor: { value: new THREE.Color(o.color ?? 0xffffff) },
      uOpacity: { value: o.opacity ?? 1 }, uGlow: { value: o.glow ?? 0 }, uSoft: { value: 0 }, uSpec: { value: o.spec ?? 0 }, ...(o.wet ? { uWet: { value: o.wet } } : {}), ...(o.wounds ? { uWound: { value: o.wounds } } : {}),
      uScroll: { value: new THREE.Vector2(...(o.scroll ?? [0, 0])) },
      uAmb: { value: new THREE.Color(0.5, 0.5, 0.5) }, uKeyCol: { value: new THREE.Color(0.5, 0.5, 0.5) },
      uKeyDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() }, uAmbFlash: { value: 0 },
    },
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!(o.blend || o.add), blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: o.depthWrite ?? !(o.blend || o.add),
  });
  // three copies userData through JSON, which would turn a drawn picture in here into a dead object: so it is hidden from that and handed to copies as it is
  const ps = { ...o, cut } satisfies PsInfo, keep = (q: THREE.ShaderMaterial) => { Object.defineProperty(q.userData, 'ps', { value: ps, writable: true, configurable: true }); q.clone = () => keep(THREE.ShaderMaterial.prototype.clone.call(q) as THREE.ShaderMaterial); return q; }; keep(m);
  // ShaderMaterial clones nothing here, so shared uniforms stay shared
  return m;
}

/** For small things lying on furniture that the player looks at closely or picks up: they do not take part in the vertex snapping of the classic picture. */
export function holdStill<T extends THREE.Object3D>(g: T): T { g.traverse((o) => { const m = (o as THREE.Mesh).material as PsMaterial | undefined; if (m?.defines) { m.defines.STILL = ''; m.needsUpdate = true; } }); return g; }

/** 'tex#glow#two' style key to material. */
export function materialFromKey(key: string, light: PsOpts['light'], lightmap?: THREE.Texture): PsMaterial {
  const [tex, ...fl] = key.split('#');
  const num = (p: string) => { const f = fl.find((q) => q.startsWith(p)); return f ? (f.length > p.length ? parseFloat(f.slice(p.length)) : 1) : undefined; };
  return psMaterial({
    tex, light, lightmap, glow: num('glow'), blend: fl.includes('blend'), add: fl.includes('add'), double: fl.includes('two') || isAlpha(tex),
    spec: num('spec'), opacity: num('op'),
  });
}

export interface Probe { amb: THREE.Color; key: THREE.Color; dir: THREE.Vector3; flash: number }
/** Light a dynamic object (all its materials) from a probe sample. */
export function setProbe(mats: Iterable<PsMaterial>, p: Probe) {
  for (const m of mats) {
    m.uniforms.uAmb.value.copy(p.amb); m.uniforms.uKeyCol.value.copy(p.key); m.uniforms.uKeyDir.value.copy(p.dir); m.uniforms.uAmbFlash.value = p.flash;
  }
}
