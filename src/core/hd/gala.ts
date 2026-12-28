/**
 * Pieces for grand houses and for what lies behind them, for the realistic picture: gilt frames on silk, door cases, a runner with brass rods, a stage switchboard, fire buckets, stencilled letters, mooring rings.
 * Used from own(k) in a mission's hdrooms.ts. Without collision: flat things stay near the wall, deep ones hang only where furniture keeps people away.
 */
import type { DoorDef, Vol } from '../../world/builder';
import { MeshBuilder, type Mat, type V2, type V3 } from '../mesh';
import type { Kit, Leaves, Run } from './fitout';
import { along, architrave, around, hood, runner } from './joinery';
import type { Flight } from './layout';
import { conduit, lying, mark, on, screw } from './rooms';

/** Leaf gold over bole and burnished: even gold without metal, because in dim rooms real metal mirrors the dark and goes black. */
export const GOLD = 'gilt_leaf', SHINE = 1.2, PAINT = 'enamel_white', IRON = 'hull_black';
/** Turned and drawn as given: things that come in hundreds and are seen from two metres must not be refined like a lamp on a desk. */
const P0 = MeshBuilder.prototype, turned = (m: MeshBuilder, mat: Mat, p: V2[], at: V3, seg: number, tint = 1) => P0.lathe.call(m, mat, p, at, { seg, tint, tess: 99 }), bar = (m: MeshBuilder, mat: Mat, path: V3[], r: number, seg: number, tint = 1) => P0.tube.call(m, mat, path, r, { seg, tint });
const D = Math.PI / 180, BEAD: V2[] = [[0, 0], [0.002, -0.0055], [0.0065, -0.0075], [0.0125, -0.0165], [0.0185, -0.0075], [0.031, -0.005], [0.034, 0]];

