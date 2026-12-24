/**
 * npx tsx src/weapon/bake.ts   writes public/models/pistol.png and src/weapon/pistol.baked.json (the matching mesh)
 * Run it after any change to pistolGeo.ts.
 * Works out, per texel, where on the gun it is, then lays down steel, wood and brass with contact shadow,
 * worn edges, scratches, chequering and engraving. Runs offline; the game only loads the picture.
 */
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pistolGeometry } from './pistolGeo.ts';
import { REST_POSE, PART_NAMES, type PartName } from './pistolDim.ts';
import type { V3 } from '../core/mesh.ts';
import { dot, sub, len } from '../core/mesh.ts';

const { atlas, parts } = pistolGeometry(), [W, H] = atlas.size, SS = 2; // supersampled 2x2
const h2 = (x: number, y: number, s = 0) => { const r = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return r - Math.floor(r); };
const vn = (x: number, y: number, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v; };
const fbm = (x: number, y: number, s = 0) => vn(x, y, s) * 0.5 + vn(x * 2.1, y * 2.1, s + 1) * 0.3 + vn(x * 4.3, y * 4.3, s + 2) * 0.2;
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type C = [number, number, number];
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// contact shadow: rays against the assembled gun
const toGun = (n: PartName) => { const r = REST_POSE[n], m = new THREE.Matrix4(); if (r) m.compose(new THREE.Vector3(...r.pos), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), r.rx), new THREE.Vector3(1, 1, 1)); return m; };
const bvhOf = (names: readonly PartName[]) => {
  const p: number[] = [], v = new THREE.Vector3();
  for (const n of names) { const m = toGun(n); for (const t of parts[n]) for (const q of t.p) { v.set(...q).applyMatrix4(m); p.push(v.x, v.y, v.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); return new MeshBVH(g);
};
const all = bvhOf(PART_NAMES.filter((n) => !['case', 'round', 'nextRound', 'mag'].includes(n)));
// loose parts are seen out of the gun, so they only shade themselves
const own: Partial<Record<PartName, MeshBVH>> = { mag: bvhOf(['mag']), round: bvhOf(['round']), nextRound: bvhOf(['nextRound']), case: bvhOf(['case']), barrel: bvhOf(['barrel']) };
const dirs: V3[] = []; for (let i = 0; i < 40; i++) { const r = Math.sqrt((i + 0.5) / 40), a = i * 2.39996; dirs.push([Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)]); }
const ray = new THREE.Ray(), RANGE = 0.03;
function ao(bvh: MeshBVH, p: THREE.Vector3, n: THREE.Vector3, tw: number) {
  const t = new THREE.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(), b = new THREE.Vector3().crossVectors(n, t); let s = 0;
  ray.origin.copy(p).addScaledVector(n, 0.00025);
  const ca = Math.cos(tw), sa = Math.sin(tw);
  for (const d of dirs) { const x = d[0] * ca - d[1] * sa, y = d[0] * sa + d[1] * ca; ray.direction.set(0, 0, 0).addScaledVector(t, x).addScaledVector(b, y).addScaledVector(n, d[2]); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, RANGE); s += h ? Math.min(1, h.distance / RANGE) ** 0.7 : 1; }
  return s / dirs.length;
}

// sharp outside corners, where finish rubs off
interface Edge { a: V3; b: V3; w: number }
const edges: Record<string, Edge[]> = {};
{
  const k = (p: V3) => p.map((x) => Math.round(x * 2e4)).join();
  for (const n of PART_NAMES) {
    const m = new Map<string, { t: number; a: V3; b: V3 }[]>(); edges[n] = [];
    parts[n].forEach((t, i) => { for (let q = 0; q < 3; q++) { const a = t.p[q], b = t.p[(q + 1) % 3], ka = k(a), kb = k(b), e = ka < kb ? ka + '|' + kb : kb + '|' + ka; (m.get(e) ?? m.set(e, []).get(e)!).push({ t: i, a, b }); } });
    for (const l of m.values()) if (l.length === 2) { const A = parts[n][l[0].t], B = parts[n][l[1].t], c = dot(A.n, B.n); if (c > 0.93) continue; const mid = (t: typeof A) => [0, 1, 2].map((q) => (t.p[0][q] + t.p[1][q] + t.p[2][q]) / 3) as V3; if (dot(A.n, sub(mid(B), mid(A))) < 0) edges[n].push({ a: l[0].a, b: l[0].b, w: cl((1 - c) * 1.3 + 0.2) }); }
  }
}
const segD = (p: V3, e: Edge) => { const ab = sub(e.b, e.a), t = cl(dot(sub(p, e.a), ab) / dot(ab, ab)); return len(sub(p, [e.a[0] + ab[0] * t, e.a[1] + ab[1] * t, e.a[2] + ab[2] * t])); };
const wearAt = (n: PartName, p: V3) => { let s = 0; for (const e of edges[n]) { if (Math.abs(p[2] - e.a[2]) > 0.05 && Math.abs(p[2] - e.b[2]) > 0.05) continue; const d = segD(p, e) * 1000; if (d < 3) s = Math.max(s, e.w * Math.exp(-d / 0.55)); } return s; };

