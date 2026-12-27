/** Whoever has to wait on this train is not left alone with the clock: after forty quiet seconds in one place something happens nearby, at most twice in a run, and each of these can be used.
 *  signal   a signal at caution: the train crawls for half a minute. One could jump off with the case now; a step is heard further; everything after it comes later.
 *  wireless a passenger behind a bolted door has found waltzes: for a minute nobody in that coach hears much else.
 *  plates   the cook drops a stack of them: the waiter goes to help him, and the bar stands empty. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Stop } from '../../actors/npc';
import { hash } from '../../core/rng';
import { DOORS } from './build';
import { P, RAMPS, STATIONS, where } from './plan';
import type { People } from './people';
import type { World } from './world';

type Kind = 'signal' | 'wireless' | 'plates';
export function chance(g: Game, w: World, pp: People) {
  const v = g.vars as unknown as { missed?: boolean; mine?: boolean; chance?: { t: number; had: Kind[] } }, c = (v.chance ??= { t: g.time, had: [] }), pl = g.player, at = pl.pos.clone(); let still = 0, tune: { x: number; end: number } | null = null;
  const mask = g.masking; g.masking = (p) => { const m = mask(p); return tune && g.time < tune.end && Math.abs(p.x - tune.x) < 9 && Math.abs(p.z) < 1.5 && p.y < 2.6 ? Math.max(m, 0.55) : m; };
  /** nothing on the timetable for so many seconds */
  const clear = (s: number) => { const t = w.time(), far = (l: { at: number; dur: number }[], pad: number) => l.every((q) => t > q.at + q.dur + 5 || t < q.at - pad); return !w.bore && w.until(pl.pos.x) > s && far(RAMPS, s + 15) && far(STATIONS, s) && g.time - w.brakes > 60; };
  const happen: Record<Kind, () => void> = {
    signal: () => { w.slow = g.time; g.sound('train_whistle', [-6, 3, 0], 0.8, { ref: 14 }); g.sound('train_brake', undefined, 0.55); g.after(5, () => g.note(`A signal at caution. She crawls for half a minute: I could get off here, now. ${g.skill.expert ? 'After that everything comes about 20 seconds later than printed.' : 'After that everything comes about 20 seconds later. I have put the list right.'}`)); },
    wireless: () => { const i = Math.max(2, Math.min(3, where(pl.pos.x).i)), room = i === 2 ? 'c' : hash(g.time) < 0.5 ? 'a' : 'c', p = P(i, DOORS[room], 1.4, 1.0), l = g.loop('gramophone_waltz', p, 0.0001, { ref: 3, rate: 1, bus: 'sfx', r: 40 }); tune = { x: p[0], end: g.time + 70 }; l.gain(1.1, 1.5); g.sound('radio_squelch', p, 0.9, { ref: 3 }); g.after(68, () => l.gain(0.0001, 1.2)); g.after(71, () => { l.stop(); g.sound('knock_door', p, 0.6); }); g.after(4, () => g.tell('A passenger has found waltzes on his wireless. In this coach nobody will hear much else for a minute.')); },
    plates: () => { const p = new THREE.Vector3(...P(4, 6, 0.6, 0.6)), n = g.get('laszlo'); for (const [t, s, k] of [[0, 'glass_break', 1.4], [0.18, 'glass_break', 1.2], [0.5, 'glass_clink', 1.2], [0.9, 'glass_clink', 0.9]] as const) g.after(t, () => g.sound(s, p, k, { ref: 5 })); if (n?.alive && n.mode === 'routine') { const back = n.d.route, S = (q: string, wait: number, o: Partial<Stop> = {}): Stop => ({ p: q, wait, ...o }); pp.send(n, [S('l_pass', 34, { pose: 'operate' }), S('l_bar', 1, { on: () => pp.send(n, back) })]); } g.after(3, () => g.tell('Somebody in the kitchen has dropped a stack of plates. The waiter has gone to help him pick them up.')); },
  };
  g.every(0.5, () => {
    if (pl.pos.distanceTo(at) > 3) { at.copy(pl.pos); still = 0; } else still += 0.5; if (still < 40 || g.over || g.alarmed || w.loose || v.missed || pp.hunt) return;
    // whoever has the case and stands in the cold is offered a way off before the ramp: he hears the whistle and the brakes, and has half a minute to make up his mind
    if (v.mine && !c.had.includes('signal') && where(pl.pos.x).gap && w.outside(pl.pos) && clear(30) /* 600 m of open line; slowing down and crawling take 250, picking up again 170 */) { c.had.push('signal'); c.t = g.time; still = 0; if (g.timeScale > 1) g.timeScale = 1; busy.until = g.time + 6; happen.signal(); return; }
    if (c.had.length > 1 || g.time - c.t < 110) return; const i = where(pl.pos.x).i, can: Kind[] = []; if (i > 0 && i < 4 && clear(25)) can.push('wireless'); if (i > 2 && i < 7 && clear(12) && g.get('laszlo')?.alive) can.push('plates');
    const l = can.filter((k) => !c.had.includes(k)); if (!l.length) return; const k = l[Math.floor(hash(Math.floor(g.time * 2)) * l.length) % l.length]; c.had.push(k); c.t = g.time; still = 0; if (g.timeScale > 1) g.timeScale = 1; busy.until = g.time + 6; happen[k]();
  });
}
/** The fast watch stands still so long, so that he hears what happens in his own time. */
export const busy = { until: -1 };
