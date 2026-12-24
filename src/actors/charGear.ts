/** Things people hold: submachine gun, pistol, torch, cup, phone... One small atlas, one geometry each, shared by everybody. */
import * as THREE from 'three';
import { MeshBuilder, type V2, type V3 } from '../core/mesh';
import { partGeometry } from '../core/toMesh';

export type GearName = 'smg' | 'pistol' | 'torch' | 'glass' | 'cig' | 'phone' | 'radio' | 'paper' | 'board' | 'fork' | 'binoc';
const cells = ['blued', 'polymer', 'steel', 'paper', 'print', 'leather', 'wine', 'ember', 'cream', 'lens', 'brass', 'board'] as const;
type Cell = (typeof cells)[number];

let atlas: THREE.Texture | null = null;
export function gearAtlas(): THREE.Texture {
  if (atlas) return atlas;
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d')!;
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const base: Record<Cell, [number, number, number, number]> = { blued: [46, 48, 53, 9], polymer: [34, 34, 35, 6], steel: [120, 120, 118, 22], paper: [205, 200, 184, 8], print: [190, 186, 172, 8], leather: [62, 42, 28, 12], wine: [150, 30, 34, 10], ember: [255, 120, 40, 20], cream: [196, 188, 168, 10], lens: [235, 230, 205, 4], brass: [150, 118, 60, 20], board: [96, 70, 44, 14] };
  cells.forEach((k, i) => {
    const x0 = (i % 4) * 32, y0 = Math.floor(i / 4) * 32, [r, gg, b, n] = base[k];
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      let q = (rnd() - 0.5) * 2 * n + ((x + y * 3) % 7 === 0 ? n * 0.3 : 0); if (k === 'blued') q += (rnd() > 0.985 ? 46 : 0) - (y / 32) * 8; if (k === 'print' && x > 2 && x < 29 && y % 3 === 1 && rnd() > 0.18) q -= 95;
      g.fillStyle = `rgb(${r + q | 0},${gg + q | 0},${b + q | 0})`; g.fillRect(x0 + x, y0 + y, 1, 1);
    }
  });
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace;
  return (atlas = t);
}

const cache = new Map<GearName, THREE.BufferGeometry>();
export function gear(name: GearName): THREE.BufferGeometry {
  let g = cache.get(name); if (g) return g;
  const b = new MeshBuilder(); b.tess = 9; build[name](b);
  const m = new MeshBuilder(), all = m.part('all');
  for (const [k, p] of b.parts) {
    const i = Math.max(0, cells.indexOf(k as Cell)), cx = i % 4, cy = Math.floor(i / 4), o = all.pos.length / 3;
    all.pos.push(...p.pos); all.nor.push(...p.nor); all.tint.push(...p.tint);
    for (let n = 0; n < p.uv.length; n += 2) { const f = (q: number) => 0.06 + 0.88 * Math.min(1, Math.max(0, q > 1.001 ? q % 1 : q)); all.uv.push((cx + f(p.uv[n])) / 4, 1 - (cy + 1 - f(p.uv[n + 1])) / 3); }
    for (const x of p.idx) all.idx.push(x + o);
  }
  g = partGeometry(all); g.computeBoundingSphere(); cache.set(name, g); return g;
}

const F = { uv: 'fit' as const }, SIDE: V3 = [0, Math.PI / 2, 0], ALONG: V3 = [-Math.PI / 2, 0, 0];
/** Side profile: x forward, y up. */
const prof = (b: MeshBuilder, mat: Cell, w: number, pts: V2[], x = 0, tint = 1) => { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); b.extrude(mat, a > 0 ? pts : pts.slice().reverse(), w, [x, 0, 0], { rot: SIDE, tint }); };
const rod = (b: MeshBuilder, mat: Cell, r0: number, r1: number, z0: number, z1: number, y: number, x = 0, seg = 8, tint = 1) => b.cyl(mat, r0, r1, Math.abs(z1 - z0), [x, y, (z0 + z1) / 2], { rot: ALONG, seg, tint, uv: 'fit' });

export const MUZZLE = { smg: new THREE.Vector3(0, 0.062, -0.40), pistol: new THREE.Vector3(0, 0.052, -0.17) };
/** where the left hand goes, in weapon space */
export const FORE = { smg: new THREE.Vector3(0, 0.03, -0.235), pistol: new THREE.Vector3(-0.012, -0.012, -0.012) };

