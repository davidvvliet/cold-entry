/** What came of the evening, before the report: heard, not seen. Over the water the applause goes on, stops, and then somebody understands. With the chorus it is his own. */
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import type { How } from './rules';
import { GONDOLA, S } from './plan';

interface Scene { at(sec: number, fn: () => void): void; view(from: [V3, V3], to: V3 | [V3, V3], fov?: number): void }
/** g.last where the game has it (src/last.ts; before that the name was something else); without it the report comes at once. */
const last = (g: Game, sec: number, run: (t: number, dt: number, s: Scene) => void, reason: string) => { const l = g as unknown as { last?: unknown }; if (typeof l.last === 'function') l.last(sec, run, reason); else g.after(0.8, () => g.win(reason)); };
const HOUSE: V3 = [-6.5, 3.4, -24.0];

/** The gondola pushes off; the front of the opera in the moonlight grows smaller. */
export function rowed(g: Game, how: How, known: boolean, reason: string) {
  const clap = (how === 'pistol' || how === 'sun') && !known; last(g, clap ? 6.5 : 5, (_t, _dt, s) => {
    s.view([[-6.5, -0.75, -28.5], [-7.4, -0.6, -35]], [[-7.0, 0.8, -24], [-7.6, 2.4, -24]], 58); for (const t of [0.3, 2.1, 3.9]) s.at(t, () => g.sound('water_splash', GONDOLA, 0.35));
    if (clap) { s.at(0.05, () => g.sound('crowd_applause', HOUSE, 0.5, { ref: 14, occlude: false })); s.at(4.7, () => g.sound('scream_far', HOUSE, 1, { ref: 30, occlude: false })); }
    else if (known) s.at(0.8, () => g.sound('scream_far', HOUSE, 0.8, { ref: 30, occlude: false })); else s.at(1.0, () => g.sound('bell_church', [-20, 12, -60], 0.6, { ref: 40, occlude: false }));
  }, reason);
}
/** Between the singers, before the curtain: the lights, the dark house, and two thousand people who mean him too. */
export function bowed(g: Game, reason: string) {
  last(g, 5.5, (_t, _dt, s) => { s.view([[0.5, S + 1.75, -1.7], [0.2, S + 1.45, -1.2]], [[0, 1.2, 9], [0, 4.6, 16]], 62); s.at(0.05, () => g.sound('crowd_applause', [-3, 2, 8], 1, { ref: 14 })); s.at(1.4, () => g.sound('crowd_applause', [4, 4, 11], 1, { ref: 14 })); }, reason);
}
