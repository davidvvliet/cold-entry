import { MeshBuilder, type V3 } from '../core/mesh';
import { collect, smoothNormals, unwrap, type Atlas, type Tri } from './unwrap';
import { P, loft, turned, type Ring } from './gunKit';
import { BLADE, BUTT, GUARD, HANDLE, PROFILE, RINGS, SWELL, curveAt } from './knifeDim';

/** The knife as triangles, coarse for the classic picture or fine for the realistic one. Only the painters (bakeKnife.ts) run this. */
const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** Diamond section with a crisp ridge down the middle of both flats, and the narrow ground edge that is honed bright. */
function blade(b: MeshBuilder, fine: boolean) {
  const N = fine ? 72 : 14, fs = range(N).map((t) => BLADE * (1 - (1 - t) ** 1.35)).concat(fine ? [BLADE - 0.4] : []).sort((x, y) => x - y), hollow = fine ? 3 : 1;
  const ring = (f: number): Ring => {
    const w = curveAt(PROFILE, f, 1) * (f > BLADE - 0.01 ? 0 : 1) + (f > BLADE - 0.01 ? 0.06 : 0), t = f > BLADE - 0.01 ? 0.05 : curveAt(PROFILE, f, 2), e = w - Math.min(1.15, w * 0.32), et = t * 0.27, q: V3[] = [];
    // from the ridge on the right up to the edge, over, and round again
    const side = (sx: number, sy: number, rev: boolean) => { const l: V3[] = []; for (let k = 0; k <= hollow; k++) { const u = k / hollow; l.push(P(sx * (t + (et - t) * u), sy * e * u, f)); } l.push(P(0, sy * w, f)); return rev ? l.reverse() : l; };
    q.push(...side(1, 1, false), ...side(-1, 1, true).slice(1), ...side(-1, -1, false).slice(1), ...side(1, -1, true).slice(1, -1)); return q;
  };
  const rings = fs.map(ring), n = rings[0].length, H = hollow + 1; loft(b, 'blade', rings, { mats: (_, k) => (k % (2 * H) === hollow || k % (2 * H) === H ? 'edge' : 'blade'), capA: true, capB: true }); void n;
}
/** Flat oval plate, its rim slightly rounded, slotted for the tang. */
function guard(b: MeshBuilder, fine: boolean) {
  const n = fine ? 56 : 20, el = (hy: number, hx: number, f: number) => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2, C = Math.cos(a), S = Math.sin(a); return P(Math.sign(S) * Math.abs(S) ** 0.86 * hx, Math.sign(C) * Math.abs(C) ** 0.94 * hy, f); });
  const r = fine ? [[-0.75, 0], [-0.35, -0.12], [-0.1, -0.38], [0, -0.8], [0, -GUARD + 0.8], [-0.1, -GUARD + 0.38], [-0.35, -GUARD + 0.12], [-0.75, -GUARD]] : [[-0.6, 0], [0, -0.6], [0, -GUARD + 0.6], [-0.6, -GUARD]];
  loft(b, 'guard', r.map(([d, f]) => el(25.5 + d, 6.9 + d, f)), { capA: true, capB: true });
}
function handle(b: MeshBuilder, fine: boolean) {
  const seg = fine ? 40 : 12, L = -HANDLE - GUARD, pr: [number, number][] = [[curveAt(SWELL, -GUARD, 1) - 0.9, -GUARD]], pitch = (L - 3) / RINGS;
  // rounded rings with a narrow valley between them, as they come out of the mould
  const cut = fine ? [[0.04, -0.62], [0.16, -0.22], [0.32, -0.03], [0.5, 0], [0.68, -0.03], [0.84, -0.22], [0.96, -0.62]] : [[0.06, -0.62], [0.36, 0], [0.7, 0]];
  for (let i = 0; i < RINGS; i++) for (const [u, d] of cut) { const f = -GUARD - 1.4 - (i + u) * pitch; pr.push([curveAt(SWELL, f, 1) + d, f]); }
  pr.push([6.5, HANDLE + 1.4], [6.9, HANDLE + 1], [6.7, HANDLE + 0.2], [6.2, HANDLE]);
  turned(b, 'handle', pr.reverse(), seg, { capA: true });
}
/** Turned nut, the end of the tang riveted over it. */
function nut(b: MeshBuilder, fine: boolean) {
  const seg = fine ? 28 : 9; turned(b, 'nut', [[0.4, BUTT - 0.5], [1.5, BUTT - 0.35], [1.9, BUTT], [2.1, BUTT + 0.15], [3.3, BUTT + 0.4], [4.1, BUTT + 1.3], [4.3, BUTT + 2.4], [4.3, HANDLE + 0.7], [3.8, HANDLE]], seg, { capA: true });
}
const DENS: Record<string, number> = { blade: 1.15, edge: 1.15, guard: 0.95, handle: 0.85, nut: 0.9 }, CREASE: Record<string, number> = { blade: 9, guard: 40, handle: 62, nut: 38 };
export function knifeGeometry(fine: boolean, size: [number, number], only?: string[]): Atlas {
  const all: Tri[] = []; for (const [n, fn] of [['blade', blade], ['guard', guard], ['handle', handle], ['nut', nut]] as const) { if (only && !only.includes(n)) continue; const b = new MeshBuilder(); b.tess = 9; fn(b, fine); const t = collect(n, b); smoothNormals(t, CREASE[n]); all.push(...t); }
  return unwrap(all, size, (k) => DENS[k] ?? 1, 50, fine ? 6 : 2);
}
