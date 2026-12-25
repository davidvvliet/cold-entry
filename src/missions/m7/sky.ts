/** Outside: a sea of fog with the city glowing under it, the tops that stand out of it, and the morning that comes up in the east while he works. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { G, psMaterial } from '../../core/psmaterial';
import { AIR, P, R, S, T, T0, ring } from './plan';

const TOP = -21, mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Other high things of the city: x, z, height over the fog, half width, kind. */
const TOPS: [number, number, number, number, 'block' | 'stack' | 'spire' | 'mast'][] = [[88, -62, 7, 7, 'block'], [104, -48, 11, 6, 'block'], [120, -70, 5, 9, 'block'], [150, 22, 26, 2.6, 'stack'], [158, 30, 26, 2.6, 'stack'], [70, 74, 10, 1.7, 'spire'], [-66, 92, 6, 8, 'block'], [-120, 60, 30, 0.9, 'mast'], [-96, -88, 9, 7, 'block'], [-112, -74, 5, 7, 'block'], [22, -132, 17, 2.4, 'stack'], [-40, 150, 9, 6, 'block'], [44, 160, 6, 9, 'block'], [96, 118, 24, 0.8, 'mast']];

export class Sky {
  /** 0 night to 1 morning */ day = 0; private fog: THREE.ShaderMaterial; private far: THREE.ShaderMaterial; private lamps: { m: { uniforms: { uOpacity: { value: number } } }; ph: number }[] = [];
  constructor(private g: Game) {
    const sc = g.level.scene; this.fog = new THREE.ShaderMaterial({ uniforms: { uTime: G.uTime, day: { value: 0 }, hor: { value: new THREE.Color() }, eye: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: `varying vec3 w; uniform float uTime, day; uniform vec3 hor, eye;
      float h(vec2 p){ p = mod(p, 311.); return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float f(vec2 p){ return n(p) * .5 + n(p * 2.1 + 7.) * .27 + n(p * 4.3 + 3.) * .15 + n(p * 9.1) * .08; }
      void main(){ vec2 p = w.xz * .035 + vec2(uTime * .006, uTime * .002); p += .6 * vec2(n(p * .7 + 4.), n(p * .7 + 11.)); float a = f(p), e = f(p + vec2(.16, .02)), lit = clamp((a - e) * 3.2 + .5, 0., 1.);
        vec3 night = mix(vec3(.016, .02, .032), vec3(.05, .06, .085), a), morn = mix(vec3(.13, .16, .23), vec3(.52, .47, .46), clamp(a * .7 + lit * .55 - .12, 0., 1.)); vec3 c = mix(night, morn, day);
        float city = smoothstep(.42, .78, n(w.xz * .021 + 5.)) * .8 + smoothstep(.6, .9, n(w.xz * .06)) * .5; c += vec3(1., .5, .18) * city * (1. - a * .8) * .17 * (1. - day * .8);
        float d = length(w.xz - eye.xz); gl_FragColor = vec4(mix(c, hor, smoothstep(60., 205., d)), 1.); }` });
    const disc = new THREE.Mesh(new THREE.RingGeometry(5.35, 212, 48, 6), this.fog); disc.rotation.x = -Math.PI / 2; disc.position.y = TOP; disc.updateMatrixWorld(); sc.add(disc);
    this.far = new THREE.ShaderMaterial({ uniforms: { hor: this.fog.uniforms.hor, day: this.fog.uniforms.day }, vertexShader: 'varying float d; varying float y; attribute float lit; varying float l; void main(){ l = lit; vec4 q = modelMatrix * vec4(position, 1.); y = q.y; vec4 v = viewMatrix * q; d = length(v.xyz); gl_Position = projectionMatrix * v; }', fragmentShader: `varying float d; varying float y; varying float l; uniform vec3 hor; uniform float day; void main(){ vec3 c = mix(vec3(.012, .014, .02), vec3(.12, .12, .15), day); c += vec3(1., .72, .36) * l * .5; float k = max(smoothstep(40., 235., d), smoothstep(${(TOP + 5).toFixed(1)}, ${TOP.toFixed(1)}, y)); gl_FragColor = vec4(mix(c, hor, k * .9), 1.); }` });
    const pos: number[] = [], lit: number[] = [], box = (x: number, z: number, w: number, d: number, y0: number, y1: number, w1 = w, d1 = d, l = 0) => { const q = (a: number[], b: number[], c: number[], e: number[]) => { pos.push(...a, ...b, ...c, ...a, ...c, ...e); for (let i = 0; i < 6; i++) lit.push(l); }, A = (sx: number, sz: number, up: boolean) => (up ? [x + sx * w1, y1, z + sz * d1] : [x + sx * w, y0, z + sz * d]); for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) q(A(a[0], a[1], false), A(b[0], b[1], false), A(b[0], b[1], true), A(a[0], a[1], true)); q(A(-1, 1, true), A(1, 1, true), A(1, -1, true), A(-1, -1, true)); };
    for (const [i, [x, z, h, w, k]] of TOPS.entries()) {
      if (k === 'block') { box(x, z, w, w * 0.45, TOP - 4, TOP + h); box(x + w * 0.3, z, w * 0.2, w * 0.2, TOP + h, TOP + h + 1.6); const L = Math.hypot(x, z), nx = -x / L, nz = -z / L; for (let j = 0; j < 5; j++) if ((i * 7 + j * 5) % 3 === 0) box(x + ((j - 2) / 2.6) * w * Math.abs(nz) + nx * w * 1.02, z + ((j - 2) / 2.6) * w * 0.4 * Math.abs(nx) + nz * w * 0.48, 0.4, 0.4, TOP + h - 2.6 - (j % 2) * 1.8, TOP + h - 1.8 - (j % 2) * 1.8, 0.4, 0.4, 1); }
      else if (k === 'stack') box(x, z, w, w, TOP - 4, TOP + h, w * 0.7, w * 0.7); else if (k === 'spire') { box(x, z, w, w, TOP - 4, TOP + h * 0.45); box(x, z, w, w, TOP + h * 0.45, TOP + h, 0.05, 0.05); } else box(x, z, w, w, TOP - 4, TOP + h, 0.12, 0.12);
      if (k === 'stack' || k === 'mast') for (const q of k === 'mast' ? [1, 0.55] : [0.97]) this.lamp(x, TOP + h * q + 0.4, z, 3.4, i * 0.37);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('lit', new THREE.Float32BufferAttribute(lit, 1)); this.far.side = THREE.DoubleSide; const city = new THREE.Mesh(geo, this.far); city.frustumCulled = false; sc.add(city);
    for (const y of [2.9, 8.9, 14.9]) for (const s of [-1, 1]) this.lamp(s * 0.6, P + 2.9 + y, s * 0.6, 1.5, 0);
    // ---- wind, machines, tubes
    g.loop('amb_wind_mountain', [0, P + 3, 0], 0.9, { r: 22, ref: 9 }); g.loop('amb_wind_snow', [-15.6, S + 1, -3], 0.8, { r: 17, ref: 5 }); { const [x, z] = ring(5, 15); g.loop('amb_wind_snow', [x, T + 1, z], 0.75, { r: 17, ref: 5 }); } g.loop('amb_wind_mountain', [0, -8, 0], 0.6, { r: 14, ref: 6 });
    g.loop('amb_server', [10, 1, -3], 0.55, { r: 11, ref: 3 }); g.loop('amb_generator', [2.2, 1.4, -11], 0.5, { r: 14, ref: 3.4 }); g.loop('amb_vent', [-9.6, 1.6, -3], 0.7, { r: 12, ref: 3 }); g.loop('amb_fluorescent', [0, 2.4, 5.2], 0.3, { r: 8, ref: 2 }); g.loop('amb_fluorescent', [-2, S + 2.4, -6.2], 0.3, { r: 8, ref: 2 }); g.loop('amb_office', [1, S + 1.4, 10], 0.35, { r: 11, ref: 4 }); g.loop('amb_vent', [-2.9, 3, -3], 0.35, { r: 6, ref: 2 }); void R;
    this.step(); g.every(0.25, () => this.step());
  }
  private lamp(x: number, y: number, z: number, size: number, ph: number) { const m = psMaterial({ tex: 'light_glow', light: 'dynamic', glow: 1, add: true, color: '#ff2a18', opacity: 0.8 }) as unknown as THREE.ShaderMaterial & { uniforms: { uOpacity: { value: number } } }; m.depthWrite = false; const e = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); e.position.set(x, y, z); e.onBeforeRender = (_r, _s, c) => { e.quaternion.copy(c.quaternion); e.updateMatrixWorld(); e.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse, e.matrixWorld); }; this.g.level.scene.add(e); this.lamps.push({ m, ph }); }
  private step() {
    const g = this.g, k = Math.min(1, g.time / (AIR - T0)); /* most of it comes while he is there: the first quarter of an hour goes from night to blue */ const d = this.day = mix(0.62 * smooth(0, 0.36, k), 1, smooth(0.3, 1, k)); this.fog.uniforms.day.value = d; this.fog.uniforms.eye.value.copy(g.player.pos);
    const sky = (g.level as unknown as { sky: THREE.Mesh | null }).sky, u = (sky?.material as THREE.ShaderMaterial | undefined)?.uniforms; const set = (c: THREE.Color, a: string, b: string, e: string) => { c.set(a); if (d < 0.6) c.lerp(c2.set(b), d / 0.6); else c.set(b).lerp(c2.set(e), (d - 0.6) / 0.4); return c; };
    if (u) { set(u.top.value, '#04060d', '#16243e', '#40608c'); set(u.hor.value, '#1c2230', '#55586a', '#a79c98'); set(u.gnd.value, '#1c2230', '#55586a', '#a79c98'); set(u.glow.value, '#1a0d06', '#8a4a22', '#d98a4c'); u.stars.value = Math.max(0, 0.7 - d * 1.5); u.clouds.value = 0.35; } set(this.fog.uniforms.hor.value, '#1c2230', '#55586a', '#a79c98'); G.uFogColor.value.copy(this.fog.uniforms.hor.value);
    /* the morning is baked as a layer of its own and faded in */ G.uFlash.value.setRGB(d * 0.29, d * 0.29, d * 0.3); for (const l of this.lamps) l.m.uniforms.uOpacity.value = (g.time * 0.7 + l.ph) % 1 < 0.5 ? 0.85 : 0.12;
  }
}
const c2 = new THREE.Color();
