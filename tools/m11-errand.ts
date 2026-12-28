/** Can a man get to the valve, whatever stands open? Crate in each place, grille shut and open, rear door up and down. */
import * as THREE from 'three';
export async function errand(c: any) {
  for (const load of ['rail', 'mat', 'aside', 'tail']) for (const hole of [false, true]) for (const from of [-1.6, 1.6]) {
    const g = new c.Game(c.pipe, c.input, c.m, c.skill); await g.load(() => { /* no bar */ }); g.silent = true; g.begin(null); const run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) { g.step(1 / 120); g.step(1 / 120); } }; const { air, load: L, men } = (globalThis as any).t1, a = air.c;
    a.show = 0; a.fore = a.aft = 2400; a.set = { fore: 1, aft: 1 }; a.horn = false; g.player.place(new THREE.Vector3(10.9, -1.25, 0), 0); g.input.crouchOn = true; const q = g.level.grates.find((o: any) => o.d.id === 'g_aft'); if (!hole) { q.open = false; } if (load === 'tail') { a.rd = false; } L.s.at = load; L.s.to = null; L.s.chains = false; L.set(); run(1);
    const m = men[0]; m.n.pos.set(27.0, 0, from); m.n.prev.copy(m.n.pos); m.n.d.sight = 0; m.errand(); let t = 0; for (; t < 40 && !(m.n.state.pose === 'operate'); t += 0.5) run(0.5); console.log(`crate ${load}, hole ${hole ? 'open' : 'shut'}, from the ${from < 0 ? 'left' : 'right'}: ${t < 40 ? 'there after ' + t.toFixed(1) + ' s' : `STUCK at ${m.n.pos.x.toFixed(2)},${m.n.pos.z.toFixed(2)}`} ${m.n.mode}`);
  } return 'done';
}
