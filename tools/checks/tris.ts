// npx tsx tools/checks/tris.ts m9   Triangles of a level by building step and by prop, without a picture.
import { LevelBuilder } from '../../src/world/builder';
import type { MeshBuilder } from '../../src/core/mesh';
const count = (d: MeshBuilder) => { let n = 0; for (const p of (d as unknown as { parts: Map<string, { idx: number[] }> }).parts?.values?.() ?? []) n += p.idx.length / 3; return n; };
const b = new LevelBuilder(), rows: [string, number][] = []; let was = 0; const per = new Map<string, [number, number]>();
const prop = b.prop.bind(b); (b as unknown as { prop: unknown }).prop = (n: string, ...a: unknown[]) => { const c = count(b.detail); const r = (prop as (...q: unknown[]) => unknown)(n, ...a); const e = per.get(n) ?? [0, 0]; e[0]++; e[1] += count(b.detail) - c; per.set(n, e); return r; };
const step = async (n: string, f: () => unknown) => { await f(); const c = count(b.detail); rows.push([n, c - was]); was = c; };
const m = await Promise.all(['build', 'shell', 'lamps', 'dress', 'signs'].map((f) => import(`../../src/missions/m9/${f}`)));
await step('build', () => m[0].build(b)); await step('shell', () => m[1].shell(b)); await step('steel', async () => (await import('../../src/missions/m9/steel')).steel(b)); await step('under', async () => (await import('../../src/missions/m9/under')).under(b)); await step('plant', async () => (await import('../../src/missions/m9/plant')).plant(b)); await step('lamps', () => m[2].lamps(b)); await step('dress', () => m[3].dress(b)); await step('signs', () => m[4].signs(b));
console.table(rows); console.log([...per].sort((x, y) => y[1][1] - x[1][1]).slice(0, 24).map(([n, [c, t]]) => `${n} x${c}: ${t}`).join('\n'));
