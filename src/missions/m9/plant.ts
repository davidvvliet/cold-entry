/** The machine rooms from inside: frames on the plating, deck beams overhead, pipe runs with valves and gauges, conduits and boxes, drains. Picture only, never deeper than 12 cm below head height. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { A } from './plan';
import { GAL, GY, INNER, LOW, PAINT, PIPE, RED, Y, beam, line } from './kit';

type Gap = [number, number, number?, number?];
/** Walls of a room: gaps are from, to and (if not to the ceiling) the heights between which nothing may hang. */
interface Bay { x0: number; z0: number; x1: number; z1: number; top: number; n?: Gap[]; s?: Gap[]; w?: Gap[]; e?: Gap[]; skip?: string; beams: 'x' | 'z'; step?: number }
const ROOMS: Bay[] = [
  { x0: 8, z0: 1, x1: 20, z1: 7, top: 14.8, beams: 'z', s: [[11.3, 12.7], [15.7, 17.3, 13.4, 14.5], [17.3, 17.9, 12.2, 12.9], [10.9, 11.5, 12.2, 12.8]], e: [[3.1, 4.9], [5.2, 6.0, 11.8, 13]], w: [[3.8, 4.7, 11.6, 13]] },
  { x0: 22, z0: 1, x1: 32.5, z1: 11, top: 14.8, beams: 'z', s: [[26.3, 28.5], [23.6, 25.2, 13.4, 14.5]], w: [[3.1, 4.9], [2.2, 3.0, 12.2, 13], [9.9, 10.5, 11.6, 12.8]], e: [[3.3, 5.4]] },
  { x0: 22, z0: 12, x1: 32.5, z1: 20, top: 14.8, beams: 'z', n: [[25.6, 27.8], [23.6, 25.2, 13.4, 14.5]], s: [[26.3, 27.7]], w: [[13.5, 14.4, 11.6, 13.2]], e: [[17.2, 19.3], [13.4, 15.8, 11, 13.4]] },
  { x0: 33, z0: 1, x1: 39, z1: 9.2, top: 14.8, beams: 'x', skip: 'es', n: [[33.6, 34.6, 11.6, 13.4]], w: [[3.3, 7.6]] },
  { x0: 33, z0: 10.8, x1: 39, z1: 20, top: 14.8, beams: 'x', skip: 'n', s: [[37, 37.8, 11.6, 13]], w: [[17.8, 19.4]], e: [[12.4, 14, 11.2, 13.2]] },
  { x0: 8, z0: 8, x1: 20, z1: 20, top: 18.6, beams: 'z', step: 4, n: [[11.3, 14, 11, 13.4]], s: [[14.2, 17.8, 11, 13.4]], e: [[8.3, 9.5, 11, 13]] },
  { x0: 1, z0: 21, x1: 39, z1: 22.8, top: 13.9, beams: 'z', step: 2.5, skip: 'nwe', s: [[10.7, 11.3, 11.5, 12.8], [18.4, 20, 12, 13.2], [22, 22.8, 11.6, 13], [30.5, 31.5, 11.6, 13.4]] },
];

/** Lower band of green plate with a dark line, from each floor up to 1.2 m, cut wherever another air space breaks through the wall. Blocks put into a room later (the blind end of the west stair) carry it too, on the sides that look into the room. */
function dado(b: LevelBuilder) {
  const d = b.detail, T = 1.2, t = 0.014; for (const v of [...b.vols]) {
    if (v.mats.wall !== INNER) continue; const f = v.min[1], s = v.air ? 1 : -1;
    for (const [ax, at, n] of [[0, v.min[2], s], [0, v.max[2], -s], [2, v.min[0], s], [2, v.max[0], -s]] as const) {
      const o = 2 - ax, a = v.min[ax], e = v.max[ax], P = (u: number, y: number, q: number): V3 => (ax === 0 ? [u, y, at + n * q] : [at + n * q, y, u]);
      // where the wall is really there: a point just outside is solid and a point just inside is this room
      const free = (u: number, y: number) => { const q = P(u, y, -0.05), r = P(u, y, 0.05); let i = b.vols.length - 1; for (; i >= 0; i--) { const w = b.vols[i]; if (q.every((c, k) => c > w.min[k] && c < w.max[k])) break; } if (i < 0 || b.vols[i].air) return false; for (i = b.vols.length - 1; i >= 0; i--) { const w = b.vols[i]; if (r.every((c, k) => c > w.min[k] && c < w.max[k])) return w.air; } return false; };
      let from = NaN, h = 0; const put = (u0: number, u1: number, T: number) => { if (u1 - u0 < 0.06) return; const q = (m: string, y0: number, y1: number, z: number, tint = 1) => { const c = [P(u0, y0, z), P(u1, y0, z), P(u1, y1, z), P(u0, y1, z)]; if (n * (ax === 0 ? 1 : -1) < 0) c.reverse(); d.quad(m, c[0], c[1], c[2], c[3], { tess: 2, tint }); }; q(LOW, f, f + T, t); q('hull_black', f + T - 0.02, f + T + 0.035, t + 0.01); };
      const step = 0.05; for (let u = a + step / 2; u < e; u += step) { const k = !free(u, f + 0.15) || !free(u, f + 0.7) ? 0 : free(u, f + 1.15) ? T : 0.94; if (k !== h) { if (h) put(from, u - step / 2, h); from = u - step / 2; h = k; } } if (h) put(from, e, h);
    }
  }
}

