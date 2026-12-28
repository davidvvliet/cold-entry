/** What stands in the rooms: flight deck, crew rest, radio and air plant, wheel wells, ramp well. Everything one can bump into has its collision here. */
import type { LevelBuilder } from '../../world/builder';
import type { Mat, MeshBuilder, V3 } from '../../core/mesh';
import { PEDESTAL, YOKE, legPose, m11_wheel } from '../../props/freighter';
import { DECK, HOLD, HOOK, PILOT, PLANT, RAMP, RD, TAIL, WELL, WHEELS } from './plan';

const GREY: Mat = 'painted_metal_grey_c', DARK: Mat = 'hull_black', STEEL: Mat = 'galvanised', RIM: Mat = 'galvanised_b', Y = DECK.y, H = Math.PI / 2;
/** A thing with a body: drawn as `fn` says, and one box of it stops feet, eyes and bullets. */
const solid = (b: LevelBuilder, size: V3, pos: V3, sight = true, surface: 'metal' | 'wood' | 'fabric' = 'metal') => b.clipBox(size, pos, 0, { surface, sight });
/** A round instrument on a panel. `at` its centre, turned by `rot`; a needle at `a`. */
function dial(d: MeshBuilder, at: V3, rot: V3, r: number, a: number, red = false) { d.at(at, rot, () => { d.cyl(DARK, r * 1.18, r * 1.18, 0.018, [0, 0, 0.004], { seg: 12, rot: [H, 0, 0] }); d.cyl('office_wall_c', r, r, 0.004, [0, 0, 0.0155], { seg: 12, rot: [H, 0, 0], tint: 0.5 }); d.box(red ? 'painted_metal_red' : 'painted_metal_yellow', [r * 0.14, r * 0.85, 0.004], [Math.sin(a) * r * 0.36, Math.cos(a) * r * 0.36, 0.02], { tess: 9, rot: [0, 0, -a] }); }); }
/** A crew seat facing -x at yaw 0: pan, back, headrest, belts, on a rail. */
function seat(b: LevelBuilder, x: number, z: number, yaw: number) { { const a = yaw * Math.PI / 180; /* his back against the rest */ b.prop('m11_seat', x - 0.09 * Math.cos(a), Y, z + 0.09 * Math.sin(a), yaw, { part: 'body' }); } solid(b, [0.55, 1.0, 0.5], [x, Y + 0.5, z], false, 'fabric'); }

export function dress(b: LevelBuilder) { flight(b); crew(b); plant(b); wells(b); tail(b); }

