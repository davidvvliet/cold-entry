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
/** Coaches let go: what stands still in the level at x below PART.x has gone that many metres towards -x. The place tells whether it has been moved: nothing that stays lies below PART.x. `k` 1: ask the place, 2: it goes with them wherever its corners lie (GOES), 0: it stays, or it moves by itself. */
const gone = T.wgslFn('fn goneMove(F: texture_2d<f32>, p: vec3f, k: f32, now: f32, old: f32) -> vec3f { let a = fr(F, PART); if (k < .5 || (k < 1.5 && p.x >= a.x)) { return p; } return vec3f(p.x - a.y * now - a.z * old, p.yz); }', [common]);
/** What a corner's tint is raised by when its piece leaves with the coaches (`leaves`). */
const GOES = 16;
/** Marks whole pieces, by where their middle lies: a roof end that reaches over the cut must not be stretched between the two halves. */
export function leaves(x: number, pos: number[], idx: number[], tint: number[]) {
  const up = Int32Array.from({ length: pos.length / 3 }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < idx.length; t += 3) for (let k = 1; k < 3; k++) up[root(idx[t + k])] = root(idx[t]);
  const lo = new Map<number, number>(), hi = new Map<number, number>(); for (let i = 0; i < up.length; i++) { const q = root(i), a = pos[i * 3]; lo.set(q, Math.min(lo.get(q) ?? 1e9, a)); hi.set(q, Math.max(hi.get(q) ?? -1e9, a)); }
  for (let i = 0; i < up.length; i++) { const q = root(i); if ((lo.get(q)! + hi.get(q)!) / 2 < x) tint[i] += GOES; }
}
/** Tint and side of a corner, as `leaves` wrote them. */
export const sided = (raw: N): { tint: N; goes: N | undefined } => { if (!curve.on) return { tint: raw, goes: undefined }; const w = T.step(T.float(GOES / 2), raw); return { tint: raw.sub(w.mul(GOES)), goes: w.mul(2) }; };
const here = (): N => T.modelWorldMatrix.mul(T.vec4(T.positionLocal, 1)).xyz;

/** Draws this material in the curve. `extra`: a shift in its own space that the material already had. */
export function bent(m: THREE.NodeMaterial, F: N, extra?: N, fixed?: N) {
  if (!curve.on) return; const by = moved({ F, p: fixed ? gone({ F, p: here(), k: fixed, now: T.float(1), old: T.float(0) }) : here(), now: T.float(1), old: T.float(0) }).sub(here()), at = T.positionLocal.add(T.modelWorldMatrixInverse.mul(T.vec4(by, 0)).xyz); (m as unknown as { positionNode: N }).positionNode = extra ? at.add(extra) : at;
}
/** Where a drawn place would be on a straight line: for light, and for patterns that hang on the place. */
export const straight = (F: N, P: N, fixed?: N): N => { if (!curve.on) return P; const q = moved({ F, p: P, now: T.float(-1), old: T.float(0) }); return fixed ? gone({ F, p: q, k: fixed, now: T.float(-1), old: T.float(0) }) : q; };
/** The same place in the last frame's curve; `now`: P already stands in this frame's curve. */
export const lastBend = (F: N, P: N, now = false, fixed?: N): N => { if (!curve.on) return P; if (!fixed) return moved({ F, p: P, now: T.float(now ? -1 : 0), old: T.float(1) }); const flat = now ? straight(F, P, fixed) : P; return moved({ F, p: gone({ F, p: flat, k: fixed, now: T.float(0), old: T.float(1) }), now: T.float(0), old: T.float(1) }); };
/** The coaches let go, as the mission says it in `scene.userData.apart`; far below everything as long as the train is whole. */
export const parted = { x: -1e6, gone: 0 }; let before = 0; const AWAY = 5000;
export function part(a: { x: number; gone: number; seen: boolean } | undefined) { parted.x = a ? a.x : -1e6; parted.gone = a ? (a.seen ? a.gone : AWAY) : 0; }
/** The box of something that stands still in the level, where it is drawn now. */
export function boxNow(b: THREE.Box3, out: THREE.Box3): THREE.Box3 { if (b.min.x >= parted.x) return b; out.copy(b); out.min.x -= parted.gone; if (b.max.x <= parted.x + 0.05) out.max.x -= parted.gone; return out; }

/** How far what runs past (`userData.rail`) went on since the last picture, in metres along +x. */
export const rolled = { x: 0 };
const last = [0, 0, 0, 0];
/** A man or a gun carries his place outside the shader: put the whole of him where the curve has it. `from`: where the game has him. */
export function shiftWhole(m: THREE.Object3D, from: THREE.Matrix4) { if (!curve.on) return; if (m.matrixWorld === from) m.matrixWorld = from.clone(); else m.matrixWorld.copy(from); const e = m.matrixWorld.elements, q = G.uBend.value, f = Math.max(0, Math.abs(e[12] - q.y) - q.z); e[14] += q.x * f * f; }
/** Writes this frame's curve and the last one's. */
export function putBend(d: Float32Array, cut: boolean) { const b = curve.on ? G.uBend.value.toArray() : [0, 0, 0, 0]; d.set(b, FR.BEND * 4); d.set(cut ? b : last, FR.BEND * 4 + 4); last.splice(0, 4, ...b); d.set([parted.x, parted.gone, cut || Math.abs(parted.gone - before) > 8 ? parted.gone : before, 0], FR.PART * 4); before = parted.gone; }
/** How far to the side the curve carries what lies within `r` of x, now or in the last frame. */
export function leans(x: number, r: number) { const q = G.uBend.value, s = (k: number, y: number, z: number) => { const f = Math.max(0, Math.abs(x - y) + r - z); return Math.abs(k) * f * f; }; return curve.on ? Math.max(s(q.x, q.y, q.z), s(last[0], last[1], last[2])) : 0; }
/** Room to add to a box so that it still holds what is drawn. */
export function widened(b: THREE.Box3, out: THREE.Box3): THREE.Box3 {
  const q = G.uBend.value; if (!curve.on || !q.x) return b; const s = (x: number) => { const f = Math.max(0, Math.abs(x - q.y) - q.z); return q.x * f * f; }, a = s(b.min.x), c = s(b.max.x), near = b.min.x < q.y && b.max.x > q.y ? 0 : a; out.copy(b); out.min.z += Math.min(a, c, near); out.max.z += Math.max(a, c, near); return out;
}
