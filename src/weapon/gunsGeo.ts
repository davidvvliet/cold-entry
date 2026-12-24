import { MeshBuilder, type V2, type V3 } from '../core/mesh';
import { CUT, P, area, blade, block, button, loft, muzzle, plate, section, strip, turned, wire } from './gunKit';
import { collect, smoothNormals, unwrap, type Atlas, type Tri } from './unwrap';

/**
 * The guns other people carry, traced from side-on photographs scaled to the real weapon's length.
 * Used offline only: `npx tsx src/weapon/bakeGuns.ts` paints them and writes the finished meshes.
 * Each gun is in the millimetres of its own tracing: f forward, y up, x right. `FRAME` brings it to the hand.
 */
export type GunName = 'mp5' | 'akms' | 'aks74u' | 'skorpion' | 'uzi' | 'p1';
export const GUNS: GunName[] = ['mp5', 'akms', 'aks74u', 'skorpion', 'uzi', 'p1'];
export const SHEET: [number, number] = [1024, 1024];
/** scale: tracing to true millimetres. hand: the web of the right hand in the tracing (f, y); it becomes the origin. */
export const FRAME: Record<GunName, { scale: number; hand: V2; bore: number }> = {
  mp5: { scale: 0.97, hand: [84, -92], bore: -9.5 }, akms: { scale: 1.01, hand: [32, -62], bore: -4 }, aks74u: { scale: 1, hand: [34, -62], bore: 0 },
  skorpion: { scale: 1, hand: [24, -66], bore: -7.5 }, uzi: { scale: 1, hand: [146, -54], bore: -0.5 }, p1: { scale: 1, hand: [32, -46], bore: -0.5 },
};
type Parts = Record<string, (b: MeshBuilder) => void>;
/** Half sections run from the bottom centre edge up over the right side. */
const run = (b: MeshBuilder, m: string, st: [V2[], number, number?, number?][], o: Parameters<typeof loft>[3] = {}) => loft(b, m, st.map(([h, f, s, dy]) => section(h, f, s ?? 1, dy ?? 0)), { capA: true, capB: true, ...o });
const mirror = (fn: (s: 1 | -1) => void) => { fn(1); fn(-1); };

