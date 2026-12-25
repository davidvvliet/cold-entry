/** The same table of buildings for a house that is a prop: drawn into any MeshBuilder at its own origin, walls included, with nothing behind them. For houses beside a railway, far villages, barns. */
import type { MeshBuilder } from '../../core/mesh';
import type { LevelBuilder } from '../builder';
import { outside, type House } from './index';
import { Pen } from './pen';
import { frame, type Side } from './roof';

export function freestanding(m: MeshBuilder, houses: Record<string, House>, sided = 0.55) {
  const L = { outer: m, outerFlat: m, outerOn: [], vols: [], lights: [], skins: [], grates: [], doors: [], faces: [] } as unknown as LevelBuilder, P = new Pen(m, m); const usual = m.tess; m.tess = Math.max(usual, 2.4); outside(L, houses, sided);
  for (const h of Object.values(houses)) {
    const box = h.box!, wall = h.stuff?.wall; if (!wall) continue; const H = box[4] - box[1];
    for (const sd of [...(h.sides ?? 'nsew')] as Side[]) {
      const f = frame(box, sd), ax = sd === 'e' || sd === 'w' ? 0 : 2, al = ax ? 0 : 2, n = sd === 'e' || sd === 's' ? 1 : -1, x = (q: number) => (sd === 's' ? q - box[0] : sd === 'n' ? box[3] - q : sd === 'e' ? box[5] - q : q - box[2]);
      // the fields that `outside` has cut out of this wall for windows and doors
      const holes = L.skins.filter((s) => s.mat === 'none' && s.n?.[ax] === n && s.min[ax] < f.pos[ax] && s.max[ax] > f.pos[ax] && s.max[al] > box[al] + 0.01 && s.min[al] < box[al + 3] - 0.01 && s.max[1] > box[1] + 0.01 && s.min[1] < box[4] - 0.01).map((s) => { const a = x(s.min[al]), b = x(s.max[al]); return [Math.min(a, b), Math.max(a, b), s.min[1] - box[1], s.max[1] - box[1]]; });
      const us = [...new Set([0, f.L, ...holes.flatMap((q) => [q[0], q[1]])].map((q) => +Math.max(0, Math.min(f.L, q)).toFixed(4)))].sort((a, b) => a - b);
      P.at(f.pos, f.rot, () => { for (let i = 1; i < us.length; i++) { const a = us[i - 1], b = us[i], c = (a + b) / 2; let y = 0; for (const q of [...holes.filter((k) => k[0] < c && k[1] > c).sort((p, k) => p[2] - k[2]), [0, 0, H, H]]) { const e = Math.min(H, q[2]); if (e > y + 1e-3) P.quad(wall, [a, y, 0], [b, y, 0], [b, e, 0], [a, e, 0]); y = Math.max(y, q[3]); } } });
    }
  }
  m.tess = usual;
}
