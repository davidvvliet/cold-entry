// npx tsx tools/hd-land/classic.mts <mission> <folder>   Writes the classic pieces of landscape (land(b, name, ...)) as triangles, one file each: the shapes that the realistic ones start from and are measured against.
import { mkdirSync, writeFileSync } from 'node:fs';
import { LevelBuilder } from '../../src/world/builder';
const [m, out] = process.argv.slice(2), { build } = await import(`../../src/missions/${m}.ts`) as { build(b: LevelBuilder): void }; mkdirSync(out, { recursive: true });
type Any = Record<string, any>; const names: string[] = [];
{ const b = new LevelBuilder() as LevelBuilder & Any; b.hasLand = (n: string) => { names.push(n); return true; }; build(b); }
const count = (b: LevelBuilder) => new Map([...b.detail.parts].map(([k, p]) => [k, p.idx.length]));
for (const name of names) { // the same level with this piece alone left out: what is missing is the piece
  let before = new Map<string, number>(), tris: number[] = []; const b = new LevelBuilder() as LevelBuilder & Any, shape = b.shape.bind(b); let on = false;
  b.hasLand = (n: string) => { on = n === name; return false; }; b.shape = (fn: any, o: any) => { if (!on) return shape(fn, o); on = false; before = count(b); shape(fn, o); for (const [k, p] of b.detail.parts) for (let i = before.get(k) ?? 0; i < p.idx.length; i++) for (let a = 0; a < 3; a++) tris.push(p.pos[p.idx[i] * 3 + a]); return b; };
  build(b); writeFileSync(`${out}/${name}.f32`, new Float32Array(tris)); console.log(name, tris.length / 9, 'triangles');
}
