/** Water on its way: sheets from the inlets, the jet at the outfall, the flood over the sill, and the wet the falling level leaves on the walls. Picture and sound only. */
import * as THREE from 'three';
import { G } from '../../core/psmaterial';
import { DT, type Game } from '../../game';
import { RATE, inLake, inWorks } from './plan';
import type { Water } from './water';

const vert = `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = `uniform float uTime, uOn, uWide, uBody, uFade; uniform vec3 uLit, uFogColor, uFog; varying vec2 vU; varying vec3 vW;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ float t = uTime * 2.6, a = n(vec2(vU.x * uWide * 7., vU.y * .9 - t * 1.4)) * .42 + n(vec2(vU.x * uWide * 17., vU.y * 1.7 - t * 2.7)) * .42 + n(vec2(vU.x * uWide * 1.3, vU.y * .35 - t * .55)) * .28, ed = min(.16, .3 / uWide), e = smoothstep(0., ed, vU.x) * smoothstep(1., 1. - ed, vU.x), k = smoothstep(1.05 - uOn * .75, 1.25 - uOn * .5, a + .35 * e) * e;
  vec3 c = uLit * mix(vec3(.3, .36, .32), vec3(1., 1.04, .98), smoothstep(.45, 1., a)); float D = distance(cameraPosition, vW); c = mix(c, uFogColor, smoothstep(uFog.x, uFog.y, D) * uFog.z); float fd = uFade > 0. ? smoothstep(uFade, uFade * .25, vU.y) : 1.; c *= mix(1., .45 + .55 * k, uBody); gl_FragColor = vec4(c, max(k * .8, uBody * .93) * fd * min(1., uOn * 3.)); }`;

const wVert = `varying vec3 vW; varying vec3 vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const wFrag = `uniform float uTime, uLevel, uHigh, uWet; uniform vec3 uLit, uFogColor, uFog; varying vec3 vW, vN;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float ca(vec2 p){ float t = uTime * .55; vec2 q = p + vec2(n(p * .9 + t), n(p * .9 - t + 7.)) * 1.3; float a = abs(n(q * 1.7 + t * .7) - .5), b = abs(n(q * 2.6 - t * .5 + 3.) - .5); return pow(clamp(1. - (a + b) * 2.6, 0., 1.), 3.); }
void main(){
  float up = step(.5, abs(vN.y)); vec2 p = mix(abs(vN.x) > .5 ? vW.zy : vW.xy, vW.xz, up); float D = distance(cameraPosition, vW), fg = 1. - smoothstep(uFog.x, uFog.y, D) * uFog.z, below = uLevel - vW.y;
  float edge = uHigh - .05 + .14 * (n(vec2(p.x * 3.1, 1.)) - .5) - .35 * pow(n(vec2(p.x * 11., 4.)), 4.), wet = smoothstep(.03, -.03, vW.y - edge) * uWet;
  float al = .52 * wet * step(below, 0.) * fg; vec3 add = vec3(0.);
  if (below < 0.) { float run = smoothstep(.62, .9, n(vec2(p.x * 26., p.y * 1.3 + uTime * .5)) * (.55 + .45 * n(vec2(p.x * 7., p.y * 3. + uTime)))); add += uLit * run * wet * .35 * (1. - up) * exp(below * .35); }
  float line = smoothstep(.05, 0., abs(below)) * (1. - up); add += uLit * line * .22;
  if (below > 0.) add += uLit * vec3(.75, 1., .85) * ca(p * 1.5) * 1.5 * exp(-below * .55) * (up > .5 ? step(0., vN.y) : .7);
  gl_FragColor = vec4(add * fg, al);
}`;
/** A skin a hair off the walls and floors: dark and running where the water stood, ripples of light where it stands. */
function film(g: Game, inside: (x: number, y: number, z: number) => boolean, top: number) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const f of g.level.b.faces) { const c = [0, 1, 2].map((k) => (f.a[k] + f.b[k] + f.c[k] + f.d[k]) / 4 + f.n[k] * 0.12), lo = Math.min(f.a[1], f.b[1], f.c[1], f.d[1]); if (lo > top || f.n[1] < -0.5 || f.mat === 'none' || f.mat === 'sky' || f.mat.startsWith('vent') || !inside(c[0], Math.min(c[1], lo + 0.3), c[2])) continue; const i = pos.length / 3; for (const q of [f.a, f.b, f.c, f.d]) { pos.push(q[0] + f.n[0] * 0.004, q[1] + f.n[1] * 0.004, q[2] + f.n[2] * 0.004); nor.push(...f.n); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); geo.computeBoundingSphere();
  const u = { uTime: G.uTime, uFogColor: G.uFogColor, uFog: G.uFog, uLevel: { value: 0 }, uHigh: { value: 0 }, uWet: { value: 1 }, uLit: { value: new THREE.Color() } }, m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: wVert, fragmentShader: wFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); m.renderOrder = 1; m.userData.classicOnly = true; m.userData.water = 'film'; g.level.scene.add(m); return u;
}
/** A bent sheet from a mouth: starts level, falls to y0. */
function sheet(w: number, out: number, drop: number) { const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], idx: number[] = [], N = 14; for (let i = 0; i <= N; i++) { const t = i / N, z = out * t, y = -drop * t * t, k = w * (1 + t * 0.35) / 2; pos.push(-k, y, z, k, y, z); uv.push(0, Math.hypot(z, y), 1, Math.hypot(z, y)); if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g; }

