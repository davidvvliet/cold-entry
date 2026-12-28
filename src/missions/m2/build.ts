import { bx, cy, rod, drumX, drumZ, torus, boulder, cables, diesel, hoistway, drum, fbm, grating, ladderGeo, rail, rad, ruts, steps, terrain, land, models, duckboard, tuft, vn, win, wire, soft, type B, type V2, type V3 } from './kit';
import { Rng } from '../../core/rng';
import { outsides } from './outside';
import { openMouth } from './trench';
import { props } from '../../props';
import { bags, blanket, fence, valveCabinet, searchlight } from './kit';
props.m2_cabinet = valveCabinet; props.m2_searchlight = searchlight; props.m2_blanket = blanket;
export const TOWER: V3 = [49, 6, 33], DISH: V3 = [13.4, 7.1, 9.9];

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A ragged tongue of one ground over another, along x or z, to break a straight seam. Lies in `noshadow`: a skin this thin must not black out the ground points under it in the bake. */
function ragged(b: B, mat: string, axis: 'x' | 'z', a0: number, a1: number, c: number, w = 0.9, seed = 1, y = 0.008) {
  const n = Math.max(6, Math.round((a1 - a0) / 0.24)), d = b.noshadow, end = (i: number) => Math.min(1, Math.min(i, n - i) / 5);
  // three sizes of noise: long tongues, hand-wide bites, single stones
  const e = (i: number, k: number) => 0.02 + end(i) * w * (0.1 + 1.15 * fbm(i * 0.19 + k * 40, seed * 9.1 + k) + 0.34 * (vn(i * 0.62 + k * 17, seed * 3.7) - 0.4) + 0.16 * (vn(i * 1.9 + k * 5, seed * 6.1) - 0.5));
  const at = (a: number, o: number): V3 => (axis === 'x' ? [a, y, c + o] : [c + o, y, a]), P = (i: number, k: number) => at(a0 + (a1 - a0) * i / n, (k ? 1 : -1) * Math.max(0.01, e(i, k)));
  if (d.fine) return scattered(b, mat, n, (i, k, x) => at(a0 + (a1 - a0) * i / n, (k ? 1 : -1) * (Math.max(0.01, e(i, k)) + x)), (i, k) => Math.max(0.01, e(i, k)), axis === 'x');
  for (let i = 0; i < n; i++) axis === 'x' ? d.quad(mat, P(i, 1), P(i + 1, 1), P(i + 1, 0), P(i, 0)) : d.quad(mat, P(i, 1), P(i, 0), P(i + 1, 0), P(i + 1, 1));
  // what was carried over the edge by boots and wheels: flat crumbs, fewer and smaller the further out
  for (let i = 3; i < n - 3; i++) for (const k of [0, 1]) { const h = vn(i * 3.7 + k * 9, seed * 2.3); if (h < 0.5) continue; const f = vn(i * 5.1, seed + k * 7), r = 0.035 + 0.11 * (1 - f) * h, o = (k ? 1 : -1) * (Math.max(0.01, e(i, k)) + r + 0.5 * f * w), a = a0 + (a1 - a0) * (i + f) / n, q = (g: number) => { const t = g / 5 * Math.PI * 2, u = r * (0.6 + 0.7 * vn(i + g * 1.7, seed + k)); return at(a + Math.cos(t) * u * 1.3, o + Math.sin(t) * u); }; for (let g = 1; g < 4; g++) axis === 'x' ? d.tri(mat, q(0), q(g + 1), q(g)) : d.tri(mat, q(0), q(g), q(g + 1)); }
}
/** The same tongue in the realistic picture: there its straight cuts and flat crumbs would look like scraps of paper. It thins out stone by stone instead (`#scree`: the tint says how thick it lies), a hand's breadth inside its edge to three hands outside. */
function scattered(b: B, mat: string, n: number, at: (i: number, k: number, out: number) => V3, wide: (i: number, k: number) => number, x: boolean) {
  const d = b.noshadow, m = mat + '#scree', full = 0.34, IN = 0.12, OUT = 0.34, rim = (i: number, k: number) => { const w = wide(i, k); return [-w, -Math.min(IN, w * 0.8), 0.06, OUT * Math.min(1, 0.25 + w * 2)]; }, T = [full, full, 0.13, 0];
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const p = rim(i, k), q = rim(i + 1, k); for (let r = 0; r < 3; r++) { const c = [at(i, k, p[r]), at(i, k, p[r + 1]), at(i + 1, k, q[r + 1]), at(i + 1, k, q[r])], t = [T[r], T[r + 1], T[r + 1], T[r]], turn = (k === 1) !== x; for (const [f, g, h] of [[0, 1, 2], [0, 2, 3]]) { const j = turn ? [f, h, g] : [f, g, h]; d.tri(m, c[j[0]], c[j[1]], c[j[2]]); const a = d.parts.get(m)!.tint, l = a.length; j.forEach((o, s) => { a[l - 3 + s] = t[o]; }); } } }
}
/** A chair somebody on a round sits in: he has to be able to walk back into it. */
function seat(b: B, name: string, x: number, y: number, z: number, yaw: number) { const n = b.detail.colliders.length; b.prop(name, x, y, z, yaw); b.detail.colliders.length = n; }
/** Old snow: a low rounded bank, dirty at the rim, breaking up into crumbs. */
function snowBank(b: B, x: number, z: number, r: number, y = 0) {
  const m = b.noshadow, n = 14, R = [1, 0.78, 0.4], H = [0, 0.07, 0.14], TI = [0.32, 0.55, 0.7], q = (i: number, k: number): V3 => { const a = (i % n) / n * Math.PI * 2, w = r * R[k] * (0.5 + 0.55 * vn(x * 1.7 + Math.cos(a) * 1.5, z * 1.7 + Math.sin(a) * 1.5) + (k ? 0.1 : 0.34) * vn(i % n * 1.7 + x, k * 3 + z)); return [x + Math.cos(a) * w * 1.35, y + 0.012 + H[k] * r + (k ? 0.03 * (vn(i * 0.9 + x, k + z) - 0.5) : 0), z - Math.sin(a) * w]; };
  for (let i = 0; i < n; i++) { for (let k = 1; k < 3; k++) m.quad('snow_dirty', q(i, k - 1), q(i + 1, k - 1), q(i + 1, k), q(i, k), { tint: (TI[k] + TI[k - 1]) / 2, tess: 9 }); m.tri('snow_dirty', [x, y + 0.012 + 0.155 * r, z], q(i, 2), q(i + 1, 2), { tint: 0.58 }); }
  for (let i = 0; i < 5; i++) { const a = vn(i * 3.1, x) * 12, d = r * (0.95 + 0.7 * vn(i, z * 3)), s = 0.05 + 0.11 * vn(i * 5, x + z); soft(m, 'snow_dirty', [s * 2.4, s * 0.7, s * 1.8], [x + Math.cos(a) * d * 1.25, y + 0.015, z + Math.sin(a) * d], { e: 0.9, seg: 6, rings: 3, tint: 0.42 }); }
}
/** Height of the ground in the cliff corner. */
export const cliffH = (x: number, z: number) => { const e = sm(0, 2.6, x - 44.2) * sm(0, 3, z - 35.4) * sm(0, 1.6, 67.6 - x) * (1 - sm(52.6, 54, z)); return 0.02 + e * (0.62 * fbm(x * 0.2, z * 0.2) + 0.1 * vn(x * 0.9, z * 0.9)); };
/** Rain water lying in a hollow: a ragged dark mirror. */
/** Along a flight of stairs in short pieces, so that what stops him follows the steps. */
const slope = (a: V3, c: V3, n = 6): V3[] => Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map((k) => a[k] + (c[k] - a[k]) * i / n) as V3);
function puddle(b: B, x: number, z: number, r: number, y = 0) { const m = b.detail, n = 11, p = (i: number): V3 => { const a = i / n * Math.PI * 2, k = r * (0.62 + 0.6 * vn(x + Math.cos(a) * 1.4, z + Math.sin(a) * 1.4)); return [x + Math.cos(a) * k * 1.25, y + 0.012, z - Math.sin(a) * k]; }; for (let i = 0; i < n; i++) m.tri('water_dark#blend#op0.5#spec1.0', [x, y + 0.012, z], p(i), p((i + 1) % n)); }
const MAINS = { group: 'mains' };
/** Light of a gooseneck lamp whose foot is on the wall at x, y, z; part.gooseneck draws it. */
function goose(b: B, id: string, x: number, y: number, z: number, yaw: number, o: { power: number; angle: number }) { const a = yaw * Math.PI / 180, X = x + Math.sin(a) * 0.75, Z = z + Math.cos(a) * 0.75; b.light({ id, type: 'spot', range: 15, pos: [X, y - 0.1, Z], dir: [0, -1, 0], color: [1, 0.76, 0.46], radius: 0.06, hitR: 0.28, fixture: { prop: 'bulb_bare', pos: [X, y + 0.04, Z], yaw, o: { drop: 0.05 } }, ...o, ...MAINS }); }

export function build(b: B) {
  b.exposure = 1.9; b.ambient = [0.0022, 0.003, 0.0045]; b.sky = [0.0135, 0.0185, 0.028]; b.density = 4; b.detail.tess = 0.9;
  ground(b); mound(b); hall(b); radioHouse(b); trench(b); tower(b); yard(b); gate(b); cliff(b); approach(b); storm(b); marks(b); outsides(b);
}

