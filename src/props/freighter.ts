/** Things of the freighter Halden HM-60 (mission 11; aircraft and maker are invented), late 1950s. Metres, +X is the tail. What moves is a piece of its own with its origin in the axis it turns about. */
import { bx, rod, drumZ, torus, type Mat, type MeshBuilder, type V3 } from './kit';

const F = 'hull_black', G = 'galvanised_b', S = 'silver#spec0.4', GR = 'painted_metal_grey_c';

/** Joints of the main leg, from its upper pivot, the leg hanging straight down. */
export const LEG = {
  /** pivot to axle, tube right out; how far the tube slides in; the angle of the leg when it is up (about z, wheels aft) */ long: 1.6, slide: 0.25, up: 0.6807,
  /** the bearing of the brace; where it holds the leg; each half of it */ brace: [0.75, 0] as [number, number], lug: [0.10, -0.55] as [number, number], half: 0.43,
  /** the scissor: on the leg, on the tube, each link */ top: [-0.11, -0.70] as [number, number], low: [-0.085, -1.48] as [number, number], link: 0.40,
};
/** Turn about z that lets a piece drawn from its origin down (0, -1) point from a to b. */
const aim = (a: [number, number], b: [number, number]) => Math.atan2(b[0] - a[0], a[1] - b[1]);
/** The knee between a and b, both halves `h` long, on the side `s`. */
const knee = (a: [number, number], b: [number, number], h: number, s: 1 | -1): [number, number] => { const x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y), k = Math.sqrt(Math.max(0, h * h - d * d / 4)); return [(a[0] + b[0]) / 2 - s * y / d * k, (a[1] + b[1]) / 2 + s * x / d * k]; };
/**
 * Where every piece of the leg stands. `up` 0 = down, 1 = in the well; `load` 0 = the tube right out, 1 = right in (in the well it is always in).
 * All places are measured from the upper pivot, x aft and y up; `turn` is rotation.z. The axle is where the wheels go.
 */
export function legPose(up: number, load = up) {
  const a = up * LEG.up, c = Math.cos(a), s = Math.sin(a), of = ([x, y]: [number, number]): [number, number] => [x * c - y * s, x * s + y * c], t = LEG.slide * load;
  const lug = of(LEG.lug), k = knee(LEG.brace, lug, LEG.half, -1), top = of(LEG.top), low = of([LEG.low[0], LEG.low[1] + t]), e = knee(top, low, LEG.link, -1);
  return { leg: { at: [0, 0] as [number, number], turn: a }, oleo: { at: of([0, t]), turn: a }, axle: of([0, t - LEG.long]), brace: { at: LEG.brace, turn: aim(LEG.brace, k) }, brace_low: { at: k, turn: aim(k, lug) }, link: { at: top, turn: aim(top, e) }, link_low: { at: low, turn: aim(low, e) } };
}
/** Main leg with two tyres side by side. o.part 'leg' | 'mount' | 'oleo' | 'wheels' | 'brace' | 'brace_low' | 'link' | 'link_low'; how they stand: legPose */
export function m11_wheel(b: MeshBuilder, o: any = {}) {
  const k = o.part ?? 'leg', bar = (l: number, w: number, m: string) => bx(b, m as never, 0.05, l + 0.05, w, 0, -l - 0.025, 0);
  if (k === 'mount') { for (const s of [-1, 1]) { bx(b, 'painted_metal_green', 0.3, 0.2, 0.12, 0, -0.06, s * 0.3); bx(b, 'painted_metal_green', 0.12, 0.17, 0.02, 0.75, -0.03, s * 0.062); } bx(b, 'painted_metal_green', 1.0, 0.04, 0.1, 0.38, 0.107, 0); return; }
  if (k === 'leg') { drumZ(b, GR, 0.055, 0.66, 0, 0, 0, { seg: 10 }); rod(b, GR, [0, 0.11, 0], [0, -0.74, 0], 0.084, { seg: 12 }); for (const z of [0.052, 0.074]) b.tube(F, [[0.05, -0.05, z], [0.056, -0.65, z], [0.07, -0.8, z - 0.01], [0.052, -0.93, z - 0.03]] as V3[], 0.007, { seg: 5 }); return; }
  if (k === 'oleo') { rod(b, S, [0, -0.66, 0], [0, -1.46, 0], 0.0555, { seg: 12 }); rod(b, GR, [0, -1.42, 0], [0, -1.665, 0], 0.06, { seg: 10 }); drumZ(b, GR, 0.046, 0.66, 0, -1.6, 0, { seg: 10 }); for (const s of [-1, 1]) drumZ(b, F, 0.15, 0.03, 0, -1.6, s * 0.09, { seg: 14 }); return; }
  if (k === 'wheels') { for (const s of [-1, 1]) b.at([0, 0, s * 0.24], [Math.PI / 2, 0, 0], () => { b.lathe('tyre', [[0.3, -0.135], [0.4, -0.168], [0.5, -0.168], [0.588, -0.122], [0.592, 0], [0.588, 0.122], [0.5, 0.168], [0.4, 0.168], [0.3, 0.135]], [0, 0, 0], { seg: 22, tess: 9 }); for (const e of [-1, 1]) { const O = [[0.316, 0.134], [0.268, 0.075], [0.13, 0.062], [0.07, 0.085], [0.001, 0.12]], at = (k: number, q: number) => { const t = q / 16 * Math.PI * 2; return [Math.cos(t) * O[k][0], e * O[k][1], Math.sin(t) * O[k][0]] as V3; }; for (let k = 0; k < 4; k++) for (let q = 0; q < 16; q++) { const c = [at(k, q + 1), at(k, q), at(k + 1, q), at(k + 1, q + 1)]; if (e < 0) c.reverse(); b.quad('m11_hub', c[0], c[1], c[2], c[3], { uv: c.map((p) => [0.5 + p[0] / 0.64, 0.5 + p[2] / 0.64]) as [[number, number], [number, number], [number, number], [number, number]] }); } } }); return; }
  if (k === 'brace' || k === 'brace_low') return bar(LEG.half, k === 'brace' ? 0.09 : 0.045, GR); bar(LEG.link, k === 'link' ? 0.07 : 0.06, GR);
}

