import * as THREE from 'three';
import { psMaterial, setProbe, type Probe, type PsMaterial } from './core/psmaterial';
import type { CharacterModel } from './actors/characterModel';
import type { Level } from './world/level';
import type { DynBox, RayHit } from './world/physics';
import { floorUnder, pierce, WOUNDS, woundAt, type Place, type Wound } from './actors/charWounds';

/** Bodies bleed, and what flies off them lands somewhere. Cosmetic: nobody in the game looks at any of it (guards judge by Game.oddity).
 *  Everything has a fixed number of places made at the start, so a shot makes no new objects for the renderers: marks and pools are three shapes, each one draw. */
const BIG = 22, SMALL = 90, POOLS = 7, AIR = 14, DROPS = 56;

// ---- shapes that hold many marks ----------------------------------------------------------------
interface Slot { on: boolean; /** the wall it lies on, see Level.shellAt */ chart: number; box: DynBox | null; was: THREE.Matrix4; at: THREE.Vector3; n: THREE.Vector3 }
/** `slots` pictures of cells x cells little squares lying on walls and floors, drawn at once. Each corner has its own place, so a mark ends where the wall ends. */
class Sheet {
  mesh: THREE.Mesh; slot: Slot[]; private a: Record<'position' | 'normal' | 'uv' | 'light' | 'kdir' | 'kcol' | 'tint', THREE.BufferAttribute>; readonly per: number; private next = 0; private turn = 0;
  constructor(private level: Level, tex: string, slots: number, readonly cells: number) {
    const per = (this.per = cells * cells * 4), n = slots * per, g = new THREE.BufferGeometry(), at = (k: string, s: number) => { const b = new THREE.BufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
    this.a = { position: at('position', 3), normal: at('normal', 3), uv: at('uv', 2), light: at('light', 4), kdir: at('kdir', 3), kcol: at('kcol', 3), tint: at('tint', 1) /* how pale or dark it is there, in both pictures; 0 counts as 1 */ }; const ix = new Uint16Array(slots * cells * cells * 6); for (let i = 0; i < ix.length / 6; i++) ix.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const m = psMaterial({ tex, light: 'vertex', blend: true, depthWrite: false, wet: 1 }); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.matrixAutoUpdate = false; this.mesh.userData.hdFine = 0; this.mesh.name = tex; level.scene.add(this.mesh);
    this.slot = Array.from({ length: slots }, () => ({ on: false, chart: -1, box: null, was: new THREE.Matrix4(), at: new THREE.Vector3(), n: new THREE.Vector3() }));
  }
  /** The place that has been in use longest. */
  take(p: THREE.Vector3, n: THREE.Vector3, box: DynBox | null, chart = -1) { const i = this.next, s = this.slot[i]; this.next = (i + 1) % this.slot.length; s.on = true; s.box = box; if (box) s.was.copy(box.m); s.at.copy(p); s.n.copy(n); s.chart = chart; return i; }
  corner(i: number, cell: number, c: number, p: THREE.Vector3, u: number, v: number, tint = 0) { const k = i * this.per + cell * 4 + c, n = this.slot[i].n; this.a.position.setXYZ(k, p.x + n.x * 0.004, p.y + n.y * 0.004, p.z + n.z * 0.004); this.a.uv.setXY(k, u, v); this.a.tint.setX(k, tint); this.a.normal.setXYZ(k, n.x, n.y, n.z); }
  drop(i: number, cell: number) { const k = i * this.per + cell * 4; for (let c = 0; c < 4; c++) this.a.position.setXYZ(k + c, 0, -999, 0); }
  /** Slot `i` has its corners: send them. */
  sent(i: number) { this.light(i); this.a.position.needsUpdate = this.a.uv.needsUpdate = this.a.normal.needsUpdate = this.a.tint.needsUpdate = true; }
  /** The classic picture has no lamps to ask: each corner is given the light that lies on the wall there, or by a thing's place in the room. The realistic one takes no notice. */
  light(i: number) {
    const s = this.slot[i], q = this.level.probe(P3.copy(s.at).addScaledVector(s.n, 0.22), PR), k = s.n.dot(q.dir), a = 0.72 + 0.28 * s.n.y, b = Math.pow(k * 0.5 + 0.5, 1.8), L = this.a.light, D = this.a.kdir, K = this.a.kcol, f = q.key.g / Math.max(0.01, q.key.g + q.amb.g) * 1.6; let far = Math.abs(D.getX(i * this.per) - q.dir.x) + Math.abs(D.getZ(i * this.per) - q.dir.z) > 0.01; V4.set((q.amb.r * a + q.key.r * b) / 2, (q.amb.g * a + q.key.g * b) / 2, (q.amb.b * a + q.key.b * b) / 2, q.flash * (0.6 + 0.4 * s.n.y) / 2);
    for (let j = i * this.per; j < (i + 1) * this.per; j++) { if (s.chart >= 0) { P3.fromBufferAttribute(this.a.position, j); if (P3.y < -900) continue; this.level.lightOn(s.chart, P3, V4); } if (!far && Math.abs(L.getX(j) - V4.x) + Math.abs(L.getY(j) - V4.y) + Math.abs(L.getZ(j) - V4.z) < 0.004) continue; far = true; L.setXYZW(j, V4.x, V4.y, V4.z, V4.w); D.setXYZ(j, q.dir.x, q.dir.y, q.dir.z); K.setXYZ(j, V4.x * f, V4.y * f, V4.z * f); }
    if (far) L.needsUpdate = D.needsUpdate = K.needsUpdate = true;
  }
  /** One place a frame is asked for its light again, since lamps are switched and shot; marks on a door go with the door. */
  update() {
    this.turn = (this.turn + 1) % this.slot.length; if (this.slot[this.turn].on) this.light(this.turn);
    for (let i = 0; i < this.slot.length; i++) { const s = this.slot[i]; if (!s.on || !s.box || s.box.m.equals(s.was)) continue; M0.copy(s.was).invert().premultiply(s.box.m); s.was.copy(s.box.m); s.at.applyMatrix4(M0); s.n.transformDirection(M0); const p = this.a.position; for (let j = i * this.per; j < (i + 1) * this.per; j++) { if (p.getY(j) < -900) continue; P0.fromBufferAttribute(p, j).applyMatrix4(M0); p.setXYZ(j, P0.x, P0.y, P0.z); this.a.normal.setXYZ(j, s.n.x, s.n.y, s.n.z); } this.sent(i); }
  }
}

/** something in the air: a drop, or an unseen splash of many (mass > 0) that leaves one large mark */
interface Drop { on: boolean; p: THREE.Vector3; v: THREE.Vector3; r: number; t: number; gone: number; mass: number; kind: number; leaves: boolean }
interface Cloud { m: THREE.Mesh; t: number; life: number; v: THREE.Vector3; size: number; grow: number; op: number; turn: number }
interface Run { i: number; t: number; top: THREE.Vector3; side: THREE.Vector3; w: number; len: number; cell: number; flip: number; life: number }
interface Pool { i: number; t: number; at: THREE.Vector3; r: number; turn: number; flat: number; reach: Float32Array; asked: number; soak: number; stop: boolean; /** pale and fresh or dark and thick */ tone: number; /** cloth drinks it: slower, wider, and it dries darker at the rim */ cloth: boolean }
interface Bleeder { man: CharacterModel; wounds: Wound[]; t: number; drip: number; pooled: boolean; /** the last thing that hurt him was a knife: it closes behind the blade */ blade: boolean; at: THREE.Vector3; last: THREE.Vector3; left: number }
const WAYS = 24;

export class Blood {
  private big: Sheet; private small: Sheet; private pond: Sheet; private drops: Drop[]; private air: Cloud[] = []; private wet: Bleeder[] = []; private runs: Run[] = []; private pools: Pool[] = []; private light: Probe = { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(0, 1, 0), flash: 0 };
  private rain: THREE.Mesh; private rp: THREE.BufferAttribute; private ru: THREE.BufferAttribute; private flying = false; private tick = 0;
  constructor(private level: Level) {
    this.big = new Sheet(level, 'blood_spat', BIG, 4); this.small = new Sheet(level, 'blood_spat', SMALL, 1); this.pond = new Sheet(level, 'blood_pool', POOLS, 6);
    this.drops = Array.from({ length: DROPS }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, t: 0, gone: 0, mass: 0, kind: 0, leaves: false }));
    // clouds: the three upper left pictures of blood_mist. Drops: one shape, the four small pictures
    for (let i = 0; i < AIR; i++) { const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv as THREE.BufferAttribute, c = i % 3; for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + (c & 1)) / 2, (uv.getY(k) + (c < 2 ? 1 : 0)) / 2); const m = new THREE.Mesh(g, psMaterial({ tex: 'blood_mist', blend: true, light: 'dynamic', depthWrite: false })); m.visible = false; m.renderOrder = 3; m.userData.hdFine = 0; m.name = 'blood_mist'; level.scene.add(m); this.air.push({ m, t: 9, life: 1, v: new THREE.Vector3(), size: 1, grow: 0, op: 1, turn: 0 }); }
    const g = new THREE.BufferGeometry(), at = (k: string, s: number) => { const b = new THREE.BufferAttribute(new Float32Array(DROPS * 4 * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }; this.rp = at('position', 3); this.ru = at('uv', 2); const nor = at('normal', 3); for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 1, 0); const ix = new Uint16Array(DROPS * 6); for (let i = 0; i < DROPS; i++) ix.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    this.rain = new THREE.Mesh(g, psMaterial({ tex: 'blood_mist', blend: true, light: 'dynamic', depthWrite: false, double: true })); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 3; this.rain.matrixAutoUpdate = false; this.rain.userData.hdFine = 0; this.rain.name = 'blood_mist'; level.scene.add(this.rain);
  }

  /** A man is hit. `point` is where his raycast says, `dir` the way the bullet or blade goes.
   *  blade: it does not come out again: little mist, drops along the cut and off the steel, more on the clothes and the floor. quiet: only what soaks into the clothes and runs down, nothing in the air. */
  hit(point: THREE.Vector3, dir: THREE.Vector3, part: 'head' | 'torso' | 'limb', man: CharacterModel, o: { blade?: boolean; quiet?: boolean } = {}) {
    const d = D0.copy(dir).normalize(), hole = pierce(man, point, d), a = P1.copy(hole.in.p), b = P2.copy(hole.out?.p ?? point).addScaledVector(d, 0.02), head = part === 'head', limb = part === 'limb'; let w = this.wet.find((q) => q.man === man); if (!w) { this.wet.push((w = { man, wounds: [], t: 0, drip: 0, pooled: false, blade: false, at: new THREE.Vector3(), last: new THREE.Vector3(1e6, 0, 0), left: 16 })); if (this.wet.length > 24) this.wet.shift(); }
    // on his clothes
    this.wound(w, hole.in, o.blade ? 0.02 : head ? 0.010 : 0.013, o.blade ? 0.105 : head ? 0.040 : limb ? 0.05 : 0.080); if (hole.out && !o.blade) this.wound(w, hole.out, head ? 0.024 : 0.020, head ? 0.070 : limb ? 0.055 : 0.108); w.blade = !!o.blade; w.t = 0; w.drip = o.quiet ? 0.5 : o.blade ? 2.4 : 1.3;
    if (o.quiet) return; this.level.probe(P0.copy(a).addScaledVector(d, -0.25), this.light); setProbe([this.rain.material as PsMaterial], this.light);
    if (o.blade) {
      this.mist(P0.copy(a).addScaledVector(d, -0.04), V0.copy(d).multiplyScalar(-0.4).add(rnd(0.5)), 0.11, 0.26, 2.2, 0.8);
      for (let i = 0; i < 11; i++) this.drop(a, V0.copy(d).multiplyScalar(0.6 + Math.random() * 1.8).add(rnd(0.9)).setY(0.4 + Math.random() * 0.9), 0.0025 + Math.random() * 0.0035);
      for (let i = 0; i < 2; i++) this.drop(a, V0.copy(d).multiplyScalar(0.4 + Math.random()).add(rnd(0.8)), 0.003, 0.10 + Math.random() * 0.12);
      for (let i = 0; i < 5; i++) this.drop(P0.copy(a).addScaledVector(d, -0.18 - Math.random() * 0.3), V0.copy(d).multiplyScalar(-Math.random() * 0.8).add(rnd(0.7)), 0.002 + Math.random() * 0.003); /* off the steel as it is drawn back */
      return;
    }
    // back towards the gun: little, fine and slow
    for (let i = 0; i < 2; i++) this.mist(P0.copy(a).addScaledVector(d, -0.05 - i * 0.05), V0.copy(d).multiplyScalar(-(0.7 + 0.8 * i)).add(rnd(0.4)), head ? 0.18 : 0.19, 0.30 + i * 0.10, 2.6, 1);
    for (let i = head ? 9 : 7; i > 0; i--) this.drop(P0.copy(a).addScaledVector(d, -0.04), V0.copy(d).multiplyScalar(-(0.5 + Math.random() * 2.4)).add(rnd(2)).add(UP3(0.8)), 0.0025 + Math.random() ** 2 * 0.0045);
    if (!hole.out) return; const k = limb ? 0.45 : head ? 1.2 : 1;
    // out behind him: a cloud that the air stops at once, drops that fly on, and splashes that show only where they land
    for (let i = 0, n = limb ? 2 : 4; i < n; i++) this.mist(P0.copy(b).addScaledVector(d, 0.05 + i * 0.09), V0.copy(d).multiplyScalar(1 + i * 1.3).add(rnd(2.2)).add(UP3(1.2)), (0.26 + 0.05 * i) * Math.sqrt(k), 0.32 + i * 0.09, 2.4, 1);
    for (let i = Math.round(15 * k); i > 0; i--) this.drop(P0.copy(b), V0.copy(d).multiplyScalar(2 + Math.random() * 5).add(rnd(3.6)).add(UP3(1.4)), 0.0025 + Math.random() ** 2 * 0.006);
    P0.copy(a).lerp(b, 0.5); /* from inside him, in case he stands with his back to the wall */ this.drop(P0, V0.copy(d).multiplyScalar(11), 0.004, 1 * k); for (let i = limb ? 1 : 5; i > 0; i--) this.drop(P0, V0.copy(d).multiplyScalar(5 + Math.random() * 5).add(rnd(3.4)), 0.003, (0.22 + Math.random() * 0.34) * k);
  }
  private wound(w: Bleeder, at: Place, r0: number, r1: number) {
    const near = w.wounds.find((q) => q.rest.distanceToSquared(at.rest) < 0.0016); if (near) { near.r1 = Math.min(0.13, near.r1 * 1.25); return; }
    const q: Wound = { ...at, r0, r1, t: 0 }; if (w.wounds.length < WOUNDS) w.wounds.push(q); else { let s = 0; w.wounds.forEach((x, i) => { if (x.r1 < w.wounds[s].r1) s = i; }); w.wounds[s] = q; }
  }
  private mist(p: THREE.Vector3, v: THREE.Vector3, size: number, life: number, grow: number, op: number) { let c = this.air[0]; for (const q of this.air) if (q.t / q.life > c.t / c.life) c = q; c.t = 0; c.life = life * (0.85 + Math.random() * 0.3); c.v.copy(v); c.size = size * (0.85 + Math.random() * 0.3); c.grow = grow; c.op = op; c.turn = Math.random() * 6.28; c.m.position.copy(p); c.m.visible = true; const m = c.m.material as PsMaterial; setProbe([m], this.light); m.uniforms.uOpacity.value = op; }
  private drop(p: THREE.Vector3, v: THREE.Vector3, r: number, mass = 0) { const q = this.drops.find((x) => !x.on); if (!q) return; q.on = true; q.p.copy(p); q.v.copy(v); q.r = r; q.t = q.gone = 0; q.mass = mass; q.kind = Math.random() * 4 | 0; this.flying = true; }

  /** The next thing in the way that can be seen; the edges of the map stop bullets but take no blood. */
  private meet(o: THREE.Vector3, d: THREE.Vector3, L: number): RayHit | null { for (let k = 0, at = 0; k < 3; k++) { const h = this.level.physics.ray('bullet', T5.copy(o).addScaledVector(d, at), d, L - at); if (!h) return null; this.chart = h.box ? -1 : this.level.shellAt(h.point, h.normal); if (this.chart !== -2) { h.t += at; return h; } at += h.t + 0.01; if (at >= L) return null; } return null; }
  /** the wall `meet` found last */ private chart = -1;

  // ---- marks ------------------------------------------------------------------------------------
  private land(q: Drop, h: RayHit) {
    q.on = false; if (h.surface === 'water') return; const n = h.normal, s = Math.max(0.12, -T0.copy(q.v).normalize().dot(n)), along = T0.addScaledVector(n, s); if (along.lengthSq() < 0.03) /* straight on: any way up */ along.crossVectors(n, Math.abs(n.y) < 0.9 ? UP : T1.set(1, 0, 0)).applyAxisAngle(n, Math.random() * 6.28); along.normalize(); const soft = h.surface === 'carpet' || h.surface === 'snow' || h.surface === 'fabric';
    if (!q.mass) { const flat = s > 0.62, r = q.r * (soft ? 1.5 : 1.9) * (1 + Math.random() * 0.5), c = Math.random() * 4 | 0; if (flat) this.one(h, along, r / 0.19, r / 0.19, 14, c, 0); else this.one(h, along, r / 0.075, r / 0.075 * Math.max(0.7, s * 1.3), 15, c, 0.12); return; }
    if (q.gone > 4.2) return; const far = q.gone, w = (0.24 + 0.15 * Math.min(far, 2.4)) * Math.sqrt(q.mass) * (far > 2.4 ? 0.8 : 1) * (0.9 + Math.random() * 0.25), hard = q.mass > 0.6;
    if (s > 0.6) this.wide(h, along, w * 1.25 / Math.max(s, 0.75), w * 1.25, hard && far < 0.75 ? 8 + (Math.random() * 2 | 0) : Math.random() * 4 | 0, 0); else this.wide(h, along, w * Math.min(2.1, 0.95 / s), w * 1.15, 4 + (Math.random() * 4 | 0), 0.4);
    if (Math.abs(n.y) < 0.35 && far < 2.2 && !soft) for (let i = hard ? 2 + (Math.random() * 2 | 0) : Math.random() < 0.4 ? 1 : 0; i > 0; i--) this.run(h, w);
  }
  /** One small mark on one flat square. `shift`: how far its middle lies ahead of where it hit, in lengths. */
  private one(h: RayHit, along: THREE.Vector3, l: number, w: number, cell: number, quarter: number, shift: number) {
    const i = this.small.take(h.point, h.normal, h.box, this.chart), B = T1.crossVectors(h.normal, along), [u0, v0] = [(cell % 4 + (quarter & 1) * 0.5) / 4, 1 - (Math.floor(cell / 4) + (quarter >> 1) * 0.5) / 4], fl = Math.random() < 0.5; T2.copy(h.point).addScaledVector(along, shift * l);
    for (let c = 0; c < 4; c++) { const x = c === 1 || c === 2 ? 1 : 0, y = c > 1 ? 1 : 0; this.small.corner(i, 0, c, P0.copy(T2).addScaledVector(along, (x - 0.5) * l).addScaledVector(B, (y - 0.5) * w), u0 + x * 0.125, v0 - (fl ? 1 - y : y) * 0.125); } this.small.sent(i);
  }
  /** A large mark, cut off where its wall or floor ends. */
  private wide(h: RayHit, along: THREE.Vector3, l: number, w: number, cell: number, shift: number) {
    const S = this.big, N = S.cells, n = h.normal, B = T1.crossVectors(n, along), mid = T2.copy(h.point).addScaledVector(along, shift * l), fl = Math.random() < 0.5; const spot = (x: number, y: number, out: THREE.Vector3) => out.copy(mid).addScaledVector(along, (x - 0.5) * l).addScaledVector(B, (y - 0.5) * w);
    const ok = (x: number, y: number) => { spot(x, y, P0).addScaledVector(n, 0.07); const q = this.level.physics.ray('bullet', P0, T3.copy(n).negate(), 0.10); return !!q && q.normal.dot(n) > 0.9 && q.t > 0.03; };
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) GRID[y * (N + 1) + x] = ok(x / N, y / N) ? 1 : 0;
    let sum = 0; for (const x of GRID) sum += x; if (this.chart < 0 && sum < 17) { /* a chair, a pipe: the box they are hit by is not what is seen, so only specks */ for (let k = 0; k < 3; k++) { this.one(h, along, 0.05 + Math.random() * 0.05, 0.05, 14, k, (k - 1) * 0.8); } return; } const i = S.take(h.point, h.normal, h.box, this.chart);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const id = y * N + x, good = [0, 1, 2, 3].map((c) => GRID[(y + (c >> 1)) * (N + 1) + x + (c === 1 || c === 2 ? 1 : 0)]), any = good[0] + good[1] + good[2] + good[3]; if (!any) { S.drop(i, id); continue; }
      for (let c = 0; c < 4; c++) { let cx = (x + (c === 1 || c === 2 ? 1 : 0)) / N, cy = (y + (c >> 1)) / N; if (!good[c]) { /* back towards a corner that does lie on the wall, until it does too */ const e = good[(c + 1) & 3] ? (c + 1) & 3 : good[(c + 3) & 3] ? (c + 3) & 3 : (c + 2) & 3, ex = (x + (e === 1 || e === 2 ? 1 : 0)) / N, ey = (y + (e >> 1)) / N; let lo = 0, hi = 1; for (let k = 0; k < 4; k++) { const f = (lo + hi) / 2; if (ok(ex + (cx - ex) * f, ey + (cy - ey) * f)) lo = f; else hi = f; } cx = ex + (cx - ex) * lo; cy = ey + (cy - ey) * lo; } S.corner(i, id, c, spot(cx, cy, P0), (cell % 4 + cx) / 4, 1 - (Math.floor(cell / 4) + (fl ? cy : 1 - cy)) / 4); }
    } S.sent(i);
  }
  private run(h: RayHit, w: number) {
    const side = new THREE.Vector3(h.normal.z, 0, -h.normal.x).normalize(), top = h.point.clone().addScaledVector(side, (Math.random() - 0.5) * w * 0.35); top.y -= Math.random() * w * 0.12; const down = (y: number) => { P0.copy(top).addScaledVector(h.normal, 0.07).y -= y; const q = this.level.physics.ray('bullet', P0, T3.copy(h.normal).negate(), 0.10); return !!q && q.normal.dot(h.normal) > 0.9; };
    if (!down(0)) return; let len = 0.12 + Math.random() ** 1.6 * 0.5; for (let y = 0.05; y < len; y += 0.05) if (!down(y)) { len = y - 0.05; break; } if (len < 0.05) return; const r: Run = { i: this.small.take(top, h.normal, h.box, this.chart), t: 0, top, side, w: 0.17 + Math.random() * 0.1, len, cell: 10 + (Math.random() * 2 | 0), flip: Math.random() < 0.5 ? 1 : -1, life: 3 + len * 9 }; if (h.box || this.runs.length > 10) this.flow(r, 99); /* on a door it is there at once: it moves with it */ else this.runs.push(r);
  }
  /** a drop finds its way down: quick at first, then it dries up */
  private flow(r: Run, t: number) { const L = 0.02 + r.len * (1 - Math.exp(-t / r.life * 3.2)), u = r.cell % 4 / 4, v = 1 - Math.floor(r.cell / 4) / 4; for (let c = 0; c < 4; c++) { const x = c === 1 || c === 2 ? 1 : 0, y = c > 1 ? 1 : 0; P0.copy(r.top).addScaledVector(r.side, (x - 0.5) * r.w); P0.y -= (1 - y) * L; this.small.corner(r.i, 0, c, P0, u + (r.flip > 0 ? x : 1 - x) * 0.25, v - (1 - y) * 0.25); } this.small.sent(r.i); }

  // ---- pools and what a dragged body leaves -------------------------------------------------------
  /** The body near `p` has come to rest: it bleeds out from its lowest wound. */
  pool(p: THREE.Vector3) {
    let w: Bleeder | null = null; for (const q of this.wet) if (q.man.dead && !q.pooled && q.man.chestPos(P0).distanceToSquared(p) < 1) w = q; const at = P1.copy(p); let much = 0.3; if (w) { w.pooled = true; const low = this.lowest(w, at); if (low) much = (0.17 + low.r1 * 2.6) * (w.blade ? 0.45 : 1); w.last.copy(w.man.group.position); }
    const f = floorUnder(this.level.physics, at, 1.3); if (!f) return; at.y = f.y; /* right at an edge: a hand's breadth inwards */ T1.set(0, 0, 0); for (let i = 0; i < 8; i++) { T0.set(Math.cos(i * 0.785), 0, Math.sin(i * 0.785)); if (!this.level.physics.ray('bullet', P0.copy(at).addScaledVector(T0, 0.13).setY(at.y + 0.05), DOWN, 0.07)) T1.sub(T0); } if (T1.lengthSq() > 0.1) { P0.copy(at).addScaledVector(T1.normalize(), 0.13).y += 0.05; if (this.level.physics.ray('bullet', P0, DOWN, 0.07)) at.set(P0.x, at.y, P0.z); }
    const chart = f.box ? -1 : this.level.shellAt(at, UP); if (chart === -2) return; const soak = f.surface === 'snow' || f.surface === 'carpet' || f.surface === 'dirt' || f.surface === 'grass' || f.surface === 'gravel' ? 0.72 : 1, cloth = f.surface === 'fabric' || f.surface === 'carpet'; if (this.pools.length >= POOLS) this.pools.shift();
    const q: Pool = { i: this.pond.take(at, UP, f.box, chart), t: 0, at: at.clone(), r: much * soak * (0.55 + Math.random() * 0.75) /* no two men lie alike */, tone: 0.62 + Math.random() * 0.5, cloth, turn: Math.random() * 6.28, flat: 0.72 + Math.random() * 0.25, reach: new Float32Array(WAYS).fill(0.03), asked: 0, soak, stop: false }; this.pools.push(q); for (let i = 0; i < 6; i++) this.ask(q);
  }
  /** How far it may spread that way: to the wall, or to where the floor ends. */
  private ask(q: Pool) {
    if (q.asked >= WAYS) return; const k = q.asked++ * 7 % WAYS, a = k / WAYS * Math.PI * 2, most = q.r * 1.25; T0.set(Math.cos(a), 0, Math.sin(a)); const h = this.level.physics.ray('bullet', P0.copy(q.at).setY(q.at.y + 0.04), T0, most); let R = h ? h.t - 0.005 : most;
    for (let r = 0.08; r < R; r += 0.08) { P0.copy(q.at).addScaledVector(T0, r).y += 0.05; const f = this.level.physics.ray('bullet', P0, DOWN, 0.07); if (!f || f.normal.y < 0.8) { R = r - 0.08; break; } } q.reach[k] = Math.max(0.02, R);
  }
  private spread(q: Pool) {
    const S = this.pond, N = S.cells, r = q.r * (0.16 + 0.84 * (1 - Math.exp(-q.t * (q.cloth ? 0.06 : 0.105)))), c = Math.cos(q.turn), s = Math.sin(q.turn);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 4; k++) { const u = (x + (k === 1 || k === 2 ? 1 : 0)) / N, v = (y + (k > 1 ? 1 : 0)) / N; let a = (u - 0.5) * 2 * r * 1.45, b = (v - 0.5) * 2 * r * 1.45 * q.flat; [a, b] = [a * c - b * s, a * s + b * c]; const L = Math.hypot(a, b); if (L > 1e-4) { let w = Math.atan2(b, a) / (Math.PI * 2) * WAYS; if (w < 0) w += WAYS; const i = Math.floor(w) % WAYS, f = w - Math.floor(w), z = Math.min(1, (q.reach[i] * (1 - f) + q.reach[(i + 1) % WAYS] * f) / (r * 1.25)); /* the picture's runners reach 1.25 r */ a *= z; b *= z; } S.corner(q.i, y * N + x, 3 - k, P0.set(q.at.x + a, q.at.y, q.at.z + b), u, v, q.tone * (q.cloth ? 1.25 - 0.8 * Math.min(1, Math.max(0, Math.hypot(u - 0.5, v - 0.5) * 2 - 0.33) / 0.34) * Math.min(1, 0.25 + q.t / 14) : 1)); } S.sent(q.i);
  }
  private lowest(w: Bleeder, out: THREE.Vector3): Wound | null { let best: Wound | null = null, y = 1e9; for (const q of w.wounds) { woundAt(w.man, q, P0); const h = P0.y - q.r1 * 0.8; if (h < y) { y = h; best = q; out.copy(P0); } } return best; }
  private dragged(w: Bleeder) {
    const g = w.man.group.position; if (w.left <= 0 || w.last.x > 1e5) return; const L = Math.hypot(g.x - w.last.x, g.z - w.last.z); if (L < 0.34) return; if (L > 1.2) { w.last.copy(g); return; } for (const q of this.pools) if (q.at.distanceToSquared(w.last) < 1.5) q.stop = true; // what feeds the pool has gone
    const way = T4.set(g.x - w.last.x, 0, g.z - w.last.z).normalize(); w.last.copy(g); if (!this.lowest(w, P1)) return; const f = floorUnder(this.level.physics, P1, 1.2); if (!f || f.surface === 'water') return; const high = P1.y - f.y; w.left--; P1.y = f.y; this.chart = f.box ? -1 : this.level.shellAt(P1, UP); if (this.chart === -2) return; const h: RayHit = { t: 0, point: P1.clone(), normal: UP, surface: f.surface, box: f.box };
    if (high < 0.8) { /* what runs down him wipes off on the floor */ const k = 0.55 + 0.45 * w.left / 16; this.wide(h, way, 0.5, 0.30 * k, 12 + (w.left & 1), 0); } else for (let i = 0; i < 2; i++) { h.point.copy(P1).add(rnd(0.16)).setY(f.y); this.one(h, way, 0.05, 0.05, 14, Math.random() * 4 | 0, 0); }
  }

  // ---- every frame --------------------------------------------------------------------------------
  update(dt: number, cam: THREE.Camera) {
    if (dt <= 0) return; this.tick++; this.big.update(); this.small.update(); this.pond.update();
    for (const c of this.air) { if (!c.m.visible) continue; c.t += dt; const k = c.t / c.life; if (k >= 1) { c.m.visible = false; continue; } c.v.multiplyScalar(Math.exp(-dt * 7)); c.v.y -= 1.6 * dt; c.m.position.addScaledVector(c.v, dt); c.m.scale.setScalar(c.size * (1 + c.grow * (1 - Math.exp(-k * 3)))); c.m.quaternion.copy(cam.quaternion); c.m.rotateZ(c.turn); (c.m.material as PsMaterial).uniforms.uOpacity.value = c.op * (1 - k) ** 1.3; }
    if (this.flying) this.fly(dt, cam);
    for (const w of this.wet) { w.t += dt; let i = 0; for (const q of w.wounds) { q.t += dt; const r = q.r0 + (q.r1 - q.r0) * (1 - Math.exp(-q.t / 5)) * (1 + 0.25 * Math.min(1, q.t / 40)); w.man.wounds[i++].set(q.rest.x, q.rest.y, q.rest.z, q.code + r); } if (w.drip > 0) { const was = Math.floor(w.drip * 9); w.drip -= dt; if (Math.floor(w.drip * 9) !== was && w.wounds.length) { woundAt(w.man, w.wounds[Math.random() * w.wounds.length | 0], P1); this.drop(P1, V0.copy(rnd(0.5)), 0.003 + Math.random() * 0.003); } } if (w.pooled) this.dragged(w); }
    if (this.tick % 3 === 0) for (let i = this.runs.length - 1; i >= 0; i--) { const r = this.runs[i]; r.t += dt * 3; this.flow(r, r.t); if (r.t > r.life) this.runs.splice(i, 1); }
    for (let i = this.pools.length - 1; i >= 0; i--) { const q = this.pools[i]; if (q.stop || q.t > (q.cloth ? 70 : 45)) { this.pools.splice(i, 1); continue; } q.t += dt; this.ask(q); if (this.tick % 3 === 0 || q.t < 0.2) this.spread(q); }
  }
  private fly(dt: number, cam: THREE.Camera) {
    let n = 0; const e = P1.setFromMatrixPosition(cam.matrixWorld), a = this.rp; for (let i = 0; i < DROPS; i++) {
      const q = this.drops[i]; if (q.on) { q.t += dt; q.v.y -= 9.8 * dt; if (!q.mass) q.v.multiplyScalar(1 - dt * 0.9); const L = q.v.length() * dt; T3.copy(q.v).normalize(); const h = this.meet(q.p, T3, L + 0.004); q.gone += h ? h.t : L; if (h) this.land(q, h); else { q.p.addScaledVector(q.v, dt); if (q.t > 1.6 || q.gone > 7) q.on = false; } }
      if (!q.on || q.mass) { for (let c = 0; c < 4; c++) a.setXYZ(i * 4 + c, 0, -999, 0); if (q.on) n++; continue; } n++;
      const long = q.r * 2.4 + q.v.length() * 0.011, side = T1.subVectors(e, q.p).cross(q.v).normalize().multiplyScalar(q.r * 1.9); T3.copy(q.v).normalize().multiplyScalar(long); const u = 0.5 + (q.kind & 1) * 0.25, v = 0.5 - (q.kind >> 1) * 0.25; for (let c = 0; c < 4; c++) { const x = c === 1 || c === 2 ? 1 : 0, y = c > 1 ? 1 : 0; a.setXYZ(i * 4 + c, q.p.x + T3.x * (x - 1) + side.x * (y * 2 - 1), q.p.y + T3.y * (x - 1) + side.y * (y * 2 - 1), q.p.z + T3.z * (x - 1) + side.z * (y * 2 - 1)); this.ru.setXY(i * 4 + c, u + x * 0.25, v - (1 - y) * 0.25); }
    } a.needsUpdate = this.ru.needsUpdate = true; this.rain.visible = this.flying = n > 0;
  }
}
const GRID = new Uint8Array(25), PR: Probe = { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(), flash: 0 }, M0 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const P3 = new THREE.Vector3(), V4 = new THREE.Vector4(), D0 = new THREE.Vector3(), P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), V0 = new THREE.Vector3(), T0 = new THREE.Vector3(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), T3 = new THREE.Vector3(), T4 = new THREE.Vector3(), T5 = new THREE.Vector3(), R0 = new THREE.Vector3(), U0 = new THREE.Vector3();
const rnd = (k: number) => R0.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k), UP3 = (k: number) => U0.set(0, Math.random() * k, 0);