// ------------------------------------------------------------------------------------------------ ground
function ground(b: B) {
  const O = { sky: true, space: 'outdoor' as const, density: 3 }, W = { wall: 'none', ceil: 'none' };
  b.air(0, 0, 0, 68, 16, 46, { ...W, floor: 'mud_b#spec0.3' }, O); b.air(9, 0, 46, 44, 16, 50, { ...W, floor: 'mud_b#spec0.2' }, O); b.air(44, 0, 46, 68, 16, 56, { ...W, floor: 'mud_b#spec0.3' }, O);
  b.air(0, -1.2, 46, 9, 16, 57.6, { ...W, nz: 'concrete_stained', floor: 'none' }, O);
  // painted ground: the later patch owns the surface
  const patch = (x0: number, z0: number, x1: number, z1: number, m: string) => b.air(x0, 0, z0, x1, 3, z1, { ...W, floor: m }, O);
  patch(24, 19, 68, 34, 'asphalt_wet#spec0.5'); patch(28, 34, 44, 40, 'mud#spec0.25'); patch(0, 20, 9.4, 46, 'mud_b#spec0.2'); patch(28, 40, 44, 50, 'rock_c#spec0.15'); patch(44, 34, 68, 46, 'mud_b#spec0.3'); patch(60, 0, 68, 19, 'mud_b#spec0.3'); patch(28, 0, 60, 5, 'mud_b#spec0.2');
  ragged(b, 'mud_b#spec0.3', 'z', 19.2, 33.8, 24.1, 1.1, 3); ragged(b, 'gravel_b#spec0.25', 'x', 24.2, 60, 19.0, 0.55, 5, 0.01); ragged(b, 'mud#spec0.25', 'x', 28.2, 44.4, 34, 1.1, 8); ragged(b, 'gravel_b#spec0.25', 'x', 44, 67, 34.0, 1.1, 11, 0.03); ragged(b, 'mud_b#spec0.2', 'z', 34.6, 42, 44, 0.8, 13); ragged(b, 'rock_c#spec0.15', 'x', 28.4, 44, 40.2, 0.8, 17);
  // the cliff corner rolls and dips: shallow ground a man can lie down in. A trodden gravel path runs through scrub and wet mud towards the edge.
  const PATH: V2[] = [[53.5, 33], [54.4, 38.5], [52.4, 43], [54.2, 47.4], [56.4, 51], [56.8, 56]], onPath = (x: number, z: number, w: number) => { for (let i = 1; i < PATH.length; i++) { const [ax, az] = PATH[i - 1], [cx, cz] = PATH[i], t = Math.min(1, Math.max(0, ((x - ax) * (cx - ax) + (z - az) * (cz - az)) / ((cx - ax) ** 2 + (cz - az) ** 2))); if (Math.hypot(x - ax - (cx - ax) * t, z - az - (cz - az) * t) < w) return true; } return false; };
  const wild = (x: number, z: number) => { const f = fbm(x * 0.24 + 9, z * 0.24), g = fbm(x * 0.31 + 40, z * 0.31 + 7); return g > 0.6 ? 'rock_c#spec0.15' : f > 0.5 ? 'grass_dead' : f < 0.36 ? 'mud#spec0.45' : 'mud_b#spec0.3'; };
  terrain(b, steps(44.1, 67.6, 0.78), steps(34.6, 56, 0.78), cliffH, (x, z) => (onPath(x, z, 0.75 + 0.5 * vn(x, z)) || z < 35.4 + 1.2 * vn(x * 0.8, 3) ? 'gravel_b#spec0.25' : wild(x, z)), { solid: true, tint: (x, z) => 0.66 + 0.44 * vn(x * 0.6, z * 0.6) });
  // the rest of the open ground: thin skins of mud, scrub and gravel over the floor, open where the trench runs
  const hole = (x: number, z: number) => (x > 2.2 && x < 45.1 && z > 27 && z < 29) || (x > 9.1 && x < 11.3 && z > 18.4 && z < 28) || (x > 17.9 && x < 20.1 && z > 28 && z < 34.6) || (x > 42.9 && x < 45.1 && z > 17.6 && z < 28) || (x > 1.6 && x < 5 && z > 28 && z < 39.6);
  const skin = (x0: number, z0: number, x1: number, z1: number, mat: (x: number, z: number) => string | null) => terrain(b, steps(x0, x1, 0.8), steps(z0, z1, 0.8), (x, z) => 0.008 + 0.035 * vn(x * 1.1, z * 1.1), (x, z) => (hole(x, z) ? null : mat(x, z)), { solid: true, sight: false, tint: (x, z) => 0.66 + 0.44 * vn(x * 0.6, z * 0.6) });
  skin(0.5, 19.4, 9.7, 45.6, (x, z) => (x > 5.2 && x < 7.2 + vn(z, 2) ? 'gravel_b#spec0.25' : wild(x, z))); skin(0.6, 0.6, 5.9, 19.4, wild); skin(5.9, 0.6, 27, 3.9, wild); skin(24.4, 3.9, 31.6, 18.6, (x, z) => (Math.abs(z - 9.6) < 1 + vn(x, z) * 0.6 && x > 26 ? 'gravel_b#spec0.25' : wild(x, z)));
  skin(10, 19.4, 23.4, 33.8, (x, z) => { const g = Math.abs(z - 23.6) < 1.1 + 0.8 * vn(x, z), f = fbm(x * 0.24 + 2, z * 0.24 + 11); return g ? 'gravel_b#spec0.25' : f > 0.52 ? 'grass_dead' : f < 0.4 ? 'mud#spec0.45' : 'mud_b#spec0.3'; }); skin(28.2, 0.6, 60, 4.8, (x, z) => (Math.abs(z - 3.2) < 0.7 ? 'gravel_b#spec0.25' : wild(x, z))); skin(60.4, 0.6, 66.8, 19, (x, z) => (Math.abs(x - 62) < 1 && z > 5 ? 'gravel_b#spec0.25' : wild(x, z)));
  // wheels have been here
  ruts(b, [[24.6, 24.6], [20.5, 24], [15.6, 22.2], [12.4, 21.8]], 1.7, 0.03, 1); ruts(b, [[29.4, 34.2], [32.4, 36.2], [36, 37.2], [40.6, 37.3], [43.8, 35.6]], 1.7, 0.012, 2); ruts(b, [[23.6, 31.4], [21.6, 33.2]], 1.7, 0.03, 3); ruts(b, [[7.4, 21], [6.6, 26.6]], 1.6, 0.035, 4); ruts(b, [[7.0, 29.4], [6.4, 35], [6.8, 43.6]], 1.6, 0.035, 5);
  duckboard(b, [[9.2, 44.6], [7.9, 43.6], [7.6, 38.4], [6.4, 30]], 0.055); duckboard(b, [[30.9, 9.6], [27.9, 9.6]], 0.055); duckboard(b, [[30.9, 9.6], [30.8, 17.6]], 0.055); duckboard(b, [[60.5, 11.8], [62.2, 12.2], [62.6, 18.6]], 0.055); duckboard(b, [[33.6, 34.4], [33.6, 38]], 0.075);
  // cables laid over the ground in a hurry
  const cab = (r: number, ...p: V2[]) => { const o: V3[] = []; for (let i = 1; i < p.length; i++) { const n = Math.max(2, Math.round(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 1.1)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n, x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; o.push([x + (vn(x * 0.9, z * 0.9 + 3) - 0.5) * 0.5, 0.05, z + (vn(x * 0.9 + 8, z * 0.9) - 0.5) * 0.5]); } } b.detail.tube('plastic_black', o, r, { seg: 4 }); };
  cab(0.028, [28.1, 35], [34, 34.2], [42, 33], [47.4, 32.4]); cab(0.02, [28.1, 35.3], [34, 34.7], [41.6, 33.4], [46.2, 36.3]); cab(0.03, [60.2, 13.4], [63, 14.2]); cab(0.024, [60.2, 13.8], [62.2, 15.8], [63.2, 15]); cab(0.026, [24.4, 5.4], [28, 5.2], [31.8, 7.8]); cab(0.02, [24.4, 5.7], [28.4, 6], [31.8, 8.1]);
  // scrub
  { const r = new Rng(31), put = (x0: number, z0: number, x1: number, z1: number, n: number, h = (_x: number, _z: number) => 0.02) => { for (let i = 0; i < n; i++) { const x = r.range(x0, x1), z = r.range(z0, z1); if (hole(x, z) || onPath(x, z, 1.1) || wild(x, z) !== 'grass_dead') continue; tuft(b, x, h(x, z), z, r.range(0.16, 0.38), i + x0 * 100); } }; put(44.5, 36, 67, 55, 520, cliffH); put(0.8, 19.6, 9.4, 45, 260); put(0.8, 0.8, 5.8, 19, 160); put(24.6, 4, 31, 18, 110); put(28.4, 0.8, 59, 4.4, 160); put(60.6, 1, 66.6, 18.4, 130); put(6, 0.8, 24, 3.8, 110); }
  // old snow in the lee of things
  for (const [x, z, r] of [[2.2, 6.2, 1.0], [1.6, 12.6, 0.9], [2.4, 20.4, 0.8], [1.6, 34.2, 0.9], [26.4, 3.2, 1.0], [34, 1.6, 1.1], [43, 1.6, 1.2], [52, 1.5, 1.1], [60.8, 2.2, 0.9], [65.4, 7, 1.0], [65.6, 14.4, 0.8]] as const) snowBank(b, x, z, r); for (const [x, z, r] of [[47.9, 45.2, 0.9], [54.6, 43.3, 0.9], [60.6, 47.7, 1.0], [65.2, 41.2, 0.9], [51.3, 54.3, 0.7]] as const) snowBank(b, x, z, r, cliffH(x, z));
  // walls nobody sees
  b.clipBox([0.3, 12, 13], [9.3, 5, 52.2], 0, { sight: false, bullet: false }); b.clipBox([0.3, 12, 13], [0.35, 5, 52.2], 0, { sight: false, bullet: false });
  const clip = (s: V3, p: V3) => b.clipBox(s, p, 0, { sight: false, bullet: false });
  clip([0.4, 18, 60], [-0.2, 7, 28]); clip([70, 16, 0.4], [34, 8, -0.2]); clip([0.4, 16, 58], [68.2, 8, 28]); clip([9.4, 18, 0.4], [4.5, 7, 57.4]); clip([0.4, 18, 8], [9.2, 7, 54]); clip([35, 16, 0.4], [26.5, 8, 50.2]); clip([0.4, 16, 6], [43.8, 8, 53.2]); clip([24, 16, 0.4], [56, 8, 55.95]);
  // the mountain
  const rk = (x: number, z: number) => 0.78 + 0.42 * vn(x * 0.45, z * 0.45), mix = (x: number, z: number, y0: number) => (y0 + (fbm(x * 0.21 + 3, z * 0.21) - 0.5) * 1.5 > 0.55 ? 'snow_rock' : 'rock_c');
  const north = (x: number, z: number) => { const d = 0.9 - z; return -0.35 + d * (0.55 + 0.75 * fbm(x * 0.09, 3)) + (fbm(x * 0.33, z * 0.33) - 0.4) * Math.min(3.4, d * 0.9) - Math.max(0, x - 67) * 0.95 * (1 - sm(0, 4, d)); };
  land(b, 'north', () => terrain(b, steps(-16, 84, 2.1), steps(-26, 0.9, 0.9, 1.22, true), north, (x, z) => mix(x, z, sm(1, 12, -z)), { slope: 'z', tint: rk }));
  const west = (x: number, z: number) => { const d = 0.9 - x; return -0.4 + (z > 46 ? sm(46, 50, z) * 0.6 : 0) + d * (0.55 + 0.5 * fbm(z * 0.1, 9)) + (fbm(x * 0.36, z * 0.36) - 0.42) * Math.min(3, d); };
  land(b, 'west', () => terrain(b, steps(-18, 0.9, 0.85, 1.22, true), steps(-4, 58, 1.9), west, (x, z) => mix(x + 40, z, sm(3, 14, -x) * 0.9), { slope: 'x', tint: rk }));
  land(b, 'south', () => terrain(b, steps(8.4, 44.6, 1.7), steps(49.4, 66, 0.9, 1.2), (x, z) => { const d = z - 49.4; return -0.3 + sm(0, 5, d) * (1.2 + 2.4 * fbm(x * 0.14, 5)) - Math.max(0, d - 6) * 0.9 + (fbm(x * 0.4, z * 0.4) - 0.45) * Math.min(1.6, d); }, () => 'rock_c', { slope: 'z', tint: rk }));
  land(b, 'cliff', () => terrain(b, steps(43.2, 84, 1.7), steps(55.6, 80, 0.7, 1.25), (x, z) => { const d = z - 55.6; return -0.12 - d * 1.5 - sm(0.4, 2.5, d) * 6 + (fbm(x * 0.3, z * 0.3) - 0.45) * Math.min(4, d * 2); }, () => 'rock_b', { slope: 'z', tint: rk }));
  land(b, 'east', () => terrain(b, steps(67.4, 90, 0.8, 1.2), steps(-6, 56, 1.8), (x, z) => { const d = x - 67.4, road = 1 - sm(3, 6, Math.abs(z - 27.5)); return -0.12 - d * (0.35 + 0.55 * (1 - road)) + (fbm(x * 0.3, z * 0.3) - 0.45) * Math.min(2.6, d) * (1 - road); }, (x, z) => (Math.abs(z - 27.5) < 3.2 ? 'gravel_b#spec0.12' : mix(x, z, sm(0, 9, x - 68) * 0.8)), { slope: 'x', tint: rk }));
  // across the valley: two ranges, one behind the other, so there is always a skyline beyond the fence and the cliff
  for (const [R, y0, amp, sd] of [[105, -20, 20, 3], [165, -10, 46, 11]] as const) { const N = 64, P = (i: number, k: number): V3 => { const a = (20 + i * 250 / N) * Math.PI / 180, q = R * (1 + 0.12 * (vn(i * 0.4, sd) - 0.5)), top = y0 + amp * (0.35 + 0.9 * fbm(i * 0.19, sd) + 0.16 * (vn(i * 1.3, sd + 4) - 0.5)); return [45 + Math.sin(a) * q * (1 - 0.22 * k), top - k * 62, 28 - Math.cos(a) * q * (1 - 0.22 * k)]; }; land(b, sd < 5 ? 'far_a' : 'far_b', () => b.shape((m) => { for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) m.quad(k || sd < 5 ? 'rock_c' : 'snow_rock', P(i, (k + 1) / 2), P(i + 1, (k + 1) / 2), P(i + 1, k / 2), P(i, k / 2), { tess: 999, tint: 0.8 }); }, { collide: false })); }
  // low broken ground that hides the seams at the edges, and gives a crawling man something to hide behind
  const r = new Rng(77);
  for (const [x, z, w, h] of [[1.2, 3, 2.6, 1.6], [1.6, 9, 2.2, 1.3], [1.1, 16, 2.8, 1.8], [1.5, 22.5, 2, 1.2], [1.2, 31, 2.4, 1.5], [0.9, 40, 2, 1.3], [27.5, 1.4, 3, 1.7], [31, 2.6, 1.6, 0.9], [39.5, 1.2, 3.2, 1.7], [47, 1, 2.6, 1.4], [56, 1.3, 3, 1.8], [64.6, 3.4, 2.6, 1.9], [66.4, 10, 2.8, 1.6], [65.6, 17.6, 1.9, 1.1]] as const) boulder(b, x, -0.1, z, w, h, w * r.range(0.7, 1), r.range(0, 180), r.int(1, 99), r.chance(0.5) ? 'rock_b' : 'rock_c');
}

