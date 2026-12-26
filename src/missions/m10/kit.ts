/** Building helpers of the opera house. Pure: also runs in the offline baker. */
import type { LevelBuilder } from '../../world/builder';
import type { MeshBuilder, V3, Mat } from '../../core/mesh';
import materials from '../../core/materials.json';

export const T = (...n: string[]) => n.find((k) => k in (materials as object)) ?? n[n.length - 1];
/** Role names. The second name stands in until the first is painted. */
export const X = {
  stucco: T('opera_stucco', 'wallpaper_cream'), gilt: T('opera_gilt', 'plaster_moulding'), velvet: T('opera_velvet', 'velvet_red'), damask: T('opera_damask', 'wallpaper_red'), ceiling: T('opera_ceiling', 'plaster_moulding'), terrazzo: T('opera_terrazzo', 'marble_floor_b') + '#spec0.3',
  boards: T('stage_boards', 'floorboards'), black: T('stage_black', 'brick_painted_b'), canal: T('canal_brick', 'brick_c'), quay: T('canal_steps', 'castle_floor_c'), canvas: T('scene_canvas', 'canvas_olive'), gate: T('water_gate', 'castle_door'), grid: T('gridiron', 'castle_wood_b'),
  boxdoor: T('box_door', 'painted_door'), drop: T('backdrop_ball', 'tapestry_d'), gold: 'gold_frame', plaster: 'plaster_cracked', plain: 'office_wall_c', marble: 'marble_floor', drape: 'suit_black', water: T('canal_water', 'water_dark'),
};
/** Rail with posts along a line of points (feet height). */
export function handrail(b: LevelBuilder, pts: V3[], mat: Mat, o: { h?: number; post?: number; sight?: boolean; /** metres at the first point that stop nobody: only what one runs into gets shorter, what is drawn stays */ free?: number } = {}) {
  const h = o.h ?? 1.0, d = b.detail;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / (o.post ?? 1.1))), yaw = Math.atan2(dx, dz) * 180 / Math.PI;
    d.tube(mat, [[p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]]], 0.028, { seg: 6 }); d.tube(mat, [[p[0], p[1] + h * 0.52, p[2]], [q[0], q[1] + h * 0.52, q[2]]], 0.016, { seg: 5 });
    for (let k = 0; k <= n; k++) { const t = k / n; d.cyl(mat, 0.02, 0.02, h, [p[0] + dx * t, p[1] + dy * t + h / 2, p[2] + dz * t], { seg: 5, caps: false }); }
    const c = i === 1 ? (o.free ?? 0) : 0, m = 0.5 + c / L / 2; b.clipBox([0.05, h, Math.hypot(L, dy) * (1 - c / L)], [p[0] + dx * m, p[1] + dy * m + h / 2, p[2] + dz * m], yaw, { surface: 'metal', sight: false, bullet: false });
  }
}
/** Flat upright cloth or canvas between two floor points, seen from both sides. */
export function sheet(b: LevelBuilder, mat: Mat, back: Mat, p: V3, q: V3, h: number, o: { t?: number; sight?: boolean; collide?: boolean } = {}) {
  const t = o.t ?? 0.05, L = Math.hypot(q[0] - p[0], q[2] - p[2]), nx = (q[2] - p[2]) / L * t / 2, nz = -(q[0] - p[0]) / L * t / 2, P = (a: V3, s: number, y: number): V3 => [a[0] + nx * s, a[1] + y, a[2] + nz * s];
  const d = b.detail; d.quad(mat, P(q, 1, 0), P(p, 1, 0), P(p, 1, h), P(q, 1, h)); d.quad(back, P(p, -1, 0), P(q, -1, 0), P(q, -1, h), P(p, -1, h)); for (const [a, s] of [[p, 1], [q, -1]] as const) d.quad(back, P(a, -s, 0), P(a, s, 0), P(a, s, h), P(a, -s, h));
  // Those two ends look inwards. The baked light counts them, so they stay; what one sees are these (docs: turn them at the next bake). What hangs in the air is closed below, too
  for (const [a, s] of [[p, 1], [q, -1]] as const) b.outer.quad(back, P(a, s, 0), P(a, -s, 0), P(a, -s, h), P(a, s, h)); if (o.collide === false) b.outer.quad(back, P(p, 1, 0), P(q, 1, 0), P(q, -1, 0), P(p, -1, 0), { normal: [0, -1, 0] });
  if (o.collide !== false) b.clipBox([Math.max(t, 0.06), h, L], [(p[0] + q[0]) / 2, p[1] + h / 2, (p[2] + q[2]) / 2], Math.atan2(q[0] - p[0], q[2] - p[2]) * 180 / Math.PI, { surface: 'fabric', sight: o.sight ?? true, bullet: false });
}
export type { MeshBuilder };
