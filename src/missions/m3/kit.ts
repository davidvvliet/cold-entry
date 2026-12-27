/** Building helpers and one-off props for mission 3. Pure: also runs in the offline baker. */
import type { LevelBuilder } from '../../world/builder';
import type { MeshBuilder, V2, V3, Mat } from '../../core/mesh';
import { props } from '../../props/index';
import * as fine from '../../core/hd/joinery';
import { bx, cy, rod, drumZ, pic, col, frame, torus, chain, rngOf, M, type PropFn } from '../../props/kit';

export interface Room { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }
export interface TrimOpts { skirt?: Mat | null; h?: number; dado?: Mat | null; /** panelled lower wall up to the dado */ panel?: Mat; dadoY?: number; cornice?: Mat | null; picture?: Mat }

/** Skirting, dado, panelling and cornice round a room. Finds the doorways by itself, so call it when every room is carved. */
export function trim(b: LevelBuilder, r: Room, o: TrimOpts = {}) {
  const d = b.detail, H = r.y1 - r.y0;
  const run = (y: number, h: number, t: number, mat: Mat, testY = y + h / 2, prof?: V2[]) => {
    for (const s of ['n', 's', 'w', 'e'] as const) {
      const alongX = s === 'n' || s === 's', a0 = alongX ? r.x0 : r.z0, a1 = alongX ? r.x1 : r.z1, c = s === 'n' ? r.z0 : s === 's' ? r.z1 : s === 'w' ? r.x0 : r.x1, out = s === 'n' || s === 'w' ? -1 : 1;
      const solid = (a: number) => { const p = c + out * 0.03, q = c - out * 0.03; return alongX ? !b.isAir([a, r.y0 + testY, p]) && b.isAir([a, r.y0 + testY, q]) : !b.isAir([p, r.y0 + testY, a]) && b.isAir([q, r.y0 + testY, a]); };
      let from: number | null = null; const step = 0.05, n = Math.round((a1 - a0) / step);
      for (let i = 0; i <= n; i++) {
        const a = a0 + (i + 0.5) * step, ok = i < n && solid(a);
        if (ok && from === null) from = a0 + i * step;
        if (!ok && from !== null) { const to = a0 + i * step, L = to - from; if (L > 0.08 && prof && d.fine) { // a real profile, mitred where two walls meet
          const inner = (e: number, s: number) => !b.isAir(alongX ? [e + s * 0.04, r.y0 + testY, c - out * 0.02] : [c - out * 0.02, r.y0 + testY, e + s * 0.04]) ? 1 : null, lo = from < a0 + 0.01 ? inner(from, -1) : null, hi = to > a1 - 0.03 ? inner(to, 1) : null, e = hi ? a1 : to;
          const [at, yaw, a, z]: [V3, number, number | null, number | null] = s === 'n' ? [[from, r.y0 + y, c], 0, lo, hi] : s === 's' ? [[e, r.y0 + y, c], 180, hi, lo] : s === 'w' ? [[c, r.y0 + y, e], 90, hi, lo] : [[c, r.y0 + y, from], -90, lo, hi]; d.at(at, [0, yaw * Math.PI / 180, 0], () => fine.along(d, mat, prof, e - from!, a, z, { seed: from! * 0.37 }));
        } else if (L > 0.08) { const m = (from + to) / 2, w = c - out * t / 2; d.box(mat, alongX ? [L, h, t] : [t, h, L], alongX ? [m, r.y0 + y + h / 2, w] : [w, r.y0 + y + h / 2, m], { skip: alongX ? (out < 0 ? 'nz' : 'pz') : out < 0 ? 'nx' : 'px', tess: 1.1 }); } from = null; }
      }
    }
  };
  const dy = o.dadoY ?? 0.92;
  if (o.panel) run(0, dy, 0.022, o.panel, 0.5);
  const P = fine.PROFILE; if (o.skirt !== null) run(0, o.h ?? 0.17, 0.034, o.skirt ?? 'desk_wood', 0.08, fine.skirting(o.h ?? 0.17, 0.034, o.skirt === 'marble_wall_b'));
  if (o.dado) run(dy, 0.055, 0.045, o.dado, dy + 0.03, P.dado);
  if (o.picture) run(H - 0.62, 0.035, 0.03, o.picture, H - 0.6, P.picture);
  if (o.cornice && d.fine) run(H, 0, 0, o.cornice, H - 0.13, H > 2.75 ? P.cornice : P.cove); else if (o.cornice) { run(H - 0.09, 0.09, 0.17, o.cornice, H - 0.05); run(H - 0.17, 0.08, 0.1, o.cornice, H - 0.13); run(H - 0.23, 0.06, 0.045, o.cornice, H - 0.2); }
}

