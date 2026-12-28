/** The cable trench for whoever crawls through it for the first time: which branch goes where, what is over his head, and what to do about it. Nothing here is baked. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { MeshBuilder, type V3 } from '../../core/mesh';
import { toDynamic } from '../../core/toMesh';
import { hang } from '../hung';
import type { B } from './kit';

/** The branches: where they leave the main line, which way (-1 north, 1 south), and what is written at the mouth. */
const ROAD = 28, HALF = 0.55, ARMS = { radar: { x: 10.2, s: -1, end: 14.4, sign: 'RADAR' }, power: { x: 19, s: 1, end: 36.65, sign: 'POWER' }, radio: { x: 44, s: -1, end: 8.15, sign: 'RADIO' } } as const;
export type Arm = keyof typeof ARMS;
/** In the mouth of the north branch the four cables of the main line ran straight across, as if there were no way in. Their triangles come out here and `trenchMarks` leads them over the mouth instead. The corners stay in the lists: the baked light counts them. */
const CUT = [8.977, 11.96] as const, Z = 27.52;
export function openMouth(b: B) {
  for (const [key, p] of b.detail.parts) {
    if (!/^(plastic_black|pipe_lagged|galvanised_b)$/.test(key)) continue; const post = key === 'galvanised_b', [x0, x1] = post ? [10.3, 10.65] : [CUT[0] - 0.02, CUT[1] + 0.02], keep: number[] = [];
    for (let i = 0; i < p.idx.length; i += 3) { let inside = true; for (let k = 0; k < 3 && inside; k++) { const v = p.idx[i + k] * 3, x = p.pos[v], y = p.pos[v + 1], z = p.pos[v + 2]; inside = x > x0 && x < x1 && y > -1.21 && y < -0.42 && z > 27.4 && z < 27.62; } if (!inside) keep.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); }
    p.idx.length = 0; for (const q of keep) p.idx.push(q);
  }
}

const LAMP: V3 = [10.2, -0.42, 28.53];
/** The cables over the mouth, a plate at every branch, and one weak lamp opposite the branch nobody found. */
export function trenchMarks(g: Game, power: () => boolean) {
  const over = (m: MeshBuilder) => { for (let c = 0; c < 4; c++) {
    /* the same four as in `cables`: up before the mouth, over it two by two under the rim, and down again */ const y0 = -0.88 + c * 0.13, y1 = -0.075 - (c % 2) * 0.075, z = Z + (c < 2 ? 0.015 : -0.045), r = 0.026 + 0.008 * ((c * 7) % 3), a = CUT[0], e = CUT[1], k = (3 - c) * 0.05;
    m.tube(c === 1 ? 'pipe_lagged' : 'plastic_black', [[a, y0, Z], [a + 0.16, y0 + 0.02, Z], [a + 0.3 + k, (y0 + y1) / 2, z], [a + 0.44 + k, y1 - 0.02, z], [a + 0.62 + k, y1, z], [10.2, y1 - 0.012, z], [e - 0.62 - k, y1, z], [e - 0.44 - k, y1 - 0.02, z], [e - 0.3 - k, (y0 + y1) / 2, z], [e - 0.16, y0 + 0.02, Z], [e, y0, Z]], r, { seg: 5 });
  } for (const x of [9.6, 10.8]) m.box('galvanised_b', [0.03, 0.17, 0.11], [x, -0.115, 27.5], { tess: 9 }); };
  const m = new MeshBuilder(); over(m); const o = toDynamic(m, over); g.level.scene.add(o); o.updateMatrixWorld(true); g.level.lightObj(o, new THREE.Vector3(10.2, -0.35, 27.9));
  // a plate hangs from the rim in every mouth, to be read from both sides by whoever comes crawling
  for (const a of Object.values(ARMS)) for (const side of [-1, 1]) {
    const right = side * a.s < 0 /* seen from the east he looks west, and north is on his right */;
    hang(g, { at: [a.x + side * 0.004, -0.155, ROAD + a.s * 0.21], yaw: side * 90, w: 0.4, h: 0.13, px: 900, draw: (q, w, h) => {
      q.fillStyle = '#c9a227'; q.fillRect(0, 0, w, h); q.strokeStyle = '#1a1713'; q.lineWidth = h * 0.05; q.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9); q.fillStyle = '#1a1713'; q.textBaseline = 'middle'; q.textAlign = 'center'; q.font = `bold ${Math.round(h * 0.6)}px "Arial Narrow", Arial, sans-serif`;
      q.fillText(a.sign, w * (right ? 0.42 : 0.58), h * 0.54, w * 0.6); const x = right ? w * 0.93 : w * 0.07, d = right ? -1 : 1, t = h * 0.27; q.beginPath(); q.moveTo(x, h / 2); q.lineTo(x + d * t * 1.3, h / 2 - t); q.lineTo(x + d * t * 1.3, h / 2 + t); q.fill();
      q.fillStyle = 'rgba(96,48,16,.5)'; for (const [u, v, n] of [[0.02, 0.1, 0.05], [0.9, 0.82, 0.08], [0.3, 0.9, 0.12], [0.62, 0.02, 0.07]]) q.fillRect(w * u, h * v, w * n, h * 0.09);
    } });
  }
  // the lamp burns on the same current as the others. It is for the eye only, as `still` says: guards see no better by it, and nobody sees into the trench but from straight above
  const lamp = (['trLampOn', 'trLampOff'] as const).map((id) => g.level.addDyn(id, 'bulb_cage', LAMP, 180, { on: id === 'trLampOn' }, false));
  g.every(1 / 20, () => { const on = power(), p = g.player.pos, d = Math.hypot(p.x - LAMP[0], p.z - LAMP[2]), k = on && p.y < -0.6 ? Math.min(1, Math.max(0, (12 - d) / 4)) : 0, w = k * (g.pipe.drawn === 'real' ? 0.5 : 0.8); lamp[0].visible = on; lamp[1].visible = !on; g.still = k > 0 ? { pos: [LAMP[0], LAMP[1] - 0.1, LAMP[2] - 0.22], col: [w, w * 0.7, w * 0.4], range: 5 } : null; }, 0);
}

