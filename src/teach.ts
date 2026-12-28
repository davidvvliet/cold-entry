/**
 * Normal: the keys a newcomer does not think of, each told once, at the moment it would help him, and only if he has not used it himself.
 * One at a time, never over another line and never while somebody is after him. Reload, jam and crouch stand under the dot instead (`Game.hint`).
 */
import * as THREE from 'three';
import type { Game } from './game';
import type { Action } from './core/input';
import type { Npc } from './actors/npc';

interface Lesson { id: string; /** using one of these is knowing it */ keys: Action[]; when: () => string | null }
/** So long after one lesson the next has to wait. */ const REST = 14;

export function teach(g: Game) {
  if (!g.skill.easy) return; const p = g.player, a = new THREE.Vector3(), b = new THREE.Vector3(), v = g.vars as { taught?: string[] }, told = () => (v.taught ??= []); let last = -99, stood = 0;
  const calm = (n: Npc) => n.alive && !n.hidden && !n.frozen && n.hostile && n.mode === 'routine', flat = (n: Npc) => Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z), level = (n: Npc) => Math.abs(n.pos.y - p.pos.y) < 1.2;
  const ahead = (n: Npc) => (-Math.sin(p.yaw) * (n.pos.x - p.pos.x) - Math.cos(p.yaw) * (n.pos.z - p.pos.z)) / (flat(n) || 1), sees = (n: Npc) => g.level.physics.clear('sight', p.head(a), n.model.chestPos(b));
  /** how far he turns to me: 1 to my face, -1 away */ const faces = (n: Npc) => (-Math.sin(n.yaw) * (p.pos.x - n.pos.x) - Math.cos(n.yaw) * (p.pos.z - n.pos.z)) / (flat(n) || 1);
  /** He stands close to the end of a wall and somebody is behind it: which side would show him that man? */
  const corner = (): 'left' | 'right' | null => {
    if (p.inVent || p.crouchT > 0.5 || stood < 0.8) return null; const e = p.head(new THREE.Vector3()), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    for (const n of g.npcs) { if (!calm(n) || !level(n) || flat(n) > 14 || ahead(n) < 0.5 || sees(n)) continue; const c = n.model.chestPos(b); for (const s of [-1, 1] as const) { a.set(e.x + rx * s * 0.45, e.y, e.z + rz * s * 0.45); if (g.level.physics.clear('move', e, a) && g.level.physics.clear('sight', a, c)) return s < 0 ? 'left' : 'right'; } } return null;
  };
  const lessons: Lesson[] = [
    { id: 'behind', keys: ['takedown'], when: () => (g.npcs.some((n) => calm(n) && level(n) && flat(n) < 4 && ahead(n) > 0.6 && faces(n) < -0.3 && sees(n)) ? 'He has his back to you. Come close and press {takedown}. Nobody hears it.' : null) },
    { id: 'walk', keys: ['walk'], when: () => (p.speed > 2.6 && !p.inVent && g.npcs.some((n) => calm(n) && level(n) && flat(n) < 9) ? 'Running is heard up to nine metres away. Hold {walk} and walk: hardly a sound.' : null) },
    { id: 'lean', keys: ['lean', 'leanL', 'leanR'], when: () => { const s = corner(); return s && `A corner. Hold {lean} and press {${s}}: your head comes out, the rest of you stays behind the wall.`; } },
    { id: 'coin', keys: ['throw'], when: () => (g.coins > 0 && p.crouchT > 0.5 && stood > 4 && !p.inVent && g.npcs.some((n) => calm(n) && level(n) && flat(n) < 12 && ahead(n) > 0.6 && faces(n) > 0.2 && n.state.speed < 0.1 && sees(n)) ? '{throw} throws a coin. He goes to where it falls. You go the other way.' : null) },
    { id: 'reload', keys: ['reload'], when: () => { const q = g.pistol, n = (q.magIn ?? 0) + (q.canFire ? 1 : 0); return g.gun === q && !q.action && n > 0 && n <= 4 && q.roundsTotal - n >= 5 && g.stats.shots > 0 ? `${['', 'One round', 'Two rounds', 'Three rounds', 'Four rounds'][n]} left. {reload} puts in a full magazine.` : null; } },
  ];
  // what he does himself he need not be told
  g.every(1 / 30, () => { for (const l of lessons) if (!told().includes(l.id) && l.keys.some((k) => g.input.held.has(k))) told().push(l.id); });
  g.every(0.2, () => {
    stood = p.speed < 0.15 && p.grounded ? stood + 0.2 : 0; const n = g.lastNote;
    /* the only one that comes while they are after him: it is about just that */ if (g.stand.held() && !told().includes('door') && !g.done && !p.dead && !(n && g.time - n.at < 4 + n.text.length * 0.045) && !g.input.held.has('notebook')) { told().push('door'); last = g.time; g.tell('They know where the shots came from, and somebody holds the door. Find another way, or make them look elsewhere.'); return; }
    if (g.done || p.dead || g.alarmed || g.time < 6 || g.time - last < REST || (n && g.time - n.at < 4 + n.text.length * 0.045) || g.input.held.has('notebook')) return;
    if (g.npcs.some((q) => q.mode === 'alert' || q.mode === 'search' || q.mode === 'notice' || q.mode === 'investigate')) return;
    for (const l of lessons) { if (told().includes(l.id)) continue; const t = l.when(); if (!t) continue; told().push(l.id); last = g.time; g.tell(t); return; }
  });
}
