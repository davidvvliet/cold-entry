import type { V3 } from '../core/mesh';

/** Measurements shared by the modeller, the painter and the view, in metres in the gun's own frame. The gun is the Browning Hi-Power as the British L9A1. */
export const PART_NAMES = ['slide', 'barrel', 'can', 'frame', 'trigger', 'hammer', 'slidestop', 'safety', 'lock', 'mag', 'round', 'nextRound', 'case'] as const;
export type PartName = typeof PART_NAMES[number];
export const DIM = {
  slideTravel: 0.04, sightY: 0.0168, rearSightZ: -0.0172, frontSightZ: -0.181, muzzleZ: -0.372, bareMuzzleZ: -0.2035, canR: 0.0143,
  portZ: -0.0825, hammerPivot: [0, -0.014, -0.006] as V3, triggerPivot: [0, -0.0285, -0.066] as V3, slidestopPivot: [-0.011, -0.0075, -0.0985] as V3, lockPivot: [-0.0112, -0.0118, -0.139] as V3, safetyPivot: [-0.011, -0.012, -0.004] as V3,
  /** magazine: top of the lips, the rake of the grip, length of the body */ magTop: [0, -0.0105, -0.0445] as V3, rake: 15 * Math.PI / 180, magLen: 0.1045,
};
/** Rest transform of a part in the gun's frame: position and rotation about x. */
export const REST_POSE: Partial<Record<PartName, { pos: V3; rx: number }>> = {
  mag: { pos: DIM.magTop, rx: -DIM.rake }, round: { pos: [0, 0, -0.0688], rx: 0 }, nextRound: { pos: [0, -0.0115, -0.0315], rx: 0.03 }, case: { pos: [0, 0, -0.068], rx: 0 },
};
