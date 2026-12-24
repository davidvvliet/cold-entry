import { Matrix4, Vector3, Box3, Line3, Triangle, Ray } from 'three';
import { SURFACES, type Soup } from './soup';
import type { Surface, V3 } from '../core/mesh';

export interface DynBox { m: Matrix4; inv: Matrix4; half: V3; surface: Surface; sight: boolean; bullet: boolean; move: boolean; on: boolean; tag?: unknown }
export interface RayHit { t: number; point: Vector3; normal: Vector3; surface: Surface; box: DynBox | null }
type Kind = 'move' | 'sight' | 'bullet';

export function dynBox(half: V3, surface: Surface, o: Partial<DynBox> = {}): DynBox { return { m: new Matrix4(), inv: new Matrix4(), half, surface, sight: true, bullet: true, move: true, on: true, ...o }; }

const seg = new Line3(), bb = new Box3(), p1 = new Vector3(), p2 = new Vector3(), lo = new Vector3(), ld = new Vector3(), tmp = new Vector3(), tmp2 = new Vector3(), tN = new Vector3();

export class Physics {
  boxes: DynBox[] = [];
  constructor(public soups: { move: Soup; sight: Soup; bullet: Soup }) {}

  ray(kind: Kind, o: Vector3, d: Vector3, max: number, ignore?: unknown): RayHit | null {
    const s = this.soups[kind], h = s.first(o, d, max); let best = h ? h.distance : max, box: DynBox | null = null;
    const n = new Vector3(); if (h) { n.copy(h.face!.normal); if (n.dot(d) > 0) n.negate(); }
    for (const b of this.boxes) {
      if (!b.on || !b[kind] || (ignore !== undefined && b.tag === ignore)) continue;
      lo.copy(o).applyMatrix4(b.inv); ld.copy(d).transformDirection(b.inv);
      let t0 = 0, t1 = best, ax = -1, sg = 0, ok = true;
      for (let i = 0; i < 3; i++) {
        const a = lo.getComponent(i), v = ld.getComponent(i), q = b.half[i];
        if (Math.abs(v) < 1e-9) { if (Math.abs(a) > q) { ok = false; break; } continue; }
        let x = (-q - a) / v, y = (q - a) / v, g = -1; if (x > y) { const z = x; x = y; y = z; g = 1; }
        if (x > t0) { t0 = x; ax = i; sg = g; } if (y < t1) t1 = y; if (t0 > t1) { ok = false; break; }
      }
      if (!ok || ax < 0 || t0 >= best) continue;
      best = t0; box = b; n.set(0, 0, 0).setComponent(ax, sg).transformDirection(b.m);
    }
    if (!h && !box) return null;
    return { t: best, point: o.clone().addScaledVector(d, best), normal: n, surface: box ? box.surface : SURFACES[s.tag[h!.faceIndex!]], box };
  }
  /** True when nothing blocks the line. */
  clear(kind: Kind, a: Vector3, b: Vector3, ignore?: unknown): boolean {
    const d = tmp2.subVectors(b, a), L = d.length(); if (L < 1e-4) return true; d.divideScalar(L);
    if (this.soups[kind].blocked(a, d, L - 0.01)) return false;
    for (const q of this.boxes) {
      if (!q.on || !q[kind] || (ignore !== undefined && q.tag === ignore)) continue;
      lo.copy(a).applyMatrix4(q.inv); ld.copy(d).transformDirection(q.inv); let t0 = 0, t1 = L, ok = true;
      for (let i = 0; i < 3 && ok; i++) { const o = lo.getComponent(i), v = ld.getComponent(i), h = q.half[i]; if (Math.abs(v) < 1e-9) { if (Math.abs(o) > h) ok = false; continue; } let x = (-h - o) / v, y = (h - o) / v; if (x > y) { const z = x; x = y; y = z; } if (x > t0) t0 = x; if (y < t1) t1 = y; if (t0 > t1) ok = false; }
      if (ok) return false;
    }
    return true;
  }

