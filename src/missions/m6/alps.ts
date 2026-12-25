/** The mountains: a ring picture round the eye (tools/textures/alps.py), lit by the moon from the north. They stand still while everything else runs past, and turn as the line turns. */
import * as THREE from 'three';
import { texture } from '../../core/assets';
import { BEND } from './plan';

export class Alps {
  private m: THREE.Mesh;
  constructor(scene: THREE.Scene) {
    // 5.1 degrees below the horizon to 23 above. Seen from inside, u runs the way it was computed
    const g = new THREE.CylinderGeometry(178, 178, 92, 96, 1, true), mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: texture('alps') }, k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 v; void main(){ vec4 c = textureLod(map, v, 0.); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb * k, 1.); }' });
    this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.renderOrder = -1; this.m.name = 'line:alps'; this.m.userData.hdRing = 1; scene.add(this.m);
  }
  /** `d`: metres of line at the engine. The heading is the sum of all the curves so far (world.ts bend). */
  place(eye: THREE.Vector3, d: number, light: number) { const q = d - eye.x, a = -2 * (Math.cos(q / 520) * 364 + Math.cos(q / 233 + 1) * 70) / BEND; this.m.position.set(eye.x, eye.y + 30, eye.z); this.m.rotation.y = a; (this.m.material as THREE.ShaderMaterial).uniforms.k.value = light * 0.72; this.m.visible = light > 0.03; }
}
