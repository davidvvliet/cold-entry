/** Agua Honda from outside: what the works of 1941 were proud of. shell.ts builds the bones (ribs, windows, gutters), this adds brickwork, roofs, lettering, iron and forty years of rain. Drawing only. */
import type { LevelBuilder } from '../../world/builder';
import { Pen, outside, part, stone, top, type House, type Wall } from '../../world/outside';
import type { V3 } from '../../core/mesh';

const CO = 'pen_concrete', RE = 'm8_render', RU = 'rust_metal', GA = 'galvanised_b', GR = 'painted_metal_green_b';
/** Row of brick teeth under the eaves beam, between the ribs. */
const teeth = (P: Pen, x0: number, x1: number, y: number) => { const n = Math.floor((x1 - x0) / (P.fine ? 0.24 : 0.6)); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n, w = P.fine ? 0.055 : 0.14; P.block('brick_painted_b', x - w, x + w, y - 0.13, y, 0, 0.075, { own: true, seed: i, ch: 0.004, tint: 0.86 + 0.2 * P.h(i, x0) }); } P.block('brick_painted_b', x0, x1, y - 0.2, y - 0.14, 0, 0.035, { ch: 0.003, tint: 0.9 }); };
/** Staff gauge: white enamel, black fields every ten centimetres, a figure at each metre. */
const gauge = (P: Pen, x: number, y0: number, y1: number, first: number) => { P.block('enamel_white', x - 0.09, x + 0.09, y0, y1, 0, 0.018, { own: true, ch: 0.002, tint: 0.8 }); for (let i = 0; i < (y1 - y0) * 10 - 0.5; i++) { const s = i % 2 ? 0 : 0.08; P.quad('hull_black', [x - 0.085 + s, y0 + i * 0.1 + 0.004, 0.0195], [x - 0.01 + s, y0 + i * 0.1 + 0.004, 0.0195], [x - 0.01 + s, y0 + i * 0.1 + 0.05, 0.0195], [x - 0.085 + s, y0 + i * 0.1 + 0.05, 0.0195], { tint: 0.8 }); } for (let m = 0; m < y1 - y0 - 0.4; m++) { P.block('enamel_white', x + 0.1, x + 0.36, y0 + m + 0.02, y0 + m + 0.32, 0, 0.02, { own: true, ch: 0.002, tint: 0.8 }); part.number(P, 'en', (first + m) % 10, x + 0.23, y0 + m + 0.17, 0.24, { z: 0.024, tint: 0.06 }); } };

