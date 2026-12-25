import type { RoomTable } from '../../core/hd/fitout'; import { lying, mark } from '../../core/hd/rooms'; import { matInfo, type V2, type V3 } from '../../core/mesh';
export default {
  style: 'office',
  skins: [
    { mat: 'woodchip', size: 1.15 }, // chips of 3 to 10 mm
    { mat: 'garage_wall_stripe', size: [2.6, 2.9], top: -5.1 }, // grey paint to 1.3 m with the red stripe over it, bare concrete above; the picture used to start again at eye height
    { mat: 'tread_plate', size: 0.4 }, { mat: 'tread_plate_b', size: 0.6 }, // bars of 3 cm
    { mat: 'carpet_exec', to: 'carpet_wine', size: 2, in: ['suite'] }, // deep pile, darker than the classic red: under warm lamps that one turned the whole room pink
  ],
  rooms: { lobby: 'hall', wc: 'tile', plant: 'concrete', store: 'concrete', goods: 'concrete', garage: 'concrete', ramp: { style: 'concrete', switch: 'none', socket: 'none' }, server: { wear: 0.2, litter: 0 }, corrN: { litter: 0.15 }, corrW: { litter: 0 }, corrS: { litter: 0.3 }, pool: { litter: 0.9 }, archive: { litter: 0.9 }, suite: { style: 'palace', case: 'none', sill: 'none', top: 'cove', switchAt: 1.1, wall: 'panels' }, ante: { foot: 'high', wear: 0.2, litter: 0.15 }, meeting: { foot: 'high', wear: 0.2, litter: 0.2 } },
  own: (k) => { k.b.prop('persian_rug', 5.7, 0, 7.35, 0, { w: 3.4, d: 2.8 }); // the empty half of the director's suite
    // the woven border of its carpet, 30 cm from the walls: a green band between two threads of old gold; and the way from the door to the desk
    const v = k.room('suite'), ring = (mat: string, d: number, w: number, y: number, tint: number) => { const [x0, z0, x1, z1] = [v.min[0] + d, v.min[2] + d, v.max[0] - d, v.max[2] - d], s = matInfo(mat).size, q = (a: number, b: number, c: number, e: number) => { const n = Math.max(1, Math.round(Math.max(c - a, e - b) / 0.5)), t = c - a > e - b, P = (i: number, j: number): V3 => t ? [a + (c - a) * i / n, y, e + (b - e) * j] : [a + (c - a) * j, y, e + (b - e) * i / n]; for (let i = 0; i < n; i++) { const p = t ? [P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)] : [P(i, 0), P(i, 1), P(i + 1, 1), P(i + 1, 0)]; k.m.quad(mat, p[0], p[1], p[2], p[3], { uv: p.map((g) => [g[0] / s, -g[2] / s]) as [V2, V2, V2, V2], tint }); } }; q(x0, z0, x1, z0 + w); q(x0, z1 - w, x1, z1); q(x0, z0 + w, x0 + w, z1 - w); q(x1 - w, z0 + w, x1, z1 - w); };
    ring('carpet_exec_b', 0.3, 0.11, 0.0009, 0.9); ring('cardboard', 0.285, 0.015, 0.001, 0.85); ring('cardboard', 0.41, 0.015, 0.001, 0.85);
    lying(k.m, [4.7, 0, 5.0], 0, () => mark(k.m, 'track', 2.55, 0, 5.1, 0.85, false, 1.6, 0.3, 0.0016)); },
} satisfies RoomTable;