export function plant(b: LevelBuilder) {
  dado(b);
  const d = b.detail; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const r of ROOMS) {
    const step = r.step ?? 1.75;
    // sprinkler main under the beams, with a head in every second bay
    if (r.top < 15) { const X = r.x1 - r.x0 > r.z1 - r.z0, y = r.top - 0.34, m = X ? (r.z0 + r.z1) / 2 + 0.55 : (r.x0 + r.x1) / 2 + 0.55, [a, e] = X ? [r.x0, r.x1] : [r.z0, r.z1], Q = (u: number, h: number): V3 => (X ? [u, h, m] : [m, h, u]); line(d, RED, [Q(a, y), Q(e, y)], 0.03, false); for (let u = a + 1; u < e; u += 2.6) { line(d, RED, [Q(u, y), Q(u, y - 0.09)], 0.012, false); d.cyl('brass', 0.03, 0.012, 0.03, Q(u, y - 0.1), { seg: 6 }); } }
    if (r.beams === 'z') for (let x = r.x0 + step / 2; x < r.x1; x += step) beam(d, PAINT, [x, r.top - 0.13, r.z0], [x, r.top - 0.13, r.z1], 0.26, 0.16); else for (let z = r.z0 + step / 2; z < r.z1; z += step) beam(d, PAINT, [r.x0, r.top - 0.13, z], [r.x1, r.top - 0.13, z], 0.26, 0.16);
    for (const [k, axis, at, n, a, e, gaps] of [['n', 'x', r.z0, 1, r.x0, r.x1, r.n], ['s', 'x', r.z1, -1, r.x0, r.x1, r.s], ['w', 'z', r.x0, 1, r.z0, r.z1, r.w], ['e', 'z', r.x1, -1, r.z0, r.z1, r.e]] as [string, 'x' | 'z', number, number, number, number, Gap[] | undefined][]) {
      if (r.skip?.includes(k)) continue; const P = (u: number, y: number, o: number): V3 => (axis === 'x' ? [u, y, at + n * o] : [at + n * o, y, u]), box = (m: string, u: number, y: number, o: number, w: number, h: number, t: number, tint = 1) => d.box(m, axis === 'x' ? [w, h, t] : [t, h, w], P(u, y, o + t / 2), { tess: 2.6, tint });
      const hit = (u0: number, u1: number, y0: number, y1: number) => (gaps ?? []).some((g) => u1 > g[0] && u0 < g[1] && y1 > (g[2] ?? 0) && y0 < (g[3] ?? 99)), rot: V3 = axis === 'x' ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2];
      // angle bars: web and flange as three faces, cream like the plate they stand on
      const bar = (u: number, y0: number, y1: number) => { for (const [h0, h1, mt] of [[y0, Math.min(y1, A + 1.2), LOW], [Math.max(y0, A + 1.2), y1, INNER]] as const) if (h1 - h0 > 0.02) for (const [u0, o0, u1, o1, tint] of [[u - 0.03, 0.07, u - 0.03, 0, 0.6], [u - 0.03, 0.07, u + 0.03, 0.07, 1.05], [u + 0.03, 0, u + 0.03, 0.07, 0.75]] as const) { const q = [P(u0, h0, o0), P(u1, h0, o1), P(u1, h1, o1), P(u0, h1, o0)]; d.quad(mt + '#two', q[0], q[1], q[2], q[3], { tess: 2.2, tint }); } };
      // frames: a flat bar on edge with a flange, broken off above and below whatever hangs there
      const m = Math.max(2, Math.round((e - a) / 0.75)), bay = (e - a) / m;
      for (let i = 1; i < m; i++) { const u = a + bay * i; let parts: [number, number][] = [[A, r.top]]; for (const g of gaps ?? []) { if (u + 0.06 < g[0] || u - 0.06 > g[1]) continue; const lo = g[2] ?? A, hi = g[3] ?? (r.top > 14 ? A + 2.35 : r.top); parts = parts.flatMap(([p0, p1]) => [[p0, Math.min(p1, lo)], [Math.max(p0, hi), p1]] as [number, number][]); } for (const [y0, y1] of parts) if (y1 - y0 > 0.25) { bar(u, y0, y1); } }
      // two pipes along the wall above the doors
      const y = A + 2.42; if (r.top > 14) { line(d, k === 'n' || k === 's' ? PIPE : 'painted_metal_green', [P(a + 0.15, y, 0.16), P(e - 0.15, y, 0.16)], 0.05); line(d, GAL, [P(a + 0.1, y + 0.17, 0.12), P(e - 0.1, y + 0.17, 0.12)], 0.022, false); for (let u = a + 0.7; u < e - 0.3; u += 2.2) box(GY, u, y + 0.06, 0, 0.04, 0.34, 0.19); }
      // in the middle of some bays: a drop with a valve, a switch box, a gauge
      const at0 = Math.floor(rnd() * 3), big = Math.max(2, Math.round((e - a) / 1.75)); if (r.top > 14) for (let i = 0; i < big; i++) {
        const u = a + bay * (Math.floor((i + 0.5) * m / big) + 0.5), kind = (i + at0) % 4; if (kind === 3 || hit(u - 0.35, u + 0.35, A + 0.2, y)) continue;
        if (kind === 0) { line(d, PIPE, [P(u, y, 0.16), P(u, A + 1.15, 0.1), P(u, A + 0.02, 0.1)], 0.036, false); d.box(RED, [0.13, 0.13, 0.13], P(u, A + 1.15, 0.1), { bevel: 0.02, tess: 9 }); const w: V3[] = []; for (let j = 0; j <= 10; j++) { const q = j / 10 * Math.PI * 2; w.push(P(u + Math.cos(q) * 0.095, A + 1.15 + Math.sin(q) * 0.095, 0.21)); } d.tube(RED, w, 0.011, { seg: 4 }); box(RED, u, A + 1.15, 0.2, 0.18, 0.016, 0.012); }
        else if (kind === 1) { box(GY, u, A + 1.45, 0, 0.3, 0.42, 0.11); box('hull_black', u, A + 1.56, 0.11, 0.18, 0.05, 0.004); box(Y, u, A + 1.38, 0.11, 0.07, 0.07, 0.004); line(d, GAL, [P(u, A + 1.66, 0.05), P(u, y + 0.17, 0.12)], 0.016, false); }
        else { line(d, GAL, [P(u, y, 0.14), P(u, A + 1.72, 0.07)], 0.014, false); d.cyl(GY, 0.085, 0.085, 0.05, P(u, A + 1.62, 0.07), { rot, seg: 12 }); d.cyl('enamel_white', 0.07, 0.07, 0.006, P(u, A + 1.62, 0.098), { rot, seg: 12 }); box('hull_black', u + 0.012, A + 1.64, 0.102, 0.008, 0.05, 0.003); }
      }
      // skirting angle
      const cut = (gaps ?? []).filter((g) => (g[2] ?? 0) < A + 0.2).sort((p, q) => p[0] - q[0]); let u0 = a; for (const g of [...cut, [e, e] as Gap]) { if (g[0] - u0 > 0.2) box(PAINT, (u0 + g[0]) / 2, A + 0.06, 0, g[0] - u0, 0.12, 0.03, 0.5); u0 = g[1]; }
    }
  }
  // drains in the floor with a grid
  for (const [x, z] of [[14.6, 5.4], [29.9, 6.2], [22.7, 13.2], [29.5, 19.4], [35, 14.2], [34.6, 2.4], [9, 19.4], [8.6, 21.9], [25, 21.9]]) { d.box(GY, [0.44, 0.012, 0.44], [x, A + 0.008, z], { tess: 9 }); for (let i = 0; i < 5; i++) d.box('hull_black', [0.34, 0.004, 0.035], [x, A + 0.017, z - 0.13 + i * 0.065], { tess: 9 }); }
}
