/** Lamp over the radio room's door on the terrace: lit while Rask sits at the set and talks. It goes out a few seconds before he gets up, so whoever waits outside knows when he sits with his back to the door, and that a fresh lamp means time. */
import * as THREE from 'three';
import type { LevelBuilder } from '../../world/builder';
import type { Game } from '../../game';
import { psMaterial, type PsMaterial } from '../../core/psmaterial';
import { C } from './plan';

const X = 35, Y = C + 2.42, Z = 15.62, W = 0.6, H = 0.17;
/** Seconds at the set with the lamp on; he stays 36 to 44. */
export const TALK = 32;
export function onAirBox(b: LevelBuilder) { const d = b.detail; d.box('rig_iron', [W + 0.08, H + 0.08, 0.1], [X, Y, Z + 0.05]); d.box('rig_iron', [W + 0.16, 0.012, 0.2], [X, Y + H / 2 + 0.046, Z + 0.1]); d.box('hull_black', [0.03, 0.34, 0.03], [X + 0.22, Y + H / 2 + 0.2, Z + 0.015]); }
export function onAir(g: Game) {
  let mat: PsMaterial | null = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 128; c.height = 36; const q = c.getContext('2d');
    if (q) {
      q.fillStyle = '#2a0503'; q.fillRect(0, 0, 128, 36); q.fillStyle = '#ffd9c0'; q.font = 'bold 17px Arial, Helvetica, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('RADIO IN USE', 64, 19, 120);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; mat = psMaterial({ tex: t, light: 'dynamic', glow: 1, color: '#202020' });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); m.position.set(X, Y, Z + 0.104); m.name = 'radio in use'; g.level.scene.add(m);
    }
  }
  const lit = new THREE.Color('#ff6a4a'), dull = new THREE.Color('#1c1614'); let on = false, next = 0; const set: [number, number, number] = [36.3, C + 0.9, 12.4];
  g.every(0.25, () => {
    const r = g.get('rask'), now = !!r?.alive && r.mode === 'routine' && r.stop === 0 && g.time < (g.vars.air as number ?? 0);
    if (now !== on) { on = now; g.sound('radio_squelch', set, 0.7); next = g.time + 1.2; const u = mat?.uniforms as unknown as { uColor?: { value: THREE.Color } } | undefined; u?.uColor?.value.copy(on ? lit : dull); }
    if (on && g.time > next) { next = g.time + 6.5 + Math.random() * 3; g.sound('radio_chatter', set, 0.6); }
  });
}