/** Where a hose begins at the wall socket: the coupling under the box, and the hook that carries it, 2.30 m over the floor. From the origin of the socket. */
export const SOCKET = { coupling: [0, -0.205, 0.05] as V3, hook: [0, 1.05, 0.28] as V3 };
const disc = (b: MeshBuilder, m: string, r: number, d: number, x: number, y: number, z: number) => drumZ(b, m as never, r, d, x, y, z, { seg: 14 });
/** Oxygen socket on a plate between two ribs. Origin: middle of the yellow box on the wall, 1.25 m over the floor; front +z. o.part 'body' | 'tap' (turns about z; 0 = shut, across the pipe; a quarter turn = open) */
export function m11_socket(b: MeshBuilder, o: any = {}) {
  if (o.part === 'tap') { bx(b, 'painted_metal_red', 0.105, 0.03, 0.02, 0.027, -0.015, 0.012); return; }
  bx(b, GR, 0.46, 0.62, 0.012, 0, -0.34, 0.006); bx(b, 'painted_metal_yellow', 0.24, 0.3, 0.08, 0, -0.15, 0.052); disc(b, F, 0.05, 0.02, 0.045, 0.075, 0.1); rod(b, S, [0, -0.15, 0.05], [0, -0.205, 0.05], 0.022, { seg: 10 });
  b.tube(G, [[0, 0.15, 0.03], [0, 0.98, 0.03], [0, 1.05, 0.08], [0, 1.05, 0.28]] as V3[], 0.012, { seg: 6 }); disc(b, F, 0.03, 0.03, 0, 1.05, 0.27);
}
/** Where the tap sits on the socket. */ export const TAP: V3 = [-0.055, -0.055, 0.094];
/** Oxygen mask on a face. Origin in its middle, front -z, straps to the back. */
export function m11_mask(b: MeshBuilder) {
  const O: [number, number, number][] = [[0, 0.062, -0.004], [0.024, 0.036, 0.024], [0.05, -0.014, 0.036], [0.042, -0.054, 0.024], [0, -0.065, 0.018], [-0.042, -0.054, 0.024], [-0.05, -0.014, 0.036], [-0.024, 0.036, 0.024]], n = O.length;
  const at = (i: number, v: number): V3 => { const [x, y, z] = O[i % n], k = 1 - v, l = Math.sin(Math.PI * v) * 0.009; return [x * k + Math.sign(x) * (0.012 * v + l), y * k - 0.02 * v + (y > 0 ? 1 : -1) * (0.012 * v + l), z * k - 0.05 * v - l * (i % n ? 1.2 : 2.2)]; };
  for (let i = 0; i < n; i++) for (const [p, q] of [[0, 0.5], [0.5, 1]]) b.quad(F, at(i, p), at(i + 1, p), at(i + 1, q), at(i, q), {}); drumZ(b, F, 0.019, 0.018, 0, -0.02, -0.055, { seg: 10 }); b.tube(F, [[0, -0.03, -0.055], [0.007, -0.078, -0.044]] as V3[], 0.01, { seg: 6 });
  for (const s of [-1, 1]) for (const [y, x0, y1] of [[0.036, 0.026, 0.066], [-0.026, 0.05, 0.012]]) b.tube('webbing', [[s * x0, y, 0.02], [s * 0.083, (y + y1) / 2, 0.085], [s * 0.078, y1, 0.13], [s * 0.012, 0.034, 0.192]] as V3[], 0.005, { seg: 4 });
}
const tri = (x: number) => 2 / Math.PI * Math.asin(Math.sin(x)), ease = (t: number) => { const q = Math.min(1, Math.max(0, t)); return q * q * (3 - 2 * q); };
/** How the empty bag lies in folds, both sheets the same way. tools/hd-props/sets/m11b.py has the same line. */
const wave = (x: number, y: number) => ease(-y / 0.05) * (0.0085 * tri(47 * x + 9 * y + 1.3 * Math.sin(23 * y)) + 0.005 * tri(29 * x - 58 * y + 2 * Math.sin(31 * x)));
/**
 * Lets the air out of the bag: `fill` 1 = full as it is drawn, 0 = empty. Every point of the full bag has its place in the empty one, so this works for both looks and every size of the model.
 * `full` and `normals` are the points and normals as drawn, in metres from the bag's origin; the results go to `out` and `outN` (never the same arrays, or it creeps).
 */
