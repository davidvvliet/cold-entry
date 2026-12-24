// Palettes the baked textures: node pack.mjs <raw folder> <out folder>
import sharp from 'sharp'; import { readdirSync, statSync } from 'node:fs';
const [raw, out] = process.argv.slice(2); let n = 0;
for (const f of readdirSync(raw).filter((f) => f.endsWith('.png'))) { await sharp(`${raw}/${f}`).png({ palette: true, colours: f.startsWith('hair') ? 64 : 160, dither: 0.6, effort: 9 }).toFile(`${out}/${f}`); n += statSync(`${out}/${f}`).size; }
console.log('textures', n >> 10, 'KB');
