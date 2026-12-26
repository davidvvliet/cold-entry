/** The house itself: every room, stair and gallery. The plan is the comment at the top of plan.ts. */
import type { DoorDef, LevelBuilder, VolMats } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { AX, AZ, B, C, DOORS, F, G_, HX, HZ, S, T3, T4, U, edge } from './plan';
import { DOOR, canal } from './canal';
import { trim } from './trim';
import { X, handrail, sheet } from './kit';

export function build(b: LevelBuilder) {
  b.ambient = [0.003, 0.004, 0.006]; b.sky = [0.05, 0.062, 0.095]; b.density = 3;
  auditorium(b); front(b); stage(b); under(b); north(b); stairs(b); canal(b); trim(b); mend(b);
}
/**
 * Walls that were built looking the wrong way: one saw through them. The baked light is counted with them, so they stay, and what one sees stands here, outside the bake.
 * At the next bake: turn the faces in `auditorium` round and drop this.
 */
function mend(b: LevelBuilder) {
  const o = b.outer, y1 = B - 0.28, N = { tess: 0.6 }; for (const s of [-1, 1]) {
    // the way from the foyer through the wall under the boxes
    const x = s * 0.95, A: V3 = [x, C, 16.88], E: V3 = [x, C, AZ]; if (s < 0) o.quad(X.stucco, E, A, [x, y1, 16.88], [x, y1, AZ], N); else o.quad(X.stucco, A, E, [x, y1, AZ], [x, y1, 16.88], N);
    // the end walls of the boxes next to the stage
    const f = s * HX, q = s * AX, z = 0.502; const [l, r] = s < 0 ? [q, f] : [f, q]; o.quad(X.stucco, [l, C, z], [r, C, z], [r, 10.4, z], [l, 10.4, z], N);
  }
  // the rim of the painted ceiling round the hole of the chandelier: 3 cm of nothing under the slab
  const r = 0.7, c = 9.6, lo = 10.37, hi = 10.4, R: V3[] = [[-r, lo, c - r], [r, lo, c - r], [r, lo, c + r], [-r, lo, c + r]]; R.forEach((p, i) => { const n = R[(i + 1) % 4]; o.quad('opera_gilt', p, n, [n[0], hi, n[2]], [p[0], hi, p[2]]); });
}

const wood: VolMats = { wall: X.black, floor: X.boards, ceil: X.black };

