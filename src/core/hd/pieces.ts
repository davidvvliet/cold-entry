// Which realistic pieces stand for a prop that a mission asks for. Used by the game and by tools/hd-props/classic.ts, so that both make the same choice.
// A stack, a row or a lamp on a cord is put together from single pieces: the classic function runs and tells what it places where, with the seed of the
// mission, so each piece stands where its collision is. What does not fit the classic outline is not drawn: the classic prop stays.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { MeshBuilder, type V3 } from '../mesh';
import { props as classic, propName, type PropFn } from '../../props/index';
import { rngOf } from '../../props/kit';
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
type Rule = (o: Opts, l: Listener) => { name: string; o: Opts; m: Matrix4; /** its outline, where the box round a tilted piece says too much */ hull?: number[][] }[];
const RULES: Record<string, Rule> = {
  barrel_group: (_, l) => l.kids,
  crate_stack: (o, l) => [{ name: 'pallet', o: { n: 1 }, m: new Matrix4() }, ...l.kids.map((k, i) => (o.house && k.o.kind === 'mil' ? { ...k, o: { kind: 'tea', w: 0.9, ...(i % 2 ? { look: 1 } : {}) } } : k.o.w === 0.42 ? { ...k, o: { ...k.o, w: 0.5, h: 0.42, d: 0.45 }, m: k.m.multiply(at(0, 0, 0, 0.83)) } : k))], // the smallest crate is the next one, a little smaller
  pallet: (o, l) => l.spots.slice(0, (o.n as number) ?? 1).map((m) => ({ name: 'pallet', o: { n: 1 }, m })),
  filing_cabinet: (o, l) => { const n = (o.n as number) ?? 1, d = (o.drawers as number) ?? 4, open = o.open as number | undefined; return [...Array.from({ length: n }, (_, i) => ({ name: 'filing_cabinet', o: { drawers: d, n: 1, ...(open !== undefined && Math.floor(open / d) === i ? { open: open % d } : {}) }, m: at((i - (n - 1) / 2) * 0.464, 0, 0) })), ...l.kids]; },
  lockers: (o) => { const n = (o.n as number) ?? 3; return Array.from({ length: n }, (_, i) => ({ name: 'lockers', o: o.open === i ? { n: 1, open: 0, coat: o.coat !== false, wide: o.angle !== undefined } : { n: 1, look: i % 3 }, m: at((i - (n - 1) / 2) * 0.38, 0, 0) })); },
  desk_set: (o, l) => { const f = Math.sign(-(l.kids.find((k) => k.name === 'telephone')?.m.elements[12] ?? -1)), y = 0.7405, paper = !l.kids.some((k) => /terminal|computer|typewriter/.test(k.name)); return [{ name: 'desk', o, m: new Matrix4() }, ...l.kids.filter((k) => !(o.bare && k.name === 'office_chair')), { name: 'desk_set', o: { part: 'sheets' }, m: at(-f * 0.1, y, 0.14) }, ...(paper ? [{ name: 'desk_set', o: { part: 'mat' }, m: at(0, y, 0.13) }] : [])]; },
};
/** A lamp on a cord: rose at the ceiling, a cord as long as needed, and the lamp itself. `low` moves the lamp so that its rim hangs where the classic one does. */
const hung = (name: string, drop: number, low = 0): Rule => (o) => { const L = ((o.drop as number) ?? drop) + low, on = o.on !== false, lamp = { part: 'lamp', on, ...(o.shade ? { shade: true } : {}) }; return [{ name, o: { part: 'rose' }, m: new Matrix4() }, { name, o: { part: 'cord' }, m: at(0, 0, 0, 1, L) }, { name, o: lamp, m: at(0, -L, 0) }]; };
RULES.bulb_bare = hung('bulb_bare', 0.5); RULES.pendant_industrial = hung('pendant_industrial', 0.8, 0.13);
/** whole pieces whose loose things come from the classic list */
const leafy = (o: Opts) => { const b = new MeshBuilder(); classic.vase(b, o); return [...b.parts.keys()].some((k) => /leaf/.test(k)); };
RULES.console_table = (o, l) => [{ name: 'console_table', o: {}, m: new Matrix4() }, ...l.kids.map((k) => (k.name === 'vase' && leafy(k.o) ? { ...k, o: { ...k.o, flowers: true } } : k)), ...(o.dressed !== false ? [{ name: 'desk_set', o: { part: 'sheets' }, m: at(0.02, 0.84, 0.03) }] : [])];
RULES.grand_piano = (o) => [{ name: 'grand_piano', o: {}, m: new Matrix4() }, ...(o.stool !== false ? [{ name: 'grand_piano', o: { part: 'stool' }, m: at(0.05, 0, 1.36) }] : [])];
/** Furniture thrown across a doorway, from pieces that are there anyway, each filling a collision box of the classic one: desk with boxes on it, open cabinet, mattress on end. */
RULES.barricade = (_, l) => { const box = { w: 0.45, h: 0.32, d: 0.35 }, put = (name: string, o: Opts, x: number, y: number, z: number, r: [number, number, number]) => ({ name, o, m: new Matrix4().makeRotationFromEuler(new Euler(...r, 'YXZ')).setPosition(x, y, z) }), pile = (x: number, z: number, a: number) => put('paper_pile', { part: 'loose' }, x, 0.002, z, [0, a, 0]);
  return [put('desk', {}, -0.35, 0, 0.02, [0, Math.PI + 0.05, 0]), put('cardboard_box', box, -0.82, 0.742, 0.06, [0, 0.12, 0]), put('cardboard_box', box, -0.32, 0.742, 0.0, [0, -0.1, 0]), put('cardboard_box', box, 0.16, 0.742, 0.05, [0, 0.2, 0]), { name: 'filing_cabinet', o: { part: 'cabinet', drawers: 4, n: 1, open: 2, out: 0.22 }, m: l.spots[1] }, { name: 'mattress', o: { part: 'mattress' }, m: l.spots[2] },
    put('m3_chair', { down: true }, 0.3, 1.062, 0.0, [0, 0.35, 0]), put('m3_chair', { down: true }, 0.55, 0, 0.62, [0, -0.3, 0]), ...l.kids.filter((k) => k.name === 'binders'), pile(-0.5, 0.72, 0.7), pile(0.85, 0.95, 2.4)]; };
