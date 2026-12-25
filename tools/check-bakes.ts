// npx tsx tools/check-bakes.ts [mission...]   Fails if any mission's baked light does not belong to its current level.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadLevel } from './bake-common';
import { fingerprint, layoutSamples } from '../src/world/soup';
const list = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync('src/missions').filter((f) => /^m\d+_.*\.ts$/.test(f)).map((f) => f.slice(0, -3));
let bad = 0;
for (const m of list) {
  const f = `public/bake/${m}.bin`; if (!existsSync(f)) { console.log(`${m}: no baked light`); bad++; continue; }
  const raw = gunzipSync(readFileSync(f)), head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString()), b = await loadLevel(m), total = layoutSamples(b).total, ok = head.hash === fingerprint(b) && head.total === total;
  console.log(`${m}: ${ok ? 'ok' : `STALE (baked ${head.total} samples, level has ${total})`}`); /* STALE_OK=<mission>: a difference one knows about (say, a new lamp that only glows) may go out while the new bake waits */ if (!ok && process.env.STALE_OK !== m) bad++;
}
process.exit(bad ? 1 : 0);
