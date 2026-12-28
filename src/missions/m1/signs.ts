/** THE CHECK-IN: what is written on the floor itself. Name plates beside the doors, as every office has them, and the duty sheet he holds in his hand. */
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { hang, sheet } from '../hung';
import { NAME, type Man } from './rules';

type Pen = CanvasRenderingContext2D;
/** `yaw` 0 looks to +z. They hang beside the handle, at the height of the eye. */
const PLATES: { at: V3; yaw: number; big: string; small: string; w?: number }[] = [
  // north corridor, on its north side
  { at: [11.72, 1.62, 10.0], yaw: 0, big: 'DIREKTION', small: 'Suite Dr. Halberg' }, { at: [22.43, 1.62, 10.0], w: 0.31, yaw: 0, big: 'BESPRECHUNG', small: 'Zimmer 1403' }, { at: [27.7, 1.62, 10.0], yaw: 0, big: 'PERSONAL', small: 'Aufenthaltsraum' },
  // the same corridor, on its south side
  { at: [16.35, 1.62, 12.0], yaw: 180, big: 'WC', small: 'Herren' }, { at: [21.5, 1.62, 12.0], yaw: 180, big: 'RECHENZENTRUM', small: 'Zutritt nur für Befugte' },
  // west corridor
  { at: [10.2, 1.62, 16.1], yaw: 90, big: 'ARCHIV', small: 'Direktion: Vorzimmer' },
  // south corridor
  { at: [27.3, 1.62, 20.0], yaw: 0, big: 'RECHENZENTRUM', small: 'Zutritt nur für Befugte' }, { at: [20.7, 1.62, 22.0], yaw: 180, big: 'SCHREIBBÜRO', small: 'Zimmer 1410' }, { at: [24.1, 1.62, 22.0], yaw: 180, big: 'KONTROLLRAUM', small: 'Wachdienst' },
  // lobby
  { at: [34.5, 1.62, 10.0], yaw: 0, big: 'LÜFTUNG', small: 'Technik' }, { at: [35.1, 1.62, 22.0], yaw: 180, big: 'LASTENAUFZUG', small: 'Nur mit Schlüssel' },
];
function plate(q: Pen, w: number, h: number, big: string, small: string) {
  q.fillStyle = '#d3cfc2'; q.fillRect(0, 0, w, h); q.fillStyle = '#23272b'; q.fillRect(0, 0, w, h * 0.08); q.strokeStyle = 'rgba(40,40,36,.55)'; q.lineWidth = 3; q.strokeRect(1, 1, w - 2, h - 2);
  q.textAlign = 'left'; q.textBaseline = 'middle'; q.fillStyle = '#1b1e21'; q.font = `bold ${Math.round(h * 0.3)}px Helvetica, Arial, sans-serif`; q.fillText(big, w * 0.06, h * 0.42, w * 0.88); q.font = `${Math.round(h * 0.17)}px Helvetica, Arial, sans-serif`; q.fillText(small, w * 0.06, h * 0.74, w * 0.88);
}
export function doorSigns(g: Game) { for (const p of PLATES) hang(g, { at: p.at, yaw: p.yaw, w: p.w ?? 0.38, h: 0.15, px: 760, draw: (q, w, h) => plate(q, w, h, p.big, p.small) }); }

/** The number over the doors of the goods lift: -1 is the garage (U), 0 the ground floor (E). */
export function floorSign(g: Game, at: V3): (floor: number, up: boolean) => void {
  const pen = (f: number, up: boolean) => (q: Pen, w: number, h: number) => { q.fillStyle = '#0c0b0a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#6d6a62'; q.lineWidth = h * 0.09; q.strokeRect(0, 0, w, h); q.fillStyle = '#ffb347'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${Math.round(h * 0.68)}px "Courier New", Courier, monospace`; q.fillText(f < 0 ? 'U' : f ? String(f) : 'E', w * 0.62, h * 0.54); if (up) { const x = w * 0.26, y = h * 0.5, r = h * 0.2; q.beginPath(); q.moveTo(x, y - r); q.lineTo(x + r, y + r); q.lineTo(x - r, y + r); q.fill(); } };
  const draw = hang(g, { at, yaw: 180, w: 0.56, h: 0.21, px: 320, draw: pen(-1, false) }); return (f, up) => draw(pen(f, up));
}

/** The five tunes as the sheet draws them: a small stair of strokes, up, down, same. */
const STEPS: Record<number, number[]> = { 1: [1, 1, 1, 1], 2: [-1, -1, -1, -1], 3: [1, -1, 1, -1], 4: [0, -1, 0, -1], 5: [0, 0, 1, 1] }, SAYS = ['', 'climbs', 'falls', 'see-saws', 'steps down', 'knocks, then climbs'];
export function dutySheet(q: Pen, w: number, h: number, v: { order: Man[]; tune: Record<Man, number> }) {
  sheet(q, w, h, '#d6cfb8', 23); q.textBaseline = 'alphabetic'; q.textAlign = 'left'; q.fillStyle = '#23201b'; const type = '"Courier New", Courier, monospace', hand = '"Bradley Hand","Segoe Print","Comic Neue",cursive';
  q.font = `bold 21px ${type}`; q.fillText('NACHTDIENST 14. STOCK', 26, 48); q.font = `15px ${type}`; q.fillText('17. Nov. 1984   Zentrale: Brandt', 26, 72); q.fillRect(26, 84, w - 52, 2);
  v.order.forEach((id, i) => {
    const y = 122 + i * 52, t = v.tune[id]; q.fillStyle = '#23201b'; q.font = `bold 21px ${type}`; q.fillText(`${i + 1} ${NAME[id]}`, 26, y);
    const s = STEPS[t], lo = Math.min(...s.map((_, k) => s.slice(0, k + 1).reduce((a, b) => a + b, 0)), 0), hi = Math.max(...s.map((_, k) => s.slice(0, k + 1).reduce((a, b) => a + b, 0)), 0); let k = 0; q.strokeStyle = '#2a3f78'; q.lineWidth = 3;
    for (let n = 0; n < 5; n++) { if (n) k += s[n - 1]; const x = 164 + n * 19, yy = y - 6 - (k - (lo + hi) / 2) * 7; q.beginPath(); q.moveTo(x, yy); q.lineTo(x + 14, yy); q.stroke(); }
    q.fillStyle = '#2a3f78'; q.font = `17px ${hand}`; q.fillText(SAYS[t], 266, y, w - 280); q.fillStyle = 'rgba(60,50,40,.35)'; q.fillRect(26, y + 17, w - 52, 1);
  });
  q.fillStyle = '#7a2c22'; q.font = `17px ${hand}`; ['Two calls without an answer: alarm.', 'The director cannot remember numbers.', 'He writes them down. Please do not', 'tidy his desk.'].forEach((t, i) => q.fillText(t, 26, 396 + i * 25, w - 52));
}
