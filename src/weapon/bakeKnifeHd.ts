/**
 * KTX=<path of ktx> npx tsx src/weapon/bakeKnifeHd.ts [folder]   writes knife.bin and knife_{map,normal,orm}.ktx2 to public/hd/weapon (or, as png and bin, to a folder)
 * The realistic knife: the fine mesh of knifeGeo.ts and three painted maps. Sheet of 2048 x 1024, from the bottom: guard and nut, the two flats of the blade, its four honed edges, the handle unrolled.
 * Conventions as in weapon.json: v up, normal in two channels (X in red, Y in alpha), orm = occlusion, roughness, metal. Needs ktx 4.4.2 (Khronos).
 */
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import type { V3 } from '../core/mesh.ts';
import { knifeGeometry } from './knifeGeo.ts';
import { BLADE, GUARD, HANDLE, PROFILE, RINGS, SWELL, curveAt } from './knifeDim.ts';
import { unwrap, type Tri } from './unwrap.ts';
import { bvhOf, cl, edgeWear, fbm, h2, mix, mul, occlusion, ss, vn, type C } from './bakeKit.ts';

const W = 2048, H = 1024, t0 = Date.now(), out = process.argv[2], say = (s: string) => console.log(s, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
const LOW = 112, FACE = 238, EDGE = 14, PAD = 8, quarter = (l: Tri[], s: number) => { for (const t of l) for (const v of [...t.p, t.n]) { const x = v[0]; v[0] = -v[1] * s; v[1] = x * s; } };
const small = knifeGeometry(true, [W, LOW], ['guard', 'nut']).tris, steel = knifeGeometry(true, [W, H], ['blade']).tris, grip = knifeGeometry(true, [W, H], ['handle']).tris, tris: Tri[] = [...small, ...steel, ...grip];
quarter(small, 1); unwrap(small.map((t) => ((t.chart = -1), t)), [W, LOW], () => 1, 50, 6); quarter(small, -1); for (const t of small) t.uv = t.uv.map(([u, v]) => [u, v * LOW / H]); // lying down they fit better
for (const t of steel) { // flats and edges straight along the sheet; the end faces, which nobody sees, hide in a corner
  const s = [0, 1, 2].map((k) => t.p[0][k] + t.p[1][k] + t.p[2][k]), sx = s[0] > 0 ? 1 : -1, sy = s[1] > 0 ? 1 : -1, end = Math.abs(t.n[2]) > 0.9;
  t.uv = t.p.map((p) => { const f = -p[2] * 1000, y = p[1] * 1000, u = (6 + (W - 12) * (end ? 0 : f / BLADE)) / W, w = curveAt(PROFILE, f, 1), e = Math.max(0.01, Math.min(1.15, w * 0.32)); if (t.kind === 'blade') return [end ? (6 + y / 20) / W : u, (LOW + PAD + FACE / 2 + (sx > 0 ? 0 : FACE + PAD) + sx * y / 21 * FACE) / H]; return [u, (LOW + 2 * (FACE + PAD) + PAD + ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0)) * (EDGE + PAD) + cl((w - Math.abs(y)) / e) * EDGE) / H]; }) as [number, number][];
}
const TOP = LOW + 2 * (FACE + PAD) + PAD + 4 * (EDGE + PAD) + 2;
// the handle unrolled: along its rings as the finger would feel them (length over the bumps), round it by angle
const fs = [...new Set(grip.flatMap((t) => t.p.map((p) => Math.round(p[2] * 1e7))))].sort((a, b) => b - a), rad = new Map<number, number>(); for (const t of grip) for (const p of t.p) { const k = Math.round(p[2] * 1e7), r = Math.hypot(p[0], p[1]) * 1000; rad.set(k, Math.max(rad.get(k) ?? 0, r)); }
const along = new Map<number, number>(); let run = 0; fs.forEach((z, i) => { if (i) run += Math.hypot((z - fs[i - 1]) / 1e4, rad.get(z)! - rad.get(fs[i - 1])!); along.set(z, run); });
for (const t of grip) { const a = t.p.map((p) => Math.atan2(p[1], p[0]) / (Math.PI * 2)), m = a[0]; t.uv = t.p.map((p, i) => { let v = a[i]; while (v - m > 0.5) v--; while (v - m < -0.5) v++; return [0.004 + 0.992 * along.get(Math.round(p[2] * 1e7))! / run, v] as [number, number]; }); const lo = Math.min(...t.uv.map((q) => q[1])), s = lo < 0 - 1e-6 ? 1 : 0; t.uv = t.uv.map(([u, v]) => [u, (TOP + (H - TOP - 5) * (v + s)) / H]); }
say(`${tris.length} triangles`);

