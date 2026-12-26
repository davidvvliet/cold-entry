/** Agua Honda from outside: what the works of 1941 were proud of. shell.ts builds the bones (ribs, windows, gutters), this adds brickwork, roofs, lettering, iron and forty years of rain. Drawing only. */
import type { LevelBuilder } from '../../world/builder';
import { Pen, outside, weather, part, stone, top, type House, type Wall } from '../../world/outside';
import type { V3 } from '../../core/mesh';

const CO = 'pen_concrete', RE = 'm8_render', RU = 'rust_metal', GA = 'galvanised_b', GR = 'painted_metal_green_b', ST = 'castle_stone';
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
  // the church, sixty years under the lake: dressed stone round every opening, plaster coming off the rubble, silt where the water stood. All of it drawing: the blocks of corners and arches are shell.ts's, here is what lies between them
  church: {
    box: [-9.2, 5, -26, -1.8, 10.6, -14], sides: 'new', lang: 'es', stuff: { stone: ST, trim: ST }, wear: 0.9, plinth: { h: 0.46, out: 0.07, mat: ST, tint: 0.85 }, window: { head: 'none', sill: 'none' }, door: { head: 'none' },
    own: {
      n: (w) => { const { P } = w, x = 3.7; // the window over the altar, walled up before the water came
        P.poly('castle_stone_d', [...arc(x, 4.35, 0.56, 0, Math.PI, 12, 0.006), [x - 0.56, 2.5, 0.006], [x + 0.56, 2.5, 0.006]], { tint: 0.75 }); for (const s of [-1, 1]) jamb(P, x + s * 0.56, s, 2.5, 4.35); ring(P, x, 4.35, 0.56, 0.86, 0, Math.PI, 9, 0.05); P.run(ST, stone.drip(2.34, 0.16, 0.1), x - 0.9, x + 0.9, 'out', 'out', { tint: 0.9 });
        for (const [u, y, a, c, k] of [[1.35, 1.5, 1.1, 0.9, 3], [6.1, 3.9, 0.9, 1.3, 7], [5.6, 1.2, 1.2, 0.6, 11], [1.7, 4.5, 0.7, 0.6, 15]]) part.bare(P, u, y, a, c, 'castle_stone_d', 'm8_church_plaster', k); P.decal(part.CRACK[0], part.CRACK[1], 5.0, 2.3, 0.9, 2.4); silt(P, w.L); },
      e: (w) => { side(w); const { P } = w; for (const [z, y, a, c, k] of [[-15.6, 1.6, 0.9, 1.1, 4], [-22.4, 4.3, 1.3, 0.8, 8], [-16.6, 4.2, 0.7, 0.9, 12]]) part.bare(P, w.x(z), y, a, c, 'castle_stone_d', 'm8_church_plaster', k); P.decal(part.CRACK[0], part.CRACK[1], w.x(-22.2), 1.7, 0.8, 2.2, { flip: true }); },
      w: (w) => { side(w); const { P } = w; for (const [z, y, a, c, k] of [[-16.0, 3.9, 1.2, 0.9, 5], [-21.6, 1.7, 1.2, 1.2, 9], [-18.9, 1.0, 0.8, 0.5, 14]]) part.bare(P, w.x(z), y, a, c, 'castle_stone_d', 'm8_church_plaster', k); P.decal(part.CRACK[0], part.CRACK[1], w.x(-15.3), 2.0, 0.9, 2.4); },
    },
  },
  churchtower: {
    box: [-7.3, 5, -16.4, -3.7, 16.2, -13.3], sides: 's', lang: 'es', stuff: { stone: ST, trim: ST }, wear: 0.8, window: { head: 'none', sill: 'none' }, door: { head: 'none' }, moss: false,
    own: { s: (w) => { const { P } = w, x = w.x(-5.5);
      between(P, x, 2.55, 0.67, 1.01, 9, Math.PI / 8, 0.1, 0.105); between(P, x, 4.55, 0.54, 0.78, 12, Math.PI / 6, 0.15, 0.085); P.block(ST, x - 0.68, x + 0.68, 2.6, 2.79, 0, 0.06, { ch: 0.01, tint: 0.95 });
      part.washed(P, x, 3.7, 1.0, 0.8, 'lime'); part.washed(P, x - 1.25, 6.8, 0.5, 1.8, 'runs'); part.washed(P, x + 1.2, 6.8, 0.6, 1.4, 'lime'); part.bare(P, x + 1.3, 1.3, 0.5, 0.8, 'castle_stone_d', 'm8_church_plaster', 6); P.decal(part.CRACK[0], part.CRACK[1], x - 0.9, 8.8, 0.7, 1.7);
    } },
  },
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
/** Points on a circle, z out of the wall. */
const arc = (x: number, y: number, r: number, a0: number, a1: number, n: number, z: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });
/** One wedge of an arch between two angles (inner and outer edge may differ), standing z out of the wall, with its four sides. */
function wedge(P: Pen, x: number, y: number, r0: number, r1: number, a: [number, number], c: [number, number], z: number, tint: number) {
  const p = (r: number, t: number, d: number): V3 => [x + Math.cos(t) * r, y + Math.sin(t) * r, d], f = [p(r0, a[0], z), p(r1, a[1], z), p(r1, c[1], z), p(r0, c[0], z)], g = [p(r0, a[0], 0), p(r1, a[1], 0), p(r1, c[1], 0), p(r0, c[0], 0)]; P.quad(ST, f[0], f[1], f[2], f[3], { own: true, tint });
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; P.quad(ST, g[i], g[k], f[k], f[i], { own: true, tint: tint * 0.8 }); }
}
/** Ring of close-set stones with thin joints, the middle one proud. */
function ring(P: Pen, x: number, y: number, r0: number, r1: number, a0: number, a1: number, n: number, z: number) { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, c = a0 + (a1 - a0) * (i + 1) / n, key = i === (n - 1) / 2; wedge(P, x, y, r0, r1 + (key ? 0.07 : 0), [a + 0.006 / r0, a + 0.006 / r1], [c - 0.006 / r0, c - 0.006 / r1], z + (key ? 0.03 : 0), 0.84 + 0.2 * P.h(i, x + y)); } }
/** Stones between the proud blocks of an arch that shell.ts sets `step` apart; `half` is half a block's width along the ring. */
function between(P: Pen, x: number, y: number, r0: number, r1: number, blocks: number, step: number, half: number, z: number) { const full = blocks * step > 6.2; for (let i = 0; i < (full ? blocks : blocks - 1); i++) { const a = i * step, c = a + step, u = half - 0.012; wedge(P, x, y, r0, r1, [a + u / r0, a + u / r1], [c - u / r0, c - u / r1], z, 0.8 + 0.22 * P.h(i, y)); } }
/** Long and short stones beside an opening; s says to which side of the edge they lie. */
function jamb(P: Pen, x: number, s: number, y0: number, y1: number) { const n = Math.max(2, Math.round((y1 - y0) / 0.36)), h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const l = i % 2 ? 0.2 : 0.34; P.block(ST, Math.min(x, x + s * l), Math.max(x, x + s * l), y0 + i * h + 0.005, y0 + (i + 1) * h - 0.005, 0, 0.045, { own: true, ch: 0.01, tint: 0.84 + 0.2 * P.h(i, x) }); } }
/** Where the lake stood for a while it left a line of silt and lime. */
function silt(P: Pen, L: number) { for (const [y, k] of [[1.15, 0.5], [1.32, 0.7], [2.05, 0.6], [3.4, 0.75]]) for (let x = 0.5; x < L - 0.4; x += 1.1) if (P.h(x, y) > 0.3) part.washed(P, x + 0.4 * P.h(y, x), y, 1.3, 0.1 + 0.08 * P.h(x, 3), 'lime', { tint: k }); }
/** Long walls of the nave: stone round the windows with a flat arch over them, stumps of the bars, broken masonry round the breach. */
function side(w: Wall) {
  const { P } = w; for (const h of w.holes) { const m = (h.x0 + h.x1) / 2, y1 = h.y + h.h;
    if (h.kind === 'window') {
      for (const s of [-1, 1]) jamb(P, s < 0 ? h.x0 : h.x1, s, h.y, y1); const n = 5, H = 0.38, W = h.x1 - h.x0; for (let i = 0; i < n; i++) { const a = h.x0 + W * i / n + 0.004, c = h.x0 + W * (i + 1) / n - 0.004, k = 0.42, z = i === 2 ? 0.075 : 0.05, up = H + (i === 2 ? 0.05 : 0), f: V3[] = [[a, y1, z], [c, y1, z], [m + (c - m) * (1 + k), y1 + up, z], [m + (a - m) * (1 + k), y1 + up, z]], t = 0.84 + 0.2 * P.h(i, m); P.quad(ST, f[0], f[1], f[2], f[3], { own: true, tint: t }); for (let e = 0; e < 4; e++) { const p = f[e], q = f[(e + 1) % 4]; P.quad(ST, [p[0], p[1], 0], [q[0], q[1], 0], q, p, { own: true, tint: t * 0.8 }); } }
      P.run(ST, stone.drip(h.y - 0.16, 0.16, 0.1), h.x0 - 0.2, h.x1 + 0.2, 'out', 'out', { tint: 0.92 }); for (let i = 1; i < 5; i++) { const x = h.x0 + W * i / 5, l = 0.06 + 0.2 * P.h(i, m); P.tube(RU, [[x, h.y - 0.02, -0.22], [x + 0.02 * P.h(m, i), h.y + l, -0.22]], 0.012, { seg: 6 }); P.tube(RU, [[x, y1 + 0.02, -0.22], [x, y1 - 0.05 - 0.12 * P.h(i, 4), -0.22]], 0.012, { seg: 6 }); }
      for (const q of [-0.3, 0.35]) part.washed(P, m + q, h.y - 0.17, 0.4, 0.9 + 0.5 * P.h(m, q), q < 0 ? 'lime' : 'runs');
    } else if (h.kind === 'door') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const e = s < 0 ? h.x0 : h.x1, y = h.y + 0.05 + i * (h.h - 0.05) / 9, l = 0.14 + 0.3 * P.h(i, e), t = 0.2 + 0.05 * P.h(e, i); P.block('castle_stone_d', Math.min(e - s * 0.03, e + s * l), Math.max(e - s * 0.03, e + s * l), y, y + t, 0, 0.03 + 0.04 * P.h(i, s), { own: true, seed: i, ch: 0.02, tint: 0.72 + 0.2 * P.h(i, 5) }); }
  }
  silt(P, w.L);
}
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
export const outsides = (b: LevelBuilder) => { outside(b, HOUSES);
  // of the church only the tower above the lake stands in the rain; what lies below carries the lake's own marks in its plaster
  weather(b, [-7.3, 10.6, -16.4, -3.7, 16.2, -13.3], 'nsew', { corner: 0.5, base: 0.75, wear: 0.8, dry: true }); };
