/** Shared by the offline painters (bake.ts, bakeGuns.ts): noise, contact shadow, edge wear, lettering, the texel loop, and packing. Never loaded by the game. */
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import sharp from 'sharp';
import type { V3 } from '../core/mesh.ts';
import { dot, sub, len } from '../core/mesh.ts';
import type { Atlas, Tri } from './unwrap.ts';

export type C = [number, number, number];
export const h2 = (x: number, y: number, s = 0) => { const r = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return r - Math.floor(r); };
export const vn = (x: number, y: number, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v; };
export const fbm = (x: number, y: number, s = 0) => vn(x, y, s) * 0.5 + vn(x * 2.1, y * 2.1, s + 1) * 0.3 + vn(x * 4.3, y * 4.3, s + 2) * 0.2;
export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mul = (c: C, k: number): C => [c[0] * k, c[1] * k, c[2] * k];

export const bvhOf = (tris: Tri[], place?: (t: Tri) => THREE.Matrix4) => {
  const p: number[] = [], v = new THREE.Vector3();
  for (const t of tris) { const m = place?.(t); for (const q of t.p) { v.set(...q); if (m) v.applyMatrix4(m); p.push(v.x, v.y, v.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); return new MeshBVH(g);
};
const dirs: V3[] = []; for (let i = 0; i < 40; i++) { const r = Math.sqrt((i + 0.5) / 40), a = i * 2.39996; dirs.push([Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)]); }
const ray = new THREE.Ray();
export function occlusion(bvh: MeshBVH, p: THREE.Vector3, n: THREE.Vector3, tw: number, range: number) {
  const t = new THREE.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(), b = new THREE.Vector3().crossVectors(n, t); let s = 0;
  ray.origin.copy(p).addScaledVector(n, 0.00025); const ca = Math.cos(tw), sa = Math.sin(tw);
  for (const d of dirs) { const x = d[0] * ca - d[1] * sa, y = d[0] * sa + d[1] * ca; ray.direction.set(0, 0, 0).addScaledVector(t, x).addScaledVector(b, y).addScaledVector(n, d[2]); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, range); s += h ? Math.min(1, h.distance / range) ** 0.7 : 1; }
  return s / dirs.length;
}

/** Sharp outside corners, where finish rubs off. Returns 0..1 at a point of the part. */
export function edgeWear(tris: Tri[], fall = 0.55) {
  interface Edge { a: V3; b: V3; w: number }
  const k = (p: V3) => p.map((x) => Math.round(x * 2e4)).join(), m = new Map<string, { t: number; a: V3; b: V3 }[]>(), edges: Edge[] = [];
  tris.forEach((t, i) => { for (let q = 0; q < 3; q++) { const a = t.p[q], b = t.p[(q + 1) % 3], ka = k(a), kb = k(b), e = ka < kb ? ka + '|' + kb : kb + '|' + ka; (m.get(e) ?? m.set(e, []).get(e)!).push({ t: i, a, b }); } });
  const mid = (t: Tri) => [0, 1, 2].map((q) => (t.p[0][q] + t.p[1][q] + t.p[2][q]) / 3) as V3;
  for (const l of m.values()) if (l.length === 2) { const A = tris[l[0].t], B = tris[l[1].t], c = dot(A.n, B.n); if (c < 0.93 && dot(A.n, sub(mid(B), mid(A))) < 0) edges.push({ a: l[0].a, b: l[0].b, w: cl((1 - c) * 1.3 + 0.2) }); }
  const segD = (p: V3, e: Edge) => { const ab = sub(e.b, e.a), t = cl(dot(sub(p, e.a), ab) / dot(ab, ab)); return len(sub(p, [e.a[0] + ab[0] * t, e.a[1] + ab[1] * t, e.a[2] + ab[2] * t])); }, R = fall * 5.5 / 1000;
  const lo = edges.map((e) => [0, 1, 2].map((q) => Math.min(e.a[q], e.b[q]) - R)), hi = edges.map((e) => [0, 1, 2].map((q) => Math.max(e.a[q], e.b[q]) + R));
  return (p: V3) => { let s = 0; for (let i = 0; i < edges.length; i++) { const l = lo[i], h = hi[i]; if (p[2] < l[2] || p[2] > h[2] || p[1] < l[1] || p[1] > h[1] || p[0] < l[0] || p[0] > h[0]) continue; const d = segD(p, edges[i]) * 1000; s = Math.max(s, edges[i].w * Math.exp(-d / fall)); } return s; };
}

