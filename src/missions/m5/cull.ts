import * as THREE from 'three';
import type { Game } from '../../game';
import { Y1, Y2, Y3 } from './castle';

/** The engine cuts the level into 14 m columns, which in a castle means cellar to roof in one piece.
 *  Cut the columns again by storey, and leave out the storeys that solid floors hide. */
const enum Z { OUT, LOW, HALL, CHAPEL, UP, STAIR }
const inside = (x: number, z: number) => (x > -1.0 && x < 36.6 && z > -15.4 && z < -0.75) || (x > -0.5 && x < 8.2 && z > -32.4 && z <= -15.4);
function zone(x: number, y: number, z: number): Z {
  if (!inside(x, z) || y > 18) return Z.OUT;
  if ((x < 9 && z > -16.2 && z < -9) || (x > 28 && z < -9)) return Z.STAIR; // both stair towers, all the way up
  if (x < 2 && z > -7 && z < -4) return Z.STAIR; if (x > 11 && x < 15 && z > -11.4 && z < -9) return Z.STAIR; // the two flues
  if (y < Y1 - 0.6) return Z.LOW; if (z < -15.4) return Z.CHAPEL;
  if (y < Y2 - 0.6 || (x > 9 && x < 28.4 && z > -11)) return Z.HALL; return Z.UP;
}
export function cullStoreys(g: Game) {
  const S = g.level.scene as THREE.Scene & { storeys?: { m: THREE.Mesh; z: Z; lo: number }[] };
  if (!S.storeys) {
    S.storeys = []; const list = S.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh && !o.matrixAutoUpdate && !!(o as THREE.Mesh).geometry.index);
    for (const m of list) {
      const G = m.geometry, p = G.attributes.position, ix = G.index!, cut = new Map<Z, number[]>(); if (ix.count < 3) continue;
      for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), k = zone((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getY(a) + p.getY(b) + p.getY(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3); let q = cut.get(k); if (!q) cut.set(k, (q = [])); q.push(a, b, c); }
      let first = true; const v = new THREE.Vector3();
      for (const [k, idx] of cut) {
        const q = new THREE.BufferGeometry(); for (const n of Object.keys(G.attributes)) q.setAttribute(n, G.attributes[n]); q.setIndex(idx);
        const bb = new THREE.Box3(); for (const i of idx) bb.expandByPoint(v.fromBufferAttribute(p as THREE.BufferAttribute, i)); q.boundingBox = bb; q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
        let o = m; if (first) { m.geometry = q; first = false; } else { o = new THREE.Mesh(q, m.material); o.matrixAutoUpdate = false; o.renderOrder = m.renderOrder; o.userData.classicOnly = m.userData.classicOnly; S.add(o); } S.storeys.push({ m: o, z: k, lo: bb.min.x });
      }
    }
  }
  let was = -1;
  g.every(0.1, () => {
    const p = g.player.pos, y = p.y + 0.9, k = zone(p.x, y, p.z), low = y < Y1 - 0.4, now = k * 8 + (low ? 1 : 0) + (p.x < 20 ? 2 : 0) + (p.z < -15 ? 4 : 0); if (now === was) return; was = now;
    const see: Record<Z, boolean> = { [Z.OUT]: true, [Z.LOW]: true, [Z.HALL]: true, [Z.CHAPEL]: true, [Z.UP]: true, [Z.STAIR]: true };
    if (k === Z.LOW) { see[Z.HALL] = see[Z.CHAPEL] = see[Z.UP] = false; } else if (k === Z.HALL) { see[Z.LOW] = false; } else if (k === Z.CHAPEL) { see[Z.LOW] = see[Z.UP] = false; } else if (k === Z.UP) { see[Z.LOW] = see[Z.CHAPEL] = false; }
    else if (k === Z.OUT) { see[Z.CHAPEL] = p.z < -15 && p.y < Y3 - 2; if (p.y > Y3 - 2) see[Z.LOW] = false; }
    const east = k === Z.OUT && low; // from the path only the guard room door can stand open
    for (const s of S.storeys!) s.m.visible = see[s.z] && !(east && s.z === Z.LOW && s.lo < 24 && p.x < 20);
  });
}
