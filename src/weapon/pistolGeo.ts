import { MeshBuilder, type V2, type V3 } from '../core/mesh';
import { collect, smoothNormals, unwrap, type Atlas, type Tri } from './unwrap';
import { CUT, P, area, blade, button, inset, loft, plate, section, strip, turned, type Ring } from './gunKit';
import { DIM, PART_NAMES, type PartName } from './pistolDim';

/**
 * Browning Hi-Power, British service pattern (L9A1): fixed sights, spur hammer, outside extractor, black plastic grips, lanyard ring;
 * with a threaded barrel, a suppressor and an added slide lock. Traced from photographs of both sides, scaled to 200 mm overall.
 *   x right, y up, z back. The bore runs along -z through the origin; z = 0 is the back of the closed slide.
 * In here points are millimetres written (x, y, f) with f = distance forward of the slide's rear.
 */
export const ATLAS_SIZE: [number, number] = [1024, 512];
const mirror = (fn: (s: 1 | -1) => void) => { fn(1); fn(-1); };
const q4 = (b: MeshBuilder, m: string, a: V3, c: V3, d: V3, e: V3) => { b.tri(m, a, c, d); b.tri(m, a, d, e); };

// ---------------------------------------------------------------- slide
const HALF: V2[] = [[5, -7.4], [10.7, -7.4], [11.3, -6.8], [11.3, 1.4], [11.3, 8.8], [8.6, 11.2], [4, 12.2]];
/** In front of the shoulder: a narrow round-topped housing for the barrel... */
const NOSE: V2[] = [[4.4, -7.6], [7.2, -6.4], [7.5, -3.4], [9.5, -1.4], [9.5, 7.6], [7.7, 10.3], [3.6, 11.7]];
/** ...and under it, past a scooped groove, the tube for the recoil spring. It runs back inside the frame. */
const TUBE: V2[] = [[3.8, -21.6], [7.2, -20.4], [8.7, -18], [8.7, -8.8], [7.2, -6.8]];
const PORT: V2 = [68, 97];
function slide(b: MeshBuilder) {
  const S = 'steel', H = HALF.length, n = H * 2, [p0, p1] = PORT;
  // the back leans forward towards the top
  const rear = (h: V2[], f: number, s: number) => section(h, 0, s).map((q) => [q[0], q[1], -(f + 5.6 * Math.max(0, (q[1] * 1000 + 7.4) / 19.6) ** 2.4) / 1000] as V3);
  const rings: Ring[] = [rear(HALF, 0, 0.93), rear(HALF, 0.9, 1), section(HALF, 11), section(HALF, p0), section(HALF, p1), section(HALF, 144.6), section(NOSE, 150.4), section(NOSE, 189.4), section(NOSE, 190.6, 0.93)];
  const port = (e: number) => e >= 3 && e <= H - 1;
  loft(b, S, rings, { flip: true, skip: (i, e) => (i === 3 && port(e)) || (e === n - 1 && i >= 3 && i <= 5) });
  const r0 = rings[0]; for (let k = 1; k + 1 < n; k++) b.tri('steelface', r0[0], r0[k], r0[k + 1]);
  // front: the hole the barrel runs through, then the spring tube with its plug
  const fr = rings[rings.length - 1], hole = Array.from({ length: n }, (_, k) => { const a = Math.atan2(fr[k][1], fr[k][0]); return P(Math.cos(a) * 7.05, Math.sin(a) * 7.05, 190.6); });
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; b.tri(S, fr[k], hole[j], fr[j]); b.tri(S, fr[k], hole[k], hole[j]); }
  loft(b, 'dark', [hole, hole.map((q) => [q[0] * 0.98, q[1] * 0.98, q[2] + 0.014] as V3)], { flip: true });
  loft(b, S, [section(TUBE, 104), section(TUBE, 189.6), section(TUBE, 190.6, 0.95, -0.7)], { flip: true, capB: true });
  turned(b, 'steelbright', [[4.6, 190.4], [4.6, 191.2], [3.8, 191.7]], 8, { y: -14.4, capB: true });
  // the inside you can see through the port
  const I = 'steelin', X = 8.6, pr: V2[] = [...HALF.slice(3), [-4, 12.2]], pin: V2[] = [[X, 1.4], [X, 6], [7.2, 8.4], [3.4, 9.5], [-4, 9.5]];
  for (let k = 0; k + 1 < pr.length; k++) { q4(b, S, P(...pr[k], p1), P(...pr[k + 1], p1), P(...pin[k + 1], p1), P(...pin[k], p1)); q4(b, S, P(...pr[k + 1], p0), P(...pr[k], p0), P(...pin[k], p0), P(...pin[k + 1], p0)); }
  q4(b, S, P(11.3, 1.4, p0), P(11.3, 1.4, p1), P(X, 1.4, p1), P(X, 1.4, p0)); q4(b, S, P(-4, 12.2, p1), P(-4, 12.2, p0), P(-4, 9.5, p0), P(-4, 9.5, p1));
  const r4 = (m: string, a: V3, c: V3, d: V3, e: V3) => { b.tri(m, a, d, c); b.tri(m, a, e, d); }, B = -7.4;
  r4('breech', P(X, B, p0), P(X, 9.5, p0), P(-X, 9.5, p0), P(-X, B, p0));
  r4(I, P(-X, B, p0), P(-X, 9.5, p0), P(-X, 9.5, 138), P(-X, B, 138)); r4(I, P(X, 1.4, p0), P(X, B, p0), P(X, B, 138), P(X, 1.4, 138));
  r4(I, P(-X, 9.5, p0), P(-4, 9.5, p0), P(-4, 9.5, p1), P(-X, 9.5, p1)); r4(I, P(-X, 9.5, p1), P(X, 9.5, p1), P(X, 9.5, 138), P(-X, 9.5, 138)); r4('dark', P(-X, 9.5, 138), P(X, 9.5, 138), P(X, B, 138), P(-X, B, 138));
  // outside extractor: a slim bar let into the right side
  plate(b, 'steelbright', [[39.5, 3.8], [39.5, 6.2], [66, 6.2], [68.4, 6.6], [68.4, 3.4], [66, 3.8]], 11, 12.1, 0.4, { one: true });
  // rear sight: a low blade in a dovetail, sloped fore and aft; square notch
  const y = DIM.sightY * 1000, bw = 7.6, nw = 1.75, nb = y - 2.9;
  b.push([0, 0, 0], [0, 0, 0], 0.001);
  b.extrude('sight', [[-bw, 11.6], [bw, 11.6], [bw, y - 1.6], [bw - 1.6, y], [nw, y], [nw, nb], [-nw, nb], [-nw, y], [-bw + 1.6, y], [-bw, y - 1.6]], 1.6, [0, 0, -17.2]);
  b.pop();
  mirror((s) => { const x0 = s * nw, x1 = s * bw, t = y - 0.3; const F = (f0: number, f1: number) => { const a = P(x0, t, f1), c = P(x1 - s * 1.6, t, f1), d = P(x1, 11.6, f0), e = P(x0, 11.6, f0), o = (f1 > f0 ? 1 : -1) * s; o > 0 ? q4(b, 'sight', e, d, c, a) : q4(b, 'sight', a, c, d, e); }; F(13.4, 16.4); F(21.4, 18); });
  q4(b, 'sight', P(-nw, 11.8, 13.4), P(nw, 11.8, 13.4), P(nw, nb, 16.4), P(-nw, nb, 16.4));
  // front sight: half-round blade
  const c = 181, half: V2[] = [[c - 4.6, 11], [c + 4.6, 11], [c + 4.4, 13], [c + 3, 15.4], [c + 1, y], [c - 1, y], [c - 3.2, 15.2], [c - 4.5, 13]];
  plate(b, 'sight', half, -1.45, 1.45);
  const dab = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * Math.PI * 2, py = 14.9 + Math.sin(a) * 1; return P(Math.cos(a) * 1, py, 177.64 + (py - 14) * 0.62 - 0.35); }); for (let k = 1; k < 5; k++) b.tri('lume', dab[0], dab[k], dab[k + 1]);
}