// ---- auditorium: pit, parterre, three tiers ---------------------------------------------------------------------
function auditorium(b: LevelBuilder) {
  b.air(-AX, C, 0, AX, 10.4, AZ, { wall: X.damask, floor: 'parquet_b', ceil: X.stucco, nz: X.stucco }, { space: 'hall', name: 'auditorium', density: 2 });
  b.air(-6.5, U, 0, 6.5, C + 0.01, 3.0, { wall: X.black, floor: X.boards }, { space: 'hall', name: 'pit' });
  // the painted ceiling, round the hole of the chandelier
  { const N = 7.5, zc = 9.6, r = 0.7, q = (x0: number, z0: number, x1: number, z1: number) => { const uv = (x: number, z: number): [number, number] => [(x + N) / (2 * N), 1 - (z - zc + N) / (2 * N)], y = 10.37; b.detail.quad(X.ceiling, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], { uv: [uv(x0, z0), uv(x1, z0), uv(x1, z1), uv(x0, z1)], tess: 1.5 }); }; q(-N, zc - N, N, zc - r); q(-N, zc + r, N, zc + N); q(-N, zc - r, -r, zc + r); q(r, zc - r, N, zc + r); }
  b.prop('op_chandelier', 0, 9.65, 9.6); b.detail.cyl('brass', 0.03, 0.03, 1.1, [0, 10.15, 9.6], { seg: 6, caps: false }); b.detail.cyl('hull_black', 0.014, 0.014, 2.2, [0, 11.8, 9.6], { seg: 5, caps: false }); b.detail.tube('hull_black', [[-0.11, 12.92, 9.52], [-2.35, 11.5, 7.85]], 0.014, { seg: 5 }); b.detail.at([0, 12.92, 9.6], [0, 0.93, 0], () => { b.detail.cyl('castle_wood_c', 0.13, 0.13, 0.06, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], seg: 14 }); for (const q of [-1, 1]) b.detail.box('armor_steel', [0.07, 0.42, 0.014], [0, 0.08, q * 0.045]); });
  // round the opening of the stage
  b.prop('op_pros_top', 0, 5.62, 0.2); for (const s of [-1, 1]) { b.prop('op_pros_side', s * 5.36, 0, 0.18); b.detail.box(X.stucco, [0.84, 1.24, 0.38], [s * 5.36, -0.62, 0.19], { skip: 'nz' }); }
  // the wall between pit and parterre
  b.solid(-6.7, C, 3.0, 6.7, C + 0.9, 3.18, { wall: 'desk_wood_b', ceil: X.velvet, floor: 'desk_wood_b' }); for (const s of [-1, 1]) b.solid(s * 6.5, C, 0, s * 6.7, C + 0.9, 3.0, { wall: 'desk_wood_b', ceil: X.velvet });
  const P = (p: [number, number], y: number): V3 => [p[0], y, p[1]];
  const corner = (i: number): V3[] => (i === 7 ? [[-AX, 0, AZ]] : i === 12 ? [[AX, 0, AZ]] : []);
  // ground tier: a wall under the boxes, with a way through at the back
  for (let i = 0; i < 20; i++) {
    let f0 = edge(i).f, f1 = edge(i + 1).f; if (i === 9) f1 = [-0.95, f1[1] - 0.12]; if (i === 10) f0 = [0.95, f0[1] - 0.12];
    b.face(X.stucco, P(f1, C), P(f0, C), P(f0, B - 0.28), P(f1, B - 0.28), { density: 2 });
  }
  for (const s of [-1, 1]) { const a: V3 = [s * 0.95, C, 16.88], z = AZ; const q: V3[] = [[a[0], C, z], a, [a[0], B - 0.28, a[2]], [a[0], B - 0.28, z]]; if (s < 0) b.face(X.stucco, q[1], q[0], q[3], q[2]); else b.face(X.stucco, q[0], q[1], q[2], q[3]); }
  for (const s of [-1, 1]) { const e = edge(s < 0 ? 0 : 20), a = P(e.f, C), c = P(e.q, C); const up = (p: V3): V3 => [p[0], 10.4, p[2]]; if (s < 0) b.face(X.stucco, a, c, up(c), up(a)); else b.face(X.stucco, c, a, up(a), up(c)); }
  // floors of the tiers, their undersides, parapets
  for (const y of [B, T3, T4]) for (let i = 0; i < 20; i++) {
    const a = edge(i), c = edge(i + 1), k = corner(i), mid = k.length ? [[k[0][0], y, k[0][2]] as V3] : [], lo = y - 0.28;
    const top = mid.length ? [[P(a.f, y), P(c.f, y), P(c.q, y), mid[0]], ((e) => [P(a.f, y), mid[0], e, e])(P(a.q, y))] : [[P(a.f, y), P(c.f, y), P(c.q, y), P(a.q, y)]];
    for (const q of top as V3[][]) { const r = q[2] === q[3] ? [q[2], q[1], q[0], q[0]] : [q[3], q[2], q[1], q[0]], u = q.map((p) => [p[0], lo, p[2]] as V3); b.face('carpet_exec', r[0], r[1], r[2], r[3], { density: 2 }); b.face(X.stucco, u[0], u[1], u[2], u[3], { density: 2, collide: false }); }
    parapet(b, a.f, c.f, y, lo); { const L = Math.hypot(c.f[0] - a.f[0], c.f[1] - a.f[1]); b.propFit('op_boxfront', (a.f[0] + c.f[0]) / 2, y, (a.f[1] + c.f[1]) / 2, inward(a.f, c.f), [L / (L > 2 ? 2.4 : 1.7) * 0.975, 1, 1], { bend: L > 2 }); }
  }
  for (const y of [B, T3, T4]) for (let i = 1; i < 20; i++) { const [x, z] = edge(i).f; b.detail.lathe(X.gold, [[0.05, -0.3], [0.075, -0.24], [0.06, -0.2], [0.06, 0.8], [0.085, 0.87], [0.085, 0.93], [0.0001, 0.94]], [x, y, z], { seg: 8 }); }
  // partitions between the boxes, and the thin columns in front of them
  for (const y of [B, T3]) for (let i = 1; i < 20; i++) {
    const e = edge(i), h = y === B ? T3 - 0.28 : T4 - 0.28, f: [number, number] = [e.f[0] * 0.97 + e.q[0] * 0.03, e.f[1] * 0.97 + e.q[1] * 0.03], L = Math.hypot(e.q[0] - f[0], e.q[1] - f[1]), n: V3 = [(e.q[1] - f[1]) / L * 0.03, 0, -(e.q[0] - f[0]) / L * 0.03], s = (p: V3, k: number): V3 => [p[0] + n[0] * k, p[1], p[2] + n[2] * k];
    const a = P(f, y), c = P(e.q, y), a1 = P(f, h), c1 = P(e.q, h); b.face(X.damask, s(c, 1), s(a, 1), s(a1, 1), s(c1, 1), { density: 2 }); b.face(X.damask, s(a, -1), s(c, -1), s(c1, -1), s(a1, -1), { density: 2 });
    b.detail.cyl(X.gold, 0.045, 0.045, h - y, [f[0], (y + h) / 2, f[1]], { seg: 6, caps: false });
  }
  for (const y of [B, T3]) b.prop('m10_boxbacks', 0, y, 0, 0, { doors: y === B ? DOORS.map((d) => d.n) : [] });
}
/** Yaw of something on the front of the boxes that looks into the house. */
const inward = (p: [number, number], q: [number, number]) => { const x = q[1] - p[1], z = p[0] - q[0], s = x * -(p[0] + q[0]) / 2 + z * (HZ - 2 - (p[1] + q[1]) / 2) >= 0 ? 1 : -1; return Math.atan2(x * s, z * s) * 180 / Math.PI; };
/** The front of one box: gilt band outside, velvet on top, silk inside. */
function parapet(b: LevelBuilder, p: [number, number], q: [number, number], y: number, lo: number) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / L * -0.2, (q[0] - p[0]) / L * 0.2], h = y + 0.92, A = (s: number, k: number, yy: number): V3 => { const e = k ? q : p; return [e[0] + n[0] * s, yy, e[1] + n[1] * s]; };
  b.face(X.gilt, A(0, 1, lo), A(0, 0, lo), A(0, 0, h), A(0, 1, h), { density: 3, collide: false }); b.face(X.velvet, A(0, 1, h), A(0, 0, h), A(1, 0, h), A(1, 1, h), { density: 3, collide: false }); b.face(X.damask, A(1, 0, y), A(1, 1, y), A(1, 1, h), A(1, 0, h), { density: 2, collide: false });
  b.clipBox([0.2, h - lo, L], [(p[0] + q[0]) / 2 + n[0] / 2, (h + lo) / 2, (p[1] + q[1]) / 2 + n[1] / 2], Math.atan2(q[0] - p[0], q[1] - p[1]) * 180 / Math.PI, { surface: 'wood' });
}

