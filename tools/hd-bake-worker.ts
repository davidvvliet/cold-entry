// Final gather for the realistic view: for every texel and grid point, light arriving from the classic solution (which already holds all bounces), one result per lamp group,
// plus each lamp's direct light for when it is too far away to be drawn in real time.
import { Vector3 } from 'three';
import { parentPort, workerData } from 'node:worker_threads';
import { prepare, realColors } from './bake-common';
import { LevelBuilder } from '../src/world/builder';
import { hdBuilder, hdLayout, probePos, TILE } from '../src/core/hd/layout';
import type { V3 } from '../src/core/mesh';

const { mission, rays, layers: buf, names } = workerData as { mission: string; rays: number; names: string[]; layers: { block: SharedArrayBuffer; data: SharedArrayBuffer; max: number[]; blocks: number } };
const { build } = await import(`../src/missions/${mission}.ts`) as { build(b: LevelBuilder): void };
const cb = new LevelBuilder(); build(cb); cb.finish(); const colors = await realColors(mission); // the walls send on as much light as they show
const ctx = prepare(cb, colors);
const b = hdBuilder(build), lay = hdLayout(b), g = lay.grid, NL = names.length;
// which chart owns each texel, including its border
const owner = new Int32Array(lay.w * lay.chartsH).fill(-1);
b.charts.forEach((c, k) => { if (c.mat.startsWith('sky')) return; for (let j = -1; j <= c.th; j++) for (let i = -1; i <= c.tw; i++) { const x = c.x + i, y = c.y + j; if (x >= 0 && y >= 0 && x < lay.w && y < lay.chartsH) owner[y * lay.w + x] = k; } });
// classic layers, square-root coded, stored only where a layer has light (blocks of 256 samples)
const block = new Int32Array(buf.block), data = new Uint8Array(buf.data), dec = names.map((_, L) => Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2 * buf.max[L]));
const live: [number, number][][] = Array.from({ length: buf.blocks }, () => []); for (let L = 0; L < NL; L++) for (let q = 0; q < buf.blocks; q++) { const o = block[L * buf.blocks + q]; if (o >= 0) live[q].push([L, o]); }
const o = new Vector3(), d = new Vector3(), P = new Vector3(), n = new Vector3(), frac = (x: number) => x - Math.floor(x), smooth = (a: number, c: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (c - a))); return t * t * (3 - 2 * t); };
const acc = new Float32Array(NL * 6), used = new Uint8Array(NL), lum = (r: number, q: number, l: number) => r * 0.2126 + q * 0.7152 + l * 0.0722;

/** Light arriving at `o` (facing n, or from all round). Returns the share of rays that started inside something. */
function gather(seed: number, omni: boolean, N: number): number {
  acc.fill(0); used.fill(0); let back = 0; const r0 = frac(Math.sin(seed * 12.9898) * 43758.5453), r1 = frac(Math.sin(seed * 78.233) * 12543.123); let tx = 0, ty = 0, tz = 0, bx = 0, by = 0, bz = 0;
  if (!omni) { if (Math.abs(n.y) < 0.9) { tx = n.z; tz = -n.x; } else { ty = -n.z; tz = n.y; } const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; bx = n.y * tz - n.z * ty; by = n.z * tx - n.x * tz; bz = n.x * ty - n.y * tx; }
  for (let k = 0; k < N; k++) {
    const u = (k + 0.5) / N, v = frac(k * 0.618034 + r0), w = frac(u + r1 / N);
    if (!omni) { const r = Math.sqrt(w), a = v * 6.28318, z = Math.sqrt(Math.max(0, 1 - w)), x = Math.cos(a) * r, y = Math.sin(a) * r; d.set(tx * x + bx * y + n.x * z, ty * x + by * y + n.y * z, tz * x + bz * y + n.z * z); } else { const z = 1 - 2 * w, r = Math.sqrt(Math.max(0, 1 - z * z)), a = v * 6.28318; d.set(Math.cos(a) * r, z, Math.sin(a) * r); }
    d.normalize(); const h = ctx.occ.first(o, d, 200); let s = -1;
    if (h) { if (h.face!.normal.dot(d) > 0) { back++; continue; } s = ctx.sampleAt(h.faceIndex!, h.point); if (s === -2) continue; }
    if (s === -1) { const q = b.sky, L = lum(...q); if (L > 0) { used[0] = 1; acc[0] += q[0]; acc[1] += q[1]; acc[2] += q[2]; acc[3] += d.x * L; acc[4] += d.y * L; acc[5] += d.z * L; } continue; }
    const A = ctx.albedo, a0 = A[s * 3], a1 = A[s * 3 + 1], a2 = A[s * 3 + 2], bl = s >> 8, f = (s & 255) * 3;
    for (const [L, off] of live[bl]) { const T = dec[L], r = T[data[off + f]] * a0, gg = T[data[off + f + 1]] * a1, bb = T[data[off + f + 2]] * a2, l = lum(r, gg, bb); if (l <= 0) continue; used[L] = 1; const i = L * 6; acc[i] += r; acc[i + 1] += gg; acc[i + 2] += bb; acc[i + 3] += d.x * l; acc[i + 4] += d.y * l; acc[i + 5] += d.z * l; }
  }
  const q = 1 / Math.max(1, N - back); for (let L = 0; L < NL; L++) if (used[L]) for (let i = 0; i < 6; i++) acc[L * 6 + i] *= q;
  // flat ambient arrives from everywhere
  const am = b.ambient; if (am[0] + am[1] + am[2] > 0) { used[0] = 1; for (let c = 0; c < 3; c++) acc[c] += am[c]; }
  return back / N;
}

