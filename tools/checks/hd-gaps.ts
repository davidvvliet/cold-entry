// npx tsx tools/checks/hd-gaps.ts <mission>   What a mission still borrows from classic in the realistic picture: props without a realistic twin and surfaces without a realistic set, largest first. Reads files only; props whose parts are taken over one by one (hd/pieces.ts) are listed too.
import { readFileSync } from 'node:fs';
import { LevelBuilder } from '../../src/world/builder';
import type { MeshBuilder } from '../../src/core/mesh';
const id = process.argv[2], P = JSON.parse(readFileSync('public/hd/props/index.json', 'utf8')).props, M = JSON.parse(readFileSync('public/hd/materials.json', 'utf8'));
const area = (d: MeshBuilder) => { const o = new Map<string, number>(); for (const [m, p] of d.parts) { const v = (p as unknown as { pos: number[] }).pos, ix = (p as unknown as { idx: number[] }).idx; let s = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map((k) => v[b + k] - v[a + k]), w = [0, 1, 2].map((k) => v[c + k] - v[a + k]); s += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } const n = String(m).split('#')[0]; o.set(n, (o.get(n) ?? 0) + s); } return o; };
const b = new LevelBuilder(), props = new Map<string, number>(), prop = LevelBuilder.prototype.prop;
(b as unknown as { prop: unknown }).prop = (n: string, ...a: unknown[]) => { props.set(n, (props.get(n) ?? 0) + 1); return (prop as (...q: unknown[]) => unknown).call(b, n, ...a); };
(await import(`../../src/missions/${id}.ts`)).build(b); const dyn = new Map<string, number>(); for (const d of (b as unknown as { dyn: { prop: string }[] }).dyn) dyn.set(d.prop, (dyn.get(d.prop) ?? 0) + 1); b.finish();
const real = (n: string) => { const e = M[n]; return !!(e?.map || (e?.by?.[id] && M[e.by[id]]?.map)); }, all = area(b.detail);
for (const f of b.faces) { const n = f.mat.split('#')[0], u = f.b.map((v, k) => v - f.a[k]), w = f.d.map((v, k) => v - f.a[k]); all.set(n, (all.get(n) ?? 0) + Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0])); }
const gone = [...props, ...dyn].filter(([n]) => !P[n]).sort((x, y) => y[1] - x[1]);
console.log(`props without a realistic twin (${gone.length} of ${new Set([...props.keys(), ...dyn.keys()]).size}):\n  ` + gone.map(([n, c]) => `${n}${c > 1 ? ' x' + c : ''}`).join(', '));
const bare = [...all].filter(([n]) => !real(n)).sort((x, y) => y[1] - x[1]), sum = [...all.values()].reduce((x, y) => x + y, 0); console.log(`surfaces without a realistic set: ${bare.length} of ${all.size}, ${(100 * bare.reduce((s, [, a]) => s + a, 0) / sum).toFixed(0)} % of the area:\n  ` + bare.map(([n, a]) => `${n} ${a.toFixed(0)} m2`).join(', '));
