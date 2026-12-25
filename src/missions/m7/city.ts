/**
 * The capital round the tower, at its true size: a valley full of fog with hills standing out of it. North a housing estate on its ridge, west the Palace of Labour with two lit office floors,
 * south the old town with the cathedral, east the power station, south-east an estate still being built. Drawing only: nobody can walk there, so it is in no light bake and in no collision.
 * One mesh, sorted once from far to near: the player never leaves the pod, so the order holds for every place he can stand in.
 */
import * as THREE from 'three';
import type { V3 } from '../../core/mesh';

/** surface of the fog */ export const TOP = -21;
/** What the shader paints on a face. */
const K = { plain: 0, flats: 1, office: 2, houses: 3, stone: 4, tree: 5, lamp: 6, ground: 7, smoke: 8, roof: 9, bank: 10 } as const;
type Kind = keyof typeof K; type Col = readonly [number, number, number];
/** Main streets under the fog, one can tell them by their light: x0, z0, x1, z1. */
export const STREETS = [[-900, -60, 900, -140], [-60, 40, 700, 620], [-60, 40, -420, 900], [-60, 40, -120, -900], [-60, 40, -800, 330], [260, -480, 420, 640], [-420, -520, -330, 520], [-420, 330, 620, 250], [-420, -260, 700, -330]] as const;
/** where they meet: squares, x, z, radius */ export const SQUARES = [[-60, 40, 60], [355, 255, 45], [-190, -42, 55], [300, -315, 40], [-375, -10, 38]] as const;
/** x, z, half length along x, half depth, turned by, height over the fog */
const HILLS = [[70, -405, 330, 100, 0.08, 21], [0, 420, 250, 122, -0.06, 14.5], [345, 390, 200, 100, -0.75, 17], [-470, -330, 230, 130, 0.9, 30], [590, -260, 220, 115, 0.5, 13], [-300, 300, 190, 95, 0.75, 16]] as const;
const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const n2 = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, q = (a: number, b: number) => h1(a * 57.3 + b * 131.9), u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
/** Height of the land; far below the fog between the hills. */
export function land(x: number, z: number): number {
  let y = -14; for (const [cx, cz, a, b, r, h] of HILLS) { const dx = x - cx, dz = z - cz, u = (dx * Math.cos(r) + dz * Math.sin(r)) / a, v = (dz * Math.cos(r) - dx * Math.sin(r)) / b; y = Math.max(y, h * (1.4 * Math.exp(-1.15 * (u * u + v * v)) - 0.4)); }
  return TOP + y + (n2(x * 0.021, z * 0.021) - 0.5) * 6;
}

/** Collects faces that look towards the tower. */
class City {
  private q: { d: number; p: number[] }[] = [];
  /** corners a b c d against the clock as seen from outside; u, v in metres */
  quad(k: Kind, seed: number, col: Col, P: readonly V3[], uv: readonly (readonly [number, number])[], far = 0) {
    const [a, b, , d] = P, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    const m = [0, 1, 2].map((i) => P.reduce((s, p) => s + p[i], 0) / 4); if (k !== 'tree' && k !== 'lamp' && k !== 'smoke' && k !== 'bank' && n[0] * m[0] + n[1] * (m[1] - (n[1] > 0 ? 15 : 0)) + n[2] * m[2] >= 0.08 * Math.hypot(...m)) return; // a little of what is turned away stays: he walks 14 m to every side
    const p: number[] = []; for (const i of [0, 1, 2, 3]) p.push(...P[i], ...n, uv[i][0], uv[i][1], K[k], seed, ...col); this.q.push({ d: Math.hypot(m[0], m[2]) + far, p });
  }
  /** Upright body on a rectangle, w by d, turned by r; w1, d1 at the top if it tapers. */
  body(k: Kind, seed: number, col: Col, x: number, z: number, r: number, w: number, d: number, y0: number, y1: number, o: { w1?: number; d1?: number; v?: number; lid?: Kind | null; cap?: Col } = {}) {
    const c = Math.cos(r), s = Math.sin(r), w1 = o.w1 ?? w, d1 = o.d1 ?? d, at = (a: number, b: number, y: number, up: boolean): V3 => { const p = a * (up ? w1 : w) / 2, q = b * (up ? d1 : d) / 2; return [x + p * c - q * s, y, z + p * s + q * c]; }, v0 = o.v ?? 0, v1 = v0 + y1 - y0;
    for (const [a, b, L, j] of [[[-1, 1], [1, 1], w, 0], [[1, 1], [1, -1], d, 1], [[1, -1], [-1, -1], w, 2], [[-1, -1], [-1, 1], d, 3]] as const) this.quad(k, seed + j * 0.13, col, [at(a[0], a[1], y0, false), at(b[0], b[1], y0, false), at(b[0], b[1], y1, true), at(a[0], a[1], y1, true)], [[0, v0], [L, v0], [L, v1], [0, v1]]);
    if (o.lid !== null) this.quad(o.lid ?? 'roof', seed, o.cap ?? [0.2, 0.2, 0.21], [at(-1, 1, y1, true), at(1, 1, y1, true), at(1, -1, y1, true), at(-1, -1, y1, true)], [[0, 0], [w1, 0], [w1, d1], [0, d1]]);
  }
  /** Round body from a list of radius and height. `col` may differ from ring to ring. */
  round(k: Kind, seed: number, x: number, z: number, prof: readonly (readonly [number, number])[], col: (i: number) => Col, n = 14) {
    for (let i = 1; i < prof.length; i++) for (let j = 0; j < n; j++) { const a = j * 2 * Math.PI / n, b = a + 2 * Math.PI / n, [r0, y0] = prof[i - 1], [r1, y1] = prof[i], p = (r: number, t: number, y: number): V3 => [x + Math.cos(t) * r, y, z - Math.sin(t) * r]; this.quad(k, seed, col(i - 1), [p(r0, a, y0), p(r0, b, y0), p(r1, b, y1), p(r1, a, y1)], [[a * r0, y0], [b * r0, y0], [b * r0, y1], [a * r0, y1]]); }
  }
  /** Gable or hipped roof over a rectangle. */
  gable(seed: number, col: Col, x: number, z: number, r: number, w: number, d: number, y: number, h: number, hip = 0, wall: Col = [0.5, 0.46, 0.38]) {
    const c = Math.cos(r), s = Math.sin(r), at = (a: number, b: number, q: number): V3 => [x + a * c - b * s, q, z + a * s + b * c], W = w / 2 + (hip ? 0.4 : 0.2), D = d / 2 + 0.4, R = w / 2 - hip, H = y + h, L = Math.hypot(D, h);
    this.quad('roof', seed, col, [at(-W, D, y), at(W, D, y), at(R, 0, H), at(-R, 0, H)], [[0, 0], [w, 0], [w, L], [0, L]]); this.quad('roof', seed, col, [at(W, -D, y), at(-W, -D, y), at(-R, 0, H), at(R, 0, H)], [[0, 0], [w, 0], [w, L], [0, L]]);
    for (const q of [-1, 1]) this.quad(hip ? 'roof' : 'plain', seed, hip ? col : wall, [at(q * W, q * D, y), at(q * W, -q * D, y), at(q * R, 0, H), at(q * R, 0, H)], [[0, 0], [d, 0], [d / 2, L], [d / 2, L]]);
  }
  /** Card that faces the tower. u from -1 to 1, v from 0 to 1 */
  card(k: Kind, seed: number, col: Col, x: number, y: number, z: number, w: number, h: number, far = 0) { const L = Math.hypot(x, z) || 1, a = -z / L * w / 2, b = x / L * w / 2; this.quad(k, seed, col, [[x - a, y, z - b], [x + a, y, z + b], [x + a, y + h, z + b], [x - a, y + h, z - b]], [[-1, 0], [1, 0], [1, 1], [-1, 1]], far); }
  /** Lamp and the shine round it. seed 0: burns; above 0: a warning light with its own beat */
  lamp(col: Col, x: number, y: number, z: number, size: number, beat = 0) { this.card('lamp', beat, col, x, y - size / 2, z, size, size, -6); }
  geometry() {
    this.q.sort((a, b) => b.d - a.d); const n = this.q.length, all = new Float32Array(n * 4 * 13), ix = new Uint32Array(n * 6); this.q.forEach((q, i) => { all.set(q.p, i * 52); const o = i * 4; ix.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); });
    const g = new THREE.BufferGeometry(); let at = 0; const pick = (name: string, s: number) => { const v = new Float32Array(n * 4 * s); for (let i = 0; i < n * 4; i++) for (let j = 0; j < s; j++) v[i * s + j] = all[i * 13 + at + j]; at += s; g.setAttribute(name, new THREE.BufferAttribute(v, s)); };
    pick('position', 3); pick('normal', 3); pick('face', 4); pick('paint', 3); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
  }
}
const SODIUM: Col = [1, 0.56, 0.2], MERCURY: Col = [0.66, 0.86, 0.88], RED: Col = [1, 0.12, 0.06];

