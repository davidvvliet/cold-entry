import { MeshBuilder, type V2, type V3 } from '../core/mesh';
import { collect, smoothNormals, unwrap, type Atlas, type Tri } from './unwrap';

/**
 * The service pistol, modelled in millimetres in the gun's own frame and stored in metres:
 *   x right, y up, z back. The bore runs along -z through the origin; z = 0 is the back of the closed slide.
 * In here points are written (x, y, f) with f = distance forward of the slide's rear face.
 */
import { DIM, PART_NAMES, type PartName } from './pistolDim';
export const ATLAS_SIZE: [number, number] = [512, 512];

const P = (x: number, y: number, f: number): V3 => [x / 1000, y / 1000, -f / 1000];
type Ring = V3[];

/** Skin a stack of equal rings. Closed solids are turned right side out by their volume. */
function loft(b: MeshBuilder, mat: string, rings: Ring[], o: { capA?: boolean; capB?: boolean; open?: boolean; skip?: (seg: number, edge: number) => boolean; mats?: (seg: number, edge: number) => string; flip?: boolean } = {}) {
  const n = rings[0].length, tris: [V3, V3, V3, string][] = [];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < (o.open ? n - 1 : n); k++) {
    if (o.skip?.(i, k)) continue;
    const a = rings[i][k], q = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k], m = o.mats?.(i, k) ?? mat;
    tris.push([a, q, c, m], [a, c, d, m]);
  }
  const cap = (r: Ring, rev: boolean) => { for (let k = 1; k + 1 < n; k++) tris.push(rev ? [r[0], r[k + 1], r[k], mat] : [r[0], r[k], r[k + 1], mat]); };
  if (o.capA) cap(rings[0], true); if (o.capB) cap(rings[rings.length - 1], false);
  let flip = o.flip ?? false;
  if (o.flip === undefined) { let v = 0; for (const [p, q, r] of tris) v += p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0]); flip = v < 0; }
  for (const [p, q, r, m] of tris) flip ? b.tri(m, p, r, q) : b.tri(m, p, q, r);
}

function area(o: V2[]) { let s = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s / 2; }
function inset(o: V2[], d: number): V2[] {
  return o.map((p, i) => {
    const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length];
    const e = (s: V2, t: V2): V2 => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; };
    const n = e(a, p), m = e(p, c), bx = n[0] + m[0], by = n[1] + m[1], k = 2 / Math.max(0.6, bx * bx + by * by);
    return [p[0] + bx * k * d, p[1] + by * k * d] as V2;
  });
}
/** Side-profile plate: outline in (f, y), from x0 to x1, with chamfered rims. */
function plate(b: MeshBuilder, mat: string, outline: V2[], x0: number, x1: number, bev: number, o: { bev0?: number } = {}) {
  // walking the outline with +f right and +y up; seen from the left side of the gun
  const out = area(outline) < 0 ? outline.slice().reverse() : outline, b0 = o.bev0 ?? bev;
  const lo = x0, hi = x1, inA = inset(out, b0), inB = inset(out, bev);
  const R = (r: V2[], x: number): Ring => r.map((q) => P(x, q[1], q[0]));
  const rings: Ring[] = [];
  if (b0 > 0) rings.push(R(inA, lo)); rings.push(R(out, lo + b0)); rings.push(R(out, hi - bev)); if (bev > 0) rings.push(R(inB, hi));
  // faces by ear clipping, via extrude's own routine
  const tmp = new MeshBuilder();
  tmp.extrude('t', inB, 0); const t = tmp.part('t');
  // out is counter-clockwise in (f, y); x = +right looks at it mirrored, so the +x face is reversed
  for (let i = 0; i < t.idx.length; i += 3) {
    const q = [0, 1, 2].map((k) => [t.pos[t.idx[i + k] * 3], t.pos[t.idx[i + k] * 3 + 1]] as V2);
    if (Math.abs(area(q)) < 1e-9 || area(q) < 0) continue;
    const r = q.map((w) => inB.findIndex((z) => Math.abs(z[0] - w[0]) < 1e-3 && Math.abs(z[1] - w[1]) < 1e-3));
    if (r.some((z) => z < 0)) continue;
    // P maps f to -z, so counter-clockwise in (f, y) faces +x
    b.tri(mat, P(hi, inB[r[0]][1], inB[r[0]][0]), P(hi, inB[r[1]][1], inB[r[1]][0]), P(hi, inB[r[2]][1], inB[r[2]][0]));
    b.tri(mat, P(lo, inA[r[2]][1], inA[r[2]][0]), P(lo, inA[r[1]][1], inA[r[1]][0]), P(lo, inA[r[0]][1], inA[r[0]][0]));
  }
  const n = out.length;
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
    const A = rings[i][k], B = rings[i][(k + 1) % n], C = rings[i + 1][(k + 1) % n], D = rings[i + 1][k];
    b.tri(mat, A, B, C); b.tri(mat, A, C, D);
  }
}
/** Round bar along the barrel direction. Profile is [radius, f]. */
function turned(b: MeshBuilder, mat: string, prof: V2[], seg: number, o: { x?: number; y?: number; mats?: (i: number) => string; inside?: boolean } = {}) {
  const rings = prof.map(([r, f]) => Array.from({ length: seg }, (_, k) => { const a = (k + 0.5) / seg * Math.PI * 2; return P((o.x ?? 0) + Math.cos(a) * r, (o.y ?? 0) + Math.sin(a) * r, f); }));
  loft(b, mat, rings, { flip: !o.inside, mats: o.mats ? (i) => o.mats!(i) : undefined });
}
/** Pin or button head on the side of the gun. dir +1 right, -1 left. */
function button(b: MeshBuilder, mat: string, f: number, y: number, r: number, x0: number, x1: number, seg = 8) {
  const s = Math.sign(x1 - x0), ring = (rr: number, x: number) => Array.from({ length: seg }, (_, k) => { const a = k / seg * Math.PI * 2; return P(x, y + Math.sin(a) * rr, f + Math.cos(a) * rr); });
  loft(b, mat, [ring(r, x0), ring(r, x1 - s * r * 0.2), ring(r * 0.75, x1)], { capB: true, flip: s < 0 });
}

