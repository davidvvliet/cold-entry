/**
 * npx tsx src/weapon/bakeGuns.ts   writes public/models/guns.png and src/weapon/guns.baked.json
 * Paints the guns of gunsGeo.ts: finish, wear, contact shadow and every rivet, slot, rib and stamping too small to model.
 * Details are placed in the tracing millimetres of each gun, so they sit where the photographs have them.
 */
import * as THREE from 'three';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { V2, V3 } from '../core/mesh.ts';
import { FRAME, GUNS, gunsGeometry, type GunName } from './gunsGeo.ts';
import { bvhOf, cl, edgeWear, fbm, h2, mix, mul, occlusion, pack, paintAtlas, ss, text, vn, type C } from './bakeKit.ts';

const { atlas, parts } = gunsGeometry(), t0 = Date.now();
/** What is drawn on one gun: (f, y) in tracing millimetres, side +1 right, -1 left, 0 top/bottom/ends. */
type Pt = { f: number; y: number; x: number; s: number; c: C; top: boolean };
const seg = (q: Pt, a: V2, b: V2) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = cl(((q.f - a[0]) * dx + (q.y - a[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(q.f - a[0] - dx * t, q.y - a[1] - dy * t); };
const on = (q: Pt, side: number) => q.s !== 0 && (side === 0 || q.s === side);
/** Pressed or cut line. k < 1 a groove, k > 1 a raised rib; its lower or upper lip catches the light. */
const line = (q: Pt, side: number, pts: V2[], w: number, k: number) => { if (!on(q, side)) return; let d = 99, e = 99; for (let i = 0; i + 1 < pts.length; i++) { d = Math.min(d, seg(q, pts[i], pts[i + 1])); e = Math.min(e, seg(q, [pts[i][0], pts[i][1] + (k < 1 ? -w * 0.8 : w * 0.8)], [pts[i + 1][0], pts[i + 1][1] + (k < 1 ? -w * 0.8 : w * 0.8)])); } if (d < w / 2) q.c = mul(q.c, k); else if (e < w / 2) q.c = mul(q.c, k < 1 ? 1.25 : 0.62); };
const box = (q: Pt, side: number, f0: number, f1: number, y0: number, y1: number, c: C | number, r = 0) => { if (!on(q, side)) return; const dx = Math.max(f0 + r - q.f, 0, q.f - f1 + r), dy = Math.max(y0 + r - q.y, 0, q.y - y1 + r); if (Math.hypot(dx, dy) <= r + 1e-6) q.c = typeof c === 'number' ? mul(q.c, c) : c; else if (Math.hypot(dx, dy) < r + 0.9) q.c = mul(q.c, q.y < y0 ? 1.35 : 0.72); };
const rivet = (q: Pt, side: number, f: number, y: number, r: number, k = 1.45) => { if (!on(q, side)) return; const d = Math.hypot(q.f - f, q.y - y); if (d < r) q.c = mul(q.c, d > r * 0.72 ? k * 0.75 : k * (1 + 0.25 * (q.y - y) / r)); else if (d < r + 1) q.c = mul(q.c, 0.5); };
const word = (q: Pt, side: number, s: string, f: number, y: number, u: number, k: C | number) => { if (!on(q, side)) return; if (text(s, side > 0 ? q.f - f : f - q.f, y - q.y, u)) q.c = typeof k === 'number' ? mul(q.c, k) : k; };
const slot = (q: Pt, side: number, f: number, y: number, r: number) => { rivet(q, side, f, y, r, 1.3); if (on(q, side) && Math.hypot(q.f - f, q.y - y) < r * 0.85 && Math.abs((q.f - f) * 0.5 + (q.y - y) * 0.86) < 0.7) q.c = [0.04, 0.04, 0.04]; };
const WHITE: C = [0.66, 0.66, 0.62], RED: C = [0.62, 0.1, 0.07], HOLE: C = [0.028, 0.028, 0.03], BOLT: C = [0.27, 0.27, 0.265];
const rep = (z: number, p: number) => ((z % p) + p) % p / p;

const akBox = (q: Pt, f1: number) => {
  for (const [f, y] of [[8, 2], [f1 - 28, 0], [f1 - 11, 0], [8, -26]] as V2[]) rivet(q, 0, f, y, 3);
  for (const [f, y] of [[41, -13], [116, -20], [138, -13], [137, -25], [79, -27]] as V2[]) rivet(q, 0, f, y, 2.4, 1.3);
  box(q, 0, 161, 190, -23, -13, 0.62, 4.5); line(q, 0, [[163, -22], [188, -22]], 1.2, 1.6); rivet(q, 0, 202, -19, 3, 1.4);
};
const DETAIL: Record<GunName, (q: Pt, kind: string, part: string) => void> = {
  mp5(q, k, part) {
    if (k === 'stamp' && part === 'body') {
      box(q, 1, 167, 209, 4, 23, HOLE, 7); if (q.s > 0 && q.f > 170 && q.f < 206 && q.y > 7 && q.y < 14) q.c = mul(BOLT, 0.9 + 0.3 * vn(q.f, q.y * 3)); // port with the bolt head in it
      if (q.f > 44 && q.f < 208) { line(q, 0, [[44, -4.5], [208, -4.5]], 7, 0.4); line(q, 0, [[44, 16.5], [165, 16.5]], 1.4, 0.6); }
      for (const f of [140, 157]) line(q, 0, [[f - 5, 9.5], [f + 5, 9.5]], 2, 1.5);
      rivet(q, 0, 227, -4, 4, 1.35); rivet(q, 0, 256, 7, 2.6, 0.5); rivet(q, 0, 258, -17, 4, 0.4); line(q, 0, [[213, 28], [213, -19]], 1, 0.7);
      if (q.y < -21) { box(q, 0, 197, 224, -50, -28, 1.25, 4); box(q, 0, 199, 222, -48, -30, 0.86, 3); line(q, 0, [[197, -65], [232, -52]], 2, 1.4); }
      word(q, -1, 'KAL. 9MM X 19', 150, 13.5, 1.1, 0.42); word(q, -1, '62 184306', 150, 5.8, 1.1, 0.42);
    } else if (k === 'poly') {
      slot(q, 0, 27, -30, 6); slot(q, 0, 186, -45, 5.4); slot(q, 0, 186, -62, 4.4);
      line(q, 0, [[94, -60], [84, -66], [74, -60]], 1, 0.7);
      word(q, -1, 'S', 124, -26, 1.3, WHITE); word(q, -1, 'E', 133, -40, 1.3, RED); word(q, -1, 'F', 130, -52, 1.3, RED); word(q, 1, 'S', 109, -57, 1.2, WHITE);
      if (q.f < -150) line(q, 0, [[-206, 10], [-207, -90]], 1.6, 0.6); // seam of the rubber pad
      if (q.f > 0 && q.f < 44 && q.y > -20) { line(q, 0, [[42, 30], [42, -20]], 1.2, 0.55); line(q, 0, [[18, 8], [36, 8]], 1, 0.7); line(q, 0, [[18, 24], [36, 24]], 1, 0.7); }
    } else if (k === 'grip') { // handguard: chequered fields, smooth bands
      const field = q.f > 279 && q.f < 390 && (q.y > 2.5 || (q.y < -9 && q.y > -21)) && q.y < 13.5;
      if (field) { const a = Math.abs(rep(q.f * 0.5 + q.y, 4) - 0.5) * 2, b = Math.abs(rep(q.f * 0.5 - q.y, 4) - 0.5) * 2; q.c = mul(q.c, 0.5 + 1.3 * Math.min(a, b)); }
      line(q, 0, [[276, 13], [276, -22]], 1.2, 0.55); line(q, 0, [[393, 13], [393, -22]], 1.2, 0.55); slot(q, 0, 404, 7, 4);
    } else if (k === 'mag') { line(q, 0, [[212, -45], [217, -85], [226, -122], [238, -152], [262, -200]], 1.6, 0.6); line(q, 0, [[221, -45], [227, -85], [236, -120], [248, -150], [269, -196]], 1.6, 0.6); }
    else if (part === 'stock' && k === 'steel') line(q, 0, [[-186, -11.3], [44, -11.3]], 3, 0.62);
  },
  akms(q, k, part) { ak(q, k, part, 250, false); if (k === 'steel' && part === 'stock') { if (q.f > -240) { box(q, 0, -178, -150, -21, -16, 0.4, 2); box(q, 0, -62, -34, -20, -15, 0.4, 2); rivet(q, 0, -190, -18.5, 2.6); rivet(q, 0, -205, -18.5, 2.6); rivet(q, 0, -20, -14, 2.4); } } if (k === 'steel' && part === 'body' && q.f < 40) { rivet(q, 0, 21, -13, 5, 0.6); rivet(q, 0, 21, -13, 2.4, 1.6); } },
  aks74u(q, k, part) { ak(q, k, part, 263, true); if (k === 'steel') { if (part === 'body') { if (q.f > 425 && q.f < 475) { line(q, 0, [[454, 14], [454, -14]], 1.2, 0.6); if (q.f > 455 && q.f < 470) q.c = mul(q.c, rep(q.f, 2) < 0.5 ? 0.8 : 1.15); } rivet(q, 0, 268, 13, 3.6, 1.3); if (q.f < 0) { rivet(q, 0, -14, -10, 2.4); rivet(q, 0, -10, -30, 2.4); } } if (part === 'stock' && q.f > -195) { const m = q.y > -30 ? (q.f + 20) * 0.077 - 4 : (q.f + 20) * 0.32 - 35; line(q, 0, [[-190, m], [-30, m]].map(([f]) => [f, q.y > -30 ? (f + 20) * 0.077 - 3 : (f + 20) * 0.32 - 35]) as V2[], 3, 0.72); } } },
  skorpion(q, k, part) {
    if (k === 'stamp') {
      box(q, 0, 100, 172, 0.6, 4.4, HOLE, 1.9); if (q.s && q.f > 104 && q.f < 160 && q.y > 1.2 && q.y < 3.6) q.c = mul(BOLT, 0.7);
      if (q.top && Math.abs(q.x) < 6.5 && q.f > 117 && q.f < 151) q.c = Math.abs(q.x) < 5 && q.f > 119 && q.f < 149 ? mul(BOLT, 0.45 + 0.4 * vn(q.f * 0.4, q.x)) : HOLE; // throws its cases straight up
      for (const f of [35, 54]) line(q, 0, [[f, 14], [f, -10]], 3.4, 1.35); line(q, 0, [[24, -16.5], [28, -13], [198, -13]], 1.2, 0.4); line(q, 0, [[11, 13], [11, -8]], 1, 0.6);
      box(q, 0, 112, 142, -36, -22, 0.7, 2); for (const [f, y] of [[150, -16], [161, -16.4], [49, -33.5], [195, 3.4]] as V2[]) rivet(q, 0, f, y, 1.8, 0.6); rivet(q, 0, 150, -25, 4.4, 1.25); rivet(q, 0, 60, -21, 4, 1.25); rivet(q, 0, 87, -29, 2, 1.4);
      word(q, -1, '1', 24, -26, 1, WHITE); word(q, -1, '20', 49, -24, 1, WHITE); word(q, -1, '0', 32, -34, 1, WHITE); word(q, -1, '7.65', 98, -30.5, 0.9, 0.5); word(q, 1, 'M 4417', 62, -25, 1, 0.5);
    } else if (k === 'beech') { if (q.y < -83 && q.y > -128) for (let i = 0; i < 4; i++) { const f = 20 - i * 6 + (q.y + 83) * 0.08 - (q.y + 83) * 0.08 * 0; line(q, 0, [[f, -85], [f - 3, -126]], 2.6, 0.42); } }
    else if (k === 'mag') line(q, 0, [[126, -48], [131, -76], [140, -100], [148, -113]], 1.6, 1.4);
    else if (k === 'steel' && q.f > 172 && q.f < 190) { const d = Math.hypot(q.f - 181, q.y - 5); if (d < 8) q.c = mul(q.c, rep(d, 1.9) < 0.45 ? 0.6 : 1.25); }
  },
  uzi(q, k, part) {
    if (k === 'stamp') {
      if (q.y > -8) { for (const y of [15.5, 8.5, 1.5]) { line(q, 0, [[40, y], [92, y]], 3.8, 1.55); } for (const y of [13.5, 3.5]) { line(q, 0, [[108, y], [y > 8 ? 122 : 118, y]], 3.6, 1.5); line(q, 0, [[194, y], [222, y]], 3.6, 1.5); } line(q, 0, [[123, 14], [127, 3], [122, 0]], 2, 0.6);
        box(q, 1, 131, 184, 5, 30, HOLE, 3); if (q.s > 0 && q.f > 134 && q.f < 181 && q.y > 9 && q.y < 25) q.c = mul(BOLT, 0.75 + 0.25 * vn(q.f * 0.5, q.y)); line(q, 0, [[44, 22], [360, 22]], 1, 0.5); }
      else { box(q, 0, 134, 200, -23, -12, 0.88, 4); line(q, 0, [[136, -13], [198, -13]], 1.2, 0.6); slot(q, 0, 187, -17.5, 2.8); slot(q, 0, 219, -17.5, 3.4); rivet(q, 0, 115, -20, 3, 0.4); word(q, -1, 'R', 188, -14.5, 1, WHITE); word(q, -1, 'S', 160, -14.5, 1, WHITE); }
      if (!q.s && q.top && Math.abs(q.x) < 2.6 && q.f > 205 && q.f < 258) q.c = HOLE;
      word(q, -1, 'CAL. 9MM P', 90, 29.6, 0.95, 0.5); word(q, -1, '0 73 12904', 34, 24, 0.85, 0.5);
    } else if (k === 'rib') {
      if (q.f > 230) { const l = q.f < 300 ? q.y < 4 : q.y < -6 || q.f > 303; if (l && q.f > 240 && q.f < 360) q.c = mul(q.c, rep(q.f, 4) < 0.42 ? 0.45 : 1.18); slot(q, 0, 252, -22, 3); slot(q, 0, 350, -22, 3); }
      else { if (q.y < -80 && q.f < 160) q.c = mul(q.c, rep(q.y, 4.2) < 0.42 ? 0.45 : 1.18); slot(q, 0, 130, -73, 3.2); slot(q, 0, 130, -103, 3.2); }
    } else if (k === 'mag') { for (const f of [147, 160]) rivet(q, 0, f, -138, 3, 1.3); }
    else if (part.startsWith('stock') && q.f > -148) { const v = part === 'stock'; line(q, 0, v ? [[-66, -23], [-14, -19]] : [[8, -25], [74, -25]], 5, 0.75); if (v) line(q, 0, [[-140, -23], [-92, -24]], 5, 0.75); }
  },
  p1(q, k) {
    if (k === 'blue') {
      if (q.y > -17.4 && q.y < -1 && q.f > 9 && q.f < 51 && q.s) q.c = mul(q.c, rep(q.f + q.y * 0.12, 2.1) < 0.45 ? 0.45 : 1.3);
      if (q.s < 0 && q.f > 22 && q.f < 43 && q.y > -14 && q.y < 4) q.c = mul(q.c, 1);
      line(q, -1, [[69, 2.4], [83, 2.4]], 3, 0.35); word(q, -1, 'KAL. 9 MM', 122, -5.4, 0.8, 0.45); word(q, -1, '9-79', 116, -11.4, 0.7, 0.45); word(q, 1, '088121', 74, -7, 0.8, 0.5); rivet(q, 0, 137, -11, 1.6, 0.7);
      line(q, 0, [[141, 1], [84, 1]], 0.8, 0.6);
    } else if (k === 'steel') { if (q.s < 0 && q.f > 38 && q.f < 51 && q.y > -7) q.c = mul(q.c, rep(q.f, 1.8) < 0.45 ? 0.5 : 1.25); if (q.s < 0 && q.f > 111 && q.f < 119 && q.y < -19) q.c = mul(q.c, rep(q.f, 1.8) < 0.45 ? 0.5 : 1.25); slot(q, 0, 19, -63, 4.2); word(q, -1, 'F', 33.4, -10, 0.8, RED); }
    else if (k === 'alloy') { word(q, -1, '088121', 118, -26.4, 0.75, 0.4); word(q, -1, 'BW', 96, -26.4, 0.75, 0.4); line(q, 0, [[52, -19], [50, -31]], 1, 0.5); }
    else if (k === 'plastic') { // chequered with a smooth border and thumb hollow
      const B: V2[] = [[-120, -2], [-104, -4.6], [-86, -2], [-66, 5.4], [-45, 12.6], [-30, 14]], i = Math.max(1, B.findIndex((z) => z[0] > q.y)), t = (q.y + 116) / 84, b = B[i - 1][1] + (B[i][1] - B[i - 1][1]) * (q.y - B[i - 1][0]) / (B[i][0] - B[i - 1][0]) + 1.5, fr = 41 + t * 13, hollow = q.s < 0 && Math.hypot((q.f - 44) / 14, (q.y + 60) / 4.6) < 1, heel = q.s < 0 && q.y < -92 && q.f < 27, screw = Math.hypot(q.f - 19, q.y + 63) < 7;
      if (q.y < -37 && q.y > -112 && q.f > b + 3 && q.f < fr && !hollow && !heel && !screw) { const a = Math.abs(rep(q.f * 0.9 + q.y * 0.5, 2.5) - 0.5) * 2, c = Math.abs(rep(q.f * 0.9 - q.y * 0.5, 2.5) - 0.5) * 2; q.c = mul(q.c, 0.62 + 1.5 * Math.min(a, c)); }
      if (heel && Math.hypot(q.f - 17, q.y + 108) < 8) q.c = mul(q.c, 0.45); if (hollow) q.c = mul(q.c, 0.8); line(q, 0, [[52, -34], [48, -96], [45, -110]], 0.9, 0.6); if (screw && Math.hypot(q.f - 19, q.y + 63) > 5.8) q.c = mul(q.c, 0.5);
    }
  },
};
function ak(q: Pt, k: string, part: string, f1: number, short: boolean) {
  if (k === 'stamp') { if (q.y > -39 && part === 'body') akBox(q, f1); if (q.s > 0 && q.f > 60 && q.f < 150) line(q, 1, short ? [[92, -22], [146, 4]] : [[92, -15], [140, -8]], 1, 0.75); if (q.s < 0) { word(q, -1, short ? 'N 351 807' : 'KB 4471', f1 - 24, -6, 1.2, 0.5); word(q, -1, short ? '1982' : '1974', f1 - 24, -14, 1.2, 0.5); rivet(q, -1, 68, -9, 3.4, 1.2); } }
  else if (k === 'cover') { // pressed ribs across the cover and the dip for the handle
    for (const f of short ? [72, 148] : [57, 95, 150]) { const d = Math.abs(q.f - f); if (d < 2) q.c = mul(q.c, 1.4); else if (d < 3.2) q.c = mul(q.c, 0.6); }
    if (q.s > 0) { const y = short ? 24 : 21; line(q, 1, [[36, 13], [68, 13], [82, y + 1], [short ? 156 : 150, y + 1]], 1.3, 0.55); if (q.f > (short ? 160 : 152) && q.y < (short ? 32 : 29) && q.y > 10) q.c = HOLE; } line(q, 0, [[0, 9.5], [f1, 9.5]], 1.1, 0.4);
  } else if (k === 'wood') { const U = q.y > 14; if (!U) { const a = short ? 281 : 298, b = short ? 378 : 362; line(q, 0, [[a, 6], [b - 20, 3], [b, 4]], 2, 0.6); line(q, 0, [[a, -14], [b, -12]], 1.4, 0.75); if (short && q.y > 9) for (const f of [300, 340, 372]) box(q, 0, f - 10, f + 10, 10, 14, 0.4, 2); } line(q, 0, [[0, short ? 16 : 11.4], [500, short ? 16 : 11.4]], 1, 0.45); }
  else if (k === 'bake') { const u = q.f - (q.y + 48) * 0.27, inF = u > 15.5 && u < 39 && q.y < -60 && q.y > -124; if (inF && q.s) { const a = Math.abs(rep(u + q.y, 3.2) - 0.5) * 2, c = Math.abs(rep(u - q.y, 3.2) - 0.5) * 2; q.c = mul(q.c, 0.68 + 1.1 * Math.min(a, c)); } line(q, 0, [[15.5, -60], [-2, -124]].map(([f, y]) => [15.5 + (y + 48) * 0.27, y] as V2), 1, 0.6); rivet(q, 0, 30, -50, 3, 0.8); }
  else if (k === 'ribmag') { const A: V2[][] = [[[163, -34], [168, -64], [181, -96], [204, -128], [234, -154], [268, -173]], [[176, -34], [181, -60], [193, -88], [215, -117], [243, -141], [275, -159]], [[190, -34], [194, -56], [204, -82], [225, -108], [251, -130], [282, -148]]]; for (const l of A) line(q, 0, l, 4.6, 1.42); line(q, 0, [[152, -34], [157, -66], [170, -102], [195, -138], [226, -164], [264, -184]], 1, 0.6); }
  else if (k === 'agmag') { line(q, 0, [[198, -34], [203, -62], [213, -98], [226, -128], [240, -154], [251, -172]], 1.3, 0.62); line(q, 0, [[150, -40], [160, -76], [176, -120], [194, -158], [214, -192]], 1, 0.75); if (q.s) for (let i = 0; i < 7; i++) { const t = i / 6; line(q, 0, [[203 + t * 47 + 2, -48 - t * 122], [211 + t * 45, -47 - t * 118]], 1.2, 0.6); } }
}

const BASE: Record<string, { c: C; wear: number; bare?: C; kind?: 'wood' | 'plastic' }> = {
  stamp: { c: [0.18, 0.186, 0.198], wear: 1 }, cover: { c: [0.15, 0.155, 0.168], wear: 1 }, steel: { c: [0.17, 0.175, 0.187], wear: 1.15 }, blue: { c: [0.135, 0.142, 0.165], wear: 1.1 }, alloy: { c: [0.12, 0.122, 0.13], wear: 1.2, bare: [0.6, 0.6, 0.6] },
  bright: { c: [0.42, 0.42, 0.41], wear: 0.5 }, knurl: { c: [0.15, 0.15, 0.16], wear: 1 }, mag: { c: [0.15, 0.155, 0.17], wear: 1.3 }, ribmag: { c: [0.16, 0.165, 0.18], wear: 1.2 },
  poly: { c: [0.098, 0.1, 0.103], wear: 0.35, bare: [0.24, 0.24, 0.24], kind: 'plastic' }, grip: { c: [0.105, 0.107, 0.11], wear: 0.4, bare: [0.24, 0.24, 0.24], kind: 'plastic' }, rib: { c: [0.09, 0.09, 0.092], wear: 0.45, bare: [0.24, 0.24, 0.24], kind: 'plastic' }, plastic: { c: [0.085, 0.085, 0.09], wear: 0.4, bare: [0.26, 0.26, 0.26], kind: 'plastic' },
  wood: { c: [0.33, 0.165, 0.085], wear: 0.5, bare: [0.6, 0.42, 0.26], kind: 'wood' }, beech: { c: [0.43, 0.285, 0.145], wear: 0.5, bare: [0.66, 0.5, 0.32], kind: 'wood' }, bake: { c: [0.19, 0.09, 0.07], wear: 0.5, bare: [0.4, 0.22, 0.16], kind: 'plastic' }, agmag: { c: [0.4, 0.165, 0.08], wear: 0.5, bare: [0.66, 0.36, 0.2], kind: 'plastic' }, dark: { c: [0.03, 0.03, 0.032], wear: 0 },
};
const wearOf: Record<string, (p: V3) => number> = {}; for (const k in parts) wearOf[k] = edgeWear(parts[k], 0.8);
const shade: Record<string, ReturnType<typeof bvhOf>> = {}; for (const g of GUNS) for (const k of ['body', 'mag', 'stock', 'stockIn']) if (parts[g + '/' + k]) shade[g + '/' + k] = bvhOf([...parts[g + '/body'], ...(k === 'body' ? parts[g + '/mag'] ?? [] : parts[g + '/' + k])]);
const P = new THREE.Vector3(), N = new THREE.Vector3(); let wear = 0;
mkdirSync('public/models', { recursive: true });
await paintAtlas(atlas, 'public/models/guns.png', (t, p, turn) => { wear = wearOf[t.part](p); return occlusion(shade[t.part], P.set(...p), N.set(...t.n), turn, 0.045); }, ({ t, p, n, occ, x: tx, y: ty }) => {
  const [gun, part] = t.part.split('/') as [GunName, string], x = p[0] * 1000, y = p[1] * 1000, f = -p[2] * 1000, m = BASE[t.kind] ?? BASE.steel, side = Math.abs(t.n[0]) > 0.55 ? Math.sign(t.n[0]) : 0, u = side ? y : x, sd = GUNS.indexOf(gun) * 31;
  if (t.kind === 'dark') return m.c;
  const grain = fbm(f * 0.55, u * 0.55 + x * 0.2, 3 + sd), fine = h2(Math.floor(tx * 2), Math.floor(ty * 2), 9), blot = fbm(f * 0.035 + 3, u * 0.06 + side, 5 + sd);
  let c: C = m.c;
  if (m.kind === 'wood') { // laminated birch or plain beech, along the piece
    const up = t.kind === 'beech', a = up ? y : f, b = up ? f + y * 0.12 : y, ply = up ? fbm(a * 0.03, b * 0.5, 71) : 0.5 + 0.5 * Math.sin(b * 1.9 + fbm(a * 0.02, b * 0.1, 73) * 5), fig = fbm(a * 0.05, b * 0.9, 75);
    c = mix(mul(c, 1.2), mul(c, 0.66), ss(0.2, 0.9, ply * 0.5 + fig * 0.5)); c = mul(c, 0.82 + 0.3 * grain);
  } else if (t.kind === 'agmag') { const w = fbm(f * 0.05 + y * 0.02, y * 0.05, 81); c = mix(mul(c, 1.12), mul(c, 0.78), ss(0.2, 0.85, w + 0.06 * Math.sin(w * 34))); }
  else { c = mix(c, mul(c, 0.68), ss(0.42, 0.78, blot) * 0.7); c = mul(c, 0.84 + 0.26 * grain + (m.kind ? 0.16 : 0.1) * fine); }
  if (t.kind === 'knurl') { const a = Math.atan2(y - FRAME[gun].bore, x) * 16, k = Math.min(Math.abs(rep(a + f, 2.6) - 0.5), Math.abs(rep(a - f, 2.6) - 0.5)) * 2; c = mul(c, 0.55 + 0.95 * k); }
  // rubbed corners and long scratches
  let scr = 0; if (!m.kind) { const w = f * 0.04 + u * 1.4, h = h2(Math.floor(w * 1.6), Math.floor(f * 0.03 + h2(Math.floor(w * 1.6), 3) * 5), 21); if (h > 0.972) scr = (h - 0.972) * 18; }
  const rub = ss(0.26, 0.8, wear * (0.4 + 0.95 * fbm(f * 0.16, u * 0.16, 11 + sd)) + (grain - 0.5) * 0.12);
  c = mix(c, m.bare ?? [0.46, 0.46, 0.455], cl(rub * 0.6 * m.wear + scr * 0.35));
  const q: Pt = { f, y, x, s: side, c, top: t.n[1] > 0.6 }; DETAIL[gun](q, t.kind, part); c = q.c;
  const soot = gun === 'mp5' || gun === 'uzi' ? 465 : 9999; if (f > soot - 12) c = mul(c, 0.8);
  return mul(c, (0.24 + 0.76 * ss(0.05, 0.95, occ)) * (0.93 + 0.07 * n[1]));
}, 0.1);

// out to the hand's frame: true millimetres, origin at the web of the right hand
const packed: Record<string, string> = {};
for (const k in parts) { const F = FRAME[k.split('/')[0] as GunName], s = F.scale; packed[k] = pack(parts[k], 4e4, (p) => [p[0] * s, (p[1] - F.hand[1] / 1000) * s, (p[2] + F.hand[0] / 1000) * s]); }
writeFileSync('src/weapon/guns.baked.json', JSON.stringify(packed));
console.log(`${atlas.tris.length} triangles, ${atlas.charts.length} patches, ${atlas.density.toFixed(2)} px/mm, ${((Date.now() - t0) / 1000).toFixed(1)} s`, Object.fromEntries(GUNS.map((g) => [g, Object.entries(parts).filter(([k]) => k.startsWith(g + '/') && !k.endsWith('stockIn')).reduce((a, [, t]) => a + t.length, 0)])));