// 3x5 letters for engraving
const FONT: Record<string, string> = { A: '757 55', B: '656 56', C: '744 47', D: '655 56', E: '747 47', F: '746 44', G: '745 57', I: '722 27', K: '556 55', L: '444 47', M: '577 55', N: '675 55', O: '755 57', P: '757 44', R: '656 55', S: '747 17', T: '722 22', U: '555 57', V: '555 52', X: '552 55', Y: '552 22', Z: '712 47', '0': '755 57', '1': '262 27', '2': '717 47', '3': '717 17', '4': '557 11', '5': '747 17', '6': '747 57', '7': '711 22', '8': '757 57', '9': '757 17', '-': '007 00', '.': '000 02', ' ': '000 00' };
/** (x, y) from the top left of the text, in the same unit as `unit`; capitals are 5 units high. */
export function text(s: string, x: number, y: number, unit: number) {
  const cx = Math.floor(x / unit), cy = Math.floor(y / unit); if (cx < 0 || cy < 0 || cy > 4) return 0;
  const ch = s[Math.floor(cx / 4)], col = cx % 4; if (!ch || col === 3) return 0;
  return (parseInt((FONT[ch] ?? FONT[' ']).replace(' ', '')[cy], 10) >> (2 - col)) & 1;
}

export interface Texel { t: Tri; p: V3; n: V3; occ: number; x: number; y: number }
/** Paint every covered texel, 2x2 supersampled, with a thin apron round each patch for filtering. */
export async function paintAtlas(atlas: Atlas, file: string, shadow: (t: Tri, p: V3, turn: number) => number, paint: (q: Texel) => C, empty = 0.12) {
  const [W, H] = atlas.size, SS = 2, buf = new Float32Array(W * H * 3), cov = new Float32Array(W * H);
  for (const t of atlas.tris) {
    const uv = t.uv.map(([a, b]) => [a * W, b * H]), D = (uv[1][0] - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (uv[1][1] - uv[0][1]); if (Math.abs(D) < 1e-9) continue;
    const x0 = Math.floor(Math.min(...uv.map((q) => q[0])) - 1), x1 = Math.ceil(Math.max(...uv.map((q) => q[0])) + 1), y0 = Math.floor(Math.min(...uv.map((q) => q[1])) - 1), y1 = Math.ceil(Math.max(...uv.map((q) => q[1])) + 1);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue; let occ = -1;
      for (let s = 0; s < SS * SS; s++) {
        const X = x + (s % SS + 0.5) / SS, Y = y + (Math.floor(s / SS) + 0.5) / SS;
        let b1 = ((X - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (Y - uv[0][1])) / D, b2 = ((uv[1][0] - uv[0][0]) * (Y - uv[0][1]) - (X - uv[0][0]) * (uv[1][1] - uv[0][1])) / D, b0 = 1 - b1 - b2, w = 1;
        if (b0 < -0.02 || b1 < -0.02 || b2 < -0.02) {
          if (Math.min(b0, b1, b2) < -1.5) continue; const c0 = cl(b0), c1 = cl(b1), c2 = cl(b2), z = c0 + c1 + c2, px = (c0 * uv[0][0] + c1 * uv[1][0] + c2 * uv[2][0]) / z, py = (c0 * uv[0][1] + c1 * uv[1][1] + c2 * uv[2][1]) / z; if (Math.hypot(px - X, py - Y) > 1.3) continue; b0 = c0 / z; b1 = c1 / z; b2 = c2 / z; w = 1e-3; }
        const p = [0, 1, 2].map((k) => t.p[0][k] * b0 + t.p[1][k] * b1 + t.p[2][k] * b2) as V3, n = [0, 1, 2].map((k) => t.nor[0][k] * b0 + t.nor[1][k] * b1 + t.nor[2][k] * b2) as V3;
        if (occ < 0) occ = shadow(t, p, h2(x, y) * 6.28);
        const c = paint({ t, p, n, occ, x: X, y: Y }), i = y * W + x; for (let k = 0; k < 3; k++) buf[i * 3 + k] += c[k] * w; cov[i] += w;
      }
    }
  }
  const out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = (H - 1 - y) * W + x; for (let k = 0; k < 3; k++) out[o * 3 + k] = Math.round(cl(cov[i] ? buf[i * 3 + k] / cov[i] : empty) * 255); }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png({ palette: true, colours: 256, dither: 0.6 }).toFile(file);
}

/** The mesh travels with its picture: packing depends on the last bit of a cosine, which differs between engines.
 *  Per corner: position int16 (1/`q` m), normal int8, uv uint16. */
export function pack(tris: Tri[], q = 4e4, map: (p: V3) => V3 = (p) => p) {
  const B = Buffer.alloc(tris.length * 3 * 13); let o = 0;
  for (const t of tris) for (let c = 0; c < 3; c++) { for (const v of map(t.p[c])) o = B.writeInt16LE(Math.round(v * q), o); for (const v of t.nor[c]) o = B.writeInt8(Math.round(v * 127), o); for (const v of t.uv[c]) o = B.writeUInt16LE(Math.round(cl(v) * 65535), o); }
  return B.toString('base64');
}
