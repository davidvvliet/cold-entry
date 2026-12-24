/** Body geometry. Real meshes come from public/models/people.bin (built by char-build/); simple limbs stand in until it has loaded. */
import * as THREE from 'three';
import { MeshBuilder } from '../core/mesh';
import { partGeometry } from '../core/toMesh';
import { texture } from '../core/assets';
import { B, BONES, PARENT, type RigData } from './charRig';

const mir = (a: number[]) => [-a[0], a[1], a[2]];
const arm = [[-0.023, 1.447, -0.027], [-0.2086, 1.4176, -0.022], [-0.3715, 1.2274, -0.0192], [-0.5044, 1.1009, -0.2068], [-0.5537, 1.0479, -0.2941]];
const leg = [[-0.1098, 0.9598, 0.0038], [-0.1486, 0.531, -0.0307], [-0.1964, 0.0902, -0.0189], [-0.1924, 0.0481, -0.1646]];
export const DEFAULT_RIG: RigData = {
  j: [[0, 0.9598, 0.02], [0, 1.07, 0.022], [0, 1.1764, 0.024], [0, 1.5, -0.015], [0, 1.61, -0.045], ...arm, ...arm.map(mir), ...leg, ...leg.map(mir)],
  crown: [0, 1.80, -0.05], face: [0, 1.66, -0.16], knuckL: arm[4], knuckR: mir(arm[4]), palmL: [0.55, -0.62, 0.45], palmR: [-0.55, -0.62, 0.45],
};

let stand: THREE.BufferGeometry | null = null;
export function standIn(): THREE.BufferGeometry {
  if (stand) return stand;
  const b = new MeshBuilder(), p = b.part('x'), bone: number[] = [], J = DEFAULT_RIG.j as [number, number, number][];
  const seg = (i: number, a: number[], c: number[], r0: number, r1: number) => { b.tube('x', [a, a.map((v, k) => (v + c[k]) / 2), c] as [number, number, number][], [r0, (r0 + r1) / 2 * 1.08, r1], { seg: 8 }); while (bone.length < p.pos.length / 3) bone.push(i); };
  seg(0, [0, 0.86, 0], J[1], 0.15, 0.15); seg(1, J[1], J[2], 0.15, 0.15); seg(2, J[2], J[3], 0.16, 0.09); seg(3, J[3], J[4], 0.06, 0.06); seg(4, [0, 1.56, -0.06], [0, 1.8, -0.05], 0.07, 0.06);
  for (const s of ['L', 'R'] as const) { const n = (q: string) => B[(q + s) as keyof typeof B]; for (const [k, r0, r1] of [['uarm', 0.06, 0.045], ['farm', 0.045, 0.032], ['hand', 0.035, 0.04], ['thigh', 0.09, 0.06], ['shin', 0.06, 0.045], ['foot', 0.05, 0.04]] as const) seg(n(k), J[n(k)], J[n(k) + 1], r0, r1); const f = J[n('fing')]; seg(n('fing'), f, [f[0], f[1] - 0.06, f[2] - 0.05], 0.04, 0.02); const t = J[n('toe')]; seg(n('toe'), t, [t[0], t[1] - 0.01, t[2] - 0.09], 0.04, 0.03); }
  const g = partGeometry(p), n = bone.length, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); bone.forEach((q, i) => { si[i * 4] = q; sw[i * 4] = 1; });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); void BONES; void PARENT;
  return (stand = g);
}

export interface BodyPart { geo: THREE.BufferGeometry; tex: THREE.Texture; cut?: boolean; double?: boolean; spec?: number; color?: number }
export interface Body { rig: RigData; parts: BodyPart[]; ready?: Promise<void>; onload?: () => void }
export function bodyFor(_look: { outfit: string }): Body { return { rig: DEFAULT_RIG, parts: [{ geo: standIn(), tex: texture('canvas_olive') }] }; }
export async function charactersReady() { }
