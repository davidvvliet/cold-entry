/**
 * What is built into the rooms and only the realistic picture shows: skirting, clamps, collars, conduit, switches, the ceiling's rails, frames round grilles, thresholds.
 * Drawn with the level's own builder after the level is done: no download, no collision, no shadow, nothing of it in the light bake; light comes from the grid. All pieces of one material in one room are one draw.
 * Everything stays within 3 cm of its wall, floor or ceiling, apart from what hangs on pipes that are there already.
 */
import { dressFronts, dressStone } from './fronts';
import type { LevelBuilder } from '../../world/builder';
import { FineBuilder } from './fine';
import { matInfo, MeshBuilder, type V2, type V3 } from '../mesh';
import { Rng } from '../rng';
import { fitout, type Kit } from './fitout';
import { tableOf } from './roomtables';
import { grain } from './repaint';

const PAINT = 'pipe_b', STEEL = 'galvanised_b', SCREW = 'silver', CREAM = 'plastic_cream', BLACK = 'plastic_black', RAIL = 'enamel_white', D = Math.PI / 180;
/** A wall, looked at from the room: x runs to the right from its left end, y up, z out of it. */
export interface Wall { at: V3; yaw: number; l: number }
export const on = (m: MeshBuilder, w: Wall, fn: () => void) => m.at(w.at, [0, w.yaw * D, 0], fn);
/** The free stretches of 0..l between the gaps. */
export function free(l: number, gaps: [number, number][]): [number, number][] { const o: [number, number][] = []; let x = 0; for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a > x + 0.02) o.push([x, a]); x = Math.max(x, b); } if (l > x + 0.02) o.push([x, l]); return o; }