const lamps = b.lights.map((l) => {
  const lp = new Vector3(...l.pos), dir = l.dir ? new Vector3(...l.dir).normalize() : new Vector3(0, -1, 0), pts: Vector3[] = [];
  if (l.type === 'area') { const [w, h] = l.size!, t = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0).cross(dir).normalize(), b2 = new Vector3().crossVectors(dir, t); for (const [i, j] of w > h * 2 ? [[-0.38, 0], [-0.12, 0], [0.13, 0], [0.37, 0]] : h > w * 2 ? [[0, -0.38], [0, -0.12], [0, 0.13], [0, 0.37]] : [[-0.3, -0.25], [0.3, -0.28], [-0.28, 0.3], [0.27, 0.27]]) pts.push(lp.clone().addScaledVector(t, i * w).addScaledVector(b2, j * h)); }
  else if (l.type !== 'sun') { const r = l.radius ?? 0.05; pts.push(...[[0, 0.9, 0], [0.8, -0.3, 0.2], [-0.5, -0.3, 0.75], [-0.4, -0.3, -0.8]].map((q) => lp.clone().add(new Vector3(...q as V3).multiplyScalar(r)))); }
  return { l, lp, dir, pts, range: l.range ?? 40, cosO: Math.cos((l.angle ?? 45) * Math.PI / 180), cosI: Math.cos((l.angle ?? 45) * 0.6 * Math.PI / 180) };
});
/** Direct light of lamp k at `o`; grid points use half weight, as the classic does. */
function direct(k: number, omni: boolean, seed: number): number {
  const { l, dir, pts, range, cosO, cosI } = lamps[k]; let sum = 0;
  if (l.type === 'sun') { for (let q = 0; q < 4; q++) { const j = (l.radius ?? 0.02) * 2; d.set(-dir.x + (frac(Math.sin((seed + q) * 3.1) * 999) - 0.5) * j, -dir.y, -dir.z + (frac(Math.sin((seed + q) * 7.7) * 777) - 0.5) * j).normalize(); const c = omni ? 0.5 : d.dot(n); if (c <= 0) continue; const h = ctx.occ.first(o, d, 300); if (!h || ctx.isSky(h.faceIndex!)) sum += c / 4; } return sum * l.power; }
  for (const p of pts) {
    d.subVectors(p, o); const L = d.length(); if (L < 1e-3 || L > range) continue; d.divideScalar(L); const c = omni ? 0.5 : d.dot(n); if (c <= 0) continue; let f = 1 / (L * L + 0.12); const q = -d.dot(dir);
    if (l.type === 'spot') f *= smooth(cosO, cosI, q); else if (l.type === 'area') f *= Math.max(0, q) * 0.9 + (q > -0.2 ? 0.06 : 0); f *= Math.max(0, 1 - (L / range) ** 2);
    if (f * c * l.power < 0.002) continue; if (!ctx.occ.first(o, d, L - 0.03)) sum += f * c / pts.length;
  }
  return sum * l.power;
}

