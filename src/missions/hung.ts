/**
 * Papers and plates on the walls for whoever plays without tips: a standing order, a plan, a slip, a card.
 * Drawn in code, hung up when the mission starts and lit like a thing that can move, so the baked light knows nothing of them (as in m10/signs.ts).
 */
import * as THREE from 'three';
import type { Game } from '../game';
import type { V3 } from '../core/mesh';
import { psMaterial } from '../core/psmaterial';

type Pen = CanvasRenderingContext2D;
/** `at` is the middle of its back, `yaw` 0 looks to +z. `draw` gets the field in pixels, `px` of them to the metre. */
export interface Hung { at: V3; yaw: number; w: number; h: number; px?: number; draw: (q: Pen, w: number, h: number) => void }

/** Gives back a pen for whatever changes on it later. */
export function hang(g: Game, o: Hung): (draw: Hung['draw']) => void {
  const none = () => { /* nothing is drawn */ }; if (typeof document === 'undefined') return none; const c = document.createElement('canvas'), q = c.getContext('2d'); if (!q) return none;
  const px = o.px ?? 1400; c.width = Math.round(o.w * px); c.height = Math.round(o.h * px); o.draw(q, c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.magFilter = THREE.NearestFilter; tex.anisotropy = 4;
  const geo = new THREE.BoxGeometry(o.w, o.h, 0.004), uv = geo.getAttribute('uv') as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) if (k < 16 || k >= 20) uv.setXY(k, 0.004, 0.004); // the edges take the colour of a corner
  geo.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(uv.count).fill(1), 1));
  const m = psMaterial({ tex, light: 'dynamic' }), e = new THREE.Group(), a = o.yaw * Math.PI / 180, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); e.add(new THREE.Mesh(geo, m)); e.position.set(...o.at).addScaledVector(n, 0.002); e.rotation.y = a; e.name = 'hung'; e.userData.mats = [m];
  g.level.scene.add(e); e.updateMatrixWorld(true); g.level.lightObj(e, e.position.clone().addScaledVector(n, 0.35));
  return (draw) => { draw(q, c.width, c.height); tex.needsUpdate = true; };
}

/** Paper, a little yellow at the rim, with a few stains that are the same every time. */
export function sheet(q: Pen, w: number, h: number, tone = '#d9d0b4', seed = 11) {
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; q.fillStyle = tone; q.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) { q.fillStyle = `rgba(110,84,44,${0.02 + r() * 0.05})`; q.fillRect(r() * w, r() * h, w * (0.04 + r() * 0.2), h * (0.02 + r() * 0.1)); }
  q.strokeStyle = 'rgba(96,72,38,.35)'; q.lineWidth = Math.max(2, w * 0.012); q.strokeRect(0, 0, w, h);
}
/** Lines from the top: text, size as a share of the height, and the font. */
export function write(q: Pen, w: number, h: number, lines: [text: string, size: number][], o: { font?: string; ink?: string; left?: boolean; top?: number } = {}) {
  q.fillStyle = o.ink ?? '#221c16'; q.textAlign = o.left ? 'left' : 'center'; q.textBaseline = 'middle'; let y = (o.top ?? 0.08) * h;
  for (const [t, s] of lines) { q.font = `bold ${Math.round(s * h)}px ${o.font ?? 'Georgia, "Times New Roman", serif'}`; q.fillText(t, o.left ? w * 0.09 : w / 2, y + s * h / 2, w * 0.84); y += s * h * 1.32; }
}