function flight(b: LevelBuilder) {
  const d = b.detail;
  // the main panel under the windows, sloping away; two columns with their wheels, the throttles between the seats
  d.at([3.32, Y + 0.72, 0], [0, 0, 0.32], () => { d.box('m11_wrinkle', [0.1, 0.56, 2.7], [-0.06, 0, 0], { tess: 1 }); });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) dial(d, [3.395 - (i % 2) * 0.075, Y + 0.6 + (i % 2) * 0.2, s * (0.52 + Math.floor(i / 2) * 0.24)], [-0.32, H, 0], 0.075, i * 1.3 + s); for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) dial(d, [3.395 - j * 0.075, Y + 0.6 + j * 0.2, -0.24 + k * 0.16], [-0.32, H, 0], 0.055, 0.4 + (k === 2 ? 0.5 : 0) + j, j === 1);
  d.box(DARK, [0.4, 0.05, 2.75], [3.42, Y + 1.0, 0], { tess: 1, bevel: 0.02 }); solid(b, [0.5, 1.05, 2.9], [3.3, Y + 0.52, 0], false); /* consoles beside the pilots, under the side windows */ for (const s of [-1, 1]) { d.box(GREY, [1.1, 0.46, 0.34], [4.35, Y + 0.23, s * 1.78], { tess: 1 }); d.box('control_panel', [0.9, 0.012, 0.28], [4.35, Y + 0.468, s * 1.78], { uv: 'fit', tess: 9 }); solid(b, [1.1, 0.5, 0.36], [4.35, Y + 0.25, s * 1.78], false); }
  /* between them the pedestal: throttles, and the two trim wheels that turn when a load moves (view.ts) */ b.prop('m11_pedestal', 3.95, Y, 0, 0, { part: 'body' }); b.prop('m11_pedestal', 3.95 + PEDESTAL.throttles[0], Y + PEDESTAL.throttles[1], 0, 0, { part: 'throttles' }); solid(b, [0.66, 0.7, 0.54], [3.95, Y + 0.35, 0], false);
  for (const s of [-1, 1]) { const z = s * PILOT; seat(b, 4.35, z, 0); b.prop('m11_column', 3.72, Y, z, 0, { part: 'column' }); b.prop('m11_column', 3.72 + YOKE[0], Y + YOKE[1], z, 0, { part: 'yoke' }); }
  /* the panel over their heads: rows of switches, two guards in red, a row of round knobs */ d.at([4.35, DECK.top - 0.09, 0], [0, 0, 0.12], () => { d.box(GREY, [1.15, 0.07, 0.95], [0, 0, 0], { tess: 1 }); d.box('m11_wrinkle', [1.08, 0.01, 0.88], [0, -0.038, 0], { tess: 9 }); for (let i = 0; i < 7; i++) for (let k = 0; k < 9; k++) { const x = -0.45 + i * 0.15, z = -0.36 + k * 0.09; if (i === 3) { if (k % 2 === 0) d.cyl(STEEL, 0.022, 0.026, 0.03, [x, -0.056, z], { seg: 8 }); continue; } if (i === 5 && (k === 2 || k === 6)) { d.box('painted_metal_red', [0.06, 0.03, 0.045], [x, -0.055, z], { tess: 9 }); continue; } d.box(STEEL, [0.012, 0.035, 0.012], [x, -0.057, z], { tess: 9, rot: [0, 0, (i * 5 + k * 3) % 4 ? 0.4 : -0.4] }); d.box('office_wall_c', [0.03, 0.003, 0.05], [x + 0.045, -0.044, z], { tess: 9 }); } });
  // the engineer: his wall with the two big dials for the halves of the bay and three lamps under them, all of them alive (view.ts); his seat looks at it
  b.prop('m11_engineer', 5.65, Y, 1.99, 0, { part: 'body' }); solid(b, [1.5, 1.7, 0.4], [5.65, Y + 0.85, 1.98]); solid(b, [1.5, 0.1, 0.42], [5.65, Y + 0.75, 1.68], false); seat(b, 5.65, 1.12, 90); b.prop('headset', 5.15, Y + 0.785, 1.62, 20); b.prop('mug', 6.2, Y + 0.785, 1.62, 40);
  // the navigator on the left: map table with a lamp, his seat with its back to the door
  d.box('desk_wood_b', [1.15, 0.05, 0.85], [6.2, Y + 0.76, -1.7], { tess: 1 }); d.box('map_wall', [0.95, 0.006, 0.66], [6.18, Y + 0.79, -1.68], { uv: 'fit', tess: 9 }); for (const x of [5.68, 6.72]) d.box(GREY, [0.05, 0.74, 0.8], [x, Y + 0.37, -1.7], { tess: 1 }); solid(b, [1.15, 0.8, 0.85], [6.2, Y + 0.4, -1.7], false, 'wood'); b.prop('lamp_desk', 6.62, Y + 0.785, -1.95, 40); d.box('machinery_panel', [1.1, 0.5, 0.25], [6.2, Y + 1.1, -2.03], { uv: 'fit', tess: 9 }); seat(b, 6.2, -0.98, -90);
  /* a curtain before the coats, beside the door */ d.box('curtain_green', [0.04, 1.75, 0.95], [7.05, Y + 0.95, 1.5], { tess: 0.6 }); b.clipBox([0.04, 1.75, 0.95], [7.05, Y + 0.95, 1.5], 0, { surface: 'fabric', move: false, bullet: false }); b.prop('fire_extinguisher', 7.58, Y + 0.6, -0.5, -90); d.tube(STEEL, [[7.05, Y + 1.86, 0.98], [7.05, Y + 1.86, 1.95]], 0.012, { seg: 5 });
}

