/** Where every baked value sits in the light atlas. Shared by the offline baker and the game, so no DOM and no GPU here. */
import { LevelBuilder } from '../../world/builder';
import type { V3 } from '../mesh';

export const TILE = 8;
export interface HdLayout { w: number; h: number; /** rows of the atlas used by wall charts */ chartsH: number; grid: { min: V3; n: V3; sx: number; sy: number; perRow: number } }

/** A builder set up for the realistic light atlas: same layout of rooms as the classic one, a one-texel border round each chart. */
/** A flight of steps as the mission asked for it: foot in the middle, going up along -z turned by dir. */
export interface Flight { x: number; y: number; z: number; dir: number; w: number; rise: number; run: number; n: number; mat: string }
export function hdBuilder(build: (b: LevelBuilder) => void, before?: (b: LevelBuilder) => void): LevelBuilder { const b = new LevelBuilder() as LevelBuilder & { flights: Flight[] }; b.pad = 1; b.flights = []; const st = b.stairs.bind(b); b.stairs = (x, y, z, dir, w, rise, run, o = {}) => { b.flights.push({ x, y, z, dir, w, rise, run, n: o.steps ?? Math.max(1, Math.round(rise / 0.175)), mat: o.mat ?? 'concrete_floor' }); return st(x, y, z, dir, w, rise, run, o); }; before?.(b); build(b); b.finish(); return b; }

export function hdLayout(b: LevelBuilder): HdLayout {
  const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
  for (const v of b.vols) if (v.air) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v.min[i]); hi[i] = Math.max(hi[i], i === 1 && v.o.sky ? Math.min(v.max[1], v.min[1] + 10) : v.max[i]); }
  let sx = 0.5; const sy = 0.6, cnt = (s: number): V3 => [Math.ceil((hi[0] - lo[0]) / s) + 1, Math.ceil((hi[1] - lo[1]) / sy) + 1, Math.ceil((hi[2] - lo[2]) / s) + 1];
  let n = cnt(sx); while (n[0] * n[1] * n[2] > 200000) { sx += 0.05; n = cnt(sx); }
  let w = b.atlas.w; while (w < n[0] + 1) w *= 2;
  const perRow = Math.floor(w / (n[0] + 1)), chartsH = b.atlas.h, h = Math.ceil((chartsH + Math.ceil(n[1] / perRow) * (n[2] + 1)) / 64) * 64;
  return { w, h, chartsH, grid: { min: lo, n, sx, sy, perRow } };
}
export function probePos(l: HdLayout, i: number, j: number, k: number): V3 { const g = l.grid; return [g.min[0] + i * g.sx, g.min[1] + j * g.sy, g.min[2] + k * g.sx]; }
export const layerOf = (l: { flash?: boolean; group?: string; breakable?: boolean; id: string }) => (l.flash ? '!' : '') + (l.group && !l.breakable ? l.group : l.id);

/** File: u32 header length, JSON header, then for each block: u32 tiles[n], f32 scale[n], then n*64 bytes per plane. */
export interface HdHead { v: 3; /** 1: tools/hd-lift.ts has been over it */ lift?: number; hash: string; w: number; h: number; layers: { name: string; n: number; /** power of this circuit's lamps in the realistic picture, as a share of the classic one: bounced light and direct light, 1 if left out */ k?: number; kd?: number }[]; lamps: { id: string; n: number }[] }
