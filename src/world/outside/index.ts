/**
 * The outside of buildings, from a table: docs/BUILDINGS.md. Call `outside(b, houses)` as the last thing a mission's build does.
 * Openings, lamps and grilles are read from the level, so the table says what the building is, not where its windows are. Nothing here enters the light bake.
 */
import type { Face, Front, Rect } from '../../core/hd/fronts';
import type { LevelBuilder, LightDef, Vol } from '../builder';
import type { Mat, V3 } from '../../core/mesh';
import { MARK, MARKS, type Lang } from './fields';
import * as part from './parts';
import { STUFF, type Head, type Sill, type Stuff } from './parts';
import { Pen, type End } from './pen';
import * as top from './roof';
import * as stone from './stone';
import { frame, roof, type Box, type Frame, type RoofSpec, type Side } from './roof';

/** How a wall is dressed. Heights in metres over the ground at the box's foot. */
export interface Look {
  plinth?: { h: number; out?: number; mat?: Mat; ledge?: Mat; tint?: number } | null;
  /** piers or quoins at both ends */ corner?: { kind: 'pier' | 'quoin'; w?: number; out?: number; mat?: Mat; tint?: number; at?: 'both' | 'l' | 'r' } | null;
  /** piers about this far apart; they make way for openings */ bays?: { every: number; w?: number; out?: number; mat?: Mat; to?: number } | null;
  /** string courses */ bands?: { y: number; h?: number; out?: number; mat?: Mat; tint?: number; /** lies on it */ snow?: boolean }[];
  /** under the eaves */ top?: { kind: 'corbel' | 'cornice' | 'board'; out?: number; h?: number; mat?: Mat; tint?: number } | null;
  window?: { head?: Head; /** snow on mould and sill of a gothic head */ snow?: boolean; sill?: Sill; bars?: boolean; shutters?: Mat; only?: (h: Hole) => boolean }; /** same for openings that reach the ground */ door?: { head?: Head; canopy?: number; deep?: number; step?: boolean };
  /** upright boards with battens over the gaps, this far apart */ boards?: { every: number; mat?: Mat; tint?: number } | null; /** poured concrete: joints and tie holes, from this height up */ poured?: number | null;
  /** windows that were walled up: [middle, foot, width, height], measured from the left */ blind?: [number, number, number, number][]; blindMat?: Mat;
  /** green at the foot of the wall: not under a roof */ moss?: boolean;
  /** windows with no room behind them */ fake?: ({ at: [number, number, number, number] } & part.Pane)[];
  /** openings that `own` cuts itself, [middle, foot, width, height]: courses, plinth and bands make way */ made?: [number, number, number, number][];
  /** channelled courses between these heights */ rustic?: { from: number; to: number; h?: number; out?: number; mat?: Mat; tint?: number } | null;
  /** downpipes, metres from the left as seen from outside */ pipes?: number[]; hopper?: boolean;
  /** cable that feeds the lamps on this wall, at this height, from a fuse box at x */ feed?: { y: number; box?: number };
  /** 0 new, 1 forty winters without paint */ wear?: number; splash?: boolean; /** false: no marks by rule in the realistic picture */ weather?: boolean;
}
export interface House extends Look {
  /** classic: longest edge of a face in metres, 0.8 if not given. Larger for walls that nobody comes near */ tess?: number;
  /** the solid of this name, or a box of its own */ name?: string; box?: Box; /** walls to dress; those that touch a neighbour are left out */ sides?: string;
  /** another material for the walls */ skin?: Mat; stuff?: Partial<Stuff>; lang?: Lang; roof?: RoofSpec | RoofSpec[]; on?: Partial<Record<Side, Partial<Look>>>;
  /** what only this house has, wall by wall */ own?: Partial<Record<Side, (w: Wall) => void>>; /** and on its roof, in the level's own metres */ crown?: (P: Pen, k: Crown) => void;
}
/** An opening as seen from outside: x0..x1 from the left, y its foot, h its height. */
export interface Hole { x0: number; x1: number; y: number; h: number; kind: 'window' | 'door' | 'grate'; id?: string; /** nothing behind it */ fake?: part.Pane }
export interface Crown { box: Box; stuff: Stuff; roof?: RoofSpec; y: (x: number, z: number) => number }
export class Wall {
  /** for the realistic picture: what rain has to know of it */ front: Front | null = null; /** what the wall is really made of; '' if nobody said */ real: Mat = '';
  /** how far out and how high the gutter hangs */ over = 0.5; eaveY = 0;
  constructor(readonly P: Pen, readonly f: Frame, readonly H: number, readonly holes: Hole[], readonly stuff: Stuff, readonly lang: Lang, readonly box: Box, readonly lamps: LightDef[], private readonly skins: LevelBuilder['skins'] = []) {}
  get L() { return this.f.L; }
  /** Place along the wall of a point given in the level's metres: x for walls that look n or s, z for e and w. */
  x(world: number) { const [x0, , z0, x1, , z1] = this.box; return this.f.side === 's' ? world - x0 : this.f.side === 'n' ? x1 - world : this.f.side === 'e' ? z1 - world : world - z0; }
  /** Stretches of wall free of openings between two heights. */
  free(y0: number, y1: number, pad = 0, a = 0, b = this.L): [number, number][] { let l: [number, number][] = [[a, b]]; for (const h of this.holes) if (h.y < y1 - 1e-3 && h.y + h.h > y0 + 1e-3) l = l.flatMap(([u, v]) => { const p = h.x0 - pad, q = h.x1 + pad; if (q <= u || p >= v) return [[u, v]]; const o: [number, number][] = []; if (p > u + 0.03) o.push([u, p]); if (q < v - 0.03) o.push([q, v]); return o; }); return l; }
  /** Takes the wall's face away in this field, so that a window or a niche with real depth can be drawn into it. What stops feet and bullets stays. */
  cut(x0: number, x1: number, y: number, h: number) { const sd = this.f.side, [bx0, by0, bz0, bx1, , bz1] = this.box, u = (x: number) => (sd === 's' ? bx0 + x : sd === 'n' ? bx1 - x : sd === 'e' ? bz1 - x : bz0 + x), ax = sd === 'e' || sd === 'w' ? 0 : 2, al = ax ? 0 : 2, n = sd === 'e' || sd === 's' ? 1 : -1, lo: V3 = [0, by0 + y, 0], hi: V3 = [0, by0 + y + h, 0], nn: V3 = [0, 0, 0]; lo[al] = Math.min(u(x0), u(x1)); hi[al] = Math.max(u(x0), u(x1)); lo[ax] = this.f.pos[ax] - 0.01; hi[ax] = this.f.pos[ax] + 0.01; nn[ax] = n; this.skins.push({ min: lo, max: hi, mat: 'none', n: nn }); }
  /** A window that is only a picture of one, cut into the wall. */
  pane(x0: number, x1: number, y: number, h: number, o: part.Pane = {}) { this.cut(x0, x1, y, h); part.pane(this.P, this.stuff.wall, x0, x1, y, h, o); }
  clear(x0: number, x1: number, y0: number, y1: number) { return !this.holes.some((h) => h.x1 > x0 && h.x0 < x1 && h.y < y1 && h.y + h.h > y0); }
}

