/**
 * npx tsx src/weapon/bakeHands.ts   paints public/models/hands.png: leather gloves and jacket sleeve, laid out as in hands.ts (UV).
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { UV } from './hands.ts';
const N = 512, SS = 2, out = Buffer.alloc(N * N * 3);
type C = [number, number, number];
const h2 = (x: number, y: number, s = 0) => { const r = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return r - Math.floor(r); };
const vn = (x: number, y: number, s = 0, wx = 1e9) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = (q: number) => ((q % wx) + wx) % wx; return (h2(w(i), j, s) * (1 - u) + h2(w(i + 1), j, s) * u) * (1 - v) + (h2(w(i), j + 1, s) * (1 - u) + h2(w(i + 1), j + 1, s) * u) * v; };
const fbm = (x: number, y: number, s = 0) => vn(x, y, s) * 0.5 + vn(x * 2.1, y * 2.1, s + 1) * 0.3 + vn(x * 4.3, y * 4.3, s + 2) * 0.2;
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mul = (c: C, k: number): C => [c[0] * k, c[1] * k, c[2] * k];
const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

const LEATHER: C = [0.2, 0.172, 0.15], WORN: C = [0.4, 0.34, 0.285], DARK: C = [0.075, 0.063, 0.056];
function leather(x: number, y: number, s: number): C { // x, y in mm
  const g = fbm(x * 0.55, y * 0.55, s), pore = vn(x * 1.5, y * 1.5, s + 7), big = fbm(x * 0.05, y * 0.05, s + 9);
  // hide creases: thin dark lines where two noises cross
  const v = Math.abs(fbm(x * 0.16, y * 0.09, s + 20) - 0.5), cr = 1 - ss(0, 0.03, v);
  let c = mul(mix(LEATHER, DARK, ss(0.4, 0.75, big) * 0.45), 0.8 + 0.42 * g); c = mul(c, 1 - 0.18 * ss(0.6, 0.9, pore)); return mul(c, 1 - 0.3 * cr);
}
const stitch = (c: C, d: number, along: number, dark = true): C => { // d mm from the seam line
  if (dark && Math.abs(d) < 0.75) c = mul(c, 0.42); const e = Math.abs(Math.abs(d) - 1.9); if (e < 0.55 && ((along % 3.4) + 3.4) % 3.4 < 2.1) c = mix(c, [0.45, 0.4, 0.33], 0.55); return c; };

/** a: angle round the finger (0 little-finger side, 90 back, 180 thumb side, 270 palm); v 0 root .. 1 tip */
function finger(f: number, u: number, v: number): C {
  const th = f === 4, a = ((u - 0.03) / 0.94) * 360, x = a / 360 * 62, len = th ? 118 : [111, 120, 113, 92][f], y = v * len, s = 30 + f * 13; let c = leather(x, y, s);
  const back = Math.cos((a - 90) * Math.PI / 180), J = th ? [0.42, 0.68] : [0.1, 0.47, 0.72], cv = (v - 0.02) / 0.94;
  for (const [i, j] of J.entries()) {
    const k = !th && i === 0;
    // back: stretched pale leather over the knuckle with fine wrinkles either side; front: deep folds
    if (back > 0) { c = mix(c, WORN, 0.62 * bump(cv, j, k ? 0.05 : 0.035) * ss(0.25, 0.9, back) * (0.45 + 0.8 * fbm(x * 0.5, y * 0.5, s + 40))); for (const o of [-0.06, -0.04, 0.042, 0.062]) c = mul(c, 1 - 0.4 * bump(cv + (vn(x * 0.25, i, s) - 0.5) * 0.02, j + o, 0.007) * ss(0.1, 0.8, back)); }
    else for (const o of [-0.022, 0.0, 0.026]) c = mul(c, 1 - 0.55 * bump(cv + (vn(x * 0.2, i + 5, s) - 0.5) * 0.016, j + o, 0.008) * ss(0, 0.7, -back));
  }
  // side seams, and the shadow between neighbouring fingers
  for (const e of [2, 182, 362]) c = stitch(c, (a - e) / 360 * 62, y);
  const side = Math.abs(Math.cos(a * Math.PI / 180)); c = mul(c, 1 - 0.5 * ss(0.55, 1, side) * (1 - ss(0.15, 0.75, cv)) * (th ? 0.4 : 1));
  c = mul(c, 0.9 + 0.16 * back); if (cv > 0.8) { c = mix(c, WORN, 0.3 * ss(0.82, 0.95, cv) * ss(-0.2, -0.8, back) * fbm(x, y, s)); const nail = bump(a, 90, 34) * bump(cv, 0.88, 0.06); c = mul(c, 1 + 0.18 * nail); }
  return c;
}
/** u round the hand (0 little-finger edge, .25 back, .5 thumb edge, .75 palm), v cuff to knuckles */
function palm(u: number, v: number): C {
  const a = ((u - 0.01) / 0.98), x = a * 210, y = v * 152, back = Math.cos((a - 0.25) * 2 * Math.PI), cv = (v - 0.01) / 0.97; let c = leather(x, y, 11);
  const along = ss(-0.1, 0.25, back);
  // three raised points down the back, as on a dress glove
  const w = (a - 0.25) * 4; // -1..1 across the back
  if (back > 0 && cv > 0.42) for (const p of [-0.42, 0.0, 0.42]) { const d = (w - p * (0.55 + 0.5 * cv)) * 46; c = mul(c, 1 + 0.35 * bump(d, 1.3, 1) - 0.45 * bump(d, -0.6, 0.9)); if (Math.abs(d) < 0.55 && ((y % 3.2) + 3.2) % 3.2 < 1.7) c = mix(c, WORN, 0.5); }
  if (back > 0) { c = mix(c, WORN, 0.4 * ss(0.8, 0.95, cv) * (0.5 + 0.5 * Math.cos(w * 14)) * along * fbm(x * 0.4, y * 0.4, 90)); for (const q of [-0.7, -0.22, 0.24, 0.7]) c = mul(c, 1 - 0.4 * bump(w, q, 0.07) * ss(0.84, 0.98, cv)); }
  // elastic gather at the wrist, strap with a press stud
  c = mul(c, 1 - 0.3 * bump(cv, 0.3, 0.045) * (0.5 + 0.5 * Math.sin(x * 1.3 + 2 * vn(x * 0.3, 3, 4))));
  for (const k of [0.36, 0.4, 0.445]) c = mul(c, 1 - 0.34 * bump(cv + (vn(x * 0.07, k * 40, 8) - 0.5) * 0.03, k, 0.007));
  if (back > -0.25 && cv > 0.195 && cv < 0.285 && w > -0.95) { c = mul(leather(x, y, 71), 1.16); const e = Math.min(cv - 0.195, 0.285 - cv) * 152; if (e < 0.8) c = mul(c, 0.5); else if (e < 1.9 && ((x % 3) + 3) % 3 < 1.9) c = mix(c, WORN, 0.45); const r = Math.hypot((w - 0.35) * 48, (cv - 0.24) * 152); if (r < 3.6) c = r < 2.7 ? mul([0.62, 0.58, 0.48], 0.75 + 0.5 * ss(2.7, 0, Math.hypot((w - 0.35) * 48 + 0.9, (cv - 0.24) * 152 - 0.9))) : mul(c, 0.35); }
  // palm creases
  if (back < 0) { const q = (a - 0.75) * 4; for (const [k, m, d] of [[0.72, 0.1, 0.5], [0.82, -0.06, 0.45], [0.6, 0.35, 0.35]]) c = mul(c, 1 - d * bump(cv - k - m * q + (vn(x * 0.1, k * 9, 6) - 0.5) * 0.03, 0, 0.012) * ss(0, 0.4, -back)); c = mix(c, WORN, 0.2 * fbm(x * 0.12, y * 0.12, 95) * ss(0.2, 0.9, -back)); }
  c = stitch(c, (a - 0.985) * 210, y); c = stitch(c, (cv - 0.035) * 152, x, false); if (cv < 0.02) c = mul(c, 0.5);
  return mul(c, 0.93 + 0.1 * back);
}
/** Jacket sleeve: dark olive drill. v 0 elbow .. 1 cuff */
function sleeve(u: number, v: number): C {
  const a = (u - 0.01) / 0.98, x = a * 320, y = (1 - v) * 330, X = a * 10, top = Math.cos((a - 0.25) * 2 * Math.PI); // y mm from the cuff
  // folds: diagonal, denser at the wrist
  const wr = (sx: number, sy: number, s: number) => vn(X * sx + y * 0.012, y * sy + Math.sin(a * 6.28) * 0.8, s, 10 * sx);
  const f = wr(1, 0.045, 3) * 0.6 + wr(1, 0.09, 4) * 0.4, sl = (wr(1, 0.045, 3) * 0.6 + vn(X + (y - 3) * 0.012, (y - 3) * 0.09 + Math.sin(a * 6.28) * 0.8, 4, 10) * 0.4) - f;
  let c: C = mix([0.205, 0.206, 0.152], [0.172, 0.172, 0.13], fbm(x * 0.02, y * 0.02, 50));
  c = mul(c, 0.74 + 0.5 * f + sl * 2.6); 
  c = mul(c, 0.9 + 0.1 * Math.sin((x + y) * 2.4) + 0.14 * (h2(Math.floor(x * 1.2), Math.floor(y * 1.2), 6) - 0.5)); // twill
  c = mix(c, [0.28, 0.275, 0.21], 0.3 * ss(0.55, 0.8, fbm(x * 0.06, y * 0.06, 61)) * ss(0, 1, top)); // rubbed pale
  if (y > 26 && y < 54) { // cuff band with a button tab
    c = mul(c, 1.1); for (const e of [28, 52]) { if (Math.abs(y - e) < 0.8) c = mul(c, 0.55); } for (const e of [30.5, 49.5]) if (Math.abs(y - e) < 0.6 && ((x % 3.6) + 3.6) % 3.6 < 2.2) c = mul(c, 1.35);
    const d = (a - 0.3) * 320; if (Math.abs(d) < 34 && y > 33 && y < 47) { c = mul(c, 1.12); if (Math.abs(d) > 32.6 || y < 34 || y > 46) c = mul(c, 0.5); const r = Math.hypot(d - 22, y - 40); if (r < 5.4) c = r < 4.4 ? mul([0.1, 0.1, 0.085], 1 + 0.9 * ss(4, 0, Math.hypot(d - 20.5, y - 38.5))) : mul(c, 0.45); }
  } else if (y >= 54 && y < 60) c = mul(c, 0.62 + 0.38 * ss(54, 60, y));
  if (y <= 28) c = mul(c, 0.55); { const d = (a - 0.75) * 320; if (Math.abs(d) < 0.9) c = mul(c, 0.55); else if (Math.abs(Math.abs(d) - 4) < 0.6 && ((y % 3.6) + 3.6) % 3.6 < 2.2) c = mul(c, 1.3); }
  return c;
}
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const s: C = [0, 0, 0];
  for (let q = 0; q < SS * SS; q++) {
    const u = (x + (q % SS + 0.5) / SS) / N, v = (y + (Math.floor(q / SS) + 0.5) / SS) / N; let c: C = [0.12, 0.11, 0.1];
    const F = UV.finger(0), P = UV.palm, S = UV.sleeve;
    if (v < F.h + 0.006 && u < 0.625) { const f = Math.min(4, Math.floor(u / F.w)); c = finger(f, (u - f * F.w) / F.w, cl(v / F.h)); } else if (u < P.w + 0.01 && v < P.y + P.h + 0.01) c = palm(cl((u - P.x) / P.w), cl((v - P.y) / P.h)); else if (u > S.x - 0.012) c = sleeve(cl((u - S.x) / S.w), cl((v - S.y) / S.h));
    for (let k = 0; k < 3; k++) s[k] += c[k] / (SS * SS);
  }
  for (let k = 0; k < 3; k++) out[((N - 1 - y) * N + x) * 3 + k] = Math.round(cl(s[k]) * 255);
}
mkdirSync('public/models', { recursive: true });
await sharp(out, { raw: { width: N, height: N, channels: 3 } }).png({ palette: true, colours: 256, dither: 0.7 }).toFile('public/models/hands.png'); console.log('hands.png');
