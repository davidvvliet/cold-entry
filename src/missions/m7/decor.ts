/**
 * What makes it a house of 1969 in which people have worked for twenty years: lettering at the doors, posters, plants, ashtrays, boxes that nobody put away.
 * Everything here is set dressing. What the play needs stands in dress.ts.
 */
import type { LevelBuilder } from '../../world/builder';
import { props } from '../../props/index';
import { C0, C1, P, R, S, T, ring } from './plan';

export function decor(b: LevelBuilder) {
  const p = (n: string, x: number, y: number, z: number, yaw = 0, o?: Record<string, unknown>) => { if (props[n]) b.prop(n, x, y, z, yaw, o); else console.warn('no prop', n); };
  const C = C1 - 0.01, I = C0 + 0.01, sign = (k: string, x: number, y: number, z: number, yaw: number, w = 0.36) => p('m7_sign', x, y + 1.5, z, yaw, { k, w });
  /** Prop on a table, desk or shelf: no clipping of its own. */
  const on = (n: string, x: number, y: number, z: number, yaw = 0, o: Record<string, unknown> = {}) => p(n, x, y, z, yaw, { ...o, nocol: true });
  // ---- lettering
  sign('VYSILAC', -2.72, T, -C, 0); sign('APARAT', C, T, 3.02, -90); sign('ARCHIV', -2.55, T, C, 180); sign('STROJOVNA', -C, T, 2.12, 90); sign('SCHODY', 3.02, T, I, 0); sign('NAPETI', -4.5, T, -C, 0, 0.3); sign('STOP', C, T, 4.42, -90, 0.3);
  sign('STUDIO 2', -3.22, S, C, 180, 0.42); sign('MASKERNA', C, S, -2.38, -90); sign('REZIE', C, S, 2.22, -90); sign('REDITEL', -C, S, -0.15, 90); sign('WC', -C, S, 5.45, 90, 0.26); sign('SALON', I - 0.02, S, -6.52, -90, 0.3); sign('STRAZ', -I + 0.02, S, -7.98, 90, 0.28); sign('VRATNICE', -1.62, S, -8.19, 0, 0.3); sign('SCHODY', 3.02, S, I, 0);
  p('m7_sign', -4.2, S + 2.28, C, 180, { k: 'TICHO', w: 0.5 }); p('m7_sign', C, S + 2.28, 1.4, -90, { k: 'TICHO', w: 0.42 });
  for (const [k, y] of [['P_T', T], ['P_S', S]] as const) { p('m7_sign', 3.62, y + 1.62, -I, 180, { k, w: 0.5 }); p('m7_sign', 1.12, y + 1.62, I, 0, { k, w: 0.4 }); } p('m7_sign', 1.12, R + 1.62, I, 0, { k: 'P_R', w: 0.5 }); sign('RESTAURACE', 3.02, R, I, 0);
  p('m7_sign', 11.7, T + 1.5, 4.71, 0, { k: 'LAVKA', w: 0.3 }); p('m7_sign', 11.6, T + 1.5, 6.24, 180, { k: 'KOURENI', w: 0.3 }); p('m7_sign', 4.97, T + 1.7, 7.4, -90, { k: 'KLEC', w: 0.3 });
  // ---- technical corridor: cable trays, boards, what has been put down for a moment for years
  for (const x of [-3.2, -1.2, 0.8, 2.8]) p('cable_tray', x, T + 2.58, -5.95, 0); for (const z of [-2.8, -0.8, 1.2, 3.2]) p('cable_tray', 5.95, T + 2.58, z, 90);
  p('notice_board', -1.0, T + 1.1, -C, 0); p('m7_rota', 0.45, T + 1.3, -C, 0); p('fire_extinguisher', 6.0, T, -4.6, -90); p('fire_extinguisher', -6.0, T, 4.4, 90); p('cardboard_box', -5.95, T, -3.1, 84); p('cardboard_box', -5.93, T + 0.32, -3.1, 70); p('m7_poster', 0.5, T + 1.05, C, 180); p('water_cooler', -0.3, T, 6.0, 180); p('waste_bin', 0.25, T, 6.05); p('cable_reel', -5.7, T, -5.75, 30); p('emergency_light', 3.75, T + 2.15, I, 0); p('emergency_light', -5.0, T + 2.15, -C, 0);
  // ---- studio corridor: where the guests of the house walk
  p('m7_emblem', 3.45, S + 1.0, -C1 - 1.94, 0); p('potted_plant', -5.75, S, -5.75, 20, { kind: 'rubber' }); p('potted_plant', 5.7, S, 5.75, 200, { kind: 'rubber' }); p('m7_poster', -C, S + 1.05, -4.5, 90); p('m7_poster', C, S + 1.05, -0.4 + 0.6, -90); for (const [x, s] of [[-0.9, 3], [1.1, 5]] as const) p('painting', x, S + 1.15, I, 0, { i: s, frame: 'wood' });
  p('coffee_table', -5.92, S, 2.45, 90, { w: 0.6, d: 0.45 }); on('telephone', -12.32, S + 0.77, -3.4, 75); /* the general's; the table here has an ashtray of its own */ p('notice_board', C, S + 1.1, 4.6, -90); p('exit_sign', 2.2, S + 2.3, I, 0, { lang: 'cs' }); p('exit_sign', 2.2, T + 2.3, I, 0, { lang: 'cs' }); p('fire_extinguisher', 6.0, S, -5.2, -90); p('umbrella_stand', -0.35, S, -C0 - 0.25, 0); p('waste_bin', 3.9, S, -6.0);
  // ---- transmitter hall
  p('workbench_set', 6.95, T, -8.6, -90); p('tool_chest', 6.9, T, -10.3, -90); p('gas_cylinders', -6.9, T, -11.0, 90); p('ladder_step', 4.2, T, -12.3, 70); p('cable_reel', -5.0, T, -11.6, 15); on('telephone', -6.75, T + 0.76, -8.62, 80); on('mug', -6.7, T + 0.836, -9.75); on('ashtray', -6.6, T + 0.76, -9.55); p('first_aid_kit', 4.6, T + 1.3, -W, 180); p('notice_board', -1.5, T + 1.1, -W, 180); p('office_chair', 3.7, T, -8.0, 200); p('ceiling_pipes', -5.8, T + 3.4, -8.2, 90); p('ceiling_pipes', -5.8, T + 3.4, -10.2, 90); p('pipe_valve', 4.2, T, -10.9, 0);
  // the long wall opposite: meters of the feeders, a tray over the whole length (under the grille of the crawl), a painted band where the high tension begins
  p('m7_meters', 1.6, T + 1.05, -W, 180); for (let x = -6; x <= 6.1; x += 2) p('cable_tray', x, T + 2.53, -W - 0.28, 0, { drop: 0.02, seed: x + 9, nocol: true }); for (let x = -6.6; x <= 6.7; x += 1.65) { b.detail.box('galvanised_b', [0.04, 0.035, 0.46], [x, T + 2.443, -W - 0.23], { tess: 1 }); b.detail.box('galvanised_b', [0.04, 0.3, 0.012], [x, T + 2.31, -W - 0.006], { tess: 1 }); b.detail.tube('galvanised_b', [[x, T + 2.2, -W - 0.01], [x, T + 2.43, -W - 0.34]], 0.01, { seg: 4 }); } for (const [x0, x1] of [[-7.45, -4.25], [-2.95, 7.45]]) b.detail.box('warning_stripe', [x1 - x0, 0.11, 0.004], [(x0 + x1) / 2, T + 0.86, -W - 0.004]);
  p('m7_sign', 3.4, T + 1.75, -W, 180, { k: 'NAPETI', w: 0.5 });
  // ---- apparatus room: the work of the night on every surface
  on('binders', 8.84, T + 0.745, 4.27, 170); on('mug', 9.75, T + 0.745, 3.95); on('ashtray', 9.55, T + 0.745, 3.8); on('telephone', 9.95, T + 0.745, 4.2, 200); on('newspaper', 9.2, T + 0.745, 3.9, 12); p('coat_stand', 6.85, T, 4.05, 0, { coat: true }); p('cork_board', 10.6, T + 1.1, 4.49, 180); p('m7_poster', 7.4, T + 1.05, 4.49, 180); p('waste_bin', 10.4, T, 4.1); p('steel_shelving', 7.35, T, -5.95, 0); p('tool_chest', 12.3, T, -2.4, -90); p('cassette_player', 7.66, T + 0.745, 10.68, -25, { nocol: true }); /* on the archivist's desk */ p('wall_clock', 8.4, T + 2.4, -6.23, 0);
  p('cardboard_box', 12.1, T, -3.6, 40); p('cardboard_box', 11.8, T, -4.2, 12); on('toolbox', 12.3, T + 1.025, -2.4, 80);
  // ---- archive
  p('ladder_step', -4.6, T, 8.1, 15); p('desk_set', -0.2, T, 11.9, 180, { kind: 'paper', style: 'wood' }); p('filing_cabinet', 0.5, T, 6.8, 0, { n: 3 }); p('cardboard_box', -4.7, T, 11.2, 25); p('cardboard_box', -4.55, T, 10.6, 80); p('cardboard_box', -4.6, T + 0.32, 10.9, 50); p('m7_poster', -0.9, T + 1.05, W, 0); on('m7_cassette', -0.02, T + 0.745, 11.73, 12); on('m7_cassette', -0.01, T + 0.8, 11.73, 24); on('telephone', 7.0, T + 0.745, 10.9, 180); on('binders', 7.33, T + 0.745, 10.93, 180); p('office_chair', 6.15, T, 10.5, 70);
  // ---- plant
  p('boiler', -10.4, T, 3.9, 150); p('ceiling_pipes', -9.4, T + 3.3, 2.0, 0); p('ceiling_pipes', -11.4, T + 3.3, 2.0, 0); p('pipe_valve', -8.7, T, 5.9, 180); p('oil_drum', -7.1, T, 5.7); p('oil_drum', -7.75, T, 5.75, 40); p('tool_board', -7.3, T + 1.1, -6.23, 0); p('jerry_can', -7.0, T, -5.6, 30); p('locker_hide', -7.0, T, 1.1, -90);
  // ---- booth and lobby
  on('telephone', -1.0, S + 0.76, -12.3, 10); on('mug', 1.05, S + 0.76, -12.25); on('ashtray', 0.85, S + 0.76, -12.15); on('clipboard', -0.55, S + 0.76, -12.1, 12); p('coat_stand', -2.85, S, -9.95, 0, { coat: true, hat: true }); p('m7_rota', -3.19, S + 1.3, -10.2, 90); p('potted_plant', -3.7, S, -7.8, 0, { kind: 'rubber' }); p('stanchion', 3.55, S, -7.85); p('armchair', -2.3, S, -4.78, 180); 
  // the wall beside the officer: keys, orders, the way out in a fire
  p('m7_keys', 3.19, S + 1.12, -11.1, -90); p('notice_board', 3.19, S + 1.1, -12.2, -90, { w: 1.0, seed: 5 }); p('m7_fireplan', -3.19, S + 1.15, -9.0 - 0.75, 90); p('fire_extinguisher', 3.1, S, -12.85, -90);
  // reception: the porter's shelf under his window, the directory between the window and the green room
  p('m7_hatch', 0.9, S + 0.96, -8.18, 0); p('m7_directory', 3.74, S + 1.02, -C0 - 0.005, 180);
  // ---- guardroom
  on('playing_cards', -8.6, S + 0.75, -8.3); on('bottle', -8.3, S + 0.75, -8.0); on('mug', -8.7, S + 0.75, -7.7); p('kitbag', -4.9, S, -10.9, 20); p('boots', -6.0, S, -9.7, 60); p('radio_transistor', -8.55, S + 0.75, -8.75, 200, { nocol: true }); p('m7_poster', -4.46, S + 1.05, -9.6, -90); p('kitbag', -9.6, S, -8.9, 60); p('waste_bin', -7.3, S, -6.9);
  // ---- green room
  p('drinks_trolley', 5.0, S, -11.6, 60); p('m7_poster', 4.46, S + 1.05, -8.7, 90); p('m7_poster', 4.46, S + 1.05, -10.4, 90); p('persian_rug', 9.0, S + 0.004, -8.4, 90); p('sofa', 7.6, S, -7.0, 180, { seats: 2 }); p('coffee_table', 7.6, S, -8.2, 0, { style: 'glass' }); p('stool', 4.95, S, -8.95); p('m7_tube', 4.95, S + 0.46, -8.95, 90); p('floor_lamp', 9.9, S, -6.9);
  // ---- make-up
  p('m7_rail', 12.0, S, -2.2, 90); p('visitor_chair', 11.1, S, -5.6, 190); p('hat', 10.0, S + 1.06, -6.02, 0, { nocol: true }); p('waste_bin', 7.0, S, -1.0); p('m7_poster', 8.4, S + 1.05, -6.24, 0); p('desk_fan', 9.79, S + 0.76, -0.98, 200, { nocol: true }); p('basin', 11.0, S, -0.72, 180);
  // ---- control room
  on('headset', 9.3, S + 0.826, 5.0, 40); on('mug', 7.8, S + 0.829, 5.0); on('ashtray', 8.0, S + 0.829, 4.95); p('coat_stand', 6.85, S, 3.0, 0, { coat: true }); p('server_rack', 8.0, S, -0.08, 0, { on: true }); p('sofa', 10.2, S, 0.0, 0, { seats: 2 }); p('m7_rota', 6.46, S + 1.3, 0.55, 90); p('telephone', 9.57, S + 0.826, 5.0, 190, { nocol: true });
  // ---- studio: behind the picture it is a shed
  p('ladder_step', 5.6, S, 11.2, 30); p('cable_reel', 4.2, S, 7.0, 10); p('m7_scoop', 7.4, S + 3.0, 9.6, 210); b.detail.tube('galvanised_b', [[7.4, S + 2.94, 9.6], [7.4, S + 3.95, 9.6]], 0.024, { seg: 7 }); b.detail.cyl('hull_black', 0.07, 0.07, 0.02, [7.4, S + 3.94, 9.6], { seg: 10 }); p('work_lamp', 5.6, S, 9.9, 230); p('curtain', -8.9, S, 9.2, 90); p('curtain', -8.6, S, 7.2, 90); p('visitor_chair', 2.7, S, 7.0, 180); p('visitor_chair', 3.3, S, 7.05, 170); p('crate', 8.4, S, 7.0, 5); p('m7_flats', 7.6, S, 9.9, 225); p('stool', 0.0, S, 8.3); p('m7_clock', 3.4, S + 2.95, 6.47, 0);
  on('m7_cassette', 8.4, S + 0.61, 7.0, 40);
  // ---- the general has moved into the director's office tonight
  // the pipes under the ceilings hang on rods with a cross bar
  for (const [x, z, along] of [[-5.8, -8.2, 1], [-5.8, -10.2, 1], [-9.4, 2.0, 0], [-11.4, 2.0, 0]] as const) for (const q of [-0.7, 0.7]) { const y = T + (along ? 3.4 : 3.3) - 0.24, P0 = (s: number): [number, number, number] => (along ? [x + s, y, z + q] : [x + q, y, z + s]); for (const s of [-0.2, 0.2]) { const [a, , c] = P0(s); b.detail.tube('galvanised_b', [[a, y - 0.03, c], [a, 3.9, c]], 0.006, { seg: 5 }); b.detail.box('galvanised_b', [0.07, 0.008, 0.07], [a, 3.894, c]); } b.detail.box('galvanised_b', along ? [0.5, 0.035, 0.035] : [0.035, 0.035, 0.5], [P0(0)[0], y - 0.012, P0(0)[2]]); }
  // the west side of the restaurant is curtained: the evening sun used to blind the guests. Nobody sees the outside stair from in there
  for (const k of [10, 11, 13, 14]) { const [x, z] = ring(k + 0.5, 13.12), a = (k + 0.5) * Math.PI / 12, yaw = 270 - a * 180 / Math.PI; p('curtain', x, R, z, yaw, { w: 3.3, h: 2.72, open: 0.02, mat: 'curtain_green', nocol: true }); b.clipBox([3.35, 2.7, 0.05], [x, R + 1.35, z], yaw, { surface: 'fabric', sight: true, bullet: false, move: false }); }
  p('persian_rug', -10.2, S + 0.004, -3.0, 90); p('map_table', -8.6, S, -3.4, 0, { on: true }); p('coat_stand', -7.0, S, -5.6, 0, { coat: true, hat: true }); p('telex_machine', -7.2, S, -2.6, -90); p('holdall', -9.8, S, -5.8, 10); p('painting', -9.4, S + 1.15, -6.24, 0, { i: 2 }); p('drinks_trolley', -10.0, S, 1.0, 180); b.dynProp('text', 'm7_text', -11.9, S + 0.778, -3.98, 94, undefined, false); p('hat', -12.25, S + 0.775, -4.55, 60, { nocol: true }); p('m7_poster', -W2, S + 1.05, -3.9, -90); p('globe', -11.4, S, 0.6); p('curtain', -10.9, S, 1.44, 180);
  // ---- washroom
  p('hand_dryer', -9.9, S + 1.25, 1.71, 0); p('paper_towel', -7.65, S + 1.2, 1.71, 0); p('urinal', -W2, S, 2.9, -90); p('mop_bucket', -6.9, S, 5.8, 40);
  // ---- restaurant: closed since the evening
  p('cleaning_cart', 6.58, R, -7.95, 30); p('vending_machine', 4.7, R, -1.6, 90); p('coat_stand', 4.75, R, 2.4); p('coat_stand', 4.75, R, 3.1); p('potted_plant', -4.9, R, 5.0, 40, { kind: 'rubber' }); p('potted_plant', 4.9, R, -3.0, 40, { kind: 'rubber' }); for (const [k, r] of [[2.4, 9.2], [20.3, 9.0], [7.2, 9.3], [16.3, 9.6]]) { const [x, z] = ring(k, r); p('m7_screen', x, R, z, 90 - k * 15); } p('m7_poster', I, R + 1.05, 3.0 - 5.6, 90); p('m7_emblem', 0.0, R + 1.3, -I, 180); p('hanging_pans', -6.4, R + 2.85, 0.4, 90); p('kitchen_table_set', -5.4, R, -0.4, 90); p('waste_bin', -4.75, R, 1.4);
  for (let k = 0; k < 24; k++) { const a = k * 15 * Math.PI / 180, x = Math.cos(a) * 11.6, z = Math.sin(a) * 11.6; p('m7_globe', x, R + 3.2, z, k * 40, { c: k % 3 ? 'm7_leatherette' : 'plastic_cream' }); if (k % 2 && Math.cos(a) > -0.45 && !(k > 3 && k < 7)) p('m7_table', Math.cos(a) * 8.0, R, Math.sin(a) * 8.0, k * 33, { seed: k + 40 }); }
  // ---- platform
   p('cable_reel', 4.8, P, 5.4, 70); p('crate', 5.4, P, -1.2, 10); p('ladder_step', -4.9, P, 3.2, 90); p('winch', 9.2, P, -3.6, 200);
  // what the table lamps of the green room and of the general stand on
  for (const [x, z] of [[11.0, -7.3], [6.0, -10.8], [-7.2, 0.9]]) p('side_table_lamp', x, S, z, 0, { lamp: false });
}
const W = 6.46, W2 = 6.46;