/** Tall sash window in the street wall (inside face z = 21.6, outside z = 22). */
export function sash(b: LevelBuilder, x: number, y: number, w: number, h: number, o: { curtain?: 'red' | 'green' | null; net?: boolean; shut?: number; board?: number } = {}) {
  b.air(x - w / 2, y, 21.58, x + w / 2, y + h, 22.02, { wall: 'plastic_white', floor: 'plastic_white', ceil: 'plastic_white' });
  const d = b.detail, z = 21.86, f = M.white;
  for (const s of [-1, 1]) d.box(f, [0.07, h, 0.08], [x + s * (w / 2 - 0.035), y + h / 2, z]);
  for (const q of [0.035, h - 0.035]) d.box(f, [w, 0.07, 0.08], [x, y + q, z]); d.box(f, [w, 0.055, 0.09], [x, y + h * 0.5, z]);
  const cols = w > 1.4 ? 2 : 1; for (let i = 1; i <= cols; i++) d.box(f, [0.028, h, 0.04], [x - w / 2 + w * i / (cols + 1), y + h / 2, z]);
  for (const q of [0.25, 0.75]) d.box(f, [w, 0.028, 0.04], [x, y + h * q, z]);
  d.quad('glass_dirty#blend#two', [x + w / 2, y, z], [x - w / 2, y, z], [x - w / 2, y + h, z], [x + w / 2, y + h, z]);
  b.clipBox([w, h, 0.05], [x, y + h / 2, z], 0, { surface: 'glass', sight: false });
  if (d.fine) d.at([x + w / 2, y, 21.6], [0, Math.PI, 0], () => { fine.architrave(d, f, w, h, 0.14, 0.036); d.at([-0.17, -0.043, 0], [0, 0, 0], () => fine.along(d, f, fine.SILL, w + 0.34, -1, -1)); });
  else { for (const s of [-1, 1]) d.box(f, [0.13, h + 0.16, 0.035], [x + s * (w / 2 + 0.065), y + h / 2 + 0.02, 21.585]);
  d.box(f, [w + 0.3, 0.16, 0.05], [x, y + h + 0.08, 21.58]); d.box(f, [w + 0.26, 0.045, 0.14], [x, y - 0.02, 21.54]); }
  if (o.net && d.fine) fine.cloth(d, 'curtain_net#blend#two', x, y + 0.02, 21.62, w, h - 0.03, { fold: 0.07, deep: 0.012 }); else if (o.net) d.quad('curtain_net#blend#two', [x + w / 2, y + 0.02, 21.6], [x - w / 2, y + 0.02, 21.6], [x - w / 2, y + h, 21.6], [x + w / 2, y + h, 21.6]);
  let foot = y; while (o.curtain && foot > y - 1.3 && b.isAir([x, foot - 0.03, 21.45])) foot -= 0.01; // cloth hangs down to the floor, clear of the sill
  if (o.curtain && d.fine) { // from a brass pole
    const m = `curtain_${o.curtain}#two`, cw = w * (o.shut ?? 0.28) + 0.2, top = y + h + 0.3, rings: number[] = [];
    for (const s of [-1, 1]) { const c = x + s * (w / 2 + 0.2 - cw / 2); fine.cloth(d, m, c, foot + 0.012, 21.43, cw, top - 0.03 - foot - 0.012, { seed: x + s, deep: 0.045 }); for (let i = 0; i < 7; i++) rings.push(c - cw / 2 + cw * (i + 0.5) / 7); } fine.pole(d, x, top, 21.43, w + 0.62, 21.6, rings);
  } else if (o.curtain) { const m = `curtain_${o.curtain}#two`, cw = w * (o.shut ?? 0.28); for (const s of [-1, 1]) drape(d, m, x + s * (w / 2 + 0.14 - cw / 2), foot - 0.01, 21.42, cw + 0.16, y + h + 0.31 - foot); d.box('gold_frame', [w + 0.75, 0.05, 0.05], [x, y + h + 0.33, 21.42]); for (const s of [-1, 1]) d.box('gold_frame', [0.03, 0.03, 0.18], [x + s * (w / 2 + 0.33), y + h + 0.33, 21.51]); }
  if (o.board) for (let i = 0; i < o.board; i++) d.box('castle_wood_b', [w + 0.36, 0.17, 0.03], [x + 0.03 * (i % 2), y + h * (0.18 + i * 0.62 / o.board), 21.55], { rot: [0, 0, i % 2 ? 0.06 : -0.04] });
}
/** Hanging cloth with folds, facing north. */
export function drape(d: MeshBuilder, m: Mat, x: number, y: number, z: number, w: number, h: number, yaw = 0) {
  d.at([x, y, z], [0, yaw, 0], () => { const n = Math.max(4, Math.round(w / 0.09)); for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n, c = -w / 2 + w * (i + 1) / n, za = i % 2 ? 0.035 : -0.035, zc = -za; d.quad(m, [c, 0, zc], [a, 0, za], [a, h, za * 0.6], [c, h, zc * 0.6], { tess: 0.6, tint: i % 2 ? 0.85 : 1.1 }); } });
}
/** Balustrade with turned balusters from a to b (level or sloping): stops people, not eyes or bullets. */
export function rail(b: LevelBuilder, p: V3, q: V3, o: { mat?: Mat; post?: boolean; h?: number; step?: number } = {}) {
  const d = b.detail, m = o.mat ?? 'desk_wood_b', h = o.h ?? 0.92, dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / (o.step ?? 0.21))), yaw = Math.atan2(-dz, dx), sl = Math.atan2(dy, L), len = Math.hypot(L, dy);
  const c: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  d.at([c[0], c[1] + h, c[2]], [0, yaw, 0], () => d.at([0, 0, 0], [0, 0, sl], () => { if (d.fine) d.at([-len / 2, 0, 0], [0, 0, 0], () => fine.along(d, m + '#spec0.25', fine.HANDRAIL, len, 0, 0)); else d.box(m + '#spec0.25', [len, 0.06, 0.09], [0, 0, 0], { bevel: 0.018, tess: 1.2 }); }));
  if (Math.abs(dy) < 0.01) d.at([c[0], c[1] + 0.03, c[2]], [0, yaw, 0], () => d.box('marble_wall', [len, 0.06, 0.12], [0, 0, 0], { skip: 'ny', tess: 1.2 }));
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; d.lathe('plastic_white', d.fine ? [...fine.BALUSTER, [0.0235, h - 0.02]] : [[0.026, 0.03], [0.026, 0.12], [0.014, 0.16], [0.034, 0.34], [0.013, 0.58], [0.024, 0.64], [0.024, h - 0.02]], [p[0] + dx * t, p[1] + dy * t, p[2] + dz * t], { seg: 5, tess: 9 }); }
  if (o.post !== false) for (const e of [p, q]) { d.box(m, [0.105, h + 0.06, 0.105], [e[0], e[1] + (h + 0.06) / 2, e[2]], { bevel: 0.01, tess: 9, tint: 0.85 }); d.box(m, [0.15, 0.035, 0.15], [e[0], e[1] + h + 0.075, e[2]], { bevel: 0.01, tess: 9 }); d.sphere(m, 0.055, [e[0], e[1] + h + 0.135, e[2]], { seg: 8, rings: 5 }); }
  b.clipBox([len, 1.0, 0.1], [c[0], c[1] + 0.5, c[2]], 0, { surface: 'wood', sight: false, bullet: false, rot: [0, yaw, sl] });
}

