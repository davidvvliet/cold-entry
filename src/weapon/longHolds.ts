import * as THREE from 'three';
import type { HandPose } from './hands';
import type { Fr } from './motion';

/** Hands on the captured guns, in each gun's frame, fitted by tools/solve-grips.ts to the real triangles with the forearm given first: no wrist bends further than a wrist can. Angles in degrees as in `pose`. */
export interface Hold { f: Fr; pose: HandPose }
const h = (p: number[], q: number[], a: number[]): Hold => ({ f: { p: new THREE.Vector3(...p), q: new THREE.Quaternion(...q).normalize() }, pose: a.map((x) => x * Math.PI / 180) });
export const HOLDS: Record<string, Hold> = {
  mp5_grip: h([0.02263,-0.02365,0.0918], [0.00923,-0.07246,-0.67765,0.73175], [-14.8,-0.3,65.3,27.4,1.6,74,86,30,-10.4,80,73,36,-10.9,76,53,51,19.3,60.6,3.3,-11.5]),
  mp5_fore: h([-0.04592,0.05247,-0.18617], [-0.3854,-0.00005,0.91522,0.11764], [1.1,28.4,84.6,27.2,-13.1,67,82,12,-5.7,88,59,10,1.8,88,55,5,40.5,19.3,0.2,6.3]),
  mp5_mag: h([-0.04507,-0.08462,-0.10228], [0.06461,-0.30692,0.69338,0.64873], [1.1,73.3,96.8,3.1,0.7,88,89,10,0.6,88,89,10,5.1,81,89,10,53,17.4,-4.4,1.5]),
  mp5_bolt: h([-0.10716,0.03144,-0.21198], [0.03999,-0.33521,0.75668,0.55988], [-11.8,69.3,17.1,38.2,-7.1,70,34,19,1.6,50,45,24,0.8,56,48,26,33,35.6,24.3,-4.8]),
};
/** Guns he can handle: there are hands for them. */
export const known = (gun: string) => `${gun}_grip` in HOLDS;
