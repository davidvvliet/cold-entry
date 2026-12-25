// npx tsx tools/hd-mend.ts <mission ..>   Mends dark patches in public/hd/bake/<mission>.bin: see `mend`. hd-bake does it by itself; for files from elsewhere run it once. A mended file says so in its head and is left alone.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { hdBuilder, hdLayout, probePos, TILE, type HdHead, type HdLayout } from '../src/core/hd/layout'; import type { LevelBuilder } from '../src/world/builder';

type Block = { first: number; n: number };
/** Points of the light grid that lie inside a thing (a flight of stairs, a stack of crates) got no light and are stored black, and whatever is read next to them comes out as a dark patch. They take over the light of their neighbours in the same room, those above first, for that is the side one looks at. Points inside walls stay black: nothing may leak from one room into the next. */
function mend(b: LevelBuilder, lay: HdLayout, n: number, t1: Uint32Array, s1: Float32Array, pl: Uint8Array, m: number, t2: Uint32Array, s2: Float32Array, pd: Uint8Array, ind: Block[], dir: Block[]): number {
  const g = lay.grid, [X, Y, Z] = g.n, S = TILE * TILE, TW = lay.w / TILE, live = new Uint8Array(X * Y * Z), spot = new Int32Array(lay.w * (lay.h - lay.chartsH)).fill(-1), T0 = lay.chartsH * lay.w;
  const texel = (i: number, j: number, k: number) => (lay.chartsH + Math.floor(j / g.perRow) * (Z + 1) + k) * lay.w + (j % g.perRow) * (X + 1) + i, id = (i: number, j: number, k: number) => (j * Z + k) * X + i;
  for (let j = 0; j < Y; j++) for (let k = 0; k < Z; k++) for (let i = 0; i < X; i++) spot[texel(i, j, k) - T0] = id(i, j, k);
  const mark = (cnt: number, at: Uint32Array, lit: (o: number) => boolean) => { for (let q = 0; q < cnt; q++) { const x = at[q] % TW * TILE, y = Math.floor(at[q] / TW) * TILE; if (y + TILE <= lay.chartsH) continue; for (let e = 0; e < S; e++) { const c = (y + (e >> 3)) * lay.w + x + (e & 7) - T0; if (c >= 0 && spot[c] >= 0 && !live[spot[c]] && lit(q * S + e)) live[spot[c]] = 1; } } };
  const P = n * S; mark(n, t1, (o) => pl[o] + pl[P + o] + pl[P * 2 + o] > 0); mark(m, t2, (o) => pd[o] > 0);
  const heal: { t: number; from: [number, number][] }[] = [];
  for (let turn = 0; turn < 2; turn++) { // two points deep: more is never seen
    const now: number[] = []; for (let j = 0; j < Y; j++) for (let k = 0; k < Z; k++) for (let i = 0; i < X; i++) {
      if (live[id(i, j, k)]) continue; const near: [number, number, number, number][] = []; for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) for (let a = -1; a < 2; a++) { const x = i + a, y = j + c, z = k + d; if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z || !live[id(x, y, z)]) continue; near.push([x, y, z, (c > 0 ? 4 : c ? 0.15 : 1) / (a * a + c * c + d * d)]); }
      if (!near.length) continue; const p = probePos(lay, i, j, k); if (!b.isAir(p)) continue; const v = b.volAt(p), from = near.filter((q) => b.volAt(probePos(lay, q[0], q[1], q[2])) === v).map(([x, y, z, w]): [number, number] => [texel(x, y, z), w]); if (!from.length) continue; const t = from.reduce((s, q) => s + q[1], 0); for (const q of from) q[1] /= t; heal.push({ t: texel(i, j, k), from }); now.push(id(i, j, k)); } for (const q of now) live[q] = 1;
  }
  if (!heal.length) return 0;
  // every circuit by itself: a lamp that goes out must go out in the mended places too. The values are stored as roots, each tile with a scale of its own
  const each = (B: Block[], at: Uint32Array, scale: Float32Array, set: (to: number, from: [number, number][], max: number) => void) => { for (const q of B) { const own = new Map<number, number>(); for (let i = q.first; i < q.first + q.n; i++) own.set(at[i], i); const place = (t: number) => { const x = t % lay.w, y = Math.floor(t / lay.w), i = own.get(Math.floor(y / TILE) * TW + Math.floor(x / TILE)); return i === undefined ? -1 : i * S + (y % TILE) * TILE + x % TILE; }; for (const h of heal) { const to = place(h.t); if (to < 0) continue; const from = h.from.map(([t, w]): [number, number] => [place(t), w]).filter((e) => e[0] >= 0); if (from.length) set(to, from, scale[Math.floor(to / S)]); } } };
  const mix = (d: Uint8Array, off: number, to: number, from: [number, number][], max: number, scale: Float32Array) => { let v = 0; for (const [o, w] of from) v += (d[off + o] / 255) ** 2 * scale[Math.floor(o / S)] * w; d[off + to] = Math.min(255, Math.round(Math.sqrt(v / Math.max(max, 1e-9)) * 255)); };
  each(ind, t1, s1, (to, from, max) => { for (let c = 0; c < 3; c++) mix(pl, P * c, to, from, max, s1); let all = 0; for (const q of from) all += q[1]; for (let c = 3; c < 6; c++) { let v = 0; for (const [o, w] of from) v += pl[P * c + o] * w; pl[P * c + to] = Math.round(v / all); } }); if (m) each(dir, t2, s2, (to, from, max) => mix(pd, 0, to, from, max, s2)); return heal.length;
}

/** Returns how many points were mended, or -1 if the file was already. */
export function mendFile(file: string, b: LevelBuilder): number {
  const lay = hdLayout(b); let raw = readFileSync(file); if (raw[0] === 0x1f) raw = gunzipSync(raw); const hl = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + hl).toString()) as HdHead & { mended?: number }; if (head.mended !== undefined) return -1;
  if (head.w !== lay.w || head.h !== lay.h) throw new Error(`${file} was made for another level`); const body = new Uint8Array(raw.subarray(4 + hl)), S = TILE * TILE, sum = (l: { n: number }[]) => l.reduce((s, q) => s + q.n, 0), n = sum(head.layers), m = sum(head.lamps);
  let o = 0; const words = (c: number) => { const a = body.slice(o, o + c * 4).buffer; o += c * 4; return a; }, t1 = new Uint32Array(words(n)), s1 = new Float32Array(words(n)), pl = body.subarray(o, o + n * S * 6); o += n * S * 6; const t2 = new Uint32Array(words(m)), s2 = new Float32Array(words(m)), pd = body.subarray(o, o + m * S), blocks = (l: { n: number }[]) => { let a = 0; return l.map((q) => ({ first: (a += q.n) - q.n, n: q.n })); };
  head.mended = mend(b, lay, n, t1, s1, pl, m, t2, s2, pd, blocks(head.layers), blocks(head.lamps)); let h = Buffer.from(JSON.stringify(head)); while (h.length % 4) h = Buffer.concat([h, Buffer.from(' ')]); const len = Buffer.alloc(4); len.writeUInt32LE(h.length); writeFileSync(file, gzipSync(Buffer.concat([len, h, body]), { level: 9 })); return head.mended;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const id of process.argv.slice(2)) {
  const f = `public/hd/bake/${id}.bin`; if (!existsSync(f)) { console.log(`${id}: no light`); continue; } const { build } = await import(`../src/missions/${id}.ts`) as { build(b: LevelBuilder): void }, k = mendFile(f, hdBuilder(build)); console.log(`${id}: ${k < 0 ? 'mended before' : k + ' points mended'}`);
}
