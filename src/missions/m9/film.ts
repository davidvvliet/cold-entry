/** What the crew has to look at: an old western, drawn here frame by frame. A rider crosses a plain, a train comes, the sun goes down; reel after reel, with scratches, dust and the mark of the reel change in the corner. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { psMaterial } from '../../core/psmaterial';
import { B } from './plan';

const W = 160, H = 128, rnd = (n: number) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const grey = (v: number) => { const k = Math.max(0, Math.min(1, v)); return `rgb(${Math.round(k * 236)},${Math.round(k * 240)},${Math.round(k * 244)})`; };

function hills(q: CanvasRenderingContext2D, y: number, high: number, shift: number, wide: number, flat: boolean) { q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= W; x += 2) { const u = (x + shift) / wide; let h = Math.sin(u) * 0.5 + Math.sin(u * 2.3 + 1) * 0.3 + 0.4; if (flat) h = Math.min(0.62, Math.max(0, h * 2.4 - 0.7)); q.lineTo(x, y - h * high); } q.lineTo(W, H); q.closePath(); q.fill(); }
function rider(q: CanvasRenderingContext2D, x: number, y: number, s: number, t: number) {
  const step = Math.sin(t * 13), bob = Math.abs(step) * 0.9; q.save(); q.translate(x, y - bob * s); q.scale(s, s); q.strokeStyle = q.fillStyle; q.lineWidth = 1.9; q.lineCap = 'round';
  q.beginPath(); q.ellipse(-4, -9.6, 4.4, 3.7, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(4.2, -9.6, 4.2, 3.6, 0, 0, 7); q.fill(); q.fillRect(-5, -12.6, 10, 5.6); q.beginPath(); q.moveTo(3, -12.6); q.lineTo(9.6, -17.6); q.lineTo(10.4, -19.4); q.lineTo(11.4, -17.8); q.lineTo(16, -14.2); q.lineTo(15.2, -12.4); q.lineTo(11, -14.2); q.lineTo(7.6, -8); q.fill(); // horse
  for (const [lx, p] of [[-6.6, 0], [-5, 2.2], [5, 1.1], [6.4, 3.3]]) { const a = Math.sin(t * 13 + p) * 0.75; q.beginPath(); q.moveTo(lx, -7.4); q.lineTo(lx + a * 2.6, -4); q.lineTo(lx + a * 4.6 - 0.9, 0); q.stroke(); }
  q.beginPath(); q.moveTo(-7.8, -11.4); q.quadraticCurveTo(-12, -11 + step, -12.6, -5.4); q.stroke(); // tail
  q.beginPath(); q.moveTo(-2, -11); q.lineTo(-1.4, -18.4); q.lineTo(2, -18.4); q.lineTo(2.2, -11); q.fill(); q.beginPath(); q.moveTo(1, -17); q.lineTo(5.6, -13.6); q.stroke(); q.beginPath(); q.arc(0.6, -20.2, 1.6, 0, 7); q.fill(); q.fillRect(-3, -21.6, 7.2, 0.9); q.fillRect(-1.3, -23.8, 3.8, 2.4); q.restore(); // man and hat
}
function draw(q: CanvasRenderingContext2D, t: number, n: number) {
  const reel = t % 46, flick = 0.94 + rnd(n) * 0.09; q.save(); q.translate((rnd(n * 3) - 0.5) * 0.9, (rnd(n * 7) - 0.5) * 1.3);
  const sky = q.createLinearGradient(0, 0, 0, 90), set = reel > 32; sky.addColorStop(0, grey((set ? 0.3 : 0.66) * flick)); sky.addColorStop(1, grey(0.96 * flick)); q.fillStyle = sky; q.fillRect(-3, -3, W + 6, H + 6);
  if (reel < 17) { // the plain, the camera goes along
    q.fillStyle = grey(0.62 * flick); hills(q, 76, 30, reel * 2 + 40, 15, true); q.fillStyle = grey(0.42 * flick); hills(q, 86, 9, reel * 9, 21, false); q.fillStyle = grey(0.5 * flick); q.fillRect(-3, 88, W + 6, 50); q.fillStyle = grey(0.24 * flick);
    for (let i = 0; i < 12; i++) { const x = (((i * 41 - reel * 58 * (0.7 + (i % 3) * 0.3)) % 220) + 220) % 220 - 25, y = 96 + (i % 3) * 11, s = 1 + (i % 3) * 0.7; if (i % 4) { q.beginPath(); q.ellipse(x, y, 5 * s, 2 * s, 0, 0, 7); q.fill(); } else { q.fillRect(x - s, y - 13 * s, 2 * s, 13 * s); q.fillRect(x - 4 * s, y - 9 * s, 4 * s, 1.4 * s); q.fillRect(x - 4 * s, y - 12 * s, 1.4 * s, 4 * s); } }
    q.fillStyle = grey(0.06); rider(q, 74 + Math.sin(reel * 0.4) * 14, 108, 1.9, t); q.fillStyle = 'rgba(225,225,225,.35)'; for (let i = 0; i < 5; i++) { q.beginPath(); q.arc(50 - i * 9 + rnd(n + i) * 3, 108 - i, 3 + i * 1.2, 0, 7); q.fill(); }
  } else if (reel < 32) { // the train comes out of the hills
    const k = (reel - 17) / 15, s = 0.35 + k * k * 2.3, x = 118 - k * 62, y = 80 + k * 32; q.fillStyle = grey(0.58 * flick); hills(q, 78, 24, 90, 19, true); q.fillStyle = grey(0.5 * flick); q.fillRect(-3, 78, W + 6, 60); q.strokeStyle = grey(0.2); q.lineWidth = 1.4; for (const e of [-1, 1]) { q.beginPath(); q.moveTo(122, 78); q.lineTo(20 + e * 34, 134); q.stroke(); }
    q.fillStyle = 'rgba(236,238,240,.5)'; for (let i = 0; i < 9; i++) { const a = (t * 1.4 + i / 9 * 3) % 3; q.beginPath(); q.arc(x + a * 15 * s, y - (25 + a * 11) * s, (3 + a * 5) * s, 0, 7); q.fill(); }
    q.fillStyle = grey(0.07); q.beginPath(); q.arc(x, y - 11 * s, 7.4 * s, 0, 7); q.fill(); q.fillRect(x - 8 * s, y - 6 * s, 16 * s, 4 * s); q.fillRect(x - 1.8 * s, y - 25 * s, 3.6 * s, 9 * s); q.fillRect(x - 3 * s, y - 27 * s, 6 * s, 2.4 * s); q.beginPath(); q.moveTo(x - 9 * s, y); q.lineTo(x, y - 5 * s); q.lineTo(x + 9 * s, y); q.fill(); q.fillStyle = grey(1); q.beginPath(); q.arc(x, y - 17.6 * s, 1.9 * s, 0, 7); q.fill();
  } else { // sundown: he rides away
    const k = (reel - 32) / 14; q.fillStyle = grey(1); q.beginPath(); q.arc(88, 62 + k * 16, 17, 0, 7); q.fill(); q.fillStyle = grey(0.14); hills(q, 84, 12, 30, 24, true); q.fillRect(-3, 84, W + 6, 60); q.fillStyle = grey(0.02); rider(q, 60 + k * 30, 90 - k * 3, 1.5 - k * 0.8, t * 0.7);
  }
  q.restore(); const cut = Math.min(Math.abs(reel - 17), Math.abs(reel - 32), reel, 46 - reel); if (cut < 0.12) { q.fillStyle = grey(reel < 1 || reel > 45 ? 0.02 : 1); q.fillRect(0, 0, W, H); } // a splice
  q.fillStyle = 'rgba(12,12,14,.75)'; for (let i = 0; i < 4; i++) if (rnd(n * 11 + i) > 0.55) q.fillRect(rnd(n * 13 + i) * W, rnd(n * 17 + i) * H, 1 + rnd(n + i * 5) * 2, 1 + rnd(n + i) * 2); const sx = 30 + rnd(Math.floor(t / 2.3)) * 100; q.fillStyle = 'rgba(250,250,250,.4)'; if (rnd(Math.floor(t * 3)) > 0.3) q.fillRect(sx + rnd(n), 0, 0.8, H); if (reel > 40 && reel < 40.4) { q.fillStyle = grey(0.03); q.beginPath(); q.arc(W - 12, 11, 4, 0, 7); q.fill(); }
  const v = q.createRadialGradient(W / 2, H / 2, 45, W / 2, H / 2, 112); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); q.fillStyle = v; q.fillRect(0, 0, W, H);
}
/** Hung a hair in front of the cloth; still while nobody can see it. */
export function film(g: Game) {
  if (typeof document === 'undefined') return; const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'); if (!q) return; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.42), psMaterial({ tex: t, light: 'dynamic', glow: 1, color: '#b4b8bc' })); m.position.set(35.4, B + 1.38, 2.47); m.name = 'film'; g.level.scene.add(m); const lamp = g.level.lamps.find((l) => l.d.group === 'film'); let n = 0; draw(q, 6, 1); t.needsUpdate = true;
  g.every(1 / 12, () => { const on = !lamp || (lamp.on && !lamp.broken); m.visible = on; const p = g.cam.position; if (!on || Math.abs(p.y - B - 1.4) > 2.5 || Math.hypot(p.x - 35.4, p.z - 6) > 14) return; draw(q, g.time, ++n); t.needsUpdate = true; });
}