const NB: [number, number][] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1], [3, 0], [-3, 0], [0, 3], [0, -3]];
const NV: V3[] = [[0, 0, 0], [0, 0.45, 0], [0, -0.45, 0], [0.5, 0, 0], [-0.5, 0, 0], [0, 0, 0.5], [0, 0, -0.5], [0.5, 0.4, 0.5], [-0.5, 0.4, 0.5], [0.5, 0.4, -0.5], [-0.5, 0.4, -0.5], [0.9, 0, 0], [-0.9, 0, 0], [0, 0, 0.9], [0, 0, -0.9]];
const TW = lay.w / TILE;
function tile(t: number) {
  const X = t % TW * TILE, Y = Math.floor(t / TW) * TILE, S = TILE * TILE, E = new Map<number, Float32Array>(), D = new Map<number, Float32Array>(), put = (m: Map<number, Float32Array>, k: number, sz: number) => { let a = m.get(k); if (!a) m.set(k, (a = new Float32Array(sz))); return a; };
  for (let q = 0; q < S; q++) {
    const x = X + q % TILE, y = Y + Math.floor(q / TILE), seed = y * lay.w + x; let omni = false;
    if (y < lay.chartsH) {
      const k = owner[seed]; if (k < 0) continue; const c = b.charts[k]; n.set(...c.n); let ok = false;
      for (const [i, j] of NB) { b.texelPos(c, Math.min(c.tw - 1, Math.max(0, x - c.x + i)), Math.min(c.th - 1, Math.max(0, y - c.y + j)), o); o.addScaledVector(n, 0.015); if (!b.isAir([o.x, o.y, o.z]) && c.holes) continue; if (gather(seed, false, rays) < 0.4) { ok = true; break; } }
      if (!ok) continue;
    } else {
      const r = Math.floor((y - lay.chartsH) / (g.n[2] + 1)), kz = y - lay.chartsH - r * (g.n[2] + 1), c = Math.floor(x / (g.n[0] + 1)), i = x - c * (g.n[0] + 1), j = r * g.perRow + c; if (c >= g.perRow || i >= g.n[0] || kz >= g.n[2] || j >= g.n[1]) continue;
      omni = true; const p = probePos(lay, i, j, kz); let ok = false;
      for (const e of NV) { const z: V3 = [p[0] + e[0] * g.sx, p[1] + e[1] * g.sy, p[2] + e[2] * g.sx]; if (!b.isAir(z)) continue; o.set(...z); if (gather(seed, true, Math.max(40, rays >> 1)) < 0.35) { ok = true; break; } } if (!ok) continue;
    }
    for (let L = 0; L < NL; L++) if (used[L]) { const a = put(E, L, S * 7); for (let i = 0; i < 6; i++) a[q * 7 + i] = acc[L * 6 + i]; a[q * 7 + 6] = 1; }
    for (let k = 0; k < lamps.length; k++) { const v = direct(k, omni, seed); if (v > 0.0015) put(D, k, S)[q] = v; }
  }
  const e: { k: number; a: Float32Array }[] = [], dd: { k: number; a: Float32Array }[] = [];
  for (const [k, a] of E) { let m = 0; for (let q = 0; q < S; q++) m = Math.max(m, a[q * 7], a[q * 7 + 1], a[q * 7 + 2]); if (m > 0.0012) e.push({ k, a }); } for (const [k, a] of D) { let m = 0; for (const v of a) m = Math.max(m, v); if (m > 0.004) dd.push({ k, a }); }
  return { t, e, d: dd };
}
void P;
parentPort!.on('message', (m: { from: number; to: number }) => { const out = []; for (let t = m.from; t < m.to; t++) { const r = tile(t); if (r.e.length || r.d.length) out.push(r); } parentPort!.postMessage({ done: m.to - m.from, out }, out.flatMap((r) => [...r.e, ...r.d].map((q) => q.a.buffer as ArrayBuffer))); });
parentPort!.postMessage({ ready: true, w: lay.w, h: lay.h });