/** The well of a stair: a string of painted boards under the balusters, a cap on it. Without it they stand in the air between the flights. */
export function string(b: LevelBuilder, p: V3, q: V3, mat: Mat) {
  const d = b.detail, L = Math.hypot(q[2] - p[2], q[1] - p[1]) + 0.06, a = Math.atan2(q[1] - p[1], Math.abs(q[2] - p[2])) * (q[2] < p[2] ? 1 : -1);
  d.at([p[0], (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [a, 0, 0], () => { d.box(mat, [0.075, 0.36, L], [0, -0.155, 0], { bevel: 0.004, tint: 0.85, tess: 1.2 }); d.box(mat, [0.115, 0.03, L], [0, 0.038, 0], { bevel: 0.008, tess: 1.2 }); d.box(mat, [0.1, 0.022, L], [0, -0.335, 0], { bevel: 0.006, tess: 1.2 }); });
}
/** A way without a door leaf gets an architrave on both faces. x0, x1: the faces of the wall, z0 to z1: the opening. Call it after `trim`: rails and skirting run up to the bare edge and are drawn back to the architrave. */
export function cased(b: LevelBuilder, x0: number, x1: number, y: number, z0: number, z1: number, h: number, west: [Mat, number], east: [Mat, number]) {
  const d = b.detail, w = z1 - z0; for (const [x, k] of [[x0, west[1]], [x1, east[1]]]) for (const p of d.parts.values()) for (let i = 0; i < p.pos.length; i += 3) { if (Math.abs(p.pos[i] - x) > 0.09 || p.pos[i + 1] < y - 0.01 || p.pos[i + 1] > y + h + k) continue; const z = p.pos[i + 2]; if (z > z0 - k && z < z0 + 0.07) p.pos[i + 2] = z0 - k + 0.004; else if (z < z1 + k && z > z1 - 0.07) p.pos[i + 2] = z1 + k - 0.004; }
  const put = ([m, k]: [Mat, number]) => { if (d.fine) { fine.architrave(d, m, w, h, k, 0.045); return; } for (const x of [-k / 2, w + k / 2]) d.box(m, [k, h + k, 0.045], [x, (h + k) / 2, 0.0225], { skip: 'nz', bevel: 0.008, tess: 1.2 }); d.box(m, [w, k, 0.045], [w / 2, h + k / 2, 0.0225], { skip: 'nz', tess: 1.2 }); };
  d.at([x0 - 0.0005, y, z0], [0, -Math.PI / 2, 0], () => put(west)); d.at([x1 + 0.0005, y, z1], [0, Math.PI / 2, 0], () => put(east));
}

const reg = (n: string, f: PropFn) => { props[n] = f; };
/** Tripod candle stand of the 1780s, 1.02 m: a turned stem on three swept feet, a dished top the size of a plate. No collision: it stands against the wall. */
reg('m3_stand', (b) => {
  const W = 'desk_wood_b#spec0.25', n = b.fine ? 28 : 8;
  b.lathe(W, [[0.0005, 0.215], [0.016, 0.22], [0.03, 0.236], [0.034, 0.26], [0.03, 0.3], [0.036, 0.36], [0.03, 0.38], [0.019, 0.395], [0.0235, 0.41], [0.017, 0.425], [0.027, 0.5], [0.031, 0.56], [0.024, 0.64], [0.0165, 0.74], [0.0145, 0.88], [0.021, 0.895], [0.0155, 0.91], [0.024, 0.965], [0.05, 0.992], [0.128, 0.999], [0.14, 1.004], [0.145, 1.012], [0.144, 1.026], [0.139, 1.029], [0.133, 1.025], [0.127, 1.02], [0.0005, 1.02]], [0, 0, 0], { seg: n, tess: 9 });
  const P: V2[] = [[0.02, 0.3], [0.05, 0.307], [0.085, 0.27], [0.105, 0.2], [0.122, 0.125], [0.15, 0.055], [0.185, 0.022], [0.212, 0.016]], T = [0.019, 0.02, 0.0185, 0.016, 0.0145, 0.0135, 0.0145, 0.0155];
  for (let i = 0; i < 3; i++) b.at([0, 0, 0], [0, i * Math.PI * 2 / 3, 0], () => b.tube(W, P.map(([x, y]) => [x, y, 0] as V3), T, { seg: b.fine ? 12 : 5 }));
});
/** Old slate mains board: knife switches, meters, fuse carriers, fat cables. 1.8 x 2.0, wall. */
reg('m3_board', (b) => {
  bx(b, 'castle_wood', 1.8, 2.0, 0.04, 0, 0, 0.02); bx(b, 'marble_wall_b#spec0.2', 1.6, 1.25, 0.05, 0, 0.62, 0.065, { bevel: 0.006 });
  pic(b, 'breaker_box', 0.5, 0.5, -0.5, 1.28, 0.094); pic(b, 'electrical_panel', 0.42, 0.42, 0.55, 0.1, 0.062);
  for (let i = 0; i < 4; i++) { const x = -0.08 + i * 0.2; bx(b, 'plastic_black', 0.1, 0.03, 0.05, x, 0.92, 0.09); bx(b, 'plastic_black', 0.1, 0.03, 0.05, x, 1.16, 0.09); for (const s of [-1, 1]) rod(b, M.copper, [x + s * 0.03, 0.94, 0.12], [x + s * 0.03, 1.17, 0.125], 0.007, { seg: 5 }); rod(b, 'plastic_black', [x - 0.045, 1.0, 0.15], [x + 0.045, 1.0, 0.15], 0.012, { seg: 6 }); }
  for (const [x, y] of [[-0.62, 0.8], [-0.36, 0.8]]) { drumZ(b, 'plastic_black', 0.1, 0.09, x, y + 0.12, 0.13, { seg: 14 }); drumZ(b, 'plastic_cream', 0.082, 0.004, x, y + 0.12, 0.177, { seg: 14 }); rod(b, M.red, [x, y + 0.1, 0.181], [x + 0.04, y + 0.17, 0.181], 0.003, { seg: 3 }); }
  for (let i = 0; i < 6; i++) { bx(b, M.white, 0.055, 0.1, 0.05, 0.02 + i * 0.12, 1.5, 0.1, { bevel: 0.01 }); bx(b, M.brass, 0.02, 0.025, 0.02, 0.02 + i * 0.12, 1.48, 0.13); }
  for (let i = 0; i < 5; i++) { const x = -0.6 + i * 0.27; b.tube(M.black, [[x, 1.86, 0.08], [x, 2.15, 0.07], [x + 0.03, 2.5, 0.05], [x + 0.03, 2.78, 0.04]], 0.022, { seg: 6 }); }
  b.tube(M.black, [[-0.7, 0.62, 0.09], [-0.72, 0.3, 0.09], [-0.7, 0, 0.09]], 0.04, { seg: 7 }); col(b, 1.8, 2.0, 0.16, 0, 0, 0.08, { surface: 'metal' });
});
/** Clockwork time switch with a brass dial. `o.set` 0..3 quarters of the dial. */
/** Inside the flue, over the ash door: a crank on the wall, a rod down to the bolt behind the door, and a chain with a ring on the other arm. 0 = the foot of the flue, the wall at z 0, the room at +z behind it. */
reg('m3_ashpull', (b) => {
  const m = 'rust_metal_b'; b.box(m, [0.07, 0.11, 0.012], [0.1, 1.84, -0.006], { bevel: 0.003 }); b.cyl(m, 0.012, 0.012, 0.05, [0.1, 1.84, -0.03], { rot: [Math.PI / 2, 0, 0], seg: 7 }); b.box(m, [0.36, 0.028, 0.01], [0.1, 1.84, -0.045], { rot: [0, 0, 0.12], bevel: 0.003 });
  b.tube(m, [[-0.06, 1.822, -0.045], [-0.075, 1.4, -0.03], [-0.075, 0.99, -0.012]], 0.006, { seg: 5 }); b.box(m, [0.05, 0.03, 0.03], [-0.075, 0.98, -0.015], { bevel: 0.003 });
  for (let i = 0; i < 17; i++) b.box(m, [i & 1 ? 0.004 : 0.018, 0.036, i & 1 ? 0.018 : 0.004], [0.265, 1.84 - i * 0.031, -0.045], { tess: 9 });
  b.tube(m, Array.from({ length: 13 }, (_, i): V3 => { const a = i / 12 * Math.PI * 2; return [0.265 + Math.sin(a) * 0.045, 1.275 + Math.cos(a) * 0.045, -0.045]; }), 0.007, { seg: 5 });
});
reg('m3_timer', (b, o = {}) => {
  bx(b, 'plastic_black#spec0.3', 0.15, 0.17, 0.05, 0, 0, 0.03, { bevel: 0.01 }); drumZ(b, 'brass#spec0.5', 0.062, 0.012, 0, 0.1, 0.06, { seg: 16 }); drumZ(b, 'bone_china', 0.053, 0.004, 0, 0.1, 0.068, { seg: 16 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; bx(b, M.black, 0.003, i % 3 ? 0.006 : 0.012, 0.001, Math.sin(a) * 0.045, 0.1 + Math.cos(a) * 0.045 - 0.004, 0.071); }
  const a = (o.set ?? 0) * Math.PI / 2; rod(b, M.red, [0, 0.1, 0.074], [Math.sin(a) * 0.042, 0.1 + Math.cos(a) * 0.042, 0.074], 0.0035, { seg: 4 }); drumZ(b, 'brass#spec0.5', 0.012, 0.02, 0, 0.1, 0.078, { seg: 8 });
  for (const s of [-1, 1]) b.tube(s < 0 ? M.red : M.black, [[s * 0.05, 0.01, 0.03], [s * 0.09, -0.06, 0.03], [s * 0.06, -0.14, 0.02], [s * 0.1, -0.2, 0.02]], 0.005, { seg: 5 });
});
const glassFrame = (b: MeshBuilder) => { frame(b, 'gold_frame#spec0.3', 1.92, 1.42, 0.16, 0.07, 0, -0.16, 0.035); for (const s of [-1, 1]) b.sphere('gold_frame#spec0.3', [0.09, 0.09, 0.03], [s * 0.86, 1.18, 0.06], { seg: 7, rings: 4 }); b.sphere('gold_frame#spec0.3', [0.22, 0.13, 0.035], [0, 1.27, 0.05], { seg: 8, rings: 5 }); };
/** Over-mantel mirror, 1.6 x 1.1. The silver is one-sided: from the closet behind, you see straight through it. */
/** What a mirror of the period shows: the far wall, a strip of ceiling and a window, painted on. Facing +z, foot at the origin. */
export function reflection(b: MeshBuilder, wall: Mat, w: number, h: number) {
  const q = (m: Mat, x0: number, y0: number, x1: number, y1: number, z: number, tint: number) => b.quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { tess: 0.4, tint, uv: [[x0 * 1.6, y0 * 1.6], [x1 * 1.6, y0 * 1.6], [x1 * 1.6, y1 * 1.6], [x0 * 1.6, y1 * 1.6]] });
  q(wall + '#spec0.8', -w / 2, 0, w / 2, h * 0.78, 0, 0.5); q('plastic_white#spec0.8', -w / 2, h * 0.78, w / 2, h, 0, 0.34); q('plastic_white', -w / 2, h * 0.75, w / 2, h * 0.785, 0.001, 0.6);
  const x = w * 0.16, k = w * 0.16; q('curtain_red', x - k * 0.9, h * 0.08, x + k * 0.9, h * 0.7, 0.001, 0.3); q('glass_dark', x - k * 0.45, h * 0.12, x + k * 0.45, h * 0.66, 0.002, 1.1); q('plastic_white', x - 0.008, h * 0.12, x + 0.008, h * 0.66, 0.003, 0.4); q('plastic_white', x - k * 0.45, h * 0.38, x + k * 0.45, h * 0.395, 0.003, 0.4);
}
reg('m3_mirror', (b) => { glassFrame(b); b.at([0, 0, 0.03], [0, 0, 0], () => reflection(b, 'wallpaper_green', 1.6, 1.1)); b.quad('glass_dirty#blend', [0.8, 0, -0.02], [-0.8, 0, -0.02], [-0.8, 1.1, -0.02], [0.8, 1.1, -0.02]); col(b, 1.6, 1.1, 0.03, 0, 0, 0, { surface: 'glass' }); });
reg('m3_mirror_broken', (b, o = {}) => {
  glassFrame(b); const r = rngOf(o, 7), fl = o.floor ?? -1.09;
  for (let i = 0; i < 26; i++) { const s = i % 4, u = r.next(), w = r.range(0.07, 0.2), h = r.range(0.1, 0.34); const [x, y, dx, dy] = s === 0 ? [-0.8, u * 1.1, 1, 0] : s === 1 ? [0.8, u * 1.1, -1, 0] : s === 2 ? [-0.8 + u * 1.6, 0, 0, 1] : [-0.8 + u * 1.6, 1.1, 0, -1]; b.tri('silver#spec0.8#two', [x - dy * w / 2, y - dx * w / 2, 0.03], [x + dy * w / 2, y + dx * w / 2, 0.03], [x + dx * h + r.range(-0.04, 0.04), y + dy * h, 0.03], { tint: 0.7 }); }
  for (let i = 0; i < 22; i++) { const x = r.range(-0.9, 0.9), z = r.range(0.15, 1.3), k = r.range(0.03, 0.11), a = r.next() * 6; b.tri('silver#spec0.8#two', [x, fl, z], [x + Math.cos(a) * k, fl + 0.004, z + Math.sin(a) * k], [x + Math.cos(a + 1.2) * k, fl, z + Math.sin(a + 1.2) * k]); }
});
/** The ballroom chandelier after the fall, with a good deal of ceiling. */
reg('m3_wreck', (b, o = {}) => {
  const r = rngOf(o, 3); b.at([0, 1.02, 0], [0.62, 0.4, 0.5], () => props.chandelier(b, { drop: 0, on: false, arms: 8, k: 1.35 }));
  for (let i = 0; i < 40; i++) { const a = r.next() * 6.28, d = Math.sqrt(r.next()) * 2.1, k = r.range(0.04, 0.26) * (1.25 - d / 2.4); b.box(i % 3 ? 'plaster_cracked_c' : 'plaster_moulding', [k * 1.6, k * 0.4, k], [Math.cos(a) * d, k * 0.2, Math.sin(a) * d], { rot: [r.range(-0.3, 0.3), a, r.range(-0.3, 0.3)] }); }
  for (let i = 0; i < 36; i++) { const a = r.next() * 6.28, d = Math.sqrt(r.next()) * 2.6; b.lathe(M.crystal, [[0.0001, 0], [0.012, 0.012], [0.0001, 0.03]], [Math.cos(a) * d, 0, Math.sin(a) * d], { seg: 4, tess: 9 }); }
  b.tube(M.brass, [[0.2, 0.9, 0.1], [0.6, 0.35, 0.3], [0.9, 0.03, 0.7], [1.3, 0.02, 0.6], [1.5, 0.02, 0.2]], 0.014, { seg: 5 }); col(b, 1.0, 0.7, 1.0, 0, 0, 0, { surface: 'metal', sight: false });
});
/** What stays in the ceiling: the torn end of the chain, hanging from the origin. */
reg('m3_chain', (b, o = {}) => { const L = o.l ?? 0.85; chain(b, M.brass, [0, -L, 0], [0, 0, 0], { link: 0.07, r: 0.008 }); b.tube(M.brass, [[0, -L, 0], [0.02, -L - 0.03, 0.01], [0.035, -L - 0.02, 0.03]], 0.007, { seg: 5 }); });
/** Loft winch that carries the chandelier: drum, ratchet, crank. The chain runs down at the origin. */
reg('m3_winch', (b, o = {}) => {
  for (const s of [-1, 1]) bx(b, 'castle_beam', 0.16, 0.2, 2.0, s * 0.62, 0, 0); for (const s of [-1, 1]) bx(b, 'painted_metal_green', 0.05, 0.42, 0.3, s * 0.32, 0.2, 0.62);
  b.cyl(o.fallen ? M.rust : M.steel, 0.09, 0.09, 0.6, [0, 0.46, 0.62], { rot: [0, 0, Math.PI / 2], seg: 12 }); for (const s of [-1, 1]) b.cyl(M.iron, 0.17, 0.17, 0.02, [s * 0.27, 0.46, 0.62], { rot: [0, 0, Math.PI / 2], seg: 16 });
  if (!o.fallen) for (let i = 0; i < 5; i++) torus(b, M.steel, 0.1, 0.012, [-0.1 + i * 0.045, 0.46, 0.62], { rot: [0, 0, Math.PI / 2], seg: 12, tube: 4 });
  const a = o.fallen ? 2.2 : 0.5, cr: V3 = [0.43, 0.46 + Math.cos(a) * 0.26, 0.62 + Math.sin(a) * 0.26]; rod(b, M.iron, [0.34, 0.46, 0.62], [0.44, 0.46, 0.62], 0.014); rod(b, M.iron, [0.43, 0.46, 0.62], cr, 0.014); rod(b, 'castle_wood', cr, [0.56, cr[1], cr[2]], 0.018);
  if (!o.fallen) { chain(b, M.steel, [0, 0.6, 0], [0, 0.55, 0.62], { link: 0.06 }); chain(b, M.steel, [0, 0.6, 0], [0, -0.35, 0], { link: 0.06 }); }
  b.cyl(M.iron, 0.06, 0.06, 0.05, [0, 0.62, 0], { rot: [0, 0, Math.PI / 2], seg: 10 }); bx(b, 'castle_beam', 1.4, 0.12, 0.14, 0, 0.66, 0);
});
/** Dumb-waiter car: a wooden box on a rope. Inside 1.0 x 0.8 x 1.05, floor at y 0, open to the south. */
reg('m3_lift', (b) => {
  const m = 'castle_wood_b'; bx(b, m, 1.06, 0.05, 0.86, 0, -0.05, 0); bx(b, m, 1.06, 0.04, 0.86, 0, 1.06, 0); for (const s of [-1, 1]) bx(b, m, 0.03, 1.06, 0.86, s * 0.515, 0, 0); bx(b, m, 1.06, 1.06, 0.03, 0, 0, -0.415);
  for (const s of [-1, 1]) for (const q of [0, 1.02]) bx(b, M.steel, 0.05, 0.04, 0.88, s * 0.53, q, 0); rod(b, 'sandbag', [0.4, 0, 0.33], [0.4, 1.06, 0.33], 0.016, { seg: 5 }); rod(b, 'sandbag', [0, 1.1, 0], [0, 1.9, 0], 0.02, { seg: 5 });
  // the sill plate: the car's floor reaches to a finger's breadth from the hatch, or a foot would find the shaft between them
  bx(b, M.steel, 1.0, 0.01, 0.1, 0, -0.01, 0.465); bx(b, m, 0.94, 0.04, 0.05, 0, -0.05, 0.455); for (const s of [-1, 0, 1]) bx(b, M.steel, 0.03, 0.03, 0.08, s * 0.42, -0.04, 0.47); col(b, 1.0, 0.05, 0.085, 0, -0.05, 0.4725);
  col(b, 1.06, 0.05, 0.86, 0, -0.05, 0); col(b, 1.06, 0.04, 0.86, 0, 1.06, 0); for (const s of [-1, 1]) col(b, 0.03, 1.06, 0.86, s * 0.515, 0, 0); col(b, 1.06, 1.06, 0.03, 0, 0, -0.415);
});
/** Skylight: a leaded ridge lantern over a 3 x 4 m well, wired glass thick with soot, lit from inside. Origin at roof level. */
reg('m3_skylight', (b) => {
  const w = 3.1, l = 4.1, h = 1.0, k = 0.42, R = 1.1, lead = 'painted_metal_grey', L = 0.55; for (const s of [-1, 1]) { bx(b, 'concrete_stained', 0.2, k - 0.05, l + 0.4, s * (w / 2 + 0.1), 0, 0); bx(b, 'concrete_stained', w + 0.4, k - 0.05, 0.2, 0, 0, s * (l / 2 + 0.1)); bx(b, lead, 0.3, 0.05, l + 0.5, s * (w / 2 + 0.1), k - 0.05, 0, { tint: L }); bx(b, lead, w + 0.5, 0.05, 0.3, 0, k - 0.05, s * (l / 2 + 0.1), { tint: L }); }
  // each pane twice: a film of soot that takes the night, and an underside that takes the light of the stairwell
  const pane = (a: V3, c: V3, e: V3, f: V3) => { b.quad('glass_dirty#blend', a, c, e, f, { tess: 0.6, tint: 0.5 }); b.quad('glass_dirty#blend#two', c, a, f, e, { tess: 0.6, tint: 1.6 }); };
  pane([-w / 2, k, l / 2], [w / 2, k, l / 2], [0, k + h, R], [0, k + h, R]); pane([w / 2, k, -l / 2], [-w / 2, k, -l / 2], [0, k + h, -R], [0, k + h, -R]); for (const s of [-1, 1]) pane([s * w / 2, k, s * l / 2], [s * w / 2, k, -s * l / 2], [0, k + h, -s * R], [0, k + h, s * R]);
  const bar = (p: V3, q: V3, t: number) => rod(b, lead, p, q, t, { seg: 4, tint: L }); bar([0, k + h, -R], [0, k + h, R], 0.05); for (let i = -2; i <= 2; i++) b.sphere(lead, 0.05, [0, k + h + 0.06, i * 0.5], { seg: 5, rings: 3, tint: L });
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) bar([sx * w / 2, k, sz * l / 2], [0, k + h, sz * R], 0.04); for (let i = -4; i <= 4; i++) bar([sx * w / 2, k, i * 0.45], [0, k + h, i * 0.25], 0.018); for (const q of [0.33, 0.66]) bar([sx * w / 2 * (1 - q), k + h * q, -(l / 2 + (R - l / 2) * q)], [sx * w / 2 * (1 - q), k + h * q, l / 2 + (R - l / 2) * q], 0.014); } for (const sz of [-1, 1]) for (let i = -2; i <= 2; i++) bar([i * 0.52, k, sz * l / 2], [0, k + h, sz * R], 0.016);
  col(b, w + 0.4, k + 0.45, l + 0.4, 0, 0, 0, { surface: 'glass', sight: false }); col(b, w * 0.5, k + h, l * 0.62, 0, 0, 0, { surface: 'glass', sight: false });
});
/** Roofs of the near rows, for outside.ts: here they have a front slope only, and from the embassy's roof one looks at their backs. */
export const CITY: { x: number; w: number; h: number; e: number; zc: number; f: number; g: number }[] = [];
/** London at three in the morning: terraces, stacks and pots, aerials, a few people who cannot sleep. All of it beyond the walls of the level. */
reg('m3_city', (b) => {
  CITY.length = 0; const keep = b.tess; b.tess = 60; const r = rngOf({ seed: 1982 }), dark = (m: Mat, g = 0.05) => m + '#glow' + g;
  const lit = (x: number, y: number, z: number, w: number, h: number, f: number) => { const q = r.next(), m = q < 0.6 ? 'curtain_net#glow0.75' : q < 0.85 ? 'curtain_red#glow0.6' : 'curtain_green#glow0.55'; b.quad(m, [x - f * w / 2, y, z], [x + f * w / 2, y, z], [x + f * w / 2, y + h, z], [x - f * w / 2, y + h, z], { tint: 1.2 }); if (Math.abs(z) > 50) return; bx(b, dark('plastic_white', 0.2), w + 0.1, 0.05, 0.05, x, y - 0.05, z); bx(b, dark('plastic_white', 0.2), 0.03, h, 0.03, x, y, z + f * 0.02); bx(b, dark('plastic_white', 0.2), w, 0.03, 0.03, x, y + h / 2, z + f * 0.02); };
  const stack = (x: number, y: number, z: number, w: number, d: number, h: number, g: number) => { bx(b, dark('brick_b', g), w, h, d, x, y, z); bx(b, dark('brick_b', +(g * 1.3).toFixed(3)), w + 0.16, 0.14, d + 0.16, x, y + h - 0.3, z); const n = Math.max(2, Math.round(Math.max(w, d) / 0.42)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; b.cyl(dark('brick_c', +(g * 1.4).toFixed(3)), 0.12, 0.09, r.range(0.4, 0.75), [x + (w > d ? t * w : 0), y + h + 0.25, z + (w > d ? 0 : t * d)], { seg: Math.abs(z) > 50 ? 3 : 5, caps: false }); } };
  const aerial = (x: number, y: number, z: number, g: number) => { const m = dark(M.steel, g); rod(b, m, [x, y, z], [x, y + 2.2, z], 0.025, { seg: 3 }); const a = 0.7; for (let i = 0; i < 6; i++) rod(b, m, [x + (i - 2.5) * 0.17 - Math.sin(a) * 0.3, y + 2.1, z - 0.3], [x + (i - 2.5) * 0.17 + Math.sin(a) * 0.3, y + 2.1, z + 0.3], 0.014, { seg: 3 }); rod(b, m, [x - 0.55, y + 2.1, z], [x + 0.55, y + 2.1, z], 0.018, { seg: 3 }); };
  /** A terrace along x whose windows face `f` (+1 south, -1 north). */
  const row = (x0: number, x1: number, z: number, top: number, f: number, g: number, odds: number) => { let x = x0; while (x < x1) { const w = r.range(5.4, 7.6), h = top + r.range(-1.1, 1.3), dp = 8, cx = x + w / 2, zc = z - f * dp / 2; bx(b, dark(r.pick(['brick_b', 'brick_c', 'plaster_cracked_c']), g), w - 0.02, h + 6, dp, cx, -6, zc); for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 3; i++) { const wx = x + w * (i + 0.5) / 3, wy = h - 2.3 - fl * 2.9; if (r.chance(odds)) lit(wx, wy, z + f * 0.03, 0.95, 1.5, f); else if (Math.abs(z) < 50) b.quad(dark('glass_dark', 0.08), [wx - f * 0.48, wy, z + f * 0.02], [wx + f * 0.48, wy, z + f * 0.02], [wx + f * 0.48, wy + 1.5, z + f * 0.02], [wx - f * 0.48, wy + 1.5, z + f * 0.02]); }
      const e = h + r.range(1.6, 2.6), sl = dark('roof_slate', g); b.quad(sl, [f > 0 ? x : x + w, h, z], [f > 0 ? x + w : x, h, z], [f > 0 ? x + w : x, e, zc], [f > 0 ? x : x + w, e, zc], { tess: 3 }); if (Math.abs(z) < 30) CITY.push({ x, w, h, e, zc, f, g }); stack(x + w, h, zc + f * r.range(-1.5, 1.5), 0.7, r.range(1.6, 2.8), e - h + r.range(0.6, 1.5), g); if (r.chance(0.55) && Math.abs(z) < 50) aerial(x + w, e + 0.9, zc, 0.1); if (r.chance(0.25)) { bx(b, dark('plastic_white', 0.1), 1.3, 1.2, 0.8, cx, h + 0.35, z - f * 1.4); if (r.chance(0.5)) lit(cx, h + 0.55, z - f * 0.97, 0.9, 0.8, f); } x += w; } };
  row(-52, 84, 47, 11.8, -1, 0.07, 0.1); row(-60, 90, 68, 14, -1, 0.05, 0.1); row(-70, 100, 96, 17, -1, 0.03, 0.12); row(-58, 86, -21, 9.6, 1, 0.05, 0.13); row(-70, 96, -44, 11.4, 1, 0.05, 0.12); row(-80, 110, -74, 14, 1, 0.03, 0.12); row(-60, -13, 14, 9.0, 1, 0.05, 0.05); row(37, 80, 14, 9.4, 1, 0.05, 0.05);
  const block = (x: number, z: number, w: number, d: number, h: number, odds: number) => {
    bx(b, dark('concrete_wall', 0.03), w, h + 8, d, x, -8, z); const f = z < 10 ? 1 : -1, n = Math.floor(w / 3), m = Math.floor(h / 3); for (let i = 0; i < n; i++) for (let j = 3; j < m; j++) if (r.chance(odds)) { const wx = x - w / 2 + (i + 0.5) * w / n, wy = j * 3, zz = z + f * (d / 2 + 0.05); b.quad(r.pick(['curtain_net#glow0.7', 'bed_linen#glow0.6', 'curtain_red#glow0.5']), [wx - f * 0.9, wy, zz], [wx + f * 0.9, wy, zz], [wx + f * 0.9, wy + 1.3, zz], [wx - f * 0.9, wy + 1.3, zz]); } bx(b, 'painted_metal_red#glow1', 0.5, 0.5, 0.5, x, h + 0.4, z); };
  block(-46, -128, 20, 14, 52, 0.16); block(4, -150, 17, 17, 66, 0.15); block(62, -120, 24, 12, 44, 0.18); block(-60, 150, 22, 14, 48, 0.16); block(30, 165, 18, 18, 72, 0.14); block(92, 140, 26, 14, 40, 0.18); block(132, -10, 14, 26, 50, 0.1); block(-118, 30, 14, 24, 46, 0.1);
  bx(b, dark('castle_stone', 0.05), 6, 30, 6, 44, -6, -58); b.cyl(dark('roof_slate', 0.05), 4.2, 0.05, 17, [44, 32.5, -58], { seg: 8 }); // a church
  if (!b.fine) /* flat cards: from the street one looks along them and sees a needle in the sky */ for (const [x, w] of [[7, 9], [17, 7], [25, 9]]) b.quad('light_cone#add#two#glow0.14', [x - w / 2, 19, 26.5], [x + w / 2, 19, 26.5], [x + w * 0.22, 6, 26.5], [x - w * 0.22, 6, 26.5], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); // floodlights over the edge of the parapet
  b.tess = keep;
});
/** Wooden service shelves. o.kind 'crockery' | 'linen' | 'tins', o.w, o.h, against a wall. */
reg('m3_shelf', (b, o = {}) => {
  const w = o.w ?? 1.0, h = o.h ?? 2.0, d = 0.38, r = rngOf(o, 5), n = 5, m = 'castle_wood_b'; for (const s of [-1, 1]) bx(b, m, 0.03, h, d, s * (w / 2 - 0.015), 0, 0); bx(b, m, w, h, 0.015, 0, 0, -d / 2 + 0.008, { tint: 0.7 });
  for (let i = 0; i < n; i++) { const y = 0.08 + i * (h - 0.12) / (n - 1); bx(b, m, w - 0.06, 0.028, d, 0, y, 0); if (i === n - 1) continue; const t = y + 0.028; let x = -w / 2 + 0.06; while (x < w / 2 - 0.16) {
    if (o.kind === 'linen') { const k = r.range(0.24, 0.34), c = r.int(2, 5); for (let q = 0; q < c; q++) b.box(r.pick(['bed_linen', 'bed_linen', 'banquet_cloth', 'wool_olive']), [k - 0.02, 0.055, 0.31], [x + k / 2 + r.range(-0.008, 0.008), t + 0.029 + q * 0.057, r.range(-0.01, 0.015)], { rot: [0, r.range(-0.03, 0.03), 0], tint: r.range(0.85, 1.15), tess: 9 }); x += k + 0.015; }
    else if (o.kind === 'tins') { const k = r.range(0.07, 0.11), c = r.int(1, 3), mt = r.pick(['galvanised', 'painted_metal_red', 'painted_metal_green', 'painted_metal_yellow', 'cardboard']); cy(b, mt, k / 2, k / 2, 0.112 * c, x + k / 2, t, 0.05, { seg: 7 }); x += k + 0.012; }
    else { const k = r.next(); if (k < 0.45) { const c = r.int(4, 12); b.lathe('plastic_white#spec0.4', [[0.07, 0], [0.12, 0.02 + c * 0.012], [0.0001, 0.03 + c * 0.012]], [x + 0.12, t, 0.02], { seg: 8, tess: 9 }); x += 0.26; } else if (k < 0.8) { b.lathe('plastic_white#spec0.4', [[0.024, 0], [0.042, 0.06], [0.028, 0.02]], [x + 0.05, t, 0.04], { seg: 6, tess: 9 }); x += 0.105; } else { b.lathe('plastic_white#spec0.4', [[0.05, 0], [0.085, 0.05], [0.07, 0.13], [0.04, 0.16], [0.05, 0.19]], [x + 0.09, t, 0], { seg: 8, tess: 9 }); x += 0.2; } }
    if (r.chance(0.12)) x += 0.12; } }
  col(b, w, h, d, 0, 0, 0, { surface: 'wood' });
});
/** Blue lamp for a car roof: only seen when it catches its own flash. */
reg('m3_beacon', (b) => { bx(b, M.white, 0.9, 0.05, 0.16, 0, 0, 0); for (const s of [-1, 1]) b.lathe('painted_metal_blue#glow0.9#spec0.6', [[0.075, 0], [0.075, 0.09], [0.05, 0.13], [0.0001, 0.14]], [s * 0.34, 0.05, 0], { seg: 10 }); });
reg('m3_bedroll', (b, o = {}) => { const r = rngOf(o); b.box(o.mat ?? 'wool_olive', [0.75, 0.07, 1.85], [0, 0.035, 0], { bevel: 0.03, tess: 0.4 }); b.box(o.mat2 ?? 'bed_linen', [0.5, 0.1, 0.32], [r.range(-0.05, 0.05), 0.11, -0.72], { bevel: 0.04, rot: [0, r.range(-0.2, 0.2), 0] }); b.box(o.mat ?? 'canvas_olive', [0.7, 0.06, 0.7], [0.06, 0.09, 0.4], { bevel: 0.025, rot: [0.03, r.range(-0.5, 0.5), 0] }); });
/** Plain table without drawers: you can see and shoot under the top. */
reg('m3_table', (b, o = {}) => { const w = o.w ?? 1.5, d = o.d ?? 0.8, h = o.h ?? 0.74, m = o.mat ?? 'desk_wood'; bx(b, m, w, 0.035, d, 0, h - 0.035, 0, { bevel: 0.006 }); bx(b, m, w - 0.12, 0.09, d - 0.12, 0, h - 0.125, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) bx(b, m, 0.055, h - 0.035, 0.055, x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06)); col(b, w, 0.05, d, 0, h - 0.05, 0, { sight: false }); col(b, w - 0.2, h - 0.1, d - 0.2, 0, 0, 0, { sight: false, bullet: false }); });
/** Bentwood chair; `o.down` lies on its side. */
reg('m3_chair', (b, o = {}) => {
  const go = () => { const m = o.mat ?? 'desk_wood_b'; bx(b, o.seat ?? m, 0.42, 0.035, 0.42, 0, 0.43, 0, { bevel: 0.01 }); for (const x of [-1, 1]) { rod(b, m, [x * 0.17, 0.43, 0.17], [x * 0.19, 0, 0.19], 0.017, { seg: 5 }); b.tube(m, [[x * 0.19, 0, -0.21], [x * 0.17, 0.43, -0.18], [x * 0.17, 0.72, -0.21], [x * 0.14, 0.9, -0.25]], 0.017, { seg: 5 }); } for (const y of [0.88, 0.74, 0.62]) bx(b, m, 0.31, 0.055, 0.016, 0, y, -0.24 + (0.88 - y) * 0.12); for (const z of [-1, 1]) rod(b, m, [-0.18, 0.2, z * 0.18], [0.18, 0.2, z * 0.18], 0.01, { seg: 4 }); };
  if (o.down) b.at([0, 0.2, 0], [0, 0, Math.PI / 2 - 0.08], go); else go(); if (!o.nocol) col(b, 0.42, o.down ? 0.4 : 0.46, 0.42, 0, 0, 0, { sight: false, bullet: false });
});