function crew(b: LevelBuilder) {
  const d = b.detail;
  /** Two bunks, one over the other, each with its head to the left of whoever stands before it; the upper one keeps clear of the sloping wall. */
  const bunks = (x0: number, x1: number, s: number) => { const l = x1 - x0, x = (x0 + x1) / 2; for (const [y, z0, z1] of [[0.5, 1.36, 2.16], [1.18, 1.32, 1.98]]) { const m = s * (z0 + z1) / 2, w = z1 - z0; solid(b, [l, 0.18, w], [x, Y + y - 0.02, m], false, 'fabric'); } for (const q of [x0 + 0.02, x1 - 0.02]) solid(b, [0.05, 1.3, 0.06], [q, Y + 0.65, s * 1.34], false); b.propFit('m11_bunk', x, Y, s * 2.16, s > 0 ? 0 : 180, [l / 1.92, 1, 1]); };
  bunks(8.2, 10.1, 1); bunks(11.06, 12.9, -1); b.prop('boots', 10.0, Y, 1.2, 160); b.prop('boots', 11.4, Y, -1.15, 20); b.prop('kitbag', 12.6, Y, -1.12, 20);
  // galley: a cupboard with an oven, an urn, mugs in a rail
  d.box('m7_alu', [1.0, 0.9, 0.72], [11.0, Y + 0.45, 1.8], { tess: 0.8, tint: 0.8 }); d.box(DARK, [0.4, 0.3, 0.02], [10.78, Y + 0.55, 1.43], { tess: 9 }); d.box(STEEL, [0.34, 0.02, 0.03], [10.78, Y + 0.74, 1.42], { tess: 9 }); d.box('machinery_panel', [0.34, 0.5, 0.02], [11.24, Y + 0.48, 1.43], { uv: 'fit', tess: 9 }); solid(b, [1.0, 0.95, 0.76], [11.0, Y + 0.47, 1.8], false); d.cyl('silver#spec0.4', 0.13, 0.13, 0.42, [11.28, Y + 1.12, 1.85], { seg: 12 }); d.cyl(DARK, 0.03, 0.03, 0.06, [11.28, Y + 1.0, 1.71], { seg: 6, rot: [H, 0, 0] }); b.prop('mug', 10.75, Y + 0.9, 1.7, 30); b.prop('mug', 10.9, Y + 0.9, 1.75, 200); b.prop('bottle', 10.65, Y + 0.9, 1.95, 0);
  // the card table, two seats at it, the telephone to the bay on the casing of the stair
  d.box('desk_wood_b', [0.75, 0.04, 0.6], [9.75, Y + 0.72, -0.6], { tess: 1 }); d.box(GREY, [0.08, 0.7, 0.08], [9.75, Y + 0.35, -0.6], { tess: 1 }); solid(b, [0.75, 0.76, 0.6], [9.75, Y + 0.38, -0.6], false, 'wood'); b.prop('playing_cards', 9.7, Y + 0.742, -0.55, 25); b.prop('ashtray', 9.98, Y + 0.742, -0.7, 0); b.prop('clipboard', 9.5, Y + 0.742, -0.65, 80);
  for (const x of [9.12, 10.42]) { d.box(RIM, [0.36, 0.42, 0.36], [x, Y + 0.21, -0.6], { tess: 9 }); d.box('leather_brown', [0.38, 0.06, 0.38], [x, Y + 0.45, -0.6], { tess: 9, bevel: 0.02 }); solid(b, [0.38, 0.48, 0.38], [x, Y + 0.24, -0.6], false, 'fabric'); }
  d.box(DARK, [0.2, 0.3, 0.09], [10.5, Y + 1.35, -0.9], { tess: 9 }); d.box(DARK, [0.055, 0.22, 0.06], [10.46, Y + 1.36, -0.83], { tess: 9, bevel: 0.02 }); d.box('painted_metal_red', [0.03, 0.03, 0.02], [10.55, Y + 1.44, -0.85], { tess: 9 });
  /* a step and a handle under the hatch to the crawl above */ d.box(RIM, [0.18, 0.03, 0.34], [12.84, Y + 0.62, 0], { tess: 9 }); d.tube(STEEL, [[12.93, Y + 1.12, -0.3], [12.86, Y + 1.12, -0.3], [12.86, Y + 1.12, 0.3], [12.93, Y + 1.12, 0.3]], 0.013, { seg: 5 });
  b.prop('toilet', 12.5, Y, 1.92, 180); b.prop('fire_extinguisher', 7.76, Y + 0.6, 1.4, 90);
}