// ------------------------------------------------------------------------------------------------ the goat path, where it begins
function approach(b: B) {
  terrain(b, steps(-0.4, 9.2, 0.6), steps(45.9, 58, 0.6), (x, z) => { const c = 4.2 + Math.sin(z * 0.6) * 0.5, e = Math.max(0, Math.abs(x - c) - 1.75), up = 2.5 * sm(50.2, 54.6, z); const side = x < c ? 3.4 : 0.95 + 1.5 * (1 - sm(49, 53, z)); return -1.2 + up + sm(0, 2.1, e) * side + Math.min(1, e * 2 + 0.12) * (fbm(x * 0.9, z * 0.9) - 0.4) * 1.3 + Math.max(0, z - 56.6) * 1.6; }, (x, z) => (Math.abs(x - 4.2 - Math.sin(z * 0.6) * 0.5) < 1.1 + 0.6 * vn(x, z) ? 'mud_b#spec0.3' : 'rock_c#spec0.12'), { slope: 'x', solid: true, tint: (x, z) => 0.78 + 0.42 * vn(x * 0.8, z * 0.8) });
  boulder(b, 6.4, 0.9, 54.4, 1.9, 1.15, 1.5, 25, 5); boulder(b, 1.9, 0.6, 52.6, 1.5, 1.1, 1.3, 80, 8, 'rock_c'); boulder(b, 6.9, -0.9, 49.2, 1.7, 1.4, 1.5, 130, 12); boulder(b, 1.6, -1.1, 47.9, 1.3, 0.9, 1.2, 50, 19, 'rock_c');
  // the wire: 2.4 m of mesh on a concrete kerb
  for (let i = 0; i < 4; i++) b.prop('fence_panel', 1.25 + i * 2.5, 0, 45.7, i === 2 ? 1.5 : 0);
  b.clipBox([10, 3, 0.12], [5, 1.5, 45.7], 0, { surface: 'metal', sight: false, bullet: false });
  b.prop('warning_sign', 6.2, 1.35, 45.76, 0);
  // culvert mouth: a wing wall and a rusted grille long since bent aside
  b.detail.box('concrete_stained_b', [0.3, 1.35, 0.5], [2.5, -0.55, 46.2]); b.detail.box('concrete_stained_b', [0.3, 1.35, 0.5], [4.1, -0.55, 46.2]); b.detail.box('concrete_stained_b', [1.9, 0.24, 0.5], [3.3, 0.06, 46.2]); b.clipBox([0.3, 1.35, 0.5], [2.5, -0.55, 46.2]); b.clipBox([0.3, 1.35, 0.5], [4.1, -0.55, 46.2]);
  b.detail.at([4.35, -1.12, 46.75], [0, -1.15, 0.05], () => { for (let i = 0; i < 7; i++) rod(b.detail, 'rust_metal', [-0.45 + i * 0.15, 0, 0], [-0.45 + i * 0.15, 1.0, 0], 0.012, { seg: 5 }); for (const y of [0.08, 0.92]) rod(b.detail, 'rust_metal', [-0.47, y, 0], [0.47, y, 0], 0.014, { seg: 5 }); });
 
  b.prop('signpost', 5.9, 1.05, 55.9, -160);
}

// ------------------------------------------------------------------------------------------------ cable trench and culvert
function trench(b: B) {
  const M = { wall: 'concrete_stained_b', floor: 'concrete_stained#spec0.35', ceil: 'concrete_stained' }, T = { space: 'corridor' as const, density: 5, name: 'trench' }, y = -1.2, w = 0.55;
  // culvert under the wire, then an open drain pit
  b.air(2.75, y, 39, 3.85, -0.1, 46.05, { ...M, wall: 'algae_concrete' }, T); b.air(2.1, y, 34.4, 4.5, 0, 39.05, { ...M, wall: 'algae_concrete', floor: 'mud_b#spec0.3' }, { ...T, space: 'outdoor' });
  b.air(3.3 - w, y, 28 - w, 3.3 + w, 0, 34.45, M, T); b.air(3.3 - w, y, 28 - w, 44 + w, 0, 28 + w, M, T);
  b.air(10.2 - w, y, 19, 10.2 + w, 0, 28, M, T); b.air(10.2 - w, y, 14.35, 10.2 + w, -0.1, 19.05, M, T);
  b.air(19 - w, y, 28, 19 + w, 0, 34, M, T); b.air(19 - w, y, 33.95, 19 + w, -0.1, 37.4, M, T);
  b.air(44 - w, y, 18, 44 + w, 0, 28, M, T); b.air(44 - w, y, 7.4, 44 + w, -0.1, 18.05, M, T);
  // gratings, with three lids that lift
  grating(b, 3.3 - w, 28 + w, 3.3 + w, 34.4); grating(b, 3.3 - w, 28 - w, 16.95, 28 + w); grating(b, 18.05, 28 - w, 35.45, 28 + w); grating(b, 36.55, 28 - w, 44 + w, 28 + w);
  grating(b, 10.2 - w, 19, 10.2 + w, 28 - w); grating(b, 19 - w, 28 + w, 19 + w, 34); grating(b, 44 - w, 18, 44 + w, 28 - w);
  b.grate('lid_truck', [17.5, 0, 28], [0, 1, 0], [1.08, 1.08], 'grating_floor'); b.grate('lid_jeep', [36, 0, 28], [0, 1, 0], [1.08, 1.08], 'grating_floor');
  // ends inside the buildings
  b.air(18.45, -0.12, 35.9, 19.55, 0.02, 37.4, { wall: 'galvanised_b' }, T); b.grate('lid_hall', [19, 0, 36.65], [0, 1, 0], [1.08, 1.48], 'grating_floor');
  b.air(43.45, -0.12, 7.4, 44.55, 0.02, 8.9, { wall: 'galvanised_b' }, T); b.grate('lid_store', [44, 0, 8.15], [0, 1, 0], [1.08, 1.48], 'grating_floor');
  b.air(43.6, -0.12, 11.3, 44.4, 0.02, 12.3, { wall: 'galvanised_b' }, T); grating(b, 43.6, 11.3, 44.4, 12.3); b.air(43.6, -0.12, 14.6, 44.4, 0.02, 15.6, { wall: 'galvanised_b' }, T); grating(b, 43.6, 14.6, 44.4, 15.6);
  cables(b, [4.5, y, 27.47], [43.3, y, 27.47], [0, 0, 1], 4); cables(b, [9.68, y, 26.8], [9.68, y, 14.6], [1, 0, 0], 3); cables(b, [19.52, y, 29], [19.52, y, 37], [-1, 0, 0], 3); cables(b, [44.52, y, 26.8], [44.52, y, 7.8], [-1, 0, 0], 4); openMouth(b);
  const pud = (x: number, z: number, sx: number, sz: number, h = y) => b.detail.quad('water_dark#blend#op0.75#spec0.9', [x - sx / 2, h + 0.012, z + sz / 2], [x + sx / 2, h + 0.012, z + sz / 2], [x + sx / 2, h + 0.012, z - sz / 2], [x - sx / 2, h + 0.012, z - sz / 2]);
  pud(3.3, 37, 2.1, 3.4); pud(3.3, 42.5, 1, 4.6); pud(8, 28, 4, 1); pud(23, 28, 6, 0.95); pud(39, 28, 3, 1); pud(44, 22, 0.95, 5); pud(10.2, 23, 0.95, 4);
  // a rung pair in the pit wall, junction boxes, a dead rat's worth of rubbish
  b.prop('barrel', 2.6, y, 38.4, 20); b.prop('cardboard_box', 4.1, y, 35.2, 30); b.prop('breaker_panel', 21.5, y + 0.12, 28.53, 180); b.prop('jerry_can', 43.6, y, 27.6, 40); b.prop('toolbox', 11.4, y, 28.3, 15);
  for (const [x, z] of [[14, 28], [31, 28], [44, 16.4]] as const) b.lamp('cage', x, -0.42, z === 28 ? 28.53 : z, { id: 'tl' + x, range: 9, yaw: z === 28 ? 180 : 0, power: 0.55, color: [1, 0.72, 0.42], ...MAINS });
}