/** On Normal: how he gets from where he is to the end of that branch. It knows on which piece of the trench he lies. */
export function wayTo(p: THREE.Vector3, to: Arm): string {
  const a = ARMS[to], END = { radar: 'It ends in a cellar under the hut.', power: 'It ends under a grating in the hall.', radio: 'It ends under the store room.' }[to], dir = (s: number) => (s < 0 ? 'north' : 'south');
  if (p.y > -0.6 && !(to === 'radar' && p.x > 9.3 && p.x < 12.7 && p.z > 11.8 && p.z < 14.5 && p.y < 1)) return `Back into the cable trench. The branch marked ${a.sign} leaves it to the ${dir(a.s)}. ${END}`;
  const inArm = (k: Arm) => Math.abs(p.x - ARMS[k].x) < (k === 'radar' && p.z < 14.5 ? 2.5 : 0.75) && (p.z - ROAD) * ARMS[k].s > HALF + 0.05;
  if (inArm(to)) return to === 'radar' ? 'This branch ends under it. Step up on the concrete block, lift the plate over your head, then {jump}.' : `The grating is above you, at the end.${to === 'power' ? '' : ' It opens into the store room of the radio house.'}`;
  const other = (Object.keys(ARMS) as Arm[]).find(inArm), back = other ? `Back ${dir(-ARMS[other].s)} to the main line, then ` : '', from = other ? ARMS[other].x : p.x, d = a.x - from;
  const turn = Math.abs(d) < 1.6 ? `the branch marked ${a.sign} is right here, to the ${dir(a.s)}` : `${d > 0 ? 'east' : 'west'} along the trench to the branch marked ${a.sign}, on the ${dir(a.s)} side`, s = back + turn; return `${s[0].toUpperCase()}${s.slice(1)}. ${END}`;
}

/** What each lid opens into. Two of them lie a metre apart and only one leads into the hall. */
const LIDS: Record<string, [from_below: string, inside: string]> = { lid_truck: ['lift the grating, out into the yard', ''], lid_jeep: ['lift the grating, out into the yard', ''], lid_hall: ['lift the grating to the generator hall', ''], lid_store: ['lift the grating to the store room', ''], lid_hut: ['lift the plate to the radar hut', ''] };
export function lids(g: Game) {
  const all = g.level.grates.filter((q) => LIDS[q.d.id]); let under: (typeof all)[number] | undefined;
  g.every(0.05, () => {
    const p = g.player.pos; under = undefined;
    for (const q of all) { const [x, y, z] = q.d.pos, below = p.y < y - 0.6; q.d.word = below ? LIDS[q.d.id][0] : 'lift the lid of the cable trench'; if (q.open && below && p.y > y - 2.4 && Math.abs(p.x - x) < q.d.size[0] / 2 + 0.05 && Math.abs(p.z - z) < q.d.size[1] / 2 + 0.05) under = q; }
    /* under an open lid the key takes him out over whichever edge is free, wherever he looks */ g.player.anySide = !!under;
  }, 0);
  g.offer = () => { if (!under || g.player.mantle || g.drag) return null; return under.d.id === 'lid_hut' && g.input.crouch ? { key: 'crouch', word: 'stand up under the open hatch' } : g.player.ledge() ? { key: 'jump', word: under.d.id === 'lid_hut' ? 'climb up through the hatch' : 'climb out' } : null; };
}