RULES.banquet_set = (o, l) => [{ name: 'banquet_table', o: (o.l ?? 6) === 6 ? {} : { l: o.l }, m: new Matrix4() }, ...l.kids.filter((k) => k.name === 'banquet_chair')];      // the chairs as they were pushed back or knocked over
/** One fir for each of the three kinds, as high as the classic one, which draws kind and height by lot: the foot of its lowest boughs and its reach tell the kind. */
RULES.pine_tree = (o, l) => { const p = [...l.parts].find(([k]) => k.startsWith('bark'))![1].pos; let h = 0, w = 0, foot = 9; for (let i = 1; i < p.length; i += 3) h = Math.max(h, p[i]); for (const [k, q] of l.parts) if (/pine_branch/.test(k)) for (let i = 0; i < q.pos.length; i += 3) { w = Math.max(w, Math.hypot(q.pos[i], q.pos[i + 2])); foot = Math.min(foot, q.pos[i + 1]); } const k = (o.kind as number) ?? (w / h < 0.235 ? 1 : foot > 0.2 ? 2 : 0); return [{ name: 'pine_tree', o: { kind: k }, m: at(0, 0, 0, h / 8.85) }]; };
/** Things of winter that are one shape each (tools/hd-land): stretched to exactly the box of the classic one, which differs with its seed, so that a man meets what he sees. The numbers are the box of each look, `lo` then `hi`. */
const WINTER: Record<string, number[][]> = { rock: [[-0.83, -0.2185, -0.56, 0.5593, 0.9617, 0.69], [-0.83, -0.2185, -0.56, 0.56, 0.9894, 0.69], [-0.83, -0.2187, -0.56, 0.5599, 0.8978, 0.6881]], bush: [[-0.62, -0.0662, -0.62, 0.62, 0.8845, 0.62], [-0.6805, -0.0657, -0.7151, 0.6364, 0.8654, 0.62], [-0.62, -0.0656, -0.6791, 0.62, 0.963, 0.62]], snow_drift: [[-1.25, -0.05, -0.75, 1.25, 0.4157, 0.75], [-1.25, -0.05, -0.75, 1.25, 0.4406, 0.75], [-1.25, -0.05, -0.75, 1.25, 0.4781, 0.75], [-1.25, -0.05, -0.75, 1.25, 0.4426, 0.75]] };
/** The same boulders and dead trees without a cap of snow (tools/hd-props/bare.py), for the wet countries. */
const BARE: Record<string, { to: string; box: number[][] }> = { rock: { to: 'rock_bare', box: [[-0.83, -0.2185, -0.56, 0.5593, 0.8685, 0.69], [-0.8299, -0.2185, -0.56, 0.56, 0.8685, 0.69], [-0.83, -0.2187, -0.56, 0.5599, 0.87, 0.6881]] }, dead_tree: { to: 'dead_tree_bare', box: [[-1.8033, -0.1642, -1.57, 1.5009, 6.1774, 1.3763], [-2.3567, -0.1396, -1.1548, 1.1826, 6.1202, 2.6633]] } };
const bare: Rule = (o, l) => { const { to, box } = BARE[o.bare as string], q = empty(); for (const p of l.parts.values()) for (let i = 0; i < p.pos.length; i += 3) grow(q, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]); const n = Math.abs((o.seed as number) ?? 0) % box.length, w = box[n], k = [0, 1, 2].map((e) => (q[1][e] - q[0][e]) / (w[e + 3] - w[e])); return [{ name: to, o: { look: n }, m: new Matrix4().makeScale(k[0], k[1], k[2]).setPosition(q[0][0] - w[0] * k[0], q[0][1] - w[1] * k[1], q[0][2] - w[2] * k[2]) }]; };
/** Heaps out on the lake lie round a boulder, bare on the lee side; one in four is snow alone, and so are those on the battlements. */
const HEAPED = [[-0.17, 0.6, 0.78], [0.1, 0.68, 0.8], [0.2, 0.5, 0.7]];
for (const [name, looks] of Object.entries(WINTER)) RULES[name] = (o, l) => { if (o.blown) return []; /* the mission draws this one into the snow it lies on */ const q = empty(); for (const p of l.parts.values()) for (let i = 0; i < p.pos.length; i += 3) grow(q, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]); const n = ((o.look as number) ?? ((o.seed as number) ?? 0)) % looks.length, w = looks[n], k = [0, 1, 2].map((e) => (q[1][e] - q[0][e]) / (w[e + 3] - w[e])); const put = (what: string, i: number, lo: number[], hi: number[]) => { const g = WINTER[what][i], f = [0, 1, 2].map((e) => (hi[e] - lo[e]) / (g[e + 3] - g[e])); return { name: what, o: { look: i }, m: new Matrix4().makeScale(f[0], f[1], f[2]).setPosition(lo[0] - g[0] * f[0], lo[1] - g[1] * f[1], lo[2] - g[2] * f[2]) }; };
  if (name === 'snow_drift' && o.stone && HEAPED[n]) { const [cx, ww, dd] = HEAPED[n], W = q[1][0] - q[0][0], D = q[1][2] - q[0][2], mx = (q[0][0] + q[1][0]) / 2 + cx * W, mz = (q[0][2] + q[1][2]) / 2; return [put('rock', n, [mx - W * ww / 2, q[0][1] - 0.12, mz - D * dd / 2], [mx + W * ww / 2, q[1][1], mz + D * dd / 2]), put('snow_drift', n, q[0], [q[1][0], q[0][1] + (q[1][1] - q[0][1]) * 0.62, q[1][2]])]; }
  return [{ name, o: { look: n }, m: new Matrix4().makeScale(k[0], k[1], k[2]).setPosition(q[0][0] - w[0] * k[0], q[0][1] - w[1] * k[1], q[0][2] - w[2] * k[2]) }]; };