// ------------------------------------------------------------------------------------------------ radar mound, hut, dish
function mound(b: B) {
  b.solid(6, 0, 4, 24, 2.2, 19, { wall: 'concrete_stained_b', floor: 'concrete_floor_c#spec0.3' }, { density: 3 });
  b.stairs(27.3, 0, 9.6, 90, 1.7, 2.2, 3.3, { mat: 'concrete_stained#spec0.2' }); b.clipBox([0.36, 0.1, 1.7], [23.77, 2.165, 9.6], 0, { surface: 'concrete' }); /* the ramp's end face shows 1 mm above the terrace on a grid column: without this plate no guard can climb the stairs */ for (const z of [8.78, 10.42]) rail(b, slope([27.2, 0, z], [23.95, 2.2, z]), { mat: 'galvanised' }); rail(b, [[24.2, 2.2, 8.65], [24, 2.2, 4.2], [6.2, 2.2, 4.2]], { mat: 'galvanised' }); rail(b, [[23.9, 2.2, 10.6], [23.9, 2.2, 18.8]], { mat: 'galvanised' }); rail(b, [[6.2, 2.2, 4.2], [6.2, 2.2, 13.2]], { mat: 'galvanised' });
  b.detail.box('concrete_stained', [18.3, 0.16, 0.24], [15, 2.12, 19.02]); b.detail.box('concrete_stained', [0.24, 0.16, 15.2], [5.98, 2.12, 11.5]);
  // buttresses and a rock step on the west side, for a man who would rather not use the stairs
  for (let i = 0; i < 4; i++) { const x = 8.4 + i * 4.6; if (Math.abs(x - 10.2) < 1) continue; b.hull(() => b.detail.box('concrete_stained_b', [0.5, 1.9, 0.6], [x, 0.95, 19.25])); /* drawn by outside.ts */ b.clipBox([0.5, 1.9, 0.6], [x, 0.95, 19.25]); }
  boulder(b, 5.2, -0.1, 15.3, 1.7, 1.15, 2, 20, 31); boulder(b, 4.2, -0.1, 12.8, 1.4, 0.8, 1.3, 70, 33, 'rock_c');
  // hut
  b.solid(9, 2.0, 6, 19, 5.6, 14, { wall: 'concrete_wall_b', floor: 'roof_slate_b' }, { density: 3 });
  b.air(9.3, 2.2, 6.3, 14.4, 5.0, 13.7, { wall: 'military_wall_two_tone', floor: 'linoleum#spec0.2', ceil: 'concrete_wall' }, { space: 'smallroom' });
  b.air(14.6, 2.2, 6.3, 18.7, 5.0, 13.7, { wall: 'military_wall_two_tone', floor: 'linoleum#spec0.2', ceil: 'concrete_wall' }, { space: 'smallroom' });
  b.solid(9.3, 1.95, 6.3, 18.7, 2.2, 13.7, { floor: 'linoleum#spec0.2' });
  b.opening(14.5, 2.2, 8.4, 'z', 1.3, 2.2, 0.24, { wall: 'painted_door_b' });
  b.door('hut', 16.6, 2.2, 13.85, 'x', { wall: 0.3, mat: 'door_steel', metal: true, w: 1.0 });
  win(b, 9.15, 3.5, 9.2, 'z', 1.5, 0.9, 0.3, -1, { bars: [3, 1] }); win(b, 11.6, 3.5, 13.85, 'x', 1.6, 0.9, 0.3, 1, { bars: [3, 1] });
  // cable vault under the floor
  b.air(9.4, -1.2, 11.9, 12.6, 2.0, 14.4, { wall: 'concrete_stained', floor: 'concrete_stained#spec0.3', ceil: 'concrete_stained_b' }, { space: 'smallroom' }); b.solid(9.4, -1.2, 11.9, 10.95, 0, 13.55, { wall: 'concrete_stained_b', floor: 'concrete_floor_b' });
  b.air(9.68, 1.95, 12.28, 10.72, 2.25, 13.32, { wall: 'galvanised_b' }, { space: 'smallroom' }); b.grate('lid_hut', [10.2, 2.2, 12.8], [0, 1, 0], [1.04, 1.04], 'tread_plate');
  cables(b, [12.55, -1.2, 12.1], [12.55, -1.2, 14.2], [-1, 0, 0], 4); b.detail.tube('plastic_black', [[12.4, -0.6, 12.2], [12.3, 0.6, 12.1], [12.35, 2.0, 12.05]], 0.07, { seg: 7 }); b.detail.tube('pipe_lagged', [[12.1, -0.6, 12.05], [12.05, 0.8, 12.05], [12.1, 2.0, 12.0]], 0.09, { seg: 7 });
  b.prop('transformer', 11.75, -1.2, 12.5, 0, { }); b.lamp('cage', 11.9, 1.95, 13.9, { id: 'vault', range: 7, power: 1.1, po: { ceiling: true }, ...MAINS });
  // control room: two consoles under the window, the plot, the operator's life
  b.prop('radar_console', 11.0, 2.2, 6.95, 0, { on: true }); b.prop('radar_console', 12.6, 2.2, 6.95, 0, { on: true }); b.prop('office_chair', 11.0, 2.2, 8.15, 160); b.prop('office_chair', 12.9, 2.2, 8.4, 215); b.prop('radio_set', 9.75, 2.95, 7.3, 90); b.prop('desk', 9.72, 2.2, 7.6, 90, { style: 'metal' }); b.prop('telephone', 9.7, 2.94, 8.0, 80);
  b.prop('map_table', 12.6, 2.2, 11.4, 4); b.prop('mug', 12.2, 3.05, 11.1); b.prop('clipboard', 13.0, 3.05, 11.5, 30); b.prop('ashtray', 12.9, 3.05, 11.0); b.prop('wall_clock', 14.38, 4.35, 10.6, -90); b.prop('coat_stand', 13.9, 2.2, 13.2, 20); b.prop('waste_bin', 10.0, 2.2, 8.8, 0); b.prop('radiator', 9.32, 2.3, 10.6, 90); b.prop('cork_board', 14.38, 3.4, 12.0, -90); b.prop('filing_cabinet', 9.62, 2.2, 11.6, 90); b.prop('fire_extinguisher', 14.36, 3.0, 9.6, -90); b.prop('desk_fan', 13.55, 4.19, 6.63, 10);
  b.prop('steel_shelving', 13.75, 2.2, 6.55, 0);
  // cabinet room
  for (let i = 0; i < 4; i++) if (i < 2) b.prop(i % 2 ? 'radio_rack' : 'server_rack', 15.15 + i * 0.68, 2.2, 6.72, 0, { on: true }); else if (i === 2) b.prop('mainframe_cabinet', 16.95, 2.2, 6.75, 0, { on: true }); b.prop('mainframe_cabinet', 18.3, 2.2, 7.6, -90, { on: true }); b.prop('mainframe_cabinet', 18.3, 2.2, 11.6, -90, { on: true });
  b.prop('desk', 15.05, 2.2, 11.3, 90, { style: 'metal' }); b.prop('toolbox', 15.0, 2.94, 11.7, 70); b.prop('cable_tray', 16.6, 4.55, 9, 90); b.prop('cable_tray', 16.6, 4.55, 7.4, 0); b.prop('crate', 15.2, 2.2, 13.2, 6); b.prop('fire_extinguisher', 17.6, 3.0, 13.68, 180); b.prop('jerry_can', 18.35, 2.2, 13.2, 60);
  b.lamp('bulb', 11.9, 5.0, 9.8, { id: 'hutA', range: 11, power: 1.6, po: { drop: 0.5 }, ...MAINS }); b.light({ id: 'scope', range: 8, type: 'area', pos: [11.8, 3.35, 7.25], dir: [0, 0.35, 1], size: [2.2, 0.35], color: [0.35, 1, 0.5], power: 0.75, breakable: false, ...MAINS });
  b.lamp('batten', 16.4, 5.0, 10.2, { id: 'hutB', range: 11, yaw: 90, power: 3.4, ...MAINS });
  b.lamp('cage', 16.6, 4.95, 14.03, { id: 'hutdoor', range: 17, yaw: 0, power: 3.4, ...MAINS }); b.hull(() => b.detail.box('corrugated', [1.8, 0.04, 1.0], [16.6, 5.05, 14.5], { rot: [0.2, 0, 0] }));
  b.dynProp('cabA', 'm2_cabinet', 18.3, 2.2, 9.6, -90);
  // drum and gantry; the dish itself turns (see script)
  drum(b, 'concrete_stained_b', 2.7, 2.5, 1.5, 13.4, 5.6, 9.9, 22); b.shape((m) => { torus(m, 'galvanised_b', 2.55, 0.05, [13.4, 7.12, 9.9], { seg: 24, tube: 5 }); }, { collide: false });
  b.dynProp('dish', 'radar_head', 13.4, 7.1, 9.9, 0, { }, false);
  grating(b, 16.6, 6.2, 19, 13.8, 5.72); rail(b, [[18.95, 5.7, 12.9], [18.95, 5.7, 6.1], [9.1, 5.6, 6.1], [9.1, 5.6, 13.9], [18.95, 5.7, 13.9]], { mat: 'galvanised' });
  ladderGeo(b, 19.06, 2.2, 13.35, 5.7, 90); b.prop('barrel_group', 7.4, 2.2, 7.2, 30); bags(b, 12.4, 2.2, 18.1, 180); b.prop('gas_cylinders', 19.5, 2.2, 8.2, 90); b.prop('antenna_mast', 7.4, 2.2, 10.6, 180, { guy: 2.6 }); b.detail.box('concrete_stained_b', [0.5, 2.24, 0.5], [4.8, 1.1, 10.6]); b.clipBox([0.5, 2.24, 0.5], [4.8, 1.1, 10.6]); // short stays, two on the terrace and one on a pier below its edge: with the usual 4.5 m they ran through the hut
  b.prop('warning_sign', 17.7, 3.7, 14.02, 0); b.prop('cable_reel', 8.6, 0, 20.9, 10); b.prop('pallet', 15.4, 0, 20.6, 14);
  b.hull(() => { for (const x of [9.8, 18.4]) b.detail.tube('pipe', [[x, 5.6, 14.06], [x, 2.25, 14.06], [x, 2.2, 14.4]], 0.045, { seg: 6 }); });
}

// ------------------------------------------------------------------------------------------------ generator hall
function hall(b: B) {
  const wall = 'brick_c', low = 'garage_wall_stripe_b';
  b.solid(10, 0, 34, 28, 6.0, 48, { wall: 'brick_b', floor: 'corrugated_b' }, { density: 3, name: 'hall' });
  b.air(10.3, 0, 34.3, 27.7, 5.6, 47.7, { wall: low, floor: 'garage_floor#spec0.3', ceil: 'corrugated_c' }, { space: 'hangar', density: 4 });
  // brick again above the painted dado
  // sawn roof with two ventilators, seen from everywhere
  b.hull(() => {
    b.shape((m) => { m.quad('corrugated_b', [9.7, 5.95, 48.4], [28.3, 5.95, 48.4], [28.3, 7.9, 41], [9.7, 7.9, 41], { tess: 2 }); m.quad('corrugated_b', [28.3, 5.95, 33.6], [9.7, 5.95, 33.6], [9.7, 7.9, 41], [28.3, 7.9, 41], { tess: 2 }); for (const x of [10, 28]) m.tri(wall, x < 20 ? [x, 5.95, 34] : [x, 5.95, 48], x < 20 ? [x, 5.95, 48] : [x, 5.95, 34], [x, 7.86, 41]); });
    for (const x of [14.5, 22.5]) { cy(b.detail, 'galvanised_b', 0.55, 0.55, 0.7, x, 7.7, 41, { seg: 12 }); cy(b.detail, 'rust_metal', 0.85, 0.12, 0.42, x, 8.5, 41, { seg: 12 }); }
  });
  // roller door, half down
  b.opening(24, 0, 34.15, 'x', 3.4, 3.2, 0.34, { wall: 'warning_stripe', floor: 'garage_floor#spec0.3' }); drumX(b.detail, 'corrugated', 0.3, 3.7, 24, 3.4, 33.75, { seg: 14 }); b.detail.box('corrugated', [3.4, 1.1, 0.06], [24, 2.7, 34.1]); b.clipBox([3.4, 1.1, 0.1], [24, 2.7, 34.1], 0, { surface: 'metal' }); b.detail.box('painted_metal_yellow', [3.4, 0.1, 0.1], [24, 2.14, 34.1]);
  b.door('hallback', 10.15, 0, 44.6, 'z', { wall: 0.3, mat: 'door_steel_b', metal: true });
  for (const x of [13.4, 17.6]) win(b, x, 3.5, 34.15, 'x', 2.4, 1.3, 0.3, -1, { bars: [4, 2], glass: 'glass_dirty' }); for (const x of [13.2, 18, 22.8]) win(b, x, 3.4, 47.85, 'x', 2.6, 1.4, 0.3, 1, { bars: [4, 2], glass: 'glass_dirty' });
  win(b, 27.85, 1.3, 45.4, 'z', 1.6, 1.1, 0.3, 1);
  // two diesels
  for (const [i, z] of [40.6, 44.9].entries()) { b.detail.push([16.6, 0, z]); diesel(b.detail, i); b.detail.pop(); }
  for (const z of [38.9, 42.75]) b.detail.box('hazard_floor', [6.6, 0.012, 0.12], [16.6, 0.006, z], { tess: 1.5 });
  // floor channel with chequer plate between the engines and the switchboard
  b.shape((m) => m.box('tread_plate', [1.0, 0.02, 9.2], [21.4, 0.012, 42]), { collide: false });
  // switchboard along the east wall
  for (let i = 0; i < 5; i++) { if (i === 2) continue; const z = 36.4 + i * 1.02; b.detail.at([27.38, 0, z], [0, -Math.PI / 2, 0], () => { const m = b.detail; bx(m, 'painted_metal_grey_b', 1.0, 2.1, 0.6, 0, 0, 0, { bevel: 0.01 }); bx(m, 'electrical_panel', 0.9, 0.9, 0.01, 0, 1.05, 0.305, { uv: 'fit' }); bx(m, 'control_panel', 0.86, 0.6, 0.012, 0, 0.3, 0.305); for (let k = 0; k < 3; k++) { drumZ(m, 'plastic_black', 0.075, 0.03, -0.28 + k * 0.28, 1.78, 0.32, { seg: 12 }); drumZ(m, 'plastic_white#glow0.35', 0.062, 0.01, -0.28 + k * 0.28, 1.78, 0.335, { seg: 12 }); } m.collide([1.0, 2.1, 0.62], [0, 1.05, 0], { surface: 'metal' }); }); }
  b.dynProp('cabC', 'm2_cabinet', 27.36, 0, 38.44, -90);
  b.prop('breaker_panel', 27.68, 1.05, 42.4, -90); b.detail.box('painted_metal_red', [0.12, 0.1, 0.34], [27.4, 1.62, 42.4], { bevel: 0.02 });
  b.detail.tube('pipe', [[27.55, 2.1, 36.2], [27.55, 5.2, 36.2], [19, 5.25, 36.2]], 0.06, { seg: 7 }); b.prop('cable_tray', 27.4, 2.35, 38.4, 90); b.prop('cable_tray', 27.4, 2.35, 40.4, 90);
  // mechanic's booth
  b.solid(23.2, -0.2, 43.2, 27.7, 2.7, 47.7, { wall: 'office_panel_b', floor: 'crate_wood' }); b.air(23.4, 0, 43.4, 27.7, 2.5, 47.7, { wall: 'office_wall_b', floor: 'linoleum_b', ceil: 'ceiling_tile_b' }, { space: 'smallroom' });
  b.door('booth', 23.3, 0, 46.6, 'z', { mat: 'door_office' }); win(b, 23.3, 1.0, 44.7, 'z', 1.8, 1.2, 0.2, -1, { bars: [2, 1], glass: 'glass_dirty' }); win(b, 25.4, 1.0, 43.3, 'x', 2.4, 1.2, 0.2, -1, { bars: [2, 1], glass: 'glass_dirty' });
  b.prop('control_desk', 25.4, 0, 43.95, 180, { on: true }); seat(b, 'office_chair', 25.3, 0, 45.0, 10); b.prop('barrack_bed', 26.9, 0, 46.5, 0); b.prop('stove', 24.0, 0, 47.3, 180); b.prop('radio_transistor', 24.7, 0.97, 43.9, 170); b.prop('mug', 25.9, 0.903, 43.9); b.prop('cork_board', 27.68, 1.35, 46.95, -90); b.prop('toolbox', 24.9, 0, 47.35, 10); b.prop('newspaper', 26.8, 0.55, 45.8, 40);
  // the rest of a working shed
  b.prop('workbench_set', 12.4, 0, 34.75, 0); b.prop('tool_board', 12.4, 1.25, 34.32, 0); b.prop('tool_chest', 14.4, 0, 34.8, 4); b.prop('fuel_tank', 20.45, 0, 46.88, 90); b.prop('barrel_group', 11.3, 0, 41.6, 15); b.prop('fan_large', 27.68, 3.4, 40.4, -90); b.prop('gas_cylinders', 21.5, 0, 34.62, 0); b.prop('jerry_can', 13.7, 0, 43.0, 20); b.prop('jerry_can', 14.1, 0, 42.8, 60); b.prop('mop_bucket', 22.7, 0, 36.2, 40); b.prop('fire_extinguisher', 22.05, 1.0, 34.32, 0); b.prop('chain_hoist', 16.6, 4.78, 42.7, 0, { drop: 2.7 }); b.prop('oil_drum', 18.6, 0, 47.1, 0); b.prop('oil_drum', 17.9, 0, 47.25, 70); b.prop('pipe_valve', 16.6, 1.0, 47.68, 180); b.prop('crate', 11.0, 0, 36.3, 85);
  hoistway(b.detail);
  // catwalk along the west and north walls, 2.9 m up
  const y = 2.9; grating(b, 10.3, 35.7, 11.65, 47.7, y); grating(b, 10.3, 34.3, 22, 35.7, y); rail(b, [[22, y, 34.35], [22, y, 35.7], [11.65, y, 35.7], [11.65, y, 46.4]]); b.stairs(15.75, 0, 47.05, 90, 1.1, y, 4.1, { mat: 'tread_plate', side: 'hull_black', solid: false, surface: 'metal' }); rail(b, slope([15.7, 0, 46.52], [11.65, y, 46.52]));
  for (const [x, z] of [[11.6, 38.4], [11.6, 42.6], [14.6, 35.65], [18, 35.65], [21.9, 35.65]] as const) rod(b.detail, 'hull_black', [x, 0, z], [x, y, z], 0.05, { seg: 6 });
  // louvre from the alley on to the catwalk
  b.air(9.98, 3.0, 37.5, 10.32, 4.0, 38.5, { wall: 'vent_metal', floor: 'vent_metal', ceil: 'vent_metal' }, { space: 'smallroom' }); b.grate('louvre', [9.99, 3.5, 38], [-1, 0, 0]);
  b.prop('fuel_tank', 8.95, 0, 38.0, 0); b.prop('oil_drum', 8.4, 0, 40.4, 0); b.prop('oil_drum', 9.1, 0, 40.7, 40); b.prop('pallet', 7.0, 0, 41.8, 80); b.prop('crate_stack', 8.9, 0, 42.4, 90); b.prop('log_pile', 9.6, 0, 47.2, 90);
  // light
  for (const [i, x] of [14.4, 19.8].entries()) b.lamp('batten', x, 4.9, 42.7, { id: 'hallL' + i, range: 24, power: 7, po: { shade: true, drop: 0.12 }, ...MAINS }); b.lamp('bulb', 25.4, 4.2, 38.4, { id: 'hallE', range: 22, power: 6.5, prop: 'pendant_industrial', po: { drop: 0.3 }, hitR: 0.32, ...MAINS });
  b.lamp('bulb', 25.6, 2.5, 45.6, { id: 'boothL', range: 11, power: 2.4, po: { drop: 0.35 }, ...MAINS }); b.lamp('cage', 12.4, 2.6, 34.33, { id: 'benchL', range: 11, power: 1.8, ...MAINS });
  b.lamp('cage', 15.5, 2.85, 33.98, { id: 'frontS', range: 8, yaw: 180, power: 1.1, color: [1, 0.72, 0.42], ...MAINS }); b.lamp('flood', 19.4, 4.6, 33.98, { id: 'hallflood', yaw: 180, power: 26, ...MAINS }); b.lamp('cage', 9.96, 2.75, 44.6, { id: 'alley', range: 15, yaw: -90, power: 2.2, ...MAINS });
  // lamps on the walls outside: over the gate, under the west gable. The shades are drawn in outside.ts; the switchboard puts them out, so does a bullet
  goose(b, 'gateway', 24, 5.3, 34, 180, { power: 8, angle: 64 }); goose(b, 'gable', 10, 5.75, 41, -90, { power: 13, angle: 36 });
  // where the lorries are loaded: pallets under the windows
  b.prop('pallet', 11.3, 0, 33.05, 3, { n: 6 }); b.prop('pallet', 12.75, 0, 33.0, -8, { n: 2 }); b.prop('transformer', 9.42, 0, 35.25, -90, {});
  b.lamp('emergency', 20.8, 2.6, 34.33, { id: 'emHall', range: 20, on: false, power: 1.6 });
}