function plant(b: LevelBuilder) {
  const d = b.detail;
  for (const x of [5.05, 5.7, 6.35]) b.prop('radio_rack', x, 0, -1.96, 0); b.prop('server_rack', 7.75, 0, -1.62, 0, { on: true });
  // two packs that make the air, their pipe to the bay, four bottles of oxygen for the wall sockets
  for (const [i, x] of [5.3, 6.6].entries()) { d.box('machinery_panel', [1.0, 1.0, 0.7], [x, 0.55, 1.6], { uv: 'fit', tess: 1 }); d.cyl(RIM, 0.3, 0.3, 0.5, [x + 0.1, 1.35, 1.62], { seg: 14 }); d.cyl(STEEL, 0.34, 0.34, 0.06, [x + 0.1, 1.5, 1.62], { seg: 14 }); d.tube(i ? 'painted_metal_red' : 'pipe_lagged', [[x + 0.1, 1.6, 1.62], [x + 0.1, 2.08, 1.62], [8.0, 2.08, 1.62 - i * 0.3], [9.88, 2.08, 1.62 - i * 0.3]], 0.1, { seg: 8 }); solid(b, [1.0, 1.75, 0.75], [x, 0.87, 1.62]); }
  for (let i = 0; i < 4; i++) { const x = 8.5 + i * 0.27; d.cyl('painted_metal_green', 0.11, 0.11, 1.2, [x, 0.66, -0.72], { seg: 10 }); d.sphere('painted_metal_green', [0.11, 0.09, 0.11], [x, 1.26, -0.72], { seg: 10, rings: 4 }); d.cyl('brass#spec0.4', 0.025, 0.025, 0.12, [x, 1.38, -0.72], { seg: 6 }); } d.box(STEEL, [1.15, 0.05, 0.03], [8.9, 0.95, -0.59], { tess: 9 }); solid(b, [1.1, 1.4, 0.3], [8.9, 0.7, -0.73]);
  for (const z of [-1.2, 0, 1.0]) d.box('cable_bundle', [PLANT.x1 - PLANT.x0 - 1.7, 0.08, 0.1], [6.4, DECK.under - 0.06, z], { tess: 1.5 });
  /* the walls are those of an aircraft: ribs, stringers between them, on the wall towards the nose a riveted panel, and cables that come down beside it */ { const T = DECK.under, w = PLANT.x0;
    for (const z of [-1.55, -0.78, 0.78, 1.45]) d.box('m11_rib', [0.05, T, 0.06], [w + 0.025, T / 2, z], { tess: 1.2 }); for (const y of [0.42, 1.98]) d.box('m11_stringer', [0.035, 0.03, 4.0], [w + 0.018, y, 0], { tess: 2 });
    for (const x of [5.0, 5.95, 7.3, 8.1, 9.2]) d.box('m11_rib', [0.06, T, 0.05], [x, T / 2, 1.975], { tess: 1.2 }); for (const y of [0.42, 1.98]) d.box('m11_stringer', [PLANT.x1 - w - 0.75, 0.03, 0.035], [(w + PLANT.x1 - 0.75) / 2, y, 1.982], { tess: 2 });
    for (const x of [7.15, 8.0]) d.box('m11_rib', [0.06, T, 0.05], [x, T / 2, -1.975], { tess: 1.2 });
    d.box('m7_alu', [0.012, 1.2, 1.36], [w + 0.03, 1.2, 0], { tess: 0.9, tint: 0.7 }); for (const y of [0.64, 1.76]) for (let i = 0; i < 9; i++) d.cyl(STEEL, 0.011, 0.011, 0.012, [w + 0.04, y, -0.64 + i * 0.16], { seg: 6, rot: [0, 0, H] }); for (const z of [-0.64, 0.64]) for (let i = 1; i < 7; i++) d.cyl(STEEL, 0.011, 0.011, 0.012, [w + 0.04, 0.64 + i * 0.16, z], { seg: 6, rot: [0, 0, H] });
    d.box('cable_bundle', [0.07, 0.09, 3.0], [w + 0.06, 2.12, 0], { tess: 1.5 }); d.box('cable_bundle', [0.06, 1.6, 0.09], [w + 0.055, 1.3, 1.1], { tess: 1.5 }); d.box('painted_metal_grey_c', [0.12, 0.3, 0.24], [w + 0.07, 0.5, 1.1], { tess: 9 }); for (const y of [0.95, 1.5, 1.95]) d.box(STEEL, [0.075, 0.025, 0.12], [w + 0.055, y, 1.1], { tess: 9 }); }
}

