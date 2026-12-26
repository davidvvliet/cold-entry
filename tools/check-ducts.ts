// npx tsx tools/check-ducts.ts    Do the built ducts (public/hd/arch/*.bin) still fit their levels? If not, the game shows plain walls there and only says so in the console. Then: docs/HD-ROOMS.md, step 9.
import { readdirSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { hdBuilder } from '../src/core/hd/layout'; import { ductsFit, type DuctLevel } from '../src/core/hd/ductfit';
let bad = 0; const dir = new URL('../public/hd/arch/', import.meta.url);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.bin'))) {
  const id = f.slice(0, -4), z = readFileSync(new URL(f, dir)), raw = z[0] === 0x1f ? gunzipSync(z) : z, head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString());
  const m = await import(`../src/missions/${id}.ts`), ok = ductsFit(head.segs, hdBuilder(m.build) as unknown as DuctLevel); console.log(`${id}: ${ok ? 'ok' : 'BUILT FOR ANOTHER SHAPE'}`); if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
