/** Standing water on the crown of the dam: rain rings in it, the sky and every lamp along the road lying in it as broken streaks. Classic picture only; the realistic one wets the same places by itself. */
import * as THREE from 'three';
import { G } from '../../core/psmaterial';
import { hash } from '../../core/rng';
import type { Game } from '../../game';
import { BREACH } from './plan';

const vert = `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = `uniform float uTime; uniform vec3 uFogColor, uFog, uFlash; uniform vec4 uLamp[7]; uniform vec3 uCol[7]; varying vec2 vU; varying vec3 vW;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float ring(vec2 p){ float a = 0.; for (int k = 0; k < 3; k++) { vec2 q = p * (2.3 + float(k) * .9) + float(k) * 7.3, c = floor(q); float s = h(c + 3.1), T = uTime * (.8 + s * .6) + s * 9., t = fract(T); vec2 o = c + .25 + .5 * vec2(h(c + floor(T)), h(c.yx + floor(T))); float d = distance(q, o) - t * .42; a += sin(d * 46.) * smoothstep(.08, 0., abs(d)) * (1. - t); } return a; }
void main(){ vec2 q = vU * 2. - 1.; float a = smoothstep(1., .82, length(q) + (n(vW.xz * 1.9) - .5) * .75 + (n(vW.xz * 5.3) - .5) * .25); if (a < .02) discard;
  vec2 p = vW.xz; float e = .015, r0 = ring(p); vec2 g = vec2(ring(p + vec2(e, 0.)) - r0, ring(p + vec2(0., e)) - r0) * .035 + (vec2(n(p * 5. + uTime * .6), n(p * 5. - uTime * .5 + 9.)) - .5) * .035;
  vec3 V = vW - cameraPosition; float D = length(V); V /= D; vec3 N = normalize(vec3(-g.x, 1., -g.y)), R = reflect(V, N); float fr = .06 + .94 * pow(1. - clamp(-dot(V, N), 0., 1.), 4.);
  vec3 c = (uFogColor * mix(2.6, 1.1, clamp(R.y * 1.6, 0., 1.)) + uFlash * .25) * fr;
  for (int i = 0; i < 7; i++) if (uLamp[i].w > 0.) { vec3 L = uLamp[i].xyz - vW; float d = length(L); L /= d; vec3 o = R - L; float s = exp(-dot(o.xz, o.xz) * 90. - o.y * o.y * 22.); c += uCol[i] * uLamp[i].w * s * (.18 + fr) * 1.5; }
  float D2 = smoothstep(uFog.x, uFog.y, D) * uFog.z; gl_FragColor = vec4(mix(c, uFogColor, D2), a * mix(.55, .92, fr)); }`;

export function puddles(g: Game) {
  const L = g.level, lamps = ['cr0', 'cr1', 'ga1', 'ga2'].map((id) => L.lamps.find((l) => l.d.id === id)), at = [[-7, 16.3, 1.8], [1.6, 16.3, 1.8], [11.8, 14.9, 0.4], [14.95, 14.6, 1.6], [-14.3, 14.2, -0.8], [-14, 14, -8.6], [-8.2, 13.1, 2.2]], col = [[1, 0.72, 0.4], [1, 0.72, 0.4], [1, 0.75, 0.45], [0.9, 0.95, 1], [1, 0.66, 0.3], [1, 0.66, 0.3], [1, 0.4, 0.1]];
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], put = (x: number, z: number, w: number, l: number, a: number, y = 12.02) => { const i = pos.length / 3, s = Math.sin(a), c = Math.cos(a); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + (u * w * c + v * l * s) / 2, y, z + (-u * w * s + v * l * c) / 2); uv.push((u + 1) / 2, (v + 1) / 2); } idx.push(i, i + 2, i + 1, i, i + 3, i + 2); };
  for (let i = 0; i < 12; i++) put(-11 + hash(i * 5.1) * 17, -2.4 + hash(i * 9.7) * 4.6, 1.5 + hash(i * 3.3) * 1.3, 0.9 + hash(i * 7.9) * 0.9, hash(i * 2.7) * 0.8 - 0.4);
  for (const x of [-9.5, -4.6, 0.4, 5.6]) put(x, -2.55, 3.2, 0.7, 0); // along the parapet, where the road falls to its gullies
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
  const u = { uTime: G.uTime, uFogColor: G.uFogColor, uFog: G.uFog, uFlash: G.uFlash, uLamp: { value: at.map(([x, y, z]) => new THREE.Vector4(x, y, z, 1)) }, uCol: { value: col.map((c) => new THREE.Vector3(...(c as [number, number, number]))) } };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; m.userData.classicOnly = true; m.name = 'puddles'; L.scene.add(m);
  // the lit window of the hut by the river falls on mud and pipes: the first thing he sees, and where he has to go
  const river = L.lamps.find((l) => l.d.id === 'ri2');
  g.every(0.25, () => { const q = g.ending?.away ? g.cam.position : g.player.pos; g.still = q.z > 17 && q.x > 14 && q.y < 6 && river?.on ? { pos: [19.1, 1.75, 25.2], col: [1.7, 1.12, 0.52], range: 7.5 } : /* his candles, seen from the crest through the windows and the breach */ g.vars.church && q.y > 11.5 ? { pos: [-5.5, 6.8, -21.4], col: [3.4, 2.1, 0.95], range: 9 } : /* and he himself, when the lake has him: what the floodlight leaves for him there, for the eye only */ g.vars.hangs ? { pos: [BREACH[0] + 1.5, (g.vars.hangs as number) + 1.5, BREACH[2] + 1.9], col: [7, 7.8, 8], range: 6.5 } : null; m.visible = g.player.pos.y > 7; for (const [i, l] of lamps.entries()) if (l) u.uLamp.value[i].w = l.on ? 1 : 0; });
}
