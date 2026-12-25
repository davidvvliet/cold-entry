// npx tsx tools/checks/nav.ts m9_flashpoint "x,y,z" "x,y,z" ...   Walkable grid of a mission without a browser or the simulator (doors open): are the points joined, and which way is shortest? Without points: between the stops named in the mission's marks.
import { Vector3 } from 'three';
import { LevelBuilder } from '../../src/world/builder';
import { buildCollision } from '../../src/world/soup';
import { Physics } from '../../src/world/physics';
import { Nav } from '../../src/world/nav';
const [id, ...pts] = process.argv.slice(2), m = await import(`../../src/missions/${id}`), b = new LevelBuilder(); (m.build ?? m.default.build)(b); b.finish(); const nav = new Nav(new Physics(buildCollision(b)));
const seal = id === 'm9_flashpoint';
const marks = Object.entries(b.marks as Record<string, { pos: [number, number, number] }>); nav.build(marks.map(([, k]) => new Vector3(...k.pos))); console.log('cells', nav.x.length);
if (seal) { const E = (n: number) => nav.x[n] > 38.9, near = (n: number) => Math.abs(nav.y[n] - 15.4) < 0.5 && Math.abs(nav.x[n] - 38.9) < 0.8 && Math.abs(nav.z[n] - 6.3) < 1; nav.links = nav.links.map((l, n) => l.filter((k) => !(near(n) && near(k) && E(n) !== E(k)))); } // the chained door
const at = (s: string) => (s.includes(',') ? new Vector3(...(s.split(',').map(Number) as [number, number, number])) : new Vector3(...b.marks[s].pos));
for (let i = 0; i + 1 < pts.length; i++) { const r = nav.path(at(pts[i]), at(pts[i + 1])); let L = 0; r?.forEach((q, k) => { if (k) L += q.distanceTo(r[k - 1]); }); console.log(pts[i], '->', pts[i + 1], r ? `${L.toFixed(1)} m: ${r.map((q) => [q.x, q.y, q.z].map((v) => v.toFixed(1)).join(',')).join('  ')}` : 'NO WAY'); }
