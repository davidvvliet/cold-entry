/**
 * Everything on a picture tube, and the small things that move with it: reels, lamps, cords, clock hands.
 * The realistic picture knows no shaders of a mission: there the same pictures are written into one texture, a cell per tube, on ordinary glowing glass (`real`).
 * The surveillance cameras take two pictures a second. They are drawn small, one camera after the other, and only while somebody can see a monitor or a recorder runs.
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder, type V3 } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { piece } from '../../core/piece';
import { G, psMaterial, setProbe, type Probe, type PsMaterial } from '../../core/psmaterial';
import { PlayerBody } from '../../actors/playerBody';
import { texture } from '../../core/assets';
import { FPS, MAXF, type Cctv, type Pic } from './cctv';
import { CK, DESK, TVSET, VT, WALL, glassOf } from './kit';
import { jackPos, keyPos, type Rules } from './rules';
import { CAMS, CHECK, CHECK_YAW, CLOCKS, S, SET, SET_YAW, AIR, T0, TIMER, VTR } from './plan';

const W = 128, H = 96, COLS = 12, ROWS = MAXF / COLS, D2R = Math.PI / 180;
type Source = () => Pic;
interface Screen { e: THREE.Mesh; m: THREE.ShaderMaterial; src: Source; group: number; /** the same glass in the realistic picture */ hd?: THREE.Mesh; was?: string }
const AC = 8; let shade: Float32Array | null = null, curve: Uint8Array | null = null;
const VERT = 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
/** Grey tube: scan lines, a slow hum bar, snow, and a jump while the picture changes. */
const FRAG = `varying vec2 u; uniform sampler2D map; uniform vec4 cell; uniform float dead, on, gain, colour, jump, uTime, seed;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime * 3.1 + seed) * 43758.5453); }
  void main(){ vec2 c = u - .5; vec2 p = u + c * dot(c, c) * .09; float roll = jump > 0. ? fract(p.y + jump * 1.7) : p.y; p.y = roll; p.x += jump * .06 * (h(vec2(floor(p.y * 40.), 1.)) - .5);
    vec3 t = texture2D(map, cell.xy + clamp(p, .006, .994) * cell.zw).rgb; float l = dot(t, vec3(.3, .59, .11)); vec3 q = mix(vec3(pow(l * gain, .82)) * vec3(.86, 1., .98), t * gain, colour);
    float n = h(floor(u * vec2(96., 72.))); q = mix(vec3(n * (gain > 2. ? .8 : .13) + .012), q + (n - .5) * .045, on); q *= .86 + .14 * step(.5, fract(u.y * 48.)); q *= 1. + .1 * smoothstep(.12, 0., abs(fract(u.y + uTime * .11) - .5)); q *= 1. - dot(c, c) * .9; vec3 o = max(q, 0.) + .012; if (dead > 0.) { float k = 1. - dead; o = mix(o * .015, o + vec3(.9, 1., .95) * dead * k * 3., smoothstep(.5 * k * k + .012, .5 * k * k, abs(u.y - .5)) * step(.001, k)); } gl_FragColor = vec4(o, 1.); }`;