// ---------------------------------------------------------------- slide
const HALF: V2[] = [[11.0, -11.6], [12, -10.4], [12, 1], [12, 5], [10.7, 8.4], [7.4, 10.8], [3.4, 11.8]];
const NOSE: V2[] = [[7.6, -11.2], [9.9, -8.6], [10.1, 1], [10.1, 4.8], [9.2, 8], [6.8, 10.6], [3.2, 11.7]];
function section(h: V2[], f: number, s = 1, dy = 0): Ring {
  const r = h.map(([x, y]) => P(x * s, y * s + dy, f)), l = h.slice().reverse().map(([x, y]) => P(-x * s, y * s + dy, f));
  return [...r, ...l];
}
function slide(b: MeshBuilder) {
  const S = 'steel', H = HALF.length, n = H * 2;
  const st: [V2[], number, number?][] = [[HALF, 0, 0.95], [HALF, 1.2], [HALF, 7], [HALF, 37], [HALF, 65], [HALF, 97], [HALF, 125], [NOSE, 130.5], [NOSE, 180.5], [NOSE, 183, 0.9]];
  const rings = st.map(([h, f, s]) => section(h, f, s ?? 1));
  const port = (e: number) => e >= 2 && e <= H - 1; // from the right flat over the crown
  loft(b, S, rings, {
    flip: true, skip: (i, e) => (i === 4 && port(e)) || (i === 2 && (e === 1 || e === n - 3 || e === 2 || e === n - 4)) || (e === n - 1 && i >= 3 && i <= 5),
  });
  // rear face
  const r0 = rings[0]; for (let k = 1; k + 1 < n; k++) b.tri('steelface', r0[0], r0[k], r0[k + 1]);
  // nose face with the hole the barrel runs through
  const fr = rings[rings.length - 1], hole = Array.from({ length: n }, (_, k) => { const q = fr[k], a = Math.atan2(q[1], q[0]); return P(Math.cos(a) * 7.7, Math.sin(a) * 7.7, 183); });
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; b.tri(S, fr[k], hole[j], fr[j]); b.tri(S, fr[k], hole[k], hole[j]); }
  loft(b, 'dark', [hole, hole.map((q) => [q[0] * 0.98, q[1] * 0.98, q[2] + 0.014] as V3)], { flip: true });
  // slanted grasping grooves, cut in for real: they carry the light on the part of the gun you see most
  for (const sx of [1, -1]) {
    const T = 5, B = -10.4, N = 10, X = 12, G = 11.1, w = 30 / N, tri = (a: V3, c: V3, d: V3) => (sx > 0 ? b.tri(S, a, c, d) : b.tri(S, a, d, c));
    const F = (k: number) => 7 + k * w;
    for (let k = 0; k < N; k++) {
      const a = F(k), m = a + w * 0.62, c = a + w;
      // ridge flat to groove floor, then a steep wall back out
      const q = (f0: number, x0: number, f1: number, x1: number) => { const A = P(sx * x0, B, f0), D = P(sx * x1, B, f1), C = P(sx * x1, T, f1), E = P(sx * x0, T, f0); tri(A, D, C); tri(A, C, E); };
      q(a, X, m, G); q(m, G, c, X);
      tri(P(sx * X, T, a), P(sx * G, T, m), P(sx * X, T, c)); tri(P(sx * X, B, a), P(sx * X, B, c), P(sx * G, B, m));
    }
  }
  const r4 = (m: string, a: V3, c: V3, d: V3, e: V3) => { b.tri(m, a, d, c); b.tri(m, a, e, d); };
  // port walls and the inside you can see through it
  const I = 'steelin', q4 = (m: string, a: V3, c: V3, d: V3, e: V3) => { b.tri(m, a, c, d); b.tri(m, a, d, e); };
  const pr = HALF.slice(2).concat([[-3.4, 11.8]]), pin: V2[] = [[8.6, 1], [8.6, 4.4], [7.9, 6.7], [5.6, 8.6], [2.8, 9.3], [-3.4, 9.3]];
  for (let k = 0; k + 1 < pr.length; k++) { // front and rear edges of the opening
    q4(S, P(...pr[k], 97), P(...pr[k + 1], 97), P(...pin[k + 1], 97), P(...pin[k], 97)); // faces back
    q4(S, P(...pr[k + 1], 65), P(...pr[k], 65), P(...pin[k], 65), P(...pin[k + 1], 65));
  }
  q4(S, P(12, 1, 65), P(12, 1, 97), P(8.6, 1, 97), P(8.6, 1, 65)); q4(S, P(-3.4, 11.8, 97), P(-3.4, 11.8, 65), P(-3.4, 9.3, 65), P(-3.4, 9.3, 97));
  r4('breech', P(8.6, -11.6, 65), P(8.6, 9.3, 65), P(-8.6, 9.3, 65), P(-8.6, -11.6, 65)); // breech face looks forward
  r4(I, P(-8.6, -11.6, 65), P(-8.6, 9.3, 65), P(-8.6, 9.3, 135), P(-8.6, -11.6, 135)); r4(I, P(8.6, 1, 65), P(8.6, -11.6, 65), P(8.6, -11.6, 135), P(8.6, 1, 135));
  r4(I, P(-8.6, 9.3, 65), P(-3.4, 9.3, 65), P(-3.4, 9.3, 97), P(-8.6, 9.3, 97)); r4(I, P(-8.6, 9.3, 97), P(8.6, 9.3, 97), P(8.6, 9.3, 135), P(-8.6, 9.3, 135)); r4('dark', P(-8.6, 9.3, 135), P(8.6, 9.3, 135), P(8.6, -11.6, 135), P(-8.6, -11.6, 135));
  // extractor, pinned in the right side
  plate(b, 'steelbright', [[44, 2.2], [44, 5.2], [62, 5.6], [64.6, 5.6], [64.6, 1.8], [61, 1.8]], 11.4, 12.7, 0.5, { bev0: 0 });
  // rear sight: ramped base, tall leaf with a square notch; the line of sight clears the suppressor
  const y = DIM.sightY * 1000, bw = 8.6, nw = 2.35, nb = y - 4.6;
  const leaf: V2[] = [[-bw, 11.4], [bw, 11.4], [bw, y - 1], [bw - 1, y], [nw, y], [nw, nb], [-nw, nb], [-nw, y], [-bw + 1, y], [-bw, y - 1]];
  b.push([0, 0, 0], [0, 0, 0], 0.001);
  b.extrude('sight', leaf, 6.4, [0, 0, -13.2]);
  b.pop();
  loft(b, 'sight', [[P(-7, 11, 5.5), P(7, 11, 5.5), P(6, 13.2, 7), P(-6, 13.2, 7)], [P(-7, 11, 32), P(7, 11, 32), P(5.6, 12.2, 31), P(-5.6, 12.2, 31)]], { capA: true, capB: true });
  for (const s of [-1, 1]) dab(b, s * 5.3, y - 2.6, 9.95, 1.15);
  // front blade
  const fw = 1.65, Y = y;
  loft(b, 'sight', [[P(-fw - 1, 11, 166), P(fw + 1, 11, 166), P(fw + 1, 11, 181), P(-fw - 1, 11, 181)], [P(-fw, 13, 168), P(fw, 13, 168), P(fw, 13, 179), P(-fw, 13, 179)], [P(-fw, Y, 170), P(fw, Y, 170), P(fw, Y, 174), P(-fw, Y, 174)]], { capB: true });
  dab(b, 0, y - 2.3, 169.2, 1.25);
}
/** Dab of luminous paint facing the eye. */
function dab(b: MeshBuilder, x: number, y: number, f: number, r: number) {
  const p: V3[] = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * Math.PI * 2; return P(x + Math.cos(a) * r, y + Math.sin(a) * r, f - 0.12); });
  for (let k = 1; k < 5; k++) b.tri('lume', p[0], p[k], p[k + 1]);
}