// ---------------------------------------------------------------- barrel and suppressor
function barrel(b: MeshBuilder) {
  // chamber block that locks into the port
  const blk: V2[] = [[7.9, -7], [8.4, 1], [8.4, 5.6], [7, 8.6], [3.4, 11.3]], R = (f: number, s = 1) => section(blk, f, s);
  loft(b, 'barrel', [R(69.2, 0.97), R(70.2), R(95.9), R(96.6, 0.97)], { capB: true, flip: true });
  const back = R(69.2, 0.97), hole = back.map((q) => { const a = Math.atan2(q[1], q[0]); return P(Math.cos(a) * 5.3, Math.sin(a) * 5.3, 69.2); }), n = back.length, deep = hole.map((q) => [q[0] * 0.92, q[1] * 0.92, q[2] - 0.022] as V3);
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; b.tri('barrel', back[k], back[j], hole[j]); b.tri('barrel', back[k], hole[j], hole[k]); }
  loft(b, 'dark', [hole, deep], { flip: false }); for (let k = 1; k + 1 < n; k++) b.tri('dark', deep[0], deep[k], deep[k + 1]);
  // 118 mm to the crown, then the thread cut for the suppressor
  turned(b, 'barrel', [[6.7, 96], [6.7, 191.6], [6.2, 192.2], [6.2, 202.6], [5.7, 203.4], [4.7, 203.4], [4.5, 187]], 9, { mats: (i) => (i === 5 ? 'dark' : i === 2 ? 'knurl' : 'barrel') });
  const e = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2; return P(Math.cos(a) * 4.8, Math.sin(a) * 4.8, 189); }); for (let k = 1; k < 7; k++) b.tri('dark', e[0], e[k + 1], e[k]);
}
/** A plain two-piece can of the period: stepped collar, long tube, knurled front cap. 28.6 mm across, 178 mm long, just under the line of sight. */
function can(b: MeshBuilder) {
  const S = DIM.canR * 1000;
  turned(b, 'supp', [[6.4, 194], [9.6, 194], [10.4, 194.8], [10.4, 203], [12.6, 206], [S - 0.5, 207], [S - 0.5, 223], [S, 224], [S, 288], [S, 349], [S - 0.7, 349.6], [S - 0.7, 351], [S, 351.6], [S, 368.6], [S - 1.4, 371], [6.2, 372], [5.4, 371], [5.2, 353]], 14,
    { mats: (i) => (i < 4 ? 'barrel' : i === 5 || i === 12 ? 'knurl' : i >= 15 ? 'dark' : 'supp') });
  const e = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2; return P(Math.cos(a) * 5.4, Math.sin(a) * 5.4, 354); }); for (let k = 1; k < 7; k++) b.tri('dark', e[0], e[k + 1], e[k]);
}

