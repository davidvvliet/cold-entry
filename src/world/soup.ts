import { BufferGeometry, BufferAttribute, Matrix4, Vector3, DoubleSide, FrontSide, Ray, type Box3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { LevelBuilder, DoorDef } from './builder';
import { matInfo, type Surface, type V3 } from '../core/mesh';

const ro = new Vector3(), rd = new Vector3(); let ix = 0, iy = 0, iz = 0, far = 0;
/** Ray and box, a millimetre generous. */
const inBox = (b: Box3): boolean => {
  const e = 1e-3; let t0 = 0, t1 = far + e;
  if (rd.x !== 0) { const a = (b.min.x - e - ro.x) * ix, c = (b.max.x + e - ro.x) * ix; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } else if (ro.x < b.min.x - e || ro.x > b.max.x + e) return false;
  if (rd.y !== 0) { const a = (b.min.y - e - ro.y) * iy, c = (b.max.y + e - ro.y) * iy; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } else if (ro.y < b.min.y - e || ro.y > b.max.y + e) return false;
  if (rd.z !== 0) { const a = (b.min.z - e - ro.z) * iz, c = (b.max.z + e - ro.z) * iz; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } else if (ro.z < b.min.z - e || ro.z > b.max.z + e) return false;
  return t0 <= t1;
};
/** Ray.intersectTriangle of three.js for both sides, on plain numbers. */
const hits = (P: Float32Array, k: number): boolean => {
  const ax = P[k], ay = P[k + 1], az = P[k + 2], ex = P[k + 3] - ax, ey = P[k + 4] - ay, ez = P[k + 5] - az, fx = P[k + 6] - ax, fy = P[k + 7] - ay, fz = P[k + 8] - az, nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
  let dn = rd.x * nx + rd.y * ny + rd.z * nz, s = 1; if (dn < 0) { s = -1; dn = -dn; } else if (!(dn > 0)) return false;
  const qx = ro.x - ax, qy = ro.y - ay, qz = ro.z - az, u = s * (rd.x * (qy * fz - qz * fy) + rd.y * (qz * fx - qx * fz) + rd.z * (qx * fy - qy * fx)); if (u < 0) return false;
  const w = s * (rd.x * (ey * qz - ez * qy) + rd.y * (ez * qx - ex * qz) + rd.z * (ex * qy - ey * qx)); if (w < 0 || u + w > dn) return false;
  const q = -s * (qx * nx + qy * ny + qz * nz); return q >= 0 && q <= far * dn;
};

/** Bounding volume tree over triangles, with a per-triangle tag. */
export class Soup {
  pos: number[] = []; tag: number[] = [];
  bvh!: MeshBVH; index!: Uint32Array; geo!: BufferGeometry;
  tri(a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>, tag: number) { this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); this.tag.push(tag); }
  box(m: Matrix4, h: V3, tag: number) {
    const v = [] as V3[]; const t = new Vector3();
    for (let i = 0; i < 8; i++) { t.set(i & 1 ? h[0] : -h[0], i & 2 ? h[1] : -h[1], i & 4 ? h[2] : -h[2]).applyMatrix4(m); v.push([t.x, t.y, t.z]); }
    for (const q of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) { this.tri(v[q[0]], v[q[1]], v[q[2]], tag); this.tri(v[q[0]], v[q[2]], v[q[3]], tag); }
  }
  build() {
    this.geo = new BufferGeometry(); this.geo.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    const n = this.tag.length; this.index = new Uint32Array(n * 3); for (let i = 0; i < n * 3; i++) this.index[i] = i;
    this.geo.setIndex(new BufferAttribute(this.index, 1));
    this.bvh = new MeshBVH(this.geo, { indirect: true, maxLeafSize: 6 } as never);
    this.pos = [];
    return this;
  }
  private ray = new Ray();
  /** Is anything in the way? The same answer as `first(...) !== null`, seen from both sides, but it stops at the first hit and leaves no garbage: this is asked hundreds of times a frame. */
  blocked(o: Vector3, d: Vector3, max: number): boolean { ro.copy(o); rd.copy(d); ix = 1 / d.x; iy = 1 / d.y; iz = 1 / d.z; far = max; if (!this.ask) { const P = this.geo.attributes.position.array as Float32Array, B = this.bvh as unknown as { resolvePrimitiveIndex(i: number): number }; this.ask = { intersectsBounds: inBox, intersectsRange: (at: number, n: number) => { for (let i = at; i < at + n; i++) if (hits(P, B.resolvePrimitiveIndex(i) * 9)) return true; return false; } }; } return this.bvh.shapecast(this.ask as never); }
  private ask: object | null = null;
  first(o: Vector3, d: Vector3, max: number, both = true) { this.ray.origin.copy(o); this.ray.direction.copy(d); return this.bvh.raycastFirst(this.ray, both ? DoubleSide : FrontSide, 0, max); }
}