/** High Water's plants: six forms of each, scaled to the size the mission asks for, the foot exactly where the classic one stands. [height, seed] of the palms as tools/hd-props/sets/dam6.py builds them. */
const PALMS = [[8, 1], [7, 2], [8.5, 3], [6.5, 4], [9, 5], [7.5, 6]], palmLean = (seed: number) => 0.6 + (Math.sin(seed * 1.7) + 1) * 0.5;
/** The form whose crown, once scaled, leans as far as the classic one, turned to lean the same way: for every palm of the map the two crowns are within 11 cm. */
RULES.dam_palm = (o) => { const h = (o.h as number) ?? 7, seed = (o.seed as number) ?? 1, cost = ([H, s]: number[]) => Math.abs(palmLean(s) * h / H - palmLean(seed)) + Math.abs(Math.log(h / H)) * 0.6, [H, s] = [...PALMS].sort((a, b) => cost(a) - cost(b))[0], k = h / H; return [{ name: 'dam_palm', o: { h: H, seed: s }, m: new Matrix4().makeRotationY((seed - s) * 1.7).scale(new Vector3(k, k, k)) }]; };
RULES.dam_broadleaf = (o) => { const k = (o.s as number) ?? 1, seed = Math.round((o.seed as number) ?? 1), look = ((seed % 6) + 6) % 6; return [{ name: 'dam_broadleaf', o: { s: 1, seed: look }, m: new Matrix4().makeRotationY((seed - look) * 2.1).scale(new Vector3(k, k, k)) }]; };
/** The table alone is one piece; chairs, vase and candelabra stand where the classic function puts them. */
RULES.dining_table_set = (_, l) => [{ name: 'dining_table_set', o: { part: 'table' }, m: new Matrix4() }, ...l.kids];
/** Two heaps, a small one of concrete and a wide one of stone and tile: the nearer one, as high as the size the mission gives makes it and as wide as the classic one, whose edge differs with its seed. */
const HEAP: Record<number, number[]> = { 0.55: [-0.5966, -0.6017, 0.6272, 0.6577], 0.8: [-0.9579, -0.9259, 0.9033, 0.8929] };
RULES.rubble = (o, l) => { const R = (o.r as number) ?? 0.9, r = R < 0.65 ? 0.55 : 0.8, w = HEAP[r], q = boxOf(l), x = (q[1][0] - q[0][0]) / (w[2] - w[0]), z = (q[1][2] - q[0][2]) / (w[3] - w[1]); return [{ name: 'rubble', o: { r }, m: new Matrix4().makeScale(x, R / r, z).setPosition(q[0][0] - w[0] * x, 0, q[0][2] - w[1] * z) }]; };
/** A bare tree with snow on it, as tall as the classic one, which is higher or lower with its seed. */
RULES.dead_tree = (o, l) => { const look = ((o.look as number) ?? 0) % 2, k = boxOf(l)[1][1] / [6.1774, 6.1202][look]; return [{ name: 'dead_tree', o: { look }, m: at(0, 0, 0, k) }]; };
/** Studio lantern: clamp and yoke, and the head turned in it as far as the mission asks for, so that it looks where its light goes (src/missions/m7/lamps.ts). The head's outline, seen from the side, is that of its barn doors and its back. */
const HEAD = [[0.29, 0.234], [0.166, 0.176], [0.16, -0.09], [0.15, -0.14], [0.11, -0.172], [0.025, -0.193]].flatMap(([y, z]) => [[-0.2907, y, z], [0.2907, -y, z]]);
RULES.m7_scoop = (o) => [{ name: 'm7_scoop', o: { part: 'yoke' }, m: new Matrix4() }, { name: 'm7_scoop', o: { part: 'head', on: !!o.on }, hull: HEAD, m: new Matrix4().makeRotationFromEuler(new Euler((o.tilt as number) ?? 0.7, (o.pan as number) ?? 0, 0, 'YXZ')).setPosition(0, -0.45, 0) }];
RULES.wooden_shutter = (o) => (o.open ? [] : [{ name: 'wooden_shutter', o, m: new Matrix4() }]);
/** The tower's tea corner: the cupboard, and the machine, mugs and radio that stand on it. */
RULES.m7_coffee = () => { const put = (name: string, o: Opts, x: number, z: number, a: number) => ({ name, o, m: new Matrix4().makeRotationY(a).setPosition(x, 0.822, z) });
  return [{ name: 'm7_coffee', o: {}, m: new Matrix4() }, put('coffee_maker', {}, -0.2, 0, 0), ...[0, 1, 2].map((i) => put('mug', { seed: i }, 0.1 + i * 0.12, 0.05 + (i % 2) * 0.08, i)), put('radio_transistor', {}, 0.3, -0.12, -0.3)]; };