/** A door of two leaves in the wall between the house and the front rooms; both open towards the way out. */
function pair(b: LevelBuilder, id: string, y: number, w: number, o: Partial<DoorDef> & { frame?: string; floor?: string }) {
  const d = b.door(id, 0, y, 21.3, 'x', { ...o, w }), half = d.w / 2; b.doors.pop(); for (const s of [-1, 1] as const) b.doors.push({ ...d, id: s < 0 ? id : id + 'E', mate: s < 0 ? id + 'E' : id, pos: [s * half / 2, y, 21.3], w: half - 0.004, hinge: s < 0 ? 'lo' : 'hi', swing: s });
}

// ---- foyer, salon, box corridor, cloakroom, pantry -----------------------------------------------------------------
function front(b: LevelBuilder) {
  const gala: VolMats = { wall: 'opera_stucco_low', floor: X.terrazzo, ceil: X.stucco }, silk: VolMats = { wall: X.damask, floor: 'carpet_exec', ceil: X.stucco }, plain: VolMats = { wall: X.plain, floor: 'linoleum', ceil: X.plain };
  b.air(-9, C, 21.4, 9, 2.3, 30, gala, { space: 'hall', name: 'foyer' }); b.air(-9, B, 21.4, 9, 6.6, 30, { ...gala, wall: X.damask, floor: 'parquet' }, { space: 'hall', name: 'salon' });
  b.air(-2.4, 2.2, 27.6, 3.5, B + 0.02, 29.95, { wall: X.stucco }, { space: 'hall', name: 'salon' }); b.stairs(-3, C, 28.75, -90, 2.2, B - C, 6.5, { mat: 'marble_floor', side: X.stucco, surface: 'stone', solid: false, steps: 22 });
  for (let i = 0, n = 22, h = (B - C) / n, t = 6.5 / n; i < n; i++) { const x = -3 + t * i, y = C + h * i, m = 'carpet_exec', q = 0.66; b.detail.quad(m, [x - 0.008, y, 28.75 - q], [x - 0.008, y, 28.75 + q], [x - 0.008, y + h + 0.008, 28.75 + q], [x - 0.008, y + h + 0.008, 28.75 - q], { tint: 1.1 }); b.detail.quad(m, [x - 0.008, y + h + 0.008, 28.75 + q], [x + t, y + h + 0.008, 28.75 + q], [x + t, y + h + 0.008, 28.75 - q], [x - 0.008, y + h + 0.008, 28.75 - q], { tint: 1.25 }); }
  handrail(b, [[3.5, B, 27.55], [-2.45, B, 27.55], [-2.45, B, 29.9]], 'brass#spec0.45', { post: 0.7 });
  // from the foyer into the parterre, under the boxes
  b.air(-0.95, C, AZ - 0.02, 0.95, 1.3, 21.2, { wall: X.stucco, floor: X.terrazzo, ceil: X.stucco }, { space: 'corridor', name: 'foyer' }); pair(b, 'house', C, 1.7, { h: 2.2, mat: X.boxdoor, frame: X.boxdoor, floor: X.terrazzo });
  // box corridor
  const cor = { space: 'corridor', name: 'box corridor' } as const; b.air(-12, B, 0.4, -9.6, 5.1, 21.2, silk, cor); b.air(9.6, B, 0.4, 12, 5.1, 21.2, silk, cor); b.air(-12, B, 19.2, 12, 5.1, 21.2, silk, cor);
  for (const d of DOORS) b.door('box' + d.n, d.at[0], B, d.at[1], d.axis, { w: 0.95, h: 2.1, mat: X.boxdoor, frame: X.boxdoor, floor: 'carpet_exec', swing: d.at[0] < 0 || d.axis === 'x' ? 1 : -1 });
  pair(b, 'salon', B, 1.8, { h: 2.3, open: true, shut: false, mat: X.boxdoor, frame: X.boxdoor, floor: 'parquet' });
  // cloakroom: a counter to the foyer, a door for the girl
  b.air(9.2, C, 21.4, 14, 2.0, 27.4, { ...plain, floor: 'parquet_b' }, { space: 'smallroom', name: 'cloakroom' }); b.opening(9.1, C + 1.0, 23.6, 'z', 2.4, 1.4, 0.22, { wall: X.stucco, floor: 'desk_wood_b', ceil: X.stucco }); b.door('cloak', 9.1, C, 26.3, 'z', { mat: X.boxdoor, frame: X.boxdoor, floor: X.terrazzo, swing: 1 });
  // pantry below, serving room above, the waiters' stair between
  b.air(-14, C, 21.4, -9.2, 2.3, 30, { ...plain, wall: 'bathroom_tile' }, { space: 'smallroom', name: 'pantry' }); b.door('pantry', -9.1, C, 25.4, 'z', { w: 1.0, mat: 'painted_door_b', floor: 'linoleum' });
  b.air(-12.6, B, 21.6, -9.2, 5.2, 30, plain, { space: 'smallroom', name: 'serving' }); b.air(-14, C, 21.6, -12.8, 5.2, 29.7, { ...plain, wall: X.plain }, { space: 'stairwell', name: 'pantry' });
  b.solid(-14, B - 0.25, 21.6, -12.8, B, 23.5, plain); b.stairs(-13.4, C, 29.5, 0, 1.15, B - C, 6.0, { mat: 'linoleum', riser: 'enamel_white', side: X.plain, surface: 'tile', solid: false, cheeks: false, steps: 21 }); joinery(b, -13.4, C, 29.5, 0, 1.15, B - C, 6.0, 21, X.plain, 'enamel_white');
  { const N = 12; for (let i = 0; i < N; i++) { const at = (k: number): V3 => [-12.86, C + (B - C) * k / N, 29.5 - 6 * k / N]; handrail(b, [at(i), at(i + 1)], 'painted_metal_grey', { h: 0.95, post: 1.2, free: i ? 0 : 0.3 /* 45 cm between its foot and the back wall: nobody came round it onto the stair */ }); } }
  b.door('serveW', -12.7, B, 22.7, 'z', { mat: 'painted_door_b', floor: 'linoleum' }); b.door('serve', -9.1, B, 25.2, 'z', { w: 1.0, mat: 'painted_door_b', floor: 'linoleum' });
  // the drain from the pit corridor
  b.duct([[-8.6, -2.5, 3.3], [-8.6, -2.5, 22.4], [-11, -2.5, 22.4]], { size: 1.04, mat: 'brick_c', name: 'drain' }); b.air(-11.45, -2.5, 21.95, -10.55, C + 0.01, 22.85, { wall: 'brick_c' }, { space: 'vent', name: 'drain' }); b.grate('drain', [-11, C - 0.02, 22.4], [0, 1, 0], [0.88, 0.88]);
}

