/**
 * npx tsx src/weapon/bakeHands.ts   paints public/models/hands.png: leather gloves and jacket sleeve, laid out as in hands.ts (UV);
 * and hands_<dress>.png for the clothes of DRESSES in hands.ts: bare hands in a blue overall or a tailcoat, white cotton under a waiter's jacket, black gloves under a cloak.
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

const LEATHER: C = [0.172, 0.15, 0.133], WORN: C = [0.34, 0.295, 0.25], DARK: C = [0.075, 0.063, 0.056];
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
    if (back > 0) { c = mix(c, WORN, 0.2 * bump(cv, j, k ? 0.06 : 0.045) * ss(0.25, 0.9, back) * (0.45 + 0.8 * fbm(x * 0.5, y * 0.5, s + 40))); for (const o of [-0.06, -0.04, 0.042, 0.062]) c = mul(c, 1 - 0.4 * bump(cv + (vn(x * 0.25, i, s) - 0.5) * 0.02, j + o, 0.007) * ss(0.1, 0.8, back)); }
    else for (const o of [-0.022, 0.0, 0.026]) c = mul(c, 1 - 0.55 * bump(cv + (vn(x * 0.2, i + 5, s) - 0.5) * 0.016, j + o, 0.008) * ss(0, 0.7, -back));
  }
  // side seams, and the shadow between neighbouring fingers
  for (const e of [2, 182, 362]) c = stitch(c, (a - e) / 360 * 62, y);
  const side = Math.abs(Math.cos(a * Math.PI / 180)); c = mul(c, 1 - 0.5 * ss(0.55, 1, side) * (1 - ss(0.15, 0.75, cv)) * (th ? 0.4 : 1));
  c = mul(c, 0.9 + 0.16 * back); if (cv > 0.8) { c = mix(c, WORN, 0.15 * ss(0.82, 0.95, cv) * ss(-0.2, -0.8, back) * fbm(x, y, s)); const nail = bump(a, 90, 34) * bump(cv, 0.88, 0.06); c = mul(c, 1 + 0.18 * nail); }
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
// ---------------------------------------------------------------- other clothes
const SKIN: C = [0.56, 0.41, 0.335], PINK: C = [0.6, 0.36, 0.3], PALE: C = [0.63, 0.49, 0.41], NAIL: C = [0.66, 0.49, 0.43];
/** skin of a man of forty who works with his hands; x, y in mm */
function skin(x: number, y: number, s: number): C {
  const big = fbm(x * 0.06, y * 0.06, s + 9), g = vn(x * 1.1, y * 1.1, s + 3); let c = mix(SKIN, PINK, 0.3 * ss(0.45, 0.75, big)); c = mix(c, PALE, 0.25 * ss(0.5, 0.2, big)); c = mul(c, 0.94 + 0.1 * g);
  const v = Math.abs(fbm(x * 0.7, y * 0.4, s + 20) - 0.5); return mul(c, 1 - 0.09 * (1 - ss(0, 0.05, v)));
}
function bareFinger(f: number, u: number, v: number): C {
  const th = f === 4, a = ((u - 0.03) / 0.94) * 360, x = a / 360 * 62, len = th ? 118 : [111, 120, 113, 92][f], y = v * len, s = 30 + f * 13, back = Math.cos((a - 90) * D), J = th ? [0.42, 0.68] : [0.1, 0.47, 0.72], cv = (v - 0.02) / 0.94; let c = mix(skin(x, y, s), PALE, 0.35 * ss(0, -0.8, back));
  for (const [i, j] of J.entries()) {
    const k = !th && i === 0;
    if (back > 0) { c = mix(c, PINK, 0.5 * bump(cv, j, k ? 0.07 : 0.05) * ss(0.2, 0.9, back)); if (!k) for (const o of [-0.026, -0.013, 0, 0.012, 0.027]) c = mul(c, 1 - 0.22 * bump(cv + (vn(x * 0.35, i + o * 90, s) - 0.5) * 0.012, j + o * (1.25 - Math.abs(Math.sin((a - 90) * D)) * 0.9), 0.0045) * ss(0.3, 0.85, back)); }
    else for (const o of [-0.012, 0.011]) c = mul(c, 1 - 0.36 * bump(cv + (vn(x * 0.2, i + 5, s) - 0.5) * 0.012, j + o, 0.006) * ss(0, 0.6, -back));
  }
  const side = Math.abs(Math.cos(a * D)); c = mul(c, 1 - 0.4 * ss(0.6, 1, side) * (1 - ss(0.1, 0.6, cv)) * (th ? 0.4 : 1)); c = mix(c, PINK, 0.35 * ss(0.84, 0.95, cv) * ss(0.3, -0.5, back));
  // the nail: a plate with a pale moon and a free edge, a shadow where the skin folds over it
  const n = (a - 90) / 48, m = (cv - 0.885) / 0.072, e = Math.max(Math.abs(n), Math.abs(m) ** 1.6 * 0.3 + Math.abs(n) * 0.72, Math.abs(m)); if (e < 1.16) { if (e < 1) { c = mul(NAIL, 0.95 + 0.12 * bump(n, -0.2, 0.35)); if (m < -0.62) c = mix(c, [0.74, 0.62, 0.56], 0.6); if (m > 0.78) c = [0.74, 0.68, 0.6]; } else c = mul(c, 0.72); }
  return mul(c, 0.93 + 0.09 * back);
}
function barePalm(u: number, v: number): C {
  const a = (u - 0.01) / 0.98, x = a * 210, y = v * 152, back = Math.cos((a - 0.25) * 2 * Math.PI), cv = (v - 0.01) / 0.97, w = (a - 0.25) * 4; let c = mix(skin(x, y, 11), PALE, 0.4 * ss(0, -0.6, back));
  if (back > 0) {
    c = mix(c, PINK, 0.5 * ss(0.84, 0.97, cv) * (0.5 + 0.5 * Math.cos(w * 13)) * ss(0, 0.4, back)); for (const q of [-0.7, -0.22, 0.24, 0.7]) c = mul(c, 1 - 0.24 * bump(w, q, 0.08) * ss(0.82, 0.98, cv)); // hollows between the knuckles
    for (const q of [-0.46, 0, 0.46]) { const d = w - q * (0.35 + 0.65 * cv); c = mul(c, 1 + 0.07 * bump(d, 0, 0.05) * ss(0.45, 0.7, cv) - 0.07 * bump(d, 0.1, 0.05) * ss(0.45, 0.7, cv)); } // sinews
    for (const [q, b] of [[-0.25, 0.3], [0.2, -0.35], [0.55, 0.15]]) { const d = w - q - b * (cv - 0.6) + (vn(cv * 7, q * 9, 5) - 0.5) * 0.22; c = mix(c, [0.4, 0.37, 0.36], 0.22 * bump(d, 0, 0.035) * ss(0.25, 0.5, cv) * ss(0.98, 0.8, cv)); } // veins
    const hair = vn(x * 1.6, y * 0.28 + x * 0.1, 77); c = mul(c, 1 - 0.16 * ss(0.78, 0.92, hair) * ss(0.1, -0.7, w * 0.8) * ss(0.8, 0.4, cv));
  } else for (const [k, m, d] of [[0.72, 0.1, 0.36], [0.82, -0.06, 0.32], [0.6, 0.35, 0.26]]) c = mul(c, 1 - d * bump(cv - k - m * (a - 0.75) * 4 + (vn(x * 0.1, k * 9, 6) - 0.5) * 0.03, 0, 0.009) * ss(0, 0.4, -back));
  for (const k of [0.315, 0.345]) c = mul(c, 1 - (back > 0 ? 0.1 : 0.3) * bump(cv + (vn(x * 0.07, k * 40, 8) - 0.5) * 0.02, k, 0.006)); return mul(c, 0.93 + 0.08 * back);
}
/** the painted glove in another colour: `k` how much of its wear and folds stays */
const dyed = (c: C, to: C, k: number, floor = 0): C => { const g = (c[0] * 0.4 + c[1] * 0.4 + c[2] * 0.2) / 0.17; return mul(to, Math.max(floor, 1 + (Math.min(g, 1.9) - 1) * k)); };
interface Cloth { base: C; rough: number; fold: number; /** white shirt cuff this many mm long before the sleeve */ shirt?: number; band?: boolean; button?: C }
function coat(u: number, v: number, o: Cloth): C {
  const a = (u - 0.01) / 0.98, x = a * 320, y = (1 - v) * 330, X = a * 10, shirt = !!o.shirt && y < 27 + o.shirt, wr = (sx: number, sy: number, s: number, q = y) => vn(X * sx + q * 0.012, q * sy + Math.sin(a * 6.28) * 0.8, s, 10 * sx), at = (q: number) => wr(1, 0.045, 3, q) * 0.6 + wr(1, 0.09, 4, q) * 0.4, f = at(y), sl = f - at(y - 3);
  let c: C = shirt ? [0.8, 0.795, 0.77] : mul(o.base, 0.94 + 0.12 * fbm(x * 0.02, y * 0.02, 50)); c = shirt ? mul(c, 0.93 + 0.08 * f) : mul(c, 1 - o.fold / 2 + o.fold * f - sl * o.fold * 5); c = mul(c, 1 + (shirt ? 0.03 : o.rough) * (h2(Math.floor(x * 1.2), Math.floor(y * 1.2), 6) - 0.5) + (shirt ? 0 : o.rough * 0.4) * Math.sin((x + y) * 2.4));
  if (shirt) { if (Math.abs(y - 31) < 0.5) c = mul(c, 0.8); const d = (a - 0.62) * 320, r = Math.hypot(d, y - 36); if (r < 3.4) c = r < 2.6 ? mul([0.72, 0.6, 0.32], 0.6 + 0.8 * ss(2.6, 0, Math.hypot(d + 0.8, y - 35.2))) : mul(c, 0.6); c = mul(c, 1 - 0.55 * ss(27 + o.shirt! - 3.5, 27 + o.shirt!, y)); /* the coat's shadow on the shirt */ }
  else { const y0 = 27 + (o.shirt ?? 0), e = y - y0; if (e < 1.6) c = mul(c, 1.25); if (Math.abs(e - 2.4) < 0.5) c = mul(c, 0.7);
    if (o.band) { for (const q of [28, 52]) if (Math.abs(y - q) < 0.8) c = mul(c, 0.6); for (const q of [30.5, 49.5]) if (Math.abs(y - q) < 0.6 && ((x % 3.6) + 3.6) % 3.6 < 2.2) c = mul(c, 1.25); if (y > 54 && y < 60) c = mul(c, 0.65 + 0.35 * ss(54, 60, y)); }
    if (o.button) for (const k of o.band ? [40] : [12, 26, 40]) { const d = (a - 0.6) * 320, r = Math.hypot(d, (o.band ? y : e) - k); if (r < 5.6) c = r < 4.6 ? mul(o.button, 0.8 + 0.8 * ss(4.4, 0, Math.hypot(d + 1.4, (o.band ? y : e) - k + 1.4))) : mul(c, 0.5); }
    const d = (a - 0.75) * 320; if (Math.abs(d) < 0.9) c = mul(c, 0.7); }
  if (y <= 28) c = mul(c, 0.55); return c;
}
const D = Math.PI / 180; interface Look { finger: typeof finger; palm: typeof palm; sleeve: typeof sleeve }
const glove = (to: C, k: number, floor = 0) => ({ finger: (f: number, u: number, v: number) => dyed(finger(f, u, v), to, k, floor), palm: (u: number, v: number) => dyed(palm(u, v), to, k, floor) });
const LOOKS: Record<string, Look> = {
  '': { finger, palm, sleeve },
  _overall: { finger: bareFinger, palm: barePalm, sleeve: (u, v) => coat(u, v, { base: [0.15, 0.21, 0.34], rough: 0.16, fold: 0.6, band: true, button: [0.12, 0.13, 0.16] }) },
  _tails: { finger: bareFinger, palm: barePalm, sleeve: (u, v) => coat(u, v, { base: [0.062, 0.062, 0.07], rough: 0.1, fold: 0.75, shirt: 16, button: [0.07, 0.07, 0.075] }) },
  _waiter: { ...glove([0.72, 0.715, 0.69], 0.3, 0.62), sleeve: (u, v) => coat(u, v, { base: [0.7, 0.69, 0.655], rough: 0.05, fold: 0.34, shirt: 9, button: [0.62, 0.5, 0.26] }) },
  _cloak: { ...glove([0.075, 0.072, 0.072], 0.85), sleeve: (u, v) => coat(u, v, { base: [0.05, 0.05, 0.056], rough: 0.14, fold: 0.95 }) },
};
mkdirSync('public/models', { recursive: true });
for (const [name, L] of Object.entries(LOOKS)) {
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const s: C = [0, 0, 0];
  for (let q = 0; q < SS * SS; q++) {
    const u = (x + (q % SS + 0.5) / SS) / N, v = (y + (Math.floor(q / SS) + 0.5) / SS) / N; let c: C = [0.12, 0.11, 0.1];
    const F = UV.finger(0), P = UV.palm, S = UV.sleeve;
    if (v < F.h + 0.006 && u < 0.625) { const f = Math.min(4, Math.floor(u / F.w)); c = L.finger(f, (u - f * F.w) / F.w, cl(v / F.h)); } else if (u < P.w + 0.01 && v < P.y + P.h + 0.01) c = L.palm(cl((u - P.x) / P.w), cl((v - P.y) / P.h)); else if (u > S.x - 0.012) c = L.sleeve(cl((u - S.x) / S.w), cl((v - S.y) / S.h));
    for (let k = 0; k < 3; k++) s[k] += c[k] / (SS * SS);
  }
  for (let k = 0; k < 3; k++) out[((N - 1 - y) * N + x) * 3 + k] = Math.round(cl(s[k]) * 255);
}
await sharp(out, { raw: { width: N, height: N, channels: 3 } }).png({ palette: true, colours: 256, dither: 0.7 }).toFile(`public/models/hands${name}.png`); console.log(`hands${name}.png`);
}