// ---------------------------------------------------------------- barrel and suppressor
function barrel(b: MeshBuilder) {
  // chamber block that locks into the port
  const blk: V2[] = [[7.9, -7], [8.3, 0.5], [8.3, 5.2], [7.2, 8.4], [4.6, 10.6], [1.6, 11.3]];
  const R = (f: number, s = 1) => section(blk, f, s);
  loft(b, 'barrel', [R(66.2, 0.97), R(67.2), R(95.8), R(96.6, 0.97)], { capB: true, flip: true });
  // rear of the chamber: a dark mouth in a steel face
  const back = R(66.2, 0.97), hole = back.map((q) => { const a = Math.atan2(q[1], q[0]); return P(Math.cos(a) * 5.3, Math.sin(a) * 5.3, 66.2); }), n = back.length;
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; b.tri('barrel', back[k], back[j], hole[j]); b.tri('barrel', back[k], hole[j], hole[k]); }
  loft(b, 'dark', [hole, hole.map((q) => [q[0] * 0.92, q[1] * 0.92, q[2] - 0.022] as V3)], { flip: false });
  const deep = hole.map((q) => [q[0] * 0.92, q[1] * 0.92, q[2] - 0.022] as V3); for (let k = 1; k + 1 < n; k++) b.tri('dark', deep[0], deep[k], deep[k + 1]);
  turned(b, 'barrel', [[6.7, 96], [6.7, 191]], 9);
  // suppressor
  const S = 16, rib = (f: number): V2[] => [[S, f], [S - 0.9, f + 0.8], [S - 0.9, f + 2.2], [S, f + 3]];
  turned(b, 'supp', [[6.6, 190], [12.4, 190], [13.6, 191.2], [13.6, 196], [S - 0.6, 197], [S - 0.6, 214], [S, 215], ...rib(217), [S, 262], [S, 316], ...rib(352), [S, 367.5], [S - 1.6, 370.5], [6.6, 371], [5.4, 370], [5.2, 352]], 14,
    { mats: (i) => (i === 0 || i === 1 || i === 2 ? 'barrel' : i === 4 ? 'knurl' : i >= 18 ? 'dark' : 'supp') });
  const end = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2; return P(Math.cos(a) * 5.4, Math.sin(a) * 5.4, 353); });
  for (let k = 1; k < 7; k++) b.tri('dark', end[0], end[k + 1], end[k]);
}

