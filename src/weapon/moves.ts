import * as THREE from 'three';
import { DIM } from './pistolDim';
import { POSES, pose, type HandPose } from './hands';
import { NOPOSE, axes, fr, mul, mixPose, type Fr, type Key, type V3 } from './motion';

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

export interface Move { dur: number; /** weapon in camera space, from its resting frame */ weapon?: (rest: Fr) => Key[]; /** left hand; `rest` is where it belongs */ left?: (rest: [Fr, HandPose], weapon: Fr) => Key[]; /** right hand against the weapon */ grip?: (rest: [Fr, HandPose]) => Key[]; /** weapon offsets as in gunTrack */ gun?: number[][] }
const W = (t: number, f: Fr): Key => [t, f, NOPOSE];
const at = (x: number, y: number, z: number, f: V3, b: V3) => axes(new V(x, y, z), f, b);

export const KNIFE_MOVES: Record<string, Move> = {
  slashA: { dur: KNIFE.slash.dur, // forehand, right to left
    weapon: (r) => [W(0, r), W(0.055, kn([0.17, -0.02, -0.33], [0.25, 0.5, -0.75], [-0.1, 0.8, 0.6])), W(0.13, kn([0.03, -0.035, -0.47], [-0.35, 0.18, -0.92], [0.1, 0.95, 0.2])), W(0.19, kn([-0.12, -0.08, -0.41], [-0.93, 0.0, -0.36], [0.2, 0.95, 0.1])), W(0.25, kn([-0.12, -0.12, -0.36], [-0.95, 0.06, -0.2], [0.1, 0.95, 0.2])), W(0.42, r)],
    left: (r) => [[0, ...r], [0.13, at(-0.17, -0.2, -0.24, [0.3, 0.5, -0.8], [-0.7, 0.4, -0.5]), FREEPOSE], [0.42, ...r]] },
  slashB: { dur: KNIFE.slash.dur, // back again, left to right
    weapon: (r) => [W(0, r), W(0.055, kn([-0.1, -0.04, -0.34], [-0.9, 0.25, -0.3], [0.1, 0.9, 0.3])), W(0.13, kn([0.04, -0.03, -0.46], [-0.15, 0.2, -0.95], [0.0, 0.95, 0.3])), W(0.19, kn([0.19, -0.03, -0.4], [0.75, 0.25, -0.6], [-0.15, 0.95, 0.2])), W(0.25, kn([0.2, -0.06, -0.35], [0.6, 0.35, -0.7], [-0.2, 0.9, 0.3])), W(0.42, r)],
    left: (r) => [[0, ...r], [0.13, at(-0.16, -0.19, -0.26, [0.3, 0.5, -0.8], [-0.7, 0.4, -0.5]), FREEPOSE], [0.42, ...r]] },
  stab: { dur: KNIFE.stab.dur,
    weapon: (r) => [W(0, r), W(0.17, kn([0.15, -0.1, -0.2], [-0.2, 0.16, -0.95], [-0.3, 0.9, 0.2])), W(0.3, kn([0.02, -0.05, -0.55], [-0.08, 0.1, -0.99], [-0.1, 0.98, 0.1])), W(0.4, kn([0.025, -0.055, -0.53], [-0.06, 0.05, -0.99], [0.1, 0.98, 0.1])), W(0.58, kn([0.11, -0.11, -0.28], [-0.25, 0.3, -0.9], [-0.3, 0.9, 0.3])), W(0.85, r)],
    left: (r) => [[0, ...r], [0.17, at(-0.12, -0.12, -0.36, [0.25, 0.55, -0.8], [-0.7, 0.4, -0.5]), POSES.open], [0.3, at(-0.18, -0.2, -0.22, [0.3, 0.5, -0.8], [-0.7, 0.4, -0.5]), POSES.relaxed], [0.85, ...r]] },
  knifeKill: { dur: KNIFE.kill.dur,
    weapon: (r) => [W(0, r), W(0.2, kn([0.2, -0.05, -0.33], [-0.35, 0.1, -0.93], [-0.2, 0.95, 0.2])), W(0.35, kn([0.09, -0.06, -0.44], [-0.86, 0.12, -0.5], [0, 0.98, 0.2])), W(0.55, kn([0.085, -0.075, -0.42], [-0.87, 0.08, -0.48], [0.05, 0.98, 0.2])), W(0.72, kn([0.2, -0.13, -0.3], [-0.5, 0.2, -0.85], [-0.2, 0.9, 0.3])), W(0.95, r)],
    left: (r) => [[0, ...r], [0.14, at(-0.16, -0.05, -0.4, [0.45, 0.35, -0.8], [-0.6, 0.6, -0.4]), POSES.open], [0.25, at(-0.13, 0.01, -0.46, [0.93, 0.2, -0.25], [-0.2, 0.1, -0.97]), FREEPOSE], [0.38, at(-0.12, 0.0, -0.38, [0.94, 0.2, -0.2], [-0.2, 0.1, -0.97]), POSES.relaxed], [0.62, at(-0.12, -0.05, -0.34, [0.93, 0.1, -0.3], [-0.2, 0.15, -0.95]), POSES.relaxed], [0.95, ...r]] },
  inspectKnife: { dur: 3,
    weapon: (r) => [W(0, r), W(0.45, kn([0.06, -0.075, -0.3], [-0.8, 0.45, -0.35], [0.2, 0.45, 0.85])), W(0.9, kn([0.055, -0.07, -0.3], [-0.82, 0.42, -0.35], [0.35, 0.05, 0.9])), W(1.35, kn([0.06, -0.07, -0.3], [-0.78, 0.5, -0.35], [0.1, 0.75, 0.65])), W(1.75, kn([0.07, -0.08, -0.31], [-0.5, 0.6, -0.6], [-0.2, 0.7, 0.65])), W(2.3, kn([0.085, -0.075, -0.32], [-0.4, 0.55, -0.75], [-0.3, 0.8, 0.5])), W(3, r)],
    left: (r) => [[0, ...r], [0.5, at(-0.17, -0.24, -0.24, [0.3, 0.4, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [2.3, at(-0.17, -0.24, -0.24, [0.3, 0.4, -0.85], [-0.7, 0.4, -0.4]), POSES.relaxed], [3, ...r]],
    grip: (r) => [[0, ...r], [1.7, ...r], [1.95, r[0], mixPose(r[1], POSES.relaxed, 0.4)], [2.25, ...r], [3, ...r]] },
  drawKnife: { dur: 0.3, weapon: (r) => [W(0, OFFR), W(0.17, kn([0.085, -0.08, -0.33], [-0.5, 0.5, -0.7], [-0.3, 0.8, 0.5])), W(0.3, r)] },
};
export const PISTOL_MOVES: Record<string, Move> = {
  inspectPistol: { dur: 3.5,
    weapon: (r) => [W(0, r), W(0.45, fr(0.055, -0.045, -0.33, 14, 58, -8)), W(1.2, fr(0.05, -0.045, -0.33, 12, 64, -14)), W(1.7, fr(0.07, -0.065, -0.33, 22, 16, 58)), W(2.05, fr(0.065, -0.06, -0.33, 18, 20, 62)), W(2.75, fr(0.065, -0.06, -0.33, 16, 21, 60)), W(3.5, r)] },
  drawPistol: { dur: 0.34, gun: [[0, 3, -24, 5, -40, 8, 4], [0.2, -0.4, 0.8, 0.4, 3, -1, -2], [0.34, 0, 0, 0, 0, 0, 0]] },
};
export { D, DIM, mul };