// ---------------------------------------------------------------- Heckler & Koch MP5A3, 490 / 660 mm
const mp5: Parts = {
  body(b) {
    // stamped receiver: a wide tube for the bolt with a narrow one for the cocking lever on top
    const R: V2[] = [[8, -20.5], [14.5, -14], [16.5, -5], [15.2, 4], [11, 11.5], [10.4, 23], [7.4, 28.6], [2.6, 30.4]];
    run(b, 'stamp', [[R, 40], [R, 268]], { capA: false });
    // end cap that holds the stock
    const C: V2[] = [[17.5, -20], [21, -16], [21, 1], [18, 6], [16, 26], [11, 33]];
    run(b, 'poly', [[C.map(([x, y]) => [x, y > 6 ? y * 0.12 + 1 : y] as V2), -6], [C, 9], [C, 40], [C, 44, 0.96]]);
    // lower: trigger group, pistol grip
    plate(b, 'poly', [[4, -21], [193, -21], [198, -67], [112, -71], [66, -71], [60, -51], [45, -43], [4, -41]], -14.5, 14.5, 2.4);
    blade(b, 'poly', [[112, -66], [103, -88], [95, -110], [84, -132], [74, -154], [72, -165]], [[62, -62], [60, -82], [50, -100], [37, -120], [24, -139], [27, -144]], [14.2, 14, 15.5, 16, 16.5, 16.5], CUT.round);
    strip(b, 'poly', [[101, -96], [112, -104], [125, -109.5], [152, -109.5], [161, -101], [171, -70]], 6.5, [5, 4, 3.6, 3.6, 3.6, 4]);
    blade(b, 'steel', [[133, -68], [133, -86], [137, -98]], [[124, -68], [127, -86], [133, -101]], 3.4, CUT.oval);
    // magazine well and paddle
    plate(b, 'stamp', [[190, -20], [228, -20], [234, -53], [199, -68], [195, -60]], -14, 14, 1.6);
    blade(b, 'steel', [[190, -68], [187, -84]], [[185, -68], [182, -84]], 5, CUT.box);
    // latch and sling bar at the back
    plate(b, 'poly', [[-12, -20], [4, -20], [4, -46], [-7, -46], [-12, -40]], -12, 12, 2);
    // handguard
    const H: V2[] = [[10, -24.5], [19, -18], [22, -6], [21, 6], [14.5, 14], [6, 14.5]];
    run(b, 'grip', [[H, 266, 0.98], [H, 271], [H, 398], [H, 412, 0.94]]);
    turned(b, 'stamp', [[8.4, 262], [8.4, 396], [6.6, 398], [6.6, 409]], 8, { y: 22 });
    // cocking lever: folds forward on the upper left
    block(b, 'steel', 318, 330, 24, 29, -7, -24); button(b, 'poly', 326, 27, 6.4, -20, -34, 7);
    // front sight in its ring, barrel
    plate(b, 'steel', [[404, -19], [418, -19], [428, -12], [430, 6], [426, 26], [421, 38], [410, 38], [406, 24], [402, 10]], -7.5, 7.5, 1.5);
    turned(b, 'steel', [[11, 408], [11.6, 410], [11.6, 422], [11, 424], [9, 424], [9, 408]], 10, { y: 47, mats: (i) => (i > 3 ? 'dark' : 'steel') });
    plate(b, 'steel', [[413, 36], [419, 36], [418, 49], [414, 49]], -1.3, 1.3);
    turned(b, 'steel', [[7.6, 424], [7.6, 433], [9.4, 434], [9.4, 441], [7.4, 442], [7.4, 465]], 8, { y: -9.5 }); muzzle(b, 'steel', 7.4, 4.4, 465, -9.5, 8);
    // diopter drum
    plate(b, 'steel', [[52, 29], [88, 29], [86, 36], [58, 37]], -9, 9, 1.2);
    plate(b, 'steel', [[55, 34], [82, 34], [87, 49], [74, 55], [56, 46]], -8.5, 8.5, 2); button(b, 'steel', 72, 45, 9.5, -8, -12.5, 9); button(b, 'steel', 72, 45, 9.5, 8, 12.5, 9);
    // claw rails
    for (const f of [146, 218]) block(b, 'stamp', f, f + 20, 29, 32.4, -6, 6);
    // selector both sides
    mirror((s) => plate(b, 'steel', [[94, -28], [100, -26], [114, -46], [112, -52], [106, -50], [98, -40]], s * 14, s * 17.5, 1, { one: true }));
  },
  mag(b) {
    blade(b, 'mag', [[227, -40], [233, -72], [240, -108], [250, -141], [264, -172], [280, -200]], [[199, -40], [202, -80], [210, -119], [222, -152], [238, -184], [255, -214]], 10.6, CUT.box);
    blade(b, 'mag', [[279.5, -198], [283, -204]], [[253, -213], [257, -220]], 12, CUT.box);
  },
  stock(b) {
    mirror((s) => block(b, 'steel', -186, 42, -19.5, -3, s * 16.2, s * 21.6));
    blade(b, 'poly', [[-172, 8], [-168, -2], [-170, -20], [-186, -34], [-193, -55], [-198, -84], [-207, -100]], [[-202, 16], [-213, 8], [-214, -20], [-214, -40], [-217, -62], [-221, -88], [-216, -101]], [15, 24, 24, 19, 17.5, 17, 13], CUT.oval);
  },
};

