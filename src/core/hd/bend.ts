/** A long straight thing drawn in a curve: a train on its line (G.uBend, see psmaterial.ts), in the realistic picture. Only a level whose sky says `curved` gets materials that know of it; all others are built exactly as before.
 *  Only what is drawn is bent. Lamps, baked light and shadows stay straight, so whoever asks for light asks with the straightened place. */
import type * as THREE from 'three/webgpu';
import { G } from '../psmaterial';
import { T, type N } from './gpu';
import { common, FR } from './wgsl';

export const curve = { on: false };
/** Sideways shift of a place now (BEND) or in the last frame (BEND + 1). It hangs on x alone, so it can be taken back exactly. */
export const bentBy = T.code(/* wgsl */`fn bentBy(F: texture_2d<f32>, x: f32, i: i32) -> f32 { let b = fr(F, i); if (b.x == 0.) { return 0.; } let far = max(0., abs(x - b.y) - b.z); return b.x * far * far; }`, [common]);
const moved = T.wgslFn('fn bendMove(F: texture_2d<f32>, p: vec3f, now: f32, old: f32) -> vec3f { return p + vec3f(0., 0., bentBy(F, p.x, BEND) * now + bentBy(F, p.x, BEND + 1) * old); }', [common, bentBy]);
const here = (): N => T.modelWorldMatrix.mul(T.vec4(T.positionLocal, 1)).xyz;

/** Draws this material in the curve. `extra`: a shift in its own space that the material already had. */
export function bent(m: THREE.NodeMaterial, F: N, extra?: N) {
  if (!curve.on) return; const by = moved({ F, p: here(), now: T.float(1), old: T.float(0) }).sub(here()), at = T.positionLocal.add(T.modelWorldMatrixInverse.mul(T.vec4(by, 0)).xyz); (m as unknown as { positionNode: N }).positionNode = extra ? at.add(extra) : at;
}
/** Where a drawn place would be on a straight line: for light, and for patterns that hang on the place. */
export const straight = (F: N, P: N): N => (curve.on ? moved({ F, p: P, now: T.float(-1), old: T.float(0) }) : P);
/** The same place in the last frame's curve; `now`: P already stands in this frame's curve. */
export const lastBend = (F: N, P: N, now = false): N => (curve.on ? moved({ F, p: P, now: T.float(now ? -1 : 0), old: T.float(1) }) : P);

const last = [0, 0, 0, 0];
/** A man or a gun carries his place outside the shader: put the whole of him where the curve has it. `from`: where the game has him. */
export function shiftWhole(m: THREE.Object3D, from: THREE.Matrix4) { if (!curve.on) return; if (m.matrixWorld === from) m.matrixWorld = from.clone(); else m.matrixWorld.copy(from); const e = m.matrixWorld.elements, q = G.uBend.value, f = Math.max(0, Math.abs(e[12] - q.y) - q.z); e[14] += q.x * f * f; }
/** Writes this frame's curve and the last one's. */
export function putBend(d: Float32Array, cut: boolean) { const b = curve.on ? G.uBend.value.toArray() : [0, 0, 0, 0]; d.set(b, FR.BEND * 4); d.set(cut ? b : last, FR.BEND * 4 + 4); last.splice(0, 4, ...b); }
/** Room to add to a box so that it still holds what is drawn. */
export function widened(b: THREE.Box3, out: THREE.Box3): THREE.Box3 {
  const q = G.uBend.value; if (!curve.on || !q.x) return b; const s = (x: number) => { const f = Math.max(0, Math.abs(x - q.y) - q.z); return q.x * f * f; }, a = s(b.min.x), c = s(b.max.x), near = b.min.x < q.y && b.max.x > q.y ? 0 : a; out.copy(b); out.min.z += Math.min(a, c, near); out.max.z += Math.max(a, c, near); return out;
}
