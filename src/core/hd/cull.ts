/** Leaves out what stands behind walls: the farthest depth per tile of a recent frame is read back, and a box lying wholly behind it is not drawn. Anything that was off screen then counts as seen. */
import * as THREE from 'three/webgpu';
import { Pass, target, type N } from './gpu';
import { widened } from './bend';

const W = 96, H = 54, wide = new THREE.Box3();
export class Cull {
  private rt = target(W, H, THREE.FloatType, { format: THREE.RedFormat, filter: THREE.NearestFilter, name: 'far' }); private pass: Pass; private waiting = false; private far: Float32Array | null = null; private vp = new THREE.Matrix4(); private at = new THREE.Vector3(); private margin = 0; private gen = 0; on = true; tested = 0; hidden = 0;
  constructor(dep: N, px: N) {
    this.pass = new Pass('farthest depth', `fn farthest(D: texture_depth_2d, px: vec2f) -> vec4f { let s = vec2f(textureDimensions(D)); let g = vec2f(${W}., ${H}.); let a = vec2i(floor(floor(px) * s / g)); let b = vec2i(ceil((floor(px) + 1.) * s / g)); var m = 0.; var n = 0; for (var y = a.y; y < b.y; y++) { for (var x = a.x; x < b.x; x++) { let z = textureLoad(D, vec2i(x, y), 0); if (z > .01) { m = max(m, z); n++; } } } return vec4f(select(1., m, n > 0)); }`, { D: dep, px });
  }
  forget() { this.far = null; this.gen++; }
  /** Keep this frame's depth for later frames. */
  take(r: THREE.WebGPURenderer, VP: THREE.Matrix4, eye: THREE.Vector3) {
    if (this.waiting || !this.on) return; this.waiting = true; const vp = VP.clone(), at = eye.clone(), g = this.gen; this.pass.render(r, this.rt);
    void r.readRenderTargetPixelsAsync(this.rt, 0, 0, W, H).then((d) => { this.waiting = false; if (g !== this.gen) return; const s = d.length >= W * H ? Math.floor(d.length / H) : W, o = this.far ?? new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[y * W + x] = (d as Float32Array)[y * s + x]; this.far = o; this.vp.copy(vp); this.at.copy(at); }, () => { this.waiting = false; });
  }
  begin(eye: THREE.Vector3) { this.tested = this.hidden = 0; const d = eye.distanceTo(this.at); this.margin = 0.12 + d * 1.6; if (d > 3) this.far = null; }
  /** Could any of this box be seen? */
  sees(b0: THREE.Box3): boolean {
    const b = widened(b0, wide), f = this.far; if (!f || !this.on) return true; this.tested++; const e = this.vp.elements, m = this.margin; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z0 = 9;
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? b.max.x + m : b.min.x - m, y = i & 2 ? b.max.y + m : b.min.y - m, z = i & 4 ? b.max.z + m : b.min.z - m, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < 0.1) return true;
      const X = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w, Y = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w, Z = (e[2] * x + e[6] * y + e[10] * z + e[14]) / w; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z;
    }
    if (x0 < -1 || x1 > 1 || y0 < -1 || y1 > 1) return true; const a = Math.floor((x0 * 0.5 + 0.5) * W), c = Math.min(W - 1, Math.floor((x1 * 0.5 + 0.5) * W)), t = Math.floor((0.5 - y1 * 0.5) * H), u = Math.min(H - 1, Math.floor((0.5 - y0 * 0.5) * H));
    for (let y = t; y <= u; y++) for (let x = a; x <= c; x++) if (f[y * W + x] >= z0) return true; this.hidden++; return false;
  }
}
