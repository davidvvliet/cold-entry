/** THE CHECK-IN: the bank's roof, where the game begins. Everything a roof of 1971 has collected by 1984; nothing ends in the air, everything stands on, hangs from or runs into something. The air unit is in plant.ts. */
import { Pen, part, type House } from '../../world/outside';
import type { LevelBuilder } from '../../world/builder';
import type { V2, V3 } from '../../core/mesh';
import { puddle } from '../../world/outside/wet';
import { ROOF } from './levels';

const Z = 'galvanised', G = 'painted_metal_grey_c', K = 'hull_black', C = 'concrete_stained', LAG = 'pipe_lagged', X1 = 40, WALL = 12.2, WAY = 8.66;
/** x along the plant room's wall as seen from the roof, of a point given in the level's metres. */
const w = (x: number) => X1 - x;

/** The plant room: trapezoid sheet on a concrete kerb, cover strips, louvre banks, works windows, a steel door under a canopy. */
export const PLANTROOM: House = {
  box: [0, ROOF, WALL, X1, 8.4, 14.1], sides: 'n', lang: 'de', stuff: { wall: 'corrugated_b', stone: C, trim: Z, tin: Z }, wear: 0.75, splash: true,
  plinth: { h: 0.3, out: 0.05, mat: C, ledge: Z }, bays: { every: 3.6, w: 0.13, out: 0.028, mat: Z }, bands: [{ y: 2.62, h: 0.08, out: 0.035, mat: Z, tint: 0.8 }], top: { kind: 'board', out: 0.085, h: 0.34, mat: G },
  fake: [{ at: [w(23.6), 1.45, 1.9, 0.75], kind: 'steel', cols: 4, rows: 2, frame: G }, { at: [w(16.2), 1.45, 1.9, 0.75], kind: 'steel', cols: 4, rows: 2, frame: G, lit: 'plastic_cream#glow0.35', tint: 0.5 }],
  own: { n: ({ P }) => plantWall(P) },
};
function plantWall(P: Pen) {
  // the door: folded steel frame, threshold, hinges, closer, push plate, and a sheet canopy over it and the lamp
  const d = w(20); for (const q of [-1, 1]) P.block(G, d + q * 0.545 - 0.045, d + q * 0.545 + 0.045, 0, 2.19, 0, 0.09, { own: true, turn: true, ch: 0.004 }); P.block(G, d - 0.59, d + 0.59, 2.1, 2.19, 0, 0.09, { own: true, ch: 0.004 }); P.block(Z, d - 0.6, d + 0.6, 0, 0.05, 0, 0.3, { ch: 0.006 });
  for (const y of [0.3, 1.05, 1.8]) P.tube(K, [[d - 0.49, y - 0.06, 0.075], [d - 0.49, y + 0.06, 0.075]], 0.013); P.block(Z, d + 0.3, d + 0.45, 0.85, 1.25, 0.06, 0.066, { own: true }); P.tube(K, [[d + 0.4, 1.02, 0.07], [d + 0.4, 1.02, 0.11], [d + 0.26, 1.02, 0.115]], 0.011); P.block(K, d - 0.42, d - 0.12, 1.96, 2.03, 0.06, 0.11, { ch: 0.006 }); part.canopy(P, d - 1.35, d + 0.85, 2.72, 0.85, { mat: Z, frame: G });
  // louvre banks of the plant behind, with a sill that throws the water off
  for (const [x, y, a, h] of [[30.4, 1.0, 2.3, 1.35], [13.0, 0.85, 2.2, 1.5], [9.4, 0.85, 2.2, 1.5], [4.3, 1.9, 1.7, 0.6], [37.4, 1.0, 2.0, 1.35]]) { part.louvre(P, w(x), y, a, h, { mat: G, gap: 0.11 }); P.block(Z, w(x) - a / 2 - 0.08, w(x) + a / 2 + 0.08, y - 0.07, y - 0.03, 0, 0.11, { ch: 0.004 }); for (const q of [-1, 1]) part.washed(P, w(x) + q * a * 0.44, y - 0.07, 0.35, 0.6, 'rust'); }
  part.extractor(P, w(26.6), 2.05, 0.95, { mat: G }); part.washed(P, w(26.6), 1.55, 1.1, 1.1, 'runs'); P.decal(part.SOOT[0], part.SOOT[1], w(26.6), 2.95, 1.2, 0.8, { tint: 0.6 });
  // two pipes on brackets over the band, each out of the wall and into it again
  for (const [y, a, e, m] of [[3.02, 34.9, 6.4, LAG], [3.2, 34.9, 7.3, 'pipe_b']] as const) { P.tube(m, [[w(a), y, 0.0], [w(a), y, 0.075], [w(e), y, 0.075], [w(e), y, 0]], y < 3.1 ? 0.058 : 0.038, { seg: 10 }); for (const x of [a, e]) P.knob(Z, [[0.1, 0], [0.1, 0.012], [0, 0.013]], w(x), y); }
  for (let x = 7.6; x < 34; x += 2.1) { P.block(Z, w(x) - 0.02, w(x) + 0.02, 2.92, 3.28, 0, 0.012, { own: true, turn: true }); P.block(Z, w(x) - 0.015, w(x) + 0.015, 2.945, 2.965, 0, 0.12, { own: true }); P.block(Z, w(x) - 0.015, w(x) + 0.015, 3.145, 3.165, 0, 0.12, { own: true }); }
  // supply: board, conduits to the lamp, the sign and the aerials
  part.fuseBox(P, w(21.95), 1.0, 0.6, 0.8, { mat: G, lang: 'de' }); part.sign(P, 'de', 'volt', w(21.95), 2.05, 0.26); part.cable(P, [[w(21.8), 1.8], [w(21.8), 2.5], [w(20.95), 2.5]], { r: 0.012 }); part.cable(P, [[w(22.1), 1.8], [w(22.1), 2.52], [w(12.4), 2.52], [w(12.4), 3.98]], { r: 0.014 }); part.cable(P, [[w(22.05), 1.0], [w(22.05), 0.32]], { r: 0.022 });
  part.sign(P, 'de', 'danger', w(18.45), 1.6, 0.5); part.ladder(P, w(6.2), 2.3, 4.45, { mat: Z });
  // rain from the plant's own roof: an outlet through the board into a hopper
  for (const x of [38.9, 25.05, 7.35, 1.2]) part.rainPipe(P, w(x), 3.62, 0.03, { mat: Z, hopper: true });
}

