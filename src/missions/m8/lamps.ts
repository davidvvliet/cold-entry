/** Light plan. A group per room or stretch, so that the generator, the water and a bullet each take their own. `works` feeds from the generator in the pit; `battery` comes on when that is gone. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { CELLS } from './plan';

/** Everything that the generator carries: dark for good once it has drowned. */
export const WORKS = ['drain', 'cells', 'stair', 'low', 'hall', 'walk', 'control', 'mid', 'valves'];
export function lamps(b: LevelBuilder) {
  const cold: V3 = [0.84, 1, 0.92], warm: V3 = [1, 0.72, 0.42], red: V3 = [1, 0.12, 0.06];
  const cage = (id: string, x: number, y: number, z: number, group: string, power: number, yaw?: number) => b.lamp('cage', x, y, z, { id, group, power, ...(yaw === undefined ? { po: { ceiling: true } } : { yaw }) });
  // drain gallery: sealed ship's lamps that burn under water too, always on the side of the niches, so that these stay dark; one over the wheel and the way into the shaft
  cage('dr1', 12.38, 2.0, 18.6, 'drain', 3.6, -90); cage('dr2', 12.38, 2.0, 10.0, 'drain', 3.6, -90); cage('dr5', 8.5, 2.0, -0.58, 'drain', 3.4, 0); cage('dr3', 0.6, 1.95, 1.18, 'drain', 3.4, 180); cage('dr4', -11, 2.0, -0.58, 'drain', 3.4, 0); cage('sh1', 8.62, 5.4, -1.9, 'mid', 1.6, 90);
  cage('ce1', -14.6, 4.6, 8, 'cells', 3.2); cage('ce2', -20.4, 4.6, 8, 'cells', 3.0); for (const [i, c] of CELLS.entries()) if (i !== 1) b.lamp('bulb', c.x, 4.6, 5.2, { id: 'cell' + i, power: 0.9, group: 'cells' }); b.lamp('desk', -16.4, 2.74, 11.3, { id: 'warder', yaw: 120, power: 2.2, group: 'cells' });
  cage('st1', -9.22, 4.3, 7.4, 'stair', 2.4, -90); cage('st2', -9.22, 8.4, 7.4, 'stair', 2.4, -90); cage('st3', -10.8, 14.2, 1.62, 'stair', 2.6, 0);
  cage('lo1', -8.0, 6.5, 2.4, 'low', 2.6); cage('lo2', -7.9, 10.5, 2.6, 'low', 2.4); b.lamp('fluoro', 6.0, 6.6, 3.0, { id: 'va1', group: 'valves', power: 3.0, color: cold, yaw: 90 }); b.lamp('fluoro', 4.2, 10.6, 3.0, { id: 'va2', group: 'valves', power: 3.0, color: cold, yaw: 90 }); cage('pe1', 12.2, 6.6, 17.6, 'low', 2.4);
  // hall: high lamps on the generator side, dark under the walk
  for (const [i, [x, z]] of ([[-4.6, 11.8], [5.6, 11.8], [0.8, 16.8]] as const).entries()) b.lamp('batten', x, 12.0, z, { id: 'ha' + i, power: i === 2 ? 8 : 12, color: [1, 0.9, 0.68], group: 'hall', po: { shade: true } }); cage('ha3', 6.0, 7.75, 5.8, 'hall', 2.2); cage('ha4', -2.0, 7.75, 5.8, 'hall', 2.0); cage('pi1', 4.58, 3.2, 14.4, 'hall', 1.6, -90);
  for (const [i, x] of [-5.0, -1.6].entries()) b.lamp('fluoro', x, 10.8, 3.3, { id: 'co' + i, power: 3.6, color: cold, group: 'control' }); b.lamp('desk', -1.97, 9.12, 4.28, { id: 'co2', yaw: 200, power: 2, group: 'control' });
  b.lamp('cage', 9.95, 15.62, 7.5, { id: 'yd1', yaw: 90, power: 5, group: 'crest' }); cage('mi1', -9.4, 10.0, -0.58, 'mid', 2.2, 0); cage('mi2', -0.6, 10.0, -0.58, 'mid', 2.2, 0); cage('mi3', 6.6, 10.0, -0.58, 'mid', 2.0, 0);
  // battery lamps, red: they come on when the generator is drowned
  for (const [i, [x, y, z, yaw]] of ([[-6.8, 10.3, 4.0, 90], [9.38, 10.6, 14, -90], [-7.98, 10.6, 12, 90], [-3, 10.2, 1.18, 180], [-9.22, 10.6, 2.4, -90], [-10.8, 14.4, 8.38, 180], /* the way up on the water: shaft, the first door on the left, the wheel behind it */ [8.62, 9.7, -1.9, 90], [3.5, 10.0, -0.58, 0], [2.02, 10.1, 3.0, 90], [-5.2, 10.0, -0.58, 0]] as [number, number, number, number][]).entries()) b.lamp('emergency', x, y, z, { id: 'bat' + i, yaw, color: red, power: i === 7 || i === 9 ? 5.5 : i === 6 || i === 8 ? 3.2 : 1.7, group: 'battery', on: false });
  // crest: posts, gatehouse, villa
  for (const [i, x] of [-7, 1.6].entries()) b.lamp('street', x, 12, 2.7, { id: 'cr' + i, yaw: 180, power: 20, group: 'crest' }); 
  b.lamp('bulb', 11.8, 14.9, 0.4, { id: 'ga1', power: 4.2, group: 'gatehouse', color: warm }); b.lamp('flood', 14.95, 14.6, 1.6, { id: 'ga2', yaw: 90, power: 14, angle: 58, group: 'gates' });
  b.lamp('cage', 16.5, 2.45, 24.18, { id: 'ri1', yaw: 180, power: 2.6, group: 'river' }); b.lamp('cage', 18.03, 2.32, 24.62, { id: 'ri4', yaw: 90, power: 4.2, group: 'river', color: warm }); b.lamp('cage', 14.97, 2.86, 21.4, { id: 'ri5', yaw: 90, power: 2.2, group: 'river', color: warm }); /* the rungs to the footbridge */ b.lamp('cage', 22.97, 1.9, 20.0, { id: 'ri6', yaw: -90, power: 1.5, group: 'river', color: warm }); b.lamp('bulb', 16.7, 2.6, 25.8, { id: 'ri2', power: 1.6, group: 'river' }); b.lamp('flood', 14.95, 7.4, 17.6, { id: 'ri3', yaw: 90, power: 16, angle: 50, group: 'bridge' });
  // the moon behind thin cloud, from downstream; the flood that watches the lake; the storm
  b.light({ id: 'moon', type: 'sun', pos: [0, 0, 0], dir: [0.52, -0.62, -0.6], color: [0.6, 0.78, 1], power: 0.075, radius: 0.07, breakable: false });
  b.lamp('flood', 8.6, 14.7, -3.34, { id: 'lake', yaw: 222, power: 115, angle: 17, dir: [-0.66, -0.36, -0.7], color: [0.9, 0.97, 1], group: 'lake' });
  for (const [i, dir, power, radius] of [[0, [0.3, -0.72, 0.62], 0.7, 0.02], [1, [-0.4, -0.5, -0.7], 0.16, 0.5], [2, [0, -1, 0], 0.12, 0.5]] as [number, V3, number, number][]) b.light({ id: 'bolt' + i, type: 'sun', pos: [0, 0, 0], dir, color: [1, 1, 1], power, radius, group: 'bolt', flash: true, breakable: false });
  // the church, when the lake has let go of it: his candles, and the lantern of the man at the door
  for (const [i, x] of [-7.2, -3.8].entries()) b.lamp('candle', x, 5, -24.4, { id: 'ch' + i, power: 1.5, group: 'church', color: warm, on: false }); b.lamp('lantern', -6.9, 5, -12.85, { id: 'ch2', power: 2.2, group: 'church', color: warm, on: false }); /* and one high up under the bell: seen from the winch */ b.lamp('lantern', -5.0, 12.3, -14.3, { id: 'ch3', power: 5, group: 'belfry', color: warm, on: false });
  b.lamp('chandelier', -17.4, 15.2, -7.2, { id: 'vi1', power: 5, group: 'salon', color: warm }); b.lamp('banker', -23.4, 12.78, -9.3, { id: 'vi2', power: 2.6, group: 'study' }); b.lamp('table', -19.3, 12.6, -9.72, { id: 'vi3', power: 2.4, group: 'salon' }); b.lamp('sconce', -17, 14, 1.58, { id: 'vi4', yaw: 180, power: 2.6, group: 'vestibule' }); b.lamp('table', -25.35, 12.6, 0.68, { id: 'vi5', power: 1.6, group: 'bedroom' }); b.lamp('lantern', -13.4, 14.7, -3.9, { id: 'vi6', power: 2.6, group: 'veranda', color: warm });
}
