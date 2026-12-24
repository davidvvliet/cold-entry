import * as THREE from 'three';
import { DIM } from './pistolDim';
import { POSES, pose, type HandPose } from './hands';
import { NOPOSE, axes, fr, inv, mul, type Fr, type Key, type V3 } from './motion';

/** What the hands do, as keyed frames. Camera space unless said otherwise: metres, x right, y up, -z ahead. Moves start and end in the frames they are handed, so they can begin from anywhere. */
const V = THREE.Vector3, D = Math.PI / 180;
/** Seconds: length, and the moment the point or edge arrives. */
export const KNIFE = { slash: { dur: 0.42, hit: 0.13 }, stab: { dur: 0.85, hit: 0.3 }, kill: { dur: 0.95, hit: 0.35 } };

// ---------------------------------------------------------------- the knife in the hand
/** Hand in the knife's frame. Sabre grip: the handle lies across the palm from the heel to the first joint, thumb along the flat behind the guard. Solved against the shape in knifeDim.ts. */
export const KGRIP: Fr = { p: new V(0.01218, -0.06242, 0.11005), q: new THREE.Quaternion(0.4817, -0.21553, 0.71568, 0.45751) };
export const KPOSE = pose([-13.6, 68, 100, 31], [-3.3, 88, 99, 26], [-5.6, 88, 100, 17], [0.8, 88, 99, 10], [29, 28.1, -9.8, 10.3]);
/** Knife by where the guard is, where the point looks and where the upper flat faces. */
export const kn = (p: V3, dir: V3, flat: V3): Fr => { const z = new V(...dir).normalize().negate(), x = new V(...flat); x.addScaledVector(z, -x.dot(z)).normalize(); const y = new V().crossVectors(z, x); return { p: new V(...p), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; };
export const KIDLE = kn([0.092, -0.088, -0.335], [-0.36, 0.42, -0.83], [-0.35, 0.85, 0.4]);
/** Free hand, open and a little ahead of the knife. */
export const KFREE = axes(new V(-0.135, -0.165, -0.3), [0.34, 0.52, -0.78], [-0.72, 0.36, -0.5]);
export const FREEPOSE = pose([-6, 26, 30, 18], [-1, 32, 36, 20], [3, 38, 40, 22], [9, 42, 44, 24], [42, 20, 14, 12]);
const OFFR = kn([0.2, -0.36, -0.2], [-0.2, 0.1, -0.95], [-0.2, 0.9, 0.3]);

/** What a move may need from the gun: the cupped hold under the nose of the slide, where the slide is now. */
export interface Aid { nose: Fr; nosePose: HandPose; reach: HandPose }
export interface Move { dur: number; /** weapon in camera space, from its resting frame */ weapon?: (rest: Fr) => Key[]; /** left hand; `rest` is where it belongs */ left?: (rest: [Fr, HandPose], weapon: Fr, aid: Aid) => Key[]; /** right hand against the weapon */ grip?: (rest: [Fr, HandPose]) => Key[]; /** weapon offsets as in gunTrack */ gun?: number[][]; /** degrees the knife turns about its own length inside the hand */ roll?: number[][]; /** the slide eased back, 0..1, for the eye only */ peek?: number[][] }
const W = (t: number, f: Fr): Key => [t, f, NOPOSE];
const at = (x: number, y: number, z: number, f: V3, b: V3) => axes(new V(x, y, z), f, b);

/** a frame moved and tilted a little in camera space */
export const near = (f: Fr, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Fr => { const t = fr(0, 0, 0, rx, ry, rz); return { p: f.p.clone().add(new V(x, y, z)), q: t.q.multiply(f.q) }; };
/** each finger eased off by its own share: first, middle, ring, little, thumb */
const ease = (a: HandPose, k: number[]): HandPose => a.map((x, i) => x + (POSES.relaxed[i] - x) * k[i >> 2]);
/** the free hand drawn in to the chest, out of the way of the blade */
const TUCK = at(-0.205, -0.285, -0.17, [0.45, 0.6, -0.65], [-0.6, 0.3, -0.7]);

export const KNIFE_MOVES: Record<string, Move> = {
  slashA: { dur: KNIFE.slash.dur, // forehand, right to left
    weapon: (r) => [W(0, r), W(0.066, kn([0.15, -0.042, -0.322], [0.08, 0.6, -0.8], [-0.16, 0.8, 0.55])), W(0.13, kn([0.065, -0.04, -0.48], [-0.35, 0.16, -0.92], [0.1, 0.95, 0.2])), W(0.18, kn([-0.03, -0.075, -0.43], [-0.86, 0.02, -0.5], [0.2, 0.95, 0.1])), W(0.235, kn([-0.075, -0.115, -0.36], [-0.97, -0.02, -0.22], [0.15, 0.95, 0.2])), W(0.37, near(r, -0.006, -0.008, 0.004, -3, 3)), W(0.42, r)],
    left: (r) => [[0, ...r], [0.11, TUCK, POSES.relaxed], [0.26, TUCK, POSES.relaxed], [0.42, ...r]] },
  slashB: { dur: KNIFE.slash.dur, // back again, left to right
    weapon: (r) => [W(0, r), W(0.066, kn([-0.005, -0.05, -0.345], [-0.85, 0.3, -0.42], [0.0, 0.9, 0.35])), W(0.13, kn([0.045, -0.035, -0.47], [-0.15, 0.2, -0.95], [0.0, 0.95, 0.3])), W(0.18, kn([0.15, -0.035, -0.42], [0.62, 0.22, -0.72], [-0.15, 0.95, 0.2])), W(0.235, kn([0.195, -0.06, -0.35], [0.72, 0.3, -0.55], [-0.2, 0.9, 0.3])), W(0.37, near(r, 0.006, -0.006, 0.004, -2, -4)), W(0.42, r)],
    left: (r) => [[0, ...r], [0.09, TUCK, POSES.relaxed], [0.22, TUCK, POSES.relaxed], [0.42, ...r]] },
  stab: { dur: KNIFE.stab.dur, // drawn back past the hip, driven in with the shoulder behind it, a short stop, out again
    weapon: (r) => [W(0, r), W(0.16, kn([0.16, -0.12, -0.215], [-0.24, 0.24, -0.94], [-0.4, 0.88, 0.25])), W(0.2, kn([0.163, -0.123, -0.2], [-0.24, 0.24, -0.94], [-0.4, 0.88, 0.25])), W(0.3, kn([0.05, -0.088, -0.56], [-0.17, 0.2, -0.965], [-0.55, 0.8, 0.25])), W(0.36, kn([0.05, -0.092, -0.55], [-0.17, 0.17, -0.97], [-0.65, 0.72, 0.2])), W(0.43, kn([0.054, -0.098, -0.545], [-0.18, 0.13, -0.97], [-0.72, 0.65, 0.2])), W(0.6, kn([0.125, -0.125, -0.27], [-0.3, 0.32, -0.9], [-0.4, 0.85, 0.3])), W(0.76, near(r, -0.003, 0.005, -0.004, 2)), W(0.85, r)],
    left: (r) => [[0, ...r], [0.18, at(-0.115, -0.13, -0.36, [0.25, 0.55, -0.8], [-0.7, 0.4, -0.5]), POSES.open], [0.31, at(-0.19, -0.235, -0.22, [0.35, 0.5, -0.78], [-0.65, 0.4, -0.55]), POSES.relaxed], [0.45, at(-0.185, -0.23, -0.225, [0.35, 0.5, -0.78], [-0.65, 0.4, -0.55]), POSES.relaxed], [0.85, ...r]] },
  knifeKill: { dur: KNIFE.kill.dur,
    weapon: (r) => [W(0, r), W(0.2, kn([0.2, -0.05, -0.33], [-0.35, 0.1, -0.93], [-0.2, 0.95, 0.2])), W(0.35, kn([0.09, -0.06, -0.44], [-0.86, 0.12, -0.5], [0, 0.98, 0.2])), W(0.5, kn([0.09, -0.085, -0.41], [-0.87, 0.08, -0.48], [0.05, 0.98, 0.2])), W(0.72, kn([0.2, -0.13, -0.3], [-0.5, 0.2, -0.85], [-0.2, 0.9, 0.3])), W(0.95, r)],
    left: (r) => [[0, ...r], [0.14, at(-0.16, -0.05, -0.4, [0.45, 0.35, -0.8], [-0.6, 0.6, -0.4]), POSES.open], [0.25, at(-0.13, 0.01, -0.46, [0.93, 0.2, -0.25], [-0.2, 0.1, -0.97]), FREEPOSE], [0.38, at(-0.12, 0.0, -0.38, [0.94, 0.2, -0.2], [-0.2, 0.1, -0.97]), POSES.relaxed], [0.62, at(-0.12, -0.05, -0.34, [0.93, 0.1, -0.3], [-0.2, 0.15, -0.95]), POSES.relaxed], [0.95, ...r]] },
  inspectKnife: { dur: 3, // the flat to the light, the other flat, once round through the fingers, back
    weapon: (r) => [W(0, r), W(0.42, kn([0.058, -0.07, -0.3], [-0.84, 0.42, -0.33], [0.2, 0.42, 0.88])), W(0.6, kn([0.06, -0.073, -0.3], [-0.81, 0.45, -0.35], [0.24, 0.36, 0.9])), W(1.0, kn([0.056, -0.07, -0.298], [-0.82, 0.44, -0.35], [0.42, 0.0, 0.9])), W(1.4, kn([0.062, -0.072, -0.302], [-0.76, 0.52, -0.38], [0.05, 0.72, 0.7])), W(1.68, kn([0.066, -0.082, -0.31], [-0.55, 0.62, -0.56], [-0.15, 0.7, 0.68])), W(1.88, kn([0.066, -0.07, -0.312], [-0.52, 0.55, -0.65], [-0.15, 0.7, 0.66])), W(2.2, kn([0.07, -0.082, -0.313], [-0.48, 0.52, -0.7], [-0.25, 0.75, 0.6])), W(2.3, kn([0.071, -0.087, -0.312], [-0.47, 0.5, -0.72], [-0.27, 0.77, 0.58])), W(2.45, kn([0.071, -0.083, -0.313], [-0.47, 0.54, -0.7], [-0.27, 0.77, 0.58])), W(2.86, near(r, 0.002, -0.004, 0, -2)), W(3, r)],
    left: (r) => [[0, ...r], [0.5, at(-0.18, -0.25, -0.22, [0.3, 0.4, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [2.35, at(-0.18, -0.245, -0.225, [0.3, 0.42, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [3, ...r]],
    roll: [[0, 0], [1.72, 0], [1.84, 70], [2.02, 235], [2.17, 350], [2.24, 360], [3, 360]],
    grip: (r) => [[0, ...r], [1.6, ...r], [1.74, r[0], ease(r[1], [0.3, 0.15, 0.1, 0.1, 0.25])], [1.86, r[0], ease(r[1], [0.6, 0.35, 0.2, 0.15, 0.1])], [1.98, r[0], ease(r[1], [0.35, 0.6, 0.45, 0.3, 0.45])], [2.1, r[0], ease(r[1], [0.15, 0.3, 0.45, 0.45, 0.5])], [2.24, ...r], [3, ...r]] },
  drawKnife: { dur: 0.3, weapon: (r) => [W(0, OFFR), W(0.17, kn([0.085, -0.08, -0.33], [-0.5, 0.5, -0.7], [-0.3, 0.8, 0.5])), W(0.3, r)] },
};
export const PISTOL_MOVES: Record<string, Move> = {
  inspectPistol: { dur: 3.5, // left side and suppressor, over to the port, slide eased back to see what is in the chamber, home
    weapon: (r) => [W(0, r), W(0.42, fr(0.055, -0.045, -0.33, 15, 61, -10)), W(0.6, fr(0.054, -0.047, -0.33, 13, 57, -8)), W(1.25, fr(0.048, -0.044, -0.326, 12, 64, -14)), W(1.72, fr(0.044, -0.062, -0.32, 9, 27, 55)), W(1.95, fr(0.042, -0.056, -0.318, 7, 28, 50)), W(2.14, fr(0.044, -0.057, -0.312, 6, 29, 52)), W(2.46, fr(0.042, -0.055, -0.312, 6, 30, 54)), W(2.57, fr(0.044, -0.061, -0.322, 4, 27, 50)), W(2.75, fr(0.05, -0.062, -0.322, 5, 24, 42)), W(3.3, near(r, 0.001, -0.005, 0, -1.5)), W(3.5, r)],
    left: (r, w, x) => { const off = mul(w, mul(fr(-0.03, -0.035, 0.02), inv(w))), clear: Fr = mul(off, x.nose); return [[0, ...r], [0.14, mul(mul(w, mul(fr(-0.045, -0.012, 0.01), inv(w))), r[0]), x.reach], [0.42, at(-0.175, -0.235, -0.235, [0.35, 0.5, -0.8], [-0.7, 0.4, -0.45]), POSES.relaxed], [1.4, at(-0.17, -0.225, -0.24, [0.35, 0.5, -0.8], [-0.7, 0.4, -0.45]), POSES.relaxed], [1.76, clear, x.reach], [1.92, x.nose, x.nosePose], [2.6, x.nose, x.nosePose], [2.76, clear, x.reach], [3.12, mul(mul(w, mul(fr(-0.045, -0.015, 0.01), inv(w))), r[0]), x.reach], [3.34, ...r], [3.5, ...r]]; },
    peek: [[0, 0], [1.97, 0], [2.14, 0.4], [2.46, 0.42], [2.55, 0], [3.5, 0]] },
  drawPistol: { dur: 0.34, left: (r, _w, x) => [[0, near(r[0], -0.06, -0.06, 0.02), x.reach], [0.2, near(r[0], -0.045, -0.03, 0.01), x.reach], [0.34, ...r]], gun: [[0, 3, -24, 5, -40, 8, 4], [0.2, -0.4, 0.8, 0.4, 3, -1, -2], [0.34, 0, 0, 0, 0, 0, 0]] },
};
export { D, DIM, mul };
