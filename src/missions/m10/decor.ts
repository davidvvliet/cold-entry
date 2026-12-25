/** Things that exist only in this house. Pure: also runs in the offline baker. */
import { props } from '../../props/index';
import type { PropFn } from '../../props/kit';
import { AX, AZ, edge } from './plan';
import { X } from './kit';

const reg = (n: string, f: PropFn) => { props[n] = f; };
/** The back of a tier: a door with a gilt frame in the middle of every box, except where there is a real one. */
reg('m10_boxbacks', (b, o = {}) => {
  const real = new Set<number>((o as { doors?: number[] }).doors ?? []);
  for (let n = 1; n <= 20; n++) { if (real.has(n)) continue; const p = edge(n - 1).q, q = edge(n).q; let x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, yaw = 0; if (Math.abs(p[0]) > AX - 0.01 && Math.abs(q[0]) > AX - 0.01) { x = Math.sign(x) * (AX - 0.03); yaw = x < 0 ? Math.PI / 2 : -Math.PI / 2; } else { /* the back wall, and the two corner boxes */ if (p[1] < AZ - 0.01 || q[1] < AZ - 0.01) x = Math.sign(x) * 8.2; z = AZ - 0.03; yaw = Math.PI; }
    b.at([x, 0, z], [0, yaw, 0], () => { b.box(X.boxdoor, [0.92, 2.06, 0.04], [0, 1.03, 0], { uv: 'fit', skip: 'nz', tess: 2.2 }); for (const s of [-1, 1]) b.box(X.gold, [0.06, 2.12, 0.05], [s * 0.49, 1.06, 0.005], { tess: 2.2 }); b.box(X.gold, [1.04, 0.07, 0.05], [0, 2.12, 0.005], { tess: 2 }); }); }
});
/** Five folded theatre seats in a row, light enough for forty rows (the detailed one, for the realistic picture, is op_stalls, same size and place). */
reg('m10_stalls', (b) => {
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.515; b.box('armor_steel', [0.035, 0.6, 0.1], [x, 0.3, -0.04], { skip: 'ny', tess: 9 }); b.box('desk_wood_b', [0.055, 0.035, 0.38], [x, 0.63, 0], { tess: 9 }); if (i === 0 || i === 5) b.box(X.gold, [0.045, 0.42, 0.24], [x, 0.36, 0], { skip: 'ny', tess: 9 }); }
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.515; b.at([x, 0, -0.17], [-0.19, 0, 0], () => { b.box(X.velvet, [0.45, 0.5, 0.06], [0, 0.62, 0.02], { skip: 'nz', tess: 9 }); b.box('desk_wood_b', [0.47, 0.6, 0.025], [0, 0.62, -0.025], { skip: 'pz', tess: 9 }); b.box(X.gold, [0.48, 0.03, 0.05], [0, 0.93, -0.005], { tess: 9 }); }); b.box(X.velvet, [0.45, 0.09, 0.4], [x, 0.43, 0.05], { tess: 9 }); }
  b.collide([2.6, 0.62, 0.5], [0, 0.31, 0], { surface: 'wood' }); b.collide([2.6, 0.28, 0.1], [0, 0.76, -0.22], { surface: 'wood' });
});