function holesOf(b: LevelBuilder, f: Frame, box: Box, from: number): Hole[] {
  const ax = f.side === 'e' || f.side === 'w' ? 0 : 2, al = ax ? 0 : 2, plane = f.pos[ax], out: Hole[] = [], w = new Wall(null as never, f, 0, [], STUFF, 'en', box, []);
  b.vols.forEach((v: Vol, i) => { if (!v.air || i <= from || v.o.sky || !(v.min[ax] < plane - 0.002 && v.max[ax] > plane + 0.002)) return; const a = w.x(v.min[al]), c = w.x(v.max[al]), x0 = Math.min(a, c), x1 = Math.max(a, c); if (x1 < 0.02 || x0 > f.L - 0.02 || v.max[1] <= box[1] + 0.05 || v.min[1] >= box[4] || x1 - x0 > f.L * 0.8) return; const y = v.min[1] - box[1], m = (v.min[al] + v.max[al]) / 2, g = b.grates.find((q) => Math.abs(q.pos[ax] - plane) < 0.3 && Math.abs(q.pos[al] - m) < 0.4 && q.pos[1] > v.min[1] - 0.1 && q.pos[1] < v.max[1] + 0.1), d = b.doors.find((q) => Math.abs(q.pos[ax] - plane) < 0.5 && Math.abs(q.pos[al] - m) < 0.4 && Math.abs(q.pos[1] - v.min[1]) < 0.4); out.push({ x0, x1, y, h: v.max[1] - v.min[1], kind: g ? 'grate' : d || y < 0.35 ? 'door' : 'window', id: g?.id ?? d?.id }); });
  return out;
}
/** Draws on a wall and remembers where, so the classic picture can light it from the wall behind. */
export function onWall(b: LevelBuilder, P: Pen, f: Frame, fn: () => void) {
  const ax = f.side === 'e' || f.side === 'w' ? 0 : 2, n = f.side === 'e' || f.side === 's' ? 1 : -1, src = [[false, b.outer], [true, b.outerFlat]] as const, was = src.map(([, m]) => new Map([...m.parts].map(([k, p]) => [k, p.pos.length / 3]))); P.at(f.pos, f.rot, fn);
  src.forEach(([flat, m], i) => { for (const [mat, p] of m.parts) { const from = was[i].get(mat) ?? 0, to = p.pos.length / 3; if (to > from) b.outerOn.push({ flat, mat, from, to, ax: ax as 0 | 2, n: n as 1 | -1, plane: f.pos[ax] }); } });
}