// ---------------------------------------------------------------- what is seen at a point. h: height in millimetres
interface Look { c: C; r: number; m: number }
const BARE: C = [0.62, 0.615, 0.6], pitch = (-HANDLE - GUARD - 3) / RINGS, ringAt = (f: number) => (((-GUARD - 1.4 - f) / pitch) % 1 + 1) % 1;
/** A few long hair scratches, mostly along the blade, as from pushing it into the sheath. */
const scr = (f: number, y: number, s: number, slope: number, n: number) => { const w = (y + f * slope) * n, i = Math.floor(w), a = h2(i, s), b = h2(i, s + 5); return a > 0.8 ? (1 - Math.min(1, Math.abs(w - i - 0.5) * 5)) * ss(0, 0.06, Math.sin(f * 0.045 * (0.5 + b) + b * 40) - 0.35) * (a - 0.8) * 5 : 0; };
/** Noise that closes round the handle. */
const rn = (g: (x: number, y: number, s: number) => number, x: number, a: number, k: number, s: number) => { const t = (a + Math.PI) / (Math.PI * 2); return g(x, a * k, s) * (1 - t) + g(x, (a - Math.PI * 2) * k, s) * t; };
const ground = (f: number, y: number) => vn(f * 7 + y * 1.1, y * 0.18, 41) * 0.6 + vn(f * 15 + y * 2.4, y * 0.3, 43) * 0.4; // marks of the wheel, across the blade
function height(k: string, p: V3): number {
  const x = p[0] * 1000, y = p[1] * 1000, f = -p[2] * 1000, sd = Math.sign(x) * 9;
  if (k === 'blade') return ground(f, y + sd) * 0.0055 - 0.006 * (scr(f, y, 3 + sd, 0.012, 3.1) + scr(f, y, 7 + sd, -0.02, 2.3)) + 0.004 * fbm(f * 0.12, y * 0.12, 9);
  if (k === 'edge') return vn(f * 9 + y * 3, y * 0.4, 47) * 0.006 - 0.02 * ss(0.8, 0.95, vn(f * 0.9, 3 + Math.sign(y), 49)) * vn(f * 5, y * 3, 50);
  if (k === 'guard') return fbm(x * 1.6, y * 1.6, 13) * 0.012 + vn(x * 0.4 + f, y * 6, 15) * 0.005 - (arrow(x, y, f) ? 0.09 : 0);
  if (k === 'nut') return vn(Math.hypot(x, y) * 6, f * 3, 17) * 0.01;
  const a = Math.atan2(y, x), seam = Math.min(Math.abs(a - Math.PI / 2), Math.abs(a + Math.PI / 2)) * 7; // cast in two halves: the parting line was dressed down, not quite away
  return rn(fbm, f * 1.3, a, 9, 19) * 0.035 + rn(vn, f * 3, a, 24, 21) * 0.016 + 0.07 * Math.exp(-((seam / 0.35) ** 2)) - 0.1 * ss(0.7, 0.85, rn(vn, f * 1.1, a, 9, 23)) * rn(vn, f * 2, a, 14, 25);
}
/** Broad arrow and a store number, struck by hand into the front of the guard. */
const bar = (x: number, y: number, a: [number, number], b: [number, number], w: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = cl(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < w; };
const arrow = (x: number, y: number, f: number) => f > -0.4 && (bar(x, y, [0, 15.4], [0, 18.6], 0.2) || bar(x, y, [0, 18.6], [-1.1, 16.4], 0.2) || bar(x, y, [0, 18.6], [1.1, 16.4], 0.2));
function look(k: string, p: V3, n: V3, occ: number, wear: number): Look {
  const x = p[0] * 1000, y = p[1] * 1000, f = -p[2] * 1000, sd = Math.sign(x) * 9, a = Math.atan2(y, x), out = Math.hypot(x, y);
  if (k === 'blade' || k === 'edge') {
    const w = Math.max(0.3, curveAt(PROFILE, f, 1)), u = Math.abs(y) / w, g = ground(f, y + sd), big = fbm(f * 0.028 + sd, y * 0.1, 5), s = Math.max(scr(f, y, 3 + sd, 0.012, 3.1), scr(f, y, 7 + sd, -0.02, 2.3), 0.7 * scr(f, y, 11 + sd, 0.05, 1.7));
    let c: C = mix([0.232, 0.238, 0.262], [0.175, 0.178, 0.19], ss(0.3, 0.7, big)), r = 0.34 + 0.1 * fbm(f * 0.2, y * 0.5, 27) + 0.07 * g; c = mul(c, 0.93 + 0.12 * g);
    // thinned blueing: grey first where the mouth of the sheath rubs, towards the point and either side of the ridge
    const thin = cl(0.75 * ss(0.5, 0.78, fbm(f * 0.045, y * 0.34 + sd, 31)) + 0.55 * ss(BLADE - 60, BLADE - 4, f) * (0.5 + 0.7 * fbm(f * 0.15, y * 0.8, 33)) + 0.35 * ss(0.62, 1, u) * fbm(f * 0.09, y, 35)); c = mix(c, [0.4, 0.398, 0.39], thin * 0.62); r = mix1(r, 0.3, thin * 0.5);
    const rub = cl(ss(0.3, 0.85, wear * (0.55 + 0.8 * fbm(f * 0.22, y * 0.7, 11))) + ss(0.5, 0, Math.abs(y)) * (0.35 + 0.65 * fbm(f * 0.12, 1, 37)) + s * 0.75); c = mix(c, BARE, rub * 0.85); r = mix1(r, 0.24, rub * 0.6);
    if (k === 'edge') { const e = 0.86 + 0.14 * fbm(f * 0.3, y, 39); c = mix(c, [0.74, 0.735, 0.72], e); r = 0.2 + 0.12 * vn(f * 9 + y * 3, y * 0.4, 47); }
    const spot = ss(0.5, 0.78, fbm(f * 0.83 + y * 0.55 + sd, y * 0.83 - f * 0.55, 51) * 0.6 + fbm(f * 2.1 - y * 1.7, y * 2.1 + f * 1.7 + sd, 52) * 0.4) * ss(0.45, 0.75, fbm(f * 0.05, y * 0.1 + sd, 53)) * ss(70, 5, f); c = mix(c, [0.2, 0.135, 0.09], spot * 0.7); r = mix1(r, 0.62, spot); // a little old rust near the guard, where the oil never reaches
    const smear = fbm(f * 0.06, y * 0.2 + 5, 55); return { c, r: cl(r + 0.1 * (smear - 0.5), 0.14, 0.8), m: 1 - spot * 0.8 };
  }
  if (k === 'handle') {
    const u = ringAt(f), crest = 1 - Math.abs(u - 0.5) * 2, hand = 0.35 + 0.65 * ss(curveAt(SWELL, f, 1) - 2, curveAt(SWELL, f, 1), out); let c: C = mul([0.15, 0.149, 0.149], 0.85 + 0.3 * rn(fbm, f * 0.9, a, 6, 57)), r = 0.54 + 0.16 * rn(fbm, f * 0.5, a, 4, 59), m = 0.3;
    const top = ss(0.35, 1, crest), polish = top * hand * ss(0.25, 0.7, rn(fbm, f * 0.035 + 3, a, 0.9, 61)), bare = ss(0.5, 1.05, polish * (0.45 + 1.0 * rn(fbm, f * 0.7, a, 5, 65)) + 0.25 * top * rn(vn, f * 5, a, 30, 66)); // the black goes first where palm and fingers sit
    c = mix(c, [0.26, 0.255, 0.245], polish * 0.42); r = mix1(r, 0.38, polish); c = mix(c, [0.5, 0.48, 0.44], bare * 0.8); m = mix1(m, 1, bare); r = mix1(r, 0.34, bare); c = mul(c, 0.7 + 0.3 * ss(0, 0.45, crest)); // grease and dust in the grooves
    return { c, r: cl(r + 0.2 * (1 - ss(0, 0.4, crest))), m };
  }
  const g = fbm(x * 0.7 + f, y * 0.7, 67), nut = k === 'nut'; let c: C = mul([0.21, 0.212, 0.222], 0.85 + 0.3 * g), r = 0.42 + 0.18 * g, m = 0.85; const rub = cl(ss(0.22, 0.75, wear * (0.5 + 0.9 * fbm(x * 0.5 + f, y * 0.5, 13)))), dull = ss(0.5, 0.8, fbm(x * 0.12 + 4, y * 0.12, 69)) * 0.5;
  c = mix(c, [0.36, 0.36, 0.355], dull); c = mix(c, nut ? [0.68, 0.56, 0.34] : BARE, rub * 0.85 + (nut ? 0.2 * g : 0)); r = mix1(r, 0.28, rub * 0.7); m = mix1(m, 1, rub); if (arrow(x, y, f)) c = mul(c, 0.45);
  return { c: mul(c, 0.7 + 0.3 * ss(0.1, 0.8, occ)), r: cl(r), m };
}
const mix1 = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- painting
const bvh = bvhOf(tris), parts = [...new Set(tris.map((t) => t.part))], wearOf = Object.fromEntries(parts.map((n) => [n, n === 'handle' ? () => 0 : edgeWear(tris.filter((t) => t.part === n), n === 'blade' ? 0.35 : 0.6)])) as Record<string, (p: V3) => number>;
const col = new Float32Array(W * H * 3), nrm = new Float32Array(W * H * 2), orm = new Float32Array(W * H * 3), cov = new Uint8Array(W * H), P = new THREE.Vector3(), N = new THREE.Vector3();
for (const t of tris) {
  const uv = t.uv.map(([a, b]) => [a * W, b * H]), D = (uv[1][0] - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (uv[1][1] - uv[0][1]); if (Math.abs(D) < 1e-9) continue;
  // how far one texel goes on the metal, both ways
  const d1 = [0, 1, 2].map((k) => t.p[1][k] - t.p[0][k]), d2 = [0, 1, 2].map((k) => t.p[2][k] - t.p[0][k]), a1 = uv[1][0] - uv[0][0], b1 = uv[1][1] - uv[0][1], a2 = uv[2][0] - uv[0][0], b2 = uv[2][1] - uv[0][1], du = d1.map((v, k) => (v * b2 - d2[k] * b1) / D), dv = d1.map((v, k) => (d2[k] * a1 - v * a2) / D), lu = Math.hypot(...du) * 1000, lv = Math.hypot(...dv) * 1000;
  const x0 = Math.max(0, Math.floor(Math.min(...uv.map((q) => q[0])) - 1)), x1 = Math.min(W, Math.ceil(Math.max(...uv.map((q) => q[0])) + 1)), y0 = Math.max(0, Math.floor(Math.min(...uv.map((q) => q[1])) - 1)), y1 = Math.min(H, Math.ceil(Math.max(...uv.map((q) => q[1])) + 1)); let occ = -1, seen = -9;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const w1 = ((x + 0.5 - uv[0][0]) * b2 - a2 * (y + 0.5 - uv[0][1])) / D, w2 = (a1 * (y + 0.5 - uv[0][1]) - (x + 0.5 - uv[0][0]) * b1) / D, w0 = 1 - w1 - w2, i = y * W + x, inside = Math.min(w0, w1, w2) >= -0.001; if (!inside && (Math.min(w0, w1, w2) < -0.6 || cov[i])) continue; if (inside && cov[i] === 2) continue;
    const c = [cl(w0), cl(w1), cl(w2)], z = c[0] + c[1] + c[2], b = c.map((q) => q / z); if (!inside) { const px = b[0] * uv[0][0] + b[1] * uv[1][0] + b[2] * uv[2][0], py = b[0] * uv[0][1] + b[1] * uv[1][1] + b[2] * uv[2][1]; if (Math.hypot(px - x - 0.5, py - y - 0.5) > 1.2) continue; }
    const p = [0, 1, 2].map((k) => t.p[0][k] * b[0] + t.p[1][k] * b[1] + t.p[2][k] * b[2]) as V3, n = [0, 1, 2].map((k) => t.nor[0][k] * b[0] + t.nor[1][k] * b[1] + t.nor[2][k] * b[2]) as V3, cell = (x >> 2) + (y >> 2) * W; if (cell !== seen) { seen = cell; occ = occlusion(bvh, P.set(...p), N.set(...n).normalize(), h2(x, y) * 6.28, 0.018); }
    const wear = wearOf[t.part](p); let r = 0, m = 0, C0 = 0, C1 = 0, C2 = 0; for (const [ou, ov] of [[-0.25, -0.25], [0.25, 0.25]]) { const q = look(t.kind, [0, 1, 2].map((k) => p[k] + du[k] * ou + dv[k] * ov) as V3, n, occ, wear); C0 += q.c[0] / 2; C1 += q.c[1] / 2; C2 += q.c[2] / 2; r += q.r / 2; m += q.m / 2; }
    const hh = (su: number, sv: number) => height(t.kind, [0, 1, 2].map((k) => p[k] + du[k] * su + dv[k] * sv) as V3), gx = -(hh(0.7, 0) - hh(-0.7, 0)) / (1.4 * lu), gy = -(hh(0, 0.7) - hh(0, -0.7)) / (1.4 * lv), l = Math.hypot(gx, gy, 1);
    col[i * 3] = C0; col[i * 3 + 1] = C1; col[i * 3 + 2] = C2; nrm[i * 2] = gx / l; nrm[i * 2 + 1] = gy / l; orm[i * 3] = 0.12 + 0.88 * ss(0.02, 0.96, occ); orm[i * 3 + 1] = r; orm[i * 3 + 2] = m; cov[i] = inside ? 2 : 1;
  }
}
say('painted');
// bleed over the borders, so that the small levels of the maps do not pick up the background
let edge: number[] = []; for (let i = 0; i < W * H; i++) if (!cov[i]) edge.push(i);
for (let k = 0; k < 14 && edge.length; k++) { const next: number[] = [], set: [number, number][] = []; for (const i of edge) { const x = i % W, y = (i / W) | 0; let j = -1; if (x > 0 && cov[i - 1]) j = i - 1; else if (x < W - 1 && cov[i + 1]) j = i + 1; else if (y > 0 && cov[i - W]) j = i - W; else if (y < H - 1 && cov[i + W]) j = i + W; if (j < 0) next.push(i); else set.push([i, j]); } for (const [i, j] of set) { for (let q = 0; q < 3; q++) { col[i * 3 + q] = col[j * 3 + q]; orm[i * 3 + q] = orm[j * 3 + q]; } nrm[i * 2] = nrm[j * 2]; nrm[i * 2 + 1] = nrm[j * 2 + 1]; cov[i] = 1; } edge = next; }
for (const i of edge) { col.fill(0.2, i * 3, i * 3 + 3); orm[i * 3] = orm[i * 3 + 2] = 1; orm[i * 3 + 1] = 0.4; }

const dir = out ?? mkdtempSync(tmpdir() + '/knife-'), live = 'public/hd/weapon', img = async (name: string, at: (i: number, k: number) => number) => { const b = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) b[i * 3 + k] = Math.round(cl(at(i, k)) * 255); await sharp(b, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 3 }).toFile(`${dir}/${name}.png`); };
await img('knife_map', (i, k) => col[i * 3 + k]); await img('knife_orm', (i, k) => orm[i * 3 + k]); await img('knife_normal', (i, k) => (k < 2 ? nrm[i * 2 + k] : Math.sqrt(Math.max(0, 1 - nrm[i * 2] ** 2 - nrm[i * 2 + 1] ** 2))) * 0.5 + 0.5); // row 0 is v = 0, as the other sheets

