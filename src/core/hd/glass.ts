/**
 * Looking-glasses that show the room. Two at a time, the one that fills most of the view every second frame, another one in every second of the frames between: the room is drawn once more, small, by an eye as far behind the glass as the player stands before it, and the glass is its window.
 * So the picture lies on the glass corner to corner, nothing in front of the glass can get in the way, and it needs neither flipping nor cutting. Lamps and their shadows are those of the frame; air, glass panes and marks are left out.
 * Glasses that hang side by side on one wall (over a row of basins) share one picture. The player's own body is made for them alone (self.ts). The silver is old and has gone blind in places.
 */
import * as THREE from 'three/webgpu';
import type { Vol } from '../../world/builder';
import type { HdLevel } from './hdlevel';
import type { PropGroup } from './props';
import { FR } from './wgsl';
import { target, type N, type Pass } from './gpu';
import { curve, widened } from './bend';

/** o: the corner at the lower left as the eye behind the glass sees it; x, y: along its sides, n: into the room */
export interface Pane { o: THREE.Vector3; x: THREE.Vector3; y: THREE.Vector3; n: THREE.Vector3; w: number; h: number; box: THREE.Box3 }
export interface Lens { r: THREE.WebGPURenderer; data: Float32Array; touch(): void; mrt: N; repoint(g: THREE.RenderTarget, d: THREE.DepthTexture): void; back(): void; light: Pass; lod(g: PropGroup, d: number): { mesh: THREE.Mesh; way: string }[] }
/** metres at which it begins to fade into the room's still picture, and is gone */
const NEAR = 6, GONE = 8, /** loose things further than this from the eye behind the glass are left out */ LOOSE = 22, UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), B = new THREE.Box3(), V2 = new THREE.Vector2();

/** The largest flat of a shape in its own space moved by m, its ground edges left out; null if there is none, or it lies down, or is no bigger than a hand. */
export function paneOf(geo: THREE.BufferGeometry, m: THREE.Matrix4): Pane | null {
  const p = geo.getAttribute('position'), ix = geo.index; if (!ix) return null; const at = (i: number) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(i)).applyMatrix4(m), tri: { v: THREE.Vector3[]; n: THREE.Vector3; a: number }[] = [];
  for (let i = 0; i < ix.count; i += 3) { const v = [at(i), at(i + 1), at(i + 2)], n = new THREE.Vector3().crossVectors(V.subVectors(v[1], v[0]).clone(), new THREE.Vector3().subVectors(v[2], v[0])), a = n.length() / 2; if (a > 1e-9) tri.push({ v, n: n.divideScalar(a * 2), a }); }
  const front = new THREE.Vector3(0, 0, 1).transformDirection(m); /* props look along +z: a mirror's back is as large as its face */ let n: THREE.Vector3 | null = null, most = 0; for (const t of tri.filter((t) => t.n.dot(front) > 0.3).sort((s, t) => t.a - s.a).slice(0, 12)) { let sum = 0; for (const q of tri) if (q.n.dot(t.n) > 0.999) sum += q.a; if (sum > most * 1.001) { most = sum; n = t.n; } } if (!n || Math.abs(n.y) > 0.5) return null;
  const x = new THREE.Vector3().crossVectors(n, UP).normalize(), y = new THREE.Vector3().crossVectors(x, n).normalize(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], ax = [x, y, n], box = new THREE.Box3();
  for (const t of tri) if (t.n.dot(n) > 0.999) for (const v of t.v) { box.expandByPoint(v); ax.forEach((a, k) => { const d = v.dot(a); lo[k] = Math.min(lo[k], d); hi[k] = Math.max(hi[k], d); }); }
  const w = hi[0] - lo[0], h = hi[1] - lo[1]; if (hi[2] - lo[2] > 0.02 || w * h < 0.08) return null; return { o: new THREE.Vector3().addScaledVector(x, lo[0]).addScaledVector(y, lo[1]).addScaledVector(n, (lo[2] + hi[2]) / 2), x, y, n, w, h, box };
}
/** those on one wall, less than 60 cm apart, become one */
export function joined(l: Pane[]): Pane[] {
  const out = [...l]; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], b = out[j]; if (a.n.dot(b.n) < 0.9995 || Math.abs(V.subVectors(b.o, a.o).dot(a.n)) > 0.01) continue; const u = V.dot(a.x), v = V.dot(a.y); if (Math.max(0, u - a.w, -u - b.w) > 0.6 || Math.max(0, v - a.h, -v - b.h) > 0.2) continue;
    const u0 = Math.min(0, u), v0 = Math.min(0, v); out[i] = { ...a, o: a.o.clone().addScaledVector(a.x, u0).addScaledVector(a.y, v0), w: Math.max(a.w, u + b.w) - u0, h: Math.max(a.h, v + b.h) - v0, box: a.box.clone().union(b.box) }; out.splice(j, 1); i = -1; break;
  } return out;
}