/** Walls that rain and damp leave their marks on; wood, sheet metal and bare rock have marks of their own. */
const WALLS = /brick|plaster|render|stucco|concrete|office_wall|church/, FALLS = /plaster|render|stucco|office_wall|church/;
/** What the realistic picture must know of a wall to weather it by rule: openings, stone that stands out, what water runs off. */
function weathered(w: Wall, k: Look, wear: number, base: number, po: number, yTop: number): Front {
  const { L } = w, c = L / 2, R = (x0: number, y0: number, x1: number, y1: number): Rect => [x0 - c, y0, x1 - c, y1], holes: Rect[] = [], stone: Rect[] = [], sills: V3[] = [], ledges: number[] = [yTop], faces: Face[] = [], cw = k.corner ? k.corner.w ?? (k.corner.kind === 'pier' ? 0.62 : 0.52) : 0;
  for (const h of w.holes) { const q = h.kind === 'window' ? k.window : undefined, on = q && !(q.only && !q.only(h)), sh = on && q.shutters ? (h.x1 - h.x0) / 2 + 0.12 : 0; holes.push(R(h.x0 - sh, h.y, h.x1 + sh, h.y + h.h)); if (h.kind === 'grate') continue;
    const head = h.kind === 'window' ? (on ? q.head : undefined) : k.door?.head; if (head && head !== 'none') stone.push(head === 'gothic' ? R(h.x0 - 0.2, h.y - 0.2, h.x1 + 0.2, h.y + h.h * 1.35) : R(h.x0 - 0.12, h.y + h.h, h.x1 + 0.12, h.y + h.h + 0.26));
    if (h.kind === 'window') { const deep = on && q.sill && q.sill !== 'none' ? 0.12 : 0; if (deep) stone.push(R(h.x0 - 0.1, h.y - deep, h.x1 + 0.1, h.y)); sills.push([(h.x0 + h.x1) / 2 - c, h.y - deep, h.x1 - h.x0 + 0.1]); } }
  for (const q of k.bands ?? []) { stone.push(R(0, q.y, L, q.y + (q.h ?? 0.16))); if ((q.out ?? 0.05) >= 0.04) ledges.push(q.y); }
  if (k.corner) for (const q of ['l', 'r'] as const) if (!k.corner.at || k.corner.at === 'both' || k.corner.at === q) stone.push(q === 'l' ? R(-0.2, 0, cw, yTop) : R(L - cw, 0, L + 0.2, yTop));
  if (k.plinth) for (const [a, e] of w.free(0, base)) faces.push({ r: R(a, 0.02, e, base - 0.07), out: po, is: 'soot' });
  return { at: [w.f.pos[0], w.f.pos[1], w.f.pos[2]], yaw: w.f.rot[1], mid: c, w: L, foot: base, top: yTop, plaster: FALLS.test(w.real) && !k.rustic && !k.poured, wear, holes, stone, sills, ledges, faces, pipes: k.pipes?.map((x) => x - c) };
}

