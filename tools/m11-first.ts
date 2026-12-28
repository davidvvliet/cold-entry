/** The first minute without a hand on the keys: what do the two men and the numbers do, and does he see it from where he crouches? */
import * as THREE from 'three';
export async function first(c: any) {
  const g = new c.Game(c.pipe, c.input, c.m, c.skill); await g.load(() => { /* no bar */ }); g.silent = true; g.begin(null); const T = () => (globalThis as any).t1; let last = '';
  for (let t = 0; t < 75; t += 1 / 60) { g.step(1 / 120); g.step(1 / 120); const m = T().men[0], a = T().air.c, h = m.n.head(new THREE.Vector3()), e = g.player.head(new THREE.Vector3()), see = g.level.physics.clear('sight', e, h); const s = `show ${a.show} ${m.s.mask}${m.s.sock} bell ${+a.horn} sees him ${see}`; if (s !== last || Math.round(t * 60) % 180 === 0) { last = s; console.log(`${t.toFixed(1)} s  aft ${a.aft.toFixed(0)}  hadek x ${m.n.pos.x.toFixed(1)}  ${s}  sus ${m.n.sus.toFixed(2)} ${m.n.mode}`); } } return 'done';
}
