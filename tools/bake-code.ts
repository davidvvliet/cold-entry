// How one layer of baked light is written into public/bake/<mission>.bin, and read back (the game's own reader is addLayer in src/world/level.ts).
/** Sparse runs: varint skip, varint length, then square-root coded bytes. */
export function encode(a: Float32Array, mono: boolean, N: number) {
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
/** The light of every sample, three numbers each. */
export function decode(b: Buffer, max: number, mono: boolean, N: number): Float32Array {
  const rl = b.readUInt32LE(0), dl = b.readUInt32LE(4), runs = b.subarray(8, 8 + rl), data = b.subarray(8 + rl, 8 + rl + dl), n = mono ? dl : dl / 3, a = new Float32Array(N * 3), v = (x: number) => (x / 255) ** 2 * max; let r = 0, s = 0, i = 0;
  const vi = () => { let x = 0, sh = 0, c; do { c = runs[r++]; x |= (c & 127) << sh; sh += 7; } while (c & 128); return x; };
  while (r < rl) { s += vi(); const len = vi(); for (let e = 0; e < len; e++, i++, s++) for (let c = 0; c < 3; c++) a[s * 3 + c] = v(data[mono ? i : c * n + i]); }
  return a;
}
