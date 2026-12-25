/**
 * Fits out any room of any mission for the realistic picture: skirting, cornices or ceiling rails, cases round openings, window boards, switches with their conduit, sockets, thresholds, wear.
 * A mission gives a table (src/missions/mN/hdrooms.ts, listed in roomtables.ts), see docs/HD-ROOMS.md. No coordinates: walls, pillars, doors, windows and holes are read from the level's own boxes, furniture from the classic picture.
 * No collision, no shadow, nothing of it in the light bake or the classic picture.
 */
import type { LevelBuilder, LmFace, Vol } from '../../world/builder';
import { matInfo, MeshBuilder, type V2, type V3 } from '../mesh';
import { Rng } from '../rng';
import { along, architrave, PROFILE, SILL, skirting as board } from './joinery';
import { bead } from './gala';
import type { Flight } from './layout';
import { ceilingFrame, ceilingRails, conduit, fall, FALLS, junction, lightSwitch, lying, mark, on, screw, threshold, type Room, type Wall } from './rooms';

export type Style = 'barracks' | 'office' | 'hall' | 'palace' | 'stone' | 'steel' | 'concrete' | 'tile' | 'train' | 'none';
export interface Parts {
  /** where wall and floor meet */ foot: 'board' | 'high' | 'strip' | 'marble' | 'tile' | 'cove' | 'angle' | 'kick' | 'none';
  /** where wall and ceiling meet. A ceiling of tiles gets its rails whatever stands here, unless the room is 'none' */ top: 'cornice' | 'cove' | 'angle' | 'none';
  /** round openings without a door */ case: 'board' | 'moulded' | 'angle' | 'none';
  /** under windows, with boards round them */ sill: 'board' | 'moulded' | 'steel' | 'none';
  /** what is laid on the walls */ supply: 'conduit' | 'tray' | 'none';
  switch: 'rocker' | 'toggle' | 'sealed' | 'none'; /** metres over the floor */ switchAt: number;
  socket: 'flush' | 'round' | 'sealed' | 'none';
  /** steel angles on corners that trolleys hit */ guard: boolean;
  /** strips under the doors */ strip: boolean;
  /** how untidy work has left it, 0 to 1: sheets on the floor, leads from the sockets to what stands beside them */ litter?: number;
  /** the walls themselves, where they are bare: joints and tie holes of the shuttering on concrete; battens and a rail on panelling */ wall: 'shutter' | 'panels' | 'none';
  /** edges of steps; steel ones bring a handrail wherever the flight runs along a wall and has none */ nosing: 'steel' | 'worn' | 'none';
  /** 0 looked after, 1 never cleaned */ wear: number;
  /** falls of plaster on masonry, 0 to 1: at corners, at the damp foot, under the ceiling, a crack here and there; about one on 4 m2 at 1 */ fall?: number;
  /** joinery painted in this material instead of dark wood */ paint?: string; /** a gilt bead on the skirting and under the cornice */ gild?: boolean;
}
export type RoomEntry = Style | (Partial<Parts> & { style?: Style });
/** Another surface, or the same at its true size, on walls, floors and ceilings. size: metres that its picture covers, across and up. in: only these rooms. */
export interface Skin { mat: string; to?: string; size?: number | [number, number]; in?: string[]; /** hung from the ceiling, like wallpaper */ hung?: boolean; /** the picture's upper edge at this height of the level, pillars and other fixed pieces included */ top?: number }
/** A round building whose rooms are square boxes that reach through its wall: nothing is built outside this circle. Middle and inner radius. */
export interface Round { x: number; z: number; r: number }
export interface RoomTable { round?: Round; skins?: Skin[]; /** for every room without an entry */ style: Style; /** by the name of the air box, as in build() */ rooms?: Record<string, RoomEntry>; /** what only this mission has */ own?: (k: Kit) => void }

const NONE: Parts = { foot: 'none', top: 'none', case: 'none', sill: 'none', supply: 'none', switch: 'none', switchAt: 1.4, socket: 'none', guard: false, strip: false, wall: 'none', nosing: 'none', wear: 0 };
export const STYLES: Record<Style, Parts> = {
  none: NONE,
  barracks: { foot: 'board', top: 'none', case: 'board', sill: 'board', supply: 'conduit', switch: 'rocker', switchAt: 1.5, socket: 'flush', guard: false, strip: true, wall: 'none', nosing: 'steel', wear: 0.9 },
  office: { foot: 'strip', top: 'none', case: 'angle', sill: 'none', supply: 'none', switch: 'rocker', switchAt: 1.1, socket: 'flush', guard: true, strip: true, wall: 'none', nosing: 'steel', litter: 0.5, wear: 0.45 },
  hall: { foot: 'marble', top: 'cove', case: 'angle', sill: 'none', supply: 'none', switch: 'none', switchAt: 1.2, socket: 'none', guard: false, strip: false, wall: 'none', nosing: 'none', wear: 0.25 },
  palace: { foot: 'high', top: 'cornice', case: 'moulded', sill: 'moulded', supply: 'none', switch: 'toggle', switchAt: 1.36, socket: 'round', guard: false, strip: false, wall: 'none', nosing: 'none', wear: 0.3 },
  stone: { foot: 'cove', top: 'none', case: 'none', sill: 'none', supply: 'conduit', switch: 'sealed', switchAt: 1.4, socket: 'none', guard: false, strip: false, wall: 'none', nosing: 'worn', wear: 0.8 },
  steel: { foot: 'angle', top: 'angle', case: 'angle', sill: 'steel', supply: 'tray', switch: 'sealed', switchAt: 1.4, socket: 'sealed', guard: false, strip: false, wall: 'shutter', nosing: 'steel', wear: 0.8 },
  concrete: { foot: 'cove', top: 'none', case: 'angle', sill: 'none', supply: 'conduit', switch: 'sealed', switchAt: 1.4, socket: 'sealed', guard: false, strip: false, wall: 'shutter', nosing: 'steel', wear: 1 },
  tile: { foot: 'tile', top: 'none', case: 'none', sill: 'none', supply: 'none', switch: 'rocker', switchAt: 1.1, socket: 'none', guard: false, strip: true, wall: 'none', nosing: 'none', wear: 0.35 },
  train: { foot: 'kick', top: 'angle', case: 'none', sill: 'steel', supply: 'none', switch: 'toggle', switchAt: 1.3, socket: 'none', guard: false, strip: true, wall: 'none', nosing: 'steel', wear: 0.4 },
};

type End = /** an inner corner */ 'in' | /** round an outer one */ 'out' | /** an opening or a door case */ 'gap';
/** A stretch of wall, whole at the height asked for. x runs to the right, z out of it, y = 0 is the floor. */
export interface Run extends Wall { a: End; b: End; plane: number; ax: 0 | 2; n: 1 | -1; mat: string; /** along the wall, of a place in the level */ u: (p: V3) => number }
/** What a mission's leaves look like in the realistic picture only: door id to the function that draws one, from the hinge along +x, middle of its thickness at z = 0. */
export type Leaves = Record<string, (m: MeshBuilder) => void>;
export interface Fitted { room: string; style: string; size: string; got: Record<string, number>; tris: number }

const STEEL = 'galvanised_b', BLACK = 'plastic_black', CREAM = 'plastic_cream', WHITE = 'enamel_white', GREY = 'painted_metal_grey', WOOD = 'desk_wood_b', D = Math.PI / 180;
const STRIP: V2[] = [[0.006, 0], [0.0032, 0.004], [0.0026, 0.052], [0.0018, 0.056], [0, 0.057]], MARBLE: V2[] = [[0.014, 0], [0.014, 0.094], [0.0115, 0.0985], [0, 0.0995]], TILE: V2[] = [[0.02, 0], [0.0125, 0.0035], [0.0088, 0.009], [0.0074, 0.018], [0.0074, 0.094], [0.0056, 0.098], [0, 0.0985]];
const COVE: V2[] = [[0.034, 0], [0.024, 0.006], [0.015, 0.014], [0.0075, 0.025], [0.003, 0.037], [0, 0.042]], ANGLE: V2[] = [[0.045, 0], [0.045, 0.004], [0.0085, 0.0046], [0.0055, 0.0075], [0.005, 0.045], [0, 0.045]], KICK: V2[] = [[0.0022, 0], [0.0022, 0.246], [0.0012, 0.249], [0, 0.25]], CASE = 0.07;
const NOSE: V2[] = [[-0.001, -0.034], [0.0035, -0.034], [0.0035, 0.0015], [0.002, 0.003], [-0.052, 0.003], [-0.054, 0]], TOPANGLE: V2[] = [[0, -0.045], [0.005, -0.045], [0.0055, -0.0075], [0.0085, -0.0046], [0.045, -0.004], [0.045, 0]], WALLANGLE: V2[] = [[0, -0.02], [0.0012, -0.02], [0.0016, -0.0032], [0.02, -0.003], [0.02, 0]];

