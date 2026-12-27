/**
 * Which rooms a lamp's light can get into. A lamp costs every point of the picture it may light two or three looks into its shadow pictures, also where a whole house lies between them; and where its shadow picture errs, it shines through the wall.
 * The rooms are boxes (builder.ts), and the last one owns the space, so a grid cut where they end tells exactly whose air a point has before it. From each lamp the true openings are followed as from an eye that looks all round (`Ways`), once, behind the loading picture, with all doors open: a door that opens or shuts changes nothing here, that is for the shadows. Which lamp has which number is written down in every frame together with the lamps, so what is lit, shot out or takes another's place is right in that very frame.
 * Through a door light falls only on a part of the next room, so a second grid of blocks of half a metre says which lamps get into each block. Few blocks differ: those that the same lamps reach are one zone, and only the zones are written down in a frame.
 * What is not known counts as lit: a point in no room's air, a lamp in none, a lamp that is not where it was.
 */
import * as THREE from 'three/webgpu';
import type { Lamp } from '../../world/level';
import type { HdLevel } from './hdlevel';
import { curve } from './bend';
import { Ways } from './glass';
import { shapeOf } from './lamps';
import { FR, MAX_LAMPS } from './wgsl';

const STEP = 0.02, BLOCK = 0.5, /** light at the edge of an opening is soft */ EDGE = 0.12, W = 8192, MOST = FR.ROOM_MAX, ALL = 2 ** MAX_LAMPS - 1, DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((d) => new THREE.Vector3(...d as [number, number, number]));
export class Reach {
  /** false: only by whole rooms, for comparisons */ blocks = true;
  /** is there a grid? */ ok = false;
  private lo = [0, 0, 0]; private n = [0, 0, 0]; private m = [0, 0, 0]; private rooms = 0; private ways: Ways; private to = new Map<Lamp, { at: THREE.Vector3; i: number; rooms: number[] | null }>(); /** for each zone a bit for every lamp of the mission */ private zones = new Uint32Array(0); private words = 1; private base = 0; /** how many zones, and how many there would have been with room for all */ count = 0; full = 0; /** blocks in the last zone, which is shared */ merged = 0; /** what was written last, and for which lamps */ private now = new Float32Array(0); private list: (Lamp | null)[] = []; /** ms for the slowest lamp, and for all; lamps nothing is known of */ slow = 0; spent = 0; lost: string[] = [];
  constructor(readonly hl: HdLevel, /** three rows: into which slice a place falls along x, y and z, by steps of 2 cm; then the slices' cells, whose air is there, 0: nobody's; then for every block its zone, two bytes. The shader reads it from the same store: the lighting has all the pictures a graphics chip must allow (16) */ private bytes: Uint8Array) { this.ways = new Ways(hl, true, true); this.grid(); }
  private grid() {
    const all = this.hl.b.vols, air = all.filter((v) => v.air), K = [0, 1, 2], cm = (x: number) => Math.round(x * 100) / 100; if (!air.length || air.length >= MOST || curve.on) return; this.rooms = air.length; const lo = (this.lo = K.map((k) => cm(Math.min(...air.map((v) => v.min[k]))))), hi = K.map((k) => cm(Math.max(...air.map((v) => v.max[k])))), cut = K.map((k) => [...new Set(all.flatMap((v) => [cm(v.min[k]), cm(v.max[k])]).filter((x) => x >= lo[k] && x <= hi[k]))].sort((x, y) => x - y)), n = (this.n = cut.map((c) => c.length - 1)); if (n.some((x) => x > 254) || K.some((k) => (hi[k] - lo[k]) / STEP > W)) return;
    const m = (this.m = K.map((k) => Math.ceil((hi[k] - lo[k]) / BLOCK))); this.base = (W * 3 + n[0] * n[1] * n[2] + 3) & ~3; const d = this.bytes; if (this.base + m[0] * m[1] * m[2] * 2 > d.length) { console.warn('reach: the grid of', this.hl.level.name, 'is too large'); return; } d.fill(0); d.fill(255, 0, W * 3); for (const k of K) for (let i = 0, j = 0; i < W; i++) { const x = lo[k] + (i + 0.5) * STEP; while (j < n[k] && x >= cut[k][j + 1]) j++; if (j >= n[k]) break; d[k * W + i] = j; }
    const at = (k: number, x: number) => (x <= lo[k] ? 0 : x >= hi[k] ? n[k] : cut[k].indexOf(cm(x))); let own = 0; for (const v of all) { const id = v.air ? ++own : 0, a = K.map((k) => at(k, v.min[k])), z = K.map((k) => at(k, v.max[k])); if (a[0] < z[0]) for (let y = a[1]; y < z[1]; y++) for (let q = a[2]; q < z[2]; q++) { const o = W * 3 + (y * n[2] + q) * n[0]; d.fill(id, o + a[0], o + z[0]); } }
    this.ok = true;
  }
  /** Behind the loading picture. */
  async learn(breath: () => Promise<unknown>) {
    if (!this.ok) return; const T = performance.now(), l = this.hl.level.lamps.filter((l) => l.d.type !== 'sun'), [mx, my, mz] = this.m, cells = mx * my * mz, words = (this.words = Math.max(1, Math.ceil(l.length / 32))), bits = new Uint32Array(cells * words); let t = T; const rest = async () => { if (performance.now() - t > 12) { await breath(); t = performance.now(); } };
    for (const [i, q] of l.entries()) { const t0 = performance.now(); this.follow(q, i, bits); this.slow = Math.max(this.slow, performance.now() - t0); await rest(); }
    // blocks that the same lamps reach are one zone. Should there be too many, the rarest share the last one, which has the lamps of them all
    const zone = new Map<string, { n: number; o: number; id: number }>(), of: { n: number; o: number; id: number }[] = [], d = this.bytes, most = FR.ZONE_MAX; let was: { n: number; o: number; id: number } | null = null;
    for (let c = 0; c < cells; c++) { const o = c * words; let same = !!was; for (let w = 0; same && w < words; w++) if (bits[o + w] !== bits[o - words + w]) same = false; if (!same) { let k = ''; for (let w = 0; w < words; w++) k += bits[o + w].toString(36) + ','; was = zone.get(k) ?? null; if (!was) zone.set(k, (was = { n: 0, o, id: 0 })); } was!.n++; of.push(was!); if ((c & 16383) === 0) await rest(); }
    const order = [...zone.values()].sort((x, y) => y.n - x.n); this.full = order.length; this.count = Math.min(most, order.length); const sets = new Uint32Array(this.count * words); this.merged = 0; order.forEach((q, i) => { q.id = Math.min(i, most - 1); if (i >= most - 1 && order.length > most) this.merged += q.n; for (let w = 0; w < words; w++) sets[q.id * words + w] |= bits[q.o + w]; }); of.forEach((q, c) => { const at = this.base + c * 2; d[at] = q.id & 255; d[at + 1] = q.id >> 8; });
    this.zones = sets; this.now = new Float32Array(FR.ZONES * 4 - FR.ROOMS * 4 + this.count); this.spent = performance.now() - T;
  }
  /** Looks all round from the lamp, and from its edges if it is wide, and notes the rooms and the blocks its light gets into. */
  private follow(l: Lamp, n: number, bits: Uint32Array) {
    const { at, u, v, r } = shapeOf(l, this.hl.level.name), got = new Set<number>(), cam = new THREE.PerspectiveCamera(90, 1, 0.01, 200), m = new THREE.Matrix4(), eyes = [at.clone()], e = Math.max(r, 0.02), w = this.ways, word = n >> 5, bit = (1 << (n & 31)) >>> 0, X = new THREE.Vector3(), Y = new THREE.Vector3(), lo = [0, 0, 0], hi = [0, 0, 0], a = [0, 0, 0], z = [0, 0, 0], done: number[] = [], range = l.d.range ?? 40, C = [at.x, at.y, at.z]; cam.coordinateSystem = THREE.WebGPUCoordinateSystem; cam.updateProjectionMatrix(); let lost = false;
    if (l.d.type === 'area') for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) eyes.push(at.clone().addScaledVector(u, x).addScaledVector(v, y)); for (const d of DIRS) eyes.push(at.clone().addScaledVector(d, e));
    eyes.forEach((E, k) => { if (k && !this.free(at, E)) return; /* the edge of a wide lamp lies in the wall, or behind it */ for (const d of DIRS) {
      cam.position.copy(E); cam.up.set(0, d.y ? 0 : 1, d.y ? 1 : 0); cam.lookAt(E.x + d.x, E.y + d.y, E.z + d.z); cam.updateMatrixWorld(); if (!w.look(E, m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) || !w.whole) { lost ||= !k || !w.whole; continue; } X.set(1, 0, 0).applyQuaternion(cam.quaternion); Y.set(0, 1, 0).applyQuaternion(cam.quaternion); const f = d.x ? 0 : d.y ? 1 : 2, s = d.x + d.y + d.z, F = [E.x, E.y, E.z];
      for (let i = 0; i < this.rooms; i++) { const part = w.part(i); if (!part) continue; const [V, q] = part, p = (V.min[f] - F[f]) * s, o = (V.max[f] - F[f]) * s, near = Math.max(0, Math.min(p, o)), far = Math.max(p, o); if (far <= 0) continue; got.add(i); let ok = true; // the cone through what is seen of the room, as a box inside the room
        lo[f] = Math.min(F[f] + s * near, F[f] + s * far); hi[f] = Math.max(F[f] + s * near, F[f] + s * far); for (const [ax, r0, r1] of [[X, q[0], q[2]], [Y, q[1], q[3]]] as const) { const j = Math.abs(ax.x) > 0.5 ? 0 : Math.abs(ax.y) > 0.5 ? 1 : 2, h = Math.sign(ax.x + ax.y + ax.z), c = [r0 * near * h, r0 * far * h, r1 * near * h, r1 * far * h]; lo[j] = Math.max(V.min[j], F[j] + Math.min(...c)); hi[j] = Math.min(V.max[j], F[j] + Math.max(...c)); if (lo[j] > hi[j] + 1e-6) ok = false; } if (!ok) continue;
        for (let j = 0; j < 3; j++) { a[j] = Math.max(0, Math.floor((Math.max(lo[j] - EDGE, C[j] - range) - this.lo[j]) / BLOCK)); z[j] = Math.min(this.m[j] - 1, Math.floor((Math.min(hi[j] + EDGE, C[j] + range) - this.lo[j]) / BLOCK)); if (a[j] > z[j]) ok = false; } if (!ok) continue; /* beyond its reach */
        let had = false; for (let h = 0; h < done.length && !had; h += 6) had = a[0] >= done[h] && a[1] >= done[h + 1] && a[2] >= done[h + 2] && z[0] <= done[h + 3] && z[1] <= done[h + 4] && z[2] <= done[h + 5]; if (had) continue; done.push(...a, ...z); for (let y = a[1]; y <= z[1]; y++) for (let t = a[2]; t <= z[2]; t++) for (let x = a[0], c = ((y * this.m[2] + t) * this.m[0] + x) * this.words + word; x <= z[0]; x++, c += this.words) bits[c] |= bit;
      } } });
    if (lost) { this.lost.push(l.d.id ?? '?'); for (let c = word; c < bits.length; c += this.words) bits[c] |= bit; } this.to.set(l, { at, i: n, rooms: lost ? null : [...got] });
  }
  /** Is there air all the way? */
  private free(a: THREE.Vector3, b: THREE.Vector3) { const p = new THREE.Vector3(), n = Math.max(2, Math.ceil(a.distanceTo(b) / 0.04)); for (let i = 1; i <= n; i++) if (!this.whose(p.lerpVectors(a, b, i / n))) return false; return true; }
  /** Whose air is there? The same way the shader asks. */
  whose(p: THREE.Vector3) { const d = this.bytes, c = [p.x, p.y, p.z].map((x, k) => { const i = Math.floor((x - this.lo[k]) / STEP); return i < 0 || i >= W ? 255 : d[k * W + i]; }); return c.includes(255) ? 0 : d[W * 3 + (c[1] * this.n[2] + c[2]) * this.n[0] + c[0]]; }
  /** For each room and each zone the lamps of this frame, by their number in it. `on` false: all of them everywhere. */
  put(d: Float32Array, lamps: (Lamp | null)[], n: number, on: boolean) {
    const o = FR.ROOMS * 4; if (!this.ok || !on || !this.count) { d.fill(0, o, o + 8); return; } const f = this.now, zones = FR.ZONES * 4 - o; let same = this.list.length === n; for (let i = 0; i < n; i++) { const l = lamps[i], q = l && this.to.get(l), p = (FR.LAMPS + i * FR.LAMP_STRIDE) * 4, known = !!q && Math.abs(q.at.x - d[p]) + Math.abs(q.at.y - d[p + 1]) + Math.abs(q.at.z - d[p + 2]) < 0.01, is = known ? l : null; if (this.list[i] !== is) { this.list[i] = is; same = false; } }
    if (!same) {
      this.list.length = n; f.fill(0); f[0] = this.lo[0]; f[1] = this.lo[1]; f[2] = this.lo[2]; f[3] = STEP; f[4] = this.n[0]; f[5] = this.n[2]; f[6] = W; f[7] = this.base; f[8] = ALL; f.set([this.m[0], this.m[2], BLOCK, 0], (FR.ZONE_BOX - FR.ROOMS) * 4);
      for (let i = 0; i < n; i++) { const l = this.list[i], q = l && this.to.get(l), bit = 2 ** i; if (!q || !q.rooms) for (let r = 0; r < this.rooms; r++) f[9 + r] += bit; else for (const r of q.rooms) f[9 + r] += bit; if (!q) for (let z = 0; z < this.count; z++) f[zones + z] += bit; else { const w = this.words, b = (1 << (q.i & 31)) >>> 0; for (let z = 0, c = q.i >> 5; z < this.count; z++, c += w) if (this.zones[c] & b) f[zones + z] += bit; } }
    } d.set(f, o); if (!this.blocks) d[FR.ZONE_BOX * 4 + 2] = 0;
  }
}
