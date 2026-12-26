// npx tsx tools/look.ts <mission> <out.png> "x,y,z,yaw,pitch[,label]" … [--off group,group] [--on group,group] [--w 192] [--gain 1.7] [--fov 74]
// A quick look at the light before a bake: rays from the eye, the bake's own formula for direct light, a guess for the bounces. No game, no browser, no slot; a few seconds a picture.
// It prints the mean brightness of each picture (0 to 255). Water, sky, people and fog are not in it: it answers "can he see the next thing", not "is it beautiful".
import { Vector3 } from 'three'; import sharp from 'sharp'; import { loadLevel, meanColors, prepare } from './bake-common';
const a = process.argv.slice(2), opt = (k: string, d: string) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; };
const off = opt('off', '').split(',').filter(Boolean), on = opt('on', '').split(',').filter(Boolean), W = +opt('w', '192'), H = Math.round(W * 9 / 16), gain = +opt('gain', '1.7'), fov = +opt('fov', '74') * Math.PI / 180, amb = +opt('amb', '0.0006'), [mission, file, ...views] = a;
const ctx = prepare(await loadLevel(mission), await meanColors()), n = new Vector3(), o = new Vector3(), d = new Vector3(), q = new Vector3(), P = new Vector3();
const lit = ctx.b.lights.filter((l) => l.type !== 'sun' && !l.flash && (on.includes(l.group ?? '') || on.includes(l.id) || (l.on !== false && !off.includes(l.group ?? '') && !off.includes(l.id)))), smooth = (x: number, y: number, v: number) => { const t = Math.min(1, Math.max(0, (v - x) / (y - x))); return t * t * (3 - 2 * t); };
const cols = Math.min(4, views.length), rows = Math.ceil(views.length / cols), img = Buffer.alloc(cols * W * rows * H * 3);
views.forEach((v, k) => {
  const [x, y, z, yaw, pitch, name] = v.split(','), h = +yaw * Math.PI / 180, p = +pitch * Math.PI / 180, f = new Vector3(-Math.sin(h) * Math.cos(p), Math.sin(p), -Math.cos(h) * Math.cos(p)), r = new Vector3(Math.cos(h), 0, -Math.sin(h)), u = new Vector3().crossVectors(r, f), e = new Vector3(+x, +y, +z), th = Math.tan(fov / 2); let mean = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    d.copy(f).addScaledVector(r, ((i + 0.5) / W * 2 - 1) * th * W / H).addScaledVector(u, (1 - (j + 0.5) / H * 2) * th).normalize(); const hit = ctx.occ.first(e, d, 200), c = [0, 0, 0], at = ((Math.floor(k / cols) * H + j) * cols * W + (k % cols) * W + i) * 3;
    if (hit && !ctx.isSky(hit.faceIndex!)) {
      n.copy(hit.face!.normal); if (n.dot(d) > 0) n.negate(); o.copy(hit.point).addScaledVector(n, 0.02); const s = ctx.sampleAt(hit.faceIndex!, hit.point), al = s >= 0 ? [ctx.albedo[s * 3], ctx.albedo[s * 3 + 1], ctx.albedo[s * 3 + 2]] : [0.18, 0.17, 0.16];
      for (const l of lit) {
        P.set(...l.pos); q.subVectors(P, o); const L = q.length(), range = l.range ?? 40; if (L > range) continue; q.divideScalar(L || 1); const cos = q.dot(n); if (cos <= 0) continue; let w = l.power * cos / (L * L + 0.12) * Math.max(0, 1 - (L / range) ** 2);
        if (l.dir && l.type !== 'point') { const m = Math.hypot(...l.dir), g = -(q.x * l.dir[0] + q.y * l.dir[1] + q.z * l.dir[2]) / m; w *= l.type === 'spot' ? smooth(Math.cos((l.angle ?? 45) * Math.PI / 180), Math.cos((l.angle ?? 45) * 0.6 * Math.PI / 180), g) : Math.max(0, g) * 0.9; }
        if (w < 0.0006 || ctx.occ.first(o, q, L - 0.1)) continue; for (let t = 0; t < 3; t++) c[t] += w * l.color[t] * al[t] * gain;
      }
      for (let t = 0; t < 3; t++) c[t] += amb * al[t] * 4;
    }
    for (let t = 0; t < 3; t++) { const b = Math.min(255, 255 * Math.pow(c[t], 1 / 2.2)); img[at + t] = b; mean += b / (W * H * 3); }
  }
  console.log(`${(name ?? v).padEnd(26)} ${mean.toFixed(1)}`);
});
await sharp(img, { raw: { width: cols * W, height: rows * H, channels: 3 } }).png().toFile(file);
