/** Fingerprint and number of light samples: npx tsx tools/ways/fp.mts m4_pen m8_highwater */
import { loadLevel } from '../bake-common.ts';
import { fingerprint, layoutSamples } from '../../src/world/soup.ts';
for (const m of process.argv.slice(2)) { const b = await loadLevel(m); console.log(m, fingerprint(b), layoutSamples(b).total); }