// ---------------------------------------------------------------- shared by the two Kalashnikovs
function akReceiver(b: MeshBuilder, f1: number, bot: V2, top: number) {
  plate(b, 'stamp', [[-4, bot[0]], [f1, bot[1]], [f1, 9], [-4, 9]], -16, 16, 1.4);
  void top;
}
/** Top cover with its rounded back. */
function akCover(b: MeshBuilder, f1: number, top: number, y0 = 8) {
  const C: V2[] = [[15.4, y0], [15.4, y0 + 12], [13, top - 7], [8, top - 1.5], [3, top]];
  run(b, 'cover', [[C.map(([x, y]) => [x * 0.9, y0 + (y - y0) * 0.2] as V2), 0], [C.map(([x, y]) => [x * 0.97, y0 + (y - y0) * 0.72] as V2), 12], [C, 24], [C, f1]]);
}
const akGrip = (b: MeshBuilder, dx: number, dy = 0) => {
  const S = (l: V2[]) => l.map(([f, y]) => [f + dx, y + dy] as V2);
  blade(b, 'bake', S([[66, -29], [66, -50], [57, -63], [48, -82], [43, -102], [38, -122], [40, -130], [34, -136]]), S([[8, -29], [10, -46], [16, -58], [13, -78], [6, -98], [0, -118], [0, -126], [8, -132]]), [15, 15, 13, 13.4, 14, 14.5, 14.5, 11], CUT.round);
};
const akGuard = (b: MeshBuilder, f: number, y: number) => {
  strip(b, 'stamp', [[f - 4, y - 20], [f + 4, y - 32], [f + 14, y - 34], [f + 46, y - 31], [f + 52, y - 20], [f + 52, y]], 6, 1.8);
  blade(b, 'steel', [[f + 15, y + 2], [f + 16, y - 10], [f + 21, y - 20], [f + 30, y - 26]], [[f + 5, y + 2], [f + 9, y - 10], [f + 15, y - 22], [f + 26, y - 28.5]], 3.4, CUT.oval);
};
const akLatch = (b: MeshBuilder, f: number, y: number) => { block(b, 'stamp', f, f + 18, y - 24, y + 2, -6, 6, 1); blade(b, 'steel', [[f + 14, y - 20], [f + 11, y - 37]], [[f + 4, y - 22], [f + 8, y - 36]], 5, CUT.box); };
/** Selector: the long stamped lever on the right side. */
const akLever = (b: MeshBuilder, f: number, y: number, tip: V2) => {
  button(b, 'steel', f, y, 9, 15.6, 19, 8); plate(b, 'steel', [[f - 5, y - 6], [f + 8, y - 7], [tip[0], tip[1] - 4], [tip[0] + 4, tip[1]], [tip[0], tip[1] + 5], [f + 4, y + 7]], 16, 18.4, 0.6, { one: true });
};
/** Ears round the front post, open in the middle. */
function akFrontSight(b: MeshBuilder, f: number, y0: number, y1: number, w: number, d = 18) {
  plate(b, 'steel', [[f, y0], [f + d, y0], [f + d + 1, y0 + 22], [f + d - 1, y1 - 20], [f + 2, y1 - 20], [f, y0 + 22]], -w, w, 1.4);
  mirror((s) => plate(b, 'steel', [[f + 2, y1 - 22], [f + d - 1, y1 - 22], [f + d, y1 - 6], [f + d - 5, y1], [f + 4, y1]], s * (w - 1), s * (w - 4)));
  plate(b, 'steel', [[f + 7, y1 - 22], [f + 11, y1 - 22], [f + 10.5, y1 - 4], [f + 7.5, y1 - 4]], -1.4, 1.4);
}

