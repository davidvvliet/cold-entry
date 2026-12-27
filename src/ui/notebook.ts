import * as THREE from 'three';
import type { Game } from '../game';
import { keyText } from '../core/keys';

/** The only "interface" in the game: a pocket notebook held in the left hand. */
export class Notebook {
  canvas = document.createElement('canvas'); texture: THREE.CanvasTexture; notes: string[] = []; dirty = true;
  constructor(private g: Game) { this.canvas.width = 384; this.canvas.height = 512; this.texture = new THREE.CanvasTexture(this.canvas); this.texture.magFilter = THREE.LinearFilter; this.texture.colorSpace = THREE.NoColorSpace;
    // the tick is in none of the handwriting fonts: finding one that has it takes 20 ms, which must not fall into the moment of the first kill
    const c = this.canvas.getContext('2d')!; for (const px of [22, 19]) { c.font = `${px}px "Bradley Hand","Segoe Print","Comic Neue",cursive`; c.fillText('✓–', 14, 98); } }
  dispose() { this.texture.dispose(); }
  addNote(t: string) { if (!this.notes.includes(t)) this.notes.push(t); this.dirty = true; }
  draw() {
    this.dirty = false; const c = this.canvas.getContext('2d')!, W = 384, H = 512, g = this.g; c.fillStyle = '#c9c0a2'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${70 + Math.random() * 60 | 0},${60 + Math.random() * 50 | 0},40,${Math.random() * 0.07})`; c.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 5, 1 + Math.random() * 2); }
    c.strokeStyle = 'rgba(70,90,130,.28)'; c.lineWidth = 1; for (let y = 74; y < H; y += 27) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = 'rgba(160,60,50,.35)'; c.beginPath(); c.moveTo(34, 0); c.lineTo(34, H); c.stroke();
    const f = (px: number, b = false) => { c.font = `${b ? 'bold ' : ''}${px}px "Bradley Hand","Segoe Print","Comic Neue",cursive`; }; c.fillStyle = '#1d2130'; f(27, true); c.fillText(g.mission.info.title, 44, 46);
    // a full page is written smaller rather than losing its last lines
    const kept = g.mission.info.notes ?? [], notes = [...[...this.notes].reverse(), ...kept.slice(Math.max(0, kept.length - Math.max(0, 7 - this.notes.length)))]; let y = 98, k = 1;
    const rows = (t: string, max: number) => { t = keyText(t); let l = ''; const ls: string[] = []; for (const w of t.split(' ')) { if (c.measureText(l + w).width > max) { ls.push(l); l = ''; } l += w + ' '; } ls.push(l); return ls; }, wrap = (t: string, x: number, max: number, lh: number, ink = true) => { const ls = rows(t, max); for (const q of ls) { if (ink) c.fillText(q.trim(), x, y); y += lh; } return ls.length; };
    const page = (ink: boolean) => { y = 98; f(22 * k); for (const o of g.objectives) { if (o.hidden) continue; const y0 = y, lh = 27 * k; if (ink) { c.fillStyle = o.done ? 'rgba(40,44,60,.5)' : '#1d2130'; c.fillText(o.done ? '✓' : '–', 14, y); } const n = wrap(o.text, 42, W - 60, lh, ink); if (o.done && ink) { c.strokeStyle = 'rgba(40,44,60,.6)'; c.lineWidth = 2; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(42, y0 - 7 * k + i * lh); c.lineTo(W - 40, y0 - 9 * k + i * lh); c.stroke(); } } y += 5 * k; }
      y += 12 * k; f(19 * k); if (g.next) { c.fillStyle = '#1f3f78'; wrap('Next: ' + g.next, 42, W - 56, 23 * k, ink); y += 7 * k; }
      c.fillStyle = '#7a2c22'; /* what was found comes first, newest on top */ for (const n of notes) { if (ink && y + (rows(n, W - 56).length - 1) * 23 * k > H - 10) continue; wrap(n, 42, W - 56, 23 * k, ink); y += 5 * k; } return y; };
    while (k > 0.76 && page(false) - 24 * k > H - 10) k -= 0.04; page(true); this.texture.needsUpdate = true;
  }
}
