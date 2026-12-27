/** Furniture. Every piece is a named prop, so that the realistic picture can have its own model of it. */
import type { LevelBuilder } from '../../world/builder';
import { COR0, COR1, CORTOP, CORZ, GAP, IN, P, PART, TAIL, X, BODY, STEP } from './plan';
import '../m3/kit'; // shelves of a larder
import { DOORS, DUCTS, SWINGS, type Room, type Swing } from './build';

export function dress(b: LevelBuilder) {
  const at = (n: string, i: number, u: number, z: number, yaw = 0, o: Record<string, unknown> = {}, y = 0) => b.prop(n, X(i, u), y, z, yaw, o);
  // 0 van: goods in the hold, a passage along the north side
  at('crate_stack', 0, 3.75, 0.72, 90, { kind: 'wood' }); at('crate', 0, 0.75, -0.95, 0, { kind: 'wood', seed: 2 }); at('crate', 0, 0.8, -0.95, 8, { kind: 'wood', seed: 3 }, 0.62); at('crate_stack', 0, 6.75, 0.72, 90, { kind: 'wood', tarp: true }); at('mail_sacks', 0, 8.6, 0.75, 90, { n: 5 }); at('footlocker', 0, 5.25, 1.12, 180); at('holdall', 0, 4.55, 1.12, 88);
  for (let k = 0; k < 3; k++) at('crate', 0, 2.85, -0.02, [4, -7, 12][k], { kind: 'wood', seed: 5 + k }, k * 0.62); // between the start and the man on his round
  for (let k = 0; k < 3; k++) b.dynProp(`cover${k}`, 'crate', X(0, 2.92), k * 0.62, 0.57, [-3, 2, -1][k], { kind: 'wood', seed: 11 + k }); // closes the sight line from the hold's door to the start. A loose prop: the baked light does not know it
  b.dynProp('double', 'courier_case', X(0, 5.25), 0.42, 1.08, 166);
  at('desk', 0, 11.55, 1.05, 180, {}); at('office_chair', 0, 11.55, 0.55, 0); at('telephone', 0, 11.05, 1.1, 180, {}, 0.76); at('stove', 0, 9.85, 1.08, 90, { flue: 2.5 }); at('steel_shelving', 0, 12.35, -0.18, -90, { w: 0.8 }); at('station_clock', 0, 10.45, IN - 0.01, 180, {}, 1.95); b.dynProp('squarekey', 'keys_ring', X(0, 12.55), 1.5, 0.75, -90, {}, false);
  b.dynProp('lantern', 'signal_lantern', X(0, 2.45), 1.72, 1.82, 0, {}, false); // hangs outside the window until the first tunnel
  // 1 mail
  for (const u of [2.8, 5.6, 9.8]) at('mail_frame', 1, u, IN, 180, { seed: u * 10, w: 1.9 }); at('mail_frame', 1, 4.1, -IN, 0, { w: 2.3, seed: 7 }); at('mail_sacks', 1, 12.6, 0.95, 180, { n: 6 }); at('mail_sacks', 1, 1.2, 0.2, 90, { n: 4 }); at('desk', 1, 11.2, 0.95, 180, {}); at('mail_sacks', 1, 10.6, -0.95, 0, { n: 3 });
  // 2 couchettes
  const plush = ['', '', 'leather_brown', 'plush_blue', 'leather_brown', '', 'leather_brown', 'velvet_red'], cover = ['', '', 'wool_olive', 'plush_blue', 'wool_olive', '', 'wool_olive', 'velvet_red'], berth = (i: number, u: number, o: Record<string, unknown> = {}) => at('train_berth', i, u, 0.47, 0, { plush: plush[i], blanket: cover[i], ...(i === 3 || i === 7 ? {} : { wood: 'desk_wood#spec0.2' }), ...o });
  for (const [r, w, e] of [['a', 3.21, 4.8], ['c', 8.11, 9.7]] as const) { void r; berth(2, w, { upper: true, made: w < 5 }); berth(2, e - 0.0, { upper: true, made: false }); }
  berth(2, 5.66, { upper: true, made: false }); at('train_washstand', 2, 7.64, 0.95, -90); at('holdall', 2, 7.3, 0.2, 20); berth(2, 10.56, { seat: true }); at('train_luggage_rack', 2, 10.17, 0.47, 90, { bags: true }, 1.85); at('train_washstand', 2, 12.54, 0.9, -90);
  // 3 sleepers
  for (const u of [3.21, 5.66, 8.11, 10.56]) { berth(3, u, { made: u !== 8.11, upper: false }); at('train_luggage_rack', 3, u - 0.39, 0.47, 90, { bags: u > 5 }, 1.85); } for (const u of [5.19, 7.64, 10.09, 12.54]) at('train_washstand', 3, u, 0.95, -90);
  for (const r of ['a', 'b', 'c', 'd'] as Room[]) { const u = DOORS[r] + 0.62; at('bell_push', 3, u, PART + 0.002, 0, {}, 1.3); } at('train_fold_seat', 3, 13.98, NAV, -90); at('bell_board', 3, 13.98, -0.72, -90, {}, 1.75); b.dynProp('stewardkey', 'keys_ring', X(3, 13.95), 1.45, 0.9, -90, {}, false); at('steel_shelving', 3, 12.85, 1.18, 180, { w: 0.45 }); at('train_flap_table', 3, 13.55, IN, 180, {});
  // WCs
  for (const i of [2, 3, 6]) { at('toilet', i, 1.42, 0.9, 90); at('basin', i, 2.72, 1.05, -90); }
  // 4 kitchen
  at('kitchen_range', 4, 6.3, 1.0, 180, { dressed: true, on: true, flue: false }); at('train_counter', 4, 9.6, IN, 180, { w: 1.8 }); at('m3_shelf', 4, 11.55, 1.2, 180, { kind: 'tins', w: 1.4, seed: 4 }); at('train_counter', 4, 4.95, IN, 180, { w: 0.9 }); at('m3_shelf', 4, 4.21, 0.2, 90, { kind: 'crockery', w: 1.2 }); for (const u of [8.65, 10.2, 12.0]) at('train_counter', 4, u, PART + 0.02, 0, { w: 1.0 });
  berth(4, 3.52, { made: false }); at('lockers', 4, 1.64, 1.0, 90, { n: 2 }); at('steel_shelving', 4, 12.8, 1.18, 180, { w: 0.45 }); at('mail_sacks', 4, 13.75, 0.9, -90, { n: 1 });
  // 5 dining car
  at('train_counter', 5, 2.8, IN, 180, { w: 2.2, bar: true }); /* bottles stand as people put them down: by kind, not in a row */ for (const [u, z, k, y] of [[-0.9, 0.12, 'wine', 20], [-0.8, 0.17, 'wine', -35], [-0.71, 0.1, 'wine', 65], [-0.42, 0.13, 'whisky', 8], [-0.3, 0.16, 'spirit', -20], [0.34, 0.11, 'spirit', 30], [0.46, 0.15, 'whisky', -12], [0.72, 0.13, 'wine', 40], [0.83, 0.18, 'beer', 0], [0.92, 0.12, 'beer', 25]] as const) at('bottle', 5, 2.8 + u, IN - z, 180 + y, { kind: k }, 0.935); for (const [u, z] of [[-0.12, 0.14], [-0.02, 0.2], [0.09, 0.13]]) at('tumbler', 5, 2.8 + u, IN - z, 0, {}, 0.935); at('train_diner', 5, 2.8, -IN, 0, { seats: 2 }); for (const u of [4.9, 7, 9.1, 11.2]) { at('train_diner', 5, u, -IN, 0, { seats: 2, set: u !== 9.1 }); at('train_diner', 5, u, IN, 180, { seats: 4 }); }
  at('train_luggage_rack', 5, 13.2, IN, 180, { w: 1.5, bags: true }, 1.65); at('coat_stand', 5, 12.72, 1.12, 0, { coat: true, hat: true }); at('train_bench', 5, 13.35, 1.18, 180, { w: 1.1 }); b.dynProp('casecloak', 'courier_case', X(5, 13.35), 0.46, 1.14, 180, {}, false);
  // 6 guards
  berth(6, 3.21, { made: false }); berth(6, 4.8, { upper: true, made: false }); at('train_flap_table', 6, 6.65, IN, 180, { dressed: false }); at('train_fold_seat', 6, 5.3, 0.6, 90); at('playing_cards', 6, 6.6, 1.15, 0, {}, 0.75); at('gun_rack', 6, 7.4, 1.1, -90); berth(6, 8.11, { made: false }); berth(6, 10.56, { made: true, upper: true }); at('train_washstand', 6, 12.54, 0.9, -90); at('steel_shelving', 6, 12.85, 1.18, 180, { w: 0.45 });
  // 7 saloon
  at('toilet', 7, 1.42, 0.9, 90); at('basin', 7, 3.5, 0.2, -90); berth(7, 4.42, { made: false }); at('clothes_niche', 7, 8.6, -0.09, -90); at('side_table_lamp', 7, 3.95, -0.2, 0, { on: false }); at('persian_rug', 7, 6.5, 0.5, 0, { w: 2.4, d: 1.3 }); at('armchair', 7, 6.98, 1.02, 200); at('train_flap_table', 7, 6.2, IN, 180, { dressed: false }); /* only the small key lies on it */
  b.dynProp('casebed', 'courier_case', X(7, 5.02), 0.02, 1.1, 90, { chain: 0.42 }, false); b.dynProp('chainkey', 'keys_ring', X(7, 6.05), 0.75, 1.2, 0, {}, false); b.dynProp('casedesk', 'courier_case', X(7, 10.9), 0.78, 1.05, 180, {}, false); b.dynProp('phone7', 'telephone', X(7, 11.78), 0.78, 1.06, 180, {}); b.dynProp('tailvalve', 'guard_valve', X(7, 13.31), 1.12, -0.72, 90, {});
  at('ornate_desk', 7, 11.3, 1.0, 180); at('dining_chair', 7, 12.2, 0.5, 210); at('sofa', 7, 10.3, -1.0, 0, { seats: 2 }); at('persian_rug', 7, 10.9, -0.1, 0, { w: 3.2, d: 1.6 }); at('grandfather_clock', 7, 12.9, 1.15, -90); at('drinks_trolley', 7, 12.6, -1.05, -90); at('brake_wheel', 7, 14.6, 1.05, 0);
  at('breaker_panel', 4, 1.34, 0.84, -90, { open: true }, 1.05); // the dining car's light: rules.ts
  // the ducts' sheets, about a metre long, clear of louvres and hatches: one feels how far one has crawled
  for (const i of DUCTS) b.dynProp(`seams${i}`, 'duct_seams', X(i), CORTOP + 0.04, (COR0 + COR1) / 2, 0, { at: [2.7, 3.8, 4.95, 5.95, 7.1, 8.15, 9.15, 10.1, 11, 12.2], w: COR1 - COR0, h: 3.07 - CORTOP - 0.04 }, false);
  // what tells the coaches apart: enamel plates at both ends, notices, heaters under the windows, snow at the bellows
  for (let i = 0; i < 8; i++) {
    if (i !== 1) { if (i > 0) at('coach_plate', i, 0.7, -IN + 0.001, 0, { n: i }, 1.95); if (i < 7) { at('coach_plate', i, 14.7, -IN + 0.001, 0, { n: i }, 1.95); at('coach_notice', i, 14.7, IN - 0.001, 180, { n: 6 }, 1.95); } if (i > 0) at('coach_notice', i, 0.7, IN - 0.001, 180, { n: 4 }, 1.95); }
    if (i > 1) at('emergency_brake', i, 1.36, -0.52, -90, {}, 2.0);
    if (i > 0 && i < 7) at('coach_drift', i, 14.42, IN - 0.04, 180, { seed: i, w: 0.5, h: 0.05, d: 0.3 }); if (i > 1) at('coach_drift', i, 0.5, -IN + 0.04, 0, { seed: i + 9, w: 0.7, h: 0.07, d: 0.34 });
  }
  // no two vestibules alike: what hangs on the wall to the corridor
  const SHEETS: Record<number, [[number, number], [number, number]]> = { 2: [[0, 1], [4, 2]], 3: [[3, 0], [7, 5]], 4: [[2, 6], [0, 5]], 5: [[5, 1], [4, 3]], 6: [[6, 2], [0, 7]], 7: [[0, 0], [0, 0]] };
  for (const i of [2, 3, 4, 5, 6, 7]) for (const [e, l] of SHEETS[i].entries()) { if (i === 7 && e) continue; const u = e ? 14.061 : 1.339, yaw = e ? 90 : -90, mat = i === 2 || i === 4 || i === 6 ? 'galvanised#spec0.4' : undefined; const wide = i === 5 && !e /* its door is in the middle */; at('coach_poster', i, u, wide ? 0.68 : 0.28, yaw, { n: l[0], mat }, 1.52); if (i < 7) at('coach_poster', i, u, wide ? 1.1 : 0.72, yaw, { n: l[1], mat }, 1.52); }
  for (const [i, u, yaw, k] of [[2, 1.339, -90, 0], [4, 14.061, 90, 1], [6, 14.061, 90, 0], [5, 1.339, -90, 2]] as const) at(k === 1 ? 'first_aid_kit' : 'fire_extinguisher', i, u, k === 2 ? -0.75 : 1.16, yaw, {}, k === 1 ? 1.45 : 0.62);
  for (let i = 0; i < 7; i++) for (const z of [-1, 1]) b.prop('coach_drift', X(i, BODY + GAP / 2), 0.003, z * 0.53, z > 0 ? 180 : 0, { seed: i * 3 + z, w: 1.2, h: 0.1, d: 0.26 });
  for (const i of [2, 3, 6]) for (const u of [4.4, 8.75, 11.4]) at('train_heater', i, u, -IN, 0, { w: 0.9, mat: i === 3 ? undefined : 'galvanised#spec0.4' });
  for (const i of [2, 3, 6]) at('coach_notice', i, 9.63, -IN + 0.001, 0, { n: 0, w: 0.3 }, 0.84); at('coach_notice', 3, 12.0, PART - 0.062, 180, { n: 7, w: 0.22 }, 1.62); at('coach_notice', 4, 1.38, -0.2, 90, { n: 3 }, 1.6); at('train_ashtray', 6, 2.95, -1.3, 0, { stand: true }); at('train_ashtray', 6, 6.81, 1.35, 0, {}, 0.755);
  for (let i = 0; i < 8; i++) for (const u of [2.2, 5.0, 7.7, 11.2, 13.4]) for (const z of [-1, 1]) { if ((Math.round(u * 2) + i + (z > 0 ? 1 : 0)) % 2 || (i === 7 && u > 13)) continue; if (i === 6 && z > 0 && Math.abs(u - 9.1) < 1.6) continue; at('roof_ventilator', i, u, z * 0.86, 0, {}, 3.24); }
  // what swings
  const swing = (prop: string, i: number, u: number, y: number, z: number, o: Record<string, unknown> = {}, q: Partial<Swing> = {}) => SWINGS.push({ prop, o, i, u, y, z, ...q });
  swing('hanging_lantern', 0, 8.6, 2.54, 0.75, { on: true }); swing('hanging_lantern', 0, 1.6, 2.54, 0.6, { on: false }); swing('hanging_coat', 0, 12.2, 1.72, IN - 0.12, { mat: 'wool_navy', cap: true }, { k: 0.45, yaw: 180 });
  for (let k = 0; k < 6; k++) swing(k % 3 === 2 ? 'hanging_ladle' : 'hanging_pan', 4, 5.55 + k * 0.29, 2.02, 1.2, k % 3 === 2 ? {} : { copper: k < 3, r: 0.12 - (k % 3) * 0.02 }, { k: 0.8 });
  for (const u of [4.9, 7, 11.2]) { swing('table_glasses', 5, u, 0.752, -0.98, {}, { shiver: true }); swing('table_glasses', 5, u, 0.752, 0.92, {}, { shiver: true }); } swing('table_glasses', 7, 6.05, 0.75, 1.15, {}, { shiver: true });
  swing('hanging_coat', 6, 5.95, 1.72, -0.36, { mat: 'wool_olive', cap: true }, { k: 0.4 }); swing('hanging_coat', 6, 7.42, 1.72, 0.2, { mat: 'leather_black' }, { k: 0.4, yaw: -90 }); for (const u of [3.9, 5.7, 7.5, 9.3, 11.1]) swing('hanging_strap', 6, u, 2.05, -1.2, {}, { k: 1.1 }); for (const u of [3.9, 7.5, 11.1]) swing('hanging_strap', 2, u, 2.05, -1.2, {}, { k: 1.1 });
  // running gear and what is on the roofs, over the sides and at the doors
  const KIND = ['van', 'van', 'sleeper', 'sleeper', 'diner', 'dining', 'sleeper', 'saloon'];
  for (let i = 0; i < 8; i++) { b.prop('coach_underframe', X(i), 0, 0, 0, { kind: KIND[i], first: i === 0, last: i === 7 }); b.prop('coach_roof_gear', X(i), 0, 0, 0, { kind: i === 1 ? 'mail' : KIND[i], len: i === 7 ? 13.3 : 15.4, seed: i + 1, ...(i === 6 ? { hole: [8.55, 9.65, 0.5] } : {}) }); for (const u of i === 7 ? [0.7] : [0.7, 14.7]) for (const z of [-1, 1]) at('coach_door_gear', i, u, z * 1.5, z > 0 ? 0 : 180, { lamp: i === 0 && u < 1 }); }
  for (let i = 0; i < 8; i++) for (const u of [2.7, 12.7]) b.prop('rail_bogie', X(i, Math.min(u, i === 7 ? 12.7 : 99)), -1.25, 0, 0); for (const u of [-12.5, -4.3]) b.prop('rail_bogie', u, -1.25, 0, 0);
  for (let i = 0; i < 6; i++) { b.prop('screw_coupling', X(i, BODY + GAP / 2), -0.75, 0, 0); b.prop('air_hose', X(i, BODY + GAP / 2), -0.5, 0.78, 0); } for (const z of [-0.85, 0.85]) b.prop('rail_buffer', TAIL, -0.75, z, 0);
  // the coupling one can work on
  const m = X(6, BODY + GAP / 2); b.dynProp('coupler', 'screw_coupling', m, -0.72, 0.3, 0, {}, false); b.dynProp('hose', 'air_hose', m, -0.12, 0.8, 0, {}, false); b.dynProp('cock6', 'air_cock', X(6, BODY), -0.12, 0.8, 90, {}, false); b.dynProp('cock7', 'air_cock', X(7), -0.12, 0.8, -90, {}, false);
  void CORZ; void P; void STEP;
}
const NAV = -1.05;