// ---------------------------------------------------------------- frame
/** One level of the grip, front and back straps rounded. */
function gripRing(y: number, front: number, back: number, hw: number): Ring {
  const m = (front + back) / 2, h = (front - back) / 2, pts: V2[] = [[1, 0], [0.96, 0.5], [0.82, 0.86], [0.6, 1], [-0.88, 1], [-0.955, 0.74], [-0.99, 0.36]];
  return [...pts, [-1, 0] as V2, ...pts.slice(1).reverse().map(([a, c]) => [a, -c] as V2)].map(([a, c]) => P(c * hw, y, m + a * h));
}
function frame(b: MeshBuilder) {
  const F = 'frame';
  // forward part, rounded underneath; the flat of the side deepens towards the trigger
  const D = (e: number, bot: number): V2[] => [[4.6, bot], [8.8, bot + 2.2], [11.2, e], [11.2, -9], [10.8, -7.5]];
  loft(b, F, [section(D(-15.6, -23.6), 145.6, 0.985, -0.1), section(D(-15.6, -23.6), 144.6), section(D(-17.6, -24.2), 112), section(D(-19.6, -25), 84), section(D(-20.6, -25.4), 60), section(D(-20.6, -25.4).map(([x, y]) => [x * 0.88, y] as V2), 56)], { flip: false, capA: true });
  // the back half, slimmer, with a rounded shelf over the grips
  plate(b, F, [[58, -7.5], [58, -36], [56, -52], [6, -50], [8.6, -38], [6, -28.6], [1, -23], [0, -15], [0.2, -7.5]], -10.9, 10.9, 0.9);
  // tang
  plate(b, F, [[12, -13.4], [-0.6, -13], [-3.4, -14.9], [-8.4, -16], [-9.8, -17.8], [-8.4, -20], [0, -22.8], [5, -27.2], [8.2, -33.6], [8.6, -40], [14, -40]], -7, 7, 2.4);
  // trigger guard
  strip(b, F, [[113, -21.6], [106.4, -26.6], [102.6, -32], [101, -39.6], [98.2, -46.2], [92, -50.4], [84, -51.4], [70, -51.4], [60, -51], [52, -51]], 4.8, [8, 5, 3, 2.3, 2, 2, 2, 2, 3.4, 8]);
  // grip
  loft(b, F, ([[-40, 57, 8.4, 10], [-49, 57.4, 4.6, 10], [-54, 54.6, 1.6, 10], [-58.6, 49.6, -0.6, 10], [-66, 46.2, -4, 10], [-80, 42.6, -9.2, 10], [-96, 38.4, -14.1, 10], [-104, 36.6, -16, 10], [-109.6, 35.4, -15.2, 10], [-111.6, 34.6, -12.4, 9]] as const).map((q) => gripRing(q[0], q[1], q[2], q[3])), { flip: false });
  const lip = gripRing(-111.6, 34.6, -12.4, 9), n = lip.length, wr = gripRing(-111.5, 32.4, -1, 8.2), wu = wr.map((p) => [p[0], p[1] + 0.03, p[2] - 0.008] as V3); // well
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; b.tri(F, lip[k], lip[j], wr[j]); b.tri(F, lip[k], wr[j], wr[k]); }
  loft(b, 'dark', [wr, wu], { flip: false }); for (let k = 1; k + 1 < n; k++) b.tri('dark', wu[0], wu[k], wu[k + 1]);
  // trough seen through the open port
  q4(b, 'dark', P(-9.3, -7.44, 16), P(9.3, -7.44, 16), P(9.3, -7.44, 32), P(-9.3, -7.44, 32)); q4(b, 'steelin', P(-9.3, -7.44, 66), P(9.3, -7.44, 66), P(9.3, -7.44, 126), P(-9.3, -7.44, 126));
  // plastic panels: bevelled rim, chequered field a little below it
  const o: V2[] = [[48.6, -16.8], [46.4, -28], [42.8, -46], [37.6, -70], [32.6, -92], [29, -108.6], [-11.8, -109], [-14.4, -106], [-12, -97], [-7.4, -81], [-1.6, -65.6], [5, -52.6], [11, -41.6], [15.4, -30], [18.4, -17]];
  mirror((s) => { const w = area(o) < 0 ? o.slice().reverse() : o, R = (r: V2[], x: number) => r.map((q) => P(s * x, q[1], q[0]));
    loft(b, 'panel', [R(w, 9.6), R(w, 12.2), R(inset(w, 3), 15.4), R(inset(w, 4), 15.4), R(inset(w, 4.7), 14.7)], { flip: s < 0, capB: true });
    button(b, 'screw', 5.2, -62.4, 3, s * 14.4, s * 15.8, 8); });
  // magazine catch, pins
  button(b, 'chequer', 50.5, -41.2, 4.2, -9.8, -13.4, 9); button(b, 'steelbright', 51, -41, 3.6, 9.8, 11.4, 8);
  button(b, 'steelbright', 87.6, -10, 2.6, 11, 12.6, 7); button(b, 'steelbright', 6, -14, 2, 10.6, 11.6, 6); mirror((s) => button(b, 'steelbright', 74.4, -19.4, 1.6, s * 11, s * 11.6, 6));
  // lanyard ring on its stud at the heel, left side
  button(b, 'steelbright', -10.6, -106, 2.9, -9.4, -13.6, 7);
  b.push(P(-12.4, -106, -12.4), [0, Math.PI / 2, -0.42]);
  b.tube('steelbright', Array.from({ length: 11 }, (_, k) => { const a = k / 10 * Math.PI * 2; return [Math.sin(a) * 0.0052, -0.0046 - Math.cos(a) * 0.0078, 0] as V3; }), 0.00115, { seg: 4 }); b.pop();
}

