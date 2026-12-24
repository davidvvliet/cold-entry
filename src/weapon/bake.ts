/**
 * npx tsx src/weapon/bake.ts   writes public/models/pistol.png and src/weapon/pistol.baked.json (the matching mesh)
 * Run it after any change to pistolGeo.ts.
 * Works out, per texel, where on the Hi-Power it is, then lays down worn black finish, bare steel, plastic and brass
 * with contact shadow, rubbed edges, scratches, serrations, chequering and stamped numbers. Runs offline.
 */
import * as THREE from 'three';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pistolGeometry } from './pistolGeo.ts';
import { DIM, REST_POSE, PART_NAMES, type PartName } from './pistolDim.ts';
import type { V3 } from '../core/mesh.ts';
import type { Tri } from './unwrap.ts';
import { bvhOf, cl, edgeWear, fbm, h2, mix, mul, occlusion, pack, paintAtlas, ss, text, vn, type C } from './bakeKit.ts';

const { atlas, parts } = pistolGeometry(), [W, H] = atlas.size, t0 = Date.now();
const toGun = Object.fromEntries(PART_NAMES.map((n) => { const r = REST_POSE[n], m = new THREE.Matrix4(); if (r) m.compose(new THREE.Vector3(...r.pos), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), r.rx), new THREE.Vector3(1, 1, 1)); return [n, m]; })) as Record<PartName, THREE.Matrix4>;
const place = (t: Tri) => toGun[t.part as PartName], of = (l: readonly PartName[]) => bvhOf(l.flatMap((n) => parts[n]), place);
const all = of(PART_NAMES.filter((n) => !['case', 'round', 'nextRound', 'mag'].includes(n)));
// loose parts are seen out of the gun, so they only shade themselves
const own: Partial<Record<PartName, ReturnType<typeof bvhOf>>> = { mag: of(['mag']), round: of(['round']), nextRound: of(['nextRound']), case: of(['case']), barrel: of(['barrel']), can: of(['can', 'barrel']) };
const wearOf = Object.fromEntries(PART_NAMES.map((n) => [n, edgeWear(parts[n], 0.55)])) as Record<PartName, (p: V3) => number>;
const rep = (z: number, p: number) => ((z % p) + p) % p / p;
/** Raised chequering: diamonds between two families of cuts. */
const dia = (a: number, b: number, p: number) => Math.min(Math.abs(rep(a, p) - 0.5), Math.abs(rep(b, p) - 0.5)) * 2;