// ---------------------------------------------------------------- frame
const rk = Math.tan(DIM.rake);
/** One level of the grip: rounded front and back straps, tilted with the rake as it goes down. */
function gripRing(y: number, front: number, back: number, hw: number, tilt: number): Ring {
  const m = (front + back) / 2, h = (front - back) / 2, pts: V2[] = [[1, 0], [0.96, 0.52], [0.8, 0.88], [0.55, 1], [-0.55, 1], [-0.82, 0.86], [-0.97, 0.48]];
  const full = [...pts, [-1, 0] as V2, ...pts.slice(1).reverse().map(([a, c]) => [a, -c] as V2)];
  return full.map(([a, c]) => P(c * hw, y - a * h * rk * tilt, m + a * h));
}
function frame(b: MeshBuilder) {
  const F = 'frame';
  // rails and dust cover
  plate(b, F, [[127.5, -11.7], [127.5, -16.5], [124, -19], [104, -19.6], [62, -21.5], [52, -26], [12, -26], [4, -20], [3, -16.8], [12, -14.5], [16, -11.7]], -10.4, 10.4, 1.1);
  // tang
  plate(b, F, [[14, -13.5], [4, -15.2], [-7, -15.6], [-13.5, -16.4], [-15.2, -17.8], [-13.4, -20], [-7, -22], [-1.5, -25.5], [2, -32], [6, -40], [22, -40], [22, -13.5]], -8, 8, 2.6);
  // trigger guard: flat strip bent round
  const path: V2[] = [[107, -19], [105.5, -26], [104.6, -35], [100.5, -42], [92.5, -46.4], [80, -48], [66, -47.6], [57, -45], [51, -41]];
  const g = path.map((p, i) => { const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l, w = 4.9, t = i > 6 ? 2.6 : 1.6;
    return ([[w - 0.9, t], [w, 0], [w - 0.9, -t], [-w + 0.9, -t], [-w, 0], [-w + 0.9, t]] as V2[]).map(([x, o]) => P(x, p[1] + ny * o, p[0] + nx * o)); });
  loft(b, F, g, { flip: false });
  // grip, straps rounded
  loft(b, F, [gripRing(-22, 61, 4, 10.2, 0), gripRing(-34, 55.5, 4, 10.2, 0.2), gripRing(-46, 51.6, 2, 10.2, 0.6), gripRing(-62, 48, -3.6, 10.2, 1), gripRing(-80, 43.5, -9.6, 10.2, 1), gripRing(-98, 38.8, -15, 10.2, 1), gripRing(-110, 35.6, -18.6, 10.2, 1), gripRing(-111.5, 34.4, -17.6, 9.2, 1)], { flip: false });
  // bottom: rim round a dark well
  const lip = gripRing(-111.5, 34.4, -17.6, 9.2, 1), n = lip.length;
  const wr = gripRing(-111.4, 33, 0.5, 8.6, 1), wu = wr.map((p) => [p[0], p[1] + 0.03, p[2] - 0.03 * rk] as V3);
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; b.tri(F, lip[k], lip[j], wr[j]); b.tri(F, lip[k], wr[j], wr[k]); }
  loft(b, 'dark', [wr, wu], { flip: false }); for (let k = 1; k + 1 < n; k++) b.tri('dark', wu[0], wu[k], wu[k + 1]);
  // trough seen through the open port
  const q4 = (m: string, a: V3, c: V3, d: V3, e: V3) => { b.tri(m, a, c, d); b.tri(m, a, d, e); };
  q4('dark', P(-9.3, -11.68, 16), P(9.3, -11.68, 16), P(9.3, -11.68, 30), P(-9.3, -11.68, 30)); q4('steelin', P(-9.3, -11.6, 66), P(9.3, -11.6, 66), P(9.3, -11.6, 126), P(-9.3, -11.6, 126));
  // chequered panels, crowned, one screw each
  for (const s of [1, -1]) {
    const o: V2[] = [[47.5, -40], [45.5, -55], [41, -73], [35.5, -92], [31.6, -106.4], [22, -107.4], [-8.5, -100], [-11.2, -96.5], [-6, -80], [-0.5, -62], [5, -46], [10, -36.5], [18, -31.5], [38, -31], [45, -33.5]];
    const ccw = area(o) < 0 ? o.slice().reverse() : o, R = (r: V2[], x: number) => r.map((q) => P(s * x, q[1], q[0]));
    const rr = [R(ccw, 9.8), R(ccw, 12.6), R(inset(ccw, 1.5), 14.2), R(inset(ccw, 6.5), 16.2), R(inset(ccw, 13), 16.9)];
    loft(b, 'wood', rr, { flip: s < 0, capB: true });
    button(b, 'screw', 20.5, -69, 3.6, s * 16.4, s * 17.5, 8);
  }
  // pins, magazine catch
  button(b, 'steelbright', 73, -16.5, 2.7, 10.2, 11.5); button(b, 'steelbright', 11, -13.6, 2.2, 7.8, 10.9, 6); button(b, 'frame', 56, -27.5, 4.4, -9.8, -13.4); button(b, 'frame', 56, -27.5, 3.2, 9.8, 11.2, 6);
  // lanyard ring at the heel, left side
  b.push(P(-10.6, -106, -9), [0, Math.PI / 2, 0.25]);
  const loop: V3[] = Array.from({ length: 9 }, (_, k) => { const a = k / 8 * Math.PI * 2; return [Math.sin(a) * 0.0055, -0.005 - Math.cos(a) * 0.0062, 0] as V3; });
  b.tube('steelbright', loop, 0.0012, { seg: 4 }); b.pop();
}

