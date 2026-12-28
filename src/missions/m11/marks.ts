/** The door handles and the small amber lamps over everything in the bay that has to be found in red light: four handles, the ramp lever, the release. The lamps are pictures of light and belong to no baked layer: nobody is seen better by them. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder } from '../../core/mesh';
import { psMaterial } from '../../core/psmaterial';
import { toDynamic } from '../../core/toMesh';
import type { Air } from './air';
import { HANDLES, LEVER, RELEASE } from './plan';

const AMBER = '#ff9a38', drawn = (make: (b: MeshBuilder) => void) => { const b = new MeshBuilder(); make(b); return toDynamic(b, make); };
export class Marks {
  private arms: { d: 'md' | 'rd'; o: THREE.Group; t: number }[] = []; private halos: THREE.Mesh[] = [];
  constructor(private g: Game, private air: Air) {
    const S = g.level.scene, light = (size: number, opacity: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), psMaterial({ tex: 'light_glow', add: true, light: 'dynamic', glow: 1, depthWrite: false, double: true, color: AMBER, opacity })); m.renderOrder = 4; S.add(m); return m; };
    /** a hooded lamp at `p`; `n` points from the wall to him, and `down` below it hangs what it shows */
    const lamp = (p: THREE.Vector3, n: THREE.Vector3, down: number) => {
      const o = drawn((b) => { b.box('painted_metal_grey_c', [0.1, 0.03, 0.09], [0, 0.025, 0.045], { tess: 9 }); b.sphere('glow_sodium', 0.02, [0, 0, 0.05], { seg: 8, rings: 5 }); }); o.position.copy(p); o.rotation.y = Math.atan2(n.x, n.z); S.add(o); o.updateMatrixWorld(true); g.level.lightObj(o, p.clone().addScaledVector(n, 0.4));
      const pool = light(0.95, 0.85); pool.position.copy(p).addScaledVector(n, 0.012); pool.position.y -= down; pool.rotation.y = o.rotation.y; pool.updateMatrixWorld(true); const h = light(0.2, 0.9); h.position.copy(p).addScaledVector(n, 0.06); this.halos.push(h);
    };
    for (const [, d, p] of HANDLES) {
      /* the plate on the bulkhead, and on it an arm with a cross grip, as on the brake of a railway carriage */ const s = p[0] < (d === 'md' ? 21.25 : 33.1) ? -1 : 1, yaw = s * Math.PI / 2, at = new THREE.Vector3(p[0] + s * 0.4, p[1], p[2] * 0.8), plate = drawn((b) => { b.box('hull_black', [0.15, 0.3, 0.02], [0, 0, -0.03], { tess: 9 }); for (const y of [-0.13, 0.13]) b.box('warning_stripe', [0.15, 0.035, 0.022], [0, y, -0.029], { tess: 9 }); b.cyl('gun_steel_worn', 0.035, 0.035, 0.07, [0, -0.11, 0], { seg: 10, rot: [0, 0, Math.PI / 2] }); });
      const arm = drawn((b) => { b.box('painted_metal_yellow', [0.045, 0.26, 0.035], [0, 0.13, 0], { tess: 9 }); b.cyl('hull_black', 0.024, 0.024, 0.2, [0, 0.265, 0], { seg: 10, rot: [0, 0, Math.PI / 2] }); }), h = new THREE.Group();
      plate.position.set(p[0], p[1], p[2]); plate.rotation.y = yaw; S.add(plate); plate.updateMatrixWorld(true); h.position.set(p[0], p[1] - 0.11, p[2]); h.rotation.y = yaw; h.add(arm); S.add(h); h.updateMatrixWorld(true); for (const o of [plate, arm]) g.level.lightObj(o, at); this.arms.push({ d, o: arm, t: -1 });
      /* beside the dials, on the side of the wall */ lamp(new THREE.Vector3(p[0] + s * 0.02, p[1] + 0.12, p[2] + Math.sign(p[2]) * 0.2), new THREE.Vector3(s, 0, 0), 0.1);
    }
    for (const p of [LEVER, RELEASE]) lamp(new THREE.Vector3(p[0], p[1] + 0.42, p[2] - 0.02), new THREE.Vector3(0, 0, -1), 0.34);
    if (!g.silent) g.every(1 / 60, () => this.draw()); this.draw();
  }
  private draw() {
    const c = this.air.c; for (const a of this.arms) { /* up with the door, and out towards him when it is down */ const to = c[a.d] ? 0.3 : 1.45; if (a.t === to) continue; a.t = a.t < 0 ? to : a.t + Math.max(-0.06, Math.min(0.06, to - a.t)); a.o.rotation.x = a.t; a.o.updateMatrixWorld(true); }
    for (const h of this.halos) { h.quaternion.copy(this.g.cam.quaternion); h.updateMatrixWorld(true); }
  }
}