/** Wire rope: one length of 0.86 m, laid from point to point; stretched or squeezed by a few hundredths, which nobody sees in the lay. */
RULES.m9_rope = (o) => { const p = ((o.pts as V3[]) ?? [[0, 0, 0], [0, 0, 1]]).map((q) => new Vector3(...q)), z = new Vector3(0, 0, 1); return p.slice(1).flatMap((b, i) => { const d = b.clone().sub(p[i]), l = d.length(), n = Math.max(1, Math.round(l / 0.86)), q = new Quaternion().setFromUnitVectors(z, d.clone().divideScalar(l)); return Array.from({ length: n }, (_, k) => ({ name: 'm9_rope', o: {}, m: new Matrix4().compose(p[i].clone().addScaledVector(d, k / n), q, new Vector3(1, 1, l / n / 0.86)) })); }); };
/** Tower library: three bays that look different, by their seed. */
RULES.m7_tapes = (o) => { const look = Math.abs((o.seed as number) ?? 0) % 3; return [{ name: 'm7_tapes', o: look ? { look } : {}, m: new Matrix4() }]; };
/** Bar shelf: real bottles on its two boards, a few places empty. */
RULES.m7_bottles = () => [{ name: 'm7_bottles', o: {}, m: new Matrix4() }, ...Array.from({ length: 24 }, (_, i) => ({ name: 'bottle', o: [{ kind: 'whisky' }, {}, { kind: 'spirit' }, {}, { kind: 'whisky' }][(i * 7) % 5], m: at(-0.85 + (i % 12) * 0.15 + (i > 11 ? 0.04 : 0), i > 11 ? 2.63 : 2.23, 0.095) })).filter((_, i) => ![3, 9, 14, 20].includes(i))];
/** Shelves are packed differently, chosen by the number the mission gives them; its own number (seed) does not name a file. */
RULES.steel_shelving = (o) => { const { seed, ...q } = o as Opts & { seed?: number }, w = (q.w as number) ?? 1, n = w === 1 ? 4 : w === 1.2 ? 2 : 1, look = Math.abs(seed ?? 0) % n; return [{ name: 'steel_shelving', o: { ...q, ...(look ? { look } : {}) }, m: new Matrix4() }]; };
/** What stands on the guard's console comes from the classic function, but not its keyboard's place for a monitor: those belong to the console. */
RULES.security_console = (o, l) => [{ name: 'security_console', o: { part: 'console', w: o.w ?? 2.4, on: o.on !== false }, m: new Matrix4() }, ...l.kids.filter((k) => k.name !== 'crt')];
RULES.m1_compact = (o) => [{ name: 'm1_compact', o: { part: 'shelf', l: o.l ?? 4.6, ...(((o.seed as number) ?? 1) % 2 ? {} : { seed: 2 }) }, m: new Matrix4() }, { name: 'm1_compact', o: { part: 'wheel' }, m: new Matrix4().makeRotationZ((o.turn as number) ?? 0.3).setPosition(0, 1.05, 0.055) }];
/** Papers on the floors of a searched house: folders are only some of them. The number the mission gives says which. */
const LITTER = [1, 0, 2, 4, 1, 3, 6, 0, 5, 2, 1, 7, 4, 8, 0, 3, 6];
RULES.folder = (o) => { const { seed, loose, ...q } = o as Opts & { seed?: number; loose?: boolean }, look = loose ? LITTER[Math.abs(seed ?? 0) * 7 % LITTER.length] : 0; return [{ name: 'folder', o: { ...q, ...(look ? { look } : {}) }, m: new Matrix4() }]; };
/** Torpedoes on their trolley and in the rack: each where the classic function puts one down. */
RULES.torpedo_trolley = (o) => [{ name: 'torpedo_trolley', o: {}, m: new Matrix4() }, ...(o.loaded ? [{ name: 'torpedo', o: {}, m: at(0, 0.395, 0) }] : [])];
RULES.m4_cart = () => [...RULES.torpedo_trolley({ loaded: true }, null as never), { name: 'm4_cart', o: { part: 'chock' }, m: new Matrix4() }];
RULES.m4_rack = (_, l) => [{ name: 'm4_rack', o: { part: 'frame' }, m: new Matrix4() }, ...l.spots.filter((m) => [0.3, 1.16, 2.02].some((y) => Math.abs(m.elements[13] - y) < 1e-3) && Math.abs(Math.abs(m.elements[12]) - 0.34) < 1e-3 && Math.abs(m.elements[14]) < 1e-3).map((m) => ({ name: 'torpedo', o: {}, m }))];
RULES.ornate_desk = (o) => [{ name: 'exec_desk', o, m: new Matrix4() }];
RULES.vase = (_, l) => [{ name: 'vase', o: [...l.parts.keys()].some((k) => /leaf/.test(k)) ? { flowers: true } : {}, m: new Matrix4() }];
/** Slats of one length, stretched along; as many as the height needs, turned as asked, the drawn-up ones flat on each other above the bottom rail. */
RULES.venetian_blind = (o) => {
  const N = 'venetian_blind', w = (o.w as number) ?? 1.2, h = (o.h as number) ?? 1.4, up = (o.up as number) ?? 0, tilt = (o.tilt as number) ?? 0.6, kx = w / 2, z = 0.04, n = Math.round(h / 0.043), top = h - 0.055, drop = (h - 0.06) * (1 - up);
  const put = (part: string, m: Matrix4, look?: number) => ({ name: N, o: look ? { part, look } : { part }, m }), long = (y: number, a = 0, ky = 1) => new Matrix4().makeRotationX(a).multiply(new Matrix4().makeScale(kx, ky, 1)).setPosition(0, y, z);
  const out = [put('rail', long(h - 0.017)), put('bottom', long(top - drop)), put('cords', long(h - 0.03, 0, drop - 0.025)), put('wand', at(w / 2 - 0.08, h - 0.034, z + 0.034, 1, h / 1.4))];
  for (let i = 0; i < n; i++) { const free = top - 0.012 - i * 0.042, pack = top - drop + (n - 1 - i) * 0.003 + 0.012, bent = o.bent === i && free >= pack; out.push(put(bent ? 'bent' : 'slat', long(Math.max(free, pack), free < pack ? 0 : tilt + 0.02 * Math.sin(i * 7.3)), i % 3 === 1 ? 1 : 0)); } return out;
};
/** The typing pool: the classic one says on which side the machine stands, how many stacks there are and where chair and mug are. */
RULES.m1_pooldesk = (o, l) => {
  const y = 0.7405, p = l.parts.get('paper_stack')?.pos ?? []; let x = 0, hi = y; for (let i = 0; i < p.length; i += 3) { x += p[i]; hi = Math.max(hi, p[i + 1]); } const f = x > 0 ? -1 : 1, i = new Matrix4(), near = (m: Matrix4) => Math.abs(m.elements[13] - y) < 0.01 && Math.abs(m.elements[12] + f * 0.1) < 0.01, mug = l.spots.find(near), n = Math.max(1, Math.round((hi - y + 0.01) / 0.045));
  return [{ name: 'desk', o: { style: 'metal' }, m: i }, o.cover === false ? { name: 'typewriter', o: { paper: false }, m: at(f * 0.36, y, 0.02) } : { name: 'm1_pooldesk', o: ((o.seed as number) ?? 1) % 3 === 1 ? { part: 'cover', look: 1 } : { part: 'cover' }, m: at(f * 0.36, y, 0) }, { name: 'desk_set', o: { part: 'sheets' }, m: at(-f * 0.25, y, 0.1) },
    ...Array.from({ length: n }, (_, k) => ({ name: 'm1_pooldesk', o: { part: 'stack' }, m: new Matrix4().makeRotationY(k * 0.11 - 0.05).setPosition(-f * 0.58, y + k * 0.0262, -0.12) })), ...(mug ? [{ name: 'mug', o: {}, m: mug }] : []), { name: 'visitor_chair', o: {}, m: l.spots[l.spots.length - 1] }];
};
/** Cars: body, four wheels, two plates, and the light in the lamps where they are on. x, hub height, front and back axle; then plates as [x, y, z]. The bodies are built for these places: PLACES in tools/hd-props/sets/cars.py. */
const CARS: Record<string, { w: number[]; f: V3; b: V3; trim?: string }> = {
  saloon: { w: [0.779, 0.315, 1.5, -1.28], f: [0, 0.44, 2.4555], b: [0, 0.44, -2.4555] }, hatch: { w: [0.719, 0.29, 1.2, -1.2], f: [0, 0.44, 2.0955], b: [0, 0.44, -2.0955], trim: 'black' },
  limo: { w: [0.823, 0.325, 1.72, -1.5], f: [0, 0.44, 2.7205], b: [0, 0.44, -2.7205], trim: 'chrome' }, van: { w: [0.833, 0.33, 1.45, -1.15], f: [0, 0.475, 2.391], b: [0.4, 0.62, -2.306] },
};
/** Which of the 16 plates of the country a car carries; 11 to 15 are for a second car of the same look, see HdProps.place. */
const PLATE = ['green', 'black limo', 'red hatch', 'blue', 'grey hatch', 'grey', 'white', 'black', 'white van', 'white van windows', 'blue van'];
const car = (name: string, o: Opts, kind: string): ReturnType<Rule> => {
  const c = CARS[kind], [x, y, f, b] = c.w, color = (o.color as string) ?? (kind === 'van' ? 'white' : 'grey'), n = Math.max(0, PLATE.indexOf(color + (kind === 'saloon' ? '' : ' ' + kind) + (o.windows ? ' windows' : ''))), flip = (p: V3) => new Matrix4().makeRotationY(Math.PI).setPosition(...p);
  const wheel = (s: number, z: number, i: number) => ({ name: 'car_wheel', o: c.trim ? { trim: c.trim } : {}, m: new Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).multiply(new Matrix4().makeRotationX(((i * 3 + n) % 4) * Math.PI / 2)).scale(new Vector3(1, 1, 1).multiplyScalar(y / 0.315)).setPosition(s * x, y, z) });
  return [{ name, o: { ...o, lights: undefined, ...(kind === 'van' ? {} : { color }) }, m: new Matrix4() }, wheel(1, f, 0), wheel(-1, f, 1), wheel(1, b, 2), wheel(-1, b, 3), { name: 'number_plate', o: { look: n * 2 }, m: at(...c.f) }, { name: 'number_plate', o: { look: n * 2 + 1 }, m: flip(c.b) }, ...(o.lights && kind === 'saloon' ? ['left', 'right', 'tail'].map((part) => ({ name: 'car_lamps', o: { part }, m: new Matrix4() })) : [])];
};
RULES.parked_car = (o) => car('parked_car', o, (o.kind as string) ?? 'saloon'); RULES.van = (o) => car('van', o, 'van');
/** The Third Act: a row of stalls is the detailed row of the same size; the back of a tier is as many box doors as it has. */
RULES.m10_stalls = (o) => [{ name: 'op_stalls', o: o.down ? { down: true } : {}, m: new Matrix4() }]; RULES.m10_boxbacks = (_, l) => l.kids.map((k) => ({ ...k, o: {} }));
/** Army vehicles: [piece, x, hub height, z] of the wheels, mirrored for the other side; wheels() in tools/hd-props/sets/vehicles.py has the same places. */
const ARMY: Record<string, [string, Opts, number, number, number][]> = {
  truck_military: [...[2.35, -1.35, -2.6].map((z) => ['truck_wheel', {}, 0.98, 0.55, z] as [string, Opts, number, number, number]), ...[-1.35, -2.6].map((z) => ['truck_wheel', { inner: true }, 0.66, 0.55, z] as [string, Opts, number, number, number])], jeep: [1.08, -1.05].map((z) => ['jeep_wheel', {}, 0.68, 0.368, z]),
};
for (const n of Object.keys(ARMY)) RULES[n] = (o) => [{ name: n, o, m: new Matrix4() }, ...ARMY[n].flatMap(([name, q, x, y, z], i) => [1, -1].map((s) => ({ name, o: q, m: new Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).multiply(new Matrix4().makeRotationX(((i * 3 + (s > 0 ? 0 : 1)) % 4) * Math.PI / 2)).setPosition(s * x, y, z) })))];
/** Long cable trays: lengths of 5 m, with a 9 and a 2 m one for 11 m, joined end to end as trays are. */
const TRAY: Record<number, number[]> = { 10: [5, 5], 11: [9, 2], 15: [5, 5, 5], 20: [5, 5, 5, 5] }, ONLY: Record<string, (o: Opts) => boolean> = { cable_tray: (o) => (o.l as number) in TRAY };
RULES.cable_tray = (o) => { let x = -(o.l as number) / 2; return TRAY[o.l as number].map((l) => { const { l: _, ...q } = o, m = at(x + l / 2, 0, 0); x += l; return { name: 'cable_tray', o: l === 2 ? q : { ...q, l }, m }; }); };
for (const n of ['control_desk', 'radar_console', 'coffee_table', 'm7_console', 'm7_desk']) RULES[n] = (o, l) => [{ name: n, o, m: new Matrix4() }, ...l.kids];