/** The stairwell's light in the soot of the skylight, seen from the roof only. o.on */
reg('m3_skyglow', (b, o = {}) => {
  const w = 2.9, l = 3.9, k = 0.4, h = 0.96, R = 1.05, m = o.on === false ? 'glass_dirty#glow0.03' : 'glass_dirty#glow0.62', t: V3 = [0, 0, 0]; void t;
  const q = (a: V3, c: V3, e: V3, f: V3) => b.quad(m, a, c, e, f, { tess: 0.8, tint: 1.15 }), y = k + h;
  q([-w / 2, k, l / 2], [w / 2, k, l / 2], [0.01, y, R], [-0.01, y, R]); q([w / 2, k, -l / 2], [-w / 2, k, -l / 2], [-0.01, y, -R], [0.01, y, -R]); q([w / 2, k, l / 2], [w / 2, k, -l / 2], [0, y, -R], [0, y, R]); q([-w / 2, k, -l / 2], [-w / 2, k, l / 2], [0, y, R], [0, y, -R]);
});
/** Pilaster with a gilt capital. o.h height, o.w */
reg('m3_pilaster', (b, o = {}) => {
  const h = o.h ?? 6.8, w = o.w ?? 0.46, m = 'plastic_white', g = 'gold_frame'; bx(b, m, w + 0.12, 0.42, 0.17, 0, 0, 0.085, { bevel: 0.015 }); bx(b, m, w, h - 0.9, 0.1, 0, 0.42, 0.05); for (const x of [-1, 0, 1]) bx(b, m, 0.05, h - 1.25, 0.02, x * w * 0.29, 0.6, 0.11, { tint: 1.1 });
  bx(b, g, w + 0.05, 0.06, 0.14, 0, h - 0.5, 0.07); b.quad(g, [-w / 2, h - 0.44, 0.1], [w / 2, h - 0.44, 0.1], [w / 2 + 0.07, h - 0.14, 0.2], [-w / 2 - 0.07, h - 0.14, 0.2]); for (const s of [-1, 1]) b.cyl(g, 0.075, 0.075, 0.12, [s * (w / 2 + 0.01), h - 0.2, 0.12], { rot: [Math.PI / 2, 0, 0], seg: 8 }); bx(b, m, w + 0.2, 0.14, 0.24, 0, h - 0.14, 0.12);
});
/** Furniture under a dust sheet. o.kind 'sofa' | 'table' | 'chair' */
reg('m3_sheet', (b, o = {}) => {
  const r = rngOf(o, 4), m = 'bed_linen', K = o.kind ?? 'sofa', [w, d, h, back] = K === 'sofa' ? [1.9, 0.85, 0.5, 0.45] : K === 'table' ? [1.6, 0.9, 0.78, 0] : [0.75, 0.75, 0.5, 0.5];
  const n = 14, ring = (y: number, k: number, j: number): V3[] => Array.from({ length: n * 2 }, (_, i) => { const e = i / (n * 2) * Math.PI * 2, c = Math.cos(e), q = Math.sin(e), f = 1 / Math.max(Math.abs(c), Math.abs(q)) * 0.93 + 0.07; return [c * f * w / 2 * k + (i % 2 ? j : -j) * c, y, q * f * d / 2 * k + (i % 2 ? j : -j) * q] as V3; });
  const lo = ring(0.01, 1.1, 0.014), hi = ring(h, 0.97, 0.004); for (const p of lo) { p[0] += r.range(-0.03, 0.03); p[2] += r.range(-0.03, 0.03); } if (back) for (const p of hi) if (p[2] < -d * 0.2) p[1] = h + back + r.range(-0.03, 0.02);
  for (let i = 0; i < n * 2; i++) { const j = (i + 1) % (n * 2); b.quad(m, lo[j], lo[i], hi[i], hi[j], { tint: i % 2 ? 0.98 : 1.02, tess: 9 }); const c: V3 = [0, h - 0.03, back ? d * 0.12 : 0]; b.tri(m, c, hi[j], hi[i], { tint: 1 }); }
  col(b, w, h + back * 0.4, d, 0, 0, 0, { surface: 'carpet' });
});

