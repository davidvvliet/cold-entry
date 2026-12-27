// node tools/hd-cuts.mjs [--check]   Writes public/hd/cuts.json: how many bytes of each realistic picture hold its sizes up to 256 pixels. The game asks for that much before the first picture and for the rest while one plays (src/core/hd/stream.ts).
//                                    To be run whenever a .ktx2 is new or changed; --check fails if that was forgotten (tools/hd-files.mjs asks too). A file that is not on the list, or whose number is wrong, comes whole: slower, never wrong.
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync, writeFileSync } from 'node:fs'; import { join, relative } from 'node:path';
const FIRST = 256 /* the same as in stream.ts */, LEAST = 24e3 /* less than this is not worth a second request */, pub = new URL('../public/hd/', import.meta.url).pathname.replace(/^\/(?=[A-Z]:)/, ''), OUT = join(pub, 'cuts.json');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
/** Bytes of the small sizes of one picture, or 0 if it comes whole. */
function cut(f) {
  const b = Buffer.alloc(80 + 24 * 16), fd = openSync(f), size = statSync(f).size; readSync(fd, b, 0, b.length, 0); closeSync(fd); const u = (o) => b.readUInt32LE(o), n = u(40), side = Math.max(u(20), u(24)), L = Array.from({ length: n }, (_, i) => [Number(b.readBigUInt64LE(80 + i * 24)), Number(b.readBigUInt64LE(88 + i * 24))]);
  let k = 0; while (side >> k > FIRST) k++; if (!k || k >= n || (side >> (n - 1)) > 4) return 0; // small already, or without its small sizes
  if (L.some((l, i) => i && l[0] + l[1] > L[i - 1][0])) throw new Error(`${f}: the small sizes do not come first`); const end = L[k][0] + L[k][1]; return size - end >= LEAST ? end : 0;
}
export function cuts(dir = pub) { const out = {}; for (const f of walk(dir).filter((f) => f.endsWith('.ktx2')).sort()) { const n = cut(f); if (n) out[relative(dir, f).split('\\').join('/')] = n; } return out; }
/** What is wrong with a folder that is to be published: nothing, or a sentence. Entries of pictures left out do no harm; a missing or wrong one makes that picture come whole before the first look. */
export function wrong(dir) { const L = join(dir, 'cuts.json'); if (!existsSync(L)) return 'hd/cuts.json is not there (is it in tools/hd-released.json?): every picture would come whole'; const had = JSON.parse(readFileSync(L, 'utf8')), bad = Object.entries(cuts(dir)).filter(([f, n]) => had[f] !== n).map(([f]) => f), old = Object.keys(had).filter((f) => existsSync(join(dir, f)) && !cut(join(dir, f))); return bad.length + old.length ? `public/hd/cuts.json is out of date for ${bad.length + old.length} pictures (${[...bad, ...old].slice(0, 5).join(', ')}): node tools/hd-cuts.mjs` : ''; }
const text = () => JSON.stringify(cuts()).replace(/,"/g, ',\n"') + '\n';
/** Is the list of the day? */ export const fresh = () => existsSync(OUT) && readFileSync(OUT, 'utf8') === text();
if (process.argv[1]?.endsWith('hd-cuts.mjs')) {
  if (process.argv.includes('--check')) { if (!fresh()) { console.log('public/hd/cuts.json is out of date: node tools/hd-cuts.mjs'); process.exit(1); } console.log('public/hd/cuts.json is up to date'); }
  else { writeFileSync(OUT, text()); const c = cuts(), all = Object.keys(c).reduce((s, f) => s + statSync(join(pub, f)).size, 0), first = Object.values(c).reduce((s, x) => s + x, 0); console.log(`${Object.keys(c).length} pictures in two parts: ${(first / 1e6).toFixed(1)} MB first, ${((all - first) / 1e6).toFixed(1)} MB later`); }
}
