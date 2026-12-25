// node tools/ktx-half.mjs [--to 1024] <file.ktx2 ..>   Halves KTX2 pictures in place without painting them again: the largest size inside is dropped, the next one becomes the largest. Nothing is recompressed, so nothing is lost but the size.
// --to n: halves until neither side is larger than n. For pictures nobody gets close to: see docs/HD.md on weight per mission. Prints before and after.
import { readFileSync, writeFileSync } from 'node:fs';
export function half(b) {
  const u = (o) => b.readUInt32LE(o), n = u(40), scheme = u(44); if (n < 2) throw new Error('has only one size inside'); if (u(28) || u(32) > 1 || u(36) !== 1) throw new Error('only plain 2D pictures');
  const L = Array.from({ length: n }, (_, i) => ({ at: Number(b.readBigUInt64LE(80 + i * 24)), len: Number(b.readBigUInt64LE(88 + i * 24)), raw: b.readBigUInt64LE(96 + i * 24) })).slice(1);
  const dfd = b.subarray(u(48), u(48) + u(52)), kvd = b.subarray(u(56), u(56) + u(60)), so = Number(b.readBigUInt64LE(64)), sl = Number(b.readBigUInt64LE(72)); let sgd = b.subarray(so, so + sl);
  if (scheme === 1) sgd = Buffer.concat([sgd.subarray(0, 20), sgd.subarray(40)]); /* BasisLZ: one note of 20 bytes per size after a head of 20 */ else if (scheme !== 2) throw new Error('unknown packing ' + scheme);
  const head = Buffer.alloc(80 + L.length * 24); b.copy(head, 0, 0, 80); head.writeUInt32LE(Math.max(1, u(20) >> 1), 20); head.writeUInt32LE(Math.max(1, u(24) >> 1), 24); head.writeUInt32LE(n - 1, 40);
  const parts = [head]; let at = head.length; const put = (x) => { const o = at; parts.push(x); at += x.length; return o; }, align = (k) => { const r = (k - at % k) % k; if (r) put(Buffer.alloc(r)); };
  head.writeUInt32LE(put(dfd), 48); if (kvd.length) { head.writeUInt32LE(put(kvd), 56); } if (sgd.length) { align(8); head.writeBigUInt64LE(BigInt(put(sgd)), 64); head.writeBigUInt64LE(BigInt(sgd.length), 72); }
  for (let i = L.length - 1; i >= 0; i--) { const l = L[i], o = put(b.subarray(l.at, l.at + l.len)); head.writeBigUInt64LE(BigInt(o), 80 + i * 24); head.writeBigUInt64LE(BigInt(l.len), 88 + i * 24); head.writeBigUInt64LE(l.raw, 96 + i * 24); }
  return Buffer.concat(parts);
}
if (process.argv[1]?.endsWith('ktx-half.mjs')) {
  const a = process.argv.slice(2), k = a.indexOf('--to'), to = k >= 0 ? +a.splice(k, 2)[1] : 0; let was = 0, is = 0;
  for (const f of a) { let b = readFileSync(f); const s = b.length, w = b.readUInt32LE(20), h = b.readUInt32LE(24); if (to) while (Math.max(b.readUInt32LE(20), b.readUInt32LE(24)) > to) b = half(b); else b = half(b); if (b.length !== s) writeFileSync(f, b); was += s; is += b.length; console.log(`${f}: ${w}x${h} ${(s / 1e6).toFixed(2)} MB -> ${b.readUInt32LE(20)}x${b.readUInt32LE(24)} ${(b.length / 1e6).toFixed(2)} MB`); }
  console.log(`${a.length} files, ${(was / 1e6).toFixed(1)} -> ${(is / 1e6).toFixed(1)} MB`);
}
