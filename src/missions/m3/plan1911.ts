/** The plan of 1911 in the pantry: both floors, drawn from the rooms themselves, and what somebody has written over it since. */
import type { Game } from '../../game';
import { hang, sheet } from '../hung';
import { ROOMS } from './house';

type Name = keyof typeof ROOMS;
const GROUND: [Name, string][] = [['ball', 'BALLROOM'], ['hall', 'HALL'], ['dining', 'DINING ROOM'], ['pantry', 'PANTRY'], ['visa', ''], ['chancery', ''], ['telex', 'MORNING ROOM'], ['strong', '']];
const FIRST: [Name, string][] = [['bed', 'BEDROOM'], ['linen', 'LINEN'], ['corridor', ''], ['closet', 'CLOSET'], ['study', 'STUDY'], ['wash', '']];

export function plan1911(g: Game) {
  hang(g, { at: [13.605, 1.55, 5.9], yaw: 90, w: 1.2, h: 0.62, draw: (q, w, h) => {
    sheet(q, w, h, '#d6cba6', 1911); const ink = '#14121a', k = w * 0.44 / 30, y0 = h * 0.2, serif = (s: number, it = '') => { q.font = `${it}bold ${s}px Georgia, "Times New Roman", serif`; }; q.fillStyle = ink; q.textBaseline = 'middle'; q.textAlign = 'center';
    serif(h * 0.07); q.fillText('PLAN OF THE HOUSE   1911', w / 2, h * 0.1);
    /** A name in its room, a word to a line, upright or along the wall, whichever lets it be larger. */
    const name = (text: string, x: number, y: number, rw: number, rh: number) => {
      const words = text.split(' '), size = (a: number, b: number) => { serif(100); const wide = Math.max(...words.map((t) => q.measureText(t).width)) / 100; return Math.min(h * 0.075, a * 0.88 / wide, b * 0.85 / (words.length * 1.1)); };
      const flat = size(rw, rh), up = size(rh, rw), s = Math.max(flat, up); q.save(); q.translate(x, y); if (up > flat * 1.05) q.rotate(-Math.PI / 2); serif(s); words.forEach((t, n) => q.fillText(t, 0, (n - (words.length - 1) / 2) * s * 1.1)); q.restore();
    };
    for (const [i, [title, rooms]] of ([['GROUND FLOOR', GROUND], ['FIRST FLOOR', FIRST]] as const).entries()) {
      const x0 = w * (0.05 + i * 0.465), X = (x: number) => x0 + x * k, Y = (z: number) => y0 + z * k; q.strokeStyle = ink; q.lineWidth = w * 0.005; q.strokeRect(X(-0.3), Y(0.9), 30.2 * k, 21 * k); q.lineWidth = w * 0.0025;
      for (const [id, text] of rooms) {
        const r = ROOMS[id], cx = X((r.x0 + r.x1) / 2), cy = Y((r.z0 + r.z1) / 2); q.strokeRect(X(r.x0), Y(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k); if (!text) continue;
        if (id === 'closet') { /* too small for its name: it stands beside it, over the well of the hall */ serif(h * 0.055); q.textAlign = 'right'; q.fillText(text, X(r.x0) - w * 0.006, cy); q.textAlign = 'center'; } else name(text, cx, id === 'telex' ? cy - 1.4 * k : cy, (r.x1 - r.x0) * k, (id === 'telex' ? 5.4 : r.z1 - r.z0) * k);
      }
      serif(h * 0.06); q.fillText(title, X(15), h * 0.9);
      if (!i) { const r = ROOMS.telex; q.save(); q.fillStyle = '#a5261d'; q.translate(X((r.x0 + r.x1) / 2), Y(r.z1 - 1.9)); q.rotate(-0.12); serif(h * 0.085, 'italic '); q.fillText('telex', 0, 0); q.restore(); }
    }
    q.beginPath(); q.moveTo(w * 0.93, h * 0.17); q.lineTo(w * 0.93, h * 0.11); q.stroke(); serif(h * 0.05); q.fillText('N', w * 0.93, h * 0.08);
    // a narrow dark frame, lighter on its inner edge
    const f = w * 0.022; q.strokeStyle = '#2a1a10'; q.lineWidth = f * 2; q.strokeRect(0, 0, w, h); q.strokeStyle = '#6d4f2c'; q.lineWidth = f * 0.2; q.strokeRect(f, f, w - f * 2, h - f * 2);
  } });
  g.interact({ id: 'plan1911', word: 'look at the plan of the house', pos: [13.68, 1.55, 5.9], r: 0.4, use: () => g.note('Plan of the house, 1911. Ground floor: ballroom west, telex room east. First floor: study east, and a closet behind its mirror, entered from the corridor.') });
}
