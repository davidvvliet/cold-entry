import * as THREE from 'three';
import type { Game } from '../game';
import { keyText } from '../core/keys';

/** Where the compass sits on the page, and half the side of its corner. */ const CX = 342, CY = 42, CR = 41;
/** So many seconds a passing remark stands on the page. */ export const REMARK = 60;
/** The only "interface" in the game: a pocket notebook held in the left hand. */
export class Notebook {
  canvas = document.createElement('canvas'); texture: THREE.CanvasTexture; notes: string[] = []; dirty = true;
  constructor(private g: Game) { this.canvas.width = 384; this.canvas.height = 512; this.texture = new THREE.CanvasTexture(this.canvas); this.texture.magFilter = THREE.LinearFilter; this.texture.colorSpace = THREE.NoColorSpace;
    // the tick is in none of the handwriting fonts: finding one that has it takes 20 ms, which must not fall into the moment of the first kill
    const c = this.canvas.getContext('2d')!; for (const px of [22, 19]) { c.font = `${px}px "Bradley Hand","Segoe Print","Comic Neue",cursive`; c.fillText('✓–', 14, 98); } }
  dispose() { this.texture.dispose(); }
  /** The paper under the compass, so that only this corner is drawn again when he turns. */ private bare = document.createElement('canvas'); private shown = 9;
  /** A small compass in the corner of the page, in his own hand: up is where he looks, N is north (-z in every mission). The texts say north and west, and nothing else shows it. */
  compass(yaw: number) {
    if (Math.abs(Math.atan2(Math.sin(yaw - this.shown), Math.cos(yaw - this.shown))) < 0.035) return; this.shown = yaw; const c = this.canvas.getContext('2d')!, x = CX, y = CY, r = 19, p = (a: number, k: number): [number, number] => [x + Math.sin(yaw + a) * k, y - Math.cos(yaw + a) * k];
    c.drawImage(this.bare, x - CR, y - CR); c.strokeStyle = '#1d2130'; c.fillStyle = '#1d2130'; c.lineCap = 'round'; c.lineWidth = 1.6;
    /* the ring as one draws it without a tool, not quite round and a little past its start; it lies still, the needle turns */ c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 24 * Math.PI * 2, k = r + Math.sin(a * 2 + 0.7) * 0.9 + i * 0.04; if (i) c.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k); else c.moveTo(x + Math.sin(a) * k, y - Math.cos(a) * k); } c.stroke();
    c.beginPath(); c.moveTo(...p(0, 13)); c.lineTo(...p(Math.PI / 2, 4)); c.lineTo(...p(-Math.PI / 2, 4)); c.closePath(); c.fill(); c.beginPath(); c.moveTo(...p(Math.PI / 2, 4)); c.lineTo(...p(Math.PI, 13)); c.lineTo(...p(-Math.PI / 2, 4)); c.stroke();
    c.font = 'bold 17px "Bradley Hand","Segoe Print","Comic Neue",cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', ...p(0, r + 11)); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineCap = 'butt'; this.texture.needsUpdate = true;
  }
  /** The last passing remark (`Game.tell`). */ now: { text: string; at: number } | null = null;
  /** Another paper in his hand instead of the page (`Game.read`). */ paper: ((c: CanvasRenderingContext2D, w: number, h: number) => void) | null = null;
  addNote(t: string) { if (!this.notes.includes(t)) this.notes.push(t); this.dirty = true; }
  /** A mission with a clock of its own: the present time, at the top of the page. */ watch: (() => string) | null = null;
  /** The notes that were there from the start, in the order that matters now; the first of them always has its place. */ kept: ((all: string[]) => string[]) | null = null;
  draw() {
    this.dirty = false; const c = this.canvas.getContext('2d')!, W = 384, H = 512, g = this.g; if (this.paper) { c.save(); this.paper(c, W, H); c.restore(); this.texture.needsUpdate = true; return; } c.fillStyle = '#c9c0a2'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${70 + Math.random() * 60 | 0},${60 + Math.random() * 50 | 0},40,${Math.random() * 0.07})`; c.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 5, 1 + Math.random() * 2); }
    c.strokeStyle = 'rgba(70,90,130,.28)'; c.lineWidth = 1; for (let y = 74; y < H; y += 27) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = 'rgba(160,60,50,.35)'; c.beginPath(); c.moveTo(34, 0); c.lineTo(34, H); c.stroke();
    const f = (px: number, b = false) => { c.font = `${b ? 'bold ' : ''}${px}px "Bradley Hand","Segoe Print","Comic Neue",cursive`; }; c.fillStyle = '#1d2130'; f(27, true); c.fillText(g.mission.info.title, 44, 46); if (this.watch) { c.font = 'bold 17px "Courier New",Courier,monospace'; c.textAlign = 'right'; c.fillText(this.watch(), CX - CR + 2, 45); c.textAlign = 'left'; }
    // a full page is written smaller rather than losing its last lines
    const own = g.mission.info.notes ?? [], first = this.kept ? this.kept(own) : own, lead = this.kept ? first.slice(0, 1) : [], kept = first.slice(lead.length), now = this.now && g.time - this.now.at < REMARK && !this.notes.includes(this.now.text) ? [this.now.text] : [], notes = [...now, ...lead, ...[...this.notes].reverse(), ...kept]; let y = 98, k = 1;
    // numbers are written like print: in his own hand a 3 was an 8
    const figures = (q: string, x: number) => { const hand = c.font, px = parseFloat(hand.match(/([\d.]+)px/)![1]); for (const s of q.split(/(\d[\d:.,]*\d)/)) { if (/^\d.*\d$/.test(s)) c.font = `bold ${px * 0.98}px "Courier New",Courier,monospace`; c.fillText(s, x, y); x += c.measureText(s).width; c.font = hand; } };
    const rows = (t: string, max: number) => { t = keyText(t); let l = ''; const ls: string[] = []; for (const w of t.split(' ')) { if (c.measureText(l + w).width > max) { ls.push(l); l = ''; } l += w + ' '; } ls.push(l); return ls; }, wrap = (t: string, x: number, max: number, lh: number, ink = true) => { const ls = rows(t, max); for (const q of ls) { if (ink) figures(q.trim(), x); y += lh; } return ls.length; };
    const page = (ink: boolean) => { y = 98; f(22 * k); for (const o of g.objectives) { if (o.hidden) continue; const y0 = y, lh = 27 * k; if (ink) { c.fillStyle = o.done ? 'rgba(40,44,60,.5)' : '#1d2130'; c.fillText(o.done ? '✓' : '–', 14, y); } const n = wrap(o.text, 42, W - 60, lh, ink); if (o.done && ink) { c.strokeStyle = 'rgba(40,44,60,.6)'; c.lineWidth = 2; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(42, y0 - 7 * k + i * lh); c.lineTo(W - 40, y0 - 9 * k + i * lh); c.stroke(); } } y += 5 * k; }
      y += 12 * k; f(19 * k); if (g.next) { c.fillStyle = '#1f3f78'; wrap('Next: ' + g.next, 42, W - 56, 23 * k, ink); y += 7 * k; }
      c.fillStyle = '#7a2c22'; /* what was found comes first, newest on top */ for (const n of notes) { wrap(n, 42, W - 56, 23 * k, ink); y += 5 * k; } return y; };
    /* Nothing falls off at the bottom. A full page is written smaller; then the oldest account of an alarm goes, then the passing remark; then what the mission itself gave him, from the end of its list, down to seven lines in all; and what he found himself never goes, it is written smaller still */ const gone = [...((g.vars.passing as string[] | undefined) ?? []).filter((q) => this.notes.includes(q)), ...now], full = () => page(false) - 24 * k > H - 10, small = (least: number) => { k = 1; while (k > least && full()) k -= 0.04; return !full(); }, drop = (t: string) => { const i = notes.lastIndexOf(t); if (i >= 0) notes.splice(i, 1); };
    while (!small(0.76) && gone.length) drop(gone.shift()!); for (let i = kept.length - 1; i >= 0 && notes.length > 7 && !small(0.76); i--) drop(kept[i]); small(0.56); page(true); this.bare.width = this.bare.height = CR * 2; this.bare.getContext('2d')!.drawImage(this.canvas, CX - CR, CY - CR, CR * 2, CR * 2, 0, 0, CR * 2, CR * 2); this.shown = 9; this.compass(g.player.yaw); this.texture.needsUpdate = true;
  }
}
