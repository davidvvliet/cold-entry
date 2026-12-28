/** The torch held out at a door's edge, as light one can see coming: in the classic picture a cone of dusty air, in the realistic one more of its light hangs in the air (the picture has that by itself, `torchAir`). It ends where the light meets something. */
import * as THREE from 'three';
import { G } from './core/psmaterial';
import type { Physics } from './world/physics';

/** How much stronger that torch is in the classic picture, which knows no shine on tiles and no eye that gets used to the dark. */ export const CLASSIC = 3.4;
/** How much of its light hangs in the air of the realistic picture. */ export const AIR = 0.012;
const FAR = 14, WIDE = 0.23;

export class TorchBeam {
  private k = { value: 0 }; private len = { value: FAR }; private mesh: THREE.Mesh; private n = 0; private had: number | undefined; private on = false;
  constructor(private scene: THREE.Scene, private ph: Physics) {
    this.mesh = new THREE.Mesh(cone(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: this.k, t: G.uTime, len: this.len },
      vertexShader: 'varying float d; varying vec3 n, v, w; void main(){ d = -position.z; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; n = normalize(mat3(modelMatrix) * normal); v = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: 'varying float d; varying vec3 n, v, w; uniform float k, t, len; void main(){ float f = pow(abs(dot(normalize(n), normalize(v))), 1.5); float a = f * k * (.34 * exp(-d * .28) + .05) * smoothstep(0., .25, d) * (1. - smoothstep(len - .7, len + .1, d)) * smoothstep(.4, 2.5, distance(w, cameraPosition)); a *= .82 + .18 * sin(w.x * 5. + w.y * 11. + t * 1.3) * sin(w.z * 6. - t * .9); gl_FragColor = vec4(vec3(1., .9, .69) * a, 1.); }' }));
    this.mesh.name = 'torch beam'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; this.mesh.userData.classicOnly = true; scene.add(this.mesh);
  }
  /** Once a picture, with the torch that is held out now or nothing. */
  draw(at: THREE.Vector3 | null, dir?: THREE.Vector3) {
    const u = this.scene.userData, on = !!at; if (on !== this.on) { this.on = on; if (on) { this.had = u.torchAir; u.torchAir = Math.max(AIR, this.had ?? 0); this.n = 0; } else if (this.had === undefined) delete u.torchAir; else u.torchAir = this.had; }
    this.mesh.visible = on; if (!at || !dir) return; this.k.value = 1; const m = this.mesh; m.position.copy(at); m.rotation.order = 'YXZ'; m.rotation.set(Math.asin(dir.y), Math.atan2(-dir.x, -dir.z), 0);
    if (this.n++ % 3 === 0) { const h = this.ph.ray('sight', at, dir, FAR), l = h ? h.t : FAR; this.len.value = this.n === 1 ? l : this.len.value + (l - this.len.value) * 0.4; }
  }
}
function cone() {
  const N = 20, pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let j = 0; j <= 10; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, d = FAR * (j / 10) ** 1.5, r = 0.025 + d * WIDE; pos.push(Math.cos(a) * r, Math.sin(a) * r, -d); nor.push(Math.cos(a), Math.sin(a), WIDE); if (j && i) { const v = pos.length / 3 - 1; idx.push(v, v - 1, v - N - 2, v, v - N - 2, v - N - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
