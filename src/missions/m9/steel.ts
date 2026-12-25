/** What a working derrick and crane carry: guide rails, standpipe and hose, diaphragms, wind wall, crown ladder, gin pole; pedestal ladder, platform, winches; wash lights on outriggers over the side. Picture only. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { B, CROWN, D, H, K, ROOF, half } from './plan';
import { CLAD, DER, GAL, GY, PIPE, RED, Y, line, strut } from './kit';

export const SOCK: V3 = [33.6, 28.4, 15.1];
export const HELILAMPS: [number, number][] = [1, 3, 5, 7].map((i) => { const a = (i + 0.5) / 8 * Math.PI * 2; return [34 + Math.cos(a) * 8.1, 4 + Math.sin(a) * 8.1]; });
/** Lamps on arms over the side that graze the plating. x, z of the lamp, way it looks, z of the deck edge. */
/** Height of those lamps: under the edge of the deck, so that none of them shines across it. */
export const WASHY = B - 0.45;
export const WASH: [number, number, number, number][] = [[8, -1.9, 0, 0], [20, -1.9, 0, 0], [8, 31.9, 180, 30], [34, 31.9, 180, 30]];
export function steel(b: LevelBuilder) {
  const d = b.detail, X = 14, Z = 14, at = (sx: number, sz: number, y: number, k = 1): V3 => [X + sx * half(y) * k, y, Z + sz * half(y) * k], N = 9, h = (CROWN - D) / N;
  // half girts between the main ones, and flat diaphragms of corner braces every third bay
  for (let i = 1; i < N; i++) { const y = D + (i + 0.5) * h, m = i % 3 === 2 ? RED : DER; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) strut(d, m, at(p[0], p[1], y), at(q[0], q[1], y), 0.07); if (i % 3 === 0) { const g = D + i * h; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = half(g); strut(d, m, [X + sx * e, g, Z + sz * e * 0.35], [X + sx * e * 0.35, g, Z + sz * e], 0.08); } } }
  // gusset plates where girts meet the legs
  for (let i = 1; i <= N; i++) { const y = D + i * h, m = (i - 1) % 3 === 2 ? RED : DER; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = at(sx, sz, y); d.box(m, [0.62, 0.44, 0.025], [p[0] - sx * 0.2, y, p[2] + sz * 0.1], { tess: 9 }); d.box(m, [0.025, 0.44, 0.62], [p[0] + sx * 0.1, y, p[2] - sz * 0.2], { tess: 9 }); } }
  // guide rails of the travelling block, held off the girts
  for (const s of [-1, 1]) { strut(d, GY, [X + s * 0.85, D + 3.4, Z - 0.02], [X + s * 0.85, CROWN - 1.2, Z - 0.02], 0.09); for (let y = D + 2 * h; y < CROWN - 2; y += h) strut(d, GY, [X + s * 0.85, y, Z], [X + s * half(y), y, Z], 0.05); }
  // standpipe up the north-west leg, hose in a long bow to the swivel
  const sp = (y: number): V3 => [X - half(y) + 0.42, y, Z - half(y) + 0.5]; line(d, PIPE, [sp(D), sp(D + 13.4), [sp(D + 13.4)[0] + 0.5, D + 13.9, sp(D + 13.4)[2] + 0.4]], 0.075); for (let y = D + 1.2; y < D + 13; y += 2.4) d.box(GY, [0.3, 0.06, 0.3], sp(y), { tess: 9 }); const a = [sp(D + 13.4)[0] + 0.5, D + 13.9, sp(D + 13.4)[2] + 0.4], z: V3 = [X - 0.2, 29.9, Z], bow: V3[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; bow.push([a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t - Math.sin(Math.PI * t) * 5.2, a[2] + (z[2] - a[2]) * t]); } line(d, 'hull_black', bow, 0.075, false);
  // wind wall behind the monkeyboard, north and west only
  const w = half(K) + 0.12; for (const [x, zz, l, t] of [[X, Z - w, 2 * w, 0], [X - w, Z - 0.4, 2 * w - 0.8, 1]] as const) { d.box(CLAD, t ? [0.04, 2.3, l] : [l, 2.3, 0.04], [x, K + 1.25, zz], { tess: 3 }); for (const y of [K + 0.15, K + 1.25, K + 2.35]) d.box(DER, t ? [0.09, 0.09, l] : [l, 0.09, 0.09], [x + (t ? 0.06 : 0), y, zz + (t ? 0 : 0.06)], { tess: 3 }); }
  // caged ladder from the monkeyboard to the crown, gin pole on top
  // on the east face, beside the board, so that nobody walks through it
  const lz = 15.9, lx = (y: number) => X + half(y) + 0.16; for (const s of [-0.21, 0.21]) strut(d, 'ladder_metal', [lx(K), K + 0.05, lz + s], [lx(CROWN), CROWN + 1.2, lz + s - 1.2], 0.05); const zz = (y: number) => lz - 1.2 * (y - K) / (CROWN + 1.2 - K); for (let y = K + 0.4; y < CROWN + 1; y += 0.33) strut(d, 'ladder_metal', [lx(y), y, zz(y) - 0.21], [lx(y), y, zz(y) + 0.21], 0.026);
  const hoop = (y: number, q: number): V3 => [lx(y) + Math.sin(q) * 0.66, y, zz(y) + Math.cos(q) * 0.36]; for (let y = K + 2.6; y < CROWN; y += 1.1) line(d, GAL, Array.from({ length: 9 }, (_, i) => hoop(y, i / 8 * Math.PI)), 0.014, false); for (const q of [0.25, 0.5, 0.75]) line(d, GAL, [hoop(K + 2.6, q * Math.PI), hoop(CROWN - 0.3, q * Math.PI)], 0.012, false);
  for (const s of [-1, 1]) strut(d, Y, [X + s * 1.2, CROWN + 0.3, Z - 1.2], [X, CROWN + 4.4, Z - 0.2], 0.1); strut(d, Y, [X, CROWN + 4.4, Z - 0.2], [X, CROWN + 3.6, Z + 1.9], 0.1); line(d, GAL, [[X, CROWN + 3.6, Z + 1.9], [X, CROWN + 1.6, Z + 1.9]], 0.012, false);

  // ---- crane: ladder and round platform on the pedestal, winches behind the cab, stays, hazard lamps' bracket
  const cx = 3.9, cz = 26.2; for (const s of [-0.2, 0.2]) strut(d, 'ladder_metal', [cx + s, B, cz - 1.12], [cx + s, B + 5, cz - 1.12], 0.045); for (let y = B + 0.3; y < B + 4.4; y += 0.32) strut(d, 'ladder_metal', [cx - 0.2, y, cz - 1.12], [cx + 0.2, y, cz - 1.12], 0.026);
  d.cyl('grating_floor', 1.95, 1.95, 0.05, [cx, B + 4.3, cz], { seg: 20, tess: 3 }); const ring = (r: number, y: number, m: string, k: number) => { const c: V3[] = []; for (let i = 0; i <= 20; i++) { const q = i / 20 * Math.PI * 2; c.push([cx + Math.cos(q) * r, y, cz + Math.sin(q) * r]); } line(d, m, c, k, false); }; for (const y of [4.34, 4.86, 5.36]) ring(1.95, B + y, Y, 0.024); for (let i = 0; i < 10; i++) { const q = (i + 0.5) / 10 * Math.PI * 2, c = Math.cos(q), s = Math.sin(q); strut(d, Y, [cx + c * 1.95, B + 4.3, cz + s * 1.95], [cx + c * 1.95, B + 5.36, cz + s * 1.95], 0.04); if (i % 2) strut(d, Y, [cx + c * 0.95, B + 3.2, cz + s * 0.95], [cx + c * 1.85, B + 4.25, cz + s * 1.85], 0.07); }
  for (const [x, r] of [[-1.6, 0.36], [-2.3, 0.3]] as const) { d.cyl('galvanised', r, r, 1.3, [cx + x + 0.4, B + 6.95 + r * 0.4, cz + 0.2], { seg: 14, rot: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) d.cyl(RED, r + 0.14, r + 0.14, 0.06, [cx + x + 0.4, B + 6.95 + r * 0.4, cz + 0.2 + s * 0.68], { seg: 14, rot: [Math.PI / 2, 0, 0] }); }

  // ---- outriggers of the wash lights: a tube, a stay, a cable
  for (const [x, zz, , e] of WASH) { const o = Math.sign(zz - e); strut(d, Y, [x, WASHY + 0.2, e + o * 0.3], [x, WASHY + 0.2, zz + o * 0.25], 0.09); strut(d, Y, [x, WASHY - 0.55, e + o * 0.5], [x, WASHY + 0.15, e + o * 1.4], 0.06); line(d, 'hull_black', [[x + 0.06, WASHY + 0.25, e + o * 0.45], [x + 0.06, WASHY + 0.17, e + o * 1.1], [x + 0.06, WASHY + 0.25, zz]], 0.014, false); }
  flareBoom(b);
  // windsock on a pole at the corner of the roof: whoever comes up here reads the wind from it
  const wx = SOCK[0], wz = SOCK[2]; d.cyl(GY, 0.05, 0.09, SOCK[1] - ROOF, [wx, (SOCK[1] + ROOF) / 2, wz], { seg: 8 }); d.box(GY, [0.4, 0.03, 0.4], [wx, ROOF + 0.02, wz], { tess: 9 }); for (const [x, z] of [[-1.5, 0.3], [1.5, 0.3], [0, -1.6]]) line(d, GAL, [[wx, ROOF + 3.4, wz], [wx + x, ROOF + 0.03, wz + z]], 0.01, false); b.dynProp('sock', 'm9_sock', ...SOCK, 0, undefined, false);
  // low floodlights at the rim of the helideck: no higher than a boot, all looking to the middle
  for (const [x, z] of HELILAMPS) { const l = Math.hypot(34 - x, 4 - z), yaw = Math.atan2(34 - x, 4 - z); d.at([x, H, z], [0, yaw, 0], () => { d.box(Y, [0.34, 0.05, 0.26], [0, 0.025, 0], { tess: 9 }); d.box(GY, [0.3, 0.17, 0.16], [0, 0.135, -0.02], { bevel: 0.02 }); d.quad('enamel_white#glow', [-0.12, 0.08, 0.063], [0.12, 0.08, 0.063], [0.12, 0.19, 0.063], [-0.12, 0.19, 0.063], { tess: 9 }); }); void l; }
}
/** What holds the flare boom up and feeds it: hinges and an A-frame with stays, three lines on saddles, burner head with its water ring and heat screen, knock-out drum on deck. */
function flareBoom(b: LevelBuilder) {
  const d = b.detail, lo = (x: number) => B - 0.25 + 1.4 * -x / 19, tip = -19, top: V3 = [0.5, B + 8.2, 10.5];
  for (const z of [9.3, 11.7]) { strut(d, Y, [0.5, B, z], [0.5, top[1], 10.5 + (z - 10.5) * 0.12], 0.16); d.box(GY, [0.5, 0.04, 0.5], [0.5, B + 0.02, z], { tess: 9 }); strut(d, Y, [0.5, B + 4.6, 10.5 + (z - 10.5) * 0.5], [3.4, B + 0.02, z], 0.09); d.box(GY, [0.36, 0.04, 0.36], [3.4, B + 0.02, z], { tess: 9 }); }
  strut(d, Y, [0.5, B + 3.1, 9.7], [0.5, B + 3.1, 11.3], 0.09); strut(d, Y, [0.5, B + 5.6, 10.02], [0.5, B + 5.6, 10.98], 0.09); d.box(Y, [0.34, 0.3, 0.46], top, { bevel: 0.02 });
  // stays: two to the tip, two to the middle, one back to the deck; a turnbuckle low on each
  const stay = (p: V3, q: V3) => { line(d, GAL, [p, q], 0.016, false); const m = (k: number): V3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; strut(d, GY, m(0.93), m(0.965), 0.05); };
  for (const z of [10, 11]) { stay([0.4, top[1], 10.5 + (z - 10.5) * 0.4], [tip + 0.6, lo(tip + 0.6) + 0.05, z]); stay([0.4, top[1] - 0.1, 10.5 + (z - 10.5) * 0.4], [-10, lo(-10) + 0.05, z]); }
  // hinges at the edge of the deck and a knee below each
  for (const z of [10, 11]) { for (const k of [-0.13, 0.13]) d.box(GY, [0.5, 0.46, 0.04], [-0.12, B - 0.3, z + k], { tess: 9 }); d.cyl(GAL, 0.05, 0.05, 0.4, [-0.2, B - 0.27, z], { seg: 8, rot: [Math.PI / 2, 0, 0] }); strut(d, Y, [-3.8, lo(-3.8), z], [-0.05, 12.7, z], 0.1); }
  // lines: gas, pilot, water for the curtain, on brackets outside the south chord, clear of the walkway
  for (const [i, m, r] of [[0, RED, 0.11], [1, Y, 0.03], [2, PIPE, 0.05]] as const) { const z = 11.16 + i * 0.15, y = (x: number) => lo(x) + 0.1; line(d, m, [[2.6, B + 0.3, z], [-0.5, B + 0.3, z], [-1.3, y(-1.3), z], [tip - 0.2, y(tip), z], ...(i ? [] : [[tip - 0.6, y(tip), 11.0] as V3, [tip - 0.9, lo(tip) + 0.5, 10.5] as V3])], r); }
  for (let i = 1; i < 10; i += 2) { const x = -i * 1.9; d.box(GY, [0.07, 0.05, 0.55], [x, lo(x) - 0.03, 11.27], { tess: 9 }); for (const z of [11.085, 11.235, 11.385, 11.52]) d.box(GY, [0.05, 0.22, 0.02], [x, lo(x) + 0.09, z], { tess: 9 }); }
  // burner head: a stub with a wind shield, a ring of nozzles, pilots; the ring that throws the water curtain; a screen against the heat
  const hx = tip - 0.9, hy = lo(tip) + 0.5; d.cyl(PIPE, 0.16, 0.13, 1.1, [hx, hy + 0.4, 10.5], { seg: 12 }); d.cyl('hull_black', 0.27, 0.21, 0.5, [hx, hy + 0.85, 10.5], { seg: 14, caps: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; line(d, PIPE, [[hx + Math.cos(a) * 0.2, hy + 0.2, 10.5 + Math.sin(a) * 0.2], [hx + Math.cos(a) * 0.32, hy + 1.16, 10.5 + Math.sin(a) * 0.32]], 0.022, false); }
  const ring: V3[] = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; ring.push([tip + 0.5, lo(tip) + 0.75 + Math.sin(a) * 1.05, 10.5 + Math.cos(a) * 1.05]); } d.tube(PIPE, ring, 0.035, { seg: 5 }); for (const z of [10, 11]) strut(d, GY, [tip + 0.5, lo(tip + 0.5), z], [tip + 0.5, lo(tip) - 0.12, 10.5 + (z - 10.5) * 1.1], 0.05);
  d.box(GAL, [0.02, 1.5, 1.3], [tip + 1.1, lo(tip) + 0.85, 10.5], { tess: 9 }); for (const z of [9.9, 11.1]) strut(d, GY, [tip + 1.12, lo(tip) + 0.05, z], [tip + 1.12, lo(tip) + 1.65, z], 0.05);
  // drum that catches the wet before the flame, on a saddle of two plates
  b.detail.at([2.9, B, 12.6], [0, 0, 0], () => { d.cyl(GY, 0.42, 0.42, 1.9, [0, 0.95, 0], { seg: 16, rot: [Math.PI / 2, 0, 0], tess: 1 }); for (const s of [-1, 1]) { d.sphere(GY, 0.42, [0, 0.95, s * 0.95], { seg: 14, rings: 8 }); d.box(GY, [0.7, 0.7, 0.06], [0, 0.35, s * 0.6], { tess: 9 }); d.box(GAL, [0.86, 0.04, 0.12], [0, 1.38, s * 0.6], { tess: 9 }); } line(d, RED, [[0, 1.35, -0.7], [0, 1.75, -0.7], [0, 1.75, -1.44], [0, 0.3, -1.44], [-0.3, 0.3, -1.44]], 0.11); d.cyl(RED, 0.2, 0.2, 0.03, [0, 1.56, -0.7], { seg: 14 }); line(d, PIPE, [[0, 0.55, 0.3], [0, 0.12, 0.3], [0.8, 0.12, 0.3]], 0.03); });
  b.clipBox([0.86, 1.4, 2.7], [2.9, B + 0.7, 12.6], 0, { surface: 'metal' });
}
