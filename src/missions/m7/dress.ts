/** Furniture of the tower. First what the play needs, then what makes it a place where people work. */
import type { LevelBuilder } from '../../world/builder';
import { props } from '../../props/index';
import { SET, SET_YAW, BAY, CAMS, CHECK, CLOCKS, P, R, S, T, TAPE, TIMER, VTR, ring, ROPE } from './plan';
import { seams } from './seams';

export function dress(b: LevelBuilder) {
  seams(b);
  const p = (n: string, x: number, y: number, z: number, yaw = 0, o?: Record<string, unknown>) => { if (props[n]) b.prop(n, x, y, z, yaw, o); else console.warn('no prop', n); };
  // ---- cameras, clocks, key boxes
  for (const c of CAMS) { const yaw = Math.atan2(c.at[0] - c.pos[0], c.at[2] - c.pos[2]) * 180 / Math.PI; p('m7_cctv', c.pos[0], c.pos[1], c.pos[2], yaw, { tilt: Math.atan2(c.pos[1] - c.at[1], Math.hypot(c.at[0] - c.pos[0], c.at[2] - c.pos[2])), h: (c.id < 4 ? T : S) + 2.6 - c.pos[1] }); if (c.key) { const [x, y, z] = c.key, w = Math.abs(z) > 6.1 ? (z < 0 ? 0 : 180) : x < 0 ? 90 : -90; p('m7_key', c.id === 4 ? -4.23 : x < -6 ? -6.24 : x, y, w === 0 ? -6.24 : w === 180 ? 6.24 : z, w); } }
  for (const [x, y, z, w] of CLOCKS) p('m7_clock', x, y, z, w);
  // ---- lifts, hydrants, telephone
  for (const y of [T, S]) { p('m7_lift', 2.0, y, -3.41, 180, { floor: y ? 3 : 2 }); p('fire_hose', -3.51, y + 0.85, -1.4, -90); }
  p('payphone', -1.15, S + 1.0, -3.36, 180);
  // ---- apparatus room
  for (const [x, y, z] of VTR) p('m7_vtr', x, y, z, -90); p('m7_bay', BAY[0] - 0.03, BAY[1], BAY[2], 90); p('m7_check', 6.46, CHECK[1], CHECK[2], 90); p('m7_timer', TIMER[0] - 0.05, TIMER[1], TIMER[2], 90); p('m7_monitors', 10.1, T, -6.22, 0);
  p('desk', 9.3, T, 4.11, 180, { style: 'metal', w: 1.7 }); p('office_chair', 9.3, T, 3.5, 0, { nocol: true }); for (const z of [-0.2, 0.55, 1.3]) p('server_rack', 12.4, T, z, -90, { on: true });
  // ---- transmitter hall
  p('crate', -0.22, T, -6.82, 0, { w: 0.82, h: 1.4, d: 0.7 }); // spare valves; the step under the grille
  p('m7_tx', 2.2, T, -10.55, 0, { on: true }); p('m7_tx', -3.4, T, -10.55, 0, { on: false }); p('m7_valve', 2.2, T, -11.05, 180); p('m7_exciter', -3.4, T, -11.02, 180); p('m7_console', -7.0, T, -9.2, 90, { n: 3, big: false }); p('m7_tapes', 6.9, T, -6.75, 180, { seed: 4 }); p('transformer', 5.4, T, -11.5, 20);
  // ---- archive and its cage
  for (const [x, z, w] of [[-5.98, 8.2, 90], [-5.98, 9.25, 90], [-5.98, 10.3, 90], [-3.6, 9.0, 180], [-2.6, 9.0, 180], [-3.6, 9.4, 0], [-2.6, 9.4, 0], [1.0, 9.0, 180], [2.0, 9.0, 180], [1.0, 9.4, 0], [2.0, 9.4, 0], [-2.4, 11.4, 180], [-1.4, 11.4, 180], [1.0, 11.4, 180], [2.0, 11.4, 180]] as const) p('m7_tapes', x, T, z, w);
  for (const z of [6.68]) for (const x of [6.1, 8.45]) p('m7_tapes', x, T, z, 0); for (const z of [7.4, 8.45, 9.5]) p('m7_tapes', 8.8, T, z, -90); p('desk', TAPE[0] - 0.6, T, 10.72, 180, { style: 'metal', w: 1.4 });
  // what he turns and takes is hung in, not built in: the baked light stays as it is
  b.dynProp('cooling', 'm7_handwheel', 2.2, T + 0.35, -11.41, 180, undefined, false); b.dynProp('crystal', 'm7_crystal', -3.44, T + 1.078, -11.0665, 180, undefined, false); b.dynProp('pin', 'm7_pin', TIMER[0] + 0.0415, TIMER[1] - 0.003, TIMER[2], 90, undefined, false);
  b.dynProp('cassette', 'm7_cassette', TAPE[0], 0.77, 10.72, 15, undefined, false);
  p('mop_bucket', 4.05, T, 7.4, 20); p('steel_shelving', 3.4, T, 7.55, 180, { w: 0.8 });
  // ---- plant
  p('switchgear', -9.0, T, -5.9, 0, { n: 3, on: true }); p('duct_run', -7.4, T + 1.5, -2.0, 0, { l: 3, s: 1.1 }); p('crate', -7.15, T, -2.0, 90, { w: 1.1, h: 1.45, d: 0.9 }); p('generator', -10.9, T, 1.2, 80, { on: false }); p('fan_large', -12.32, T + 1.4, -5.1, 67.5);
  // ---- corridors: what stands about
  p('m7_trolley', 5.86, T, -1.1, 90); p('m7_trolley', -4.62, T, 1.15, 90, { seed: 9 }); p('m7_flats', 1.0, S, 6.24, 180); p('m7_rail', 5.62, S, -0.9, 90); p('filing_cabinet', 5.9, S, 3.4, -90, { n: 2, drawers: 3 }); p('visitor_chair', -5.95, S, 1.0, 90); p('visitor_chair', -5.95, S, 1.65, 90);
  // ---- booth, lobby, guardroom
  p('m7_console', 0, S, -12.58, 0, { n: 6 }); p('office_chair', 0, S, -11.72, 180, { nocol: true }); p('m7_coffee', 2.93, S, -9.5, -90); p('filing_cabinet', -2.9, S, -11.2, 90, { n: 2 }); p('lockers', -10.6, S, -6.75, 180, { n: 5 }); p('bunk_bed', -6.2, S, -11.0, 90); p('mess_table_set', -8.6, S, -8.2, 90); p('armchair', -7.87, S, -9.78, 75); p('gun_rack', -5.95, S, -6.62, 180);
  p('coffee_table', 9.9, S, -8.15, 90, { dressed: true }); p('sofa', 8.8, S, -8.1, 90, { seats: 2 }); p('armchair', 7.2, S, -10.6, 20); p('potted_plant', 5.0, S, -9.6, 0, { kind: 'rubber' });
  // ---- make-up, control room, studio
  p('m7_mirror', 8.0, S, -0.72, 180); p('m7_mirror', 9.6, S, -0.72, 180); p('office_chair', 8.0, S, -1.6, 0, { nocol: true }); p('steel_shelving', 10.2, S, -6.02, 0); p('m7_rail', 11.6, S, -3.6, 60);
  p('control_desk', 8.6, S, 5.22, 180, { w: 2.8, on: true }); p('office_chair', 8.4, S, 4.42, 0, { nocol: true }); p('m7_console', 12.4, S, 2.0, -90, { n: 2, big: false }); p('office_chair', 11.55, S, 2.0, 90, { nocol: true }); p('server_rack', 7.2, S, -0.1, 0, { on: true });
  p('m7_riser', -2.4, S, 11.55, 0); p('m7_desk', -2.4, S, 11.12, 180); for (const x of [-2.95, -1.85]) p('exec_chair', x, S + 0.0, 12.02, 180, { nocol: true }); for (const x of [-5.0, 0.2]) p('m7_flag', x, S, 12.1, 0); p('m7_camera', -2.4, S, 8.0, 0, { n: 1, live: true }); p('m7_camera', 1.15, S, 8.8, -40, { n: 2 }); p('m7_camera', -6.4, S, 9.2, 45, { n: 3 }); p('m7_boom', 0.9, S, 11.4, -100); p('m7_flats', 6.4, S, 7.0, 0); p('crate_stack', 9.8, S, 8.0, 15);
  // ---- the general, washroom
  p('exec_desk', -12.1, S, -4.0, 90, { dressed: true, on: false }); p('exec_chair', -11.3, S, -4.0, 180 + 90, { nocol: true }); p('sofa', -8.4, S, 1.0, 180, { seats: 2 }); p('m7_flag', -11.2, S, -5.6, 0); p('bookshelf', -8.2, S, -6.06, 0); p('bookshelf', -7.25, S, -6.06, 0);
  p('cubicle', -10.3, S, 5.4, 180, { n: 2, open: [0.2, 0.8] }); p('basin', -8.6, S, 1.95, 0, { n: 2 }); b.detail.box('bathroom_tile_green', [1.7, 1.02, 0.26], [-8.6, S + 0.51, 1.825], { tess: 1 }); b.detail.box('marble_wall', [1.74, 0.03, 0.28], [-8.6, S + 1.035, 1.835], { bevel: 0.006 }); b.clipBox([1.7, 1.04, 0.26], [-8.6, S + 0.52, 1.825], 0, { surface: 'stone' }); /* tiled casing the pipes run in, the basins hang on it */ p('radiator', -7.6, S, 6.2, 180); p('waste_bin', -6.8, S, 2.1); p('steel_shelving', -7.6, S, 3.1, 0, { h: 1.0, w: 0.9 });
  // ---- restaurant: chairs on the tables, benches between, bar in the north-west
  for (let k = 0; k < 24; k++) { if (k >= 10.5 && k <= 14) continue; const [x, z] = ring(k + 0.5, 12.1), yaw = 90 - (k + 0.5) * 15; if (k % 2) p('m7_table', x, R, z, yaw, { seed: k }); else p('m7_bench', x, R, z, yaw + 90); }
  p('m7_set', SET[0], SET[1], SET[2], SET_YAW); p('m7_bar', -6.2, R, -5.35, 180, { w: 3.8 }); p('m7_bottles', -6.3, R, -3.72, 180); p('kitchenette', -7.7, R, -0.6, 90); p('stove', -7.6, R, 1.6, 90, { on: false }); p('crate_stack', -5.1, R, 2.6, 0);
  // ---- roof
  { const a = Math.atan2(ROPE[0], ROPE[2]) * 180 / Math.PI; p('m7_davit', ROPE[0] - 0.55 * Math.sin(a * Math.PI / 180), P, ROPE[2] - 0.55 * Math.cos(a * Math.PI / 180), a); } p('m7_mast', 0, P + 2.9, 0); p('satellite_dish', -8.6, P, -6.4, 215); p('satellite_dish', 7.4, P, -8.2, 140); p('satellite_dish', 6.4, P, 8.4, 40); p('generator', -7.2, P, 6.6, 40, { on: true }); p('crate', -5.2, P, 0.6, 90); p('winch', 9.6, P, 3.2, 90);
}
