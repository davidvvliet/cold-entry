// npx tsx tools/bake-mend.ts <mission ..> [--rays 64]   Mends black patches in public/bake/<mission>.bin. bake.ts does it by itself; for files made before that, run it once. A mended file says so in its head and is left alone.
// Light on furniture, panelling and trim is kept at the corners of its pieces. A corner that sits inside another piece (a panel's edges behind skirting and rail) got none, and everything between such corners was drawn black.
// Such a corner is moved out along its normal until it is free, at most 12 cm, and takes the light it finds there: the lamps directly, and the light of all it sees, which the finished file already holds. One that is still buried takes over that of the corners it is joined to.
// Walls, floors and the light grid by which guards see are not touched.
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Vector3 } from 'three';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import type { V3 } from '../src/core/mesh'; import { loadLevel, meanColors, prepare } from './bake-common'; import { decode, encode } from './bake-code'; import { fingerprint } from '../src/world/soup'; import type { LightDef } from '../src/world/builder';

const frac = (x: number) => x - Math.floor(x), smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const LOOK = [0.03, 0.05, 0.08, 0.12];
interface Part { free: Int32Array; where: Float32Array; sees: Int32Array; still: Int32Array; lamp: { l: number; k: Int32Array; v: Float32Array }[] }
type Ctx = ReturnType<typeof prepare>;

/** One worker's share: which corners are buried, where they come free, what they see from there and which lamps reach them. */
function part(ctx: Ctx, from: number, to: number, RAYS: number): Part {
  const p = new Vector3(), o = new Vector3(), d = new Vector3(), { b } = ctx;
  /** what the surface at `o` with normal `n` sees: sample numbers, -1 sky, -2 nothing; returns how many looked at the inside of something. `few`: free as soon as eight looked at nothing of the kind */
  const look = (s: number, n: V3, out: Int32Array, few: boolean) => {
    let tx = 0, ty = 0, tz = 0, back = 0; if (Math.abs(n[1]) < 0.9) { tx = n[2]; tz = -n[0]; } else { ty = -n[2]; tz = n[1]; } const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const bx = n[1] * tz - n[2] * ty, by = n[2] * tx - n[0] * tz, bz = n[0] * ty - n[1] * tx;
    const r0 = frac(Math.sin(s * 12.9898) * 43758.5453), r1 = frac(Math.sin(s * 78.233) * 12543.123);
    for (let i = 0; i < RAYS; i++) {
      const k = few ? i * 23 % RAYS : i, v = frac(k * 0.618034 + r0), w = frac((k + 0.5) / RAYS + r1 / RAYS), r = Math.sqrt(w), a = v * 6.28318, z = Math.sqrt(Math.max(0, 1 - w)), x = Math.cos(a) * r, y = Math.sin(a) * r;
      d.set(tx * x + bx * y + n[0] * z, ty * x + by * y + n[1] * z, tz * x + bz * y + n[2] * z).normalize(); const h = ctx.occ.first(o, d, 200);
      if (!h) out[k] = -1; else if (h.face!.normal.dot(d) > 0) { back++; out[k] = -2; } else out[k] = ctx.sampleAt(h.faceIndex!, h.point);
      if (back > RAYS * 0.5 || few && i === 7 && !back) return back;
    }
    return back;
  };
  const free: number[] = [], where: number[] = [], sees: number[] = [], still: number[] = [], tmp = new Int32Array(RAYS);
  for (let s = from; s < to; s++) {
    const n = ctx.nor(s)!; if (!(n[0] || n[1] || n[2])) continue; ctx.samplePos(s, p); const nn: V3 = [n[0], n[1], n[2]], go = (e: number) => o.set(p.x + nn[0] * e, p.y + nn[1] * e, p.z + nn[2] * e);
    go(0.015); if (look(s, nn, tmp, true) <= RAYS * 0.5) continue; let ok = false;
    for (const e of LOOK) { go(e); if (look(s, nn, tmp, false) > RAYS * 0.25) continue; free.push(s); where.push(o.x, o.y, o.z, ...nn); for (const x of tmp) sees.push(x); ok = true; break; } if (!ok) still.push(s);
  }
  const lamp: Part['lamp'] = []; b.lights.forEach((l, li) => {
    const dir = l.dir ? new Vector3(...l.dir).normalize() : new Vector3(0, -1, 0), lp = new Vector3(...l.pos), range = l.range ?? 40, pts = l.type === 'sun' ? [] : ptsOf(l, lp, dir), cosO = Math.cos((l.angle ?? 45) * Math.PI / 180), cosI = Math.cos((l.angle ?? 45) * 0.6 * Math.PI / 180), ks: number[] = [], vs: number[] = [];
    for (let k = 0; k < free.length; k++) {
      const n0 = where[k * 6 + 3], n1 = where[k * 6 + 4], n2 = where[k * 6 + 5]; o.set(where[k * 6], where[k * 6 + 1], where[k * 6 + 2]); let sum = 0;
      if (l.type === 'sun') for (let q = 0; q < 4; q++) { const s = free[k], j = (l.radius ?? 0.02) * 2; d.set(-dir.x + (frac(Math.sin((s + q) * 3.1) * 999) - 0.5) * j, -dir.y, -dir.z + (frac(Math.sin((s + q) * 7.7) * 777) - 0.5) * j).normalize(); const c = d.x * n0 + d.y * n1 + d.z * n2; if (c <= 0) continue; const h = ctx.occ.first(o, d, 300); if (!h || ctx.isSky(h.faceIndex!)) sum += c / 4; }
      else if (o.distanceToSquared(lp) <= range * range) for (const P of pts) {
        d.subVectors(P, o); const L = d.length(); if (L < 1e-3) continue; d.divideScalar(L); const c = d.x * n0 + d.y * n1 + d.z * n2; if (c <= 0) continue; let f = 1 / (L * L + 0.12); const q = -(d.x * dir.x + d.y * dir.y + d.z * dir.z);
        if (l.type === 'spot') f *= smooth(cosO, cosI, q); else if (l.type === 'area') f *= Math.max(0, q) * 0.9 + (q > -0.2 ? 0.06 : 0); f *= Math.max(0, 1 - (L / range) ** 2); if (f * c * l.power < 0.0004) continue; if (!ctx.occ.first(o, d, L - 0.02)) sum += f * c / pts.length;
      }
      const v = sum * l.power; if (v > 0.0002) { ks.push(k); vs.push(v); }
    }
    if (ks.length) lamp.push({ l: li, k: Int32Array.from(ks), v: Float32Array.from(vs) });
  });
  return { free: Int32Array.from(free), where: Float32Array.from(where), sees: Int32Array.from(sees), still: Int32Array.from(still), lamp };
}