export type Box = [number[], number[]];
const boxOf = (l: Listener): Box => { const q = empty(); for (const p of l.parts.values()) for (let i = 0; i < p.pos.length; i += 3) grow(q, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]); return q; };
const empty = (): Box => [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]], grow = (b: Box, p: number[]) => { for (let k = 0; k < 3; k++) { b[0][k] = Math.min(b[0][k], p[k]); b[1][k] = Math.max(b[1][k], p[k]); } };
/** Outline of the classic prop, or null if there is none of that name. Tea chests stand where classic has an army crate. */
export function outline(name: string, o: Opts): Box | null { const f = classic[name]; if (!f) return null; if (name === 'crate' && o.kind === 'tea') o = { ...o, kind: 'mil' }; const b = new MeshBuilder(), q = empty(); f(b, o); for (const p of b.parts.values()) for (let i = 0; i < p.pos.length; i += 3) grow(q, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]); return q; }
/** Realistic minus classic, in cm, on the sides that are off by more than is accepted; positive: the realistic one reaches further. */
export function compare(name: string, real: Box, old: Box, all = false): string[] { const ok = (harmless as unknown as Record<string, Record<string, number | string>>)[name] ?? {}; return SIDES.flatMap((s, i) => { const k = i >> 1, d = (i % 2 ? real[1][k] - old[1][k] : old[0][k] - real[0][k]) * 100; return Math.abs(d) > (all ? LIMIT : Math.max(LIMIT, Number(ok[s] ?? 0))) ? [`${s} ${d.toFixed(0)}`] : []; }); }

