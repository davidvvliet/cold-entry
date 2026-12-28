// npx tsx tools/check-bakes.ts [mission...]   Fails if any mission's baked light does not belong to its current level.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadLevel } from './bake-common';
import { fingerprint, layoutSamples } from '../src/world/soup';
const list = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync('src/missions').filter((f) => /^m\d+_.*\.ts$/.test(f)).map((f) => f.slice(0, -3));
/** missions that are still being built stand in no menu and in no release */ const hidden = /HIDDEN[^=]*= \[(.*?)\]/.exec(readFileSync('src/missions/index.ts', 'utf8'))?.[1] ?? '';
let bad = 0;
for (const m of list) {
  const f = `public/bake/${m}.bin`; if (!existsSync(f)) { const draft = hidden.includes(`'${m}'`); console.log(`${m}: no baked light${draft ? ' yet, and in no menu' : ''}`); if (!draft) bad++; continue; }
  const raw = gunzipSync(readFileSync(f)), head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString()), b = await loadLevel(m), total = layoutSamples(b).total, ok = head.hash === fingerprint(b) && head.total === total;
  console.log(`${m}: ${ok ? 'ok' : `STALE (baked ${head.total} samples, level has ${total})`}`); /* STALE_OK=<mission>: a difference one knows about (say, a new lamp that only glows) may go out while the new bake waits */ if (!ok && process.env.STALE_OK !== m) bad++;
  // the realistic light: the game refuses only a sheet of another size; one of the right size but of an older level it shows with a mere console line, so say it here
  const h = `public/hd/bake/${m}.bin`; if (existsSync(h)) { let r = readFileSync(h); if (r[0] === 0x1f) r = gunzipSync(r); const g = JSON.parse(r.subarray(4, 4 + r.readUInt32LE(0)).toString()) as { hash: string }; if (g.hash !== fingerprint(b)) console.log(`${m}: realistic light OUT OF DATE (${g.hash}, level ${fingerprint(b)})`); }
}
process.exit(bad ? 1 : 0);
