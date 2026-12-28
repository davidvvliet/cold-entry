/** The train is never still: lamps, curtains, coats and pans swing with the coach they hang in, the coaches move against each other at the bellows, the view rolls a very little.
 *  All of it is one signal that runs down the train from the engine. The picture only: nobody hears, bumps into or sees by it. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { G, setProbe, type PsMaterial } from '../../core/psmaterial';
import { props } from '../../props/index';
import { SWINGS, type Swing } from './build';
import { BODY, FAST, GAP, PITCH, X, where } from './plan';
import type { World } from './world';

/** Sideways roll of coach `c`, about -1..1. A kick at every rail joint, long waves from the line. */
export function roll(run: number, c: number, v: number) {
  const s = run - c * PITCH, q = s / 20, j = ((s / 25) % 1 + 1) % 1, k = Math.min(1, v / FAST);
  return (Math.sin(q * 2.9) * 0.5 + Math.sin(q * 5.3 + 1.3) * 0.28 + Math.sin(q * 1.13 + 2) * 0.32 + Math.exp(-j * 9) * Math.sin(j * 40) * 0.45) * k;
}
interface Group { c: number; list: Swing[]; meshes: THREE.InstancedMesh[]; mats: PsMaterial[] }
const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

export function sway(g: Game, w: World) {
  const S = g.level.scene as THREE.Scene & { coaches?: { m: THREE.Object3D; c: number; out: boolean }[] }, groups: Group[] = [], by = new Map<string, Swing[]>();
  for (const s of SWINGS) { const k = `${s.i}|${s.prop}|${JSON.stringify(s.o ?? {})}|${s.by === undefined ? '' : s.by * Math.sign(s.z)}`; /* one light for each group, and the curtains of a coach hang in several rooms: a window for itself */ const l = by.get(k); if (l) l.push(s); else by.set(k, [s]); }
  for (const [own, list] of by) {
    const { prop, o, i } = list[0], make = (b: MeshBuilder) => props[prop](b, o ?? {}), b = new MeshBuilder(); make(b); const grp = toDynamic(b, make), meshes: THREE.InstancedMesh[] = [], mats = grp.userData.mats as PsMaterial[];
    for (const c of [...grp.children] as THREE.Mesh[]) { const m = new THREE.InstancedMesh(c.geometry, c.material as THREE.Material, list.length); m.frustumCulled = false; m.name = 'sway:' + prop; m.userData.rail = { name: prop, o, tone: own, held: true }; /* the realistic picture hangs its model at the same places: many.ts */ if (/#blend/.test((c.material as PsMaterial).userData.ps?.key ?? '')) m.renderOrder = 2; S.add(m); S.coaches!.push({ m, c: i, out: false }); meshes.push(m); }
    const mid = list[list.length >> 1]; setProbe(mats, g.level.probe(V.set(X(mid.i, mid.u), mid.y - 0.3, mid.z * 0.8), { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(), flash: 0 })); groups.push({ c: i, list, meshes, mats });
  }
  // the folds of the bellows let the night in: trees, lamps and the dark run past outside, and the slits flicker with them
  const slits: { m: THREE.Mesh; i: number }[] = []; for (let i = 0; i < 7; i++) { const b = new MeshBuilder(), make = (q: MeshBuilder) => props.bellows_light(q, {}); make(b); const grp = toDynamic(b, make); for (const m of [...grp.children] as THREE.Mesh[]) { m.position.set(X(i, BODY + GAP / 2), 0, 0); m.updateMatrix(); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.name = 'sway:slits'; m.renderOrder = 3; S.add(m); slits.push({ m, i }); } }
  let probe = 0, free = false; const before = S.onBeforeRender, parts = S.coaches!.filter((q) => !(q.m as THREE.InstancedMesh).isInstancedMesh && q.c >= 0); for (const q of parts) { const sp = (q.m as THREE.Mesh).geometry?.boundingSphere; if (sp) sp.radius += 12; /* the train is drawn in a curve */ }
  S.onBeforeRender = (...a) => {
    before.apply(S, a); const v = w.v, run = w.run(), here = where(g.player.pos.x), at = Math.max(0, Math.min(7, here.i)), next = Math.min(7, at + 1), mix = here.gap ? (here.u - BODY) / GAP : 0;
    const mine = roll(run, at, v) * (1 - mix) + roll(run, next, v) * mix;
    for (const q of groups) {
      if (!q.meshes[0].visible) continue; const t = G.uTime.value;
      // a thing on a hook follows late and further than the coach
      const r = roll(run - 2.4, q.c, v) * 0.075, pitch = Math.sin(run / 7.3 + q.c) * 0.018 * Math.min(1, v / FAST);
      q.list.forEach((s, n) => { const k = s.k ?? 1; if (s.shiver) { E.set(0, s.yaw ?? 0, 0); V.set(X(s.i, s.u) + Math.sin(t * 71 + n) * 0.0011 * Math.min(1, v / FAST), s.y, s.z + Math.cos(t * 83 + n * 2) * 0.0011 * Math.min(1, v / FAST)); } else { const x = (r + Math.sin(t * 1.7 + s.u * 1.3) * 0.012 * (v / FAST)) * k, side = Math.sign(s.z), swing = s.prop === 'train_curtain' ? side * (0.03 + Math.max(0, side * x)) : x; E.set(swing, 0, pitch * k); V.set(X(s.i, s.u), s.y, s.z); }
        Q.setFromEuler(E); M.compose(V, Q, ONE); if (s.yaw && !s.shiver) M.multiply(T.makeRotationY(s.yaw * Math.PI / 180)); for (const m of q.meshes) m.setMatrixAt(n, M); });
      for (const m of q.meshes) m.instanceMatrix.needsUpdate = true;
    }
    for (const q of slits) { const on = Math.abs(g.cam.position.x - q.m.position.x) < 5 && Math.abs(g.cam.position.z) < 0.7 && g.cam.position.y < 2.2; q.m.visible = on; if (!on) continue; const u = (q.m.material as PsMaterial).uniforms, d = run - q.m.position.x, past = Math.max(0, Math.sin(d * 0.41) * 0.6 + Math.sin(d * 1.13 + 1) * 0.45 + Math.sin(d * 0.17) * 0.3), f = w.outsideLight(q.m.position.x), col = u.uColor.value as THREE.Color; u.uOpacity.value = Math.min(1, f.k * (0.35 + 0.65 * past)) * (g.pipe?.drawn === 'real' ? 0.3 : 1); /* there they stood before the cloth like lamps */ col.copy(f.c); }
    // light from outside comes and goes: one group is looked after per picture
    for (let n = groups.length; n > 0; n--) { const q = groups[probe++ % groups.length], s = q.list[q.list.length >> 1]; if (!q.meshes[0].visible) continue; n = 0; setProbe(q.mats, g.level.probe(V.set(X(s.i, s.u), s.y - 0.3, s.z * 0.8), { amb: new THREE.Color(), key: new THREE.Color(), dir: new THREE.Vector3(), flash: 0 })); }
    // the other coaches roll against ours; ours holds still, because the view rolls instead
    if (w.loose) { if (!free) { free = true; for (const q of parts) if (q.c === 7) { q.m.matrix.identity(); q.m.matrixWorld.identity(); } } return; } // rules.ts moves the train away from it
    for (const q of parts) { if (!q.m.visible) continue; const d = roll(run, q.c, v) - mine, off = q.c === at && !here.gap ? 0 : d; T.makeRotationX(off * 0.0055); M.makeTranslation(0, 0, off * 0.011).multiply(T); q.m.matrix.copy(M); q.m.matrixWorld.copy(M); }
  };
  // the view: a quarter of a degree at most, a roll only, so that the aim stays where it is
  const cam = g as unknown as { setCam(a: number): void }, set = cam.setCam.bind(g); cam.setCam = (a) => { set(a); g.cam.rotation.z += roll(w.run(), where(g.player.pos.x).i, w.v) * 0.0042; g.cam.updateMatrixWorld(); };
}
