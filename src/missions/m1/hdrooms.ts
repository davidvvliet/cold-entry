import { GY } from './shell';
import type { RoomTable } from '../../core/hd/fitout'; import { lying, mark } from '../../core/hd/rooms'; import { repart } from '../../core/hd/repaint'; import { matInfo, type MeshBuilder, type V2, type V3 } from '../../core/mesh';
/** The end wall of the street by the ramp (city.ts): four windows and a door that were bare plates on the brick. Frames, sills and lintels, the door's casing and step, a rain pipe. */
function yard(d: MeshBuilder) {
  const S = GY + 2.5, Z = 14.22, W = 'enamel_white', C = 'concrete_wall_c', box = (m: string, w: number, h: number, t: number, x: number, y: number, bevel = 0.004) => d.box(m, [w, h, t], [x, y, Z + t / 2], { bevel, tint: m === W ? 0.62 : 1 });
  for (let i = 0; i < 4; i++) { const x = -20 + i * 3, y = S + 4.75, w = 1.1, h = 1.5; box(C, w + 0.4, 0.2, 0.05, x, y + h / 2 + 0.13, 0.008); box(C, w + 0.24, 0.07, 0.15, x, y - h / 2 - 0.065, 0.008);
    for (const s of [-1, 1]) { box(W, 0.07, h + 0.06, 0.09, x + s * w / 2, y); box(W, w, 0.07, 0.09, x, y + s * h / 2); } box(W, 0.05, h, 0.085, x, y); box(W, w, 0.045, 0.08, x, y + 0.32); }
  const x = -12.5; for (const s of [-1, 1]) box(W, 0.09, 2.16, 0.1, x + s * 0.53, S + 1.08); box(W, 1.15, 0.09, 0.1, x, S + 2.13); box(C, 1.5, 0.2, 0.05, x, S + 2.32, 0.008); box(C, 1.4, 0.05, 0.4, x, S + 0.025, 0.008); box('galvanised', 0.96, 0.24, 0.056, x, S + 0.2); box('galvanised', 0.035, 0.15, 0.062, x + 0.4, S + 1.05); box('galvanised', 0.13, 0.022, 0.1, x + 0.36, S + 1.07);
  const px = -15.5; d.tube('pipe', [[px, S + 0.12, Z + 0.09], [px, 1.88, Z + 0.09]], 0.05, { seg: 12 }); for (let y = S + 0.8; y < 1.8; y += 1.7) box('galvanised', 0.15, 0.03, 0.15, px, y, 0.003);
}
export default {
  style: 'office',
  skins: [
    { mat: 'woodchip', size: 1.15 }, // chips of 3 to 10 mm
    { mat: 'garage_wall_stripe', size: [2.6, 2.9], top: -5.1 }, // grey paint to 1.3 m with the red stripe over it, bare concrete above; the picture used to start again at eye height
    { mat: 'tread_plate', size: 0.4 }, // bars of 3 cm
    { mat: 'tread_plate_b', to: 'lift_wall', size: 1.4 }, // the car of the goods lift: tread plate is for the floor, its walls are painted sheet
    { mat: 'carpet_exec', to: 'carpet_wine', size: 2, in: ['suite'] }, // deep pile, darker than the classic red: under warm lamps that one turned the whole room pink
  ],
  rooms: { lobby: 'hall', wc: 'tile', plant: 'concrete', store: 'concrete', goods: 'concrete', garage: 'concrete', ramp: { style: 'concrete', switch: 'none', socket: 'none' }, server: { wear: 0.2, litter: 0 }, corrN: { litter: 0.15 }, corrW: { litter: 0 }, corrS: { litter: 0.3 }, pool: { litter: 0.9 }, archive: { litter: 0.9 }, suite: { style: 'palace', case: 'none', sill: 'none', top: 'cove', switchAt: 1.1, wall: 'panels' }, ante: { foot: 'high', wear: 0.2, litter: 0.15 }, meeting: { foot: 'high', wear: 0.2, litter: 0.2 } },
  own: (k) => { for (const [x, z, w, d] of [[36.0, 3.1, 0.796, 0.996], [36.6, 6.4, 0.996, 0.796]]) k.m.box('galvanised', [w, 0.78, d], [x, 2.31, z], { bevel: 0.002 }); // zinc sheet round the supply ducts of the two air units: the unit's own plain metal looked like felt
    for (const y of [0, GY]) for (const [w, h, d, x, u, z] of [[2.7, 0.04, 2.7, 36.2, 2.52, 31.41], [2.7, 2.5, 0.04, 36.2, 1.27, 32.74], [0.04, 2.5, 2.7, 34.87, 1.27, 31.41], [0.04, 2.5, 2.7, 37.53, 1.27, 31.41]]) k.b.detail.box('painted_metal_grey_c', [w, h, d], [x, y + u, z]); // the lift cars stand in a void: a shell nobody sees, so that the glow of the town does not slip in along their edges
    k.b.prop('persian_rug', 5.7, 0, 7.35, 0, { w: 3.4, d: 2.8 }); // the empty half of the director's suite
    // the woven border of its carpet, 30 cm from the walls: a green band between two threads of old gold; and the way from the door to the desk
    const v = k.room('suite'), ring = (mat: string, d: number, w: number, y: number, tint: number) => { const [x0, z0, x1, z1] = [v.min[0] + d, v.min[2] + d, v.max[0] - d, v.max[2] - d], s = matInfo(mat).size, q = (a: number, b: number, c: number, e: number) => { const n = Math.max(1, Math.round(Math.max(c - a, e - b) / 0.5)), t = c - a > e - b, P = (i: number, j: number): V3 => t ? [a + (c - a) * i / n, y, e + (b - e) * j] : [a + (c - a) * j, y, e + (b - e) * i / n]; for (let i = 0; i < n; i++) { const p = t ? [P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)] : [P(i, 0), P(i, 1), P(i + 1, 1), P(i + 1, 0)]; k.m.quad(mat, p[0], p[1], p[2], p[3], { uv: p.map((g) => [g[0] / s, -g[2] / s]) as [V2, V2, V2, V2], tint }); } }; q(x0, z0, x1, z0 + w); q(x0, z1 - w, x1, z1); q(x0, z0 + w, x0 + w, z1 - w); q(x1 - w, z0 + w, x1, z1 - w); };
    ring('carpet_exec_b', 0.3, 0.11, 0.0009, 0.9); ring('cardboard', 0.285, 0.015, 0.001, 0.85); ring('cardboard', 0.41, 0.015, 0.001, 0.85);
    repart(k.b.detail, 'plastic_white#spec0.25', 'painted_metal_grey#spec0.25', 0.55, (p) => p[0] < -18.8 && p[2] > 17 && p[2] < 22.2 && p[1] < GY + 4.6); // the van in the dark street: white, it shone there like a lamp
    yard(k.b.noshadow); // not k.m: the street lies outside every room, and what is there is taken off it (trim in rooms.ts)
    lying(k.m, [4.7, 0, 5.0], 0, () => mark(k.m, 'track', 2.55, 0, 5.1, 0.85, false, 1.6, 0.3, 0.0016)); },
} satisfies RoomTable;
