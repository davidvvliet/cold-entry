/** The level drawn a second time from the same declarations, finer, for the realistic view. */
import * as THREE from 'three/webgpu';
import { Many } from './many';
import { inside, LevelBuilder } from '../../world/builder';
import type { Level } from '../../world/level';
import { isAlphaName } from '../alpha';
import { FineBuilder } from './fine';
import { hdBuilder } from './layout';
import { BakedLight } from './light';
import { MeshBuilder, type Part, type V3 } from '../mesh';
import { partGeometry } from '../toMesh';
import type { Land } from './land';
import type { Arch } from './arch';
import { joined, type Pane } from './glass';
import type { HdProps, Placed, PropGroup } from './props';
import { rooms } from './rooms';
import { leaves } from './bend';
import type { Leaves } from './fitout';
import { parse } from './index';
import later from './later.json';
import nudge from './nudge.json'; /* props that a mission puts there while playing: fetched with the rest, or they would come late */

export interface StaticMesh { key: string; /** the room or piece of ground it belongs to */ at: string; mesh: THREE.Mesh }
/** `fn` with every new builder replaced by the fine one. */
export function withFine<X>(fn: () => X): X { const old = LevelBuilder.newMesh; LevelBuilder.newMesh = () => new FineBuilder(); try { return fn(); } finally { LevelBuilder.newMesh = old; } }

