/** The great curtain as the realistic picture draws it (stagecraft.ts asks for it when b.fine): round folds, no two alike, tight under the pelmet and deep at the hem. Same place, width and height as the classic strips, and no deeper than they are. */
import type * as THREE from 'three';
import type { PsMaterial } from '../../core/psmaterial';
import { matInfo, type Mat, type MeshBuilder } from '../../core/mesh';

const W = 10.3, H = 5.95, EDGE = 0.3, /** metres of woven gold in its picture */ BRAID = 0.3;
/** How far out the cloth hangs, x along the stage from -W/2, y above the hem. */
const folds = (x: number, y: number) => {
  const low = Math.pow(1 - y / H, 1.3), turn = x * 6.2832 / 0.47 + 2.6 * Math.sin(x * 1.31 + 0.6) + 1.3 * Math.sin(x * 2.9 + 2) + (0.7 * Math.sin(x * 0.83 + 1) + 0.45 * Math.sin(x * 2.1)) * low, s = Math.sin(turn / 2), round = Math.sqrt(s * s + 0.012) /* a broad belly, a narrow valley */;
  const own = 0.5 + 0.28 * Math.sin(x * 1.9 + 4) + 0.22 * Math.sin(x * 4.7 + 1), deep = (0.05 + 0.085 * own) * (0.42 + 0.58 * low); return { low, turn, round, deep };
};
const out = (x: number, y: number) => { const f = folds(x, y); return Math.max(-0.13, Math.min(0.13, f.deep * (f.round * 1.55 - 0.85) + 0.014 * Math.sin(f.turn * 1.5 + x * 3) * f.low + 0.035 * Math.sin(x * 3) * (0.4 + 0.6 * f.low))); };
/** Nothing works out the shade between the folds of a thing that moves: painted, dark in the valleys, by their depth. */
const shade = (x: number, y: number) => { const f = folds(x, y); return 1 - 0.62 * Math.pow(Math.max(0, 1 - f.round), 1.6) * Math.min(1, f.deep / 0.07); };
export function greatCurtain(b: MeshBuilder, velvet: Mat, gold: Mat, back: Mat) {
  const N = 384, rows = [0, 0.35, 0.8, 1.5, 2.4, 3.4, 4.6, H], X = (i: number) => -W / 2 + W * i / N, len = [0]; for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(W / N, out(X(i), 0) - out(X(i - 1), 0)));
  /** a band of cloth between heights, off: how far before the velvet */
  const cloth = (mat: Mat, ys: number[], off: number, side: 1 | -1, step = 1) => { const p = b.part(mat), size = mat === gold ? BRAID : matInfo(mat).size, base = p.pos.length / 3, n = N / step;
    for (const y of ys) for (let j = 0; j <= n; j++) { const i = j * step, x = X(i), e = 0.004, gx = (out(x + e, y) - out(x - e, y)) / (2 * e), gy = (out(x, Math.min(H, y + e)) - out(x, Math.max(0, y - e))) / (Math.min(H, y + e) - Math.max(0, y - e)), l = Math.hypot(gx, gy, 1); p.pos.push(x - gx / l * off, y, out(x, y) + off / l); p.nor.push(-gx / l * side, -gy / l * side, side / l); p.uv.push(len[i] / size, y / size); p.tint.push(shade(x, y)); }
    for (let r = 0; r + 1 < ys.length; r++) for (let j = 0; j < n; j++) { const a = base + r * (n + 1) + j, c = a + n + 1; if (side > 0) p.idx.push(a, a + 1, c + 1, a, c + 1, c); else p.idx.push(a + 1, a, c, a + 1, c, c + 1); } };
  cloth(velvet, rows, 0, 1); cloth(back, [0, 1.5, H], -0.006, -1, 4);
  for (const [y0, y1] of [[EDGE, EDGE + 0.055], [0.13, 0.155]]) cloth(gold, [y0, y1], 0.004, 1); // two braids
  // and a fringe of cords under the lower one, a hand long
  { const p = b.part(gold), size = BRAID; for (let i = 0; i < N * 2; i++) { const x = -W / 2 + W * (i + 0.5) / (N * 2), w = 0.0052, z = out(x, 0.07), gx = (out(x + 0.004, 0.07) - out(x - 0.004, 0.07)) / 0.008, l = Math.hypot(gx, 1), q = p.pos.length / 3, o = 0.006; for (const [s, y] of [[-1, 0.004 + 0.006 * Math.abs(Math.sin(i * 7.3))], [0, 0.002], [1, 0.004 + 0.006 * Math.abs(Math.sin(i * 7.3))], [-1, 0.132], [0, 0.132], [1, 0.132]]) { const d = s ? 0 : 0.0035; p.pos.push(x + (s * w - gx * (o + d)) / l, y, z + (s * w * gx + o + d) / l); const nx = s * 0.75 - gx, nl = Math.hypot(nx, 1); p.nor.push(nx / nl, 0, 1 / nl); p.uv.push((x + s * w) / size, y / size); p.tint.push(1); } p.idx.push(q, q + 1, q + 4, q, q + 4, q + 3, q + 1, q + 2, q + 5, q + 1, q + 5, q + 4); } }
}
/** The strip along the hem is gilt metal in the classic picture; here its braid and cords are thread. The classic material keeps its own picture. */
export const woven = (o: THREE.Object3D, gold: Mat) => { for (const c of o.children) { const ps = ((c as THREE.Mesh).material as PsMaterial).userData.ps; if (ps.key === gold) ps.tex = 'gold_braid'; } };