// mesh: numbers of corners and indices, then position int16 (1/180000 m), uv uint16, normal int8 x 4 and the indices
const seen = new Map<string, number>(), pos: number[] = [], uvs: number[] = [], nor: number[] = [], ix: number[] = [];
for (const t of tris) for (let c = 0; c < 3; c++) { const a = t.p[c].map((v) => Math.round(v * 18e4)), n = t.nor[c].map((v) => Math.round(v * 127)), u = t.uv[c].map((v) => Math.round(cl(v) * 65535)), k = [...a, ...n, ...u].join(); let i = seen.get(k); if (i === undefined) { seen.set(k, (i = seen.size)); pos.push(...a); nor.push(...n, 0); uvs.push(...u); } ix.push(i); }
const nv = seen.size, buf = Buffer.concat([Buffer.from(Uint32Array.of(nv, ix.length).buffer), Buffer.from(Uint16Array.from(uvs).buffer), Buffer.from(Int8Array.from(nor).buffer), Buffer.from(Int16Array.from(pos).buffer), Buffer.from(Uint16Array.from(ix).buffer)]); if (nv > 65535) throw new Error('too many corners');
const to = out ?? live; writeFileSync(`${to}/knife.bin`, buf); console.log(`${nv} corners, ${(buf.length / 1024).toFixed(0)} KB`);
if (!out) {
  const uastc = ['--encode', 'uastc', '--uastc-quality', '1', '--uastc-rdo', '--uastc-rdo-l', '3', '--uastc-rdo-d', '32768', '--zstd', '19'], lz = ['--encode', 'basis-lz', '--clevel', '2', '--qlevel', '255', '--no-endpoint-rdo', '--no-selector-rdo'];
  for (const [n, fmt, tf, a] of [['map', '_SRGB', 'srgb', uastc], ['normal', '_UNORM', 'linear', [...lz, '--normal-mode', '--normalize']], ['orm', '_UNORM', 'linear', lz]] as const) { execFileSync(process.env.KTX ?? 'ktx', ['create', '--format', 'R8G8B8' + fmt, '--assign-tf', tf, '--assign-primaries', 'bt709', '--generate-mipmap', '--threads', '3', ...a, `${dir}/knife_${n}.png`, `${live}/knife_${n}.ktx2`]); console.log(n, (statSync(`${live}/knife_${n}.ktx2`).size / 1024).toFixed(0), 'KB'); }
  rmSync(dir, { recursive: true });
}
say('done');
