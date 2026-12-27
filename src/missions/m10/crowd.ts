/**
 * The house is full. Nobody of these thinks. Three kinds:
 *   seated  in the parterre, the boxes and the gallery: one shape drawn many times, standing still, lit by the light where they sit
 *   guests  in salon and foyer in the interval; at the bells they walk to their seats
 *   masks   the chorus: waits in the wings, dances the ball, takes its bows
 * Aim: under 1 ms of processor and of graphics time a frame, about 20 draw calls, about 60,000 triangles for all of them together.
 */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { MeshBuilder } from '../../core/mesh';
import { Rng } from '../../core/rng';
import { materialFromKey } from '../../core/psmaterial';
import { B, C, CUE, S, STALLS, T3, T4, U, box, edge } from './plan';

/** Fields of the picture opera_people, see tools/textures/opera.py. */
export const CLOTH = { black: 0, shirt: 1, skin: 2, dark: 3, red: 4, green: 5, blue: 6, cream: 7, grey: 8, blond: 9, gold: 10, mask: 11, seat: 12, suit: 13, lips: 14, night: 15 };
const F = CLOTH;
type Shape = (b: MeshBuilder, k: (f: number) => string) => void;
/** One geometry from many colours: every part keeps to its own field of the picture. */
export function figure(fn: Shape): THREE.BufferGeometry {
  const b = new MeshBuilder(); b.tess = 9; fn(b, (f) => 'f' + f); const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const [k, p] of b.parts) { const f = +k.slice(1), base = pos.length / 3; pos.push(...p.pos); nor.push(...p.nor); for (let i = 0; i < p.uv.length; i += 2) { const a = p.pos[i / 2 * 3] * 1.7 + p.pos[i / 2 * 3 + 2], c = p.pos[i / 2 * 3 + 1] * 1.3; uv.push((f % 4 + 0.12 + 0.76 * (Math.sin(a * 3) * 0.5 + 0.5)) / 4, 1 - ((f / 4 | 0) + 0.12 + 0.76 * (Math.sin(c * 3) * 0.5 + 0.5)) / 4); } for (const i of p.idx) idx.push(base + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** Carnival. What somebody wears on his head, whose middle is at height y: a white mask under a cocked hat, half a mask in gold, the black velvet oval, the doctor's beak. */
export type Gear = 'bauta' | 'dama' | 'colomb' | 'moretta' | 'doctor';
const tricorne = (b: MeshBuilder, k: (f: number) => string, y: number, z: number, trim: number) => {
  b.sphere(k(F.night), [0.095, 0.075, 0.1], [0, y + 0.02, z], { seg: 8, rings: 3 }); const C3 = (i: number, r: number, h: number): V3 => { const a = i / 12 * Math.PI * 2, c = (Math.cos(a * 3) + 1) / 2; return [Math.sin(a) * (r + 0.075 * c * c), y + h - 0.03 * c, -Math.cos(a) * (r + 0.075 * c * c) + z]; };
  for (let i = 0; i < 12; i++) { b.quad(k(F.night), C3(i + 1, 0.088, 0), C3(i, 0.088, 0), C3(i, 0.130, 0.056), C3(i + 1, 0.130, 0.056)); b.quad(k(trim), C3(i + 1, 0.130, 0.056), C3(i, 0.130, 0.056), C3(i, 0.135, 0.068), C3(i + 1, 0.135, 0.068)); b.quad(k(F.night), C3(i, 0.088, 0.002), C3(i + 1, 0.088, 0.002), C3(i + 1, 0.13, 0.066), C3(i, 0.13, 0.066)); }
};
const gear = (b: MeshBuilder, k: (f: number) => string, y: number, z: number, what: Gear, hair: number, lady: boolean) => {
  const eyes = (d: number) => { for (const s of [-1, 1]) b.box(k(F.night), [0.034, 0.016, 0.012], [s * 0.034, y + 0.017, z + d], { rot: [0, -s * 0.35, 0], skip: 'pz' }); };
  if (what === 'colomb' || what === 'moretta') { head(b, k, y, z, hair, lady); if (what === 'moretta') { b.sphere(k(F.night), [0.07, 0.1, 0.05], [0, y - 0.005, z - 0.068], { seg: 8, rings: 4 }); return; } b.box(k(F.gold), [0.13, 0.058, 0.03], [0, y + 0.02, z - 0.088], { skip: 'pz' }); for (const s of [-1, 1]) b.box(k(F.gold), [0.03, 0.05, 0.075], [s * 0.074, y + 0.035, z - 0.055]); eyes(-0.104); return; }
  b.sphere(k(F.night), [0.115, 0.15, 0.125], [0, y - 0.005, z + 0.02], { seg: 8, rings: 5 }); b.push([0, 0, z + 0.03], [0, 0, 0], [1, 1, 0.72]); b.lathe(k(F.night), lady ? [[0.262, y - 0.44], [0.25, y - 0.27], [0.1, y - 0.1]] : [[0.31, y - 0.52], [0.285, y - 0.28], [0.1, y - 0.1]], [0, 0, 0], { seg: 10 }); b.pop(); // hood, and a short mantle over the shoulders
  if (what === 'doctor') { b.sphere(k(F.cream), [0.08, 0.11, 0.075], [0, y - 0.005, z - 0.055], { seg: 8, rings: 4 }); b.tube(k(F.cream), [[0, y - 0.005, z - 0.11], [0, y - 0.03, z - 0.21], [0, y - 0.085, z - 0.31]], [0.034, 0.022, 0.004], { seg: 6 }); eyes(-0.128); b.lathe(k(F.night), [[0.185, y + 0.086], [0.186, y + 0.092], [0.1, y + 0.095], [0.092, y + 0.15], [0.001, y + 0.156]], [0, 0, z], { seg: 12 }); return; }
  const m = what === 'dama' ? F.gold : F.mask; b.sphere(k(m), [0.08, 0.118, 0.075], [0, y - 0.01, z - 0.062], { seg: 8, rings: 5 }); b.box(k(m), [0.034, 0.05, 0.05], [0, y - 0.025, z - 0.142], { skip: 'pz' }); if (what === 'bauta') b.box(k(m), [0.1, 0.05, 0.05], [0, y - 0.08, z - 0.108], { rot: [0.3, 0, 0], skip: 'pz' }); eyes(-0.134); tricorne(b, k, y + 0.11, z - 0.03, what === 'dama' ? F.gold : F.mask);
};
const head = (b: MeshBuilder, k: (f: number) => string, y: number, z: number, hair: number, lady: boolean) => { b.sphere(k(F.skin), [0.077, 0.112, 0.093], [0, y, z], { seg: 8, rings: 5 }); b.sphere(k(hair), lady ? [0.088, 0.104, 0.092] : [0.083, 0.098, 0.086], [0, y + 0.024, z + 0.033], { seg: 8, rings: 5 }); /* the hair starts behind the forehead: further forward it looks like a cap */ b.box(k(F.skin), [0.022, 0.034, 0.022], [0, y - 0.012, z - 0.094], { skip: 'pz' }); if (lady) b.sphere(k(hair), [0.06, 0.055, 0.055], [0, y + 0.07, z + 0.11], { seg: 5, rings: 3 }); b.cyl(k(F.skin), 0.045, 0.05, 0.1, [0, y - 0.13, z + 0.01], { seg: 5, caps: false }); };
/** a wide skirt: from the waist over the lap, round over the knees and down to the floor, in broad folds */
const lap = (b: MeshBuilder, m: string) => { const N = 11, R: [number, number, number, number, number][] = [/* height, half its width, forwards, backwards, folds */ [0.665, 0.145, 0.03, 0.16, 0], [0.575, 0.235, 0.24, 0.17, 0.01], [0.535, 0.285, 0.44, 0.17, 0.02], [0.44, 0.31, 0.525, 0.17, 0.045], [0.03, 0.355, 0.60, 0.15, 0.09]], at = (i: number, j: number): V3 => { const a = i / N * Math.PI * 2, [y, w, f, k, d] = R[j], c = Math.cos(a), s = Math.sin(a), q = 1 + d * Math.cos(i * 2.6), e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8; return [e(s) * w * q, y - (j === 2 ? 0.012 * (1 - Math.abs(s)) : 0), c > 0 ? -e(c) * f * q : -c * k]; }; for (let j = 1; j < R.length; j++) for (let i = 0; i < N; i++) b.quad(m, at(i + 1, j), at(i, j), at(i, j - 1), at(i + 1, j - 1)); };
/** Sitting on a red chair, looking along -Z. */
const sitting = (cloth: number, hair: number, lady: boolean, wears?: Gear): Shape => (b, k) => {
  b.at([0, 0, 0.07], [0, 0, 0], () => { b.push([0, 0, 0], [0.04, 0, 0], [1, 1, 0.62]); b.lathe(k(cloth), lady ? [[0.19, 0.42], [0.145, 0.66], [0.17, 0.86]] : [[0.19, 0.42], [0.19, 0.7], [0.225, 0.98], [0.07, 1.09]], [0, 0, 0], { seg: 7 }); if (lady) b.lathe(k(F.skin), [[0.165, 0.86], [0.2, 1.0], [0.06, 1.07]], [0, 0, 0], { seg: 7 }); b.pop(); });
  if (lady) lap(b, k(cloth)); else for (const s of [-1, 1]) { b.tube(k(cloth), [[s * 0.09, 0.5, 0.05], [s * 0.125, 0.52, -0.36], [s * 0.135, 0.43, -0.44], [s * 0.13, 0.06, -0.40]], [0.095, 0.078, 0.066, 0.056], { seg: 5 }); b.box(k(F.night), [0.085, 0.07, 0.24], [s * 0.14, 0.035, -0.47], { skip: 'ny pz' }); } if (!lady) b.box(k(F.shirt), [0.09, 0.24, 0.02], [0, 0.93, -0.065], { rot: [-0.05, 0, 0], skip: 'pz' });
  for (const s of [-1, 1]) b.tube(k(lady ? F.skin : cloth), lady ? [[s * 0.195, 0.99, 0.07], [s * 0.235, 0.80, 0.06]] : [[s * 0.21, 0.98, 0.07], [s * 0.255, 0.74, 0.05], [s * 0.13, 0.635, -0.17]], lady ? [0.046, 0.041] : [0.056, 0.048, 0.038], { seg: 5 }); /* long gloves, hands in the lap */ for (const s of [-1, 1]) { if (lady) b.tube(k(F.cream), [[s * 0.232, 0.81, 0.06], [s * 0.245, 0.73, 0.035], [s * 0.09, 0.625, -0.185]], [0.043, 0.041, 0.029], { seg: 5 }); b.sphere(k(lady ? F.cream : F.skin), [0.04, 0.028, 0.058], [s * 0.062, 0.628, lady ? -0.215 : -0.205], { seg: 5, rings: 3, rot: [0, s * 0.7, 0] }); } if (wears) gear(b, k, 1.23, 0.04, wears, hair, lady); else head(b, k, 1.23, 0.04, hair, lady);
};
/** Standing, 1.74 m. `leg`: which foot is in front. */
export const standing = (cloth: number, hair: number, lady: boolean, leg: number, wears?: Gear): Shape => (b, k) => {
  if (lady) { b.lathe(k(cloth), [[0.36, 0.02], [0.27, 0.45], [0.19, 0.92], [0.13, 1.1], [0.165, 1.28]], [0, 0, 0], { seg: 9 }); b.push([0, 0, 0], [0, 0, 0], [1, 1, 0.62]); b.lathe(k(F.skin), [[0.165, 1.28], [0.19, 1.4], [0.055, 1.48]], [0, 0, 0], { seg: 7 }); b.pop(); }
  else { for (const s of [-1, 1]) b.tube(k(cloth), [[s * 0.09, 0.92, 0], [s * 0.1, 0.5, -s * leg * 0.12], [s * 0.1, 0.05, -s * leg * 0.2]], [0.095, 0.075, 0.06], { seg: 5 }); b.push([0, 0, 0], [0, 0, 0], [1, 1, 0.6]); b.lathe(k(cloth), [[0.17, 0.86], [0.18, 1.12], [0.225, 1.38], [0.07, 1.49]], [0, 0, 0], { seg: 7 }); b.pop(); b.box(k(F.shirt), [0.1, 0.27, 0.02], [0, 1.31, -0.128], { skip: 'pz' }); b.box(k(cloth), [0.3, 0.42, 0.04], [0, 0.72, 0.1]); }
  for (const s of [-1, 1]) b.tube(k(lady ? F.skin : cloth), [[s * 0.215, 1.39, 0], ...(lady ? [[s * 0.245, 1.21, 0.01 + s * leg * 0.03]] : [[s * 0.26, 1.12, 0.02 + s * leg * 0.06], [s * 0.2, 0.95 + (s > 0 ? 0.14 : 0), -0.18]]) as V3[]], lady ? [0.048, 0.042] : [0.056, 0.046, 0.036], { seg: 5 }); for (const s of [-1, 1]) { const y = 0.95 + (s > 0 ? 0.14 : 0); if (lady) b.tube(k(F.cream), [[s * 0.244, 1.22, 0.01], [s * 0.26, 1.12, 0.02 + s * leg * 0.06], [s * 0.2, y, -0.18]], [0.044, 0.042, 0.029], { seg: 5 }); b.sphere(k(lady ? F.cream : F.skin), [0.03, 0.045, 0.045], [s * 0.19, y - 0.01, -0.21], { seg: 5, rings: 3 }); } if (wears) gear(b, k, 1.63, 0, wears, hair, lady); else head(b, k, 1.63, 0, hair, lady);
};
/** He who rows: dark trousers, pale shirt with the sleeves down, red sash, straw hat with a ribbon; both hands on the oar at his right. */
export const boatman: Shape = (b, k) => {
  for (const s of [-1, 1]) b.tube(k(F.dark), [[s * 0.09, 0.92, 0], [s * 0.11, 0.5, -s * 0.1], [s * 0.11, 0.05, -s * 0.2]], [0.095, 0.075, 0.06], { seg: 6 }); b.push([0, 0, 0], [0, 0, 0], [1, 1, 0.62]); b.lathe(k(F.shirt), [[0.17, 0.9], [0.185, 1.12], [0.225, 1.38], [0.07, 1.49]], [0, 0, 0], { seg: 8 }); b.lathe(k(F.red), [[0.18, 0.86], [0.186, 0.97]], [0, 0, 0], { seg: 8 }); b.pop();
  b.tube(k(F.shirt), [[0.21, 1.39, 0], [0.36, 1.2, -0.12], [0.44, 1.12, -0.34]], [0.056, 0.047, 0.036], { seg: 5 }); b.tube(k(F.shirt), [[-0.21, 1.39, 0], [-0.1, 1.2, -0.24], [0.26, 1.24, -0.42]], [0.056, 0.047, 0.036], { seg: 5 }); for (const p of [[0.46, 1.11, -0.38], [0.31, 1.25, -0.45]] as const) b.sphere(k(F.skin), [0.042, 0.042, 0.042], [...p], { seg: 6, rings: 4 });
  head(b, k, 1.63, 0, F.dark, false); b.lathe(k(F.cream), [[0.165, 1.69], [0.165, 1.7], [0.092, 1.702], [0.088, 1.77], [0.001, 1.772]], [0, 0, 0.01], { seg: 10 }); b.lathe(k(F.red), [[0.095, 1.703], [0.093, 1.732]], [0, 0, 0.01], { seg: 10 });
};
/** Black cloak in folds, a hood that falls on the shoulders, a white mask with a black tricorne over it; the lining shows where the cloak opens. */
const domino = (lining: number): Shape => (b, k) => {
  const N = 20, P: [number, number, number][] = [/* radius, height, depth of the folds */ [0.40, 0.025, 0.15], [0.335, 0.45, 0.13], [0.275, 0.95, 0.09], [0.235, 1.28, 0.045], [0.17, 1.43, 0.02], [0.075, 1.52, 0]], at = (i: number, [r, y, f]: [number, number, number]): V3 => { const a = i / N * Math.PI * 2, q = r * (1 + f * Math.cos(a * 7 + y * 0.9)) * (1 - 0.14 * Math.abs(Math.cos(a))); return [Math.sin(a) * q, y, -Math.cos(a) * q + 0.01]; };
  for (let j = 1; j < P.length; j++) for (let i = 0; i < N; i++) { const front = (i === 0 || i === N - 1) && j < 3; b.quad(k(front ? lining : F.night), at(i + 1, P[j - 1]), at(i, P[j - 1]), at(i, P[j]), at(i + 1, P[j])); }
  b.sphere(k(F.night), [0.135, 0.17, 0.145], [0, 1.625, 0.045], { seg: 9, rings: 6 }); b.sphere(k(F.mask), [0.08, 0.118, 0.075], [0, 1.615, -0.062], { seg: 8, rings: 5 }); b.box(k(F.mask), [0.034, 0.05, 0.05], [0, 1.6, -0.142], { skip: 'pz' }); b.box(k(F.mask), [0.1, 0.05, 0.05], [0, 1.545, -0.108], { rot: [0.3, 0, 0], skip: 'pz' }); for (const s of [-1, 1]) b.box(k(F.night), [0.034, 0.016, 0.012], [s * 0.034, 1.642, -0.134], { rot: [0, -s * 0.35, 0], skip: 'pz' });
  // the hat: three corners, one of them in front
  b.sphere(k(F.night), [0.095, 0.075, 0.1], [0, 1.755, 0.015], { seg: 8, rings: 4 }); const C3 = (i: number, r: number, y: number): V3 => { const a = i / 12 * Math.PI * 2, c = (Math.cos(a * 3) + 1) / 2; return [Math.sin(a) * (r + 0.075 * c * c), y - 0.03 * c, -Math.cos(a) * (r + 0.075 * c * c) + 0.015]; };
  for (let i = 0; i < 12; i++) { b.quad(k(F.night), C3(i + 1, 0.088, 1.735), C3(i, 0.088, 1.735), C3(i, 0.135, 1.80), C3(i + 1, 0.135, 1.80)); b.quad(k(F.night), C3(i, 0.088, 1.737), C3(i + 1, 0.088, 1.737), C3(i + 1, 0.13, 1.80), C3(i, 0.13, 1.80)); }
};

interface Sheet { mesh: THREE.InstancedMesh; group: THREE.Group }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), SC = new THREE.Vector3();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** One of those who move: he follows his wishes at walking pace. */
class Walker { x: number; z: number; yaw: number; speed = 0; gone = false; phase: number; constructor(public y: number, x: number, z: number, yaw: number, public size: number, public kind: number, public seed: number) { this.x = x; this.z = z; this.yaw = yaw; this.phase = seed * 7; } }

export class Crowd {
  private seats: { sheet: Sheet; n: number; /** how many of them stay in their seats in the interval */ least: number; /** where each of them sits, which way he looks, his size */ at: [number, number, number, number, number][]; /** in the stalls */ hall: boolean; lady?: boolean }[] = []; private masks: Walker[] = []; private guests: { w: Walker; way: [number, number][]; at: number; i: number; /** where he stood in the interval, and his way back there when the house runs */ home: [number, number]; back?: [number, number][]; /** he leaves the house at the end of it */ out?: boolean }[] = []; /** when the shot fell */ private fled = -1; /** those of the stalls once the shot has fallen */ private runs: { w: Walker; up: number; go: number; way: [number, number][]; i: number }[] = []; private kinds: { sheet: Sheet; list: Walker[]; step: number }[] = [];
  constructor(public g: Game) { g.level.scene.userData.audience = this; /* for tests and pictures */ const r = new Rng(77); this.seated(r); this.chorus(r); this.interval(r); this.stalls(); g.every(1 / 60, () => this.tick(1 / 60), 0); g.every(0.5, () => this.fill(), 0); }
  private sheet(geo: THREE.BufferGeometry, n: number, light: V3, r: Rng, /** who they are in the realistic picture, by turns: see HdCrowd in actors/hdPeople.ts */ crowd: string[]): Sheet {
    const m = materialFromKey('opera_people', 'dynamic'), q = geo.clone(), t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = 0.75 + r.next() * 0.5; q.setAttribute('tint', new THREE.InstancedBufferAttribute(t, 1));
    const mesh = new THREE.InstancedMesh(q, m, n), group = new THREE.Group(); mesh.frustumCulled = false; mesh.userData.crowd = crowd; group.add(mesh); group.userData.mats = [m]; this.g.level.scene.add(group); this.g.level.lightObj(group, new THREE.Vector3(...light)); return { mesh, group };
  }
  private put(s: Sheet, i: number, x: number, y: number, z: number, yaw: number, k = 1, h = k) { M4.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), SC.set(k, h, k)); s.mesh.setMatrixAt(i, M4); }

  // ---- those who sit ---------------------------------------------------------------------------------------------
  private seated(r: Rng) {
    /** a seat; `true`: a lady sits there */ type Place = [number, number, number, boolean?];
    const zones: { light: V3; at: Place[] }[] = [], face = (x: number, z: number) => Math.atan2(x, z + 5) + r.range(-0.12, 0.12), front: [number, number, number][] = [], back: [number, number, number][] = [];
    for (const [x, z] of parterre()) if (r.next() < 0.965) (z < 9.6 ? front : back).push([x, C, z]);
    zones.push({ light: [0, C + 1.2, 6.5], at: front }, { light: [0, C + 1.2, 12.6], at: back });
    /* A full night: two or three at the rail in three boxes of four, one or two men standing behind them; ladies sit in front, where the light is. Their chairs are high, so that one sees them from below. Empty stay those of the mission: the general's, the Contessa's, the player's own, and two with real doors. */
    const boxes: Place[] = [], high: Place[] = [], gods: Place[] = [], behind: Record<number, Place[]> = { [B]: [], [T3]: [], [T4]: [] };
    for (let n = 1; n <= 20; n++) {
      const e = edge(n - 1).f, f = edge(n).f, L = Math.hypot(f[0] - e[0], f[1] - e[1]), at = (y: number, t: number, s: number, lady = false): Place => { const p = box(n, t); return [p[0] + (f[0] - e[0]) / L * s, y, p[1] + (f[1] - e[1]) / L * s, lady]; };
      const party = (y: number, l: Place[], full: number) => { if (r.next() > full) return; const d = r.range(-0.05, 0.05), three = L > 1.6 && r.next() < 0.45, w = three ? 0.56 : 0.38, side = r.next() < 0.5 ? 1 : -1; l.push(at(y + 0.27, 0.37, w * side + d, true), at(y + 0.27, 0.37, -w * side + d, three && r.next() < 0.5)); if (three) l.push(at(y + 0.27, 0.37, d)); const m = r.next(); if (m < 0.8) behind[y].push(at(y + 0.52, 0.66, m < 0.4 ? 0.42 : -0.3)); if (m < 0.35) behind[y].push(at(y + 0.5, 0.7, -0.36)); };
      if (![14, 15, 4, 7, 12].includes(n)) party(B, boxes, n === 13 ? 1 : 0.8); party(T3, high, 0.76); party(T4, gods, 0.9); gods.push(at(T4 + 0.4, 0.6, 0.62)); if (r.next() < 0.6) gods.push(at(T4 + 0.4, 0.6, -0.62));
    }
    const pit = [[-5.2, 1.4], [-3.8, 2.3], [-2.4, 1.0], [-0.9, 2.3], [1.2, 1.0], [3.0, 2.2], [4.6, 1.2]].map(([x, z]): Place => [x, U, z]); zones.push({ light: [0, B + 1.6, 15.2], at: boxes }, { light: [0, T3 + 1.4, 15.2], at: high }, { light: [0, T4 + 1.2, 15.2], at: gods });
    /** who sits there: their shape in the classic picture, their figures in the realistic one (by turns), how many of a hundred. Carnival: three of four wear masks; bare faces only from the sixth row on, never where one stands in front of them. */
    const cast: { shape: THREE.BufferGeometry; real: string[]; of: number; bare?: number; rare?: boolean }[] = [{ shape: figure(sitting(F.black, F.dark, false, 'bauta')), real: ['sit0', 'sit1'], of: 34 }, { shape: figure(sitting(F.red, F.blond, true, 'colomb')), real: ['sit4', 'sit4a', 'sit4b', 'sit4c'], of: 20 }, { shape: figure(sitting(F.blue, F.dark, true, 'dama')), real: ['sit5', 'sit5a'], of: 13 }, { shape: figure(sitting(F.green, F.dark, true, 'moretta')), real: ['sit6'], of: 5, rare: true }, { shape: figure(sitting(F.black, F.dark, false, 'doctor')), real: ['sit2'], of: 4, rare: true }, { shape: figure(sitting(F.black, F.grey, false)), real: ['sit8', 'sit3', 'sit8a'], of: 14, bare: 0 }, { shape: figure(sitting(F.red, F.dark, true)), real: ['sit7', 'sit7a'], of: 10, bare: 1 }];
    const seat = (c: (typeof cast)[number], l: Place[], light: V3, least: number, hall = false) => { if (!l.length) return; const m = c.real.length; if (m > 1) { /* figures go by turns: nobody sits beside his own likeness */ const rest = l.splice(0); while (rest.length) { const v = l.length % m, k = rest.findIndex((p) => !l.some((q, i) => i % m === v && Math.hypot(q[0] - p[0], q[2] - p[2]) < 1.4 && Math.abs(q[1] - p[1]) < 1)); l.push(...rest.splice(Math.max(0, k), 1)); } } const s = this.sheet(c.shape, l.length, light, r, c.real); const at = l.map((p): [number, number, number, number, number] => [p[0], p[1], p[2], face(p[0], p[2]), 0.95 + r.next() * 0.1]); at.forEach((p, k) => this.put(s, k, ...p)); s.mesh.instanceMatrix.needsUpdate = true; this.seats.push({ sheet: s, n: l.length, least, at, hall, lady: /^sit[4567]/.test(c.real[0]) }); };
    zones.forEach((q, i) => { const by: Place[][] = cast.map(() => []); for (const p of r.shuffle(q.at)) { let x = r.next() * 100, j = 0; while (j < cast.length - 1 && (x -= cast[j].of) > 0) j++; if (cast[j].bare !== undefined && i < 2 && p[2] < 9.4) j = cast[j].bare!; if (cast[j].rare && i > 1) j = 0; if (p[3]) { const q = r.next(); j = q < 0.55 ? 1 : q < 0.75 ? 2 : 6; } by[j].push(p); } by.forEach((l, j) => seat(cast[j], l, q.light, i < 2 ? 0.5 : 0.8, i < 2)); });
    seat(cast[5], pit, [0, U + 1.4, 1.6], 0.7); /* the orchestra is at work: no masks */ /* standing behind them: the same figures, higher up; the rail hides that they sit */ for (const y of [B, T3, T4]) seat(cast[0], behind[y], [0, y + 1.5, 15.2], 0.8);
  }
  /** A shot in the house: the hall is on its feet within five seconds and presses out; first they come from the doors of the stalls and out of the box corridor, and stand in foyer and salon. */
  flee(t: number, from: THREE.Vector3) {
    this.rise(t, from); this.fled = t; const wall = new Map<Walker, [number, number]>(); /* a place for each along the wall of the boxes, on both sides of the doors */ for (const s of [-1, 1]) this.guests.filter((q) => q.w.y > 1.5 && (q.home[0] < 0 ? -1 : 1) === s).sort((a, b) => Math.abs(a.home[0]) - Math.abs(b.home[0])).forEach((q, n) => wall.set(q.w, [s * (1.75 + (n % 7) * 0.76), 22.15 + Math.floor(n / 7) * 0.8 + q.w.seed * 0.15]));
    for (const q of this.guests) {
      const low = q.w.y < 1.5, side = q.home[0] < 0, way = [...q.way].reverse(), off = q.w.gone || q.i > 0, [x, z] = way[0]; if (q.w.gone) { q.w.x = x + (q.w.seed - 0.5); q.w.z = z + (q.w.seed * 7 % 1 - 0.5); }
      const end: [number, number][] = low ? side ? [[-7.6, 25.4], [-10.6, 25.4]] : [[8.1, 24.3], [8.1, 26.3], [10.6, 26.3]] : [wall.get(q.w)!]; /* the foyer leaves by the cloakroom and the pantry, the salon presses against the wall of the boxes */ q.back = off ? [...way.slice(1), ...end] : end; q.out = low; q.at = t + (off ? 3.5 + q.w.seed * 9 : 1.6 + q.w.seed * 2.6); q.i = 0;
    }
  }
  /** Room for everybody of the stalls on his feet: a man in a cloak for the men, a gown for the ladies. Empty until a shot falls. */
  private halls: Walker[][] = [[], [], []];
  private stalls() {
    const r = new Rng(78), n = this.seats.reduce((q, s) => q + (s.hall ? s.n : 0), 0), light: V3 = [0, C + 1.4, 9.5], [men, one, two] = this.halls, add = (name: string, fn: (step: number) => Shape, list: Walker[], steps: number[], room: number) => { for (const st of steps) { const sheet = this.sheet(figure(fn(st)), room, light, r, [name]); sheet.mesh.visible = false; this.kinds.push({ sheet, list, step: st }); } };
    const ladies = this.seats.reduce((q, s) => q + (s.hall && s.lady ? s.n : 0), 0); add('sta0', (s) => standing(F.black, F.dark, false, s, 'bauta'), men, [1, -1], n - ladies); add('sta2', () => standing(F.red, F.blond, true, 0, 'colomb'), one, [0], (ladies + 1) >> 1); add('sta3', () => standing(F.green, F.dark, true, 0, 'dama'), two, [0], (ladies + 1) >> 1);
  }
  /** The stalls get up within five seconds and leave row by row, from the aisle outwards, along the gap before their own seats: nobody climbs over a chair or through his neighbour. Two lanes in the aisle, each with half a second between two people. */
  private rise(t: number, from: THREE.Vector3) {
    const V = 2.4, all: { x: number; z: number; key: number; sit: Sheet; n: number; lady: boolean; at: number[] }[] = []; let lady = 0; this.shotAt.copy(from);
    for (const s of this.seats) for (let n = 0; n < s.sheet.mesh.count; n++) { const at = s.at[n], [x, y, z] = at, seed = (Math.sin(x * 12.9 + y * 31.7 + z * 78.2) * 43758.5 % 1 + 1) % 1, near = Math.hypot(x - from.x, y - from.y, z - from.z), up = t + 1 + Math.min(1.8, near * 0.09) + seed * 2; this.sitting.push({ sheet: s.sheet, n, at, up, seed, hall: s.hall, done: 0 }); if (s.hall) all.push({ x, z, sit: s.sheet, n, at, lady: !!s.lady, key: Math.abs(x) * 1.2 + (15.4 - z) * 0.8 }); }
    all.sort((a, b) => a.key - b.key); const last = [t, t];
    for (const q of all) {
      const me = this.sitting.find((o) => o.sheet === q.sit && o.n === q.n)!, side = q.x < 0 ? 0 : 1, sx = side ? 1 : -1, lane = sx * 0.42, row = q.z - 0.45, walk = (Math.abs(q.x) - 0.42 + 19.4 - row) / V, there = Math.max(last[side] + 0.5, me.up + 0.7 + walk); last[side] = there;
      const w = new Walker(C, q.x, row, q.at[3], q.at[4], 0, me.seed); w.gone = true; this.halls[q.lady ? 1 + (lady++ & 1) : 0].push(w); this.runs.push({ w, up: me.up, go: there - walk, i: 0, way: [[lane, row], [lane, 19.4], [lane, 22.6], ...(side ? [[8.1, 22.7], [8.1, 26.3], [10.6, 26.3]] : [[-3.4, 24.9], [-7.6, 25.4], [-10.6, 25.4]]) as [number, number][]] /* round the columns and the groups, out by the cloakroom and the pantry */ });
    }
  }
  /** Those who still sit when it falls: they turn towards the shot, then they rise. In the stalls a standing figure takes over, in the boxes they step back into the dark, the orchestra goes last. */
  private sitting: { sheet: Sheet; n: number; at: number[]; up: number; seed: number; hall: boolean; /** 0 not yet, 1 he moves, 2 he has gone */ done: number }[] = []; private shotAt = new THREE.Vector3();
  private startle(t: number) {
    for (const q of this.sitting) {
      if (q.done === 2) continue; const since = t - this.fled - 0.2 - q.seed * 0.7; if (since < 0) continue; const [x, y, z, yaw, k] = q.at, late = q.up + (z < 3 && y < C ? 4 + q.seed * 8 : 0), m = q.sheet.mesh;
      if (q.done === 1 && since > 0.6 && t < late) continue; q.done = 1; m.instanceMatrix.needsUpdate = true; if (q.hall ? t >= late : t >= late + 2.4) { q.done = 2; M4.makeTranslation(0, -60, 0); m.setMatrixAt(q.n, M4); continue; }
      const turn = Math.max(-0.45, Math.min(0.45, wrap(Math.atan2(x - this.shotAt.x, z - this.shotAt.z) - yaw))) * Math.min(1, since / 0.5), f = Math.max(0, Math.min(1, (t - late) / 0.7)), b = Math.max(0, t - late - 0.6) * 0.5, L = Math.hypot(x, Math.max(0, z - 9)) || 1; this.put(q.sheet, q.n, x + x / L * b, y + 0.27 * f, z + Math.max(0, z - 9) / L * b, yaw + turn, k);
    }
  }
  /** In the interval many seats are empty; they fill with the bells. */
  private fill() { const t = this.g.time, k = t < 80 ? 0 : t < CUE.dark - 4 ? (t - 80) / (CUE.dark - 84) : 1, out = t > CUE.calls + 6 ? Math.max(0.15, 1 - (t - CUE.calls - 6) / 60) : 1; for (const s of this.seats) if (this.fled < 0) s.sheet.mesh.count = Math.round(s.n * Math.min(out, s.least + (1 - s.least) * k)); }

  // ---- those who walk --------------------------------------------------------------------------------------------
  private add(crowd: string, fn: (step: number) => Shape, list: Walker[], light: V3, r: Rng, steps: number[]) { for (const st of steps) this.kinds.push({ sheet: this.sheet(figure(fn(st)), list.length, light, r, [crowd]), list, step: st }); }
  private chorus(r: Rng) { const a: Walker[] = [], b: Walker[] = []; for (let i = 0; i < 16; i++) { const w = new Walker(S, (i % 2 ? 1 : -1) * (8.4 + (i % 3) * 0.75), -8.4 - Math.floor(i / 6) * 0.9, 0, 0.95 + r.next() * 0.08, 0, i); w.gone = true; this.masks.push(w); (i % 2 ? a : b).push(w); } this.add('dom0', () => domino(F.red), a, [0, S + 1.5, -5], r, [0]); this.add('dom1', () => domino(F.blue), b, [0, S + 1.5, -5], r, [0]); }
  private interval(r: Rng) {
    const put = (y: number, spots: [number, number, number][], out: [number, number][], light: V3) => {
      const men: Walker[] = [], women: Walker[] = [], old: Walker[] = []; for (const [x, z, n] of spots) for (let i = 0; i < n; i++) { const a = i / n * 6.28 + x, d = 0.42 + n * 0.05, w = new Walker(y, x + Math.sin(a) * d, z + Math.cos(a) * d, Math.atan2(Math.sin(a), Math.cos(a)), 0.95 + r.next() * 0.1, 0, r.next()); (i % 2 ? women : r.next() < 0.7 ? men : old).push(w); this.guests.push({ w, way: out, at: 88 + r.next() * 50, i: 0, home: [w.x, w.z] }); }
      if (men.length) this.add('sta0', (s) => standing(F.black, F.dark, false, s, 'bauta'), men, light, r, [1, -1]); if (old.length) this.add('sta1', (s) => standing(F.suit, F.grey, false, s, 'bauta'), old, light, r, [1, -1]); const half = women.length >> 1; if (half) this.add('sta2', () => standing(F.red, F.blond, true, 0, 'colomb'), women.slice(0, half), light, r, [0]); if (women.length > half) this.add('sta3', () => standing(F.green, F.dark, true, 0, 'dama'), women.slice(half), light, r, [0]);
    };
    put(B, [[-6.6, 25.4, 3], [-3.2, 28.6, 3], [2.4, 23.6, 2], [4.4, 25.6, 3], [6.4, 28.2, 2], [-1.6, 26.0, 2]], [[0, 22.6], [0, 20.4], [r.next() < 0.5 ? -10.8 : 10.8, 20.2]], [0, B + 1.5, 25.5]); put(C, [[-6.8, 23.6, 2], [-1.6, 25.6, 3], [4.6, 24.2, 3], [6.6, 24.8, 2]], [[0.2, 22.6], [0, 20.0], [0, 16.2]], [0, C + 1.5, 25]);
  }
  /** Where a mask wants to be now. */
  private wish(w: Walker, i: number): [number, number, number, boolean] {
    const t = this.g.time, side = i % 2 ? 1 : -1, wing: [number, number] = [side * (6.9 + (i % 3) * 0.7), -7.0 - Math.floor(i / 6) * 1.0]; if (this.fled >= 0 && t > this.fled + 1.2 || t < CUE.change + 8 || t > CUE.calls + 14) return [side * 8.6, -9.4, 0, false]; if (t < CUE.ball - 4) return [...wing, side * Math.PI / 2, true]; if (t < CUE.shot - 9) { const a = (t - CUE.ball) * 0.42 + Math.floor(i / 2) * Math.PI / 4, R = 3.15; return [Math.sin(a) * R * 1.32 + Math.sin(t * 1.9 + i * Math.PI) * 0.36, -5.2 + Math.cos(a) * R * 0.78 + Math.cos(t * 1.9 + i * Math.PI) * 0.36, t * 1.9 + i * Math.PI, true]; }
    /* the masks draw back to both sides and leave the guest of honour alone in the light: house, boxes and west gallery all look at him when the shot falls. At the shot they start back, as rehearsed */ if (t < CUE.curtain + 3) return [side * (3.3 + (i % 4) * 0.5 + (t > CUE.shot + 0.25 ? 0.45 : 0)), side < 0 ? -3.2 - (i >> 1) * 0.55 : i < 10 ? -2.9 - (i >> 1) * 0.5 : -4.5 - (i >> 1) * 0.5 /* a lane for the tenor, who comes from the east side */, side * Math.PI / 2.4, true]; return [-4.1 + i * 0.547, -1.75 - (i % 2) * 0.35, Math.PI, true];
  }
  private step(w: Walker, x: number, z: number, yaw: number, v: number, dt: number) { const dx = x - w.x, dz = z - w.z, L = Math.hypot(dx, dz), s = Math.min(L, v * dt); if (L > 1e-4) { w.x += dx / L * s; w.z += dz / L * s; } w.speed = s / dt; w.phase += s * 4.4; const to = L > 0.5 ? Math.atan2(-dx, -dz) : yaw; w.yaw = wrap(w.yaw + wrap(to - w.yaw) * Math.min(1, dt * 5)); }
  /** The evening has jumped ahead: whoever was on his way out is gone. */
  skip() { for (const q of this.runs) { q.i = q.way.length; q.w.gone = true; } for (const q of this.guests) if (this.g.time > q.at + 20) q.w.gone = true; for (const w of this.masks) w.gone = true; }
  private tick(dt: number) {
    const g = this.g, t = g.time, p = g.player.pos, bow = t > CUE.curtain + 12 && t < CUE.calls ? Math.max(0, Math.sin((t - CUE.curtain) * 0.9)) : 0; let any = false;
    this.masks.forEach((w, i) => { const [x, z, yaw, here] = this.wish(w, i); if (!here) { if (!w.gone && Math.hypot(w.x - x, w.z - z) > 0.3) this.step(w, x, z, yaw, 1.5, dt); else w.gone = true; } else { if (w.gone) { w.gone = false; w.x = i % 2 ? 8.6 : -8.6; w.z = -9.4; } this.step(w, x, z, yaw, 2.3, dt); } if (!w.gone) any = true; });
    for (const q of this.guests) { const w = q.w; if (q.back) { if (q.out && q.i >= q.back.length) { w.gone = true; continue; } if (t < q.at) { if (!w.gone) { any = true; if (t > this.fled + 0.25 + w.seed * 0.5) w.yaw = wrap(w.yaw + wrap(Math.atan2(w.x, w.z - 21) - w.yaw) * Math.min(1, dt * 7)); /* all heads go round to the doors of the hall */ } continue; } w.gone = false; any = true; const [x, z] = q.back[Math.min(q.i, q.back.length - 1)]; if (q.i >= q.back.length) { w.speed = 0; w.yaw = wrap(w.yaw + wrap(Math.PI - w.yaw) * Math.min(1, dt * 4)); /* his back to the wall */ continue; } const own = !q.out && q.i === q.back.length - 1; this.step(w, x + (own ? 0 : (w.seed - 0.5) * 0.5), z, w.yaw, 2.5 + w.seed * 0.6, dt); if (Math.hypot(x - w.x, z - w.z) < (own ? 0.08 : 0.75)) q.i++; continue; } if (t < q.at) { w.yaw += Math.sin(t * 0.5 + w.seed * 40) * 0.0012; } else if (!w.gone) { const [x, z] = q.way[q.i]; this.step(w, x + (w.seed - 0.5) * 0.5, z, 0, 1.15 + w.seed * 0.25, dt); if (Math.hypot(x - w.x, z - w.z) < 0.75) { if (++q.i >= q.way.length) w.gone = true; } } if (!w.gone) any = true; }
    if (this.fled >= 0) this.startle(t); for (const q of this.runs) { const w = q.w; if (q.i >= q.way.length || t < q.up) continue; if (q.i === 0 && w.gone) { w.gone = false; } any = true; if (t < q.go) { w.speed = 0; continue; } const [x, z] = q.way[q.i]; this.step(w, x, z, w.yaw, 2.4, dt); if (Math.hypot(x - w.x, z - w.z) < 0.05 && ++q.i >= q.way.length) w.gone = true; }
    if (!any) { for (const k of this.kinds) k.sheet.mesh.visible = false; return; }
    for (const k of this.kinds) {
      if (!k.list.length) continue; /* the stalls on their feet: nothing to draw or to send before a shot */ let n = 0; const who = (k.sheet.mesh.userData.who ??= []) as Walker[]; /* the realistic picture knows them one by one: cloaks swing after them, legs step */ for (const w of k.list) { if (w.gone) continue; // they make way for him, as people do
        const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz); if (d < 0.62 && d > 1e-3 && Math.abs(p.y - w.y) < 1) { w.x += dx / d * (0.62 - d) * 0.3; w.z += dz / d * (0.62 - d) * 0.3; }
        const foot = Math.sin(w.phase) >= 0 ? 1 : -1; if (k.step && k.step !== foot) continue; who[n] = w; this.put(k.sheet, n++, w.x, w.y + (w.speed > 0.2 ? Math.abs(Math.cos(w.phase)) * 0.022 : 0), w.z, w.yaw, w.size, w.size * (1 - 0.16 * bow * +(k.list[0].y === S)));
      }
      k.sheet.mesh.visible = n > 0; k.sheet.mesh.count = n; k.sheet.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
/** Seats of the parterre: the seats of the stalls. */
export function parterre(): [number, number][] { return STALLS.flatMap(([x, z]) => [-2, -1, 0, 1, 2].map((i): [number, number] => [x + i * 0.515, z])); }
