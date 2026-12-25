// node tools/hd-land/pack.mjs <mission> <folder with *.json, *.raw> <out .bin> <recipe .json>   Thins the height fields out, cuts them into pieces and packs them (meshopt inside gzip).
// File: u32 length of the header, header, then the buffers at the places the header names. Vertex: position 3 x u16 within the box of the piece, how thick it lies there u16 (65535 = 0.6 m), normal 3 x i8, shade u8 (128 = 1).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { dirname } from 'node:path'; import { gzipSync } from 'node:zlib'; import { MeshoptSimplifier as S, MeshoptEncoder as E } from 'meshoptimizer';
const [mission, dir, out, recipe] = process.argv.slice(2), R = JSON.parse(readFileSync(recipe, 'utf8')); await S.ready; await E.ready; const pieces = [], blobs = []; let at = 0, tris = 0, cast = 0;
const put = (u8) => { const o = at, pad = (4 - (u8.length % 4)) % 4; blobs.push(u8, new Uint8Array(pad)); at += u8.length + pad; return [o, u8.length]; };
for (const file of R.files) {
  const raw = readFileSync(`${dir}/${file}.raw`), list = JSON.parse(readFileSync(`${dir}/${file}.json`, 'utf8')); let o = 0;
  for (const p of list) {
    const V = new Float32Array(raw.buffer.slice(raw.byteOffset + o, raw.byteOffset + (o += p.v * 32))), I = new Uint32Array(raw.buffer.slice(raw.byteOffset + o, raw.byteOffset + (o += p.i * 4))), r = R.parts[p.name]; if (!r) throw new Error('no recipe for ' + p.name);
    const pos = new Float32Array(p.v * 3), att = new Float32Array(p.v * 5); for (let i = 0; i < p.v; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = V[i * 8 + k]; att[i * 5 + k] = V[i * 8 + 3 + k]; } att[i * 5 + 3] = V[i * 8 + 6]; att[i * 5 + 4] = V[i * 8 + 7]; }
    // thin out by rings: fine where the player comes near, coarser behind
    const err0 = S.getScale(pos, 3), [J, err] = S.simplifyWithAttributes(I, pos, 3, att, 5, [r.n ?? .3, r.n ?? .3, r.n ?? .3, .2, r.deep ?? 0], null, Math.min(I.length, r.tris * 3), (r.err ?? .3) / err0, r.lock ? ['LockBorder'] : []);
    const cut = new Map(); for (let t = 0; t < J.length; t += 3) { const c = [0, 1, 2].map((k) => (pos[J[t] * 3 + k] + pos[J[t + 1] * 3 + k] + pos[J[t + 2] * 3 + k]) / 3); let name = null; for (const z of r.cut) if (new Function('x', 'y', 'z', 'a', 'return ' + z.if)(c[0], c[1], c[2], (Math.atan2(c[0] - R.mid[0], -(c[2] - R.mid[1])) * 180 / Math.PI + 360) % 360)) { name = z.name; break; } if (!name) continue; if (!cut.has(name)) cut.set(name, []); cut.get(name).push(J[t], J[t + 1], J[t + 2]); }
    for (const [name, idx] of cut) {
      const z = r.cut.find((q) => q.name === name), map = new Map(), ix = new Uint32Array(idx.length); idx.forEach((v, i) => { let q = map.get(v); if (q === undefined) map.set(v, (q = map.size)); ix[i] = q; }); const old = [...map.keys()], n = old.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const v of old) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pos[v * 3 + k]); hi[k] = Math.max(hi[k], pos[v * 3 + k]); }
      const [remap, count] = E.reorderMesh(ix, true, true), B = new Uint8Array(count * 12), dv = new DataView(B.buffer), P3 = new Float32Array(count * 3);
      old.forEach((v, i) => { const q = remap[i]; if (q === 0xffffffff) return; for (let k = 0; k < 3; k++) { dv.setUint16(q * 12 + k * 2, Math.round((pos[v * 3 + k] - lo[k]) / Math.max(1e-6, hi[k] - lo[k]) * 65535), true); dv.setInt8(q * 12 + 8 + k, Math.round(att[v * 5 + k] * 127)); P3[q * 3 + k] = pos[v * 3 + k]; } dv.setUint16(q * 12 + 6, Math.round(Math.min(1, Math.max(0, att[v * 5 + 4] / .6)) * 65535), true); B[q * 12 + 11] = Math.max(1, Math.min(255, Math.round(att[v * 5 + 3] * 128))); });
      const q = { name, mat: p.mat, v: count, i: ix.length, lo, hi, up: z.up ?? r.up ?? [0, 1, 0], scale: r.scale ?? 1, ...(r.flat ? { flat: true } : {}), vb: put(E.encodeVertexBuffer(B, count, 12)), ib: put(E.encodeIndexBuffer(new Uint8Array(ix.buffer), ix.length, 4)) };
      if (r.cast) { let [c] = S.simplify(ix, P3, 3, Math.floor(ix.length * r.cast / 3) * 3, 1, []); c = new Uint32Array(c); E.reorderMesh(c.slice(), true, true); q.ci = c.length; q.cb = put(E.encodeIndexBuffer(new Uint8Array(c.buffer), c.length, 4)); cast += c.length / 3; }
      tris += ix.length / 3; pieces.push(q);
    }
    console.log(p.name, p.i / 3, '->', J.length / 3, 'triangles, off by', (err * err0).toFixed(3), 'm;', [...cut.keys()].join(' '));
  }
}
const head = new TextEncoder().encode(JSON.stringify({ v: 1, mission, leaves: R.leaves, pieces })), hp = Math.ceil((head.length + 4) / 4) * 4, all = new Uint8Array(hp + at); new DataView(all.buffer).setUint32(0, head.length, true); all.set(head, 4); let w = hp; for (const b of blobs) { all.set(b, w); w += b.length; }
const gz = gzipSync(all, { level: 9 }); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, gz); console.log(`${pieces.length} pieces, ${tris} triangles, ${cast} for shadows, ${(gz.length / 1e6).toFixed(2)} MB`);