// ---------------------------------------------------------------- small moving parts
function trigger(b: MeshBuilder) {
  blade(b, 'steelbright', [[82, -23.6], [77.6, -26.4], [73.6, -31], [72.2, -36.4], [73.8, -42.4], [79.6, -48.8]], [[62.6, -24], [63, -28], [67.4, -31.6], [69.2, -37.6], [71, -43.8], [78.4, -50]], [3.6, 3.6, 3.6, 3.7, 3.6, 3], CUT.oval);
}
/** Spur hammer, drawn uncocked, lying against the slide. */
function hammer(b: MeshBuilder) {
  plate(b, 'steelbright', [[8.6, -15], [5, -7], [2.6, 0], [4, 6], [5.4, 12.4], [2.4, 11.8], [-1, 9.8], [-5, 9.4], [-9, 10.6], [-12.8, 10.6], [-13.4, 8.4], [-9.6, 6.8], [-5.4, 5.8], [-2, 3], [-0.6, -3], [0.4, -9], [3, -16]], -3.7, 3.7, 0.9);
}
function slidestop(b: MeshBuilder) {
  // round ear lapping the slide, thin arm, chequered thumb piece
  plate(b, 'steelbright', [[104.6, -7], [104, -3.6], [101.6, -1], [98.4, 0], [95.2, -1], [93, -3.6], [92.4, -7.4], [76, -8.2], [59, -9], [59, -13.6], [76, -13.9], [93, -13.6], [99, -13.4], [103.4, -11]], -11.1, -13, 0.6, { one: true });
  plate(b, 'grooved', [[59.4, -7.6], [59.4, -12.6], [55, -13.8], [50, -13.4], [48.4, -11.6], [48.4, -7.6]], -11, -15.8, 0.9, { one: true });
}
function safety(b: MeshBuilder) {
  plate(b, 'steelbright', [[2.6, -10.6], [4.6, -8.6], [9, -8.6], [19, -10.4], [19.4, -18.4], [16.4, -20.8], [9, -17.6], [3.6, -14.4]], -10.8, -12.6, 0.7, { one: true });
  plate(b, 'grooved', [[8.4, -9.6], [18.8, -11], [18.8, -16.6], [9.4, -15.2]], -12.4, -15.2, 0.9, { one: true });
}
/** Slide lock: a small fitted lever on the left of the frame whose nose turns up into a notch in the slide. Not a factory part. */
function lock(b: MeshBuilder) {
  plate(b, 'steelbright', [[142, -8.6], [142.4, -13.4], [139, -15.2], [134, -13.6], [121, -13], [120, -10.4], [134, -10]], -11.1, -13, 0.6, { one: true });
  plate(b, 'grooved', [[127, -10], [127, -13.6], [119, -13.2], [119, -9.8]], -12.6, -15, 0.7, { one: true }); button(b, 'screw', 139, -11.8, 1.8, -12.8, -14, 6);
}
/** Magazine in its own frame: lips at the origin, body down -y, front towards -z. The floor plate is cut to sit level with the frame. */
function mag(b: MeshBuilder) {
  const L = DIM.magLen * 1000, M = 'mag', k = -Math.tan(DIM.rake), ring = (y: number, w: number, d0: number, d1: number, c = 2.4, slope = 0): Ring => ([[w, d1 - c], [w - c, d1], [-w + c, d1], [-w, d1 - c], [-w, -d0 + c], [-w + c, -d0], [w - c, -d0], [w, -d0 + c]] as V2[]).map(([x, f]) => P(x, y - f * slope, f));
  loft(b, M, [ring(0, 5.8, 16, 14.5, 1.4), ring(-6, 7.2, 16.4, 16.4, 1.8), ring(-17, 8.9, 16.6, 16.8), ring(-L, 8.9, 16.6, 16.8, 2.4, k)], { flip: true });
  const t = ring(0, 5.8, 16, 14.5, 1.4), u = ring(-3, 4.6, 14.8, 13.4, 1.2); loft(b, 'dark', [t, u], { flip: false }); for (let q = 1; q < 7; q++) b.tri('steelbright', u[0], u[q], u[q + 1]);
  loft(b, 'magbase', [ring(-L + 0.4, 9.8, 18.6, 20.4, 1.6, k), ring(-L - 0.4, 10.6, 19.4, 21.4, 2, k), ring(-L - 2.2, 10.6, 19.4, 21.4, 2, k), ring(-L - 3, 9.8, 18.6, 20.4, 1.6, k)], { capA: true, capB: true });
}
/** 9 x 19 mm cartridge or spent case, base at the origin, nose towards -z. */
function cartridge(b: MeshBuilder, live: boolean, seg = 10) {
  turned(b, 'brass', [[3.6, 0], [4.95, 0.35], [4.95, 1.2], [4.25, 1.7], [4.25, 2.3], [4.85, 3], [4.75, 19]], seg);
  const disc = (m: string, r: number, f: number, face: number) => { const p = Array.from({ length: seg }, (_, k) => { const a = (k + 0.5) / seg * Math.PI * 2; return P(Math.cos(a) * r, Math.sin(a) * r, f); }); for (let k = 1; k + 1 < seg; k++) face > 0 ? b.tri(m, p[0], p[k], p[k + 1]) : b.tri(m, p[0], p[k + 1], p[k]); };
  disc('primer', 3.6, 0, 1);
  if (live) turned(b, 'copper', [[4.5, 19], [4.4, 21.5], [3.7, 25], [2.2, 28], [0.2, 29.2]], seg); else { turned(b, 'dark', [[4.75, 19], [4.2, 19], [4, 6]], seg); disc('dark', 4, 6.1, -1); }
}

