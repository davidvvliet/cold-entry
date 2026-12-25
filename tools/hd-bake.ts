// npx tsx tools/hd-bake.ts <mission|all> [--rays 64] [--workers 2]   needs an up-to-date public/bake/<mission>.bin; writes public/hd/bake/<mission>.bin
import { Worker } from 'node:worker_threads';
import { gunzipSync, gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { LevelBuilder } from '../src/world/builder';
import { fingerprint } from '../src/world/soup';
import { hdBuilder, hdLayout, layerOf, TILE, type HdHead } from '../src/core/hd/layout';
import { slot } from './slot.mjs';
import { meanColors, realColors } from './bake-common';
import { isAlphaName } from '../src/core/alpha';

const args = process.argv.slice(2), opt = (k: string, d: number) => { const i = args.indexOf('--' + k); return i < 0 ? d : +args[i + 1]; };
const RAYS = opt('rays', 64), W = opt('workers', 2);
/** Missions whose bounced light is raised afterwards: only where pictures from the whole route show places black that can be read in classic. Thunder does not need it, the castle only gets paler. */
const LIFT = new Set(['m4_pen']);
await slot('real', 1);
for (const m of args[0] === 'all' ? readdirSync('src/missions').filter((f) => /^m\d.*\.ts$/.test(f)).map((f) => f.slice(0, -3)) : args[0].split(',')) await bake(m);
process.exit(0);

async function bake(mission: string) {
  const t0 = Date.now(), { build } = await import(`../src/missions/${mission}.ts`) as { build(b: LevelBuilder): void }, cb = new LevelBuilder(); build(cb); cb.finish();
  const raw = gunzipSync(readFileSync(`public/bake/${mission}.bin`)), hl = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + hl).toString()) as { hash: string; total: number; layers: { name: string; max: number; bytes: number; mono: boolean }[] };
  if (head.hash !== fingerprint(cb)) throw new Error(`${mission}: classic bake is stale, run tools/bake.ts first`);
  // classic layers into blocks of 256 samples
  const names = head.layers.map((l) => l.name), blocks = Math.ceil(head.total / 256), block = new Int32Array(new SharedArrayBuffer(names.length * blocks * 4)).fill(-1); let used = 0; const pieces: Uint8Array[] = []; let at = 4 + hl;
  head.layers.forEach((l, L) => {
    const rl = raw.readUInt32LE(at), dl = raw.readUInt32LE(at + 4), runs = raw.subarray(at + 8, at + 8 + rl), d = raw.subarray(at + 8 + rl, at + 8 + rl + dl), n = l.mono ? dl : dl / 3; at += l.bytes; let r = 0, s = 0, i = 0;
    const vi = () => { let x = 0, sh = 0, c; do { c = runs[r++]; x |= (c & 127) << sh; sh += 7; } while (c & 128); return x; };
    while (r < runs.length) { s += vi(); const len = vi(); for (let e = 0; e < len; e++, i++, s++) { const k = L * blocks + (s >> 8); if (block[k] < 0) { block[k] = used * 768; pieces.push(new Uint8Array(768)); used++; } const q = pieces[block[k] / 768], f = (s & 255) * 3; if (l.mono) q[f] = q[f + 1] = q[f + 2] = d[i]; else { q[f] = d[i]; q[f + 1] = d[i + n]; q[f + 2] = d[i + n * 2]; } } }
  });
  const data = new Uint8Array(new SharedArrayBuffer(Math.max(1, used) * 768)); pieces.forEach((p, i) => data.set(p, i * 768));
  const b = hdBuilder(build), lay = hdLayout(b), T = lay.w / TILE * lay.h / TILE, S = TILE * TILE;
  console.log(`${mission}: atlas ${lay.w}x${lay.h}, grid ${lay.grid.n.join('x')} step ${lay.grid.sx.toFixed(2)}, ${names.length} layers, ${b.lights.length} lamps`);
  const ws = Array.from({ length: W }, () => new Worker(new URL('./hd-bake-boot.mjs', import.meta.url), { workerData: { mission, rays: RAYS, names, layers: { block: block.buffer, data: data.buffer, max: head.layers.map((l) => l.max), blocks } } }));
  type Tile = { t: number; a: Float32Array }; const E: Tile[][] = names.map(() => []), D: Tile[][] = b.lights.map(() => []);
  try {
    await Promise.all(ws.map((w) => new Promise<void>((r, j) => { w.once('message', () => r()); w.once('error', j); })));
    await new Promise<void>((res, rej) => { let next = 0, done = 0, said = 0; const CH = 48; for (const w of ws) { const go = () => { if (next < T) { w.postMessage({ from: next, to: Math.min(T, next + CH) }); next += CH; } }; w.on('error', rej); w.on('message', (m: { done: number; out: { t: number; e: { k: number; a: Float32Array }[]; d: { k: number; a: Float32Array }[] }[] }) => { for (const o of m.out) { for (const q of o.e) E[q.k].push({ t: o.t, a: pack(q.a) }); for (const q of o.d) D[q.k].push({ t: o.t, a: q.a }); } done += m.done; if (done / T > said + 0.2) { said = done / T; console.log(`  ${(said * 100) | 0}% ${((Date.now() - t0) / 1000) | 0}s`); } if (done >= T) res(); else go(); }); go(); } });
  } finally { await Promise.all(ws.map((w) => w.terminate())); }
  // smooth the noise of the gather inside each chart, then code each tile against its own peak
  const owner = new Int32Array(lay.w * lay.h).fill(-1); b.charts.forEach((c, k) => { for (let j = -1; j <= c.th; j++) for (let i = -1; i <= c.tw; i++) { const x = c.x + i, y = c.y + j; if (x >= 0 && y >= 0 && x < lay.w && y < lay.chartsH) owner[y * lay.w + x] = k; } });
  const dense = new Float32Array(lay.w * lay.h * 7), out = new Float32Array(S * 7), TW = lay.w / TILE, tiles: number[] = [], scale: number[] = [], c0: Uint8Array[] = [], c1: Uint8Array[] = [], hd: HdHead = { v: 3, hash: head.hash, w: lay.w, h: lay.h, layers: [], lamps: [] };
  const q8 = (x: number, m: number) => Math.min(255, Math.round(Math.sqrt(Math.max(0, x) / m) * 255));
  names.forEach((name, L) => {
    dense.fill(0); for (const { t, a } of E[L]) { const X = t % TW * TILE, Y = Math.floor(t / TW) * TILE; for (let q = 0; q < S; q++) dense.set(a.subarray(q * 7, q * 7 + 7), ((Y + (q >> 3)) * lay.w + X + (q & 7)) * 7); }
    let n = 0;
    for (const { t } of E[L]) {
      const X = t % TW * TILE, Y = Math.floor(t / TW) * TILE; let m = 0; out.fill(0);
      for (let q = 0; q < S; q++) {
        const x = X + (q & 7), y = Y + (q >> 3), own = owner[y * lay.w + x]; if (y < lay.chartsH && own < 0) continue; let w = 0;
        if (y >= lay.chartsH) { const o = (y * lay.w + x) * 7; for (let i = 0; i < 6; i++) out[q * 7 + i] = dense[o + i]; }
        else { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x2 = x + i, y2 = y + j; if (x2 < 0 || y2 < 0 || x2 >= lay.w || y2 >= lay.chartsH || owner[y2 * lay.w + x2] !== own) continue; const o = (y2 * lay.w + x2) * 7; if (!dense[o + 6]) continue; const k = Math.exp(-(i * i + j * j) * 0.45); w += k; for (let e = 0; e < 6; e++) out[q * 7 + e] += dense[o + e] * k; } if (w) for (let e = 0; e < 6; e++) out[q * 7 + e] /= w; }
        m = Math.max(m, out[q * 7], out[q * 7 + 1], out[q * 7 + 2]);
      }
      if (m < 0.0012) continue; const A = new Uint8Array(S * 4), B = new Uint8Array(S * 4);
      for (let q = 0; q < S; q++) { const r = out[q * 7], g = out[q * 7 + 1], bl = out[q * 7 + 2], l = r * 0.2126 + g * 0.7152 + bl * 0.0722; A.set([q8(r, m), q8(g, m), q8(bl, m), 255], q * 4); if (l > 0) B.set([0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round((out[q * 7 + 3 + i] / l * 0.5 + 0.5) * 255)))).concat(255), q * 4); else B.set([128, 128, 128, 255], q * 4); }
      tiles.push(t); scale.push(m); c0.push(A); c1.push(B); n++;
    }
    hd.layers.push({ name, n });
  });
  // Where surfaces throw back more light than in classic, their lamps get weaker, circuit by circuit: every room stays as light as the guards were tuned to.
  // Two numbers each, for direct light (kd) and for bounced light (k), because bounces multiply and would fill the dark corners: the pair that comes closest to classic, point by point, in the light that leaves the walls as the eye takes it (square root).
  { const A0 = await meanColors(), A1 = await realColors(mission), dull = [0.18, 0.17, 0.16], skip = (m: string) => m.startsWith('sky') || isAlphaName(m) || m.includes('#glow') || m.includes('#blend') || m.includes('#add'), lum = (r: number, g: number, l: number, m: number[]) => r * m[0] * 0.2126 + g * m[1] * 0.7152 + l * m[2] * 0.0722;
    if (cb.charts.length !== b.charts.length) throw new Error('classic and realistic patches differ'); const say: string[] = [], area = cb.charts.reduce((s, c) => s + (skip(c.mat) ? 0 : c.w * c.h), 0);
    // Fire, sirens and lightning ('!') are added to the finished brightness in classic (Level.brightness), which makes them far stronger beside other light than real light adding up. For them the aim is what classic gains when they shine at a usual strength.
    const rest = new Float32Array(blocks * 256), F = 0.6; names.forEach((name, L) => { if (name[0] !== '!') for (let q = 0; q < blocks; q++) { const o = block[L * blocks + q]; if (o < 0) continue; const mx = head.layers[L].max; for (let i = 0; i < 256; i++) { const z = (j: number) => (data[o + i * 3 + j] / 255) ** 2 * mx; rest[q * 256 + i] += lum(z(0), z(1), z(2), [1, 1, 1]); } } });
    names.forEach((name, L) => {
      const I = new Float32Array(lay.w * lay.chartsH * 3), Q = new Float32Array(lay.w * lay.chartsH * 3), max = head.layers[L].max, at2 = (t: number, q: number) => { const x = t % TW * TILE + (q & 7), y = Math.floor(t / TW) * TILE + (q >> 3); return y < lay.chartsH ? (y * lay.w + x) * 3 : -1; };
      for (const { t, a } of E[L]) for (let q = 0; q < S; q++) { const o = at2(t, q); if (o >= 0) for (let e = 0; e < 3; e++) I[o + e] = a[q * 7 + e]; }
      b.lights.forEach((l, k) => { if (layerOf(l) === name) for (const { t, a } of D[k]) for (let q = 0; q < S; q++) { const o = at2(t, q); if (o >= 0) for (let e = 0; e < 3; e++) Q[o + e] += a[q] * (l.flash ? 1 : l.color[e]); } });
      // points spread evenly over all walls this circuit reaches: what classic shows, what direct and bounced light would show here
      const pts: number[] = []; let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, step = Math.max(0.02, area / 60000);
      cb.charts.forEach((c, i) => { if (skip(c.mat)) return; const d = b.charts[i], m0 = A0[c.mat.split('#')[0]] ?? dull, m1 = A1[c.mat.split('#')[0]] ?? dull; for (let n = Math.floor(c.w * c.h / step + rnd()); n > 0; n--) {
        const u = rnd(), v = rnd(), p = c.first + Math.min(c.th - 1, Math.floor(v * c.th)) * c.tw + Math.min(c.tw - 1, Math.floor(u * c.tw)), bo = block[L * blocks + (p >> 8)], z = (j: number) => (bo < 0 ? 0 : (data[bo + (p & 255) * 3 + j] / 255) ** 2 * max), o = ((d.y + Math.min(d.th - 1, Math.floor(v * d.th))) * lay.w + d.x + Math.min(d.tw - 1, Math.floor(u * d.tw))) * 3;
        let c0 = lum(z(0), z(1), z(2), m0); if (name[0] === '!') { const own = lum(z(0), z(1), z(2), [1, 1, 1]), was = rest[p]; if (own > 0) c0 *= ((was ** (1 / 2.2) + F * own ** (1 / 2.2)) ** 2.2 - was) / (F ** 2.2 * own); } const q = lum(Q[o], Q[o + 1], Q[o + 2], m1), e = lum(I[o], I[o + 1], I[o + 2], m1); if (c0 + q + e > 2e-4) pts.push(Math.sqrt(c0), q, e); } });
      if (pts.length < 90) return; const every = 3 * Math.max(1, Math.floor(pts.length / 3 / 6000)), miss = (kd: number, k: number) => { let s = 0, n = 0; for (let i = 0; i < pts.length; i += every) { const x = Math.sqrt(kd * pts[i + 1] + k * pts[i + 2]) - pts[i]; s += x * x; n++; } return s / n + 2e-5 * Math.log(k / kd) ** 2; };
      let best = [1, 1, Infinity]; for (let r = 0, w = 2.6, m = [0.8, 0.6]; r < 4; r++, w /= 4, m = best) for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const kd = m[0] * Math.exp(i / 8 * w), k = m[1] * Math.exp(j / 8 * w); if (k < kd * 0.35 || k > kd * 1.4 || kd < 0.15 || kd > (name[0] === '!' ? 8 : 1.5)) continue; const e = miss(kd, k); if (e < best[2]) best = [kd, k, e]; }
      hd.layers[L].kd = +best[0].toFixed(3); hd.layers[L].k = +best[1].toFixed(3); say.push(`${name} ${best[0].toFixed(2)}/${best[1].toFixed(2)}`);
    }); console.log('  lamp power, direct/bounced: ' + say.join('  ')); }
  const dt: number[] = [], ds: number[] = [], dd: Uint8Array[] = [];
  b.lights.forEach((l, k) => { D[k].sort((p, q) => p.t - q.t); for (const { t, a } of D[k]) { let m = 0; for (const v of a) m = Math.max(m, v); dt.push(t); ds.push(m); dd.push(Uint8Array.from(a, (v) => q8(v, m))); } hd.lamps.push({ id: l.id, n: D[k].length }); });
  const plane = (a: Uint8Array[], stride: number, off: number) => { const r = Buffer.alloc(a.length * S); a.forEach((x, i) => { for (let q = 0; q < S; q++) r[i * S + q] = x[q * stride + off]; }); return r; };
  let h = Buffer.from(JSON.stringify(hd)); while ((h.length + 4) % 4) h = Buffer.concat([h, Buffer.from(' ')]); const l4 = Buffer.alloc(4); l4.writeUInt32LE(h.length);
  const gz = gzipSync(Buffer.concat([l4, h, Buffer.from(Uint32Array.from(tiles).buffer), Buffer.from(Float32Array.from(scale).buffer), ...[0, 1, 2].map((i) => plane(c0, 4, i)), ...[0, 1, 2].map((i) => plane(c1, 4, i)), Buffer.from(Uint32Array.from(dt).buffer), Buffer.from(Float32Array.from(ds).buffer), plane(dd, 1, 0)]), { level: 9 });
  mkdirSync('public/hd/bake', { recursive: true }); writeFileSync(`public/hd/bake/${mission}.bin`, gz);
  console.log(`  wrote public/hd/bake/${mission}.bin ${(gz.length / 1048576).toFixed(1)} MB, ${tiles.length}+${dt.length} tiles, ${((Date.now() - t0) / 1000) | 0}s`);
  console.log(`  ${(await import('./hd-mend')).mendFile(`public/hd/bake/${mission}.bin`, b)} points inside things mended`);
  if (LIFT.has(mission)) await (await import('./hd-lift')).lift(mission);
}
/** keep memory down while the workers run */
function pack(a: Float32Array) { return a; }