type Door = HdLevel['level']['doors'][number]; interface Way { to: number; hole: THREE.Box3; door?: Door }
/** The rooms of a level and the holes between them. What the glass cannot show through open doors and gaps is not drawn: it sees along one wall into half the building, and none of that is hidden by anything the graphics chip has drawn before. */
export class Ways {
  private vols: Vol[]; private ways: Way[][]; private seen: (number[] | null)[] = []; private open: THREE.Box3[] = []; private p = new THREE.Vector4(); private box = new THREE.Box3();
  constructor(hl: HdLevel, /** only true openings: where the air of one touches the air of the other. Without it two rooms that overlap count as open to each other, and then everything lies in the open where one great volume of outside air has a house built into it */ exact = false, /** and every door counts as open: not where he sees to now but where light may ever get */ doors = false) {
    const l = (this.vols = hl.b.vols.filter((v) => v.air)); this.ways = l.map(() => []); if (exact) { this.all = hl.b.vols; this.touching(hl); if (doors) for (const l of this.ways) for (const w of l) w.door = undefined; return; } for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j], lo: number[] = [], hi: number[] = []; let flat = 0, off = false; for (let k = 0; k < 3; k++) { lo[k] = Math.max(a.min[k], b.min[k]); hi[k] = Math.min(a.max[k], b.max[k]); if (hi[k] < lo[k] - 0.03) { off = true; break; } if (hi[k] - lo[k] < 0.05) flat++; } if (off || flat > 1) continue;
      const hole = new THREE.Box3(new THREE.Vector3(...lo.map((x, k) => Math.min(x, hi[k]))), new THREE.Vector3(...hi.map((x, k) => Math.max(x, lo[k])))), door = this.door(hl, a, b); this.ways[i].push({ to: j, hole, door }); this.ways[j].push({ to: i, hole, door });
    }
  }
  /** The later volume owns the space (builder.ts), so the airs of two rooms meet on a face of one of them: each face in the cells its neighbours cut it into, and who has the air on this side of a cell and on that. */
  private touching(hl: HdLevel) {
    const all = hl.b.vols, n = new Map(this.vols.map((v, i) => [v, i])), eps = 0.004, holes = new Map<string, THREE.Box3>(), p = [0, 0, 0], owner = (near: Vol[]) => { for (const q of near) if (p[0] > q.min[0] && p[0] < q.max[0] && p[1] > q.min[1] && p[1] < q.max[1] && p[2] > q.min[2] && p[2] < q.max[2]) return q; return null; };
    for (const v of this.vols) for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const at = s > 0 ? v.max[a] : v.min[a], u = (a + 1) % 3, w = (a + 2) % 3, near = all.filter((q) => q.min[a] <= at + 2 * eps && q.max[a] >= at - 2 * eps && q.min[u] < v.max[u] && q.max[u] > v.min[u] && q.min[w] < v.max[w] && q.max[w] > v.min[w]).sort((x, y) => y.i - x.i), cuts = (k: number) => [...new Set(near.flatMap((q) => [q.min[k], q.max[k]]).filter((x) => x >= v.min[k] && x <= v.max[k]))].sort((x, y) => x - y), U = cuts(u), W = cuts(w);
      for (let i = 1; i < U.length; i++) for (let j = 1; j < W.length; j++) { p[u] = (U[i] + U[i - 1]) / 2; p[w] = (W[j] + W[j - 1]) / 2; p[a] = at - eps; const x = owner(near); p[a] = at + eps; const y = owner(near); if (!x?.air || !y?.air || x === y) continue; const f = n.get(x)!, t = n.get(y)!, key = `${Math.min(f, t)},${Math.max(f, t)},${a},${at}`; let b = holes.get(key); if (!b) holes.set(key, (b = new THREE.Box3())); p[a] = at; for (const [c, d] of [[U[i - 1], W[j - 1]], [U[i], W[j]]]) { p[u] = c; p[w] = d; b.expandByPoint(this.at.set(p[0], p[1], p[2])); } }
    }
    for (const [key, hole] of holes) { const [i, j] = key.split(',').map(Number), door = this.door(hl, this.vols[i], this.vols[j]); hole.expandByScalar(0.02); this.ways[i].push({ to: j, hole, door }); this.ways[j].push({ to: i, hole, door }); }
  }
  private at = new THREE.Vector3(); /** solids too, for true openings only */ private all: Vol[] | null = null; private times: number[] = [];
  private door(hl: HdLevel, a: Vol, b: Vol) { return hl.level.doors.find((d) => !d.d.glass && [a, b].some((v) => Math.abs((v.min[0] + v.max[0]) / 2 - d.d.pos[0]) < 0.1 && Math.abs((v.min[2] + v.max[2]) / 2 - d.d.pos[2]) < 0.1 && Math.abs(v.min[1] - d.d.pos[1]) < 0.2 && Math.min(v.max[0] - v.min[0], v.max[2] - v.min[2]) < 0.6)); }
  /** The room a thing stands in: the last one that holds all of it, give or take what is let into the wall. -1: none does. */
  home(b: THREE.Box3): number { const p = b.min, q = b.max, e = 0.03; for (let i = this.vols.length - 1; i >= 0; i--) { const v = this.vols[i]; if (p.x > v.min[0] - e && q.x < v.max[0] + e && p.y > v.min[1] - e && q.y < v.max[1] + e && p.z > v.min[2] - e && q.z < v.max[2] + e) return i; } return -1; }
  /** Can he see into the place where it stands? It is known from `home`; what hangs in no room may be seen from anywhere. */
  shows(b: THREE.Box3, home: number): boolean {
    if (home < 0 || this.seen[home]) return true; const near = this.box.copy(b).expandByScalar(0.3); for (let i = home + 1; i < this.vols.length; i++) if (this.seen[i]) { const v = this.vols[i]; if (near.max.x > v.min[0] && near.min.x < v.max[0] && near.max.y > v.min[1] && near.min.y < v.max[1] && near.max.z > v.min[2] && near.min.z < v.max[2]) return true; }
    for (const w of this.ways[home]) if (this.seen[w.to] && w.hole.intersectsBox(near)) return true; /* a shut door in its opening, a sill */ return false;
  }
  /** Whose air touches the surface of a mesh? The rooms it can be seen from, by who owns the space just beside every corner and every triangle's middle. null: a part of it touches no air, and then nothing is known. For what runs through a house and has a box as large as half of it: ducts. */
  airs(g: THREE.BufferGeometry): number[] | null {
    const l = this.all; if (!l) return null; const n = new Map(this.vols.map((v, i) => [v, i])), P = g.attributes.position.array, I = g.index!.array, b = g.boundingBox!, near = l.filter((v) => v.min[0] < b.max.x + 0.1 && v.max[0] > b.min.x - 0.1 && v.min[1] < b.max.y + 0.1 && v.max[1] > b.min.y - 0.1 && v.min[2] < b.max.z + 0.1 && v.max[2] > b.min.z - 0.1).reverse(), got = new Set<number>(); let lost = false;
    const ask = (x: number, y: number, z: number) => { let any = false; for (const e of [0.03, 0.1]) { for (let k = 0; k < 9; k++) { const u = k ? x + (k & 1 ? e : -e) : x, w = k ? y + (k & 2 ? e : -e) : y, q = k ? z + (k > 4 ? e : -e) : z, v = near.find((v) => u > v.min[0] && u < v.max[0] && w > v.min[1] && w < v.max[1] && q > v.min[2] && q < v.max[2]); if (v?.air) { got.add(n.get(v)!); any = true; } } if (any) return; } lost = true; };
    for (let i = 0; i < P.length && !lost; i += 3) ask(P[i], P[i + 1], P[i + 2]); for (let i = 0; i < I.length && !lost; i += 3) { const a = I[i] * 3, c = I[i + 1] * 3, d = I[i + 2] * 3; ask((P[a] + P[c] + P[d]) / 3, (P[a + 1] + P[c + 1] + P[d + 1]) / 3, (P[a + 2] + P[c + 2] + P[d + 2]) / 3); } return lost ? null : [...got];
  }
  /** A room and the piece of the picture through which it was seen last. */
  part(i: number): [Vol, number[]] | null { const s = this.seen[i]; return s ? [this.vols[i], s] : null; }
  /** Can he look into any of these? */
  into(rooms: number[]) { for (const i of rooms) if (this.seen[i]) return true; return false; }
  /** false: the place lies in no room, nothing is known */
  look(from: THREE.Vector3, vp: THREE.Matrix4): boolean {
    const l = this.vols, holds = (v: Vol) => from.x > v.min[0] && from.x < v.max[0] && from.y > v.min[1] && from.y < v.max[1] && from.z > v.min[2] && from.z < v.max[2], own = this.all?.findLast((v) => from.x >= v.min[0] && from.x <= v.max[0] && from.y >= v.min[1] && from.y <= v.max[1] && from.z >= v.min[2] && from.z <= v.max[2]) /* the space is the last one's; and on the seam of two blocks he is in the rock, not in whatever lies behind both */, at = this.all ? (own ? l.indexOf(own) : -1) : l.findIndex(holds); this.open.length = 0; if (at < 0) return false; this.seen.length = 0; const q: [number, number[]][] = [[at, [-1, -1, 1, 1]]];
    const end = this.all ? 6000 : 600; for (let n = 0; n < q.length && n < end; n++) {
      const i = q[n][0], was = this.seen[i]; let r = q[n][1]; if (was && was[0] <= r[0] && was[1] <= r[1] && was[2] >= r[2] && was[3] >= r[3]) continue; if (!was) this.open.push(new THREE.Box3(new THREE.Vector3(...l[i].min), new THREE.Vector3(...l[i].max)).expandByScalar(0.3)); /* and from here on with all of it: the two strips beside a post, noted as one, would else count for the way between them, which nobody has gone */ if (was) r = [Math.min(was[0], r[0]), Math.min(was[1], r[1]), Math.max(was[2], r[2]), Math.max(was[3], r[3])]; /* widened again and again: the whole picture then, or the search from outside a house with fifty windows finds no end */ if (this.all && (this.times[i] = (was ? this.times[i] : 0) + 1) > 4) r = [-1, -1, 1, 1]; this.seen[i] = r;
      for (const w of this.ways[i]) { if (w.door && n && Math.abs(w.door.angle) < 0.02) continue; /* but he may stand in its frame himself: then he sees his own side */ const s = this.rect(w.hole, vp), t = s && [Math.max(r[0], s[0]), Math.max(r[1], s[1]), Math.min(r[2], s[2]), Math.min(r[3], s[3])]; if (t && t[0] < t[2] && t[1] < t[3]) q.push([w.to, t]); }
    } this.whole = q.length <= end; return true;
  }
  /** no way was left unsearched */ whole = true;
  /** where a box lies in the picture; null: behind the eye */
  private rect(b: THREE.Box3, vp: THREE.Matrix4): number[] | null { const r = [9, 9, -9, -9]; let back = 0; for (let k = 0; k < 8; k++) { const p = this.p.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z, 1).applyMatrix4(vp); if (p.w < 0.05) { back++; continue; } r[0] = Math.min(r[0], p.x / p.w); r[1] = Math.min(r[1], p.y / p.w); r[2] = Math.max(r[2], p.x / p.w); r[3] = Math.max(r[3], p.y / p.w); } return back === 8 ? null : back ? [-1, -1, 1, 1] : r; }
  has(b: THREE.Box3) { for (const o of this.open) if (o.intersectsBox(b)) return true; return false; }
  ball(s: THREE.Sphere) { return this.has(s.getBoundingBox(this.box)); }
  get rooms() { return this.open.length; }
}