// ---------------------------------------------------------------- AKMS, 640 / 880 mm
const akms: Parts = {
  body(b) {
    akReceiver(b, 250, [-32, -30], 36); akCover(b, 226, 36); akGrip(b, -4, -2); akGuard(b, 70, -31); akLatch(b, 117, -34); akLever(b, 56, -4, [142, 0]);
    // bolt carrier and its handle in the slot
    block(b, 'bright', 150, 224, 8, 21, 12, 15.9); wire(b, 'steel', [[14, 14, 219], [27, 15, 221], [33, 16, 226]], 4.2, 6);
    // rear sight block and leaf
    plate(b, 'steel', [[224, 8], [294, 8], [294, 13], [287, 38], [238, 40], [224, 36]], -12.5, 12.5, 2);
    plate(b, 'steel', [[220, 40], [286, 38], [286, 42], [232, 47], [220, 46]], -6.5, 6.5, 0.8); block(b, 'steel', 219, 225, 44, 49, -6, 6);
    // wood
    const U: V2[] = [[13, 13], [15, 18], [14, 28], [9, 35], [3, 37.4]], L: V2[] = [[8, -23], [16, -19], [19, -8], [18, 4], [14, 10.5]];
    run(b, 'steel', [[U, 293, 1.02], [U, 299, 1.02]]); run(b, 'wood', [[U, 299], [U, 402]]); run(b, 'steel', [[U, 402, 1.02], [U, 406, 1.02]]);
    const swell = (k: number, d: number): V2[] => L.map(([x, y], i) => [x * k, i < 3 ? y - d * (1 - i / 3) : y] as V2);
    run(b, 'wood', [[swell(0.98, 3), 250], [swell(1.12, 7), 264], [swell(1.14, 6), 284], [swell(1.04, 1), 312], [L, 398]]); run(b, 'steel', [[L, 398, 1.03], [L, 407, 1.03]]);
    // gas system, barrel, rod
    turned(b, 'steel', [[8.2, 404], [8.2, 478]], 8, { y: 21 });
    plate(b, 'steel', [[474, 12], [484, 8], [480, -13], [506, -13], [506, 4], [488, 29], [474, 30]], -9.5, 9.5, 1.6);
    turned(b, 'steel', [[9.2, 404], [9.2, 420], [7.6, 422], [7.4, 578]], 8, { y: -4 }); turned(b, 'steel', [[2.4, 404], [2.4, 594]], 5, { y: -15.5, capB: true });
    akFrontSight(b, 577, -15, 47, 10.5, 18);
    // slanted compensator
    const ring = (r: number, f: (a: number) => number) => Array.from({ length: 8 }, (_, k) => { const a = (k + 0.5) / 8 * Math.PI * 2; return P(Math.cos(a) * r, -4 + Math.sin(a) * r, f(Math.sin(a))); });
    loft(b, 'steel', [ring(7.4, () => 594), ring(9, () => 600), ring(9, (s) => 617 - s * 8), ring(5.6, (s) => 617 - s * 5), ring(5, () => 600)], { flip: true, mats: (i) => (i > 2 ? 'dark' : 'steel'), capB: true });
    // hinge discs of the stock
    mirror((s) => button(b, 'steel', 21, -13, 15.5, s * 15.6, s * 20.5, 12, 0.12));
  },
  mag(b) {
    blade(b, 'ribmag', [[204, -29], [207, -50], [216, -76], [234, -99], [259, -121], [290, -138]], [[145, -29], [149, -60], [161, -98], [185, -138], [219, -170], [261, -194]], 12, CUT.box);
    blade(b, 'steel', [[288, -134], [293.5, -138]], [[258, -190], [264, -196]], 13.4, CUT.box);
  },
  stock(b) {
    mirror((s) => plate(b, 'steel', [[26, -20], [26, -6], [-60, -11], [-234, -13], [-234, -25], [-60, -24]], s * 16.2, s * 20.6, 0.8));
    blade(b, 'steel', [[-240, 8], [-236, -10], [-222, -26], [-226, -52], [-236, -84], [-249, -112]], [[-251, 6], [-249, -10], [-248, -30], [-252, -60], [-262, -92], [-266, -114]], [15, 18, 19, 18, 16.5, 13], CUT.oval);
  },
  stockIn(b) { // swung forward: arms either side of the magazine, butt turned flat under the handguard
    mirror((s) => plate(b, 'steel', [[14, -6], [28, -5], [120, -17], [272, -33], [276, -44], [120, -30], [18, -20]], s * 16.2, s * 20.6, 0.8));
    blade(b, 'steel', [[298, -35], [276, -39], [246, -45], [216, -49]], [[299, -41], [279, -52], [249, -60], [219, -59]], [13, 16.5, 18, 15], CUT.oval);
  },
};