function flats(c: City, x: number, z: number, r: number, w: number, floors: number, seed: number) {
  const g = Math.min(land(x, z), land(x + Math.cos(r) * w / 2, z + Math.sin(r) * w / 2), land(x - Math.cos(r) * w / 2, z - Math.sin(r) * w / 2)), d = 12, H = g + 1.2 + floors * 2.8, t = 0.52 + 0.14 * h1(seed), col: Col = [t, t * 0.985, t * (0.86 + 0.1 * h1(seed + 3))], C = Math.cos(r), S = Math.sin(r), on = (a: number, b: number): [number, number] => [x + a * C - b * S, z + a * S + b * C];
  c.body('flats', seed, col, x, z, r, w, d, g - 6, H, { v: -7.2, cap: [0.17, 0.17, 0.18] });
  c.body('plain', seed, [t * 0.8, t * 0.8, t * 0.78], x, z, r, w + 0.5, d + 0.5, H, H + 0.8, { cap: [0.17, 0.17, 0.18] }); // parapet
  const stairs = Math.max(1, Math.round(w / 22)); for (let i = 0; i < stairs; i++) { const a = (i + 0.5) / stairs * w - w / 2, p = on(a, -1.5); c.body('plain', seed, [t * 0.72, t * 0.71, t * 0.68], p[0], p[1], r, 6.4, 5.2, H, H + 3.4); const q = on(a + 5.5, 1.5); c.body('plain', seed, [0.42, 0.4, 0.38], q[0], q[1], r, 0.9, 1.6, H, H + 1.7); const m = on(a - 2, -2); c.body('plain', seed, [0.2, 0.2, 0.2], m[0], m[1], r, 0.16, 0.16, H + 3.4, H + 8.6, { lid: null }); for (const [k, l] of [[7.9, 2.4], [7.2, 1.8], [6.2, 2.2]]) c.body('plain', seed, [0.2, 0.2, 0.2], m[0], m[1], r + 0.5, l, 0.12, H + k, H + k + 0.12, { lid: null }); }
  if (floors > 13) { const p = on(0, -1.5); c.lamp(RED, p[0], H + 9.4, p[1], 5, 0.1 + 0.8 * h1(seed + 5)); }
}
/** The Palace of Labour: a tower of the fifties in three stages, every step back crowned with an attic and obelisks at its corners, a lantern and a needle on top. */
function palace(c: City, x: number, z: number, r: number) {
  const stone: Col = [0.62, 0.55, 0.43], pale: Col = [0.72, 0.65, 0.52], C = Math.cos(r), S = Math.sin(r), on = (a: number, b: number): [number, number] => [x + a * C - b * S, z + a * S + b * C];
  const stage = (w: number, y0: number, y1: number, seed: number, v: number) => {
    c.body('office', seed, stone, x, z, r, w, w, y0, y1 - 2.4, { v, lid: null }); c.body('plain', seed, pale, x, z, r, w + 1.7, w + 1.7, y1 - 2.4, y1 - 1.7, { cap: pale }); c.body('plain', seed, stone, x, z, r, w + 0.3, w + 0.3, y1 - 1.7, y1, { cap: [0.24, 0.23, 0.22] });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = on(a * (w / 2 + 0.25), b * (w / 2 + 0.25)); c.body('plain', seed, pale, p[0], p[1], r, 3.1, 3.1, y0, y1 + 0.5, { cap: pale }); c.body('plain', seed, pale, p[0], p[1], r, 1.7, 1.7, y1 + 0.5, y1 + 6.5, { w1: 0.25, d1: 0.25, lid: null }); }
    for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const p = on(a * (w / 2 - 0.3), b * (w / 2 - 0.3)); c.body('stone', seed + 0.4, pale, p[0], p[1], r, a ? 1.6 : w * 0.3, a ? w * 0.3 : 1.6, y1, y1 + 3.2, { v: 40 }); } // raised middle of the attic
  };
  stage(34, TOP - 6, TOP + 19, 1, 0); stage(23, TOP + 19, TOP + 40, 2, 27.3); stage(14, TOP + 40, TOP + 53, 3, 50.7);
  const P: [number, number][] = [[4.6, TOP + 53], [4.6, TOP + 60], [5.3, TOP + 60.3], [5.3, TOP + 61.2], [3.9, TOP + 61.4], [3.3, TOP + 64.5], [1.7, TOP + 67.5], [0.9, TOP + 69], [0.55, TOP + 78], [0.2, TOP + 91]]; c.round('plain', 5, x, z, P, (i) => (i < 4 ? pale : [0.24, 0.33, 0.28]), 12);
  c.lamp(RED, x, TOP + 91.6, z, 7, 0.02); for (const [y, w] of [[TOP + 20.6, 34], [TOP + 41.6, 23]]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = on(a * w * 0.5, b * w * 0.5); c.lamp(RED, p[0], y + 6.2, p[1], 3.4, 0.02); }
}
function chimney(c: City, x: number, z: number, h: number, r: number, seed: number) {
  const y1 = TOP + h, at = (y: number) => r * (1 - 0.42 * (y - TOP) / h), lv = [-8, h - 38, h - 31, h - 24, h - 17, h - 10, h - 3, h - 2.4, h].map((q) => TOP + q), P = lv.map((y): [number, number] => [at(y) + (y > y1 - 2.8 ? 0.5 : 0), y]); c.round('plain', seed, x, z, P, (i) => (i > 5 ? [0.13, 0.12, 0.12] : i % 2 ? [0.52, 0.13, 0.09] : i ? [0.7, 0.68, 0.64] : [0.4, 0.38, 0.36]), 16);
  for (const y of [y1 - 9, y1 - 30]) { const g: [number, number][] = [[at(y), y - 0.8], [at(y) + 1.6, y], [at(y) + 1.6, y + 1.1]]; c.round('plain', seed, x, z, g, () => [0.24, 0.24, 0.25], 16); } const L = Math.hypot(x, z), a = -z / L, b = x / L; for (const y of [y1 - 1, y1 - 29]) for (const s of [-1, 1]) c.lamp(RED, x + a * s * at(y), y, z + b * s * at(y), 6.5, seed);
  for (let i = 0; i < 24; i++) { const k = i / 23, w = 11 + 82 * k ** 0.85; c.card('smoke', seed, [0.42 * (1 - k) ** 0.7 + 0.03, 0, 0], x + 150 * k ** 1.2, y1 - 4 - w * 0.12 + 36 * Math.sqrt(k), z + 215 * k ** 1.2, w, w * 0.62, -20); }
}
/** Lattice mast with stays, on a hill. */
function mast(c: City, x: number, z: number, h: number, seed: number) {
  const g = land(x, z); for (let i = 0; i < 9; i++) c.body('plain', seed, i % 2 ? [0.5, 0.13, 0.1] : [0.62, 0.6, 0.57], x, z, 0.4, 1.7 - i * 0.12, 1.7 - i * 0.12, g + h * i / 9, g + h * (i + 1) / 9, { lid: null }); for (const [q, w] of [[0.62, 4.4], [0.74, 3.6]]) c.round('plain', seed, x, z, [[w / 2, g + h * q], [w / 2, g + h * q + 1.6]], () => [0.7, 0.7, 0.68], 10);
  c.body('plain', seed, [0.5, 0.48, 0.44], x + 7, z + 3, 0.4, 11, 6, g - 2, g + 3.6); for (const q of [1, 0.67, 0.34]) c.lamp(RED, x, g + h * q + 0.8, z, q === 1 ? 8 : 6, seed);
}
function cathedral(c: City, x: number, z: number, r: number) {
  const g = land(x, z) - 1, st: Col = [0.55, 0.5, 0.42], cop: Col = [0.2, 0.34, 0.29], C = Math.cos(r), S = Math.sin(r), on = (a: number, b: number): [number, number] => [x + a * C - b * S, z + a * S + b * C];
  c.body('stone', 1, st, x, z, r, 46, 13, g, g + 15, { lid: null }); c.gable(1, [0.27, 0.2, 0.17], x, z, r, 46, 13, g + 15, 10, 5); for (const b of [-1, 1]) { const p = on(0, b * 9.5); c.body('stone', 2, st, p[0], p[1], r, 40, 6, g, g + 8.5, { cap: [0.24, 0.2, 0.18] }); for (let i = -3; i <= 3; i++) { const q = on(i * 6, b * 13); c.body('plain', 2, st, q[0], q[1], r, 1.1, 1.8, g, g + 10, { d1: 0.7 }); } }
  for (const b of [-1, 1]) { const [u, v] = on(-26, b * 6.4); c.body('stone', 3, st, u, v, r, 8.4, 8.4, g, g + 27, { lid: null }); c.body('plain', 3, st, u, v, r, 9.3, 9.3, g + 27, g + 28.2, { cap: st }); for (const a of [-1, 1]) for (const e of [-1, 1]) { const q = on(-26 + a * 3.9, b * 6.4 + e * 3.9); c.body('plain', 3, st, q[0], q[1], r, 1.3, 1.3, g + 28.2, g + 34, { w1: 0.1, d1: 0.1, lid: null }); } c.round('plain', 3, u, v, [[4.1, g + 28.2], [3.2, g + 32], [1.5, g + 41], [0.12, g + 52]], () => cop, 8); }
  const [u, v] = on(8, 0); c.round('plain', 4, u, v, [[1.7, g + 24], [1.7, g + 28], [0.1, g + 38]], () => cop, 8); for (const [a, b] of [[-34, 13], [-34, 0], [-34, -13], [-6, 21], [-6, -21], [16, 21], [16, -21]]) { const p = on(a, b); c.lamp(SODIUM, p[0], g + 2, p[1], 8); }
}
/** Estate that is still going up: slabs in three states, and the crane that builds them. */
function crane(c: City, x: number, z: number, r: number, h: number) { const g = land(x, z), Y: Col = [0.62, 0.45, 0.12], C = Math.cos(r), S = Math.sin(r), arm = (a: number, b: number, y0: number, y1: number, t: number) => c.body('plain', 1, Y, x + C * (a + b) / 2, z + S * (a + b) / 2, r, Math.abs(b - a), t, y0, y1, { lid: null }); c.body('plain', 1, Y, x, z, r, 1.8, 1.8, g, g + h, { lid: null }); arm(-14, 42, g + h, g + h + 0.9, 1.2); arm(-13, -9, g + h - 3, g + h, 1.6); c.body('plain', 1, Y, x, z, r, 1.4, 1.4, g + h, g + h + 8, { w1: 0.4, d1: 0.4, lid: null }); arm(30, 30.2, g + h - 17, g + h, 0.2); c.lamp(RED, x, g + h + 8.6, z, 5.5, 0.55); c.lamp(MERCURY, x + C * 40, g + h - 0.6, z + S * 40, 6); }

