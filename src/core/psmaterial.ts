import * as THREE from 'three';
import { texture, isAlpha } from './assets';

export const MAX_SPOTS = 3, MAX_CASTS = 3;

/** Uniforms shared by every material: one object, updated once a frame. */
export const G = {
  uTime: { value: 0 },
  uSnap: { value: new THREE.Vector2(640, 360) }, // vertex grid; 0 disables
  uSnapWorld: { value: 0 }, // walls hold still unless the coarse look is chosen: snapping opens hairline cracks between them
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
uniform vec2 uSnap; uniform float uTime; uniform float uSnapWorld;
uniform vec2 uScroll;
#if defined(LM)
attribute vec2 lmuv; attribute float tint; varying vec2 vLm;
#elif defined(VC)
attribute vec4 light; attribute float tint;
#else
attribute float tint;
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
  vec4 c = projectionMatrix * viewMatrix * w;
  #ifdef STILL
    // lies on something and is looked at closely: no snapping, and its depth 2 cm nearer, because the furniture under it does snap and would come through
    vec4 nearer = projectionMatrix * (viewMatrix * w + vec4(0., 0., .02, 0.)); if (nearer.w > .05) c.z = nearer.z / nearer.w * c.w;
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
  #if defined(LM)
    vLm = lmuv;
  #elif defined(VC)
    vLight = light;
  #endif
}`;

const frag = /* glsl */`
precision highp float;
uniform sampler2D map; uniform float uAffine; uniform vec3 uFogColor; uniform vec3 uFog; uniform vec3 uColor; uniform float uOpacity;
uniform vec3 uFlash; uniform float uGlow; uniform float uSpec;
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
void main(){
  vec2 u = mix(vUvP, vAff.xy / vAff.z, uAffine);
  vec4 t = texture2D(map, u);
  #ifdef CUT
    if (t.a < .5) discard;
  #endif
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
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
  L = mix(L, vec3(1.), uGlow);
  vec3 col = t.rgb * uColor * vTint * min(L, vec3(2.2));
  #ifdef SPEC
    vec3 V = normalize(cameraPosition - vW);
    float fr = pow(1. - max(dot(n, V), 0.), 3.);
    #if defined(LM) || defined(VC)
      col += L * uSpec * fr * (t.g * .8 + .2);
    #else
      vec3 H = normalize(V + uKeyDir);
      col += (uKeyCol + uAmb * .4) * uSpec * (pow(max(dot(n, H), 0.), 24.) * (t.g + .25) * 1.6 + fr * .35);
    #endif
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
}

export type PsMaterial = THREE.ShaderMaterial;
/** How a material was asked for: the realistic view builds its twin from this. */
export interface PsInfo extends PsOpts { key?: string; cut: boolean }

export function psMaterial(o: PsOpts): PsMaterial {
  const defines: Record<string, string> = {};
  if (o.light === 'lightmap') defines.LM = ''; else if (o.light === 'vertex') defines.VC = '';
  const cut = o.cut ?? (!o.blend && !o.add && typeof o.tex === 'string' && isAlpha(o.tex));
  if (cut) defines.CUT = '';
  if (o.blend) defines.BLEND = '';
  if (o.add) defines.ADD = '';
  if (o.spec) defines.SPEC = '';
  const m = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, defines,
    uniforms: {
      ...G,
      ...(o.affine !== undefined ? { uAffine: { value: o.affine } } : {}),
      map: { value: typeof o.tex === 'string' ? texture(o.tex) : o.tex },
      uLightmap: { value: o.lightmap ?? null },
      uColor: { value: new THREE.Color(o.color ?? 0xffffff) },
      uOpacity: { value: o.opacity ?? 1 }, uGlow: { value: o.glow ?? 0 }, uSpec: { value: o.spec ?? 0 },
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