// ---------------------------------------------------------------- small moving parts
function trigger(b: MeshBuilder) {
  const st: [number, number, number, number][] = [[-20, 78.5, 4.2, 3.4], [-26, 75.8, 2.6, 3.4], [-32, 73.8, 2.1, 3.5], [-37.5, 73.8, 1.9, 3.5], [-41.8, 76.2, 1.6, 3.4], [-44, 78.8, 0.9, 3]];
  loft(b, 'steelbright', st.map(([y, f, t, w]) => [P(-w, y, f - t), P(w, y, f - t), P(w, y, f + t * 0.4), P(w * 0.55, y, f + t), P(-w * 0.55, y, f + t), P(-w, y, f + t * 0.4)]), { capA: true, capB: true });
}
/** Drawn uncocked, lying against the slide. */
function hammer(b: MeshBuilder) {
  plate(b, 'steelbright', [[2.5, -17.5], [1.2, -8], [-0.4, -2], [-0.5, 4.4], [-2.6, 6.6], [-8, 9.2], [-13.4, 10.3], [-14.4, 8.8], [-10.4, 5.8], [-7.6, 2.4], [-6.8, -3], [-6.4, -10], [-4.6, -17.5]], -3.7, 3.7, 1);
}
function slidestop(b: MeshBuilder) {
  plate(b, 'steelbright', [[78, -13.4], [78, -19.5], [70, -20], [64, -16.4], [46, -15.6], [38.5, -17.4], [37.5, -14.6], [42, -12.6], [60, -12.4]], -13.2, -10.2, 0.7);
  plate(b, 'grooved', [[48, -12.4], [48, -16.2], [38, -17.8], [37, -14.4], [41, -12.2]], -15.6, -12.6, 0.8);
}
function safety(b: MeshBuilder) {
  plate(b, 'steelbright', [[7, -10.5], [7, -16.5], [14, -17], [31, -13.4], [32, -11], [14, -10]], -12.9, -10.2, 0.7);
  plate(b, 'grooved', [[20, -10.4], [20, -15.4], [32, -13.8], [33, -10.8]], -15.2, -12.4, 0.8);
}
/** Slide lock: a lever on the left of the dust cover whose nose turns up into a notch in the slide. */
function lock(b: MeshBuilder) {
  plate(b, 'steelbright', [[115.5, -11.2], [116, -17], [112, -18.6], [106, -17], [92, -16], [91, -13.2], [106, -12.6]], -13, -10.2, 0.7);
  plate(b, 'grooved', [[99, -12.8], [99, -16.6], [90, -16.2], [90, -12.6]], -15.4, -12.5, 0.8); button(b, 'screw', 112, -14.8, 1.9, -12.8, -14, 6);
}
/** Magazine in its own frame: lips at the origin, body down -y, front towards -z. */
function mag(b: MeshBuilder) {
  const L = 112, M = 'mag', ring = (y: number, w: number, d0: number, d1: number, c = 2.4): Ring => [P(w, y, d1 - c), P(w - c, y, d1), P(-w + c, y, d1), P(-w, y, d1 - c), P(-w, y, -d0 + c), P(-w + c, y, -d0), P(w - c, y, -d0), P(w, y, -d0 + c)];
  // tapered shoulders from the double stack to the lips
  loft(b, M, [ring(0, 5.8, 16, 14.5, 1.4), ring(-6, 7.2, 16.4, 16.4, 1.8), ring(-17, 10.6, 16.6, 16.8), ring(-L, 10.6, 16.6, 16.8)], { flip: true });
  const t = ring(0, 5.8, 16, 14.5, 1.4), u = ring(-3, 4.6, 14.8, 13.4, 1.2); loft(b, 'dark', [t, u], { flip: false }); for (let k = 1; k < 7; k++) b.tri('steelbright', u[0], u[k], u[k + 1]);
  loft(b, 'magbase', [ring(-L, 11.6, 19, 19.5, 2), ring(-L - 1.4, 12.6, 20, 21, 2.4), ring(-L - 6, 12.6, 20, 21, 2.4), ring(-L - 7.4, 11.4, 18.8, 19.6, 2)], { capA: true, capB: true });
}
/** 9 x 19 mm cartridge or spent case, base at the origin, nose towards -z. */
function cartridge(b: MeshBuilder, live: boolean, seg = 10) {
  const body: V2[] = [[3.6, 0], [4.95, 0.35], [4.95, 1.2], [4.25, 1.7], [4.25, 2.3], [4.85, 3], [4.75, 19]];
  turned(b, 'brass', body, seg);
  const disc = (m: string, r: number, f: number, face: number) => { const p = Array.from({ length: seg }, (_, k) => { const a = (k + 0.5) / seg * Math.PI * 2; return P(Math.cos(a) * r, Math.sin(a) * r, f); }); for (let k = 1; k + 1 < seg; k++) face > 0 ? b.tri(m, p[0], p[k], p[k + 1]) : b.tri(m, p[0], p[k + 1], p[k]); };
  disc('primer', 3.6, 0, 1);
  if (live) turned(b, 'copper', [[4.5, 19], [4.4, 21.5], [3.7, 25], [2.2, 28], [0.2, 29.2]], seg); else { turned(b, 'dark', [[4.75, 19], [4.2, 19], [4, 6]], seg); disc('dark', 4, 6.1, -1); }
}