// ---- stage house ---------------------------------------------------------------------------------------------------
function stage(b: LevelBuilder) {
  b.air(-12, S, -13, 12, 10.5, -1, wood, { space: 'hangar', name: 'stage', density: 2 }); b.air(-5, S, -1.02, 5, 5.8, 0.02, { wall: X.gilt, floor: X.boards, ceil: X.gilt }, { space: 'hangar', name: 'stage' });
  // galleries and bridge, seven metres up
  const g: VolMats = { wall: X.black, floor: 'castle_wood_b', ceil: 'castle_wood_b' }; b.solid(-12, F - 0.22, -13, -9.9, F, -1, g); b.solid(9.9, F - 0.22, -13, 12, F, -1, g); b.solid(-9.9, F - 0.22, -13, 9.9, F, -11.8, g);
  handrail(b, [[-9.95, F, -1.05], [-9.95, F, -11.75], [9.95, F, -11.75], [9.95, F, -1.05]], 'painted_metal_grey'); handrail(b, [[-9.95, F, -11.85], [-9.95, F, -11.9]], 'painted_metal_grey');
  // black drapes to the sides, a backdrop, and a way across behind it. The third pair hangs before the trap: from the rail of the west gallery one looks behind it at the throne (tools/checks/rail.ts)
  for (const [i, z] of [-2.2, -4.7, -6.9, -9.3].entries()) for (const s of [-1, 1]) sheet(b, X.drape, X.drape, [s * 5.7, 0, z], [s * 7.4, 0, z + 0.25], 6.6 - i * 0.05); sheet(b, X.drop, X.canvas, [6.8, 0, -11.4], [-6.8, 0, -11.4], 6.9);
  for (const z of [-2.3, -4.8, -7.0, -9.4]) sheet(b, X.drape, X.drape, [-7.4, 5.6, z], [7.4, 5.6, z], 1.5, { collide: false });
  // gridiron, and the winch room over the chandelier
  b.air(-12, G_, -13, 12, 13.4, -1, { ...wood, floor: X.grid }, { space: 'hall', name: 'gridiron' }); b.air(-5, G_, 0, 5, 13.2, 14, { wall: 'brick_c', floor: 'castle_wood_b', ceil: 'castle_beam' }, { space: 'hall', name: 'winch room' });
  b.door('winch', 0, G_, -0.5, 'x', { wall: 1.0, mat: 'castle_door', frame: 'castle_beam', floor: 'castle_wood_b' });
  b.air(-0.7, 10.35, 8.9, 0.7, G_ + 0.05, 10.3, { wall: X.gilt }, { space: 'hall', name: 'winch room' }); handrail(b, [[-0.95, G_, 8.65], [0.95, G_, 8.65], [0.95, G_, 10.55], [-0.95, G_, 10.55], [-0.95, G_, 8.65]], 'painted_metal_grey', { h: 0.72 });
  // the trap: a hole, and its table is a thing that moves (stagecraft.ts)
  b.air(-0.75, U + 2.9, -6.75, 0.75, S + 0.02, -5.25, { wall: 'castle_beam' }, { space: 'hangar', name: 'stage' });
}

