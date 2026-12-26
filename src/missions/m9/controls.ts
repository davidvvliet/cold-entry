/**
 * What he lays his hand on to move the gas: two levers in the fan room, one in the duct, the wheel of the degasser and the wheel of the flare line; and the trolley of the escape line.
 * All of it is hung in, not built in: the baked light stays as it is. Every wheel and lever stands as the gas has it (gas.s), also after a checkpoint, and turns under his hand.
 */
import * as THREE from 'three';
import type { V3 } from '../../core/mesh';
import type { LevelBuilder } from '../../world/builder';
import type { Game } from '../../game';
import { A, B, DAMPER, EXTRACT, FLARE, H, INTAKE, LINE, U, VALVE, half, K } from './plan';
import { rad } from './kit';
import { on, pulls, rim, type Pull } from '../rim';

export type Control = 'extract' | 'intake' | 'damper' | 'leak' | 'flare';
interface Part { prop: 'm9_wheel' | 'm9_lever'; pos: V3; yaw: number; /** angle about its axis at 0 and at 1, seen from the front, left is plus */ a: [number, number]; r?: number }
const TILT = 0.56, TURN = Math.PI * 1.3, PULLS = 3;
/** 1 stands for: fan runs, air from the sea, air to the quarters, valve open. Open wheels are turned against the clock, as everywhere. */
const PARTS: Record<Control, Part> = {
  extract: { prop: 'm9_lever', pos: [EXTRACT[0] - 0.075, EXTRACT[1] - 0.15, EXTRACT[2]], yaw: 90, a: [-TILT, TILT] },
  intake: { prop: 'm9_lever', pos: [INTAKE[0] - 0.075, INTAKE[1] - 0.15, INTAKE[2]], yaw: 90, a: [-TILT, TILT] },
  damper: { prop: 'm9_lever', pos: [DAMPER[0] + 0.045, U + 0.22, DAMPER[2]], yaw: -90, a: [-TILT, TILT] },
  leak: { prop: 'm9_wheel', pos: VALVE, yaw: 90, a: [0, TURN] }, flare: { prop: 'm9_wheel', pos: FLARE, yaw: 90, a: [0, TURN] },
};
const names = Object.keys(PARTS) as Control[], lever = (p: Part) => p.prop === 'm9_lever';
/** Rope of the escape line at t from 0 to 1: as deep as he hangs in it (ways.ts), a hand's length above his grip. */
const rope = (t: number): V3 => { const [a, b] = LINE; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.9 + 0.3, a[2] + (b[2] - a[2]) * t]; }, ALONG = Math.atan2(LINE[0][0] - LINE[1][0], LINE[0][2] - LINE[1][2]) / Math.PI * 180;

export function hangControls(b: LevelBuilder) {
  const put = (id: string, name: string, p: V3, yaw: number, o: Record<string, unknown> = {}, hit = false) => b.dynProp(id, name, ...p, yaw, o, hit);
  for (const id of names) { const p = PARTS[id]; put('ctl_' + id, p.prop, p.pos, p.yaw); if (lever(p)) { const s = rad(p.yaw); put('base_' + id, 'm9_quadrant', [p.pos[0] - Math.sin(s) * 0.012, p.pos[1], p.pos[2] - Math.cos(s) * 0.012], p.yaw, { k: id }); } }
  put('base_leak', 'm9_gate', [VALVE[0] - 0.34, A, VALVE[2]], 90); put('base_flare', 'm9_pedestal', [FLARE[0] - 0.22, B, FLARE[2]], 90, {}, true);
  // the escape line: an arm on the leg of the derrick, the rope in six pieces, each in its own light, a post on the helideck
  const top = rope(0), leg = half(K + 2.5) + 14; put('line_arm', 'm9_linearm', [leg, top[1] + 0.05, leg], 0, { to: [top[0] - leg, -0.05, top[2] - leg] });
  for (let i = 0; i < 6; i++) { const p = Array.from({ length: 5 }, (_, k) => rope((i + k / 4) / 6)), o = p[2]; put('line_' + i, 'm9_rope', o, 0, { pts: p.map((q) => q.map((x, k) => x - o[k])) }); }
  const e = rope(1), s = rad(ALONG), x = e[0] - Math.sin(s) * 0.9, z = e[2] - Math.cos(s) * 0.9; put('line_post', 'm9_linepost', [x, H, z], ALONG, {}, true); put('line_end', 'm9_rope', e, 0, { pts: [[0, 0, 0], [x - e[0] + Math.sin(s) * 0.05, H + 2.4 - e[1], z - e[2] + Math.cos(s) * 0.05]] }); put('trolley', 'm9_trolley', LINE[0], ALONG);
}