export function buildParts(): Record<PartName, MeshBuilder> {
  const mk = (fn: (b: MeshBuilder) => void) => { const b = new MeshBuilder(); b.tess = 9; fn(b); return b; };
  return { slide: mk(slide), barrel: mk(barrel), frame: mk(frame), trigger: mk(trigger), hammer: mk(hammer), slidestop: mk(slidestop), safety: mk(safety), lock: mk(lock), mag: mk(mag), round: mk((b) => cartridge(b, true, 8)), nextRound: mk((b) => cartridge(b, true, 7)), case: mk((b) => cartridge(b, false, 8)) };
}

const DENS: Record<string, number> = { dark: 0.3, steelin: 0.45, supp: 0.8, knurl: 1.1, wood: 1.15, sight: 1.35, steelface: 1.35, lume: 1, breech: 0.8, magbase: 0.7, mag: 0.85, brass: 0.9, primer: 1, copper: 0.8 };
let cached: { atlas: Atlas; parts: Record<PartName, Tri[]> } | null = null;
/** Finished triangles with normals and atlas coordinates. Same result every run. */
export function pistolGeometry() {
  if (cached) return cached;
  const raw = buildParts(), all: Tri[] = [], parts = {} as Record<PartName, Tri[]>;
  for (const n of PART_NAMES) { const t = collect(n, raw[n]); smoothNormals(t, 41); parts[n] = t; all.push(...t); }
  const atlas = unwrap(all, ATLAS_SIZE, (k) => DENS[k] ?? 1);
  return (cached = { atlas, parts });
}
