import * as THREE from 'three';
import type { Game } from '../../game';
import { Y0, Y1, Y2, Y3 } from './castle';

/** The engine cuts the level into 14 m columns, which in a castle means cellar to roof in one piece.
 *  Cut the columns again by storey, and leave out the storeys that solid floors hide. */
const enum Z { OUT, LOW, HALL, CHAPEL, UP, STAIR }
// the drain, the west chimney and the bone crawl run inside the outer walls: they belong to the house, not to the open air
const drain = (x: number, y: number, z: number) => x > 1.6 && x < 2.8 && y > Y0 - 0.1 && y < Y0 + 1.2 && z <= 0.06 && z > -1.4;
const crawl = (x: number, y: number, z: number) => (x > -2.3 && x <= -0.5 && y > Y0 && y < Y0 + 2.2 && z > -19.4 && z < -7.2);
const westFlue = (x: number, y: number, z: number) => x > -2.3 && x < 2 && z > -7 && z < -3.7 && y > Y0 - 0.1 && y < Y2 + 2.4;
const inside = (x: number, y: number, z: number) => (x > -1.0 && x < 36.6 && z > -15.4 && z < -1.1) || (x > -0.05 && x < 8.2 && z > -32.4 && z <= -15.4) || crawl(x, y, z) || (x > 13.8 && x < 20.2 && z > -17.2 && z <= -15.4 && y < Y0 + 3); // the last: the back of the larder
function zone(x: number, y: number, z: number): Z {
  if (westFlue(x, y, z) || drain(x, y, z)) return Z.STAIR;
  if (!inside(x, y, z) || y > 18) return Z.OUT;
  if ((x < 9 && z > -16.2 && z < -9) || (x > 28 && z < -9)) return Z.STAIR; // both stair towers, all the way up
  if (x > 11 && x < 15 && z > -11.4 && z < -9) return Z.STAIR; // the two flues
  if (y < Y1 - 0.15) return Z.LOW; /* the crown of the kitchen vault is at 7.5 */ if (z < -15.4) return Z.CHAPEL;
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
  let was = '';
  g.every(1 / 60, () => {
    const p = g.player.pos, y = p.y + 0.9, k = zone(p.x, y, p.z), low = y < Y1 - 0.4;
    const east = k === Z.OUT && low && (p.x > 11 || p.z > 20); // from the path only the guard room door can stand open, but from the rocks one looks into the drain
    const now = [k, east && p.x < 20, p.z < -15 && p.y < Y3 - 2, p.y > Y3 - 2].join(); if (now === was) return; was = now;
    const see: Record<Z, boolean> = { [Z.OUT]: true, [Z.LOW]: true, [Z.HALL]: true, [Z.CHAPEL]: true, [Z.UP]: true, [Z.STAIR]: true };
    if (k === Z.LOW) { see[Z.HALL] = see[Z.CHAPEL] = see[Z.UP] = false; } else if (k === Z.HALL) { see[Z.LOW] = false; } else if (k === Z.CHAPEL) { see[Z.LOW] = see[Z.UP] = false; } else if (k === Z.UP) { see[Z.LOW] = see[Z.CHAPEL] = false; }
    else if (k === Z.OUT) { see[Z.CHAPEL] = p.z < -15 && p.y < Y3 - 2; if (p.y > Y3 - 2) see[Z.LOW] = false; }
    for (const s of S.storeys!) s.m.visible = see[s.z] && !(east && s.z === Z.LOW && s.lo < 24 && p.x < 20);
  });
}
