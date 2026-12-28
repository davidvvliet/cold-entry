/**
 * The water of the dam: one level inside, the lake, the river. Picture, eyes, swimming, breath.
 * Everything that draws goes through `planes`, so that another renderer can take the same surfaces: height, mesh, whether it is on, and the shared uniforms
 * (waves grow with `uChop`, foam runs along `uFoam`: distance to the nearest wall, 0 to 1 m, in a picture over `uBox`).
 */
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { G, psMaterial } from '../../core/psmaterial';
import { dynBox } from '../../world/physics';
import { DT, type Game } from '../../game';
import { audio } from '../../audio/audio';
import type { LevelBuilder } from '../../world/builder';
import { LAKE_HIGH, LAKE_LOW, LAKE_RATE, MARKS, RATE, RIVER, SHAFT, Y, inApron, inBasin, inLake, inWorks, type Mark } from './plan';

const X0 = -24, X1 = 14.94, Z0 = -3.19, Z1 = 23, RES = 0.1, FW = Math.round((X1 - X0) / RES), FH = Math.round((Z1 - Z0) / RES);
/** Everything in the dam that is water at this height: quads for the surface, and how far every point is from a wall. */
export function slice(b: LevelBuilder, y: number) {
  const xs = new Set<number>([X0, X1]), zs = new Set<number>([Z0, Z1]);
  for (const v of b.vols) if (v.min[1] < y && v.max[1] > y) { for (const x of [v.min[0], v.max[0]]) if (x > X0 && x < X1) xs.add(+x.toFixed(4)); for (const z of [v.min[2], v.max[2]]) if (z > Z0 && z < Z1) zs.add(+z.toFixed(4)); }
  const X = [...xs].sort((p, q) => p - q), Z = [...zs].sort((p, q) => p - q), rects: [number, number, number, number][] = [];
  for (let j = 0; j < Z.length - 1; j++) { let from = -1; for (let i = 0; i < X.length; i++) { const wet = i < X.length - 1 && b.isAir([(X[i] + X[i + 1]) / 2, y, (Z[j] + Z[j + 1]) / 2]); if (wet && from < 0) from = i; if (!wet && from >= 0) { rects.push([X[from], Z[j], X[i], Z[j + 1]]); from = -1; } } }
  const D = new Float32Array(FW * FH); for (const r of rects) { const i0 = Math.max(0, Math.ceil((r[0] - X0) / RES - 0.5)), i1 = Math.min(FW, Math.ceil((r[2] - X0) / RES - 0.5)), j0 = Math.max(0, Math.ceil((r[1] - Z0) / RES - 0.5)), j1 = Math.min(FH, Math.ceil((r[3] - Z0) / RES - 0.5)); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) D[j * FW + i] = 99; }
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= FW || j >= FH ? 0 : D[j * FW + i]);
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) if (D[j * FW + i]) D[j * FW + i] = Math.min(D[j * FW + i], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.41, at(i + 1, j - 1) + 1.41);
  for (let j = FH - 1; j >= 0; j--) for (let i = FW - 1; i >= 0; i--) if (D[j * FW + i]) D[j * FW + i] = Math.min(D[j * FW + i], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.41, at(i - 1, j + 1) + 1.41);
  const px = new Uint8Array(FW * FH); for (let k = 0; k < px.length; k++) px[k] = Math.min(255, D[k] * RES * 255);
  return { rects, px };
}