/** Models that stand in for what a mission draws by hand (models() in src/missions/m2/kit.ts). */
const MODELS = { rain_cape: 1, army_boots: 1 };
const CELL = 14;
/** The most triangles that lie together as one piece that throws shadows. */
const FULL = 24000; interface Block { p: Placed; at: V3; n: number }
/** Loose triangles, halved at the middle of their longest side until no piece holds more than that. */
function halves(p: number[], deep = 0): number[][] {
  if (p.length <= FULL * 9 || deep > 5) return p.length ? [p] : []; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const x = p[i + k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; }
  const k = hi[0] - lo[0] > hi[2] - lo[2] ? (hi[0] - lo[0] > hi[1] - lo[1] ? 0 : 1) : hi[2] - lo[2] > hi[1] - lo[1] ? 2 : 1, at = (lo[k] + hi[k]) / 2, a: number[] = [], b: number[] = []; for (let i = 0; i < p.length; i += 9) { const q = p[i + k] < at ? a : b; for (let j = 0; j < 9; j++) q.push(p[i + j]); }
  return [...halves(a, deep + 1), ...halves(b, deep + 1)];
}
export class HdLevel {
  b: LevelBuilder; light: BakedLight; meshes: StaticMesh[] = []; /** things that block light, positions only */ casters: THREE.Mesh[] = []; cutCasters: StaticMesh[] = []; tris = 0; props: PropGroup[] = []; /** looking-glasses on the walls */ panes: Pane[] = []; /** leaves drawn by the room table */ private twins: THREE.Group[] = []; private placed: Placed[] = []; private wants: string[] = []; private ones = 0; private fineCache = new WeakMap<object, Map<string, THREE.BufferGeometry> | null>(); /** all shapes in it, to give them back */ private fines: THREE.BufferGeometry[] = [];
  constructor(public level: Level, private lib: HdProps, private land: Land | null = null, public arch: Arch | null = null) {
    const moved = (nudge as unknown as Record<string, Record<string, number[] | { d?: number[]; name?: string; o?: Record<string, unknown> }>>)[lib.mission.split('_')[0]] ?? {};
    this.b = withFine(() => hdBuilder(level.source!, (b) => {
      if (!level.skyDef?.curved && !level.skyDef?.apart) { const air = level.b.vols.filter((v) => v.air); for (const q of [b.outer, b.outerFlat]) if (q instanceof FineBuilder) q.from = air; } // not where the outside runs past
      (b as LevelBuilder & { hasLand?: (n: string) => boolean }).hasLand = (n) => !!land?.leaves.has(n) || (n in MODELS && !!lib.place(n, { seed: 1 })); // the classic mountains stay away where there are better ones
      const plain = b.prop.bind(b); b.prop = (name, x, y, z, yaw = 0, o) => {
        if (/chandelier/.test(name)) o = { ...o, noshadow: true }; // its own lamp hangs in the middle of it: its arms would throw a black star over ceiling and walls, where a ring of small flames leaves no shadow of its own frame
        const c = b as unknown as { seed: number }, mv = moved[[name, ...[x, y, z].map((q) => +q.toFixed(2))].join(' ')], as = Array.isArray(mv) ? { d: mv } : mv ?? {}, ps = lib.place(as.name ?? name, { seed: c.seed, ...o, ...as.o }); if (!ps) return plain(name, x, y, z, yaw, name === 'mirror_ornate' ? { ...o, glass: 'chrome' } /* a size without a model: at least the glass shows the room */ : o); const t = o?.noshadow ? b.noshadow : b.detail, d = as.d ?? [0, 0, 0]; t.push([x + d[0], y + d[1], z + d[2]], [0, yaw * Math.PI / 180, 0]); const m = t.m.clone() as unknown as THREE.Matrix4; t.pop(); c.seed++;
        const one = ps.some((p) => p.variant.far) ? ++this.ones : 0; for (const p of ps) this.placed.push({ one, name: p.name, variant: p.variant, on: (p.o.on ?? o?.on) !== false, m: m.clone().multiply(p.m), lo: [], hi: [], shadow: !o?.noshadow }); return b;
      };
      const fit = b.propFit.bind(b); b.propFit = (name, x, y, z, yaw, size, o = {}) => {
        const ps = lib.place(name, o); if (!ps) return fit(name, x, y, z, yaw, size, o); const m = new THREE.Matrix4().makeRotationY(yaw * Math.PI / 180).scale(new THREE.Vector3(...size)).setPosition(x, y, z), one = ps.some((p) => p.variant.far) ? ++this.ones : 0;
        for (const p of ps) this.placed.push({ one, name: p.name, variant: p.variant, on: p.o.on !== false, m: m.clone().multiply(p.m), lo: [], hi: [], shadow: true }); return b;
      };
      const turn = b.propTurn.bind(b); b.propTurn = (name, at, rot, size, o = {}) => {
        const ps = lib.place(name, o); if (!ps) return turn(name, at, rot, size, o); b.detail.push(at, rot, size); const m = b.detail.m.clone() as unknown as THREE.Matrix4, one = ps.some((p) => p.variant.far) ? ++this.ones : 0; b.detail.pop();
        for (const p of ps) this.placed.push({ one, name: p.name, variant: p.variant, on: p.o.on !== false, m: m.clone().multiply(p.m), lo: [], hi: [], shadow: true }); return b;
      };
      const door = b.door.bind(b); b.door = (id, x, y, z, axis, o = {}) => { // a built frame, one half for each room, instead of the three boxes round the opening
        const wall = o.wall ?? 0.2, two = o.frame === null ? [] : [1, -1].map((s) => lib.frame(o.frame ?? 'painted_door', o.mat ?? 'door_office', o.w ?? 0.95, o.h ?? 2.1, wall, s)); if (!two[0] || !two[1]) return door(id, x, y, z, axis, o);
        const keep = b.detail; b.detail = LevelBuilder.newMesh(); let d: ReturnType<typeof door>; try { d = door(id, x, y, z, axis, o); } finally { b.detail = keep; }
        const lo = d.hinge === 'lo', e = lo ? -d.w / 2 : d.w / 2, m = new THREE.Matrix4().makeRotationY(axis === 'x' ? (lo ? 0 : Math.PI) : lo ? -Math.PI / 2 : Math.PI / 2).setPosition(axis === 'x' ? x + e : x, y, axis === 'x' ? z : z + e);
        two.forEach((q, k) => this.placed.push({ ...q!, on: true, m, lo: [], hi: [], shadow: true, from: new THREE.Vector3(d.w / 2, 1.05, (k ? -1 : 1) * (wall / 2 + 0.18)).applyMatrix4(m) })); return d;
      };
    })); if (arch && !arch.fits(this.b)) { console.warn('the realistic ducts were built for another shape of', level.name, '- the plain ones are shown'); arch.dispose(); this.arch = arch = null; }
    rooms(level.name, this.b, level.b);
    // leaves of a finer kind, asked for in the room table: seen here instead of the classic one, which keeps moving, stopping people and being lit
    for (const [id, make] of Object.entries((this.b as LevelBuilder & { leaves?: Leaves }).leaves ?? {})) {
      const q = level.doors.find((x) => x.d.id === id); if (!q) continue; const m = new FineBuilder(), was = q.leaf.userData.mats[0] as THREE.ShaderMaterial, twin = new THREE.Group(); make(m);
      for (const [key, p] of m.parts) if (p.idx.length) { const t = was.clone(); t.uniforms = was.uniforms; t.userData = { ps: parse(key) }; const o = new THREE.Mesh(partGeometry(p) as unknown as THREE.BufferGeometry, t); o.geometry.computeBoundingSphere(); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; twin.add(o); }
      q.leaf.userData.hdTwin = twin; this.twins.push(twin);
    }
    const air = level.b.vols.filter((v) => v.air), edge = [0, 2].map((k) => [Math.min(...air.map((v) => v.min[k])), Math.max(...air.map((v) => v.max[k]))]), off = (x: number, k: number) => Math.max(edge[k][0] - x, 0, x - edge[k][1]);
    for (const [name, x, y, z, yaw, size, o] of land?.spots ?? []) if (lib.has(name)) { const m = new THREE.Matrix4().makeRotationY(yaw * Math.PI / 180).scale(new THREE.Vector3(size, size, size)).setPosition(x, y, z), ps = lib.place(name, o) ?? [], out = Math.hypot(off(x, 0), off(z, 1)), wood = name === 'fir_wood', skip = wood ? ps[0].variant.far!.filter((f) => out > f).length : 0, w = skip === 2 ? 36 : 12, one = skip ? -1 - skip - 2 * (Math.floor(x / w) + 500 + 1000 * (Math.floor(z / w) + 500)) : ps.some((p) => p.variant.far) ? ++this.ones : 0; for (const p of ps) this.placed.push({ one, skip, name: p.name, variant: p.variant, on: true, m: m.clone().multiply(p.m), lo: [], hi: [], shadow: skip < 2 }); } // trees beyond the level. Nobody comes near those far out: they do without their finer sizes, stand in groups instead of each for itself, and the farthest throw no shadow, since the moon's picture does not reach there
    this.wants = this.placed.map((p) => p.name); level.scene.traverse((o) => { const q = o.userData.prop as { name: string; o?: Record<string, unknown> } | undefined; if (q) this.wants.push(...(lib.place(q.name, q.o) ?? []).map((p) => p.name)); }); this.wants.push(...Many.names(level.scene, (n) => lib.has(n), (n, o) => (lib.place(n, o) ?? []).map((p) => p.name))); this.wants.push(...((later as Record<string, string[]>)[level.name.split('_')[0]] ?? [])); this.light = new BakedLight(level, this.b); arch?.seat(this.light.layout, this.light.scene);
  }
  /** False if a prop could not be loaded: start again, it will then be left to classic. */
  async build(breath: () => Promise<unknown>): Promise<boolean> {
    const { b } = this, lay = this.light.layout;
    const cells = new Map<string, { key: string; at: string; pos: number[]; nor: number[]; uv: number[]; lit: number[]; tint: number[]; idx: number[] }>(), cast = new Map<string, number[]>();
    const where = (v: ReturnType<LevelBuilder['volAt']>, x: number, z: number) => (v && !v.o.sky && (v.max[0] - v.min[0]) * (v.max[2] - v.min[2]) > 5 ? 'v' + b.vols.indexOf(v) + (v.max[0] - v.min[0] > 24 || v.max[2] - v.min[2] > 24 ? `|${Math.floor(x / CELL)}|${Math.floor(z / CELL)}` : '') : `${v?.o.sky ? 'o' : 's'}|${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`); // one piece per room, so that rooms behind walls can be left out
    const cell = (key: string, at: string) => { const k = `${key}|${at}`; let c = cells.get(k); if (!c) cells.set(k, (c = { key, at, pos: [], nor: [], uv: [], lit: [], tint: [], idx: [] })); return c; };
    const caster = (x: number, z: number) => { const k = `${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`; let c = cast.get(k); if (!c) cast.set(k, (c = [])); return c; };
    const twice = b.doubled(), inner = (f: (typeof b.faces)[number]) => b.volAt([0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3), sheet = new Set(this.arch ? b.faces.flatMap((f) => { const v = f.mat.startsWith('vent') ? inner(f) : null; return v?.o.space === 'vent' ? [v] : []; }) : []); // as tools/hd-arch/export.mts has it: a lift car and a crawlway of concrete count as ducts for the ear only
    // Bent sheets do not quite meet at every corner, and what lies behind them is only ever drawn from the other side: one would look through the slit into a lit room. Dark cloth 3 cm behind the metal closes them all; at inner corners it runs past the edge.
    const backing = (f: (typeof b.faces)[number], at: string) => {
      const P = [f.a, f.b, f.c, f.d], n = f.n.findIndex((x) => Math.abs(x) > 0.9); if (n < 0) return; const lo = [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...P.map((p) => p[k]))), more = [[0, 0, 0], [0, 0, 0]];
      for (let k = 0; k < 3; k++) if (k !== n) for (const s of [0, 1]) { const o = 3 - n - k, out = (t: number) => { const p = [0, 0, 0] as V3; p[n] = lo[n] + f.n[n] * 0.005; p[k] = s ? hi[k] + 0.01 : lo[k] - 0.01; p[o] = lo[o] + (hi[o] - lo[o]) * t; return !b.volAt(p)?.air; }; if ([0.05, 0.3, 0.5, 0.7, 0.95].every(out)) more[s][k] = s ? 0.03 : -0.03; }
      const c = cell('suit_black', at), v = c.pos.length / 3, q = b.charts[f.chart]; P.forEach((p, i) => { c.pos.push(...p.map((x, k) => (k === n ? x - f.n[n] * 0.03 : x + (Math.abs(x - lo[k]) < 1e-4 ? more[0][k] : Math.abs(x - hi[k]) < 1e-4 ? more[1][k] : 0)))); c.nor.push(...f.n); c.uv.push(...f.uv[i]); c.lit.push((q.x + 0.5 + f.l[i][0] * (q.tw - 1)) / lay.w, (q.y + 0.5 + f.l[i][1] * (q.th - 1)) / lay.h, -1, 0); c.tint.push(0.5); }); c.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    };
    for (const [i, f0] of b.faces.entries()) for (const f of f0.mat.startsWith('sky') || twice.has(i) ? [] : b.skinned(f0)) {
      const fm = [0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3, vol = b.volAt(fm); if (vol && sheet.has(vol)) { caster(f.a[0], f.a[2]).push(...f.a, ...f.b, ...f.c, ...f.a, ...f.c, ...f.d); backing(f, where(vol, fm[0], fm[2])); continue; } /* built sheet metal is seen instead; this only throws shadows */
      if (f.cut) { const q = b.charts[f.chart], mix = (p: readonly number[], r: readonly number[], t: readonly number[], x: number, y: number) => p.map((o, k) => o + (r[k] - o) * x + (t[k] - o) * y); for (const g of f.cut) { const c = cell(g.mat, where(vol, fm[0], fm[2]) + (vol && vol.max[1] - vol.min[1] > 6 ? '|' + Math.floor(fm[1] / 3) : '')), v = c.pos.length / 3; g.at.forEach(([x, y], i) => { const l = mix(f.l[0], f.l[1], f.l[3], x, y); c.pos.push(...mix(f.a, f.b, f.d, x, y)); c.nor.push(...f.n); c.uv.push(...g.uv[i]); c.lit.push((q.x + 0.5 + l[0] * (q.tw - 1)) / lay.w, (q.y + 0.5 + l[1] * (q.th - 1)) / lay.h, -1, 0); c.tint.push(g.tint[i]); }); for (const i of g.idx) c.idx.push(v + i); } caster(f.a[0], f.a[2]).push(...f.a, ...f.b, ...f.c, ...f.a, ...f.c, ...f.d); continue; }
      const c = cell(f.mat, where(vol, fm[0], fm[2])), v = c.pos.length / 3, q = b.charts[f.chart];
      [f.a, f.b, f.c, f.d].forEach((p, k) => { c.pos.push(...p); c.nor.push(...f.n); c.uv.push(...f.uv[k]); c.lit.push((q.x + 0.5 + f.l[k][0] * (q.tw - 1)) / lay.w, (q.y + 0.5 + f.l[k][1] * (q.th - 1)) / lay.h, -1, 0); c.tint.push(1); });
      c.idx.push(v, v + 1, v + 2, v, v + 2, v + 3); if (!isAlphaName(f.mat)) caster(f.a[0], f.a[2]).push(...f.a, ...f.b, ...f.c, ...f.a, ...f.c, ...f.d);
    }
    await breath();
    // furniture takes light from the grid: each vertex remembers where to read, kept inside its own room so light never leaks through a wall
    const g = lay.grid, columns = new Map<number, LevelBuilder['vols']>(); /* the same answer as b.volAt, asked half a million times: only the boxes that touch this column of 2 x 2 metres are looked at, the last one first. Never round the place itself: a quarter of a metre is through the wall */
    const volAt = (p: V3) => { const cx = Math.floor(p[0] / 2), cz = Math.floor(p[2] / 2), k = (cx + 32768) * 65536 + cz + 32768; let l = columns.get(k); if (!l) columns.set(k, (l = b.vols.filter((v) => v.min[0] <= cx * 2 + 2 && v.max[0] >= cx * 2 && v.min[2] <= cz * 2 + 2 && v.max[2] >= cz * 2).reverse())); for (const v of l) if (inside(v, p)) return v.air ? v : null; return null; };
    const spot: V3 = [0, 0, 0]; let done = 0;
    for (const [src, shadow, shell] of [[b.detail, true, 1], [b.noshadow, false, 1], [b.outer, true, 0], [b.outerFlat, false, 0]] as const) for (const [key, p] of src.parts) {
      const n = p.pos.length / 3, idx = shell ? b.seen(!shadow, key, p.idx) : p.idx; if (!idx.length || (this.arch && key.startsWith('vent_seam'))) continue; const map = new Map<string, { c: ReturnType<typeof cell>; m: Map<number, number> }>(), solid = shadow && !/#glow|#blend|#add/.test(key), cut = isAlphaName(key), thin = key.includes('#scree'); /* there the tint says how thick it lies */
      const at = new Float32Array(n * 3), home: string[] = [], rims = key.startsWith('wall_rims'); /* thousands of small pieces: wall by wall, 3.5 m each, so that most are left out */ for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) spot[k] = p.pos[i * 3 + k] + p.nor[i * 3 + k] * 0.12; let v = volAt(spot); if (!v && b.litAt) { const q = b.litAt(spot); if (q) { spot[0] = q[0]; spot[1] = q[1]; spot[2] = q[2]; v = volAt(spot); } } home.push(key.startsWith('front_marks') ? 'o|fronts' /* some hundred flat pieces along one canal: one draw */ : where(v, spot[0], spot[2]) + (rims ? p.nor.slice(i * 3, i * 3 + 3).map((q, k) => `|${Math.round(Math.abs(q) > 0.5 ? p.pos[i * 3 + k] * 20 : Math.floor(p.pos[i * 3 + k] / 3.5))}`).join('') : '')); for (let k = 0; k < 3; k++) { let x = spot[k]; if (v) { const h = (v.max[k] - v.min[k]) / 2, s = Math.min(h, (k === 1 ? g.sy : g.sx) * 0.75); x = Math.min(v.max[k] - s, Math.max(v.min[k] + s, x)); } at[i * 3 + k] = x; } }
      for (let t = 0; t < idx.length; t += 3) {
        const x = p.pos[idx[t] * 3], z = p.pos[idx[t] * 3 + 2], ck = home[idx[t]]; let q = map.get(ck); if (!q) map.set(ck, (q = { c: cell(key, ck), m: new Map() })); const C = solid && !cut ? caster(x, z) : null;
        for (let k = 0; k < 3; k++) { const i = idx[t + k]; let j = q.m.get(i); if (j === undefined) { j = q.c.pos.length / 3; q.m.set(i, j); q.c.pos.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]); q.c.nor.push(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]); q.c.uv.push(p.uv[i * 2], p.uv[i * 2 + 1]); q.c.lit.push(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], thin ? 1.1 + p.tint[i] / 2 : 1); q.c.tint.push(thin ? 1 : p.tint[i]); } q.c.idx.push(j); C?.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]); }
      }
      if ((done += n) > 60000) { done = 0; await breath(); }
    }
    if (!await this.lib.fetch(this.wants)) return false; const near = new Map<string, Placed[]>(), solids = new Map<string, Block[]>(), mid = new THREE.Vector3(), room = [g.sx * 0.75, g.sy * 0.75, g.sx * 0.75];
    for (const p of this.placed) {
      for (let k = 0; k < 3; k++) mid.setComponent(k, (p.variant.lo[k] + p.variant.hi[k]) / 2); mid.applyMatrix4(p.m); if (p.from) mid.copy(p.from); const v = b.volAt([mid.x, mid.y, mid.z]);
      for (let k = 0; k < 3; k++) { const s = v ? Math.min((v.max[k] - v.min[k]) / 2, room[k]) : 0; p.lo.push(v ? v.min[k] + s : -1e6); p.hi.push(v ? v.max[k] - s : 1e6); }
      const k = `${p.variant.node}|${p.variant.paint ?? ''}|${p.variant.shift ?? ''}|${p.variant.swap?.[1] ?? ''}|${p.on}|${p.one || where(v, mid.x, mid.z)}`, l = near.get(k); if (l) l.push(p); else near.set(k, [p]); if (p.shadow) { const c = `${Math.floor(mid.x / CELL)}|${Math.floor(mid.z / CELL)}`, w = { p, at: mid.toArray() as V3, n: this.lib.blocks(p) }, l = solids.get(c); if (l) l.push(w); else solids.set(c, [w]); }
    }
    for (const l of near.values()) this.props.push(this.lib.group(l)); this.panes = joined(this.placed.flatMap((p) => this.lib.panes(p.name, p.variant.node, p.m)));
    const cutAt = this.level.skyDef?.apart; for (const c of cells.values()) {
      if (cutAt !== undefined) leaves(cutAt, c.pos, c.idx, c.tint);
      if (!c.idx.length) continue; // every piece of it was taken over by something else: a draw of nothing, which the card warns of
      const q = new THREE.BufferGeometry(), a = (name: string, d: number[], s: number) => q.setAttribute(name, new THREE.BufferAttribute(new Float32Array(d), s)); a('position', c.pos, 3); a('normal', c.nor, 3); a('uv', c.uv, 2); a('lit', c.lit, 4); a('tint', c.tint, 1); q.setIndex(c.idx); q.computeBoundingSphere(); q.computeBoundingBox();
      const m = new THREE.Mesh(q); m.matrixAutoUpdate = false; m.name = c.key; m.renderOrder = /^(wall_rims|cane_blind)/.test(c.key) ? -1 : 0; /* the broken edge of plaster (crumble.ts), then every other mark on it; a blind first of all, so that what it hides is not worked out */ this.meshes.push({ key: c.key, at: c.at, mesh: m }); this.tris += c.idx.length / 3; if (isAlphaName(c.key) && !/#blend|#add/.test(c.key)) this.cutCasters.push({ key: c.key, at: c.at, mesh: m });
    }
    if (this.land) for (const p of this.land.meshes(lay.grid, (q) => { const v = b.volAt(q); return !!v?.air && !!v.o.name && !v.o.sky && v.o.space !== 'outdoor'; })) { this.meshes.push({ key: p.key, at: p.at, mesh: p.mesh }); this.tris += p.mesh.geometry.index!.count / 3; if (p.caster) this.casters.push(p.caster); }
    if (this.arch) for (const p of this.arch.meshes()) { this.meshes.push({ key: 'arch', at: p.at, mesh: p.mesh }); this.tris += p.tris; }
    const throws = (pos: Float32Array, idx?: Uint32Array) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (idx) q.setIndex(new THREE.BufferAttribute(idx, 1)); q.computeBoundingSphere(); const m = new THREE.Mesh(q); m.matrixAutoUpdate = false; this.casters.push(m); };
    for (const c of cast.values()) for (const q of halves(c)) throws(new Float32Array(q));
    // things: cut again and again where they stand thick, so that a torch or a lamp draws what stands in its light and not a whole wing of the house, all floors of it
    const todo = [...solids.values()]; while (todo.length) {
      const l = todo.pop()!, n = l.reduce((a, w) => a + w.n, 0); if (!n) continue;
      if (n > FULL && l.length > 1) { let k = 0, wide = -1; for (let i = 0; i < 3; i++) { let lo = Infinity, hi = -Infinity; for (const w of l) { lo = Math.min(lo, w.at[i]); hi = Math.max(hi, w.at[i]); } if (hi - lo > wide) { wide = hi - lo; k = i; } } l.sort((a, b) => a.at[k] - b.at[k]); let m = 1, sum = l[0].n; while (m < l.length - 1 && sum + l[m].n / 2 < n / 2) sum += l[m++].n; todo.push(l.slice(0, m), l.slice(m)); continue; }
      const pos: number[] = [], idx: number[] = []; for (const w of l) this.lib.block(w.p, pos, idx); throws(new Float32Array(pos), new Uint32Array(idx)); if ((done += n) > 60000) { done = 0; await breath(); }
    }
    await this.light.load(); return true;
  }
  /** Finer shape for one mesh of a movable object, or null if nobody knows how to draw it finer. */
  fineOf(mesh: THREE.Object3D, key: string | undefined): THREE.BufferGeometry | null {
    const gr = this.arch && mesh.parent && key ? this.level.grates.find((q) => q.group === mesh.parent) : null, own = gr && this.arch!.grille(gr.d.id, key!); if (own) return own;
    const g = mesh.parent, make = g?.userData.make as ((b: MeshBuilder) => void) | undefined; if (!g || !make || !key) return null; let m = this.fineCache.get(make);
    if (m === undefined) { try { const f = withFine(() => { const q = new FineBuilder(); make(q); return q; }); m = new Map([...f.parts].filter(([, p]) => p.idx.length).map(([k, p]: [string, Part]) => [k, partGeometry(p) as unknown as THREE.BufferGeometry])); } catch (e) { console.warn('finer shape failed', e); m = null; } this.fineCache.set(make, m); if (m) this.fines.push(...m.values()); }
    return m?.get(key) ?? null;
  }
  dispose() { for (const t of this.twins) for (const m of t.children) (m as THREE.Mesh).geometry.dispose(); for (const d of this.level.doors) if (this.twins.includes(d.leaf.userData.hdTwin)) delete d.leaf.userData.hdTwin; this.light.dispose(); this.arch?.dispose(); for (const m of this.meshes) m.mesh.geometry.dispose(); for (const m of this.casters) m.geometry.dispose(); for (const g of this.fines.splice(0)) g.dispose(); for (const g of this.props) for (const l of g.lods) for (const q of l) { q.mesh.geometry.dispose(); q.mesh.dispose(); } }
  /** Which of the three sizes to draw from `d` metres away. */
  /** `eye` with `f`, by which distances count: then a group is as fine as the finest of its things would be alone. */
  static lod(g: PropGroup, d: number, eye?: THREE.Vector3, f = 1) { let e = Math.max(0, d - g.r); if (eye && g.each) { let n = 1e9; const q = g.each; for (let i = 0; i < q.length; i += 4) n = Math.min(n, Math.hypot(q[i] - eye.x, q[i + 1] - eye.y, q[i + 2] - eye.z) * f - q[i + 3]); e = Math.max(e, n); } const k = e / Math.max(0.5, g.size), [a, b] = g.far ?? [3.5, 9], x = g.far ? e : k; return g.lods[Math.min(g.lods.length - 1, x < a ? 0 : x < b ? 1 : 2)] ?? []; }
}