function wells(b: LevelBuilder) {
  const d = b.detail;
  for (const s of [-1, 1]) {
    /* the main legs, folded in: the pieces of the prop as they stand when it is up */ for (const x of WHEELS.x) { const zm = s * 2.9, u = legPose(1), px = x - u.axle[0], py = WHEELS.y - u.axle[1], put = (part: string, [ax, ay]: number[], turn: number) => d.at([px + ax, py + ay, zm], [0, 0, turn], () => m11_wheel(d, { part })); put('mount', [0, 0], 0); put('wheels', u.axle, x); for (const k of ['leg', 'oleo', 'brace', 'brace_low', 'link', 'link_low'] as const) put(k, u[k].at, u[k].turn); solid(b, [WHEELS.r * 2 - 0.1, WHEELS.r * 2, 0.86], [x, WHEELS.y, zm]); }
    // hydraulic lines, a lamp, and on the left the hook with the harness that hangs there
    for (const y of [-0.2, -0.3]) d.tube(y < -0.25 ? 'painted_metal_red' : STEEL, [[WELL.x0, y, s * (WELL.z0 + 0.07)], [WELL.x1, y, s * (WELL.z0 + 0.07)]], 0.018, { seg: 5 });
    d.cyl(DARK, 0.05, 0.05, 0.08, [23.7, WELL.y1 - 0.05, s * 2.9], { seg: 8 });
  }
  b.prop('m11_hook', WELL.x1 - 0.135, HOOK[1] + 0.1, HOOK[2], -90);
}

function tail(b: LevelBuilder) {
  const d = b.detail, x0 = RAMP.x0, x1 = RAMP.x0 + RAMP.l;
  // the hinge of the ramp, its struts, a striped edge, the strap net at its end
  d.box(DARK, [0.05, 0.02, 4.1], [x0, 0.006, 0], { tess: 2 }); for (let z = -1.9; z < 2; z += 0.38) d.cyl(STEEL, 0.03, 0.03, 0.22, [x0, 0.02, z], { seg: 8, rot: [H, 0, 0] }); d.box('warning_stripe', [0.22, 0.008, 4.1], [x1 - 0.16, 0.006, 0], { tess: 9 });
  for (const s of [-1, 1]) { d.tube(STEEL, [[34.0, 2.7, s * 1.99], [36.0, 1.35, s * 1.99]], 0.055, { seg: 8 }); d.tube('silver#spec0.4', [[36.0, 1.35, s * 1.99], [37.6, 0.27, s * 1.99]], 0.034, { seg: 8 }); d.box(DARK, [0.2, 0.2, 0.1], [37.65, 0.2, s * 2.0], { tess: 9 }); for (const x of [34.0, 38.3]) { d.cyl(DARK, 0.09, 0.09, 0.06, [x, 3.08, s * 2.0], { seg: 10, rot: [H, 0, 0] }); d.sphere('glow_red', 0.07, [x, 3.08, s * 1.96], { seg: 10, rings: 5 }); } }
  // the upper door, folded up under the tail; a cable along the left wall to hook on to
  d.box('painted_metal_red', [3.5, 0.08, 2.8], [40.75, HOLD.y + 0.08, 0], { tess: 1.2, tint: 0.7 }); d.tube(STEEL, [[TAIL.x0 + 0.1, 2.2, -1.93], [TAIL.x1 - 0.1, 2.2, -1.93]], 0.012, { seg: 5 });
  // a rack with the ladder of the crew behind the door, on the right: room for one man behind it
  { const x = 33.95, z = 1.62; b.prop('m11_ladder', x, 0, z, 0); b.clipBox([0.14, 2.3, 0.66], [x, 1.2, z], 0, { surface: 'metal' }); }
  /* the box of the release on the right wall */ d.box('painted_metal_yellow', [0.3, 0.4, 0.12], [35.6, 1.25, 2.02], { tess: 9 }); d.box('painted_metal_red', [0.05, 0.22, 0.07], [35.6, 1.24, 1.93], { tess: 9, rot: [0.4, 0, 0] }); void RD;
}