export class Controls {
  private now = {} as Record<Control, number>; private was = {} as Record<Control, boolean>; private from = 0; private held: Control | null = null; private last = -1;
  constructor(private g: Game, private state: (id: Control) => boolean, slide: () => number) {
    for (const id of names) { this.was[id] = state(id); this.set(id, PARTS[id].a[+this.was[id]]); }
    // whatever else moves the gas; a wheel let go half way stays where it is, and he goes on from there
    g.every(0.1, () => { for (const id of names) if (this.was[id] !== state(id)) { this.was[id] = state(id); this.set(id, PARTS[id].a[+this.was[id]]); } });
    /* the trolley goes where he hangs: over his eyes and a little before them, on its rope */
    let away = false; const eye = new THREE.Vector3(), [A0, B0] = LINE, dx = B0[0] - A0[0], dz = B0[2] - A0[2], len = Math.hypot(dx, dz), hang = (a: number) => { const t = g.level.dyn.trolley, bar = g.bar; if (!t || !bar) return; g.player.eye(a, eye); const p = rope(Math.max(0, Math.min(1, ((eye.x - A0[0]) * dx + (eye.z - A0[2]) * dz) / len / len + 0.25 / len))); t.position.set(p[0], p[1] - 0.3, p[2]); t.updateMatrixWorld(true); t.localToWorld(bar.l.set(-0.135, 0, 0)); t.localToWorld(bar.r.set(0.135, 0, 0)); };
    g.every(1 / 60, () => {
      const t = g.level.dyn.trolley; if (!t) return;
      if (slide() < 0) { g.bar = null; if (away && g.player.pos.distanceTo(t.position) > 9) { away = false; t.position.set(...LINE[0]); t.updateMatrixWorld(true); } /* the next man hauls it up again on its cord */ return; }
      away = true; g.bar ??= { l: new THREE.Vector3(), r: new THREE.Vector3(), draw: hang }; hang(1); g.level.lightObj(t, t.position);
    }, 0);
  }
  private set(id: Control, a: number) { this.now[id] = a; const o = this.g.level.dyn['ctl_' + id]; if (!o) return; o.rotation.set(0, rad(PARTS[id].yaw), a, 'YXZ'); o.updateMatrixWorld(true); }
  /** For the use of it: he pulls a lever over in one go, and a wheel round in three, taking hold anew each time. */
  use(id: Control) {
    const p = PARTS[id], wheel = !lever(p); let pull: Pull = pulls(0, PULLS);
    return {
      tick: (q: number) => {
        const to = p.a[+!this.state(id)]; if (this.held !== id || q < this.last) { this.held = id; this.from = this.now[id]; } this.last = q;
        if (wheel) { pull = pulls(q, PULLS); this.set(id, this.from + (to - this.from) * pull.done); } else { const k = Math.min(1, Math.max(0, (q - 0.42) / 0.5)); this.set(id, this.from + (to - this.from) * k * k * (3 - 2 * k)); }
      },
      done: () => { this.held = null; this.last = -1; pull = pulls(0, PULLS); this.was[id] = this.state(id); this.set(id, p.a[+this.was[id]]); },
      /** Where his left hand is: at the left of the rim, going up when it closes; or on the ball of the lever. */
      grip: (at: THREE.Vector3) => {
        const o = this.g.level.dyn['ctl_' + id]; if (!o) return false; if (wheel) { rim(o.position, rad(p.yaw), 0.2, this.state(id) ? -1 : 1, TURN / PULLS, pull.hand, at); return pull.shut; }
        const a = this.now[id]; on(o.position, rad(p.yaw), -Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0.05, at); return true;
      },
    };
  }
}