export function cityGeometry() {
  const c = new City();
  // mountains at the edge of sight
  for (const [R, k, t] of [[2300, 1, 0.08], [1750, 0.55, 0.11]] as const) { const y = (a: number) => TOP - 4 + k * (24 + 95 * n2(Math.cos(a) * 3 + 7 * k, Math.sin(a) * 3 + 3) + 16 * n2(Math.cos(a) * 17, Math.sin(a) * 17)), n = 120; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, b = a + 2 * Math.PI / n, p = (q: number, h: number): V3 => [Math.cos(q) * R, h, Math.sin(q) * R]; c.quad('ground', 9, [t, t * 1.05, t * 1.15], [p(a, TOP - 6), p(b, TOP - 6), p(b, y(b)), p(a, y(a))], [[a * R, 0], [b * R, 0], [b * R, y(b) - TOP], [a * R, y(a) - TOP]]); } }
  // land above the fog
  const n = 132, dr = 30; for (let j = 0; j < 27; j++) for (let i = 0; i < n; i++) { const r = 210 + j * dr, p = (a: number, q: number): V3 => { const x = Math.cos(a * 2 * Math.PI / n) * q, z = Math.sin(a * 2 * Math.PI / n) * q; return [x, land(x, z), z]; }, P = [p(i, r + dr), p(i, r), p(i + 1, r), p(i + 1, r + dr)]; if (Math.max(...P.map((q) => q[1])) < TOP - 1.5) continue; c.quad('ground', 0, [0.19, 0.2, 0.14], P, P.map((q) => [q[0], q[2]] as const), dr * 0.4); }
  // north: the estate on the ridge, slabs in echelon with point blocks behind
  for (const [x, z, r, w, f] of [[-168, -398, 0.2, 66, 12], [-84, -376, 0.12, 66, 12], [6, -408, 0.05, 88, 12], [104, -384, 0.0, 66, 12], [196, -412, -0.1, 88, 12], [292, -384, -0.2, 66, 12], [-122, -462, 0.12, 24, 17], [-36, -474, 0.1, 24, 17], [54, -480, 0.05, 24, 17], [146, -476, 0, 24, 17], [240, -466, -0.05, 24, 17], [-44, -338, 0.6, 44, 8], [150, -336, -0.5, 44, 8]] as const) flats(c, x, z, r, w, f, x * 0.37 + z);
  palace(c, -232, -46, 0.72);
  // south: old town, roofs climbing to the cathedral
  cathedral(c, 1.1, 396, Math.PI / 2); /* its towers just fit under the lintel of the lamp niche */ for (let i = 0; i < 260; i++) { const x = -215 + 430 * h1(i + 900), z = 310 + 195 * h1(i + 1300), g = land(x, z); if (g < TOP + 1.5 || Math.hypot((x - 1) / 34, (z - 390) / 58) < 1 || (Math.abs(x - 1) < 24 && z < 378)) continue; const r = Math.round(h1(i + 40) * 2) * 1.57 + 0.12 + 0.2 * (h1(i + 60) - 0.5), w = 11 + 13 * h1(i + 70), d = 9 + 3 * h1(i + 71), f = 2 + Math.floor(h1(i + 72) * 2.6), t = 0.42 + 0.16 * h1(i + 73), col: Col = [t * 1.1, t * (0.94 + 0.08 * h1(i + 74)), t * 0.76], H = g + 0.8 + f * 3; c.body('houses', i, col, x, z, r, w, d, g - 5, H, { v: -5.8, lid: null }); c.gable(i, [0.3 + 0.08 * h1(i + 75), 0.155, 0.1], x, z, r, w, d, H, d * 0.55, h1(i + 76) > 0.7 ? d * 0.4 : 0, col); c.body('plain', i, [0.32, 0.2, 0.15], x + 2 * Math.cos(r), z + 2 * Math.sin(r), r, 0.9, 1.3, H + d * 0.36, H + d * 0.55 + 1.5); }
  // east: the power station, its boiler houses deep in the fog
  chimney(c, 455, 52, 62, 8.2, 0.31); chimney(c, 512, 104, 54, 7.6, 0.74);
  // the cooling towers beside them, a waist, a rim, and steam that leans with the wind
  // and banks that lie against the hills and swallow the feet of the houses
  for (const [k, [cx, cz, a, b, r]] of HILLS.entries()) for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, u = Math.cos(q) * a * 0.98, v = Math.sin(q) * b * 0.98, x = cx + u * Math.cos(r) - v * Math.sin(r), z = cz + u * Math.sin(r) + v * Math.cos(r); if (Math.hypot(x, z) > Math.hypot(cx, cz) + 10) continue; const j = k * 20 + i; c.card('bank', 1.4 + 1.4 * h1(j + 6700), [0, 0, 0], x, TOP - 5, z, 105 + 60 * h1(j + 6800), 15 + 8 * h1(j + 6900)); }
  for (const [x, z, R, h, s] of [[392, -58, 33, 74, 0.2], [470, -112, 33, 74, 0.6]] as const) { const at = (q: number) => R * (0.62 + 0.38 * Math.abs(q - 0.74) ** 1.7 * 2.1), P = Array.from({ length: 11 }, (_, i): [number, number] => [at(i / 10), TOP - 10 + (h + 10) * i / 10]); P.push([at(1) + 0.9, TOP + h + 0.2], [at(1) + 0.9, TOP + h + 1.6]); c.round('plain', s, x, z, P, (i) => { const t = 0.40 + 0.03 * (i % 2) + 0.012 * i; return [t, t * 0.98, t * 0.94]; }, 26); for (const a of [-1, -0.35, 0.35, 1]) { const q = Math.asin(Math.max(-1, Math.min(1, a))), r = at(1) + 1.2, u = Math.atan2(-z, -x) + q; c.lamp(RED, x + Math.cos(u) * r, TOP + h + 2.2, z + Math.sin(u) * r, 7, s + 0.1); }
    for (let i = 0; i < 18; i++) { const k = i / 17, w = 48 + 120 * k ** 0.9; c.card('smoke', s, [0.55 * (1 - k) ** 0.7 + 0.03, 1, 0], x + 170 * k ** 1.3, TOP + h - 8 - w * 0.08 + 62 * Math.sqrt(k), z + 210 * k ** 1.3, w, w * 0.66, -30); } }
  // north: the water tower of the estate, lit from its foot
  { const x = -214, z = -372, g = land(x, z), t: Col = [0.66, 0.64, 0.58]; c.round('stone', 6, x, z, [[4.6, g - 5], [3.5, g + 10], [3.3, g + 34], [4.6, g + 38], [13.2, g + 46], [13.6, g + 52], [12.6, g + 54.6], [2.4, g + 57]], () => t, 18); c.round('plain', 6, x, z, [[1.6, g + 57], [1.6, g + 60.4], [0.2, g + 61]], () => t, 8); c.lamp(RED, x, g + 63, z, 7, 0.36); for (const a of [0, 1.6, 3.2, 4.8]) c.lamp(SODIUM, x + 8 * Math.cos(a), g + 3, z + 8 * Math.sin(a), 8); }
  // south-west: a quarter of tenements round a church with an onion roof
  { const [x, z] = [-262, 262], g = land(x, z), st: Col = [0.62, 0.57, 0.45]; c.body('stone', 8, st, x, z, 0.75, 9, 9, g - 3, g + 30, { lid: null }); c.body('plain', 8, st, x, z, 0.75, 10.2, 10.2, g + 30, g + 31.2, { cap: st }); c.round('plain', 8, x, z, [[4.2, g + 31.2], [5.3, g + 34], [4.4, g + 38], [1.5, g + 41], [1.9, g + 44], [0.3, g + 50], [0.1, g + 56]], () => [0.2, 0.36, 0.3], 10); c.body('stone', 9, st, x - 17, z + 16, 0.75, 32, 13, g - 3, g + 14, { lid: null }); c.gable(9, [0.28, 0.17, 0.13], x - 17, z + 16, 0.75, 32, 13, g + 14, 9, 4); for (const [a, b] of [[10, -4], [-2, -12], [-24, 2]]) c.lamp(SODIUM, x + a, g + 2, z + b, 8); }
  for (let i = 0; i < 150; i++) { const x = -470 + 330 * h1(i + 4100), z = 150 + 300 * h1(i + 4300), g = land(x, z); if (g < TOP + 1.5 || Math.hypot(x + 262, z - 262) < 26 || Math.hypot(x + 279, z - 278) < 24) continue; const r = 0.75 + Math.round(h1(i + 4400) * 2) * 1.57 + 0.1 * (h1(i + 4500) - 0.5), w = 16 + 14 * h1(i + 4600), f = 3 + Math.floor(h1(i + 4700) * 2.6), t = 0.44 + 0.15 * h1(i + 4800), col: Col = [t * 1.06, t * 0.98, t * 0.8], H = g + 0.8 + f * 3; c.body('houses', i + 300, col, x, z, r, w, 11, g - 5, H, { v: -5.8, lid: null }); c.gable(i + 300, [0.27, 0.16, 0.12], x, z, r, w, 11, H, 5, h1(i + 4900) > 0.5 ? 4 : 0, col); }
  // banks of fog, one behind the other: the near ones pass before the feet of the hills
  for (let i = 0; i < 58; i++) { const a = i * 2.39996 + 0.5 * h1(i + 6100), r = 92 + 390 * ((i + 0.5) / 58) ** 0.8, w = (0.42 + 0.4 * h1(i + 6200)) * r + 30, x = Math.cos(a) * r, z = Math.sin(a) * r; c.card('bank', 1 + 2 * h1(i + 6300), [0, 0, 0], x, TOP - 4.5 - 1.5 * h1(i + 6400), z, w, (9 + 9 * h1(i + 6500)) * (0.75 + r / 700)); }
  // south-east: the estate that is being built; north-west: villas and the old transmitter
  for (const [x, z, r, w, f] of [[280, 430, 0.8, 66, 12], [334, 372, 0.8, 66, 12], [396, 322, 0.8, 66, 9], [430, 410, 0.8, 24, 14]] as const) flats(c, x, z, r, w, f, x + z * 0.71); crane(c, 372, 316, 2.6, 46); crane(c, 462, 352, 4.1, 58);
  mast(c, -425, -305, 96, 0.44); for (let i = 0; i < 80; i++) { const x = -640 + 360 * h1(i + 2000), z = -510 + 360 * h1(i + 2100), g = land(x, z); if (g < TOP + 2 || Math.hypot(x + 425, z + 305) < 30) continue; const r = h1(i + 2200) * 3, t = 0.46 + 0.14 * h1(i + 2300); c.body('houses', i + 500, [t, t * 0.94, t * 0.8], x, z, r, 11, 9, g - 4, g + 5.6, { v: -4.4, lid: null }); c.gable(i, [0.27, 0.15, 0.11], x, z, r, 11, 9, g + 5.6, 4.6, 3); }
  // trees in clumps, and the lamps along the streets that climb out of the fog
  for (let i = 0; i < 1700; i++) { const [cx, cz, a, b, r] = HILLS[i % HILLS.length], u = (h1(i + 3000) * 2 - 1) * a, v = (h1(i + 5000) * 2 - 1) * b, x = cx + u * Math.cos(r) - v * Math.sin(r), z = cz + u * Math.sin(r) + v * Math.cos(r), g = land(x, z); if (g < TOP - 1 || n2(x * 0.017 + 40, z * 0.017) < 0.46) continue; const h = 7 + 8 * h1(i + 7000); c.card('tree', i % 97, h1(i) > 0.55 ? [0.07, 0.1, 0.06] : [0.15, 0.125, 0.095], x, g - 1.5, z, h * (1.1 + 0.9 * h1(i + 8000)), h); }
  const road = (pts: [number, number][], col: Col, step = 30) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [e, f] = pts[i], L = Math.hypot(e - a, f - b), m = Math.round(L / step); for (let j = 0; j < m; j++) { const x = a + (e - a) * j / m, z = b + (f - b) * j / m, g = land(x, z); if (g > TOP - 7) { c.lamp(col, x, g + 8, z, 9); c.quad('lamp', 0, [col[0] * 0.2, col[1] * 0.2, col[2] * 0.2], [[x - 12, g + 0.8, z + 12], [x + 12, g + 0.8, z + 12], [x + 12, g + 0.8, z - 12], [x - 12, g + 0.8, z - 12]], [[-1, 0], [1, 0], [1, 1], [-1, 1]], 8); } } } };
  road([[-300, -350], [-170, -358], [0, -354], [180, -358], [400, -376]], SODIUM, 24); road([[-210, -434], [0, -442], [320, -430]], MERCURY, 30); road([[-60, -270], [-38, -354], [-60, -500]], SODIUM, 26); road([[250, -270], [244, -360], [250, -500]], SODIUM, 26);
  road([[-210, 338], [-90, 331], [-26, 343], [30, 343], [100, 329], [210, 346]], SODIUM, 20); road([[-26, 343], [-34, 405], [-70, 475]], SODIUM, 20); road([[30, 343], [36, 405], [90, 475]], SODIUM, 20); road([[230, 470], [310, 400], [430, 300]], MERCURY, 26); road([[-420, 170], [-330, 238], [-240, 300], [-170, 380]], SODIUM, 22); road([[-360, 350], [-300, 290], [-220, 210]], SODIUM, 22); road([[-330, -260], [-425, -340], [-560, -320]], SODIUM, 28); road([[490, -190], [580, -255], [690, -320]], SODIUM, 28);
  return c.geometry();
}

