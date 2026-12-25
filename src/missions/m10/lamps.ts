/** Light plan. Groups follow the act (stagecraft.ts turns them): house, work, storm, aria, ball, foot, pit; the small lamps on the boxes burn all evening. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { B, C, DESK, F, G_, S, T3, T4, U, edge } from './plan';

export function lamps(b: LevelBuilder) {
  const warm: V3 = [1, 0.74, 0.44], candle: V3 = [1, 0.68, 0.36], work: V3 = [1, 0.86, 0.66], moon: V3 = [0.5, 0.68, 1], blue: V3 = [0.5, 0.7, 1], fix = { breakable: false } as const;
  // auditorium
  b.light({ id: 'chand', pos: [0, 7.4, 9.6], color: warm, power: 30, radius: 1.0, group: 'house', ...fix }); b.light({ id: 'chand2', pos: [0, 9.2, 9.6], color: warm, power: 9, radius: 0.8, group: 'house', ...fix });
  b.light({ id: 'chand3', pos: [0, 7.5, 9.6], color: warm, power: 3.2, radius: 0.9, group: 'boxes', ...fix });
  for (const y of [B, T3, T4]) for (const i of [2, 5, 7, 9, 11, 13, 15, 18]) { const [x, z] = edge(i).f; b.light({ id: `bx${y}_${i}`, pos: [x * 0.965, y + 0.55, i <= 5 || i >= 15 ? z : 9 + (z - 9) * 0.965], color: candle, power: 0.95, radius: 0.1, group: 'boxes', range: 9, ...fix }); }
  for (const s of [-1, 1]) b.light({ id: 'pit' + s, type: 'spot', pos: [s * 3, U + 1.35, 1.6], dir: [0, -1, 0], angle: 70, color: warm, power: 2.2, group: 'pit', ...fix });
  // stage, by scenes
  b.light({ id: 'foot', type: 'area', pos: [0, S + 0.08, -0.62], size: [8.6, 0.1], dir: [0, 0.5, -1], color: [1, 0.8, 0.55], power: 20, group: 'foot', ...fix });
  for (const [i, x] of [-4, 4].entries()) b.lamp('cage', x, 6.7, -11.9, { id: 'work' + i, power: 11, color: work, group: 'work', po: { ceiling: true } }); b.light({ id: 'work2', pos: [0, 8.6, -5], color: work, power: 13, group: 'work', ...fix });
  b.light({ id: 'storm1', type: 'spot', pos: [-6, 9.2, -3], dir: [0.5, -1, -0.4], angle: 46, color: moon, power: 70, radius: 0.2, group: 'storm', ...fix }); b.light({ id: 'storm2', type: 'spot', pos: [6.5, 9.2, -9], dir: [-0.6, -1, 0.4], angle: 44, color: moon, power: 46, radius: 0.2, group: 'storm', ...fix });
  b.light({ id: 'aria1', type: 'spot', pos: [0, 10.1, 7.6], dir: [0, -0.88, -1], angle: 13, realAngle: 8.5, real: 0.28, color: [1, 0.9, 0.72], power: 420, radius: 0.2, group: 'aria', ...fix }); b.light({ id: 'aria2', type: 'spot', pos: [5, 9, -9], dir: [-0.4, -1, 0.5], angle: 42, color: [0.75, 0.6, 1], power: 36, radius: 0.2, group: 'aria', ...fix });
  for (const [i, x] of [-5, 0, 5].entries()) b.light({ id: 'ball' + i, type: 'spot', pos: [x, 9.3, -4 - i % 2 * 4], dir: [-x * 0.05, -1, -0.15], angle: 52, color: [1, 0.78, 0.46], power: 95, radius: 0.25, group: 'ball', ...fix });
  // behind the scenes: small lamps that must not be seen from the house
  b.lamp('desk', DESK[0] - 0.2, S + 1.02, DESK[2] + 0.05, { id: 'desk', yaw: 180, power: 2.4, group: 'back' }); b.lamp('cage', 11.9, 2.4, -4.5, { id: 'passl', yaw: -90, power: 4.4, color: blue, group: 'back' }); b.lamp('cage', 11.9, 2.2, -10.5, { id: 'wingE', yaw: -90, power: 4.4, color: blue, group: 'back' }); b.lamp('cage', -11.9, 2.4, -10.6, { id: 'wingW', yaw: 90, power: 4.6, color: blue, group: 'back' });
  b.lamp('cage', -11.9, F + 2.0, -8.6, { id: 'fly1', yaw: 90, power: 5, group: 'back' }); b.lamp('cage', 11.9, F + 2.0, -6.2, { id: 'fly2', yaw: -90, power: 5, group: 'back' }); b.lamp('bulb', -6, 13.3, -9, { id: 'grid1', power: 3, group: 'attic' }); b.lamp('bulb', 5, 13.3, -4, { id: 'grid2', power: 2.4, group: 'attic' }); b.lamp('bulb', -3.2, 13.1, 3.4, { id: 'winch1', power: 2.4, group: 'attic' });
  for (const [i, z] of [-15.2, -18.6].entries()) b.lamp('batten', 6.4, 4.5, z, { id: 'dock' + i, power: 6, color: work, group: 'dock', po: { drop: 0.4, shade: true } });
  // under the stage
  for (const [i, [x, z]] of ([[-3.2, -3.6], [3.4, -3.8], [0.2, -10.2]] as const).entries()) b.lamp('bulb', x, S - 0.5, z, { id: 'trap' + i, power: 4.2, group: 'under' }); b.lamp('batten', 9.2, -0.65, -3.2, { id: 'arms', power: 3.2, group: 'under' });
  b.lamp('bulb', -9.2, -0.65, -7.6, { id: 'uns', power: 2.4, group: 'under' }); b.lamp('batten', -9.2, -0.65, -4.2, { id: 'band', yaw: 90, power: 4.2, color: work, group: 'under' }); b.lamp('bulb', -9.4, -0.65, -10.6, { id: 'instr', power: 2.2, group: 'under' }); b.lamp('cage', -9.55, -1.8, 1.8, { id: 'pitc', yaw: 90, power: 1.6, group: 'under' });
  // stairs
  for (const [i, y] of [U, S, 4.8, 8.9].entries()) b.lamp('cage', -13.3, y + 2.35, -7.05, { id: 'bs' + i, yaw: 180, power: 2.8, group: 'stair' }); for (const [i, y] of [C, B, F, G_].entries()) b.lamp('cage', -14.35, y + 2.0, -12.4, { id: 'bn' + i, yaw: 90, power: 2, group: 'stair' }); b.lamp('cage', 13.55, B + 1.9, -1.2, { id: 'ps', yaw: -90, power: 2.6, group: 'stair' });
  // water gate, canal, wardrobe
  b.lamp('lantern', -9.7, C, -20.0, { id: 'gate1', power: 3.6, group: 'gate' }); b.lamp('cage', -4.9, C + 2.7, -13.25, { id: 'gate2', yaw: 180, power: 4.6, group: 'gate' }); b.light({ id: 'moon', type: 'spot', pos: [14, 30, -66], dir: [-0.42, -0.5, 0.8], angle: 40, color: moon, power: 620, radius: 0.5, group: 'canal', ...fix, range: 110 });
  for (const x of [-11.1, -1.9]) b.light({ id: 'gl' + x, pos: [x, 0.5, -25.7], color: warm, power: 1.9, radius: 0.12, group: 'canal', ...fix }); b.light({ id: 'gin', pos: [-6.5, 0.7, -26.2], color: warm, power: 1.7, radius: 0.2, group: 'canal', ...fix });
  for (const [i, [x, z]] of ([[-24.6, -39.0], [-9.0, -39.0], [2.5, -39.2], [-23.8, -26.0], [-38.4, -33.4]] as const).entries()) b.light({ id: 'cl' + i, pos: [x, 2.2, z], color: candle, power: 6, radius: 0.15, group: 'canal', ...fix });
  b.lamp('batten', -9.4, 5.3, -17.6, { id: 'ward1', power: 4.6, color: work, group: 'ward' }); b.lamp('batten', -9.4, 5.3, -21.6, { id: 'ward2', power: 3.2, color: work, group: 'ward' });
  // front of house
  for (const [i, x] of [-5, 5].entries()) { b.lamp('chandelier', x, 2.3, 25.2, { id: 'foy' + i, power: 6.5, group: 'front' }); b.lamp('chandelier', x, 6.6, 25.6, { id: 'sal' + i, power: 10, group: 'front' }); }
  for (const s of [-1, 1]) for (const [i, z] of [3.2, 8.4, 17.4].entries()) b.lamp('sconce', s * 11.95, B + 1.75, z, { id: `c${s}${i}`, yaw: s < 0 ? 90 : -90, power: 2.3, group: 'corridor' }); for (const [i, x] of [-6.4, 6.4].entries()) b.lamp('sconce', x, B + 1.75, 21.15, { id: 'cs' + i, yaw: 180, power: 2.4, group: 'corridor' });
  b.lamp('bulb', 11.6, 2.0, 24.6, { id: 'cloak', power: 3, group: 'front' }); b.lamp('fluoro', -11.2, 2.3, 26.4, { id: 'pant1', yaw: 90, power: 4, group: 'front' }); b.lamp('fluoro', -10.9, 5.2, 26.6, { id: 'serv1', yaw: 90, power: 4, group: 'front' }); b.lamp('sconce', 0.92, C + 1.7, 19.9, { id: 'pas', yaw: -90, power: 1.4, group: 'corridor' });
}
