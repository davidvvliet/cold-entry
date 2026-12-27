/** THE CHECK-IN: furniture and clutter, room by room. */
import type { LevelBuilder } from '../../world/builder';
import { props } from '../../props/index';
import type { MeshBuilder, V2, V3 } from '../../core/mesh';
import { ROOF, GY, LIFT, fakeWin, glass } from './shell';
import { airDetail, pipeRuns, starter, PLANT } from './plant';

type O = Record<string, unknown>;
const PI = Math.PI;

// ---- pieces only this building has -------------------------------------------------------------------
const bxs = (b: MeshBuilder, m: string, w: number, h: number, d: number, x: number, y: number, z: number, o: O = {}) => b.box(m, [w, h, d], [x, y + h / 2, z], o);
/** Mobile archive shelving: 0.5 deep, `l` long down -Z, end panel with a three-spoke wheel on +Z. */
props.m1_compact = (b, o = {}) => {
  const l = o.l ?? 4.6, h = 1.72, w = 0.62; bxs(b, 'painted_metal_green', w, h - 0.08, 0.04, 0, 0.08, 0, { uv: 'world' }); bxs(b, 'painted_metal_green', w, h - 0.08, 0.04, 0, 0.08, -l);
  bxs(b, 'painted_metal_grey', w, 0.03, l, 0, h - 0.03, -l / 2); bxs(b, 'painted_metal_grey', 0.03, h - 0.1, l - 0.05, 0, 0.08, -l / 2, { tint: 0.7 }); bxs(b, 'hull_black', w - 0.06, 0.1, l, 0, 0.03, -l / 2);
  for (let i = 0; i < 5; i++) { const y = 0.14 + i * 0.31; bxs(b, 'painted_metal_grey', w, 0.025, l - 0.05, 0, y, -l / 2); for (const s of [-1, 1]) { const n = Math.round(l / 0.8); for (let k = 0; k < n; k++) { const q = (i * 7 + k * 5 + (o.seed ?? 1) * 3 + (s > 0 ? 2 : 0)) % 9; if (q === 4) continue; const z0 = -l + 0.04 + (l - 0.08) * k / n, z1 = -l + 0.04 + (l - 0.08) * (k + (q === 7 ? 0.55 : 1)) / n, x = s * (w / 2 - 0.035 - (q % 3) * 0.012), y0 = y + 0.025, y1 = y0 + (q % 3 === 0 ? 0.22 : 0.27); const a: V3 = [x, y0, s > 0 ? z1 : z0], c: V3 = [x, y0, s > 0 ? z0 : z1]; b.quad(q % 4 === 1 ? 'paper_stack' : 'binders', a, c, [x, y1, c[2]], [x, y1, a[2]], q % 4 === 1 ? { tess: 3 } : { uv: [[0, 0], [(z1 - z0) / 0.8, 0], [(z1 - z0) / 0.8, 1], [0, 1]], tess: 3 }); if (q === 7 || y1 - y0 < 0.25) bxs(b, 'cardboard', 0.2, 0.01, z1 - z0, x - s * 0.11, y1 - 0.01, (z0 + z1) / 2, { tint: 0.8 }); } } }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, c = (i + 1) / 12 * PI * 2, r = 0.16; b.tube('chrome#spec0.5', [[Math.cos(a) * r, 1.05 + Math.sin(a) * r, 0.09], [Math.cos(c) * r, 1.05 + Math.sin(c) * r, 0.09]], 0.012, { seg: 5 }); }
  const t = o.turn ?? 0.3; for (let i = 0; i < 3; i++) { const a = t + i * PI * 2 / 3; b.tube('chrome#spec0.5', [[0, 1.05, 0.08], [Math.cos(a) * 0.16, 1.05 + Math.sin(a) * 0.16, 0.09]], 0.01, { seg: 5 }); } b.cyl('hull_black', 0.035, 0.035, 0.08, [0, 1.05, 0.06], { rot: [PI / 2, 0, 0], seg: 8 });
  b.quad('paper_form', [-0.1, 1.5, 0.022], [0.1, 1.5, 0.022], [0.1, 1.64, 0.022], [-0.1, 1.64, 0.022], { uv: [[0, 0.5], [1, 0.5], [1, 1], [0, 1]] });
  b.collide([w, h, l + 0.05], [0, h / 2, -l / 2], { surface: 'metal' });
};
/** Window cleaners' cradle: floor at y 0, 1.6 long, hung on two wires. */
props.m1_cradle = (b) => {
  bxs(b, 'tread_plate', 1.6, 0.04, 0.9, 0, -0.04, 0); b.collide([1.6, 0.08, 0.9], [0, -0.04, 0], { surface: 'metal' });
  for (const z of [-0.43, 0.43]) for (const y of z < 0 ? [0.5, 1.0] : [0.5]) b.tube('galvanised', [[-0.78, y, z], [0.78, y, z]], 0.02, { seg: 5 }); for (const x of [-0.78, 0.78]) { for (const z of [-0.43, 0.43]) b.tube('galvanised', [[x, 0, z], [x, 1.0, z]], 0.02, { seg: 5 }); if (x < 0) b.tube('galvanised', [[x, 0.9, -0.43], [x, 0.9, 0.43]], 0.02, { seg: 5 }); b.tube('hull_black', [[x, 1.0, 0], [x, 3.7, 0]], 0.008, { seg: 4 }); bxs(b, 'painted_metal_yellow', 0.14, 0.24, 0.3, x, 0.72, 0); }
  b.collide([1.6, 0.98, 0.05], [0, 0.5, -0.44], { surface: 'metal', sight: false, bullet: false }); b.collide([0.05, 0.98, 0.9], [0.8, 0.5, 0], { surface: 'metal', sight: false, bullet: false });
  props.mop_bucket(b, { seed: 3 });
};
/** Davit arm on the roof, reaching over the edge toward -Z. */
props.m1_davit = (b) => { bxs(b, 'painted_metal_yellow', 0.5, 0.3, 0.9, 0, 0, 0.7); b.collide([0.5, 0.5, 0.9], [0, 0.25, 0.7], { surface: 'metal' }); b.tube('painted_metal_yellow', [[0, 0.2, 0.7], [0, 1.25, 0.35], [0, 1.4, -0.6], [0, 1.25, -0.75]], 0.05, { seg: 6 }); b.cyl('hull_black', 0.09, 0.09, 0.08, [0, 1.22, -0.72], { rot: [0, 0, PI / 2], seg: 8 }); };
/** Sign letters bent from sheet: strokes one cell wide in a field of 5 x 7 cells, open lines mitred at their bends. For the sign on the roof and the wall behind reception. */
const SPINE: V2[] = [[0.5, 0], [0.5, 7]], FONT: Record<string, V2[][]> = {
  H: [SPINE, [[4.5, 0], [4.5, 7]], [[0.5, 3.6], [4.5, 3.6]]], A: [[[0.5, 0], [2.05, 6.5], [2.95, 6.5], [4.5, 0]], [[1.1, 2.1], [3.9, 2.1]]], L: [[[0.5, 7], [0.5, 0.5], [4.6, 0.5]]], E: [SPINE, [[0.5, 6.5], [4.7, 6.5]], [[0.5, 3.6], [4.2, 3.6]], [[0.5, 0.5], [4.7, 0.5]]],
  B: [SPINE, [[0.5, 6.5], [2.9, 6.5], [3.8, 6.1], [4.15, 5.1], [3.8, 4.1], [2.9, 3.65], [0.5, 3.65]], [[2.9, 3.65], [4.0, 3.2], [4.5, 2.1], [4.0, 0.95], [2.9, 0.5], [0.5, 0.5]]], R: [SPINE, [[0.5, 6.5], [3.0, 6.5], [4.0, 6.0], [4.45, 4.95], [4.0, 3.9], [3.0, 3.4], [0.5, 3.4]], [[2.5, 3.4], [4.45, 0]]],
  G: [[[4.45, 5.2], [3.9, 6.15], [2.9, 6.5], [2.1, 6.5], [1.0, 6.0], [0.5, 4.8], [0.5, 2.2], [1.0, 1.0], [2.1, 0.5], [2.9, 0.5], [3.95, 1.0], [4.45, 2.0], [4.45, 3.7]], [[2.6, 3.2], [4.45, 3.2]]], T: [[[0, 6.5], [5, 6.5]], [[2.5, 0], [2.5, 6.5]]], U: [[[0.5, 7], [0.5, 2.1], [1.0, 1.0], [2.0, 0.5], [3.0, 0.5], [4.0, 1.0], [4.5, 2.1], [4.5, 7]]],
  N: [SPINE, [[4.5, 0], [4.5, 7]], [[0.5, 6.6], [4.5, 0.4]]], D: [SPINE, [[0.5, 6.5], [2.5, 6.5], [3.9, 5.8], [4.5, 4.6], [4.5, 2.4], [3.9, 1.2], [2.5, 0.5], [0.5, 0.5]]] };