/** Panelling for the side of the stairs, along +x from the foot, facing +z. Origin on the floor. */
reg('m3_stairpanel', (b, o = {}) => {
  const F = o.flip ? -1 : 1, m = 'desk_wood_b', run = o.run ?? 7.5, rise = o.rise ?? 4.4, n = 6, k = rise / run, st = 0.12, bw = run / n, box = (w: number, h: number, x: number, y: number, z = 0.03, t = 1) => b.box(m, [w, h, z], [x * F, y, z / 2], { tint: t, tess: 1.2 });
  box(run, 0.24, run / 2, 0.12, 0.06, 0.8); for (let i = 1; i <= n; i++) { const x = i * bw, top = Math.min(rise, (x - st) * k - 0.12); if (top > 0.4) box(st, top - 0.24, x - st / 2, 0.24 + (top - 0.24) / 2, 0.045, 1.1); }
  for (const y of [1.0, 2.15, 3.3]) { const x0 = (y + 0.25) / k; if (x0 < run) box(run - x0, 0.11, (x0 + run) / 2, y, 0.045, 1.1); }
  for (let i = 1; i < n; i++) for (const [y0, y1] of [[0.24, 0.945], [1.055, 2.095], [2.205, 3.245]] as const) { const x0 = i * bw, x1 = x0 + bw - st; if ((x0 + 0.1) * k - 0.2 < y1) continue; b.box(m, [x1 - x0 - 0.2, y1 - y0 - 0.2, 0.028], [(x0 + x1) / 2 * F, (y0 + y1) / 2, 0.014], { tint: 0.9, bevel: 0.012, tess: 9 }); }
  const L = Math.hypot(run, rise), a = Math.atan2(rise, run); b.box(m, [L, 0.2, 0.05], [run / 2 * F, rise / 2 - 0.05, 0.025], { rot: [0, 0, a * F], tint: 1.15, tess: 1.2 });
});