function dress(w: Wall, k: Look, s: Stuff, ends: [End, End]) {
  for (const [x, y, ww, h] of k.made ?? []) w.holes.push({ x0: x - ww / 2, x1: x + ww / 2, y, h, kind: 'door' });
  for (const [x, y, ww, h] of k.blind ?? []) w.holes.push({ x0: x - ww / 2, x1: x + ww / 2, y, h, kind: 'window', fake: { kind: 'brick', fill: k.blindMat } }); for (const { at: [x, y, ww, h], ...o } of k.fake ?? []) w.holes.push({ x0: x - ww / 2, x1: x + ww / 2, y, h, kind: 'window', fake: o });
  for (const h of w.holes) if (h.fake) w.pane(h.x0, h.x1, h.y, h.h, h.fake);
  const { P, L, H } = w, wear = k.wear ?? 0.6, base = k.plinth?.h ?? 0, po = k.plinth?.out ?? 0.09, topH = k.top ? k.top.h ?? 0.3 : 0, [ea, eb] = ends, rule = P.fine && wear > 0 && k.weather !== false && WALLS.test(w.real) && !k.boards;
  const strip = (y0: number, y1: number, fn: (a: number, c: number, p: End, q: End) => void, pad = 0) => { for (const [a, c] of w.free(y0, y1, pad)) fn(a, c, a < 0.01 ? ea : null, c > L - 0.01 ? eb : null); };
  if (k.plinth) { const q = k.plinth; strip(0, base, (a, c, e, g) => part.plinth(P, q.mat ?? s.stone, a, c, base, po, e, g, { tint: q.tint, ledge: q.ledge })); }
  for (const y of k.bands ?? []) strip(y.y, y.y + (y.h ?? 0.16), (a, c, e, g) => { const h = y.h ?? 0.16, o = y.out ?? 0.05; P.run(y.mat ?? s.trim, P.fine ? [[0, y.y], [o * 0.6, y.y + 0.005], [o * 0.6, y.y + h * 0.3], [o, y.y + h * 0.42], [o, y.y + h * 0.85], [0, y.y + h + 0.02]] : [[0, y.y], [o, y.y], [o, y.y + h * 0.85], [0, y.y + h]], a, c, e, g, { tint: y.tint }); if (y.snow) stone.snow(P, a, c, y.y + h * 0.9, o, 0.07, e, g); });
  if (k.poured != null) for (const [a, e] of w.free(k.poured, H - topH)) part.shuttering(P, a, e, k.poured, H - topH, { mat: s.wall });
  if (k.boards) { const g = k.boards, M = g.mat ?? s.wood, n = Math.round(L / g.every); for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.02, Math.max(0.02, L * i / n)), y0 = Math.max(0, base); let ys: [number, number][] = [[y0, H - topH]]; for (const h of w.holes) if (h.x0 - 0.03 < x && h.x1 + 0.03 > x) ys = ys.flatMap(([a, e]) => [[a, Math.min(e, h.y)], [Math.max(a, h.y + h.h), e]].filter(([p, q]) => q - p > 0.03) as [number, number][]); for (const [a, e] of ys) P.block(M, x - 0.022, x + 0.022, a, e, 0, 0.018, { own: true, turn: true, ch: 0.004, tint: (g.tint ?? 0.9) * (0.85 + 0.3 * P.h(i, L)) }); } }
  const c = k.corner, cw = c ? c.w ?? 0.62 : 0, yTop = H - topH;
  if (c?.kind === 'pier') for (const q of [0, 1]) { if (c.at === (q ? 'l' : 'r')) continue; const o = c.out ?? 0.1; for (const [a, e] of [q ? [L - cw, L + o] : [-o, cw]]) if (w.clear(a, e, base, yTop)) P.block(c.mat ?? s.wall, a, e, base - 0.05, yTop + 0.02, 0, o, { ch: 0.006, skip: q ? 'br' : 'bl', tint: c.tint }); }
  if (c?.kind === 'quoin') for (const q of [0, 1]) if (c.at !== (q ? 'l' : 'r')) part.quoins(P, c.mat ?? s.trim, q ? L : 0, q ? -1 : 1, base + 0.02, yTop, q === 1, c.out ?? 0.03, { tint: c.tint });
  if (k.bays) { const { every, w: bw = 0.5, out = 0.1, to = yTop } = k.bays, n = Math.max(1, Math.round(L / every)), wide = (x: number) => w.clear(x - bw / 2 - 0.2, x + bw / 2 + 0.2, base, to); for (let i = 1; i < n; i++) { let x = L * i / n; if (!wide(x)) { let best = 0; for (let d = 0.1; d < every * 0.45 && !best; d += 0.1) best = wide(x + d) ? x + d : wide(x - d) ? x - d : 0; if (!best) continue; x = best; } part.pier(P, k.bays.mat ?? s.wall, x, bw, base - 0.05, to + 0.02, out); } }
  if (k.top) { const t = k.top, o = t.out ?? 0.11, M = t.mat; if (t.kind === 'corbel') part.corbels(P, M ?? s.wall, 0, L, H, o, ea, eb, { deep: topH, tint: t.tint }); else if (t.kind === 'cornice') P.run(M ?? s.trim, P.fine ? [[0, yTop], [o * 0.25, yTop + 0.01], [o * 0.25, yTop + topH * 0.25], [o * 0.5, yTop + topH * 0.32], [o * 0.62, yTop + topH * 0.5], [o * 0.62, yTop + topH * 0.6], [o * 0.92, yTop + topH * 0.72], [o, yTop + topH * 0.78], [o, H]] : [[0, yTop], [o * 0.6, yTop + topH * 0.4], [o, yTop + topH * 0.7], [o, H]], 0, L, ea, eb, { tint: t.tint }); else P.block(M ?? s.wood, 0, L, yTop, H, 0, 0.03, { own: true, ch: 0.004, tint: t.tint }); }
  if (k.rustic) { const r = k.rustic; part.channels(P, r.mat ?? s.wall, r.from, r.to, (a, e) => w.free(a, e), (a, e) => [a < 0.01 ? ea : null, e > L - 0.01 ? eb : null], r); }
  for (const h of w.holes) {
    if (h.kind === 'window') { const q = k.window; if (!q || (q.only && !q.only(h))) continue; if (q.head === 'gothic') stone.gothic(P, s.trim, h.x0, h.x1, h.y, h.h, { snow: q.snow }); else { part.head(P, s, q.head ?? 'none', h.x0, h.x1, h.y + h.h, h.y); part.sill(P, s, q.sill ?? 'none', h.x0, h.x1, h.y); } if (q.bars) part.grille(P, h.x0, h.x1, h.y, h.h); const wd = (h.x1 - h.x0) / 2 + 0.12; if (q.shutters && w.clear(h.x0 - wd, h.x0 - 0.02, h.y, h.y + h.h) && w.clear(h.x1 + 0.02, h.x1 + wd, h.y, h.y + h.h) && h.x0 > wd && h.x1 < L - wd) part.shutters(P, q.shutters, h.x0, h.x1, h.y, h.h); if (wear > 0.1 && !rule) part.washed(P, (h.x0 + h.x1) / 2, h.y - 0.1, (h.x1 - h.x0) * 1.12, Math.min(1.7, h.y - 0.1), 'runs', { tint: 1 }); }
    else if (h.kind === 'door') { const q = k.door; if (!q) continue; part.head(P, s, q.head ?? 'none', h.x0, h.x1, h.y + h.h, Math.max(h.y, base)); if (q.canopy && h.x1 - h.x0 < 2) part.canopy(P, h.x0 - 0.4, h.x1 + 0.4, q.canopy, q.deep ?? 0.85); if (q.step && h.id) P.block(s.stone, h.x0 - 0.25, h.x1 + 0.25, -0.06, 0.035, -0.02, 0.62, { ch: 0.012, skip: 'b', tint: 0.8 }); if (P.fine && h.id) { for (const a of [-1, 1]) P.tube('hull_black', [[h.x1 + 0.42 + a * 0.13, 0, 0.09], [h.x1 + 0.42 + a * 0.13, 0.13, 0.09]], 0.007); P.block('hull_black', h.x1 + 0.28, h.x1 + 0.56, 0.1, 0.145, 0.086, 0.094, { own: true, ch: 0.001, skip: 'B' }); } }
    else part.washed(P, (h.x0 + h.x1) / 2, h.y - 0.02, (h.x1 - h.x0) * 1.1, 1.3, 'rust', {});
  }
  const eave = w.over; for (const x of k.pipes ?? []) part.rainPipe(P, x, w.eaveY, eave, { hopper: k.hopper, mat: s.tin });
  if (k.feed) { const { y, box } = k.feed, xs = w.lamps.map((l) => { const p = l.fixture!.pos; return [w.x(w.f.side === 'e' || w.f.side === 'w' ? p[2] : p[0]), p[1] - w.box[1]] as const; }).filter(([x]) => x > 0 && x < L), all = [...xs.map((q) => q[0]), ...(box === undefined ? [] : [box])]; if (all.length > 1) for (const z of [0, 0.03]) part.cable(P, [[Math.min(...all), y + z], [Math.max(...all), y + z]], { r: 0.009 }); for (const [x, ly] of xs) { part.cable(P, [[x, ly], [x, y + 0.02]], { r: 0.009 }); P.block('hull_black', x - 0.05, x + 0.05, y - 0.04, y + 0.06, 0, 0.045, { own: true, ch: 0.006 }); } if (box !== undefined) { part.fuseBox(P, box, 1.15, 0.42, 0.56, { lang: w.lang }); part.cable(P, [[box, 1.71], [box, y]], { r: 0.011 }); } }
  if (rule) { w.front = weathered(w, k, wear, base, po, yTop); return; } // the realistic picture has better marks, laid by core/hd/fronts.ts
  // what forty winters leave
  const low = P.fine ? 0.0025 : 0.012; if (k.splash !== false && wear > 0) for (const [a, c2] of w.free(0, 0.3)) if (c2 - a > 0.1) P.decal(MARKS, MARK.splash, (a + c2) / 2, 0.42, c2 - a, 0.84, { rep: (c2 - a) / 4.4, u: a / 4.4, z: (k.plinth ? po : 0) + low });
  if (k.plinth && wear > 0.3 && k.moss !== false) for (let x = 0.6, i = 0; x < L - 1; x += 1.7, i++) if (P.h(i, L + H) < wear * 0.8 && w.clear(x - 0.8, x + 0.8, base, base + 0.4)) P.decal(MARKS, MARK.moss, x, base + 0.13, 1.6, 0.26, { rep: 0.36, u: P.h(i, 3), z: low + 0.004 });
  for (let i = 0, n = Math.round(L / 2.2 * wear); i < n; i++) { const x = L * (i + 0.2 + 0.6 * P.h(i, L)) / n, l = 0.7 + 1.6 * P.h(L, i), y = yTop + 0.03; if (w.clear(x - 0.5, x + 0.5, y - l, y)) part.washed(P, x, y, 0.5 + 0.7 * P.h(i, 5), l, P.h(i, 9) > 0.75 ? 'lime' : 'runs'); }
}