// ------------------------------------------------------------------------------------------------ radio house
function radioHouse(b: B) {
  b.solid(32, 0, 5, 60, 4.2, 18, { wall: 'plaster_cracked_c', floor: 'roof_slate_b' }, { density: 3, name: 'radio' });
  const A = (n: string, x0: number, z0: number, x1: number, z1: number, wall: string, floor: string, space: 'smallroom' | 'corridor' | 'office' = 'smallroom', ceil = 'ceiling_tile_b') => b.air(x0, 0, z0, x1, 2.8, z1, { wall, floor, ceil }, { space, name: n });
  A('barracks', 32.3, 5.3, 39.75, 12.6, 'military_wall_two_tone_b', 'floorboards', 'smallroom', 'concrete_wall'); A('drying', 32.3, 12.8, 39.75, 17.7, 'brick_painted_b', 'concrete_floor#spec0.25', 'smallroom', 'concrete_wall'); A('canteen', 39.95, 12.8, 47.5, 17.7, 'office_wall_lower_b', 'linoleum_b#spec0.15');
  A('corridor', 39.95, 10.9, 59.7, 12.6, 'military_wall_two_tone', 'linoleum#spec0.25', 'corridor'); A('store', 39.95, 5.3, 47.5, 10.7, 'brick_painted', 'concrete_floor_b', 'smallroom', 'concrete_wall'); A('equipment', 47.7, 5.3, 59.7, 10.7, 'military_wall_two_tone', 'tread_plate_b', 'smallroom', 'concrete_wall');
  A('clerk', 47.7, 12.8, 53.2, 17.7, 'office_wall_b', 'linoleum'); A('orlov', 53.4, 12.8, 59.7, 17.7, 'office_panel_b', 'parquet_b#spec0.2');
  b.door('dry', 34.6, 0, 17.85, 'x', { wall: 0.3, mat: 'painted_door_c' }); b.door('bunk', 36.6, 0, 12.7, 'x', { mat: 'painted_door_b' }); b.door('bunk2', 39.85, 0, 11.75, 'z', { mat: 'painted_door_b' }); b.door('mess2', 39.85, 0, 15.6, 'z', { mat: 'painted_door_b' });
  b.door('mess', 42, 0, 12.7, 'x', { mat: 'painted_door_b', shut: false, open: true }); b.door('clerk', 49.2, 0, 12.7, 'x', { mat: 'door_office' }); b.door('orlov', 57.6, 0, 12.7, 'x', { mat: 'door_office' }); b.door('inner', 53.3, 0, 14.2, 'z', { mat: 'door_office', shut: false, open: true });
  b.door('store', 41.4, 0, 10.8, 'x', { mat: 'painted_door_b' }); b.door('equip', 54.4, 0, 10.8, 'x', { mat: 'door_steel', metal: true }); b.door('equip2', 47.6, 0, 6.6, 'z', { mat: 'door_steel_b', metal: true }); b.door('east', 59.85, 0, 11.75, 'z', { wall: 0.3, mat: 'door_steel', metal: true });
  // windows to the yard: the storm comes in through every one of them
  win(b, 37.6, 1.0, 17.85, 'x', 1.4, 1.2, 0.3, 1, { frame: 'painted_door_b' }); win(b, 42, 1.0, 17.85, 'x', 1.7, 1.25, 0.3, 1, { bars: [3, 2], frame: 'painted_door_b' }); win(b, 45.4, 1.0, 17.85, 'x', 1.7, 1.25, 0.3, 1, { bars: [3, 2], frame: 'painted_door_b' });
  win(b, 50.4, 1.0, 17.85, 'x', 1.9, 1.25, 0.3, 1, { bars: [3, 2], frame: 'painted_door_b' }); win(b, 56.6, 0.95, 17.85, 'x', 2.2, 1.35, 0.3, 1, { bars: [3, 2], frame: 'painted_door_b' }); win(b, 59.85, 0.95, 15.6, 'z', 1.6, 1.35, 0.3, 1, { bars: [2, 2], frame: 'painted_door_b' });
  win(b, 34.4, 1.2, 5.15, 'x', 1.3, 1.0, 0.3, -1, { frame: 'painted_door_b' }); win(b, 37.8, 1.2, 5.15, 'x', 1.3, 1.0, 0.3, -1, { frame: 'painted_door_b' }); win(b, 32.15, 1.2, 9, 'z', 1.3, 1.0, 0.3, -1, { frame: 'painted_door_b' });
  // tin roof on trusses over the slab
  b.hull(() => {
    b.shape((m) => { m.quad('corrugated', [31.6, 4.15, 18.5], [60.4, 4.15, 18.5], [60.4, 6.1, 11.5], [31.6, 6.1, 11.5], { tess: 2 }); m.quad('corrugated', [60.4, 4.15, 4.5], [31.6, 4.15, 4.5], [31.6, 6.1, 11.5], [60.4, 6.1, 11.5], { tess: 2 }); m.tri('castle_wood_c', [32, 4.15, 5], [32, 4.15, 18], [32, 6.0, 11.5]); m.tri('castle_wood_c', [60, 4.15, 18], [60, 4.15, 5], [60, 6.0, 11.5]); });
    cy(b.detail, 'rust_metal', 0.13, 0.13, 2.2, 35.4, 4.8, 13.6, { seg: 9 }); cy(b.detail, 'brick_c', 0.4, 0.4, 1.3, 43, 5.1, 9.2, { seg: 4 }); b.detail.tube('galvanised_b', [[31.62, 4.12, 18.5], [60.38, 4.08, 18.5]], 0.06, { seg: 6 }); for (const x of [32.1, 48.6, 59.9]) b.detail.tube('galvanised_b', [[x, 4.1, 18.5], [x, 3.8, 18.08], [x, 0.1, 18.08], [x, 0.05, 18.3]], 0.045, { seg: 6 });
    b.detail.box('concrete_stained', [28.2, 0.5, 0.12], [46, 0.25, 18.03], { tess: 1.6 });
  });
  // loft duct over the corridor
  b.duct([[50.5, 3.0, 5.5], [50.5, 3.0, 11.7], [56.4, 3.0, 11.7], [56.4, 3.0, 15.4]]); b.grate('loft', [50.5, 3.5, 4.99], [0, 0, -1]);
  b.air(50, 2.78, 7.5, 51, 3.02, 8.5, { wall: 'vent_metal' }, { space: 'vent' }); b.grate('loft_eq', [50.5, 2.98, 8], [0, 1, 0]); b.air(55.95, 2.78, 14.4, 56.85, 3.02, 15.3, { wall: 'vent_metal' }, { space: 'vent' }); b.grate('loft_or', [56.4, 2.98, 14.85], [0, 1, 0], [0.9, 0.9]); b.air(53.1, 2.78, 11.3, 53.9, 3.02, 12.1, { wall: 'vent_metal' }, { space: 'vent' }); b.grate('loft_co', [53.5, 2.98, 11.7], [0, 1, 0], [0.8, 0.8]);
  b.prop('crate_stack', 50.6, 0, 4.1, 2); b.prop('crate', 49.1, 0, 4.2, 12); b.prop('log_pile', 36, 0, 4.4, 0);
  // -- drying room: wet capes, boots, a stove
  b.prop('stove', 32.85, 0, 13.4, 45); b.detail.tube('hull_black', [[32.85, 0.9, 13.4], [32.85, 2.85, 13.4]], 0.075, { seg: 8 }); b.prop('gun_rack', 35.3, 0, 12.82, 0, { empty: true }); /* clear of the door at 36.6 */ b.prop('lockers', 39.45, 0, 13.7, -90); b.prop('lockers', 38.6, 0, 17.4, 180); b.prop('visitor_chair', 33.7, 0, 14.4, -130); b.prop('coat_stand', 32.8, 0, 16.6, 0); b.prop('mop_bucket', 39.2, 0, 16.9, 30);
  { const m = b.detail, r = new Rng(5); rod(m, 'canvas_olive', [32.35, 2.05, 15.2], [38.9, 2.0, 15.2], 0.006, { seg: 4 }); models(b, 'rain_cape', [0, 1, 2, 3, 4, 5].map((i) => { const x = 33.6 + i * 0.78; return [x, 2.048 - 0.05 * (x - 32.35) / 6.55, 15.2, [4, -7, 183, -3, 8, 176][i], { look: [0, 1, 2, 1, 0, 2][i] }]; }), () => { for (let i = 0; i < 6; i++) { const x = 33.6 + i * 0.78; b.hull(() => m.at([x, 1.36, 15.2], [0, r.range(-0.15, 0.15), 0], () => soft(m, i % 3 === 1 ? 'tarpaulin' : 'canvas_olive', [0.62, 1.34, 0.12], [0, 0, 0], { e: 0.4, seg: 10, rings: 6, noise: (p) => 0.12 * Math.sin(p[0] * 9 + i) }))); /* light and collision only: outside.ts draws the capes */ } }); models(b, 'army_boots', [[33.4, 4, 0], [33.68, -9, 2], [33.95, 6, 0], [34.24, -4, 1], [34.52, 9, 0]].map(([x, yaw, look]) => [x, 0, 13.18, yaw, look ? { look } : {}]), () => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = 33.4 + i * 0.27, y = 0; cy(m, 'leather_black', 0.055, 0.065, 0.24, x + s * 0.07, y, 13.15, { seg: 8 }); soft(m, 'leather_black', [0.1, 0.1, 0.26], [x + s * 0.07, 0.05, 13.21], { e: 0.6, seg: 8, rings: 4 }); } }); }
  // -- barracks: four double bunks, lives in lockers
  for (const [x, z, y] of [[33.3, 6.5, 0], [35.9, 6.5, 0], [38.6, 6.5, 0], [33.3, 11.4, 180]] as const) b.prop('bunk_bed', x, 0, z, y, { unmade: true }); b.prop('lockers', 39.45, 0, 9.4, -90); b.prop('lockers', 34.9, 0, 12.3, 180); b.prop('coffee_table', 36.6, 0, 9.6, 80); b.prop('playing_cards', 36.6, 0.421, 9.2); b.prop('bottle', 36.8, 0.43, 9.9, 0, { kind: 'beer' }); b.prop('helmet', 33.3, 1.455, 7.12, 20); b.prop('visitor_chair', 37.5, 0, 9.9, -70); b.prop('radiator', 36.1, 0.1, 5.32, 0); b.prop('book_stack', 34.4, 0, 7.3, 10); b.prop('holdall', 37.4, 0, 6.2, 70); b.prop('wall_clock', 32.32, 2.1, 10.9, 90);
  { const m = b.detail; models(b, 'army_boots', [[33.95, 7.75, 5, 0], [36.55, 7.75, -12, 2], [39.2, 7.75, 3, 1]].map(([x, z, yaw, look]) => [x, 0, z + 0.03, yaw, look ? { look } : {}]), () => { for (const [x, z] of [[33.95, 7.75], [36.55, 7.75], [39.2, 7.75]]) for (const s of [-1, 1]) { cy(m, 'leather_black', 0.05, 0.06, 0.2, x + s * 0.07, 0, z, { seg: 7 }); soft(m, 'leather_black', [0.1, 0.09, 0.24], [x + s * 0.07, 0.045, z + 0.06], { e: 0.6, seg: 7, rings: 4 }); } }); }
  // -- canteen
  b.prop('kitchenette', 47.48, 0, 14.08, -90); b.prop('water_cooler', 47.2, 0, 12.99, -90); b.prop('desk', 43.4, 0, 15.5, 90, { style: 'metal' }); seat(b, 'visitor_chair', 42.55, 0, 15.3, 95); seat(b, 'visitor_chair', 44.25, 0, 15.7, -85); b.prop('visitor_chair', 43.6, 0, 14.4, 190); b.prop('playing_cards', 43.4, 0.75, 15.6, 80); b.prop('ashtray', 43.2, 0.75, 15.2); b.prop('mug', 43.6, 0.75, 16.0); b.prop('mug', 43.15, 0.75, 15.85); b.prop('plate', 43.55, 0.75, 14.95); b.prop('bottle', 43.3, 0.75, 14.95, 0, { kind: 'spirit' });
  b.prop('desk', 45.9, 0, 17.2, 0, { style: 'metal' }); b.prop('plate', 45.6, 0.75, 17.1); b.prop('tumbler', 46.1, 0.75, 17.2); b.prop('notice_board', 41.0, 1.35, 12.82, 0); b.prop('radio_transistor', 45.0, 0.74, 17.2, 190); b.prop('vending_machine', 40.45, 0, 13.4, 90); b.prop('wall_clock', 43.8, 2.15, 12.82, 0); b.prop('cardboard_box', 40.5, 0, 17.2, 20); b.prop('waste_bin', 44.9, 0, 13.1);
  // -- clerk's room: teleprinters
  b.prop('desk_set', 50.3, 0, 16.9, 0, { bare: true }); /* the desk's own chair stood with its back in the window wall */ seat(b, 'office_chair', 50.4, 0, 16.0, 20); b.prop('telex_machine', 52.7, 0, 16.4, -90); b.prop('telex_machine', 52.7, 0, 17.2, -90); b.prop('filing_cabinet', 48.05, 0, 17.3, 90); b.prop('filing_cabinet', 48.05, 0, 16.8, 90); b.prop('steel_shelving', 48.0, 0, 14.6, 90); b.prop('binders', 48.0, 1.99, 14.6, 90); b.prop('cork_board', 51.4, 1.35, 12.82, 0); b.prop('waste_bin', 51.7, 0, 17.3); b.prop('paper_pile', 52.6, 0.001, 15.7, 40);
  // -- Orlov: the only carpet and the only good lamp on the mountain
  b.prop('persian_rug', 56.5, 0.006, 15.4, 0); b.prop('exec_desk', 57.2, 0, 15.5, -90); seat(b, 'exec_chair', 58.4, 0, 15.5, -90); b.prop('radio_set', 57.1, 0.78, 14.75, -90); b.prop('telephone', 57.3, 0.78, 16.2, -110); b.prop('folder', 57.05, 0.78, 15.5, 85); b.prop('mug', 57.5, 0.78, 15.0); b.prop('ashtray', 57.6, 0.78, 16.0); b.prop('radio_rack', 59.35, 0, 13.4, -90, { on: true }); b.prop('bookshelf', 53.62, 0, 16.4, 90); b.prop('filing_cabinet', 53.75, 0, 17.35, 90); b.prop('flag_stand', 59.3, 0, 17.3, -120); b.prop('coat_stand', 58.82, 0, 12.9, 0, { coat: true }); b.prop('armchair', 54.6, 0, 13.4, 30); b.prop('painting', 55.6, 1.4, 12.82, 0, { tex: 'map_wall' });
  // -- corridor
  b.prop('fire_extinguisher', 46.4, 1.0, 10.92, 0); b.prop('notice_board', 51.8, 1.3, 12.58, 180); b.prop('radiator', 48.2, 0.1, 10.92, 0); b.prop('wall_clock', 56, 2.1, 10.92, 0); b.prop('crate', 45.7, 0, 11.2, 2); for (const [z, y] of [[10.98, 2.6], [10.98, 2.45]]) b.detail.tube('pipe_b', [[40, y, z], [59.6, y, z]], 0.035, { seg: 6 });
  // -- store
  b.prop('steel_shelving', 40.25, 0, 6.6, 90); b.prop('steel_shelving', 40.25, 0, 7.7, 90); b.prop('steel_shelving', 45.4, 0, 5.55, 0); b.prop('steel_shelving', 46.5, 0, 5.55, 0); b.prop('crate_stack', 46.6, 0, 9.8, 90); b.prop('cardboard_box', 40.3, 1.99, 6.6, 80); b.prop('cardboard_box', 45.1, 1.99, 5.55, 5); b.prop('barrel', 42.6, 0, 5.8, 0); b.prop('cable_reel', 42.0, 0, 9.6, 80); b.prop('ladder_step', 45.6, 0, 10.2, 200); b.prop('ammo_box', 46.4, 1.99, 5.55, 5); b.prop('toolbox', 40.3, 1.99, 7.7, 80);
  b.prop('steel_shelving', 40.25, 0, 8.8, 90); b.prop('gas_cylinders', 47.1, 0, 7.6, -90); b.prop('jerry_can', 44.2, 0, 5.7, 20); b.prop('jerry_can', 44.55, 0, 5.75, 70); b.prop('crate', 40.42, 0, 9.76, 88); b.prop('cardboard_box', 40.42, 0.6, 9.76, 80); b.prop('cardboard_box', 43.1, 0, 10.3, -12); b.prop('kitbag', 42.7, 0, 10.35, 70); b.prop('footlocker', 47.24, 0, 6.0, 90); b.prop('helmet', 46.8, 1.405, 9.65, 30); b.prop('gas_mask', 46.8, 1.405, 10.05, -30); b.prop('holdall', 45.58, 1.99, 5.55, 5); b.prop('fan_blades', 40.02, 1.9, 9.8, 90);
  b.detail.tube('pipe', [[40.02, 2.55, 5.4], [40.05, 2.55, 10.6]], 0.05, { seg: 6 }); b.detail.tube('pipe_lagged', [[47.3, 2.6, 5.4], [47.3, 2.6, 10.6]], 0.08, { seg: 7 }); for (let i = 0; i < 4; i++) torus(b.detail, 'plastic_black', 0.19 + i * 0.006, 0.022, [40.06, 1.35 + i * 0.012, 10.2], { rot: [0, 0, Math.PI / 2], seg: 14, tube: 4 });
  // -- equipment room: two rows of racks humming in the dark
  for (let i = 0; i < 5; i++) b.prop(i % 2 ? 'server_rack' : 'radio_rack', 52.6 + i * 0.68, 0, 5.72, 0, { on: true }); for (const x of [53.7, 54.85, 56.6]) b.prop('mainframe_cabinet', x, 0, 8.6, 180, { on: true }); b.prop('mainframe_cabinet', 59.25, 0, 6.6, -90, { on: true });
  b.solid(49.8, 0, 7.3, 51.2, 1.05, 8.7, { wall: 'desk_metal', floor: 'desk_metal' });
  { // the standby batteries: twelve cells on a steel cupboard, strapped in series
    const m = b.detail; for (const [z, a] of [[7.3, Math.PI], [8.7, 0]] as const) m.at([50.5, 0, z], [0, a, 0], () => { for (const x of [-0.35, 0.35]) { m.box('desk_metal', [0.62, 0.84, 0.03], [x, 0.54, 0.012], { bevel: 0.008, tint: 0.85 }); m.box('silver', [0.02, 0.12, 0.03], [x - Math.sign(x) * 0.25, 0.6, 0.035], { bevel: 0.004 }); for (let q = 0; q < 4; q++) m.box('hull_black', [0.36, 0.012, 0.012], [x, 0.24 + q * 0.035, 0.03], { tess: 2 }); } m.box('hull_black', [1.4, 0.09, 0.012], [0, 0.045, 0.004], { tess: 2 }); });
    m.box('desk_metal', [1.46, 0.035, 1.46], [50.5, 1.065, 8], { bevel: 0.01, tint: 0.9 }); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { if (i === 3 && k === 0) continue; const x = 49.99 + i * 0.33, z = 7.58 + k * 0.42; m.box('plastic_black', [0.24, 0.27, 0.34], [x, 1.22, z], { bevel: 0.012, tint: 0.9 }); m.box('plastic_cream', [0.12, 0.08, 0.004], [x, 1.23, z + 0.172], { tess: 2 }); for (const q of [-0.1, 0.1]) cy(m, 'silver', 0.013, 0.013, 0.035, x, 1.37, z + q, { seg: 5 }); if (i < 3 && !(i === 2 && k === 0)) m.tube(k % 2 ? 'painted_metal_red' : 'plastic_black', [[x, 1.385, z + 0.1], [x + 0.165, 1.43, z + (i % 2 ? 0 : 0.03)], [x + 0.33, 1.385, z - 0.1]], 0.011, { seg: 4 }); }
  }
   b.prop('server_rack', 48.83, 0, 5.72, 0, { on: true }); b.prop('tape_recorder', 48.1, 0.74, 8.8, 90); b.prop('headset', 48.25, 0.74, 9.25, 40); b.prop('crate', 52.6, 0, 10.35, 3, { kind: 'mil' }); b.prop('cardboard_box', 51.8, 0, 10.3, 20); b.prop('toolbox', 56.2, 0, 7.35, 35); b.prop('visitor_chair', 48.95, 0, 9.3, -80); b.prop('binders', 48.1, 0.74, 9.9, 90); b.prop('ladder_step', 58.42, 0, 5.82, 20);
  // valves drawn for testing, a loom hanging out of an open rack, spares on the floor
  { const m = b.detail, r = new Rng(14); for (let i = 0; i < 6; i++) { cy(m, 'plastic_black', 0.022, 0.022, 0.03, 50.0 + r.range(0, 1), 1.05, 7.45 + r.range(0, 1.0), { seg: 6 }); } let e1 = 0, e2 = 0; // both ends of every cable, drawing only: down into the tray, and on to the nearest rack or cabinet; where none stands, the slack goes back up over the tray's edge
    const loom = (x: number, a: number, c: number, red: boolean) => { const o = b.outer, tb = (k: string, l: V3[]) => o.tube(k, l, 0.016, { seg: 4 }); [[a, 6.0, 6.95, red ? 'painted_metal_red' : 'plastic_black'], [c, 8.4, 7.1, 'plastic_black']].forEach((q, j) => { const [e, z, t, k] = q as [number, number, number, string]; tb(k, [[x, 2.43, t], [x, 2.28, t + (j ? -0.02 : 0.02)], [x + 0.03, 2.12, 7 + (j ? 0.04 : -0.04)]]); const near = (j ? [53.7, 54.85, 56.6] : [52.6, 53.28, 53.96, 54.64, 55.32]).reduce((m, n) => (Math.abs(n - e) < Math.abs(m - e) ? n : m)), zt = j ? 8.5 : 5.75; tb(k, Math.abs(near - e) < (j ? 1.5 : 0.75) ? [[e, 2.02, z], [e + (near - e) * 0.4, 1.99, z + (zt - z) * 0.4], [e + (near - e) * 0.85, 1.97, zt], [near + (e - near) * 0.1, j ? 1.58 : 1.88, zt]] : [[e, 2.02, z], [e, 1.99, 5.7], [e, 1.95, 5.42], [e, 1.86, 5.33], [e, 1.4, 5.325]]); if (!j && Math.abs(near - e) >= 0.75) { o.box('painted_metal_grey_b', [0.2, 0.26, 0.09], [e, 1.28, 5.345], { bevel: 0.008 }); o.box('hull_black', [0.05, 0.03, 0.045], [e, 1.62, 5.32]); } /* no rack below: down the wall into a box */ }); };
    for (let i = 0; i < 7; i++) { const x = 52.4 + i * 0.86; m.tube(i % 3 === 1 ? 'painted_metal_red' : 'plastic_black', [[x, 2.42, 6.95], [x + 0.05, 2.2, 6.6], [(e1 = x + r.range(-0.1, 0.1)), 2.02, 6.0]], 0.016, { seg: 4 }); m.tube('plastic_black', [[x, 2.42, 7.1], [x - 0.04, 2.24, 7.8], [(e2 = x + r.range(-0.1, 0.1)), 2.02, 8.4]], 0.016, { seg: 4 }); loom(x, e1, e2, i % 3 === 1); } m.tube('plastic_black', [[51.2, 0.9, 8], [51.7, 0.05, 8.1], [52.2, 0.03, 7.3], [52.45, 0.3, 6.1]], 0.024, { seg: 5 }); m.tube('plastic_black', [[51.2, 0.8, 7.7], [51.6, 0.04, 7.6], [52.1, 0.03, 6.9], [52.5, 0.25, 6.1]], 0.024, { seg: 5 }); }
  b.prop('cable_tray', 53, 2.45, 7, 0); b.prop('cable_tray', 55, 2.45, 7, 0); b.prop('cable_tray', 57, 2.45, 7, 0); b.prop('desk', 48.15, 0, 9.2, 90, { style: 'metal' }); b.prop('desk_fan', 48.1, 0.74, 9.6, 90); b.prop('fire_extinguisher', 53.4, 1.0, 10.68, 180);
  b.dynProp('cabB', 'm2_cabinet', 59.35, 0, 9.3, -90);
  // -- light
  b.lamp('bulb', 43.4, 2.8, 15.5, { id: 'mess', range: 15, power: 3.4, po: { drop: 0.75, shade: true }, ...MAINS }); b.lamp('fluoro', 42.6, 2.8, 11.75, { id: 'corA', range: 16, power: 3.2, yaw: 0, ...MAINS }); b.lamp('fluoro', 56.4, 2.8, 11.75, { id: 'corB', range: 16, power: 3.2, yaw: 0, ...MAINS });
  b.lamp('batten', 50.4, 2.8, 15.4, { id: 'clerkL', range: 15, power: 4.2, ...MAINS }); b.lamp('banker', 57.0, 0.78, 15.95, { id: 'orlovL', range: 12, yaw: -90, power: 3.3, ...MAINS }); b.lamp('bulb', 36.6, 2.8, 15.2, { id: 'dryL', range: 13, power: 1.8, ...MAINS });
  b.light({ id: 'stoveglow', range: 7, pos: [33.25, 0.45, 13.8], color: [1, 0.36, 0.1], power: 0.6, breakable: false }); b.light({ id: 'rackglow', range: 8, type: 'area', pos: [54, 1.2, 6.15], dir: [0, 0, 1], size: [3.2, 1.0], color: [0.95, 0.55, 0.2], power: 0.32, breakable: false }); b.light({ id: 'dial', range: 6, pos: [58.9, 1.5, 13.7], color: [1, 0.62, 0.25], power: 0.22, breakable: false });
  b.lamp('batten', 57.2, 2.8, 7.2, { id: 'eqL', range: 15, power: 1.9, ...MAINS }); b.lamp('cage', 45.6, 2.4, 10.68, { id: 'storeL', range: 12, yaw: 180, power: 0.9, ...MAINS });
  goose(b, 'postL', 54.45, 3.35, 18, 0, { power: 8, angle: 60 }); b.lamp('flood', 39.6, 3.5, 18.02, { id: 'frontA', yaw: 0, power: 22, ...MAINS }); b.lamp('cage', 34.6, 2.75, 18.03, { id: 'dryout', range: 15, yaw: 0, power: 2.4, ...MAINS }); b.lamp('cage', 60.02, 2.6, 11.75, { id: 'eastL', range: 15, yaw: 90, power: 2.2, ...MAINS });
  // red lamp over the front: Orlov is sending
  b.light({ id: 'onair', range: 16, pos: [53.3, 3.35, 18.3], color: [1, 0.07, 0.03], power: 3.2, on: false, breakable: true, hitR: 0.2, fixture: { prop: 'bulb_cage', pos: [53.3, 3.35, 18.02], yaw: 0, o: { red: true } } }); b.light({ id: 'onair2', range: 8, pos: [51.2, 2.35, 12.45], color: [1, 0.07, 0.03], power: 0.7, on: false, breakable: false, fixture: { prop: 'bulb_cage', pos: [51.2, 2.35, 12.59], yaw: 180, o: { red: true } } });
  // the blue night bulb of every dormitory, a tired tube over the batteries, a lamp in the drain
  b.light({ id: 'night', range: 11, pos: [37.7, 2.3, 12.2], color: [0.2, 0.36, 1], power: 0.8, breakable: true, hitR: 0.12, fixture: { prop: 'bulb_cage', pos: [37.7, 2.3, 12.59], yaw: 180 }, ...MAINS } as never); b.lamp('batten', 49.8, 2.8, 9.2, { id: 'eqR', range: 11, power: 0.75, ...MAINS }); b.lamp('cage', 2.77, -0.34, 42.4, { id: 'drainL', range: 9, yaw: 90, power: 0.35, ...MAINS });
  b.lamp('emergency', 47.0, 2.35, 10.92, { id: 'emCor', range: 13, on: false, power: 1.1 });
}

