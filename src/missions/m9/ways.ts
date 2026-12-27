/** Ladders, the escape line, the way in by boat, and the sea for those who miss a step. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { A, B, D, K, L, LINE, S, START, U } from './plan';

type Climb = { pts: THREE.Vector3[]; i: number; pause: number; crawl: boolean; high: boolean };
/** Where the rubber boat comes from, seen on the way: the whole rig. */
const COURSE: V3[] = [[-44, 0.55, 52], [-33, 0.55, 43.5], [-24, 0.55, 35], [-16.5, 0.6, 27.5], [-10.6, 0.7, 21.6], [-8.35, 0.9, 18.3]];
export class Ways {
  private climbing: Climb | null = null; /** 0..1 along the line, or -1 */ slide = -1; /** 0..1 on the way in, or -1 */ ride = -1; boat: THREE.Object3D | undefined;
  constructor(private g: Game) {
    this.ladders(); this.line(); this.arrive(); g.every(1 / 120, () => { if (this.climbing) this.climb(); }, 0);
    // the sea takes whoever falls
    const drown = () => { if (g.over || this.ride >= 0) return; g.player.dead = true; g.sound('water_splash', undefined, 1); g.fail('You fell into the sea. Nobody swims in that.'); }; g.zone([-70, -9, -40], [90, -0.4, 80], drown);
  }
  get busy() { return !!this.climbing || this.slide >= 0 || this.ride >= 0; }
  /** 0..1: how much the gale has hold of him: on the ladders outside, on the board, on the line. */
  get exposed() { const p = this.g.player.pos; return this.slide >= 0 ? 1 : p.y > 24 && p.x < 20 ? 1 : this.climbing?.high ? 0.8 : 0; }
  private climb() {
    const c = this.climbing!, g = this.g, p = g.player; if (p.dead) { this.climbing = null; return; } if (p.mantle) return; if (c.pause > 0) { c.pause--; p.vel.set(0, 0, 0); p.mantle = { from: p.pos.clone(), to: p.pos.clone(), t: 0, dur: 0.02 }; return; }
    if (c.i >= c.pts.length) { this.climbing = null; return; } const q = c.pts[c.i++], last = c.i === c.pts.length; if (last) g.input.crouchOn = c.crawl; p.mantle = { from: p.pos.clone(), to: q.clone(), t: 0, dur: last ? 0.6 : 0.33 }; if (c.i % 2 || last) g.sound('step_metal', undefined, 0.3, { bus: 'foley' }); g.noise(p.pos, 1.8, 'step'); c.pause = 2;
  }
  private ladders() {
    const g = this.g;
    /** Where he hangs, from height to height, where he steps off above and below. */
    const lad = (id: string, x: number, z: number, y0: number, y1: number, up: V3, down: V3, hold: [number, number], o: { crawl?: boolean; high?: boolean; r?: number } = {}) => {
      const run = (a: number, b: number, off: V3) => { const pts: THREE.Vector3[] = [], n = Math.max(2, Math.round(Math.abs(b - a) / 0.44)); for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(x, a + (b - a) * i / n, z)); pts.push(new THREE.Vector3(...off)); g.input.crouchOn = false; this.climbing = { pts, i: 0, pause: 0, crawl: !!o.crawl, high: !!o.high }; };
      const at = (s: string, y: number, py: number, word: string, use: () => void) => g.interact({ id: id + s, word, pos: [hold[0], py, hold[1]], r: o.r ?? 0.42, once: false, when: () => !this.busy && Math.abs(g.player.pos.y - y) < 0.7, use });
      at('_up', y0, y0 + (o.crawl ? 0.75 : 1.3), 'climb', () => run(y0 + 0.1, y1, up)); at('_down', y1, y1 + (o.crawl ? 0.3 : 0.7), 'climb down', () => run(y1, y0 + 0.1, down));
    };
    lad('l_land', -3.4, 15.24, L, S, [-3.4, S, 14.1], [-3.4, L, 15.7], [-3.4, 14.92]); lad('l_pool', 17.2, 13, S, A, [18.5, A, 13], [18.5, S, 13], [17.62, 13]); lad('l_west', -0.64, 7.7, S, B, [0.8, B, 7.7], [-1.05, S, 7.7], [-0.3, 7.7], { high: true }); lad('l_derrick', 16.4, 19.2, D, K, [16.4, K, 18.0], [16.4, D, 19.6], [16.4, 18.86], { high: true });
    lad('l_trunk', 38.05, 8.1, S + 0.1, A, [36.95, A, 8.1], [37.7, S + 0.1, 8.1], [38.4, 8.1], { crawl: true }); lad('l_riser', 34.2, 10.05, A, U, [32.85, U, 10], [34, A, 9.85], [34.5, 10.1], { crawl: true });
  }
  private line() {
    const g = this.g, a = new THREE.Vector3(...LINE[0]), b = new THREE.Vector3(...LINE[1]); g.interact({ id: 'line', word: 'ride the escape line down', pos: LINE[0], r: 0.6, hold: 0.7, once: false, when: () => !this.busy && Math.abs(g.player.pos.y - K) < 0.8, use: () => { this.slide = 0; g.vars.slid = true; g.sound('rope_slide', undefined, 1); g.input.crouchOn = false; } });
    /** Knees drawn up and arms bent: his eyes a third of a metre under the bar (controls.ts). */ const HANG = 0.33 + 0.78 + 0.05, SAG = 0.9, from = new THREE.Vector3(), v = new THREE.Vector3(); let t = 0, last = -1;
    g.every(1 / 120, () => {
      if (this.slide < 0) return; const p = g.player; if (p.dead) { this.slide = -1; p.mantle = null; return; } if (this.slide === 0) { if (p.mantle) return; t = 0; last = -1; from.copy(p.pos); this.slide = 1e-6; }
      t += 1 / 120; const f = Math.min(1, t / 3.7), e = f * f * (2.2 - 1.2 * f), on = Math.min(1, t / 0.5), k = on * on * (3 - 2 * on); this.slide = Math.max(1e-6, e);
      v.lerpVectors(a, b, e); v.y -= Math.sin(e * Math.PI) * SAG + HANG; v.lerpVectors(from, v, k); p.crouchT = Math.max(p.crouchT, k); if (p.mantle?.held) p.mantle.to.copy(v); else p.mantle = { from: p.pos.clone(), to: v.clone(), t: 0, dur: 1, held: true };
      if (Math.floor(t) !== last) { last = Math.floor(t); g.noise(p.pos, 4, 'odd'); }
      if (f >= 1) { this.slide = -1; p.mantle = { from: p.pos.clone(), to: new THREE.Vector3(b.x + 0.4, b.y - 2.1, b.z - 0.3), t: 0, dur: 0.35 }; g.sound('land_hard', undefined, 0.6); g.noise(p.pos, 6, 'step'); }
    }, 0);
  }
  private arrive() {
    const g = this.g; if (g.vars.landed) { g.level.dyn.dinghy?.position.set(-8.35, 0.55, 17.6); return; } this.ride = 0; const crv = new THREE.CatmullRomCurve3(COURSE.map((q) => new THREE.Vector3(...q))), v = new THREE.Vector3(), w = new THREE.Vector3(), dur = 13; let t = 0; const p = g.player; crv.getPointAt(0, v); p.place(v.clone().setY(v.y + 0.2), -0.72); g.loop('amb_generator', undefined, 0.3); const boat = g.level.dyn.dinghy; const motor = g.sound('snowmobile_idle', undefined, 0.5, { loop: true } as never);
    const end = () => { this.ride = -1; g.vars.landed = true; motor.stop(1.2); p.mantle = { from: p.pos.clone(), to: new THREE.Vector3(...START), t: 0, dur: 0.9 }; g.sound('land_soft', undefined, 0.6); };
    g.every(1 / 120, () => { if (this.ride < 0) return; if (p.mantle) return; t += 0.05; if (t >= dur) { end(); return; } const f = t / dur, e = 1 - (1 - f) * (1 - f) * (0.35 + 0.65 * (1 - f)); this.ride = e; crv.getPointAt(Math.min(1, e), v); crv.getTangentAt(Math.min(1, e), w); const sw = Math.sin(t * 1.9) * 0.45 + Math.sin(t * 3.1 + 1) * 0.18, calm = 1 - e * 0.6; if (boat) { boat.position.set(v.x, v.y - 0.45 + sw * calm, v.z); boat.rotation.set(Math.cos(t * 1.9) * 0.14 * calm, Math.atan2(-w.x, -w.z), Math.sin(t * 1.3) * 0.08 * calm, 'YXZ'); } p.vel.set(0, 0, 0); p.mantle = { from: p.pos.clone(), to: new THREE.Vector3(v.x, v.y + 0.1 + sw * calm - 0.35, v.z), t: 0, dur: 0.05 }; }, 0);
  }
}