// 3x5 letters for the engraving
const FONT: Record<string, string> = { A: '757 55', B: '656 56', C: '744 47', D: '655 56', E: '747 47', F: '746 44', G: '745 57', I: '722 27', L: '444 47', M: '577 55', N: '675 55', O: '755 57', P: '757 44', R: '656 55', S: '747 17', T: '722 22', V: '555 52', U: '555 57', '0': '755 57', '1': '262 27', '2': '717 47', '3': '717 17', '4': '557 11', '5': '747 17', '6': '747 57', '7': '711 22', '8': '757 57', '9': '757 17', '-': '007 00', '.': '000 02', ' ': '000 00' };
/** (x, y) in mm from the top left of the text; cap height 5 units. */
function text(s: string, x: number, y: number, unit: number) {
  const cx = Math.floor(x / unit), cy = Math.floor(y / unit); if (cx < 0 || cy < 0 || cy > 4) return 0;
  const ch = s[Math.floor(cx / 4)], col = cx % 4; if (!ch || col === 3) return 0; const g = (FONT[ch] ?? FONT[' ']).replace(' ', '');
  return (parseInt(g[cy], 10) >> (2 - col)) & 1;
}

function paint(kind: string, part: PartName, p: V3, n: V3, u: number, v: number, occ: number): C {
  // position in millimetres; f runs forward from the back of the slide
  const x = p[0] * 1000, y = p[1] * 1000, f = -p[2] * 1000, side = n[0], q = Math.abs(n[0]) > 0.5 ? y : x;
  const grain = fbm(f * 0.9, q * 0.9 + x * 0.3, 3), fine = h2(Math.round(u * W), Math.round(v * H), 9), blot = fbm(f * 0.09 + 3, q * 0.13 + side, 5);
  // long thin scratches, mostly along the travel of the slide and the holster
  let scr = 0; for (let k = 0; k < 2; k++) { const w = f * 0.05 + q * (k ? 0.9 : 2.1) + k * 17, c = h2(Math.floor(w * 2.2), Math.floor(f * 0.045 + h2(Math.floor(w * 2.2), 3) * 5), 21 + k); if (c > 0.93) scr = Math.max(scr, (c - 0.93) * 14 * (1 - Math.abs((w * 2.2 % 1 + 1) % 1 - 0.5) * 2)); }
  const wear = wearAt(part, p), rub = ss(0.22, 0.75, wear * (0.45 + 0.9 * fbm(f * 0.35, q * 0.35, 11)) + (grain - 0.5) * 0.12);
  let c: C;
  const bare: C = [0.6, 0.6, 0.59];
  const metal = (base: C, wearK = 1, scrK = 1): C => {
    let m = mix(base, base.map((z) => z * 0.62) as C, ss(0.45, 0.8, blot) * 0.7); m = m.map((z) => z * (0.82 + 0.3 * grain + 0.1 * fine)) as C;
    m = mix(m, bare, cl(rub * 0.8 * wearK)); m = mix(m, [0.42, 0.42, 0.42], cl(scr * 0.5 * scrK)); return m;
  };
  switch (kind) {
    case 'steel': case 'steelface': {
      c = metal([0.225, 0.235, 0.255]);
      const flat = Math.abs(side) > 0.8;
      if (flat && f > 66 && f < 128) { // holster wear along the flat
        c = mix(c, [0.36, 0.37, 0.38], 0.35 * ss(0.42, 0.7, fbm(f * 0.05, y * 0.25, 31)) * ss(-9, 0, y)); }
      if (flat && f > 7 && f < 37 && y < 5.2 && y > -10.5) { const g = ((f - 7) % 3) / 3; c = c.map((z) => z * (g < 0.62 ? 1.12 - g * 0.9 : 0.5 + (g - 0.62) * 2)) as C; if (g < 0.1) c = mix(c, bare, 0.35 * grain * 1.6); }
      if (side < -0.8 && f > 60 && f < 126) { // roll mark on the left flat
        const X = 123 - f, a = text('SERVICE PISTOL', X, 3.4 - y, 0.78), b = text('9MM  1979', X, -2.6 - y, 0.78); if (a || b) c = c.map((z) => z * 0.42) as C; }
      if (flat && f > 97.4 && f < 98) c = c.map((z) => z * 0.8) as C;
      if (kind === 'steelface') { const r = Math.hypot(x, y + 1); if (r < 2.1) c = [0.04, 0.04, 0.045]; else if (r < 5.2 && r > 4.6) c = c.map((z) => z * 0.5) as C; if (Math.abs(x) < 4.1 && y < -6.5) c = c.map((z) => z * 0.35) as C; }
      break;
    }
    case 'frame': {
      c = metal([0.185, 0.19, 0.2], 0.9, 0.7); // parkerised, duller than the slide
      c = c.map((z) => z * (0.9 + 0.22 * fine)) as C;
      if (Math.abs(side) < 0.5 && y < -44) { // front and back straps: lined
        const l = ((x + 40) % 1.9) / 1.9; if (Math.abs(x) < 8) c = c.map((z) => z * (l < 0.4 ? 0.62 : 1.1)) as C; }
      if (side > 0.8 && y > -18.6 && y < -12.5 && f > 78 && f < 126 && text('NO 84 20617', f - 80, -13.2 - y, 0.8)) c = c.map((z) => z * 0.4) as C;
      if (side < -0.8 && f > 82 && f < 124 && y > -18.6 && y < -12.5 && text('C 2 T', 118 - f, -13.6 - y, 0.75)) c = c.map((z) => z * 0.45) as C;
      break;
    }
    case 'steelbright': c = metal([0.27, 0.275, 0.285], 1.1); break;
    case 'grooved': { c = metal([0.24, 0.245, 0.255], 1.1); const g = ((f + 50) % 1.8) / 1.8; c = c.map((z) => z * (g < 0.45 ? 0.5 : 1.25)) as C; break; }
    case 'screw': { c = metal([0.34, 0.34, 0.34], 1.2); if (Math.abs((y + 69) * 0.8 + (f - 20.5) * 0.6) < 0.65) c = [0.05, 0.05, 0.05]; break; }
    case 'sight': c = metal([0.105, 0.108, 0.115], 0.45, 0.4); if (n[2] > 0.8) c = c.map((z) => z * 0.72) as C; break;
    case 'lume': c = [0.86, 0.9, 0.72]; break;
    case 'breech': { c = metal([0.42, 0.42, 0.42], 0.6); const r = Math.hypot(x, y); if (r < 1) c = [0.03, 0.03, 0.03]; else if (r < 5.4) c = c.map((z) => z * 1.15) as C; break; }
    case 'steelin': c = metal([0.17, 0.17, 0.175], 0.3).map((z) => z * 0.6) as C; break;
    case 'barrel': { c = metal([0.5, 0.5, 0.5], 0.7); c = c.map((z, i) => z * (0.82 + 0.25 * vn(f * 0.2, q * 3, 41)) * [1, 0.985, 0.95][i]) as C; if (f > 95) c = mix(c, [0.3, 0.27, 0.24], 0.35 * ss(100, 190, f)); if (y > 9 && f > 70 && f < 94 && text('9MM P', f - 72, x + 2.4, 0.95)) c = c.map((z) => z * 0.4) as C; break; }
    case 'supp': case 'knurl': {
      c = metal([0.135, 0.132, 0.13], 1.0, 1.5); c = mix(c, [0.2, 0.185, 0.165], 0.5 * ss(0.45, 0.75, fbm(f * 0.045, Math.atan2(y, x) * 1.6 + 9, 51))); // heat and handling
      const ring = f > 320 && f < 352 ? 0.86 : 1; c = c.map((z) => z * ring * (0.9 + 0.2 * vn(f * 2.2, 1, 61))) as C;
      if (kind === 'knurl') { const a = Math.atan2(y, x) * 15.4, s = (z: number) => ((z % 2.4) + 2.4) % 2.4 / 2.4; const g = Math.min(Math.abs(s(a + f) - 0.5), Math.abs(s(a - f) - 0.5)) * 2; c = c.map((z) => z * (0.55 + 0.95 * g)) as C; }
      if (f > 366) c = mix(c, [0.05, 0.048, 0.045], 0.65 * cl(1 - (Math.hypot(x, y) - 5) / 9)); // soot at the mouth
      break;
    }
    case 'wood': {
      const s = f + y * -0.27, g = fbm(y * 0.055 + s * 0.02, s * 0.62 + y * 0.12, 71), dk = fbm(y * 0.1, s * 1.7, 73);
      c = mix([0.38, 0.215, 0.115], [0.2, 0.105, 0.058], ss(0.3, 0.72, g)); c = c.map((z) => z * (0.8 + 0.4 * dk)) as C;
      const m = [21, -69], e = Math.hypot(f - m[0], y - m[1]); // chequered field with a plain border and a plain diamond round the screw
      const mid = 20.5 + (y + 69) * 0.27, half = y > -44 ? 13 : 19.5, inField = Math.abs(f - mid) < half && y < -40 && y > -101 && Math.abs(f - m[0]) * 1.25 + Math.abs(y - m[1]) > 9.5;
      if (inField) { const a = (f * 0.8 + y * 0.6) / 2.6, b = (f * 0.8 - y * 0.6) / 2.6, t = (z: number) => Math.abs(((z % 1) + 1) % 1 - 0.5) * 2, k = Math.min(t(a), t(b)); c = c.map((z) => z * (0.42 + 0.98 * k)) as C; const worn = ss(0.5, 0.72, fbm(f * 0.07, y * 0.07, 77)); c = mix(c, [0.34, 0.2, 0.115], worn * 0.35); }
      else c = c.map((z) => z * 1.12) as C;
      if (e < 4.6) c = c.map((z) => z * 0.5) as C;
      c = mix(c, [0.52, 0.34, 0.2], rub * 0.4);
      if (Math.abs(side) < 0.4) c = c.map((z) => z * 0.7) as C;
      break;
    }
    case 'mag': {
      const Y = y, F = f; // the magazine's own frame
      c = metal([0.2, 0.205, 0.22], 1, 1.8);
      if (Math.abs(side) > 0.7 && Math.abs(F) < 7 && Y < -24 && Y > -100) c = c.map((z) => z * 0.86) as C; // pressed rib
      break;
    }
    case 'magbase': c = metal([0.15, 0.15, 0.155], 1.2); break;
    case 'brass': c = mix([0.72, 0.53, 0.25], [0.45, 0.31, 0.15], ss(0.35, 0.75, blot + grain * 0.2)); if (part === 'case' && f > 13) c = mix(c, [0.2, 0.15, 0.1], ss(13, 19, f) * 0.6); if (f > 1.6 && f < 2.5) c = c.map((z) => z * 0.55) as C; break;
    case 'primer': { const r = Math.hypot(x, y); c = r < 2.2 ? [0.62, 0.55, 0.4] : r < 2.5 ? [0.2, 0.14, 0.08] : [0.7, 0.5, 0.25]; if (part === 'case' && r < 0.7) c = [0.15, 0.12, 0.08]; break; }
    case 'copper': c = mix([0.62, 0.36, 0.22], [0.42, 0.23, 0.14], grain); break;
    default: c = [0.03, 0.03, 0.032];
  }
  const shade = kind === 'lume' ? 1 : 0.22 + 0.78 * ss(0.05, 0.95, occ);
  return c.map((z) => z * shade * (kind === 'lume' ? 1 : 0.93 + 0.07 * n[1])) as C;
}