function paint(kind: string, part: PartName, p: V3, n: V3, tx: number, ty: number, occ: number, wear: number): C {
  // millimetres; f runs forward from the back of the slide
  const x = p[0] * 1000, y = p[1] * 1000, f = -p[2] * 1000, side = n[0], flat = Math.abs(side) > 0.8, q = Math.abs(side) > 0.5 ? y : x;
  const grain = fbm(f * 0.9, q * 0.9 + x * 0.3, 3), fine = h2(Math.floor(tx * 2), Math.floor(ty * 2), 9), blot = fbm(f * 0.09 + 3, q * 0.13 + side, 5);
  // long thin scratches along the travel of the slide and the holster
  let scr = 0; for (let k = 0; k < 2; k++) { const w = f * 0.05 + q * (k ? 0.9 : 2.1) + k * 17, c = h2(Math.floor(w * 2.2), Math.floor(f * 0.045 + h2(Math.floor(w * 2.2), 3) * 5), 21 + k); if (c > 0.945) scr = Math.max(scr, (c - 0.945) * 14 * (1 - Math.abs(rep(w * 2.2, 1) - 0.5) * 2)); }
  const rub = ss(0.22, 0.75, wear * (0.45 + 0.9 * fbm(f * 0.35, q * 0.35, 11)) + (grain - 0.5) * 0.12), bare: C = [0.56, 0.56, 0.55];
  // black enamel over grey phosphate: it wears to dull grey first, then to steel
  const metal = (base: C, wearK = 1, scrK = 1): C => {
    let m = mix(base, mul(base, 0.64), ss(0.45, 0.8, blot) * 0.7); m = mul(m, 0.82 + 0.3 * grain + 0.1 * fine);
    m = mix(m, [0.3, 0.3, 0.295], cl(ss(0.05, 0.5, wear * fbm(f * 0.12, q * 0.12, 13) * 1.6) * 0.6 * wearK)); m = mix(m, bare, cl(rub * 0.75 * wearK)); return mix(m, [0.42, 0.42, 0.42], cl(scr * 0.5 * scrK));
  };
  const word = (s: string, f0: number, y0: number, u: number) => text(s, side > 0 ? f - f0 : f0 - f, y0 - y, u);
  let c: C;
  switch (kind) {
    case 'steel': case 'steelface': {
      c = metal([0.178, 0.182, 0.192]);
      if (flat && f > 62 && f < 140 && y > -7) c = mix(c, [0.31, 0.315, 0.32], 0.4 * ss(0.42, 0.7, fbm(f * 0.05, y * 0.25, 31)) * ss(-9, 0, y)); // holster wear along the flat
      // twenty fine serrations, leaning with the top forward
      if (flat && y > -6.6 && y < 9.2) { const g = f - 20.8 - (y + 7) * 0.2; if (g > 0 && g < 37) { const t = rep(g, 2.3); c = mul(c, t < 0.45 ? 0.42 : t < 0.66 ? 1.55 : 1.1); } }
      if (flat && Math.hypot(f - 42, y - 0.6) < 0.9) c = mul(c, 0.25); // retaining pin
      if (side < -0.8) { // take-down notch and slide-stop notch along the bottom edge
        for (const a of [14, 60.6]) if (y < -3.2 && Math.abs(f - a - (y + 7) * 0.45) < 2.2 - (y + 7) * 0.2) c = mul(c, 0.5);
        if (f > 62 && f < 142) { if (word('PISTOL AUTO 9MM', 139, 5, 0.72)) c = mul(c, 0.42); if (word('NO 71 G 20617', 90, -0.6, 0.62)) c = mul(c, 0.45); }
      }
      if (side > 0.8 && word('20617', 74, -1.6, 0.85)) c = mul(c, 0.42);
      if (side > 0.8 && f > 39 && f < 69 && y > 2.6 && y < 7.2) c = mul(c, 0.4); // bed of the extractor
      if (kind === 'steelface') { const r = Math.hypot(x, y - 0.4); if (r < 1.8) c = [0.04, 0.04, 0.045]; else if (Math.abs(Math.abs(x) - 4.6) < 0.4 && y > -5) c = mul(c, 0.5); if (Math.abs(x) < 4.2 && y < -3.6) c = mul(c, 0.32); }
      break;
    }
    case 'frame': {
      c = mul(metal([0.162, 0.165, 0.172], 0.95, 0.7), 0.92 + 0.18 * fine);
      if (Math.abs(side) < 0.75 && y < -56 && f > 10) c = mix(c, [0.3, 0.3, 0.295], 0.55 * ss(0.4, 0.72, fbm(y * 0.05, x * 0.1, 33))); // front strap polished by hands
      if (side > 0.8 && word('20617', 74, -14, 0.8)) c = mul(c, 0.42);
      if (side < -0.8 && word('A 4', 108, -10.4, 0.7)) c = mul(c, 0.5);
      if (f > 145) c = mul(c, 0.6);
      break;
    }
    case 'steelbright': c = metal([0.2, 0.203, 0.21], 1.15); break;
    case 'grooved': { c = metal([0.2, 0.203, 0.21], 1.1); const g = rep(y + (part === 'safety' ? f * 0.13 : 0), 1.15); c = mul(c, g < 0.45 ? 0.45 : 1.3); break; }
    case 'chequer': { c = metal([0.18, 0.182, 0.188], 1); if (side < -0.6) c = mul(c, 0.5 + 1.1 * dia(f + y, f - y, 1.5)); break; }
    case 'screw': { c = metal([0.26, 0.26, 0.262], 1.1); const cy = part === 'lock' ? -11.8 : -62.4, cf = part === 'lock' ? 139 : 5.2; if (Math.abs((y - cy) * 0.8 + (f - cf) * 0.6) < 0.6) c = [0.05, 0.05, 0.05]; break; }
    case 'sight': c = metal([0.105, 0.108, 0.115], 0.4, 0.4); if (n[2] > 0.5) c = mul(c, 0.78); break;
    case 'lume': c = [0.8, 0.84, 0.66]; break; // a dab of paint, put on by its owner
    case 'breech': { c = metal([0.42, 0.42, 0.42], 0.6); const r = Math.hypot(x, y); if (r < 1) c = [0.03, 0.03, 0.03]; else if (r < 5.4) c = mul(c, 1.15); break; }
    case 'steelin': c = mul(metal([0.17, 0.17, 0.175], 0.3), 0.6); break;
    case 'barrel': {
      c = metal([0.33, 0.33, 0.335], 0.6); const k = 0.82 + 0.25 * vn(f * 0.2, q * 3, 41); c = [c[0] * k, c[1] * k * 0.985, c[2] * k * 0.95];
      if (part === 'can') c = metal([0.15, 0.15, 0.152], 1); else if (f > 95) c = mix(c, [0.3, 0.27, 0.24], 0.35 * ss(100, 190, f));
      if (side > 0.7 && f > 70 && f < 95 && word('20617', 74, 4.6, 0.7)) c = mul(c, 0.4); if (y > 9.6 && f > 70 && f < 95 && text('9MM P', f - 73, x + 2.2, 0.85)) c = mul(c, 0.4);
      break;
    }
    case 'supp': case 'knurl': {
      c = metal([0.128, 0.126, 0.125], 1.0, 1.4); c = mix(c, [0.19, 0.176, 0.16], 0.5 * ss(0.45, 0.75, fbm(f * 0.045, Math.atan2(y, x) * 1.6 + 9, 51))); // heat and handling
      c = mul(c, 0.9 + 0.2 * vn(f * 2.2, 1, 61)); if (part === 'can') { const l = Math.min(Math.abs(f - 288), Math.abs(f - 224)); if (l < 0.6) c = mul(c, 0.55); }
      if (kind === 'knurl') { if (part === 'barrel') c = mul(metal([0.3, 0.3, 0.3], 0.6), rep(f, 1) < 0.45 ? 0.5 : 1.2); else { const a = Math.atan2(y, x) * DIM.canR * 1000; c = mul(c, 0.55 + 0.95 * dia(a + f, a - f, 2.2)); } }
      if (f > 364) c = mix(c, [0.05, 0.048, 0.045], 0.7 * cl(1 - (Math.hypot(x, y) - 5) / 9)); // soot at the mouth
      break;
    }
    case 'panel': { // moulded black plastic: smooth bevelled border, slanting rows of chequering
      c = mul([0.088, 0.088, 0.09], 0.82 + 0.3 * grain + 0.16 * fine); const e = Math.hypot(f - 5.2, y + 62.4);
      if (Math.abs(x) < 15.2 && Math.abs(x) > 14.2 && flat) { if (e > 5) { const d = dia((f + y * 0.24) * 0.62 + y * 0.9, (f + y * 0.24) * 0.62 - y * 0.9, 2.3); c = mul(c, 0.5 + 1.45 * d); c = mix(c, [0.15, 0.148, 0.145], 0.5 * ss(0.5, 0.74, fbm(f * 0.06, y * 0.06, 77)) * d); } else c = mul(c, e > 3.2 ? 1.1 : 0.45); }
      else c = mix(c, [0.24, 0.236, 0.23], cl(rub * 0.55 + ss(0.5, 0.8, fbm(f * 0.08, y * 0.08, 79)) * 0.14));
      break;
    }
    case 'mag': { c = metal([0.18, 0.183, 0.195], 1, 1.8); if (Math.abs(side) > 0.7 && y < -88 && Math.abs(f) < 1.8) c = mul(c, 1.3); break; } // one pressed rib near the foot
    case 'magbase': c = metal([0.16, 0.16, 0.165], 1.2); if (n[1] < -0.8 && Math.hypot(x, f + 1) < 3) c = mul(c, 0.5); break;
    case 'brass': c = mix([0.72, 0.53, 0.25], [0.45, 0.31, 0.15], ss(0.35, 0.75, blot + grain * 0.2)); if (part === 'case' && f > 13) c = mix(c, [0.2, 0.15, 0.1], ss(13, 19, f) * 0.6); if (f > 1.6 && f < 2.5) c = mul(c, 0.55); break;
    case 'primer': { const r = Math.hypot(x, y); c = r < 2.2 ? [0.62, 0.55, 0.4] : r < 2.5 ? [0.2, 0.14, 0.08] : [0.7, 0.5, 0.25]; if (part === 'case' && r < 0.7) c = [0.15, 0.12, 0.08]; break; }
    case 'copper': c = mix([0.62, 0.36, 0.22], [0.42, 0.23, 0.14], grain); break;
    default: c = [0.03, 0.03, 0.032];
  }
  return kind === 'lume' ? c : mul(c, (0.22 + 0.78 * ss(0.05, 0.95, occ)) * (0.93 + 0.07 * n[1]));
}

const pos = new THREE.Vector3(), nor = new THREE.Vector3(); let wear = 0;
mkdirSync('public/models', { recursive: true });
await paintAtlas(atlas, 'public/models/pistol.png', (t, p, turn) => { const m = place(t); wear = wearOf[t.part as PartName](p); return occlusion(own[t.part as PartName] ?? all, pos.set(...p).applyMatrix4(m), nor.set(...t.n).transformDirection(m), turn, 0.03); }, ({ t, p, n, occ, x, y }) => paint(t.kind, t.part as PartName, p, n, x, y, occ, wear));
const packed: Record<string, Record<string, string>> = {};
for (const n of PART_NAMES) { const by = new Map<string, Tri[]>(); for (const t of parts[n]) (by.get(t.kind) ?? by.set(t.kind, []).get(t.kind)!).push(t); packed[n] = Object.fromEntries([...by].map(([k, l]) => [k, pack(l)])); }
writeFileSync('src/weapon/pistol.baked.json', JSON.stringify(packed));
console.log(`${atlas.tris.length} triangles, ${atlas.charts.length} patches, ${atlas.density.toFixed(2)} px/mm on ${W}x${H}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