export function breathe(full: ArrayLike<number>, normals: ArrayLike<number>, fill: number, out: Float32Array, outN: Float32Array) {
  const f = Math.min(1.15, Math.max(0, fill)), a = 1.05 - 0.05 * f, b = 1.02 - 0.02 * f, c = 0.1 + 0.9 * f, e = Math.max(0, 1 - f), h = 0.0015;
  for (let i = 0; i < full.length; i += 3) {
    const x = full[i], y = full[i + 1], w = wave(x, y), wx = (wave(x + h, y) - wave(x - h, y)) / (2 * h) * e, wy = (wave(x, y + h) - wave(x, y - h)) / (2 * h) * e;
    out[i] = x * a; out[i + 1] = y * b; out[i + 2] = full[i + 2] * c + w * e;
    const nz = normals[i + 2] / c, nx = (normals[i] - wx * nz) / a, ny = (normals[i + 1] - wy * nz) / b, l = Math.hypot(nx, ny, nz) || 1; outN[i] = nx / l; outN[i + 1] = ny / l; outN[i + 2] = nz / l;
  }
}
/** Breathing bag, drawn full, 0.18 x 0.28 x 0.07. Origin in the middle of its top; breathe() lets the air out. */
export function m11_bag(b: MeshBuilder) {
  const P: [number, number, number][] = [[-0.018, 0.024, 0.006], [-0.05, 0.06, 0.022], [-0.085, 0.09, 0.03], [-0.17, 0.09, 0.035], [-0.23, 0.086, 0.032], [-0.265, 0.066, 0.018], [-0.29, 0.03, 0.002]], n = 12;
  const ring = ([y, w, d]: [number, number, number]) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** 0.7 * w, y, Math.sign(s) * Math.abs(s) ** 0.9 * d] as V3; });
  for (let k = 0; k < P.length - 1; k++) { const u = ring(P[k]), v = ring(P[k + 1]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; const c = [v[j], v[i], u[i], u[j]]; b.quad('m11_bagcloth', c[0], c[1], c[2], c[3], { uv: c.map((p) => [0.5 + p[0] / 0.3, -p[1] / 0.3]) as [[number, number], [number, number], [number, number], [number, number]] }); } } rod(b, F, [0, 0, 0], [0, -0.03, 0], 0.021, { seg: 10 });
}
/** Hand wheel of an air valve, origin in the hub, axis x. o.kind 'out' (red, r 0.17) | 'in' (green, r 0.12) */
export function m11_valve(b: MeshBuilder, o: any = {}) {
  const red = o.kind !== 'in', r = red ? 0.17 : 0.12, m = red ? 'painted_metal_red' : 'painted_metal_green'; torus(b, m, r - 0.012, 0.012, [0, 0, 0], { rot: [0, 0, Math.PI / 2], seg: 22, tube: 6 });
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; rod(b, m, [0, 0, 0], [0, Math.cos(a) * (r - 0.015), Math.sin(a) * (r - 0.015)], 0.01, { seg: 5 }); } b.cyl(F, 0.03, 0.03, 0.06, [0, 0, 0], { rot: [0, 0, Math.PI / 2], seg: 10 }); b.cyl(F, 0.012, 0.012, 0.055, [0.0575, 0, 0], { rot: [0, 0, Math.PI / 2], seg: 6 }); /* the spindle, into the wall */
}
/** Height of a section on the wall over its wheels, 0 to 10 (thousand metres). Origin in the hub at the back, axis x, face to -x. o.part 'case' | 'needle' (about x; straight up = 5) */
export function m11_dial(b: MeshBuilder, o: any = {}) {
  if (o.part === 'needle') { bx(b, 'office_wall_c', 0.004, 0.205, 0.008, -0.04, -0.05, 0); return; }
  b.cyl(F, 0.215, 0.215, 0.036, [-0.018, 0, 0], { rot: [0, 0, Math.PI / 2], seg: 24 }); for (let i = 0; i <= 10; i++) { const a = -2.2 + i * 0.44; b.box('office_wall_c', [0.003, 0.03, 0.007], [-0.0375, Math.cos(a) * 0.175, -Math.sin(a) * 0.175], { rot: [-a, 0, 0], tess: 9 }); }
}