// ---- under the stage -----------------------------------------------------------------------------------------------
function under(b: LevelBuilder) {
  const m: VolMats = { wall: X.black, floor: 'castle_wood_b', ceil: 'castle_beam' }, w: VolMats = { wall: X.plain, floor: 'linoleum_b', ceil: X.plain }, t = -0.6;
  b.air(-6, U, -12, 6, S - 0.45, -1, m, { space: 'hall', name: 'trap room' }); b.air(6.4, U, -8, 12, t, -1, { ...m, floor: 'concrete_floor_b' }, { space: 'smallroom', name: 'arms store' }); b.door('arms', 6.2, U, -3.2, 'z', { wall: 0.4, mat: 'painted_door_c', floor: 'concrete_floor_b' });
  b.air(-12, U, -8.2, -6.4, t, -7, { ...w, wall: X.black }, { space: 'corridor', name: 'understage' }); b.door('trap', -6.2, U, -7.6, 'z', { wall: 0.4, mat: 'painted_door_c', floor: 'castle_wood_b' });
  b.air(-12, U, -12.8, -6.4, t, -8.4, w, { space: 'smallroom', name: 'instruments' }); b.door('instr', -8.2, U, -8.3, 'x', { mat: 'painted_door_c' }); b.air(-12, U, -6.8, -6.4, t, -1, w, { space: 'smallroom', name: 'band room' }); b.door('band', -10.4, U, -6.9, 'x', { mat: 'painted_door_c' });
  b.air(-9.6, U, -0.8, -7.4, -1.4, 3.0, { ...w, wall: X.black }, { space: 'corridor', name: 'pit corridor' }); b.door('pitdoor', -8.5, U, -0.9, 'x', { mat: 'painted_door_c' }); b.opening(-6.95, U, 1.4, 'z', 1.0, 2.0, 0.95, { wall: X.black, ceil: X.black, floor: 'castle_wood_b' }, { name: 'pit' });
}