const buf = new Float32Array(W * H * 3), cov = new Float32Array(W * H), pos = new THREE.Vector3(), nor = new THREE.Vector3(), t0 = Date.now();
for (const t of atlas.tris) {
  const part = t.part as PartName, m = toGun(part), bvh = own[part] ?? all, uv = t.uv.map(([a, b]) => [a * W, b * H]);
  const x0 = Math.floor(Math.min(...uv.map((q) => q[0])) - 1), x1 = Math.ceil(Math.max(...uv.map((q) => q[0])) + 1), y0 = Math.floor(Math.min(...uv.map((q) => q[1])) - 1), y1 = Math.ceil(Math.max(...uv.map((q) => q[1])) + 1);
  const D = (uv[1][0] - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (uv[1][1] - uv[0][1]); if (Math.abs(D) < 1e-9) continue;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    let occ = -1;
    for (let s = 0; s < SS * SS; s++) {
      const X = x + (s % SS + 0.5) / SS, Y = y + (Math.floor(s / SS) + 0.5) / SS;
      let b1 = ((X - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (Y - uv[0][1])) / D, b2 = ((uv[1][0] - uv[0][0]) * (Y - uv[0][1]) - (X - uv[0][0]) * (uv[1][1] - uv[0][1])) / D, b0 = 1 - b1 - b2;
      const e = -0.02; let w = 1; if (b0 < e || b1 < e || b2 < e) { // a thin apron outside the triangle, for filtering
        if (Math.min(b0, b1, b2) < -1.5) continue; const c0 = cl(b0), c1 = cl(b1), c2 = cl(b2), z = c0 + c1 + c2; const px = (c0 * uv[0][0] + c1 * uv[1][0] + c2 * uv[2][0]) / z, py = (c0 * uv[0][1] + c1 * uv[1][1] + c2 * uv[2][1]) / z; if (Math.hypot(px - X, py - Y) > 1.3) continue; b0 = c0 / z; b1 = c1 / z; b2 = c2 / z; w = 1e-3; }
      const p = [0, 1, 2].map((k) => t.p[0][k] * b0 + t.p[1][k] * b1 + t.p[2][k] * b2) as V3, n = [0, 1, 2].map((k) => t.nor[0][k] * b0 + t.nor[1][k] * b1 + t.nor[2][k] * b2) as V3;
      if (occ < 0) { pos.set(...p).applyMatrix4(m); nor.set(...t.n).transformDirection(m); occ = ao(bvh, pos, nor, h2(x, y) * 6.28); }
      const c = paint(t.kind, part, p, n, X / W, Y / H, occ), i = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      for (let k = 0; k < 3; k++) buf[i * 3 + k] += c[k] * w; cov[i] += w;
    }
  }
}
const out = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = (H - 1 - y) * W + x; for (let k = 0; k < 3; k++) out[o * 3 + k] = Math.round(cl(cov[i] ? buf[i * 3 + k] / cov[i] : 0.12) * 255); }
mkdirSync('public/models', { recursive: true });
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png({ palette: true, colours: 256, dither: 0.6 }).toFile('public/models/pistol.png');
// The mesh goes with its picture: packing is sensitive to the last bit of a cosine, which differs between engines.
// per corner: position int16 (1/40 mm), normal int8, uv uint16
const packed: Record<string, Record<string, string>> = {};
for (const n of PART_NAMES) { const by = new Map<string, typeof atlas.tris>(); for (const t of parts[n]) (by.get(t.kind) ?? by.set(t.kind, []).get(t.kind)!).push(t); packed[n] = {}; for (const [k, l] of by) { const B = Buffer.alloc(l.length * 3 * 13); let o = 0; for (const t of l) for (let c = 0; c < 3; c++) { for (const v of t.p[c]) o = B.writeInt16LE(Math.round(v * 4e4), o); for (const v of t.nor[c]) o = B.writeInt8(Math.round(v * 127), o); for (const v of t.uv[c]) o = B.writeUInt16LE(Math.round(cl(v) * 65535), o); } packed[n][k] = B.toString('base64'); } }
writeFileSync('src/weapon/pistol.baked.json', JSON.stringify(packed));
const count: Record<string, number> = {}; for (const t of atlas.tris) count[t.part] = (count[t.part] ?? 0) + 1;
console.log(`${atlas.tris.length} triangles, ${atlas.charts.length} patches, ${atlas.density.toFixed(2)} px/mm, ${((Date.now() - t0) / 1000).toFixed(1)} s`, count);