const build: Record<GearName, (b: MeshBuilder) => void> = {
  smg(b) {
    prof(b, 'polymer', 0.030, [[-0.018, 0.022], [0.026, 0.022], [0.018, -0.03], [0.004, -0.078], [-0.036, -0.072], [-0.024, -0.02]]); // grip
    prof(b, 'polymer', 0.033, [[-0.045, 0.052], [-0.04, 0.02], [0.03, 0.016], [0.085, 0.016], [0.085, 0.05]]); // lower
    prof(b, 'polymer', 0.008, [[0.028, 0.018], [0.03, -0.01], [0.07, -0.01], [0.082, 0.018], [0.075, 0.018], [0.066, -0.004], [0.036, -0.004], [0.036, 0.018]]);
    rod(b, 'blued', 0.022, 0.022, 0.075, -0.18, 0.062, 0, 8, 1.1); // receiver
    prof(b, 'blued', 0.030, [[0.085, 0.06], [0.085, 0.004], [0.135, 0.006], [0.135, 0.06]]); // mag well
    prof(b, 'blued', 0.022, [[0.092, 0.01], [0.13, 0.01], [0.142, -0.06], [0.164, -0.128], [0.132, -0.138], [0.108, -0.066]], 0, 1.25); // curved magazine
    rod(b, 'polymer', 0.024, 0.027, -0.175, -0.335, 0.056, 0, 8); // handguard
    rod(b, 'blued', 0.010, 0.010, -0.16, -0.35, 0.090, 0, 6); // cocking tube
    b.box('blued', [0.03, 0.008, 0.012], [-0.018, 0.092, -0.27], F);
    rod(b, 'blued', 0.009, 0.009, -0.33, -0.375, 0.062, 0, 6, 1.2); rod(b, 'blued', 0.013, 0.013, -0.375, -0.40, 0.062, 0, 6);
    prof(b, 'blued', 0.012, [[0.335, 0.05], [0.35, 0.05], [0.35, 0.112], [0.335, 0.112]]); b.cyl('blued', 0.016, 0.016, 0.012, [0, 0.112, -0.343], { rot: ALONG, seg: 8, uv: 'fit' });
    b.cyl('blued', 0.013, 0.013, 0.022, [0, 0.098, 0.03], { rot: [0, 0, Math.PI / 2], seg: 8, uv: 'fit' });
    prof(b, 'polymer', 0.028, [[-0.045, 0.082], [-0.045, 0.036], [-0.12, 0.034], [-0.262, -0.036], [-0.285, -0.036], [-0.285, 0.074], [-0.12, 0.078]]); // stock
    b.box('blued', [0.003, 0.024, 0.06], [0.021, 0.068, -0.02], F);
  },
  pistol(b) {
    prof(b, 'leather', 0.029, [[-0.026, 0.024], [0.022, 0.024], [0.012, -0.03], [0.004, -0.078], [-0.042, -0.07], [-0.028, -0.01]], 0, 0.6);
    prof(b, 'blued', 0.024, [[-0.03, 0.036], [-0.03, 0.022], [0.115, 0.02], [0.118, 0.036]]);
    b.box('blued', [0.026, 0.03, 0.19], [0, 0.052, -0.068], { uv: 'fit', tint: 1.2, bevel: 0.004 });
    prof(b, 'blued', 0.008, [[0.022, 0.022], [0.028, -0.006], [0.062, -0.004], [0.07, 0.022], [0.064, 0.022], [0.057, 0.002], [0.034, 0.002], [0.03, 0.022]]);
    b.box('blued', [0.004, 0.007, 0.006], [0, 0.07, -0.155], F); b.box('blued', [0.018, 0.007, 0.006], [0, 0.07, 0.018], F);
  },
  torch(b) { rod(b, 'steel', 0.0165, 0.0165, 0.075, -0.075, 0, 0, 8, 0.62); rod(b, 'steel', 0.0175, 0.027, -0.075, -0.118, 0, 0, 8, 0.75); b.box('wine', [0.008, 0.006, 0.02], [0, 0.017, -0.03], F); },
  glass(b) { b.lathe('cream', [[0.028, -0.055], [0.034, 0.05]], [0, 0, 0], { seg: 8, uv: 'fit' }); b.cyl('cream', 0.028, 0.028, 0.002, [0, -0.055, 0], { seg: 8, uv: 'fit' }); b.cyl('leather', 0.032, 0.032, 0.002, [0, 0.04, 0], { seg: 8, uv: 'fit', caps: 'top' }); },
  cig(b) { rod(b, 'paper', 0.0045, 0.0045, 0.03, -0.045, 0, 0, 5, 1.2); rod(b, 'ember', 0.0048, 0.0048, -0.045, -0.054, 0, 0, 5, 1.4); },
  phone(b) { prof(b, 'polymer', 0.04, [[-0.1, -0.03], [-0.1, 0.006], [-0.07, 0.02], [0.07, 0.02], [0.1, 0.006], [0.1, -0.03], [0.062, -0.03], [0.055, 0], [-0.055, 0], [-0.062, -0.03]]); },
  radio(b) { b.box('polymer', [0.045, 0.15, 0.032], [0, 0, 0], { uv: 'fit', bevel: 0.004, tint: 1.2 }); b.cyl('polymer', 0.006, 0.004, 0.12, [0.014, 0.135, 0], { seg: 5, uv: 'fit' }); b.box('steel', [0.034, 0.05, 0.002], [0, 0.03, -0.017], F); },
  paper(b) { for (const s of [-1, 1]) { const q: [V3, V3, V3, V3] = s < 0 ? [[-0.2, -0.15, 0.03], [0, -0.15, 0], [0, 0.15, 0], [-0.2, 0.15, 0.03]] : [[0, -0.15, 0], [0.2, -0.15, 0.03], [0.2, 0.15, 0.03], [0, 0.15, 0]]; const uv: [V2, V2, V2, V2] = [[0, 0], [1, 0], [1, 1], [0, 1]]; b.quad('print', ...q, { uv }); b.quad('print', q[1], q[0], q[3], q[2], { uv }); } },
  board(b) { b.box({ all: 'board', pz: 'board' }, [0.22, 0.31, 0.006], [0, 0, 0], F); b.box('print', [0.2, 0.27, 0.004], [0, -0.01, 0.005], F); b.box('steel', [0.09, 0.025, 0.012], [0, 0.145, 0.007], F); },
  fork(b) { b.box('steel', [0.006, 0.003, 0.17], [0, 0, -0.05], F); b.box('steel', [0.02, 0.003, 0.04], [0, 0, -0.145], F); },
  binoc(b) { for (const s of [-1, 1]) { rod(b, 'polymer', 0.022, 0.027, 0.055, -0.075, 0, s * 0.036, 8); rod(b, 'lens', 0.022, 0.022, -0.0755, -0.0765, 0, s * 0.036, 8, 0.25); } b.box('polymer', [0.04, 0.018, 0.07], [0, 0.004, 0], F); },
};
