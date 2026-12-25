// npx tsx tools/ways.ts <mission> [x0 x1 z0 z1 y0 y1]   Which marks of a mission are joined by ways a guard can walk (doors count as open, water as gone); with six numbers also a map of the heights in that box. Takes a second or two.
import { Vector3 } from 'three';
import { LevelBuilder } from '../src/world/builder';
import { Physics } from '../src/world/physics';
import { Nav } from '../src/world/nav';
import { buildCollision } from '../src/world/soup';
const b = new LevelBuilder(); const { build } = await import(`../src/missions/${process.argv[2]}.ts`); build(b); b.finish(); const ph = new Physics(buildCollision(b)), N = new Nav(ph); const t0 = performance.now();
N.build(Object.values(b.marks).map((m) => new Vector3(...m.pos))); console.log('nav', N.x.length, (performance.now() - t0) | 0, 'ms');
const isle = new Int32Array(N.x.length).fill(-1), size: number[] = []; for (let i = 0; i < isle.length; i++) if (isle[i] < 0) { const q = [i], id = size.length; isle[i] = id; for (let k = 0; k < q.length; k++) for (const m of N.links[q[k]]) if (isle[m] < 0) { isle[m] = id; q.push(m); } size.push(q.length); }
const G = new Map<number, string[]>(); for (const [k, m] of Object.entries(b.marks)) { const n = N.nearest(new Vector3(...m.pos)); if (n < 0) { console.log('nowhere', k); continue; } const o = Math.hypot(N.x[n] - m.pos[0], N.z[n] - m.pos[2]); if (o > 0.4) console.log(k, 'off', o.toFixed(2)); const i = isle[n]; if (!G.has(i)) G.set(i, []); G.get(i)!.push(k); } for (const [i, l] of G) console.log(i, size[i], l.join(' '));
const w = process.argv.slice(3).map(Number); if (w.length) { const [x0, x1, z0, z1, y0, y1] = w; for (let k = Math.round(z0 / 0.35); k <= z1 / 0.35; k++) { let s = (k * 0.35).toFixed(2).padStart(6) + ' '; for (let i = Math.round(x0 / 0.35); i <= x1 / 0.35; i++) { let c = '     '; for (let n = 0; n < N.x.length; n++) if (Math.abs(N.x[n] - i * 0.35) < 0.01 && Math.abs(N.z[n] - k * 0.35) < 0.01 && N.y[n] >= y0 && N.y[n] <= y1) c = N.y[n].toFixed(1).padStart(5); s += c; } console.log(s); } }
