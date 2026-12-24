import * as THREE from 'three';
import { MeshBuilder } from '../core/mesh';
import { toDynamic } from '../core/toMesh';
import { G, setProbe } from '../core/psmaterial';
import { defaultGrade, type Pipeline } from '../core/pipeline';

/** Menu backdrop: a desk, a lamp, a file. */
export class Backdrop {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.02, 30); private t = 0; private on = false;
  constructor(private pipe: Pipeline) {
    const b = new MeshBuilder(); b.tess = 0.25; b.box('desk_wood', [2.6, 0.05, 1.5], [0, -0.025, 0]); b.box('office_wall', [6, 3, 0.05], [0, 1, -1.6]);
    b.box('parchment', [0.32, 0.012, 0.44], [0.22, 0.007, 0.05], { rot: [0, 0.22, 0], uv: 'fit' }); b.box('paper_stack', [0.3, 0.006, 0.42], [0.2, 0.017, 0.03], { rot: [0, 0.1, 0], uv: 'fit' });
    for (let i = 0; i < 5; i++) { b.cyl('brass_case#spec0.9', 0.0049, 0.0049, 0.019, [0.42 + i * 0.022 - (i % 2) * 0.03, 0.005, 0.24 + (i % 3) * 0.03], { seg: 8, rot: [Math.PI / 2, 0, i * 1.3] }); }
    const o = toDynamic(b); this.scene.add(o); void setProbe; for (const m of o.userData.mats) { m.uniforms.uAmb.value.setRGB(0.1, 0.11, 0.14); m.uniforms.uKeyCol.value.setRGB(0.12, 0.11, 0.1); }
    void import('../weapon/pistolModel').then((q) => { const f = (q as unknown as Record<string, (b: MeshBuilder) => unknown>).displayPistol; if (!f) return; const mb = new MeshBuilder(); const r = f(mb); const g = r instanceof THREE.Object3D ? r : toDynamic(mb); const h = new THREE.Group(); h.add(g); h.position.set(0.02, 0.02, 0.18); h.rotation.set(0, 0.6, Math.PI / 2); this.scene.add(h); g.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms?.uAmb) { m.uniforms.uAmb.value.setRGB(0.2, 0.2, 0.24); m.uniforms.uKeyCol.value.setRGB(0.5, 0.45, 0.36); m.uniforms.uKeyDir.value.set(0.3, 0.9, -0.3).normalize(); } }); }).catch(() => {});
  }
  start() { this.on = true; this.pipe.grade = defaultGrade(); this.pipe.fade = 1; G.uFogColor.value.set('#050608'); G.uFog.value.set(1.2, 4.5, 1); }
  stop() { this.on = false; this.pipe.setSpot(0, null); }
  draw(dt: number) { if (!this.on) return; this.t += dt; const a = Math.sin(this.t * 0.11) * 0.12 - 0.35; this.cam.position.set(Math.sin(a) * 0.95 + 0.12, 0.5 + Math.sin(this.t * 0.17) * 0.02, Math.cos(a) * 0.95); this.cam.lookAt(-0.18, 0.02, 0); this.cam.aspect = this.pipe.width / this.pipe.height; this.cam.updateProjectionMatrix(); this.pipe.setSpot(0, { pos: new THREE.Vector3(0.35, 0.85, -0.25), dir: new THREE.Vector3(-0.22, -0.9, 0.3).normalize(), color: new THREE.Color(1.5, 1.2, 0.8).multiplyScalar(1 + (Math.random() < 0.01 ? -0.3 : 0)), angle: 0.72, range: 3.2 }, this.scene); this.pipe.render(this.scene, this.cam); }
}