/** Gilt mouldings that part a silk-hung wall into fields. They stop where a pilaster, a mirror's edge or a door case is in the way. */
export function fields(k: Kit, v: Vol, o: { mat?: RegExp; foot?: number; head?: number; wide?: number; gap?: number } = {}): number {
  const { m } = k, H = v.max[1] - v.min[1], y0 = o.foot ?? 0.3, y1 = H - (o.head ?? 0.34), G = o.gap ?? 0.13, W = o.wide ?? 1.9; let n = 0;
  for (const w of k.runs(v, 1.2)) {
    if (!(o.mat ?? /damask|wallpaper/).test(w.mat) || w.l < 0.7) continue; const free = (x: number) => k.clear(w, x, y0 + 0.05, 0.04, 0.1, 0.03) && k.clear(w, x, y1 - 0.05, 0.04, 0.1, 0.03), S: [number, number][] = []; let from = -1; const N = Math.floor(w.l / 0.04);
    for (let i = 0; i <= N; i++) { const ok = i < N && free((i + 0.5) * 0.04); if (ok && from < 0) from = i; if (!ok && from >= 0) { if ((i - from) * 0.04 > 0.62) S.push([from * 0.04, i * 0.04]); from = -1; } }
    for (const [s, e] of S) { const mid = (y0 + y1) / 2, N0 = Math.max(1, Math.round((e - s) / W)), c = [N0, N0 + 1, N0 - 1, N0 + 2, 1].find((q) => q > 0 && (e - s) / q > 0.75 && Array.from({ length: q - 1 }, (_, i) => s + (e - s) * (i + 1) / q).every((x) => k.clear(w, x, mid, G + 0.1, y1 - y0 - 0.3, 0.13))) ?? 1 /* no joint behind a mirror */, l = (e - s - G * (c + 1)) / c; for (let i = 0; i < c; i++) { const x = s + G + i * (l + G); on(m, w, () => m.at([x, y0, 0.0005], [0, 0, 0], () => { around(m, GOLD, BEAD, l, y1 - y0, undefined, SHINE); for (const [a, b] of [[0, 0], [l, 0], [l, y1 - y0], [0, y1 - y0]]) m.at([a + (a ? -0.016 : 0.016), b + (b ? -0.016 : 0.016), 0], [Math.PI / 2, 0, 0], () => turned(m, GOLD, [[0.04, 0], [0.037, 0.01], [0.026, 0.009], [0.017, 0.018], [0.0004, 0.022]], [0, 0, 0], 12, SHINE)); })); n++; } }
  } return n;
}
/** A gilt bead along every wall at this height over the floor. */
export function bead(k: Kit, v: Vol, y: number, out: number, r = 0.008) {
  const P: V2[] = [[0, -r], ...Array.from({ length: 6 }, (_, i): V2 => { const a = (-0.5 + (i + 1) / 7) * Math.PI; return [out + r * Math.cos(a), r * Math.sin(a)]; }), [0, r]], t = (e: string) => (e === 'in' ? 1 : e === 'out' ? -1 : null);
  for (const w of k.runs(v, Math.max(0.03, Math.min(v.max[1] - v.min[1] - 0.03, y)))) if (w.l > 0.05 && k.clear(w, w.l / 2, y, Math.min(0.3, w.l), 0.02, 0.012)) on(k.m, w, () => k.m.at([0, y, 0], [0, 0, 0], () => along(k.m, GOLD, P, w.l, t(w.a), t(w.b), { tint: SHINE })));
}
/** Both sides of a door: a moulded case outside the frame the game has, a gilt inner bead, and a cornice over it where there is height. */
export function doorcase(k: Kit, d: DoorDef, mat = PAINT, o: { crown?: number; wide?: number; /** only on the side of this room, and the frame painted over there */ room?: string } = {}) {
  const { b, m } = k, ax = d.axis === 'x' ? 2 : 0, t = ax ? 0 : 2; for (const n of [1, -1]) {
    const p = [...d.pos] as V3; p[ax] += n * 0.6; p[1] += 1; const v = b.volAt(p); if (!v || (o.room && v.o.name !== o.room)) continue; const w = k.runs(v, 1.2).find((q) => q.ax === ax && q.n === n && Math.abs(q.plane - d.pos[ax]) < 0.6); if (!w) continue;
    const c = [0, d.pos[1], 0] as V3; c[ax] = w.plane; c[t] = d.pos[t]; const W = d.w + 0.14, H = d.h + 0.085, wide = o.wide ?? 0.1, f: Run = { ...w, at: c }, crown = o.crown ?? 0.24; const e = v.max[1] - d.pos[1];
    const edge = Math.min(Math.abs(d.pos[t] - v.min[t]), Math.abs(d.pos[t] - v.max[t])); if (edge < W / 2 + wide) continue;
    if (o.room) on(m, f, () => { const in_ = d.w / 2 - 0.003, z0 = 0.026 - Math.abs(w.plane - d.pos[ax]), z1 = 0.0345, z = (z0 + z1) / 2, e = { bevel: 0.002, tint: 1.25 }; for (const s of [-1, 1]) m.box(mat, [0.076, d.h + 0.09, z1 - z0], [s * (in_ + 0.038), (d.h + 0.09) / 2, z], e); m.box(mat, [d.w, 0.078, z1 - z0], [0, d.h + 0.051, z], e); }); // over the frame the game has
    on(m, f, () => { m.at([-W / 2, 0, 0], [0, 0, 0], () => architrave(m, mat, W, H, wide, 0.036, 1)); m.at([-W / 2 - wide - 0.012, 0, 0.0002], [0, 0, 0], () => architrave(m, GOLD, W + 2 * wide + 0.024, H + wide + 0.012, 0.016, 0.02, SHINE)); if (e > H + wide + crown + 0.12) { hood(m, mat, -W / 2 - wide - 0.03, H + wide + 0.03, W + 2 * wide + 0.06, crown, 0.085); m.box(GOLD, [W * 0.5, 0.012, 0.03], [0, H + wide + 0.05 + crown * 0.1, 0.012], { bevel: 0.004, tint: SHINE }); m.at([0, H + wide + 0.03 + crown * 0.3, 0.024], [Math.PI / 2, 0, 0], () => turned(m, GOLD, [[0.05, 0], [0.047, 0.008], [0.036, 0.009], [0.028, 0.006], [0.019, 0.014], [0.0004, 0.019]], [0, 0, 0], 18, SHINE)); } });
  }
}
/** A lit window seen from the street, over its flat pane: casements with their bars, a fan light in the arch, curtains drawn this way or that. z = 0 is the pane, foot in the middle. kind: 0 none, 1 tied back, 2 one side, 3 nearly shut, 4 a blind half down. clear: plain panes instead of what the level shows. pane: the level's own material for it. */
export function litWindow(m: MeshBuilder, w: number, h: number, arch: boolean, kind: number, clear: boolean, cloth: Mat, pane: Mat, seed = 0) {
  const W = 'castle_wood_b', T = 0.55, R = w / 2, P = (r: number, a: number): V2 => [Math.cos(a) * r, h + Math.sin(a) * r * 1.15], bar_ = (x: number, y: number, bw: number, bh: number, d = 0.045) => P0.box.call(m, W, [bw, bh, d], [x, y, d / 2], { bevel: 0, tint: T, skip: 'nz' });
  const seg = (a: V2, b: V2, t: number, d: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); m.at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], () => P0.box.call(m, W, [l + t * 0.4, t, d], [0, 0, d / 2], { bevel: 0, tint: T, skip: 'nz' })); }, bow = (r: number, t: number, d: number, n: number) => { for (let i = 0; i < n; i++) seg(P(r, Math.PI * i / n), P(r, Math.PI * (i + 1) / n), t, d); };
  // lamplight without a pattern: one spot of the lit pane's own picture, spread out
  const light = (P: V2[], z: number, lum: (y: number) => number) => { const p = m.part(pane), v = P.map(([x, y]) => m.vert(p, [x, y, z], [0, 0, 1], [0.3636 + 0.017 * x / R, 0.457 + 0.014 * (y / h * 2 - 1)], lum(y))); for (let i = 2; i < v.length; i++) p.idx.push(v[0], v[i - 1], v[i]); };
  if (clear) { const L = (y: number) => 0.62 + 0.42 * Math.min(1, Math.max(0, y / h)), n = 6; for (let i = 0; i < n; i++) light([[-R, h * i / n], [R, h * i / n], [R, h * (i + 1) / n], [-R, h * (i + 1) / n]], 0.005, L); if (arch) for (let i = 0; i < 10; i++) light([[0, h], P(R, Math.PI * i / 10), P(R, Math.PI * (i + 1) / 10)], 0.005, L); }
  // cloth hangs from the springing of the arch; its folds are painted in with light and shade, the lamp behind it shows through
  const hang = (s: number, wide: (y: number) => number) => { const nx = 12, ny = 10, p = m.part(cloth), id: number[] = []; for (let j = 0; j <= ny; j++) { const y = h * j / ny, k = wide(j / ny); for (let i = 0; i <= nx; i++) { const f = i / nx, x = s * (R - f * k); id.push(m.vert(p, [x, y, 0.012 + 0.004 * Math.sin(f * 25 + seed)], [0, 0, 1], [x * s * 1.6, y], 0.62 + 0.3 * Math.sin(f * 25 + seed + j * 0.1) + 0.12 * f)); } } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, q = [id[a], id[a + 1], id[a + nx + 2], id[a + nx + 1]]; if (s > 0) q.reverse(); p.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } };
  const tied = (y: number) => R * (y < 0.36 ? 0.24 + 0.3 * (0.36 - y) : 0.24 + 0.66 * Math.pow((y - 0.36) / 0.64, 1.7)); if (kind === 1) { hang(1, tied); hang(-1, tied); } if (kind === 2) hang(seed % 2 ? 1 : -1, (y) => R * (0.95 + 0.12 * y)); if (kind === 3) { hang(1, () => R * 0.82); hang(-1, () => R * 0.93); }
  if (kind === 4) { const y = h * (0.38 + 0.05 * (seed % 5)); light([[-R, y], [R, y], [R, h], [-R, h]], 0.012, () => 0.66); bar_(0, y, w - 0.08, 0.022, 0.02); }
  for (const s of [-1, 1]) bar_(s * (R - 0.028), h / 2, 0.056, h); bar_(0, 0.03, w, 0.06, 0.052); bar_(0, h / 2, 0.062, h, 0.055); bar_(0, h - 0.03, w, 0.06, 0.06); const low = h > 1.4 ? h * 0.64 : h, step = low / Math.max(2, Math.round(low / 0.42)); if (low < h) bar_(0, low, w, 0.05, 0.05);
  for (let y = step; y < low - 0.1; y += step) bar_(0, y, w, 0.022, 0.03); for (const s of [-1, 1]) bar_(s * R * 0.5, h / 2, 0.02, h, 0.028);
  if (arch) { bow(R - 0.026, 0.056, 0.045, 14); bow(R * 0.4, 0.026, 0.034, 8); for (let i = 1; i < 6; i++) seg(P(i === 3 ? 0 : R * 0.4, Math.PI * i / 6), P(R - 0.03, Math.PI * i / 6), 0.022, 0.032); }
}
/** A leaf of a great house: stiles and rails round three sunk panels, painted; gilt mouldings and a rosette on the side of the company, plain on the servants' side. Brass knob, plate and keyhole on both. */
export function galaLeaf(k: Kit, d: DoorDef, room: string) {
  const lo = d.hinge === 'lo', a = d.axis === 'x' ? (lo ? 0 : Math.PI) : lo ? -Math.PI / 2 : Math.PI / 2, side = [1, -1].map((s) => k.b.volAt([d.pos[0] + Math.sin(a) * s * 0.6, d.pos[1] + 1, d.pos[2] + Math.cos(a) * s * 0.6])?.o.name === room);
  const w = d.w, h = d.h, t = d.t, st = 0.115, sunk = 0.009, P: V2[] = [[0.2, 0.74], [0.86, 1.02], [1.14, h - 0.135]], B = { bevel: 0.0015 };
  ((k.b as typeof k.b & { leaves?: Leaves }).leaves ??= {})[d.id] = (m) => {
    m.box(PAINT, [w - 0.002, h - 0.002, t - 2 * sunk], [w / 2, h / 2, 0], { bevel: 0, tint: 0.95 });
    for (const [i, s] of [1, -1].entries()) m.at(s > 0 ? [0, 0, 0] : [w, 0, 0], [0, s > 0 ? 0 : Math.PI, 0], () => {
      const rich = side[i], T = rich ? 1 : 0.86, z = t / 2 - sunk / 2, bar_ = (x: number, y: number, bw: number, bh: number) => m.box(PAINT, [bw, bh, sunk], [x, y, z], { ...B, tint: T }), L = w - 2 * st, hx = s > 0 ? w - 0.062 : 0.062; let y = 0;
      bar_(st / 2, h / 2, st, h); bar_(w - st / 2, h / 2, st, h); for (const q of [...P, [h, h] as V2]) { bar_(w / 2, (y + q[0]) / 2, L, q[0] - y); y = q[1]; }
      for (const [y0, y1] of P) { const H = y1 - y0; m.at([st, y0, t / 2 - sunk], [0, 0, 0], () => { if (rich) around(m, GOLD, [[0, 0], [0.0002, -0.0085], [0.004, -0.0115], [0.0085, -0.0105], [0.013, -0.0055], [0.0175, -0.0062], [0.02, -0.0035], [0.022, 0]], L, H, undefined, SHINE); else around(m, PAINT, [[0, 0], [0.0002, -0.0085], [0.004, -0.0095], [0.014, -0.0035], [0.018, 0]], L, H, undefined, T); });
        const g = 0.055, l = L - 2 * g, e = H - 2 * g; if (e > 0.1) { m.box(PAINT, [l, e, 0.006], [w / 2, (y0 + y1) / 2, t / 2 - sunk + 0.003], { bevel: 0.0025, tint: T * 1.02 }); if (rich) m.at([st + g + 0.03, y0 + g + 0.03, t / 2 - sunk + 0.006], [0, 0, 0], () => around(m, GOLD, [[0, 0], [0.0012, -0.0028], [0.0035, -0.0036], [0.0058, -0.0028], [0.007, 0]], l - 0.06, e - 0.06, undefined, SHINE)); } }
      if (rich) for (const [cy, R] of [[(P[0][0] + P[0][1]) / 2, 0.062], [(P[1][0] + P[1][1]) / 2, 0.038]]) m.at([w / 2, cy, t / 2 - sunk + (R > 0.05 ? 0.006 : 0)], [Math.PI / 2, 0, 0], () => { turned(m, GOLD, [[R, 0], [R * 0.95, 0.004], [R * 0.86, 0.0045], [R * 0.8, 0.002], [R * 0.4, 0.002], [R * 0.34, 0.007], [R * 0.2, 0.0105], [0.0004, 0.0115]], [0, 0, 0], 28, SHINE); for (let q = 0; q < 10; q++) { const b = q / 10 * Math.PI * 2; P0.sphere.call(m, GOLD, [R * 0.17, 0.005, R * 0.115], [Math.cos(b) * R * 0.6, 0.0028, Math.sin(b) * R * 0.6], { seg: 8, rings: 5, tint: SHINE }); } });
      // long plate, knob on its rose, keyhole; three knuckles where the leaf hangs
      m.box(GOLD, [0.052, 0.27, 0.003], [hx, 1.03, t / 2 + 0.0015], { bevel: 0.0012, tint: 1.1 }); for (const q of [-1, 1]) m.at([hx, 1.03 + q * 0.135, t / 2], [Math.PI / 2, 0, 0], () => turned(m, GOLD, [[0.026, 0], [0.026, 0.0024], [0.0246, 0.003], [0.0004, 0.003]], [0, 0, 0], 24, 1.1)); for (const q of [-1, 1]) P0.sphere.call(m, GOLD, [0.0038, 0.0038, 0.0016], [hx, 1.03 + q * 0.146, t / 2 + 0.003], { seg: 8, rings: 5, tint: 0.8 });
      m.at([hx, 1.075, t / 2 + 0.003], [Math.PI / 2, 0, 0], () => turned(m, GOLD, [[0.021, 0], [0.02, 0.004], [0.0125, 0.0065], [0.0092, 0.012], [0.0088, 0.022], [0.012, 0.028], [0.0215, 0.034], [0.0265, 0.043], [0.0262, 0.052], [0.021, 0.0605], [0.011, 0.0645], [0.0004, 0.0655]], [0, 0, 0], 32, 1.2));
      m.box(IRON, [0.0045, 0.012, 0.0006], [hx, 0.969, t / 2 + 0.0032], { bevel: 0, tint: 0.3 }); m.at([hx, 0.98, t / 2 + 0.003], [Math.PI / 2, 0, 0], () => turned(m, IRON, [[0.0045, 0], [0.0045, 0.0005], [0.0004, 0.0005]], [0, 0, 0], 12, 0.3));
    });
    for (const y of [0.24, h / 2 + 0.05, h - 0.24]) { const z = -d.swing * (t / 2 + 0.005); m.cyl(GOLD, 0.0075, 0.0075, 0.1, [0.001, y, z], { seg: 12 }); for (const q of [-1, 1]) P0.sphere.call(m, GOLD, 0.0085, [0.001, y + q * 0.054, z], { seg: 10, rings: 6 }); }
  };
}
/** Carpet over a flight, held by a brass rod in every inner corner. */
export function stairCarpet(m: MeshBuilder, f: Flight, mat: string, w: number, tint = 1) {
  const h = f.rise / f.n, t = f.run / f.n; m.at([f.x, f.y, f.z], [0, f.dir * D, 0], () => {
    m.at([-w / 2, 0.0005, 0.0], [0, 0, 0], () => along(m, mat, runner(f.n, h, t), w, null, null, { thick: 0.011, tint }));
    for (let i = 0; i < f.n; i++) { const y = i * h + 0.03, z = -(i - 1) * t - t + 0.034; bar(m, 'brass', [[-w / 2 - 0.045, y, z], [w / 2 + 0.045, y, z]], 0.0075, 8); for (const s of [-1, 1]) { P0.sphere.call(m, 'brass', 0.0135, [s * (w / 2 + 0.05), y, z], { seg: 8, rings: 5 }); m.box('brass', [0.016, 0.026, 0.024], [s * (w / 2 + 0.018), y - 0.004, z - 0.008], { bevel: 0.004, tint: 0.8 }); } }
  });
}
/**
 * Joinery for a flight that is not solid below: a closed string on each side that looks into a room, boards on the risers and a smooth underside, in place of the row of blocks.
 * Only for the picture: strings stand 3 cm outside the steps.
 */