// ---- water gate, dock, wardrobe -------------------------------------------------------------------------------------
function north(b: LevelBuilder) {
  const q: VolMats = { wall: X.canal, floor: X.quay, ceil: 'castle_beam' };
  b.air(-14.4, C, -24, -0.4, 2.3, -13.2, q, { space: 'stonehall', name: 'water gate' }); b.air(-11, -2.4, -24, -2, C + 0.01, -20.4, { ...q, floor: X.quay }, { space: 'stonehall', name: 'water gate' });
  b.air(-9.4, -2.4, -24.6, -3.6, 1.5, -23.98, { ...q, floor: X.quay }, { space: 'outdoor', name: 'canal' }); b.air(-40, -2.4, -62, 22, 26, -24.58, { wall: 'none', floor: 'none', ceil: 'none' }, { space: 'outdoor', name: 'canal', sky: true }); b.clipBox([6, 5, 0.1], [-6.5, 0, -24.35], 0, { surface: 'stone', sight: false, bullet: false });
  b.door('boat', DOOR, C, -24.29, 'x', { wall: 0.6, w: 0.95, h: 2.1, mat: X.gate, frame: X.quay, floor: X.quay, swing: 1 });
  // steps to the dock
  b.solid(-1.7, C, -17.1, -0.4, S, -14.5, q); b.stairs(-3.9, C, -15.8, -90, 2.6, S - C, 2.2, { mat: X.quay, surface: 'stone' }); b.opening(-0.2, S, -15.8, 'z', 2.0, 2.2, 0.44, { wall: 'castle_beam', ceil: 'castle_beam', floor: X.boards });
  b.air(0, S, -20, 12, 4.6, -13.2, { ...wood, wall: 'brick_painted' }, { space: 'garage', name: 'dock' }); b.opening(7.4, S, -13.1, 'x', 3.6, 4.0, 0.22, { wall: 'painted_metal_grey', ceil: 'painted_metal_grey', floor: X.boards });
  b.air(-14.4, B, -24, -5, 5.4, -13.2, { wall: 'wallpaper_green', floor: 'floorboards', ceil: X.plain }, { space: 'smallroom', name: 'wardrobe' });
}

