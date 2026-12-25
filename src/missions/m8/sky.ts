/** Weather far off: sheet lightning behind the hills with its thunder, and the mist that lies on the river and on the lake. Picture and sound only, nobody hears or sees worse for it. */
import * as THREE from 'three';
import { G } from '../../core/psmaterial';
import type { Game } from '../../game';
import type { Water } from './water';

const vert = `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = `uniform float uTime, uK, uBase; uniform vec3 uFogColor, uFlash; varying vec2 vU; varying vec3 vW;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec2 p = vec2(vW.x + vW.z * .6, vW.y); float a = n(vec2(p.x * .07 + uTime * .02, p.y * .3)) * .6 + n(vec2(p.x * .19 - uTime * .03, p.y * .7 + 3.)) * .4;
  float al = smoothstep(.15, .75, a + .35 * (1. - vU.y)) * smoothstep(1., .25, vU.y) * smoothstep(uBase + .05, uBase + 1.7, vW.y + (a - .5) * 1.2) * smoothstep(0., .07, vU.x) * smoothstep(1., .93, vU.x) * smoothstep(3., 14., distance(cameraPosition, vW));
  gl_FragColor = vec4(uFogColor * 1.7 + vec3(.003, .006, .008) + uFlash * .1, al * uK); }`;

export function sky(g: Game, w: Water) {
  const u = { uTime: G.uTime, uFogColor: G.uFogColor, uFlash: G.uFlash }, cards: THREE.Mesh[] = [];
  const lake = { value: w.planes[1].y }, river = { value: -0.14 }; g.every(0.5, () => { lake.value = w.planes[1].y; });
  const card = (x: number, y: number, z: number, wd: number, h: number, yaw: number, k: number, uBase = lake) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, h).translate(0, h / 2, 0), new THREE.ShaderMaterial({ uniforms: { ...u, uK: { value: k }, uBase }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = yaw; m.renderOrder = 6; g.level.scene.add(m); cards.push(m); };
  // on the river, one behind the other, and over the far shore of the lake
  for (const [z, k] of [[36, 0.14], [47, 0.26], [62, 0.42], [84, 0.6]]) card(19, -0.9, z, 26 + (z - 30) * 1.5, 4.5 + (z - 30) * 0.12, 0.08, k, river); for (const [z, k] of [[-24, 0.3], [-33, 0.5], [-37.6, 0.75]]) card(-2, 8.8, z, 56, 5 + -z * 0.05, 0, k); card(-29.6, 8.8, -22, 32, 6, Math.PI / 2, 0.6);
  if (g.silent) return;
  // ---- lightning: a stroke in several beats, the thunder some seconds later
  let next = 9, beats: { t: number; a: number }[] = [], t = 0; const f = g.mission.info.fog, base = new THREE.Color(f.color);
  const strike = () => { const a = 0.45 + Math.random() * 0.55; beats = [{ t: 0, a }, { t: 0.09, a: a * 0.35 }, { t: 0.15 + Math.random() * 0.1, a: a * 0.9 }, { t: 0.42 + Math.random() * 0.2, a: a * 0.4 }]; t = 0; g.after(2.2 + (1 - a) * 5, () => g.sound('thunder_far', undefined, 0.5 + a * 0.7)); };
  g.every(1 / 30, () => { t += 1 / 30; next -= 1 / 30; if (next <= 0) { strike(); next = 17 + Math.random() * 26; } let k = 0; for (const b of beats) if (t >= b.t) k = Math.max(k, b.a * Math.exp(-(t - b.t) * 9)); if (k < 0.004) k = 0; G.uFlash.value.setRGB(0.8 * k, 0.9 * k, 1.05 * k); if (!w.under) G.uFogColor.value.setRGB(base.r + 0.05 * k, base.g + 0.066 * k, base.b + 0.09 * k); });
  const off = g.dispose.bind(g); g.dispose = () => { G.uFlash.value.setRGB(0, 0, 0); off(); }; if (typeof window !== 'undefined') (window as unknown as { m8strike: () => void }).m8strike = () => { strike(); next = 30; };
}
