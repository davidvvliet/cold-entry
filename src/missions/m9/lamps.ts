/** Lamps. Sodium on the open decks, tubes in the rooms, cages below. The flare is a group of its own that goes out with its valve; its gusts are a layer of their own. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { A, B, C, D, FLAME, H, K, S, U } from './plan';
import { HELILAMPS, WASH, WASHY } from './steel';

export function lamps(b: LevelBuilder) {
  const na: V3 = [1, 0.62, 0.24], cold: V3 = [0.86, 0.97, 1], warm: V3 = [1, 0.78, 0.5];
  const cage = (id: string, x: number, y: number, z: number, power: number, group: string, color = warm) => b.lamp('cage', x, y, z, { id, power, group, color, po: { ceiling: true } }), bat = (id: string, x: number, y: number, z: number, yaw: number, power: number, group: string, color = cold) => b.lamp('batten', x, y, z, { id, yaw, power, group, color }), tube = (id: string, x: number, y: number, z: number, yaw: number, power: number, group: string, color = cold) => b.lamp('fluoro', x, y, z, { id, yaw, power, group, color });
  const flood = (id: string, x: number, y: number, z: number, yaw: number, power: number, group: string, color = na, angle = 56) => b.lamp('flood', x, y, z, { id, yaw, power, group, color, angle });
  // under the hull
  cage('s1', 8, 10.4, 20, 5, 'spider', na); cage('s2', 20, 10.4, 8, 5, 'spider', na); cage('s3', 31, 10.4, 8.2, 3.6, 'spider', na); cage('s4', 1.6, 10.4, 14, 4.2, 'spider', na); cage('s5', 3, 10.4, 7.7, 2.6, 'spider', na);
  // machine deck
  bat('moon1', 9.2, 17.6, 14, 90, 7, 'moon'); bat('moon2', 18.8, 17.6, 14, 90, 7, 'moon'); cage('moon3', 14, 13.4, 19.6, 2.6, 'moon'); bat('shake1', 11, 14.6, 4, 90, 4.4, 'shake'); bat('shake2', 17, 14.6, 4, 90, 4.4, 'shake'); bat('pits1', 25, 14.6, 6, 0, 4.2, 'pits'); bat('pits2', 30, 14.6, 6, 0, 4.2, 'pits'); bat('pump1', 24.6, 14.6, 16, 90, 4.4, 'pump'); bat('pump2', 30, 14.6, 16, 90, 4.4, 'pump'); bat('fan1', 35.6, 14.6, 4.6, 0, 3.8, 'fan'); bat('gen1', 36, 14.6, 13, 0, 4.4, 'gen'); bat('gen2', 36, 14.6, 17.6, 0, 4.4, 'gen');
  for (const [i, x] of [6, 13, 20.5, 29, 36].entries()) cage('cora' + i, x, 13.9, 21.9, i === 2 ? 1.6 : 2.8, 'cora'); cage('store', 5.8, 13.9, 16.6, 1.4, 'store'); cage('wst', 2.1, 17.9, 14.6, 3, 'wst'); 
  // quarters
  for (const [i, z] of [5, 12, 18.6].entries()) tube('corb' + i, 31, 17.9, z, 90, [3.2, 2.2, 2.1][i], 'corb', [1, 0.93, 0.78]); tube('mess1', 33.8, 17.9, 14, 0, 3, 'mess', [1, 0.93, 0.78]); tube('mess2', 37.2, 17.9, 14, 0, 3, 'mess', [1, 0.93, 0.78]); tube('gal1', 35.4, 17.9, 19.7, 0, 3.4, 'galley'); cage('dry1', 28.6, 17.9, 18.3, 1.8, 'dry'); b.lamp('desk', 29.7, B + 0.742, 3.2, { id: 'cab1', yaw: -90, power: 1.6, group: 'cabin' }); cage('qst1', 28, 22.6, 11.4, 2.4, 'qst');
  b.light({ id: 'film', pos: [35.4, B + 1.5, 2.9], color: [0.72, 0.85, 1], power: 2.4, radius: 0.5, group: 'film', breakable: false }); b.lamp('exit', 38.76, 17.7, 6.3, { id: 'cinex', yaw: -90, power: 0.4, group: 'cinex' });
  // control and radio room
  tube('ctrl1', 30, 22.6, 5.6, 90, 2.2, 'ctrl', [1, 0.93, 0.78]); tube('ctrl2', 34.4, 22.6, 5.6, 90, 2.8, 'ctrl', [1, 0.93, 0.78]); b.lamp('desk', 36.62, C + 0.757, 12.62, { id: 'rad1', yaw: 180, power: 2, group: 'radio' }); tube('rad2', 32, 22.6, 12.4, 0, 2.4, 'radio', [1, 0.93, 0.78]);
  // decks in the open: sodium
  flood('b1', 3.5, 17.6, 14.2, 90, 16, 'deckw'); flood('b2', 7, 18.2, 3.5, 200, 15, 'deckn'); flood('b3', 20, 18.4, 21.1, 0, 20, 'decks'); flood('b4', 9, 18.4, 21.1, 0, 18, 'decks'); flood('b5', 26.9, 18.6, 12, -90, 14, 'alley'); flood('b6', 39.1, 18, 12, 90, 16, 'boat'); flood('b7', 34, 18, 22.1, 0, 14, 'decks'); flood('b8', 22, 18.2, 6.9, 150, 13, 'deckn');
  for (const [i, [x, z, yaw]] of WASH.entries()) flood('ws' + i, x, WASHY, z, yaw, 15, 'side', i % 2 ? cold : na, 62);
  flood('d1', 7.3, 22.2, 14, 90, 22, 'drill'); flood('d2', 20.7, 22.2, 18, -90, 20, 'drill'); cage('dog1', 22.8, 21.6, 9.6, 1.6, 'dog'); cage('terr1', 30.5, 22.2, 15.9, 0.9, 'terr', na); b.lamp('cage', 33, 22.2, 15.62, { id: 'terr2', yaw: 0, power: 3, group: 'terr', color: na, po: {} });
  // small ones on the ways between the decks: foot of the stair to the drill floor, pipe deck at the rail (whoever stands there is seen from the stair), stair to the terrace
  b.lamp('cage', 22.86, B + 1.5, 18.75, { id: 'st1', yaw: -90, power: 0.8, group: 'stairs', color: warm, po: {} }); b.lamp('cage', 25.7, 18.0, 29.7, { id: 'st2', yaw: 180, power: 2.6, group: 'stairs', color: na, po: {} }); b.lamp('cage', 26.9, 19.4, 19.7, { id: 'st3', yaw: -90, power: 1, group: 'stairs', color: warm, po: {} });
  // up the derrick: a lamp on every other girt, aircraft red at the crown
  for (const [i, y] of [24, 29.5, 34, 41, 47].entries()) { const s = i % 2 ? 1 : -1; b.lamp('cage', 14 + s * (5 - (y - D) * 0.1114 - 0.1), y, 14 + (i % 2 ? 1.6 : -1.2), { id: 'dk' + i, yaw: s > 0 ? -90 : 90, power: 5, group: 'derrick', color: [1, 0.9, 0.72] }); } b.lamp('cage', 12, K + 2.6, 16.9, { id: 'mb', yaw: 0, power: 2.6, group: 'derrick', color: warm }); b.light({ id: 'crown', pos: [14, 56.6, 14], color: [1, 0.12, 0.06], power: 4, group: 'crown', breakable: false });
  // rim of the helideck
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.light({ id: 'h' + i, pos: [34 + Math.cos(a) * 7.6, H + 0.12, 4 + Math.sin(a) * 7.6], color: i % 2 ? [1, 0.7, 0.2] : [0.3, 0.5, 1], power: 0.5, group: 'heli', breakable: false }); }
  for (const [i, [x, z]] of HELILAMPS.entries()) { const l = Math.hypot(34 - x, 4 - z); b.light({ id: 'hf' + i, type: 'spot', pos: [x + (34 - x) / l * 0.12, H + 0.15, z + (4 - z) / l * 0.12], dir: [(34 - x) / l, -0.03, (4 - z) / l], angle: 52, color: [0.86, 0.94, 1], power: 15, range: 20, radius: 0.08, group: 'heli', breakable: false }); }
  b.light({ id: 'sockl', type: 'spot', pos: [33.6, 23.3, 14.4], dir: [0, 1, 0.14], angle: 40, color: [1, 0.95, 0.85], power: 9, range: 8, radius: 0.08, group: 'sock', breakable: false });
  // ducts: what falls in through the grilles
  const leak = (x: number, y: number, z: number, p: number, c: V3 = cold) => b.light({ pos: [x, y, z], color: c, power: p, radius: 0.1, breakable: false, group: 'leak', range: 5 }); leak(36.9, A + 0.6, 8.1, 0.2); leak(34, A + 0.6, 9.5, 0.2); leak(35.6, U + 0.15, 6, 0.16); leak(35, U + 0.15, 14, 0.24, warm); leak(31, C - 0.4, 5.4, 0.24, warm); leak(28.6, U + 0.15, 19.4, 0.16); leak(37.1, S + 0.6, 8.1, 0.12, na);
  // the flare: steady share, and gusts in a layer of their own (weather.ts moves it)
  b.light({ id: 'flare', pos: FLAME, color: [1, 0.5, 0.16], power: 95, radius: 1.2, group: 'flare', breakable: false, range: 90 }); b.light({ id: 'gust', pos: [FLAME[0], FLAME[1] + 1, FLAME[2]], color: [1, 0.5, 0.16], power: 90, radius: 1.2, breakable: false, flash: true, range: 90 });
  b.light({ id: 'sky', type: 'sun', pos: [0, 0, 0], dir: [0.5, -0.8, 0.3], color: [0.45, 0.55, 0.8], power: 0.05, breakable: false, group: 'sky' });
}
