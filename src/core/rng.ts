/** Small seeded generator (mulberry32). All simulation randomness goes through this. */
export class Rng {
  private s: number;
  constructor(seed = 1) { this.s = seed >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length)]; }
  chance(p: number) { return this.next() < p; }
  shuffle<T>(a: readonly T[]): T[] {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
}
export const rng = new Rng(1984);
export function hash(n: number) { const r = Math.sin(n * 127.1 + 311.7) * 43758.5453; return r - Math.floor(r); }