/** A moulding along x from x0 to x1. prof: [out of the wall, height], from below in front to the top at the wall. v0: where in the picture the paint is taken from. */
export function moulding(m: MeshBuilder, mat: string, prof: V2[], x0: number, x1: number, tint = 1, v0 = 0.55, sink = 0) {
  const s = matInfo(mat).size, u0 = x0 / s + v0 * 7.3, u1 = u0 + (x1 - x0) / s; let v = v0;
  for (let i = 1; i < prof.length; i++) {
    const [a, b] = [prof[i - 1], prof[i]], e = Math.hypot(b[0] - a[0], b[1] - a[1]) / s;
    m.quad(mat, [x0, a[1], a[0]], [x1, a[1], a[0] + sink], [x1, b[1], b[0] + sink], [x0, b[1], b[0]], { uv: [[u0, v], [u1, v], [u1, v + e], [u0, v + e]], tint }); v += e;
  }
  const end = [...prof, [0, prof[0][1]] as V2]; m.poly(mat, end.map(([z, y]) => [x1, y, z + sink] as V3).reverse(), { tint: tint * 0.7 }); m.poly(mat, end.map(([z, y]) => [x0, y, z] as V3), { tint: tint * 0.7 });
}
/** Head of a slotted screw on a surface at z, looking along +z. */
export function screw(m: MeshBuilder, x: number, y: number, z: number, r: number, turn: number, tint = 0.8) {
  m.at([x, y, z], [Math.PI / 2, 0, 0], () => MeshBuilder.prototype.lathe.call(m, SCREW, [[r, 0], [r * 0.92, r * 0.28], [r * 0.55, r * 0.5], [0.0002, r * 0.56]], [0, 0, 0], { seg: 10, tint, tess: 99 })); // not refined any further: there are hundreds of them
  m.box(BLACK, [r * 1.7, r * 0.26, r * 0.1], [x, y, z + r * 0.55], { rot: [0, 0, turn], bevel: 0 });
}
const SKIRT: V2[] = [[0.0145, 0], [0.0145, 0.074], [0.0128, 0.081], [0.0092, 0.0865], [0.0062, 0.0895], [0.005, 0.095], [0, 0.0965]];
/** Painted boards of 2.4 to 3 m, screwed on; the joints have opened, one end stands off. */
const HIGH: V2[] = [[0.018, 0], [0.018, 0.088], [0.0168, 0.096], [0.0146, 0.104], [0.0115, 0.111], [0.0072, 0.118], [0, 0.123]], COVE: V2[] = [[0.034, 0], [0.024, 0.006], [0.015, 0.014], [0.0075, 0.025], [0.003, 0.037], [0, 0.042]];
/** Mortar smoothed into the corner of floor and wall, by hand and not evenly. */
export function cove(m: MeshBuilder, r: Rng, l: number, gaps: [number, number][]) { for (const [a, b] of free(l, gaps)) { const n = Math.max(1, Math.round((b - a) / 0.8)); let k = r.range(0.8, 1.15); for (let i = 0; i < n; i++) { const e = r.range(0.8, 1.15), x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n; for (let q = 1; q < COVE.length; q++) { const [u, v] = [COVE[q - 1], COVE[q]]; m.quad('concrete_stained', [x0, u[1] * k, u[0] * k], [x1, u[1] * e, u[0] * e], [x1, v[1] * e, v[0] * e], [x0, v[1] * k, v[0] * k], { tint: 0.9 }); } k = e; } } }
export function skirting(m: MeshBuilder, r: Rng, l: number, gaps: [number, number][], mat = PAINT, prof = SKIRT, k = 1) {
  for (const [a, b] of free(l, gaps)) {
    let x = a; while (x < b - 0.001) {
      let e = Math.min(b, x + r.range(2.4, 3)); if (b - e < 0.35) e = b; const off = e < b && r.next() < 0.3 ? 0.0035 : 0, tint = r.range(0.86, 1.02) * k;
      moulding(m, mat, prof, x + 0.0006, e - 0.0009, tint, r.range(0.55, 0.68), off); // an end that stands off throws a line at the joint
      for (let q = x + 0.09; q < e - 0.05; q += 0.62) { const p = q + r.range(-0.02, 0.02); m.at([p, 0.048, prof[0][0] + 0.0001 + off * (p - x) / (e - x)], [Math.PI / 2, 0, 0], () => m.lathe(mat, [[0.0052, 0], [0.0046, 0.0009], [0.0002, 0.0012]], [0, 0, 0], { seg: 8, tint: tint * 0.86 })); }
      x = e;
    }
  }
}
/** Two pipes one above the other held by a clamp: a strip on the wall, a stud and a split ring for each. y: middle of each pipe, z: how far off the wall, R: their radius. */
export function clamp(m: MeshBuilder, r: Rng, x: number, ys: number[], z: number, R: number) {
  const top = Math.max(...ys) + 0.062, low = Math.min(...ys) - 0.062, t = r.range(0.7, 0.95); m.box(STEEL, [0.034, top - low, 0.004], [x, (top + low) / 2, 0.002], { tint: t, bevel: 0.0008 }); for (const y of [top - 0.016, low + 0.016]) screw(m, x + r.range(-0.002, 0.002), y, 0.004, 0.0062, r.range(0, 3));
  for (const y of ys) {
    const o = R + 0.0032, w = 0.024; m.cyl(STEEL, 0.004, 0.004, Math.max(0.004, z - R), [x, y, (z - R) / 2], { rot: [Math.PI / 2, 0, 0], tint: t, seg: 6 });
    m.at([x, y, z], [0, 0, -Math.PI / 2], () => m.lathe(STEEL, [[R - 0.0005, -w / 2], [o - 0.0006, -w / 2], [o, -w / 2 + 0.0008], [o, w / 2 - 0.0008], [o - 0.0006, w / 2], [R - 0.0005, w / 2]], [0, 0, 0], { seg: 14, tint: t }));
    for (const s of [-1, 1]) { m.box(STEEL, [w, 0.0135, 0.0026], [x, y + s * (o + 0.0055), z + 0.0024], { tint: t, bevel: 0.0006 }); m.box(STEEL, [w, 0.0135, 0.0026], [x, y + s * (o + 0.0055), z - 0.0024], { tint: t * 0.9, bevel: 0.0006 }); m.cyl(SCREW, 0.0046, 0.0046, 0.0042, [x, y + s * (o + 0.006), z + 0.0058], { rot: [Math.PI / 2, 0, r.range(0, 1)], seg: 6, flat: true, tint: 0.7 }); }
  }
}
/** Pressed rosette where a pipe goes into a wall. The wall is z = 0. */
export const rosette = (m: MeshBuilder, x: number, y: number, R: number, tint = 0.8) => m.at([x, y, 0], [Math.PI / 2, 0, 0], () => m.lathe(STEEL, [[R * 1.95, 0], [R * 1.93, 0.0022], [R * 1.7, 0.0052], [R * 1.25, 0.0105], [R * 1.04, 0.0135], [R * 0.98, 0.0135]], [0, 0, 0], { seg: 16, tint }));
/** Surface conduit through these points, with bends, clips and a hair's breadth off the wall. */
export function conduit(m: MeshBuilder, pts: V3[], R: number, o: { tint?: number; clips?: number } = {}) {
  const P: V3[] = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], d1 = dir(b, a), d2 = dir(b, c), k = 0.045; for (let q = 0; q <= 5; q++) { const t = q / 5, u = (1 - t) * (1 - t), v = t * t; P.push([0, 1, 2].map((n) => b[n] + d1[n] * k * u + d2[n] * k * v) as V3); } } P.push(pts[pts.length - 1]);
  m.tube(CREAM, P, R, { seg: 10, tint: o.tint ?? 1.25 });
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = dir(a, b), n = Math.floor((L - 0.16) / (o.clips ?? 0.55)); if (Math.abs(d[2]) > 0.5 || L < 0.25) continue;
    for (let q = 0; q <= n; q++) { const t = 0.08 + (n ? q * (L - 0.16) / n : 0), x = a[0] + d[0] * t, y = a[1] + d[1] * t, up = Math.abs(d[1]) > 0.5; m.at([x, y, 0], [0, 0, up ? 0 : Math.PI / 2], () => { m.box(STEEL, [R * 2 + 0.003, 0.014, a[2] + R + 0.0014], [0, 0, (a[2] + R + 0.0014) / 2], { tint: 0.8, bevel: 0.0022 }); m.box(STEEL, [0.017, 0.014, 0.0014], [R + 0.0085, 0, 0.0007], { tint: 0.8, bevel: 0 }); screw(m, R + 0.0095, 0, 0.0014, 0.0034, q * 1.7 + x); }); } }
}
const dir = (a: V3, b: V3): V3 => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
/** Round junction box with a screwed lid. */
export const junction = (m: MeshBuilder, x: number, y: number, turn = 0.4) => { m.at([x, y, 0], [Math.PI / 2, 0, 0], () => m.lathe(CREAM, [[0.041, 0], [0.0405, 0.022], [0.0385, 0.0245], [0.0372, 0.0245], [0.0372, 0.0232], [0.034, 0.0262], [0.0002, 0.0274]], [0, 0, 0], { seg: 18, tint: 1.2 })); for (const s of [-1, 1]) screw(m, x + Math.cos(turn) * 0.024 * s, y + Math.sin(turn) * 0.024 * s, 0.0268, 0.0032, turn + s); };
/** Rocker switch as they were: a cream plate on a black back. The rocker is modelled, so no picture is needed. */
export function lightSwitch(m: MeshBuilder, x: number, y: number) { m.box(BLACK, [0.084, 0.084, 0.005], [x, y, 0.0025], { bevel: 0.002 }); m.box(CREAM, [0.08, 0.08, 0.01], [x, y, 0.01], { bevel: 0.0035, tint: 1.3 }); m.box(BLACK, [0.034, 0.046, 0.001], [x, y, 0.0151], { bevel: 0 }); m.box(CREAM, [0.031, 0.043, 0.008], [x, y, 0.0165], { rot: [0.1, 0, 0], bevel: 0.0018, tint: 1.15 }); }
/** Metal strip over the joint of two floors, worn bright in the middle. Along x, seen from above. */
export function threshold(m: MeshBuilder, x: number, z: number, w: number, turn: number) { m.at([x, 0, z], [0, turn * D, 0], () => { m.extrude(SCREW, [[-0.024, 0], [0.024, 0], [0.0215, 0.0026], [0.012, 0.0042], [-0.012, 0.0042], [-0.0215, 0.0026]], w, [0, 0, 0], { rot: [0, Math.PI / 2, 0], tint: 0.95 }); for (let i = 0; i < 5; i++) m.at([(i / 4 - 0.5) * (w - 0.08), 0.0034, i % 2 ? 0.0145 : -0.0145], [0, 0, 0], () => m.lathe(SCREW, [[0.004, 0], [0.0034, 0.0009], [0.0002, 0.0012]], [0, 0, 0], { seg: 8, tint: 0.6 })); }); }
/** Pressed frame round a hole in the ceiling (y), with its screws. Looked at from below. */
export function ceilingFrame(m: MeshBuilder, r: Rng, x0: number, z0: number, x1: number, z1: number, y: number, w = 0.036) {
  const t = 0.0032, sides: [V3, number, number][] = [[[x0, y, z1], 0, x1 - x0], [[x1, y, z1], 90, z1 - z0], [[x1, y, z0], 180, x1 - x0], [[x0, y, z0], 270, z1 - z0]];
  for (const [at, yaw, l] of sides) m.at(at, [0, yaw * D, 0], () => { // x along the edge, z away from the hole
    m.quad(RAIL, [0, -t, 0], [l, -t, 0], [l + w, -t, w], [-w, -t, w], { tint: 0.86 }); m.quad(RAIL, [-w, -t, w], [l + w, -t, w], [l + w, 0, w + 0.0006], [-w, 0, w + 0.0006], { tint: 0.32 }); m.quad(RAIL, [l, -t, 0], [0, -t, 0], [0, 0.001, 0], [l, 0.001, 0], { tint: 0.32 });
    const n = Math.max(2, Math.round(l / 0.3)); for (let i = 0; i < n; i++) m.at([(i + 0.5) * l / n + r.range(-0.006, 0.006), -t, w * 0.52], [Math.PI / 2, 0, 0], () => screw(m, 0, 0, 0, 0.0055, r.range(0, 3), 0.75));
  });
}
/** Pressed rails that carry the tiles, laid on the lines that the ceiling's picture has already (every 0.6 m), an angle along the walls. holes: where no rail may run. */
export function ceilingRails(m: MeshBuilder, x0: number, z0: number, x1: number, z1: number, y: number, holes: [number, number, number, number][], light = 1.15, edges = true) {
  const w = 0.012, h = 0.0045, rail = (ax: 0 | 1, c: number, a: number, b: number, d: number) => { let P: [number, number][] = [[a, b]]; for (const q of holes) { const [lo, hi, k0, k1] = ax ? [q[1], q[3], q[0], q[2]] : [q[0], q[2], q[1], q[3]]; if (c < k0 || c > k1) continue; P = P.flatMap(([s, e]) => (hi <= s || lo >= e ? [[s, e]] : [[s, lo], [hi, e]].filter(([u, v]) => v - u > 0.01)) as [number, number][]); } for (const [s, e] of P) m.box(RAIL, ax ? [w * 2, d, e - s] : [e - s, d, w * 2], ax ? [c, y - d / 2, (s + e) / 2] : [(s + e) / 2, y - d / 2, c], { bevel: 0.0008, tint: light * 1.14, skip: 'py' }); };
  for (let z = Math.ceil(z0 / 0.6 + 0.05) * 0.6; z < z1 - 0.03; z += 0.6) rail(0, z, x0, x1, h); for (let x = Math.ceil(x0 / 0.6 + 0.05) * 0.6; x < x1 - 0.03; x += 0.6) rail(1, x, z0, z1, h - 0.0012);
  if (!edges) return; const a = 0.02; m.box(RAIL, [x1 - x0, 0.003, a], [(x0 + x1) / 2, y - 0.0015, z0 + a / 2], { bevel: 0, tint: light }); m.box(RAIL, [x1 - x0, 0.003, a], [(x0 + x1) / 2, y - 0.0015, z1 - a / 2], { bevel: 0, tint: light }); m.box(RAIL, [a, 0.003, z1 - z0], [x0 + a / 2, y - 0.0015, (z0 + z1) / 2], { bevel: 0, tint: light }); m.box(RAIL, [a, 0.003, z1 - z0], [x1 - a / 2, y - 0.0015, (z0 + z1) / 2], { bevel: 0, tint: light });
}
/** A tile that took water and hangs through between its rails. */
function saggingTile(m: MeshBuilder, x: number, z: number, y: number, by: number) {
  const n = 8, s = matInfo('ceiling_tile_b').size, P = (i: number, k: number): V3 => { const u = i / n, v = k / n; return [x + 0.014 + u * 0.572, y - 0.0008 - by * 16 * u * (1 - u) * v * (1 - v) * (0.8 + 0.4 * u), z + 0.014 + v * 0.572]; }, U = (p: V3): V2 => [p[0] / s, -p[2] / s];
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const q = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)]; m.quad('ceiling_tile_b', q[0], q[1], q[2], q[3], { uv: q.map(U) as [V2, V2, V2, V2], tint: 0.94 }); }
}

