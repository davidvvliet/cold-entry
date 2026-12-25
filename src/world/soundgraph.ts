import type { LevelBuilder, Vol } from './builder';
import { inside } from './builder';
import type { V3 } from '../core/mesh';

interface Portal { a: number; b: number; p: V3; r: number; gate: string | null }
/**
 * How far sound really travels: along connected spaces, through doorways and ducts, not through walls.
 * Volumes are the rooms, and where two of them touch there is a portal.
 */
export class SoundGraph {
  vols: Vol[]; portals: Portal[] = []; at: number[][] = [];
  /** extra metres for a closed door or fitted grille, by id */ closed = new Map<string, number>();
  constructor(private b: LevelBuilder) {
    this.vols = b.vols.filter((v) => v.air); this.at = this.vols.map(() => []);
    const e = 0.03;
    for (let i = 0; i < this.vols.length; i++) for (let j = i + 1; j < this.vols.length; j++) {
      const A = this.vols[i], B = this.vols[j]; if ((A.o.apart && !B.o.porch) || (B.o.apart && !A.o.porch)) continue; const lo = [0, 1, 2].map((k) => Math.max(A.min[k], B.min[k])), hi = [0, 1, 2].map((k) => Math.min(A.max[k], B.max[k])), d = hi.map((h, k) => h - lo[k]);
      if (d.some((x) => x < -e) || d.filter((x) => x > 0.25).length < 2) continue;
      const p = lo.map((l, k) => (l + hi[k]) / 2) as V3; let q: V3 = p; if (!b.isAir(p)) { const t: V3 = [p[0] + 0.01, p[1], p[2] + 0.01]; if (!b.isAir(t)) q = [p[0], lo[1] + 0.5, p[2]]; }
      const gate = b.doors.find((o) => Math.hypot(o.pos[0] - p[0], o.pos[2] - p[2]) < 0.45 && Math.abs(o.pos[1] + o.h / 2 - p[1]) < 1.3)?.id ?? b.grates.find((g) => Math.hypot(g.pos[0] - p[0], g.pos[1] - p[1], g.pos[2] - p[2]) < 0.6)?.id ?? null;
      const k = this.portals.push({ a: i, b: j, p: q, r: Math.max(...d.map((x) => Math.max(0, x))) / 2, gate }) - 1; this.at[i].push(k); this.at[j].push(k);
    }
  }
  locate(p: { x: number; y: number; z: number }): number { const q: V3 = [p.x, p.y + 0.02, p.z]; /* feet stand exactly on the edge of a volume */ let best = -1, bi = -1; for (let i = 0; i < this.vols.length; i++) if (inside(this.vols[i], q) && this.vols[i].i > bi) { best = i; bi = this.vols[i].i; } return best; }
  private cache = new Map<string, { t: number; d: number }>();
  /** Metres a sound travels from a to b, up to `max`. Infinity if it cannot get there. */
  distance(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, max = 80): number {
    const s = this.locate(a), t = this.locate(b), direct = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (s < 0 || t < 0 || s === t) return direct; if (direct > max) return Infinity;
    const dist = new Map<number, number>(), open: [number, number, V3][] = [];
    const relax = (vol: number, d: number, from: V3) => { for (const k of this.at[vol]) { const o = this.portals[k]; const L = Math.max(0, Math.hypot(o.p[0] - from[0], o.p[1] - from[1], o.p[2] - from[2]) - o.r * 0.4), nd = d + L + (o.gate ? this.closed.get(o.gate) ?? 0 : 0) + (this.vols[vol].o.damp ?? 0) * 0; if (nd < max && nd < (dist.get(k) ?? 1e9) - 1e-4) { dist.set(k, nd); open.push([nd, k, o.p]); } } };
    relax(s, 0, [a.x, a.y, a.z]); let best = Infinity;
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [d, k, p] = open[m]; open[m] = open[open.length - 1]; open.pop();
      if (d > (dist.get(k) ?? 0) + 1e-3 || d >= best) continue; const o = this.portals[k];
      for (const v of [o.a, o.b]) { if (v === t) best = Math.min(best, d + Math.hypot(p[0] - b.x, p[1] - b.y, p[2] - b.z)); relax(v, d, p); }
    }
    void this.cache; return Math.max(direct, best);
  }
}