/** Options that say what the classic prop is anyway, or that it does not know. */
const PLAIN: Record<string, (o: Opts) => Opts> = { oil_drum: ({ color, ...o }) => { if (o.open || o.fallen) return color === undefined ? o : { ...o, color }; const c = (color as number | undefined) ?? rngOf(o).int(0, 2); return c === 2 ? o : { ...o, color: c }; } /* the classic one rolls its colour */, coat_stand: (o) => ({ coat: true, hat: true, ...o }) /* only `false` leaves it bare, as in the classic one */, crate: ({ kind, ...o }) => (kind === 'wood' ? o : { kind, ...o }), potted_plant: (o) => (o.kind ? o : { ...o, kind: rngOf(o).pick(['rubber', 'yucca', 'fern']) }) /* the lot the classic one draws first */ };
/** The version for the options; if its outline is off, the one that comes nearest among those that differ only in size. */
function pick<V extends Sized>(name: string, vs: V[], o0: Opts, was: Box | null): { variant: V; off: string[] } {
  const o = PLAIN[name]?.(o0) ?? o0, same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b), variant = best(vs, o); if (!was) return { variant, off: [] }; const off = compare(name, [variant.lo, variant.hi], was); if (!off.length) return { variant, off };
  const miss = (v: V) => [0, 1, 2].reduce((s, k) => s + Math.abs(v.lo[k] - was[0][k]) + Math.abs(v.hi[k] - was[1][k]), 0), alike = (v: V) => Object.entries(v.opts).every(([k, x]) => typeof x === 'number' || same(o[k], x)) && Object.keys(o).every((k) => typeof o[k] === 'number' || same(v.opts[k], o[k]) || !vs.some((w) => same(w.opts[k], o[k])));
  const v = vs.filter(alike).sort((a, b) => miss(a) - miss(b))[0]; if (!v || v === variant) return { variant, off }; const d = compare(name, [v.lo, v.hi], was); return d.length < off.length || !d.length ? { variant: v, off: d } : { variant, off };
}
/** The pieces for one placed prop, or null if there are none of that name. `o` holds the seed the mission gives. */
export function choose<V extends Sized>(name: string, o: Opts, have: (n: string) => V[] | undefined): Choice<V> | null {
  const dry = o.snow === false && !!BARE[name] && !!have(BARE[name].to); if (o.snow === false && BARE[name] && !dry) return null; // the other files carry snow
  const rule = dry ? (((q, l) => bare({ ...q, bare: name }, l)) as Rule) : classic[name] && (ONLY[name]?.(o) ?? true) ? RULES[name] : undefined; if (!rule) { const vs = have(name); if (!vs) return null; const { variant, off } = pick(name, vs, o, outline(name, o)); return { pieces: [{ name, o, variant, m: new Matrix4() }], off }; }
  const l = new Listener((n) => !!have(n)); classic[name](l, o); const pieces: Piece<V>[] = [], off = l.lacks.map((n) => `no ${n}`), old = outline(name, o)!, whole = empty(), v = new Vector3(); let turned = false;
  for (const p of rule(o, l)) {
    const q = have(p.name); if (!q) { off.push(`no ${p.name}`); continue; } const own = p.name !== name && !p.o.part, { variant, off: d } = pick(p.name, q, p.o, own ? outline(p.name, p.o) : null), e = p.m.elements; pieces.push({ name: p.name, o: p.o, m: p.m, variant }); if (Math.abs(e[8]) + Math.abs(e[1]) > 0.02) turned = true;
    if (d.length) off.push(`${p.name} ${d.join(' ')}`);
    if (p.hull) for (const q of p.hull) grow(whole, v.set(q[0], q[1], q[2]).applyMatrix4(p.m).toArray()); else for (let i = 0; i < 8; i++) grow(whole, v.set(i & 1 ? variant.hi[0] : variant.lo[0], i & 2 ? variant.hi[1] : variant.lo[1], i & 4 ? variant.hi[2] : variant.lo[2]).applyMatrix4(p.m).toArray());
  }
  if (!pieces.length) return null; if (!turned) off.push(...compare(name, whole, old)); return { pieces, off }; // the box round a turned box says nothing: there each piece was compared by itself
}
