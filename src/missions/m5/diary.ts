/** The valet's diary: it lies open where he last wrote in it, with his pen beside it. */
import * as THREE from 'three';
import type { V3 } from '../../core/mesh';
import { piece } from '../../core/piece';
import { props } from '../../props/index';
import { holdStill, psMaterial, type PsMaterial } from '../../core/psmaterial';
import { bx, rod } from '../../props/kit';

const W = 0.18, D = 0.25, N = 6;
/** Height of the paper from the fold (0) to the outer edge (1). */
const rise = (t: number) => 0.008 + 0.015 * Math.sin(Math.min(1, t * 2.6) * Math.PI / 2) - 0.008 * t * t;

/** Two sides in brown ink. What can be read from close by is true on every difficulty. */
const PAGES = [['Saturday', 'Same mask,', 'same sash.', 'I tie both.'], ['19 Dec.', 'Which one is', 'H.M.? I can', 'always tell.']];
function page(lines: string[], seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'), q = c.getContext('2d')!; c.width = 128; c.height = 178; q.fillStyle = '#d8c79c'; q.fillRect(0, 0, 128, 178); let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { q.fillStyle = `rgba(120,86,40,${0.03 + r() * 0.05})`; q.fillRect(r() * 128, r() * 178, 6 + r() * 26, 4 + r() * 16); }
  q.fillStyle = 'rgba(70,90,120,.35)'; for (let y = 32; y < 172; y += 15) q.fillRect(6, y, 116, 1);
  q.fillStyle = q.strokeStyle = '#22180f'; q.font = 'italic bold 20px Georgia, "Times New Roman", serif'; q.fillText(lines[0], 12, 24); q.fillRect(12, 28, 60, 1.5);
  q.font = 'italic bold 17px Georgia, "Times New Roman", serif'; lines.slice(1).forEach((t, i) => q.fillText(t, 10, 47 + i * 18, 112));
  // the rest is only a hand moving over paper
  q.lineWidth = 1.7; for (let y = 107; y < 170; y += 15) { let x = 10; const end = y > 160 ? 60 : 108 + r() * 10; while (x < end) { const w = 9 + r() * 20; q.beginPath(); q.moveTo(x, y); for (let k = x; k < Math.min(end, x + w); k += 2.6) q.lineTo(k + 1.3, y - (r() < 0.18 ? 9 : 2 + r() * 4)), q.lineTo(k + 2.6, y + (r() < 0.12 ? 4 : 0)); q.stroke(); x += w + 5; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
/** The book without its two written sides, which openDiary lays on it. */
props.m5_diary = (b) => {
  const P = 'paper_stack', L = 'leather_brown#spec0.15'; bx(b, L, W * 2 + 0.02, 0.006, D + 0.016, 0, 0, 0, { skip: 'ny' });
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, x0 = s * W * t0, x1 = s * W * t1, y0 = rise(t0), y1 = rise(t1); for (const z of [1, -1]) { const l = s * z > 0 ? x0 : x1, r = s * z > 0 ? x1 : x0, yl = s * z > 0 ? y0 : y1, yr = s * z > 0 ? y1 : y0; b.quad(P, [l, 0.006, z * D / 2], [r, 0.006, z * D / 2], [r, yr, z * D / 2], [l, yl, z * D / 2], { tess: 9, tint: 0.75 }); } }
  for (const s of [-1, 1]) b.quad(P, [s * W, 0.006, s * D / 2], [s * W, 0.006, -s * D / 2], [s * W, rise(1), -s * D / 2], [s * W, rise(1), s * D / 2], { tess: 9, tint: 0.7 });
  // ribbon out of the fold and over the edge, fountain pen with its cap off
  const rib: V3[] = [[0.004, 0.0105, -0.02], [0.006, 0.0105, D / 2 + 0.002], [0.012, 0.0085, D / 2 + 0.012], [0.02, 0.002, D / 2 + 0.03], [0.03, 0.002, D / 2 + 0.075]]; for (let i = 1; i < rib.length; i++) { const a = rib[i - 1], c = rib[i]; b.quad('painted_metal_red#two', [a[0] - 0.005, a[1], a[2]], [c[0] - 0.005, c[1], c[2]], [c[0] + 0.005, c[1], c[2]], [a[0] + 0.005, a[1], a[2]], { tess: 9 }); }
  const px = W + 0.05; rod(b, 'hull_black#spec0.5', [px, 0.0065, 0.085], [px + 0.012, 0.0065, -0.02], 0.0065, { seg: 7 }); rod(b, 'brass#spec0.6', [px + 0.012, 0.0065, -0.02], [px + 0.0125, 0.0065, -0.026], 0.0068, { seg: 7 }); rod(b, 'hull_black#spec0.5', [px + 0.0125, 0.0065, -0.026], [px + 0.015, 0.005, -0.045], 0.0052, { seg: 7, r1: 0.004 }); rod(b, 'brass#spec0.6', [px + 0.015, 0.005, -0.045], [px + 0.0175, 0.0035, -0.066], 0.0034, { seg: 6, r1: 0.0008 });
};
/** 0.38 x 0.25 m, its underside exactly at `at`. The reader sits at +Z before turning by `yaw` degrees. */
export function openDiary(at: V3, yaw: number): THREE.Group {
  const g = new THREE.Group(), book = piece('m5_diary'); g.add(book); g.userData.mats = [...(book.userData.mats as PsMaterial[])];
  for (const s of [-1, 1]) {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N, k = (rise(t + 0.02) - rise(t - 0.02)) / (0.04 * W), n = Math.hypot(k, 1); for (const z of [1, -1]) { pos.push(s * t * W, rise(t), z * D / 2); nor.push(-s * k / n, 1 / n, 0); uv.push(s > 0 ? t : 1 - t, z > 0 ? 0 : 1); } }
    for (let i = 0; i < N; i++) { const a = i * 2; if (s > 0) idx.push(a, a + 2, a + 3, a, a + 3, a + 1); else idx.push(a, a + 3, a + 2, a, a + 1, a + 3); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); e.setIndex(idx);
    const m = psMaterial({ tex: page(PAGES[s > 0 ? 1 : 0], 40 + s) as THREE.Texture, light: 'dynamic', affine: 0 }); (g.userData.mats as PsMaterial[]).push(m); g.add(new THREE.Mesh(e, m));
  }
  g.position.set(...at); g.rotation.y = yaw * Math.PI / 180; g.updateMatrixWorld(true); return holdStill(g);
}
