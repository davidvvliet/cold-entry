import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { G, psMaterial } from '../../core/psmaterial';
import { dynBox } from '../../world/physics';
import { DT, type Game } from '../../game';
import { audio } from '../../audio/audio';
import { F, waterAt } from './plan';

/** Everywhere the dock water can reach: x0, z0, x1, z1. */
const RECTS: [number, number, number, number][] = [[-5.5, -27, 5.5, 27], [-7.1, 9.4, -5.5, 18], [1.8, -62, 4.2, -27], [4.2, -33, 8, -31.4], [6.4, -31.4, 8, -4], [4.5, -19.75, 6.4, -18.25], [4.5, -10.15, 6.4, -8.65], [8, -5.6, 11, -4], [9.4, -13.35, 11, -5.6], [-1.6, -38, 1.8, -36.6], [-15, 5.4, -5.5, 6.6]];
export const inDock = (x: number, z: number) => RECTS.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);

const vert = `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = textureMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = `uniform sampler2D tDiffuse; uniform vec3 color; uniform float uTime, uDepth, uChop; uniform vec3 uFogColor, uFog; uniform vec4 uRing[4]; varying vec4 vR; varying vec3 vW;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float hgt(vec2 p){ float a = n(p * 1.3 + uTime * vec2(.12, .31)) + .55 * n(p * 3.1 - uTime * vec2(.4, .22)) + .25 * n(p * 7. + uTime * vec2(.3, -.6)); for (int i = 0; i < 4; i++) { float d = distance(p, uRing[i].xy), t = uTime - uRing[i].z; if (t < 5.) a += uRing[i].w * sin(d * 9. - t * 14.) * exp(-d * .5 - t * .9) * smoothstep(t * 1.7 + .3, t * 1.7 - .2, d) * 3.; } return a; }
void main(){
  vec2 p = vW.xz; float e = .06, a = hgt(p); vec2 g = vec2(hgt(p + vec2(e, 0.)) - a, hgt(p + vec2(0., e)) - a) / e * uChop;
  vec3 V = cameraPosition - vW; float D = length(V); V /= D; vec3 N = normalize(vec3(-g.x, 1., -g.y));
  float fr = .05 + .82 * pow(1. - clamp(dot(N, V), 0., 1.), 3.2); vec2 u = vR.xy / vR.w + g * .16 / (1. + D * .06);
  vec3 r = texture2D(tDiffuse, clamp(u, .002, .998)).rgb; r += max(r - .32, 0.) * 1.2;
  vec3 c = color + r * fr; float fog = smoothstep(uFog.x, uFog.y, D) * uFog.z; c = mix(c, uFogColor, fog);
  gl_FragColor = vec4(c, clamp(.5 + uDepth * .42 + fr * .4, 0., .985));
}`;

export function water(g: Game) {
  const v = g.vars, L = g.level, p = g.player;
  // ---- picture: a low mirror under moving ripples
  const geo = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = [];
  for (const [x0, z0, x1, z1] of RECTS) { const i = pos.length / 3; pos.push(x0, -z1, 0, x1, -z1, 0, x1, -z0, 0, x0, -z0, 0); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); geo.setIndex(idx); geo.computeBoundingSphere();
  const rings = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0)); let ri = 0;
  const w = new Reflector(geo, { textureWidth: 512, textureHeight: 288, clipBias: 0.002, multisample: 0, shader: { name: 'PenWater', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: vert, fragmentShader: frag } });
  const m = w.material as THREE.ShaderMaterial, base = new THREE.Color(0.012, 0.017, 0.015); m.uniforms.color.value = base; m.uniforms.uTime = G.uTime; m.uniforms.uFogColor = G.uFogColor; m.uniforms.uFog = G.uFog; m.uniforms.uDepth = { value: 0 }; m.uniforms.uChop = { value: 0.045 }; m.uniforms.uRing = { value: rings }; m.transparent = true; m.depthWrite = false; w.renderOrder = 2;
  w.rotation.x = -Math.PI / 2; const mirror = w.onBeforeRender; let fr = 0;
  // the shadow passes draw the scene too: the mirror is for the player's own eye, and only where water can be seen
  w.onBeforeRender = function (this: unknown, ...a: Parameters<typeof mirror>) { if (a[1].overrideMaterial || a[2] !== g.cam) return; const s = L.volAt(g.cam.position)?.o.name ?? ''; if ((fr++ & 1) && !/pen|vault|dock|outfall|culvert|stair|lobby/.test(s)) return; mirror.apply(this as never, a); };
  L.scene.add(w);
  // the realistic picture does not know that mirror: the same sheet once more as open water of its own (core/hd/materials.ts, WAVES), shown only there
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 < 2).map((x) => x / 4), 2)); geo.setAttribute('tint', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(1), 1));
  const open = new THREE.Mesh(geo, psMaterial({ tex: 'm8_water', light: 'dynamic', spec: 0.8, double: true })); open.name = 'open water'; open.rotation.x = w.rotation.x; open.visible = false; w.userData.classicOnly = true; L.scene.add(open);
  g.every(1 / 60, () => { open.visible = g.pipe.mode === 'real'; open.position.y = w.position.y; }, 0);
  const ring = (x: number, z: number, k: number) => { rings[ri = (ri + 1) % 4].set(x, z, G.uTime.value, k); };
  // ---- to eyes it is a lid: only what is above it shows
  const lid = dynBox([6.4, 3, 45], 'water', { bullet: false, move: false, tag: 'water' }); L.physics.boxes.push(lid);
  const st = { level: -5, depth: 0, swimming: false, ring };
  let deep = false, step = 0, choke = 0, pruned = false, was = 0; const probe = new THREE.Vector3();
  v.level ??= waterAt(0); const DROWN: Record<string, number> = { w2: 0.02, w3: 0.1, w1: 0.2 };
  g.every(DT, () => {
    // the sluices follow the bells: if the bell is struck early the water hurries after it
    const goal = waterAt(v.sluice ? Math.max(0, (v.clock as number) - 70) : (v.clock as number)), now = v.level as number; const y = (v.level = now + Math.max(-1, Math.min(DT * 0.09, goal - now)));
    const pd = g.door('pump'); if (y > -3.55 && !pd.locked) { if (pd.target > 0.5) g.closeDoor(pd); else if (pd.angle < 0.02) pd.locked = true; } // the dock leans on that door now
    // the work lamps under the hull stand on the dock floor: the water takes them one by one
    for (const l of L.lamps) if (l.on && l.d.group === 'dockwork' && y > l.d.pos[1] + DROWN[l.d.id]) { L.setLight(l.d.id, false, true); const q = new THREE.Vector3(...l.d.pos); g.sound('spark_burst', q, 0.8); ring(q.x, q.z, 0.7); for (let i = 0; i < 7; i++) g.fx.puff('spark', q.clone().setY(y + 0.03), new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2), 0.04, 0.4, { add: true, glow: 1, op: 1, g: 9, grow: 0 }); }
    st.level = y; w.position.y = y; lid.m.makeTranslation(0, y - 3.06, -17.5); lid.inv.copy(lid.m).invert(); m.uniforms.uDepth.value = Math.max(0, y - F);
    if (y > -4.3 && !pruned && !inDock(p.pos.x, p.pos.z)) { pruned = true; const n = L.nav; for (let i = 0; i < n.x.length; i++) if (n.y[i] < -0.5 && !(n.x[i] < -1.7 && n.z[i] < -32)) { for (const q of n.links[i]) n.links[q] = n.links[q].filter((k) => k !== i); n.links[i] = []; } }
    // off the gantry you drop into the water, you do not leap on to the boat's stern planes
    if (!p.grounded && !p.mantle && p.pos.y > 0.3 && p.vel.y < 0 && inDock(p.pos.x, p.pos.z)) { const h = Math.hypot(p.vel.x, p.vel.z); if (h > 1.4) { p.vel.x *= 1.4 / h; p.vel.z *= 1.4 / h; } }
    const d = inDock(p.pos.x, p.pos.z) ? y - p.pos.y : 0; st.depth = d; if (p.dead || p.mantle) { was = d; return; }
    if (d > 0.1) {
      const duck = y > -1.6 && [-16.6, -7.6, -1.6, 5.2, 20.2].some((z) => Math.abs(p.pos.z - z) < 0.75) ? 0.75 : 0 /* under the timber shores, not into them */, float = (p.crouchT > 0.5 ? (v.set ? 1.75 : 0.6) : 1.27) + duck, sp = Math.hypot(p.vel.x, p.vel.z), cap = d > 1.1 ? (p.crouchT > 0.5 ? 0.95 : g.input.held.has('walk') ? 1.15 : 1.9) : 4.3 - Math.min(1, d) * 2.2; if (sp > cap) { p.vel.x *= cap / sp; p.vel.z *= cap / sp; }
      if (was <= 0.1 && p.vel.y < -3) { const hard = Math.min(1, -p.vel.y / 9); g.sound('water_splash', p.pos.clone().setY(y), 0.5 + hard * 0.6); g.noise(p.pos.clone().setY(y), 4 + hard * 4, 'odd'); ring(p.pos.x, p.pos.z, 1); }
      if (d > 0.5 && p.vel.y < -1.5) p.vel.y *= 1 - DT * 9 * Math.min(1, d);
      if (d > float) { p.vel.y += (12.8 + (d - float) * 16 - p.vel.y * 6) * DT; st.swimming = true; } else st.swimming = false;
      step += sp * DT; if (step > (d > 1.1 ? 1.1 : 0.8)) { step = 0; const loud = sp > 1.4 ? 1 : 0.4; g.sound('water_wade', p.pos.clone().setY(y), 0.35 + loud * 0.5); g.noise(p.pos.clone().setY(y), d > 1.1 ? 1 + loud * 2.4 : 1.2 + loud * 4.5, 'step'); ring(p.pos.x, p.pos.z, 0.2 + loud * 0.35); }
    } else st.swimming = false;
    was = d;
    // drowning in the tunnels once they fill to the roof
    probe.set(p.pos.x, p.pos.y + p.eyeHeight(), p.pos.z); const under = d > 0.3 && probe.y < y - 0.05; if (under !== deep) { deep = under; audio.setMuffle(under ? 0.85 : 0); if (under) { G.uFogColor.value.setRGB(0.012, 0.03, 0.026); G.uFog.value.set(0.3, 9, 1); } else { const f = g.mission.info.fog; G.uFogColor.value.set(f.color); G.uFog.value.set(f.near, f.far, f.max ?? 1); } }
    choke = under && !v.set ? choke + DT : Math.max(0, choke - DT * 2); g.pipe.hurt = Math.max(g.pipe.hurt, Math.min(0.9, choke / 9)); if (choke > 11 && !g.over) { p.dead = true; g.fail('You were under water for too long without a breathing set. The divers keep one in their store.'); }
  });
  return st;
}
export type Water = ReturnType<typeof water>;