export const HOUSES: Record<string, House> = {
  // 1941: turbine hall. Concrete skeleton, brick between, a saw-tooth course under the eaves, asbestos roof with panes in it, the firm's name on the gable that looks at the road
  hall: {
    tess: 1.4, box: [-9, 12, 4.5, 9.9, 15.7, 19.9], sides: 'nse', lang: 'es', stuff: { wall: 'brick_painted_b', brick: 'terracotta', bt: 0.5, stone: CO, trim: CO, wood: GR, tin: GA }, wear: 0.95,
    roof: { kind: 'gable', ridge: 'x', rise: 2.2, over: 0.5, verge: 0.45, cover: 'wave', mat: 'corrugated_b', patch: 'corrugated_c', gable: 'brick_painted_b', ends: ['gable', 'gable'], gutter: false, rafters: 'castle_wood_b', trim: CO, snow: false },
    own: {
      n: (w) => { const { P } = w; for (const [a, c] of [[-7.2, -4.0], [-4.0, -0.8], [-0.8, 2.4], [2.4, 5.6], [5.6, 8.8]]) teeth(P, w.x(c) + 0.22, w.x(a) - 0.22, 3.47); part.fuseBox(P, w.x(-8.0), 1.1, 0.42, 0.56, { lang: 'es' }); part.cable(P, [[w.x(-8.0), 1.66], [w.x(-8.0), 3.3], [w.x(-7.0), 3.3]], { r: 0.014 }); },
      s: (w) => {
        const { P } = w; for (const [a, c] of [[-7.2, -4.0], [-4.0, -0.8], [-0.8, 2.4], [2.4, 5.6], [5.6, 8.8]]) teeth(P, w.x(a) + 0.22, w.x(c) - 0.22, 3.47);
        // where the three wires come in: porcelain through a slab of slate, a lattice to hold them
        for (const [i, x] of [-3.5, -2.6, -1.7].entries()) { const u = w.x(x); P.block('hull_black', u - 0.16, u + 0.16, 3.1, 3.42, 0, 0.03, { own: true, ch: 0.004, tint: 0.9 }); P.knob('enamel_white', P.fine ? [[0.05, 0.02], [0.075, 0.05], [0.05, 0.08], [0.07, 0.11], [0.045, 0.14], [0.065, 0.17], [0.03, 0.2], [0, 0.22]] : [[0.07, 0.02], [0.05, 0.2], [0, 0.22]], u, 3.26, 0, { tint: 0.85 }); P.tube('plastic_black', [[u, 3.26, 0.2], [u + 0.03, 2.9, 0.6], [u + 0.1 * (i - 1), 2.1, 1.15]], 0.014, { seg: 6 }); }
      },
      e: (w) => {
        const { P } = w; for (const [a, c] of [[4.7, 6.4], [11.0, 12.05], [12.05, 14.6], [14.6, 18.2], [18.2, 19.7]]) teeth(P, w.x(c) + 0.22, w.x(a) - 0.22, 3.47);
        part.sign(P, 'es', 'danger', w.x(5.55), 1.95, 0.62); part.sign(P, 'es', 'post', w.x(11.5), 3.02, 0.36); part.firePoint(P, w.x(18.9), 0.35, 'es'); leaves(P, w.x(8.7));
      },
    },
    crown: (P, k) => {
      // the gable to the east: string course on the skeleton's beam, a round light with a brick ring and slats, the name below it; the west one has the light only
      for (const [side, x, yaw] of [['e', 9.9, 90], ['w', -9, -90]] as const) P.at([x, 0, 12.2], [0, yaw * Math.PI / 180, 0], () => {
        const cy = 17.05, r = 0.38, n = P.fine ? 26 : 14; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, m = r + 0.12; P.brick('terracotta', Math.cos(a) * m, cy + Math.sin(a) * m, P.fine ? 0.075 : 0.235, 0.2, 0.05, a - Math.PI / 2, 0.42 + 0.16 * P.h(i, 3)); }
        P.knob('hull_black', [[r + 0.03, 0.006], [0, 0.006]], 0, cy, 0, { seg: 20, tint: 0.4 }); for (let y = -r + 0.05; y < r; y += P.fine ? 0.085 : 0.17) { const h = Math.sqrt(Math.max(0, r * r - y * y)); if (h > 0.05) P.bar(GR, [-h, cy + y, 0.03], [h, cy + y, 0.03], 0.055, 0.012, { up: [0, 0.75, 0.66], tint: 0.8 }); }
        if (side === 'e') { P.block(CO, -3.6, 3.6, 15.86, 15.94, 0, 0.05, { ch: 0.006, tint: 0.95 }); part.sign(P, 'es', 'ghost', 0, 16.33, 3.7, { z: P.fine ? 0.006 : 0.014, tint: 1.15 }); }
        for (const q of [-1, 1]) part.anchor(P, q * 3.0, 16.15, 'plate'); part.washed(P, 0, cy - 0.45, 0.7, 0.9, 'rust', { z: 0.01 });
      });
      // lightning rods on the ridge, their strap down both gables; the cowls have a walkway
      for (const x of [-8.6, 0.5, 9.5]) { const y = k.y(x, 12.2) + 0.1; P.tube(RU, [[x, y, 12.2], [x, y + 1.5, 12.2]], 0.012, { seg: 6 }); P.pot('brass', [[0.012, 0], [0.018, 0.03], [0, 0.16]], [x, y + 1.48, 12.2], { seg: 7 }); } P.tube(RU, [[-9.4, k.y(0, 12.2) + 0.12, 12.24], [10.3, k.y(0, 12.2) + 0.12, 12.24]], 0.008, { seg: 5 });
      top.roofLadder(P, k.box, k.roof!, 's', 12.6, { to: 0.98 });
      for (const s of [-1, 1]) for (const [a, c] of [[-5.2, -2.9], [2.4, 4.7]]) { // panes of wired glass among the sheets, brown with moss
        const z = (t: number) => 12.2 + s * t, Y = (t: number) => k.y(0, z(t)) + 0.115, q: V3[] = s > 0 ? [[a, Y(4.6), z(4.6)], [c, Y(4.6), z(4.6)], [c, Y(2.4), z(2.4)], [a, Y(2.4), z(2.4)]] : [[c, Y(4.6), z(4.6)], [a, Y(4.6), z(4.6)], [a, Y(2.4), z(2.4)], [c, Y(2.4), z(2.4)]]; P.quad('glass_dirty', q[0], q[1], q[2], q[3], { own: true, tint: 0.75 });
        for (let i = 0; i <= 5; i++) { const x = a + (c - a) * i / 5; P.bar(GR, [x, Y(4.65) + 0.012, z(4.65)], [x, Y(2.35) + 0.012, z(2.35)], 0.035, 0.03, { up: [0, 1, 0], tint: 0.7 }); }
      }
    },
  },
  // the gatehouse, same year: rendered, rounded in the taste of the time, three lines run round it like the marks of high water
  gatehouse: {
    box: [8, 12, -3.2, 14.8, 15.3, 3.2], lang: 'es', stuff: { wall: RE, brick: CO, bt: 1, stone: CO, trim: RE, wood: GR, tin: GA }, wear: 1,
    plinth: { h: 0.34, out: 0.06, mat: CO, tint: 0.85 }, bands: [{ y: 2.28, h: 0.07, out: 0.035, tint: 1.08 }, { y: 2.42, h: 0.07, out: 0.035, tint: 1.08 }, { y: 2.56, h: 0.07, out: 0.035, tint: 1.08 }], top: { kind: 'cornice', out: 0.1, h: 0.26 }, window: { head: 'none', sill: 'stone' }, door: { head: 'none' },
    own: {
      w: (w) => { const { P } = w, d = w.x(1.6); canopy(P, d, 2.2, 0.62); part.sign(P, 'es', 'house', w.x(-0.55), 2.2, 0.9); part.fuseBox(P, w.x(-2.5), 0.95, 0.4, 0.56, { lang: 'es' }); part.cable(P, [[w.x(-2.5), 1.52], [w.x(-2.5), 2.18], [d - 0.3, 2.18]], { r: 0.012 }); part.bare(P, w.x(2.75), 0.8, 0.5, 0.7, 'brick_c', RE, 5); },
      e: (w) => { const { P } = w; canopy(P, w.x(-0.7), 2.2, 0.6); part.sign(P, 'es', 'danger', w.x(-2.2), 1.6, 0.52); part.bare(P, w.x(2.8), 0.62, 0.45, 0.5, 'brick_c', RE, 9); P.decal(part.CRACK[0], part.CRACK[1], w.x(0.45), 1.35, 0.7, 1.8); },
      s: (w) => {
        const { P } = w; // blank wall to the terrace: a niche with a bench of concrete, the year cast over it, a lifebelt hook
        for (const [i, c] of [...'1941'].entries()) part.number(P, 'es', +c, w.x(11.4) + (i - 1.5) * 0.36, 1.92, 0.42, { z: 0.012, tint: 0.35 }); P.block(CO, w.x(11.4) - 0.95, w.x(11.4) + 0.95, 1.62, 1.68, 0, 0.05, { ch: 0.004 });
        for (const q of [-1.05, 1.05]) P.block(RE, w.x(11.4) + q - 0.07, w.x(11.4) + q + 0.07, 0.34, 2.2, 0, 0.05, { ch: 0.01, tint: 1.05 }); part.bare(P, w.x(14.0), 1.05, 0.8, 0.9, 'brick_c', RE, 3); P.decal(part.CRACK[0], part.CRACK[1], w.x(9.0), 1.2, 0.8, 2.0, { flip: true });
      },
      n: (w) => { const { P } = w; P.tube(GA, [[w.x(8.5), 0.05, 0.03], [w.x(8.5), 3.0, 0.03]], 0.02, { seg: 7 }); for (const x of [9.0, 14.2]) part.washed(P, w.x(x), 1.0, 0.7, 1.0, 'lime', { z: 0.01 }); part.bare(P, w.x(14.35), 1.9, 0.6, 0.5, 'brick_c', RE, 13); },
    },
    crown: (P) => {
      const y = 15.5; top.ventilator(P, 12.6, -0.9, y + 0.16, 0.26); // roof: cowl of the stove, a mast with stays for the telephone line to the province, a kerb
      P.tube(RU, [[9.2, y, 1.9], [9.2, y + 3.2, 1.9]], 0.03, { seg: 8 }); for (const [i, h] of [2.7, 3.0].entries()) { P.bar('castle_wood_b', [8.75, y + h, 1.9], [9.65, y + h, 1.9], 0.07, 0.07); for (const q of [-0.36, 0.36]) P.pot('enamel_white', [[0.03, 0], [0.042, 0.03], [0.025, 0.06], [0.036, 0.085], [0, 0.11]], [9.2 + q, y + h + 0.035, 1.9], { seg: 8, tint: 0.85 - i * 0.1 }); }
      for (const [a, c] of [[8.1, 3.1], [10.6, 3.0], [9.2, -0.6]]) P.tube(GA, [[9.2, y + 2.4, 1.9], [a, y, c]], 0.006, { seg: 4 });
    },
  },
  // the east bank, cut back in 1939 and held by split granite; the ground before it is lake bed, sill of the spillway, then the basin
  ...bank('bank_lake', 22.93, -38, -3.6, () => 7, 0.11), ...bank('bank_sill', 23, -3.6, 4, () => 10, 0), ...bank('bank_river', 22.93, 4, 30, (z) => (z < 15 ? 4.4 : 1), 0.11),
  // terrace of the powerhouse: the slope behind it and beside it. People walk here: nothing stands out more than ten centimetres
  slope: { box: [-12.6, 12, 23.6, 14.9, 14.6, 30], sides: 'n', lang: 'es', stuff: { wall: 'rock' }, wear: 0, own: { n: stones({ course: 0.42, long: 0.8, weep: 2.7, butt: { every: 3.9, out: 0.1, w: 0.7 }, cope: CO }) } },
  terrace: { box: [-12.6, 12, 8.6, -12.3, 14.2, 23.6], sides: 'e', lang: 'es', stuff: { wall: 'rock' }, wear: 0, own: { e: stones({ course: 0.42, long: 0.8, weep: 2.9, butt: { every: 3.75, out: 0.1, w: 0.7 }, cope: CO }) } },
  // the hill under the villa, seen when the lake is let down
  hill: { box: [-30, -2, -12.4, -12.4, 12, -3.2], sides: 'e', lang: 'es', stuff: { wall: 'rock' }, wear: 0, own: { e: stones({ course: 0.62, long: 1.1, weep: 3.1, butt: { every: 4.6, out: 0.35 }, cope: CO, ground: () => 7 }) } },
  // abutment to the river, 14 m high: poured in lifts between open joints, counterforts, drains, the firm's name for whoever comes up the river
  abutment: {
    tess: 4,
    box: [-30, -2, 3.2, 14.9, 12, 30], sides: 's', lang: 'es', stuff: { wall: 'dam_tide', trim: CO }, poured: 0, wear: 0.5, splash: false,
    own: {
      s: (w) => {
        const { P } = w; P.quad('dam_tide', [0, 0.8, 0], [w.L, 0.8, 0], [w.L, w.H, 0], [0, w.H, 0]); // the game's own end of the dam is hidden rock
        for (const x of [-7.4, -2.8, 1.8, 6.4, 11.0]) { const u = w.x(x); P.quad('hull_black', [u - 0.02, 0, 0.004], [u + 0.02, 0, 0.004], [u + 0.02, 13.6, 0.004], [u - 0.02, 13.6, 0.004], { tint: 0.5 }); part.washed(P, u + 0.1, 11.4, 1.1, 4.6, 'lime', { z: 0.014 }); }
        for (const x of [-9.7, -5.1, 13.3]) { const u = w.x(x); for (const [a, c, z0, z1] of [[0, 5, 0.7, 0.55], [5, 9.5, 0.5, 0.35], [9.5, 12.9, 0.3, 0.15]]) { P.quad('dam_tide', [u - 0.55, a, z0], [u + 0.55, a, z0], [u + 0.55, c, z1], [u - 0.55, c, z1], { tint: 1.05 }).quad('dam_tide', [u - 0.55, a, 0], [u - 0.55, a, z0], [u - 0.55, c, z1], [u - 0.55, c, 0], { tint: 0.9 }).quad('dam_tide', [u + 0.55, a, z0], [u + 0.55, a, 0], [u + 0.55, c, 0], [u + 0.55, c, z1], { tint: 0.9 }); P.quad(CO, [u - 0.55, c, z1], [u + 0.55, c, z1], [u + 0.55, c + 0.1, 0], [u - 0.55, c + 0.1, 0], { tint: 1.1 }); } }
        for (const [x, y] of [[-0.6, 3.2], [4.1, 3.2], [8.7, 3.2], [-0.6, 7.4], [8.7, 7.4]]) { const u = w.x(x); P.knob(CO, P.fine ? [[0.24, 0], [0.24, 0.12], [0.17, 0.12], [0.17, 0.02]] : [[0.24, 0], [0.24, 0.12], [0.17, 0.12]], u, y, 0, { seg: 16 }); P.knob('hull_black', [[0.17, 0.03], [0, 0.03]], u, y, 0, { tint: 0.25 }); part.washed(P, u, y - 0.15, 0.9, 2.6, 'lime', { z: 0.014 }); part.washed(P, u + 0.05, y - 0.15, 0.4, 1.6, 'rust', { z: 0.018 }); }
        part.sign(P, 'es', 'ghost', w.x(2.3), 10.1, 12.4, { z: 0.016, tint: 1.3 }); part.ladder(P, w.x(12.0), 0, 13.9); if (P.fine) part.cage(P, w.x(12.0), 2.4, 13.8);
        P.run(CO, [[0, 13.62], [0.16, 13.68], [0.2, 13.74], [0.2, 13.98], [0, 14.02]], 0, w.L, null, null, { tint: 1.05 });
      },
    },
  },
  brow: { tess: 1.6, box: [-12.6, 12, 23.6, 14.9, 14.6, 30], sides: 's', lang: 'es', stuff: { wall: 'rock' }, wear: 0, own: { s: (w) => { stones({ course: 0.45, long: 0.9, butt: { every: 4.6, out: 0.22 }, cope: CO, moss: true })(w); const { P } = w, n = Math.round(w.L / 2.3); for (let i = 0; i <= n; i++) { const x = 0.1 + (w.L - 0.2) * i / n; P.tube('painted_metal_grey', [[x, 2.6, -0.12], [x, 3.66, -0.12]], 0.022, { seg: 7 }); } for (const y of [3.12, 3.66]) P.tube('painted_metal_grey', [[0.1, y, -0.12], [w.L - 0.1, y, -0.12]], 0.022, { seg: 7 }); } } },
  // the intake: walls poured in lifts, a steel nose against driftwood, the staff the keeper reads every morning
  intake: {
    box: [8.7, 5, -5, 11.8, 12, -3.2], sides: 'new', lang: 'es', stuff: { wall: 'dam_tide', stone: CO, trim: CO, iron: RU }, poured: 0.2, wear: 0.9, splash: false,
    own: {
      n: ({ P }) => { for (const x of [0.04, 3.06]) P.block(RU, x - 0.035, x + 0.035, 0.1, 6.6, 0, 0.16, { own: true, turn: true, ch: 0.003, tint: 0.85 }); if (P.fine) for (const x of [0.04, 3.06]) for (let y = 0.5; y < 6.5; y += 0.6) P.knob(RU, [[0.016, 0], [0.013, 0.008], [0, 0.011]], x, y, 0.16, { seg: 6 }); gauge(P, 0.22, 1.0, 6.4, 6); for (const [x, y, k] of [[2.92, 6.3, 'lime'], [0.6, 6.5, 'rust'], [2.6, 4.2, 'rust']] as const) part.washed(P, x, y, 0.4, 1.6, k, { z: 0.02 }); },
      e: ({ P }) => { part.anchor(P, 0.9, 5.2); part.anchor(P, 0.9, 2.4); part.washed(P, 0.9, 6.6, 1.2, 2.4, 'lime', { z: 0.012 }); part.washed(P, 0.9, 4.9, 0.5, 1.4, 'rust', { z: 0.016 }); },
      w: ({ P }) => { part.washed(P, 1.3, 6.7, 0.9, 2.2, 'lime', { z: 0.012 }); part.washed(P, 0.4, 5.2, 0.5, 1.8, 'runs', { z: 0.014 }); },
    },
  },
};
/** The two leaves of the loading gate, painted anew in 1970 and rusting since where water stands: below the rails, round the rivets, along the foot. */
function leaves(P: Pen, x: number) {
  const z = 0.086, M = 'painted_metal_green'; for (const [i, q] of [-0.76, 0.76].entries()) { P.quad(M, [x + q - 0.745, 0.02, z], [x + q + 0.745, 0.02, z], [x + q + 0.745, 3.02, z], [x + q - 0.745, 3.02, z], { own: true, seed: 2 + i * 3, tint: 0.8 });
    for (const y of [1.05, 1.95, 2.9]) { for (let k = 0; k < 3; k++) { const h = P.h(i * 5 + k, y); part.washed(P, x + q + (k - 1) * 0.46 + (h - 0.5) * 0.3, y, 0.22 + 0.2 * h, 0.25 + 0.55 * h, 'rust', { z: z + 0.002 }); } if (P.fine) for (let k = 0; k < 10; k++) P.knob(RU, [[0.013, 0], [0.011, 0.006], [0, 0.009]], x + q - 0.68 + k * 0.151, y + 0.075, z, { seg: 6, tint: 0.8 }); }
    P.decal(part.MOSS[0], [0, 512 / 1024, 1, 192 / 1024], x + q, 0.22, 1.49, 0.4, { rep: 0.35, u: i * 0.4, z: z + 0.003 }); part.washed(P, x + q * 0.12, 2.9, 0.16, 2.2, 'rust', { z: z + 0.0025 }); }
}
/** A stretch of the east bank between two places along the river; `ground` tells how high the bed lies there, measured from the wall's foot at y -2. */
function bank(name: string, x: number, z0: number, z1: number, ground: (z: number) => number, out: number): Record<string, House> { return { [name]: { tess: 2.2, box: [x, -2, z0, 26, 15, z1], sides: 'w', lang: 'es', stuff: { wall: 'rock' }, wear: 0, own: { w: stones({ course: 0.62, long: 1.15, weep: 3.4, butt: out ? { every: 5.2, out, w: 1.1 } : null, cope: CO, ground: (u) => ground(z0 + u) }) } } }; }
/** Takes the plain face of a wall away and builds it of stones. */
function stones(o: stone.Masonry, x0 = 0, x1?: number) { return (w: Wall) => { const e = x1 ?? w.L, lo = Math.max(0, Math.min(o.ground?.(x0) ?? 0, 0)); w.cut(x0, e, lo, w.H - lo); stone.masonry(w.P, x0, e, w.H, o); }; }
/** Slab over a door with a rounded nose and three grooves, cast with the wall. */
function canopy(P: Pen, x: number, y: number, deep: number) { const n = P.fine ? 7 : 3, prof = Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = -Math.PI / 2 + Math.PI * i / n; return [deep - 0.07 + Math.cos(a) * 0.07, y + 0.07 + Math.sin(a) * 0.07]; }); P.run(CO, [[0, y], ...prof, [0, y + 0.16]], x - 0.75, x + 0.75, null, null, {}); part.washed(P, x - 0.55, y - 0.02, 0.35, 0.7, 'lime', { z: 0.01 }); }
export const outsides = (b: LevelBuilder) => outside(b, HOUSES);