const NOISE = /* glsl */`float h(vec2 p){ p = mod(p, 311.); return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }`;
const num = (x: number) => x.toFixed(2);
const vertexShader = /* glsl */`attribute vec4 face; attribute vec3 paint; varying vec3 w; varying vec3 nn; varying vec4 fc; varying vec3 pc; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; nn = normal; fc = face; pc = paint; gl_Position = projectionMatrix * viewMatrix * q; gl_Position.z = min(gl_Position.z, gl_Position.w * .99999); }`;
export type CityUniforms = { uTime: { value: number }; day: { value: number }; hor: { value: THREE.Color } };

/** Fog and city as the classic picture draws them; src/core/hd/city.ts holds the same two in the other shader language. */
export function cityMeshes(u: CityUniforms): THREE.Mesh[] {
  const streets = STREETS.map(([a, b, c, d], i) => { const L = Math.hypot(c - a, d - b), e = [(c - a) / L, (d - b) / L]; return `{ vec2 q = p - vec2(${num(a)}, ${num(b)}); float s = dot(q, vec2(${e.map((x) => x.toFixed(5)).join(', ')})), x = dot(q, vec2(${(-e[1]).toFixed(5)}, ${e[0].toFixed(5)})); float on = smoothstep(-40., 20., s) * smoothstep(${num(L + 40)}, ${num(L - 20)}, s); g += on * exp(-x * x / 260.) * .8; float l = mod(s, 32.) - 16., r = abs(x) - 9.; b += on * exp(-(l * l + r * r) / 15.); float c = mod(s - t * ${num(9 + i % 3 * 2)}, ${num(210 + i * 37)}) - 60.; k += on * exp(-(x - 7.) * (x - 7.) / 60. - c * c / 110.); }`; }).join('\n');
  const fog = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; gl_Position.z = min(gl_Position.z, gl_Position.w * .99999); }', fragmentShader: `varying vec3 w; uniform float uTime, day; uniform vec3 hor; ${NOISE}
    float f(vec2 p){ return n(p) * .5 + n(p * 2.1 + 7.) * .27 + n(p * 4.3 + 3.) * .15 + n(p * 9.1) * .08; }
    void main(){ float t = uTime, d = length(w.xz - cameraPosition.xz); vec2 v = (w.xz - cameraPosition.xz) / max(cameraPosition.y - w.y, 1.); vec2 o = w.xz; o += v * -1.7 * (f(o * .035) - .5) * min(1., 260. / d);
      vec2 q = o * .035 + vec2(t * .006, t * .002); q += .6 * vec2(n(q * .7 + 4.), n(q * .7 + 11.)); float a = f(q), e = f(q + vec2(.16, .02)), lit = clamp((a - e) * 3.2 + .5, 0., 1.), big = n(o * .006 + vec2(t * .0012, 3.));
      float near = 1. - smoothstep(50., 380., d), puff = n(o * .013 + vec2(t * .003, 7.)), s = clamp(mix(.5, smoothstep(.2, .8, a), .25 + .6 * near) * .5 + puff * .35 + big * .2 + (lit - .5) * .22 * near, 0., 1.);
      vec3 night = mix(vec3(.072, .083, .115), vec3(.142, .162, .214), s), morn = mix(vec3(.37, .38, .44), vec3(.66, .58, .53), s); vec3 c = mix(night, morn, day);
      vec2 p = w.xz + 22. * (vec2(n(q * .9), n(q * .9 + 20.)) - .5); float g = 0., k = 0., b = 0.;
      ${streets}
      ${SQUARES.map(([x, z, r]) => `g += 1.1 * exp(-dot(p - vec2(${num(x)}, ${num(z)}), p - vec2(${num(x)}, ${num(z)})) / ${num(r * r)});`).join(' ')}
      // side streets in chains, only where the fog is thin
      vec2 s2 = mat2(.93, .37, -.37, .93) * p, m1 = vec2(36., 78.), m2 = vec2(92., 36.), q1 = (fract(s2 / m1) - .5) * m1, q2 = (fract(s2 / m2 + .3) - .5) * m2; float town = smoothstep(.36, .72, n(w.xz * .009 + 5.)); b += town * .6 * (exp(-dot(q1, q1) / 13.) * step(.35, h(floor(s2 / vec2(108., 78.)))) + exp(-dot(q2, q2) / 13.) * step(.45, h(floor(s2 / vec2(92., 108.)) + 3.))); g += .20 * town;
      float thin = smoothstep(.72, .34, a); c += (vec3(1., .57, .25) * min(g, 1.5) * .17 * (.45 + .75 * thin) + vec3(1., .64, .32) * min(b, 1.3) * (.10 + .42 * thin) + vec3(1., .86, .62) * min(k, 1.) * .22 * thin) * (1. - day * .85) * smoothstep(1300., 250., d);
      float rt = length(w.xz); c += vec3(.95, .82, .6) * (exp(-rt / 17.) * .42 + exp(-rt / 62.) * .13) * (.55 + .5 * lit + .5 * a) * (1. - day * .85);
      float z = 1. - exp(-d * d / 1.1e6); gl_FragColor = vec4(mix(c, hor, z), smoothstep(5.3, 11., length(w.xz) + 3. * (a - .5))); }` });
  const body = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader, fragmentShader: `varying vec3 w; varying vec3 nn; varying vec4 fc; varying vec3 pc; uniform float uTime, day; uniform vec3 hor; ${NOISE}
    float box(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
    void put(vec3 c, float a){ gl_FragColor = vec4(c * a, a); }
    void main(){ float kind = floor(fc.z + .5), sd = fc.w; vec2 uv = fc.xy, fw = max(fwidth(uv), vec2(1e-4)); vec3 N = normalize(nn), alb = pc, glow = vec3(0.); float al = 1., y = w.y - ${num(TOP)}, dist = length(w - cameraPosition);
      if (kind == 6.) { float r = length(vec2(uv.x, uv.y * 2. - 1.)), b = sd > 0. ? step(fract(uTime * .7 + sd), .5) * .9 + .1 : 1.; float s = smoothstep(.22, .06, r) + .32 * pow(max(1. - r, 0.), 2.5); s *= b * (1. - day * .55) * smoothstep(-6., 3., y + (abs(N.y) > .5 ? 6. : 0.)); gl_FragColor = vec4(pc * s * exp(-dist / 1900.), 0.); return; }
      if (kind == 10.) { vec2 q = vec2(uv.x * sd, uv.y); float e = n(vec2(q.x * 3. + sd * 5. - uTime * .012, q.y * 2.6 + sd)) * .55 + n(vec2(q.x * 7.3 + sd - uTime * .02, q.y * 6.)) * .45, r = length(vec2(uv.x, (uv.y - .3) * 1.35)); al = smoothstep(1., .35, r + (e - .5) * .75) * smoothstep(.0, .24, uv.y) * .82; float top = clamp(uv.y * 1.3 + (e - .5) * 1.1, 0., 1.), town = smoothstep(.36, .72, n(w.xz * .009 + 5.));
        vec3 s = mix(vec3(.082, .094, .13), vec3(.150, .170, .224), top) + (vec3(.20, .11, .045) * (.45 + town) * (1. - top) + vec3(.95, .82, .6) * exp(-dist / 75.) * .30 * e) * (1. - day * .85); s = mix(s, mix(vec3(.47, .455, .48), vec3(.69, .605, .555), top), day); put(mix(s, hor, (1. - exp(-dist / 1500.)) * .8), al); return; }
      if (kind == 5.) { float e = n(vec2(uv.x * 3.5, uv.y * 4.) + sd * 7.) * .5 + n(vec2(uv.x * 9., uv.y * 9.) + sd) * .4, r = length(vec2(uv.x * 1.05, (uv.y - .52) * 2.1)); al = smoothstep(.0, .14, 1.02 - r - e * .55); al = max(al, box(uv.x, -.05, .05, .03) * step(uv.y, .4)); alb *= .7 + .6 * e; N = normalize(vec3(uv.x * N.z, .7, -uv.x * N.x) + N * .6); }
      else if (kind == 8.) { float r = length(vec2(uv.x, uv.y * 2. - 1.)), e; { vec2 q = vec2(dot(w.xz, vec2(.572, .82)) - uTime * 2.2, w.y * 1.25 - uTime * .5); e = n(q * .032 + sd * 9.) * .5 + n(q * .083 + sd * 5.) * .32 + n(q * .19) * .18; } al = smoothstep(.0, .8, 1. - r) * smoothstep(.22, .62, e + .35 * (1. - r)) * pc.r; float up = clamp(e * 1.3 - .25, 0., 1.); vec3 s = mix(mix(vec3(.045, .046, .058), mix(vec3(.13, .12, .13), vec3(.19, .20, .245), up), pc.g), mix(mix(vec3(.34, .33, .38), vec3(.86, .62, .5), up), mix(vec3(.56, .53, .55), vec3(.95, .82, .72), up), pc.g), day); put(mix(s, hor, (1. - exp(-dist / 1500.)) * .8), al); return; }
      else if (kind == 7.) { float a = n(w.xz * .05), b = n(w.xz * .21); alb = sd > 1. ? pc : mix(pc, vec3(.33, .34, .36), smoothstep(.62, .72, a * .7 + b * .3)) * (.75 + .5 * b); }
      else if (kind == 9.) alb *= .82 + .3 * n(uv * vec2(.5, 1.7) + sd);
      else if (kind > 0.) {
        vec2 m = kind == 1. ? vec2(3.6, 2.8) : kind == 2. ? vec2(2.85, 3.9) : kind == 3. ? vec2(2.7, 3.) : vec2(4.6, 40.), c = uv / m, id = floor(c), f = c - id, s = min(fw / m, vec2(.45)); float r = h(id + floor(sd * 17.)), hall = mod(id.x + floor(sd), 6.);
        float win = kind == 1. ? box(f.x, .2, .8, s.x) * box(f.y, .34, .84, s.y) : kind == 2. ? box(f.x, .27, .73, s.x) * box(f.y, .16, .84, s.y) : kind == 3. ? box(f.x, .3, .7, s.x) * box(f.y, .3, .8, s.y) : box(f.x, .34, .66, s.x) * smoothstep(3., 4., uv.y) * smoothstep(15., 14., uv.y + 9. * abs(f.x - .5)); if (uv.y < .3) win = 0.;
        float fine_ = 1. - smoothstep(.12, .4, max(s.x, s.y)); alb *= .9 + .2 * n(uv * vec2(.35, .05) + sd * 3.); if (kind == 1.) { alb *= 1. - .22 * fine_ * (1. - box(f.x, .015, .985, s.x) * box(f.y, .02, .98, s.y)); if (mod(id.x, 3.) == 1.) { float b = box(f.y, .02, .36, s.y) * box(f.x, .06, .94, s.x); alb = mix(alb, mix(vec3(.5, .47, .4), vec3(.3, .4, .42), step(.5, h(vec2(floor(sd), 3.)))), b * .75); win *= 1. - b; alb *= 1. - .35 * box(f.y, .84, .98, s.y); } }
        else if (kind == 2.) alb *= 1. + .16 * box(f.x, .0, .16, s.x) - .2 * box(f.y, .84, .97, s.y);
        float on = kind == 2. ? (id.y == 3. || id.y == 8. ? step(r, .86) : step(r, .025)) : kind == 4. ? 0. : hall == 0. && kind == 1. ? .4 : step(r, mix(kind == 1. ? .24 : .27, .34, day)); float q = h(id * 1.7 + 9. + floor(sd * 17.)); vec3 lampc = kind == 2. ? vec3(1., .84, .56) : hall == 0. && kind == 1. ? vec3(.72, .8, .62) : mix(vec3(1., .66, .32), vec3(.72, .8, .92), step(.86, q));
        float bar = 1. - .55 * fine_ * box(f.x, .485, .515, s.x); glow = lampc * win * on * (.8 + .6 * q) * bar * (1. - day * .35); alb = mix(alb, vec3(.05, .06, .075) + hor * .35, win); if (kind == 4.) glow += vec3(1., .66, .34) * pc * (1. - win * .8) * exp(-max(uv.y, 0.) / 26.) * 1.35 * (1. - day * .85); if (kind == 2. && y > 19.) glow += vec3(1., .74, .46) * pc * (1. - win * .7) * exp(-(y < 40. ? y - 19. : y - 40.) / 14.) * .95 * (1. - day * .85);
      }
      vec3 sun = normalize(vec3(.92, .16, .3)); vec3 light = vec3(.125, .145, .2) * (.62 + .38 * N.y) + vec3(.50, .26, .11) * exp(-max(y, 0.) / 13.) * (.75 - .45 * N.y) * (1. - day * .8) + vec3(.44, .5, .62) * day * (.62 + .38 * N.y) + vec3(1.15, .66, .4) * day * day * max(dot(N, sun), 0.);
      vec3 c = alb * light + glow; float mist = smoothstep(9., -.5, y + 5. * (n(w.xz * .03 + uTime * .02) - .5)), air = 1. - exp(-dist / 1500.); vec3 fogc = mix(hor * .72, mix(vec3(.09, .062, .05), vec3(.42, .38, .38), day), .45);
      c = mix(c, fogc, mist * .85); c = mix(c, hor, air * .85); put(c, al * smoothstep(-.5, 3.5, y + 5. * (n(w.xz * .03 + uTime * .02) - .5))); }` });
  body.blending = THREE.CustomBlending; body.blendSrc = THREE.OneFactor; body.blendDst = THREE.OneMinusSrcAlphaFactor; // lamps add light, all else covers: `put` multiplies the colour by its cover, so one draw call does both
  const g = new THREE.BufferGeometry(), pos: number[] = [], ix: number[] = [], R = [5.35, 16, 40, 110, 300, 800, 2600], N = 48; for (const r of R) for (let i = 0; i < N; i++) pos.push(Math.cos(i * 2 * Math.PI / N) * r, TOP, Math.sin(i * 2 * Math.PI / N) * r); for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; ix.push(a, b, b + N, a, b + N, a + N); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); fog.side = THREE.DoubleSide;
  const out = [new THREE.Mesh(g, fog), new THREE.Mesh(cityGeometry(), body)]; out.forEach((m, i) => { m.frustumCulled = false; m.renderOrder = -8 + i; m.name = i ? 'city' : 'fog'; m.userData.hdOwn = { kind: i ? 'city' : 'fog', day: () => u.day.value, hor: () => u.hor.value }; }); return out;
}
