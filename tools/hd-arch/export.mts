// npx tsx tools/hd-arch/export.mts <mission> <out.json>    What tools/hd-arch/ducts.py needs to know of a mission: the runs of its ducts, the walls that are left of them, the grilles, and the rooms and lamps behind these.
import { writeFileSync } from 'node:fs';
import { hdBuilder } from '../../src/core/hd/layout';
import type { LevelBuilder } from '../../src/world/builder';
import type { V3 } from '../../src/core/mesh';
const [id, out] = process.argv.slice(2), m = await import(`../../src/missions/${id}.ts`) as { build(b: LevelBuilder): void };
const runs: { pts: V3[]; size: number }[] = [], b = hdBuilder(m.build, (q) => { const old = q.duct.bind(q); q.duct = (pts, o = {}) => { runs.push({ pts: pts.map((p) => [...p] as V3), size: o.size ?? 1 }); return old(pts, o); }; });
const r = (x: number) => Math.round(x * 1e4) / 1e4, vents = b.vols.filter((v) => v.air && v.o.space === 'vent').map((v) => ({ min: v.min.map(r), max: v.max.map(r), run: v.o.name === 'vent' }));
const faces = b.faces.flatMap((f) => { const c = [0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3, v = b.volAt(c); if (!v || v.o.space !== 'vent') return []; const P = [f.a, f.b, f.c, f.d]; return [{ mat: f.mat, n: f.n.map(r), min: [0, 1, 2].map((k) => r(Math.min(...P.map((p) => p[k])))), max: [0, 1, 2].map((k) => r(Math.max(...P.map((p) => p[k])))) }]; });
const inVent = (p: V3) => b.volAt(p)?.o.space === 'vent';
const grates = b.grates.flatMap((g) => { const at = (d: number) => g.pos.map((x, k) => x + g.n[k] * d) as V3, two = (d: number) => [inVent(at(d)), inVent(at(-d))]; let [f, k] = two(0.12); if (f && k) [f, k] = two(0.4); if (f === k) { if (f) console.log('duct on both sides of', g.id); if (!f) return []; } /* `into`: the way the light comes, from the room into the duct */
  const into = f ? g.n : g.n.map((x) => -x), room = b.volAt(g.pos.map((x, q) => x - into[q] * 0.9) as V3); return [{ id: g.id, pos: g.pos, n: g.n, size: g.size, mat: g.mat ?? null, into, room: room ? { min: room.min, max: room.max, sky: !!room.o.sky, name: room.o.name } : null }]; });
writeFileSync(out, JSON.stringify({ id, runs, vents, faces, grates, lights: b.lights.map((l) => ({ id: l.id, type: l.type, pos: l.pos, power: l.power, color: l.color })) }));
console.log(id, runs.length, 'runs', vents.length, 'volumes', faces.length, 'walls', grates.map((g) => g.id).join(' '));
