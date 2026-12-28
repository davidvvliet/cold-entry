/**
 * Once an evening the foreman crosses the usual way of a man in overalls: the loudspeaker calls him to the trap when the rounds lie among the blanks.
 *
 * One hears him before one sees him, and there are two honest ways round him: wait in the arms store until he has gone up again, or walk along the north wall of the trap room, further
 * from him than he knows a face. No rule of its own: what happens if he does see the wrong man is in ./belong.ts. He is never met on the stair: whoever is on it, or beyond the trap
 * room, has it to himself, and the foreman waits, turns aside to the water gate, or stays with Ugo until it is free.
 */
import type { Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import type { V3 } from '../../core/mesh';
import type { Rules } from './rules';
import { C, CUE, S, U, clock } from './plan';

/** call: the loudspeaker has just spoken. down: on the stair, then in the passage. stop: he stands in the passage, because somebody is coming the other way. here: at the trap. up: back to his round. gate: turned aside to the water gate. over: not again tonight. */
type State = 'call' | 'down' | 'stop' | 'here' | 'up' | 'gate' | 'over';
export interface Foreman { s: State; /** since when */ at: number; /** where he was at the last checkpoint */ p?: V3; said?: number }
export const NEAR = 'The foreman is coming down. Wait in the arms store until he has gone, or keep to the north wall of the trap room.';
const BELOW = ['arms store', 'trap room'], NARROW = ['back stair', 'understage'], SIDE = ['instruments', 'band room', 'pit corridor'], LANDING: V3 = [-13.6, C, -12.45], DOOR: V3 = [-5.3, U, -7.6];

export function foreman(g: Game, r: Rules) {
  const v = g.vars as { foreman?: Foreman }, w = r.rule, me = () => g.get('bassan'), ugo = () => g.get('ugo'), p = g.player.pos, D = 180 / Math.PI;
  /** On Expert he knows his men from so far off that he has to stand further from the wall. */ const spot: V3 = g.skill.expert ? [-0.5, U, -2.8] : [0.2, U, -4.2], mate: V3 = [spot[0] - 1.9, U, spot[2] - 0.2];
  const to = (s: State) => { v.foreman!.s = s; v.foreman!.at = g.time; }, over = () => { const n = me(), u = ugo(); if (n) { n.d.speed = pace; w.release(n); } if (u) w.release(u); w.glance = null; to('over'); }; let pace: number | undefined, coughed = false, step = 0;
  const stay = (n: Npc) => w.lead(n, [{ p: [...spot], wait: 1e9, pose: 'clipboard', yaw: Math.atan2(-(mate[0] - spot[0]), -(mate[2] - spot[2])) * D }], over);
  const down = (n: Npc) => { w.lead(n, [{ p: [...DOOR], wait: 1.1, pose: 'clipboard' }, { p: [...spot], wait: 1e9, pose: 'clipboard', yaw: Math.atan2(-(mate[0] - spot[0]), -(mate[2] - spot[2])) * D, on: () => { if (v.foreman!.s === 'down') to('here'); } }], over); const u = ugo(); if (u && !w.busy(u) && u.mode === 'routine') w.lead(u, [{ p: [...mate], wait: 1e9, yaw: Math.atan2(-(spot[0] - mate[0]), -(spot[2] - mate[2])) * D }]); };
  const up = (n: Npc) => { n.d.speed = 1.45; w.lead(n, [{ p: 'f_west', wait: 1 }], over); const u = ugo(); if (u) w.release(u); }, gate = (n: Npc) => { to('gate'); w.lead(n, [{ p: [-5.0, C, -15.6], wait: 1e9, pose: 'clipboard' } as Stop], over); const u = ugo(); if (u) w.release(u); };
  const put = (n: Npc, at: V3) => { n.pos.set(...at); n.prev.copy(n.pos); }, free = () => { w.glance = { id: 'bassan', len: g.skill.expert ? 2 : 3, from: 0 }; };
  // who waits on a bench until the next cue finds him gone
  w.skips.push(() => { if (v.foreman && v.foreman.s !== 'over') over(); });
  let back = g.restoring && !!v.foreman && v.foreman.s !== 'over' && v.foreman.s !== 'call';
  g.every(0.1, () => {
    const n = me(); if (!n || g.over) return; pace ??= n.d.speed; const a = w.area();
    if (!v.foreman) { if (r.v.box) v.foreman = { s: w.s.on === 'stagehand' && g.time < CUE.change - 6 && !g.alarmed && g.get('livia')?.alive ? 'call' : 'over', at: g.time }; return; }
    const f = v.foreman, t = g.time - f.at; if (f.s === 'over') return; if (!n.alive || g.alarmed || r.done) { over(); return; }
    if (back) { back = false; put(n, f.p ?? LANDING); free(); if (f.s === 'here') { const u = ugo(); if (u) { put(u, mate); w.lead(u, [{ p: [...mate], wait: 1e9, yaw: -90 }]); } stay(n); } else if (f.s === 'up') up(n); else if (f.s === 'gate') gate(n); else { to('down'); down(n); } return; }
    if (n.mode !== 'routine' && f.s !== 'call') return; if (f.s !== 'call') f.p = n.pos.toArray() as V3;
    const hears = BELOW.includes(a) || a === 'understage', stair = n.pos.x < -12.1, going = f.s === 'down' || f.s === 'up' || f.s === 'gate';
    // his shoes on the concrete, and his chest: one hears him through the doors
    if (going && stair && hears && n.state.speed > 0.3 && (step += 0.1) > 0.55) { step = 0; g.sound('step_concrete', n.pos.toArray() as V3, 0.9, { ref: 5 }); } if (f.s === 'down' && !coughed && t > 0.9) { coughed = true; g.sound('cough', [n.pos.x, n.pos.y + 1.6, n.pos.z], 1, { ref: 6 }); }
    if (f.s === 'call') {
      if (!f.said && t > 2.2) { f.said = 1; g.sound('radio_squelch', undefined, 0.5); g.tell('Loudspeaker: "Signor Bassan, to the trap, please."' + (g.skill.easy ? ' ' + NEAR : '')); }
      if (t < 3.6) return; if (!BELOW.includes(a) || (a === 'trap room' && p.x < 0) || n.mode !== 'routine' || w.busy(n)) { if (t > 20) over(); return; }
      to('down'); f.said = 0; put(n, LANDING); free(); down(n); return;
    }
    if (f.s === 'down') { if (!BELOW.includes(a)) { if (stair) gate(n); else if (n.pos.x < -6.3 && a === 'understage') { to('stop'); w.lead(n, [{ p: n.pos.toArray() as V3, wait: 1e9, pose: 'clipboard' }], over); } } return; }
    if (f.s === 'stop') { if (a !== 'understage') { to('down'); down(n); } return; }
    if (f.s === 'gate') { if (BELOW.includes(a) || (p.y > S - 0.4 && a !== 'back stair')) over(); return; }
    if (f.s === 'up') {
      if (n.pos.y > S - 0.3 && n.pos.x > -12) { over(); return; } if (a !== 'back stair' && !(a === 'understage' && !stair)) return;
      if (!stair) { to('here'); f.said = 3; f.at -= 16; stay(n); return; } if (p.y > n.pos.y + 0.5 && !(n.pos.y > S - 1 && p.y > S + 1.5)) gate(n); return;
    }
    // at the trap: he counts, he grumbles, and goes when nobody is on his way
    const near = BELOW.includes(a) && n.pos.distanceTo(p) < 13, say = (k: number, at: number, text: string) => { if ((f.said ?? 0) === k && t > at) { f.said = k + 1; if (near) g.tell(text); } };
    say(0, 1.6, 'Bassan: "Four ropes. Three weights, and one wedge. Where is my wedge?"'); say(1, 8, 'Ugo: "Under your foot, Signor Bassan."'); say(2, 13.5, `Bassan: "Hm. At ${clock(CUE.trap)} he goes down, and gently. He is a general, not a piano."`);
    if (t < 18) return; const busy = NARROW.includes(a), west = SIDE.includes(a) || (a === 'trap room' && p.x < 1.5); if (busy || (west && t < 80)) return; if (west) free(); to('up'); up(n);
  });
}