  /** Push an upright capsule (feet at `feet`) out of the world. Returns the ground normal's y (0 if airborne). */
  resolve(feet: Vector3, r: number, h: number, vel?: Vector3, iterations = 3): { ground: number; hit: boolean } {
    let ground = 0, hitAny = false;
    for (let it = 0; it < iterations; it++) {
      seg.start.set(feet.x, feet.y + r, feet.z); seg.end.set(feet.x, feet.y + h - r, feet.z);
      bb.makeEmpty(); bb.expandByPoint(seg.start); bb.expandByPoint(seg.end); bb.min.subScalar(r); bb.max.addScalar(r);
      let moved = false;
      this.soups.move.bvh.shapecast({
        intersectsBounds: (box: Box3) => box.intersectsBox(bb),
        intersectsTriangle: (t: Triangle & { closestPointToSegment(s: Line3, a: Vector3, b: Vector3): number }) => {
          const d = t.closestPointToSegment(seg, p1, p2);
          if (d >= r - 1e-5) return false;
          const depth = r - d; tmp.subVectors(p2, p1);
          if (d < 1e-6) { t.getNormal(tN); tmp.copy(tN); } else tmp.divideScalar(d);
          // solid is one-sided: never push through a wall from behind
          t.getNormal(tN); if (tN.dot(tmp) < -0.2 && d < r * 0.5) return false;
          push(depth); return false;
        },
      } as never);
      for (const b of this.boxes) {
        if (!b.on || !b.move) continue;
        // closest point between the segment and the box, in box space; doors are upright so this is exact enough
        lo.copy(seg.start).applyMatrix4(b.inv); ld.copy(seg.end).applyMatrix4(b.inv);
        const cy = Math.max(-b.half[1], Math.min(b.half[1], (lo.y + ld.y) / 2)), sy = Math.max(Math.min(lo.y, ld.y), Math.min(Math.max(lo.y, ld.y), cy));
        p1.set(lo.x + (ld.x - lo.x) * ((sy - lo.y) / ((ld.y - lo.y) || 1)), sy, lo.z + (ld.z - lo.z) * ((sy - lo.y) / ((ld.y - lo.y) || 1)));
        p2.set(clamp(p1.x, b.half[0]), clamp(p1.y, b.half[1]), clamp(p1.z, b.half[2]));
        tmp.subVectors(p1, p2); let d = tmp.length();
        if (d >= r) continue;
        if (d < 1e-6) { const ex = b.half[0] - Math.abs(p1.x), ez = b.half[2] - Math.abs(p1.z); if (ex < ez) tmp.set(Math.sign(p1.x) || 1, 0, 0), d = -ex; else tmp.set(0, 0, Math.sign(p1.z) || 1), d = -ez; } else tmp.divideScalar(d);
        tmp.transformDirection(b.m); push(r - d);
      }
      if (!moved) break; hitAny = true;
      // eslint-disable-next-line no-inner-declarations
      function push(depth: number) {
        // walkable slopes push straight up so nobody slides on stairs
        if (tmp.y > 0.6) { feet.y += depth / tmp.y; seg.start.y += depth / tmp.y; seg.end.y += depth / tmp.y; ground = Math.max(ground, tmp.y); if (vel && vel.y < 0) vel.y = 0; }
        else { if (tmp.y > 0 && tmp.y <= 0.6 && Math.abs(tmp.y) < 0.35) { tmp.y = 0; tmp.normalize(); } feet.addScaledVector(tmp, depth); seg.start.addScaledVector(tmp, depth); seg.end.addScaledVector(tmp, depth); if (vel) { const v = vel.dot(tmp); if (v < 0) vel.addScaledVector(tmp, -v); } }
        moved = true;
      }
    }
    return { ground, hit: hitAny };
  }
  /** Would a capsule standing here touch anything? */
  overlaps(feet: Vector3, r: number, h: number, lift = 0.05): boolean {
    seg.start.set(feet.x, feet.y + r + lift, feet.z); seg.end.set(feet.x, feet.y + Math.max(h - r, r + lift), feet.z);
    bb.makeEmpty(); bb.expandByPoint(seg.start); bb.expandByPoint(seg.end); bb.min.subScalar(r); bb.max.addScalar(r);
    let hit = false;
    this.soups.move.bvh.shapecast({ intersectsBounds: (b: Box3) => b.intersectsBox(bb), intersectsTriangle: (t: Triangle & { closestPointToSegment(s: Line3, a: Vector3, b: Vector3): number }) => { if (t.closestPointToSegment(seg, p1, p2) < r - 1e-3) { hit = true; return true; } return false; } } as never);
    return hit;
  }
  /** Surface and height underfoot. */
  floor(p: Vector3, up = 0.4, down = 2): { y: number; surface: Surface; ny: number } | null {
    tmp.set(p.x, p.y + up, p.z); const h = this.soups.move.first(tmp, DOWN, up + down);
    return h ? { y: tmp.y - h.distance, surface: SURFACES[this.soups.move.tag[h.faceIndex!]], ny: Math.abs(h.face!.normal.y) } : null;
  }
}
const DOWN = new Vector3(0, -1, 0);
const clamp = (x: number, h: number) => Math.max(-h, Math.min(h, x));
void Ray;