export function closedStrings(k: Kit, f: Flight, o: { string?: Mat; riser?: Mat; under?: Mat }) {
  const { m, b } = k, h = f.rise / f.n, t = f.run / f.n, g = h / t, a = f.dir * D, W = (x: number, y: number, z: number): V3 => [f.x + x * Math.cos(a) + z * Math.sin(a), f.y + y, f.z - x * Math.sin(a) + z * Math.cos(a)];
  const top = (z: number) => Math.min(-z * g + h + 0.05, f.rise + 0.03), low = (z: number) => Math.max(0, -z * g - 0.75 * h), zb = -0.75 * h / g, /* the level's blocks end 2.2 steps down: plaster hides their corners */ slab = (z: number) => Math.max(0, -z * g - 2.2 * h - 0.012), zs = -(2.2 * h + 0.012) / g, zc = -(f.rise - h - 0.02) / g, open = (s: number, z: number) => !!b.volAt(W(s * (f.w / 2 + 0.05), Math.min(f.rise + 0.03, -z * g + h * 0.4), z))?.air;
  m.at([f.x, f.y, f.z], [0, a, 0], () => {
    if (o.riser) for (let i = 0; i < f.n; i++) { const z = -i * t + 0.0015; m.quad(o.riser, [-f.w / 2, i * h + 0.0005, z], [f.w / 2, i * h + 0.0005, z], [f.w / 2, (i + 1) * h - 0.002, z], [-f.w / 2, (i + 1) * h - 0.002, z], { tint: 0.92 + 0.05 * ((i * 7) % 3) }); }
    if (o.under) m.quad(o.under, [-f.w / 2 - 0.004, slab(-f.run), -f.run], [f.w / 2 + 0.004, slab(-f.run), -f.run], [f.w / 2 + 0.004, 0, zs], [-f.w / 2 - 0.004, 0, zs]);
    const S = o.string; if (!S) return;
    for (const s of [-1, 1]) {
      const N = 48, Z = [...new Set([...Array.from({ length: N + 1 }, (_, i) => 0.05 - (f.run + 0.05) * i / N), zb, zc, zs])].sort((p, q) => q - p), x0 = s * (f.w / 2 - 0.001), x1 = s * (f.w / 2 + 0.031); let run: number[] = [];
      const board = () => { const R = run; run = []; if (R.length < 3) return; const cap = (z: number, d: number) => { const l = s * d > 0 ? [x0, x1] : [x1, x0]; m.quad(S, [l[0], low(z), z], [l[1], low(z), z], [l[1], top(z), z], [l[0], top(z), z]); }; cap(R[0], s); cap(R[R.length - 1], -s);
        for (let i = 1; i < R.length; i++) { const p = R[i - 1], q = R[i], [n, r] = s > 0 ? [p, q] : [q, p];
          if (o.under && low(q) > 0) { const X = s * (f.w / 2 + 0.004); m.quad(o.under, [X, slab(n), n], [X, slab(r), r], [X, low(r) + 0.004, r], [X, low(n) + 0.004, n]); } m.quad(S, [x1, low(n), n], [x1, low(r), r], [x1, top(r), r], [x1, top(n), n], { tint: 0.86 }); m.quad(S, [x0, low(r), r], [x0, low(n), n], [x0, top(n), n], [x0, top(r), r]);
          const [l, e] = s > 0 ? [x0, x1] : [x1, x0]; m.quad(S, [l, top(p), p], [e, top(p), p], [e, top(q), q], [l, top(q), q]); if (low(q) > 0) m.quad(S, [l, low(q), q], [e, low(q), q], [e, low(p), p], [l, low(p), p]); } };
      for (const z of Z) { if (open(s, z)) run.push(z); else board(); } board();
    }
  });
}
/** Brass rail on little posts, along the top of a parapet. */
export function brassRail(m: MeshBuilder, pts: V3[], up = 0.085) {
  bar(m, 'brass', pts.map((p) => [p[0], p[1] + up, p[2]] as V3), 0.0115, 8); for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(L / 1.2)); for (let j = i === 1 ? 0 : 1; j <= n; j++) { const s = j / n; turned(m, 'brass', [[0.021, 0], [0.009, 0.011], [0.0065, up - 0.02], [0.0155, up - 0.002], [0.011, up + 0.012]], [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s], 7); } }
}

