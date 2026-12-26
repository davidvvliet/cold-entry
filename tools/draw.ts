// Geometry drawn without a browser: a mission or a prop from any camera, in its textures' average colours. For holes, faces the wrong way round, floating or crossing pieces. Not for judging light, textures or glass.
// npx tsx tools/draw.ts <out.png> <mission | prop[:{"json":"options"}]> "x,y,z,yaw,pitch" [more cameras] [--w 960] [--cols 2] [--back: faces seen from behind in magenta, and a list of what they are]
import sharp from 'sharp'; import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
type Part = { pos: number[]; idx: number[]; tint?: number[] }; type Tri = { p: number[][]; n: number[]; rgb: number[]; glow: boolean; two: boolean; tint: number; key: string };
const argv = process.argv.slice(2), flag = (n: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? false : (argv.splice(i, 1), true); }, opt = (n: string, d: number) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : +argv.splice(i, 2)[1]; };
const back = flag('back'), W = opt('w', 960), cols = opt('cols', 2), H = Math.round(W * 9 / 16), [out, what, ...cams] = argv; if (!cams.length) { console.log('npx tsx tools/draw.ts <out.png> <mission | prop[:{options}]> "x,y,z,yaw,pitch" …'); process.exit(2); }
const root = fileURLToPath(new URL('..', import.meta.url)), parts: [string, Part][] = [];
if (/^m\d+_/.test(what)) {
  const { loadLevel } = await import('./bake-common'), L: any = await loadLevel(what); // what the game draws: detail without the pieces nobody sees, the far world, and the shell in its skins
  for (const [m, thin] of [[L.detail, false], [L.noshadow, true], [L.outer, null], [L.outerFlat, null]] as const) for (const [k, p] of m.parts) parts.push([k, thin === null ? p : { ...p, idx: L.seen(thin, k, p.idx) }]);
  const shell = new Map<string, Part>(); const twice = L.doubled(); for (const f of L.faces.flatMap((q: any, k: number) => (q.mat.startsWith('sky') || twice.has(k) ? [] : L.skinned(q)))) { const mat: string = f.mat; let p = shell.get(mat); if (!p) shell.set(mat, p = { pos: [], idx: [] }); const n = p.pos.length / 3; p.pos.push(...f.a, ...f.b, ...f.c, ...f.d); p.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  parts.push(...shell);
} else { const { props } = await import('../src/props/index'), { MeshBuilder } = await import('../src/core/mesh'), i = what.indexOf(':'), name = i < 0 ? what : what.slice(0, i), b = new MeshBuilder(), make = (props as any)[name]; if (!make) { console.log(`no prop called ${name}`); process.exit(2); } make(b, i < 0 ? {} : JSON.parse(what.slice(i + 1))); parts.push(...(b.parts as any)); }
const seen = new Map<string, number[]>(), tris: Tri[] = []; let missing = 0;
for (const [key, p] of parts) {
  if (key.includes('#add') || +(key.match(/#op([\d.]+)/)?.[1] ?? 1) < 0.9) continue; const tex = key.split('#')[0], file = `${root}/public/tex/${tex}.png`; let rgb = seen.get(tex); if (!rgb) { if (existsSync(file)) { const o = [...await sharp(file).ensureAlpha().resize(1, 1).raw().toBuffer()]; rgb = o[3] < 230 && key.includes('#blend') ? [] : o.slice(0, 3); /* blended without #op and without holes in the picture is solid; stains and lettering are left out */ } else { rgb = [150, 150, 150]; missing++; } seen.set(tex, rgb); } if (!rgb.length) continue;
  for (let i = 0; i < p.idx.length; i += 3) { const v = [0, 1, 2].map((j) => p.idx[i + j] * 3).map((o) => [p.pos[o], p.pos[o + 1], p.pos[o + 2]]), [a, b, c] = v, u = b.map((q, j) => q - a[j]), w = c.map((q, j) => q - a[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l > 1e-9) tris.push({ p: v, n: n.map((q) => q / l), rgb, glow: key.includes('#glow'), two: key.includes('#two'), tint: p.tint?.[p.idx[i]] ?? 1, key }); }
}
const NEAR = 0.05, tiles: Buffer[] = [];
for (const cam of cams) {
  const [cx, cy, cz, yaw = 0, pitch = 0] = cam.split(',').map(Number), a = yaw * Math.PI / 180, e = pitch * Math.PI / 180, F = W / 2 / Math.tan(37 * Math.PI / 180), im = Buffer.alloc(W * H * 3), depth = new Float32Array(W * H), who = new Int32Array(W * H).fill(-1);
  for (let i = 0; i < W * H; i++) { im[i * 3] = 40; im[i * 3 + 1] = 60; im[i * 3 + 2] = 105 + Math.floor(i / W) / H * 68; }
  const view = ([px, py, pz]: number[]) => { const x = px - cx, y = py - cy, z = pz - cz, f = -x * Math.sin(a) - z * Math.cos(a); return [x * Math.cos(a) - z * Math.sin(a), y * Math.cos(e) - f * Math.sin(e), f * Math.cos(e) + y * Math.sin(e)]; };
  for (let ti = 0; ti < tris.length; ti++) {
    const t = tris[ti], [ax, ay, az] = t.p[0], front = t.n[0] * (cx - ax) + t.n[1] * (cy - ay) + t.n[2] * (cz - az) > 0; if (!front && !t.two && !back) continue; const v = t.p.map(view), poly: number[][] = []; for (let i = 0; i < 3; i++) { const p = v[i], q = v[(i + 1) % 3]; if (p[2] > NEAR) poly.push(p); if (p[2] > NEAR !== q[2] > NEAR) { const k = (NEAR - p[2]) / (q[2] - p[2]); poly.push(p.map((s, j) => s + (q[j] - s) * k)); } } if (poly.length < 3) continue;
    const lit = t.glow ? 1.9 : (0.52 + 0.38 * Math.max(0, t.n[1]) + 0.62 * Math.max(0, t.n[0] * 0.45 + t.n[1] * 0.35 + t.n[2] * 0.82)) * Math.min(1.3, t.tint), rgb = back && !front && !t.two ? [255, 0, 255] : t.rgb.map((q) => Math.min(255, q * lit)), s = poly.map((p) => [W / 2 + p[0] / p[2] * F, H / 2 - p[1] / p[2] * F, 1 / p[2]]);
    for (let k = 1; k < s.length - 1; k++) {
      const p = s[0], q = s[k], r = s[k + 1], d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]); if (Math.abs(d) < 1e-9) continue; const x0 = Math.max(0, Math.floor(Math.min(p[0], q[0], r[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(p[0], q[0], r[0]))), y0 = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(p[1], q[1], r[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const g = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (y - r[1])) / d, h = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (y - r[1])) / d; if (g < 0 || h < 0 || g + h > 1) continue; const z = g * p[2] + h * q[2] + (1 - g - h) * r[2], i = y * W + x; if (z > depth[i]) { depth[i] = z; who[i] = back && !front && !t.two ? ti : -1; im[i * 3] = rgb[0]; im[i * 3 + 1] = rgb[1]; im[i * 3 + 2] = rgb[2]; } }
    }
  }
  if (back) { const n = new Map<string, number>(); for (const i of who) if (i >= 0) { const t = tris[i], c = [0, 1, 2].map((j) => (t.p[0][j] + t.p[1][j] + t.p[2][j]) / 3), k = `${t.key.split('#')[0]} near ${c.map((q) => Math.round(q)).join(',')}`, e = n.get(k) ?? 0; n.set(k, e + 1); } const l = [...n].sort((a, b) => b[1] - a[1]).filter(([, e]) => e > W * H / 8000).slice(0, 8); if (l.length) console.log(`${cam}: seen from behind: ${l.map(([k, e]) => `${k} (${e} px)`).join('; ')}`); }
  tiles.push(await sharp(im, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer());
}
const n = Math.min(cols, tiles.length); await sharp({ create: { width: W * n, height: H * Math.ceil(tiles.length / n), channels: 3, background: '#000' } }).composite(tiles.map((input, i) => ({ input, left: (i % n) * W, top: Math.floor(i / n) * H }))).png().toFile(out);
console.log(`${out}: ${tris.length} triangles, ${tiles.length} cameras${missing ? `, ${missing} materials without a picture drawn grey` : ''}`);
