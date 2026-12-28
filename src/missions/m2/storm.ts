/** The storm: hum in the wires, flash, count, thunder. Everything the mission is about hangs on these four. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { G } from '../../core/psmaterial';
import { hash, rng } from '../../core/rng';

/** Seconds a roll covers a shot, on Expert; on the other levels it rolls on for `LONGER`: whoever waits for the crack before he touches the Major's door is through it, on him and has fired after three seconds. */
const TICK = 1 / 120, LOUD = 3.4, LONGER = 1.1;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Seconds from flash to thunder at mission time T: 5 s far off, 1.5 s overhead at about seven minutes, then away again. */
export const delayAt = (T: number) => 1.5 + 3.5 * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * T / 410), 1.15);
/** Two soft swells within half a second, then dark. Never more than two. */
export const flashCurve = (t: number) => { if (t < 0 || t > 1.5) return 0; const p = (s: number, r: number, d: number) => (t < s ? 0 : t < s + r ? smooth(0, 1, (t - s) / r) : Math.exp(-(t - s - r) / d)); return Math.max(p(0, 0.08, 0.13), 0.62 * p(0.36, 0.1, 0.2)); };
/** Recordings whose roll begins at `lead` seconds and stays loud for as long as the cover lasts. */
const NEAR = [{ v: 1, lead: 0 }, { v: 3, lead: 0 }], FAR = [{ v: 1, lead: 0 }, { v: 2, lead: 0.7 }];

export interface StormState { flash: number; roll: number; n: number; dir: number }
type LayerX = { name: string };
type LevelX = { layers: LayerX[]; addLayer(l: LayerX, w: number): void; dirty: boolean };

