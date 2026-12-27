/** THE CHECK-IN: every lamp and the reason it is on. Groups are what the wall switches and the breaker board control. */
import type { LevelBuilder } from '../../world/builder';
import type { V3 } from '../../core/mesh';
import { ROOF, GY, LIFT } from './shell';
import { AIR } from './plant';

const SODIUM: V3 = [1, 0.62, 0.28], COLD: V3 = [0.7, 0.86, 1], TUBE: V3 = [0.86, 0.97, 0.92], WARM: V3 = [1, 0.76, 0.46], CRT: V3 = [0.45, 0.62, 0.8];
/** Groups fed by the breaker board in the plant room. Control, tapes and the lift have their own supply. */
export const MAINS = ['corrN', 'corrW', 'corrS', 'lobby', 'pool', 'staff', 'wc', 'goods'];

export function light(b: LevelBuilder) {
  b.ambient = [0.003, 0.004, 0.006]; b.sky = [0.034, 0.034, 0.046];
  // the city: sodium haze from the west, neon from the north
  b.light({ id: 'city', type: 'sun', pos: [0, 0, 0], dir: [0.55, -0.35, 0.62], color: [0.72, 0.62, 0.62], power: 0.09, breakable: false });
  // roof
  b.lamp('cage', 20.9, ROOF + 2.3, 12.02, { id: 'roofdoor', yaw: 180, power: 9 });
  b.light({ id: 'neon', type: 'area', pos: [23, ROOF + 2.2, 0.75], dir: [0, 0.1, -1], size: [8, 1.2], color: [1, 0.16, 0.1], power: 5, breakable: false }); b.light({ id: 'neon2', type: 'area', pos: [23, ROOF + 1.4, 1.4], dir: [0, -0.4, 1], size: [8, 0.4], color: [1, 0.16, 0.1], power: 5, breakable: false });
  // staff room: tube over the card table, the vending machine
  b.lamp('fluoro', 29.9, 2.7, 4.8, { id: 'staff1', group: 'staff', yaw: 0, power: 8, color: [1, 0.95, 0.78] }); b.light({ id: 'vend', type: 'area', pos: [32.1, 1.2, 5.8], dir: [-1, 0, 0], size: [0.6, 1.2], color: [1, 0.55, 0.4], power: 2.2, breakable: false });
  b.lamp('fluoro', 28.2, 2.7, 8.4, { id: 'staff2', group: 'staff', yaw: 90, power: 5, color: TUBE });
  // the air handler: an inspection lamp somebody left on over the shaft
  b.lamp('bulb', AIR.x + 0.45, AIR.floor + 1.5, 4.5, { id: 'airlamp', power: 0.9, range: 5, color: WARM, po: { drop: 0.12 } });
  // plant room
  b.lamp('cage', 38.4, 2.7, 6.0, { id: 'plant1', power: 4, po: { ceiling: true } });
  // corridors: pools with dark between them
  b.lamp('fluoro', 14.6, 2.5, 11, { id: 'cn1', group: 'corrN', yaw: 90, power: 4, color: TUBE }); b.lamp('fluoro', 21.6, 2.5, 11, { id: 'cn2', group: 'corrN', yaw: 90, power: 4, color: TUBE }); b.lamp('fluoro', 28.6, 2.5, 11, { id: 'cn3', group: 'corrN', yaw: 90, power: 4, color: TUBE });
  b.lamp('fluoro', 11.2, 2.5, 17.4, { id: 'cw1', group: 'corrW', power: 4, color: TUBE });
  b.lamp('fluoro', 15.6, 2.5, 21, { id: 'cs1', group: 'corrS', yaw: 90, power: 4, color: TUBE }); b.lamp('fluoro', 28.2, 2.5, 21, { id: 'cs3', group: 'corrS', yaw: 90, power: 3.6, color: TUBE });
  b.lamp('exit', 29.9, 2.15, 11, { id: 'ex1', yaw: -90, breakable: true }); b.lamp('exit', 12.4, 2.15, 21, { id: 'ex2', yaw: 90 });
  // anteroom: the secretary's lamp nobody switched off
  b.lamp('banker', 12.95, 0.75, 5.75, { id: 'ante1', yaw: 90, power: 2.6 });
  // director: the desk lamp is off until someone needs it; a strip over the bottles
  b.lamp('banker', 3.35, 0.775, 3.75, { id: 'desk', yaw: -90, power: 2.8, on: false }); b.lamp('fluoro', 5.2, 3.2, 5, { id: 'suite1', group: 'suite', power: 9, color: WARM, on: false }); b.light({ id: 'bar', type: 'area', pos: [8.0, 1.22, 9.7], dir: [0, -0.6, -1], size: [0.9, 0.08], color: WARM, power: 1.1, breakable: true, hitR: 0.4 });
  // meeting room: the projector still running
  b.light({ id: 'proj', type: 'spot', pos: [22.62, 0.98, 4.74], dir: [-1, 0.09, 0], angle: 13, color: [0.9, 0.95, 1], power: 60, radius: 0.02, breakable: true, hitR: 0.22 }); b.lamp('fluoro', 19.4, 2.7, 4.7, { id: 'meet1', group: 'meet', yaw: 90, power: 9, on: false });
  // archive: reading lamp at the back
  b.lamp('desk', 8.82, 0.742, 20.75, { id: 'arch1', yaw: 180, power: 2.6 }); b.lamp('batten', 7.6, 2.7, 15.5, { id: 'arch2', group: 'arch', yaw: 0, power: 8, on: false });
  // washroom
  b.lamp('batten', 18.0, 2.5, 14.9, { id: 'wc1', group: 'wc', yaw: 0, power: 7, color: [0.9, 1, 0.94] });
  // tape room: cold and noisy
  b.lamp('batten', 22.4, 2.7, 14.3, { id: 'srv1', group: 'srv', yaw: 90, power: 6, color: COLD }); b.lamp('batten', 27.6, 2.7, 17.6, { id: 'srv2', group: 'srv', yaw: 90, power: 6, color: COLD });
  // lobby
  for (const [i, x, z, y] of [[1, 36.4, 13.09, 180], [2, 36.4, 18.49, 180], [3, 36.4, 13.71, 0], [4, 36.4, 19.11, 0]]) b.lamp('sconce', x, 1.9, z, { id: 'lob' + i, group: 'lobby', yaw: y, power: 3.2 });
  b.lamp('fluoro', 32.6, 3.6, 16, { id: 'lob5', group: 'lobby', yaw: 0, power: 9, color: WARM });
  // what the lit screen gives back to the table and the first chairs
  b.light({ id: 'screen', type: 'area', pos: [15.42, 1.65, 4.7], dir: [1, -0.22, 0], size: [1.5, 2.1], color: [0.86, 0.92, 1], power: 3.4, breakable: false, group: 'proj' });
  // archive: the reading lamp on the cabinets and the sign over the door show the rolling shelves
  b.lamp('exit', 9.9, 2.2, 15.9, { id: 'ex3', yaw: -90, breakable: true }); b.lamp('banker', 5.6, 1.32, 12.71, { id: 'arch3', yaw: 180, power: 2.6 });
  // typing pool: two tubes left on for the patrol, one desk lamp, the city
  b.lamp('fluoro', 9.8, 2.7, 23.6, { id: 'pool1', group: 'pool', yaw: 90, power: 7, color: TUBE }); b.lamp('fluoro', 19.4, 2.7, 28.6, { id: 'pool2', group: 'pool', yaw: 90, power: 7, color: TUBE }); b.lamp('desk', 5.42, 0.742, 29.96, { id: 'pool3', yaw: 0, power: 2.4 });
  for (const [i, x, z, dx, dz, w] of [[1, 5.6, 32.5, 0, -1, 6], [2, 15.4, 32.5, 0, -1, 7], [3, 0.5, 27.4, 1, 0, 7]]) b.light({ id: 'cityS' + i, type: 'area', pos: [x, 1.65, z], dir: [dx, -0.25, dz], size: [w, 1.2], color: [0.75, 0.62, 0.72], power: 1.7, breakable: false, group: 'cityS' });
  // the same city through the north and west windows: enough to see shapes by
  for (const [i, x, z, dx, dz, w, q] of [[1, 5.4, 0.5, 0, 1, 7, 3.4], [2, 0.5, 4.2, 1, 0, 5, 2.4], [3, 12.6, 0.5, 0, 1, 2.4, 1.3], [4, 19.7, 0.5, 0, 1, 6, 3.0]]) b.light({ id: 'cityN' + i, type: 'area', pos: [x, 1.65, z], dir: [dx, -0.25, dz], size: [w, 1.2], color: [0.72, 0.62, 0.74], power: q, breakable: false, group: 'cityN' });
  // light that comes up through the grilles into the ducts; it goes out with the room below. Faint: a man under the grille must not see who lies on it (tools/grilles.ts measures it: the place should count as about 0.2)
  for (const [g, x, z, q] of [['staff', 29.6, 3.6, 0.02], ['corrN', 26.1, 11, 0.007], ['srv', 21.4, 13.6, 0.02], ['wc', 17.2, 13.6, 0.007], ['corrW', 11.2, 13.6, 0.02], ['corrS', 26.1, 21, 0.008], ['cityN', 3, 13.6, 0.02], ['cityN', 28.4, 23.6, 0.028]] as const) b.light({ id: `leak_${x}_${z}`, type: 'area', pos: [x, 2.98, z], dir: [0, 1, 0], size: [0.5, 0.5], color: TUBE, power: q, breakable: false, group: g, fixture: { prop: 'slat_light', pos: [x, 2.98, z], yaw: 0, o: { n: 8 } } }); // the slats' own pattern on the duct's ceiling, so that he sees from afar where one can look down
  // control room: the picture wall and one lamp
  b.light({ id: 'mon', type: 'area', pos: [24.75, 1.5, 25.4], dir: [1, 0, 0], size: [1.1, 2.2], color: CRT, power: 3.2, breakable: false }); b.lamp('desk', 30.83, 0.742, 23.05, { id: 'ctl1', group: 'ctl', yaw: 180, power: 2.4 }); b.lamp('fluoro', 29.4, 2.7, 26.4, { id: 'ctl2', group: 'ctl', power: 8, on: false });
  // store and goods lobby
  b.lamp('exit', 24.1, 2.25, 31.2, { id: 'ex4', yaw: 90, power: 2.4, breakable: true }); // enough to find the telephone by
  b.lamp('bulb', 28.4, 2.7, 31.2, { id: 'store1', group: 'store', power: 4, on: false }); b.lamp('cage', 36.2, 2.62, 29.68, { id: 'goods1', group: 'goods', yaw: 180, power: 5 });
  // battery lamps: come on when the breakers go
  for (const [i, x, y, z, w] of [[1, 20, 2.1, 10.02, 0], [2, 12.18, 2.1, 19, -90], [3, 21, 2.1, 20.02, 0], [4, 30.29, 2.6, 18.6, 90], [5, 23.78, 2.2, 28.5, -90]]) b.lamp('emergency', x, y, z, { id: 'em' + i, group: 'emerg', yaw: w, power: 2.0, on: false, breakable: false });
  // lift cars
  for (const y of [0, GY]) b.lamp('fluoro', (LIFT.x0 + LIFT.x1) / 2, y + 2.4, 31.3, { id: y ? 'carG' : 'car', group: y ? 'carG' : 'car', yaw: 90, power: 6, color: TUBE, on: false });
  // garage
  for (const [i, x, z, on] of [[1, 13.2, 19.6, 1], [2, 19.8, 21.6, 0], [3, 26.3, 19.6, 1], [4, 33.6, 27.8, 1], [5, 33.4, 18.4, 0]]) b.lamp('batten', x, GY + 2.88, z, { id: 'gar' + i, yaw: 90, power: 7, color: [0.92, 1, 0.8], on: !!on });
  b.lamp('bulb', 6.4, GY + 2.15, 22.2, { id: 'booth', power: 3.6, po: { drop: 0.2 } }); b.lamp('cage', 2.6, GY + 3.4, 16.05, { id: 'ramp1', yaw: 0, power: 8, color: SODIUM });
  b.light({ id: 'street', type: 'point', pos: [-11.5, GY + 7, 18], color: SODIUM, power: 14, breakable: false });
}