// ------------------------------------------------------------------------------------------------ searchlight tower
function tower(b: B) {
  const X = 49, Z = 33, H = 6, m = b.detail, W = 'castle_wood_b';
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { rod(m, W, [X + sx * 1.75, -0.1, Z + sz * 1.75], [X + sx * 1.45, H + 2.5, Z + sz * 1.45], 0.11, { seg: 6 }); b.clipBox([0.26, H, 0.26], [X + sx * 1.62, H / 2, Z + sz * 1.62], 0, { surface: 'wood' }); m.box('concrete_stained', [0.6, 0.4, 0.6], [X + sx * 1.75, 0.1, Z + sz * 1.75]); }
  for (let k = 0; k < 2; k++) { const y0 = 0.3 + k * 2.8, y1 = y0 + 2.6, q = (y: number) => 1.75 - y * 0.035; for (const s of [-1, 1]) { rod(m, W, [X - q(y0), y0, Z + s * q(y0)], [X + q(y1), y1, Z + s * q(y1)], 0.05, { seg: 4 }); rod(m, W, [X + q(y0), y0, Z + s * q(y0)], [X - q(y1), y1, Z + s * q(y1)], 0.05, { seg: 4 }); rod(m, W, [X + s * q(y0), y0, Z - q(y0)], [X + s * q(y1), y1, Z + q(y1)], 0.05, { seg: 4 }); } for (const s of [-1, 1]) { m.box(W, [3.3, 0.14, 0.1], [X, y1, Z + s * 1.62]); m.box(W, [0.1, 0.14, 3.3], [X + s * 1.62, y1, Z]); } }
  b.shape((q) => q.box({ all: 'castle_wood_c' }, [3.7, 0.14, 3.7], [X, H - 0.07, Z], { tess: 0.7 }));
  const wallp = (w: number, d: number, x: number, z: number) => { m.box('corrugated_c', [w, 1.05, d], [x, H + 0.55, z], { tess: 0.8 }); b.clipBox([w, 1.05, d], [x, H + 0.55, z], 0, { surface: 'metal' }); m.box(W, [w + 0.06, 0.07, d + 0.06], [x, H + 1.1, z]); };
  wallp(0.05, 3.6, X - 1.75, Z); wallp(3.6, 0.05, X, Z - 1.75); wallp(3.6, 0.05, X, Z + 1.75); wallp(0.05, 2.2, X + 1.75, Z - 0.65);
  b.hull(() => b.shape((q) => { q.box('corrugated_b', [4.5, 0.05, 2.4], [X, H + 2.62, Z - 1.06], { rot: [-0.22, 0, 0] }); q.box('corrugated_b', [4.5, 0.05, 2.4], [X, H + 2.62, Z + 1.06], { rot: [0.22, 0, 0] }); }, { collide: false }));
  b.prop('ammo_box', X + 0.9, H, Z - 1.4, 10); b.prop('visitor_chair', X + 1.2, H, Z - 0.8, -60); b.prop('telephone', X + 1.35, H + 1.13, Z - 1.4, -90);
  ladderGeo(b, X + 1.86, 0, Z + 1.05, H, 90); bags(b, X - 2.6, 0, Z - 0.6, 80); b.prop('crate', X + 0.3, 0, Z + 0.7, 30); b.prop('barrel', X - 0.7, 0, Z - 0.6, 0);
  // stand of the searchlight; drum and beam move
  cy(m, 'painted_metal_green', 0.09, 0.06, 0.5, X - 1.62, H + 1.12, Z, { seg: 8 });
  b.lamp('bulb', X + 0.8, H + 2.45, Z + 0.6, { id: 'towerL', range: 9, power: 0.45, po: { drop: 0.25 }, ...MAINS });
}