/** Hub of the yoke on the column, which leans about z at the floor. */ export const YOKE: V3 = [0.18, 0.72, 0];
/** Control column. Origin on the floor, whoever holds it sits at +x. o.part 'column' (about z, +-8 degrees) | 'yoke' (origin in its hub, about x) */
export function m11_column(b: MeshBuilder, o: any = {}) {
  if (o.part === 'yoke') { bx(b, F, 0.026, 0.07, 0.26, 0.008, -0.03, 0); for (const s of [-1, 1]) b.tube(F, [[0.008, -0.004, s * 0.11], [0.012, 0.04, s * 0.17], [0.014, 0.095, s * 0.178], [0.004, 0.14, s * 0.166]] as V3[], 0.016, { seg: 6 }); b.cyl(GR, 0.034, 0.034, 0.07, [-0.01, 0, 0], { rot: [0, 0, Math.PI / 2], seg: 12 }); return; }
  bx(b, F, 0.24, 0.02, 0.22, 0.02, 0, 0); b.tube(GR, [[0, 0.02, 0], [0.012, 0.25, 0], [0.05, 0.46, 0], [0.15, 0.7, 0]] as V3[], 0.03, { seg: 8 }); b.cyl(GR, 0.05, 0.05, 0.07, [0.098, 0.72, 0], { rot: [0, 0, Math.PI / 2], seg: 12 });
}
/** Where the axes of the pedestal lie (both along z). */ export const PEDESTAL = { trim: [0.06, 0.505, 0] as V3, throttles: [-0.1, 0.585, 0] as V3 };
/** Pedestal between the pilots, 0.62 x 0.42 x 0.62. Origin floor middle. o.part 'body' | 'trim' (both wheels, about z) | 'throttles' (four levers, about z, 0 = upright) */
export function m11_pedestal(b: MeshBuilder, o: any = {}) {
  if (o.part === 'trim') { for (const s of [-1, 1]) { drumZ(b, F, 0.13, 0.018, 0, 0, s * 0.226, { seg: 20 }); b.box('office_wall_c', [0.036, 0.022, 0.021], [0.1155, 0, s * 0.226], { tess: 9 }); } drumZ(b, G, 0.011, 0.43, 0, 0, 0, { seg: 6 }); return; }
  if (o.part === 'throttles') { for (let i = 0; i < 4; i++) { const z = -0.0825 + i * 0.055; bx(b, S, 0.016, 0.17, 0.006, 0, 0, z); bx(b, F, 0.03, 0.04, 0.04, 0, 0.162, z); } drumZ(b, G, 0.013, 0.22, 0, 0, 0, { seg: 6 }); return; }
  bx(b, GR, 0.62, 0.52, 0.4, 0, 0, 0); bx(b, GR, 0.48, 0.085, 0.4, -0.07, 0.52, 0); b.box('control_panel', [0.3, 0.012, 0.28], [-0.1, 0.612, 0], { uv: 'fit', tess: 9 }); b.box('control_panel', [0.16, 0.012, 0.36], [0.24, 0.557, 0], { uv: 'fit', tess: 9, rot: [0, 0, -0.52] });
}
/** Hubs of the two pointers and middles of the three lamps on the engineer's panel. */
export const ENGINEER = { fore: [-0.14, 1.26, -0.114] as V3, aft: [0.14, 1.26, -0.114] as V3, lamp_height: [-0.18, 1.02, -0.114] as V3, lamp_ramp: [0, 1.02, -0.114] as V3, lamp_trim: [0.18, 1.02, -0.114] as V3, lamp_door: [0, 0.945, -0.114] as V3 };
/** The engineer's wall of dials, 1.5 long, front -z, back at z 0, origin on the floor. o.part 'body' | 'fore' | 'aft' (pointers about z, 0 = straight up) | 'lamp_height' | 'lamp_ramp' | 'lamp_trim' | 'lamp_door' (o.on: lit) */
export function m11_engineer(b: MeshBuilder, o: any = {}) {
  const k: string = o.part ?? 'body', face = (x: number, y: number, r: number) => { drumZ(b, F, r, 0.018, x, y, -0.123, { seg: 14 }); for (let i = 0; i <= 5; i++) { const a = -2.2 + i * 0.88; b.box('office_wall_c', [r * 0.05, r * 0.2, 0.002], [x + Math.sin(a) * r * 0.75, y + Math.cos(a) * r * 0.75, -0.133], { rot: [0, 0, -a], tess: 9 }); } };
  if (k === 'fore' || k === 'aft') { bx(b, 'office_wall_c', 0.006, 0.13, 0.003, 0, -0.033, -0.022); return; }
  if (k.startsWith('lamp')) { const c = k === 'lamp_ramp' ? 'red' : 'yellow'; bx(b, F, 0.112, 0.062, 0.012, 0, -0.031, -0.006); b.box((o.on ? (c === 'red' ? 'glow_red#glow1' : 'glow_sodium#glow1') : 'painted_metal_' + c) as Mat, [0.098, 0.048, 0.01], [0, 0, -0.014], { tess: 9, tint: o.on ? 1 : 0.35 }); return; }
  bx(b, GR, 1.5, 1.4, 0.1, 0, 0.25, -0.05); bx(b, 'painted_metal_green', 1.46, 0.86, 0.014, 0, 0.775, -0.107, { tint: 0.7 }); for (const x of [-0.7, 0.7]) bx(b, GR, 0.06, 0.25, 0.09, x, 0, -0.05); bx(b, GR, 1.5, 0.03, 0.42, 0, 0.73, -0.31); b.box('control_panel', [1.36, 0.42, 0.01], [0, 0.5, -0.104], { uv: 'fit', tess: 9 });
  for (const s of [-1, 1]) { face(s * 0.14, 1.26, 0.13); for (const x of [0.4, 0.565]) for (const y of [1.05, 1.26]) face(s * x, y, 0.072); } for (const x of [-0.21, -0.07, 0.07, 0.21]) face(x, 1.545, 0.052);
}

