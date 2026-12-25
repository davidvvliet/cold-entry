/** Outside: a sea of fog with the city glowing under it, the tops that stand out of it, and the morning that comes up in the east while he works. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { G, psMaterial } from '../../core/psmaterial';
import { cityMeshes, TOP, type CityUniforms } from './city';
import { AIR, P, R, S, T, T0, ring } from './plan';

const mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** where the sun comes up: the side the baked light of the morning comes from */
const EAST: [number, number, number] = [0.94, 0.1, 0.31];

export class Sky {
  /** 0 night to 1 morning */ day = 0; private u: CityUniforms = { uTime: G.uTime, day: { value: 0 }, hor: { value: new THREE.Color() } }; private lamps: { m: { uniforms: { uOpacity: { value: number } } }; ph: number; e?: THREE.Mesh }[] = []; private heli: { c: THREE.Mesh; pool: THREE.Mesh; a: THREE.Mesh; b: THREE.Mesh } | null = null;
  constructor(private g: Game, private six: () => boolean) {
    const sc = g.level.scene; for (const m of cityMeshes(this.u)) sc.add(m); // the old town with its cathedral stands due south: it is what one sees from the lamp niche in the shaft
    const sky = (g.level as unknown as { sky: THREE.Mesh | null }).sky; if (sky) (sky.material as THREE.ShaderMaterial).uniforms.gd.value.set(...EAST).normalize();
    for (const y of [2.9, 8.9, 14.9]) for (const s of [-1, 1]) this.lamp(s * 0.6, P + 2.9 + y, s * 0.6, 1.5, 0);
    { // they have a helicopter up: a cone of light that walks over the fog
      const cone = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { day: this.u.day }, vertexShader: 'varying float y; varying vec3 n; varying vec3 v; void main(){ y = position.y; vec4 q = modelViewMatrix * vec4(position, 1.); n = mat3(modelViewMatrix) * normal; v = q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying float y; varying vec3 n; varying vec3 v; uniform float day; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 1.6); gl_FragColor = vec4(vec3(.62, .72, .85) * e * (.08 + .24 / (1. - y * .16)) * smoothstep(-34., -24., y) * (1. - day * .85), 1.); }' });
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 4.6, 34, 14, 1, true).translate(0, -17, 0), cone); c.frustumCulled = false; c.userData.hdOwn = { kind: 'beam', at: c.matrixWorld, day: () => this.day, hor: () => this.u.hor.value }; sc.add(c); const spot = psMaterial({ tex: 'light_glow', light: 'dynamic', glow: 1, add: true, color: '#9fb4cc', opacity: 0.55 }) as unknown as THREE.ShaderMaterial; spot.depthWrite = false; const pool = new THREE.Mesh(new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), spot); sc.add(pool); this.lamp(0, 0, 0, 2.2, 0); this.lamp(0, 0, 0, 1.4, 0.5); this.heli = { c, pool, a: this.lamps[this.lamps.length - 2].e!, b: this.lamps[this.lamps.length - 1].e! }; }
    // ---- wind, machines, tubes
    g.loop('amb_wind_mountain', [0, P + 3, 0], 0.9, { r: 22, ref: 9 }); g.loop('amb_wind_snow', [-15.6, S + 1, -3], 0.8, { r: 17, ref: 5 }); { const [x, z] = ring(5, 15); g.loop('amb_wind_snow', [x, T + 1, z], 0.75, { r: 17, ref: 5 }); } g.loop('amb_wind_mountain', [0, -8, 0], 0.6, { r: 14, ref: 6 }); g.loop('helicopter', [60, 6, 30], 0.10, { r: 200, ref: 40 });
    g.loop('amb_server', [10, 1, -3], 0.55, { r: 11, ref: 3 }); g.loop('amb_generator', [2.2, 1.4, -11], 0.5, { r: 14, ref: 3.4 }); g.loop('amb_vent', [-9.6, 1.6, -3], 0.7, { r: 12, ref: 3 }); g.loop('amb_fluorescent', [0, 2.4, 5.2], 0.3, { r: 8, ref: 2 }); g.loop('amb_fluorescent', [-2, S + 2.4, -6.2], 0.3, { r: 8, ref: 2 }); g.loop('amb_office', [1, S + 1.4, 10], 0.35, { r: 11, ref: 4 }); g.loop('amb_vent', [-2.9, 3, -3], 0.35, { r: 6, ref: 2 }); void R;
    this.fly(); /* out there from the start: its pool of light lay on the floor of the stair until the first step */ this.step(); g.every(0.25, () => this.step()); g.every(1 / 30, () => this.fly(), 0);
  }
  /** A wide lap round the tower, about four minutes, the lamp swinging ahead of it. */
  private fly() {
    const h = this.heli; if (!h) return; const t = this.g.time, a = t * 0.026 + 1.35, r = 78 + 16 * Math.sin(t * 0.017), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 9 + 3 * Math.sin(t * 0.05), sx = Math.sin(t * 0.21) * 0.42 + 0.1, sz = Math.cos(t * 0.16) * 0.36; h.c.position.set(x, y, z); h.c.rotation.set(sz, 0, sx); h.c.updateMatrixWorld(); const d = y - TOP; h.pool.position.set(x + Math.sin(sx) * d, TOP + 0.4, z - Math.sin(sz) * d); h.pool.updateMatrixWorld(); h.a.position.set(x, y + 0.7, z); h.b.position.set(x - Math.sin(a) * -4, y + 0.9, z + Math.cos(a) * -4);
  }
  private lamp(x: number, y: number, z: number, size: number, ph: number) { const m = psMaterial({ tex: 'light_glow', light: 'dynamic', glow: 1, add: true, color: '#ff2a18', opacity: 0.8 }) as unknown as THREE.ShaderMaterial & { uniforms: { uOpacity: { value: number } } }; m.depthWrite = false; const e = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); e.position.set(x, y, z); e.onBeforeRender = (_r, _s, c) => { e.quaternion.copy(c.quaternion); e.updateMatrixWorld(); e.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, e.matrixWorld); }; this.g.level.scene.add(e); this.lamps.push({ m, ph, e }); }
  private step() {
    const g = this.g, k = this.six() ? 1 : Math.min(1, g.time / (AIR - T0)); /* most of it comes while he is there: the first ten minutes go from night to blue */ const d = this.day = mix(0.62 * smooth(0, 0.2, k), 1, smooth(0.3, 1, k)); this.u.day.value = d;
    const sky = (g.level as unknown as { sky: THREE.Mesh | null }).sky, u = (sky?.material as THREE.ShaderMaterial | undefined)?.uniforms; const set = (c: THREE.Color, a: string, b: string, e: string) => { c.set(a); if (d < 0.6) c.lerp(c2.set(b), d / 0.6); else c.set(b).lerp(c2.set(e), (d - 0.6) / 0.4); return c; };
    if (u) { set(u.top.value, '#070b17', '#182843', '#40608c'); set(u.hor.value, '#2a3044', '#55586a', '#a79c98'); set(u.gnd.value, '#2a3044', '#55586a', '#a79c98'); set(u.glow.value, '#3a200f', '#8a4a22', '#d98a4c'); u.stars.value = Math.max(0, 0.7 - d * 1.5); u.clouds.value = 0.35;
      /* the realistic picture reads the same sky from its definition */ const x = (c: THREE.Color) => '#' + c.getHexString(); g.level.skyDef = { ...g.level.skyDef, top: x(u.top.value), horizon: x(u.hor.value), ground: x(u.gnd.value), glow: x(u.glow.value), glowDir: EAST, stars: u.stars.value, clouds: 0.35 }; } set(this.u.hor.value, '#2a3044', '#55586a', '#a79c98'); G.uFogColor.value.copy(this.u.hor.value);
    /* the morning is baked as a layer of its own and faded in */ G.uFlash.value.setRGB(d * 0.29, d * 0.29, d * 0.3); for (const l of this.lamps) l.m.uniforms.uOpacity.value = (g.time * 0.7 + l.ph) % 1 < 0.5 ? 0.85 : 0.12;
  }
}
const c2 = new THREE.Color();
