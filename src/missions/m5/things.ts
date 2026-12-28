/** Loose things of the castle one takes or pulls, as props, so that the realistic look has its own model of each: the ham on the kitchen table and the servants' bell wire. The diary: diary.ts. */
import type { V3 } from '../../core/mesh';
import { props } from '../../props/index';

/** Underside at y 0, shank bone towards +Z. */
props.m5_ham = (b) => { b.sphere('leather_brown', [0.13, 0.1, 0.2], [0, 0.1, 0], { seg: 9, rings: 6 }); b.cyl('bone_china', 0.022, 0.022, 0.16, [0, 0.11, 0.25], { rot: [Math.PI / 2, 0, 0], seg: 6 }); };
/** Its ring at the origin; the wire runs along X 0.42 above it, the wall is 6 cm behind at +Z. */
props.m5_bellpull = (b) => { b.tube('hull_black', [[-1.6, 0.42, 0], [0, 0.4, 0], [12, 0.42, 0]], 0.006, { seg: 3 }); b.tube('brass#spec0.45', Array.from({ length: 9 }, (_, i) => [Math.cos(i / 4 * Math.PI) * 0.045, Math.sin(i / 4 * Math.PI) * 0.045, -0.02] as V3), 0.007, { seg: 4 }); b.box('hull_black', [0.006, 0.36, 0.006], [0, 0.22, -0.02]); };