/** o.text, o.s cell size, o.mat, o.d depth. Centred, bottom at y 0, faces +Z. */
props.m1_letters = (b, o = {}) => {
  const t: string = o.text ?? 'H', s: number = o.s ?? 0.1, d: number = (o.d ?? 0.03) / 2, m = o.mat ?? 'brass#spec0.5'; let x = -(t.length * 6 * s - s) / 2;
  for (const ch of t) {
    for (const l of FONT[ch] ?? []) {
      const u = l.slice(1).map((q, i): V2 => { const a = q[0] - l[i][0], c = q[1] - l[i][1], k = Math.hypot(a, c); return [a / k, c / k]; }), rim = (q: 1 | -1) => l.map((p, i): V2 => { const a = u[Math.max(0, i - 1)], c = u[Math.min(u.length - 1, i)], n: V2 = [-(a[1] + c[1]), a[0] + c[0]], k = q * 0.5 * 2 / (n[0] * n[0] + n[1] * n[1]); return [x + (p[0] + n[0] * k) * s, (p[1] + n[1] * k) * s]; }), L = rim(1), R = rim(-1), V = (p: V2, z: number): V3 => [p[0], p[1], z];
      for (let i = 1; i < l.length; i++) { b.quad(m, V(R[i - 1], d), V(R[i], d), V(L[i], d), V(L[i - 1], d), { tess: 2 }); b.quad(m, V(R[i], -d), V(R[i - 1], -d), V(L[i - 1], -d), V(L[i], -d), { tess: 2, tint: 0.8 }); b.quad(m, V(R[i - 1], -d), V(R[i], -d), V(R[i], d), V(R[i - 1], d), { tess: 2, tint: 0.7 }); b.quad(m, V(L[i], -d), V(L[i - 1], -d), V(L[i - 1], d), V(L[i], d), { tess: 2, tint: 0.7 }); }
      for (const [i, q] of [[0, 1], [l.length - 1, -1]] as const) { const A = q > 0 ? L[i] : R[i], C = q > 0 ? R[i] : L[i]; b.quad(m, V(A, -d), V(C, -d), V(C, d), V(A, d), { tess: 2, tint: 0.7 }); }
    }
    x += 6 * s;
  }
};
/** Wall board with key hooks; the lift key itself is separate. */
props.m1_keyboard = (b) => { bxs(b, 'desk_wood', 0.42, 0.32, 0.02, 0, 0, 0.01); for (let i = 0; i < 8; i++) { const x = -0.15 + (i % 4) * 0.1, y = i < 4 ? 0.24 : 0.11; b.box('brass', [0.008, 0.008, 0.03], [x, y, 0.03]); if ([1, 2, 6].includes(i)) { b.box('silver', [0.012, 0.05, 0.003], [x, y - 0.035, 0.03]); b.box('painted_metal_red', [0.024, 0.03, 0.004], [x, y - 0.07, 0.03]); } } };
props.m1_key = (b) => { b.box('silver#spec0.5', [0.014, 0.06, 0.004], [0, -0.035, 0.03]); b.box('painted_metal_yellow', [0.035, 0.05, 0.005], [0, -0.09, 0.03]); };
/** Typing-pool desk after hours: machine under its dust cover, tray, chair pushed in. A quarter of the triangles of a full desk_set. */
props.m1_pooldesk = (b, o = {}) => {
  const q = o.seed ?? 1, f = q % 2 ? 1 : -1, h = 0.7405; props.desk(b, { style: 'metal', w: 1.52 });
  if (o.cover !== false) { const x = f * 0.36, c = ['cardboard', 'leather_brown', 'plastic_cream'][q % 3], w = 0.23, d = 0.2; const lo: V3[] = [[x - w, h, 0.02 - d], [x + w, h, 0.02 - d], [x + w, h, 0.02 + d], [x - w, h, 0.02 + d]], hi: V3[] = [[x - w * 0.86, h + 0.2, 0.02 - d * 0.8], [x + w * 0.86, h + 0.2, 0.02 - d * 0.8], [x + w * 0.88, h + 0.12, 0.02 + d * 0.75], [x - w * 0.88, h + 0.12, 0.02 + d * 0.75]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(c, lo[j], lo[i], hi[i], hi[j], { tess: 2, tint: 0.8 }); } b.quad(c, hi[3], hi[2], hi[1], hi[0], { tess: 2, tint: 0.9 }); }
  props.m1_sheets(b, { n: 2 + q % 3, seed: q, x: -f * 0.25, y: h + 0.002 });
  for (let i = 0; i < 1 + q % 3; i++) b.box('paper_stack', [0.22, 0.02 + (q * 7 + i) % 3 * 0.015, 0.31], [-f * 0.58, h + 0.02 + i * 0.045, -0.12], { rot: [0, (q + i) * 0.13 % 0.2, 0], tess: 2 });
  if (q % 3 === 0) b.push([-f * 0.1, h, -0.2], [0, q, 0]), props.mug(b, { color: ['white', 'red', 'cream'][q % 5 % 3] }), b.pop();
  b.push([(q % 5 - 2) * 0.04, 0, q % 4 === 0 ? 0.85 : 0.52], [0, PI + (q % 7 - 3) * (q % 4 === 0 ? 0.25 : 0.06), 0]); props.visitor_chair(b, {}); b.pop();
};
props.m1_sheets = (b, o = {}) => { for (let i = 0; i < (o.n ?? 3); i++) { const a = ((o.seed ?? 1) * 1.7 + i * 2.3) % 6.28, x = (o.x ?? 0) + Math.cos(a) * 0.09, z = 0.1 + Math.sin(a) * 0.07, r = Math.sin(a * 3) * 0.5, c = Math.cos(r), t = Math.sin(r), y = (o.y ?? 0) + i * 0.002, k = (u: number, v: number): V3 => [x + u * c + v * t, y, z - u * t + v * c]; b.quad('paper_form', k(-0.105, 0.148), k(0.105, 0.148), k(0.105, -0.148), k(-0.105, -0.148), { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); } };
/** Towel cupboard, 1.58 high, strong enough to stand on. */
props.m1_cupboard = (b) => { bxs(b, 'painted_metal_grey', 0.92, 1.5, 0.6, 0, 0.08, 0); bxs(b, 'hull_black', 0.86, 0.08, 0.54, 0, 0, 0); for (const s of [-1, 1]) { bxs(b, 'painted_metal_grey', 0.43, 1.38, 0.015, s * 0.225, 0.13, 0.305, { tint: 1.12 }); bxs(b, 'chrome#spec0.5', 0.015, 0.12, 0.02, s * 0.035, 0.68, 0.32); } b.collide([0.92, 1.58, 0.6], [0, 0.79, 0], { surface: 'metal' }); };
/** Floor-standing air conditioner: 2.6 x 1.95 x 1.5, panels, filters, belt guard, pipes up into the ceiling. */
props.m1_airunit = (b) => {
  b.box('painted_metal_blue', [2.6, 1.8, 1.4], [0, 1.02, 0], { bevel: 0.02 }); bxs(b, 'hull_black', 2.5, 0.12, 1.3, 0, 0, 0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = -0.85 + i * 0.85; b.box('painted_metal_blue', [0.8, 1.6, 0.02], [x, 1.02, s * 0.71], { tint: 1.12, bevel: 0.006 }); b.box('hull_black', [0.05, 0.1, 0.03], [x + 0.33, 1.05, s * 0.725]); if (i === 1) b.quad('machinery_panel', s > 0 ? [x - 0.3, 0.9, 0.722] : [x + 0.3, 0.9, -0.722], s > 0 ? [x + 0.3, 0.9, 0.722] : [x - 0.3, 0.9, -0.722], s > 0 ? [x + 0.3, 1.6, 0.722] : [x - 0.3, 1.6, -0.722], s > 0 ? [x - 0.3, 1.6, 0.722] : [x + 0.3, 1.6, -0.722], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); }
  for (const [x, m] of [[-1.0, 'pipe_lagged'], [-0.7, 'pipe_lagged'], [0.95, 'pipe']] as const) { b.cyl(m, 0.09, 0.09, 0.9, [x, 2.3, 0.35], { seg: 8 }); b.cyl('painted_metal_red', 0.12, 0.12, 0.03, [x, 2.15, 0.35], { seg: 8 }); } bxs(b, 'galvanised', 1.0, 0.8, 0.8, 0.2, 1.92, -0.2); b.box('vent_grate', [0.02, 0.9, 1.0], [1.31, 1.2, 0], { uv: 'fit' }); b.collide([2.6, 1.95, 1.4], [0, 0.98, 0], { surface: 'metal' });
};
/** Wire cage wall along +X from the origin, o.l long, 2.4 high, with a frame. */
props.m1_cage = (b, o = {}) => { const l = o.l ?? 2, h = 2.4; b.quad('chain_link#two', [0, 0.06, 0], [l, 0.06, 0], [l, h, 0], [0, h, 0], { tess: 1.2 }); const n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= n; i++) b.box('galvanised', [0.045, h, 0.045], [l * i / n, h / 2, 0]); for (const y of [0.05, 1.2, h]) b.box('galvanised', [l, 0.035, 0.035], [l / 2, y, 0]); b.collide([l, h, 0.05], [l / 2, h / 2, 0], { surface: 'metal', sight: false, bullet: false }); };
/** Pilot lamp of the fan's starter: green while it runs, red when it stands. */
props.m1_pilot = (b, o = {}) => { b.cyl(o.on ? 'lamp_panel_on#glow1.2' : 'painted_metal_red#glow0.9', 0.013, 0.013, 0.014, [0, 0, 0.008], { rot: [PI / 2, 0, 0], seg: 10 }); };
/** Changing-room bench, 1.6 long. */
props.m1_bench = (b, o = {}) => { const l = o.l ?? 1.6; for (const z of [-0.11, 0, 0.11]) b.box('desk_wood', [l, 0.03, 0.09], [0, 0.44, z]); for (const s of [-1, 1]) { b.box('painted_metal_grey', [0.04, 0.42, 0.3], [s * (l / 2 - 0.15), 0.21, 0]); } b.collide([l, 0.46, 0.34], [0, 0.23, 0], { surface: 'wood' }); };
/** Wheeled post container, wire sides, full of document bags. */
props.m1_postcage = (b, o = {}) => { for (const [x, z] of [[-0.38, -0.33], [0.38, -0.33], [-0.38, 0.33], [0.38, 0.33]]) { b.box('galvanised', [0.03, 1.6, 0.03], [x, 0.95, z]); b.cyl('tyre', 0.06, 0.06, 0.03, [x, 0.06, z], { rot: [0, 0, PI / 2], seg: 8 }); } bxs(b, 'galvanised', 0.8, 0.03, 0.7, 0, 0.14, 0); b.quad('chain_link#two', [-0.38, 0.16, -0.33], [0.38, 0.16, -0.33], [0.38, 1.74, -0.33], [-0.38, 1.74, -0.33]); for (const s of [-1, 1]) b.quad('chain_link#two', [s * 0.38, 0.16, -0.33], [s * 0.38, 0.16, 0.33], [s * 0.38, 1.74, 0.33], [s * 0.38, 1.74, -0.33]); const q = o.seed ?? 1; for (let i = 0; i < 3 + q % 3; i++) b.box(i % 2 ? 'canvas_olive' : 'cardboard', [0.6, 0.26, 0.5], [(q * i % 3 - 1) * 0.04, 0.3 + i * 0.27, 0], { rot: [0, (q + i) * 0.37 % 0.3 - 0.15, 0], bevel: i % 2 ? 0.06 : 0.01 }); b.collide([0.82, 1.7, 0.72], [0, 0.86, 0], { surface: 'metal', sight: false }); };
/** Barrier arm, pivot at the origin, lies along -Z. */
/** Dark glass in front of the late car's headlamp, for the classic picture: middle of the lens, height and depth as in parked_car (saloon). */
props.m1_lens = (b) => { b.quad('glass_dark#spec0.7', [-0.146, 0.632, 2.38], [0.146, 0.632, 2.38], [0.146, 0.784, 2.38], [-0.146, 0.784, 2.38]); };
props.m1_arm = (b) => { for (let i = 0; i < 6; i++) b.box(i % 2 ? 'painted_metal_red' : 'plastic_white', [0.05, 0.1, 0.62], [0, 0, -0.35 - i * 0.62], { tess: 2 }); b.box('hull_black', [0.12, 0.2, 0.4], [0, 0, 0.22]); };
/** Open ledger: two pages. */
props.m1_ledger = (b, o = {}) => { if (o.shut) { bxs(b, 'leather_brown', 0.24, 0.045, 0.33, 0, 0, 0); bxs(b, 'paper_stack', 0.225, 0.035, 0.325, 0.01, 0.005, 0.004); return; } bxs(b, 'leather_brown', 0.5, 0.008, 0.33, 0, 0, 0); for (const s of [-1, 1]) { bxs(b, 'paper_stack', 0.23, 0.02, 0.31, s * 0.118, 0.008, 0); b.quad('paper_form', [s * 0.118 - 0.112, 0.029, 0.15], [s * 0.118 + 0.112, 0.029, 0.15], [s * 0.118 + 0.112, 0.029, -0.15], [s * 0.118 - 0.112, 0.029, -0.15], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); } };
/** Sliding lift door leaf. */
props.m1_liftdoor = (b, o = {}) => { const w = o.w ?? 0.96, h = 2.14; b.box({ pz: 'elevator_door', nz: 'elevator_door', all: 'galvanised' }, [w, h, 0.05], [0, h / 2, 0], { uv: 'fit', tess: 1 }); b.collide([w, h, 0.06], [0, h / 2, 0], { surface: 'metal' }); };