// ---------------------------------------------------------------- AKS-74U, 490 / 735 mm
const aks74u: Parts = {
  body(b) {
    akReceiver(b, 263, [-37, -31], 42); akCover(b, 246, 43.5, 9); akGrip(b, 3, -3); akGuard(b, 75, -34); akLatch(b, 122, -35); akLever(b, 55, -8, [150, 10]);
    block(b, 'bright', 160, 243, 10, 21, 12, 15.9); wire(b, 'steel', [[14, 14, 236], [27, 14, 238], [33, 15, 243]], 4.2, 6);
    // hinged cover's sight base and the flip-up leaf
    plate(b, 'steel', [[150, 42], [156, 52], [164, 61], [172, 62], [181, 56], [187, 44]], -10, 10, 1.4);
    plate(b, 'steel', [[246, 7], [264, 7], [278, 16], [276, 47], [246, 47]], -13.5, 13.5, 2); mirror((s) => plate(b, 'steel', [[238, 45], [252, 45], [253, 58], [247, 60], [243, 52]], s * 8.5, s * 5.5)); plate(b, 'steel', [[243, 45], [247, 45], [250, 56], [247, 58]], -5, 5);
    const U: V2[] = [[14, 17], [16.5, 22], [15.5, 34], [10, 42], [3.4, 45]], L: V2[] = [[9, -23], [17, -19], [20.5, -8], [20, 6], [16, 13.5]];
    run(b, 'steel', [[U, 278, 1.01], [U, 285, 1.01]]); run(b, 'wood', [[U, 285], [U, 391]]); run(b, 'steel', [[U, 391, 1.01], [U, 398, 0.99]]);
    const swell = (k: number, d: number): V2[] => L.map(([x, y], i) => [x * k, i < 3 ? y - d * (1 - i / 3) : y] as V2);
    run(b, 'wood', [[swell(1, 9), 262], [swell(1.1, 13), 273], [swell(1.08, 10), 292], [swell(1, 4), 312], [L, 392]]); run(b, 'steel', [[L, 392], [L, 399, 0.97]]);
    akFrontSight(b, 402, -9, 61, 10.5, 20);
    // booster with its cone
    turned(b, 'steel', [[7.4, 398], [7.4, 423], [10.5, 424], [10.5, 432], [13.2, 434], [13.2, 472], [10, 477], [5.8, 479], [5.8, 483], [12.4, 504]], 10, { y: 0 }); turned(b, 'steel', [[12.4, 504], [10.8, 504], [5, 486]], 10, { y: 0, mats: (i) => (i ? 'dark' : 'steel') });
    const e = Array.from({ length: 10 }, (_, k) => { const a = (k + 0.5) / 10 * Math.PI * 2; return P(Math.cos(a) * 5, Math.sin(a) * 5, 486); }); for (let k = 1; k < 9; k++) b.tri('dark', e[0], e[k + 1], e[k]);
    // hinge block and sling loop
    plate(b, 'steel', [[-3, 9], [-3, -37], [-22, -43], [-34, -34], [-34, -6], [-18, 6]], -13, 13, 2);
  },
  mag(b) {
    blade(b, 'agmag', [[213, -30], [217, -58], [224, -88], [235, -117], [249, -145], [266, -171]], [[143, -30], [151, -70], [163, -108], [177, -142], [194, -174], [211, -203]], 12.6, CUT.box);
    blade(b, 'dark', [[263, -167], [267, -173]], [[208, -199], [213, -207]], 13.4, CUT.box);
  },
  stock(b) {
    plate(b, 'steel', [[-20, 5], [-20, -11], [-200, -26], [-227, -28], [-229, -11], [-100, 0]], -8.5, 8.5, 1.8);
    plate(b, 'steel', [[-20, -28], [-20, -42], [-190, -97], [-204, -101], [-204, -86]], -8.5, 8.5, 1.8);
    blade(b, 'steel', [[-203, -20], [-203, -50], [-200, -76], [-196, -98]], [[-230, -12], [-224, -44], [-219, -74], [-216, -103]], [10, 15, 15, 12], CUT.box);
  },
};