/** What joins a radiator to the house: the feed goes on down into the floor, the return comes up at the other end; above it the grey plume that warm air leaves. x, z and yaw of the radiator, 1 m wide, its foot 10 cm over the floor y, its wall 2 cm behind it. */
export function radiatorPipes(m: MeshBuilder, x: number, y: number, z: number, yaw: number) {
  m.at([x, y, z], [0, yaw * D, 0], () => {
    const X = 0.534, Z = 0.08, t = { tint: 0.86 }, foot = (u: number) => m.lathe('enamel_white', [[0.0076, 0], [0.021, 0], [0.021, 0.0025], [0.017, 0.0055], [0.0076, 0.007]], [u, 0.0004, Z], { seg: 16, tint: 0.86 });
    m.cyl('enamel_white', 0.0076, 0.0076, 0.104, [X, 0.052, Z], { seg: 12, ...t }); foot(X); foot(-X);
    m.tube('enamel_white', [[-X, 0, Z], [-X, 0.226, Z], [-X + 0.0051, 0.245, Z], [-X + 0.019, 0.2589, Z], [-X + 0.036, 0.264, Z], [-X + 0.05, 0.264, Z]], 0.0076, { seg: 12, ...t }); m.cyl(SCREW, 0.0125, 0.0125, 0.017, [-X + 0.038, 0.264, Z], { rot: [0, 0, Math.PI / 2], seg: 6, flat: true, tint: 0.75 }); m.cyl(SCREW, 0.0118, 0.0118, 0.015, [-X, 0.215, Z], { seg: 6, flat: true, tint: 0.75 });
    mark(m, 'hands', 0.04, 1.12, 1.02, 0.62, true, 1, 0, -0.0185);
  });
}
/** The picture of the ceiling has the same water stain on every fourth tile. Clean tiles, cut from its clean half, are laid over most of them; where the rain really came in, the stain stays. holes as in ceilingRails. */
function freshTiles(m: MeshBuilder, r: Rng, v: { min: V3; max: V3 }, keep: number, holes: [number, number, number, number][] = []) {
  const s = matInfo('ceiling_tile_b').size, g = s / 2, y = v.max[1] - 0.0006, n = 3;
  for (let i = Math.floor(v.min[0] / s); i * s < v.max[0]; i++) for (let k = Math.floor(v.min[2] / s); k * s < v.max[2]; k++) {
    const x0 = Math.max(v.min[0], i * s + 0.012), x1 = Math.min(v.max[0], i * s + g - 0.012), z0 = Math.max(v.min[2], k * s + g + 0.012), z1 = Math.min(v.max[2], (k + 1) * s - 0.012), stays = r.next() < keep, du = r.next() < 0.5 ? g : 0;
    if (x1 - x0 < 0.02 || z1 - z0 < 0.02 || stays || holes.some((h) => h[0] < x1 && h[2] > x0 && h[1] < z1 && h[3] > z0)) continue;
    const P = (a: number, c: number): V3 => [x0 + (x1 - x0) * a / n, y, z0 + (z1 - z0) * c / n], U = (q: V3): V2 => [(q[0] + g) / s, -(q[2] + du) / s];
    for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) { const q = [P(a, c), P(a + 1, c), P(a + 1, c + 1), P(a, c + 1)]; m.quad('ceiling_tile_b', q[0], q[1], q[2], q[3], { uv: q.map(U) as [V2, V2, V2, V2] }); }
  }
}
/** Fields of room_marks (tools/hd-arch/marks.py), in points of 1024: x, y from the top, width, height. */
const F = { edge: [0, 0, 1024, 192], track: [0, 192, 1024, 256], heels: [0, 448, 512, 512], hands: [512, 448, 256, 256], chips: [512, 704, 256, 256], run: [768, 448, 256, 512], kicks: [0, 960, 1024, 64] } as const;
/** A mark on the wall z = 0: middle x, y, size. flip: mirrored, so that two of a kind do not look alike. In a frame turned by -90 degrees round x it lies on the floor. */
export function mark(m: MeshBuilder, f: keyof typeof F, x: number, y: number, w: number, h: number, flip = false, turns = 1, u = 0, z = 0.0012) {
  const [a, b, c, d] = F[f], u0 = (a + 1.5) / 1024, u1 = (a + c - 1.5) / 1024, long = c === 1024, A = long ? u : flip ? u1 : u0, B = long ? u + turns : flip ? u0 : u1, v0 = 1 - (b + d - 1.5) / 1024, v1 = 1 - (b + 1.5) / 1024;
  m.quad('room_marks#blend', [x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], { uv: [[A, v0], [B, v0], [B, v1], [A, v1]] });
}
/** Fields of wall_falls (tools/hd-textures/falls_hd.py), in points of 2048 for 2 m: x, y from the top, width, height. corner is open at its left edge, leak at the top, foot at the bottom. */
export const FALLS = { corner: [0, 0, 512, 1024], pipe: [512, 0, 512, 1024], leak: [1024, 0, 1024, 512], brick: [1024, 512, 512, 512], lath: [1536, 512, 512, 512], small_a: [0, 1024, 256, 512], small_b: [256, 1024, 256, 512], small_c: [512, 1024, 256, 512], small_d: [768, 1024, 256, 512], crack: [1024, 1024, 1024, 512], foot_a: [0, 1536, 1024, 512], foot_b: [1024, 1536, 1024, 512] } as const;
/** A piece of plaster that has come off the wall z = 0, at its true size times k. x, y: its middle. */
export function fall(m: MeshBuilder, f: keyof typeof FALLS, x: number, y: number, k = 1, flip = false, tint = 1) {
  const [a, b, c, d] = FALLS[f], N = 2048, u0 = (a + 1) / N, u1 = (a + c - 1) / N, A = flip ? u1 : u0, B = flip ? u0 : u1, v0 = 1 - (b + d - 1) / N, v1 = 1 - (b + 1) / N, w = c / 2048 * k, h = d / 2048 * k, z = 0.0009;
  m.quad('wall_falls#blend', [x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], { uv: [[A, v0], [B, v0], [B, v1], [A, v1]], tint });
}
/** On the floor: x along, y away from the viewer who stands at the wall's right angle. */
export const lying = (m: MeshBuilder, at: V3, yaw: number, fn: () => void) => m.at(at, [0, yaw * D, 0], () => m.at([0, 0, 0], [-Math.PI / 2, 0, 0], fn));
/** Walls painted in two colours start at the floor of their own room and end under its ceiling: the picture is 2.6 m high and repeated from the height 0, which put a green strip under every ceiling and, on the mound, the cream at the bottom. */
function twoTone(b: LevelBuilder) {
  for (const f of b.faces) { if (!f.mat.startsWith('military_wall_two_tone') || Math.abs(f.n[1]) > 0.5) continue; const v = b.volAt([0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3); if (!v) continue; const h = Math.max(2.6, v.max[1] - v.min[1] + 0.02), P = [f.a, f.b, f.c, f.d]; f.uv = f.uv.map((q, k) => [q[0], (P[k][1] - v.min[1]) / h]) as typeof f.uv; }
}
export interface Room { min: V3; max: V3 }
/** The four walls of a room, each with a way to turn a place in the level into the place along it. */
export const walls = (v: Room): (Wall & { u: (p: V3) => number; plane: number; ax: 0 | 2; up: 1 | -1 })[] => [
  { at: [v.min[0], v.min[1], v.min[2]], yaw: 0, l: v.max[0] - v.min[0], u: (p) => p[0] - v.min[0], plane: v.min[2], ax: 2, up: 1 }, { at: [v.max[0], v.min[1], v.max[2]], yaw: 180, l: v.max[0] - v.min[0], u: (p) => v.max[0] - p[0], plane: v.max[2], ax: 2, up: -1 },
  { at: [v.min[0], v.min[1], v.max[2]], yaw: 90, l: v.max[2] - v.min[2], u: (p) => v.max[2] - p[2], plane: v.min[0], ax: 0, up: -1 }, { at: [v.max[0], v.min[1], v.min[2]], yaw: -90, l: v.max[2] - v.min[2], u: (p) => p[2] - v.min[2], plane: v.max[0], ax: 0, up: 1 }];
/** Boards round a window and a sill, seen from the room. x: middle, y: foot of the opening, wall z = 0, the frame of the glass 12 cm behind it. */
export function windowTrim(m: MeshBuilder, x: number, y: number, w: number, h: number, mat: string, tint: number) {
  const t = 0.015, b = 0.07, o = { bevel: 0.003, tint }; m.box(mat, [w + 2 * b, b, t], [x, y + h + b / 2, t / 2], o); for (const s of [-1, 1]) m.box(mat, [b, h, t], [x + s * (w / 2 + b / 2), y + h / 2, t / 2], { ...o, tint: tint * (0.96 + 0.03 * s) });
  m.box(mat, [w - 0.004, 0.026, 0.121], [x, y + 0.013, -0.0605], o); m.box(mat, [w + 2 * b + 0.05, 0.026, 0.044], [x, y + 0.013, 0.022], { bevel: 0.008, tint }); m.box(mat, [w + 2 * b, 0.045, 0.012], [x, y - 0.0235, 0.006], { ...o, tint: tint * 0.92 });
}
type Finish = 'paint' | 'wood' | 'cove';
/** What every room has: the foot of its walls, dirt along it, and at each door the traces of hands, boots and trolleys. sw: the doors beside which the light switch is. */
export function room(b: LevelBuilder, m: MeshBuilder, r: Rng, v: Room, f: Finish, o: { sw?: string[]; dirt?: number; win?: [number, number, number, number, number][]; /** openings without a door: x, y, z, width */ open?: [number, number, number, number][]; frame?: [string, number]; damp?: boolean } = {}) {
  for (const w of walls(v)) {
    const D0 = b.doors.filter((d) => (d.axis === 'x') === (w.ax === 2) && Math.abs(d.pos[w.ax] - w.plane) < 0.3 && Math.abs(d.pos[1] - v.min[1]) < 0.1 && w.u(d.pos) > 0 && w.u(d.pos) < w.l), gaps = [...D0.map((d) => [w.u(d.pos) - d.w / 2 - 0.088, w.u(d.pos) + d.w / 2 + 0.088] as [number, number]), ...(o.open ?? []).filter((q) => Math.abs(q[w.ax] - w.plane) < 0.3 && w.u([q[0], q[1], q[2]]) > 0 && w.u([q[0], q[1], q[2]]) < w.l).map((q) => { const u = w.u([q[0], q[1], q[2]]); return [u - q[3] / 2 - 0.004, u + q[3] / 2 + 0.004] as [number, number]; })].sort((a, c) => a[0] - c[0]);
    on(m, w, () => {
      if (f === 'cove') cove(m, r, w.l, gaps); else if (f === 'wood') skirting(m, r, w.l, gaps, 'desk_wood_b', HIGH, 0.52); else skirting(m, r, w.l, gaps);
      for (const d of D0) {
        const u = w.u(d.pos), s = w.up * (d.hinge === 'lo' ? 1 : -1), e = d.w / 2 + 0.07, q = r.next() < 0.5, on = (x: number, k: number) => x - k / 2 > 0.01 && x + k / 2 < w.l - 0.01, put = (k: keyof typeof F, x: number, y: number, a: number, c: number, fl = q) => { if (on(x, a)) mark(m, k, x, y, a, c, fl); };
        put('hands', u + s * (e + 0.17), 1.14, 0.32, 0.5); put('hands', u - s * (e + 0.16), 1.3, 0.3, 0.42, !q); put('chips', u + s * (e + 0.1), 0.3 + r.range(0, 0.5), 0.18, 0.24);
        if (o.sw?.includes(d.id)) { const x = u + s * (e + 0.16), top = v.max[1] - v.min[1]; junction(m, x, top - 0.12, r.range(0, 1)); conduit(m, [[x, top - 0.16, 0.0085], [x, 1.545, 0.0085]], 0.0075); lightSwitch(m, x, 1.5); put('hands', x, 1.42, 0.3, 0.36, q); }
      }
      for (const [x, y, z, a, h] of o.win ?? []) if (Math.abs((w.ax ? z : x) - w.plane) < 0.3 && w.u([x, y, z]) > 0 && w.u([x, y, z]) < w.l) { const u = w.u([x, y, z]); windowTrim(m, u, y - v.min[1], a, h, ...(o.frame ?? ['enamel_white', 0.82])); if (o.damp !== false) mark(m, 'run', u + (r.next() < 0.5 ? -1 : 1) * (a / 2 + 0.03), y - v.min[1] - 0.05 - 0.36, 0.42, 0.72, r.next() < 0.5, 1, 0, 0.0016); }
    });
    const k = o.dirt ?? 0.26, z = f === 'cove' ? 0.02 : 0.015; lying(m, w.at, w.yaw, () => { for (const [s, e] of free(w.l, gaps)) m.at([(s + e) / 2, -z - k / 2, 0], [0, 0, Math.PI], () => mark(m, 'edge', 0, 0, e - s, k, false, (e - s) / 1.7, s * 0.37, 0.0018)); for (const d of D0) { const u = w.u(d.pos); m.at([u + r.range(-0.1, 0.1), -0.62, 0.0003], [0, 0, r.range(0, 6)], () => mark(m, 'heels', 0, 0, 0.8, 0.8, r.next() < 0.5)); } });
  }
}
/** Escape plan behind glass in a black frame: the real rooms of the house, seen as the reader stands (what is before him is up). x, y: its middle; here: where it hangs; right: which way of the level's x is to his right. */
export function escapePlan(m: MeshBuilder, x: number, y: number, rooms: Room[], doors: [number, number, 'x' | 'z'][], here: [number, number], out: [number, number], right: 1 | -1) {
  const W = 0.46, H = 0.36, lo = [Math.min(...rooms.map((v) => v.min[0])), Math.min(...rooms.map((v) => v.min[2]))], hi = [Math.max(...rooms.map((v) => v.max[0])), Math.max(...rooms.map((v) => v.max[2]))], k = Math.min(0.40 / (hi[0] - lo[0]), 0.20 / (hi[1] - lo[1])), X = (u: number) => right * (u - (lo[0] + hi[0]) / 2) * k, Y = (v: number) => (right > 0 ? -1 : 1) * (v - (lo[1] + hi[1]) / 2) * k + 0.012;
  m.at([x, y, 0], [0, 0, 0.006], () => {
    m.box('enamel_white', [W, H, 0.006], [0, 0, 0.004], { bevel: 0, tint: 1.1 }); for (const s of [-1, 1]) { m.box(BLACK, [W + 0.032, 0.016, 0.018], [0, s * (H / 2 + 0.008), 0.009], { bevel: 0.003, tint: 1.1 }); m.box(BLACK, [0.016, H, 0.018], [s * (W / 2 + 0.008), 0, 0.009], { bevel: 0.003, tint: 1.1 }); }
    const f = (mat: string, a: number, b: number, c: number, d: number, z: number, tint = 1) => m.quad(mat, [Math.min(a, c), Math.min(b, d), z], [Math.max(a, c), Math.min(b, d), z], [Math.max(a, c), Math.max(b, d), z], [Math.min(a, c), Math.max(b, d), z], { tint }), t = 0.0011;
    f(PAINT, -W / 2 + 0.02, H / 2 - 0.052, W / 2 - 0.02, H / 2 - 0.02, 0.0076, 1.5); f('enamel_white', -0.12, H / 2 - 0.039, 0.12, H / 2 - 0.033, 0.0082, 1.1);
    for (const v of rooms) { const a = X(v.min[0]), c = X(v.max[0]), b = Y(v.min[2]), d = Y(v.max[2]); for (const e of [b, d]) f(BLACK, a, e - t, c, e + t, 0.0076); for (const e of [a, c]) f(BLACK, e - t, b, e + t, d, 0.0078); }
    for (const [u, v, ax] of doors) { const g = 0.45 * k, w = 0.0034; f('enamel_white', X(u) - (ax === 'x' ? g : w), Y(v) - (ax === 'x' ? w : g), X(u) + (ax === 'x' ? g : w), Y(v) + (ax === 'x' ? w : g), 0.0082, 1.1); }
    const [hx, hy, ox] = [X(here[0]), Y(here[1]), X(out[0])], s = Math.sign(ox - hx); f(PAINT, hx - 0.0045, hy - 0.0045, hx + 0.0045, hy + 0.0045, 0.0086, 1.6); f(PAINT, hx, hy - 0.0011, ox - s * 0.012, hy + 0.0011, 0.0084, 1.6); // where he stands, and the way out
    for (let i = 0; i < 4; i++) f(PAINT, ox - s * (0.013 - i * 0.003), hy - 0.006 + i * 0.0016, ox - s * (0.010 - i * 0.003), hy + 0.006 - i * 0.0016, 0.0086, 1.6);
    for (const c of [-1, 1]) m.quad('paper_form', [c * 0.11 - 0.095, -H / 2 + 0.018, 0.0076], [c * 0.11 + 0.095, -H / 2 + 0.018, 0.0076], [c * 0.11 + 0.095, -H / 2 + 0.07, 0.0076], [c * 0.11 - 0.095, -H / 2 + 0.07, 0.0076], { uv: [[0.05, 0.4], [0.95, 0.4], [0.95, 0.58], [0.05, 0.58]] });
  });
}
/** Fuse box of sheet steel: a door with a turned edge, two hinges, a square lock, and the pipes that feed it. */
export function fuseBox(m: MeshBuilder, x: number, y: number, top: number) {
  const W = 0.36, H = 0.48, d = 0.075, M = 'painted_metal_grey'; m.box(M, [W, H, d], [x, y, d / 2], { bevel: 0.004, tint: 1.1 }); m.box(M, [W - 0.016, H - 0.016, 0.012], [x, y, d + 0.0065], { bevel: 0.0035, tint: 1.18 });
  for (const s of [-1, 1]) m.cyl(SCREW, 0.0052, 0.0052, 0.05, [x - W / 2 + 0.004, y + s * 0.15, d + 0.006], { seg: 10, tint: 0.7 }); m.cyl(SCREW, 0.013, 0.013, 0.006, [x + W / 2 - 0.045, y, d + 0.0155], { rot: [Math.PI / 2, 0, 0], seg: 18, tint: 0.8 }); m.box(BLACK, [0.008, 0.008, 0.001], [x + W / 2 - 0.045, y, d + 0.019], { bevel: 0 });
  for (const u of [-0.07, 0.07]) { conduit(m, [[x + u, y + H / 2, 0.0125], [x + u, top, 0.0125]], 0.0105); m.cyl(SCREW, 0.0165, 0.0165, 0.012, [x + u, y + H / 2 + 0.006, 0.0165], { seg: 6, flat: true, tint: 0.7 }); }
  mark(m, 'hands', x + W / 2 - 0.05, y - 0.02, 0.26, 0.32, true, 1, 0, d + 0.0132);
}
/** Paper on a wall: the whole picture, a little crooked, its edges off the plaster, held by four pins. */
export function sheet(m: MeshBuilder, mat: string, x: number, y: number, w: number, h: number, tilt: number, lift = 0.006) {
  const n = 6, P = (i: number, k: number): V3 => { const u = i / n, v = k / n; return [(u - 0.5) * w, (v - 0.5) * h, 0.0015 + lift * (Math.pow(Math.abs(2 * u - 1), 3) * (0.5 + 0.5 * Math.cos(v * 9)) + Math.pow(1 - v, 4) * 0.6)]; };
  m.at([x, y, 0], [0, 0, tilt], () => { for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) m.quad(mat, P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), { uv: [[i / n, k / n], [(i + 1) / n, k / n], [(i + 1) / n, (k + 1) / n], [i / n, (k + 1) / n]], tint: 0.92 }); for (const a of [-1, 1]) for (const c of [-1, 1]) m.cyl(SCREW, 0.0042, 0.0046, 0.003, [a * (w / 2 - 0.018), c * (h / 2 - 0.018), 0.0062], { rot: [Math.PI / 2, 0, 0], seg: 8, tint: 0.8 }); });
}
/** A strip under every leaf. */
export const strips = (b: LevelBuilder, m: MeshBuilder, ids: string[]) => { for (const d of b.doors) if (ids.includes(d.id)) m.at([0, d.pos[1], 0], [0, 0, 0], () => threshold(m, d.pos[0], d.pos[2], d.w - 0.004, d.axis === 'x' ? 0 : 90)); };
const DOOR = 0.548;
const gap = (x: number): [number, number] => [x - DOOR, x + DOOR];
export function thunder(b: LevelBuilder, m: MeshBuilder) {
  const r = new Rng(77), x0 = 39.95, x1 = 59.7, z0 = 10.9, z1 = 12.6, H = 2.8;
  // -- corridor. A: the side of store and equipment, B: the side of canteen, clerk and Orlov
  const A: Wall = { at: [x0, 0, z0], yaw: 0, l: x1 - x0 }, B: Wall = { at: [x1, 0, z1], yaw: 180, l: x1 - x0 }, W: Wall = { at: [x0, 0, z1], yaw: 90, l: z1 - z0 }, E: Wall = { at: [x1, 0, z0], yaw: -90, l: z1 - z0 }, a = (x: number) => x - x0, q = (x: number) => x1 - x;
  on(m, A, () => {
    skirting(m, r, A.l, [gap(a(41.4)), gap(a(54.4))]);
    for (let x = 0.55; x < A.l - 0.2; x += 1.82) clamp(m, r, x + r.range(-0.05, 0.05), [2.6, 2.45], 0.08, 0.035);
    // the switch by the store, fed from the box above the door
    junction(m, a(42.16), 2.3); conduit(m, [[a(42.16), 2.26, 0.0085], [a(42.16), 1.545, 0.0085]], 0.0075); lightSwitch(m, a(42.16), 1.5);
  });
  for (const x of [x1]) m.tube('pipe_b', [[59.59, 2.6, z0 + 0.08], [x, 2.6, z0 + 0.08]], 0.035, { seg: 24 }), m.tube('pipe_b', [[59.59, 2.45, z0 + 0.08], [x, 2.45, z0 + 0.08]], 0.035, { seg: 24 }), m.tube('pipe_b', [[x0, 2.6, z0 + 0.08], [40.01, 2.6, z0 + 0.08]], 0.035, { seg: 24 }), m.tube('pipe_b', [[x0, 2.45, z0 + 0.08], [40.01, 2.45, z0 + 0.08]], 0.035, { seg: 24 });
  on(m, W, () => { skirting(m, r, W.l, [gap(z1 - 11.75)]); for (const y of [2.6, 2.45]) rosette(m, W.l - 0.08, y, 0.035); });
  on(m, E, () => { skirting(m, r, E.l, [gap(11.75 - z0)]); for (const y of [2.6, 2.45]) rosette(m, 0.08, y, 0.035); });
  on(m, B, () => {
    skirting(m, r, B.l, [gap(q(42)), gap(q(49.2)), gap(q(57.6))]);
    // supply for the lamps along the top of the wall, a box above every branch
    const y = 2.62, box = [q(56.4), q(49.96), q(42.6)]; let last = 0.12; for (const x of [...box, B.l - 0.12]) { conduit(m, [[last, y, 0.0105], [x - (x < B.l - 0.2 ? 0.038 : 0), y, 0.0105]], 0.0085); last = x + 0.038; } box.forEach((x, i) => junction(m, x, y, i * 0.9));
    conduit(m, [[q(49.96), y - 0.038, 0.0085], [q(49.96), 1.545, 0.0085]], 0.0075); lightSwitch(m, q(49.96), 1.5);
  });
  // from the boxes over the ceiling to both lamps
  for (const x of [42.6, 56.4]) { on(m, B, () => conduit(m, [[q(x), 2.658, 0.0085], [q(x), H, 0.0085]], 0.0075)); m.tube(CREAM, [[x, H - 0.0105, z1 - 0.004], [x, H - 0.0105, 11.9]], 0.0075, { seg: 10, tint: 1.25 }); for (const z of [12.42, 12.1]) m.box(STEEL, [0.044, 0.0195, 0.014], [x, H - 0.00975, z], { bevel: 0.0022, tint: 0.8 }); }
  // -- what people leave: the way down the middle, dirt where the mop does not reach, heels at the doors, hands and shoulders beside them, water from the pipes
  lying(m, [x0, 0, 11.75], 0, () => { mark(m, 'track', (x1 - x0) / 2, 0, x1 - x0, 1.02, false, (x1 - x0) / 3.1); for (const [x, y, s, t] of [[1.9, -0.25, 0.9, 0], [2.4, 0.3, 0.8, 1], [9.1, -0.35, 0.85, 1], [14.3, 0.3, 0.95, 0], [17.7, -0.3, 0.9, 0], [19.2, 0, 0.8, 1], [6.2, 0.1, 1.1, 1], [11.9, 0, 1.2, 0]] as const) m.at([x, y, 0.0003], [0, 0, x * 2.3], () => mark(m, 'heels', 0, 0, s, s, !!t)); });
  for (const [w, gaps] of [[A, [gap(a(41.4)), gap(a(54.4))]], [B, [gap(q(42)), gap(q(49.2)), gap(q(57.6))]]] as [Wall, [number, number][]][]) for (const [s, e] of free(w.l, gaps)) lying(m, [w.at[0], 0, w.at[2]], w.yaw, () => m.at([(s + e) / 2, -0.014 - 0.13, 0], [0, 0, Math.PI], () => mark(m, 'edge', 0, 0, e - s, 0.26, false, (e - s) / 1.7, s * 0.37, 0.0018))); // turned round, so that the thick side lies at the skirting
  const wall = (w: Wall, l: [keyof typeof F, number, number, number, number, boolean?][]) => on(m, w, () => { for (const [f, x, y, sx, sy, flip] of l) mark(m, f, x, y, sx, sy, flip, f === 'kicks' ? sx / 1.6 : 1, x * 0.31); });
  wall(A, [['hands', a(42.16), 1.42, 0.34, 0.42], ['hands', a(40.7), 1.12, 0.36, 0.5, true], ['hands', a(53.7), 1.1, 0.32, 0.46], ['hands', a(55.12), 1.25, 0.4, 0.5, true], ['chips', a(42.04), 0.62, 0.22, 0.3], ['chips', a(53.76), 0.34, 0.2, 0.24, true], ['chips', a(45.1), 0.56, 0.26, 0.2], ['run', a(47.2), 1.98, 0.36, 0.86], ['run', a(52.3), 2.06, 0.26, 0.7, true], ['kicks', a(45.2), 0.24, 3.4, 0.2], ['kicks', a(51.2), 0.21, 4.2, 0.16]]);
  wall(B, [['hands', q(49.96), 1.4, 0.36, 0.44], ['hands', q(48.5), 1.14, 0.34, 0.5, true], ['hands', q(56.88), 1.12, 0.36, 0.5], ['hands', q(42.72), 1.2, 0.36, 0.46], ['chips', q(48.56), 0.5, 0.2, 0.28, true], ['chips', q(56.93), 0.8, 0.18, 0.26], ['chips', q(53.1), 0.42, 0.24, 0.18], ['kicks', q(53.4), 0.23, 4.6, 0.18], ['kicks', q(45.6), 0.22, 3.8, 0.16]]);
  ceilingRails(m, x0, z0, x1, z1, H, [[53.06, 11.26, 53.94, 12.14], [41.99, 11.59, 43.21, 11.91], [55.79, 11.59, 57.01, 11.91]]);
  ceilingFrame(m, r, 53.1, 11.3, 53.9, 12.1, H); saggingTile(m, 46.2, 11.4, H, 0.02); saggingTile(m, 51.0, 12, H, 0.009); saggingTile(m, 54.6, 11.4, H, 0.012);
  freshTiles(m, r, { min: [x0, 0, z0], max: [x1, H, z1] }, 0.2, [[53.06, 11.26, 53.94, 12.14]]);

  // -- on the walls: the way out, the fuses, a word from the political officer, who may go in
  { const N = ['barracks', 'drying', 'canteen', 'corridor', 'store', 'equipment', 'clerk', 'orlov'].map((n) => b.vols.find((v) => v.o.name === n)! as Room);
    on(m, B, () => { escapePlan(m, q(47.75), 1.56, N, b.doors.filter((d) => d.pos[0] > 32 && d.pos[2] > 5 && d.pos[2] < 18 && d.pos[1] === 0).map((d) => [d.pos[0], d.pos[2], d.axis]), [47.75, 12.35], [59.7, 11.75], -1); sheet(m, 'poster_a', q(54.7), 1.58, 0.6, 0.85, 0.008); });
    on(m, A, () => { fuseBox(m, a(51.6), 1.52, H); sheet(m, 'sign_restricted', a(55.36), 1.62, 0.3, 0.3, -0.004, 0); }); }
  // -- the other rooms of the house, and the hut on the mound
  strips(b, m, ['dry', 'bunk', 'bunk2', 'mess2', 'mess', 'clerk', 'orlov', 'inner', 'store', 'equip', 'equip2', 'east', 'hut']);
  const R = (n: string) => b.vols.find((v) => v.o.name === n)! as Room, sc = 'desk_wood_b';
  room(b, m, r, R('canteen'), 'paint', { sw: ['mess'], win: [[42, 1, 17.7, 1.7, 1.25], [45.4, 1, 17.7, 1.7, 1.25]] }); room(b, m, r, R('clerk'), 'paint', { sw: ['clerk'], win: [[50.4, 1, 17.7, 1.9, 1.25]] });
  room(b, m, r, R('orlov'), 'wood', { sw: ['orlov'], dirt: 0.14, damp: false, frame: [sc, 0.8], win: [[56.6, 0.95, 17.7, 2.2, 1.35], [59.7, 0.95, 15.6, 1.6, 1.35]] }); room(b, m, r, R('barracks'), 'paint', { sw: ['bunk'], win: [[34.4, 1.2, 5.3, 1.3, 1], [37.8, 1.2, 5.3, 1.3, 1], [32.3, 1.2, 9, 1.3, 1]] });
  room(b, m, r, R('drying'), 'cove', { sw: ['bunk'], dirt: 0.4, win: [[37.6, 1, 17.7, 1.4, 1.2]] }); room(b, m, r, R('store'), 'cove', { sw: ['store'], dirt: 0.4 }); room(b, m, r, R('equipment'), 'cove', { sw: ['equip'], dirt: 0.3 });
  const near = (x: number, y: number, z: number) => b.volAt([x, y, z])! as Room, way: [number, number, number, number][] = [[14.5, 2.2, 8.4, 1.3]], grey: [string, number] = ['enamel_white', 0.66];
  room(b, m, r, near(12, 3.4, 9), 'paint', { open: way, frame: grey, win: [[9.3, 3.5, 9.2, 1.5, 0.9], [11.6, 3.5, 13.7, 1.6, 0.9]] }); room(b, m, r, near(17, 3.4, 9), 'paint', { open: way, sw: ['hut'] });
  room(b, m, r, near(25.4, 1.4, 45.4), 'paint', { sw: ['booth'], damp: false, frame: grey, win: [[23.4, 1, 44.7, 1.8, 1.2], [25.4, 1, 43.4, 2.4, 1.2]] }); strips(b, m, ['booth']);
  { const v = near(25.4, 1.4, 45.4); ceilingRails(m, v.min[0], v.min[2], v.max[0], v.max[2], v.max[1], []); freshTiles(m, r, v, 0.3); }
  for (const n of ['canteen', 'clerk', 'orlov']) { const v = R(n); ceilingRails(m, v.min[0], v.min[2], v.max[0], v.max[2], H, n === 'orlov' ? [[55.91, 14.36, 56.89, 15.34]] : []); }
  ceilingFrame(m, r, 55.95, 14.4, 56.85, 15.3, H); ceilingFrame(m, r, 50, 7.5, 51, 8.5, H); saggingTile(m, 45.0, 15, H, 0.016); saggingTile(m, 49.8, 13.8, H, 0.01);
  freshTiles(m, r, R('canteen'), 0.16); freshTiles(m, r, R('clerk'), 0.12); // not in Orlov's office: so dark that the grid's bluer light on them would show
  radiatorPipes(m, 48.2, 0, 10.92, 0); radiatorPipes(m, 36.1, 0, 5.32, 0); radiatorPipes(m, 9.32, 2.2, 10.6, 90);
  // the store's two pipes go on into the walls and hang on clamps
  { const v = R('store'), [N, S, Wst, Est] = walls(v);
    for (const [mat, x, y, q] of [['pipe', 40.035, 2.55, 0.05], ['pipe_lagged', 47.3, 2.6, 0.08]] as const) { for (const [a, c] of [[v.min[2] - 0.02, 5.42], [10.58, v.max[2] + 0.02]]) m.cyl(mat, q * 0.99, q * 0.99, c - a, [x, y, (a + c) / 2], { rot: [Math.PI / 2, 0, 0], seg: 14 }); for (const w of [N, S]) on(m, w, () => rosette(m, w.u([x, y, 0]), y, q)); }
    on(m, Wst, () => { for (const z of [5.9, 7.6, 9.3]) clamp(m, r, Wst.u([0, 0, z]), [2.55], 0.085, 0.05); }); on(m, Est, () => { for (const z of [5.8, 7.5, 9.2, 10.3]) clamp(m, r, Est.u([0, 0, z]), [2.6], 0.2, 0.08); }); }
}
/** Leaves out what nobody can see: faces without area, and backs that look straight at the wall, floor or ceiling they lie on. Those would also read their light inside the wall and be drawn on their own. */
export function trim(b: LevelBuilder, m: MeshBuilder) {
  for (const p of m.parts.values()) {
    const keep: number[] = [], hid = (i: number) => { const n = [0, 1, 2].map((k) => p.nor[i * 3 + k]); return Math.max(...n.map(Math.abs)) > 0.95 && !b.volAt([0, 1, 2].map((k) => p.pos[i * 3 + k] + n[k] * 0.12) as V3); };
    for (let t = 0; t < p.idx.length; t += 3) { const q = [p.idx[t], p.idx[t + 1], p.idx[t + 2]], P = q.map((i) => [0, 1, 2].map((k) => p.pos[i * 3 + k])), u = P[1].map((x, k) => x - P[0][k]), v = P[2].map((x, k) => x - P[0][k]); if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-11 && !q.every(hid)) keep.push(...q); }
    p.idx = keep; const to = new Map<number, number>(), old = { pos: p.pos, nor: p.nor, uv: p.uv, tint: p.tint }; p.pos = []; p.nor = []; p.uv = []; p.tint = [];
    p.idx = keep.map((i) => { let j = to.get(i); if (j === undefined) { j = to.size; to.set(i, j); p.pos.push(old.pos[i * 3], old.pos[i * 3 + 1], old.pos[i * 3 + 2]); p.nor.push(old.nor[i * 3], old.nor[i * 3 + 1], old.nor[i * 3 + 2]); p.uv.push(old.uv[i * 2], old.uv[i * 2 + 1]); p.tint.push(old.tint[i]); } return j; });
  }
}
/** Called once, when the realistic level has been declared and before it is made. Adds parts only, never faces: the light map's layout comes from these. old: the classic level, for the furniture. */
export function rooms(mission: string, b: LevelBuilder, old: LevelBuilder = b): Kit | null { const t = tableOf(mission); if (!t) return null; if (mission !== 'm3_embassy') twoTone(b); grain(b); const m = new FineBuilder(), k = fitout(b, m, t, old); if (b.fronts) { dressFronts(m, b.fronts); dressStone(m, b.fronts); } trim(b, m); b.noshadow.add(m); return k; }
