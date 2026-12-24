// npx tsx tools/hd-means.ts   Mean brightness of every classic texture, so that the realistic sets can be held to the same overall tone (rule 1 in docs/HD.md).
import { writeFileSync } from 'node:fs';
import { meanColors } from './bake-common';
const m = await meanColors(), o: Record<string, number[]> = {}; for (const k of Object.keys(m).sort()) o[k] = m[k].map((x) => +x.toFixed(4)); writeFileSync('src/core/hd/means.json', JSON.stringify(o)); console.log(Object.keys(o).length, 'textures');
