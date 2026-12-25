/**
 * What is under the player's eyes: used by tools/sim.ts --feet. A face turned the wrong way is not drawn, so floor, hull or deck of a boat are "there" in every list of the level and one looks through them all the same.
 * From the eye go rays straight down and all round, downwards at three slopes. A ray that meets the back of a one-sided face before anything else, and whose next front lies well behind it, is a hole in the picture.
 */
import * as THREE from 'three';
import type { Game } from '../src/game';

const REACH = 7, SLOPES = [-90, -65, -45, -28], ROUND = 12;
export interface Hole { t: number; at: string; ray: string; mat: string; gap: number }
export class Feet {
  holes = new Map<string, Hole>(); looks = 0; bare = 0; private near: { p: THREE.Vector3; tris: Float32Array; mat: string[]; both: boolean[] } | null = null; private still: THREE.Mesh[] | null = null; private moving: THREE.Mesh[] = [];
  constructor(private g: Game) { /* looks when asked */ }
  private take(m: THREE.Mesh, e: THREE.Vector3, r: number, tris: number[], mat: string[], both: boolean[]) {
    const q = m.geometry, P = q.attributes.position, I = q.index; if (!P || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return; const M = m.matrixWorld, s = Math.max(1e-6, M.getMaxScaleOnAxis()); if (!q.boundingSphere) q.computeBoundingSphere();
    const c = q.boundingSphere!.center.clone().applyMatrix4(M); if (c.distanceTo(e) > q.boundingSphere!.radius * s + r) return;
    const mt = m.material as THREE.ShaderMaterial, ps = mt.userData?.ps as { key?: string; tex?: string; double?: boolean; blend?: boolean; add?: boolean; cut?: boolean } | undefined, key = ps?.key ?? ps?.tex ?? m.name ?? '?'; if (mt.transparent || ps?.blend || ps?.add || ps?.cut) return;
    const two = mt.side === THREE.DoubleSide || !!ps?.double, v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) { let lx = 1e9, hx = -1e9, lz = 1e9, hz = -1e9, ly = 1e9; for (let k = 0; k < 3; k++) { const w = v[k].fromBufferAttribute(P as THREE.BufferAttribute, I ? I.getX(i + k) : i + k).applyMatrix4(M); lx = Math.min(lx, w.x); hx = Math.max(hx, w.x); lz = Math.min(lz, w.z); hz = Math.max(hz, w.z); ly = Math.min(ly, w.y); } if (hx < e.x - r || lx > e.x + r || hz < e.z - r || lz > e.z + r || ly > e.y + 0.5) continue; for (const w of v) tris.push(w.x, w.y, w.z); mat.push(key); both.push(two); }
  }
  look() {
    const g = this.g, scene = g.level.scene, e = g.player.head().clone(); this.looks++; scene.updateMatrixWorld(true);
    const all: THREE.Mesh[] = []; scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh) all.push(m); });
    if (!this.still) this.still = all.filter((m) => m.parent === scene && !m.name.startsWith('gun:')); const fixed = new Set(this.still); this.moving = all.filter((m) => !fixed.has(m));
    if (!this.near || this.near.p.distanceTo(e) > 2) { const T: number[] = [], K: string[] = [], B: boolean[] = []; for (const m of this.still) this.take(m, e, REACH + 2, T, K, B); this.near = { p: e.clone(), tris: new Float32Array(T), mat: K, both: B }; }
    const T: number[] = [], K: string[] = [], B: boolean[] = []; for (const m of this.moving) this.take(m, e, REACH, T, K, B); const sets = [this.near, { tris: new Float32Array(T), mat: K, both: B }];
    for (const s of SLOPES) for (let k = 0; k < (s === -90 ? 1 : ROUND); k++) {
      const a = s * Math.PI / 180, y = (k / ROUND) * Math.PI * 2 + 0.013, d = [Math.cos(a) * Math.sin(y), Math.sin(a), Math.cos(a) * Math.cos(y)]; let back = 1e9, front = 1e9, bm = '', fm = '';
      for (const q of sets) for (let i = 0; i < q.mat.length; i++) {
        const o = i * 9, P = q.tris, ax = P[o], ay = P[o + 1], az = P[o + 2], ux = P[o + 3] - ax, uy = P[o + 4] - ay, uz = P[o + 5] - az, vx = P[o + 6] - ax, vy = P[o + 7] - ay, vz = P[o + 8] - az, hx = d[1] * vz - d[2] * vy, hy = d[2] * vx - d[0] * vz, hz = d[0] * vy - d[1] * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-9) continue;
        const f = 1 / det, sx = e.x - ax, sy = e.y - ay, sz = e.z - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, w = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (w < 0 || u + w > 1) continue; const t = f * (vx * qx + vy * qy + vz * qz); if (t < 0.12) continue;
        if (det > 0 || q.both[i]) { if (t < front) { front = t; fm = q.mat[i]; } } else if (t < back) { back = t; bm = q.mat[i]; }
      }
      if (s === -90 && front > g.player.eyeHeight() + 1 && g.player.grounded && !g.ending) this.bare++; if (back > REACH || back > front - 0.06) continue; const at = [0, 1, 2].map((i) => (e.getComponent(i) + d[i] * back).toFixed(1)).join(','), id = `${bm}|${at}`; if (!this.holes.has(id)) this.holes.set(id, { t: g.time, at, ray: `${s}/${Math.round(y * 57.3)}`, mat: `${bm} -> ${front < 1e8 ? fm : 'nothing'}`, gap: Math.min(99, front - back) });
    }
  }
  say() { const by = new Map<string, Hole[]>(); for (const h of this.holes.values()) { const l = by.get(h.mat); if (l) l.push(h); else by.set(h.mat, [h]); } console.log(`feet: ${this.looks} looks, ${this.holes.size} rays met the back of a face first, ${this.bare} times nothing to stand on within 1 m below the feet`); for (const [m, l] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${String(l.length).padStart(4)}  ${m}   first at ${l[0].t.toFixed(1)} s, ${l[0].at}, gap ${l[0].gap.toFixed(2)} m`); }
}
