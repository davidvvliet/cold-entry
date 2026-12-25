// Weapons as solid bodies, measured on their real triangles: how far a point is from the surface, inside below zero. For fitting hands to them and for checking that no finger sinks in.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { digit, type HandPose } from '../src/weapon/hands';
(globalThis as { Image?: unknown }).Image ??= class { onload = () => {}; onerror = () => {}; src = ''; };
const V = THREE.Vector3;
export class Solid {
  private bvh: MeshBVH; private hit = { point: new V(), distance: 0, faceIndex: 0 }; private ray = new THREE.Ray();
  private static dirs = [new V(1, 0.013, 0.021).normalize(), new V(-0.02, 1, 0.017).normalize(), new V(0.011, 0.019, -1).normalize()];
  constructor(pos: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); this.bvh = new MeshBVH(g); }
  /** metres; exact up to `far` */
  at(p: THREE.Vector3, far = 0.03): number {
    if (!this.bvh.closestPointToPoint(p, this.hit as never, 0, far)) return far; const d = this.hit.distance; if (d > 0.022) return d; let n = 0;
    for (const u of Solid.dirs) { this.ray.origin.copy(p); this.ray.direction.copy(u); let w = 0; for (const h of this.bvh.raycast(this.ray, THREE.DoubleSide)) w += h.face!.normal.dot(u) > 0 ? 1 : -1; if (w > 0) n++; }
    return n >= 2 ? -d : d;
  }
}
/** Every triangle below an object, in the frame of `root` (its world matrix taken off). */
export function soup(o: THREE.Object3D, root: THREE.Object3D, skip: (o: THREE.Object3D) => boolean = () => false, out: number[] = []): number[] {
  if (!o.visible || skip(o)) return out; const m = o as THREE.Mesh;
  if (m.isMesh) { const g = m.geometry, p = g.getAttribute('position'), i = g.index, M = root.matrixWorld.clone().invert().multiply(m.matrixWorld), v = new V(); for (let k = 0; k < (i ? i.count : p.count); k++) { v.fromBufferAttribute(p, i ? i.getX(k) : k).applyMatrix4(M); out.push(v.x, v.y, v.z); } }
  for (const c of o.children) soup(c, root, skip, out); return out;
}
/** Sample points along a digit's two outer bones (metres, hand frame) with the radius there. */
export function pads(pz: HandPose, f: number, left: boolean): { p: THREE.Vector3; r: number; bone: number }[] {
  const o: { p: THREE.Vector3; r: number; bone: number }[] = []; digit(pz, f).forEach((b, i) => { for (const u of i === 2 ? [0.2, 0.45, 0.7, 0.88] : [0.25, 0.5, 0.75, 1]) { const x = b.p[0] + b.d[0] * b.len * u; o.push({ p: new V((left ? -x : x) / 1000, (b.p[1] + b.d[1] * b.len * u) / 1000, (b.p[2] + b.d[2] * b.len * u) / 1000), r: b.r * (u > 0.8 && i === 2 ? 0.8 : 0.95) / 1000, bone: i }); } }); return o;
}
