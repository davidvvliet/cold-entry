/** Light plan. Every side of the two square corridors is a group of its own (Tn Te Ts Tw, Sn Se Ss Sw), so that it can be shot out by itself; the switchboard in the plant takes a whole floor. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { DS, DT_, K, P, R, S, T, ring } from './plan';

export const SIDES = { T: ['Tn', 'Te', 'Ts', 'Tw'], S: ['Sn', 'Se', 'Ss', 'Sw'] };
export function lamps(b: LevelBuilder) {
  const cold: V3 = [0.86, 0.97, 1], warm: V3 = [1, 0.76, 0.48];
  const tube = (id: string, x: number, y: number, z: number, yaw: number, group: string, power = 4.6, color = cold) => b.lamp('fluoro', x, y, z, { id, yaw, group, power, color });
  for (const [f, y, p, c] of [['T', T + 2.6, 4.4, cold], ['S', S + 2.6, 4.0, [1, 0.9, 0.72] as V3]] as const) {
    tube(f + 'n1', -1.4, y, f === 'S' ? -6.3 : -5.25, 0, f + 'n', p, c); tube(f + 'n2', 4.2, y, -5.25, 0, f + 'n', p, c); tube(f + 's1', -3.0, y, 5.25, 0, f + 's', p, c); tube(f + 's2', 3.2, y, 5.25, 0, f + 's', p, c);
    tube(f + 'e1', 5.25, y, -2.2, 90, f + 'e', p, c); tube(f + 'e2', 5.25, y, 2.6, 90, f + 'e', p, c); tube(f + 'w1', -5.25, y, -2.6, 90, f + 'w', p * 0.8, c); tube(f + 'w2', -5.25, y, 3.3, 90, f + 'w', p * 0.8, c);
  }
  // ---- technical floor
  for (const [i, [x, z]] of ([[-4.6, -8.4], [1.4, -8.4], [5.4, -9.4]] as const).entries()) b.lamp('batten', x, 3.9, z, { id: 'hall' + i, power: 7, color: [0.84, 1, 0.92], group: 'hall', po: { drop: 0.4, shade: true } }); b.lamp('cage', -0.8, 2.6, -12.9, { id: 'hall3', yaw: 0, power: 2.4, group: 'hall' });
  b.lamp('fluoro', 8.0, 3.2, -2.6, { id: 'zgr1', yaw: 90, power: 3.6, group: 'zgr', color: cold }); b.lamp('fluoro', 10.8, 3.2, 1.4, { id: 'zgr2', yaw: 0, power: 3.2, group: 'zgr', color: cold }); b.lamp('desk', 8.55, 0.76, 4.15, { id: 'zgr3', yaw: 200, power: 2.4, group: 'zgr' });
  b.lamp('batten', -1.2, 3.4, 9.4, { id: 'arch1', yaw: 90, power: 4, group: 'archive', color: cold }); b.lamp('cage', 7.4, 3.4, 9.4, { id: 'arch2', power: 3.2, po: { ceiling: true }, group: 'archive' }); b.lamp('bulb', 3.65, 2.3, 7.1, { id: 'cup', power: 1.6, on: false, group: 'cup' });
  b.lamp('cage', -8.4, 3.9, 0.6, { id: 'plant1', power: 5, po: { ceiling: true }, group: 'plant' }); b.lamp('cage', -10.4, 3.9, -4.0, { id: 'plant2', power: 3.6, po: { ceiling: true }, group: 'plant' }); b.lamp('cage', 10.4, 2.4, 5.5, { id: 'pass', power: 2.6, po: { ceiling: true }, group: 'plant' });
  // ---- studio floor
  b.lamp('desk', -1.35, S + 0.76, -12.3, { id: 'booth1', yaw: 30, power: 2.4, group: 'booth' }); b.lamp('sconce', 3.18, S + 1.8, -10.4, { id: 'booth2', yaw: -90, power: 1.8, group: 'booth' });
  b.lamp('batten', -8.0, S + 2.8, -8.4, { id: 'guard1', power: 1.6, group: 'guard' }); b.lamp('table', 11.0, S + 0.52, -7.3, { id: 'green1', power: 2.6, group: 'green' }); b.lamp('table', 6.0, S + 0.52, -10.8, { id: 'green2', power: 2.6, group: 'green' });
  b.lamp('fluoro', 9.4, S + 2.8, -3.4, { id: 'make1', power: 3.4, group: 'make', color: [1, 0.94, 0.86] }); b.light({ id: 'make2', pos: [8.0, S + 1.5, -1.25], color: warm, power: 2.6, radius: 0.3, group: 'make', breakable: false });
  b.lamp('desk', 9.9, S + 0.76, 4.9, { id: 'regie1', yaw: 170, power: 2, group: 'regie' }); b.lamp('sconce', 8.0, S + 1.9, -0.48, { id: 'regie2', yaw: 0, power: 1.6, group: 'regie' });
  const scoop = (id: string, x: number, z: number, to: V3, power: number) => { const d: V3 = [to[0] - x, to[1] - (S + 3.35), to[2] - z], L = Math.hypot(d[0], d[2]); b.light({ id, type: 'spot', pos: [x + d[0] / L * 0.12, S + 3.3, z + d[2] / L * 0.12], dir: d, angle: 40, color: [1, 0.93, 0.82], power, radius: 0.12, group: 'studio', hitR: 0.3, fixture: { prop: 'm7_scoop', pos: [x, S + 3.8, z], yaw: Math.atan2(d[0], d[2]) * 180 / Math.PI, o: { on: true, tilt: Math.atan2(-d[1], L) } } }); };
  scoop('key1', -5.4, 8.6, [-2.8, S + 1, 11.8], 34); scoop('key2', 0.8, 8.4, [-2.0, S + 1, 11.8], 30); scoop('back', -2.4, 12.4, [-2.4, S + 0.9, 10.4], 10); scoop('cyc', 3.6, 9.6, [2.6, S + 1.6, 13], 12); b.lamp('cage', 10.8, S + 3.95, 9.0, { id: 'studio5', power: 1.8, po: { ceiling: true }, group: 'studio' });
  b.lamp('banker', -11.85, S + 0.77, -4.75, { id: 'gen1', power: 4.6, group: 'general' }); b.light({ id: 'gen3', type: 'spot', pos: [-9.256, S + 1.24, -3.704], dir: [0.1, -1, 0.115], angle: 72, color: [1, 0.8, 0.52], power: 2.8, radius: 0.05, group: 'general', breakable: false }); /* the lamp on his map table */ b.lamp('desk', 0.15, S + 1.0, -8.02, { id: 'recep', yaw: 180, power: 1.7, group: 'Sn' }); b.lamp('table', -7.2, S + 0.55, 0.9, { id: 'gen2', power: 4, group: 'general' }); b.lamp('fluoro', -9.0, S + 2.7, 3.2, { id: 'wash1', power: 3, group: 'wash', color: cold });
  // ---- restaurant: closed, a lamp over the bar and the glow of the fog; stair, roof
  b.lamp('sconce', -6.3, R + 1.9, -3.72, { id: 'bar1', yaw: 180, power: 3, group: 'bar' }); b.lamp('sconce', 4.27, R + 1.9, 0.4, { id: 'rest1', yaw: 90, power: 2.2, group: 'rest' }); b.lamp('sconce', -1.6, R + 1.9, 4.27, { id: 'rest2', yaw: 0, power: 2.2, group: 'rest' }); b.lamp('batten', -6.3, R + 2.9, 0, { id: 'kitch1', yaw: 90, power: 2.2, group: 'kitchen' });
  for (const [i, y] of [T, S, R, P].entries()) b.lamp('cage', 2.98, y + 2.2, 2.1, { id: 'stair' + i, yaw: -90, power: 2.6, group: 'stair' });
  b.lamp('flood', 0.4, P + 2.5, 4.28, { id: 'roof1', yaw: 0, power: 16, angle: 56, group: 'roof' }); b.lamp('cage', -4.28, P + 2.2, -1.0, { id: 'roof2', yaw: -90, power: 3, group: 'roof' });
  for (const [i, y] of [T, S, R, P].entries()) b.lamp('cage', -14.36, y + 2.45, -0.75, { id: 'out' + i, yaw: -90, power: 1.7, group: 'out', prop: 'bulb_cage' }); b.detail.box('galvanised', [0.06, 2.62, 0.06], [-14.33, P + 1.31, -0.75], { tess: 2 }); b.detail.box('galvanised_b', [0.16, 0.02, 0.16], [-14.33, P + 0.17, -0.75], { tess: 9 }); /* nothing to hang the top one on: it has a post */ { const [x, z] = ring(2.0, 14.32); b.lamp('cage', x, 2.4, z, { id: 'ledge', yaw: 60, power: 2, group: 'out' }); }
  // ---- shaft, crawl and riser: a bulb where the fitters left one, leaks of light from above
  b.lamp('cage', 0.0, -2.0, 1.0, { id: 'shaft1', power: 5, po: { ceiling: true }, group: 'shaft' }); b.lamp('cage', -3.58, -6.0, 1.2, { id: 'shaft2', yaw: 90, power: 3, group: 'shaft' });
  const leak = (x: number, y: number, z: number, p: number, c: V3 = cold) => b.light({ pos: [x, y, z], color: c, power: p, radius: 0.1, breakable: false, group: 'leak', range: 5 });
  leak(8.45, -0.5, -3.55, 0.32); leak(11.7, -0.5, 3.1, 0.26); leak(7.4, -0.6, 7.4, 0.2); leak(-2.9, 1.2, -3.1, 0.16, warm); leak(-2.9, 5.4, -3.1, 0.14, warm); leak(-5.25, DT_ + 0.15, 1.8, 0.2); leak(-3.6, DS + 0.2, -5.25, 0.1); leak(0.4, DS + 0.15, -5.25, 0.2, warm); leak(-7.6, DS + 0.15, 4.1, 0.2); leak(4.4, K + 0.6, -5.2, 0.12);
  b.lamp('cage', 9.6, -0.47, 0.6, { id: 'crawl1', power: 1.5, po: { ceiling: true }, group: 'crawl', color: warm }); b.lamp('cage', 1.6, -0.47, -5.75, { id: 'crawl2', power: 1.1, po: { ceiling: true }, group: 'crawl', color: warm }); // the fitters' lamps, still plugged in; both can be shot out
  // first light through the windows of the restaurant and of the rooms below: same layer as the morning sun
  for (let k = 0; k < 24; k += 3) { const [x, z] = ring(k + 0.5, 12.6); b.light({ id: 'morn' + k, pos: [x, R + 1.7, z], color: k < 3 || k > 20 ? [1, 0.82, 0.66] : [0.72, 0.84, 1], power: k < 3 || k > 20 ? 3.4 : 2.2, radius: 0.6, breakable: false, flash: true, range: 11 }); }
  for (const [k, p] of [[13.5, 1.2], [15.5, 1], [19.9, 1.2], [22.5, 1.6], [11.5, 0.8]]) { const [x, z] = ring(k, 12.6); b.light({ id: 'morns' + k, pos: [x, S + 1.6, z], color: [0.72, 0.84, 1], power: p, radius: 0.5, breakable: false, flash: true, range: 8 }); }
  // the morning: a layer of its own that sky.ts fades in, low from the east and a little from everywhere
  b.light({ id: 'dawn', type: 'sun', pos: [0, 0, 0], dir: [-0.92, -0.16, -0.3], color: [1, 0.9, 0.8], power: 1.5, breakable: false, flash: true }); b.light({ id: 'dawn2', type: 'sun', pos: [0, 0, 0], dir: [0.3, -0.9, 0.2], color: [0.7, 0.8, 1], power: 0.5, breakable: false, flash: true });
  // night outside: city glow from below, a little sky
  b.light({ id: 'sky', type: 'sun', pos: [0, 0, 0], dir: [-0.4, -0.75, 0.5], color: [0.42, 0.52, 0.78], power: 0.1, breakable: false, group: 'sky' }); b.light({ id: 'city', type: 'sun', pos: [0, 0, 0], dir: [0.5, 0.35, -0.6], color: [1, 0.62, 0.32], power: 0.035, breakable: false, group: 'sky' });
}