/** One of the two glasses in use: which, how much it shows, the pixels it wants. What is on its picture is noted apart, since that may be a frame or three behind. */
interface Slot { p: Pane | null; share: number; pw: number; ph: number; /** as it was drawn */ is: string; dw: number; dh: number; eye: THREE.Vector3 }
const slot = (): Slot => ({ p: null, share: 0, pw: 512, ph: 384, is: '', dw: 512, dh: 384, eye: new THREE.Vector3() }), idOf = (s: Slot) => (s.p ? `${s.p.o.x},${s.p.o.y},${s.p.o.z},${s.pw},${s.ph}` : '');
/** a second glass that fills less of the view than this keeps the still picture of the room */ const SMALL = 0.03;

export class Glass {
  /** the room for the picture. A glass that is small on the screen uses a corner of it: a new size would mean new pictures on the graphics chip in mid-play */ static W = 512; static H = 384; private slots = [slot(), slot()]; /** which of them is the larger */ private first = 0; /** false: one glass alone, for comparisons */ two = true; private ways = new WeakMap<HdLevel, Ways>();
  /** both pictures, one below the other */ out: THREE.RenderTarget; private pic: THREE.RenderTarget; private g: THREE.RenderTarget; private gd: THREE.DepthTexture; private cam = new THREE.PerspectiveCamera(); private scene = new THREE.Scene(); private f = new THREE.Frustum(); private view = new THREE.Frustum(); private at = new THREE.Vector3(); private ball = new THREE.Sphere(); drawn = 0; rooms = 0; private tick = 0; private part = new THREE.Box2(); private to = new THREE.Vector2();
  /** the glass that fills most of the view */ get now(): Pane | null { return this.slots[this.first].p; }
  constructor() {
    const { W, H } = Glass; this.gd = new THREE.DepthTexture(W, H, THREE.FloatType); this.gd.compareFunction = null as never; this.gd.magFilter = this.gd.minFilter = THREE.NearestFilter; this.g = target(W, H, THREE.HalfFloatType, { count: 5, depth: this.gd, filter: THREE.NearestFilter, names: ['albedo', 'normal', 'surface', 'light', 'velocity'] }); this.g.textures[0].type = this.g.textures[2].type = THREE.UnsignedByteType; this.g.textures[4].format = THREE.RGFormat;
    this.pic = target(W, H, THREE.HalfFloatType, { name: 'looking-glass' }); this.out = target(W, H * 2, THREE.HalfFloatType, { name: 'looking-glasses' }); this.cam.coordinateSystem = THREE.WebGPUCoordinateSystem; this.cam.matrixAutoUpdate = false; this.scene.matrixWorldAutoUpdate = false;
  }
  /** Which glasses, if any, from here. The first of the last frame keeps its place until another is clearly larger. */
  choose(l: Pane[], eye: THREE.Vector3, vp: THREE.Matrix4, seen: (b: THREE.Box3) => boolean, /** pixels on the screen for one metre a metre away */ sharp: number, fine: boolean, /** two at a time */ pair: boolean): Pane | null {
    this.view.setFromProjectionMatrix(vp, THREE.WebGPUCoordinateSystem); const was = this.now, top = fine ? 1 : 0.75, fit = (m: number, most: number, d: number) => Math.min(most, Math.max(most / 4, Math.ceil(m * sharp / d / 32) * 32)); type Good = { p: Pane; q: number; d: number }; let one: Good | null = null, two: Good | null = null;
    for (const p of l) {
      const s = V.subVectors(eye, p.o), z = s.dot(p.n); if (z < 0.12) continue; const u = s.dot(p.x), v = s.dot(p.y), a = Math.max(0, -u, u - p.w), b = Math.max(0, -v, v - p.h), d = Math.hypot(z, a, b); if (d > GONE || !this.view.intersectsBox(B.copy(p.box).expandByScalar(0.02)) || !seen(B)) continue;
      const q = p.w * p.h * z / d ** 3 * (p === was ? 1.4 : 1), g = { p, q, d }; if (!one || q > one.q) { two = one; one = g; } else if (!two || q > two.q) two = g;
    }
    if (two && (!pair || !this.two || two.q < SMALL)) two = null; const has = (g: Good | null) => (g ? this.slots.findIndex((s) => s.p === g.p) : -1); let i = has(one); if (i < 0) { const j = has(two); i = j < 0 ? this.first : 1 - j; } this.first = i; // a glass keeps the picture it has
    for (const [s, g] of [[this.slots[i], one], [this.slots[1 - i], two]] as const) { s.p = g?.p ?? null; if (!g) { s.is = ''; continue; } const d = Math.max(g.d, 0.3); s.share = Math.min(1, (GONE - g.d) / (GONE - NEAR)); s.pw = fit(g.p.w, Glass.W * top, d); s.ph = fit(g.p.h, Glass.H * top, d); } return this.now;
  }
  /** While a mission is made ready: any glass will do, and all that stands near one is drawn in it once (`shoot`, all). */
  ready(l: Pane[], /** the walls were in it already, only the other sizes of the things are wanted */ rest = false) { this.rest = rest; this.near = l; this.first = 0; this.slots = [{ ...slot(), p: l[0] ?? null, share: 1 }, slot()]; }
  /** where the player's feet are, if this picture shows him */ him: THREE.Vector3 | null = null; private near: Pane[] = []; private rest = false;
  /** Could this ball show in a glass? For what the view itself leaves out: the man behind the player's back. */
  shows(c: THREE.Vector3, r: number) { return this.slots.some(({ p }) => !!p && V.subVectors(c, p.o).dot(p.n) > -r && c.distanceToSquared(p.o) < 625); }
  /** what the light needs to find the pictures; without a glass nothing. A glass whose own picture is not there yet shows the still one */
  put(d: Float32Array, on = true) { const at = FR.MIRROR * 4; d.fill(0, at, at + 40); if (!on) return; this.slots.forEach(({ p, share, is, dw, dh }, k) => { if (!p || k !== this.first && !is.startsWith(`${p.o.x},${p.o.y},${p.o.z},`)) return; d.set([p.o.x, p.o.y, p.o.z, share, p.x.x / p.w, p.x.y / p.w, p.x.z / p.w, p.w, p.y.x / p.h, p.y.y / p.h, p.y.z / p.h, p.h, p.n.x, p.n.y, p.n.z, 0, dw / Glass.W, dh / Glass.H / 2, 0.5 / Glass.W, 0.25 / Glass.H], at + k * 20); }); }
  /** Which of the two is drawn in this frame, if any: the larger at once when it is new, else every second frame (`fine`: every one), the other in every second one of those left over. Has to be known before `put`, which tells the size of what will be there. */
  plan(fine: boolean, eye: THREE.Vector3, d: Float32Array, cut: boolean) {
    if (cut) this.last.copy(eye); d.set([this.last.x, this.last.y, this.last.z], (FR.MIRROR_EYE + 2) * 4); this.last.copy(eye); const a = this.slots[this.first], b = this.slots[1 - this.first], n = ++this.tick; this.turn.length = 0; if (!a.p) return; const fresh = a.is !== idOf(a), mine = fine || fresh || n % 2 === 0; if (mine) this.turn.push(a); if (b.p && (fine ? n % 2 === 0 || b.is !== idOf(b) : !mine && (n % 4 === 1 || b.is !== idOf(b)))) this.turn.push(b); for (const s of this.turn) { s.is = idOf(s); s.dw = s.pw; s.dh = s.ph; s.eye.copy(eye); } this.slots.forEach((s, k) => d.set([s.eye.x, s.eye.y, s.eye.z], (FR.MIRROR_EYE + k) * 4));
  } private turn: Slot[] = []; private last = new THREE.Vector3();
  /** jx, jy: this frame's shift within a pixel, -0.5 to 0.5: what the frames add up to is smooth, though the picture is small. `fine` (ultra): small things too. A picture belongs to its pane, so it stays in its frame, and an old glass a sixtieth of a second behind is not seen */
  shoot(s: Lens, hl: HdLevel, eye: THREE.Vector3, moving: THREE.Object3D[], jx: number, jy: number, fine: boolean, all = false) { if (all) this.draw(this.slots[0], s, hl, eye, moving, jx, jy, fine, all); else for (const q of this.turn) this.draw(q, s, hl, eye, moving, jx, jy, fine, all); }
  private draw(of: Slot, s: Lens, hl: HdLevel, eye: THREE.Vector3, moving: THREE.Object3D[], jx: number, jy: number, fine: boolean, all: boolean) {
    const p = of.p; if (!p) return; const least = fine ? 0.004 : 0.02; const { r, data: d } = s, keep = d.slice(), c = this.cam, W = of.pw, H = of.ph, q = V.subVectors(eye, p.o), z = q.dot(p.n), u = q.dot(p.x), v = q.dot(p.y), at = this.at.copy(eye).addScaledVector(p.n, -2 * z);
    const near = z + 0.012, far = curve.on ? near + 9 : 45 /* on the train nobody knows which rooms a glass can see into, and a washstand looks along all the coaches: two compartments are enough, walls hide the rest */, k = near / z, dx = jx * p.w / W, dy = jy * p.h / H, l = (dx - u) * k, e = (p.w + dx - u) * k, b = (dy - v) * k, t = (p.h + dy - v) * k; c.near = near; c.far = far; c.projectionMatrix.makePerspective(l, e, t, b, near, far, THREE.WebGPUCoordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.matrixWorld.makeBasis(p.x, p.y, V.copy(p.n).negate()).setPosition(at); c.matrixWorldInverse.copy(c.matrixWorld).invert(); const vp = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), inv = vp.clone().invert(); this.f.setFromProjectionMatrix(vp, THREE.WebGPUCoordinateSystem);
    for (const i of [FR.VP, FR.PREV_VP, FR.VP_J]) vp.toArray(d, i * 4); inv.toArray(d, FR.INV_VP * 4); inv.clone().scale(V.set(1, 1, 0.01)).toArray(d, FR.GINV_VP * 4); /* the first hundredth of the depth belongs to the gun, and here to the taps right before the glass */ const a = (e - l) / 2 / near, g = (t - b) / 2 / near, m = (e + l) / 2 / near, o = (t + b) / 2 / near, X = p.x, Y = p.y, Z = p.n;
    d.set([at.x, at.y, at.z], FR.CAM * 4); d.set([W, H, 1], FR.SIZE * 4); d.set([X.x * a, X.y * a, X.z * a, 0, Y.x * g, Y.y * g, Y.z * g, 0, Z.x + X.x * m + Y.x * o, Z.y + X.y * m + Y.y * o, Z.z + X.z * m + Y.z * o, 0, near, far, 1 / g, 0], FR.RIGHT * 4); d[FR.MISC * 4] = 1; this.put(d, false); { const f = this.him; d.set(f ? [f.x, f.y, f.z] : [0, -1e4, 0], FR.MIRROR * 4); d[FR.MIRROR * 4 + 15] = 1; } s.touch();
    let ways = this.ways.get(hl); if (!ways) this.ways.set(hl, (ways = new Ways(hl))); const known = !curve.on && ways.look(at.copy(p.box.min).add(p.box.max).multiplyScalar(0.5).addScaledVector(p.n, 0.25), vp); at.setFromMatrixPosition(c.matrixWorld); this.rooms = known ? ways.rooms : 0;
    const in_ = (x: THREE.Box3) => all ? this.near.some((q) => x.distanceToPoint(q.o) < 14) : this.f.intersectsBox(widened(x, B)) && (!known || ways.has(x)), list = this.scene.children; list.length = 0; if (!all || !this.rest) for (const q of hl.meshes) if (q.mesh.userData.hdWay === 'solid' && (!q.mesh.geometry.boundingBox || in_(q.mesh.geometry.boundingBox))) list.push(q.mesh); for (const q of hl.props) { if (!in_(q.box)) continue; let away = Infinity; /* a group can reach through the wall: what counts is the nearest of them that shows */ for (const x of q.parts) { const m = x.distanceToPoint(at); if (m < away && (all || q.size > m * least) && in_(x)) away = m; } if (away < Infinity) for (const n of s.lod(q, (away + q.size / 2) * (fine ? 1.5 : 2.5))) if (n.way === 'solid') list.push(this.twin(n.mesh)); } for (const o of moving) { // every loose thing of the level is in that list: only those in the glass and large enough to be made out
      const g = (o as THREE.Mesh).geometry; if (!g || all) { list.push(o); continue; } if (!g.boundingSphere) g.computeBoundingSphere(); const many = o as THREE.InstancedMesh, m = many.isInstancedMesh ? (many.count === 1 ? many.boundingSphere : null) : (o as THREE.SkinnedMesh).isSkinnedMesh ? (o as THREE.SkinnedMesh).boundingSphere ?? null : g.boundingSphere; if (!m) { if (o.frustumCulled || g.boundingSphere!.radius < 40) list.push(o); continue; }
      this.ball.copy(m).applyMatrix4(o.matrixWorld); const far = this.ball.center.distanceTo(at); if (this.ball.radius > far * 0.012 && far - this.ball.radius < LOOSE && this.f.intersectsSphere(this.ball) && (!known || ways.ball(this.ball))) list.push(o);
    } this.drawn = list.length;
    for (const t of [this.g, this.pic]) { t.viewport.set(0, 0, W, H); t.scissor.set(0, 0, W, H); } r.setMRT(s.mrt); r.setRenderTarget(this.g); r.setClearColor(0, 0); const ac = r.autoClear; r.autoClear = true; r.render(this.scene, c); r.setMRT(null); r.autoClear = ac; s.repoint(this.g, this.gd); s.light.render(r, this.pic); s.back(); r.copyTextureToTexture(this.pic.texture, this.out.texture, this.part.set(this.to.set(0, 0), V2.set(W, H)), this.to.set(0, this.slots.indexOf(of) * Glass.H)); d.set(keep); s.touch(); list.length = 0;
  }
  /** the main view keeps recordings of the furniture, made for its own eye: here copies are drawn */ private twins = new WeakMap<THREE.Mesh, THREE.Mesh>();
  private twin(m: THREE.Mesh): THREE.Mesh { let c = this.twins.get(m); if (!c) { const i = m as THREE.InstancedMesh; if (i.isInstancedMesh) { const q = new THREE.InstancedMesh(i.geometry, i.material, 0); q.instanceMatrix = i.instanceMatrix; q.count = i.count; q.boundingSphere = i.boundingSphere; c = q; } else c = new THREE.Mesh(m.geometry, m.material); c.matrixAutoUpdate = false; c.matrixWorld.copy(m.matrixWorld); c.frustumCulled = false; c.userData = m.userData; this.twins.set(m, c); } return c; }
  dispose() { for (const t of [this.out, this.pic, this.g]) t.dispose(); }
}