export async function mendBake(mission: string, RAYS = 64, W = 3): Promise<string> {
  const file = `public/bake/${mission}.bin`, raw = gunzipSync(readFileSync(file)), hl = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + hl).toString()) as { v: number; hash: string; total: number; mended?: number; layers: { name: string; max: number; bytes: number; mono: boolean }[] };
  if (head.mended) return `${mission}: mended before`;
  const t0 = Date.now(), b = await loadLevel(mission), ctx = prepare(b, await meanColors()), { lay } = ctx, N = lay.total, V0 = lay.texels, V1 = lay.probes.first, A = ctx.albedo;
  if (head.hash !== fingerprint(b) || head.total !== N) throw new Error(`${mission}: this light belongs to another level (${head.hash}, level ${fingerprint(b)})`);
  const jobs: [number, number][] = [], CH = Math.ceil((V1 - V0) / 48); for (let s = V0; s < V1; s += CH) jobs.push([s, Math.min(V1, s + CH)]);
  const parts: Part[] = [], ws = Array.from({ length: W }, () => new Worker(new URL('./bake-mend-boot.mjs', import.meta.url), { workerData: { mend: mission, rays: RAYS } }));
  try { let k = 0; await Promise.all(ws.map((w) => new Promise<void>((res, rej) => { w.on('error', rej); w.on('exit', (c) => (c ? rej(new Error(`worker ended with ${c}`)) : res())); w.on('message', (m: 'ready' | Part) => { if (m !== 'ready') parts.push(m); if (k < jobs.length) w.postMessage(jobs[k++]); else res(); }); }))); } finally { await Promise.all(ws.map((w) => w.terminate())); }
  const t1 = Date.now(), still = new Uint8Array(V1 - V0); let nb = 0, K = 0; for (const q of parts) { for (const s of q.still) still[s - V0] = 1; nb += q.still.length + q.free.length; K += q.free.length; }
  // corners joined by an edge and facing much the same way
  const join = new Map<number, number[]>(); let at = V0;
  for (const g of [...b.detail.parts.values(), ...b.noshadow.parts.values()]) { for (let i = 0; i < g.idx.length; i += 3) for (let e = 0; e < 3; e++) { const x = at + g.idx[i + e], y = at + g.idx[i + (e + 1) % 3]; for (const [u, v] of [[x, y], [y, x]]) if (still[u - V0]) { const a = ctx.nor(u)!, ax = a[0], ay = a[1], az = a[2], c = ctx.nor(v)!; if (ax * c[0] + ay * c[1] + az * c[2] > 0.5) { const l = join.get(u); if (l) l.push(v); else join.set(u, [v]); } } } at += g.pos.length / 3; }
  let po = 4 + hl; const out: Buffer[] = [], layerOf = (l: LightDef) => (l.flash ? '!' : '') + (l.group && !l.breakable ? l.group : l.id);
  for (const m of head.layers) {
    const E = decode(raw.subarray(po, po + m.bytes), m.max, m.mono, N); po += m.bytes; const add = parts.map((q) => new Float32Array(q.free.length * 3));
    parts.forEach((q, x) => {
      const a = add[x]; for (let k = 0; k < q.free.length; k++) {
        let r = 0, g = 0, bl = 0, sky = 0; for (let i = k * RAYS; i < (k + 1) * RAYS; i++) { const h = q.sees[i]; if (h === -1) sky++; if (h < 0) continue; const j = h * 3; r += E[j] * A[j]; g += E[j + 1] * A[j + 1]; bl += E[j + 2] * A[j + 2]; }
        a[k * 3] = r / RAYS; a[k * 3 + 1] = g / RAYS; a[k * 3 + 2] = bl / RAYS; if (m.name === '@ambient') for (let e = 0; e < 3; e++) a[k * 3 + e] += b.ambient[e] + b.sky[e] * sky / RAYS;
      }
      for (const w of q.lamp) { const l = b.lights[w.l]; if (layerOf(l) === m.name) w.k.forEach((k, i) => { for (let e = 0; e < 3; e++) a[k * 3 + e] += w.v[i] * l.color[e]; }); }
    });
    parts.forEach((q, x) => q.free.forEach((s, k) => E.set(add[x].subarray(k * 3, k * 3 + 3), s * 3)));
    const ok = new Set<number>(); for (let pass = 0; pass < 3; pass++) { const now: [number, V3][] = []; for (const [u, l] of join) { if (ok.has(u)) continue; const c: V3 = [0, 0, 0]; let w = 0; for (const v of l) if (!still[v - V0] || ok.has(v)) { w++; for (let e = 0; e < 3; e++) c[e] += E[v * 3 + e]; } if (w) now.push([u, [c[0] / w, c[1] / w, c[2] / w]]); } for (const [u, c] of now) { E.set(c, u * 3); ok.add(u); } }
    const e = encode(E, m.mono, N); out.push(e.buf); m.max = e.max; m.bytes = e.buf.length;
  }
  head.mended = 1; const hb = Buffer.from(JSON.stringify(head)), lb = Buffer.alloc(4); lb.writeUInt32LE(hb.length); const gz = gzipSync(Buffer.concat([lb, hb, ...out]), { level: 9 }); writeFileSync(file, gz);
  return `${mission}: ${nb} of ${V1 - V0} corners were buried, ${K} came free, ${join.size} asked their neighbours; ${(raw.length / 1024).toFixed(0)} KB open, ${(gz.length / 1024).toFixed(0)} KB packed, ${((t1 - t0) / 1000).toFixed(0)} + ${((Date.now() - t1) / 1000).toFixed(0)}s`;
}
const ptsOf = (l: LightDef, lp: Vector3, dir: Vector3) => {
  const pts: Vector3[] = []; if (l.type === 'area') { const [w, h] = l.size!, nx = w > h * 2 ? 5 : 3, ny = h > w * 2 ? 5 : w > h * 2 ? 1 : 3, t = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0).cross(dir).normalize(), b2 = new Vector3().crossVectors(dir, t); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) pts.push(lp.clone().addScaledVector(t, ((i + 0.5) / nx - 0.5) * w).addScaledVector(b2, ((j + 0.5) / ny - 0.5) * h)); }
  else { const r = l.radius ?? 0.05; pts.push(...[[0, 0, 0], [1, 0.3, 0], [-0.5, 0.3, 0.87], [-0.5, 0.3, -0.87], [0, -1, 0], [0.3, 0.9, 0.3]].map((q) => lp.clone().add(new Vector3(...q).multiplyScalar(r)))); } return pts;
};
if (!isMainThread && workerData?.mend) {
  const ctx = prepare(await loadLevel(workerData.mend), await meanColors()); parentPort!.on('message', ([a, z]: [number, number]) => { const q = part(ctx, a, z, workerData.rays); parentPort!.postMessage(q, [q.free.buffer, q.where.buffer, q.sees.buffer, q.still.buffer] as ArrayBuffer[]); }); parentPort!.postMessage('ready');
} else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1]).href) { const a = process.argv.slice(2), i = a.indexOf('--rays'), rays = i < 0 ? 64 : +a.splice(i, 2)[1]; for (const m of a) console.log(await mendBake(m, rays)); process.exit(0); }
