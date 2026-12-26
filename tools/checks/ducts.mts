// Does anything stand across a duct one crawls through? Looks at every part that is drawn, the far surroundings too, and asks whether it covers the middle of the duct's section.
import type { LevelBuilder } from '../../src/world/builder'; import type { Find } from './limits.mts'; import type { V3 } from '../../src/core/mesh';
export default function ducts(b: LevelBuilder): Find[] {
  const out: Find[] = [], near = (f: Find) => out.some((o) => Math.hypot(...o.at!.map((v, i) => v - f.at![i])) < 0.6), parts = [b.detail, b.noshadow, b.outer, b.outerFlat].flatMap((m) => [...m.parts].map(([k, p]) => [k, { pos: p.pos, idx: m === b.detail || m === b.noshadow ? b.seen(m === b.noshadow, k, p.idx) : p.idx }] as const));
  for (const v of b.vols) {
    if (v.o.space !== 'vent') continue; const lo = v.min, s = [0, 1, 2].map((i) => v.max[i] - lo[i]);
    for (const ax of [0, 1, 2]) {
      const [u, w] = [0, 1, 2].filter((i) => i !== ax); if (s[u] > 3 || s[w] > 3 || s[ax] < 0.1) continue; /* a louvre let into the floor or ceiling of a duct is no passage */
      for (const [m, p] of parts) for (let i = 0; i < p.idx.length; i += 3) {
        const P = p.pos, [a, c, e] = [0, 1, 2].map((k) => p.idx[i + k] * 3), h = [P[a + ax], P[c + ax], P[e + ax]], t = (h[0] + h[1] + h[2]) / 3; if (t < lo[ax] + 0.02 || t > v.max[ax] - 0.02 || Math.max(...h) - Math.min(...h) > 0.3) continue;
        if (Math.abs((P[c + u] - P[a + u]) * (P[e + w] - P[a + w]) - (P[e + u] - P[a + u]) * (P[c + w] - P[a + w])) < 0.02) continue; let hit = 0;
        for (const [f, g] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) { const x = lo[u] + f * s[u], y = lo[w] + g * s[w], d = (j: number, k: number) => (x - P[k + u]) * (P[j + w] - P[k + w]) - (P[j + u] - P[k + u]) * (y - P[k + w]), q = [d(a, c), d(c, e), d(e, a)]; if (!(q.some((n) => n < 0) && q.some((n) => n > 0))) hit++; }
        if (hit < 2) continue; const at: V3 = [0, 0, 0]; at[ax] = t; at[u] = (P[a + u] + P[c + u] + P[e + u]) / 3; at[w] = (P[a + w] + P[c + w] + P[e + w]) / 3; const f: Find = { kind: 'duct', at, text: `${m} stands across it` }; if (!near(f)) out.push(f);
      }
    }
  }
  return out;
}
