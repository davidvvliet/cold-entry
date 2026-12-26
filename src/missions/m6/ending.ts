/** The last seconds. He lies in the snow beside the line: the lit windows of the last coaches go over him, then the two red lamps, they get small round the bend, and it is quiet.
 *  Or he has walked a few steps up from the coach that stands alone, turns round, and sees the rest of the train go away without it.
 *  From the fall on the camera belongs to the ground: the train goes on, he does not. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { BORES, BRIDGES, NOSE, STATIONS, TAIL, dist } from './plan';
import type { World } from './world';

const smooth = (a: number, b: number, t: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** open line, no tunnel, bridge or station at any of these metres */
const clear = (d: number) => !BORES.some((q) => d > q.d0 - 20 && d < q.d1 + 20) && ![...BRIDGES, ...STATIONS].some((q) => d > dist(q.at) - 20 && d < dist(q.at + q.dur) + 20);
/** he hits the snow */ const HIT = 0.6, Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion();

export function ending(g: Game, w: World, reason: string) {
  const p = g.player, eye0 = p.eye(1, new THREE.Vector3()), side = Math.abs(p.pos.z) > 0.3 ? Math.sign(p.pos.z) : 1, yaw0 = p.yaw, pitch0 = p.pitch, wind = g.loop('amb_wind_snow', undefined, 0.0001, { bus: 'amb' }); wind.gain(0.3, 2.5); g.input.crouchOn = false; g.input.held.delete('notebook'); w.far = 1;
  /** put his eyes here */
  const put = (x: number, y: number, z: number) => { p.prev.copy(p.pos); p.pos.set(x, y - p.eyeHeight(), z); p.vel.set(0, 0, 0); p.mantle = null; };
  let x0 = eye0.x, s0 = 0; const look = new THREE.Vector3(), aim = new THREE.Vector3();
  // the lamp over the rear door is what one sees last: it stands on the platform, for the eye only
  g.still = { pos: [TAIL - 1.35, 2.05, 0.3], col: [1.5, 0.92, 0.42], range: 5.5 };
  if (!w.loose) { g.last(9.5, (t, dt, s) => {
    s.open = true; const z = side * 3.5;
    if (t < HIT) { const k = t / HIT, y1 = w.ground(x0, z) + 0.25; put(x0, eye0.y + (y1 - eye0.y) * k * k + Math.sin(k * Math.PI) * 0.12, eye0.z + (z - eye0.z) * k); p.pitch = pitch0 + (-1.25 - pitch0) * smooth(0.25, 1, k); p.yaw = yaw0 + side * 0.5 * k; return; }
    s.at(HIT, () => { // face in the snow: nobody sees that the train has gone on by a few coaches, he rolls longer than it seems
      g.sound('body_fall', undefined, 0.9); g.sound('step_snow', undefined, 1.6); g.sound('cloth', undefined, 0.9); s0 = w.s; let x = Math.max(x0, TAIL - 17); while (x > x0 && !clear(NOSE + w.s - x)) x -= 4; x0 = x; w.curl = side * 1.2; look.set(x0 - 0.5, w.ground(x0, z), z - side * 0.1);
    });
    const run = w.s - s0, x = x0 + run, e = t - HIT, up = smooth(0.5, 1.7, e), y = w.ground(x, z) + 0.22 + 0.45 * up, tail = x - TAIL, at: V3 = [x, y, z + side * 0.25 * up];
    s.at(HIT + 0.55, () => g.sound('breath_strain', undefined, 0.5)); s.at(6.6, () => g.sound('train_whistle', [TAIL - 90, 5, 0], 0.5));
    // first the snow before his eyes, then up to the windows, and after the last coach
    look.x += w.v * dt * (1 - up); aim.set(tail > -5 ? TAIL + 0.3 : x - 5, tail > -5 ? 0.35 : 1, 0); look.lerp(aim, up * (1 - Math.exp(-dt * 3))); s.view(at, [look.x, look.y, look.z], 62); s.rot.multiply(Q.setFromAxisAngle(Z, side * (0.5 * (1 - smooth(0.4, 1.7, e)) + 0.02 * Math.sin(t * 1.1))));
    w.far = tail < 0 ? 1 : Math.pow(9 / (9 + tail), 1.4); p.pos.set(x, y, z); p.prev.copy(p.pos);
  }, reason); return; }
  let foot = 0, e0 = -1; const near = x0 > TAIL - 8, x1 = near ? Math.max(x0 + 4, TAIL + 9) : x0 + 9 /* he got off at the open end: from there he steps back into the field */, z0 = Math.max(2.6, Math.abs(eye0.z)) * side, z1 = side * (near ? 7.5 : 11);
  g.last(11, (t, dt, s) => {
    const k = smooth(0.2, 3.6, t), down = smooth(0, 0.7, t), x = x0 + (x1 - x0) * k, z = eye0.z + (z0 - eye0.z) * down + (z1 - z0) * k; put(x, eye0.y + (w.ground(x, z) + 1.55 - eye0.y) * down + (t < 3.5 ? Math.abs(Math.sin(t * 5.2)) * 0.05 * down : 0), z);
    const n = Math.floor(t * 5.2 / Math.PI); if (t < 3.5 && t > 0.6 && n !== foot) { foot = n; g.sound('step_snow', undefined, 0.8); }
    // the train is where the bend brings its lit windows out beside the coach. It gets there while he looks at the snow: nearly always at once, for he has just climbed down with his back to the line
    if (e0 < 0 && (t > 1.1 || g.cam.getWorldDirection(look).x > -0.35)) { e0 = t; w.curl = side * 1.4; } if (e0 < 0) { s.turn([x + 6, eye0.y - 1.2, side * 14], dt, 5); return; }
    const e = t - e0; w.gone = 40 + e * 4.5 + e * e * 0.3; s.turn([(near ? TAIL - 16 : x0 - 14) - w.gone * 0.3 * smooth(4, 6, t), 0.9, 0], dt, 2.6); s.at(7.4, () => g.sound('train_whistle', [TAIL - 160, 8, 0], 0.45));
  }, reason);
}
