import type { V3 } from '../core/mesh';

/** Measurements shared by the modeller, the painter and the view, in metres in the gun's own frame. */
export const PART_NAMES = ['slide', 'barrel', 'frame', 'trigger', 'hammer', 'slidestop', 'safety', 'lock', 'mag', 'round', 'nextRound', 'case'] as const;
export type PartName = typeof PART_NAMES[number];
export const DIM = {
  slideTravel: 0.04, sightY: 0.0207, rearSightZ: -0.013, frontSightZ: -0.172, muzzleZ: -0.371, bareMuzzleZ: -0.196,
  portZ: -0.081, hammerPivot: [0, -0.0165, 0.001] as V3, triggerPivot: [0, -0.021, -0.077] as V3, slidestopPivot: [-0.011, -0.0165, -0.073] as V3, lockPivot: [-0.0104, -0.0148, -0.112] as V3, safetyPivot: [-0.011, -0.0135, -0.011] as V3,
  /** magazine: top of the lips, and the rake of the grip */ magTop: [0, -0.0125, -0.0475] as V3, rake: 15 * Math.PI / 180, magLen: 0.112,
};
/** Rest transform of a part in the gun's frame: position and rotation about x. */
export const REST_POSE: Partial<Record<PartName, { pos: V3; rx: number }>> = {
  mag: { pos: DIM.magTop, rx: -DIM.rake }, round: { pos: [0, 0, -0.0668], rx: 0 }, nextRound: { pos: [0, -0.0135, -0.0345], rx: 0.03 }, case: { pos: [0, 0, -0.066], rx: 0 },
};