export class Storm {
  private bolt = new THREE.Group(); private glow: THREE.Mesh; private uBolt = { value: 0 }; private uGlow = { value: 0 }; private uSeed = { value: 0 }; private elmo: THREE.Points; private uElmo = { value: 0 };
  private base = new THREE.Color(); private hum: { stop(f?: number): void; setGain(g: number, t?: number): void } | null = null; private shown = -1; private rolled = -1; private crackled = -1; private coming: ReturnType<Game['sound']> | null = null; private side = 0; private fogC = new THREE.Color(); private voices: { setGain(g: number, t?: number): void; at: number }[] = []; private arcT = 0;
  constructor(private g: Game, private clock: () => number, private tips: [number, number, number][], private radios: [number, number, number][], fog: string) {
    this.base.set(fog); if (!g.vars.storm) g.vars.storm = { flash: 5.5, roll: 5.5 + delayAt(5.5), n: 0, dir: 0 } satisfies StormState;
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...add, uniforms: { k: this.uGlow, s: this.uSeed }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 q; uniform float k, s; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1))) * 43758.5); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); } void main(){ float c = n(q * 3. + s) * .5 + n(q * 7. + s * 3.) * .3 + n(q * 15. + s) * .2; float r = length(q * vec2(1., 1.25)); float a = pow(max(0., 1. - r), 1.7) * (.35 + 1.1 * smoothstep(.3, .75, c)); gl_FragColor = vec4(vec3(.52,.62,1.) * a * k, 1.); }' })); this.glow.frustumCulled = false; this.glow.renderOrder = -8; this.glow.visible = false; this.glow.name = 'bolt glow'; g.level.scene.add(this.glow);
    this.bolt.renderOrder = -7; this.bolt.visible = false; g.level.scene.add(this.bolt);
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(tips.flat(), 3)); eg.setAttribute('i', new THREE.Float32BufferAttribute(tips.map((_, i) => i), 1));
    this.elmo = new THREE.Points(eg, new THREE.ShaderMaterial({ ...add, uniforms: { k: this.uElmo, t: G.uTime }, vertexShader: 'attribute float i; uniform float k, t; varying float a; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); a = k * (.7 + .3 * sin(t * 9. + i * 2.4)); gl_Position = projectionMatrix * p; gl_PointSize = clamp(260. / max(1., -p.z), 5., 60.); }', fragmentShader: 'varying float a; void main(){ vec2 q = gl_PointCoord - .5; float r = length(q) * 2.; float v = pow(max(0., 1. - r), 2.4) + .8 * smoothstep(.22, 0., r); gl_FragColor = vec4(vec3(.36,.5,1.) * v * a, 1.); }' })); this.elmo.frustumCulled = false; this.elmo.renderOrder = 3; this.elmo.name = 'elmo'; this.elmo.userData.hdOwn = { kind: 'glows', c: [0.22, 0.36, 1], s: 0.42, k: () => this.uElmo.value, damp: 1.4, shiver: 0.35 }; g.level.scene.add(this.elmo); this.strike(0); /* never seen: so that the first real one finds its program built */
  }
  get s() { return this.g.vars.storm as StormState; }
  /** how long a roll covers */ get loud() { return this.g.skill.expert ? LOUD : LOUD + LONGER; }
  /** it dies away as the cover ends, not before */ get fade() { return this.g.skill.expert ? 0.5 : 0.25; }
  /** How much of a noise the thunder swallows now. */
  mask() { const t = this.clock() - this.s.roll; return t < 0 || t > this.loud ? 0 : 0.97 * Math.min(1, t / 0.12) * smooth(this.loud, this.loud - 0.35, t); }
  /** Seconds of cover left, 0 when there is none. */
  left() { const t = this.clock() - this.s.roll; return t < 0.1 ? 0 : Math.max(0, this.loud - 0.35 - t); }
  get lead() { return this.g.skill.expert ? 1.4 : 2.3; }
  /** 0..1 while the wires sing before a strike. */
  warn() { const t = this.s.flash - this.clock(); return t > 0 && t < this.lead ? 1 - t / this.lead : 0; }

  step() {
    const T = this.clock(), s = this.s, t = T - s.flash, near = smooth(5, 1.5, s.roll - s.flash), k = 0.72 + 0.28 * near, g = this.g;
    // the warning
    const w = this.warn(), quiet = g.silent;
    if (w > 0 && !quiet) { if (!this.hum) this.hum = g.sound('emergency_hum', undefined, 0.02, { loop: true, rate: 2.6, bus: 'sfx' }) as never; this.hum!.setGain(0.3 + 2.4 * w * w, 0.08); if (T > this.arcT) { this.arcT = T + 0.35 + 0.5 * (1 - w); const p = this.tips[Math.floor(hash(T * 7.1) * this.tips.length)]; g.sound('power_arc', p, 0.35 + 0.5 * w, { rate: 1.5, ref: 9, occlude: false }); } } else if (this.hum) { this.hum.stop(0.12); this.hum = null; }
    this.uElmo.value += ((w > 0 ? 0.25 + w * 0.9 : 0) - this.uElmo.value) * 0.08;
    // the flash
    const f = t >= 0 ? flashCurve(t) * k : 0; g.lightning = f; G.uFlash.value.setRGB(0.84 * f, 0.92 * f, 1.06 * f); this.fogC.copy(this.base); this.fogC.r += 0.105 * f; this.fogC.g += 0.13 * f; this.fogC.b += 0.18 * f; G.uFogColor.value.copy(this.fogC);
    if (t >= 0 && this.shown !== s.n) { this.shown = s.n; if (s.n === 0 && g.skill.easy) g.after(2.2 /* the first line on the screen has been read by then, and the thunder is still three seconds off */, () => g.tell('That was the flash. Now count. A dull rumble may come first: wait for the loud thunder, and fire while it rolls.')); if (!quiet) { this.strike(near); for (const r of this.radios) if (Math.hypot(r[0] - g.player.pos.x, r[2] - g.player.pos.z) < 11) g.sound('radio_squelch', r, 0.55, { rate: 0.7 }); } }
    this.bolt.visible = this.glow.visible = f > 0.004; this.uGlow.value = f * (0.5 + 0.35 * near); this.uBolt.value = t < 0.36 ? Math.min(1, f * 1.5) : f;
    // the thunder
    // before the crack one hears it come, far off: dull, and some thirty decibels below what covers a shot. With the crack it opens up, so that there is one moment at which the thunder begins
    const v = this.pick(near); if (this.rolled !== s.n && T >= s.roll - v.far.lead) { this.rolled = s.n; if (!quiet) { const early = T < s.roll - 0.02, h = g.sound('thunder_far', undefined, early ? 0.42 : 1.5 + near, { variant: v.far.v, dull: early ? 140 : undefined }); if (early) this.coming = h; this.voices.push({ setGain: (a, b) => h.setGain(a, b), at: s.roll + this.loud - this.fade }); } }
    if (this.crackled !== s.n && T >= s.roll) { this.crackled = s.n; this.coming?.setGain(1.5 + near, 0.05); this.coming?.clear(0.05); this.coming = null; if (!quiet) { const h = g.sound('thunder_near', undefined, 0.55 + 0.45 * near, { variant: v.near.v }); this.voices.push({ setGain: (a, b) => h.setGain(a, b), at: s.roll + this.loud - this.fade }); } }
    this.voices = this.voices.filter((q) => { if (T < q.at) return true; q.setGain(0.16, 0.7); return false; });
    // turn the light round between strikes, when nobody can see it happen
    if (this.side !== s.dir && T > s.roll + 1) this.swap(s.dir);
    if (T > s.roll + this.loud + 0.6) { const x = g.skill.expert, first = s.n < 2 && !x, gap = first ? 11.5 : rng.range(x ? 20 : 14, x ? 34 : 24), n = Math.max(s.flash + gap, T + 2.6); g.vars.storm = { flash: n, roll: n + delayAt(n), n: s.n + 1, dir: hash(s.n * 3.7 + 1) > 0.5 ? 1 : 0 } satisfies StormState; }
  }
  private pick(near: number) { const n = this.s.n; return { near: NEAR[n % NEAR.length], far: FAR[(n >> 1) % FAR.length], nearness: near }; }
  /** The second set of flash shadows lives in its own light layer. */
  swap(d: number) { const L = this.g.level as unknown as LevelX, a = L.layers?.find((l) => l.name === '!boltA'), b = L.layers?.find((l) => l.name === '!boltB'); this.side = d; if (!a || !b) return; L.addLayer(a, d ? 0 : 1); L.addLayer(b, d ? 1 : 0); L.dirty = true; }

  /** A fresh bolt behind the ridge, in the quarter the light comes from. */
  private strike(near: number) {
    const s = this.s, r = (i: number) => hash(s.n * 17.3 + i * 1.7 + 0.3), base = s.dir ? Math.atan2(0.66, -0.42) : Math.atan2(-0.62, 0.5), az = base + (r(1) - 0.5) * 0.9, D = 170 - 45 * near, cx = 34 + Math.sin(az) * D, cz = 28 + Math.cos(az) * D; this.uSeed.value = r(2) * 50;
    for (const o of [...this.bolt.children]) { (o as THREE.Mesh).geometry.dispose(); this.bolt.remove(o); }
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), pos: number[] = [], uv: number[] = [], idx: number[] = [], P = (x: number, y: number) => new THREE.Vector3(cx + right.x * x, y, cz + right.z * x);
    const strand = (pts: [number, number][], w: number, a: number) => { for (let i = 0; i < pts.length; i++) { const p = P(...pts[i]), q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy) || 1, k = w * (1 - 0.55 * i / pts.length); for (const e of [-1, 1]) { pos.push(p.x + right.x * -dy / L * k * e, p.y + dx / L * k * e, p.z + right.z * -dy / L * k * e); uv.push(e, a * (1 - 0.35 * i / pts.length)); } if (i) { const v = pos.length / 3; idx.push(v - 4, v - 3, v - 2, v - 3, v - 1, v - 2); } } };
    let c = 10; const walk = (x: number, y: number, y1: number, drift: number, step: number): [number, number][] => { const p: [number, number][] = [[x, y]]; while (y > y1) { const j = r(c++); y -= step * (0.5 + j); x += (r(c++) - 0.5) * step * 1.9 + drift * step; p.push([x, y]); } return p; };
    const main = walk((r(3) - 0.5) * 20, 104, -8, (r(4) - 0.5) * 0.5, 4.2); strand(main, 7, 0.16); strand(main, 0.62, 1.4);
    for (let i = 0; i < 5; i++) { const at = main[Math.floor((0.12 + 0.62 * r(40 + i)) * main.length)], len = 16 + 26 * r(50 + i), b = walk(at[0], at[1], at[1] - len, (r(60 + i) > 0.5 ? 1 : -1) * (0.5 + 0.6 * r(70 + i)), 3.1); strand(b, 3, 0.07); strand(b, 0.3, 0.75); if (i < 3) { const q = b[Math.floor(b.length / 2)], e = walk(q[0], q[1], q[1] - len * 0.4, (r(80 + i) - 0.5) * 2, 2.4); strand(e, 0.2, 0.45); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.bmat ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: this.uBolt }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float k; void main(){ float e = 1. - abs(q.x); gl_FragColor = vec4(mix(vec3(.5,.6,1.), vec3(1.), clamp(q.y, 0., 1.)) * e * sqrt(e) * q.y * k, 1.); }' });
    const m = new THREE.Mesh(g, this.bmat); m.frustumCulled = false; m.renderOrder = -7; m.name = 'bolt'; m.userData.hdOwn = { kind: 'bolt', k: () => this.uBolt.value }; this.bolt.add(m);
    this.glow.position.set(cx + right.x * main[0][0], 74, cz + right.z * main[0][0]); this.glow.rotation.set(0, az + Math.PI, 0); this.glow.scale.set(230, 150, 1);
  }
  private bmat: THREE.ShaderMaterial | null = null;
}
