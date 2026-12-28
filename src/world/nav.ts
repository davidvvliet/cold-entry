import { Vector3 } from 'three';
import type { Physics } from './physics';

/** Walkable grid flooded out from where guards stand. Several storeys are fine: cells are keyed by column and height. */
export class Nav {
  step = 0.35;
  x: number[] = []; y: number[] = []; z: number[] = []; links: number[][] = []; /** distance to the nearest edge of the walkable area, in cells (max 3) */ room: number[] = [];
  private cols = new Map<number, number[]>();
  private key(i: number, k: number) { return (i + 4096) * 8192 + (k + 4096); }
  constructor(private ph: Physics) {}

  build(seeds: Vector3[], max = 120000) {
    const q: number[] = [], s = this.step, p = new Vector3();
    const add = (i: number, k: number, y: number): number => {
      const kk = this.key(i, k); let c = this.cols.get(kk);
      if (c) for (const n of c) if (Math.abs(this.y[n] - y) < 0.4) return n; 
      p.set(i * s, y, k * s); if (this.ph.overlaps(p, 0.24, 1.72, 0.16)) return -1;
      const n = this.x.length; this.x.push(i * s); this.y.push(y); this.z.push(k * s); this.links.push([]);
      if (!c) this.cols.set(kk, (c = [])); c.push(n); q.push(n); return n;
    };
    for (const sd of seeds) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = Math.round(sd.x / s) + a, k = Math.round(sd.z / s) + b; p.set(i * s, sd.y, k * s); const f = this.ph.floor(p, 0.6, 1.2); if (f && f.ny > 0.7) add(i, k, f.y); }
    for (let h = 0; h < q.length && this.x.length < max; h++) {
      const n = q[h], i = Math.round(this.x[n] / s), k = Math.round(this.z[n] / s);
      for (const [dx, dz] of DIRS) {
        p.set((i + dx) * s, this.y[n], (k + dz) * s); const f = this.ph.floor(p, 0.42, 0.5); if (!f || f.ny < 0.7) continue;
        const m = add(i + dx, k + dz, f.y); if (m >= 0 && m !== n && !this.links[n].includes(m)) this.links[n].push(m);
      }
    }
    // drop diagonal links that cut corners, and one-way links
    for (let n = 0; n < this.links.length; n++) this.links[n] = this.links[n].filter((m) => this.links[m].includes(n));
    this.room = this.links.map((l) => (l.length >= 8 ? 3 : 0));
    for (let r = 1; r <= 2; r++) { const o = this.room.slice(); for (let n = 0; n < o.length; n++) if (o[n] > r && this.links[n].some((m) => o[m] < r)) this.room[n] = r; }
    return this;
  }
  nearest(p: { x: number; y: number; z: number }, maxR = 3): number {
    const s = this.step, i0 = Math.round(p.x / s), k0 = Math.round(p.z / s); let best = -1, bd = 1e9;
    for (let r = 0; r * s <= maxR; r++) {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const c = this.cols.get(this.key(i0 + a, k0 + b)); if (c) for (const n of c) { const d = (this.x[n] - p.x) ** 2 + (this.z[n] - p.z) ** 2 + ((this.y[n] - p.y) * 2.5) ** 2; if (d < bd) { bd = d; best = n; } } }
      if (best >= 0 && bd < (r * s) ** 2) break;
    }
    return best;
  }
  pos(n: number, out = new Vector3()) { return out.set(this.x[n], this.y[n], this.z[n]); }
  private g = new Float32Array(0); private from = new Int32Array(0); private mark = new Int32Array(0); private gen = 0;
  /** A* that prefers the middle of corridors. Returns smoothed points, or null. */
  path(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, /** cells he keeps off */ shun?: (cell: number) => boolean, /** no way round them: only as far as their edge */ upTo = false): Vector3[] | null {
    const s = this.nearest(a), t = this.nearest(b); if (s < 0 || t < 0) return null;
    const N = this.x.length; if (this.g.length < N) { this.g = new Float32Array(N); this.from = new Int32Array(N); this.mark = new Int32Array(N); }
    const gen = ++this.gen, H = (n: number) => Math.hypot(this.x[n] - this.x[t], this.z[n] - this.z[t]) + Math.abs(this.y[n] - this.y[t]), heap: [number, number][] = [];
    const push = (f: number, n: number) => { let i = heap.push([f, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    this.g[s] = 0; this.from[s] = -1; this.mark[s] = gen; push(H(s), s);
    let found = false, guard = 60000;
    while (heap.length && guard--) {
      const [f, n] = pop(); if (n === t) { found = true; break; } if (f > this.g[n] + H(n) + 1e-3) continue;
      for (const m of this.links[n]) { if (!upTo && shun?.(m)) continue; const c = this.g[n] + Math.hypot(this.x[m] - this.x[n], this.z[m] - this.z[n]) * (1 + (3 - this.room[m]) * 0.25) + Math.abs(this.y[m] - this.y[n]) * 0.5; if (this.mark[m] !== gen || c < this.g[m] - 1e-5) { this.mark[m] = gen; this.g[m] = c; this.from[m] = n; push(c + H(m), m); } }
    }
    if (!found) return null;
    const ids: number[] = []; for (let n = t; n >= 0; n = this.from[n]) ids.push(n); ids.reverse(); if (upTo && shun) { const k = ids.findIndex(shun); if (k >= 0) ids.length = Math.max(1, k - 1); shun = undefined; }
    const out: Vector3[] = [this.pos(ids[0])]; let i = 0;
    while (i < ids.length - 1) { let j = Math.min(ids.length - 1, i + 26); while (j > i + 1 && !this.straight(ids[i], ids[j], shun)) j--; out.push(this.pos(ids[j])); i = j; }
    return out;
  }
  private straight(a: number, b: number, shun?: (cell: number) => boolean) {
    const dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], L = Math.hypot(dx, dz), n = Math.ceil(L / (this.step * 0.6)); if (Math.abs(this.y[b] - this.y[a]) > 0.25) return false;
    let y = this.y[a]; const need = Math.min(2, this.room[a], this.room[b]);
    for (let i = 1; i < n; i++) { const c = this.cols.get(this.key(Math.round((this.x[a] + dx * i / n) / this.step), Math.round((this.z[a] + dz * i / n) / this.step))); const m = c?.find((q) => Math.abs(this.y[q] - y) < 0.3); if (m === undefined || this.room[m] < need) return false; y = this.y[m]; }
    return Math.abs(this.y[b] - y) < 0.35; // the line must arrive on the right storey, not above or below it
  }
  /** Random reachable point within `r` metres of `p`. */
  near(p: Vector3, r: number, rnd: () => number): Vector3 | null {
    const s = this.nearest(p); if (s < 0) return null; let n = s; const steps = Math.floor(r / this.step * (0.6 + rnd()));
    let dir = Math.floor(rnd() * 8); const seen = new Set([s]);
    for (let i = 0; i < steps * 2; i++) { const l = this.links[n]; if (!l.length) break; if (rnd() < 0.12) dir = Math.floor(rnd() * 8); const [dx, dz] = DIRS[dir]; const m = l.find((q) => Math.sign(Math.round((this.x[q] - this.x[n]) / this.step)) === dx && Math.sign(Math.round((this.z[q] - this.z[n]) / this.step)) === dz); if (m === undefined) { dir = Math.floor(rnd() * 8); continue; } n = m; seen.add(n); if (Math.hypot(this.x[n] - p.x, this.z[n] - p.z) > r) break; }
    return this.pos(n);
  }
}
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
