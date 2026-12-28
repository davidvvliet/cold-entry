/** Light for a map that has none yet: even, but by which way a face looks, so that ribs and edges can be told apart. Goes when the real light is made. */
import type { Level } from '../../world/level';

const by = (x: number, y: number, z: number) => 0.62 + 0.36 * Math.max(0, y) - 0.2 * Math.max(0, -y) + 0.14 * Math.abs(z) - 0.06 * Math.abs(x);
export function plain(level: Level) {
  const L = level as unknown as { lin: Float32Array; compose(): void }, b = level.b, lay = level.lay; L.lin.fill(0.8);
  for (const c of b.charts) { const v = by(c.n[0], c.n[1], c.n[2]); L.lin.fill(v, c.first * 3, (c.first + c.tw * c.th) * 3); }
  for (const v of lay.verts) { const p = (v.noshadow ? b.noshadow : b.detail).parts.get(v.mat); if (!p) continue; for (let i = 0; i < v.count; i++) L.lin.fill(by(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]), (v.first + i) * 3, (v.first + i + 1) * 3); }
  L.compose();
}
