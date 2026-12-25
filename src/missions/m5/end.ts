/** The castle from the ice. A calm house plays on until morning; in the other one the music breaks off and the bell begins. */
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';

const HALL: V3 = [17, 10, -4], BELL: V3 = [4, 27, -25];
export function fromTheIce(g: Game, calm: boolean, reason: string) {
  const music = g.sound('gramophone_waltz', HALL, 1.6, { ref: 30, max: 400, occlude: false, loop: true, fadeIn: 0.8 });
  g.last(6, (t, _dt, s) => {
    if (calm || t < 3) s.view([[4, 1.9, 46], [4.8, 2.1, 48.4]], [18, 14, -10], 58, t / 6); else s.view([[-10, 3, 40], [-9.4, 3.1, 41]], [13, 19, -14], 48, (t - 3) / 3);
    if (calm) return; s.at(2.4, () => { music.stop(0.05); g.sound('gun_slide_back', HALL, 0.5, { ref: 14, max: 300, rate: 0.5, occlude: false }); }); for (const q of [3.1, 4.9]) s.at(q, () => g.sound('bell_church', BELL, 1.2, { ref: 60, occlude: false }));
  }, reason);
}