/** The same marks for a wall that was built by hand: the side of a box in the level, its openings are found. Realistic picture only, nothing happens otherwise. */
export function weather(b: LevelBuilder, box: Box, sides: string, o: { wall?: Mat; wear?: number; base?: number; corner?: number; bands?: Look['bands']; /** no damp foot */ dry?: boolean } = {}) {
  if (!b.outer.fine) return; const start = b.vols.findIndex((q) => !q.air && q.min.every((x, i) => x <= box[i] + 0.01) && q.max.every((x, i) => x >= box[i + 3] - 0.01));
  for (const sd of [...sides] as Side[]) { const f = frame(box, sd), w = new Wall(null as never, f, box[4] - box[1], holesOf(b, f, box, start), STUFF, 'en', box, []); w.real = o.wall ?? b.vols[start]?.mats.wall ?? ''; (b.fronts ??= []).push({ dry: o.dry, ...weathered(w, { bands: o.bands, corner: o.corner ? { kind: 'pier', w: o.corner } : null }, o.wear ?? 1, o.base ?? 0, 0, w.H) }); }
}
export function outside(b: LevelBuilder, houses: Record<string, House>, sided = 1) {
  const P = new Pen(b.outer, b.outerFlat, sided);
  const usual = [b.outer.tess, b.outerFlat.tess];
  for (const [key, h] of Object.entries(houses)) {
    b.outer.tess = h.tess ?? usual[0]; b.outerFlat.tess = h.tess ?? usual[1];
    const from = h.name ? b.vols.findIndex((v) => v.o.name === h.name) : -1, v = b.vols[from]; if (h.name && !v) throw new Error(`outside: ${key} wants the solid "${h.name}", there is none`);
    const box: Box = h.box ?? [v.min[0], v.min[1], v.min[2], v.max[0], v.max[1], v.max[2]], s: Stuff = { ...STUFF, ...(h.skin ? { wall: h.skin } : v?.mats.wall ? { wall: v.mats.wall } : {}), ...h.stuff }, sides = [...(h.sides ?? 'nsew')] as Side[], roofs = h.roof ? [h.roof].flat() : [], main = roofs[0], near = (l: LightDef, f: Frame) => { const q = l.fixture?.pos, ax = f.side === 'e' || f.side === 'w' ? 0 : 2, n = f.side === 'e' || f.side === 's' ? 1 : -1; return !!q && (q[ax] - f.pos[ax]) * n > -0.1 && (q[ax] - f.pos[ax]) * n < 0.3 && q[1] < box[4]; };
    const next: Record<Side, [Side, Side]> = { s: ['w', 'e'], e: ['s', 'n'], n: ['e', 'w'], w: ['n', 's'] };
    for (const sd of sides) {
      const f = frame(box, sd), ax = f.side === 'e' || f.side === 'w' ? 0 : 2, n = f.side === 'e' || f.side === 's' ? 1 : -1, start = Math.max(from, b.vols.findIndex((q) => !q.air && q.min.every((x, i) => x <= box[i] + 0.01) && q.max.every((x, i) => x >= box[i + 3] - 0.01))), w = new Wall(P, f, box[4] - box[1], holesOf(b, f, box, start), s, h.lang ?? 'en', box, b.lights.filter((l) => near(l, f)), b.skins); w.real = h.skin ?? h.stuff?.wall ?? v?.mats.wall ?? b.vols[start]?.mats.wall ?? '';
      if (h.skin) { const lo: V3 = [box[0], box[1], box[2]], hi: V3 = [box[3], box[4], box[5]], nn: V3 = [0, 0, 0]; lo[ax] = f.pos[ax] - 0.01; hi[ax] = f.pos[ax] + 0.01; nn[ax] = n; b.skins.push({ min: lo, max: hi, mat: h.skin, n: nn }); }
      if (h.skin || v?.mats.wall || h.stuff?.wall) for (const q of w.holes) if (q.kind !== 'grate') { // the reveals are of the wall's stuff, where it is known
        const u = (x: number) => (sd === 's' ? box[0] + x : sd === 'n' ? box[3] - x : sd === 'e' ? box[5] - x : box[2] + x), A = [u(q.x0), u(q.x1)].sort((x, y) => x - y), lo: V3 = [0, 0, 0], hi: V3 = [0, 0, 0], al = ax ? 0 : 2; lo[al] = A[0] - 0.01; hi[al] = A[1] + 0.01; lo[1] = box[1] + q.y + 0.01; hi[1] = box[1] + q.y + q.h + 0.01; lo[ax] = n > 0 ? f.pos[ax] - 0.15 : f.pos[ax] + 0.004; hi[ax] = n > 0 ? f.pos[ax] - 0.004 : f.pos[ax] + 0.15; b.skins.push({ min: lo, max: hi, mat: s.wall }); }
      const [ln, rn] = next[sd], r = main; w.over = (r?.over ?? 0.45) + 0.065; { const p = r && r.kind === 'gable' ? (r.rise ?? 2) / (f.D / 2) : 0; w.eaveY = (r?.y ?? box[4]) - box[1] + 0.015 - (r?.over ?? 0.45) * p - 0.07; }
      if (P.fine) P.log = []; onWall(b, P, f, () => { dress(w, { ...h, ...h.on?.[sd] }, s, [sides.includes(ln) ? 'out' : null, sides.includes(rn) ? 'out' : null]); P.hung = w.front ? [] : null; h.own?.[sd]?.(w); }); if (w.front) { w.front.busy = P.log!.map(([a, y0, e, y1]) => [a - f.L / 2, y0, e - f.L / 2, y1]); w.front.hung = P.hung!.map(([u, v, a, l]) => [u - f.L / 2, v, a, l]); (b.fronts ??= []).push(w.front); } P.log = null; P.hung = null;
    }
    for (const r of roofs) roof(P, s, box, r); h.crown?.(P, { box, stuff: s, roof: main, y: (x, z) => (main ? top.heightAt(box, main, x, z) : box[4]) });
  }
  [b.outer.tess, b.outerFlat.tess] = usual;
}
export { puddle } from './wet';
export { part, top, stone, Pen };
export * as far from './far'; 
export * from './fields';
export type { Box, Frame, RoofSpec, Side } from './roof';
