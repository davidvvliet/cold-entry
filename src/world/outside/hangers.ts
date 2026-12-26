/** Rods for trays and pipes whose own end below the ceiling, and brackets for those along a wall. Drawing only (`b.outer`): nothing here touches the light's fingerprint. */
import type { LevelBuilder } from '../builder';

/** Lengthens the rods of a `cable_tray` (n left out) or of `ceiling_pipes` with n pipes from the prop's own height y up to the ceiling `top`, a small plate where they meet it. x, y, z, yaw and l as given to the prop. */
export function hangers(b: LevelBuilder, top: number, list: readonly (readonly [x: number, y: number, z: number, yaw: number, n?: number, l?: number])[]) {
  const m = b.outer; for (const [x, y, z, yaw, n, l = 2] of list) m.at([x, 0, z], [0, yaw * Math.PI / 180, 0], () => { const w = n ? n * 0.07 + 0.01 : 0.175; for (let u = -l / 2 + 0.3; u < l / 2; u += 1.4) for (const s of [-1, 1]) { m.box('galvanised', [0.011, top - y + 0.02, 0.011], [u, (top + y) / 2 - 0.01, s * w], { tess: 9 }); m.box('galvanised', [0.05, 0.006, 0.05], [u, top - 0.003, s * w], { skip: 'py', tess: 9 }); } });
}
/** Angle irons from a wall under a tray at the same place: `wall` metres from its middle, on the side its local +Z (1) or -Z (-1) looks to. */
export function brackets(b: LevelBuilder, wall: number, side: 1 | -1, list: readonly (readonly [x: number, y: number, z: number, yaw: number, l?: number])[]) {
  const m = b.outer; for (const [x, y, z, yaw, l = 2] of list) m.at([x, y, z], [0, yaw * Math.PI / 180, 0], () => { for (let u = -l / 2 + 0.3; u < l / 2; u += 1.4) { const a = wall + 0.17; m.box('painted_metal_grey', [0.035, 0.035, a], [u, -0.41, side * (wall - a / 2)], { tess: 4 }); m.box('painted_metal_grey', [0.035, 0.42, 0.012], [u, -0.24, side * (wall - 0.006)], { tess: 4 }); for (const s of [-1, 1]) m.box('painted_metal_grey', [0.03, 0.02, 0.02], [u, 0.004, s * 0.175], { tess: 4 }); m.box('painted_metal_grey', [0.03, 0.02, wall + 0.17], [u, 0.004, side * (wall - a / 2)], { tess: 4 }); } });
}
/** Both ends of `ceiling_pipes` bent up through the ceiling, with a collar there: without it a run of pipes ends in the air. */
export function risers(b: LevelBuilder, top: number, x: number, y: number, z: number, yaw: number, l = 2, n = 3) {
  const m = b.outer; m.at([x, 0, z], [0, yaw * Math.PI / 180, 0], () => { for (let i = 0; i < n; i++) { const R = [0.055, 0.035, 0.045][i % 3], k = ['pipe_lagged', 'pipe', 'pipe_b'][i % 3], v = -(n - 1) * 0.07 + i * 0.14, c = y - 0.12 - R, e = R * 2.4; for (const s of [-1, 1]) { const X = (u: number) => s * (l / 2 + u);
    m.tube(k, [[X(-0.03), c, v], [X(0.02), c, v], [X(0.02 + e * 0.5), c + e * 0.13, v], [X(0.02 + e * 0.87), c + e * 0.5, v], [X(0.02 + e), c + e, v], [X(0.02 + e), top, v]], R, { seg: 10 }); m.cyl('galvanised', R * 1.7, R * 1.7, 0.012, [X(0.02 + e), top - 0.006, v], { seg: 12 }); } } });
}
/** A pipe or flue that ended below the ceiling, led on up through it with a collar. */
export function upTo(b: LevelBuilder, top: number, mat: string, r: number, x: number, y: number, z: number) {
  b.outer.cyl(mat, r, r, top - y + 0.02, [x, (top + y) / 2 - 0.01, z], { seg: 14 }); b.outer.cyl(mat, r * 1.12, r * 1.12, 0.05, [x, y, z], { seg: 14 }); b.outer.cyl('galvanised', r * 1.6, r * 1.6, 0.014, [x, top - 0.007, z], { seg: 16 });
}
