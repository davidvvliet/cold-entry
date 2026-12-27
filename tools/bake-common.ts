import { ROOMS, reflectOf } from '../src/core/hd/reflect';
import { Vector3 } from 'three';
import sharp from 'sharp';
import { readdirSync, existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { LevelBuilder } from '../src/world/builder';
import { Soup, layoutSamples, type SampleLayout } from '../src/world/soup';
import { isAlphaName } from '../src/core/alpha';
import type { V3 } from '../src/core/mesh';

export async function loadLevel(mission: string) {
  const m = await import(`../src/missions/${mission}.ts`) as { build(b: LevelBuilder): void };
  const b = new LevelBuilder(); m.build(b); b.finish(); return b;
}
/** Average colour (linear) of each texture, for bounced light. */
export async function meanColors(): Promise<Record<string, V3>> {
  const out: Record<string, V3> = {}, dir = 'public/tex', cache = 'node_modules/.cache-tex.json';
  const old = existsSync(cache) ? JSON.parse(readFileSync(cache, 'utf8')) as Record<string, { t: number; c: V3 }> : {};
  if (existsSync(dir)) for (const f of readdirSync(dir)) {
    if (!f.endsWith('.png')) continue; const t = statSync(`${dir}/${f}`).mtimeMs, k = f.slice(0, -4);
    if (old[k]?.t !== t) { const s = await sharp(`${dir}/${f}`).removeAlpha().stats(); old[k] = { t, c: s.channels.slice(0, 3).map((c) => Math.pow(c.mean / 255, 2.2)) as V3 }; }
    out[k] = old[k].c;
  }
  try { writeFileSync(cache, JSON.stringify(old)); } catch { /* another worker won */ }
  return out;
}

/** The same for the realistic mode, where some surfaces throw back more or less light (src/core/hd/reflect.ts). */
export async function realColors(mission: string): Promise<Record<string, V3>> {
  const out = { ...await meanColors() }, table = JSON.parse(readFileSync('public/hd/materials.json', 'utf8'));
  for (const k in out) { const w = reflectOf(table, k, mission), c = out[k]; if (w === undefined) continue; const f = Math.min(4, Math.max(0.55, w / Math.max(0.003, c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722))); out[k] = c.map((x) => Math.min(1, x * f)) as V3; }
  for (const [room, t] of Object.entries(ROOMS[mission] ?? {})) for (const [k, w] of Object.entries(t)) { const c = out[k], l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; out[`${room}/${k}`] = c.map((x) => x * w / l) as V3; } // read by prepare(), for patches in that room
  return out;
}

export interface BakeCtx { b: LevelBuilder; lay: SampleLayout; occ: Soup; samplePos(s: number, out: Vector3): Vector3; nor(s: number): V3 | null; sampleAt(tri: number, p: Vector3): number; isSky(tri: number): boolean; albedo: Float32Array; vertPos: Float32Array }

export function prepare(b: LevelBuilder, colors: Record<string, V3>): BakeCtx {
  const lay = layoutSamples(b), occ = new Soup();
  const refs: { f?: number; v?: [number, number, number]; tri?: 0 | 1; sky?: boolean }[] = [];
  const add = (r: (typeof refs)[number]) => { refs.push(r); return refs.length - 1; };
  b.faces.forEach((f, i) => {
    if (isAlphaName(f.mat)) return; const sky = f.mat.startsWith('sky');
    occ.tri(f.a, f.b, f.c, add({ f: i, tri: 0, sky })); occ.tri(f.a, f.c, f.d, add({ f: i, tri: 1, sky }));
  });
  const parts = [...[...b.detail.parts.values()].map((p) => p), ...[...b.noshadow.parts.values()]], nd = b.detail.parts.size;
  let nv = 0; for (const p of parts) nv += p.pos.length / 3;
  const vp = new Float32Array(nv * 3), vn = new Float32Array(nv * 3); let at = 0;
  parts.forEach((p, k) => {
    vp.set(p.pos, at * 3); vn.set(p.nor, at * 3); const first = lay.verts[k].first, mat = lay.verts[k].mat;
    if (k < nd && !isAlphaName(mat) && !mat.includes('#glow') && !mat.includes('#blend') && !mat.includes('#add'))
      for (let i = 0; i < p.idx.length; i += 3) { const [x, y, z] = [p.idx[i], p.idx[i + 1], p.idx[i + 2]], q = (j: number) => [p.pos[j * 3], p.pos[j * 3 + 1], p.pos[j * 3 + 2]]; occ.tri(q(x), q(y), q(z), add({ v: [first + x, first + y, first + z] })); }
    at += p.pos.length / 3;
  });
  // doors that normally stand shut block light. `shut: false` only says that nobody minds finding one open: a leaf that slides (Night Express) is shut when the train leaves all the same
  for (const d of b.doors) if (!d.open && (d.shut !== false || d.slide) && !d.glass) {
    const s: V3 = d.axis === 'x' ? [d.w, d.h, d.t] : [d.t, d.h, d.w], c: V3 = [d.pos[0], d.pos[1] + d.h / 2, d.pos[2]], v: V3[] = [];
    for (let i = 0; i < 8; i++) v.push([c[0] + (i & 1 ? 0.5 : -0.5) * s[0], c[1] + (i & 2 ? 0.5 : -0.5) * s[1], c[2] + (i & 4 ? 0.5 : -0.5) * s[2]]);
    for (const q of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) { occ.tri(v[q[0]], v[q[1]], v[q[2]], add({})); occ.tri(v[q[0]], v[q[2]], v[q[3]], add({})); }
  }
  const tagOf = occ.tag.slice(); const soupPos = Float32Array.from(occ.pos); occ.build();
  const chartOf = new Uint32Array(lay.texels); b.charts.forEach((c, i) => chartOf.fill(i, c.first, c.first + c.tw * c.th));
  const albedo = new Float32Array(lay.total * 3).fill(0.4);
  const setA = (from: number, n: number, mat: string) => { const c = colors[mat.split('#')[0]] ?? [0.18, 0.17, 0.16]; for (let i = from; i < from + n; i++) { albedo[i * 3] = c[0]; albedo[i * 3 + 1] = c[1]; albedo[i * 3 + 2] = c[2]; } };
  const rooms = Object.keys(colors).filter((k) => k.includes('/')), mid = new Vector3();
  for (const c of b.charts) { let m = c.mat; if (rooms.some((k) => k.endsWith('/' + m))) { b.texelPos(c, c.tw >> 1, c.th >> 1, mid); const k = `${b.volAt([mid.x + c.n[0] * 0.05, mid.y + c.n[1] * 0.05, mid.z + c.n[2] * 0.05])?.o.name}/${m}`; if (colors[k]) m = k; } setA(c.first, c.tw * c.th, m); } for (const v of lay.verts) setA(v.first, v.count, v.mat);
  const pg = lay.probes, tmpN: V3 = [0, 0, 0];
  const samplePos = (s: number, out: Vector3) => {
    if (s < lay.texels) { const c = b.charts[chartOf[s]], k = s - c.first; return b.texelPos(c, k % c.tw, Math.floor(k / c.tw), out); }
    if (s < pg.first) { const k = (s - lay.texels) * 3; return out.set(vp[k], vp[k + 1], vp[k + 2]); }
    const k = s - pg.first, i = k % pg.n[0], j = Math.floor(k / pg.n[0]) % pg.n[2], y = Math.floor(k / (pg.n[0] * pg.n[2]));
    return out.set(pg.min[0] + i * pg.step, pg.min[1] + y, pg.min[2] + j * pg.step);
  };
  const nor = (s: number): V3 | null => {
    if (s < lay.texels) return b.charts[chartOf[s]].n;
    if (s < pg.first) { const k = (s - lay.texels) * 3; tmpN[0] = vn[k]; tmpN[1] = vn[k + 1]; tmpN[2] = vn[k + 2]; return tmpN; }
    return null;
  };
  const sampleAt = (tri: number, p: Vector3) => {
    const r = refs[tagOf[tri]]; if (r.sky) return -1;
    if (r.f !== undefined) {
      const f = b.faces[r.f], c = b.charts[f.chart], o = c.o, d = [p.x - o[0], p.y - o[1], p.z - o[2]];
      const a = Math.min(1, Math.max(0, (d[0] * c.u[0] + d[1] * c.u[1] + d[2] * c.u[2]) / (c.w * c.w))), e = Math.min(1, Math.max(0, (d[0] * c.v[0] + d[1] * c.v[1] + d[2] * c.v[2]) / (c.h * c.h)));
      return c.first + Math.round(e * (c.th - 1)) * c.tw + Math.round(a * (c.tw - 1));
    }
    if (r.v) { let best = r.v[0], bd = 1e9; for (let i = 0; i < 3; i++) { const k = tri * 9 + i * 3, dd = (soupPos[k] - p.x) ** 2 + (soupPos[k + 1] - p.y) ** 2 + (soupPos[k + 2] - p.z) ** 2; if (dd < bd) { bd = dd; best = r.v[i]; } } return best; }
    return -2;
  };
  return { b, lay, occ, samplePos, nor, sampleAt, isSky: (t) => !!refs[tagOf[t]].sky, albedo, vertPos: vp };
}