export function dress(b: LevelBuilder) {
  const P = (n: string, x: number, y: number, z: number, yaw = 0, o: O = {}) => b.prop(n, x, y, z, yaw, o);
  /** Same, but nobody bumps into it. */
  const S = (n: string, x: number, y: number, z: number, yaw = 0, o: O = {}) => { const k = b.detail.colliders.length; b.prop(n, x, y, z, yaw, o); b.detail.colliders.length = k; };
  const D = b.detail, box = (m: string, w: number, h: number, d: number, x: number, y: number, z: number, o: O = {}) => D.box(m, [w, h, d], [x, y + h / 2, z], o);

  // ---- ROOF -------------------------------------------------------------------------------------
  P('m1_cradle', 18, 1.95, -0.62); for (const x of [17.25, 18.75]) P('m1_davit', x, ROOF, 0.35);
  airDetail(b); starter(b); pipeRuns(b);
  P('antenna_mast', 12, 8.4, 13.2); P('satellite_dish', 27.5, ROOF, 10.4, 200); P('toolbox', 34.4, ROOF, 8.0, 20); 
  P('m1_letters', 23, ROOF + 1.5, 1.0, 180, { text: 'HALBERG', s: 0.2, d: 0.16, mat: 'painted_metal_red' }); for (const x of [19.2, 21.7, 24.2, 26.7]) { D.tube('galvanised', [[x, ROOF, 1.35], [x, ROOF + 2.95, 1.2]], 0.03, { seg: 5 }); D.tube('galvanised', [[x, ROOF, 2.4], [x, ROOF + 2.2, 1.24]], 0.025, { seg: 5 }); } for (const y of [1.7, 2.7]) D.tube('galvanised', [[18.6, ROOF + y, 1.18], [27.3, ROOF + y, 1.18]], 0.025, { seg: 5 });
  box('door_steel', 1.0, 2.1, 0.06, 20, ROOF, 12.17, { uv: 'fit' }); P('warning_sign', 21, ROOF + 1.4, 12.2, 180); P('crate', 29.8, ROOF, 11.4, 12); P('cable_reel', 25, ROOF, 11.2, 40);
  for (const [x, z] of [[6, 4], [11, 7.5], [15, 5]]) { box('concrete_stained', 1.1, 0.35, 1.1, x, ROOF, z); b.clipBox([1.1, 0.35, 1.1], [x, ROOF + 0.17, z]); P('fan_large', x, ROOF + 0.35, z - 0.15, 0); }

  // ---- STAFF ROOM -------------------------------------------------------------------------------
  P('kitchenette', 24.4, 0, 3.7, 90, { w: 2.4 }); const X = 29.9, Z = 3.9; P('conference_table', X, 0, Z, 0, { w: 1.7, d: 0.95, dressed: false }); for (const [x, z, y] of [[-0.6, -0.85, 8], [0.7, -0.9, -14], [1.5, 0.1, -96]]) P('visitor_chair', X + x, 0, Z + z, y); S('visitor_chair', X - 0.15, 0, Z + 0.92, 180);
  const T = 0.742; P('playing_cards', X - 0.2, T, Z + 0.15, 10); P('ashtray', X + 0.4, T, Z); P('mug', X - 0.5, T, Z - 0.1, 40, { color: 'white' }); P('mug', X + 0.6, T, Z + 0.3, 120, { color: 'red' }); P('newspaper', X - 0.65, T, Z + 0.2, 25); P('plate', X + 0.5, T, Z - 0.25); P('radio_transistor', X + 0.1, T, Z - 0.3, -15); P('walkie_talkie', X - 0.45, T, Z + 0.4, 60, { lying: true });
  P('vending_machine', 32.55, 0, 5.8, -90, { kind: 'drinks', on: true }); P('sofa', 27.1, 0, 0.95, 0, { seats: 2 }); P('coffee_table', 27.1, 0, 2.0, 4, { dressed: true }); P('waste_bin', 25.3, 0, 5.4); P('armchair', 25.3, 0, 1.0, 38); P('potted_plant', 32.6, 0, 0.7, 0, { kind: 'rubber' });
  P('filing_cabinet', 32.7, 0, 3.4, -90, { n: 1, drawers: 3 }); P('radio_set', 32.7, 1.02, 3.4, -90); P('cork_board', 31.4, 1.15, 6.7, 180); P('clipboard', 30.0, 1.3, 6.69, 180, { wall: true }); P('wall_clock', 28.6, 2.05, 6.7, 180); P('water_cooler', 28.9, 0, 6.4, 180); P('notice_board', 25.4, 1.2, 6.7, 180); P('radiator', 29.4, 0.12, 0.3, 0, { w: 1.6 });
  // cloakroom
  P('lockers', 30.9, 0, 7.2, 0, { n: 6, open: 1, coat: true }); P('lockers', 32.74, 0, 8.6, -90, { n: 4, coat: false }); P('m1_bench', 31.1, 0, 8.3, 2); P('coat_stand', 24.9, 0, 9.3, 0, { coat: true, hat: true }); P('basin', 24.4, 0, 8.2, 90); P('mirror', 24.4, 1.15, 8.2, 90); P('fire_extinguisher', 27.6, 0.9, 9.8, 180); P('cardboard_box', 32.6, 1.83, 8.3, 9); P('umbrella_stand', 27.75, 0, 9.5); P('mop_bucket', 25.6, 0, 7.3, 40);

  // ---- PLANT ROOM -------------------------------------------------------------------------------
  P('m1_airunit', 36.2, 0, 3.3, 90); P('m1_airunit', 36.4, 0, 6.6, 0); P('switchgear', 33.35, 0, 6.1, 90); P('cable_tray', 38.1, 2.7, 8.4, 0, { l: 3.2 }); P('tool_board', 33.2, 1.0, 7.9, 90);
  P('transformer', 38.75, 0, 3.0, -90); P('breaker_panel', 39.7, 0.95, 5.6, -90); P('breaker_panel', 39.7, 0.95, 6.5, -90); /* under the grille: a way back up */ P('crate', PLANT.x, 0, 3.4, 2, { kind: 'wood', w: 0.86, h: 0.65, d: 0.8, seed: 4 }); P('crate', PLANT.x + 0.01, 0.66, 3.4, -1, { kind: 'wood', w: 0.86, h: 0.6, d: 0.8, seed: 5 }); P('crate', PLANT.x - 0.02, 1.27, 3.42, 3, { kind: 'wood', w: 0.74, h: 0.42, d: 0.7, seed: 9 }); P('pipe_valve', 33.2, 0, 3.2, 90); P('ladder_step', 34.0, 0, 8.4, 70); P('mop_bucket', 38.9, 0, 9.2, 30); P('crate', 37.6, 0, 0.8, 5); P('cardboard_box', 37.5, 0.6, 0.8, 20); P('fire_extinguisher', 36.6, 0.9, 9.8, 180); P('boiler', 34.3, 0, 1.5, 90); P('toolbox', 38.2, 0, 7.6, -40); P('gas_cylinders', 39.3, 0, 8.3, -90);

  // ---- NORTH CORRIDOR ---------------------------------------------------------------------------
  P('photocopier', 19.6, 0, 11.6, 180); P('paper_pile', 19.2, 0.98, 11.6, 10); P('cork_board', 14.4, 1.1, 10, 0); P('potted_plant', 24.6, 0, 10.35, 0, { kind: 'rubber' }); P('potted_plant', 11, 0, 10.4, 40, { kind: 'yucca' }); P('filing_cabinet', 25.6, 0, 11.65, 180, { n: 2, drawers: 3 }); P('water_cooler', 14.2, 0, 11.75, 180); P('fire_hose', 27.2, 0.9, 12, 180); P('wall_clock', 25.4, 2.0, 10.0, 0); P('radiator', 26.6, 0.1, 10, 0, { w: 1.2 });

  // ---- WEST CORRIDOR ----------------------------------------------------------------------------
  P('filing_cabinet', 11.85, 0, 14.6, -90, { n: 3, drawers: 4, open: 5 }); P('cardboard_box', 11.8, 1.32, 14.2, 10); P('notice_board', 10.2, 1.2, 14.4, 90); P('painting', 10.2, 1.25, 19.6, 90, { i: 2 }); P('cleaning_cart', 11.8, 0, 20.4, 88); P('fire_extinguisher', 10.2, 0.9, 12.6, 90);

  // ---- SOUTH CORRIDOR ---------------------------------------------------------------------------
  P('bookshelf', 15.4, 0, 20.18, 0, { w: 1.2, h: 1.4, kind: 'binders' }); P('potted_plant', 24.2, 0, 20.4, 0, { kind: 'fern' }); P('visitor_chair', 23.2, 0, 20.5, 6); P('visitor_chair', 22.5, 0, 20.5, -4); P('payphone', 20.2, 1.0, 20, 0); P('cork_board', 17.8, 1.15, 20, 0); P('fire_hose', 26.6, 0.9, 20, 0); P('waste_bin', 21.2, 0, 20.35);

  // ---- ANTEROOM ---------------------------------------------------------------------------------
  P('desk_set', 13.2, 0, 5.2, 90, { kind: 'type', lamp: false, chair: false, style: 'wood', seed: 5 }); S('office_chair', 14.1, 0, 5.3, -70, { arms: true }); P('filing_cabinet', 14.68, 0, 2.6, -90, { n: 3, drawers: 4, open: 6 }); P('telex_machine', 14.55, 0, 8.7, -90); P('visitor_chair', 10.7, 0, 7.2, 90); P('visitor_chair', 10.7, 0, 7.95, 86); P('coat_stand', 10.65, 0, 9.3, 0, { coat: true }); P('potted_plant', 10.65, 0, 0.85, 0, { kind: 'rubber', h: 1.7 }); P('painting', 10.2, 1.25, 2.6, 90, { i: 4 }); P('painting', 15, 1.3, 6.4, -90, { i: 5 }); P('bookshelf', 14.8, 0, 6.9, -90, { w: 0.9, kind: 'binders' }); P('radiator', 12.6, 0.12, 0.3, 0, { w: 1.6 }); P('waste_bin', 13.9, 0, 4.0); P('wall_clock', 14.0, 2.0, 9.8, 180);

  // ---- DIRECTOR'S SUITE -------------------------------------------------------------------------
  P('persian_rug', 6.7, 0, 3.4, 90); P('exec_desk', 3.5, 0, 4.4, -90, { dressed: false }); S('exec_chair', 2.35, 0, 4.5, 80); const E = 0.772;
  P('telephone', 3.35, E, 5.05, -70, { style: 'push', color: 'black' }); P('desk_tray', 3.8, E, 5.0, -90); P('pen_pot', 3.95, E, 4.25); P('ashtray', 3.9, E, 4.6); P('folder', 3.2, E, 4.05, -80); P('tumbler', 3.55, E, 4.95, 0, { fill: 0.2 }); P('rolodex', 3.95, E, 3.95, -90);
  P('sofa', 7.4, 0, 1.15, 0, { seats: 3 }); P('armchair', 8.7, 0, 3.3, -80); P('armchair', 5.7, 0, 2.9, 75); P('coffee_table', 7.2, 0, 2.75, 3, { style: 'glass', dressed: true });
  P('console_table', 8.0, 0, 9.55, 180, { dressed: false }); P('decanter_tray', 7.7, 0.85, 9.5, 175); P('bottle', 8.25, 0.85, 9.6); P('bottle', 8.35, 0.85, 9.52, 30, { kind: 'whisky' }); P('wine_glass', 8.05, 0.85, 9.42); P('mirror', 8.0, 1.25, 9.8, 180); P('painting', 6.26, 1.3, 9.8, 180, { w: 1.4, h: 1.0 }); P('bookcase_glass', 4.3, 0, 9.55, 180); P('grandfather_clock', 9.8, 0, 7.6, -90); P('globe', 0.95, 0, 0.95); P('potted_plant', 9.5, 0, 0.8, 0, { kind: 'yucca', h: 1.8 }); P('flag_stand', 0.8, 0, 7.9, 60); P('bust', 9.55, 0, 6.4, -90); P('briefcase', 4.4, 0, 5.1, 20); P('waste_bin', 2.9, 0, 5.75); P('radiator', 7.4, 0.12, 0.3, 0, { w: 1.6 });
  P('floor_safe', 1.0, 0, 9.42, 180, { nodoor: true, contents: true }); P('painting', 1.0, 1.35, 9.8, 180, { i: 1 });
  for (let x = 0.3; x < 10; x += 2.42) box('desk_wood_b', 0.12, 3.2, 0.03, x + 0.1, 0, 9.785); box('desk_wood_b', 9.7, 0.14, 0.05, 5.15, 3.0, 9.77); box('desk_wood_b', 0.05, 0.14, 9.5, 9.97, 3.0, 5.05); box('desk_wood_b', 9.7, 0.14, 0.05, 5.15, 3.0, 0.33);
  for (const [x, w] of [[1.9, 2.8], [7.4, 3.4]]) for (const s of [-1, 1]) P('curtain', x + s * (w / 2 + 0.1), 0.05, 0.34, 0, { w: 0.7 });

  // ---- MEETING ROOM -----------------------------------------------------------------------------
  P('sofa', 17.6, 0, 9.2, 180, { seats: 2 }); P('armchair', 19.7, 0, 9.0, 165); P('coffee_table', 17.9, 0, 8.1, 2, { dressed: true }); P('bookcase_glass', 24.0, 0, 5.6, -90); P('side_table_lamp', 20.6, 0, 9.3, 0, { on: false }); P('flag_stand', 15.55, 0, 6.6, 60); P('flag_stand', 15.55, 0, 2.8, 100); P('conference_table', 19.4, 0, 4.5, 0, { w: 5.0, d: 1.3, chairs: true, dressed: true }); P('projector', 22.9, 0, 4.7, -90, { on: true }); P('projection_screen', 15.2, 0.85, 4.7, 90, { w: 2.2, h: 1.6, on: true }); box('enamel_white#glow0.7', 0.004, 1.52, 2.12, 15.263, 0.9, 4.7, { uv: 'fit' }); P('whiteboard', 24.2, 1.0, 3.2, -90); P('console_table', 17.2, 0, 0.6, 0, { dressed: false }); P('coffee_maker', 17.0, 0.85, 0.6); for (let i = 0; i < 5; i++) P('mug', 17.4 + (i % 3) * 0.1, 0.85, 0.52 + (i > 2 ? 0.12 : 0), i * 50); P('potted_plant', 15.8, 0, 9.2, 0, { kind: 'rubber' }); P('potted_plant', 23.7, 0, 0.8, 0, { kind: 'yucca' }); P('radiator', 20.6, 0.12, 0.3, 0, { w: 2.0 }); P('waste_bin', 23.8, 0, 7.6); P('drinks_trolley', 16.0, 0, 0.9, 30);
  for (const z of [2.9, 6.1]) box('office_wall_c', 7.6, 0.16, 0.3, 19.6, 2.54, z); for (const x of [15.95, 23.25]) box('office_wall_c', 0.3, 0.16, 3.5, x, 2.54, 4.5);
  for (let i = 0; i < 3; i++) P('venetian_blind', 17.65 + i * 2.05, 0.95, 0.32, 0, { w: 2.0, h: 1.4, up: [0.1, 0.75, 0.35][i], tilt: 0.7, bent: i === 0 ? 9 : -1 });

  // ---- ARCHIVE ----------------------------------------------------------------------------------
  for (const [x, i] of [[1.3, 1], [3.0, 2], [4.75, 3], [5.4, 4]] as const) P('m1_compact', x, 0, 18.4, 0, { l: 5.2, seed: i, turn: i * 0.7 }); for (const z of [13.6, 15.8, 18.0]) box('galvanised', 7.0, 0.012, 0.05, 3.6, 0, z);
  P('filing_cabinet', 2.8, 0, 12.75, 180, { n: 3, drawers: 4 }); P('filing_cabinet', 5.6, 0, 12.5, 0, { n: 2, drawers: 4 }); P('filing_cabinet', 0.62, 0, 21.3, 180 - 90 + 90, { n: 2, drawers: 4 }); P('filing_cabinet', 3.0, 0, 21.45, 180, { n: 4, drawers: 4, open: 7 }); P('desk_set', 8.6, 0, 20.6, 180, { kind: 'paper', style: 'metal', lamp: false, chair: false, seed: 11 }); S('office_chair', 8.5, 0, 19.75, 10); P('ladder_step', 7.1, 0, 13.0, 95); P('cardboard_box', 6.5, 0, 11.7, 14); P('cardboard_box', 6.95, 0, 11.75, -8); P('cardboard_box', 6.7, 0.322, 11.72, 30); P('steel_shelving', 9.75, 0, 14.0, -90); P('steel_shelving', 9.75, 0, 13.0, -90); P('waste_bin', 7.6, 0, 21.2); P('book_stack', 7.2, 0, 19.2, 25); P('fire_extinguisher', 9.98, 0.9, 18.2, -90); P('photocopier', 5.9, 0, 21.4, 180, { open: true });

  // ---- WASHROOM ---------------------------------------------------------------------------------
  P('m1_cupboard', 14.2, 0, 12.52, 0); P('cubicle', 15.65, 0, 19.02, 180, { n: 6, open: [0.15, 0.4, 0.8, 0, 0.35, 0.1] }); box('bathroom_tile', 0.14, 1.95, 2.7, 14.75, 0, 15.5, { uv: 'world' }); b.clipBox([0.14, 1.95, 2.7], [14.75, 0.975, 15.5], 0, { surface: 'tile' }); box('marble_wall_b', 0.2, 0.05, 2.76, 14.75, 1.95, 15.5); for (const z of [14.6, 15.45, 16.3]) P('urinal', 12.4, 0.45, z, 90); for (const z of [14.0, 14.9, 15.8]) { P('basin', 19, 0, z, -90); P('mirror', 19, 1.15, z, -90); } P('hand_dryer', 19, 1.2, 16.8, -90); P('paper_towel', 19, 1.25, 13.3, -90); P('mop_bucket', 12.9, 0, 17.6, 25); P('radiator', 15.6, 0.12, 12.2, 0, { w: 1.0 }); P('waste_bin', 18.7, 0, 17.3); P('newspaper', 16.6, 0.02, 17.6, 40);

  // ---- TAPE ROOM --------------------------------------------------------------------------------
  for (let i = 0; i < 6; i++) P('tape_drive_cabinet', 21.7 + i * 0.77, 0, 16.4, 180, { on: i !== 2, seed: 20 + i }); for (let i = 0; i < 5; i++) P('server_rack', 20.0 + i * 0.61, 0, 19.35, 180, { on: true, seed: 40 + i, open: i === 3 });
  for (const z of [13.6, 14.85, 16.1]) P('mainframe_cabinet', 29.55, 0, z, -90, { on: true }); P('desk', 20.3, 0, 13.0, 0, { style: 'metal', w: 1.52 }); P('terminal_1980s', 20.6, 0.7405, 12.9, -14, { on: true }); P('paper_pile', 19.9, 0.7405, 13.0, 8); P('mug', 20.1, 0.7405, 13.2, 50); S('office_chair', 20.5, 0, 13.8, 200); P('cable_tray', 21, 2.7, 18.2, 0); P('cable_tray', 23, 2.7, 18.2, 0); P('cable_tray', 25, 2.7, 18.2, 0); P('steel_shelving', 24.6, 0, 19.5, 180, { w: 1.2 }); P('steel_shelving', 25.85, 0, 19.5, 180, { w: 1.2 }); P('fire_extinguisher', 21.6, 0.9, 12.2, 0); P('wall_clock', 25, 2.1, 12.2, 0); P('paper_pile', 26.9, 0, 12.8, 10); P('cardboard_box', 27.4, 0, 12.6, 20); P('clipboard', 27.4, 0.322, 12.6, 160);
  for (const [x, z, w, d] of [[22.2, 14.9, 0.6, 0.6]]) { box('hull_black', w, 0.006, d, x, 0, z); box('linoleum', w, 0.04, d, x + 0.9, 0, z - 0.35, { rot: [0, 0.3, 0] }); }

  // ---- LOBBY ------------------------------------------------------------------------------------
  P('reception_desk', 33.0, 0, 16, -90, { dressed: true }); S('office_chair', 31.75, 0, 16.0, 95, { arms: true }); P('m1_letters', 30.29, 1.75, 16, 90, { text: 'HALBERG', s: 0.09, d: 0.04 }); P('m1_letters', 30.29, 1.45, 16, 90, { text: 'TREUHAND', s: 0.028, d: 0.03 });
  for (const z of [13.4, 18.8]) { box('marble_wall_b', 0.62, 3.6, 0.62, 36.4, 0, z); b.clipBox([0.62, 3.6, 0.62], [36.4, 1.8, z], 0, { surface: 'stone' }); box('brass#spec0.5', 0.66, 0.12, 0.66, 36.4, 0, z); box('brass#spec0.5', 0.66, 0.06, 0.66, 36.4, 3.3, z); }
  for (const z of [14.7, 17.5]) { D.quad('elevator_door', [39.68, 0, z - 0.6], [39.68, 0, z - 0.02], [39.68, 2.15, z - 0.02], [39.68, 2.15, z - 0.6], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tess: 1 }); D.quad('elevator_door', [39.68, 0, z + 0.02], [39.68, 0, z + 0.6], [39.68, 2.15, z + 0.6], [39.68, 2.15, z + 0.02], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], tess: 1 }); for (const s of [-1, 1]) box('marble_wall_c', 0.12, 2.4, 0.2, 39.66, 0, z + s * 0.71); box('marble_wall_c', 0.12, 0.26, 1.62, 39.66, 2.16, z); P('elevator_indicator', 39.6, 2.24, z, -90, { on: true, floor: z < 16 ? 0 : 4 }); }
  // veneer behind the reception, black stone at the foot of the walls, one brass line round the room
  for (let k = 0; k < 6; k++) box('desk_wood_b#spec0.3', 0.05, 2.72, 1.24, 30.225, 0.14, 12.86 + k * 1.26, { uv: 'world' }); box('brass#spec0.45', 0.07, 0.03, 7.62, 30.235, 2.86, 16.0); box('marble_wall_b', 0.07, 0.14, 7.62, 30.235, 0, 16.0);
  for (const [w, x] of [[4.5, 32.5], [3.6, 37.9]]) box('marble_wall_b', w, 0.32, 0.05, x, 0, 10.025); for (const [w, x] of [[5.1, 32.8], [3.0, 38.15]]) box('marble_wall_b', w, 0.32, 0.05, x, 0, 21.975);
  for (const [d, z] of [[3.85, 11.95], [1.35, 16.1], [3.65, 20.15]]) box('marble_wall_b', 0.05, 0.32, d, 39.675, 0, z);
  box('brass#spec0.45', 0.03, 0.04, 12, 39.685, 2.86, 16); for (const z of [10.015, 21.985]) box('brass#spec0.45', 9.5, 0.04, 0.03, 34.95, 2.86, z);
  P('elevator_panel', 39.7, 1.05, 16.1, -90, { on: true }); P('sofa', 38.0, 0, 11.0, 0, { seats: 2 }); P('armchair', 39.1, 0, 12.5, -85); P('coffee_table', 37.9, 0, 12.1, 0, { dressed: true }); P('potted_plant', 30.8, 0, 12.6, 0, { kind: 'yucca', h: 1.9 }); P('potted_plant', 39.2, 0, 21.4, 0, { kind: 'rubber', h: 1.7 }); P('potted_plant', 33.4, 0, 10.5, 0, { kind: 'fern' }); P('persian_rug', 34.6, 0, 16, 90); P('flag_stand', 30.7, 0, 13.6, 90); P('ashtray', 38.2, 0.42, 12.0); P('sofa', 33.2, 0, 21.4, 180, { seats: 2 }); P('visitor_chair', 39.2, 0, 19.6, -90);
  for (const y of [0, 3.48]) { box('marble_wall_c', 9.5, 0.12, 0.05, 34.95, y, 10.02); box('marble_wall_c', 0.05, 0.12, 12, 39.68, y, 16); box('marble_wall_c', 9.5, 0.12, 0.05, 34.95, y, 21.98); } for (const x of [33, 36.4]) box('office_wall_c', 0.4, 0.24, 12, x, 3.36, 16);

  // ---- TYPING POOL ------------------------------------------------------------------------------
  const K = ['type', 'terminal', 'type', 'paper', 'type', 'computer', 'terminal', 'type']; let i = 0;
  for (const z of [25.0, 27.6, 30.2]) for (const x of [2.6, 5.4, 8.2, 13.6, 16.4, 19.2]) { i++; if (i === 3 || i === 10) continue; const jx = ((i * 37) % 7 - 3) * 0.03, jz = ((i * 53) % 5 - 2) * 0.03; if (![2, 12].includes(i)) { P('m1_pooldesk', x + jx, 0, z + jz, i % 5 === 2 ? 3 : -2, { seed: i, cover: i % 7 !== 6 }); continue; } P('desk_set', x + jx, 0, z + jz, i % 5 === 2 ? 3 : -2, { kind: K[i % 8], on: i === 12, lampOn: false, lamp: ![5, 9, 16].includes(i), seed: i * 3 + 1 }); }
  for (const [x, z] of [[4.0, 25.0], [6.8, 27.6], [15.0, 25.0], [17.8, 27.6], [4.0, 30.2], [17.8, 30.2]]) P('partition', x, 0, z, 90, { w: 1.4 });
  for (const [x, z] of [[10.9, 27.4], [21.4, 27.4]]) { box('office_wall_b', 0.5, 2.7, 0.5, x, 0, z); b.clipBox([0.5, 2.7, 0.5], [x, 1.35, z]); box('desk_wood_b', 0.53, 0.1, 0.53, x, 0, z); }
  P('desk_set', 22.4, 0, 29.4, -90, { kind: 'paper', style: 'wood', lamp: false, seed: 77 }); P('filing_cabinet', 2.6, 0, 22.55, 0, { n: 4, drawers: 4, open: 9 }); P('filing_cabinet', 5.2, 0, 22.55, 0, { n: 3, drawers: 4 }); P('photocopier', 8.4, 0, 22.6, 0); P('coat_stand', 0.8, 0, 22.8, 0, { coat: true }); P('potted_plant', 0.8, 0, 32.2, 0, { kind: 'rubber', h: 1.8 }); P('potted_plant', 12.7, 0, 22.7, 0, { kind: 'fern' }); P('whiteboard', 23.8, 1.0, 26, -90); P('wall_clock', 11.2, 2.42, 22.2, 0); P('water_cooler', 23.4, 0, 24.0, -90); P('bookshelf', 16.0, 0, 22.42, 0, { w: 1.6, h: 1.05, kind: 'binders' }); P('bookshelf', 18.0, 0, 22.42, 0, { w: 1.6, h: 1.05, kind: 'mixed' }); P('radiator', 6, 0.12, 32.7, 180, { w: 2 }); P('radiator', 16, 0.12, 32.7, 180, { w: 2 }); P('cork_board', 23.8, 1.1, 24.7, -90);
  fakeWin(b, 'x', 5.6, 6.2, 32.7, -1, 0.95, 2.3, 0.1); fakeWin(b, 'x', 15.4, 7.4, 32.7, -1, 0.95, 2.3, 1.35); fakeWin(b, 'z', 27.4, 7.4, 0.3, 1, 0.95, 2.3, 0.7);
  for (const [x, up] of [[3.6, 0.2], [5.6, 0.9], [7.6, 0.5], [13, 0.85], [15.4, 0.15], [17.8, 0.6]]) P('venetian_blind', x, 0.95, 32.66, 180, { w: 1.95, h: 1.38, up, tilt: 0.6 });

  // ---- CONTROL ROOM -----------------------------------------------------------------------------
  // freight nobody took out of the lift: the same crates on both floors, they are one cabin
  for (const y of [0, GY]) { P('crate', 35.46, y, 30.62, 4, { kind: 'wood', w: 0.8, h: 0.6, d: 0.62, seed: 5 }); P('crate', 35.43, y + 0.61, 30.6, -7, { kind: 'wood', w: 0.74, h: 0.56, d: 0.56, seed: 8 }); }
  // two of the three blinds are down: the corridor looks in at the desk, not at the corner under the grille
  for (const x of [29.0, 31.35]) { P('venetian_blind', x, 0.98, 22.3, 0, { w: 1.94, h: 1.26, tilt: 1.1, up: 0, bent: x > 30 ? 6 : -1 }); b.clipBox([1.96, 1.26, 0.03], [x, 1.6, 22.27], 0, { sight: true, bullet: false, move: false }); } P('venetian_blind', 27.05, 0.98, 22.3, 0, { w: 1.6, h: 1.26, tilt: 0.3, up: 0.8 });
  P('monitor_wall', 24.28, 0, 25.4, 90, { cols: 5, rows: 3, base: 0.86 }); P('security_console', 26.1, 0, 25.4, 90, { w: 3.2, on: true }); S('office_chair', 27.0, 0, 24.7, -84, { arms: true }); S('office_chair', 27.0, 0, 26.1, -100, { arms: true });
  P('mainframe_cabinet', 32.1, 0, 25.2, -90, { on: true }); P('m1_keyboard', 32.5, 1.35, 26.9, -90); P('cork_board', 27.6, 1.15, 29.5, 180); P('sofa', 26.9, 0, 28.9, 180, { seats: 2 }); P('coffee_table', 27.0, 0, 27.9, 0, { dressed: true }); P('lockers', 24.6, 0, 28.6, 90, { n: 3 }); P('coat_stand', 32.0, 0, 22.7, 0, { coat: true, hat: true }); P('desk_set', 30.6, 0, 22.95, 180, { kind: 'paper', style: 'metal', lamp: false, chair: false, seed: 31 }); P('fire_extinguisher', 31.7, 0.9, 29.5, 180); P('wall_clock', 32.5, 2.1, 24.2, -90); P('waste_bin', 27.5, 0, 23.4); P('potted_plant', 24.5, 0, 22.7, 0, { kind: 'rubber' });

  // the house telephone: one set on the wall here, one in the store behind it
  box('desk_wood_b', 0.34, 0.03, 0.24, 28.5, 1.16, 29.38); P('telephone', 28.5, 1.19, 29.38, 180, { style: 'push' }); box('desk_wood_b', 0.34, 0.03, 0.24, 28.2, 1.16, 29.82); P('telephone', 28.2, 1.19, 29.82, 0, { style: 'push' });

  // ---- STORE ------------------------------------------------------------------------------------
  P('steel_shelving', 25.2, 0, 32.45, 180, { w: 1.2 }); P('steel_shelving', 26.5, 0, 32.45, 180, { w: 1.2 }); P('cardboard_box', 27.6, 0, 32.3, 5); P('cardboard_box', 27.65, 0.322, 32.35, -9); P('locker_hide', 28.9, 0, 32.35, 180, { open: true }); P('cleaning_cart', 25.4, 0, 30.1, 0); P('mop_bucket', 26.6, 0, 30.1, 60); P('cardboard_box', 32.1, 0, 32.3, 8); P('cardboard_box', 32.1, 0.322, 32.35, -12); P('cardboard_box', 31.5, 0, 32.4, 30); P('steel_shelving', 32.25, 0, 30.6, -90); P('basin', 29.4, 0, 29.7, 0);

  // ---- GOODS LOBBY ------------------------------------------------------------------------------
  // locked cage along the east wall, post containers, a pallet of paper
  P('m1_cage', 37.9, 0, 27.9, 90, { l: 5.4 }); P('m1_cage', 37.9, 0, 27.9, 0, { l: 1.8 }); P('m1_cage', 37.9, 0, 22.5, 0, { l: 1.8 }); P('steel_shelving', 39.4, 0, 27.0, -90); P('steel_shelving', 39.4, 0, 24.4, -90); P('m1_postcage', 38.5, 0, 23.1, 12, { seed: 4 });
  P('m1_postcage', 34.2, 0, 22.75, 3, { seed: 2 }); P('m1_postcage', 33.2, 0, 22.7, -7, { seed: 5 }); P('m1_postcage', 35.2, 0, 26.3, 82, { seed: 3 }); P('m1_postcage', 35.2, 0, 25.35, 96, { seed: 7 }); P('pallet', 33.42, 0, 29.27, 2); for (let k = 0; k < 6; k++) P('cardboard_box', 33.15 + (k % 2) * 0.5, 0.15 + Math.floor(k / 2) * 0.322, 29.1, k * 5 - 9);
  P('pallet', 33.6, 0, 24.2, 5); P('crate', 33.5, 0.15, 24.3, 8); P('crate', 33.7, 0.75, 24.2, -12); P('fire_hose', 39.7, 0.9, 29.2, -90);
  // crates waiting for the lift: from behind them the button is two steps away, and the patrol stops with his back to the way out
  for (const [x, z, w, d, s] of [[38.12, 28.5, 0.6, 0.92, 3], [38.75, 28.27, 0.56, 0.52, 6], [39.36, 28.28, 0.62, 0.54, 9]]) for (const k of [0, 1]) P('crate', x + k * 0.01, k * 0.66, z, k ? 2 : -1, { kind: 'wood', w, h: 0.65, d, seed: s + k });
  P('barrel_group', 33.3, 0, 25.4, 0); P('cleaning_cart', 33.2, 0, 26.82, 92);  P('warning_sign', 38.0, 1.5, 29.8, 180); P('payphone', 33.8, 1.0, 29.8, 180);
  box('warning_stripe', 2.1, 0.012, 0.18, 36.2, 0, 29.62); for (const y of [0, GY]) { box('hull_black', 0.12, 0.2, 0.03, 37.6, y + 1.05, 29.78); box('painted_metal_red#glow0.4', 0.03, 0.03, 0.01, 37.6, y + 1.18, 29.76); P('elevator_indicator', 36.2, y + 2.22, 29.8, 180, { on: true, floor: y ? 0 : 6 }); P('elevator_panel', LIFT.x1, y + 0.75, 31.0, -90, { car: true, on: true }); for (const z of [30.6, 31.9]) { D.tube('galvanised', [[LIFT.x0 + 0.06, y + 0.95, z - 0.5], [LIFT.x0 + 0.06, y + 0.95, z + 0.5]], 0.02, { seg: 5 }); } }

  // ---- GARAGE -----------------------------------------------------------------------------------
  const G = GY; for (const x of [10, 16.5, 23, 29.5]) for (const z of [17.1, 24.3]) { box('garage_wall_stripe', 0.55, 2.9, 0.55, x, G, z, { uv: 'world' }); b.clipBox([0.55, 2.9, 0.55], [x, G + 1.45, z]); box('warning_stripe', 0.57, 0.5, 0.57, x, G + 0.35, z); }
  for (const x of [10, 16.5, 23, 29.5]) box('concrete_wall_c', 0.5, 0.4, 17.4, x, G + 2.5, 21.1);
  P('parked_car', 12.9, G, 14.9, 2, { color: 'green' }); P('parked_car', 19.4, G, 15.0, 181, { kind: 'limo', color: 'black' }); P('parked_car', 32.4, G, 14.8, -2, { kind: 'hatch', color: 'red' }); P('van', 8.2, G, 26.9, 180); P('parked_car', 13.6, G, 27.0, 179, { color: 'blue' }); P('parked_car', 20.0, G, 26.9, -1, { kind: 'hatch' }); P('parked_car', 33.0, G, 26.6, 178);
  for (let x = 11; x < 36; x += 3.1) if (Math.abs(x - 24.5) > 1.2) { box('plastic_white', 0.1, 0.006, 4.6, x + 0.2, G, 14.8); box('plastic_white', 0.1, 0.006, 4.6, x + 0.2, G, 27.2); }
   P('traffic_cone', 23.6, G, 13.6); P('traffic_cone', 26.4, G, 13.4, 30); P('barrel_group', 27.8, G, 13.4, 20); P('fire_hose', 38, G + 0.9, 21, -90); P('steel_shelving', 37.7, G, 15.2, -90); P('steel_shelving', 37.7, G, 16.3, -90); P('jerry_can', 37.4, G, 17.1, 40); P('fire_extinguisher', 34.6, G + 0.9, 29.8, 180); P('ticket_machine', 9.1, G, 20.75, 90); P('waste_bin', 34.2, G, 29.3);
  // booth
  for (const [w, d, x, z] of [[2.5, 0.08, 6.4, 21.0], [0.08, 2.4, 7.65, 22.2], [0.08, 2.4, 5.15, 22.2], [1.4, 0.08, 5.85, 23.4]]) { box('plastic_cream', w, 1.0, d, x, G, z); b.clipBox([w, 1.0, d], [x, G + 0.5, z], 0, { surface: 'metal' }); }
  glass(b, 'x', 5.15, 7.65, G + 1.0, G + 2.15, 21.0, { mullion: 1.25 }); glass(b, 'z', 21.0, 23.4, G + 1.0, G + 2.15, 7.65, { mullion: 1.2 }); glass(b, 'z', 21.0, 23.4, G + 1.0, G + 2.15, 5.15, { mullion: 1.2 }); glass(b, 'x', 5.15, 6.55, G + 1.0, G + 2.15, 23.4, { mullion: 1.4 });
  box('painted_metal_grey', 2.7, 0.12, 2.6, 6.4, G + 2.15, 22.2); b.clipBox([2.7, 0.12, 2.6], [6.4, G + 2.21, 22.2]); box('desk_wood', 2.3, 0.04, 0.5, 6.4, G + 0.92, 21.32); b.clipBox([2.3, 0.05, 0.5], [6.4, G + 0.93, 21.32], 0, { surface: 'wood' });
  P('telephone', 7.2, G + 0.96, 21.3, 180); P('mug', 6.0, G + 0.96, 21.35); P('newspaper', 6.4, G + 0.96, 21.35, 190); P('radio_transistor', 5.6, G + 0.96, 21.25, 170); P('ashtray', 6.75, G + 0.96, 21.4); S('visitor_chair', 6.4, G, 22.1, 180); box('painted_metal_grey', 0.34, 0.98, 0.34, 4.9, G, 20.62); b.clipBox([0.34, 1, 0.34], [4.9, G + 0.5, 20.62], 0, { surface: 'metal' });
  P('elevator_panel', 34.9, G + 1.05, 29.8, 180); P('warning_sign', 24.0, G + 1.5, 12.4, 0);
}
