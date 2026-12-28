/** What the mission does with the player's own body: an open hole does not swallow him while he walks, the pistol goes away by itself, both palms lie on the wood while he pushes, and he sinks a little with every step. */
import * as THREE from 'three';
import type { Game } from '../../game';
import { dynBox } from '../../world/physics';
import type { Air } from './air';
import type { Heavy } from './load';
import { GRILLES, KEEL, STRAP } from './plan';

type Hands = { l: THREE.Vector3; r: THREE.Vector3; yaw: number; flat?: boolean; reach?: number };
/** The few things of the game this has to reach that no mission needed before. */
interface Inner { leaning(dt: number): Hands | null; busy: number; view: { act: { k: string } | null } }
export class Body {
  private own = false; private free = 0; private hands: Hands | null = null; private step = 0; private down = false;
  constructor(private g: Game, private air: Air, private loads: Heavy<never>[]) {
    const I = g as unknown as Inner, lean = I.leaning.bind(g); I.leaning = (dt) => { if (!this.hands) return lean(dt); if (I.view.act?.k === 'interact') I.view.act = null; return this.hands; };
    for (const [id, x, z] of GRILLES) {
      /* over an open hole he walks on: only crouched, or with the key, he goes down */ const q = g.level.grates.find((o) => o.d.id === id)!, lid = dynBox([0.5, 0.02, 0.5], 'metal', { tag: 'lid', sight: false, bullet: false }); lid.m.makeTranslation(x, -0.02, z); lid.inv.copy(lid.m).invert(); g.level.physics.boxes.push(lid);
      /* asked anew at every look: a saved game may put him right here, and in the first tick he must not fall */ Object.defineProperty(lid, 'on', { get: () => q.open && g.player.pos.y > -0.1 && !g.input.crouchOn && !this.down && !g.player.dead });
      const i = g.interact({ id: 'down_' + id, pos: [x, 0.02, z], r: 0.5, once: false, word: 'climb down', when: () => q.open && g.player.pos.y > -0.1 && !g.player.mantle, use: () => { const p = g.player; this.down = true; g.input.crouchOn = true; p.mantle = { from: p.pos.clone(), to: new THREE.Vector3(x, KEEL.y + 0.02, z), t: 0, dur: 0.75, low: 1, slope: 0 }; g.sound('cloth', p.pos, 0.8); g.after(0.9, () => { this.down = false; }); } }); void i;
    }
    if (air.c.show && !g.silent) { this.own = true; g.after(0, () => { g.stow(true); }); }
    g.every(1 / 60, () => this.tick(1 / 60));
  }
  private tick(dt: number) {
    const g = this.g, L = this.loads.find((q) => q.working > 0) ?? this.loads[0], p = g.player, on = L.working > 0, { l, w } = L.d;
    if (on) {
      this.free = 0; if (!g.stowed) { g.stow(true); this.own = true; } const [x, z] = L.at(), side = L.face === 'aft' ? 1 : L.face === 'fore' ? -1 : 0, H = (this.hands ??= { l: new THREE.Vector3(), r: new THREE.Vector3(), yaw: 0, flat: true, reach: 260 });
      /* the palms, at the height of the breast, a shoulder's breadth apart */ const y = L.pulled ? STRAP : 1.12; H.flat = !L.pulled; if (side) { const px = x + side * (l / 2 + (L.pulled ? 0.075 : 0)), m = Math.max(z - w / 2 + 0.3, Math.min(z + w / 2 - 0.3, p.pos.z)); H.l.set(px, y, m + side * 0.2); H.r.set(px, y, m - side * 0.2); } else { const pz = z - w / 2 - (L.pulled ? 0.075 : 0); H.l.set(p.pos.x + 0.2, y, pz); H.r.set(p.pos.x - 0.2, y, pz); } H.yaw = p.yaw;
      /* shoulder low, and down a little with every step */ const e = p as unknown as { lagV: number; eyeLag: number }, k = Math.min(1, L.working); e.lagV -= LAG2 * (0.13 * k + 0.035 * L.heave) * dt;
      if ((this.step += dt * L.pace) > 0.36) { this.step = 0; g.sound('step_metal', p.pos, 0.5, { rate: 0.8 }); g.sound('breath_strain', undefined, 0.7); }
    } else { this.hands = null; this.step = 0; if (this.own) { const watch = this.air.c.show && p.pos.y < -0.3; if (watch) this.free = 0; else if ((this.free += dt) > 1.6 && I0(g).busy <= 0) { this.own = false; if (g.stowed) g.stow(false); } } }
  }
}
/** The spring of his eyes (LAG in actors/player.ts), squared: what holds them so many metres lower. */ const LAG2 = 17 * 17;
const I0 = (g: Game) => g as unknown as Inner;
