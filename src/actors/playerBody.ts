import * as THREE from 'three';
import { MeshBuilder } from '../core/mesh';
import { partGeometry } from '../core/toMesh';
import type { Player } from './player';

/** The player's own body: never drawn, only used to throw a shadow. */
export class PlayerBody {
  root = new THREE.Group(); private hips = new THREE.Group(); private chest = new THREE.Group(); private legs: [THREE.Group, THREE.Group][] = []; private ph = 0;
  constructor() {
    const mk = (fn: (b: MeshBuilder) => void) => { const b = new MeshBuilder(); b.tess = 9; fn(b); const g = new THREE.Group(); for (const p of b.parts.values()) g.add(new THREE.Mesh(partGeometry(p))); return g; };
    this.chest = mk((b) => { b.sphere('x', [0.1, 0.13, 0.11], [0, 0.66, -0.02]); b.lathe('x', [[0.15, 0], [0.17, 0.2], [0.2, 0.42], [0.12, 0.52], [0.06, 0.58]], [0, 0, 0], { seg: 8 }); for (const s of [-1, 1]) { b.tube('x', [[s * 0.19, 0.44, 0], [s * 0.24, 0.22, -0.1], [s * 0.07, 0.3, -0.36]], 0.045); } b.tube('x', [[0, 0.32, -0.36], [0, 0.33, -0.68]], 0.02); });
    this.hips.add(this.chest); this.root.add(this.hips);
    for (const s of [-1, 1]) { const th = mk((b) => b.cyl('x', 0.06, 0.09, 0.46, [0, -0.23, 0], { seg: 7 })), sh = mk((b) => { b.cyl('x', 0.045, 0.06, 0.44, [0, -0.22, 0], { seg: 7 }); b.box('x', [0.09, 0.08, 0.27], [0, -0.44, -0.06]); }); sh.position.y = -0.45; th.position.x = s * 0.1; th.add(sh); this.hips.add(th); this.legs.push([th, sh]); }
  }
  update(p: Player, a: number, dt: number) {
    const c = p.prevCrouch + (p.crouchT - p.prevCrouch) * a; this.root.position.lerpVectors(p.prev, p.pos, a); this.root.rotation.y = p.yaw; const l = p.prevLean + (p.lean - p.prevLean) * a;
    this.ph += dt * p.speed * 3.6; const k = Math.min(1, p.speed / 2.5) * (1 - c * 0.5); this.hips.position.set(0, 0.93 - c * 0.5, 0); this.chest.rotation.set(-c * 0.55 - Math.min(0.12, p.speed * 0.03), 0, -l * 0.35); this.chest.position.x = l * 0.16;
    this.legs.forEach(([t, s], i) => { const w = Math.sin(this.ph + i * Math.PI) * 0.55 * k; t.rotation.x = c * 1.75 * (i ? 1 : 0.75) + w; s.rotation.x = -c * 2.2 - Math.max(0, Math.cos(this.ph + i * Math.PI)) * 0.7 * k; }); this.root.updateMatrixWorld(true);
  }
}