// ------------------------------------------------------------------------------------------------ yard and motor pool
function yard(b: B) {
  b.prop('truck_military', 22.9, 0, 30.9, 84); b.prop('truck_military', 33.2, 0, 23.4, 8, { back: 'closed' }); b.prop('jeep', 38.4, 0, 30.7, 118); b.prop('jeep', 41.3, 0, 22.0, -24, { top: false });
  b.prop('fuel_tank', 30.4, 0, 35.9, 90); b.prop('barrel_group', 28.7, 0, 33.2, 10); b.prop('oil_drum', 32.8, 0, 35.2, 0); b.prop('jerry_can', 32.3, 0, 34.7, 30); b.prop('crate', 42.3, 0, 35.2, 40); b.prop('pallet', 38.9, 0, 35.6, 5); b.prop('barrel', 35.0, 0, 29.6, 0); b.prop('barrel', 34.5, 0, 30.1, 50); b.prop('cable_reel', 27.2, 0, 21.3, 30); b.prop('crate_stack', 6.6, 0, 24.6, 20); b.prop('traffic_cone', 26.2, 0, 32.4); b.prop('pallet', 26.2, 0, 25.4, 40);
  // lean-to over the workshop bay on the rock
  { const m = b.detail; for (const [x, z] of [[29.4, 38.3], [33.8, 38.3], [38.2, 38.3], [29.4, 42], [33.8, 42], [38.2, 42]] as const) { rod(m, 'castle_wood_b', [x, 0, z], [x, z < 40 ? 2.75 : 3.3, z], 0.07, { seg: 6 }); b.clipBox([0.16, 2.6, 0.16], [x, 1.3, z], 0, { surface: 'wood' }); } b.hull(() => b.shape((q) => { q.quad('corrugated', [29, 2.72, 38], [38.6, 2.72, 38], [38.6, 3.36, 42.4], [29, 3.36, 42.4], { tess: 1.6 }); q.quad('corrugated', [29, 3.33, 42.4], [38.6, 3.33, 42.4], [38.6, 2.69, 38], [29, 2.69, 38], { tess: 1.6 }); })); for (let i = 0; i < 6; i++) m.box('castle_wood_b', [0.08, 0.12, 4.4], [29.4 + i * 1.76, 2.98, 40.2], { rot: [-0.144, 0, 0], tess: 2 }); }
  b.prop('workbench_set', 31.2, 0, 41.5, 180); b.prop('tool_chest', 33, 0, 41.5, 175); b.prop('welding_set', 37.2, 0, 41.3, 200); b.prop('jerry_can', 30.2, 0, 41.2, 10); b.prop('oil_drum', 29.8, 0, 40.3, 0); b.prop('crate', 32.4, 0, 39.5, 20);
  terrain(b, steps(28.2, 45.2, 0.85), steps(42.6, 50.2, 0.8), (x, z) => { const e = Math.min(x - 28.2, 45.2 - x, (z - 42.6) * 1.2); return -0.15 + sm(0, 3.2, e) * (1.7 + 1.9 * fbm(x * 0.28, z * 0.28)) + (fbm(x * 0.8, z * 0.8) - 0.4) * Math.min(1, e); }, () => 'rock_c', { slope: 'z', solid: true, tint: (x, z) => 0.78 + 0.42 * vn(x * 0.7, z * 0.7) });
  b.lamp('cage', 33.8, 2.75, 38.2, { id: 'bayL', range: 18, yaw: 180, power: 2.6, ...MAINS });
  // power and telephone lines, black against the flash
  for (const [x, z] of [[27.6, 19.6], [46.4, 36.6]] as const) { rod(b.detail, 'bark_b', [x, -0.2, z], [x, 7.2, z], 0.12, { r1: 0.085, seg: 7 }); b.clipBox([0.26, 7, 0.26], [x, 3.5, z], 0, { surface: 'wood' }); b.detail.box('castle_wood_b', [1.5, 0.1, 0.1], [x, 6.7, z]); for (const s of [-0.6, 0, 0.6]) cy(b.detail, 'bone_china', 0.035, 0.05, 0.11, x + s, 6.76, z, { seg: 7 }); }
  for (const s of [-0.6, 0, 0.6]) { wire(b, [27.6 + s, 6.86, 19.6], [24 + s, 6.3, 34], 0.5); wire(b, [27.6 + s, 6.86, 19.6], [36 + s, 5.2, 17.6], 0.5); wire(b, [27.6 + s, 6.86, 19.6], [19, 5.5, 12 + s], 0.4); wire(b, [27.6 + s, 6.86, 19.6], [46.4 + s, 6.86, 36.6], 1.4); wire(b, [46.4 + s, 6.86, 36.6], [48.6 + s, 8.3, 34.6], 0.1); }
  b.lamp('street', 29.6, 0, 26.3, { id: 'yardL', yaw: 60, power: 20, ...MAINS });
  // standing water
  for (const [x, z, r] of [[15, 24, 1.4], [6.5, 31.5, 1.2], [21.6, 22.6, 1.1], [30.5, 37.0, 1.1], [41.5, 37.2, 1.3], [54, 36.5, 1.2], [50.6, 42.4, 1.4], [8.2, 22.6, 0.9]]) puddle(b, x, z, r);
}