export function roofscape(b: LevelBuilder) {
  /** bodies: they throw shadows */ const D = new Pen(b.detail, b.noshadow); /** thin things on the ground: in the shadow of others, without one of their own */ const N = new Pen(b.noshadow, b.noshadow); /** sheet on the parapet */ const O = new Pen(b.outer, b.outerFlat);
  parapet(O); path(N); rails(N); conductor(N); sign(b, D, N); cowls(b, D); cooling(b, D); lights(b, D); vents(b, D); aerials(D);
  // rain that has not found a gully: long shallow pools where the slab sags between its beams, along the kerb and on the way itself
  const wet = (line: V2[], w: number, seed: number) => puddle(b, line, ROOF, w, 'gravel_b', { rim: 0.22, seed });
  wet([[23.0, 4.5], [25.3, 4.3], [28.0, 3.6], [30.6, 4.2]], 1.0, 1); wet([[28.0, 7.4], [29.8, 6.7], [32.0, 6.9]], 1.3, 2); wet([[31.6, 11.2], [33.6, 10.9], [35.8, 11.3]], 0.9, 3); wet([[15.8, 6.4], [17.0, 6.0], [19.4, 6.6], [21.2, 6.1]], 1.1, 4); wet([[4.4, 5.6], [4.6, 7.4], [4.2, 9.8]], 0.9, 5); wet([[8.6, 10.4], [11.0, 10.9], [12.7, 10.6]], 0.8, 6);
}

