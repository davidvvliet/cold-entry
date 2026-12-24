// Which realistic pieces stand for a prop that a mission asks for. Used by the game and by tools/hd-props/classic.ts, so that both make the same choice.
// A stack, a row or a lamp on a cord is put together from single pieces: the classic function runs and tells what it places where, with the seed of the
// mission, so each piece stands where its collision is. What does not fit the classic outline is not drawn: the classic prop stays.
import { Matrix4, Vector3 } from 'three';
import { MeshBuilder, type V3 } from '../mesh';
import { props as classic, propName, type PropFn } from '../../props/index';
import harmless from './outlines.json';

type Opts = Record<string, unknown>;
export interface Sized { opts: Opts; lo: number[]; hi: number[] }
export interface Piece<V> { name: string; o: Opts; variant: V; /** within the prop */ m: Matrix4 }
export interface Choice<V> { pieces: Piece<V>[]; /** sides where the outline is off by more than is accepted, in cm */ off: string[] }
const LIMIT = 5, SIDES = ['x-', 'x+', 'y-', 'y+', 'z-', 'z+'];

/** The version whose options agree most with what was asked for; of equals the one that assumes least. */
export function best<V extends Sized>(vs: V[], o: Opts = {}): V { let b = vs[0], bs = -1e9; for (const q of vs) { let s = 0; for (const [k, x] of Object.entries(q.opts)) s += k in o ? (JSON.stringify(o[k]) === JSON.stringify(x) ? 1 : -1) : -0.01; if (s > bs + 1e-6) { bs = s; b = q; } } return b; }

/** Runs a classic prop and notes the props it is made of and the places it moves to. */
class Listener extends MeshBuilder {
  kids: { name: string; o: Opts; m: Matrix4 }[] = []; /** props in it that have no realistic piece */ lacks: string[] = []; spots: Matrix4[] = []; private deep = 0;
  constructor(private known: (n: string) => boolean) { super(); }
  override push(pos?: V3, rot?: V3, scale?: V3 | number) { super.push(pos, rot, scale); if (++this.deep === 1) this.spots.push(this.m.clone()); return this; }
  override pop() { this.deep--; return super.pop(); }
  override child = (f: PropFn, o: Opts) => { const name = propName.get(f); if (!name || !(name in classic)) return false; if (!this.known(name)) { this.lacks.push(name); return false; } this.kids.push({ name, o, m: this.m.clone() }); return true; };
}
const at = (x: number, y: number, z: number, k = 1, ky = k) => new Matrix4().makeScale(k, ky, k).setPosition(x, y, z);
type Rule = (o: Opts, l: Listener) => { name: string; o: Opts; m: Matrix4 }[];
const RULES: Record<string, Rule> = {
  barrel_group: (_, l) => l.kids,
  crate_stack: (_, l) => [{ name: 'pallet', o: { n: 1 }, m: new Matrix4() }, ...l.kids.map((k) => (k.o.w === 0.42 ? { ...k, o: { ...k.o, w: 0.5, h: 0.42, d: 0.45 }, m: k.m.multiply(at(0, 0, 0, 0.83)) } : k))], // the smallest crate is the next one, a little smaller
  pallet: (o, l) => l.spots.slice(0, (o.n as number) ?? 1).map((m) => ({ name: 'pallet', o: { n: 1 }, m })),
  filing_cabinet: (o, l) => { const n = (o.n as number) ?? 1, d = (o.drawers as number) ?? 4, open = o.open as number | undefined; return [...Array.from({ length: n }, (_, i) => ({ name: 'filing_cabinet', o: { drawers: d, n: 1, ...(open !== undefined && Math.floor(open / d) === i ? { open: open % d } : {}) }, m: at((i - (n - 1) / 2) * 0.464, 0, 0) })), ...l.kids]; },
};
/** A lamp on a cord: rose at the ceiling, a cord as long as needed, and the lamp itself. `low` moves the lamp so that its rim hangs where the classic one does. */
const hung = (name: string, drop: number, low = 0): Rule => (o) => { const L = ((o.drop as number) ?? drop) + low, on = o.on !== false, lamp = { part: 'lamp', on, ...(o.shade ? { shade: true } : {}) }; return [{ name, o: { part: 'rose' }, m: new Matrix4() }, { name, o: { part: 'cord' }, m: at(0, 0, 0, 1, L) }, { name, o: lamp, m: at(0, -L, 0) }]; };
RULES.bulb_bare = hung('bulb_bare', 0.5); RULES.pendant_industrial = hung('pendant_industrial', 0.8, 0.13);
/** whole pieces whose loose things come from the classic list */
for (const n of ['control_desk', 'radar_console', 'coffee_table']) RULES[n] = (o, l) => [{ name: n, o, m: new Matrix4() }, ...l.kids];