/** What closes a flight without a wall below it: a smooth plastered slab under the steps, a board on each side from the slab to above the treads, and a nosing on every step. */
function joinery(b: LevelBuilder, x: number, y: number, z: number, dir: number, w: number, rise: number, run: number, n: number, under: string, string?: string) {
  const d = b.detail, r = rise / n, g = rise / run, K = 12, low = (q: number) => Math.max(0, q * g - 2.2 * r - 0.015), top = (q: number) => Math.min(q * g + r + 0.05, rise + 0.04), q0 = (2.2 * r + 0.015) / g;
  d.at([x, y, z], [0, dir * Math.PI / 180, 0], () => {
    for (let i = 0; i < K; i++) { const a = q0 + (run - q0) * i / K, c = q0 + (run - q0) * (i + 1) / K; d.quad(under, [-w / 2, low(c), -c], [w / 2, low(c), -c], [w / 2, low(a), -a], [-w / 2, low(a), -a]); }
    b.outer.at([x, y, z], [0, dir * Math.PI / 180, 0], () => b.outer.quad(under, [w / 2, low(run), -run - 0.002], [-w / 2, low(run), -run - 0.002], [-w / 2, rise - 0.01, -run - 0.002], [w / 2, rise - 0.01, -run - 0.002])); /* the end of the flight below the landing: one saw up through the steps */
    if (!string) return; for (let i = 0; i < n; i++) d.box('linoleum', [w, 0.03, 0.022], [0, (i + 1) * r - 0.014, -i * run / n + 0.011], { tess: 9 });
    for (const s of [-1, 1]) { const x0 = s * w / 2, x1 = s * (w / 2 + 0.024), Q = [-0.05, ...Array.from({ length: K + 1 }, (_, i) => q0 * Math.min(1, i / 2) + (i > 2 ? (run - q0) * (i - 2) / (K - 2) : 0))];
      const face = (X: number, out: number) => { for (let i = 1; i < Q.length; i++) { const [a, c] = out > 0 ? [Q[i - 1], Q[i]] : [Q[i], Q[i - 1]]; d.quad(string, [X, low(a), -a], [X, low(c), -c], [X, top(c), -c], [X, top(a), -a]); } }; face(x1, s); face(x0, -s);
      for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], c = Q[i], [l, e] = s > 0 ? [x0, x1] : [x1, x0]; d.quad(string, [l, top(a), -a], [e, top(a), -a], [e, top(c), -c], [l, top(c), -c]); if (low(c) > 0) d.quad(string, [l, low(c), -c], [e, low(c), -c], [e, low(a), -a], [l, low(a), -a]); }
      d.quad(string, [s > 0 ? x0 : x1, 0, 0.05], [s > 0 ? x1 : x0, 0, 0.05], [s > 0 ? x1 : x0, top(-0.05), 0.05], [s > 0 ? x0 : x1, top(-0.05), 0.05]); }
  });
}
// ---- the two back stairs ---------------------------------------------------------------------------------------------
function stairs(b: LevelBuilder) {
  const m: VolMats = { wall: X.plaster, floor: 'concrete_floor_c', ceil: X.plaster }, A = -13.85, L = -12.65, z0 = -11.99, z1 = -8.3;
  b.air(-14.4, U, -13, -12.2, 13.4, -7, m, { space: 'stairwell', name: 'back stair' }); b.solid(-13.3, U, z0, -13.1, 12, z1, m);
  b.solid(-13.1, U, -13, -12.2, C - 0.2, z1, m); for (const y of [C, B, F, G_]) b.solid(-14.4, y - 0.22, -13, -12.2, y, z0, m); for (const y of [S, 4.8, 8.9]) b.solid(-14.4, y - 0.22, z1, -12.2, y, -7, m);
  const fl = (x: number, y: number, up: number, north: boolean) => { b.stairs(x, y, north ? z1 : z0, north ? 0 : 180, x === A ? 1.1 : 0.9, up - y, z1 - z0, { mat: 'concrete_floor_c', solid: false, cheeks: false, surface: 'concrete' }); joinery(b, x, y, north ? z1 : z0, north ? 0 : 180, x === A ? 1.1 : 0.9, up - y, z1 - z0, Math.max(1, Math.round((up - y) / 0.175)), X.plaster); };
  fl(A, U, C, true); fl(L, C, S, false); fl(A, S, B, true); fl(L, B, 4.8, false); fl(A, 4.8, F, true); fl(L, F, 8.9, false); fl(A, 8.9, G_, true);
  b.door('st_u', -12.1, U, -7.6, 'z', { mat: 'painted_door_c' }); b.door('st_c', -13.3, C, -13.1, 'x', { mat: 'painted_door_c', floor: X.quay }); b.door('st_s', -12.1, S, -7.6, 'z', { mat: 'painted_door_c', floor: X.boards }); b.door('st_b', -13.3, B, -13.1, 'x', { mat: 'painted_door_c', floor: 'floorboards' });
  b.door('st_f', -12.1, F, -12.45, 'z', { mat: 'painted_door_c', floor: 'castle_wood_b' }); b.door('st_g', -12.1, G_, -12.45, 'z', { mat: 'painted_door_c', floor: 'castle_wood_b' });
  // pass stair: from the stage to the boxes
  b.air(12.2, S, -5.2, 13.6, 5.2, 2.3, m, { space: 'stairwell', name: 'pass stair' }); b.solid(12.2, S, 1.0, 13.6, B, 2.3, m); b.stairs(12.9, S, -3.4, 180, 1.35, B - S, 4.4, { mat: 'concrete_floor_c', surface: 'concrete' });
  b.door('pass', 12.1, S, -4.5, 'z', { mat: 'door_steel', metal: true, floor: X.boards, swing: 1 }); b.door('passB', 12.1, B, 1.65, 'z', { hinge: 'hi' /* on the other post the open leaf lay across the head of the stair and left 58 cm */, mat: X.boxdoor, frame: X.boxdoor, floor: 'carpet_exec' });
}