/** Seat of the crew, whoever sits in it looks to -x. Origin floor middle; pan 0.45 high, back to 1.22. o.part 'body' | 'harness' (buckled on the empty seat, same origin) */
export function m11_seat(b: MeshBuilder, o: any = {}) {
  if (o.part === 'harness') { for (const s of [-1, 1]) { b.tube('webbing', [[0.2, 0.93, s * 0.085], [0.32, 1.05, s * 0.08], [0.2, 0.98, s * 0.082], [0.16, 0.6, s * 0.075], [0.1, 0.49, s * 0.04]] as V3[], 0.012, { seg: 4 }); b.tube('webbing', [[0.15, 0.345, s * 0.238], [0.13, 0.43, s * 0.236], [0.075, 0.484, s * 0.185], [0.01, 0.481, s * 0.035]] as V3[], 0.012, { seg: 4 }); } b.cyl(S, 0.03, 0.03, 0.018, [0.004, 0.488, 0], { seg: 12 }); return; }
  for (const s of [-1, 1]) { bx(b, S, 0.54, 0.03, 0.05, 0, 0, s * 0.15); b.box(GR, [0.4, 0.02, 0.02], [0.04, 0.655, s * 0.241], { tess: 9 }); b.box('leather_brown', [0.27, 0.034, 0.045], [0, 0.677, s * 0.2275], { tess: 9 }); }
  bx(b, GR, 0.36, 0.05, 0.36, 0, 0.03, 0); bx(b, GR, 0.22, 0.24, 0.18, 0.01, 0.08, 0); bx(b, GR, 0.44, 0.03, 0.45, 0, 0.315, 0); bx(b, 'leather_brown', 0.46, 0.095, 0.44, -0.02, 0.345, 0); bx(b, 'm11_fleece', 0.42, 0.018, 0.41, -0.045, 0.438, 0);
  const t = -0.14; b.box('leather_brown', [0.1, 0.6, 0.43], [0.265, 0.71, 0], { rot: [0, 0, t], tess: 9 }); b.box(GR, [0.022, 0.62, 0.44], [0.32, 0.7, 0], { rot: [0, 0, t], tess: 9 }); b.box('m11_fleece', [0.018, 0.48, 0.36], [0.205, 0.73, 0], { rot: [0, 0, t], tess: 9 }); b.box('leather_brown', [0.07, 0.15, 0.27], [0.345, 1.14, 0], { rot: [0, 0, t], tess: 9 });
}
/** Hook in the wheel well with an empty loop of harness, wall at z -0.135, front +z. Origin where a strap lies in the hook. */
export function m11_hook(b: MeshBuilder) {
  b.box(GR, [0.1, 0.15, 0.012], [0, -0.004, -0.129], { tess: 9 }); b.tube(G, [[0, -0.045, -0.122], [0, -0.034, -0.009], [0, -0.012, 0.003], [0, 0.036, 0.026]] as V3[], 0.009, { seg: 6 });
  b.tube('webbing', [[-0.01, -0.02, -0.003], [-0.052, -0.2, -0.023], [-0.02, -0.434, -0.038], [0.048, -0.33, -0.033], [0.046, -0.19, -0.021], [0.01, -0.02, -0.003]] as V3[], 0.012, { seg: 4 }); b.box('webbing', [0.038, 0.13, 0.004], [-0.026, -0.5, -0.042], { tess: 9 }); b.box(S, [0.04, 0.03, 0.004], [-0.026, -0.585, -0.046], { tess: 9 });
}
/** Parachute in its pack, 0.45 x 0.60 x 0.22. Origin where its carrying strap lies on the hook; the side on a man's back is -z. */
export function m11_chute(b: MeshBuilder) {
  b.box('m11_tarp_olive', [0.43, 0.5, 0.18], [0, -0.335, 0.035], { tess: 9 }); for (const x of [-0.11, 0.11]) { b.box('webbing', [0.036, 0.49, 0.004], [x, -0.335, 0.128], { tess: 9 }); b.box('webbing', [0.044, 0.44, 0.006], [x * 1.2, -0.29, -0.066], { tess: 9 }); }
  b.tube('webbing', [[-0.05, -0.1, 0.045], [-0.018, -0.006, 0.002], [0.018, -0.006, 0.002], [0.05, -0.1, 0.045]] as V3[], 0.007, { seg: 4 }); b.box('painted_metal_red', [0.045, 0.075, 0.012], [-0.162, -0.207, 0.132], { tess: 9 });
  for (const e of [-1, 1]) { b.tube('webbing', [[e * 0.05, -0.58, -0.05], [e * 0.07, -0.655, -0.06], [e * 0.13, -0.67, -0.06], [e * 0.16, -0.58, -0.05]] as V3[], 0.007, { seg: 4 }); b.tube('webbing', [[e * 0.13, -0.1, -0.05], [e * 0.135, -0.25, -0.112], [e * 0.13, -0.42, -0.112], [e * 0.12, -0.55, -0.055]] as V3[], 0.009, { seg: 4 }); } /* the leg loops hang below, the shoulder straps stand off the back */
}