const vert = `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = textureMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = `uniform sampler2D tDiffuse, uFoam; uniform vec3 color, uLit; uniform vec4 uBox; uniform float uTime, uChop, uMirror, uFoamy, uRain, uMoon; uniform vec3 uFogColor, uFog; uniform vec4 uRing[6]; varying vec4 vR; varying vec3 vW;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float drops(vec2 p){ float a = 0.; for (int k = 0; k < 2; k++) { vec2 q = p * (1.7 + float(k)) + float(k) * 7.3, c = floor(q); float s = h(c + 3.1), t = fract(uTime * (.9 + s * .5) + s * 9.); vec2 o = c + .25 + .5 * vec2(h(c + floor(uTime * (.9 + s * .5) + s * 9.)), h(c.yx + floor(uTime * (.9 + s * .5) + s * 9.))); float d = distance(q, o); a += sin((d - t * .5) * 38.) * smoothstep(.09, .0, abs(d - t * .5)) * (1. - t); } return a * .02; }
float hgt(vec2 p){ float a = n(p * 1.1 + uTime * vec2(.22, .31)) + .6 * n(p * 2.6 - uTime * vec2(.5, .27)) + .28 * n(p * 6.3 + uTime * vec2(.4, -.8)); if (uRain > 0.) a += drops(p) * uRain; for (int i = 0; i < 6; i++) { float d = distance(p, uRing[i].xy), t = uTime - uRing[i].z; if (t < 5.) a += uRing[i].w * sin(d * 9. - t * 14.) * exp(-d * .5 - t * .9) * smoothstep(t * 1.7 + .3, t * 1.7 - .2, d) * 3.; } return a; }
void main(){
  vec2 p = vW.xz; float e = .06, a = hgt(p); vec2 g = vec2(hgt(p + vec2(e, 0.)) - a, hgt(p + vec2(0., e)) - a) / e * uChop;
  vec3 V = cameraPosition - vW; float D = length(V); V /= D; vec3 N = normalize(vec3(-g.x, 1., -g.y)); float fog = smoothstep(uFog.x, uFog.y, D) * uFog.z;
  if (cameraPosition.y < vW.y) { // from below: a bright moving window above, a mirror outside it
    float c = clamp(-dot(V, normalize(vec3(-g.x * 2.2, 1., -g.y * 2.2))), 0., 1.), w = smoothstep(.6, .74, c), sp = pow(clamp(n(p * 3.2 + uTime * .35 + g * 3.) * n(p * 4.7 - uTime * .28) * 2.1, 0., 1.), 3.);
    vec3 k = uLit * vec3(.35, .62, .52) * (.18 + .5 * w + sp * (.4 + w)); gl_FragColor = vec4(mix(k, uFogColor, fog), mix(.97, .28 + .5 * sp, w)); return;
  }
  float fr = .05 + .82 * pow(1. - clamp(dot(N, V), 0., 1.), 3.2); vec2 u = vR.xy / vR.w + g * .16 / (1. + D * .06);
  vec3 r = uMirror > 0. ? texture2D(tDiffuse, clamp(u, .002, .998)).rgb : uLit * .5; r += max(r - .32, 0.) * 1.2;
  vec3 c = color + r * fr; float al = .9 + .08 * fr;
  if (uMoon > 0.) { // the moon behind thin cloud, from downstream (lamps.ts): its path lies broken on the waves between it and the eye
    vec3 M = normalize(vec3(-.52, .62, .6)), Q = normalize(V + normalize(vec3(M.x, .3, M.z))), W = normalize(vec3(-g.x * 1.5, 1., -g.y * 1.5)); float s = pow(max(dot(W, Q), 0.), 110.), b = .55 + .45 * n(p * .05 + uTime * .03);
    c += vec3(.5, .62, .72) * uMoon * b * smoothstep(4., 16., D) * (s + .35 * smoothstep(.55, .85, s)); al = max(al, min(1., s * 2. * smoothstep(4., 16., D))); }
  if (uFoamy > 0.) { float d = texture2D(uFoam, (p - uBox.xy) / uBox.zw).r, m = n(p * 5. + g * 4. + uTime * .15) * .6 + n(p * 13. - uTime * vec2(.2, .1)) * .5, f = smoothstep(.34 + .5 * uFoamy, .0, d) * smoothstep(.42 - .25 * uFoamy, .95, m + (1. - d) * .35 * uFoamy); f = max(f, smoothstep(.045, .01, d) * .5) * (.35 + .65 * uFoamy); c = mix(c, uLit * vec3(.8, .84, .78), clamp(f, 0., .85)); al = max(al, f); }
  gl_FragColor = vec4(mix(c, uFogColor, fog), al);
}`;

export interface Plane { name: 'works' | 'lake' | 'river'; mesh: THREE.Mesh; y: number; on: boolean; u: Record<string, THREE.IUniform> }
export const breathMax = (g: Game) => (g.skill.easy ? 45 : g.skill.expert ? 24 : 32);

export function water(g: Game) {
  const v = g.vars, L = g.level, p = g.player;
  v.goal ??= 3; v.level ??= Y[v.goal as Mark]; v.lakeGoal ??= LAKE_HIGH; v.lake ??= v.lakeGoal; v.air ??= breathMax(g); v.gates ??= 0;
  const rings = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)); let ri = 0;
  const shared = { uTime: G.uTime, uFogColor: G.uFogColor, uFog: G.uFog, uRing: { value: rings }, uLit: { value: new THREE.Color(0.05, 0.06, 0.055) }, uFoam: { value: null as THREE.Texture | null }, uBox: { value: new THREE.Vector4(X0, Z0, X1 - X0, Z1 - Z0) } };
  // the realistic picture has open water of its own (materials.ts, WAVES): the same sheets again with a material it knows, shown only there
  const real = psMaterial({ tex: 'm8_water', light: 'dynamic', spec: 0.8, double: true }), twins: [THREE.Mesh, THREE.Mesh][] = [];
  const plane = (name: Plane['name'], geo: THREE.BufferGeometry, y: number, base: [number, number, number], chop: number, mirror: boolean, rain: number, see: (c: THREE.Vector3) => boolean): Plane => {
    const own = { color: { value: new THREE.Color(...base) }, uChop: { value: chop }, uFoamy: { value: 0 }, uRain: { value: rain }, uMirror: { value: mirror ? 1 : 0 }, uMoon: { value: name === 'works' ? 0 : 1 } }; let mesh: THREE.Mesh;
    if (mirror) { const w = new Reflector(geo, { textureWidth: 640, textureHeight: 360, clipBias: 0.002, multisample: 0, shader: { name: 'DamWater', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: vert, fragmentShader: frag } }); const m = w.material as THREE.ShaderMaterial; Object.assign(m.uniforms, shared, own); const draw = w.onBeforeRender; let n = 0; w.onBeforeRender = function (this: unknown, ...a: Parameters<typeof draw>) { if (a[1].overrideMaterial || a[2] !== g.cam || (n++ > 2 && !see(g.cam.position))) return; draw.apply(this as never, a); }; mesh = w; }
    else mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() }, ...shared, ...own }, vertexShader: vert, fragmentShader: frag }));
    const m = mesh.material as THREE.ShaderMaterial; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; mesh.renderOrder = 2; mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.frustumCulled = name !== 'works'; mesh.userData.classicOnly = true; mesh.userData.water = name; L.scene.add(mesh); const w = new THREE.Mesh(geo, real); w.rotation.x = mesh.rotation.x; w.position.y = y; w.frustumCulled = mesh.frustumCulled; w.visible = false; w.name = 'open water'; L.scene.add(w); twins.push([mesh, w]); return { name, mesh, y, on: true, u: m.uniforms };
  };
  const quads = (r: [number, number, number, number][]) => { const geo = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], idx: number[] = []; for (const [x0, z0, x1, z1] of r) { const i = pos.length / 3; pos.push(x0, -z1, 0, x1, -z1, 0, x1, -z0, 0, x0, -z0, 0); for (let k = 0; k < 4; k++) nor.push(0, 0, 1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); } geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 < 2).map((x) => x / 4), 2)); geo.setAttribute('tint', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(1), 1)); geo.setIndex(idx); geo.computeBoundingSphere(); return geo; };
  // the cross-section changes only where a floor or a ceiling is: cut once, keep
  const cuts = [...new Set(L.b.vols.filter((q) => q.max[0] > X0 && q.min[0] < X1 && q.max[2] > Z0 && q.min[2] < Z1).flatMap((q) => [q.min[1], q.max[1]]).filter((y) => y > -0.01 && y < 12))].sort((x, y) => x - y), store = new Map<number, { geo: THREE.BufferGeometry; tex: THREE.DataTexture }>();
  const band = (y: number) => { let i = 0; while (i < cuts.length && cuts[i] <= y) i++; return i; };
  const cut = (i: number) => { let s = store.get(i); if (!s) { const lo = i ? cuts[i - 1] : 0, hi = cuts[i] ?? 12, { rects, px } = slice(L.b, (lo + hi) / 2), tex = new THREE.DataTexture(px, FW, FH, THREE.RedFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true; store.set(i, (s = { geo: quads(rects), tex })); } return s; };
  const inside = (c: THREE.Vector3) => inWorks(c.x, c.y, c.z) || c.x > 14 && c.x < 18 && c.z > 19.4 && c.z < 24 && c.y < 3 || c.y > 11 && c.x > 7 && c.x < 12 && Math.abs(c.z) < 4;
  let now = band(v.level as number); const works = plane('works', cut(now).geo, v.level as number, [0.012, 0.018, 0.013], 0.05, true, 0, inside); shared.uFoam.value = cut(now).tex; works.u.uFoam = shared.uFoam;
  const lake = plane('lake', quads([[-220, -240, 220, -14], [-12.4, -14, 220, -4.7], [-1.6, -4.7, 14.9, -3.2], [-12.4, -4.7, -1.6, -3.2], [14.9, -4.7, 23, -2.5]]), v.lake as number, [0.012, 0.018, 0.016], 0.075, true, 1, (c) => !inWorks(c.x, c.y, c.z) && c.y > 4 && c.z < 8);
  const river = plane('river', quads([[14.9, 14.9, 23, 30], [4, 30, 34, 140]]), RIVER, [0.016, 0.02, 0.013], 0.06, true, 1, (c) => c.z > 9 && c.x > 14 && c.y < 9), apron = plane('river', quads([[14.9, -2.3, 23, 5]]), 0, [0.02, 0.026, 0.02], 0.2, false, 1, () => false); apron.mesh.visible = apron.on = false;
  const ring = (x: number, z: number, k: number) => { rings[ri = (ri + 1) % 6].set(x, z, G.uTime.value, k); };
  g.every(1 / 60, () => { const on = g.pipe.mode === 'real'; for (const [m, w] of twins) { w.visible = on && m.visible; w.position.y = m.position.y; w.geometry = m.geometry; } }, 0);
  { // what is lit by the water and lies in it as broken streaks: the realistic picture mirrors lamps by itself and gets openings from this list, those that look towards him
    const glass = twins[1][1], all: { x: number; y: number; z: number; w: number; n: [number, number]; by: string; col: readonly number[] }[] = ([
      ...([[-5.5, -13.2, 0, 1], [-5.5, -16.5, 0, -1], [-7.4, -14.85, -1, 0], [-3.6, -14.85, 1, 0]] as const).map(([x, z, a, c]) => ({ x, y: 13.7, z, w: 1.1, n: [a, c] as [number, number], by: 'ch3' })), // the bell tower
      { x: -14.6, y: 13.2, z: -8.6, w: 1.4, n: [1, 0], by: 'vi1' }, { x: -23, y: 13.65, z: -10.6, w: 1.3, n: [0, -1], by: 'vi2' }, // the colonel's salon and study
      ...[-5.6, -2.4, 0.8, 4.0, 7.2].map((x) => ({ x, y: 13.85, z: 4.7, w: 1.6, n: [0, -1] as [number, number], by: 'ha0' })), { x: 9.7, y: 13.85, z: 16.6, w: 1.6, n: [1, 0], by: 'ha1' }, // the hall
      { x: 16.5, y: 1.25, z: 24.2, w: 0.85, n: [0, -1], by: 'ri2' }] as { x: number; y: number; z: number; w: number; n: [number, number]; by: string }[]).map((q) => ({ ...q, col: q.by === 'ri2' ? [0.045, 0.042, 0.032] : q.by === 'ch3' ? [0.18, 0.1, 0.02] : [0.12, 0.09, 0.03] })); // the last is the open door of the valve house
    const lamp = new Map(L.lamps.map((l) => [l.d.id, l])); let was = '?';
    g.every(0.25, () => { const c = g.cam.position, l = all.filter((q) => lamp.get(q.by)?.on && (c.x - q.x) * q.n[0] + (c.z - q.z) * q.n[1] > 0), k = l.map((q) => all.indexOf(q)).join(); if (k !== was) { was = k; glass.userData.gleams = l; } }, 0);
  }
  // ---- to eyes water is a lid: only what is above it shows
  const lid = (x0: number, x1: number, z0: number, z1: number) => { const bx = dynBox([(x1 - x0) / 2, 7, (z1 - z0) / 2], 'water', { bullet: false, move: false, tag: 'water' }); L.physics.boxes.push(bx); return (y: number) => { bx.m.makeTranslation((x0 + x1) / 2, y - 7.03, (z0 + z1) / 2); bx.inv.copy(bx.m).invert(); }; };
  const lidW = lid(X0, 14.9, Z0, Z1), lidL = lid(-60, 23, -90, Z0);
  const st = { lit: shared.uLit.value, planes: [works, lake, river, apron], ring, depth: 0, swimming: false, under: false, /** metres a second the inside is moving */ rate: 0, surface: (x: number, y: number, z: number): number => (inWorks(x, y, z) ? (v.level as number) : inLake(x, y, z) ? (v.lake as number) : inBasin(x, y, z) ? RIVER : inApron(x, y, z) && (v.gates as number) > 0 ? 8 + (v.gates as number) - Math.max(0, z - 4) * 0.49 : -99) };
  // ---- the ways of feet: what stands more than chest deep is no way any more
  let links: number[][] | null = null, prunedAt = -9;
  const prune = () => { const n = L.nav; if (!n.x.length) return; links ??= n.links.map((l) => l.slice()); const y = v.level as number, k = v.lake as number, dry = links.map((_, i) => n.y[i] + 1.15 > (inWorks(n.x[i], n.y[i] + 0.3, n.z[i]) ? y : inLake(n.x[i], n.y[i] + 0.3, n.z[i]) ? k : -99)); for (let i = 0; i < links.length; i++) n.links[i] = dry[i] ? links[i].filter((q) => dry[q]) : []; };
  // ---- every step
  let deep = false, step = 0, was = 0, heart = 0, bub = 0; const eye = new THREE.Vector3(), eyeCol = shared.uLit.value;
  g.every(DT, () => {
    const goal = Math.max(Y[v.goal as Mark], (v.floor as number) ?? 0), y0 = v.level as number, y = (v.level = y0 + Math.max(-RATE * DT, Math.min(RATE * DT, goal - y0))); st.rate = (y - y0) / DT;
    const l0 = v.lake as number, lk = (v.lake = l0 + Math.max(-LAKE_RATE * DT, Math.min(LAKE_RATE * DT, (v.lakeGoal as number) - l0)));
    works.y = works.mesh.position.y = y; lake.y = lake.mesh.position.y = lk; lidW(y); lidL(lk); const b = band(y); if (b !== now) { now = b; const c = cut(b); works.mesh.geometry = c.geo; shared.uFoam.value = c.tex; }
    const k = Math.min(1, Math.abs(st.rate) / RATE); works.u.uChop.value += ((0.045 + 0.13 * k) - works.u.uChop.value) * DT * 1.5; works.u.uFoamy.value += ((0.12 + 0.88 * k) - works.u.uFoamy.value) * DT * (k ? 1.2 : 0.25);
    if ((v.gates as number) > 0) { v.gates = Math.min(0.95, (v.gates as number) + DT * 0.16); apron.mesh.visible = apron.on = true; apron.mesh.position.y = 8 + (v.gates as number); }
    if (Math.abs(y + lk - prunedAt) > 0.4 || (st.rate === 0 && lk === l0 && prunedAt !== y + lk)) { prunedAt = y + lk; prune(); }
    if (st.rate) for (const l of L.lamps) if (l.on && /* sealed: they stand under water twice a week, or were bought for that day */ l.d.group !== 'drain' && l.d.group !== 'battery' && y > l.d.pos[1] + 0.02 && inWorks(l.d.pos[0], l.d.pos[1], l.d.pos[2])) { L.setLight(l.d.id, false, true); const q = new THREE.Vector3(...l.d.pos); g.sound('spark_burst', q, 0.7); ring(q.x, q.z, 0.7); for (let i = 0; i < 6; i++) g.fx.puff('spark', q.clone().setY(y + 0.03), new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2), 0.04, 0.4, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); }
    if (g.over || p.dead || p.mantle) { was = st.depth; return; }
    // ---- swimming
    const s = st.surface(p.pos.x, p.pos.y + 0.3, p.pos.z), d = s - p.pos.y, dive = p.crouchT > 0.5; st.depth = d; const ax = g.input.axis();
    if (d > 0.12) {
      const sp = Math.hypot(p.vel.x, p.vel.z), slow = g.input.held.has('walk'), cap = d > 1.1 ? (dive ? (slow ? 1.1 : 1.95) : slow ? 1.1 : 2.1) : 4.3 - Math.min(1, d) * 2.2;
      if (was <= 0.12 && p.vel.y < -2.5) { const hard = Math.min(1, -p.vel.y / 9), at = p.pos.clone().setY(s); g.sound('water_splash', at, 0.5 + hard * 0.6); g.noise(at, 3 + hard * 6, 'odd'); ring(p.pos.x, p.pos.z, 1); }
      if (p.vel.y < -3.2) p.vel.y = -3.2;
      const swim = d > (dive ? 0.95 : 1.24); st.swimming = swim;
      if (swim) {
        if (!p.grounded) { const w = Math.hypot(ax.f, ax.s); if (w > 0.1) { const a = p.yaw, wx = (-Math.sin(a) * ax.f + Math.cos(a) * ax.s) * cap, wz = (-Math.cos(a) * ax.f - Math.sin(a) * ax.s) * cap; p.vel.x += (wx - p.vel.x) * DT * 2.6; p.vel.z += (wz - p.vel.z) * DT * 2.6; } else { p.vel.x *= 1 - DT * 1.5; p.vel.z *= 1 - DT * 1.5; } }
        if (dive) { const up = g.input.held.has('jump') ? 1.5 : 0, want = up || (d < 1.15 ? -0.5 : ax.f * Math.sin(p.pitch) * 1.9); p.vel.y += (12.8 + (want - p.vel.y) * 5) * DT; }
        else p.vel.y += (12.8 + Math.min(14, (d - 1.27) * 16) - p.vel.y * 6 + (Math.abs(d - 1.27) < 0.5 ? st.rate * 6 : 0)) * DT;
      }
      const s2 = Math.hypot(p.vel.x, p.vel.z); if (s2 > cap) { p.vel.x *= cap / s2; p.vel.z *= cap / s2; }
      step += sp * DT; if (step > (d > 1.1 ? 1.15 : 0.8)) { step = 0; const loud = sp > 1.4 ? 1 : 0.35, at = p.pos.clone().setY(s); if (!st.under) { g.sound('water_wade', at, 0.3 + loud * 0.45); g.noise(at, d > 1.1 ? 0.8 + loud * 2.2 : 1 + loud * 4, 'step'); ring(p.pos.x, p.pos.z, 0.2 + loud * 0.35); } else if (loud === 1 && d < 3.2) { ring(p.pos.x, p.pos.z, 0.25); g.noise(at, 1.8, 'step'); } }
    } else st.swimming = false;
    was = d;
    // ---- breath
    p.eye(1, eye); const under = s - eye.y > 0.03 && d > 0.3, max = breathMax(g), low = 1 - (v.air as number) / max;
    if (under !== deep) { deep = st.under = under; audio.setMuffle(under ? 0.85 : 0); const f = g.mission.info.fog; if (under) { G.uFogColor.value.setRGB(0.009, 0.022, 0.017); G.uFog.value.set(0.2, 8.5, 1); ring(eye.x, eye.z, 0.4); } else { G.uFogColor.value.set(f.color); G.uFog.value.set(f.near, f.far, f.max ?? 1); if (low > 0.6) { g.sound('breath_strain', undefined, 1); g.noise(eye, 6.5, 'odd'); } else if (low > 0.25) { g.sound('breath_calm', undefined, 0.8); g.noise(eye, 2.2, 'step'); } } }
    v.air = under ? (v.air as number) - DT : Math.min(max, (v.air as number) + DT * max / 3.5);
    if (under) { heart += DT * (0.7 + low * 1.3); if (heart > 1 && low > 0.4) { heart = 0; g.sound('heartbeat', undefined, 0.3 + low * 0.9); } bub += DT; if (bub > 1.4 - low * 0.6) { bub = 0; for (let i = 0; i < 4; i++) g.fx.puff('smoke_puff', eye.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.05, (Math.random() - 0.5) * 0.4)), new THREE.Vector3(0, 0.9 + Math.random() * 0.5, 0), 0.015 + Math.random() * 0.02, Math.min(1.6, Math.max(0.2, (s - eye.y) / 1.1)), { op: 0.35, grow: 0.6 }); } }
    g.pipe.hurt = Math.max(g.pipe.hurt, Math.max(0, low - 0.45) * 1.65); if ((v.air as number) <= 0) { p.dead = true; g.fail('I ran out of air under water.'); }
  });
  g.every(0.3, () => { const q = L.probe(p.pos.clone().setY(p.pos.y + 1)); eyeCol.r += (q.amb.r + q.key.r * 0.6 - eyeCol.r) * 0.3; eyeCol.g += (q.amb.g + q.key.g * 0.6 - eyeCol.g) * 0.3; eyeCol.b += (q.amb.b + q.key.b * 0.6 - eyeCol.b) * 0.3; });
  // drips where galleries weep
  g.every(0.9, () => { if ((v.level as number) > 10.4) return; const x = p.pos.x + (Math.random() - 0.5) * 9, z = p.pos.z + (Math.random() - 0.5) * 9; if (inWorks(x, 1, z)) { ring(x, z, 0.12); if (Math.random() < 0.6) g.sound('water_drip', [x, v.level as number, z], 0.7); } });
  void MARKS; void SHAFT; void LAKE_LOW; return st;
}
export type Water = ReturnType<typeof water>;
