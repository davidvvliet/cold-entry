/** The chain on the steel door of the cinema. Taut over the lever while the door is chained, on both sides; afterwards it hangs from its ring beside the frame and rattles when somebody pulls it. Hung at the start, not built in: the baked light stays as it is. */
import * as THREE from 'three';
import { bx, chain, cy, rod, torus, type PropFn } from '../../props/kit';
import { props } from '../../props/index';
import type { Game } from '../../game';
import { B } from './plan';

/** Ring at the origin, wall behind it at x = 0, he stands at +x. o.on: over the lever, 0.32 along z times o.s; else hanging. */
const m9_chain: PropFn = (b, o = {}) => {
  const st = o.out ? 'galvanised#glow0.14' : 'galvanised', s = o.s ?? 1; /* outside it hangs in the dark, and it must be seen to be thought of */ bx(b, 'rig_iron', 0.012, 0.12, 0.1, 0.006, -0.06, 0, { bevel: 0.003 }); for (const y of [-0.04, 0.04]) for (const z of [-0.033, 0.033]) cy(b, st, 0.007, 0.007, 0.008, 0.012, y - 0.004, z, { seg: 6 }); torus(b, st, 0.024, 0.006, [0.03, -0.012, 0], { rot: [0, 0, 0], seg: 10, tube: 5 });
  const run = (p: [number, number, number][]) => { for (let i = 0; i + 1 < p.length; i++) chain(b, st, p[i], p[i + 1], { link: 0.05, r: 0.0055 }); };
  if (o.on) { const z = s * 0.32; run([[0.03, -0.03, 0], [0.035, -0.17, z * 0.34], [0.03, -0.17, z * 0.7], [-0.026, -0.05, z]]); run([[-0.026, 0.0, z], [0.03, -0.09, z * 0.66], [0.04, -0.1, z * 0.32], [0.03, -0.03, 0]]); run([[0.004, -0.04, z], [0.02, -0.3, z * 1.02]]); rod(b, 'brass', [-0.026, -0.06, z], [-0.026, 0.02, z], 0.007, { seg: 5 }); }
  else { run([[0.03, -0.03, 0], [0.034, -0.3, 0.012], [0.03, -0.66, 0]]); run([[0.03, -0.03, 0.012], [0.05, -0.24, 0.05], [0.04, -0.42, 0.03]]); }
};
props.m9_chain = m9_chain;
const RING = 6.99, Y = B + 1.16, OUT = 39.0, IN = 38.8;
export function chains(g: Game) {
  const L = g.level; let was: boolean | null = null, swing = 0; const names = ['chain_out', 'chain_in'];
  const put = () => { const off = !!g.vars.chain; if (was === off) return; was = off; for (const [i, x] of [OUT, IN].entries()) { L.removeDyn(names[i]); L.addDyn(names[i], 'm9_chain', [x, Y, RING], i ? 180 : 0, { on: !off, s: i ? 1 : -1, out: !i }, false); } };
  put(); g.every(0.1, put);
  g.every(1 / 60, () => { if (swing <= 0) return; swing = Math.max(0, swing - 1 / 60 / 2.6); for (const n of names) { const o = L.dyn[n]; if (o) o.rotation.x = Math.sin(swing * 26) * 0.1 * swing * swing; } });
  // whoever pulls at it is heard: by the men near him in the quarters, and out in the gale by the one who walks the deck
  const pull = (at: THREE.Vector3) => {
    swing = 1; g.sound('chain_snap', at, 0.8, { rate: 0.9 }); g.after(0.22, () => g.sound('chain_link', at, 3)); g.after(0.5, () => g.sound('chain_link', at, 2.4)); g.noise(at, g.skill.easy ? 9 : 14, 'odd');
    const n = g.get('sorley'); if (!n?.alive || n.mode !== 'routine' || Math.hypot(n.pos.x - at.x, n.pos.z - at.z) > 26 || Math.abs(n.pos.y - B) > 5.5) return; const here = new THREE.Vector3(OUT + 0.8, B + 1, RING); g.after(0.6, () => { if (n.alive && n.mode === 'routine' && !g.alarmed) { n.investigate(here, 'hear'); n.wary = Math.min(1, n.wary + 0.28); } });
  };
  for (const [id, x] of [['rattle', OUT + 0.05], ['rattle2', IN - 0.05]] as const) { const at = new THREE.Vector3(x, Y - 0.35, RING); let free = 0; g.interact({ id, word: 'rattle the chain', pos: at, r: 0.34, once: false, when: () => !!g.vars.chain && g.time > free, use: () => { free = g.time + 4; pull(at); } }); }
}
