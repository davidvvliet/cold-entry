/**
 * npx tsx src/weapon/bakeShotgun.ts   writes public/models/ferrant.png and src/weapon/ferrant.baked.json
 * Paint for the Ferrant 12 of shotgunGeo.ts: a receiver in satin nickel gone bright on its edges and yellow in its corners, barrel and tube the same, oiled walnut with cut chequering, the silencer brushed lengthwise, a touch warmer, with a faint band of heat behind its collar.
 */
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import type { V2, V3 } from '../core/mesh.ts';
import { FERRANT, FRAME, shotgunGeometry } from './shotgunGeo.ts';
import { bvhOf, cl, edgeWear, fbm, h2, mix, mul, occlusion, pack, paintAtlas, ss, text, vn, type C } from './bakeKit.ts';

const { atlas, parts } = shotgunGeometry(), t0 = Date.now(), rep = (z: number, p: number) => ((z % p) + p) % p / p;
const seg = (f: number, y: number, a: V2, b: V2) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = cl(((f - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(f - a[0] - dx * t, y - a[1] - dy * t); };
const BASE: Record<string, { c: C; metal?: boolean; wear: number; bare: C }> = {
  nickel: { c: [0.39, 0.382, 0.357], metal: true, wear: 0.9, bare: [0.66, 0.66, 0.64] }, can: { c: [0.41, 0.375, 0.315], metal: true, wear: 0.8, bare: [0.66, 0.64, 0.59] }, knurl: { c: [0.46, 0.455, 0.43], metal: true, wear: 0.8, bare: [0.74, 0.74, 0.72] }, bolt: { c: [0.6, 0.6, 0.585], metal: true, wear: 0.6, bare: [0.8, 0.8, 0.78] },
  steel: { c: [0.2, 0.205, 0.215], metal: true, wear: 1, bare: [0.5, 0.5, 0.49] }, inner: { c: [0.1, 0.1, 0.1], metal: true, wear: 0.2, bare: [0.3, 0.3, 0.3] }, follower: { c: [0.34, 0.34, 0.33], metal: true, wear: 0.5, bare: [0.6, 0.6, 0.58] }, bead: { c: [1, 0.74, 0.2], wear: 0, bare: [0.9, 0.75, 0.4] },
  walnut: { c: [0.175, 0.118, 0.08], wear: 0.45, bare: [0.33, 0.24, 0.17] }, rubber: { c: [0.135, 0.085, 0.06], wear: 0.3, bare: [0.34, 0.18, 0.13] }, dark: { c: [0.025, 0.025, 0.026], wear: 0, bare: [0, 0, 0] },
  brass: { c: [0.66, 0.5, 0.23], metal: true, wear: 0.3, bare: [0.8, 0.66, 0.36] }, base: { c: [0.66, 0.5, 0.23], metal: true, wear: 0.2, bare: [0.8, 0.66, 0.36] }, spent: { c: [0.62, 0.47, 0.22], metal: true, wear: 0.2, bare: [0.8, 0.66, 0.36] }, hull: { c: [0.46, 0.055, 0.045], wear: 0.1, bare: [0.6, 0.15, 0.12] }, crimp: { c: [0.42, 0.05, 0.042], wear: 0.1, bare: [0.6, 0.15, 0.12] },
};
/** cut chequering inside an outline: how light, or 0 outside it */
const cheq = (u: number, v: number, p: number) => 0.5 + 1.15 * Math.min(Math.abs(rep(u + v * 0.55, p) - 0.5), Math.abs(rep(u - v * 0.55, p) - 0.5)) * 2;
const inside = (f: number, y: number, o: V2[]) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > y) !== (o[j][1] > y) && f < (o[j][0] - o[i][0]) * (y - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) c = !c; return c; };
const rim = (f: number, y: number, o: V2[]) => { let d = 99; for (let i = 0; i < o.length; i++) d = Math.min(d, seg(f, y, o[i], o[(i + 1) % o.length])); return d; };
const FORE_LOW: V2[] = [[250, -44], [420, -42], [432, -32], [420, -21], [250, -21], [240, -32]], GRIP: V2[] = [[-6, -57], [-11, -72], [-20, -96], [-53, -98], [-47, -76], [-41, -57], [-24, -52]];
const wearOf: Record<string, (p: V3) => number> = {}; for (const k in parts) wearOf[k] = edgeWear(parts[k], 1);
const whole = ['ferrant/body', 'ferrant/moving', 'ferrant/lever', 'ferrant/trigger'].flatMap((k) => parts[k]), shade: Record<string, ReturnType<typeof bvhOf>> = {}; for (const k in parts) shade[k] = whole.includes(parts[k][0]) ? bvhOf(whole) : bvhOf(parts[k]);
const P = new THREE.Vector3(), N = new THREE.Vector3(); let wear = 0;
await paintAtlas(atlas, 'public/models/ferrant.png', (t, p, turn) => { wear = wearOf[t.part](p); return occlusion(shade[t.part], P.set(...p), N.set(...t.n), turn, t.part.endsWith('shell') || t.part.endsWith('hull') ? 0.01 : 0.03); }, ({ t, p, n, occ, x: tx, y: ty }) => {
  const x = p[0] * 1000, y = p[1] * 1000, f = -p[2] * 1000, k = t.kind, m = BASE[k] ?? BASE.steel, part = t.part.split('/')[1], side = Math.abs(t.n[0]) > 0.55 ? Math.sign(t.n[0]) : 0, u = side ? y : x; if (k === 'dark') return m.c;
  const grain = fbm(f * 0.5, u * 0.5 + x * 0.2, 3), fine = h2(Math.floor(tx * 2), Math.floor(ty * 2), 9), blot = fbm(f * 0.03 + 3, u * 0.05 + side, 5); let c: C = m.c;
  if (k === 'walnut') { // long figure along the wood, dark streaks, oil
    const w = fbm(f * 0.012 + 4, (y + Math.sin(f * 0.02) * 5) * 0.14 + x * 0.05, 71), line = 0.5 + 0.5 * Math.sin((y + x * 0.35 + w * 5) * 3.1), pore = vn(f * 0.09, u * 1.7, 77); c = mix(mul(c, 1.18), mul(c, 0.68), ss(0.15, 0.95, line * 0.5 + w * 0.5)); c = mul(c, 0.86 + 0.16 * grain); if (pore > 0.78) c = mul(c, 0.78);
    for (const o of [FORE_LOW, GRIP]) if (side) { const d = rim(f, y, o), q = inside(f, y, o); if (q && d > 2.6) c = mul(c, cheq(f, y * 1.2, 3.4)); else if (d < 0.9) c = mul(c, 0.42); }
  } else if (m.metal) {
    const brushed = k === 'can' ? vn(f * 0.06, Math.atan2(y + 14, x) * 26, 31) : vn(f * 0.12, u * 2.4, 33); c = mul(c, 0.84 + 0.12 * grain + 0.17 * brushed + 0.06 * fine);
    const old = ss(0.55, 0.15, occ) * 0.55 + ss(0.52, 0.8, blot) * 0.4; if (k === 'nickel' || k === 'bolt') c = mix(c, [c[0] * 0.93, c[1] * 0.845, c[2] * 0.62], old); // nickel yellows where no hand rubs it
    const w = f * 0.05 + u * 1.2, h = h2(Math.floor(w * 1.5), Math.floor(f * 0.022 + h2(Math.floor(w * 1.5), 3) * 5), 21); if (h > 0.982 && k !== 'brass' && k !== 'base') c = mix(c, h > 0.991 ? m.bare : mul(c, 0.62), 0.5);
  } else c = mul(c, 0.86 + 0.2 * grain + 0.1 * fine);
  if (k === 'can') { // it has been hot: straw, violet and blue behind the collar, soot in the hole
    const d = f - 690; if (d < 26) { const a = cl(1 - d / 26); const heat = a > 0.72 ? mix([0.33, 0.3, 0.46], [0.25, 0.34, 0.5], ss(0.72, 1, a)) : a > 0.42 ? mix([0.56, 0.42, 0.24], [0.33, 0.3, 0.46], ss(0.42, 0.72, a)) : [0.6, 0.5, 0.3] as C; c = mix(c, mul(heat, 0.8 + 0.4 * grain), ss(0, 0.5, a) * 0.42); }
    if (f > FERRANT.muzzle - 6 && n[2] < -0.5) c = mix(c, [0.05, 0.05, 0.05], ss(20, 9, Math.hypot(x, y)) * 0.85); if (n[1] > 0.93 && f > 712 && f < 958) c = mul(c, rep(f, 3) < 0.4 ? 0.62 : 0.94); // cut lines on top, against the glare
  }
  if (k === 'nickel') {
    if (part === 'body' && f > 30 && f < 212 && n[1] > 0.95 && Math.abs(x) < 3.4) c = mul(c, rep(f, 2.6) < 0.45 ? 0.6 : 0.95); // sighting groove
    if (side && f > 0 && f < 214 && y > -43) { // names, a cut border, pins
      const d = seg(f, y, [36, -31], [198, -31]); if (d < 0.6 && !(side > 0 && f > 108)) c = mul(c, 0.55); for (const [a, b, r] of [[48, -34.5, 2.2], [88, -34.5, 2.2], [16, -20, 2.6]]) { const e = Math.hypot(f - a, y - b); if (e < r) c = mul(c, e > r * 0.7 ? 0.5 : 0.82); }
      const say = (s: string, a: number, b: number, z: number) => { if (text(s, side > 0 ? f - a : a - f, b - y, z)) c = mul(c, 0.36); }; if (side < 0) { say('FERRANT 12', 150, 4, 1.25); say('12-70  NO 0417', 128, -9, 0.85); } else say('0417', 40, -8, 0.95);
    }
  }
  if (k === 'knurl') { const cy = f > 660 ? 0 : FERRANT.tubeY, a = Math.atan2(y - cy, x) * (f > 660 ? 17 : 14.6), z = Math.min(Math.abs(rep(a + f, 3) - 0.5), Math.abs(rep(a - f, 3) - 0.5)) * 2; c = mul(c, 0.5 + 1.05 * z); }
  if (k === 'rubber') { if (rep(y, 9) < 0.16 && f < -278) c = mul(c, 0.6); if (f > -278.6) c = [0.05, 0.045, 0.04]; }
  if (k === 'steel' && part === 'body' && side && Math.hypot(f - 32, y + 37) < 3 && Math.hypot(f - 32, y + 37) > 2) c = side < 0 ? [0.55, 0.1, 0.07] : mul(c, 0.6);
  if (k === 'base' || k === 'spent') { const r = Math.hypot(x, y); if (r < 3.6) c = r > 3 ? mul(c, 0.4) : [0.6, 0.57, 0.5]; if (k === 'spent' && Math.hypot(x - 0.3, y) < 1.3) c = [0.14, 0.13, 0.12]; const a = Math.atan2(y, x), q = (a / 6.2832 + 1) % 1; if (r > 5.4 && r < 8.4 && ((q > 0.03 && q < 0.14) || (q > 0.36 && q < 0.47)) && rep(q * 60, 1.4) < 0.6) c = mul(c, 0.6); }
  if (k === 'crimp') { const a = Math.atan2(y, x), r = Math.hypot(x, y); if (Math.abs(rep(a, 1.0472) - 0.5) < 0.09 && r < 8.4) c = mul(c, 0.4); if (r < 1.7) c = mul(c, 0.4); }
  if (k === 'hull') { c = mul(c, 0.9 + 0.2 * (rep(Math.atan2(y, x) * 10, 1) < 0.5 ? 0.3 : 0.7)); if (part === 'shell' && f > 28 && f < 37 && x > 2) { if (text('12 00', y + 9, 34 - f, 0.85)) c = [0.7, 0.66, 0.58]; } if (part === 'hull' && f > 60) c = mul(c, 1 - 0.5 * ss(60, 69, f)); }
  const rub = ss(0.24, 0.8, wear * (0.45 + 0.95 * fbm(f * 0.14, u * 0.14, 11)) + (grain - 0.5) * 0.1); c = mix(c, m.bare, cl(rub * 0.72 * m.wear));
  if (m.metal && k !== 'steel' && k !== 'inner' && k !== 'brass' && k !== 'base' && k !== 'spent') { // no mirror in this look: what a satin tube or flat shows of a room is painted in, a long light high on it, dark below
    const flat = Math.abs(t.n[0]) > 0.92 && f < 214 && f > -14, up = flat ? cl((y + 43) / 62) * 1.5 - 0.7 : n[1], band = Math.exp(-(((up - 0.62) / 0.2) ** 2)); c = mul(c, 0.5 + 0.3 * ss(-0.9, 0.5, up) + 0.34 * band);
    const st = f > 4.5 && f < 8.4 ? (y - 4.5) / 7.5 : f > 24.6 && f < 29.4 ? (y - 12.5) / 7 : -1; if (st >= 0 && st <= 1.02 && Math.abs(t.n[2]) > 0.3) c = mul(c, (1 + 0.6 * st) * (st < 0.13 ? 0.35 : st > 0.93 ? 1.25 : 1)); } // the two steps at the rear: lighter upwards, a dark line at the foot, a thin bright edge on top
  return mul(c, (0.2 + 0.8 * ss(0.05, 0.95, occ)) * (0.93 + 0.07 * n[1]));
}, 0.1);
const packed: Record<string, string> = {}, own = (k: string) => k.endsWith('/shell') || k.endsWith('/hull');
for (const k in parts) packed[k] = pack(parts[k], own(k) ? 4e4 : 3e4, own(k) ? (p) => p : (p) => [p[0], p[1] - FRAME.hand[1] / 1000, p[2] + FRAME.hand[0] / 1000]);
writeFileSync('src/weapon/ferrant.baked.json', JSON.stringify(packed));
console.log(`${atlas.tris.length} triangles, ${atlas.charts.length} patches, ${atlas.density.toFixed(2)} px/mm, ${((Date.now() - t0) / 1000).toFixed(1)} s`, Object.fromEntries(Object.entries(parts).map(([k, t]) => [k, t.length])));
