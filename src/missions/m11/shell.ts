/** What the body is made of, seen from inside: ribs every half metre, stringers, padded blankets laced between them, cables on the left and pipes on the right, the floor with its rollers, rings and balls. Drawing only; nothing here collides. */
import type { LevelBuilder } from '../../world/builder';
import type { Mat, MeshBuilder, V3 } from '../../core/mesh';
import { props } from '../../props/index';
import { BOX, CLOTH, DECK, FLIGHT, CREW, GRILLES, HOLD, KEEL, LEAN, LOCK, LOUVRES, MD, RAMP, RD, SOCKETS, SPINE, TAIL, TANK, TUNNEL, WELL } from './plan';

export const RIB: Mat = 'm11_rib', STRINGER: Mat = 'm11_stringer', QUILT: Mat = 'm11_quilt', STEEL: Mat = 'galvanised', DARK: Mat = 'hull_black';
type P2 = [number, number];
/** A strip that runs along x between two points of the section, both faces of no interest: only the one towards the middle is drawn. */
/** One strip of a quilted pad: cell `c`, `r` of the texture, from `t0` to `t1` of the height of the pad. Every pad in the aircraft is another one. */
const pad = (d: MeshBuilder, x0: number, x1: number, s: number, [z0, y0]: P2, [z1, y1]: P2, tint: number, c: number, r: number, t0: number, t1: number) => { const p: V3[] = [[x0, y0, s * z0], [x1, y0, s * z0], [x1, y1, s * z1], [x0, y1, s * z1]], u0 = c / 4, u1 = u0 + (x1 - x0) / 2, v0 = (r + t0) / 4, v1 = (r + t1) / 4; if (s < 0) d.quad(QUILT, p[0], p[1], p[2], p[3], { tint, tess: 1.2, uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] }); else d.quad(QUILT, p[1], p[0], p[3], p[2], { tint, tess: 1.2, uv: [[u1, v0], [u0, v0], [u0, v1], [u1, v1]] }); };
const strip = (d: MeshBuilder, m: Mat, x0: number, x1: number, s: number, [z0, y0]: P2, [z1, y1]: P2, tint = 1, tess = 1.2) => { const p: V3[] = [[x0, y0, s * z0], [x1, y0, s * z0], [x1, y1, s * z1], [x0, y1, s * z1]]; if (s < 0) d.quad(m, p[0], p[1], p[2], p[3], { tint, tess }); else d.quad(m, p[1], p[0], p[3], p[2], { tint, tess }); };
/** One rib: a band `deep` in front of the wall that follows its section, `w` wide. */
function rib(d: MeshBuilder, m: Mat, x: number, wall: P2[], deep: number, w: number, tint = 1, sides = [-1, 1]) {
  const n = wall.map((p, i) => { const a = wall[Math.max(0, i - 1)], b = wall[Math.min(wall.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * deep, p[1] + (b[0] - a[0]) / L * deep] as P2; });
  /* a lane of the texture as wide as the rib, rivets in its middle; it runs on along the bends */ const c = Math.abs(Math.round(x * 2)) % 16, u0 = c / 16, u1 = u0 + 1 / 16; let v = 0;
  for (const s of sides) { v = 0; for (let i = 0; i < wall.length - 1; i++) { const L = Math.hypot(n[i + 1][0] - n[i][0], n[i + 1][1] - n[i][1]), X0 = x - w / 2, X1 = x + w / 2, f: V3[] = [[X0, n[i][1], s * n[i][0]], [X1, n[i][1], s * n[i][0]], [X1, n[i + 1][1], s * n[i + 1][0]], [X0, n[i + 1][1], s * n[i + 1][0]]], uv: [number, number][] = [[u0, v], [u1, v], [u1, v + L], [u0, v + L]]; if (s < 0) d.quad(m, f[0], f[1], f[2], f[3], { tint, tess: 0.3, uv: [uv[0], uv[1], uv[2], uv[3]] }); else d.quad(m, f[1], f[0], f[3], f[2], { tint, tess: 0.3, uv: [uv[1], uv[0], uv[3], uv[2]] });
    for (const e of [-1, 1]) { const X = x + e * w / 2, q: V3[] = [[X, wall[i][1], s * wall[i][0]], [X, n[i][1], s * n[i][0]], [X, n[i + 1][1], s * n[i + 1][0]], [X, wall[i + 1][1], s * wall[i + 1][0]]], t: [number, number][] = [[u0, v], [u1, v], [u1, v + L], [u0, v + L]]; if (e * s < 0) { q.reverse(); t.reverse(); } d.quad(m, q[0], q[1], q[2], q[3], { tint: tint * 0.8, tess: 0.3, uv: t as never }); } v += L; } }
}
const SECTION: P2[] = [[HOLD.z, 0.02], [HOLD.z, LEAN.y0], [LEAN.z1, HOLD.y - 0.01]], LOW = (top: number): P2[] => [[HOLD.z, 0.02], [HOLD.z, top]];

export function shell(b: LevelBuilder) {
  const d = b.detail; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, socket = (x: number, s: number) => Object.values(SOCKETS).some((p) => Math.abs(p[0] - x) < 0.3 && Math.sign(p[2]) === s);
  // walls of the bay, bay by bay between the ribs
  for (const [x0, x1, kind] of [[HOLD.x0, SPINE.x0, 'low'], [SPINE.x0, BOX.x0, 'full'], [BOX.x0, BOX.x1, 'wing'], [MD.x + 0.11, HOLD.x1, 'full'], [TAIL.x0, TAIL.x1, 'bare']] as [number, number, string][]) {
    const wall = kind === 'low' ? LOW(DECK.under) : kind === 'wing' ? LOW(BOX.y0) : SECTION, xs: number[] = []; for (let x = Math.ceil(x0 * 2 + 0.2) / 2; x < x1 - 0.08; x += 0.5) xs.push(x);
    for (const x of xs) rib(d, RIB, x, wall, 0.1, x % 1 ? 0.05 : 0.07, x % 1 ? 0.9 : 1.05, kind === 'low' && x < LOCK.door + 0.1 ? [1] : [-1, 1]);
    for (let i = 0; i <= xs.length; i++) {
      const a = (i ? xs[i - 1] : x0) + 0.035, e = (i < xs.length ? xs[i] : x1) - 0.035; if (e - a < 0.1) continue; const m = (a + e) / 2;
      for (const s of [-1, 1]) {
        if (kind === 'low' && s < 0 && m < LOCK.door + 0.06) continue;
        /* stringers low down, a scratched kick plate */ for (const y of [0.58, 0.78, 0.98]) d.box(STRINGER, [e - a, 0.03, 0.035], [m, y, s * (HOLD.z - 0.018)], { tess: 2, tint: 0.85, skip: s < 0 ? 'nz' : 'pz' }); strip(d, 'm7_alu', a, e, s, [HOLD.z - 0.02, 0.02], [HOLD.z - 0.02, 0.4], 0.62);
        if (kind === 'bare' || socket(m, s)) { for (let y = 1.3; y < 2.9; y += 0.32) d.box(STRINGER, [e - a, 0.03, 0.035], [m, y, s * (HOLD.z - 0.018)], { tess: 2, tint: 0.85, skip: s < 0 ? 'nz' : 'pz' }); continue; }
        /* a quilt in three pads, thicker in the middle than at the stitches; some hang, one or two are gone */ const top = kind === 'low' ? DECK.under - 0.03 : kind === 'wing' ? BOX.y0 - 0.03 : LEAN.y0, n = kind === 'low' ? 3 : 4, tone = 0.98 + rnd() * 0.22, gone = rnd() < 0.05;
        for (let k = 0; k < n; k++) { if (gone && k === 1) continue; const y0 = 1.12 + (top - 1.12) * k / n, y1 = 1.12 + (top - 1.12) * (k + 1) / n, z0 = HOLD.z - 0.02, z1 = HOLD.z - 0.062, ym = (y0 + y1) / 2; const H = y1 - y0, c = (i + (s > 0 ? 2 : 0)) % 4, w = rnd(), row = Math.min(Math.abs(m - MD.x), Math.abs(m - RD.x), Math.abs(m - LOCK.door)) < 1 && w < 0.3 ? 3 : w < 0.12 ? 2 : (i + k) % 2; pad(d, a, e, s, [z0, y0], [z1, y0 + 0.07], tone * 0.8, c, row, 0, 0.07 / H); pad(d, a, e, s, [z1, y0 + 0.07], [z1 - 0.008, ym], tone, c, row, 0.07 / H, 0.5); pad(d, a, e, s, [z1 - 0.008, ym], [z1, y1 - 0.07], tone, c, row, 0.5, 1 - 0.07 / H); pad(d, a, e, s, [z1, y1 - 0.07], [z0, y1], tone * 0.9, c, row, 1 - 0.07 / H, 1); }
        if (kind === 'full') { const u = (t: number, o: number): P2 => [HOLD.z + (LEAN.z1 - HOLD.z) * t - o * 0.868, LEAN.y0 + (HOLD.y - LEAN.y0) * t - o * 0.496]; for (const [p, q] of [[0.02, 0.5], [0.5, 0.98]]) { const c = (i + (p > 0.3 ? 1 : 3)) % 4, row = i % 7 === 3 ? 2 : i % 2; pad(d, a, e, s, u(p, 0.01), u(p + 0.08, 0.05), tone * 0.75, c, row, 0, 0.17); pad(d, a, e, s, u(p + 0.08, 0.05), u(q - 0.08, 0.05), tone * 0.92, c, row, 0.17, 0.83); pad(d, a, e, s, u(q - 0.08, 0.05), u(q, 0.01), tone * 0.7, c, row, 0.83, 1); } }
      }
    }
    // cables left, pipes right, under the ceiling; at the wing they go down round it
    if (kind === 'low') continue; const y = kind === 'wing' ? 2.86 : 3.42, z = kind === 'wing' ? 1.93 : 1.62;
    for (let k = 0; k < 3; k++) { const o = k * 0.085; d.box('cable_bundle', [x1 - x0, 0.07, 0.07], [(x0 + x1) / 2, y - o * 0.9 + 0.1, -(z + o * 0.6)], { tess: 1.6 }); d.tube(k === 1 ? 'painted_metal_red' : k ? 'painted_metal_yellow' : STEEL, [[x0, y - o + 0.1, z + o * 0.6], [x1, y - o + 0.1, z + o * 0.6]], 0.03, { seg: 6 }); }
    for (const x of xs.filter((_, i) => i % 2 === 0)) for (const s of [-1, 1]) d.box(DARK, [0.03, 0.28, 0.06], [x, y + 0.02, s * (z + 0.1)], { tess: 9, rot: [s * 0.5, 0, 0] });
  }
  for (const x of [BOX.x0 - 0.06, MD.x - 0.2]) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const m = s < 0 ? 'cable_bundle' : k === 1 ? 'painted_metal_red' : k ? 'painted_metal_yellow' : STEEL; if (x < MD.x - 1) d.box(m, [0.07, 0.66, 0.06], [x, 3.2 - k * 0.07, s * (1.7 + k * 0.1)], { tess: 2, rot: [s * -0.45, 0, 0] }); }
  // the front face of the wing box, riveted, with its warning; and its edge beam
  d.box(STEEL, [0.06, 0.12, 4.1], [BOX.x0 - 0.03, BOX.y0 + 0.05, 0], { tess: 1.6 }); d.box('warning_stripe', [0.012, 0.1, 4.0], [BOX.x0 - 0.066, BOX.y0 + 0.05, 0], { tess: 9 });

  // bulkheads: stiffeners, the frame of each door and the pocket it folds into
  for (const [x, faces, top] of [[MD.x, [MD.x - 0.11, MD.x + 0.11], MD.h], [RD.x, [RD.x - 0.11, RD.x + 0.11], RD.h]] as [number, number[], number][]) {
    for (const [i, f] of faces.entries()) { const s = i ? 1 : -1, low = x === MD.x && !i ? BOX.y0 : HOLD.y; for (const z of [-1.56, 1.56]) d.box(STEEL, [0.05, top + 0.1, 0.12], [f + s * 0.02, (top + 0.1) / 2, z], { tess: 1.2 }); d.box(STEEL, [0.05, low - top, 3.24], [f + s * 0.02, (low + top) / 2, 0], { tess: 1.2, tint: 0.9 }); d.box('warning_stripe', [0.012, 0.09, 3.0], [f + s * 0.05, top + 0.06, 0], { tess: 9 }); for (const z of [-1.44, 1.44]) for (let y = 0.1; y < top; y += 0.35) d.box(DARK, [0.02, 0.04, 0.04], [f + s * 0.048, y, z * 1.085], { tess: 9 }); }
  }

  // floor: four roller tracks, rings, the mat of balls, frame numbers are painted by room.ts
  const hole = (x: number, z: number) => GRILLES.some(([, gx, gz]) => Math.abs(gx - x) < 0.62 && Math.abs(gz - z) < 0.6), F = d;
  for (const z of [-0.85, -0.35, 0.35, 0.85]) for (const [a, e] of [[HOLD.x0 + 0.3, MD.x - 0.15], [MD.x + 0.15, 28.7], [TAIL.x0 + 0.05, RAMP.x0 - 0.06], [RAMP.x0 + 0.06, TAIL.x1 - 0.3]]) {
    let from = a; const put = (p: number, q: number) => { if (q - p < 0.3) return; const n = Math.max(1, Math.round(q - p)), w = (q - p) / n; for (let i = 0; i < n; i++) { F.push([p + (i + 0.5) * w, 0, z], [0, 0, 0], [w, 1, 1]); props.m11_track(F, {}); F.pop(); } };
    for (let x = a; x <= e; x += 0.05) if (hole(x, z)) { put(from, x - 0.02); while (x <= e && hole(x, z)) x += 0.05; from = x; } put(from, e);
  }
  for (let x = HOLD.x0 + 0.5; x < TAIL.x1 - 0.4; x += 0.5) for (const z of [-1.3, 1.3]) { if (hole(x, z) || Math.abs(x - MD.x) < 0.3 || Math.abs(x - RD.x) < 0.3 || (z < 0 && x < LOCK.door + 0.2)) continue; b.prop('m11_ring', x, 0, z, z > 0 ? 90 : -90, { noshadow: true }); }
  /* the mat of balls, tile by tile */ for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) b.prop('m11_balls', 28.95 + i * 0.5, 0, -0.75 + k * 0.5, 0, { noshadow: true });
  /* plywood along both walkways, from the bulkhead aft of the stair to the rear door: sheets of two metres, two kinds in turn, their worn middle where people walk. It ends at the grille on the right */
  { const A = GRILLES.find(([id]) => id === 'g_aft')!; for (const z of [-1.55, 1.55]) for (const [a, e] of [[SPINE.x0 + 0.1, MD.x - 0.25], ...(z < 0 ? [[MD.x + 0.25, RD.x - 0.25]] : [[MD.x + 0.25, A[1] - 0.52], [A[1] + 0.52, RD.x - 0.25]])]) for (let x = a, i = z < 0 ? 0 : 1; x < e - 0.05; x += 2, i++) { const x1 = Math.min(e, x + 2), v = i % 2 ? 0.5 : 0, u = (x1 - x) / 2; F.quad('m11_ply', [x, 0.012, z + 0.43], [x1, 0.012, z + 0.43], [x1, 0.012, z - 0.43], [x, 0.012, z - 0.43], { tess: 0.7, uv: [[0, v], [u, v], [u, v + 0.43], [0, v + 0.43]] }); } }
  /* walkways marked with a yellow line */ for (const z of [-1.08, 1.08]) for (const [a, e] of [[SPINE.x0, MD.x - 0.15], ...(z < 0 ? [[TAIL.x0 + 0.05, 34.08], [35.12, TAIL.x1 - 0.2]] : [[TAIL.x0 + 0.05, TAIL.x1 - 0.2]])]) F.box('painted_metal_yellow', [e - a, 0.006, 0.05], [(a + e) / 2, 0.005, z], { tess: 2, skip: 'ny' });

  // the cloths beside the loads: laced to a wire, a hem of webbing
  for (const [x, a, z] of CLOTH) for (const s of [-1, 1]) { const m = s * (a + z) / 2, w = z - a; d.box('m11_tarp_grey', [0.012, 2.5, w], [x, 1.84, m], { tess: 0.5 }); for (const e of [-1, 1]) d.quad('m11_tarp_hem#blend', ...(e < 0 ? [[x - 0.011, 0.6, m - w / 2], [x - 0.011, 0.6, m + w / 2], [x - 0.011, 0.7, m + w / 2], [x - 0.011, 0.7, m - w / 2]] : [[x + 0.011, 0.6, m + w / 2], [x + 0.011, 0.6, m - w / 2], [x + 0.011, 0.7, m - w / 2], [x + 0.011, 0.7, m + w / 2]]) as [V3, V3, V3, V3], { tess: 1, uv: [[0, 0], [w / 2, 0], [w / 2, 1], [0, 1]] }); d.box('webbing', [0.02, 0.06, w], [x, 3.08, m], { tess: 9 }); d.box('webbing', [0.02, 0.06, w], [x, 0.6, m], { tess: 9 }); for (const q of [a + 0.06, z - 0.06]) d.tube(DARK, [[x, 3.1, s * q], [x, HOLD.y, s * q]], 0.006, { seg: 4 }); }

  // the crawl above: frames, control rods that run its whole length, the box where the lamp of the ramp has its fuse
  for (let x = 13.5; x < SPINE.x1; x += 0.5) { const over = x > SPINE.rise - 0.05 && x < SPINE.fall + 0.05; if (over || LOUVRES.some(([, l]) => Math.abs(l - x) < 0.42)) continue; for (const s of [-1, 1]) d.box(RIB, [0.04, SPINE.top - SPINE.y, 0.03], [x, (SPINE.top + SPINE.y) / 2, s * (SPINE.z - 0.015)], { tess: 1 }); d.box(RIB, [0.04, 0.03, SPINE.z * 2], [x, SPINE.top - 0.015, 0], { tess: 1 }); }
  for (const [z, m] of [[-0.39, STEEL], [-0.33, 'painted_metal_red'], [0.39, STEEL]] as [number, Mat][]) d.tube(m, [[C0(), SPINE.top - 0.1, z], [SPINE.rise - 0.2, SPINE.top - 0.1, z], [SPINE.rise + 0.3, SPINE.high - 0.05, z], [SPINE.fall - 0.3, SPINE.high - 0.05, z], [SPINE.fall + 0.2, SPINE.top - 0.1, z], [SPINE.x1, SPINE.top - 0.1, z]], 0.014, { seg: 5 });
  d.box('electrical_panel', [0.42, 0.42, 0.08], [22.7, 4.15, SPINE.z - 0.05], { uv: 'fit', tess: 9 });

  // the stair: a yellow nose on every step, a rail on each side, a kicked and painted lower wall
  { const L = LOCK, n = 20, run = (L.foot - L.top) / n, up = DECK.y / n, cz = (L.z0 + L.z1) / 2 + 0.05, w = L.z1 - L.z0 - 0.12, a = Math.atan2(DECK.y, L.foot - L.top), len = Math.hypot(DECK.y, L.foot - L.top);
    for (let i = 0; i < n; i++) d.box('rig_yellow', [0.03, 0.012, w], [L.foot - i * run - 0.012, (i + 1) * up + 0.004, cz], { tess: 9 });
    for (const [z, k] of [[L.z1 - 0.045, 1], [L.z0 + 0.05, 1]]) { d.cyl(STEEL, 0.018, 0.018, len - 0.3, [(L.foot + L.top) / 2, DECK.y / 2 + 0.92 * k, z], { rot: [0, 0, Math.PI / 2 - a], seg: 7 }); for (const f of [0.12, 0.5, 0.86]) d.box(DARK, [0.03, 0.03, 0.05], [L.foot - f * (L.foot - L.top), f * DECK.y + 0.89, z + (z < -1.5 ? -0.02 : 0.02)], { tess: 9 }); } }
  /* on its walls: the plate with the rule, a fire axe, two rolled hoses, and the needle of the lock */
  { const L = LOCK, zi = L.z1 - 0.012, zo = L.z0 + 0.012; for (const x of [9.0, 9.75, 10.5]) d.box(RIB, [0.05, DECK.top - 0.2 - (L.foot - x) / 1.04, 0.05], [x, (DECK.top - 0.2 + (L.foot - x) / 1.04) / 2, zi - 0.012], { tess: 1 });
    d.box('m7_alu', [0.62, 0.34, 0.012], [10.13, 2.35, zi - 0.004], { tess: 9, tint: 0.9 }); d.box('painted_metal_red', [0.62, 0.05, 0.016], [10.13, 2.5, zi - 0.005], { tess: 9 });
    /* axe */ d.box('desk_wood', [0.62, 0.035, 0.025], [9.4, 2.95, zi - 0.05], { tess: 9, rot: [0, 0, -0.77] }); d.box('painted_metal_red', [0.07, 0.2, 0.02], [9.17, 3.17, zi - 0.05], { tess: 9, rot: [0, 0, -0.77] }); d.box(STEEL, [0.05, 0.08, 0.012], [9.1, 3.1, zi - 0.05], { tess: 9, rot: [0, 0, -0.77] }); for (const q of [-0.18, 0.16]) d.box(DARK, [0.04, 0.07, 0.06], [9.4 + q, 2.95 - q, zi - 0.035], { tess: 9 });
    /* hoses */ for (const [x, y, m] of [[10.6, 1.75, 'hull_black'], [8.9, 3.45, 'painted_metal_green']] as [number, number, Mat][]) { for (let k = 0; k < 3; k++) { const p: V3[] = []; for (let a = 0; a <= 12; a++) p.push([x + Math.cos(a * Math.PI / 6) * (0.17 - k * 0.035), y + Math.sin(a * Math.PI / 6) * (0.17 - k * 0.035), zo + 0.03 + k * 0.012]); d.tube(m, p, 0.016, { seg: 5 }); } d.box(DARK, [0.05, 0.05, 0.08], [x, y + 0.13, zo + 0.04], { tess: 9 }); }
  }
  // the crawl below: ribs come from the duct; the tank with its straps and its valve
  { const T = TANK, x = (T.x0 + T.x1) / 2, y = KEEL.y; /* its own paint: the faces of the crawl round it are tin */ const zm = (T.z0 + 0.5) / 2; for (const e of [T.x0 - 0.006, T.x1 + 0.006]) { d.box('rig_blue', [0.012, 0.98, 0.5 - T.z0], [e, y + 0.49, zm], { tess: 0.5 }); for (const v of [0.12, 0.86]) d.box(DARK, [0.03, 0.05, 0.5 - T.z0], [e, y + v, zm], { tess: 9 }); d.box('rig_yellow', [0.02, 0.1, 0.5 - T.z0], [e, y + 0.62, zm], { tess: 9 }); } d.box('rig_blue', [T.x1 - T.x0, 0.98, 0.012], [x, y + 0.49, T.z0 - 0.006], { tess: 0.5 }); for (const e of [T.x0 + 0.25, T.x1 - 0.25]) d.box(DARK, [0.06, 1.0, 0.02], [e, y + 0.5, T.z0 - 0.012], { tess: 9 }); d.cyl('brass#spec0.4', 0.035, 0.035, 0.12, [x, y + 0.25, T.z0 - 0.06], { rot: [Math.PI / 2, 0, 0], seg: 8 }); d.box('painted_metal_red', [0.16, 0.02, 0.02], [x, y + 0.25, T.z0 - 0.13], { tess: 9 }); }
  // wells: ribs and a dim edge where the doors meet
  for (const s of [-1, 1]) { for (let x = WELL.x0 + 0.5; x < WELL.x1; x += 0.5) { if (Math.abs(x - TUNNEL) > 0.55) d.box(RIB, [0.05, WELL.y1 - WELL.y0, 0.06], [x, (WELL.y0 + WELL.y1) / 2, s * (WELL.z0 + 0.03)], { tess: 1 }); d.box(RIB, [0.05, WELL.y1 - WELL.y0, 0.06], [x, (WELL.y0 + WELL.y1) / 2, s * (WELL.z1 - 0.03)], { tess: 1 }); d.box(RIB, [0.05, 0.06, WELL.z1 - WELL.z0], [x, WELL.y1 - 0.03, s * (WELL.z0 + WELL.z1) / 2], { tess: 1 }); } d.box('hull_black', [WELL.x1 - WELL.x0 - 0.1, 0.006, 0.03], [(WELL.x0 + WELL.x1) / 2, WELL.y0 + 0.004, s * 2.9], { tess: 2 }); }
  // upper deck: ribs under thin panels, only their edges show
  for (const [x0, x1, m] of [[FLIGHT.x0, FLIGHT.x1, 'galvanised'], [CREW.x0, CREW.x1, 'plastic_white']] as [number, number, Mat][]) for (let x = Math.ceil(x0) + 0.0; x < x1; x += 1) { const w = DECK.lobe; for (const s of [-1, 1]) { if (s < 0 && x > LOCK.x0 && x < LOCK.slab + 0.1 && x0 === CREW.x0) continue; if (s > 0 && x > 11.9) continue; for (let i = 0; i < 2; i++) strip(d, m, x - 0.03, x + 0.03, s, [w[i][0] - 0.012, w[i][1] - 0.012], [w[i + 1][0] - 0.012, w[i + 1][1] - 0.012], 0.8); d.box(m, [0.06, 1.0, 0.012], [x, 3.0, s * (DECK.z - 0.007)], { tess: 2, tint: 0.8 }); } }
}
const C0 = () => CREW.x1 + 0.05;
