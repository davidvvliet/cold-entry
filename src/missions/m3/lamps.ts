/** Light plan. Groups: `mains` dies with the board, `red` is the battery circuit, `police` and `candles` never go out. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { F, B, ROOF, FLUE } from './house';

export function lamps(b: LevelBuilder) {
  const m = { group: 'mains' }, warm: V3 = [1, 0.75, 0.46];
  // ---- hall and stair: tall, brown, half its lamps dead
  b.lamp('sconce', 12.02, 1.95, 13.6, { id: 'hall1', yaw: 90, power: 3.6, ...m }); b.lamp('sconce', 18.98, 1.95, 16.2, { id: 'hall2', yaw: -90, power: 3.6, ...m });
  b.lamp('sconce', 15.5, F + 1.75, 9.02, { id: 'land1', yaw: 0, power: 3.4, ...m }); b.lamp('sconce', 18.98, F + 1.75, 19.6, { id: 'land2', yaw: -90, power: 2.6, ...m });
  b.light({ id: 'well', pos: [15.5, ROOF - 0.35, 15.4], color: warm, power: 1.6, radius: 0.5, range: 9, breakable: false, fixture: { prop: 'm3_skyglow', pos: [15.5, ROOF, 15.4], yaw: 0 }, ...m });
  b.lamp('batten', 24.2, 2.8, 11.9, { id: 'chan1', power: 5, color: [0.85, 1, 0.9], ...m });
  b.lamp('fluoro', 21.6, 2.8, 8.4, { id: 'visa1', power: 6, ...m });
  // ---- telex room: one hard pool on the table, a cold tube at the far end
  b.lamp('batten', 25.6, 2.8, 19.2, { id: 'telex2', yaw: 90, power: 4.5, color: [0.82, 0.98, 1], ...m });
  b.light({ id: 'telex1', type: 'spot', pos: [23.75, 1.13, 15.6], dir: [-0.75, -1, 0], angle: 76, color: warm, power: 3.2, radius: 0.05, hitR: 0.25, fixture: { prop: 'lamp_desk', pos: [23.95, 0.74, 15.6], yaw: -90 }, ...m });
  // ---- ballroom: everything hangs on the chandelier
  b.lamp('chandelier', 4.6, 7.3, 14.6, { id: 'chandelier', power: 17, radius: 0.5, pos: [4.6, 5.35, 14.6], po: { drop: 1.0, k: 1.35 }, hitR: 0.6, ...m });
  b.lamp('sconce', 11.58, F + 1.75, 17.8, { id: 'gal1', yaw: -90, power: 2.6, ...m });
  // ---- study
  b.lamp('banker', 25.2, F + 0.772, 17.0, { id: 'study1', power: 3.4, ...m }); b.lamp('table', 20.95, F + 0.842, 14.0, { id: 'study2', power: 3.4, ...m });
  b.light({ id: 'fire', pos: [23.8, F + 0.42, 14.05], color: [1, 0.45, 0.16], power: 2.4, radius: 0.18, breakable: false, group: 'candles' });
  b.lamp('bulb', 28.5, 7.0, 19.2, { id: 'wash1', power: 3.4, color: [1, 0.86, 0.66], ...m });
  b.lamp('sconce', 21.6, F + 1.75, 9.02, { id: 'corr1', yaw: 0, power: 3.2, ...m });
  b.lamp('table', 8.55, F + 0.6, 1.98, { id: 'bed1', power: 6.5, ...m }); b.lamp('bulb', 16.6, 7.1, 4.6, { id: 'linen1', power: 2.2, ...m });
  // ---- back of house
  b.lamp('bulb', 16, 2.8, 4.8, { id: 'pantry1', power: 4.5, ...m }); b.lamp('sconce', 9.4, 1.9, 1.22, { id: 'dine1', yaw: 0, power: 4.2, ...m });
  const cage = (id: string, x: number, y: number, z: number, p: number) => b.lamp('cage', x, y, z, { id, power: p, po: { ceiling: true }, ...m });
  cage('stair1', 28.1, 1.88, 5.3, 2.6); cage('stair2', 28.1, 7.1, 7.6, 3.4); cage('below1', 24.2, -1.0, 9.6, 2.8); cage('boiler1', 24.4, -0.8, 6.0, 3.4);
  b.light({ id: 'kitchen1', pos: [16, -1.62, 5.4], color: [1, 0.8, 0.52], power: 6, radius: 0.1, hitR: 0.3, fixture: { prop: 'pendant_industrial', pos: [16, -0.8, 5.4], yaw: 0, o: { drop: 0.4 } }, ...m });
  // ---- what six days without a caretaker looks like
  /** foot: where the candle stands. The finished one is 21 cm tall, and a light at `y` would burn inside its wax and throw a round shadow on the ceiling: in the realistic look it burns in the flame. */
  const candle = (x: number, y: number, z: number, p: number, foot?: number) => b.light({ pos: [x, y, z], color: [1, 0.55, 0.22], power: p, radius: 0.05, breakable: false, group: 'candles', realAt: foot === undefined ? undefined : [x, foot + 0.236, z, 0.03] });
  candle(7.4, 1.36, 4.4, 2.4); candle(28.2, 0.36, 13.9, 0.8, 0.3); candle(1.3, 0.34, 17.0, 0.9, 0.3); candle(26.7, F + 1.18, 18.1, 0.9, F + 1.02); candle(26.95, 0.16, 18.75, 0.6, 0); candle(13.2, 0.36, 19.2, 0.9, 0.3); candle(14.2, B + 1.02, 3.0, 0.8, B + 0.9);
  // ---- outside. Two police masts across the road throw the window shapes; the moon and the sky do the roof
  const flood = (id: string, x: number, y: number, z: number, to: V3, power: number, angle: number, group = 'police', real = 1) => b.light({ id, real, type: 'spot', pos: [x, y, z], dir: [to[0] - x, to[1] - y, to[2] - z], angle, color: [0.82, 0.92, 1], power, radius: 0.16, range: 60, breakable: false, group });
  flood('mast1', 9.5, 8.2, 33.6, [5, 1.2, 14], 250, 24, 'police', 0.75); flood('mast2', 21.0, 8.4, 33.6, [23.5, 4.6, 16], 210, 26, 'police', 0.75);
  // the second head of the west mast stands on the front door: police light the way out first, and porch and balcony throw their own shadow. One head on each mast spills down on the street, tilted so that the terrace behind it gets no hot spot
  flood('door', 9.7, 8.2, 33.6, [15.5, 1.6, 22], 150, 14, 'police', 0.75);
  for (const [i, x] of [9.5, 21].entries()) flood('spill' + i, x, 8.1, 33.6, [x, 0, 30.3], 30, 38, 'police', 0.75);
  flood('white', 15.5, 2.6, 31, [15.5, 1.4, 14], 520, 18, 'white').on = false;
  b.light({ id: 'moon', type: 'sun', pos: [0, 0, 0], dir: [0.45, -0.8, 0.42], color: [0.5, 0.62, 0.9], power: 0.09, breakable: false, group: 'police' });
  // the helicopter's lamp: an animated layer that comes and goes with it
  b.light({ id: 'heli', type: 'sun', pos: [0, 0, 0], dir: [-0.35, -0.42, -0.84], color: [0.9, 0.95, 1], power: 1.1, breakable: false, flash: true });
  // blue lamps on the cars share the flash layer; siege.ts pulses it
  for (const [i, x] of [6, 25].entries()) b.light({ id: 'blue' + i, type: 'spot', pos: [x, 2.1, 29.5], dir: [i ? -0.2 : 0.3, 0.72, -0.7], angle: 75, color: [1, 1, 1], power: 26, radius: 0.1, range: 40, breakable: false, flash: true });
  flood('up1', 9, 0.6, 27, [10, 9.8, 21.6], 60, 44, 'police', 0.35); flood('up2', 22, 0.6, 27, [21, 9.8, 21.6], 60, 44, 'police', 0.35);
  // stray light in the ways nobody was meant to use
  const leak = (x: number, y: number, z: number, p: number, c: V3 = [0.5, 0.62, 0.85]) => b.light({ pos: [x, y, z], color: c, power: p, radius: 0.1, breakable: false, group: 'leak', range: 5 });
  leak(16.65, 8.75, 6.65, 0.7); /* slipped slates: one more over each arm of the loft */ leak(8.2, 8.35, 6.65, 0.35); leak(10.42, 8.35, 17.6, 0.35); leak(FLUE.high, 9.95, 4.2, 0.9); leak(FLUE.high, 7.0, FLUE.z, 0.5); leak(FLUE.low, 4.6, FLUE.z, 0.3); leak(FLUE.low - 0.1, 1.65, 3.85, 0.1, [0.9, 0.6, 0.35]); /* the air brick of the visa office */ leak(FLUE.low, -2.4, 3.9, 0.12, [0.9, 0.5, 0.25]); /* round the ash door */ leak(24.2, DUCT_Y, FLUE.z, 0.14); leak(16.7, 1.4, 0.3, 0.12); leak(23, 6.4, 12, 0.22, [1, 0.6, 0.35]); /* the coal grating over the larder */ leak(10.6, B + 2.3, 1.7, 0.3);
  // night sky between the piers of the flue's mouth: a pale line down the wall with the irons; and the moon once more on the stack alone, so that its west edge stands out from the roof
  b.light({ id: 'mouth', type: 'spot', pos: [FLUE.high - 0.36, FLUE.top + 0.12, FLUE.z - 0.3], dir: [0.17, -1, 0.05], angle: 9, color: [0.55, 0.68, 0.95], power: 7, radius: 0.04, range: 9, breakable: false, group: 'leak' });
  b.light({ id: 'edge', type: 'spot', pos: [15.5, 19.5, -5.5], dir: [9.9, -9.2, 9.1], angle: 9, color: [0.5, 0.62, 0.9], power: 140, radius: 0.1, range: 26, breakable: false, group: 'police' });
  // ---- battery circuit
  const red = (id: string, x: number, y: number, z: number, yaw: number, p = 3) => b.lamp('emergency', x, y, z, { id, yaw, power: p, on: false, group: 'red', po: { uk: true } });
  red('r_hall', 12.02, 3.1, 16.8, 90, 4.5); red('r_land', 17.2, F + 2.1, 9.02, 0, 3.6); red('r_gal', 18.98, F + 1.9, 15.2, -90, 2.8); red('r_chan', 20.42, 2.2, 11.4, 90, 2.4); red('r_visa', 26.18, 2.2, 8.6, -90, 2.4);
  red('r_telex', 27.18, 2.1, 15.7, -90, 3.4); red('r_ball', 0.02, 3.6, 12.6, 90, 6.5); red('r_ballg', 11.58, F + 2.0, 11.0, -90, 3); red('r_study', 20.42, F + 2.15, 20.65, 90, 3.6); red('r_corr', 23.2, F + 2.1, 9.02, 0, 2.6);
  red('r_dine', 2.02, 2.3, 5.5, 90, 3); /* beside the portrait over the fireplace */ red('r_pant', 18.38, 2.1, 5.0, -90, 2); red('r_stair', 29.58, 1.4, 8.0, -90, 2.4); red('r_stairb', 29.58, B + 2.3, 9.9, -90, 2); red('r_stairt', 29.58, F + 2, 9.9, -90, 2.2); red('r_kit', 13.02, B + 2.2, 7.4, 90, 3.6); red('r_below', 21, B + 2.1, 10.48, 180, 2); red('r_boil', 20.02, B + 2.2, 6.6, 90, 2.8); red('r_bed', 14.38, F + 2.1, 3.0, -90, 2.4);
}
const DUCT_Y = 3.7;