// ---------------------------------------------------------------- Skorpion vz. 61, 270 / 517 mm
const skorpion: Parts = {
  body(b) {
    const U: V2[] = [[13, -12.5], [13.8, -9], [13.8, 9], [11.4, 13], [5, 15]];
    run(b, 'stamp', [[U.map(([x, y]) => [x * 0.97, y > 0 ? y * 0.55 : y] as V2), 2], [U, 8], [U, 194], [U.map(([x, y]) => [x * 0.95, y > 0 ? y * 0.6 : y] as V2), 199]]);
    plate(b, 'stamp', [[3, -12], [3, -29], [-6, -36], [-6, -41], [105, -41], [116, -37.5], [150, -32], [160, -27], [172, -21], [197, -17], [199, -12]], -12.4, 12.4, 1.4);
    // barrel housing, nut, barrel
    turned(b, 'steel', [[13.6, 195], [13.6, 206], [12, 214], [9.5, 218], [6, 219], [6, 223.5], [5.4, 224], [5.4, 257]], 10, { y: -7.5, capA: true }); muzzle(b, 'steel', 5.4, 3.8, 257, -7.5, 10);
    // cocking knobs, one on each side
    mirror((s) => button(b, 'steel', 181, 5, 8, s * 13, s * 21, 9, 0.3));
    // sights
    mirror((s) => plate(b, 'steel', [[183, 13], [194, 13], [193, 23], [185, 23]], s * 6, s * 3.8)); plate(b, 'steel', [[186, 13], [191, 13], [190, 21], [187, 21]], -1, 1);
    block(b, 'steel', 39, 52, 14, 19.5, -8, 8, 1);
    // hinge at the back, trigger, guard, selector, magazine catch
    plate(b, 'steel', [[-12, 2], [-13, -6], [-8, -13], [4, -15], [8, -4], [5, 4], [-6, 5]], -11.6, 11.6, 1.6);
    strip(b, 'steel', [[50, -60], [53, -71], [59, -75], [80, -75.4], [90, -70], [95, -59], [92, -48], [83, -41]], 4.5, 1.8);
    blade(b, 'steel', [[68, -40], [66, -52], [69, -61], [71, -67]], [[60, -40], [60.5, -53], [65, -63], [70, -69]], 3.2, CUT.oval);
    plate(b, 'steel', [[34, -20], [39.5, -20], [39.5, -38], [34.5, -39]], -12.2, -17, 1, { one: true }); button(b, 'steel', 103, -26, 4.6, -12, -15.5, 8);
    // wooden grip
    blade(b, 'beech', [[50, -41], [50, -56], [50, -69], [42, -83], [38.5, -98], [38, -118], [37, -133]], [[-7, -41], [-4, -51], [4, -60], [0, -76], [-7, -98], [-11, -120], [-12, -134]], [13.5, 14, 14, 15, 16.5, 17, 16.5], CUT.round);
    for (const f of [6, 30]) block(b, 'steel', f - 2, f + 2, -140, -133, -4, 4);
  },
  mag(b) {
    blade(b, 'mag', [[136, -30], [141, -62], [148, -86], [157, -106], [167, -121]], [[106, -30], [109, -66], [116, -92], [126, -114], [137, -134]], 8.6, CUT.box);
    blade(b, 'mag', [[165, -118], [168.5, -122]], [[135, -131], [139, -137]], 10, CUT.box);
  },
  stock(b) {
    // two wires forward over the gun, dropping into the hooked butt in front of the muzzle
    mirror((s) => wire(b, 'steel', [[s * 13, -2, -7], [s * 13, 13, -5], [s * 12, 21, 1], [s * 11, 22.6, 12], [s * 10, 18.6, 206], [s * 10, 15, 219], [s * 10, 5, 226], [s * 10, -34, 226.5], [s * 10, -45, 232], [s * 10, -48.6, 241], [s * 10, -45, 250], [s * 10, -35, 254.6], [s * 10, -2, 254], [s * 7, 6, 249], [s * 0.4, 8, 248]], 2.7, 5));
    mirror((s) => turned(b, 'steel', [[4, 12], [4.6, 13], [4.6, 27], [4, 28]], 6, { x: s * 11, y: 22.4, capA: true, capB: true }));
  },
};

