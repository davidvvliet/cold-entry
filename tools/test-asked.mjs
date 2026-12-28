// node tools/test-asked.mjs [--spare] [list.json]   No browser. Fails when a realistic model was made and no mission asks for it: then the game draws the classic shape there and says nothing.
//   1  a model of which no version is on tools/hd-released.json (what the missions asked for when it was made: tools/hd-files.mjs)
//   2  a part of a model (needle, tap, lamp) that is not on it, while others are
//   3  piece('name') in a mission, with a realistic model, and the name is not in src/core/hd/later.json for that mission; or a name there that has no model
// Versions nobody happens to use (a fallen bottle) are only counted; --spare lists them. What is left out on purpose stands in LEFT with its reason, and an entry there that is no longer needed fails, too.
import { readFileSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(f, 'utf8')), a = process.argv.slice(2), file = a.find((x) => x.endsWith('.json'));
const LEFT = {
  'm11_seat part=harness': 'the belts of the pilots\' seats, laid aside when the men sit in them',
  op_curtain: 'the great curtain of Venice is sewn by the mission itself (m10/velvet.ts), with folds that hang and gather',
  op_lamp: 'the foyer of Venice has its lanterns from op_lantern',
  op_ropelock: 'the pin rail of Venice has its eight rope locks built in',
};
const index = json(join(root, 'public/hd/props/index.json')), props = index.props ?? index, asked = new Set(json(file ?? join(root, 'tools/hd-released.json')).files), later = json(join(root, 'src/core/hd/later.json')), bad = [], spare = [], used = new Set();
const say = (key, text) => { if (key in LEFT) used.add(key); else bad.push(text); };
for (const [name, e] of Object.entries(props)) {
  if (!Array.isArray(e?.variants)) continue; const off = e.variants.filter((v) => !asked.has('props/' + v.file)); if (!off.length) continue;
  if (off.length === e.variants.length) { say(name, `${name}: a realistic model, and no mission asks for it (${off.length} version${off.length > 1 ? 's' : ''})`); continue; }
  for (const v of off) { const o = v.opts ?? {}; if ('part' in o && !e.variants.some((w) => w.opts?.part === o.part && asked.has('props/' + w.file))) say(`${name} part=${o.part}`, `${name}, part ${o.part}: never asked for, while other parts are`); else spare.push(`${name} ${JSON.stringify(o)}`); }
}
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : []; });
for (const p of walk(join(root, 'src/missions'))) { const id = p.slice(join(root, 'src/missions').length + 1).match(/^m\d+/)?.[0], t = readFileSync(p, 'utf8'); if (!id || !/from '(\.\.\/)+core\/piece'/.test(t)) continue;
  for (const [, name] of t.matchAll(/\bpiece\('(\w+)'/g)) if (name in props && !later[id]?.includes(name)) say(`${id} ${name}`, `${id}: piece('${name}') is made by the mission, and later.json does not name it for ${id}`); }
for (const [id, l] of Object.entries(later)) for (const name of l) if (!(name in props)) bad.push(`later.json, ${id}: there is no realistic model ${name}`);
for (const k of Object.keys(LEFT)) if (!used.has(k)) bad.push(`LEFT in tools/test-asked.mjs: "${k}" is no longer needed`);
if (a.includes('--spare')) for (const s of spare) console.log('spare:', s);
for (const b of [...new Set(bad)]) console.log('FAIL', b); console.log(`${Object.keys(props).length} models; ${spare.length} spare versions; ${bad.length ? `${new Set(bad).size} faults` : 'every one is asked for'}`); process.exitCode = bad.length ? 1 : 0;