/** Felt turned up at the foot under a clamped strip, a sheet coping with drips and a cover over every joint. */
function parapet(P: Pen) {
  const inner = (p: V3, yaw: number, L: number) => P.at(p, [0, yaw, 0], () => {
    P.run('tarpaulin_b', [[0.09, 0], [0.05, 0.05], [0.014, 0.1], [0.012, 0.31]], 0, L, null, null, { tint: 0.5 }); P.block(Z, 0, L, 0.3, 0.335, 0, 0.018, { own: true, ch: 0.002, tint: 0.9 }); for (let x = 0.3; P.fine && x < L; x += 0.4) P.knob(K, [[0.008, 0], [0.006, 0.004], [0, 0.005]], x, 0.318, 0.018, { seg: 6 });
    P.run(Z, [[0, 0.78], [0.03, 0.775], [0.034, 0.86], [-0.15, 0.878]], 0, L); for (let x = 1.4; x < L; x += 2.5) { P.block(Z, x - 0.07, x + 0.07, 0.772, 0.868, 0, 0.04, { own: true, tint: 0.85 }); P.quad(Z, [x - 0.07, 0.866, 0.04], [x + 0.07, 0.866, 0.04], [x + 0.07, 0.884, -0.3], [x - 0.07, 0.884, -0.3], { own: true, tint: 0.9 }); part.washed(P, x, 0.77, 0.3, 0.42, 'lime'); }
    for (let i = 0; i * 3.1 < L - 1; i++) P.decal(part.DAMP[0], part.DAMP[1], 1.2 + i * 3.1, 0.52, 2.6, 0.45, { flip: i % 2 > 0, tint: 0.7 });
  });
  inner([0, ROOF, 0.3], 0, 17.1); inner([18.9, ROOF, 0.3], 0, 21.1); inner([0.3, ROOF, WALL], Math.PI / 2, WALL - 0.3); inner([39.7, ROOF, 0.3], -Math.PI / 2, WALL - 0.3);
  // where the parapet is open for the cradle: the ends closed with sheet, the edge of the slab under a steel plate
  for (const [x, q] of [[17.1, 1], [18.9, -1]]) P.box(Z, [0.02, 0.87, 0.34], [x + q * 0.01, ROOF + 0.435, 0.15]); P.box(Z, [1.76, 0.024, 0.44], [18, ROOF + 0.012, 0.1]); P.box('warning_stripe', [1.76, 0.004, 0.09], [18, ROOF + 0.026, 0.27]);
}
/** Washed concrete slabs laid over the gravel: from the door to the air unit, to the cradle and to the cooling plant. Two abreast, none quite level. */
function path(P: Pen) {
  const slab = (x: number, z: number) => { const k = P.h(x, z), s = 0.248; P.at([x, ROOF, z], [0, (k - 0.5) * 0.04, 0], () => P.at([0, 0, 0], [-Math.PI / 2 + (P.h(z, x) - 0.5) * 0.012, 0, 0], () => P.block(k > 0.86 ? 'concrete_floor_b' : C, -s, s, -s, s, 0, 0.03 + 0.008 * k, { own: true, ch: 0.006, seed: k * 7, tint: 1.0 + 0.45 * P.h(x * 3, z) }))); };
  const run = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.52), dx = (x1 - x0) / L, dz = (z1 - z0) / L; for (let i = 0; i < n; i++) for (const q of [-0.26, 0.26]) slab(x0 + dx * (i + 0.5) * 0.52 - dz * q, z0 + dz * (i + 0.5) * 0.52 + dx * q); };
  run(20, 11.8, 20, WAY + 0.52); run(4.6, WAY, 13.0, WAY); run(14.5, WAY, 36.6, WAY); run(18, WAY - 0.52, 18, 1.75);
}
/** Track of the window cleaners' cradle along the north edge: two flat rails on concrete pads. The davits roll on it. */
function rails(P: Pen) {
  for (const z of [0.72, 1.24]) for (const s of [0, 1]) P.at([s ? 39.1 : 0.9, ROOF, z], [0, s * Math.PI, 0], () => { P.block(Z, 0, 38.2, 0.055, 0.067, 0, 0.04, { own: true }); P.block(Z, 0, 38.2, 0.067, 0.1, 0, 0.012, { own: true }); });
  for (let x = 1.4; x < 39; x += 1.55) P.box(C, [0.3, 0.056, 0.82], [x, ROOF + 0.028, 0.98], { bevel: 0.006, tint: 0.9 });
  for (const x of [0.92, 39.08]) for (const z of [0.72, 1.24]) P.box('painted_metal_yellow', [0.05, 0.16, 0.1], [x, ROOF + 0.11, z]);
  for (const x of [17.25, 18.75]) for (const z of [0.72, 1.24]) for (const q of [-1, 1]) P.pot(K, [[0, -0.02], [0.05, -0.02], [0.05, 0.02], [0, 0.02]], [x + q * 0.27, ROOF + 0.15, z], { rot: [Math.PI / 2, 0, 0], seg: 12 });
}
/** Lightning conductor: round wire on plastic feet over the gravel, up the wall to the plant roof. */
function conductor(P: Pen) {
  const wire = (p: V2[]) => { P.tube(Z, p.map(([x, z]) => [x, ROOF + 0.085, z] as V3), 0.005, { seg: 6 }); for (let i = 1; i < p.length; i++) { const [a, c] = p[i - 1], [e, f] = p[i], n = Math.max(1, Math.round(Math.hypot(e - a, f - c) / 1.05)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; P.pot(K, [[0.075, 0], [0.07, 0.02], [0.03, 0.055], [0.014, 0.09], [0, 0.092]], [a + (e - a) * t, ROOF, c + (f - c) * t], { seg: 12, tint: 1.5 }); } } };
  wire([[0.62, 12.1], [0.62, 1.7], [16.4, 1.7]]); wire([[28.95, 12.1], [28.95, 1.7], [34.4, 1.7]]); wire([[7.8, 12.1], [7.8, 1.7]]); wire([[39.2, 12.1], [39.2, 1.7]]);
  for (const x of [0.62, 7.8, 28.95, 39.2]) P.tube(Z, [[x, ROOF + 0.085, 12.1], [x, ROOF + 0.12, 12.12], [x, ROOF + 0.36, 12.15], [x, 8.4, 12.09]], 0.005, { seg: 6 });
}
/** Behind the bank's name: feet with ballast, cross braces, the transformers of the glass tubes and their cable to the board on the wall. */
function sign(b: LevelBuilder, D: Pen, N: Pen) {
  const legs = [19.2, 21.7, 24.2, 26.7];
  for (const x of legs) { D.box(C, [0.42, 0.16, 0.5], [x, ROOF + 0.08, 2.52], { bevel: 0.01 }); D.box(Z, [0.16, 0.014, 0.16], [x, ROOF + 0.167, 2.4]); N.box(Z, [0.16, 0.014, 0.16], [x, ROOF + 0.007, 1.37]); D.tube(Z, [[x, ROOF + 1.1, 1.29], [x, ROOF + 1.1, 1.82]], 0.02, { seg: 6 }); b.clipBox([0.42, 0.16, 0.5], [x, ROOF + 0.08, 2.52], 0, { surface: 'concrete' }); }
  for (let i = 1; i < 4; i++) { const a = legs[i - 1], c = legs[i]; D.tube(Z, [[a, ROOF + 0.3, 1.33], [c, ROOF + 1.65, 1.26]], 0.012, { seg: 5 }); D.tube(Z, [[c, ROOF + 0.3, 1.33], [a, ROOF + 1.65, 1.26]], 0.012, { seg: 5 }); }
  for (const x of [20.45, 22.95, 25.45]) {
    for (const q of [-1, 1]) D.box(Z, [0.05, 0.5, 0.05], [x + q * 0.24, ROOF + 0.25, 2.1]); D.box(G, [0.62, 0.4, 0.26], [x, ROOF + 0.66, 2.1], { bevel: 0.012 }); D.box(Z, [0.68, 0.02, 0.34], [x, ROOF + 0.88, 2.1]); N.box(C, [0.62, 0.05, 0.2], [x, ROOF + 0.025, 2.1]);
    for (const q of [-1, 1]) { D.tube('plastic_black', [[x + q * 0.2, ROOF + 0.6, 1.92], [x + q * 0.24, ROOF + 0.72, 1.7], [x + q * 0.5, ROOF + 1.35, 1.32], [x + q * 0.55, ROOF + 1.62, 1.14]], 0.011, { seg: 5 }); D.pot('enamel_white', [[0.03, 0], [0.036, 0.02], [0.022, 0.035], [0.034, 0.05], [0.02, 0.07], [0, 0.072]], [x + q * 0.2, ROOF + 0.6, 1.97], { rot: [-Math.PI / 2, 0, 0], seg: 10 }); }
    D.at([x, ROOF + 0.66, 2.232], [0, 0, 0], () => part.sign(D, 'de', 'volt', 0, 0, 0.17)); b.clipBox([0.66, 0.9, 0.34], [x, ROOF + 0.45, 2.1], 0, { surface: 'metal' });
  }
  // tray: folded steel on blocks, two cables in it
  const tray = ([a, c]: V2, [e, f]: V2) => { const alongX = Math.abs(e - a) > Math.abs(f - c), L = Math.abs(e - a) + Math.abs(f - c), S = (l: number, h: number, q: number): V3 => (alongX ? [l, h, q] : [q, h, l]), at = (o: number, y: number): V3 => [(a + e) / 2 + (alongX ? 0 : o), ROOF + y, (c + f) / 2 + (alongX ? o : 0)], n = Math.round(L / 1.3); N.box(Z, S(L, 0.006, 0.2), at(0, 0.055)); for (const q of [-1, 1]) N.box(Z, S(L, 0.045, 0.006), at(q * 0.1, 0.078)); N.box('plastic_black', S(L, 0.022, 0.024), at(-0.04, 0.07)); N.box('plastic_black', S(L, 0.026, 0.028), at(0.02, 0.071)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; N.box(C, S(0.12, 0.05, 0.3), [a + (e - a) * t, ROOF + 0.025, c + (f - c) * t]); } };
  tray([22.05, 12.1], [22.05, 3.05]); tray([20.2, 2.95], [25.7, 2.95]); for (const x of [20.45, 22.95, 25.45]) N.tube('plastic_black', [[x, ROOF + 0.08, 2.92], [x, ROOF + 0.2, 2.5], [x, ROOF + 0.47, 2.16]], 0.014, { seg: 6 });
}
/** The three roof fans blow out of sheet casings that sit on their kerbs: sloping back, folded edges, a rain hood over the mouth. */
function cowls(b: LevelBuilder, P: Pen) {
  for (const [x, z] of [[6, 4], [11, 7.5], [15, 5]] as V2[]) P.at([x, ROOF + 0.35, z - 0.15], [0, 0, 0], () => {
    const a = 0.61, H = 1.21, B = -0.4, y1 = 0.72; P.box(Z, [1.24, 0.05, 1.12], [0, 0, 0.14]);
    P.quad(G, [a, 0, B], [-a, 0, B], [-a, y1, B], [a, y1, B], { own: true }); P.quad(G, [a, y1, B], [-a, y1, B], [-a, H, 0.02], [a, H, 0.02], { own: true, tint: 1.1 });
    for (const q of [-1, 1]) { const p: V3[] = [[q * a, 0, 0.02], [q * a, 0, B], [q * a, y1, B], [q * a, H, 0.02]]; P.poly(G, q > 0 ? p : [p[0], p[3], p[2], p[1]]); P.bar(Z, [q * a, y1, B], [q * a, H, 0.02], 0.03, 0.03); P.bar(Z, [q * a, 0, B], [q * a, y1, B], 0.03, 0.03); }
    P.bar(Z, [-a, y1, B], [a, y1, B], 0.035, 0.035); P.box(Z, [1.34, 0.012, 0.56], [0, H - 0.03, 0.54], { rot: [0.3, 0, 0] }); for (const q of [-1, 1]) P.poly('galvanised#two', [[q * 0.66, H + 0.03, 0.3], [q * 0.66, 0.9, 0.3], [q * 0.66, H - 0.12, 0.8]]);
    P.box(G, [0.3, 0.36, 0.05], [0.12, 0.36, B - 0.025], { bevel: 0.008 }); P.tube('plastic_black', [[0.2, 0.18, B - 0.03], [0.22, 0.05, B - 0.08], [0.24, -0.3, B - 0.16], [0.24, -0.35, B - 0.2]], 0.012, { seg: 6 });
    b.clipBox([1.24, 1.24, 0.42], [x, ROOF + 0.97, z - 0.36], 0, { surface: 'metal' });
  });
}
/** Two cells of the cooling plant: steel feet, a drip tray, louvres on all sides, a fan in its ring on top; lagged pipes to and from the plant room. */
function cooling(b: LevelBuilder, P: Pen) {
  const W = 1.05, H0 = 0.55, H1 = 0.82, H2 = 2.35, H3 = 2.62;
  for (const cx of [9.55, 11.95]) P.at([cx, ROOF, 3.1], [0, 0, 0], () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) { P.box(Z, [0.1, H0 - 0.08, 0.1], [x * (W - 0.05), (H0 + 0.08) / 2, z * (W - 0.05)]); P.box(Z, [0.24, 0.02, 0.24], [x * (W - 0.05), 0.09, z * (W - 0.05)]); P.box(C, [0.36, 0.08, 0.36], [x * (W - 0.05), 0.04, z * (W - 0.05)], { bevel: 0.008 }); }
    for (const q of [-1, 1]) { P.bar(Z, [-W, 0.14, q * (W - 0.05)], [W, H0 - 0.05, q * (W - 0.05)], 0.03, 0.03); P.bar(Z, [W, 0.14, q * (W - 0.08)], [-W, H0 - 0.05, q * (W - 0.08)], 0.03, 0.03); }
    P.box(Z, [2 * W + 0.16, H1 - H0, 2 * W + 0.16], [0, (H0 + H1) / 2, 0], { bevel: 0.012 }); P.box(K, [2 * W - 0.2, H2 - H1, 2 * W - 0.2], [0, (H1 + H2) / 2, 0], { tint: 0.4 }); P.box(G, [2 * W + 0.02, H3 - H2, 2 * W + 0.02], [0, (H2 + H3) / 2, 0], { bevel: 0.012 }); P.box(Z, [2 * W + 0.08, 0.03, 2 * W + 0.08], [0, H3, 0]);
    for (let s = 0; s < 4; s++) P.at([0, 0, 0], [0, s * Math.PI / 2, 0], () => {
      P.box(G, [0.09, H2 - H1, 0.09], [W - 0.045, (H1 + H2) / 2, W - 0.045], { bevel: 0.006 }); P.box(G, [0.05, H2 - H1, 0.06], [0, (H1 + H2) / 2, W - 0.03]);
      const n = P.fine ? 11 : 6, h = (H2 - H1) / n; for (let i = 0; i < n; i++) P.quad(`${G}#two`, [-W + 0.09, H1 + 0.02 + i * h, W - 0.005], [W - 0.09, H1 + 0.02 + i * h, W - 0.005], [W - 0.09, H1 + i * h + h * 0.95, W - 0.09], [-W + 0.09, H1 + i * h + h * 0.95, W - 0.09], { own: true, tint: 1.05 });
      P.at([0, 0, W + 0.082], [0, 0, 0], () => { part.washed(P, -0.6, H1, 0.4, 0.26, 'lime', { z: 0.004 }); part.washed(P, 0.55, H1, 0.5, 0.26, 'rust', { z: 0.004 }); });
    });
    // fan ring with its guard, blades and motor below
    P.pot(Z, [[0.86, 0], [0.8, 0.12], [0.8, 0.36], [0.85, 0.42], [0.83, 0.42], [0.77, 0.36], [0.77, 0.02]], [0, H3, 0], { seg: 26 }); P.pot(K, [[0.77, 0.03], [0, 0.031]], [0, H3, 0], { seg: 20, tint: 0.3 }); P.pot(K, [[0.12, 0.1], [0.12, 0.27], [0, 0.29]], [0, H3, 0], { seg: 12 });
    for (let i = 0; i < 5; i++) P.at([0, H3 + 0.2, 0], [0, i * Math.PI * 0.4 + cx, 0], () => P.quad('galvanised#two', [0.1, -0.05, 0.09], [0.74, -0.03, 0.16], [0.74, 0.01, -0.16], [0.1, 0.03, -0.09], { own: true }));
    for (const r of [0.2, 0.42, 0.63]) { const p: V3[] = [], n = P.fine ? 24 : 8; for (let i = 0; i <= n; i++) p.push([Math.cos(i * 2 * Math.PI / n) * r, H3 + 0.425, Math.sin(i * 2 * Math.PI / n) * r]); P.tube(K, p, 0.006, { seg: 4 }); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, c = Math.cos(a) * 0.82, s = Math.sin(a) * 0.82; P.tube(K, [[c, H3 + 0.43, s], [-c, H3 + 0.43, -s]], 0.008, { seg: 4 }); }
    // rungs to the fan, waste pipe of the tray
    if (cx > 10) { for (const q of [-0.2, 0.2]) P.tube(Z, [[W + 0.06, H0 + 0.1, q], [W + 0.2, H0 + 0.1, q], [W + 0.2, H3 + 0.5, q], [W - 0.1, H3 + 0.5, q], [W - 0.1, H3 + 0.02, q]], 0.018, { seg: 6 }); for (let y = H0 + 0.25; y < H3 + 0.4; y += 0.29) P.tube(Z, [[W + 0.2, y, -0.2], [W + 0.2, y, 0.2]], 0.013, { seg: 6 }); }
    P.tube('pipe', [[-0.7, H0 + 0.02, 0.6], [-0.7, 0.2, 0.6], [-0.7, 0.04, 0.6]], 0.03, { seg: 8 }); b.clipBox([2 * W + 0.2, H3 + 0.45, 2 * W + 0.2], [cx, ROOF + (H3 + 0.45) / 2, 3.1], 0, { surface: 'metal' });
  });
  // the trays are joined; flow and return: headers behind both cells, down on to sleepers and along to the plant room's wall
  P.box(Z, [0.4, 0.2, 0.6], [10.75, ROOF + 0.69, 3.1]); const y = ROOF + 0.3;
  for (const k of [0, 0.26]) { const h = ROOF + 0.95 + k, z = 4.42 + k * 0.6, x = 13.6 + k, t = (p: V3[]) => P.tube(LAG, p, 0.085, { seg: 12 }); t([[9.55 + k, h, 4.0], [9.55 + k, h, z - 0.06], [9.61 + k, h, z], [x - 0.08, h, z], [x, h - 0.08, z], [x, y + 0.08, z], [x, y, z + 0.08], [x, y, 12.2]]); t([[12.0 + k, h, 4.0], [12.0 + k, h, z]]); for (const cx of [9.55, 12.0]) P.at([cx + k, h, 4.1], [0, 0, 0], () => P.knob(Z, [[0.13, 0], [0.13, 0.05], [0, 0.051]], 0, 0)); P.at([x, y, 12.15], [0, Math.PI, 0], () => P.knob(Z, [[0.14, 0], [0.14, 0.02], [0, 0.021]], 0, 0)); }
  for (const z of [5.3, 7.0, 10.0, 11.4]) { P.box('castle_beam', [0.62, 0.21, 0.14], [13.73, ROOF + 0.105, z]); for (const k of [0, 0.26]) P.tube(Z, [[13.51 + k, ROOF + 0.21, z], [13.51 + k, y + 0.04, z], [13.6 + k, y + 0.092, z], [13.69 + k, y + 0.04, z], [13.69 + k, ROOF + 0.21, z]], 0.008, { seg: 5 }); }
  // a way over them where the slabs cross: a grating on legs, a step on each side
  b.clipBox([0.5, 0.4, 3.8], [13.73, ROOF + 0.2, 6.3], 0, { surface: 'metal' }); b.clipBox([0.5, 0.4, 3.05], [13.73, ROOF + 0.2, 10.65], 0, { surface: 'metal' });
  for (const x of [13.03, 14.43]) { P.box(Z, [0.34, 0.03, 0.9], [x, ROOF + 0.215, WAY]); for (const q of [-0.42, 0.42]) P.box(Z, [0.34, 0.2, 0.03], [x, ROOF + 0.1, WAY + q]); b.clipBox([0.34, 0.23, 0.9], [x, ROOF + 0.115, WAY], 0, { surface: 'metal' }); }
  P.box('grating_floor', [1.06, 0.03, 0.9], [13.73, ROOF + 0.42, WAY]); for (const q of [-0.45, 0.45]) P.box(Z, [1.06, 0.06, 0.04], [13.73, ROOF + 0.41, WAY + q]); for (const x of [13.24, 14.22]) for (const q of [-0.42, 0.42]) P.box(Z, [0.04, 0.4, 0.04], [x, ROOF + 0.2, WAY + q]); b.clipBox([1.06, 0.435, 0.9], [13.73, ROOF + 0.2175, WAY], 0, { surface: 'metal' });
}
/** Smoke vents: a curb in felt, an aluminium rim, a dome of wired plastic. */
function lights(b: LevelBuilder, P: Pen) {
  for (const [x, z] of [[24.6, 5.6], [27.0, 5.6], [2.8, 6.4], [2.8, 9.2]] as V2[]) P.at([x, ROOF, z], [0, 0, 0], () => {
    const a = 0.6; for (let s = 0; s < 4; s++) P.at([0, 0, 0], [0, s * Math.PI / 2, 0], () => { P.quad('tarpaulin_b', [-a - 0.12, 0, a + 0.12], [a + 0.12, 0, a + 0.12], [a + 0.02, 0.1, a + 0.02], [-a - 0.02, 0.1, a + 0.02], { tint: 0.5 }); P.quad('tarpaulin_b', [-a - 0.02, 0.1, a + 0.02], [a + 0.02, 0.1, a + 0.02], [a, 0.32, a], [-a, 0.32, a], { tint: 0.6 }); P.box(Z, [2 * a + 0.1, 0.05, 0.07], [0, 0.345, a + 0.015]); P.box(K, [0.06, 0.05, 0.02], [0.35, 0.33, a + 0.055]); });
    const n = P.fine ? 10 : 4, hh = (u: number, v: number) => 0.37 + 0.27 * Math.pow(Math.max(0, (1 - Math.abs(u) ** 2.6) * (1 - Math.abs(v) ** 2.6)), 0.55), q = (i: number, j: number): V3 => { const u = i / n * 2 - 1, v = j / n * 2 - 1; return [u * a, hh(u, v), v * a]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) P.quad('glass_dark#spec0.8', q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), q(i, j), { tint: 1.1 });
    b.clipBox([1.3, 0.6, 1.3], [x, ROOF + 0.3, z], 0, { surface: 'metal' });
  });
}
/** Soil and boiler vents in lead sleeves; gullies in a frame that holds the gravel back. */
function vents(b: LevelBuilder, P: Pen) {
  for (const [x, z, h, r] of [[25.6, 3.9, 0.55, 0.055], [30.1, 3.1, 0.8, 0.09], [30.6, 3.45, 0.5, 0.055], [16.3, 10.4, 0.6, 0.055], [4.4, 10.6, 0.9, 0.11], [38.3, 9.6, 0.6, 0.055]] as const) { P.pot('pipe', [[r + 0.09, 0], [r + 0.03, 0.05], [r + 0.012, 0.2], [r, 0.21], [r, h]], [x, ROOF, z], { seg: 14 }); P.pot(Z, [[r + 0.05, h - 0.03], [r + 0.06, h + 0.03], [0, h + 0.1]], [x, ROOF, z], { seg: 14 }); P.pot(K, [[0, h - 0.031], [r + 0.05, h - 0.03]], [x, ROOF, z], { seg: 14, tint: 0.5 }); b.clipBox([r * 2.6, h + 0.08, r * 2.6], [x, ROOF + h / 2, z], 0, { surface: 'metal' }); }
  for (const [x, z] of [[31.3, 3.2], [21.0, 4.4], [7.2, 6.3], [16.9, 11.2]] as V2[]) { for (let s = 0; s < 4; s++) P.at([x, ROOF, z], [0, s * Math.PI / 2, 0], () => P.box(Z, [0.6, 0.06, 0.012], [0, 0.03, 0.3])); P.box('tarpaulin_b', [0.6, 0.008, 0.6], [x, ROOF + 0.005, z], { tint: 0.4 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); P.tube(K, [[x + c * 0.12, ROOF, z + s * 0.12], [x + c * 0.12, ROOF + 0.06, z + s * 0.12], [x + c * 0.05, ROOF + 0.11, z + s * 0.05], [x, ROOF + 0.115, z]], 0.007, { seg: 4 }); } }
}
/** Aerials on the plant roof: poles in clamps, combs for three channels, their cables down to the edge. */
function aerials(P: Pen) {
  for (const [x, z, h, yaw] of [[31.5, 12.75, 3.2, 24], [33.4, 13.1, 2.5, 70], [17.4, 12.8, 2.9, -30]] as const) { P.box(C, [0.5, 0.12, 0.5], [x, 8.46, z], { bevel: 0.01 }); P.tube(Z, [[x, 8.4, z], [x, 8.4 + h, z]], 0.022, { seg: 8 }); for (let k = 0; k < 3; k++) P.at([x, 8.4 + h - 0.12 - k * 0.62, z], [0, (yaw + k * 17) * Math.PI / 180, 0], () => { const L = 0.8 + 0.25 * (k % 2); P.tube(Z, [[-L, 0, 0], [L, 0, 0]], 0.011, { seg: 5 }); for (let i = 0; i < 8; i++) { const l = 0.42 - i * 0.03 - k * 0.05, X = -L + 0.05 + i * L * 0.25; P.tube(Z, [[X, 0.012, -l], [X, 0.012, l]], 0.005, { seg: 4 }); } P.box(K, [0.07, 0.05, 0.05], [-L * 0.5, -0.03, 0]); }); P.tube('plastic_black', [[x + 0.02, 8.4 + h - 0.2, z], [x + 0.03, 8.5, z], [x + 0.1, 8.42, z - 0.1], [x + 0.1, 8.42, 12.21], [x + 0.1, 8.3, 12.1]], 0.007, { seg: 4 }); }
}
