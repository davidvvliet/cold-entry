// node tools/merge-lists.mjs   During a merge with conflicts: joins the lists both sides add to (materials.json, origin.json, hd/people/index.json, hd/materials.json, hd-released.json, the drawn list in docs/TEXTURES.md),
// name by name against their common ancestor, and stages them. A name that both sides changed differently is printed and stays unstaged with THEIR value: look at it.
import { execSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'; import { lines as people } from './hd-people/lines.mjs';
const sh = (c) => execSync(c, { maxBuffer: 1 << 28 }).toString(), open = sh('git diff --name-only --diff-filter=U').split('\n').filter(Boolean);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
for (const f of open) {
  if (f.endsWith('.json')) {
    const at = (n) => { try { const t = sh(`git show :${n}:${f}`); if (n !== 1) return t; try { JSON.parse(t); return t; } catch { return sh(`git show $(git merge-base HEAD MERGE_HEAD):${f}`); } } catch { return '{}'; } }, raw = at(2), [B, O, T] = [at(1), raw, at(3)].map((s) => JSON.parse(s)), clash = [];
    const join = (b, o, t, p) => { const r = {}; for (const k of new Set([...Object.keys(o), ...Object.keys(t)])) { const x = b?.[k], y = o[k], z = t[k], v = eq(y, z) || eq(x, z) ? y : eq(x, y) ? z : plain(y) && plain(z) ? join(x, y, z, p + '/' + k) : Array.isArray(y) && Array.isArray(z) && y.every((e) => typeof e === 'string') ? [...new Set([...y, ...z])].filter((e) => !(x ?? []).includes(e) || (y.includes(e) && z.includes(e))).sort() : (clash.push(p + '/' + k), z); if (v !== undefined) r[k] = v; } return r; };
    const m = plain(O) && plain(T) ? join(B, O, T, '') : join({ l: B }, { l: O }, { l: T }, '').l;
    // written as our side writes it: one name per line if it does so, else indented, else on one line
    const lines = raw.split('\n'), row = lines.find((l) => /^\s*"/.test(l)), sp = row && /": /.test(row), one = (v) => sp ? (plain(v) ? '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + one(x)).join(', ') + '}' : Array.isArray(v) ? '[' + v.map(one).join(', ') + ']' : JSON.stringify(v)) : JSON.stringify(v);
    const perName = plain(m) && row && lines.length <= Object.keys(O).length + 4, end = raw.endsWith('\n') ? '\n' : '';
    writeFileSync(f, f.endsWith('people/index.json') ? people(m) : (perName ? '{\n' + Object.entries(m).map(([k, v]) => row.match(/^\s*/)[0] + JSON.stringify(k) + (sp ? ': ' : ':') + one(v)).join(',\n') + '\n}' : JSON.stringify(m, null, row ? row.match(/^\s*/)[0].length : 0)) + end);
    console.log(`${f}: ours ${Object.keys(O).length}, theirs ${Object.keys(T).length}, joined ${Object.keys(m).length}${clash.length ? '  BOTH CHANGED: ' + clash.join(' ') : ''}`); if (!clash.length) sh(`git add "${f}"`);
  } else if (f === 'docs/TEXTURES.md') {
    const t = readFileSync(f, 'utf8').replace(/<<<<<<< .*\n([^\n]*)\n=======\n([^\n]*)\n>>>>>>> .*\n/g, (_, a, b) => [...new Set([...a.split(', '), ...b.split(', ')].map((x) => x.replace(/\.$/, '')))].sort().join(', ') + (a.endsWith('.') ? '.' : '') + '\n');
    writeFileSync(f, t); if (/^(<<<<<<<|>>>>>>>)/m.test(t)) console.log(f + ': STILL OPEN'); else { console.log(f + ': joined'); sh(`git add "${f}"`); }
  } else console.log(f + ': by hand');
}
