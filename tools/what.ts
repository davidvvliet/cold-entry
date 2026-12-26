// npx tsx tools/what.ts <mission> x,y,z,yaw,pitch ...   Which surfaces a camera place sees (the places of tour.ts and hd-shot.mjs), most seen first, with their share of the picture.
import { Vector3 } from 'three'; import { loadLevel, prepare } from './bake-common';
const [id, ...views] = process.argv.slice(2), log = console.log; console.log = console.error;
const names: string[] = [], ids = new Proxy({} as Record<string, [number, number, number]>, { get: (_, k: string) => { let i = names.indexOf(k); if (i < 0) i = names.push(k) - 1; return [i + 1, i + 1, i + 1]; } });
const b = await loadLevel(id), c = prepare(b, ids), d = new Vector3(), e = new Vector3(), u = new Vector3(), r = new Vector3(), q = new Vector3(), R = Math.PI / 180;
for (const v of views) {
  const [x, y, z, yaw, pit] = v.split(',').map(Number), n = new Map<string, number>(); let all = 0; e.set(x, y, z); d.set(-Math.sin(yaw * R) * Math.cos(pit * R), Math.sin(pit * R), -Math.cos(yaw * R) * Math.cos(pit * R)); r.set(Math.cos(yaw * R), 0, -Math.sin(yaw * R)); u.crossVectors(r, d);
  for (let i = 0; i < 48; i++) for (let j = 0; j < 27; j++) { const t = Math.tan(32.5 * R); q.copy(d).addScaledVector(r, ((i + 0.5) / 24 - 1) * t * 16 / 9).addScaledVector(u, (1 - (j + 0.5) / 13.5) * t).normalize(); const h = c.occ.first(e, q, 200); all++; const f = h?.faceIndex; let k = 'nothing'; if (f != null) { if (c.isSky(f)) k = 'sky'; else { const s = c.sampleAt(f, e.clone().addScaledVector(q, h!.distance)); k = names[Math.round(c.albedo[s * 3]) - 1] ?? '?'; } } n.set(k, (n.get(k) ?? 0) + 1); }
  log(v, '\n  ', [...n].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, m]) => `${k} ${Math.round(100 * m / all)}%`).join(', '));
}
process.exit(0);
