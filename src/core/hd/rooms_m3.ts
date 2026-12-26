/** Embassy: what the realistic picture hangs on its walls and leaves on its floors. Papers at their true size, switches, sockets, wires, frames of the grilles, and marks where somebody made them. Called by rooms.ts; no collision, no shadow, not in the light bake. */
import type { LevelBuilder } from '../../world/builder';
import { matInfo, type MeshBuilder, type V2, type V3 } from '../mesh';
import { Rng } from '../rng';
import { architrave } from './joinery';
import { ceilingFrame, ceilingRails, conduit, free, junction, lightSwitch, lying, mark, on, screw, walls, type Room } from './rooms';

/** Rooms and their papers: set, and the metres its picture covers (tools/hd-textures/london_hd.py). */
export const PAPERS: Record<string, [string, number, number]> = { ballroom: ['lon_paper_ball', 1.06, 1.54], hall: ['lon_paper_hall', 0.888, 0.888], corridor: ['lon_paper_hall', 0.888, 0.888], dining: ['lon_paper_dining', 1.06, 1.08], bedroom: ['lon_paper_bed', 0.69, 0.86], study: ['lon_paper_study', 1.06, 1.06], chancery: ['lon_paper_chancery', 1.06, 1.08] };
/** Only the surface and its scale change; the faces themselves, and with them the light map, stay as they are. */
function hang(b: LevelBuilder) {
  for (const f of b.faces) { if (!f.mat.startsWith('wallpaper_')) continue; const v = b.volAt([0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3), p = v?.o.name ? PAPERS[v.o.name] : undefined; if (!p) continue; f.mat = p[0]; const top = v!.max[1]; f.uv = f.uv.map((q) => [q[0] / p[1], (q[1] - top) / p[2]]) as typeof f.uv; }
}
/** The ways: soot in the flue, sheet lead on the roof, the backs of the walls in the loft. */
const SWAP: [string, RegExp, string, number][] = [['flue', /^brick_(c|soot|soot_b)$/, 'lon_soot', 1.8], ['roof', /^asphalt_wet$/, 'lon_lead', 2.9], ['loft', /^castle_wood_b$/, 'lon_lath', 1.2]];
/** Bricks at their true size: a set of 2.7 m has 36 courses of 75 mm. The classic pictures behind these names cover less, so the courses came out 40 to 55 mm high. A flat ceiling of brick cannot stand: the cellar's are plastered and limewashed. */
const BRICK: [RegExp, string][] = [[/^brick_painted(_b)?$/, 'lon_brick'], [/^brick_b$/, 'brick_stock']];
function bricks(b: LevelBuilder) { for (const f of b.faces) { const q = BRICK.find((r) => r[0].test(f.mat)); if (!q) continue; const [to, size] = f.n[1] < -0.7 && q[1] === 'lon_brick' ? ['lon_plaster', 3] : [q[1], 2.7], k = matInfo(f.mat).size / size; f.mat = to; f.uv = f.uv.map((c) => [c[0] * k, c[1] * k]) as typeof f.uv; } }
function ways(b: LevelBuilder) { for (const f of b.faces) { if (!SWAP.some((q) => q[1].test(f.mat))) continue; const v = b.volAt([0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3), w = SWAP.find((q) => q[1].test(f.mat) && q[0] === v?.o.name); if (!w) continue; const k = matInfo(f.mat).size / w[3]; f.mat = w[2]; f.uv = f.uv.map((q) => [q[0] * k, q[1] * k]) as typeof f.uv; } }
/** The loft: studs, the lead cable of 1920 on cleats, dust along the walls. */
function loft(b: LevelBuilder, m: MeshBuilder, r: Rng) {
  for (const v of b.vols.filter((q) => q.o.name === 'loft') as Room[]) for (const w of walls(v)) {
    const H = v.max[1] - v.min[1], G = [...gaps(b, w, 0.1), ...gaps(b, w, H - 0.12)], hit = (x: number, a: number) => G.some(([s, e]) => x + a > s && x - a < e);
    on(m, w, () => { for (let x = 0.2; x < w.l - 0.05; x += 0.4) if (!hit(x, 0.04)) m.box('castle_beam', [0.052, H, 0.034], [x, H / 2, 0.017], { bevel: 0.004, tint: r.range(0.8, 1.15), rot: [0, 0, r.range(-0.008, 0.008)] }); if (w.l > 3) for (const [s, e] of free(w.l, gaps(b, w, H - 0.2))) if (e - s > 0.8) { const P: V3[] = []; for (let x = s + 0.02; x <= e - 0.02; x += 0.2) P.push([x, H - 0.2 - 0.012 * Math.sin(x * 7.9 + w.l), 0.0385]); m.tube('plastic_black', P, 0.0046, { seg: 8, tint: 0.7, caps: false }); for (let x = s + 0.2; x < e - 0.05; x += 0.4) m.box(BRASS, [0.006, 0.02, 0.0105], [x, H - 0.2, 0.0388], { bevel: 0, tint: 0.35 }); } });
    lying(m, w.at, w.yaw, () => { for (const [s, e] of free(w.l, gaps(b, w, 0.1))) if (e - s > 0.15) m.at([(s + e) / 2, -0.14, 0], [0, 0, Math.PI], () => mark(m, 'edge', 0, 0, e - s, 0.28, false, (e - s) / 1.7, s * 0.4, 0.0016)); });
  }
}
/** Where a wall really is a wall, at a height above the floor: the gaps are doors, windows and openings. */
export function gaps(b: LevelBuilder, w: ReturnType<typeof walls>[number], y: number): [number, number][] {
  const o: [number, number][] = [], n = Math.round(w.l / 0.05), a = w.yaw * Math.PI / 180, at = (u: number, z: number): V3 => [w.at[0] + Math.cos(a) * u + Math.sin(a) * z, w.at[1] + y, w.at[2] - Math.sin(a) * u + Math.cos(a) * z]; let from = -1;
  for (let i = 0; i <= n; i++) { const u = (i + 0.5) / n * w.l, hole = i < n && (b.isAir(at(u, -0.04)) || !b.isAir(at(u, 0.04))); if (hole && from < 0) from = i; if (!hole && from >= 0) { o.push([from / n * w.l, i / n * w.l]); from = -1; } } return o;
}
const BRASS = 'lon_brass', CREAM = 'plastic_cream', WHITE = 'enamel_white', BLACK = 'plastic_black', BROWN = 'leather_brown';
/** Fields of lon_marks, in points of 1024 from the top left (london_hd.py, marks). */
const F = { ring: [0, 0, 512, 512], soot: [512, 0, 256, 512], ghost: [768, 0, 256, 256], grease: [768, 256, 256, 256], rub: [0, 512, 1024, 128], worn: [0, 640, 512, 384], drip: [512, 640, 256, 384], dust: [768, 640, 256, 384] } as const;
function stain(m: MeshBuilder, f: keyof typeof F, x: number, y: number, w: number, h: number, o: { flip?: boolean; z?: number; u?: number; turns?: number; /** thinner than painted */ op?: number } = {}) {
  const [a, b, c, d] = F[f], z = o.z ?? 0.0009, long = c === 1024, l = (a + 2) / 1024, r = (a + c - 2) / 1024, u0 = long ? o.u ?? 0 : o.flip ? r : l, u1 = long ? u0 + (o.turns ?? 1) : o.flip ? l : r, v0 = 1 - (b + d - 2) / 1024, v1 = 1 - (b + 2) / 1024;
  m.quad(o.op ? `lon_marks#blend#op${o.op}` : 'lon_marks#blend', [x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], { uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as [V2, V2, V2, V2] });
}
/** Brass plate with a toggle, as in the good rooms. */
export function toggle(m: MeshBuilder, x: number, y: number, two = false) {
  m.box(BRASS, [two ? 0.146 : 0.086, 0.086, 0.004], [x, y, 0.002], { bevel: 0.0016, tint: 0.82 }); for (const s of two ? [-0.03, 0.03] : [0]) { m.at([x + s, y, 0.004], [Math.PI / 2, 0, 0], () => m.lathe(BRASS, [[0.0115, 0], [0.0112, 0.0022], [0.0082, 0.0044], [0.006, 0.0044]], [0, 0, 0], { seg: 16 })); m.cyl(BRASS, 0.0026, 0.0042, 0.017, [x + s, y - 0.004, 0.0135], { rot: [Math.PI / 2 + 0.42, 0, 0], seg: 10 }); }
  for (const s of [-1, 1]) screw(m, x + s * (two ? 0.06 : 0.0302), y, 0.004, 0.0032, 0.5 + s, 0.7);
}
/** Socket: 13 A in the offices, white; the old brown round pins in the rooms nobody rewired. */
export function socket(m: MeshBuilder, x: number, y: number, old = false) {
  if (old) { m.box('desk_wood_b', [0.1, 0.1, 0.012], [x, y, 0.006], { bevel: 0.004 }); m.at([x, y, 0.012], [Math.PI / 2, 0, 0], () => m.lathe(BROWN, [[0.034, 0], [0.0335, 0.012], [0.03, 0.019], [0.0003, 0.02]], [0, 0, 0], { seg: 24, tint: 0.6 })); for (const [a, c, r] of [[0, 0.013, 0.0042], [-0.011, -0.006, 0.0032], [0.011, -0.006, 0.0032]]) m.cyl(BLACK, r, r, 0.0006, [x + a, y + c, 0.0322], { rot: [Math.PI / 2, 0, 0], seg: 10, tint: 0.3 }); return; }
  m.box(WHITE, [0.146, 0.086, 0.03], [x, y, 0.015], { bevel: 0.003, tint: 0.9 }); for (const s of [-0.037, 0.037]) { m.box(BLACK, [0.004, 0.009, 0.0006], [x + s, y + 0.006, 0.0302], { bevel: 0, tint: 0.3 }); for (const q of [-0.011, 0.011]) m.box(BLACK, [0.0066, 0.0042, 0.0006], [x + s + q, y - 0.017, 0.0302], { bevel: 0, tint: 0.3 }); m.box(WHITE, [0.012, 0.019, 0.005], [x + s, y + 0.028, 0.0306], { rot: [0.16, 0, 0], bevel: 0.001 }); }
}
/** Bell wire tacked along the top of the skirting, round the door cases, painted over once. */
export function wire(m: MeshBuilder, pts: V2[], tint = 1.1) {
  const P: V3[] = []; for (let i = 0; i < pts.length; i++) { P.push([pts[i][0], pts[i][1], 0.0035]); if (i + 1 < pts.length) { const [a, c] = [pts[i], pts[i + 1]], n = Math.floor(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.45); for (let k = 1; k < n; k++) P.push([a[0] + (c[0] - a[0]) * k / n + 0.002 * Math.sin(k * 5 + i), a[1] + (c[1] - a[1]) * k / n - 0.003 * ((k * 7) % 3), 0.0035]); } }
  m.tube(CREAM, P, 0.0026, { seg: 6, tint, caps: false }); for (let i = 1; i < P.length - 1; i++) m.box(BRASS, [0.004, 0.011, 0.0068], [P[i][0], P[i][1], 0.0032], { bevel: 0, tint: 0.6 });
}
type Kind = 'grand' | 'office' | 'rough';
/** One room: dirt at the foot of the walls, traces at every door, its switches. skirt: thickness of its skirting; sw: doors with a switch beside them. */
function dress(b: LevelBuilder, m: MeshBuilder, r: Rng, v: Room, kind: Kind, o: { skirt?: number; dirt?: number; sw?: string[]; dado?: number; soft?: boolean; heels?: boolean } = {}) {
  const H = v.max[1] - v.min[1], k = o.dirt ?? 0.22, z = o.skirt ?? 0.03;
  for (const w of walls(v)) {
    const G = gaps(b, w, 0.1);
    lying(m, w.at, w.yaw, () => { for (const [s, e] of free(w.l, G)) if (e - s > 0.15) m.at([(s + e) / 2, -z - k / 2, 0], [0, 0, Math.PI], () => mark(m, 'edge', 0, 0, e - s, k, false, (e - s) / 1.7, s * 0.37, 0.0016)); });
    if (kind === 'rough' || kind === 'office') { const B = gaps(b, w, 0.3); on(m, w, () => { for (const [s, e] of free(w.l, B)) if (e - s > 0.15) mark(m, 'edge', (s + e) / 2, 0.21, e - s, 0.42, false, (e - s) / 1.9, s * 0.53, 0.0012); }); } // mop, boots and damp: walls are grey at the foot
    if (o.dado) { const D = gaps(b, w, o.dado); on(m, w, () => { for (const [s, e] of free(w.l, D)) if (e - s > 0.5) stain(m, 'rub', (s + e) / 2, o.dado! + 0.12, e - s, 0.2, { u: s * 0.61, turns: (e - s) / 1.9 }); }); }
    for (const d of b.doors.filter((q) => (q.axis === 'x') === (w.ax === 2) && Math.abs(q.pos[w.ax] - w.plane) < 1.45 && Math.abs(q.pos[1] - v.min[1]) < 0.15 && w.u(q.pos) > 0 && w.u(q.pos) < w.l && !q.id.endsWith('_b') && q.id !== 'jib')) {
      const two = d.id.endsWith('_a'), u = w.u(d.pos) + (two ? w.up * d.w / 2 : 0), half = (two ? d.w : d.w / 2) + (kind === 'grand' ? 0.17 : 0.09), s = w.up * (d.hinge === 'lo' ? 1 : -1), side = two ? 1 : s, fits = (x: number, a: number) => x - a / 2 > 0.02 && x + a / 2 < w.l - 0.02 && !G.some(([g, h]) => x + a / 2 > g && x - a / 2 < h);
      if (Math.abs(d.pos[w.ax] - w.plane) > 0.3 && !two) continue;
      on(m, w, () => { const x = u + side * (half + 0.14), q = u - side * (half + 0.13), y = kind === 'grand' ? 1.36 : 1.42; if (fits(x, 0.3)) { stain(m, 'grease', x, y - 0.06, 0.34, 0.44); if (o.sw?.includes(d.id)) { if (kind === 'grand') toggle(m, x, y, two); else { junction(m, x, H - 0.1, r.range(0, 1)); conduit(m, [[x, H - 0.14, 0.0085], [x, y + 0.045, 0.0085]], 0.0075); lightSwitch(m, x, y); } } } if (fits(q, 0.26)) stain(m, 'grease', q, 1.2 + r.range(-0.06, 0.1), 0.28, 0.4, { flip: true }); });
      if (o.heels !== false) lying(m, w.at, w.yaw, () => m.at([u, -0.55, 0.0004], [0, 0, r.range(0, 6)], () => mark(m, 'heels', 0, 0, 0.85, 0.85, r.next() < 0.5)));
    }
  }
}
/** The servants' stair: brown-green gloss to 1.3 m along every flight and landing, a dark line, limewash above. Its share of the light is in reflect.ts (ROOMS), for the bake. */
function dado(m: MeshBuilder) {
  const [X0, X1, Z0, Z1, B, L1, L2, F] = [26.6, 29.6, 4.6, 10.7, -3.6, -1.8, 2.2, 4.4], H = 1.3, G = 'lon_dado', e = 0.0009, W: [number, number, number, number][] = [], E: typeof W = [], N: typeof W = [], S: typeof W = []; // along the wall from, its floor; to, its floor
  W.push([4.6, L1, 6, L1], [6, L1, 9.2, B], [9.2, B, 9.39, B], [10.51, B, Z1, B], [4.6, L2, 6, L2], [6, L2, 9.2, 0], [9.2, 0, Z1, 0], [9.2, F, 9.39, F], [10.51, F, Z1, F]);
  E.push([Z0, B, Z1, B], [4.6, L1, 6, L1], [6, L1, 9.2, 0], [9.2, 0, Z1, 0], [4.6, L2, 6, L2], [6, L2, 9.2, F], [9.2, F, Z1, F]); for (const y of [B, L1, L2]) N.push([X0, y, X1, y]); S.push([X0, B, X1, B], [X0, 0, 27.84, 0], [28.96, 0, X1, 0], [X0, F, X1, F]);
  for (const [list, at, turn] of [[W, (u: number, y: number): V3 => [X0 + e, y, u], true], [E, (u: number, y: number): V3 => [X1 - e, y, u], false], [N, (u: number, y: number): V3 => [u, y, Z0 + e], false], [S, (u: number, y: number): V3 => [u, y, Z1 - e], true]] as [typeof W, (u: number, y: number) => V3, boolean][]) for (const [u0, y0, u1, y1] of list) {
    const n = Math.max(1, Math.round((u1 - u0) / 0.8)); for (let i = 0; i < n; i++) for (const [lo, hi, mat, tint] of [[0, H, G, 1], [H, H + 0.014, G, 0.3]] as [number, number, string, number][]) {
      const [p, q] = [i / n, (i + 1) / n].map((k) => [u0 + (u1 - u0) * k, y0 + (y1 - y0) * k]), c = [[p[0], p[1] + lo], [q[0], q[1] + lo], [q[0], q[1] + hi], [p[0], p[1] + hi]]; if (turn) c.reverse();
      const P = c.map((k) => at(k[0], k[1])); m.quad(mat, P[0], P[1], P[2], P[3], { tint, uv: c.map((k) => [k[0] / 2.7, k[1] / 2.7]) as [V2, V2, V2, V2] });
    }
  }
}
/** Ways without a door leaf had bare edges: an architrave on both faces. x: the two faces of the wall, z: the opening. */
function cased(b: LevelBuilder, m: MeshBuilder, x0: number, x1: number, y: number, z0: number, z1: number, h: number, west: [string, number], east: [string, number]) {
  // rails and skirting run up to the bare edge: they stop at the architrave now
  for (const [x, w] of [[x0, west[1]], [x1, east[1]]]) for (const p of b.detail.parts.values()) for (let i = 0; i < p.pos.length; i += 3) { if (Math.abs(p.pos[i] - x) > 0.09 || p.pos[i + 1] < y - 0.01 || p.pos[i + 1] > y + h + w) continue; const z = p.pos[i + 2]; if (z > z0 - w && z < z0 + 0.07) p.pos[i + 2] = z0 - w + 0.004; else if (z < z1 + w && z > z1 - 0.07) p.pos[i + 2] = z1 + w - 0.004; }
  m.at([x0 - 0.0005, y, z0], [0, -Math.PI / 2, 0], () => architrave(m, west[0], z1 - z0, h, west[1], 0.045)); m.at([x1 + 0.0005, y, z1], [0, Math.PI / 2, 0], () => architrave(m, east[0], z1 - z0, h, east[1], 0.045));
}
/** The well of the back stair: its balusters stood in the air between the flights. A string of painted boards carries them, a cap on it. */
function strings(m: MeshBuilder) {
  const P = 'painted_metal_green', x = 28.1; for (const [z0, y0, z1, y1] of [[9.1, -3.5, 6.05, -1.8], [9.2, 0, 6.05, 2.2], [6.05, -1.8, 9.15, 0], [6.05, 2.2, 9.15, 4.4]]) {
    const L = Math.hypot(z1 - z0, y1 - y0) + 0.06, a = Math.atan2(y1 - y0, Math.abs(z1 - z0)) * (z1 < z0 ? 1 : -1); m.at([x, (y0 + y1) / 2, (z0 + z1) / 2], [a, 0, 0], () => { m.box(P, [0.075, 0.36, L], [0, -0.155, 0], { bevel: 0.004, tint: 0.85 }); m.box(P, [0.115, 0.03, L], [0, 0.038, 0], { bevel: 0.008 }); m.box(P, [0.1, 0.022, L], [0, -0.335, 0], { bevel: 0.006 }); });
  }
}
/** The strongroom's ceiling was a stretched stain, like bark: old limewash, as dark as the stain was. */
function cast(b: LevelBuilder) { for (const f of b.faces) if (f.mat === 'concrete_wall' && f.n[1] < -0.7) { const v = b.volAt([0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3); if (v?.o.name === 'strongroom') { const k = matInfo(f.mat).size / 3; f.mat = 'lon_lime_low'; f.uv = f.uv.map((q) => [q[0] * k, q[1] * k]) as typeof f.uv; } } }
export function embassy(b: LevelBuilder, m: MeshBuilder) {
  cast(b); strings(m); { const W: [string, number] = ['desk_wood_b', 0.15]; cased(b, m, 27.2, 27.4, 4.4, 18.925, 19.875, 2.1, ['desk_wood_b', 0.12], ['plastic_white', 0.1]); cased(b, m, 19, 19.2, 4.4, 9.2, 10.5, 2.3, W, W); cased(b, m, 19, 20.4, 0, 11.15, 12.65, 2.4, W, ['desk_wood_b', 0.12]); }
  hang(b); ways(b); bricks(b); dado(m); const r = new Rng(1982), V = (n: string) => b.vols.find((v) => v.o.name === n)! as Room, wall = (n: string, i: 0 | 1 | 2 | 3, fn: (u: (x: number, z: number) => number, l: number) => void, floor?: number) => { const v = V(n), w = walls(floor === undefined ? v : { min: [v.min[0], floor, v.min[2]], max: v.max })[i]; on(m, w, () => fn((x, z) => w.u([x, 0, z]), w.l)); }; // walls: 0 north, 1 south, 2 west, 3 east
  dress(b, m, r, V('ballroom'), 'grand', { skirt: 0.036, sw: ['ball_a', 'dine_ball'], dirt: 0.2 }); dress(b, m, r, V('hall'), 'grand', { skirt: 0.036, sw: ['ball_a'], dirt: 0.26 });
  dress(b, m, r, V('chancery'), 'office', { sw: ['chancery', 'telex'], dado: 0.92 }); dress(b, m, r, V('telex'), 'office', { sw: ['telex'], dirt: 0.2 }); dress(b, m, r, V('visa'), 'office', { sw: ['visa'], dado: 0.86 }); dress(b, m, r, V('dining'), 'grand', { sw: ['dine_hall'] });
  dress(b, m, r, V('study'), 'grand', { sw: ['study_a'], dirt: 0.18 }); dress(b, m, r, V('corridor'), 'grand', { sw: ['bed'], heels: false }); dress(b, m, r, V('bedroom'), 'grand', { sw: ['bed'], heels: false });
  for (const n of ['pantry', 'kitchen', 'washroom', 'larder', 'passage', 'boiler', 'linen', 'backstair']) dress(b, m, r, V(n), 'rough', { skirt: 0.002, dirt: 0.32, sw: ['pantry_hall', 'kitchen', 'wash', 'linen', 'boiler'] });
  // the worn way down the middle of the passages
  lying(m, [20.4, 0, 11.9], 0, () => mark(m, 'track', 4.6, 0, 9.2, 0.9, false, 2.9)); { const p = V('passage'); lying(m, [p.min[0], p.min[1], (p.min[2] + p.max[2]) / 2], 0, () => mark(m, 'track', (p.max[0] - p.min[0]) / 2, 0, p.max[0] - p.min[0], 0.9, true, (p.max[0] - p.min[0]) / 3.1)); }
  // suspended ceilings of the offices, and pressed frames round their grilles
  for (const [n, h] of [['telex', [22.45, 13.73, 23.35, 14.63]], ['visa', [22.45, 6.95, 23.35, 7.85]]] as [string, [number, number, number, number]][]) { const v = V(n); ceilingRails(m, v.min[0], v.min[2], v.max[0], v.max[2], v.max[1], [[h[0] - 0.04, h[1] - 0.04, h[2] + 0.04, h[3] + 0.04]]); ceilingFrame(m, r, h[0], h[1], h[2], h[3], v.max[1]); }
  // sockets and the wires of six years of new telephones
  wall('telex', 1, (u) => { for (const x of [21.2, 23.0, 25.0]) socket(m, u(x, 0), 0.3); wire(m, [[0.03, 0.128], [6.77, 0.128]]); }); wall('telex', 2, (u) => { socket(m, u(0, 18.4), 0.3); wire(m, [[0.03, 0.128], [u(0, 14.6), 0.128]]); }); wall('telex', 3, (u) => { socket(m, u(0, 15.0), 0.3); socket(m, u(0, 19.4), 0.3); });
  wall('visa', 3, (u) => { socket(m, u(0, 6.9), 0.32); wire(m, [[0.03, 0.128], [2.6, 0.128]]); }); wall('visa', 0, (u) => { socket(m, u(24.6, 0), 0.32); }); wall('chancery', 1, () => wire(m, [[0.05, 0.18], [1.4, 0.18]])); wall('study', 3, (u) => { socket(m, u(0, 16.2), 0.34, true); wire(m, [[u(0, 16.4), 0.225], [u(0, 20.9), 0.225]], 0.7); }); wall('ballroom', 2, (u) => { socket(m, u(0, 11.0), 0.36, true); socket(m, u(0, 18.6), 0.36, true); }); wall('bedroom', 0, (u) => socket(m, u(9.4, 0), 0.3, true)); wall('dining', 0, (u) => socket(m, u(11.6, 0), 0.34, true));
  // smoke of lamps and candles, and where pictures hung before they were sold
  const lamp = (n: string, i: 0 | 1 | 2 | 3, x: number, y: number, z: number, k = 1, floor = 0) => wall(n, i, (u) => stain(m, 'soot', u(x, z), y - floor + 0.42 * k, 0.36 * k, 0.72 * k), floor);
  lamp('hall', 2, 12, 2.05, 13.6); lamp('hall', 3, 19, 2.05, 16.2); lamp('dining', 0, 10.6, 2.0, 1.2, 0.8); lamp('corridor', 0, 21.6, 6.25, 9, 0.8, 4.4); lamp('hall', 0, 15.5, 6.25, 9, 0.9, 4.4); lamp('hall', 3, 19, 6.25, 19.6, 0.9, 4.4);
  wall('ballroom', 2, (u) => { stain(m, 'ghost', u(0, 10.6), 2.6, 0.94, 1.2, { z: 0.0006 }); stain(m, 'ghost', u(0, 20.2), 2.5, 0.8, 1.0, { flip: true, z: 0.0006 }); }); wall('bedroom', 2, () => stain(m, 'ghost', 2.6, 1.75, 0.8, 0.62, { z: 0.0006 }));
  loft(b, m, r);
  // water: where a pipe or the roof really is above
  const over = (x: number, y: number, z: number, s: number, a = 0) => m.at([x, y, z], [Math.PI / 2, 0, a], () => { stain(m, 'ring', 0, 0, s, s * 0.86, { z: 0.0012, op: 0.4 }); stain(m, 'grease', s * 0.04, -s * 0.03, s * 0.95, s * 0.8, { z: 0.0008, op: 0.55 }); }); // a drawn ring alone looked like a contour map: a body of damp under it
  over(25.9, 2.8, 20.3, 1.1, 0.4); over(21.0, 2.8, 13.9, 0.8, 2.2); over(20.2, 2.8, 9.9, 1.0, 1.1); over(17.2, 2.8, 7.6, 1.3, 0.7); over(28.8, 7.0, 21.0, 0.9, 0.2); over(9.0, 7.1, 7.9, 1.1, 1.9); over(16.0, 7.1, 7.8, 1.0, 2.6); over(24.5, 7.0, 9.6, 0.9, 0.9);
}
