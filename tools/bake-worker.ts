import { Vector3 } from 'three';
import { parentPort, workerData } from 'node:worker_threads';
import { loadLevel, meanColors, type BakeCtx, prepare } from './bake-common';

interface Job { from: number; to: number }
const { mission, rays, buf } = workerData as { mission: string; rays: number; buf: { hit: SharedArrayBuffer; valid: SharedArrayBuffer } };
const ctx: BakeCtx = prepare(await loadLevel(mission), await meanColors());
const hit = new Int32Array(buf.hit), valid = new Uint8Array(buf.valid);
const o = new Vector3(), d = new Vector3();

function gather({ from, to }: Job) {
  for (let s = from; s < to; s++) {
    ctx.samplePos(s, o);
    const n = ctx.nor(s), omni = n === null;
    if (omni && !ctx.b.isAir([o.x, o.y, o.z])) { valid[s] = 0; for (let k = 0; k < rays; k++) hit[s * rays + k] = -2; continue; }
    valid[s] = 1;
    let back = 0;
    // stratified directions, rotated per sample
    const r0 = frac(Math.sin(s * 12.9898) * 43758.5453), r1 = frac(Math.sin(s * 78.233) * 12543.123);
    let tx = 0, ty = 0, tz = 0, bx = 0, by = 0, bz = 0;
    if (n) { if (Math.abs(n[1]) < 0.9) { tx = n[2]; tz = -n[0]; } else { tx = 0; ty = -n[2]; tz = n[1]; } const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; bx = n[1] * tz - n[2] * ty; by = n[2] * tx - n[0] * tz; bz = n[0] * ty - n[1] * tx; o.x += n[0] * 0.015; o.y += n[1] * 0.015; o.z += n[2] * 0.015; }
    for (let k = 0; k < rays; k++) {
      const u = (k + 0.5) / rays, v = frac(k * 0.618034 + r0), w = frac(u + r1 / rays);
      if (n) { const r = Math.sqrt(w), a = v * 6.28318, z = Math.sqrt(Math.max(0, 1 - w)), x = Math.cos(a) * r, y = Math.sin(a) * r; d.set(tx * x + bx * y + n[0] * z, ty * x + by * y + n[1] * z, tz * x + bz * y + n[2] * z); }
      else { const z = 1 - 2 * w, r = Math.sqrt(Math.max(0, 1 - z * z)), a = v * 6.28318; d.set(Math.cos(a) * r, z, Math.sin(a) * r); }
      d.normalize();
      const h = ctx.occ.first(o, d, 200);
      if (!h) { hit[s * rays + k] = -1; continue; }
      const t = h.faceIndex!, back1 = h.face!.normal.dot(d) > 0;
      if (back1) { back++; hit[s * rays + k] = -2; continue; }
      hit[s * rays + k] = ctx.sampleAt(t, h.point);
    }
    if (n && back > rays * 0.5) valid[s] = 0;
  }
}
function frac(x: number) { return x - Math.floor(x); }

/** Direct light of one lamp for a range of samples. Returns [index, value] pairs with value = cosine * falloff * visibility. */
function direct(li: number, from: number, to: number) {
  const l = ctx.b.lights[li], idx: number[] = [], val: number[] = [], range = l.range ?? 40, P = new Vector3();
  const dir = l.dir ? new Vector3(...l.dir).normalize() : new Vector3(0, -1, 0);
  const pts: Vector3[] = [], lp = new Vector3(...l.pos);
  if (l.type === 'area') { const [w, h] = l.size!, nx = w > h * 2 ? 5 : 3, ny = h > w * 2 ? 5 : w > h * 2 ? 1 : 3, t = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0).cross(dir).normalize(), b2 = new Vector3().crossVectors(dir, t); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) pts.push(lp.clone().addScaledVector(t, ((i + 0.5) / nx - 0.5) * w).addScaledVector(b2, ((j + 0.5) / ny - 0.5) * h)); }
  else if (l.type !== 'sun') { const r = l.radius ?? 0.05; pts.push(...[[0, 0, 0], [1, 0.3, 0], [-0.5, 0.3, 0.87], [-0.5, 0.3, -0.87], [0, -1, 0], [0.3, 0.9, 0.3]].map((q) => lp.clone().add(new Vector3(...q).multiplyScalar(r)))); }
  const cosO = Math.cos((l.angle ?? 45) * Math.PI / 180), cosI = Math.cos((l.angle ?? 45) * 0.6 * Math.PI / 180);
  for (let s = from; s < to; s++) {
    if (!valid[s]) continue;
    ctx.samplePos(s, o); const n = ctx.nor(s);
    if (l.type !== 'sun' && o.distanceToSquared(lp) > range * range) continue;
    if (n) { o.x += n[0] * 0.015; o.y += n[1] * 0.015; o.z += n[2] * 0.015; }
    let sum = 0;
    if (l.type === 'sun') {
      const m = 4; for (let k = 0; k < m; k++) {
        const j = (l.radius ?? 0.02) * 2; d.set(-dir.x + (frac(Math.sin((s + k) * 3.1) * 999) - 0.5) * j, -dir.y, -dir.z + (frac(Math.sin((s + k) * 7.7) * 777) - 0.5) * j).normalize();
        const c = n ? d.x * n[0] + d.y * n[1] + d.z * n[2] : 0.6; if (c <= 0) continue;
        const h = ctx.occ.first(o, d, 300); if (!h || ctx.isSky(h.faceIndex!)) sum += c / m;
      }
    } else for (const p of pts) {
      P.copy(p); d.subVectors(P, o); const L = d.length(); if (L < 1e-3) continue; d.divideScalar(L);
      const c = n ? d.x * n[0] + d.y * n[1] + d.z * n[2] : 0.5; if (c <= 0) continue;
      let f = 1 / (L * L + 0.12);
      if (l.type === 'spot') { const q = -(d.x * dir.x + d.y * dir.y + d.z * dir.z); f *= smooth(cosO, cosI, q); }
      else if (l.type === 'area') { const q = -(d.x * dir.x + d.y * dir.y + d.z * dir.z); f *= Math.max(0, q) * 0.9 + (q > -0.2 ? 0.06 : 0); }
      const edge = L / range; f *= Math.max(0, 1 - edge * edge);
      if (f * c * l.power < 0.0004) continue;
      const h = ctx.occ.first(o, d, L - 0.02); if (!h) sum += f * c / pts.length;
    }
    const v = sum * l.power; if (v > 0.0002) { idx.push(s); val.push(v); }
  }
  return { idx: Int32Array.from(idx), val: Float32Array.from(val) };
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

parentPort!.on('message', (m: { kind: string } & Record<string, number>) => {
  if (m.kind === 'gather') { gather({ from: m.from, to: m.to }); parentPort!.postMessage({ kind: 'gather' }); }
  else if (m.kind === 'direct') { const r = direct(m.light, m.from, m.to); parentPort!.postMessage({ kind: 'direct', light: m.light, ...r }, [r.idx.buffer, r.val.buffer]); }
});
parentPort!.postMessage({ kind: 'ready' });
