// npx tsx tools/bake.ts <mission|all> [--rays 64] [--workers 3]
import { Worker } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { totalmem } from 'node:os';
import { loadLevel, meanColors, prepare } from './bake-common';
import { slot } from './slot.mjs'; await slot('bake', 1, process.env.CE_FIRST ? { first: true } : undefined);
import { fingerprint } from '../src/world/soup';

const args = process.argv.slice(2), opt = (k: string, d: number) => { const i = args.indexOf('--' + k); return i < 0 ? d : +args[i + 1]; };
const RAYS = opt('rays', 64), W = Math.min(opt('workers', 3), totalmem() > 12e9 ? 4 : 2), BOUNCES = opt('bounces', 3);
const list = args[0] === 'all' ? readdirSync('src/missions').filter((f) => /^m\d.*\.ts$/.test(f)).map((f) => f.slice(0, -3)) : [args[0]];
for (const m of list) await bake(m);
process.exit(0);

async function bake(mission: string) {
  const t0 = Date.now(), b = await loadLevel(mission), ctx = prepare(b, await meanColors()), N = ctx.lay.total;
  console.log(`${mission}: ${b.vols.length} volumes, ${b.faces.length} faces, atlas ${b.atlas.w}x${b.atlas.h}, ${ctx.lay.texels} texels, ${ctx.lay.probes.first - ctx.lay.texels} vertices, probes ${ctx.lay.probes.n.join('x')} step ${ctx.lay.probes.step}, ${b.lights.length} lights`);
  const hitB = new SharedArrayBuffer(N * RAYS * 4), valB = new SharedArrayBuffer(N), hit = new Int32Array(hitB), valid = new Uint8Array(valB);
  const direct: { idx: Int32Array[]; val: Float32Array[] }[] = b.lights.map(() => ({ idx: [], val: [] }));
  const jobs: object[] = [], CH = Math.ceil(N / 60); for (let i = 0; i < N; i += CH) jobs.push({ kind: 'gather', from: i, to: Math.min(N, i + CH) });
  const jobs2: object[] = []; b.lights.forEach((l, i) => { if (l.type === 'sun') for (let k = 0; k < N; k += CH * 4) jobs2.push({ kind: 'direct', light: i, from: k, to: Math.min(N, k + CH * 4) }); else jobs2.push({ kind: 'direct', light: i, from: 0, to: N }); });
  const ws = Array.from({ length: W }, () => new Worker(new URL('./bake-boot.mjs', import.meta.url), { workerData: { mission, rays: RAYS, buf: { hit: hitB, valid: valB } } }));
  try {
    const run = (js: object[]) => new Promise<void>((res, rej) => {
      let k = 0, done = 0; if (!js.length) return res();
      for (const w of ws) { const next = () => { if (k < js.length) w.postMessage(js[k++]); }; w.removeAllListeners('message'); w.removeAllListeners('error'); w.on('error', rej); w.on('message', (m) => { if (m.kind === 'direct') { direct[m.light].idx.push(m.idx); direct[m.light].val.push(m.val); } if (++done === js.length) res(); next(); }); next(); }
    });
    await Promise.all(ws.map((w) => new Promise<void>((r, j) => { w.once('message', () => r()); w.once('error', j); })));
    await run(jobs); console.log(`  gathered ${(Date.now() - t0) / 1000 | 0}s`);
    await run(jobs2); console.log(`  direct ${(Date.now() - t0) / 1000 | 0}s`);
  } finally { await Promise.all(ws.map((w) => w.terminate())); }

  // layers: ambient/sky first, then lights grouped by (group || id)
  const names: string[] = ['@ambient'], members: number[][] = [[]];
  b.lights.forEach((l, i) => { const k = (l.flash ? '!' : '') + (l.group && !l.breakable ? l.group : l.id); const at = names.indexOf(k); if (at < 0) { names.push(k); members.push([i]); } else members[at].push(i); });
  const out: Buffer[] = [], meta: { name: string; max: number; bytes: number; mono: boolean }[] = [], bar = [1, 1, 1];
  const E = new Float32Array(N * 3), cur = new Float32Array(N * 3), nxt = new Float32Array(N * 3), A = ctx.albedo;
  for (let L = 0; L < names.length; L++) {
    E.fill(0); cur.fill(0);
    if (L === 0) { for (let s = 0; s < N; s++) { if (!valid[s]) continue; let sky = 0; for (let k = 0; k < RAYS; k++) if (hit[s * RAYS + k] === -1) sky++; sky /= RAYS; for (let c = 0; c < 3; c++) cur[s * 3 + c] = b.ambient[c] + b.sky[c] * sky; } }
    else for (const li of members[L]) { const l = b.lights[li]; direct[li].idx.forEach((idx, q) => { const v = direct[li].val[q]; for (let i = 0; i < idx.length; i++) for (let c = 0; c < 3; c++) cur[idx[i] * 3 + c] += v[i] * l.color[c]; }); }
    let any = false; for (let i = 0; i < N * 3; i++) { E[i] = cur[i]; if (cur[i]) any = true; }
    if (any) for (let bo = 0; bo < BOUNCES; bo++) {
      nxt.fill(0);
      for (let s = 0; s < N; s++) {
        if (!valid[s]) continue; let r = 0, g = 0, bl = 0; const q = s * RAYS;
        for (let k = 0; k < RAYS; k++) { const h = hit[q + k]; if (h < 0) continue; const j = h * 3; r += cur[j] * A[j]; g += cur[j + 1] * A[j + 1]; bl += cur[j + 2] * A[j + 2]; }
        nxt[s * 3] = r / RAYS; nxt[s * 3 + 1] = g / RAYS; nxt[s * 3 + 2] = bl / RAYS;
      }
      smoothCharts(nxt);
      for (let i = 0; i < N * 3; i++) { E[i] += nxt[i]; cur[i] = nxt[i]; }
    }
    dilate(E);
    const e = encode(E, names[L][0] === '!'); out.push(e.buf); meta.push({ name: names[L], max: e.max, bytes: e.buf.length, mono: names[L][0] === '!' });
  }
  void bar;
  const head = Buffer.from(JSON.stringify({ v: 2, hash: fingerprint(b), total: N, layers: meta })); const hl = Buffer.alloc(4); hl.writeUInt32LE(head.length);
  const gz = gzipSync(Buffer.concat([hl, head, ...out]), { level: 9 });
  mkdirSync('public/bake', { recursive: true }); writeFileSync(`public/bake/${mission}.bin`, gz);
  console.log(`  wrote public/bake/${mission}.bin ${(gz.length / 1024).toFixed(0)} KB, ${names.length} layers, ${((Date.now() - t0) / 1000).toFixed(0)}s`);

  function smoothCharts(a: Float32Array) {
    const tmp = new Float32Array(3 * 512 * 512);
    for (const c of b.charts) {
      for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) {
        let w = 0, r = 0, g = 0, bl = 0;
        for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const i2 = i + x, j2 = j + y; if (i2 < 0 || j2 < 0 || i2 >= c.tw || j2 >= c.th) continue; const s = c.first + j2 * c.tw + i2; if (!valid[s]) continue; const k = x === 0 && y === 0 ? 2 : 1; w += k; r += a[s * 3] * k; g += a[s * 3 + 1] * k; bl += a[s * 3 + 2] * k; }
        const t = (j * c.tw + i) * 3; tmp[t] = w ? r / w : 0; tmp[t + 1] = w ? g / w : 0; tmp[t + 2] = w ? bl / w : 0;
      }
      a.set(tmp.subarray(0, c.tw * c.th * 3), c.first * 3);
    }
  }
  /** Texels buried in walls or hidden by cuts take the average of good neighbours. */
  function dilate(a: Float32Array) {
    for (const c of b.charts) {
      const ok = valid.slice(c.first, c.first + c.tw * c.th); if (!ok.includes(0)) continue;
      for (let pass = 0; pass < 3; pass++) {
        const now = ok.slice();
        for (let j = 0; j < c.th; j++) for (let i = 0; i < c.tw; i++) {
          const k = j * c.tw + i; if (now[k]) continue; let w = 0; const q = [0, 0, 0];
          for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const i2 = i + x, j2 = j + y; if (i2 < 0 || j2 < 0 || i2 >= c.tw || j2 >= c.th || !now[j2 * c.tw + i2]) continue; w++; for (let e = 0; e < 3; e++) q[e] += a[(c.first + j2 * c.tw + i2) * 3 + e]; }
          if (w) { for (let e = 0; e < 3; e++) a[(c.first + k) * 3 + e] = q[e] / w; ok[k] = 1; }
        }
      }
    }
  }
  /** Sparse runs: varint skip, varint length, then square-root coded bytes. */
  function encode(a: Float32Array, mono: boolean) {
    let max = 0; for (let i = 0; i < a.length; i++) if (a[i] > max) max = a[i]; max = Math.min(max, 12) || 1;
    const q = (x: number) => Math.min(255, Math.round(Math.sqrt(Math.min(1, x / max)) * 255)), runs: number[] = [], data: number[] = [];
    const vi = (o: number[], x: number) => { while (x > 127) { o.push((x & 127) | 128); x >>>= 7; } o.push(x); };
    const live = (s: number) => a[s * 3] + a[s * 3 + 1] + a[s * 3 + 2] > 0.0022;
    let s = 0, last = 0;
    while (s < N) {
      if (!live(s)) { s++; continue; }
      let e = s; while (e < N && (live(e) || (e + 1 < N && live(e + 1)))) e++;
      vi(runs, s - last); vi(runs, e - s);
      for (let i = s; i < e; i++) { if (mono) data.push(q(a[i * 3] * 0.3 + a[i * 3 + 1] * 0.59 + a[i * 3 + 2] * 0.11)); else data.push(q(a[i * 3]), q(a[i * 3 + 1]), q(a[i * 3 + 2])); }
      last = s = e;
    }
    const h = Buffer.alloc(8); h.writeUInt32LE(runs.length, 0); h.writeUInt32LE(data.length, 4);
    // de-interleave for better compression
    const d = Buffer.from(data); if (!mono) { const n = data.length / 3; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) d[c * n + i] = data[i * 3 + c]; }
    return { max, buf: Buffer.concat([h, Buffer.from(runs), d]) };
  }
}
