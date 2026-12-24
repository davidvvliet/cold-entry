/**
 * npx tsx src/weapon/bakeKnife.ts   writes public/models/knife.png and src/weapon/knife.baked.json
 * The Fairbairn-Sykes: blued blade gone grey where the sheath rubs it, bare steel along the honed edges and the ridge, black oxide on the cast handle worn through on the rings.
 */
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { knifeGeometry } from './knifeGeo.ts';
import { BLADE } from './knifeDim.ts';
import type { Tri } from './unwrap.ts';
import { bvhOf, cl, edgeWear, fbm, h2, mix, mul, occlusion, pack, paintAtlas, ss, vn, type C } from './bakeKit.ts';

const atlas = knifeGeometry(false, [1024, 128]), by = new Map<string, Tri[]>(); for (const t of atlas.tris) (by.get(t.part) ?? by.set(t.part, []).get(t.part)!).push(t);
const bvh = bvhOf(atlas.tris), wearOf = Object.fromEntries([...by].map(([k, l]) => [k, edgeWear(l, k === 'blade' ? 0.5 : 0.7)])); let wear = 0; const P = new THREE.Vector3(), N = new THREE.Vector3(), t0 = Date.now();
await paintAtlas(atlas, 'public/models/knife.png', (t, p, turn) => { wear = wearOf[t.part](p); return occlusion(bvh, P.set(...p), N.set(...t.n), turn, 0.02); }, ({ t, p, n, occ, x: tx, y: ty }) => {
  const x = p[0] * 1000, y = p[1] * 1000, f = -p[2] * 1000, grain = fbm(f * 0.6, y * 0.9 + x, 3), fine = h2(Math.floor(tx * 2), Math.floor(ty * 2), 9), blot = fbm(f * 0.05, y * 0.16 + Math.sign(x) * 3, 5); let c: C;
  if (t.kind === 'blade' || t.kind === 'edge') {
    c = mix([0.2, 0.207, 0.228], [0.135, 0.14, 0.156], ss(0.35, 0.75, blot)); c = mul(c, 0.86 + 0.22 * vn(f * 3.2, y * 0.25, 41) + 0.08 * fine); // ground across, then blued
    c = mix(c, [0.36, 0.365, 0.37], 0.5 * ss(0.45, 0.8, fbm(f * 0.03, y * 0.5, 31)) + 0.35 * ss(BLADE - 45, BLADE, f)); // the sheath takes the point first
    c = mix(c, [0.5, 0.505, 0.51], cl(ss(0.2, 0.8, wear * (0.5 + 0.9 * fbm(f * 0.2, y, 11))) * 0.8)); if (t.kind === 'edge') c = mix(c, [0.68, 0.69, 0.7], 0.75 + 0.2 * grain);
    if (Math.abs(y) < 0.35 && Math.abs(x) > 0.5) c = mix(c, [0.52, 0.53, 0.54], 0.6);
  } else {
    c = t.kind === 'handle' ? [0.135, 0.134, 0.134] : [0.15, 0.153, 0.162]; c = mul(c, 0.8 + 0.3 * grain + 0.12 * fine); const out = t.kind === 'handle' ? ss(0.3, 0.75, fbm(f * 0.06, Math.atan2(y, x) * 1.2 + 7, 51)) * ss(0.75, 1, occ) : 0;
    c = mix(c, [0.4, 0.375, 0.32], out * 0.55); c = mix(c, [0.47, 0.47, 0.46], cl(ss(0.25, 0.8, wear * (0.45 + 0.9 * fbm(f * 0.3, y * 0.3, 13))) * 0.7)); if (t.kind === 'nut') c = mix(c, [0.5, 0.42, 0.26], 0.35);
  }
  return mul(c, (0.2 + 0.8 * ss(0.05, 0.95, occ)) * (0.95 + 0.05 * n[1]));
}, 0.1);
const kinds: Record<string, string> = {}; for (const k of ['blade', 'edge', 'guard', 'handle', 'nut']) kinds[k] = pack(atlas.tris.filter((t) => t.kind === k)); writeFileSync('src/weapon/knife.baked.json', JSON.stringify(kinds));
console.log(`${atlas.tris.length} triangles, ${atlas.density.toFixed(2)} px/mm, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