// ---------------------------------------------------------------- Uzi, 470 / 650 mm
const uzi: Parts = {
  body(b) {
    const T = (y: number): V2[] => [[21.5, -12], [21.5, 24], [20, y - 2], [16, y]];
    run(b, 'stamp', [[T(30), 0], [T(30), 45], [T(34.5), 82], [T(37.5), 130], [T(37.5), 200], [T(34), 292], [T(30.5), 300], [T(30.5), 368]]);
    // end plate and the two sight guards
    block(b, 'stamp', -3, 1, -12, 34, -22, 22);
    const hump = (f0: number, f1: number, y1: number): V2[] => { const c = (f0 + f1) / 2, r = (f1 - f0) / 2, o: V2[] = [[f0, 29], [f1, 29]]; for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; o.push([c + Math.cos(a) * r, y1 - r + Math.sin(a) * r]); } return o; };
    mirror((s) => { plate(b, 'steel', hump(2, 43, 62), s * 14, s * 11, 0.6); plate(b, 'steel', hump(334, 366, 54), s * 12, s * 9, 0.6); });
    plate(b, 'steel', [[14, 29], [34, 29], [30, 52], [20, 54]], -6, 6); plate(b, 'steel', [[346, 29], [354, 29], [352, 48], [348, 48]], -1.6, 1.6);
    block(b, 'steel', 256, 280, 34, 38, -5, 5); // cocking knob on top
    const kn = (r: number, y: number) => Array.from({ length: 9 }, (_, k) => { const a = k / 9 * Math.PI * 2; return P(Math.cos(a) * r, y, 268 + Math.sin(a) * r); }); loft(b, 'knurl', [kn(8, 36), kn(10, 38), kn(10, 45), kn(8.4, 46.6)], { capB: true });
    // grip frame
    plate(b, 'stamp', [[106, -10], [112, -5], [224, -5], [231, -12], [231, -29], [108, -30], [105, -24]], -20.4, 20.4, 1.6);
    // forend
    const H: V2[] = [[12, -30], [20, -26], [23, -14], [23, 8], [22, 14]];
    run(b, 'rib', [[H, 234], [H, 344], [H.map(([x, y]) => [x, Math.max(y, -28)] as V2), 360], [H.map(([x, y]) => [x * 0.96, Math.max(y, -21)] as V2), 368]]);
    // barrel, nut, catch
    turned(b, 'knurl', [[13.5, 368], [13.5, 372], [16.2, 374], [16.2, 399], [14.5, 401]], 12, { y: -0.5, capB: true }); block(b, 'steel', 372, 377, 14, 30, -4, 4);
    turned(b, 'steel', [[8.3, 400], [8.3, 470]], 9, { y: -0.5 }); muzzle(b, 'steel', 8.3, 4.6, 470, -0.5, 9);
    // grip and its safety
    blade(b, 'rib', [[176, -29], [176, -70], [176, -116], [179, -131]], [[122, -29], [124, -70], [117, -92], [138, -132]].map((q) => q as V2), [16, 16, 17, 17], CUT.round);
    blade(b, 'rib', [[150, -88], [150, -104], [150, -118], [160, -131]], [[117, -84], [115.5, -104], [119, -119], [134, -131.5]], [15, 16.4, 16, 13], CUT.oval);
    block(b, 'steel', 113, 124, -74, -36, -6.5, 6.5, 1.4);
    strip(b, 'steel', [[176, -56], [196, -67], [208, -69.5], [221, -67], [229, -59], [232, -44], [232, -28]], 6, 2.4);
    blade(b, 'steel', [[200, -29], [199, -42], [201, -50], [205, -57]], [[191, -29], [192, -43], [196, -53], [203, -61]], 3.4, CUT.oval);
    mirror((s) => button(b, 'steel', 115, -20, 6, s * 20, s * 23.4, 8));
    plate(b, 'steel', [[190, 8], [204, 8], [204, 4], [190, 4]], -21, -24);
    // stock bracket
    block(b, 'steel', -8, 8, -30, -10, -14, 14, 1.4);
  },
  mag(b) { block(b, 'mag', 138, 172, -182, -120, -11, 11, 1.4); block(b, 'mag', 136.5, 173.5, -184.5, -180, -12, 12, 0.6); },
  stock(b) { // opened: two links and a deep butt plate
    mirror((s) => { plate(b, 'steel', [[2, -13], [4, -26], [-78, -34], [-84, -22], [-78, -14]], s * 13, s * 16.4, 0.7); plate(b, 'steel', [[-70, -15], [-72, -34], [-150, -36], [-164, -20], [-160, -8]], s * 9, s * 12.6, 0.7); button(b, 'steel', -76, -24, 6, s * 16, s * 18.4, 8); });
    blade(b, 'steel', [[-152, -2], [-150, -24], [-157, -50], [-164, -92]], [[-168, 0], [-170, -24], [-172, -52], [-175, -94]], [14, 17, 17, 15], CUT.box);
  },
  stockIn(b) { // folded: links under the receiver, plate hanging at the back
    mirror((s) => { plate(b, 'steel', [[-9, -14], [-9, -36], [86, -36], [96, -28], [96, -18], [88, -13]], s * 16, s * 19.6, 0.8); button(b, 'steel', 88, -24, 5, s * 19, s * 21, 8); button(b, 'steel', 0, -20, 6.5, s * 19, s * 21.6, 8); });
    blade(b, 'steel', [[10, -30], [6, -54], [2, -76], [2, -108]], [[-12, -28], [-13, -54], [-14, -80], [-14, -110]], [15.5, 17, 17, 15], CUT.box);
  },
};

