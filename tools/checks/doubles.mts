// npx tsx tools/checks/doubles.mts [mission …] [--all]   Small things that stand in one another in the classic geometry: what a mission puts on a table that carries the same already (`dressed`, a lamp of its own), two lamps on one spot, a lamp on a table that is not there. Two to ten seconds a map, no browser.
// A small thing is any prop, loose prop or fitting of a lamp up to 0.8 m. Its box, a little smaller and raised from what it stands on, is held against every triangle of everything else. The realistic pieces have a tool of their own, tools/hd-props/clash.ts, which knows nudge.json.
// Read each line before you mend it: a thing in a drawer, on a shelf or leaning on another is meant to be so. --all: also where only a few triangles touch.
import { readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { Matrix4, Vector3 } from 'three';
import { LevelBuilder } from '../../src/world/builder'; import { MeshBuilder } from '../../src/core/mesh'; import { props } from '../../src/props/index';
const args = process.argv.slice(2), all = args.includes('--all'), dir = fileURLToPath(new URL('../../src/missions/', import.meta.url)), ids = args.filter((a) => !a.startsWith('--'));
const list = ids.length ? ids : readdirSync(dir).filter((f) => /^m\d+_.*\.ts$/.test(f)).map((f) => f.slice(0, -3)).sort((p, q) => parseInt(p.slice(1)) - parseInt(q.slice(1)));
const names = new Map(Object.entries(props).map(([k, f]) => [f as unknown, k]));
interface Item { n: string; at: number[]; yaw: number; m: Matrix4; inv: Matrix4; /** triangles in the world */ t: Float64Array; /** which of the things it is made of a triangle belongs to */ of: string[]; own: Uint16Array; lo: number[]; hi: number[]; /** its box in its own directions */ a: number[]; z: number[] }
const v = new Vector3();
/** What a prop draws, with the name of the smaller prop each triangle comes from. */
function item(name: string, label: string, at: number[], yaw: number, o: Record<string, unknown>): Item | null {
  const f = props[name]; if (!f) return null; const b = new MeshBuilder(), of = [''], marks: { mat: string; from: number; to: number; k: number }[] = [];
  b.child = (fn, q) => { const was = new Map([...b.parts].map(([k, p]) => [k, p.idx.length])), c = b.child; b.child = undefined; fn(b, q); b.child = c; of.push(names.get(fn) ?? '?'); for (const [k, p] of b.parts) if (p.idx.length > (was.get(k) ?? 0)) marks.push({ mat: k, from: was.get(k) ?? 0, to: p.idx.length, k: of.length - 1 }); return true; };
  f(b, o as never); const m = new Matrix4().makeRotationY(yaw * Math.PI / 180).setPosition(at[0], at[1], at[2]), t: number[] = [], own: number[] = [], lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], a = [9e9, 9e9, 9e9], z = [-9e9, -9e9, -9e9];
  for (const [k, p] of b.parts) { const mine = marks.filter((q) => q.mat === k); for (let i = 0; i < p.idx.length; i++) { const j = p.idx[i] * 3; for (let c = 0; c < 3; c++) { a[c] = Math.min(a[c], p.pos[j + c]); z[c] = Math.max(z[c], p.pos[j + c]); } v.set(p.pos[j], p.pos[j + 1], p.pos[j + 2]).applyMatrix4(m); const w = v.toArray(); t.push(...w); for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], w[c]); hi[c] = Math.max(hi[c], w[c]); } if (i % 3 === 0) own.push(mine.find((q) => i >= q.from && i < q.to)?.k ?? 0); } }
  return t.length ? { n: label, at, yaw, m, inv: m.clone().invert(), t: Float64Array.from(t), of, own: Uint16Array.from(own), lo, hi, a, z } : null;
}
/** Triangle against a box round the origin: separating axes. */
const hit = (p: number[][], h: number[]): boolean => {
  const e = [0, 1, 2].map((i) => p[(i + 1) % 3].map((q, k) => q - p[i][k])), out = (n: number[]) => { const r = h[0] * Math.abs(n[0]) + h[1] * Math.abs(n[1]) + h[2] * Math.abs(n[2]), d = p.map((q) => q[0] * n[0] + q[1] * n[1] + q[2] * n[2]); return Math.min(...d) > r || Math.max(...d) < -r; }, x = (q: number[], w: number[]) => [q[1] * w[2] - q[2] * w[1], q[2] * w[0] - q[0] * w[2], q[0] * w[1] - q[1] * w[0]], U = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  return !(U.some(out) || out(x(e[0], e[1])) || e.some((q) => U.some((u) => out(x(q, u)))));
};
for (const id of list) {
  const I: Item[] = [], P = LevelBuilder.prototype as unknown as Record<string, (...a: unknown[]) => unknown>, p0 = P.prop, d0 = P.dynProp, r = (a: number[]) => a.map((q) => +q.toFixed(2)).join(' ');
  P.prop = function (this: { seed: number }, n, x, y, z, yaw = 0, o = {}) { const m = (this as unknown as LevelBuilder).detail.m, at = v.set(x as number, y as number, z as number).applyMatrix4(m).toArray(), q = item(n as string, `${n} ${r(at)}`, at, yaw as number, { seed: this.seed, ...(o as object) }); if (q) I.push(q); return p0.call(this, n, x, y, z, yaw, o); };
  P.dynProp = function (this: unknown, k, n, x, y, z, yaw = 0, o = {}, c = true) { const q = item(n as string, `loose ${k}: ${n} ${r([x, y, z] as number[])}`, [x, y, z] as number[], yaw as number, o as Record<string, unknown>); if (q) I.push(q); return d0.call(this, k, n, x, y, z, yaw, o, c); };
  const b = new LevelBuilder(), { build } = await import(`../../src/missions/${id}.ts`) as { build(b: LevelBuilder): void }; build(b); P.prop = p0; P.dynProp = d0;
  const stand: Item[] = []; for (const l of b.lights) if (l.fixture) { const f = l.fixture, q = item(f.prop, `lamp ${l.id}: ${f.prop} ${r(f.pos)}`, f.pos, f.yaw, { ...f.o }); if (q) { I.push(q); if (/^(table_lamp|lamp_desk|lamp_green_banker|lantern)$/.test(f.prop)) stand.push(q); } }
  const found: string[] = [];
  for (const s of I) {
    const e = s.z.map((q, k) => q - s.a[k]); if (Math.max(...e) > 0.8 || Math.max(...e) < 0.06) continue;
    const up = Math.min(0.02, e[1] * 0.3), a = [s.a[0] + e[0] * 0.14, s.a[1] + up, s.a[2] + e[2] * 0.14], z = [s.z[0] - e[0] * 0.14, s.z[1] - e[1] * 0.1, s.z[2] - e[2] * 0.14], c = a.map((q, k) => (q + z[k]) / 2), h = a.map((q, k) => (z[k] - q) / 2), E = s.inv.elements;
    for (const w of I) {
      if (w === s || [0, 1, 2].some((k) => w.lo[k] > s.hi[k] || w.hi[k] < s.lo[k])) continue; const n = new Map<string, number>();
      for (let i = 0; i < w.t.length; i += 9) { if ([0, 1, 2].some((k) => Math.min(w.t[i + k], w.t[i + 3 + k], w.t[i + 6 + k]) > s.hi[k] || Math.max(w.t[i + k], w.t[i + 3 + k], w.t[i + 6 + k]) < s.lo[k])) continue; const p = [0, 3, 6].map((j) => { const x = w.t[i + j], y = w.t[i + j + 1], q = w.t[i + j + 2]; return [E[0] * x + E[4] * y + E[8] * q + E[12] - c[0], E[1] * x + E[5] * y + E[9] * q + E[13] - c[1], E[2] * x + E[6] * y + E[10] * q + E[14] - c[2]]; }); if (hit(p, h)) { const k = w.of[w.own[i / 9]]; n.set(k, (n.get(k) ?? 0) + 1); } }
      for (const [k, q] of n) if (all || q > 5) found.push(`${String(q).padStart(5)}  ${s.n}  in  ${k ? `the ${k} of ` : ''}${w.n}`);
    }
  }
  // does a lamp that is set on furniture have some under it?
  const under: number[][] = []; for (const m of [b.detail, b.noshadow]) for (const p of m.parts.values()) for (let i = 0; i < p.idx.length; i += 3) under.push([0, 1, 2].flatMap((k) => p.pos.slice(p.idx[i + k] * 3, p.idx[i + k] * 3 + 3))); b.finish(); for (const f of b.faces) under.push([...f.a, ...f.b, ...f.c], [...f.a, ...f.c, ...f.d]);
  for (const s of stand) {
    const lid = s.lo[1] + 0.045, x = s.at[0], z = s.at[2]; let best = -99;
    for (const w of under) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = w, d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue; const f = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, g = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (f < 0 || g < 0 || f + g > 1) continue; const y = f * ay + g * by + (1 - f - g) * cy; if (y < lid && y > best) best = y; }
    const gap = s.lo[1] - best; if (Math.abs(gap) > 0.015) found.push(gap > 0 ? `  air  ${s.n}  stands ${(gap * 100).toFixed(1)} cm over what is under it` : ` sunk  ${s.n}  ${(-gap * 100).toFixed(1)} cm in what it stands on`);
  }
  console.log(`\n${id}: ${I.length} things, ${found.length} to look at`); for (const f of [...new Set(found)].sort((p, q) => (parseInt(q) || 1e6) - (parseInt(p) || 1e6))) console.log(f);
}
process.exit(0);
