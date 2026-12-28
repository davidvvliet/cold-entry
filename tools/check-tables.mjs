// node tools/check-tables.mjs [folder]   No fixed table inside a shader. A `const` or `let` array read at a place only the pixel knows is laid out anew for each look: 64 lines of stains took 13 ms for one man (docs/TWO-LOOKS.md).
// Reads the sources, needs no browser. Up to 16 lines pass; more belong in a buffer (`Marked` in hdPeopleMat.ts) or a small texture.
import { readdirSync, readFileSync } from 'node:fs';
const root = process.argv[2] ?? new URL('../src', import.meta.url).pathname, most = 16; let bad = 0, seen = 0;
for (const f of readdirSync(root, { recursive: true })) {
  if (!/\.(ts|js|wgsl|glsl)$/.test(f)) continue; const s = readFileSync(`${root}/${f}`, 'utf8');
  for (const m of s.matchAll(/\barray\s*<\s*[\w<>]+\s*,\s*([^>]+?)\s*>\s*\(|\b(?:float|int|uint|[iu]?vec[234]|mat[234])\s*\[\s*(\w*)\s*\]\s*\(/g)) { // WGSL, then GLSL
    seen++; const n = m[1] ?? m[2], line = s.slice(0, m.index).split('\n').length; if (Number(n) <= most) continue; bad++; console.log(`FAIL  src/${f}:${line}  a table of ${n || 'unknown length'} inside a shader`);
  }
}
console.log(`${seen} tables written into shaders, ${bad ? `${bad} too long` : 'none too long'}`); process.exit(bad ? 1 : 0);