/** One metre of roller track along x, 0.15 wide, 0.055 high. Origin floor middle; laid end to end. */
export function m11_track(b: MeshBuilder) { bx(b, S, 1, 0.004, 0.148, 0, 0, 0); for (const s of [-1, 1]) bx(b, S, 1, 0.044, 0.006, 0, 0, s * 0.071); for (let i = 0; i < 4; i++) drumZ(b, S, 0.0205, 0.107, -0.375 + i * 0.25, 0.034, 0, { seg: 8 }); }
/** Tile of the ball mat, 0.50 x 0.50 x 0.045. Origin floor middle. */
export function m11_balls(b: MeshBuilder) { bx(b, GR, 0.5, 0.0235, 0.5, 0, 0, 0); b.box('m11_ballmat', [0.5, 0.001, 0.5], [0, 0.0239, 0], { tess: 9 }); for (let i = 0; i < 7; i++) for (let k = 0; k < 7; k++) b.cyl(S, 0.004, 0.015, 0.02, [-0.25 + (i + 0.5) / 14, 0.0345, -0.25 + (k + 0.5) / 14], { seg: 4 }); }
/** Tie-down ring in its dish, 0.12 x 0.12 x 0.03. */
export function m11_ring(b: MeshBuilder) { b.cyl(GR, 0.052, 0.06, 0.01, [0, 0.005, 0], { seg: 12 }); bx(b, G, 0.018, 0.013, 0.04, -0.02, 0.008, 0); b.tube(S, [[-0.02, 0.019, -0.03], [0.012, 0.0215, -0.03], [0.034, 0.0235, 0], [0.012, 0.0215, 0.03], [-0.02, 0.019, 0.03]] as V3[], 0.0055, { seg: 5 }); }
/** Chain with its lever tensioner, 1.6 long: origin at the hook in the floor, runs along +y, lever towards +x. */
export function m11_chain(b: MeshBuilder) {
  /* links: ovals of wire, each turned a quarter against the one before, a little towards each other so that none is seen as a mere line */
  for (const [y0, y1] of [[0.02, 0.6], [0.95, 1.58]]) { const n = Math.round((y1 - y0) / 0.082), p = (y1 - y0) / n; for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * p, t = i % 2 ? 0.3 : Math.PI / 2 - 0.3, path: V3[] = []; for (let k = 0; k <= 6; k++) { const f = k / 6 * Math.PI * 2, w = Math.sin(f) * 0.026; path.push([w * Math.cos(t), y + Math.cos(f) * (p / 2 + 0.014), w * Math.sin(t)]); } b.tube(G, path, 0.0085, { seg: 3 }); } }
  rod(b, 'painted_metal_red', [0, 0.6, 0], [0, 0.95, 0], 0.02, { seg: 8 }); b.box('painted_metal_red', [0.01, 0.31, 0.024], [0.034, 0.725, 0], { tess: 9 }); for (const y of [0.005, 1.595]) b.box(S, [0.044, 0.04, 0.015], [0, y, 0], { tess: 9 }); }

