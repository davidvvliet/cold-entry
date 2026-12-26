/** THE CHECK-IN: everything beyond the building. From the roof, streets 46 m below; from the ramp, one street at ground level.
 *  The two never show at once: the neighbour's hull is one-sided, solid from above and invisible from inside. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { props } from '../../props/index';
import { ROOF, GY } from './shell';

const LOW = -46, F = 'facade_night#glow0.5';
export function city(b: LevelBuilder) {
  const D = b.detail;
  /** Upright wall from (x0,z0) to (x1,z1), seen from the side where that runs left to right. */
  const wall = (m: string, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, u = 0, tint = 1) => { const L = Math.hypot(x1 - x0, z1 - z0), U = Math.round(u * 8) / 8; D.quad(m, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], { uv: [[U, 0], [U + Math.round(L / 1.5) / 8, 0], [U + Math.round(L / 1.5) / 8, Math.round((y1 - y0) / 3.2) / 8], [U, Math.round((y1 - y0) / 3.2) / 8]], tess: 60, tint }); };
  const flat = (m: string, x0: number, z0: number, x1: number, z1: number, y: number, o: Record<string, unknown> = {}) => D.quad(m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { tess: 40, ...o });
  const block = (x0: number, z0: number, x1: number, z1: number, top: number, u: number, tint = 1) => b.hull(() => { // drawn by outside.ts
    wall(F, x1, z0, x0, z0, LOW, top, u, tint); wall(F, x0, z1, x1, z1, LOW, top, u + 0.4, tint); wall(F, x0, z0, x0, z1, LOW, top, u + 0.2, tint); wall(F, x1, z1, x1, z0, LOW, top, u + 0.7, tint);
    flat('gravel_b', x0, z0, x1, z1, top); const w = Math.min(6, (x1 - x0) * 0.4), cx = x0 + (x1 - x0) * (0.3 + u * 0.4 % 0.4), cz = (z0 + z1) / 2; D.box('concrete_wall_c', [w, 3, 4], [cx, top + 1.5, cz], { tess: 9 }); D.box('galvanised', [2.4, 1.4, 1.8], [cx + w * 0.8, top + 0.7, cz + 3], { tess: 9 });
  });
  const glow = (x: number, y: number, z: number, r: number, tint: number, m = 'glow_sodium#add') => flat(m, x - r, z - r, x + r, z + r, y, { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tint });

  // our own tower below the modelled wall, and the flank above the neighbour
  wall(F, 40, 0, 0, 0, LOW, -12.05, 0.1); for (const [za, zb, ya, yb] of [[0, 10.72, LOW, -5], [11.68, 14.1, LOW, -5], [10.72, 11.68, LOW, -7.78], [10.72, 11.68, -6.82, -5]]) { const U = (z: number) => 0.5 + z / 14.1 * 9 / 8, V = (y: number) => (y - LOW) / (-5 - LOW) * 13 / 8; D.quad(F, [0, ya, za], [0, ya, zb], [0, yb, zb], [0, yb, za], { uv: [[U(za), V(ya)], [U(zb), V(ya)], [U(zb), V(yb)], [U(za), V(yb)]], tess: 60 }); } /* one wall with a hole: the exhaust duct comes out here */ D.quad('concrete_wall_c', [0, 2.2, 14.1], [0, 2.2, 42], [0, ROOF, 42], [0, ROOF, 14.1], { tess: 9 });
  // the neighbour: hides the ramp and the street set from the roof
  // (with a hole where the garage's exhaust duct goes through to the ramp: it stood across the inside of the duct)
  for (const [xa, xb, ya, yb] of [[0, -0.98, -12, 2.2], [-2.02, -30, -12, 2.2], [-0.98, -2.02, -12, -6.82], [-0.98, -2.02, -5.78, 2.2]]) D.quad('concrete_wall_c', [xa, ya, 14.12], [xb, ya, 14.12], [xb, yb, 14.12], [xa, yb, 14.12], { tess: 9 }); wall(F, 0, 14.12, -30, 14.12, LOW, -12, 0.3); wall(F, -30, 14.12, -30, 42, LOW, 2.2, 0.6); flat('gravel_b', -30, 14.1, 0, 42, 2.2);
  for (const [x, z] of [[-5, 19], [-4, 27]]) { D.box('galvanised', [2.2, 1.2, 1.6], [x, 2.8, z], { tess: 9 }); D.box('concrete_wall_c', [0.8, 1.4, 0.8], [x + 2, 2.9, z + 3], { tess: 9 }); }
  // roofs south and east, seen over our own parapet
  for (const [x0, z0, x1, z1, t, u] of [[-70, 60, -38, 90, 9, 0.2], [-24, 66, 8, 92, 16, 0.7], [20, 58, 46, 84, 11, 0.4], [58, -8, 84, 18, 7, 0.9], [62, 30, 88, 60, 20, 0.15]] as const) block(x0, z0, x1, z1, t, u, 0.8);
  // streets
  flat('asphalt_wet', -110, -110, 110, 60, LOW, { tint: 0.5 });
  for (const [x0, z0, x1, z1, t, u] of [[-26, -52, 2, -24, -18, 0.3], [6, -50, 24, -26, -31, 0.6], [28, -58, 58, -24, -9, 0.05], [-14, -96, 14, -62, 8, 0.8], [22, -100, 46, -68, 22, 0.45], [54, -98, 90, -66, 2, 0.25], [-62, -60, -36, -30, 3, 0.9], [-60, -22, -28, 6, -24, 0.35], [-96, -20, -70, 12, 12, 0.65], [-52, -100, -24, -70, 14, 0.12]] as const) block(x0, z0, x1, z1, t, u);
  const road = (n: number, at: (i: number) => [number, number]) => { for (let i = 0; i < n; i++) { const [x, z] = at(i); glow(x, LOW + 0.15, z, 7, 0.8); glow(x, LOW + 7, z, 1.1, 1.6); } };
  road(12, (i) => [-88 + i * 16, -7.5]); road(12, (i) => [-80 + i * 16, -17]); road(5, (i) => [-9, -40 - i * 14 + 14]); road(6, (i) => [-20, 10 - i * 17]); road(5, (i) => [61, -20 - i * 16]);
  // traffic, frozen at the lights
  for (const [x, z, s] of [[-30, -11, 1], [-23, -11, 1], [4, -13.5, -1], [11, -13.4, -1], [31, -11, 1], [-52, -13.5, -1]] as const) for (const k of [-0.7, 0.7]) { glow(x, LOW + 0.9, z + k, 0.7, s > 0 ? 2 : 1.4, s > 0 ? 'light_glow#add' : 'glow_red#add'); if (s > 0) glow(x + 5, LOW + 0.2, z + k, 2.4, 0.5, 'light_glow#add'); }
  // aircraft warning lamps on the two highest roofs
  b.hull(() => { for (const p of [[34, 27, -84], [-4, 13, -79], [75, 25, 45]] as V3[]) { D.tube('hull_black', [[p[0], p[1] - 5, p[2]], p], 0.1, { seg: 4 }); D.box('painted_metal_red#glow1.6', [0.5, 0.5, 0.5], p, { tess: 9 }); } });

  // ---- the street outside the ramp ----------------------------------------------------------------
  const S = GY + 2.5, up = 1.9, box = (m: string, w: number, h: number, d: number, x: number, y: number, z: number, o = {}) => D.box(m, [w, h, d], [x, y + h / 2, z], { tess: 2.5, ...o });
  flat('asphalt_wet', -23, 14.2, -14, 41, S, { tess: 3 }); flat('asphalt_wet', -14, 22, -8.4, 41, S, { tess: 3 }); flat('asphalt_wet', -14, 14.2, -8.4, 14.5, S); box('concrete_stained', 2.6, 0.14, 26.8, -21.8, S, 27.6);
  const west = (m: string, x: number, z0: number, z1: number, y0: number, y1: number, tess = 2.5) => D.quad(m, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], { tess });
  // our side: car-park front around the ramp mouth
  west('concrete_wall_c', -8.42, 14.2, 16, S, up); west('concrete_wall_c', -8.42, 20.4, 41, S, up); west('concrete_wall_c', -8.42, 16, 20.4, -2.9, up); box('garage_wall_stripe_b', 0.12, 0.5, 4.6, -8.46, -2.9, 18.2); for (const z of [15.9, 20.5]) box('hazard_floor', 0.1, 2.5, 0.2, -8.47, S, z);
  // other side: shopfronts, shut, with flats above
  const e = -23; D.quad('facade_night#glow0.7', [e, up, 41], [e, up, 14.2], [e, S + 3.2, 14.2], [e, S + 3.2, 41], { tess: 99 }); D.quad('brick_c', [e, S, 41], [e, S, 14.2], [e, S + 3.4, 14.2], [e, S + 3.4, 41], { tess: 3 });
  for (const [z, w, lit] of [[17, 3.6, 1], [21.8, 3.4, 0], [26.4, 3.8, 0], [31.4, 3.6, 1], [36.2, 3.4, 0]] as const) { box('hull_black', 0.1, 2.5, w + 0.2, e + 0.05, S + 0.3, z); box(lit ? 'lamp_panel_on#glow0.35' : 'glass_dark', 0.04, 1.9, w - 0.3, e + 0.13, S + 0.5, z); if (!lit) box('corrugated', 0.05, 1.5, w - 0.3, e + 0.16, S + 1.0, z); box('desk_wood', 0.5, 0.1, w + 0.2, e + 0.3, S + 2.85, z); }
  // both ends of the street
  D.quad('brick_c', [e, S, 14.22], [-8.4, S, 14.22], [-8.4, up, 14.22], [e, up, 14.22], { tess: 3 }); D.quad('concrete_wall_c', [-8.4, S, 40.9], [e, S, 40.9], [e, up, 40.9], [-8.4, up, 40.9], { tess: 3 }); for (let i = 0; i < 4; i++) { box(i === 1 ? 'lamp_panel_on#glow0.3' : 'glass_dark', 1.1, 1.5, 0.05, -20 + i * 3, S + 4, 14.27); box('door_steel', 1, 2.1, 0.05, -12.5, S, 14.27); }
  for (const [n, x, z, yaw, o] of [['van', -20.2, 19.6, 2, {}], ['parked_car', -20.1, 27.2, 178, { color: 'red', kind: 'hatch' }], ['parked_car', -20.1, 34.5, 1, { color: 'blue' }], ['street_lamp', -21.0, 23.4, 90, {}], ['street_lamp', -21.0, 38, 90, {}]] as const) { D.push([x, S + (n === 'street_lamp' ? 0.1 : 0), z], [0, yaw * Math.PI / 180, 0]); const k = D.colliders.length; props[n](D, o); D.colliders.length = k; D.pop(); }
}