/** A sheet that follows a line (z, y): the flood over the spillway lies on its concrete and leaves it at the lip. */
function along(w: number, line: [number, number][]) { const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], idx: number[] = [], c = new THREE.CatmullRomCurve3(line.map(([z, y]) => new THREE.Vector3(0, y, z)), false, 'centripetal'), N = line.length * 4; let s = 0; const q = new THREE.Vector3(), o = new THREE.Vector3(); for (let i = 0; i <= N; i++) { c.getPoint(i / N, q); if (i) s += q.distanceTo(o); o.copy(q); pos.push(-w / 2, q.y, q.z, w / 2, q.y, q.z); uv.push(0, s, 1, s); if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g; }

export function pour(g: Game, w: Water) {
  const L = g.level, v = g.vars, all: { m: THREE.Mesh; on: () => number; at: THREE.Vector3; /** a jet from a mouth: spray at its foot */ bent: boolean; foot: () => number; u: Record<string, THREE.IUniform>; k: number }[] = [];
  const add = (x: number, y: number, z: number, yaw: number, wd: number, out: number, drop: number, on: () => number, foot: () => number, own?: { geo: THREE.BufferGeometry; at: [number, number, number]; body?: number; fade?: number }) => { const u = { uTime: G.uTime, uFogColor: G.uFogColor, uFog: G.uFog, uOn: { value: 0 }, uWide: { value: wd }, uBody: { value: own?.body ?? 0 }, uFade: { value: own?.fade ?? 0 }, uLit: { value: new THREE.Color(0.1, 0.1, 0.1) } }, m = new THREE.Mesh(own?.geo ?? sheet(wd, out, drop), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = yaw * Math.PI / 180; m.renderOrder = 3; m.visible = false; m.userData.water = 'pour'; L.scene.add(m);
    // the realistic picture draws the same sheet with light of its own (core/hd/flow.ts)
    const burn = (id: string, at: [number, number, number], col: [number, number, number]) => { const l = L.lamps.find((k) => k.d.id === id); return { at, col, on: () => !!l?.on }; }; m.userData.hdOwn = { kind: 'flow', wide: wd, body: own?.body ?? 0, fade: own?.fade ?? 0, speed: own ? 7 : 4, on: () => me.k, lit: () => u.uLit.value, open: !!own || z > 14 || z < -2, lamps: own ? [burn('ga2', [15.1, 14.4, 1.6], [9, 9.6, 9]), burn('ri3', [15.1, 7.2, 17.6], [10, 9.2, 7.6]), burn('ri2', [18.4, 1.6, 25.2], [2.4, 1.5, 0.7])] : [] };
    const me: (typeof all)[number] = { m, on, at: own ? new THREE.Vector3(...own.at) : new THREE.Vector3(x, y, z), bent: !own, foot, u, k: 0 }; all.push(me); };
  const lvl = () => v.level as number, up = (y: number) => () => (w.rate > 0 && lvl() < y ? w.rate / RATE : 0), down = () => (w.rate < 0 ? -w.rate / RATE : 0);
  add(10.28, 2.6, -1.9, -90, 0.86, 1.1, 2.6, up(3), lvl); add(5.4 + 1.5, 5.7, 2.3, 0, 0.86, 1.0, 1.7, up(6.2), lvl); add(3.4, 9.8, 2.3, 0, 0.86, 1.0, 1.8, up(10.2), lvl);
  add(14.95, 1.3, 21.4, 90, 1.8, 2.2, 1.5, down, () => -0.14); for (const x of [17.1, 20.85]) add(x, 8.95, -2.1, 0, 3.3, 2.4, 0.5, () => Math.min(1, (v.gates as number) * 2), () => 8.6);
  const flood = (k: number) => () => Math.min(1, (v.gates as number) * k); add(19, 0, 0, 0, 8.05, 0, 0, flood(1.4), () => 3, { geo: along(8.05, [[4.4, 8.9], [5.4, 8.62], [6.8, 7.75], [8.4, 6.5], [10.4, 4.95], [12, 3.92], [13.4, 3.32], [15, 3.0], [16.2, 2.5], [17.3, 1.35], [18.1, -0.3]]), body: 1, at: [19, 9.6, 5] });
  add(19, 0, 0, 0, 8.05, 0, 0, flood(1.2), () => -0.14, { geo: along(8.05, [[17.3, -0.1], [22, -0.1], [30, -0.1], [40, -0.1]]), fade: 21, at: [19, 1.2, 22] }); // what boils below and runs off down the river
  const fw = film(g, inWorks, 11.6), fl = film(g, inLake, 11.6); let hw = Math.max((v.high as number) ?? 0, lvl()), hl = v.lake as number;
  let n = 0;
  g.every(DT * 2, () => { for (const q of all) { const t = q.on(); q.k += (t - q.k) * DT * 3; q.u.uOn.value = q.k; q.m.visible = q.k > 0.03 && q.at.distanceTo(g.player.pos) < 40; if (!q.m.visible) continue; if (n % 6 === 0) { const p = L.probe(q.at.clone().add(new THREE.Vector3(0, 0.2, 0))); (q.u.uLit.value as THREE.Color).setRGB(p.amb.r + p.key.r * 0.6, p.amb.g + p.key.g * 0.6, p.amb.b + p.key.b * 0.6); if (!q.bent) { const c = q.u.uLit.value as THREE.Color, k = Math.max(1, 0.2 / Math.max(0.01, c.r + c.g + c.b)); c.setRGB(c.r * k + 0.02, c.g * k + 0.026, c.b * k + 0.028); } /* white water is the brightest thing on a dark night */ } if (q.bent && n % 3 === 0 && q.at.distanceTo(g.player.pos) < 14) { const dir = q.m.rotation.y, d = 0.9 + Math.random() * 0.4, side = Math.random() - 0.5, at = new THREE.Vector3(q.at.x + Math.sin(dir) * d + Math.cos(dir) * side, q.foot() + 0.05, q.at.z + Math.cos(dir) * d - Math.sin(dir) * side); g.fx.puff('smoke_puff', at, new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.7 + Math.random() * 0.8, (Math.random() - 0.5) * 0.7), 0.1, 0.5, { op: 0.28 * q.k, grow: 3, g: 2.5 }); if (Math.random() < 0.4) w.ring(at.x, at.z, 0.5 * q.k); } } n++;
    const boil = (x0: number, x1: number, y: number, z0: number, z1: number, k: number) => { const at = new THREE.Vector3(x0 + Math.random() * (x1 - x0), y, z0 + Math.random() * (z1 - z0)); if (at.distanceTo(g.player.pos) < 45) g.fx.puff('smoke_puff', at, new THREE.Vector3((Math.random() - 0.5) * 0.9, 1 + Math.random() * 1.4, 0.4 + Math.random()), 0.25 + 0.3 * k, 1.1, { op: 0.2 * k, grow: 2.4, g: 1.6 }); };
    if ((v.gates as number) > 0.25) for (let i = 0; i < 2; i++) boil(15.2, 22.8, 0, 17.4, 19.4, 1); // spray where the flood falls into the basin
    if (w.rate > 0 && lvl() > 1.4 && lvl() < 7) { if (n % 4 === 0) w.ring(-2.6 + Math.random() * 6.8, 9.4 + Math.random() * 5.6, 0.5 + Math.random() * 0.4); if (n % 9 === 0) boil(-2.6, 4.2, lvl(), 9.4, 15, 0.5); } // it comes up out of the turbine pit
    // the edge dries a hand's breadth a minute and fades
    hw = Math.max(lvl(), hw - DT * 2 * 0.012); hl = Math.max(v.lake as number, hl - DT * 2 * 0.01); fw.uLevel.value = lvl(); fw.uHigh.value = hw; fl.uLevel.value = v.lake as number; fl.uHigh.value = hl; for (const f of [fw, fl]) f.uLit.value.copy(w.lit); });
}