/** Letters cut in a stencil: strokes on a field 1 high; a stroke is a list of points, arcs are given as [cx, cy, rx, ry, from, to] in degrees. */
type Stroke = V2[] | [number, number, number, number, number, number];
const L: Record<string, [number, Stroke[]]> = {
  0: [0.6, [[0.3, 0.5, 0.23, 0.43, 100, 260], [0.3, 0.5, 0.23, 0.43, -80, 80]]], 1: [0.36, [[[0.05, 0.72], [0.2, 0.93], [0.2, 0.07]]]], 2: [0.58, [[0.29, 0.68, 0.22, 0.25, 170, -20], [[0.49, 0.56], [0.09, 0.07]], [[0.14, 0.07], [0.53, 0.07]]]], 3: [0.58, [[0.27, 0.71, 0.2, 0.22, 150, -80], [0.27, 0.285, 0.23, 0.215, 80, -150]]], 4: [0.6, [[[0.4, 0.07], [0.4, 0.93], [0.06, 0.33]], [[0.1, 0.28], [0.56, 0.28]]]],
  5: [0.58, [[[0.48, 0.93], [0.13, 0.93], [0.1, 0.55]], [0.27, 0.33, 0.24, 0.26, 130, -150]]], 6: [0.58, [[0.3, 0.32, 0.22, 0.25, 175, -175], [[0.08, 0.36], [0.4, 0.93]]]], 7: [0.54, [[[0.06, 0.93], [0.48, 0.93], [0.2, 0.07]]]], 8: [0.58, [[0.29, 0.71, 0.19, 0.22, -80, 260], [0.29, 0.28, 0.23, 0.21, 100, 440]]], 9: [0.58, [[0.29, 0.68, 0.22, 0.25, -5, 355], [[0.51, 0.62], [0.2, 0.07]]]],
  A: [0.66, [[[0.06, 0.07], [0.3, 0.93]], [[0.36, 0.93], [0.6, 0.07]], [[0.2, 0.32], [0.46, 0.32]]]], B: [0.6, [[[0.12, 0.07], [0.12, 0.93]], [0.24, 0.72, 0.24, 0.21, 90, -90], [0.24, 0.29, 0.28, 0.22, 90, -90]]], C: [0.6, [[0.33, 0.5, 0.25, 0.43, 45, 315]]], D: [0.62, [[[0.12, 0.07], [0.12, 0.93]], [0.22, 0.5, 0.31, 0.43, 88, -88]]], E: [0.52, [[[0.12, 0.07], [0.12, 0.93]], [[0.18, 0.93], [0.48, 0.93]], [[0.18, 0.52], [0.42, 0.52]], [[0.18, 0.07], [0.48, 0.07]]]], F: [0.5, [[[0.12, 0.07], [0.12, 0.93]], [[0.18, 0.93], [0.47, 0.93]], [[0.18, 0.52], [0.41, 0.52]]]],
  G: [0.62, [[0.33, 0.5, 0.25, 0.43, 45, 320], [[0.36, 0.45], [0.53, 0.45], [0.53, 0.16]]]], H: [0.62, [[[0.12, 0.07], [0.12, 0.93]], [[0.5, 0.07], [0.5, 0.93]], [[0.18, 0.5], [0.44, 0.5]]]], I: [0.24, [[[0.12, 0.07], [0.12, 0.93]]]], L: [0.5, [[[0.12, 0.93], [0.12, 0.07], [0.46, 0.07]]]], M: [0.76, [[[0.12, 0.07], [0.12, 0.93], [0.38, 0.4], [0.64, 0.93], [0.64, 0.07]]]], N: [0.64, [[[0.12, 0.07], [0.12, 0.93], [0.52, 0.07], [0.52, 0.93]]]], O: [0.66, [[0.33, 0.5, 0.26, 0.43, 95, 265], [0.33, 0.5, 0.26, 0.43, -85, 85]]], P: [0.56, [[[0.12, 0.07], [0.12, 0.93]], [0.24, 0.68, 0.26, 0.25, 90, -90]]], Q: [0.66, [[0.33, 0.5, 0.26, 0.43, 95, 265], [0.33, 0.5, 0.26, 0.43, -85, 85], [[0.4, 0.25], [0.6, 0.04]]]],
  R: [0.6, [[[0.12, 0.07], [0.12, 0.93]], [0.24, 0.7, 0.25, 0.23, 90, -90], [[0.27, 0.44], [0.52, 0.07]]]], S: [0.56, [[0.28, 0.71, 0.2, 0.22, 25, 265], [0.28, 0.28, 0.21, 0.21, 85, -155]]], T: [0.56, [[[0.05, 0.93], [0.51, 0.93]], [[0.28, 0.85], [0.28, 0.07]]]], U: [0.62, [[[0.12, 0.93], [0.12, 0.3]], [0.31, 0.3, 0.19, 0.23, 185, 355], [[0.5, 0.3], [0.5, 0.93]]]], V: [0.64, [[[0.06, 0.93], [0.31, 0.07], [0.58, 0.93]]]], Z: [0.58, [[[0.08, 0.93], [0.5, 0.93], [0.08, 0.07], [0.52, 0.07]]]], '.': [0.2, [[[0.1, 0.05], [0.1, 0.13]]]], '-': [0.42, [[[0.08, 0.48], [0.34, 0.48]]]], ' ': [0.36, []],
};
/** How wide a line of letters of this height is. */
export const letters = (s: string, h: number) => [...s].reduce((n, c) => n + (L[c]?.[0] ?? 0.4) * h * 1.06, 0);
/** Paint through a stencil on the wall z = 0; x is the middle, y the foot. */
export function stencil(m: MeshBuilder, s: string, x: number, y: number, h: number, mat = PAINT, tint = 0.8, z = 0.0016) {
  const b = h * 0.07; let q = x - letters(s, h) / 2; [...s].forEach((c, n) => { const g = L[c]; if (!g) return; for (const k of g[1]) {
    const P: V2[] = Array.isArray(k[0]) ? k as V2[] : (([cx, cy, rx, ry, a, e]) => { const N = Math.max(4, Math.round(Math.abs(e - a) / 18)); return Array.from({ length: N + 1 }, (_, i): V2 => { const t = (a + (e - a) * i / N) * D; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }); })(k as [number, number, number, number, number, number]);
    const pts = P.map(([u, w]): V2 => [q + u * h, y + w * h]), side = pts.map((p, i): V2 => { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(pts.length - 1, i + 1)], d1 = [p[0] - a[0], p[1] - a[1]], d2 = [e[0] - p[0], e[1] - p[1]], l1 = Math.hypot(d1[0], d1[1]) || 1, l2 = Math.hypot(d2[0], d2[1]) || 1, n1: V2 = i ? [-d1[1] / l1, d1[0] / l1] : [-d2[1] / l2, d2[0] / l2], n2: V2 = i < pts.length - 1 ? [-d2[1] / l2, d2[0] / l2] : n1, N = [n1[0] + n2[0], n1[1] + n2[1]], l = Math.hypot(N[0], N[1]) || 1, f = Math.min(1.8, 1 / Math.max(0.3, (N[0] * n1[0] + N[1] * n1[1]) / l)); return [N[0] / l * f * b, N[1] / l * f * b]; });
    for (let i = 1; i < pts.length; i++) { const [p, e, u, w] = [pts[i - 1], pts[i], side[i - 1], side[i]], T = tint * (0.9 + 0.2 * Math.abs(Math.sin(n * 7.3 + i))); m.quad(mat, [p[0] - u[0], p[1] - u[1], z], [e[0] - w[0], e[1] - w[1], z], [e[0] + w[0], e[1] + w[1], z], [p[0] + u[0], p[1] + u[1], z], { tint: T }); }
  } q += g[0] * h * 1.06; });
}
/** The first place on the walls of a room with nothing in the way: middle x, y, size, and how far it stands out. guarded: only where furniture on the floor keeps people off. near: as close to this place as can be. */
export function place(k: Kit, v: Vol, y: number, w: number, h: number, d: number, o: { guarded?: boolean; near?: V3; mat?: RegExp; /** things of this table that hang already */ not?: V3[] } = {}): { w: Run; x: number } | null {
  let best: { w: Run; x: number } | null = null, D0 = 1e9; for (const r of k.runs(v, y)) { if (o.mat && !o.mat.test(r.mat)) continue; for (let x = w / 2 + 0.06; x < r.l - w / 2 - 0.06; x += 0.1) { if (!k.clear(r, x, y, w + 0.04, h + 0.04, d + 0.03) || (o.guarded && [-0.35, 0, 0.35].some((s) => k.clear(r, x + s * w, 0.45, 0.06, 0.6, 0.4)))) continue; const p = k.at(r, x, y, 0); if (o.not?.some((n) => Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2]) < w + 0.3)) continue; const q = o.near ? Math.hypot(p[0] - o.near[0], p[2] - o.near[2]) : 0; if (q < D0) { D0 = q; best = { w: r, x }; } } } return best;
}
/** Red fire buckets on iron hooks under a board; n of them, x is the middle, y the top edge of the board. */
export function buckets(m: MeshBuilder, x: number, y: number, n: number) {
  const W = n * 0.33; m.box('castle_wood_b', [W, 0.11, 0.022], [x, y - 0.055, 0.011], { bevel: 0.003, tint: 0.9 }); for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * 0.33, Y = y - 0.36, R = 'painted_metal_red';
    bar(m, IRON, [[X, y - 0.03, 0.022], [X, y - 0.035, 0.06], [X, y - 0.075, 0.115], [X, y - 0.078, 0.145], [X, y - 0.05, 0.155]], 0.0055, 7); P0.lathe.call(m, R, [[0.0004, 0.004], [0.088, 0.004], [0.09, 0], [0.094, 0.004], [0.132, 0.236], [0.137, 0.24], [0.138, 0.247], [0.133, 0.251], [0.128, 0.246], [0.0905, 0.012], [0.0004, 0.012]], [X, Y - 0.13, 0.145], { seg: 24, tint: 1 + (i % 2) * 0.12, tess: 99 }); m.cyl('concrete_stained', 0.121, 0.121, 0.004, [X, Y + 0.06, 0.145], { seg: 22, tint: 1.5 });
    const arc: V3[] = Array.from({ length: 11 }, (_, j) => { const a = j / 10 * Math.PI; return [X + Math.cos(a) * 0.136, Y + 0.115 + Math.sin(a) * 0.162, 0.145]; }); bar(m, 'galvanised_b', arc, 0.0032, 6); for (const s of [-1, 1]) P0.sphere.call(m, IRON, 0.009, [X + s * 0.137, Y + 0.112, 0.145], { seg: 8, rings: 5 }); m.at([X, Y - 0.06, 0.145 + 0.122], [-0.155, 0, 0], () => stencil(m, String(i + 1), 0, 0, 0.09)); }
}
/** Switchboard of a stage: a slab of slate in an oak frame, knife switches with copper blades, porcelain fuses, three brass dials, pipes to the ceiling. x: middle, y: foot, top: ceiling. */
export function switchboard(m: MeshBuilder, x: number, y: number, top: number, cols = 6) {
  const W = cols * 0.15 + 0.16, H = 1.22, S = 'marble_wall_b', O = 'castle_wood_b', Cu = 'brass'; m.box(S, [W, H, 0.03], [x, y + H / 2, 0.045], { bevel: 0.003, tint: 0.9 }); for (const s of [-1, 1]) { m.box(O, [0.06, H + 0.12, 0.06], [x + s * (W / 2 + 0.03), y + H / 2, 0.03], { bevel: 0.005 }); m.box(O, [W, 0.06, 0.06], [x, y + H / 2 + s * (H / 2 + 0.03), 0.03], { bevel: 0.005 }); }
  const dial = (X: number, Y: number, R: number, a: number) => m.at([X, Y, 0.06], [Math.PI / 2, 0, 0], () => { m.lathe('brass', [[R, 0], [R, 0.026], [R * 0.94, 0.032], [R * 0.86, 0.03], [R * 0.85, 0.022]], [0, 0, 0], { seg: 26 }); m.cyl(PAINT, R * 0.86, R * 0.86, 0.002, [0, 0.021, 0], { seg: 24, tint: 1.1 }); m.at([0, 0.023, 0], [-Math.PI / 2, 0, 0], () => { for (let i = 0; i <= 8; i++) { const t = (-60 + i * 15) * D; m.at([0, -R * 0.35, 0], [0, 0, -t], () => m.quad(IRON, [-0.0012, R * 0.85, 0.0004], [0.0012, R * 0.85, 0.0004], [0.0012, R * 1.0, 0.0004], [-0.0012, R * 1.0, 0.0004], { tint: 0.5 })); } m.at([0, -R * 0.35, 0], [0, 0, -a], () => m.box(IRON, [0.0022, R * 0.95, 0.001], [0, R * 0.47, 0.002], { bevel: 0, tint: 0.4 })); }); });
  dial(x - W * 0.3, y + H - 0.15, 0.075, -0.5); dial(x, y + H - 0.15, 0.09, 0.2); dial(x + W * 0.3, y + H - 0.15, 0.075, -0.9);
  for (const [row, Y] of [y + 0.76, y + 0.4].entries()) for (let i = 0; i < cols; i++) { const X = x + (i - (cols - 1) / 2) * 0.15, shut = (i * 7 + row * 3) % 5 !== 0, a = shut ? 0 : 0.95; for (const q of [-0.026, 0.026]) { for (const h of [-0.062, 0.062]) P0.box.call(m, Cu, [0.013, 0.024, 0.02], [X + q, Y + h, 0.07], { tint: 0.85 }); m.at([X + q, Y - 0.062, 0.078], [a, 0, 0], () => m.box(Cu, [0.004, 0.138, 0.014], [0, 0.066, 0.006], { bevel: 0.001 })); }
    m.at([X, Y - 0.062, 0.078], [a, 0, 0], () => { m.box(IRON, [0.066, 0.016, 0.013], [0, 0.132, 0.008], { bevel: 0.003 }); m.at([0, 0.132, 0.014], [Math.PI / 2, 0, 0], () => turned(m, IRON, [[0.007, 0], [0.007, 0.012], [0.0125, 0.024], [0.0135, 0.036], [0.009, 0.046], [0.0004, 0.049]], [0, 0, 0], 12, 0.8)); });
    m.box(PAINT, [0.062, 0.026, 0.014], [X, Y - 0.115, 0.067], { bevel: 0.005 }); m.box('silver', [0.044, 0.008, 0.006], [X, Y - 0.115, 0.076], { bevel: 0.0015, tint: 0.7 }); m.box('brass', [0.05, 0.017, 0.0012], [X, Y + 0.108, 0.0606], { bevel: 0 }); stencil(m, String(row * cols + i + 1), X, Y + 0.1025, 0.011, IRON, 0.4, 0.0616); }
  for (let i = 0; i < 5; i++) { const X = x + (i - 2) * 0.11; conduit(m, [[X, y + H + 0.06, 0.02], [X, top, 0.02]], 0.0135, { clips: 0.8 }); } for (const s of [-1, 1]) for (const h of [0.04, H - 0.04]) screw(m, x + s * (W / 2 - 0.035), y + h, 0.06, 0.008, 0.6 * s + h, 0.8); mark(m, 'hands', x + W * 0.2, y + 0.35, 0.4, 0.4, true, 1, 0, 0.0612);
}
/** Iron ring in an eye with a square plate, hanging; with the rust it has left on the wall. */
export function ring(m: MeshBuilder, x: number, y: number, R = 0.085, lean = 0.1) {
  mark(m, 'run', x, y - 0.3, 0.26, 0.6, x % 1 < 0.5, 1, 0, 0.0016); m.box(IRON, [0.11, 0.11, 0.012], [x, y, 0.006], { bevel: 0.003, tint: 0.9 }); for (const a of [-1, 1]) for (const c of [-1, 1]) P0.sphere.call(m, IRON, [0.009, 0.009, 0.006], [x + a * 0.038, y + c * 0.038, 0.012], { seg: 6, rings: 4 });
  bar(m, IRON, Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI; return [x, y + 0.018 * Math.cos(a), 0.01 + 0.036 * Math.sin(a)]; }), 0.008, 7); m.at([x, y - 0.006, 0.036], [lean, 0, 0], () => bar(m, IRON, Array.from({ length: 25 }, (_, i): V3 => { const a = i / 24 * Math.PI * 2; return [Math.sin(a) * R, -R + 0.004 + Math.cos(a) * R, 0]; }), 0.0105, 8));
}
/** A broad worn way from p to q on the floor, where hundreds walk every evening. */
export const way = (m: MeshBuilder, p: V3, q: V3, wide: number, u = 0) => { const L_ = Math.hypot(q[0] - p[0], q[2] - p[2]); lying(m, p, Math.atan2(-(q[2] - p[2]), q[0] - p[0]) / D, () => mark(m, 'track', L_ / 2, 0, L_, wide, false, L_ / 3.1, u, 0.0016)); };
