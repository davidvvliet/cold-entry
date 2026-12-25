/** The boat calls for the man who is not coming. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';

const HORN: V3 = [0, 5.2, 3], BROW: V3 = [-7.2, 1.3, -8];
export function lastCall(g: Game, reason: string) {
  g.complete('out');
  const v = g.get('varga')!, c = v.model.chestPos(new THREE.Vector3()); let from: V3 | null = null;
  g.last(6, (t, _dt, s) => {
    if (t < 3 || !from) s.view([[-9.2, 2.5, -15.5], [-9.0, 2.3, -14.6]], [-1.5, 1.7, 0], 62);
    s.at(0.2, () => g.sound('horn_sub', HORN, 0.8)); s.at(1.9, () => { g.sound('radio_squelch', BROW, 1, { bus: 'voice' }); g.sound('radio_chatter', BROW, 1, { bus: 'voice', delay: 0.2 }); s.text = '"Commodore to the boat. Commodore Varga to the boat."'; });
    // and the place where he is, if he lies where he can be seen: his own set calls him
    s.at(3, () => { if (v.dead && c.y > -2) from = s.over(v); if (from && g.pipe.drawn === 'real') g.still = { pos: [(from[0] + c.x) / 2, c.y + 1.7, (from[2] + c.z) / 2], col: [0.62, 0.46, 0.29], range: 5 }; /* as from the candles: in the realistic picture he lies in the dark */ }); if (t < 3) return; if (from) { const k = 0.1 * (t - 3) / 3; s.view([from[0] + (c.x - from[0]) * k, from[1], from[2] + (c.z - from[2]) * k], [c.x, c.y, c.z], 52); }
    s.at(3.7, () => { s.text = ''; }); s.at(4.1, () => { g.sound('radio_squelch', from ? c : BROW, 0.9, { bus: 'voice' }); g.sound('radio_chatter', from ? c : BROW, 0.7, { bus: 'voice', delay: 0.2 }); }); s.at(5.3, () => g.sound('radio_squelch', from ? c : BROW, 0.8, { bus: 'voice' }));
  }, reason);
}
