import type { V2 } from '../core/mesh';

/**
 * Fairbairn-Sykes fighting knife, third pattern, in millimetres. f runs from the front face of the cross guard: forward to the point, backward to the nut.
 * 298 mm overall, blade 177.5 mm, guard 51 mm. Knife frame: -z along the blade, y towards one edge, x out of the flat.
 */
export const BLADE = 177.5, GUARD = 3.2, HANDLE = -118.5, BUTT = -124.5;
/** Half width of the blade: nearly straight for two thirds, then drawn in to the point. [f, half width, half thickness at the ridge] */
export const PROFILE: [number, number, number][] = [[0, 10.4, 2.95], [30, 9.95, 2.9], [60, 9.4, 2.8], [90, 8.7, 2.65], [115, 7.85, 2.45], [135, 6.75, 2.15], [150, 5.5, 1.8], [162, 3.95, 1.35], [171, 2.15, 0.8], [176, 0.75, 0.32], [BLADE, 0.12, 0.08]];
/** Radius of the cast handle over its rings: narrow behind the guard, fullest a little ahead of the middle, waisted at the nut. */
export const SWELL: V2[] = [[-GUARD, 6.5], [-12, 7.2], [-28, 8.8], [-46, 9.75], [-58, 9.8], [-74, 9.1], [-92, 7.7], [-106, 6.6], [-114, 6.5], [HANDLE, 6.9]];
export const RINGS = 27;
export const lerpAt = (t: readonly (readonly number[])[], f: number, c: number) => { const s = t[0][0] < t[t.length - 1][0] ? 1 : -1; if ((f - t[0][0]) * s <= 0) return t[0][c]; for (let i = 0; i + 1 < t.length; i++) if ((f - t[i + 1][0]) * s <= 0) { const u = (f - t[i][0]) / (t[i + 1][0] - t[i][0]); return t[i][c] + (t[i + 1][c] - t[i][c]) * u; } return t[t.length - 1][c]; };
/** Smooth version for the fine mesh. */
export const curveAt = (t: readonly (readonly number[])[], f: number, c: number) => (lerpAt(t, f - 3, c) + 2 * lerpAt(t, f, c) + lerpAt(t, f + 3, c)) / 4;

/** Distance in metres to handle, guard and the root of the blade: what the hand closes on. */
export function knifeSdf(x: number, y: number, z: number) {
  const f = -z * 1000, X = x * 1000, Y = y * 1000, r = Math.hypot(X, Y), end = Math.max(f + GUARD, BUTT - f);
  const grip = Math.max(r - lerpAt(SWELL, Math.max(HANDLE, Math.min(-GUARD, f)), 1), end);
  const gy = Math.max(0, Math.abs(Y) - 18.5), guard = Math.max(Math.hypot(X, gy) - 7, Math.abs(f + GUARD / 2) - GUARD / 2);
  const blade = Math.max(Math.abs(X) - 3, Math.abs(Y) - lerpAt(PROFILE, Math.max(0, f), 1), -f, f - BLADE);
  return Math.min(grip, guard, blade) / 1000;
}