export type Box = [number[], number[]];
const empty = (): Box => [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]], grow = (b: Box, p: number[]) => { for (let k = 0; k < 3; k++) { b[0][k] = Math.min(b[0][k], p[k]); b[1][k] = Math.max(b[1][k], p[k]); } };
/** Outline of the classic prop, or null if there is none of that name. */
export function outline(name: string, o: Opts): Box | null { const f = classic[name]; if (!f) return null; const b = new MeshBuilder(), q = empty(); f(b, o); for (const p of b.parts.values()) for (let i = 0; i < p.pos.length; i += 3) grow(q, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]); return q; }
/** Realistic minus classic, in cm, on the sides that are off by more than is accepted; positive: the realistic one reaches further. */
export function compare(name: string, real: Box, old: Box, all = false): string[] { const ok = (harmless as unknown as Record<string, Record<string, number | string>>)[name] ?? {}; return SIDES.flatMap((s, i) => { const k = i >> 1, d = (i % 2 ? real[1][k] - old[1][k] : old[0][k] - real[0][k]) * 100; return Math.abs(d) > (all ? LIMIT : Math.max(LIMIT, Number(ok[s] ?? 0))) ? [`${s} ${d.toFixed(0)}`] : []; }); }

/** The pieces for one placed prop, or null if there are none of that name. `o` holds the seed the mission gives. */
export function choose<V extends Sized>(name: string, o: Opts, have: (n: string) => V[] | undefined): Choice<V> | null {
  const rule = classic[name] ? RULES[name] : undefined; if (!rule) { const vs = have(name); if (!vs) return null; const variant = best(vs, o), old = outline(name, o); return { pieces: [{ name, o, variant, m: new Matrix4() }], off: old ? compare(name, [variant.lo, variant.hi], old) : [] }; }
  const l = new Listener((n) => !!have(n)); classic[name](l, o); const pieces: Piece<V>[] = [], off = l.lacks.map((n) => `no ${n}`), old = outline(name, o)!, whole = empty(), v = new Vector3(); let turned = false;
  for (const p of rule(o, l)) {
    const q = have(p.name); if (!q) { off.push(`no ${p.name}`); continue; } const variant = best(q, p.o), e = p.m.elements; pieces.push({ ...p, variant }); if (Math.abs(e[8]) + Math.abs(e[1]) > 0.02) turned = true;
    if (p.name !== name) { const was = outline(p.name, p.o), d = was ? compare(p.name, [variant.lo, variant.hi], was) : []; if (d.length) off.push(`${p.name} ${d.join(' ')}`); }
    for (let i = 0; i < 8; i++) grow(whole, v.set(i & 1 ? variant.hi[0] : variant.lo[0], i & 2 ? variant.hi[1] : variant.lo[1], i & 4 ? variant.hi[2] : variant.lo[2]).applyMatrix4(p.m).toArray());
  }
  if (!pieces.length) return null; if (!turned) off.push(...compare(name, whole, old)); return { pieces, off }; // the box round a turned box says nothing: there each piece was compared by itself
}
