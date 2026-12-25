/** The orchestra. It plays what the act is at, so whoever listens knows how far the evening has got: tools/audio/r_score.py, all of it made for this game. */
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { audio } from '../../audio/audio';
import { CUE, U } from './plan';

const PIT: V3 = [0, U + 2.2, 1.4], STAGE: V3 = [0, 1.7, -2.6];
/** name, first and last second, how fast it goes at the end, from where, how loud. Pieces shorter than their time are played once, the others go round.
 *  Ball and finale are held down: a guard's step six metres away must still be heard over them. */
const PIECES: [name: string, from: number, to: number, out: number, at: V3, gain: number, once?: boolean][] = [
  ['opera_tuning', CUE.dark - 40, CUE.dark - 25, 1, PIT, 0.8, true],
  ['opera_storm', CUE.dark + 8, CUE.black, 0.5, PIT, 1],
  ['opera_aria', CUE.aria, CUE.change, 1, STAGE, 1, true],
  ['opera_change', CUE.change + 6, CUE.ball - 6, 1.2, PIT, 0.7],
  ['opera_ball', CUE.ball - 6, CUE.shot - 6, 0.12, PIT, 0.68],
  ['opera_roll', CUE.shot - 6, CUE.shot + 0.3, 0.05, PIT, 1, true],
  ['opera_finale', CUE.shot + 9, CUE.curtain + 3, 1, PIT, 0.45, true],
];
export function orchestra(g: Game) {
  audio.preload(PIECES.map((p) => p[0])).catch(() => { /* no sound here */ }); let now = -1, h: { stop(fade?: number): void } | null = null;
  g.every(0.1, () => {
    const t = g.time, i = g.alarmed || g.over ? -1 : PIECES.findIndex(([, a, z]) => t >= a && t < z); if (i === now) return; if (h) h.stop(now >= 0 ? (g.alarmed ? 1.2 : PIECES[now][3]) : 0.3); h = null; now = i; if (i < 0) return;
    const [name, a, , , at, gain, once] = PIECES[i]; if (once && t - a > 1) return; /* he has come in the middle of it: a piece that is played once cannot be joined */ h = g.sound(name, at, gain);
  }, 0);
}