export const SURFACES: Surface[] = ['concrete', 'tile', 'wood', 'carpet', 'metal', 'snow', 'stone', 'grass', 'gravel', 'glass', 'fabric', 'dirt', 'water', 'ice', 'flesh'];

/** Collision for walking, seeing and shooting. The tag is the surface index. */
export function buildCollision(b: LevelBuilder) {
  const move = new Soup(), sight = new Soup(), bullet = new Soup();
  const all = [move, sight, bullet];
  for (const f of b.faces) {
    const s = SURFACES.indexOf(matInfo(f.mat).surface);
    for (const q of all) { q.tri(f.a, f.b, f.c, s); q.tri(f.a, f.c, f.d, s); }
  }
  for (const m of b.meshColliders) {
    const s = SURFACES.indexOf(m.surface);
    for (let i = 0; i < m.tris.length; i += 9) for (const q of all) { if (q === sight && !m.sight) continue; q.tri(m.tris.slice(i, i + 3), m.tris.slice(i + 3, i + 6), m.tris.slice(i + 6, i + 9), s); }
  }
  for (const c of [...b.clips, ...b.detail.colliders]) {
    const s = SURFACES.indexOf(c.surface);
    if (c.move) move.box(c.m, c.half, s);
    if (c.sight) sight.box(c.m, c.half, s);
    if (c.bullet) bullet.box(c.m, c.half, s);
  }
  for (const q of all) q.build();
  return { move, sight, bullet };
}

export function doorBox(d: DoorDef): { center: V3; size: V3 } { return { center: [d.pos[0], d.pos[1] + d.h / 2, d.pos[2]], size: d.axis === 'x' ? [d.w, d.h, d.t] : [d.t, d.h, d.w] }; }

/** Sizes and the order of everything that receives baked light. Both the baker and the game rely on this order. */
export interface SampleLayout { texels: number; verts: { mat: string; first: number; count: number; noshadow: boolean }[]; probes: ProbeGrid; total: number }
export interface ProbeGrid { min: V3; n: [number, number, number]; step: number; first: number }
export function layoutSamples(b: LevelBuilder): SampleLayout {
  let at = b.texels; const verts: SampleLayout['verts'] = [];
  for (const [src, noshadow] of [[b.detail, false], [b.noshadow, true]] as const)
    for (const [mat, p] of src.parts) { const count = p.pos.length / 3; verts.push({ mat, first: at, count, noshadow }); at += count; }
  const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
  for (const v of b.vols) if (v.air && !v.o.sky) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v.min[i]); hi[i] = Math.max(hi[i], v.max[i]); }
  // outdoor (sky) volumes can be tall: only cover the lowest 14 m of them
  for (const v of b.vols) if (v.air && v.o.sky) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v.min[i]); hi[i] = Math.max(hi[i], i === 1 ? Math.min(v.max[1], v.min[1] + 14) : v.max[i]); }
  let step = 1; const cnt = (s: number) => lo.map((l, i) => Math.ceil((hi[i] - l) / (i === 1 ? 1 : s)) + 1) as [number, number, number];
  let n = cnt(step); while (n[0] * n[1] * n[2] > 90000) { step += 0.25; n = cnt(step); }
  const probes: ProbeGrid = { min: [lo[0], lo[1] + 0.35, lo[2]], n, step, first: at };
  at += n[0] * n[1] * n[2];
  return { texels: b.texels, verts, probes, total: at };
}

/** Cheap fingerprint so a stale bake is noticed. */
export function fingerprint(b: LevelBuilder) {
  let h = 2166136261; const add = (x: number) => { h ^= Math.round(x * 256) | 0; h = Math.imul(h, 16777619); };
  for (const v of b.vols) { v.min.forEach(add); v.max.forEach(add); add(v.air ? 1 : 0); }
  for (const c of b.charts) { add(c.tw); add(c.th); add(c.x); add(c.y); }
  for (const s of [b.detail, b.noshadow]) for (const [k, p] of s.parts) { add(p.pos.length); add(k.length); for (let i = 0; i < p.pos.length; i += 37) add(p.pos[i]); }
  for (const l of b.lights) { l.pos.forEach(add); add(l.power * 10); l.color.forEach((c) => add(c * 10)); }
  return (h >>> 0).toString(16);
}
