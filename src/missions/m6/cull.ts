/** Eight coaches in a row, and from inside one you see one, or as far as the doors stand open. The rest is not drawn. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { BODY, COR0, COR1, GAP, PITCH, ROOF, X } from './plan';
import { DUCTS } from './build';

/** Which coach this belongs to; the engine and everything beside the line is -1. */
const coach = (x: number) => (x < -GAP / 2 ? -1 : Math.max(0, Math.min(7, Math.floor((x + GAP / 2) / PITCH))));
/** Skin, roof, running gear and gangways are seen from outside; everything else only from within, or through a window beside you. */
const skin = (x: number, y: number, z: number) => x < -GAP / 2 || Math.abs(z) > 1.435 || y > 2.62 || y < -0.03 || (() => { const u = x - Math.floor((x + GAP / 2) / PITCH) * PITCH; return u < 0.05 || u > (x > X(7) ? 13.25 : BODY - 0.05); })();
interface Part { m: THREE.Object3D; c: number; out: boolean; /** running gear */ low?: boolean }
const pids = new WeakMap<object, number>(); let pn = 0; const pid = (o: object) => { let i = pids.get(o); if (i === undefined) pids.set(o, (i = ++pn)); return i; };

export function cullCoaches(g: Game, loose: () => boolean) {
  const S = g.level.scene as THREE.Scene & { coaches?: Part[] };
  if (!S.coaches) {
    S.coaches = []; const list = S.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !o.matrixAutoUpdate && !!(o as THREE.Mesh).geometry.index);
    // the level cuts its meshes in cells; here the pieces of one coach that share a material become one mesh again
    type Cut = { m: THREE.Mesh; k: number; parts: { G: THREE.BufferGeometry; idx: number[] }[] }; const cuts = new Map<string, Cut>(), v = new THREE.Vector3();
    for (const m of list) {
      const G = m.geometry, p = G.attributes.position, ix = G.index!, lm = !!G.attributes.lmuv; if (ix.count < 3) continue; const key = (m.material as THREE.Material).uuid + (lm ? '' : '|' + pid(p)) + '|' + m.renderOrder;
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2), x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3, k = (coach(x) + 1) * 3 + (y < -0.06 ? 2 : +skin(x, y, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3)), id = key + '|' + k;
        let q = cuts.get(id); if (!q) cuts.set(id, (q = { m, k, parts: [] })); let l = q.parts[q.parts.length - 1]; if (!l || (lm && l.G !== G)) q.parts.push((l = { G, idx: [] })); l.idx.push(a, b, c);
      }
      S.remove(m);
    }
    for (const { m, k, parts } of cuts.values()) {
      const q = new THREE.BufferGeometry(), bb = new THREE.Box3(), G = parts[0].G; let idx = parts[0].idx;
      if (parts.length === 1) for (const n of Object.keys(G.attributes)) q.setAttribute(n, G.attributes[n]);
      else { // walls and floors: small meshes of their own, only the corners in use are copied
        idx = []; const out: Record<string, number[]> = {}; let at = 0; for (const n of Object.keys(G.attributes)) out[n] = [];
        for (const { G: g2, idx: ii } of parts) { const map = new Map<number, number>(); for (const i of ii) { let t = map.get(i); if (t === undefined) { map.set(i, (t = at++)); for (const n of Object.keys(out)) { const A = g2.attributes[n]; for (let c = 0; c < A.itemSize; c++) out[n].push(A.array[i * A.itemSize + c]); } } idx.push(t); } }
        for (const n of Object.keys(out)) q.setAttribute(n, new THREE.BufferAttribute(new Float32Array(out[n]), G.attributes[n].itemSize));
      }
      q.setIndex(idx); const P = q.attributes.position as THREE.BufferAttribute; for (const i of idx) bb.expandByPoint(v.fromBufferAttribute(P, i)); q.boundingBox = bb; q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      const o = new THREE.Mesh(q, m.material); o.matrixAutoUpdate = false; o.renderOrder = m.renderOrder; o.userData.classicOnly = m.userData.classicOnly; S.add(o); S.coaches.push({ m: o, c: Math.floor(k / 3) - 1, out: k % 3 > 0, low: k % 3 === 2 });
    }
  }
  const doors: Part[] = g.level.doors.filter((d) => d.d.pos[0] > 0).map((d) => ({ m: (d as unknown as { group: THREE.Object3D }).group, c: coach(d.d.pos[0]), out: /^(s|rear|mail)/.test(d.d.id) }));
  const open = (id: string) => { const d = g.level.doors.find((q) => q.d.id === id); return !d || d.angle > 0.02; }, V = new THREE.Vector3(); let lo = 0, hi = 7, mine = 0, out = false, let_go = false;
  const see = (c: number, o: boolean) => (o ? out || (c >= lo && c <= hi) : out ? c >= lo && c <= hi : c >= lo && c <= hi);
  g.every(1 / 60, () => {
    if (loose()) { if (!let_go) { let_go = true; for (const q of S.coaches!) q.m.visible = q.out || q.c === 7; for (const q of doors) q.m.visible = q.out || q.c === 7; } return; } const p = V.copy(g.cam.position); mine = Math.max(0, coach(p.x)); const u = p.x - X(mine), gap = u > BODY; const duct = DUCTS.includes(mine) && u > 1.3 && u < 14.1 && p.z > COR0 && p.z < COR1 && p.y < 3.07; out = Math.abs(p.z) > 1.46 || (p.y > ROOF - 0.7 && !duct) || (gap && (Math.abs(p.z) > 0.6 || p.y > 2.3)); lo = hi = mine;
    // door by door, tailwards: his own partition and end door, the gangway (it belongs to the coach before it), then straight through the next coach if all three of its doors are open
    if ((u > 14 || open(`p${mine}e`)) && (gap || open('e' + mine)) && mine < 7) { hi = mine + 1; while (hi < 7 && open(`p${hi}w`) && open(`p${hi}e`) && open('e' + hi)) hi++; }
    // and towards the engine: the front partition, the gangway of the coach before, its end door, its partitions
    if (mine > 0 && (u < 1.5 || (open(`p${mine}w`) && (!gap || (open('e' + mine) && open(`p${mine}e`)))))) { lo = mine - 1; while (lo > 0 && open('e' + lo) && open(`p${lo}e`) && open(`p${lo}w`)) lo--; }
    for (const s of S.coaches!) s.m.visible = see(s.c, s.out) && !(s.low && s.c >= 0 && Math.abs(s.c - mine) > 2); for (const s of doors) s.m.visible = see(s.c, s.out);
    for (const i of [3, 6]) { const o = g.level.dyn[`seams${i}`]; if (o) o.visible = !out && mine === i; }
    for (const l of g.level.lamps) { if (l.d.type === 'sun') continue; const [x, y, z] = l.d.pos, on = see(coach(x), skin(x, y, z)); if (l.onObj) l.onObj.visible = on && l.on; if (l.offObj) l.offObj.visible = on && !l.on; }
  });
  // the men are drawn last of all: the game shows everybody within seventy metres
  const before = S.onBeforeRender; S.onBeforeRender = (...a) => { before.apply(S, a); if (loose()) return; for (const n of g.npcs) { const c = coach(n.pos.x); if (n.model.group.visible && !see(c, false) && !(out && Math.abs(c - mine) < 2)) n.model.group.visible = false; } };
}
