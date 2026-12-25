/** The first quarter of a minute: along the canal in a gondola, past the front of the theatre, to the boatmen's door. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { materialFromKey } from '../../core/psmaterial';
import { props } from '../../props/index';
import { boatman, figure } from './crowd';
import { DOOR, FZ, WL } from './canal';

export const RIDE = 15;
const WAY = new THREE.CatmullRomCurve3([[-34, -33.6], [-27, -33.2], [-19, -30.6], [-12.6, -28.75]].map(([x, z]) => new THREE.Vector3(x, 0, z)));

export function arrival(g: Game) {
  const L = g.level, v = (g.vars.goals ??= {}) as { ashore?: boolean }, p = g.player, fn = (b: MeshBuilder) => { props['op_gondola'](b, { seed: 4 }); b.tube('castle_wood_b', [[-0.16, 2.2, -2.45], [-0.9, 0.75, -3.3], [-1.75, -0.65, -4.3]], 0.024, { seg: 6 }); }, b = new MeshBuilder(); fn(b); const boat = toDynamic(b, fn), light = new THREE.Vector3(-12, 0, -27);
  const m = materialFromKey('opera_people', 'dynamic'), man = new THREE.Group(); man.add(new THREE.Mesh(figure(boatman), m)); man.userData.mats = [m]; man.position.set(0.05, 0.86, -3.15); man.rotation.y = Math.PI; boat.add(man); L.scene.add(boat); L.lightObj(boat, light); L.lightObj(man, light);
  const at = new THREE.Vector3(), dir = new THREE.Vector3(), t0 = g.time; let oar = 0;
  const place = (t: number) => { const k = Math.min(1, t / RIDE), u = k < 0.7 ? k * 1.18 : 0.826 + 0.174 * (1 - (1 - (k - 0.7) / 0.3) ** 2); WAY.getPointAt(Math.min(1, u), at); WAY.getTangentAt(Math.min(1, u), dir); boat.position.set(at.x, WL + Math.sin(g.time * 1.3) * 0.02, at.z); boat.rotation.set(Math.sin(g.time * 0.9) * 0.008, Math.atan2(dir.x, dir.z), Math.sin(g.time * 1.1) * 0.022); };
  if (v.ashore || g.restoring) { place(RIDE); g.every(1 / 30, () => place(RIDE), 0); return; }
  p.yaw = -1.25; p.pitch = 0.04;
  place(0); // on the canal from the first moment: a still picture taken before the first step showed the boat in the middle of the stage
  g.every(1 / 120, () => {
    const t = g.time - t0; place(t); if (v.ashore) return;
    if (t < RIDE) { p.pos.set(at.x + dir.x * 0.5, WL + 0.3 + Math.sin(g.time * 1.3) * 0.02, at.z + dir.z * 0.5); p.vel.set(0, 0, 0); p.grounded = true; if (t > oar) { oar = t + 2.6; g.sound('water_splash', [at.x, WL, at.z], 0.16, { rate: 0.7 }); } }
    else { v.ashore = true; p.mantle = { from: p.pos.clone(), to: new THREE.Vector3(DOOR, WL + 0.35, FZ - 0.85), t: 0, dur: 1.5 }; }
  }, 0);
}