export class Screens {
  private live: THREE.WebGLRenderTarget[]; private tapes: THREE.WebGLRenderTarget[]; private cams: THREE.PerspectiveCamera[]; private list: Screen[] = []; private groups: THREE.Vector3[] = []; private card: THREE.Texture; private black: THREE.Texture;
  private quad: THREE.Mesh; private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private blitScene = new THREE.Scene(); private body = new PlayerBody(); private skin: PsMaterial; private pb: Probe = { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(0, 1, 0), flash: 0 };
  private hands: { g: THREE.Object3D; per: number }[] = []; private lamps: { on: THREE.Object3D; off: THREE.Object3D; lit: () => boolean }[] = []; private reels: { g: THREE.Object3D; v: number }[] = []; private cords: THREE.Object3D[] = []; private cordKey = ''; private n = 0; private close = false; private filled = new Set<number>();
  constructor(private g: Game, private r: Rules) {
    const tv = r.tv, rt = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false }); this.live = CAMS.map(() => rt(W, H)); this.live.push(rt(W, H)); this.tapes = [0, 1, 2].map(() => rt(W * COLS, H * ROWS));
    this.cams = CAMS.map((c) => { const q = new THREE.PerspectiveCamera(c.fov, W / H, 0.12, 40); q.position.set(...c.pos); q.lookAt(...c.at); q.updateMatrixWorld(); return q; }); { const q = new THREE.PerspectiveCamera(30, W / H, 0.5, 30); q.position.set(-2.4, S + 1.32, 8.6); q.lookAt(-2.4, S + 1.14, 12); q.updateMatrixWorld(); this.cams.push(q); }
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true; this.card = texture('m7_card');
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, cell: { value: new THREE.Vector4(0, 0, 1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D map; uniform vec4 cell; void main(){ gl_FragColor = vec4(texture2D(map, cell.xy + u * cell.zw).rgb, 1.); }' })); this.quad.frustumCulled = false; this.blitScene.add(this.quad);
    this.skin = psMaterial({ tex: 'suit_black', light: 'dynamic' }); this.body.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = this.skin; });
    // ---- every tube in the tower
    const d = (n: number): Source => () => tv.into('D' + n), P = DESK, sg = glassOf(P.small.w, P.small.h, P.small.d), bg = glassOf(P.big.w, P.big.h, P.big.d), wg = glassOf(WALL.w, WALL.h, WALL.d), vg = glassOf(VT.tube.w, VT.tube.h, VT.tube.d);
    const wall: V3 = [10.1, 0, -6.22]; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * WALL.dx; this.tube(wall, 0, [x, WALL.y1, 0.24], wg, () => tv.out('C' + (i + 1)), 0); this.tube(wall, 0, [x, WALL.y0, 0.24], wg, d(i + 1), 0); }
    for (const v of [0, 1, 2]) this.tube(VTR[v], -90, [VT.tube.x, VT.tube.y - 0.03, VT.tube.z - 0.05], vg, () => tv.out('V' + (v + 1)), 0);
    /* what the last cord brings, beside the bay */ this.tube(CHECK, CHECK_YAW, [0, 0, 0], glassOf(CK.w, CK.h, CK.d), () => { const k = Object.keys(tv.s.cords).filter((n) => n[0] === 'D' || n[0] === 'I').pop(); return k ? tv.into(k) : { k: 'black' }; }, 0);
    const desk = (at: V3, yaw: number, ids: number[], group: number) => ids.forEach((n, i) => this.tube(at, yaw, [(i - (ids.length - 1) / 2) * P.small.dx, P.small.y, P.small.z], sg, d(n), group));
    desk([0, S, -12.58], 0, [1, 2, 3, 4, 5, 6], 1); this.tube([0, S, -12.58], 0, [0, P.big.y, P.big.z], bg, () => (tv.sel ? tv.into('D' + tv.sel) : { k: 'black' }), 1); desk([-7.0, 0, -9.2], 90, [1, 2, 3], 2); desk([12.4, S, 2.0], -90, [4, 5], 3);
    /* what the station sends, on the guests' set in the restaurant */ this.tube(SET, SET_YAW, [0, TVSET.y, 0], glassOf(TVSET.w, TVSET.h, TVSET.d), () => (r.v.main && r.v.reserve ? { k: 'snow' } : r.show ?? { k: 'studio' }), 4);
    this.groups = [new THREE.Vector3(9.8, 1.4, -3.6), new THREE.Vector3(0, S + 1.2, -12), new THREE.Vector3(-6.8, 1.2, -9.2), new THREE.Vector3(11.4, S + 1.2, 2), new THREE.Vector3(SET[0], SET[1] + 1, SET[2])];
    { const rows = Math.ceil(this.list.length / AC); this.atlas = new THREE.DataTexture(new Uint8Array(AC * W * rows * H * 4).map((_, i) => (i % 4 === 3 ? 255 : 14)) /* a tube nobody has come near yet: grey glass */, AC * W, rows * H); this.atlas.magFilter = THREE.LinearFilter; this.atlas.minFilter = THREE.LinearFilter; this.atlas.needsUpdate = true; const m = psMaterial({ tex: this.atlas, light: 'dynamic', glow: 1 });
      for (const [i, s] of this.list.entries()) { const old = s.e.geometry as THREE.PlaneGeometry, h = old.clone(), uv = h.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i % AC + 0.004 + uv.getX(k) * 0.992) / AC, (Math.floor(i / AC) + 0.005 + uv.getY(k) * 0.99) / rows); s.hd = new THREE.Mesh(h, m); s.hd.position.copy(s.e.position); s.hd.rotation.copy(s.e.rotation); s.hd.visible = false; g.level.scene.add(s.hd); s.hd.updateMatrixWorld(); } }
    // ---- lamps: what is on the air, what records, what he looks at, who has turned his key
    for (const v of [0, 1, 2]) {
      this.lamp([VTR[v][0] - 0.1, 1.83, VTR[v][2]], -90, 'red', 0.16, 0.06, () => { const a = tv.onAir(v); return a.length > 0 && !(a.some((n) => tv.worry(n) > 0.4) && Math.floor(g.time * 5) % 2 === 0); }); const k = keyPos(v, 'rec'), q = keyPos(v, 'play'); this.lamp([k[0] - 0.005, k[1], k[2]], -90, 'red', 0.05, 0.035, () => tv.s.vtr[v].mode === 'rec', -0.55); this.lamp([q[0] - 0.005, q[1], q[2]], -90, 'green', 0.05, 0.035, () => tv.s.vtr[v].mode === 'play' || !!tv.s.vtr[v].air, -0.55);
      for (const [i, p] of VT.reel.entries()) { const o = this.piece('m7_reel', [VTR[v][0] - p[2] - 0.01, p[1] + 0.04, VTR[v][2] + p[0]], -90, {}); o.rotation.set(0, 0, 0); o.quaternion.setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.02, 0, 0))); o.userData.q = o.quaternion.clone(); this.reels.push({ g: o, v }); void i; }
    }
    for (const c of CAMS) { const f = new THREE.Vector3(c.at[0] - c.pos[0], 0, c.at[2] - c.pos[2]).normalize(); this.lamp([c.pos[0] + f.x * 0.09 + f.z * 0.045, c.pos[1] + 0.045, c.pos[2] + f.z * 0.09 - f.x * 0.045], Math.atan2(f.x, f.z) / D2R, 'red', 0.018, 0.018, () => tv.sel === c.id && !tv.s.dead.includes(c.id)); this.lamp([(c.id - 3.5) * 0.12, S + 0.865, -12.59], 0, 'yellow', 0.05, 0.03, () => tv.lamp(c.id)); }
    // ---- clocks
    for (const [x, y, z, yaw] of [...CLOCKS, [TIMER[0] + 0.05, TIMER[1] + 0.07, TIMER[2], 90] as [number, number, number, number]]) { const k = x === TIMER[0] + 0.05 ? 0.55 : 1, f = new THREE.Vector3(Math.sin(yaw * D2R), 0, Math.cos(yaw * D2R)); for (const [l, w, per, o] of [[0.085, 0.016, 43200, 0.056], [0.13, 0.011, 3600, 0.059]] as const) this.hands.push({ g: this.piece('m7_hand', [x + f.x * o, y, z + f.z * o], yaw, { l: l * k, w: w * k }), per }); }
    this.clocks(g.time);
    // ---- pictures
    g.every(0.5 / 7, () => { if (!g.silent) this.step(); }, 0); const old = g.dispose.bind(g); g.dispose = () => { for (const t of [...this.live, ...this.tapes]) t.dispose(); this.atlas.dispose(); old(); };
    g.every(1, () => this.clocks(g.time)); g.every(0.1, () => this.small(), 0);
  }
  private piece(name: string, p: V3, yaw: number, o: Record<string, unknown>) { const e = piece(name, o); e.position.set(...p); e.rotation.y = yaw * D2R; this.g.level.scene.add(e); e.updateMatrixWorld(true); this.g.level.lightObj(e, new THREE.Vector3(...p)); return e; }
  private lamp(p: V3, yaw: number, c: string, w: number, h: number, lit: () => boolean, tilt = 0) { const [on, off] = [true, false].map((q) => { const e = this.piece('m7_lamp', p, yaw, { c, w, h, on: q }); if (tilt) e.rotation.set(tilt, yaw * D2R, 0, 'YXZ'); e.updateMatrixWorld(true); return e; }); on.visible = false; this.lamps.push({ on, off, lit }); }
  private tube(at: V3, yaw: number, p: V3, q: ReturnType<typeof glassOf>, src: Source, group: number) {
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { map: { value: this.black }, cell: { value: new THREE.Vector4(0, 0, 1, 1) }, on: { value: 0 }, dead: { value: 0 }, gain: { value: 1.7 }, colour: { value: 0 }, jump: { value: 0 }, seed: { value: this.list.length * 0.37 }, uTime: G.uTime } });
    const e = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), m); e.name = 'tube'; e.userData.classicOnly = true; /* its twin is `hd` */ const a = yaw * D2R, x = p[0] + q.x, z = p[2] + q.z; e.position.set(at[0] + x * Math.cos(a) + z * Math.sin(a), at[1] + p[1] + q.y - q.h / 2 + (q.h / 2 + 0.015) - 0.015, at[2] - x * Math.sin(a) + z * Math.cos(a)); e.position.y = at[1] + p[1] + 0.015 + q.h / 2; e.rotation.y = a; this.g.level.scene.add(e); this.list.push({ e, m, src, group });
  }
  private clocks(t: number) { if (this.r.show) t = AIR - T0 + 8; for (const h of this.hands) { h.g.rotation.z = -((T0 + t) % h.per) / h.per * Math.PI * 2; h.g.updateMatrixWorld(true); } }

  // ---- the realistic picture ------------------------------------------------------------------------------------
  private atlas!: THREE.DataTexture; private px = new Uint8Array(W * H * 4); private cardPx: Uint8Array | null = null;
  private read(t: THREE.WebGLRenderTarget, x = 0, y = 0) { this.g.pipe.renderer.readRenderTargetPixels(t, x, y, W, H, this.px); return this.px; }
  private cardPixels() {
    const img = this.card.image as CanvasImageSource & { width?: number } | undefined; if (this.cardPx || !img?.width) return this.cardPx; const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d')!; q.translate(0, H); q.scale(1, -1); q.drawImage(img, 0, 0, W, H); return (this.cardPx = new Uint8Array(q.getImageData(0, 0, W, H).data));
  }
  /** One tube into its cell: grey and hard like the shader above, with snow, lines and darker corners. */
  private paint(i: number, src: Uint8Array | null, colour: boolean, dead: number) {
    if (!shade) { shade = new Float32Array(W * H); curve = new Uint8Array(256); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = x / W - 0.5, b = y / H - 0.5; shade[y * W + x] = (y % 2 ? 1 : 0.86) * (1 - (a * a + b * b) * 0.9); } for (let k = 0; k < 256; k++) curve[k] = 184 * Math.pow(Math.min(1, k / 255 * 1.35), 1.35) /* darker and harder than in the old picture: here the tube itself shines */; }
    const d = this.atlas.image.data as Uint8Array, row = AC * W * 4, x0 = (i % AC) * W * 4, y0 = Math.floor(i / AC) * H, k = 1 - dead, half = H * (0.5 * k * k + 0.012);
    for (let y = 0; y < H; y++) { let o = (y0 + y) * row + x0, p = y * W * 4; const dark = dead > 0 && (dead >= 1 || Math.abs(y - H / 2) > half), line = dead > 0 && !dark ? 190 * dead : 0; for (let x = 0; x < W; x++, o += 4, p += 4) {
      const n = Math.random(), f = dark ? 0.015 : shade[y * W + x]; if (!src) { const v = (n * (colour ? 190 : 34) + 5) * f + line; /* colour: the set of the guests, where snow is bright */ d[o] = d[o + 1] = d[o + 2] = v; } else if (colour) { d[o] = Math.min(255, src[p] * f + line); d[o + 1] = Math.min(255, src[p + 1] * f + line); d[o + 2] = Math.min(255, src[p + 2] * f + line); }
      else { const v = (curve![(src[p] * 77 + src[p + 1] * 151 + src[p + 2] * 28) >> 8] + (n - 0.5) * 12) * f + line; d[o] = Math.max(0, Math.min(255, v * 0.86)); d[o + 1] = Math.max(0, Math.min(255, v)); d[o + 2] = Math.max(0, Math.min(255, v * 0.98)); } } }
  }
  /** What has changed since the last step, near him. k: the camera that has just taken its picture. */
  private real(near: boolean[], k: number) {
    let any = false; const pics = new Map<number, Uint8Array>();
    for (const [i, s] of this.list.entries()) { if (!near[s.group]) continue; const q = s.src(), dead = s.m.uniforms.dead.value as number, key = q.k + (q.k === 'live' ? q.c : q.k === 'tape' ? `v${q.v}/${q.f.i ?? q.i}` : '') + '/' + dead.toFixed(2); if (s.was === key && !(q.k === 'live' && q.c === k + 1) && (dead >= 1 || (q.k !== 'snow' && (this.n + i) % 7))) continue; s.was = key; any = true;
      let p: Uint8Array | null = null; if (dead < 1) { if (q.k === 'live') { p = pics.get(q.c) ?? null; if (!p) pics.set(q.c, (p = this.read(this.live[q.c - 1]).slice())); } else if (q.k === 'tape') { const f = q.f.i ?? q.i; p = this.read(this.tapes[q.v], (f % COLS) * W, Math.floor(f / COLS) * H); } else if (q.k === 'studio') p = this.cardPixels(); }
      this.paint(i, p, q.k === 'studio' || s.group === 4, dead); }
    if (any) this.atlas.needsUpdate = true;
  }

  // ---- drawing --------------------------------------------------------------------------------------------------
  private render(cam: THREE.Camera, to: THREE.WebGLRenderTarget) { const w = this.g.pipe.renderer, was = w.getRenderTarget(), ac = w.autoClear; w.autoClear = true; /* a tube may not be in the picture it shows */ const real = this.isReal; for (const s of this.list) s.e.visible = s.hd!.visible = false; w.setRenderTarget(to); w.render(this.g.level.scene, cam); for (const s of this.list) { s.e.visible = !real; s.hd!.visible = real; } w.setRenderTarget(was); w.autoClear = ac; }
  private blit(from: THREE.Texture, src: [number, number, number, number], v: number, i: number) { const w = this.g.pipe.renderer, was = w.getRenderTarget(), ac = w.autoClear, t = this.tapes[v], u = (this.quad.material as THREE.ShaderMaterial).uniforms; u.map.value = from; u.cell.value.set(...src); t.viewport.set((i % COLS) * W, Math.floor(i / COLS) * H, W, H); t.scissor.copy(t.viewport); t.scissorTest = true; w.autoClear = false; w.setRenderTarget(t); w.render(this.blitScene, this.flat); w.setRenderTarget(was); w.autoClear = ac; }
  private cell(i: number): [number, number, number, number] { return [(i % COLS) / COLS, Math.floor(i / COLS) / ROWS, 1 / COLS, 1 / ROWS]; }
  /** After a checkpoint the drawn tape is gone; what is on it is known. An empty corridor at the right time of the clock comes close enough. */
  private refill(v: number) { this.filled.add(v); const m = this.r.tv.s.vtr[v], f = m.frames[0]; if (!f || !f.c) return; const vis = this.g.npcs.map((n) => n.model.group.visible); for (const n of this.g.npcs) n.model.group.visible = false; this.clocks(f.t); this.render(this.cams[f.c - 1], this.live[f.c - 1]); for (const q of m.frames) this.blit(this.live[f.c - 1].texture, [0, 0, 1, 1], v, q.i ?? 0); this.g.npcs.forEach((n, k) => { n.model.group.visible = vis[k]; }); this.clocks(this.g.time); }
  private get isReal() { return this.g.pipe.mode === 'real'; }
  private step() {
    if (this.list[0].hd!.visible !== this.isReal) for (const s of this.list) { s.e.visible = !this.isReal; s.hd!.visible = this.isReal; s.was = ''; }
    const g = this.g, r = this.r, tv = r.tv, p = g.player, n = this.n++, k = r.show ? 6 : n % 7; const near = this.groups.map((q) => Math.abs(q.y - p.pos.y - 1) < 2.6 && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 11); if (r.show) near[4] = true;
    for (const [v, m] of tv.s.vtr.entries()) if (!this.filled.has(v)) { if (m.mode === 'rec') this.filled.add(v); else if (m.frames.length) this.refill(v); }
    const recs = tv.s.vtr.map((m, v) => (m.mode === 'rec' ? tv.into('I' + (v + 1)) : null)); if (!near.some(Boolean) && !recs.some(Boolean)) return; const watched = near[0] || near[1] || near[2] || near[3] || recs.some(Boolean); // the guests' set alone needs no camera
    if (r.show || (watched && (k < 6 ? !tv.s.dead.includes(k + 1) : near[3]))) { this.body.update(p, 1, 0); setProbe([this.skin], g.level.probe(p.chest(new THREE.Vector3()), this.pb)); if (r.show && !this.close) { /* the last look: the studio camera has gone closer, to the desk or to one man */ this.close = true; const c = this.cams[6], one = r.v.goal === 'tape'; c.fov = one ? 20 : 28; c.lookAt(one ? -1.86 : -2.4, S + (one ? 1.33 : 1.1), 12); c.updateProjectionMatrix(); c.updateMatrixWorld(); } if (!r.show) g.level.scene.add(this.body.root); this.render(this.cams[k], this.live[k]); g.level.scene.remove(this.body.root); }
    for (const [v, q] of recs.entries()) { const i = tv.s.vtr[v].frames.length - 1; if (!q || i < 0) continue; if (q.k === 'live' && q.c === k + 1) this.blit(this.live[k].texture, [0, 0, 1, 1], v, i); else if (q.k === 'tape' && q.v !== v && k === 0) this.blit(this.tapes[q.v].texture, this.cell(q.f.i ?? q.i), v, i); }
    for (const s of this.list) if (near[s.group]) { const q = s.src(), u = s.m.uniforms, key = q.k + (q.k === 'live' ? q.c : q.k === 'tape' ? 'v' + q.v : ''); if (s.m.userData.key !== key) { s.m.userData.key = key; s.m.userData.t = g.time; } const age = g.time - s.m.userData.t; u.jump.value = age < 0.5 ? 1 - age * 2 : 0; const off = s.group === 0 && this.list.indexOf(s) < 12 && (this.r.v.wallOff ?? 0) > g.time; u.on.value = q.k === 'black' || q.k === 'air' || q.k === 'snow' ? 0 : 1; u.dead.value = off ? Math.min(1, u.dead.value + 0.22) : 0; u.colour.value = q.k === 'studio' || (s.group === 4 && q.k === 'live') ? 1 : 0; u.gain.value = q.k === 'studio' ? 1 : q.k === 'snow' ? 3 : s.group === 4 ? 1.25 : 1.7; u.map.value = q.k === 'live' ? this.live[q.c - 1].texture : q.k === 'tape' ? this.tapes[q.v].texture : q.k === 'studio' ? this.card : this.black; if (q.k === 'tape') u.cell.value.set(...this.cell(q.f.i ?? q.i)); else u.cell.value.set(0, 0, 1, 1); }
    if (this.isReal) this.real(near, k);
  }
  /** Lamps, reels and cords. */
  private small() {
    for (const l of this.lamps) { const on = l.lit(); l.on.visible = on; l.off.visible = !on; } const s = this.r.tv.s; for (const q of this.reels) if (s.vtr[q.v].mode !== 'stop') { q.g.userData.a = (q.g.userData.a ?? 0) - 0.13; q.g.quaternion.copy(q.g.userData.q).multiply(q4.setFromAxisAngle(ZED, q.g.userData.a)); q.g.updateMatrixWorld(true); }
    const key = JSON.stringify(s.cords) + s.hand; if (key === this.cordKey) return; this.cordKey = key; for (const c of this.cords) this.g.level.scene.remove(c); this.cords = [];
    const all: [string, string | null][] = Object.entries(s.cords).map(([i, o]) => [o, i]); if (s.hand) all.push([s.hand, null]);
    for (const [k, [o, i]] of all.entries()) { const c = ['painted_metal_red', 'painted_metal_yellow', 'painted_metal_green', 'painted_metal_blue', 'plastic_white'][(o.charCodeAt(0) + +o[1] * 2) % 5], A = jackPos(o), B: V3 = i ? jackPos(i) : [A[0] + 0.12, 0.72, A[2] + 0.1], L = Math.hypot(A[1] - B[1], A[2] - B[2]), low = Math.min(A[1], B[1]) - 0.05 - L * 0.16, out = 0.1 + (k % 4) * 0.022;
      for (const q of i ? [A, B] : [A]) this.cords.push(this.piece('m7_plug', [q[0] + 0.002, q[1], q[2]], 90, { c }));
      const way: V3[] = [[A[0] + 0.055, A[1], A[2]], [A[0] + out, A[1] - 0.05, A[2] + (B[2] - A[2]) * 0.12], [A[0] + out + 0.01, low + 0.02, A[2] + (B[2] - A[2]) * 0.4], [A[0] + out + 0.01, low + 0.01, A[2] + (B[2] - A[2]) * 0.62], [B[0] + (i ? out : 0), B[1] - (i ? 0.05 : -0.05), A[2] + (B[2] - A[2]) * 0.9], [B[0] + (i ? 0.055 : 0), B[1], B[2]]], make = (b: MeshBuilder) => {
        if (!b.fine) { b.tube(c, way, 0.0065, { seg: 5 }); return; } // finer: it sags in a curve and has one even colour, from a clean spot of the paint (a metre of chipped paint round 4 cm looked like wood)
        b.tube(c, new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPoints(36).map((p): V3 => [p.x, p.y, p.z]), 0.0065, { seg: 9 }); const uv = b.part(c).uv, [u, v] = CLEAN[c] ?? [0.5, 0.5]; for (let q = 0; q < uv.length; q += 2) { uv[q] = u + (uv[q] - 0.5) * 0.02; uv[q + 1] = v + (uv[q + 1] / 3 - 0.5) * 0.02; }
      }, b = new MeshBuilder(); make(b);
      const e = toDynamic(b, make); this.g.level.scene.add(e); e.updateMatrixWorld(true); this.g.level.lightObj(e, new THREE.Vector3(A[0] + 0.3, 1.3, A[2])); this.cords.push(e); }
  }
}
/** Where the realistic sheets of paint have no chip. */ const CLEAN: Record<string, [number, number]> = { painted_metal_red: [0.0156, 0.0156], painted_metal_yellow: [0.9219, 0.1406], painted_metal_green: [0.7344, 0.4531], painted_metal_blue: [0.4219, 0.4844] };
const ZED = new THREE.Vector3(0, 0, 1), q4 = new THREE.Quaternion(); void FPS; export type { Cctv };