/** Spare engine on its frame under a blue sheet, 1.76 x 1.96, 0.50 to 1.85. What lies beneath shows: the round cowl, the nose (+x) and the stumps of the blades; three ropes tie the sheet down. Origin: middle of its cradle, on the floor. */
export function m11_engine(b: MeshBuilder) {
  const C: Mat = 'm11_tarp_blue', B: Mat = 'painted_metal_blue', Y = 1.17, X = { rot: [0, 0, -Math.PI / 2] as V3, seg: 14 }; b.box(F, [1.76, 0.02, 1.96], [0, 0.51, 0], { tess: 9 });
  for (const s of [-1, 1]) { b.box(B, [1.7, 0.07, 0.08], [0, 0.557, s * 0.86], { tess: 9 }); b.box(B, [0.08, 0.07, 1.72], [s * 0.8, 0.557, 0], { tess: 9 }); }
  /* the sheet in slices along x, each from its foot over the shoulder to the ridge as z, y; the same outline as the realistic one */
  const cut: [number, [number, number][]][] = [[-0.87, [[0.34, 0.84], [0.36, 1.05], [0.32, 1.3], [0.18, 1.46], [0, 1.5]]], [-0.62, [[0.74, 0.6], [0.58, 1], [0.52, 1.3], [0.36, 1.56], [0, 1.68]]], [-0.36, [[0.53, 0.64], [0.565, 1], [0.565, 1.3], [0.42, 1.6], [0, 1.74]]], [-0.1, [[0.68, 0.64], [0.63, 1], [0.58, 1.3], [0.42, 1.64], [0, 1.8]]], [0.17, [[0.53, 0.63], [0.565, 1], [0.565, 1.3], [0.42, 1.6], [0, 1.75]]], [0.38, [[0.62, 0.6], [0.6, 1], [0.54, 1.3], [0.36, 1.58], [0, 1.7]]], [0.5, [[0.5, 0.6], [0.49, 1], [0.44, 1.26], [0.24, 1.46], [0, 1.54]]], [0.68, [[0.86, 0.6], [0.74, 0.98], [0.58, 1.26], [0.14, 1.38], [0, 1.44]]], [0.87, [[0.88, 0.58], [0.52, 0.86], [0.3, 1], [0.12, 1.05], [0, 1.07]]]];
  for (let i = 0; i + 1 < cut.length; i++) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const [x0, A] = cut[i], [x1, D] = cut[i + 1], v = [[x0, A[k][1], s * A[k][0]], [x1, D[k][1], s * D[k][0]], [x1, D[k + 1][1], s * D[k + 1][0]], [x0, A[k + 1][1], s * A[k + 1][0]]] as V3[]; if (s < 0) v.reverse(); b.quad(C, v[0], v[1], v[2], v[3], {}); }
  for (const e of [0, cut.length - 1]) { const [x, A] = cut[e], o = [...A.map(([z, y]) => [x, y, z] as V3), ...A.slice(0, -1).reverse().map(([z, y]) => [x, y, -z] as V3)]; if (e) o.reverse(); b.poly(C, o, {}); }
  for (const [x, r] of [[-0.36, 0.575], [0.17, 0.575]]) b.cyl('webbing', r, r, 0.02, [x, Y, 0], X);
}
/** Cooling plant half under a red sheet, 1.10 x 1.96, 0.50 to 1.42, two fans at each end (+-x). Origin as m11_engine. */
export function m11_cooler(b: MeshBuilder) { b.box(F, [1.1, 0.02, 1.96], [0, 0.51, 0], { tess: 9 }); b.box(GR, [0.98, 0.76, 1.86], [0, 0.9, 0], { tess: 9 }); b.box('m11_tarp_red', [1.09, 0.42, 1.93], [0, 1.17, 0], { tess: 0.6 }); for (const e of [-1, 1]) for (const z of [-0.46, 0.46]) { b.cyl(F, 0.35, 0.35, 0.03, [e * 0.505, 0.885, z], { rot: [0, 0, Math.PI / 2], seg: 14 }); for (let i = 0; i < 3; i++) b.box(S, [0.006, 0.66, 0.012], [e * 0.523, 0.885, z], { rot: [i * Math.PI / 3 + 0.5, 0, 0], tess: 9 }); } }
/** Pieces of the steel cradle under a load, 2.0 wide, top at 0.50, open below. o.part 'end' (origin on the floor at the outer face, reaches towards -x) | 'mid' (cross beam) | 'edge' (1 m of rim, skid and rail along x, outer face at z 0, inside -z) */
export function m11_cradle(b: MeshBuilder, o: any = {}) {
  const B: Mat = 'painted_metal_blue';
  if (o.part === 'edge') { b.box(S, [1, 0.05, 0.2], [0, 0.085, -0.105], { tess: 9 }); b.box(S, [1, 0.09, 0.14], [0, 0.155, -0.13], { tess: 9 }); b.box(B, [1, 0.08, 0.085], [0, 0.46, -0.0475], { tess: 9 }); return; }
  b.box(B, [0.09, 0.08, 1.86], [o.part === 'mid' ? 0 : -0.06, 0.46, 0], { tess: 9 }); if (o.part === 'mid') return;
  for (const s of [-1, 1]) { b.box(B, [0.12, 0.22, 0.12], [-0.09, 0.317, s * 0.88], { tess: 9 }); b.box(S, [0.2, 0.014, 0.26], [-0.13, 0.207, s * 0.86], { tess: 9 }); b.box(B, [0.44, 0.03, 0.055], [-0.355, 0.325, s * 0.88], { rot: [0, 0, -0.54], tess: 9 }); }
}
/** Two bunks one over the other, 1.9 long, lying heights 0.50 and 1.18. Origin on the floor at the wall, middle of the length; wall +z, open side -z, heads towards +x. */
export function m11_bunk(b: MeshBuilder) {
  for (const [y, z0, z1] of [[0.5, -0.8, 0], [1.18, -0.84, -0.18]]) { const z = (z0 + z1) / 2, w = z1 - z0; b.box(GR, [1.9, 0.034, w], [0, y - 0.1, z], { tess: 9 }); 
    /* slept in: the mattress sags in the middle, the blanket lies on it and one corner hangs over the edge, the pillow is round */ const X = [-0.92, -0.72, -0.5, -0.25, 0, 0.25, 0.42, 0.65, 0.92], f0 = z0 + 0.025, f1 = z1 - 0.025, dip = (x: number, c: number) => 0.045 * Math.cos((x / 0.92) * Math.PI / 2) * Math.sin(Math.PI * Math.min(1, Math.max(0, (c - f0) / (f1 - f0))) * 0.8 + 0.3), Z = [f1, z, f0], top = (x: number, c: number, up = 0): V3 => [x, y + 0.003 + up - dip(x, c), c];
    for (let i = 0; i < X.length - 1; i++) { const [a, c] = [X[i], X[i + 1]]; for (let k = 0; k < 2; k++) b.quad('bed_linen', top(a, Z[k]), top(c, Z[k]), top(c, Z[k + 1]), top(a, Z[k + 1]), { tess: 9 }); b.quad('bed_linen', [c, y - 0.087, f0], [a, y - 0.087, f0], top(a, f0), top(c, f0), { tess: 9, tint: 0.85 }); if (c > 0.43) continue;
      const hang = (x: number) => 0.075 + 0.02 * Math.sin(x * 11 + y * 5) + 0.24 * Math.max(0, (-0.3 - x) / 0.62), P = (x: number): V3[] => [top(x, f1, 0.02), top(x, z, 0.026), top(x, f0 + 0.03, 0.024), [x, y - 0.012 - dip(x, f0), f0 - 0.022], [x + 0.02 * Math.sin(x * 9), y - hang(x), f0 - 0.028 - 0.012 * Math.sin(x * 14)]], p = P(a), q = P(c); for (let k = 0; k < 4; k++) b.quad('wool_olive', p[k], q[k], q[k + 1], p[k + 1], { tess: 1, tint: k === 3 ? 0.8 : 1 }); if (c > 0.41) /* its upper end is turned back */ b.quad('bed_linen', top(c - 0.13, f1, 0.032), top(c + 0.03, f1, 0.03), top(c + 0.03, f0 + 0.02, 0.03), top(c - 0.13, f0 + 0.02, 0.034), { tess: 9 }); }
    /* a flat grid pushed up in the middle: a ball would pinch the cloth together at its ends */ { const N = 4, h = (w - 0.14) / 2, pt = (i: number, k: number): V3 => { const u = (i / N) * 2 - 1, v = (k / N) * 2 - 1; return [0.72 + u * 0.18 * (1 - 0.08 * v * v), y - 0.012 + 0.108 * (1 - u ** 4) * (1 - v ** 4), z - v * h * (1 - 0.06 * u * u)]; }; for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { /* every corner folds from its tip to the middle: split the other way it is cut off, and that is seen as a notch */ const q = [pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)]; if ((i < N / 2) !== (k < N / 2)) q.push(q.shift()!); const rim = i === 0 || k === 0 || i === N - 1 || k === N - 1; b.quad('bed_linen', q[0], q[1], q[2], q[3], { tess: 9, tint: rim ? 1.02 : 1.24 }); } } }
  for (const x of [-0.94, 0.94]) { rod(b, GR, [x, 0, -0.8], [x, 1.3, -0.822], 0.017, { seg: 6 }); rod(b, GR, [x, 0, -0.02], [x, 0.4, -0.02], 0.015, { seg: 6 }); rod(b, GR, [x, 1.08, -0.198], [x, 1.02, -0.01], 0.012, { seg: 5 }); } rod(b, GR, [0.25, 1.3, -0.822], [0.94, 1.3, -0.822], 0.012, { seg: 5 }); rod(b, GR, [0.25, 1.3, -0.822], [0.25, 1.08, -0.822], 0.012, { seg: 5 });
}
/** The crew's ladder in its rack, 0.10 to 2.40, 0.45 wide (z), flat against x; a canvas cover 0.62 wide over its +x side. Origin on the floor. */
export function m11_ladder(b: MeshBuilder) { for (const s of [-1, 1]) b.box(S, [0.05, 2.3, 0.026], [0, 1.25, s * 0.2], { tess: 9 }); for (let i = 0; i < 8; i++) drumZ(b, S, 0.0135, 0.385, 0, 0.35 + i * 0.28, 0, { seg: 6 }); for (const y of [0.16, 2.3]) b.box(GR, [0.016, 0.05, 0.5], [-0.036, y, 0], { tess: 9 }); b.box('m11_tarp_olive', [0.03, 1.3, 0.62], [0.045, 1.11, 0], { tess: 0.6 }); }