// ---------------------------------------------------------------- Walther P1, 216 mm
const p1: Parts = {
  body(b) {
    // slide: open on top from the breech to the front bridge
    const S = (t: number): V2[] => [[12.6, -18], [14, -16], [14, 1], [12, t * 0.75], [6, t]];
    run(b, 'blue', [[S(3).map(([x, y]) => [x * 0.98, y] as V2), 3], [S(9), 9], [S(10.4), 14], [S(10.4), 82]]);
    const side: V2[] = [[82, -18], [128, -18], [128, 1], [82, 1]]; mirror((s) => plate(b, 'blue', side, s * 7.4, s * 14, 0.5)); block(b, 'dark', 82, 128, -17.5, -8, -7.5, 7.5);
    run(b, 'blue', [[S(1.2), 127.5], [S(10.4), 131], [S(10.4), 140], [S(9.4).map(([x, y]) => [x * 0.96, y] as V2), 141.5]]);
    // barrel
    turned(b, 'blue', [[7, 80], [7, 141], [6.9, 187], [8.2, 189], [8.2, 201], [7.6, 202], [7.6, 206]], 11, { y: -0.5 }); muzzle(b, 'blue', 7.6, 4.6, 206, -0.5, 11);
    plate(b, 'blue', [[188, 5], [203, 5], [203, 9], [201, 13.6], [195, 14.6], [191, 8]], -2.6, 2.6, 0.7);
    plate(b, 'blue', [[14, 9], [23.5, 9.6], [20, 13.6], [14, 14]], -5, 5, 0.5);
    // extractor side bits, safety lever and slide stop on the left
    plate(b, 'steel', [[24, -4], [27, 3], [33, 4.4], [37, 0], [39, -2], [50, -2], [50, -6.5], [38, -7], [33, -14], [30, -13]], -13.6, -18, 1, { one: true });
    plate(b, 'steel', [[54, -28], [54, -24.6], [62, -23.8], [61, -19], [78, -19], [88, -28], [84, -31], [74, -29]], -14, -17.6, 0.9, { one: true });
    plate(b, 'steel', [[111, -20], [111, -25], [130, -25.6], [134, -20]], -14, -17, 0.9, { one: true }); button(b, 'steel', 100, -21.8, 3.2, 14, 15.6, 6); button(b, 'steel', 134, -21.8, 3.4, 14, 16, 6);
    // hammer
    plate(b, 'steel', [[4.5, -17], [6, -4], [4.6, 5.4], [-1, 8.4], [-5, 9], [-8.4, 6.2], [-4, 5], [0, 1.4], [1.8, -5], [1.6, -16]], -3.4, 3.4, 0.8);
    // alloy frame
    plate(b, 'alloy', [[-9, -25], [-1, -18], [140, -18], [140, -21], [131, -27], [118, -31.5], [66, -31.5], [56, -36], [12, -36], [2, -30]], -14, 14, 2);
    strip(b, 'alloy', [[114, -30], [109.6, -37], [108, -46], [102, -54], [89, -59], [73, -58], [63, -56.5], [54, -62]], 5.2, [7, 4.6, 3.4, 3, 2.6, 2.6, 5, 9]);
    blade(b, 'steel', [[87, -30], [82.6, -42], [86, -50.5], [96, -53.2]], [[77, -30], [79, -43], [84, -53], [97, -55]], 3.2, CUT.oval);
    blade(b, 'plastic', [[59, -32], [57.5, -58], [53, -76], [49, -92], [46.4, -106], [49.6, -116]], [[1, -30], [12.6, -45], [5.4, -66], [-2, -86], [-4.6, -104], [-2.4, -117]], [13.4, 15, 16.4, 16.6, 16, 14.6], CUT.round);
    // magazine floor, heel catch, screw
    plate(b, 'blue', [[-3, -114], [-3, -120], [4, -122.5], [12, -122], [13, -119.8], [53, -119.4], [53, -117.2], [30, -115]], -11.5, 11.5, 1);
    mirror((s) => button(b, 'steel', 19, -63, 4.6, s * 15.5, s * 17.4, 8));
  },
};

export const PARTS: Record<GunName, Parts> = { mp5, akms, aks74u, skorpion, uzi, p1 };
/** Built triangles in tracing space, one list per gun part. */
export function rawParts(name: GunName): Record<string, MeshBuilder> {
  const o: Record<string, MeshBuilder> = {}; for (const [k, fn] of Object.entries(PARTS[name])) { const b = new MeshBuilder(); b.tess = 9; fn(b); o[k] = b; } return o;
}
const DENS: Record<string, number> = { dark: 0.3, wood: 1, beech: 1.15, plastic: 1.35, blue: 1.45, alloy: 1.3 };
const PER: Record<GunName, number> = { mp5: 1, akms: 0.95, aks74u: 1, skorpion: 1.35, uzi: 1, p1: 1.35 };
let cached: { atlas: Atlas; parts: Record<string, Tri[]> } | null = null;
/** Finished triangles, keyed 'gun/part'. */
export function gunsGeometry() {
  if (cached) return cached; const parts: Record<string, Tri[]> = {}, all: Tri[] = [];
  for (const g of GUNS) for (const [k, b] of Object.entries(rawParts(g))) { const id = g + '/' + k, t = collect(id, b); smoothNormals(t, 38); parts[id] = t; all.push(...t); }
  return (cached = { parts, atlas: unwrap(all, SHEET, (k, p) => (DENS[k] ?? 1) * PER[p.split('/')[0] as GunName], 48, 1) });
}
void area; export type { V3 };