/** What of the classic picture stands or hangs where. */
class Busy {
  private box: number[] = []; private grid = new Map<number, number[]>();
  private static key = (x: number, y: number, z: number) => ((Math.floor(x * 2) + 1024) * 4096 + Math.floor(z * 2) + 2048) * 256 + Math.floor(y * 2) + 128;
  constructor(parts: MeshBuilder[]) {
    for (const m of parts) for (const [mat, p] of m.parts) if (!/#blend|#add/.test(mat)) for (let i = 0; i < p.idx.length; i += 3) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let q = 0; q < 3; q++) for (let c = 0; c < 3; c++) { const x = p.pos[p.idx[i + q] * 3 + c]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; } this.add(lo, hi); }
  }
  add(lo: number[], hi: number[]) { const e = [0, 1, 2].map((k) => hi[k] - lo[k]); if (e[0] * e[1] * e[2] > 2 || (e[0] + 1) * (e[1] + 1) * (e[2] + 1) > 150) return; /* a hillside, not furniture */ const n = this.box.length; this.box.push(...lo, ...hi); for (let x = Math.floor(lo[0] * 2); x <= Math.floor(hi[0] * 2); x++) for (let y = Math.floor(lo[1] * 2); y <= Math.floor(hi[1] * 2); y++) for (let z = Math.floor(lo[2] * 2); z <= Math.floor(hi[2] * 2); z++) { const k = Busy.key(x / 2, y / 2, z / 2), l = this.grid.get(k); if (l) l.push(n); else this.grid.set(k, [n]); } }
  /** Anything in this box? only: of those, the ones that count. */
  hit(a: V3, b: V3, only?: (lo: number[], hi: number[]) => boolean): boolean {
    const lo = a.map((x, k) => Math.min(x, b[k])), hi = a.map((x, k) => Math.max(x, b[k])), B = this.box;
    for (let x = Math.floor(lo[0] * 2); x <= Math.floor(hi[0] * 2); x++) for (let y = Math.floor(lo[1] * 2); y <= Math.floor(hi[1] * 2); y++) for (let z = Math.floor(lo[2] * 2); z <= Math.floor(hi[2] * 2); z++) for (const n of this.grid.get(Busy.key(x / 2, y / 2, z / 2)) ?? []) if (B[n] < hi[0] && B[n + 3] > lo[0] && B[n + 1] < hi[1] && B[n + 4] > lo[1] && B[n + 2] < hi[2] && B[n + 5] > lo[2] && (!only || only(B.slice(n, n + 3), B.slice(n + 3, n + 6)))) return true;
    return false;
  }
}
const size = (v: Room) => [0, 1, 2].map((k) => v.max[k] - v.min[k]);
/** A box somebody can stand in, not a doorway, a duct or the open air. */
const isRoom = (v: Vol | null): boolean => { if (!v || !v.air || v.o.sky || v.o.space === 'vent' || v.o.space === 'outdoor') return false; const e = size(v); return Math.min(e[0], e[2]) >= 0.9 && e[0] * e[2] >= 1.8 && e[1] >= 1.7 && v.mats.wall !== 'none' && v.mats.wall !== 'sky'; };
const sheetMetal = (v: Vol) => (v.mats.wall ?? '').startsWith('vent');

export class Kit {
  private faces = new Map<Vol, LmFace[]>(); private busy: Busy; private plates: V3[] = []; /** strips laid already */ private done = new Set<string>(); report: Fitted[] = [];
  /** old: the classic level's builder, for what stands in the way */
  constructor(readonly b: LevelBuilder, readonly m: MeshBuilder, readonly r: Rng, old: LevelBuilder, readonly round?: Round) {
    for (const f of b.faces) { const v = b.volAt([0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3); if (v) { const l = this.faces.get(v); if (l) l.push(f); else this.faces.set(v, [f]); } }
    for (const m of [old.detail, old.noshadow]) { const p = m.parts.get('light_switch'); if (p) for (let i = 0; i < p.pos.length; i += 3) if (!this.plates.some((q) => Math.hypot(q[0] - p.pos[i], q[1] - p.pos[i + 1], q[2] - p.pos[i + 2]) < 0.15)) this.plates.push([p.pos[i], p.pos[i + 1], p.pos[i + 2]]); }
    this.busy = new Busy([old.detail, old.noshadow]); const pad = (p: V3, w: number, h: number) => this.busy.add([p[0] - w, p[1] - h, p[2] - w], [p[0] + w, p[1] + h, p[2] + w]);
    for (const l of old.lights) { const f = (l as { fixture?: { prop: string; pos: V3 } }).fixture; if (f && !/^fluoro/.test(f.prop)) pad(f.pos, 0.16, 0.2); } for (const g of old.grates) { const [p, h] = [g.pos, g.size[1] / 2 + 0.06], w = g.size[0] / 2 + 0.06, k = g.n.findIndex((x) => Math.abs(x) > 0.5); this.busy.add([0, 1, 2].map((q) => p[q] - (q === k ? 0.12 : q === 1 ? h : w)), [0, 1, 2].map((q) => p[q] + (q === k ? 0.12 : q === 1 ? h : w))); } for (const d of old.dyn) pad([d.pos[0], d.pos[1] + 0.25, d.pos[2]], 0.3, 0.3);
  }
  /** The room of this name; an error if there is none. */
  room(name: string): Vol { const v = this.b.vols.find((q) => q.air && q.o.name === name); if (!v) throw new Error(`no room called "${name}" in this level`); return v; }
  rooms(): Vol[] { return this.b.vols.filter((v) => isRoom(v) && this.faces.has(v)); }
  /** Walls of a room as they are at this height over its floor: pillars and niches too, openings left out. */
  runs(v: Vol, y: number): Run[] {
    const { b } = this, Y = v.min[1] + y, by = new Map<string, { ax: 0 | 2; n: 1 | -1; plane: number; mat: string; l: [number, number][] }>(), out: Run[] = [];
    for (const f of this.faces.get(v) ?? []) {
      // strictly along the axes: a round wall of 24 sides has some that are only 7.5 degrees off
      const ax: 0 | 2 | null = Math.abs(f.n[0]) > 0.999 ? 0 : Math.abs(f.n[2]) > 0.999 ? 2 : null; if (ax === null) continue; const P = [f.a, f.b, f.c, f.d], h = P.map((p) => p[1]); if (Math.min(...h) > Y || Math.max(...h) < Y) continue;
      const o = ax ? 0 : 2, n = f.n[ax] > 0 ? 1 : -1, plane = f.a[ax], k = `${ax}|${n}|${plane.toFixed(3)}`, c = P.map((p) => p[o]); let g = by.get(k); if (!g) by.set(k, (g = { ax, n, plane, mat: f.mat, l: [] })); g.l.push([Math.min(...c), Math.max(...c)]);
    }
    for (const g of by.values()) {
      g.l.sort((p, q) => p[0] - q[0]); const l: [number, number][] = []; for (const [s, e] of g.l) { const z = l[l.length - 1]; if (z && s < z[1] + 0.01) z[1] = Math.max(z[1], e); else l.push([s, e]); }
      const { ax, n, plane } = g, o = ax ? 0 : 2, flip = (ax === 2) !== (n > 0); // which way along the wall is to the right
      for (let [s, e] of l) {
        const cut = [false, false]; for (const d of b.doors) if ((d.axis === 'x') === (ax === 2) && Math.abs(d.pos[ax] - plane) < 0.35 && Y > d.pos[1] - 0.05 && Y < d.pos[1] + d.h + 0.09) { const q = d.pos[o], w = d.w / 2 + 0.015; for (const c of [q - w, q + w]) { if (Math.abs(s - c) < 0.05 && q < s) { s = c + 0.074; cut[0] = true; } if (Math.abs(e - c) < 0.05 && q > e) { e = c - 0.074; cut[1] = true; } } }
        if (this.round) { const { r: R } = this.round, C = [this.round.x, 0, this.round.z], q = plane - C[ax], h = Math.abs(q) < R ? Math.sqrt(R * R - q * q) : -1; if (h < 0) continue; if (s < C[o] - h) { s = C[o] - h; cut[0] = true; } if (e > C[o] + h) { e = C[o] + h; cut[1] = true; } }
        if (e - s < 0.03) continue; const at = [0, v.min[1], 0] as V3; at[ax] = plane; at[o] = flip ? e : s; const yaw = ax === 2 ? (n > 0 ? 0 : 180) : n > 0 ? 90 : -90, run: Run = { at, yaw, l: e - s, a: 'gap', b: 'gap', plane, ax, n, mat: g.mat, u: (p) => (flip ? e - p[o] : p[o] - s) };
        const end = (u: number): End => { if (!b.isAir(this.at(run, u, y, 0.05))) return 'in'; const q = b.volAt(this.at(run, u, y, -0.05)); return q && isRoom(q) ? 'out' : 'gap'; }; if (!cut[flip ? 1 : 0]) run.a = end(-0.05); if (!cut[flip ? 0 : 1]) run.b = end(run.l + 0.05); out.push(run);
      }
    } return out;
  }
  /** Where the wall's own picture stands at x along the run, so that joints can go on in it; counted to the right even if the picture runs to the left (a grid of tiles is the same both ways). */
  phase(v: Vol, w: Run, x: number): number | null {
    const o = w.ax ? 0 : 2, p = this.at(w, x, 0, 0), e = this.at(w, x + 1, 0, 0)[o] - p[o]; for (const f of this.faces.get(v) ?? []) { if (Math.abs(f.n[w.ax]) < 0.99 || Math.abs(f.a[w.ax] - w.plane) > 0.01) continue; const P = [f.a, f.b, f.c, f.d], i = P.findIndex((q, k) => Math.abs(q[o] - P[(k + 1) % 4][o]) > 0.05); if (i < 0) continue; const a = P[i], c = P[(i + 1) % 4], g = (f.uv[(i + 1) % 4][0] - f.uv[i][0]) / (c[o] - a[o]), u = f.uv[i][0] + (p[o] - a[o]) * g; return g * e > 0 ? u : -u; } return null;
  }
  /** A place on a wall, in the level. */
  at(w: Wall, x: number, y: number, z: number): V3 { const a = w.yaw * D; return [w.at[0] + Math.cos(a) * x + Math.sin(a) * z, w.at[1] + y, w.at[2] - Math.sin(a) * x + Math.cos(a) * z]; }
  /** Nothing of the furniture within this field of the wall: middle x, y, and size; d: how far out. */
  clear(w: Wall, x: number, y: number, wide: number, high: number, d = 0.1): boolean { return !this.busy.hit(this.at(w, x - wide / 2, y - high / 2, 0.002), this.at(w, x + wide / 2, y + high / 2, d)); }
  /** Is there furniture within d of this place? */
  taken(p: V3, d: number): boolean { return this.busy.hit([p[0] - d, p[1] - d, p[2] - d], [p[0] + d, p[1] + d, p[2] + d]); }
  /** How much of a run has a skirting of the classic picture already. */
  private shod(w: Run): number { const n = Math.max(2, Math.round(w.l / 0.3)), low = w.at[1]; let k = 0; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w.l; if (this.busy.hit(this.at(w, x - 0.01, 0.02, 0.001), this.at(w, x + 0.01, 0.06, 0.035), (lo, hi) => hi[1] < low + 0.36 && Math.min(hi[0] - lo[0], hi[2] - lo[2]) < 0.05)) k++; } return k / n; }
  private openings(v: Vol): { w: Run; x: number; y: number; wide: number; high: number; deep: number; full: boolean; /** glass or air to the open */ out: boolean }[] {
    const o: ReturnType<Kit['openings']> = [], { b } = this, H = v.max[1], F = v.min[1];
    for (const q of b.vols) {
      if (!q.air || isRoom(q) || sheetMetal(q) || q.o.sky) continue; const e = size(q); for (const k of [0, 2] as const) { const t = k ? 0 : 2; if (e[k] > 0.8 || e[t] < 0.45 || e[1] < 0.35 || b.doors.some((d) => d.pos.every((x, i) => x > q.min[i] - 0.2 && x < q.max[i] + 0.2))) continue;
        for (const n of [1, -1] as const) { const y0 = Math.max(F, q.min[1]), y1 = Math.min(H, q.max[1]); if (y1 - y0 < 0.3) continue; const c = [0, 0, 0] as V3; c[k] = n > 0 ? q.max[k] : q.min[k]; c[t] = (q.min[t] + q.max[t]) / 2; c[1] = (y0 + y1) / 2; const p = [...c] as V3; p[k] += n * 0.1; if (b.volAt(p) !== v) continue; const all = this.runs(v, c[1] - F).filter((w) => w.ax === k && w.n === n && Math.abs(w.plane - c[k]) < 0.06); if (!all.length) continue;
          const w = all[0], back = [...c] as V3; back[k] = n > 0 ? q.min[k] : q.max[k]; back[k] -= n * 0.1; const far = b.volAt(back); o.push({ w, x: w.u(c), y: y0 - F, wide: Math.min(v.max[t], q.max[t]) - Math.max(v.min[t], q.min[t]), high: y1 - y0, deep: e[k], full: y1 > H - 0.03, out: !!far?.o.sky || far?.o.space === 'outdoor' || !far }); } } }
    return o;
  }
  /** Edges of steel, or worn ones, on every flight; dirt where the broom does not reach. */
  steps(of: (v: Vol | null) => Parts): void {
    for (const f of (this.b as LevelBuilder & { flights?: Flight[] }).flights ?? []) {
      const a = f.dir * D, P = of(this.b.volAt([f.x - Math.sin(a) * f.run * 0.5, f.y + f.rise * 0.5 + 0.6, f.z - Math.cos(a) * f.run * 0.5])), { m, r } = this, h = f.rise / f.n, t = f.run / f.n; if (P.nosing === 'none') continue;
      m.at([f.x, f.y, f.z], [0, a, 0], () => { for (let i = 0; i < f.n; i++) { const y = (i + 1) * h, z = -i * t + 0.02, L = f.w - 0.02, x = -L / 2;
        if (P.nosing === 'steel') { m.at([x, y, z], [0, 0, 0], () => { along(m, GREY, NOSE, L, null, null, { tint: r.range(0.9, 1.1), seed: r.next() }); for (const q of [-0.014, -0.024, -0.034]) m.quad(BLACK, [0.004, 0.0033, q + 0.0022], [L - 0.004, 0.0033, q + 0.0022], [L - 0.004, 0.0033, q - 0.0022], [0.004, 0.0033, q - 0.0022], { tint: 0.7 }); }); for (const s of [0.08, 0.5, 0.92]) m.at([x + s * L, y + 0.0031, z - 0.0425], [-Math.PI / 2, 0, 0], () => stud(m, 0, 0, 0, 0.0045, 0.7)); }
        else m.at([x, y, z], [0, 0, 0], () => along(m, f.mat, [[0.0005, -0.05], [0.006, -0.02], [0.004, -0.006], [-0.004, 0.0012], [-0.05, 0.0012]], L, null, null, { tint: 1.08, seed: r.next() }));
        if (P.wear > 0.3 && i < f.n - 1) m.at([0, y + 0.0012, z - 0.02 - t + 0.07], [-Math.PI / 2, 0, 0], () => mark(m, 'edge', 0, 0, L, 0.14, false, L / 1.7, r.next(), 0)); } });
      const got: Record<string, number> = {}, W = (x: number, y: number, z: number): V3 => [f.x + x * Math.cos(a) + z * Math.sin(a), f.y + y, f.z - x * Math.sin(a) + z * Math.cos(a)];
      if (P.nosing === 'steel' && f.n > 4) for (const s of [-1, 1]) { const up = (z: number) => 0.92 + h - z / t * h; let e0 = -1, e1 = -1; const N = f.n * 2, X = s * (f.w / 2 - 0.065); // where there is wall beside it, and nothing in the way
        for (let i = 0; i <= N; i++) { const z = -f.run * i / N, wall = this.b.volAt(W(s * (f.w / 2 + 0.05), up(z), z)), here = this.b.volAt(W(X, up(z), z)), lo = W(X - 0.05, up(z) - 0.1, z - 0.05), hi = W(X + 0.05, up(z) + 0.06, z + 0.05), min = lo.map((q, k) => Math.min(q, hi[k])) as V3, max = lo.map((q, k) => Math.max(q, hi[k])) as V3, P1 = W(X, up(z), z), door = this.b.doors.some((d) => { const k = d.axis === 'x' ? 0 : 2; return Math.abs(P1[k] - d.pos[k]) < d.w / 2 + 0.16 && Math.abs(P1[2 - k] - d.pos[2 - k]) < 0.45 && P1[1] > d.pos[1] - 0.1 && P1[1] < d.pos[1] + d.h + 0.1; }), ok = !wall?.air && !!here?.air && !door && !this.busy.hit(min, max); if (ok) { if (e0 < 0) e0 = i; e1 = i; } else if (e0 >= 0) break; }
        if (e1 - e0 < 6) continue; const z0 = -f.run * e0 / N - 0.04, z1 = -f.run * e1 / N + 0.04, L = z0 - z1, k = Math.max(2, Math.round(L / 1.3) + 1);
        m.at([f.x, f.y, f.z], [0, a, 0], () => { m.tube(GREY, [[X, up(z0), z0], [X, up(z1), z1]], 0.0212, { seg: 12, tint: 0.95, caps: true });
          for (let i = 0; i < k; i++) { const z = z0 - 0.12 - (L - 0.24) * i / (k - 1), y = up(z); m.tube(GREY, [[s * (f.w / 2 - 0.004), y - 0.085, z], [X + s * 0.026, y - 0.083, z], [X + s * 0.007, y - 0.072, z], [X, y - 0.05, z], [X, y - 0.018, z]], 0.006, { seg: 6, tint: 0.9 }); m.at([s * (f.w / 2), y - 0.085, z], [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0], () => { m.lathe(GREY, [[0.032, 0], [0.032, 0.004], [0.028, 0.006], [0, 0.006]], [0, 0, 0], { rot: [Math.PI / 2, 0, 0], seg: 12, tint: 0.9 }); for (let q = 0; q < 3; q++) { const w = q / 3 * Math.PI * 2 + 0.5; stud(m, Math.cos(w) * 0.021, Math.sin(w) * 0.021, 0.006, 0.0042, 0.75); } }); } });
        got.handrail = (got.handrail ?? 0) + 1; }
      this.report.push({ room: 'steps', style: P.nosing, size: `${f.n} steps`, got, tris: 0 });
    }
  }
  /** Plaster comes off where water and blows get at it: first at the corners and along the foot, then under the ceiling. Never behind a door case or under furniture that hides it anyway. */
  private falls(v: Vol, much: number, foot: number, top: number): number {
    const { m, r } = this, H = v.max[1] - v.min[1], low = this.runs(v, 0.45).filter((w) => /plaster|office_wall|military_wall|stucco/.test(w.mat) && w.l > 0.35), put: { w: Run; b: number[] }[] = []; let left = low.reduce((s, w) => s + w.l, 0) * Math.min(H, 3.2) / 4 * much, k = 0;
    const lay = (w: Run, f: keyof typeof FALLS, x: number, y: number, s: number, flip: boolean) => {
      const [, , c, d] = FALLS[f], a = c / 1024 * s / 2, h = d / 1024 * s / 2, b = [x - a, y - h, x + a, y + h]; if (b[0] < -0.001 || b[2] > w.l + 0.001 || b[1] < foot - 0.001 || b[3] > H - top + 0.001) return false;
      if (!this.runs(v, Math.min(H - 0.05, b[3] - 0.03)).some((q) => q.ax === w.ax && q.n === w.n && Math.abs(q.plane - w.plane) < 0.01 && q.mat === w.mat && q.u(this.at(w, b[0] + 0.02, 0, 0)) > 0 && q.u(this.at(w, b[2] - 0.02, 0, 0)) < q.l) || !this.clear(w, x, y, a * 2 - 0.1, h * 2 - 0.06, 0.02)) return false;
      if (put.some((p) => p.w === w && p.b[0] < b[2] && p.b[2] > b[0] && p.b[1] < b[3] && p.b[3] > b[1])) return false;
      on(m, w, () => fall(m, f, x, y, s, flip, r.range(0.94, 1.04))); put.push({ w, b }); left -= f.startsWith('small') ? 0.4 : 1; k++; return true;
    };
    for (let i = 0; i < 160 && left > 0 && low.length; i++) {
      const w = low[Math.floor(r.next() * low.length)], q = r.next(), s = r.range(0.72, 1.15), flip = r.next() < 0.5;
      if (q < 0.34) { const right = flip; if ((right ? w.b : w.a) !== 'in' && (right ? w.b : w.a) !== 'out') continue; lay(w, 'corner', right ? w.l - s / 4 : s / 4, r.next() < 0.6 ? foot + s / 2 + r.range(0, 0.25) : r.range(foot + s / 2, Math.max(foot + s / 2, H - top - s / 2)), s, right); }
      else if (q < 0.62) lay(w, r.next() < 0.5 ? 'foot_a' : 'foot_b', r.range(s / 2, Math.max(s / 2, w.l - s / 2)), foot + s / 4, s, flip);
      else if (q < 0.74) lay(w, 'leak', r.range(s / 2, Math.max(s / 2, w.l - s / 2)), H - top - s / 4, s, flip);
      else if (q < 0.88) lay(w, (['small_a', 'small_b', 'small_c', 'small_d'] as const)[Math.floor(r.next() * 4)], r.range(0.15, Math.max(0.15, w.l - 0.15)), r.range(foot + 0.3, Math.max(foot + 0.3, H - 0.5)), s, flip);
      else lay(w, 'crack', r.range(s / 2, Math.max(s / 2, w.l - s / 2)), r.range(foot + 0.4, Math.max(foot + 0.4, H - 0.4)), s, flip);
    }
    return k;
  }
  /** Fits out one room. */
  fit(v: Vol, P: Parts, style = 'own'): void {
    const { b, m, r } = this, F = v.min[1], H = v.max[1] - F, got: Record<string, number> = {}, count = (k: string, n = 1) => { got[k] = (got[k] ?? 0) + n; }, sum = () => { let n = 0; for (const p of m.parts.values()) n += p.idx.length / 3; return n; }, t0 = sum(), mitre = (e: End) => (e === 'in' ? 1 : e === 'out' ? -1 : null);
    const high = this.runs(v, Math.min(1.2, H * 0.5)), open = this.openings(v), cased = P.case === 'none' ? [] : open.filter((q) => q.y < 0.05 && this.clear(q.w, q.x - q.wide / 2 - 0.05, 1.0, 0.05, 0.8, 0.03) && this.clear(q.w, q.x + q.wide / 2 + 0.05, 1.0, 0.05, 0.8, 0.03)), wide = P.case === 'angle' ? 0.03 : CASE;
    /** the part of a run that a case leaves free */
    const short = (w: Run): [number, number] => { let s = 0, e = w.l; for (const q of cased) if (q.w.ax === w.ax && q.w.n === w.n && Math.abs(q.w.plane - w.plane) < 0.02) { const x = w.u(this.at(q.w, q.x, 0, 0)), k = q.wide / 2; if (Math.abs(x + k) < 0.03) s = wide; if (Math.abs(x - k - w.l) < 0.03) e = w.l - wide; } return [s, e]; };
    // ---- foot
    const foot = this.runs(v, 0.03);
    for (const w of foot) {
      const has = this.shod(w) > 0.5, [s, e] = short(w), l = e - s, z = P.foot === 'cove' ? 0.02 : 0.012; if (l < 0.04) continue; const a = s > 0 ? null : mitre(w.a), c = e < w.l ? null : mitre(w.b);
      const lay = (mat: string, prof: V2[], tint: number) => on(m, w, () => m.at([s, 0.0002, 0], [0, 0, 0], () => along(m, mat, prof, l, a, c, { tint, seed: r.next() })));
      if (!has && P.foot !== 'none') { count('foot'); switch (P.foot) {
        case 'strip': lay(BLACK, STRIP, 1.5); break; case 'marble': lay('marble_wall_b', MARBLE, 0.85); break; case 'high': lay(P.paint ?? WOOD, board(0.16, 0.02), P.paint ? 1 : 0.8); break;
        case 'tile': { const T = /tile/.test(w.mat) ? w.mat : WHITE, q = m.part(T), n = q.uv.length; lay(T, TILE, 0.92); const u = this.phase(v, w, s); if (u !== null && T === w.mat && q.uv.length > n) { const du = u - q.uv[n], dv = 0.006 - q.uv[n + 1]; for (let i = n; i < q.uv.length; i += 2) { q.uv[i] += du; q.uv[i + 1] += dv; } } break; } case 'angle': lay(STEEL, ANGLE, 0.6); on(m, w, () => { for (let x = s + 0.15; x < e - 0.05; x += 0.6) screw(m, x, 0.027, 0.0052, 0.0075, r.range(0, 3), 0.6); }); break;
        case 'kick': lay(STEEL, KICK, 1.05); on(m, w, () => { for (let x = s + 0.06; x < e - 0.02; x += 0.45) for (const y of [0.02, 0.23]) stud(m, x, y, 0.0022, 0.0045, r.range(0.8, 1)); }); break;
        case 'board': { let x = s; on(m, w, () => { while (x < e - 0.001) { let q = Math.min(e, x + r.range(2.4, 3)); if (e - q < 0.35) q = e; m.at([x, 0.0002, 0], [0, 0, 0], () => along(m, 'pipe_b', board(0.096, 0.0145), q - x - (q < e ? 0.0012 : 0), x === s ? a : null, q === e ? c : null, { tint: r.range(0.86, 1.02), seed: r.next() })); x = q; } }); break; }
        case 'cove': { const n = Math.max(1, Math.round(l / 0.9)); on(m, w, () => { let k = r.range(0.75, 1.15); for (let i = 0; i < n; i++) { const g = i === n - 1 && c === null ? 0.9 : r.range(0.75, 1.15), x0 = s + l * i / n, x1 = s + l * (i + 1) / n, A = i ? 0 : a ?? 0, B = i < n - 1 ? 0 : c ?? 0, t = /castle|brick/.test(w.mat) ? 'castle_stone_c' : 'concrete_stained'; fillet(m, /castle/.test(w.mat) ? t : /algae|^(pen_)?concrete/.test(w.mat) ? w.mat : 'concrete_stained', x0, x1, A, B, k, g, w.ax * 1.7 + w.plane); k = g; } }); } } }
      if (P.wear > 0.15 && l > 0.3) { const k = (0.1 + 0.26 * P.wear) * r.range(0.9, 1.1); lying(m, w.at, w.yaw, () => m.at([(s + e) / 2, -z - k / 2, 0], [0, 0, Math.PI], () => mark(m, 'edge', 0, 0, l - 0.02, k, false, l / 1.7, r.next(), 0.0018))); }
      if (P.guard && !has) for (const [k, x, q] of [[w.a, 0, 1], [w.b, w.l, -1]] as const) if (k === 'out' && w.l > 0.25 && this.clear(w, x + q * 0.02, 0.7, 0.03, 1, 0.02)) { on(m, w, () => m.box(STEEL, [0.032, 1.14, 0.0022], [x + q * (0.016 - 0.0022), 0.06 + 0.57, 0.0011], { bevel: 0.0006, tint: 1.05 })); count('guard', 0.5); }
      if (P.wear > 0.5) for (const [k, x, q] of [[w.a, 0, 1], [w.b, w.l, -1]] as const) if (k === 'out' && w.l > 0.3 && r.next() < P.wear) on(m, w, () => mark(m, 'chips', x + q * 0.1, r.range(0.4, 1.1), 0.18, 0.26, q > 0));
    }
    // the flat pieces of a round wall: skirting only, mitred to the next piece
    if (this.round && P.foot !== 'none') { const C = this.round, slant = (f: LmFace) => Math.abs(f.n[1]) < 0.01 && Math.max(Math.abs(f.n[0]), Math.abs(f.n[2])) < 0.999 && Math.min(f.a[1], f.b[1], f.c[1], f.d[1]) < F + 0.03 && Math.hypot((f.a[0] + f.c[0]) / 2 - C.x, (f.a[2] + f.c[2]) / 2 - C.z) < C.r + 0.6;
      const [mat, prof, tint] = P.foot === 'marble' ? ['marble_wall_b', MARBLE, 0.85] as const : P.foot === 'strip' ? [BLACK, STRIP, 1.5] as const : P.foot === 'tile' ? [WHITE, TILE, 0.92] as const : P.foot === 'angle' || P.foot === 'kick' ? [STEEL, ANGLE, 0.6] as const : P.foot === 'cove' ? ['concrete_stained', TILE, 0.8] as const : ['pipe_b', board(0.096, 0.0145), 0.94] as const;
      for (const f of this.faces.get(v) ?? []) { if (!slant(f)) continue; const P4 = [f.a, f.b, f.c, f.d].sort((p, q) => p[1] - q[1]).slice(0, 2), yaw = Math.atan2(f.n[0], f.n[2]), t: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], u = (p: V3) => p[0] * t[0] + p[2] * t[2], [A, B] = u(P4[0]) < u(P4[1]) ? P4 : [P4[1], P4[0]], L = u(B) - u(A), M = [0, 2].map((q) => (A[q] + B[q]) / 2 + f.n[q] * 0.01); if (L < 0.1 || this.busy.hit([M[0] - 0.004, F + 0.03, M[1] - 0.004], [M[0] + 0.004, F + 0.07, M[1] + 0.004])) continue; /* the level has its own */ const k = Math.tan(Math.atan2(L / 2, C.r) / 1); m.at([A[0], F + 0.0002, A[2]], [0, yaw, 0], () => along(m, mat, prof as V2[], L, k, k, { tint, seed: r.next() })); count('round foot'); } }
    // ---- the walls themselves
    if (P.wall === 'shutter') { const f = 1.2, g = 2.4; let any = false; for (const w of high) { if (!/^(pen_)?concrete|algae/.test(w.mat)) continue; any = true; const up = [0.05, ...Array.from({ length: Math.floor((H - 0.1) / f) }, (_, i) => (i + 1) * f)], at = (y: number) => this.runs(v, y).filter((q) => q.ax === w.ax && q.n === w.n && Math.abs(q.plane - w.plane) < 0.01), has = (x: number, y: number) => { const p = this.at(w, x, 0, 0); return at(y).some((q) => q.u(p) > 0.05 && q.u(p) < q.l - 0.05); };
      on(m, w, () => { for (const y of up.slice(1)) { if (y > H - 0.15) continue; for (const q of at(y)) { const s = w.u(this.at(q, 0, 0, 0)), e = s + q.l, x0 = Math.max(0, s), x1 = Math.min(w.l, e); if (x1 - x0 > 0.1) seam(m, w.mat, x0, y, x1, y); } }
        for (let x = (g - (w.l % g)) / 2 + 0.02; x < w.l; x += g) for (let i = 0; i < up.length; i++) { const y0 = i ? up[i] : 0.05, y1 = Math.min(H - 0.02, i + 1 < up.length ? up[i + 1] : H - 0.02); if (x > 0.1 && x < w.l - 0.1 && y1 - y0 > 0.1 && has(x, (y0 + y1) / 2)) seam(m, w.mat, x, y0, x, y1); for (const a of [0.3, 0.9]) for (const c of [0.45, 1.95]) { const X = x + c, Y = (i ? up[i] : 0) + a; if (X < w.l - 0.1 && Y < H - 0.1 && has(X, Y) && this.clear(w, X, Y, 0.05, 0.05, 0.02)) tie(m, w.mat, X, Y); } } }); } if (any) count('shuttering'); }
    if (P.wall === 'panels') for (const w of high) { if (!/panel|wood/.test(w.mat) || w.l < 0.5) continue; const n = Math.max(1, Math.round(w.l / 1.2)), top = H - (P.top === 'cornice' ? 0.24 : P.top === 'cove' ? 0.15 : 0.03); on(m, w, () => { for (let i = 0; i <= n; i++) { const x = Math.min(w.l - 0.025, Math.max(0.025, i / n * w.l)); if (this.clear(w, x, H / 2, 0.06, H - 0.6, 0.14)) { m.box(WOOD, [0.05, top - 0.16, 0.014], [x, 0.16 + (top - 0.16) / 2, 0.007], { bevel: 0.003, tint: 0.85 }); } } if (this.clear(w, w.l / 2, 0.92, w.l * 0.8, 0.05, 0.02)) m.at([0, 0.9, 0], [0, 0, 0], () => along(m, WOOD, PROFILE.dado, w.l, mitre(w.a), mitre(w.b), { tint: 0.8 })); if (top > H - 0.2) m.box(WOOD, [w.l, 0.1, 0.018], [w.l / 2, top - 0.05, 0.009], { bevel: 0.003, tint: 0.8 }); }); count('panelling'); }
    // ---- top
    { const Y = v.max[1]; for (const q of b.vols) if (q.air && sheetMetal(q) && q.min[1] > Y - 0.05 && q.min[1] < Y + 0.005 && q.max[1] > Y + 0.02 && q.min[0] > v.min[0] && q.max[0] < v.max[0] && q.min[2] > v.min[2] && q.max[2] < v.max[2] && !this.busy.hit([q.min[0] - 0.03, Y - 0.02, q.min[2] + 0.2], [q.min[0] - 0.005, Y - 0.002, q.min[2] + 0.3])) { ceilingFrame(m, r, q.min[0], q.min[2], q.max[0], q.max[2], Y); count('frame'); } }
    const under = v.mats.ceil ?? '', tiles = under.startsWith('ceiling_tile'), plaster = under === 'plastic_white' ? under : WHITE;
    if (tiles) {
      const holes: [number, number, number, number][] = [], Y = v.max[1]; for (const q of b.vols) { const e = size(q); if (q === v || q.min[0] > v.max[0] || q.max[0] < v.min[0] || q.min[2] > v.max[2] || q.max[2] < v.min[2] || e[0] * e[2] > 60) continue; if (q.air ? q.min[1] < Y - 0.004 && q.max[1] > Y + 0.02 && !isRoom(q) && Math.min(e[0], e[2]) > 0.3 : q.max[1] > Y - 0.03 && q.min[1] < Y - 0.05) holes.push([q.min[0] - 0.035, q.min[2] - 0.035, q.max[0] + 0.035, q.max[2] + 0.035]); }
      for (const l of b.lights) { const f = (l as { fixture?: { prop: string; pos: V3; yaw: number } }).fixture; if (f?.prop === 'fluoro_ceiling' && Math.abs(f.pos[1] - Y) < 0.1) { const t = Math.abs(Math.sin(f.yaw * D)) > 0.7, w = t ? 0.16 : 0.61, d = t ? 0.61 : 0.16; holes.push([f.pos[0] - w, f.pos[2] - d, f.pos[0] + w, f.pos[2] + d]); } }
      if (this.round) { const { x, z, r: R } = this.round; for (let c = v.min[2] - 0.3; c < v.max[2] + 0.6; c += 0.3) { const q = Math.min(Math.abs(c - z), Math.abs(c + 0.3 - z)), h = q < R ? Math.sqrt(R * R - q * q) : 0; if (v.min[0] < x - h) holes.push([v.min[0] - 1, c, x - h, c + 0.3]); if (v.max[0] > x + h) holes.push([x + h, c, v.max[0] + 1, c + 0.3]); } }
      ceilingRails(m, v.min[0], v.min[2], v.max[0], v.max[2], Y, holes, 1.05, false); for (const w of this.runs(v, H - 0.015)) on(m, w, () => m.at([0, H, 0], [0, 0, 0], () => along(m, WHITE, WALLANGLE, w.l, mitre(w.a), mitre(w.b), { tint: 1.05 }))); count('rails');
    } else if (P.top !== 'none') for (const w of this.runs(v, H - 0.02)) { if (w.l < 0.15 || !this.clear(w, w.l / 2, H - 0.05, Math.min(0.4, w.l), 0.05, 0.03)) continue; on(m, w, () => m.at([0, H - 0.0003, 0], [0, 0, 0], () => along(m, P.top === 'angle' ? STEEL : plaster, P.top === 'cornice' ? PROFILE.cornice : P.top === 'cove' ? PROFILE.cove : TOPANGLE, w.l, mitre(w.a), mitre(w.b), { tint: P.top === 'angle' ? 0.6 : 0.95, seed: r.next() }))); count('top'); }
    if (P.fall) count('fall', this.falls(v, P.fall, P.foot === 'none' ? 0 : P.foot === 'high' ? 0.14 : 0.06, P.top === 'none' ? 0 : 0.1));
    if (P.gild) { if (P.foot === 'high') bead(this, v, 0.121, 0.021, 0.006); if (P.top !== 'none') bead(this, v, H - (P.top === 'cornice' ? 0.212 : 0.128), P.top === 'cornice' ? 0.018 : 0.012, 0.011); }
    // ---- openings and windows
    for (const q of open) {
      const low = q.y < 0.05, [x0, x1, y1] = [q.x - q.wide / 2, q.x + q.wide / 2, q.y + q.high];
      if (low) { if (!cased.includes(q)) continue; const c = P.case; on(m, q.w, () => {
        if (c === 'moulded' && !q.full) m.at([x0, 0, 0], [0, 0, 0], () => architrave(m, P.paint ?? WOOD, q.wide, y1, 0.1, 0.028, P.paint ? 1 : 0.85)); else { const [mat, t, o] = c === 'angle' ? [GREY, 0.004, { bevel: 0.0012, tint: 1.05 }] : [c === 'moulded' ? P.paint ?? WOOD : 'pipe_b', 0.015, { bevel: 0.003, tint: 0.9 }], h = q.full ? y1 : y1 + wide; for (const s of [-1, 1]) m.box(mat, [wide, h, t], [q.x + s * (q.wide / 2 + wide / 2), h / 2, t / 2], o); if (!q.full) m.box(mat, [q.wide, wide, t], [q.x, y1 + wide / 2, t / 2], o); } }); count('case'); continue; }
      if (P.sill === 'none') continue; if (!this.clear(q.w, q.x, q.y - 0.02, q.wide * 0.8, 0.02, 0.05)) { // the classic picture has a frame of its own there: a board under it
        const y = q.y - 0.066; if (y > 0.2 && this.clear(q.w, q.x, y, q.wide * 0.9, 0.024, 0.06)) { const wood = P.sill !== 'steel'; on(m, q.w, () => { m.box(wood ? WOOD : GREY, [q.wide + 0.14, wood ? 0.026 : 0.018, 0.062], [q.x, y, 0.031], { bevel: wood ? 0.008 : 0.003, tint: wood ? 0.8 : 1 }); }); count('window'); } continue; }
      const deep = Math.max(0.02, q.deep / 2 - 0.035), [mat, t, w, tint] = P.sill === 'steel' ? [GREY, 0.004, 0.03, 1] : P.sill === 'moulded' ? [WHITE, 0.02, 0.08, 0.9] : [WHITE, 0.015, CASE, 0.82], o = { bevel: P.sill === 'steel' ? 0.001 : 0.003, tint };
      on(m, q.w, () => { if (this.clear(q.w, q.x, y1 + w / 2, q.wide * 0.6, w * 0.6, 0.02)) { m.box(mat, [q.wide + 2 * w, w, t], [q.x, y1 + w / 2, t / 2], o); for (const s of [-1, 1]) m.box(mat, [w, q.high, t], [q.x + s * (q.wide / 2 + w / 2), q.y + q.high / 2, t / 2], o); }
        if (P.sill === 'moulded') m.at([x0 - w, q.y - 0.02, 0], [0, 0, 0], () => along(m, mat, SILL, q.wide + 2 * w, null, null, { tint })); else m.box(mat, [q.wide + 2 * w + 0.05, 0.026, 0.044], [q.x, q.y + 0.013, 0.022], { bevel: P.sill === 'steel' ? 0.002 : 0.008, tint }); m.box(mat, [q.wide - 0.004, 0.026, deep], [q.x, q.y + 0.013, -deep / 2], o); if (P.wear > 0.6) mark(m, 'run', q.x + (r.next() < 0.5 ? -1 : 1) * (q.wide / 2 - 0.1), q.y - 0.38, 0.4, 0.68, r.next() < 0.5, 1, 0, 0.0016); }); count('window');
    }
    // ---- doors: hands, heels, the switch
    const doors = b.doors.filter((d) => { const k = d.axis === 'x' ? 2 : 0, p = [...d.pos] as V3; p[1] += 0.5; return [1, -1].some((s) => { const q = [...p] as V3; q[k] += s * 0.45; return b.volAt(q) === v; }); }); let lit = this.plates.filter((p) => high.some((w) => Math.abs(p[w.ax] - w.plane) < 0.05 && (p[w.ax] - w.plane) * w.n > 0 && w.u(p) > 0 && w.u(p) < w.l && p[1] > F && p[1] < F + H)).length; /* the classic picture has some of its own */ const lamps: { w: Run; x: number }[] = [], max = v.o.space === 'corridor' ? 2 : 1;
    for (const d of doors) {
      const k = d.axis === 'x' ? 2 : 0, w0 = high.find((w) => w.ax === k && Math.abs(w.plane - d.pos[k]) < 0.35), same = high.filter((w) => w0 && w.ax === k && w.n === w0.n && Math.abs(w.plane - w0.plane) < 0.02); if (!w0) continue;
      /** a free field beside the door, on side s (1: towards higher x or z) */ const beside = (s: number, off: number, y: number, a: number, h: number): { w: Run; x: number } | null => { const p = [...d.pos] as V3; p[k ? 0 : 2] += s * (d.w / 2 + 0.09 + off); for (const w of same) { const x = w.u(p); if (x - a / 2 > 0.015 && x + a / 2 < w.l - 0.015) return this.clear(w, x, y, a, h, 0.08) ? { w, x } : null; } return null; };
      const latch = d.hinge === 'lo' ? 1 : -1;
      if (lit < max && P.switch !== 'none') for (const [s, off] of [[latch, 0.09], [latch, 0.2], [-latch, 0.09], [latch, 0.36], [-latch, 0.24]]) {
        const q = beside(s, off, P.switchAt, 0.13, 0.15); if (!q) continue; const y = P.switchAt, x = q.x, T = tiles || P.supply === 'none' ? 0 : H - 0.012;
        on(m, q.w, () => { if (P.switch === 'toggle') toggle(m, x, y); else if (P.switch === 'sealed') sealed(m, r, x, y); else lightSwitch(m, x, y); if (P.wear > 0.3) mark(m, 'hands', x, y - 0.07, 0.3, 0.36, r.next() < 0.5); });
        if (T && this.clear(q.w, x, (y + 0.1 + T) / 2, 0.03, T - y - 0.1, 0.03)) { on(m, q.w, () => { junction(m, x, H - 0.1, r.range(0, 1)); conduit(m, [[x, H - 0.14, 0.0085], [x, y + 0.045, 0.0085]], 0.0075); }); lamps.push(q); } count('switch'); lit++; break;
      }
      if (P.wear > 0.3) for (const s of [1, -1]) { if (r.next() > 0.4 + P.wear * 0.6) continue; const q = beside(s, r.range(0.1, 0.18), r.range(1.1, 1.3), 0.26, 0.36); if (q) on(m, q.w, () => mark(m, 'hands', q.x, 1.2, 0.3, 0.44, r.next() < 0.5)); }
      if (P.wear > 0.3) { const p = [...d.pos] as V3; p[k] = w0.plane + w0.n * 0.62; m.at([p[0], F + 0.0021, p[2]], [0, r.range(0, 6), 0], () => m.at([0, 0, 0], [-Math.PI / 2, 0, 0], () => mark(m, 'heels', 0, 0, 0.8, 0.8, r.next() < 0.5, 1, 0, 0))); }
    }
    if (P.strip) for (const d of doors) if (!this.done.has(d.id) && !/carpet|marble/.test(v.mats.floor ?? '')) { this.done.add(d.id); m.at([0, d.pos[1], 0], [0, 0, 0], () => threshold(m, d.pos[0], d.pos[2], d.w - 0.004, d.axis === 'x' ? 0 : 90)); count('strip'); }
    // ---- supply: from every lamp on the ceiling to the wall with the switch, else to the next one
    if (P.supply !== 'none' && !tiles) for (const l of b.lights) {
      const f = (l as { fixture?: { prop: string; pos: V3 } }).fixture; if (!f || !/^(fluoro_batten|bulb_bare|bulb_cage)$/.test(f.prop) || Math.abs(f.pos[1] - v.max[1]) > 0.06 || b.volAt([f.pos[0], f.pos[1] - 0.1, f.pos[2]]) !== v) continue; const top = this.runs(v, H - 0.1), s = lamps.find((q) => q.w.u(f.pos) > 0.1 && q.w.u(f.pos) < q.w.l - 0.1);
      const out = (w: Run) => Math.abs(f.pos[w.ax] - w.plane), w = s ? top.find((q) => q.ax === s.w.ax && q.n === s.w.n && Math.abs(q.plane - s.w.plane) < 0.02 && q.u(f.pos) > 0 && q.u(f.pos) < q.l) : top.filter((q) => q.u(f.pos) > 0.1 && q.u(f.pos) < q.l - 0.1 && (f.pos[q.ax] - q.plane) * q.n > 0).sort((p, q) => out(p) - out(q))[0]; if (!w) continue;
      const x = w.u(f.pos), L = out(w), y = H - 0.0105; if (L > 6 || this.busy.hit(this.at(w, x - 0.01, H - 0.03, 0.04), this.at(w, x + 0.01, H - 0.002, Math.max(0.05, L - 0.3))) || !this.clear(w, x, H - 0.1, 0.1, 0.12, 0.05)) continue;
      on(m, w, () => { m.tube(CREAM, [[x, y, 0.004], [x, y, L]], 0.0075, { seg: 10, tint: 1.25 }); for (let z = 0.18; z < L - 0.1; z += 0.6) m.box(STEEL, [0.044, 0.0195, 0.014], [x, H - 0.00975, z], { bevel: 0.0022, tint: 0.8 }); junction(m, x, H - 0.1, 0.4); conduit(m, [[x, H, 0.0085], [x, H - 0.142, 0.0085]].slice(0, 2) as V3[], 0.0075);
        if (s) { const q = w.u(this.at(s.w, s.x, 0, 0)); if (Math.abs(q - x) > 0.1 && this.clear(w, (q + x) / 2, H - 0.1, Math.abs(q - x) - 0.1, 0.03, 0.03)) { const g = Math.sign(q - x); conduit(m, [[x + g * 0.038, H - 0.1, 0.0105], [q - g * 0.038, H - 0.1, 0.0105]], 0.0085); } } }); count('conduit');
    }
    if (P.supply === 'tray' && H > 2.35) { const w = this.runs(v, H - 0.3).sort((p, q) => q.l - p.l)[0]; if (w) { let best: [number, number] | null = null, from = -1; const n = Math.floor(w.l / 0.4); for (let i = 0; i <= n; i++) { const ok = i < n && this.clear(w, (i + 0.5) * 0.4, H - 0.3, 0.4, 0.14, 0.24); if (ok && from < 0) from = i; if (!ok && from >= 0) { if (!best || i - from > best[1] - best[0]) best = [from, i]; from = -1; } } if (best && best[1] - best[0] > 3) { const [s, e] = [best[0] * 0.4, best[1] === n ? w.l : best[1] * 0.4]; on(m, w, () => tray(m, r, s + 0.01, e - 0.01, H - 0.33)); count('tray'); } } }
    // ---- traces of use on smooth paint
    if (P.wear > 0.15) { const q = new Rng(Math.round((v.min[0] * 31 + v.min[2] * 17 + v.min[1] * 7) * 10) >>> 0); let n = 0; for (const w of high) { if (!/partition|two_tone|plastic|plaster_white/.test(w.mat)) continue; for (let x = q.range(0.3, 1.4); x < w.l - 0.25; x += q.range(1.2, 4.5)) { if (/partition/.test(w.mat)) { const u = this.phase(v, w, x) ?? 0.25, d = ((u * 2) % 1 + 1) % 1, e = matInfo(w.mat).size / 2; if (d * e < 0.2) x += 0.2 - d * e; else if ((1 - d) * e < 0.2) x += (1 - d) * e + 0.2; /* nobody sticks a sheet over the joint of two panels */ if (x > w.l - 0.25) break; } const y = q.range(1.3, 1.62); if (y + 0.3 < H && this.clear(w, x, y - 0.1, 0.5, 0.6, 0.1)) { on(m, w, () => traces(m, q, x, y)); n++; } } } if (n) count('traces', n); }
    // ---- sockets
    if (P.socket !== 'none') { let n = Math.max(1, Math.min(5, Math.round(high.reduce((s, w) => s + w.l, 0) / 9))); for (let i = 0; i < 24 && n > 0; i++) { const w = high[r.int(0, high.length - 1)]; if (!w || w.l < 1) continue; const x = r.range(0.35, w.l - 0.35), y = P.socket === 'sealed' ? 0.9 : 0.3; if (!foot.some((q) => q.ax === w.ax && q.n === w.n && Math.abs(q.plane - w.plane) < 0.01 && q.u(this.at(w, x, 0, 0)) > 0.1 && q.u(this.at(w, x, 0, 0)) < q.l - 0.1) || !this.clear(w, x, y, 0.2, 0.14, 0.12)) continue; on(m, w, () => { if (P.socket === 'round') round(m, x, y); else if (P.socket === 'sealed') sealed(m, r, x, y, true); else flush(m, x, y); }); n--; count('socket'); if (P.litter && r.next() < P.litter * 1.6 && P.socket !== 'sealed') { const d = [1, -1].map((s) => { for (let q = 0.2; q < 1.7; q += 0.1) { const X = x + s * q; if (X < 0.1 || X > w.l - 0.1) return null; if (!this.clear(w, X, 0.25, 0.08, 0.3, 0.3)) return q > 0.25 ? s * q : null; } return null; }).filter((q) => q !== null).sort((a, c) => Math.abs(a!) - Math.abs(c!))[0]; if (d) { on(m, w, () => lead(m, r, x, y, P.socket === 'round' ? 0.03 : 0.01, d)); count('lead'); } } } }
    if (P.litter) { const e = size(v), N = Math.round(Math.min(26, e[0] * e[2] / 7) * P.litter); let k = 0; for (let i = 0; i < N * 6 && k < N; i++) { const x = r.range(v.min[0] + 0.25, v.max[0] - 0.25), z = r.range(v.min[2] + 0.25, v.max[2] - 0.25), near = this.busy.hit([x - 0.75, F + 0.02, z - 0.75], [x + 0.75, F + 0.8, z + 0.75]); /* paper falls off desks, it does not grow in the middle of a hall */ if (!near || !v.air || (this.round && Math.hypot(x - this.round.x, z - this.round.z) > this.round.r - 0.3) || this.b.volAt([x, F + 0.1, z]) !== v || this.busy.hit([x - 0.2, F + 0.001, z - 0.2], [x + 0.2, F + 0.35, z + 0.2]) || doors.some((d) => Math.hypot(d.pos[0] - x, d.pos[2] - z) < 0.9)) continue; const n = r.next() < 0.3 ? r.int(2, 4) : 1; for (let q = 0; q < n; q++) leaf(m, r, x + r.range(-0.14, 0.14) * (n > 1 ? 1 : 0), F, z + r.range(-0.14, 0.14) * (n > 1 ? 1 : 0), 0.0012 + q * 0.0016); k++; } if (k) count('paper', k); }
    // ---- the way people go
    if (P.wear > 0.2 && v.o.space === 'corridor') { const e = size(v), t = e[2] > e[0], L = Math.max(e[0], e[2]); if (L > 2.5) lying(m, [t ? (v.min[0] + v.max[0]) / 2 : v.min[0], F, t ? v.max[2] : (v.min[2] + v.max[2]) / 2], t ? 90 : 0, () => mark(m, 'track', L / 2, 0, L, Math.min(1.1, Math.min(e[0], e[2]) * 0.6), false, L / 3.1, r.next(), 0.0014)); count('track'); }
    this.report.push({ room: v.o.name ?? '-', style, size: size(v).map((x) => x.toFixed(1)).join(' x '), got, tris: sum() - t0 });
  }
}
/** Brass plate with a toggle; as the embassy has it (rooms_m3.ts). */
function toggle(m: MeshBuilder, x: number, y: number) { m.box('brass', [0.086, 0.086, 0.004], [x, y, 0.002], { bevel: 0.0016, tint: 0.82 }); m.at([x, y, 0.004], [Math.PI / 2, 0, 0], () => m.lathe('brass', [[0.0115, 0], [0.0112, 0.0022], [0.0082, 0.0044], [0.006, 0.0044]], [0, 0, 0], { seg: 16 })); m.cyl('brass', 0.0026, 0.0042, 0.017, [x, y - 0.004, 0.0135], { rot: [Math.PI / 2 + 0.42, 0, 0], seg: 10 }); for (const s of [-1, 1]) screw(m, x + s * 0.0302, y, 0.004, 0.0032, 0.5 + s, 0.7); }
/** Round wall socket with two pins and earth springs, in a cream plate, as on the continent. */
function flush(m: MeshBuilder, x: number, y: number) {
  m.box(CREAM, [0.08, 0.08, 0.009], [x, y, 0.0045], { bevel: 0.0032, tint: 1.3 }); m.at([x, y, 0.009], [Math.PI / 2, 0, 0], () => { m.lathe(CREAM, [[0.0265, 0], [0.026, 0.0024], [0.0228, 0.0024], [0.0222, -0.0005]], [0, 0, 0], { seg: 24, tint: 1.25 }); }); m.cyl(CREAM, 0.0222, 0.0222, 0.0004, [x, y, 0.0092], { rot: [Math.PI / 2, 0, 0], seg: 24, tint: 0.62 });
  for (const s of [-1, 1]) { m.cyl(BLACK, 0.0027, 0.0027, 0.0004, [x + s * 0.0095, y, 0.0096], { rot: [Math.PI / 2, 0, 0], seg: 10, tint: 0.3 }); m.box('silver', [0.005, 0.0026, 0.0024], [x, y + s * 0.0205, 0.0105], { bevel: 0, tint: 0.9 }); }
}
/** Brown one on a wooden block. */
function round(m: MeshBuilder, x: number, y: number) { m.box(WOOD, [0.1, 0.1, 0.012], [x, y, 0.006], { bevel: 0.004 }); m.at([x, y, 0.012], [Math.PI / 2, 0, 0], () => m.lathe('leather_brown', [[0.034, 0], [0.0335, 0.012], [0.03, 0.019], [0.0003, 0.02]], [0, 0, 0], { seg: 24, tint: 0.6 })); for (const s of [-1, 1]) m.cyl(BLACK, 0.0032, 0.0032, 0.0006, [x + s * 0.0095, y, 0.0322], { rot: [Math.PI / 2, 0, 0], seg: 10, tint: 0.3 }); }
/** Cast box with a gland on top: a rotary switch, or a socket under a flap. */
function sealed(m: MeshBuilder, r: Rng, x: number, y: number, socket = false) {
  m.box(GREY, [0.082, 0.092, 0.042], [x, y, 0.021], { bevel: 0.007, tint: 1.15 }); m.cyl(STEEL, 0.0125, 0.0135, 0.016, [x, y + 0.053, 0.0165], { seg: 6, flat: true, tint: 0.75 }); for (const s of [-1, 1]) for (const q of [-1, 1]) screw(m, x + s * 0.031, y + q * 0.036, 0.042, 0.0036, r.range(0, 3), 0.8);
  if (socket) { m.box(GREY, [0.056, 0.058, 0.009], [x, y - 0.004, 0.0465], { bevel: 0.004, tint: 1.25 }); m.cyl(STEEL, 0.0035, 0.0035, 0.05, [x, y + 0.026, 0.047], { rot: [0, 0, Math.PI / 2], seg: 8, tint: 0.8 }); } else { m.at([x, y, 0.042], [Math.PI / 2, 0, 0], () => m.lathe(BLACK, [[0.021, 0], [0.0205, 0.005], [0.0165, 0.0085], [0.0003, 0.0092]], [0, 0, 0], { seg: 20, tint: 1.2 })); m.box(BLACK, [0.0085, 0.036, 0.013], [x, y, 0.0565], { bevel: 0.003, tint: 1.5, rot: [0, 0, r.next() < 0.5 ? 0 : Math.PI / 2] }); }
}
/** A4 on the floor, one or two corners up. */
function leaf(m: MeshBuilder, r: Rng, x: number, y: number, z: number, h: number) {
  const n = 4, W = 0.21, L = 0.297, a = r.range(0, 0.02), c = r.range(0, 0.03), P = (i: number, k: number): V3 => { const u = i / n, v = k / n; return [(u - 0.5) * W, h + a * u * u * v * v * 1.0 + c * Math.pow(1 - v, 3) * u, (0.5 - v) * L]; }, t = r.range(0.72, 0.95);
  m.at([x, y, z], [0, r.range(0, 6.28), 0], () => { for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) m.quad('paper_form', P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), { uv: [[i / n, k / n], [(i + 1) / n, k / n], [(i + 1) / n, (k + 1) / n], [i / n, (k + 1) / n]], tint: t }); });
}
/** Plug and lead: out of the socket at x, down in a slack bow and along the skirting to d. */
function lead(m: MeshBuilder, r: Rng, x: number, y: number, z: number, d: number) {
  const s = Math.sign(d), t = r.range(0.9, 1.6), k = r.range(0.03, 0.07), e = x + d; m.cyl(BLACK, 0.0165, 0.0185, 0.03, [x, y, z + 0.015], { rot: [Math.PI / 2, 0, 0], seg: 12, tint: t }); m.cyl(BLACK, 0.006, 0.009, 0.022, [x, y - 0.024, z + 0.021], { seg: 8, tint: t });
  const A: V3[] = [[x, y - 0.03, z + 0.021], [x + s * 0.004, y * 0.62, z + 0.024], [x + s * 0.02, y * 0.32, 0.04], [x + s * 0.045, y * 0.12, 0.05], [x + s * 0.09, 0.012, 0.062], [x + s * 0.15, 0.0045, 0.062]], n = Math.max(2, Math.ceil((Math.abs(d) - 0.15) / 0.09)); for (let i = 1; i <= n; i++) { const u = i / n; A.push([x + s * 0.15 + (e - x - s * 0.15) * u, 0.0045, 0.062 + k * Math.sin(u * 7.3) * Math.sin(u * Math.PI)]); } m.tube(BLACK, A, 0.0036, { seg: 6, tint: t });
}
/** Head of a small rivet: 12 triangles, for where they come by the hundred. */
export function stud(m: MeshBuilder, x: number, y: number, z: number, r: number, tint: number) { const p = (a: number, R: number, h: number): V3 => [x + Math.cos(a) * R, y + Math.sin(a) * R, z + h]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = (i + 1) / 6 * Math.PI * 2; m.quad(STEEL, p(a, r, 0), p(b, r, 0), p(b, r * 0.45, r * 0.42), p(a, r * 0.45, r * 0.42), { tint }); } }
/** Fin where two shuttering boards met: a hair of concrete with a dark line under it. */
function seam(m: MeshBuilder, mat: string, x0: number, y0: number, x1: number, y1: number) { const v = x0 === x1, a = v ? 0.0045 : 0, b = v ? 0 : 0.0045, q = (k: number, z: number, t: number) => m.quad(mat, [x0 - a * k, y0 - b * k, z], [x1 + a * k, y0 - b * k, z], [x1 + a * k, y1 + b * k, z], [x0 - a * k, y1 + b * k, z], { tint: t }); q(1.1, 0.0006, 0.55); q(0.4, 0.0018, 1.04); }
/** Hole of a tie, with its cone, long since dark. */
function tie(m: MeshBuilder, mat: string, x: number, y: number) { const n = 14, ring = (R: number, z: number, t: number) => m.poly(mat, Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * R, y + Math.sin(a) * R, z] as V3; }), { tint: t }); ring(0.0165, 0.0006, 0.5); ring(0.0115, 0.0012, 0.12); }
/** Ladder of steel with cables, on brackets, along a wall. */
function tray(m: MeshBuilder, r: Rng, s: number, e: number, y: number) {
  const z0 = 0.035, z1 = 0.215, l = e - s, c = (s + e) / 2; for (const z of [z0, z1]) m.box(STEEL, [l, 0.045, 0.004], [c, y, z], { bevel: 0.001, tint: 0.7 }); for (let x = s + 0.1; x < e; x += 0.3) m.box(STEEL, [0.022, 0.006, z1 - z0], [x, y - 0.014, (z0 + z1) / 2], { bevel: 0.0015, tint: 0.62 });
  for (let x = s + 0.25; x < e; x += 1.2) { m.box(STEEL, [0.032, 0.17, 0.005], [x, y - 0.08, 0.0025], { bevel: 0.001, tint: 0.7 }); m.box(STEEL, [0.03, 0.006, 0.225], [x, y - 0.0265, 0.1125], { bevel: 0.001, tint: 0.7 }); m.box(STEEL, [0.004, 0.012, 0.24], [x, y - 0.09, 0.09], { bevel: 0.001, tint: 0.6, rot: [-0.62, 0, 0] }); for (const q of [0.02, -0.14]) screw(m, x, y + q - 0.01, 0.005, 0.006, r.range(0, 3)); }
  for (const [z, R, t] of [[0.062, 0.013, 0.8], [0.09, 0.009, 1.1], [0.115, 0.016, 0.9], [0.148, 0.0075, 1.3], [0.166, 0.0075, 1.0], [0.19, 0.0115, 0.8]]) { const P: V3[] = []; for (let x = s; x < e + 0.59; x += 0.6) P.push([Math.min(x, e), y - 0.011 + R + 0.002 * Math.sin(x * 5 + z * 90), z + 0.004 * Math.sin(x * 2.1 + z * 60)]); MeshBuilder.prototype.tube.call(m, BLACK, P, R, { seg: 9, tint: t }); }
}
/** Mortar drawn into the corner of floor and wall with a trowel, from x0 to x1, k and g times as thick at its ends. */
function fillet(m: MeshBuilder, mat: string, x0: number, x1: number, A: number, B: number, k: number, g: number, seed: number) {
  const p = m.part(mat), S = matInfo(mat).size, n = COVE.length, id: [number, number][] = []; let v = seed; for (let i = 0; i < n; i++) { const [z, y] = COVE[i]; if (i) v += Math.hypot(z - COVE[i - 1][0], y - COVE[i - 1][1]) / S; const f = COVE[Math.max(0, i - 1)], h = COVE[Math.min(n - 1, i + 1)], dz = h[0] - f[0], dy = h[1] - f[1], l = Math.hypot(dz, dy), N: V3 = [0, -dz / l, dy / l], t = 0.62 + 0.3 * i / (n - 1); id.push([m.vert(p, [x0 + A * z * k, y * k, z * k], N, [seed * 3 + x0 / S, v], t), m.vert(p, [x1 - B * z * g, y * g, z * g], N, [seed * 3 + x1 / S, v], t)]); }
  for (let i = 1; i < n; i++) { const [a, b] = id[i - 1], [d, c] = id[i]; p.idx.push(a, b, c, a, c, d); }
}
/** Where a sheet once hung on a smooth painted wall: its yellowed adhesive tape and drawing pins. */
function traces(m: MeshBuilder, r: Rng, x: number, y: number) {
  const hangs = r.next() < 0.45, [w, h] = hangs || r.next() < 0.6 ? [0.21, 0.297] : [0.297, 0.42], lean = r.range(-0.025, 0.025), curl = r.range(0.006, 0.016), n = 6;
  if (hangs) m.at([x, y, 0.0016], [0, 0, lean], () => { const z = (u: number, q: number) => 0.0006 + curl * Math.max(0, (0.35 - q) / 0.35) ** 2 * (0.4 + 0.6 * u); for (let q = 0; q < n; q++) for (let u = 0; u < 2; u++) { const P = (a: number, c: number): V3 => [(a / 2 - 0.5) * w, (c / n - 0.5) * h, z(a / 2, c / n)]; m.quad('paper_form', P(u, q), P(u + 1, q), P(u + 1, q + 1), P(u, q + 1), { uv: [[u / 2, q / n], [(u + 1) / 2, q / n], [(u + 1) / 2, (q + 1) / n], [u / 2, (q + 1) / n]], tint: 0.92 }); } });
  for (const [i, k] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { if (hangs ? k < 0 && r.next() < 0.7 : r.next() < 0.3) continue; const pin = r.next() < 0.25, a = r.range(-0.5, 0.5) - i * k * Math.PI / 4; if (pin) { m.at([x + i * (w / 2 - 0.01), y + k * (h / 2 - 0.01), hangs ? 0.0018 : 0], [Math.PI / 2, 0, 0], () => m.lathe('brass', [[0.0048, 0.0004], [0.0044, 0.0014], [0.0028, 0.0022], [0.0001, 0.0025]], [0, 0, 0], { seg: 12 })); continue; } m.at([x + i * w / 2, y + k * h / 2, hangs && k > 0 ? 0.0026 : 0.0008], [0, 0, a], () => { const L = r.range(0.018, 0.034); m.quad('cardboard', [-L, -0.0095, 0], [L, -0.0085, 0], [L * 0.94, 0.0095, 0.0004], [-L * 0.97, 0.009, 0], { uv: [[0.03, 0.02], [0.05, 0.02], [0.05, 0.03], [0.03, 0.03]], tint: r.range(1.25, 1.6) }); }); }
}
/** Only the surface and its scale change; the faces, and with them the light map, stay as they are. */
export function skins(b: LevelBuilder, l: Skin[]) {
  const names = new Set(b.vols.map((v) => v.o.name)); for (const s of l) { const w = s.in?.filter((n) => !names.has(n)) ?? []; if (w.length) throw new Error(`skins: the level has no room ${w.join(', ')}`); if (!b.faces.some((f) => f.mat.split('#')[0] === s.mat)) throw new Error(`skins: no wall, floor or ceiling is made of ${s.mat}`); }
  for (const f of b.faces) { const [base, extra] = f.mat.split('#'), s = l.find((q) => q.mat === base); if (!s) continue; const v = b.volAt([0, 1, 2].map((k) => (f.a[k] + f.c[k]) / 2 + f.n[k] * 0.06) as V3); if (s.in && !s.in.includes(v?.o.name ?? '')) continue; const old = matInfo(base).size, [w, h] = typeof s.size === 'number' ? [s.size, s.size] : s.size ?? [old, old], top = s.top ?? (s.hung && v ? v.max[1] : 0); if (s.to) f.mat = extra ? `${s.to}#${extra}` : s.to; f.uv = f.uv.map((q) => [q[0] * old / w, (q[1] * old - top) / h]) as typeof f.uv; }
  for (const s of l) if (s.top !== undefined) for (const d of [b.detail, b.noshadow]) for (const [mat, p] of d.parts) { if (mat.split('#')[0] !== s.mat) continue; const old = matInfo(s.mat).size, [w, h] = typeof s.size === 'number' ? [s.size, s.size] : s.size ?? [old, old]; for (let i = 0; i < p.uv.length; i += 2) if (Math.abs(p.nor[i / 2 * 3 + 1]) < 0.5) { p.uv[i] *= old / w; p.uv[i + 1] = (p.pos[i / 2 * 3 + 1] - s.top) / h; } }
}
/** Everything a table asks for. A name that the level does not have is an error, so that no room stays bare unnoticed. */
export function fitout(b: LevelBuilder, m: MeshBuilder, table: RoomTable, old: LevelBuilder, seed = 77): Kit {
  if (table.skins) skins(b, table.skins); const k = new Kit(b, m, new Rng(seed), old, table.round), all = k.rooms(), names = new Set(b.vols.filter((v) => v.air && v.o.name).map((v) => v.o.name!)), wrong = Object.keys(table.rooms ?? {}).filter((n) => !names.has(n)); if (wrong.length) throw new Error(`rooms in the table that the level does not have: ${wrong.join(', ')}. It has: ${[...names].join(', ')}`);
  for (const v of all) { const e = (v.o.name && table.rooms?.[v.o.name]) || table.style, s = typeof e === 'string' ? e : e.style ?? table.style; if (!STYLES[s]) throw new Error(`no style called "${s}" (room ${v.o.name}); there are: ${Object.keys(STYLES).join(', ')}`); if (s === 'none' && typeof e === 'string') { k.report.push({ room: v.o.name ?? '-', style: 'none', size: '', got: {}, tris: 0 }); continue; } k.fit(v, typeof e === 'string' ? STYLES[s] : { ...STYLES[s], ...e }, s); }
  k.steps((v) => { const e = (v?.o.name && table.rooms?.[v.o.name]) || table.style, s = typeof e === 'string' ? e : e.style ?? table.style; return typeof e === 'string' ? STYLES[s] : { ...STYLES[s], ...e }; }); table.own?.(k); return k;
}