// ------------------------------------------------------------------------------------------------ gate
function gate(b: B) {
  for (const z of [1.4, 3.9, 6.4, 8.9, 11.4, 13.9, 16.4, 18.9, 21.4, 33.6, 36.1, 38.6, 41.1, 43.6, 46.1]) fence(b, 67.0, 0, z); b.clipBox([0.1, 3, 24], [67, 1.5, 11.5], 0, { surface: 'metal', sight: false, bullet: false }); b.clipBox([0.1, 3, 22], [67, 1.5, 43.4], 0, { surface: 'metal', sight: false, bullet: false });
  b.prop('gate', 67.0, 0, 27.4, 90); b.clipBox([0.2, 3, 10], [67, 1.5, 27.4], 0, { surface: 'metal', sight: false, bullet: false });
  bags(b, 65.2, 0, 24.7, 90); bags(b, 64.4, 0, 23.6, 5); bags(b, 65.2, 0, 30.4, 90); b.prop('parking_barrier', 63.9, 0, 30.6, 90, { up: 0 }); b.prop('floodlight_mast', 64.6, 0, 33.2, -90);
  // guard hut
  b.solid(60.8, -0.2, 20.4, 63.4, 2.7, 22.9, { wall: 'castle_wood_c', floor: 'corrugated' }); b.air(60.95, 0, 20.55, 63.25, 2.4, 22.75, { wall: 'castle_wood_c', floor: 'floorboards', ceil: 'crate_wood' }, { space: 'smallroom' }); b.opening(62.1, 0, 22.83, 'x', 0.95, 2.05, 0.2, { wall: 'castle_wood_c', floor: 'floorboards' }); win(b, 63.33, 1.0, 21.6, 'z', 1.1, 0.9, 0.16, 1, { frame: 'castle_wood_c' }); win(b, 60.87, 1.0, 21.6, 'z', 1.0, 0.9, 0.16, -1, { frame: 'castle_wood_c' });
  b.hull(() => b.shape((q) => q.box('corrugated', [3.2, 0.05, 3.2], [62.1, 2.84, 21.7], { rot: [0.07, 0, 0] }), { collide: false })); b.prop('stove', 61.3, 0, 20.9, 40); b.prop('telephone', 63.05, 1.1, 21.0, -90); b.prop('visitor_chair', 62.7, 0, 20.95, 200);
  b.lamp('bulb', 62.1, 2.4, 21.7, { id: 'gatehut', range: 12, power: 1.7, po: { drop: 0.25 }, ...MAINS }); b.light({ id: 'gateL', type: 'spot', pos: [63.7, 6.7, 32.9], dir: [-0.32, -1, -0.62], angle: 50, color: [1, 0.72, 0.4], power: 40, hitR: 0.4, ...MAINS });
  b.prop('traffic_cone', 60.5, 0, 25.2); b.prop('traffic_cone', 60.4, 0, 29.8); b.prop('antenna_mast', 63.4, 0, 14.6, 0); for (const [x, z] of [[60.6, 19.2], [66.2, 11.6], [66, 19]]) wire(b, [63.4, 12, 14.6], [x, 0.1, z], 0.15, 0.01, 'galvanised_b'); wire(b, [63.4, 11, 14.6], [59.96, 4.4, 13.6], 0.4);
}

// ------------------------------------------------------------------------------------------------ the cliff, and the way home
function cliff(b: B) {
  for (const [x, z, w, h, s, m] of [[46.4, 44, 2.6, 1.7, 41, 'rock_b'], [49.6, 47.6, 1.9, 1.1, 42, 'rock_c'], [53.6, 44.4, 2.4, 1.5, 43, 'rock_c'], [59.2, 46.6, 2.8, 1.9, 44, 'rock_b'], [63.6, 43.2, 2.2, 1.4, 45, 'rock_c'], [55.2, 51.6, 1.7, 1.0, 46, 'rock_b'], [47.2, 53.0, 2.8, 2.0, 47, 'rock_b'], [64.9, 51.8, 2.9, 2.2, 48, 'rock_c'], [50.4, 54.4, 1.5, 0.8, 49, 'rock_c'], [61.4, 54.2, 1.6, 0.9, 50, 'rock_b'], [58.2, 39.8, 1.8, 1.0, 51, 'rock_b'], [52.2, 39.2, 1.5, 0.8, 52, 'rock_c']] as const) boulder(b, x, -0.12, z, w, h, w * 0.85, s * 37, s, m);
  // old survey cairn with a white-painted post: the mark for the rope
  const m = b.detail, r = new Rng(9); for (let i = 0; i < 16; i++) { const a = r.range(0, 6.3), k = i < 9 ? 0.55 : i < 14 ? 0.3 : 0.08; soft(m, 'rock', [r.range(0.3, 0.5), r.range(0.18, 0.28), r.range(0.28, 0.44)], [57.9 + Math.cos(a) * k, 0.1 + (i < 9 ? 0 : i < 14 ? 0.24 : 0.46), 54.3 + Math.sin(a) * k], { e: 0.6, seg: 7, rings: 5, rot: [0, a, 0.1] }); } rod(m, 'plastic_white', [57.9, 0.3, 54.3], [57.98, 2.2, 54.26], 0.045, { seg: 7 }); m.box('painted_metal_red', [0.1, 0.22, 0.1], [57.96, 1.9, 54.27]); b.clipBox([1, 0.6, 1], [57.9, 0.3, 54.3], 0, { surface: 'stone' });
  // rope round an iron stake, over the edge
  rod(m, 'rust_metal', [56.6, -0.1, 54.9], [56.62, 0.55, 54.82], 0.03, { seg: 6 }); for (let i = 0; i < 4; i++) torus(m, 'sandbag', 0.055, 0.014, [56.61, 0.22 + i * 0.03, 54.86], { seg: 9, tube: 4 }); m.tube('sandbag', [[56.62, 0.26, 54.9], [56.7, 0.06, 55.3], [56.72, 0.0, 55.65], [56.74, -0.5, 55.95], [56.8, -4, 56.8]], 0.016, { seg: 5 }); for (let i = 0; i < 5; i++) torus(m, 'sandbag', 0.2 + i * 0.012, 0.016, [56.1, 0.03 + i * 0.024, 54.6], { seg: 14, tube: 4 });
  b.prop('stone_wall', 50.6, 0, 51.2, 24); b.prop('stone_wall', 62.6, 0, 48.8, -38);
}

// ------------------------------------------------------------------------------------------------ sky light
function storm(b: B) {
  const S = (id: string, group: string, dir: V3, power: number, radius: number, on: boolean) => b.light({ id, group, type: 'sun', pos: [0, 0, 0], dir, color: [1, 1, 1], power, radius, flash: true, breakable: false, on });
  // two strikes from two sides, so shadows jump about the yard; each with the glow of the whole cloud
  for (const [g, d, on] of [['boltA', [0.62, -0.6, -0.5], true], ['boltB', [-0.66, -0.52, 0.42], false]] as [string, V3, boolean][]) { S(g + 'k', g, d, 0.8, 0.015, on); S(g + '1', g, [0.1, -1, 0.1], 0.13, 0.5, on); S(g + '2', g, [-d[0], -0.55, -d[2]], 0.07, 0.5, on); S(g + '3', g, [d[2], -0.6, -d[0]], 0.06, 0.5, on); }
}

// ------------------------------------------------------------------------------------------------ markers
function marks(b: B) {
  b.mark('start', 4.2, 1.3, 56, 0);
  b.mark('pit', 3.3, -1.2, 36.6, 0); b.mark('rope', 56.6, 0, 54.3, 180);
}