export function buildParts(): Record<PartName, MeshBuilder> {
  const mk = (fn: (b: MeshBuilder) => void) => { const b = new MeshBuilder(); b.tess = 9; fn(b); return b; };
  return { slide: mk(slide), barrel: mk(barrel), can: mk(can), frame: mk(frame), trigger: mk(trigger), hammer: mk(hammer), slidestop: mk(slidestop), safety: mk(safety), lock: mk(lock), mag: mk(mag), round: mk((b) => cartridge(b, true, 8)), nextRound: mk((b) => cartridge(b, true, 7)), case: mk((b) => cartridge(b, false, 8)) };
}

const DENS: Record<string, number> = { dark: 0.3, steelin: 0.45, supp: 0.8, knurl: 1.1, panel: 1.2, sight: 1.35, steelface: 1.35, lume: 1, breech: 0.8, magbase: 0.7, mag: 0.8, brass: 0.9, primer: 1, copper: 0.8, chequer: 1.4, grooved: 1.4 };
let cached: { atlas: Atlas; parts: Record<PartName, Tri[]> } | null = null;
/** Finished triangles with normals and atlas coordinates. Same result every run. */
export function pistolGeometry() {
  if (cached) return cached;
  const raw = buildParts(), all: Tri[] = [], parts = {} as Record<PartName, Tri[]>;
  for (const n of PART_NAMES) { const t = collect(n, raw[n]); smoothNormals(t, 41); parts[n] = t; all.push(...t); }
  return (cached = { atlas: unwrap(all, ATLAS_SIZE, (k) => DENS[k] ?? 1), parts });
}
