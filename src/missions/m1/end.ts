/** What came of the night: control calls its round once more, as on any evening. Somebody answers, or nobody does. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import type { M1 } from './rules';

const DESK: V3 = [26.3, 1.0, 25.2], RING: V3 = [28.5, 1.25, 29.3];
export function nextRound(g: Game, m: M1, desk: Npc | null, reason: string) {
  const men = m.v.order.map((id) => g.get(id)!), dead = men.find((n) => n.dead), quiet = men.filter((n) => n.alive && n.mode === 'routine'), him = dead ?? quiet.find((n) => n.state.pose === 'stand' && n.state.speed < 0.1) ?? quiet[0], tune = him ? `selcall_${m.v.tune[him.id as keyof typeof m.v.tune]}` : '', head = new THREE.Vector3(); let from: V3 | null = null;
  const call = () => { if (!desk || !him) return; g.sound(tune, DESK, 0.6, { bus: 'voice' }); g.sound(tune, him.head(new THREE.Vector3()), 0.9, { bus: 'voice' }); };
  g.last(dead ? 6 : 5.6, (t, _dt, s) => {
    if (t < 2.3 || !him) s.view([[24.75, 1.95, 27.7], [24.75, 1.8, 27.2]], [27, 1.15, 25.2], 52, t / 2.3);
    s.at(0.25, () => { if (desk) g.sound('radio_squelch', desk.head(new THREE.Vector3()), 0.8, { bus: 'voice' }); else g.sound('phone_ring', RING, 0.9); }); s.at(0.8, call); if (!him || t < 2.3) return;
    // the man they call
    if (dead) dead.model.chestPos(head); else him.head(head);
    s.at(2.3, () => { from = s.beside(head, dead ? 1.7 : 1.5, dead ? 0.9 : 0.1, dead ? undefined : him.yaw, dead ? 0 : 1.3); if (!dead) { him.frozen = true; him.state.speed = 0; } });
    if (from) { const k = (t - 2.3) / 3.7; s.view([from[0] + (head.x - from[0]) * 0.12 * k, from[1], from[2] + (head.z - from[2]) * 0.12 * k], [head.x, head.y, head.z], 50); }
    if (dead) { s.at(3.9, call); return; }
    s.at(2.7, () => { if (him.state.pose === 'stand') him.state.pose = 'radio'; g.sound('radio_squelch', him.head(new THREE.Vector3()), 0.8); g.sound('radio_chatter', him.head(new THREE.Vector3()), 0.8, { delay: 0.25 }); });
    s.at(5, () => { if (desk) g.sound('radio_squelch', him.head(new THREE.Vector3()), 0.6); });
  }, reason);
}
