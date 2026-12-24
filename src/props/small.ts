/** Desk-top and hand-sized things. No colliders unless they are big enough to matter. */
import { bx, cy, rod, drumZ, drumX, pic, flat, exX, exY, exZ, rrect, surf, soft, shell, bend, sag, papers, paperStack, book, bookRow, knob, pull, torus, frame, loft, front, rngOf, M, PI, TAU, col, type PropFn, type V3, type V2, type MeshBuilder } from './kit';

const PLASTIC: Record<string, string> = { black: M.blackS, cream: M.cream, grey: M.grey, red: M.red, green: M.green, white: M.whiteS };
const plastic = (o: any, d: string) => PLASTIC[o?.color ?? d] ?? M.blackS;

export const telephone: PropFn = (b, o = {}) => {
  const m = plastic(o, 'black'), push = o.style === 'push', W = 0.19;
  // body: side profile lofted across X with drawn-in cheeks
  const prof = (k: number, y0: number): V2[] => [[0.112 * k, y0], [0.115 * k, 0.034 * k], [0.03 * k, 0.082 * k], [-0.02 * k, 0.094 * k], [-0.085 * k, 0.094 * k], [-0.108 * k, 0.06 * k], [-0.112 * k, y0]];
  loft(b, m, [[-W / 2, 0.9], [-W / 2 + 0.012, 1], [W / 2 - 0.012, 1], [W / 2, 0.9]].map(([x, k]) => prof(k, 0.004).map(([z, y]) => [x, y, z] as V3).reverse()), { caps: true, crease: 40 });
  bx(b, M.black, 0.17, 0.006, 0.2, 0, 0, 0, { tint: 0.5 });
  const a = Math.atan2(0.048, 0.085);
  b.at([0, 0.0605, 0.071], [a, 0, 0], () => { // sloped face
    if (push) { bx(b, M.silver, 0.1, 0.002, 0.078, 0, 0, 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) bx(b, M.white, 0.021, 0.008, 0.014, (i - 1) * 0.029, 0.001, (j - 1.5) * 0.0185, { bevel: 0.002 }); }
    else {
      cy(b, m, 0.048, 0.044, 0.006, 0, 0, 0, { seg: 16 }); cy(b, M.silver, 0.038, 0.036, 0.005, 0, 0.005, 0, { seg: 16 });
      for (let i = 0; i < 10; i++) { const t = -0.9 + i * 0.52; cy(b, M.white, 0.0062, 0.0062, 0.0015, Math.cos(t) * 0.027, 0.0098, Math.sin(t) * 0.027, { seg: 6 }); }
      cy(b, M.white, 0.013, 0.012, 0.003, 0, 0.01, 0, { seg: 10 }); rod(b, M.silver, [0.03, 0.01, 0.022], [0.037, 0.013, 0.034], 0.0018, { seg: 4 });
    }
  });
  for (const s of [-1, 1]) bx(b, m, 0.018, 0.03, 0.05, s * 0.062, 0.088, -0.05, { bevel: 0.004 });
  if (o.offhook) handset(b, m, [0.22, 0.02, 0.03], [0, 0.5, PI / 2 * 0]); else handset(b, m, [0, 0.128, -0.05], [0, 0, 0]);
  const c: V3[] = []; for (let i = 0; i <= 44; i++) { const t = i / 44, q = t * TAU * 11; c.push([-0.105 - Math.sin(t * PI) * 0.03 + Math.cos(q) * 0.006, 0.012 + Math.sin(q) * 0.006 + Math.pow(1 - t, 4) * 0.1, -0.05 + t * 0.12]); }
  b.tube(M.black, c, 0.0022, { seg: 3 });
};
function handset(b: MeshBuilder, m: string, pos: V3, rot: V3) {
  b.at(pos, rot, () => {
    b.tube(m, [[-0.1, -0.012, 0], [-0.085, 0.012, 0], [-0.05, 0.022, 0], [0, 0.025, 0], [0.05, 0.022, 0], [0.085, 0.012, 0], [0.1, -0.012, 0]], [0.004, 0.017, 0.013, 0.012, 0.013, 0.017, 0.004], { seg: 7 });
    for (const s of [-1, 1]) cy(b, m, 0.026, 0.021, 0.022, s * 0.088, -0.02, 0, { seg: 10, rot: [0, 0, s * 0.18] });
  });
}

export const typewriter: PropFn = (b, o = {}) => {
  const m = plastic(o, 'grey');
  exX(b, m, [[0.17, 0.01], [0.17, 0.045], [0.02, 0.085], [-0.02, 0.13], [-0.13, 0.13], [-0.17, 0.09], [-0.17, 0.01]], 0.36, [0, 0, 0]);
  for (const s of [-1, 1]) exX(b, m, [[0.185, 0.005], [0.185, 0.05], [0.03, 0.1], [-0.01, 0.142], [-0.13, 0.142], [-0.18, 0.1], [-0.18, 0.005]], 0.03, [s * 0.185, 0, 0]);
  const a = Math.atan2(0.04, 0.15);
  b.at([0, 0.066, 0.097], [a, 0, 0], () => { bx(b, M.black, 0.32, 0.002, 0.13, 0, 0, 0, { tint: 0.6 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) if (j < 3 || (i === 0 || i === 10)) cy(b, M.blackS, 0.0095, 0.0085, 0.008, -0.14 + i * 0.027 + j * 0.006, 0.008, -0.042 + j * 0.027, { seg: 6, caps: 'top' }); bx(b, M.blackS, 0.19, 0.008, 0.014, 0, 0.006, 0.041, { bevel: 0.003 }); });
  drumX(b, M.black, 0.022, 0.4, 0, 0.158, -0.075, { seg: 10 }); for (const s of [-1, 1]) drumX(b, M.black, 0.019, 0.022, s * 0.222, 0.158, -0.075, { seg: 10 });
  bx(b, M.silver, 0.4, 0.014, 0.02, 0, 0.138, -0.105); rod(b, M.chrome, [-0.2, 0.16, -0.045], [-0.265, 0.19, -0.005], 0.004); rod(b, M.chrome, [-0.16, 0.183, -0.07], [0.16, 0.183, -0.07], 0.003, { seg: 4 });
  if (o.paper !== false) shell(b, M.psheet, 1, 4, (u, v) => [-0.105 + u * 0.21, 0.165 + v * 0.17, -0.052 - Math.sin(v * 1.6) * 0.05], 0.0005, { uv: 'fit' });
  pic(b, M.silver, 0.06, 0.01, 0, 0.1, 0.0045 - 0.02);
};

export const keyboard: PropFn = (b, o = {}) => {
  const m = plastic(o, 'cream');
  exX(b, m, [[0.09, 0], [0.09, 0.016], [-0.075, 0.036], [-0.09, 0.034], [-0.09, 0]], 0.45);
  const a = Math.atan2(0.02, 0.165);
  b.at([0, 0.0285, 0.004], [a, 0, 0], () => bx(b, { py: 'keyboard', all: M.grey }, 0.42, 0.007, 0.135, 0, -0.001, 0, { uv: 'fit', skip: 'ny' }));
};
/** CRT head only; screen centre is 0.2 m up. o.on, o.screen (texture key), o.size */
export function crt(b: MeshBuilder, o: { w?: number; h?: number; d?: number; m?: string; screen?: string; bez?: number; tilt?: number; panel?: boolean } = {}) {
  const w = o.w ?? 0.38, h = o.h ?? 0.32, d = o.d ?? 0.36, m = o.m ?? M.cream, bz = o.bez ?? 0.038, side = o.panel ? 0.085 : bz;
  const sec = (k: number, kk: number, z: number, dy = 0): V3[] => { const r = rrect(w * k, h * kk, 0.018, 1); return r.map(([x, y]) => [x, y + h / 2 + dy, z] as V3); };
  loft(b, m, [sec(0.72, 0.62, -d + 0.03, 0.02), sec(0.86, 0.84, -d * 0.55, 0.01), sec(1, 1, -d * 0.42), sec(1, 1, -0.012), sec(0.965, 0.96, 0)], { crease: 38 });
  fan2(b, m, sec(0.72, 0.62, -d + 0.03, 0.02));
  const sw = w - bz - side, sh = h - bz * 2.3, sx = (bz - side) / 2, y0 = bz * 1.3 + 0; const W = w * 0.965 / 2, H = h * 0.96;
  // bezel: ring from the outer lip to the recessed glass
  const O: V3[] = [[-W, h * 0.02, 0], [W, h * 0.02, 0], [W, h * 0.02 + H, 0], [-W, h * 0.02 + H, 0]], I: V3[] = [[sx - sw / 2, y0, 0], [sx + sw / 2, y0, 0], [sx + sw / 2, y0 + sh, 0], [sx - sw / 2, y0 + sh, 0]];
  const D = I.map((p, i) => [p[0] + [1, -1, -1, 1][i] * 0.012, p[1] + [1, 1, -1, -1][i] * 0.012, -0.02] as V3);
  for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; b.quad(m, O[i], O[n], I[n], I[i]); b.quad(M.black, I[i], I[n], D[n], D[i], { tint: 0.8 }); }
  const sk = o.screen ?? M.screenOff, cf = sk.startsWith('computer_front');
  surf(b, sk, 4, 3, (u, v) => { const p = [D[0][0] + (D[1][0] - D[0][0]) * u, D[0][1] + (D[3][1] - D[0][1]) * v]; return [p[0], p[1], -0.02 + 0.014 * (1 - (2 * u - 1) ** 2 * 0.6 - (2 * v - 1) ** 2 * 0.4)]; }, cf ? { uv: 'fit', uvs: [0.62, 0.42], uvo: [0.19, 0.44] } : { uv: 'fit' });
  if (o.panel) { for (let i = 0; i < 3; i++) drumZ(b, M.black, 0.011, 0.014, w / 2 - side / 2, y0 + sh - 0.02 - i * 0.045, 0.006, { seg: 8 }); bx(b, M.black, 0.03, 0.05, 0.002, w / 2 - side / 2, y0, 0); }
  else { bx(b, M.black, 0.016, 0.006, 0.004, w / 2 - bz - 0.02, bz * 0.5, 0); bx(b, M.red, 0.006, 0.006, 0.004, w / 2 - bz, bz * 0.5, 0); }
}
function fan2(b: MeshBuilder, m: string, s: V3[]) { b.poly(m, s.slice().reverse()); }

export const terminal_1980s: PropFn = (b, o = {}) => {
  const m = plastic(o, 'cream'), on = o.on !== false;
  exX(b, m, [[0.13, 0], [0.14, 0.012], [0.12, 0.03], [-0.13, 0.03], [-0.14, 0.012], [-0.13, 0]], 0.28, [0, 0, -0.08]);
  b.at([0, 0.03, 0.06], [-0.07, 0, 0], () => crt(b, { m, screen: on ? o.screen ?? M.screen : undefined }));
  if (o.keyboard !== false) b.at([0.01, 0, 0.2], [0, o.kbRot ?? 0.04, 0], () => keyboard(b, o));
};
/** Desktop computer: system box with twin floppy drives under the monitor. */
export const computer_desktop: PropFn = (b, o = {}) => {
  const m = plastic(o, 'cream'), on = o.on !== false;
  bx(b, m, 0.5, 0.14, 0.4, 0, 0.01, -0.06, { bevel: 0.006 }); bx(b, M.black, 0.46, 0.01, 0.36, 0, 0, -0.06, { tint: 0.5 });
  for (let i = 0; i < 2; i++) { bx(b, M.black, 0.15, 0.1, 0.006, 0.07 + i * 0.155 - 0.0, 0.03, 0.14, { bevel: 0.002 }); bx(b, M.blackS, 0.13, 0.008, 0.004, 0.07 + i * 0.155, 0.078, 0.146, { tint: 0.4 }); bx(b, M.blackS, 0.012, 0.03, 0.014, 0.07 + i * 0.155, 0.068, 0.148); }
  for (let i = 0; i < 5; i++) bx(b, M.black, 0.15, 0.004, 0.002, -0.14, 0.05 + i * 0.012, 0.14, { tint: 0.5 });
  b.at([0, 0.15, 0.1], [-0.05, 0, 0], () => crt(b, { m, w: 0.36, h: 0.3, screen: on ? o.screen ?? M.screen : undefined, panel: true }));
  if (o.keyboard !== false) b.at([0.02, 0, 0.27], [0, -0.05, 0], () => keyboard(b, o));
};

export const mug: PropFn = (b, o = {}) => {
  const m = plastic(o, 'white'), r = 0.04, h = 0.09;
  b.lathe(m, [[0.0001, 0], [r * 0.9, 0], [r, 0.006], [r, h]], [0, 0, 0], { seg: 10 }); b.lathe(m, [[r * 0.92, 0.05], [r * 0.92, h], [r, h]].reverse() as V2[], [0, 0, 0], { seg: 10 });
  cy(b, M.dark, r * 0.92, r * 0.92, 0.001, 0, 0.062, 0, { seg: 10, caps: 'top', tint: 0.6 });
  b.tube(m, [[r * 0.95, 0.072, 0], [r + 0.022, 0.066, 0], [r + 0.026, 0.045, 0], [r + 0.016, 0.026, 0], [r * 0.95, 0.02, 0]], 0.005, { seg: 5 });
};
export const ashtray: PropFn = (b, o = {}) => {
  const r = rngOf(o), g = o.metal ? M.silver : M.glassTwo; void g;
  const m = o.metal ? M.silver : M.chrome;
  b.lathe(m, [[0.0001, 0.001], [0.055, 0.001], [0.068, 0.012], [0.07, 0.032], [0.06, 0.034], [0.052, 0.014], [0.0001, 0.009]], [0, 0, 0], { seg: 12, flat: !o.metal, tint: 0.75 });
  soft(b, M.dark, [0.06, 0.014, 0.05], [0, 0.012, 0], { seg: 7, rings: 3, tint: 1.6 });
  for (let i = r.int(3, 7); i--;) { const a = r.range(0, TAU), q = r.range(0.01, 0.045); rod(b, M.cream, [Math.cos(a) * q, 0.02, Math.sin(a) * q], [Math.cos(a) * q + r.range(-0.02, 0.02), 0.026, Math.sin(a) * q + r.range(-0.02, 0.02)], 0.004, { seg: 4 }); }
  if (o.lit) rod(b, M.white, [0.062, 0.036, 0], [0.02, 0.026, 0.02], 0.004, { seg: 4 });
};
export const paper_pile: PropFn = (b, o = {}) => { const r = rngOf(o); paperStack(b, r, 0, 0, 0, o.h ?? r.range(0.02, 0.09), r.range(-0.2, 0.2)); if (o.loose !== false) papers(b, r, 0.16, 0, 0.03, 3); };
export const folder: PropFn = (b, o = {}) => {
  const r = rngOf(o), n = o.n ?? 1; let y = 0;
  for (let i = 0; i < n; i++) { const t = r.range(0.006, 0.022); b.push([r.range(-0.01, 0.01), y, r.range(-0.01, 0.01)], [0, r.range(-0.14, 0.14), 0]); bx(b, M.folder, 0.235, t, 0.315, 0, 0, 0, { tint: r.range(0.75, 1.1) }); bx(b, M.pedge, 0.21, t * 0.7, 0.3, 0.013, t * 0.15, 0.002, { skip: 'pyny' }); b.pop(); y += t; }
  if (o.open) { flat(b, M.folder, 0.235, 0.315, -0.24, 0.002, 0); papers(b, r, -0.24, 0.003, 0, 2, 0.01); }
};
/** Ring binders standing in a row. o.n */
export const binders: PropFn = (b, o = {}) => {
  const r = rngOf(o), n = o.n ?? 5; let x = -n * 0.0375;
  for (let i = 0; i < n; i++) { const w = r.chance(0.7) ? 0.07 : 0.045, t = r.range(0.7, 1.05); b.push([x + w / 2, 0, r.range(-0.012, 0.006)], [0, 0, 0]); bx(b, { all: i % 4 === 2 ? M.red : M.black, py: M.pedge }, w, 0.315, 0.28, 0, 0, 0, { tint: t }); bx(b, M.white, w * 0.7, 0.13, 0.001, 0, 0.14, 0.1405, { skip: 'nz' }); drumZ(b, M.silver, 0.011, 0.002, 0, 0.055, 0.1405, { seg: 8 }); b.pop(); x += w + 0.003; }
};
export const desk_tray: PropFn = (b, o = {}) => {
  const r = rngOf(o), n = o.n ?? 2;
  for (let i = 0; i < n; i++) { const y = i * 0.075 + 0.004; b.push([0, y, i * -0.012]); bx(b, M.black, 0.26, 0.004, 0.34); for (const s of [-1, 1]) bx(b, M.black, 0.004, 0.05, 0.34, s * 0.128, 0, 0); bx(b, M.black, 0.26, 0.05, 0.004, 0, 0, -0.168); paperStack(b, r, 0, 0.004, 0, r.range(0.006, 0.035), r.range(-0.05, 0.05)); if (i) for (const s of [-1, 1]) for (const t of [-1, 1]) rod(b, M.chrome, [s * 0.125, -0.026, t * 0.14], [s * 0.125, 0, t * 0.14], 0.003, { seg: 4 }); b.pop(); }
};
export const pen_pot: PropFn = (b, o = {}) => { const r = rngOf(o); cy(b, M.black, 0.036, 0.038, 0.1, 0, 0, 0, { seg: 8, caps: 'bottom' }); cy(b, M.dark, 0.034, 0.034, 0.001, 0, 0.07, 0, { seg: 8 }); b.lathe(M.black, [[0.036, 0.1], [0.034, 0.07]], [0, 0, 0], { seg: 8 }); for (let i = 0; i < 6; i++) { const a = r.range(0, TAU), q = r.range(0.01, 0.03); rod(b, r.pick([M.gold, M.red, M.blackS, M.wood, M.silver]), [Math.cos(a) * 0.012, 0.03, Math.sin(a) * 0.012], [Math.cos(a) * q * 1.4, r.range(0.14, 0.17), Math.sin(a) * q * 1.4], 0.0035, { seg: 5 }); } };
export const rolodex: PropFn = (b) => { for (const s of [-1, 1]) exX(b, M.black, [[0.07, 0], [0.05, 0.03], [0.012, 0.075], [-0.012, 0.075], [-0.05, 0.03], [-0.07, 0]], 0.006, [s * 0.062, 0, 0]); bx(b, M.black, 0.125, 0.006, 0.14); for (let i = 0; i < 15; i++) b.at([0, 0.07, 0], [i / 15 * TAU, 0, 0], () => bx(b, M.pedge, 0.095, 0.042, 0.004, 0, 0.018, 0, { tint: 0.95 })); for (const s of [-1, 1]) drumX(b, M.blackS, 0.017, 0.02, s * 0.074, 0.07, 0, { seg: 8 }); };
export const stapler: PropFn = (b) => { bx(b, M.black, 0.036, 0.012, 0.16, 0, 0, 0, { bevel: 0.004 }); b.at([0, 0.02, -0.065], [-0.13, 0, 0], () => { bx(b, M.silver, 0.02, 0.012, 0.15, 0, 0, 0.075); bx(b, M.red, 0.032, 0.02, 0.14, 0, 0.012, 0.07, { bevel: 0.007 }); }); };
export const photo_frame: PropFn = (b, o = {}) => { const w = o.w ?? 0.15, h = o.h ?? 0.2; b.at([0, 0, 0], [-0.22, 0, 0], () => { frame(b, o.mat ?? M.silver, w, h, 0.016, 0.012, 0, 0, 0); pic(b, o.pic ?? 'painting_c', w - 0.03, h - 0.03, 0, 0.015, 0.004); b.quad(M.black, [w / 2, 0, 0], [-w / 2, 0, 0], [-w / 2, h, 0], [w / 2, h, 0]); }); b.tri(M.black + '#two', [0, 0, -0.1], [0.02, h * 0.6, -h * 0.13], [-0.02, h * 0.6, -h * 0.13]); };
export const desk_calendar: PropFn = (b) => { exX(b, M.black, [[0.05, 0], [0, 0.012], [-0.05, 0]], 0.15); b.at([0, 0.01, 0.044], [-0.36, 0, 0], () => { bx(b, M.pedge, 0.13, 0.12, 0.006); pic(b, M.psheet, 0.13, 0.12, 0, 0, 0.0035); }); b.at([0, 0.01, -0.044], [0.36, 0, 0], () => bx(b, M.pedge, 0.13, 0.12, 0.005)); };
export const adding_machine: PropFn = (b, o = {}) => { const m = plastic(o, 'cream'); exX(b, m, [[0.13, 0], [0.13, 0.03], [0.02, 0.06], [-0.02, 0.09], [-0.12, 0.09], [-0.13, 0.05], [-0.13, 0]], 0.21); b.at([0, 0.0465, 0.076], [0.267, 0, 0], () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) bx(b, i === 4 ? M.red : i === 3 ? M.grey : M.black, 0.026, 0.009, 0.018, -0.068 + i * 0.034, 0, -0.036 + j * 0.024, { bevel: 0.002 }); }); b.at([0, 0.078, 0.001], [-0.72, 0, 0], () => pic(b, M.screenOff, 0.14, 0.024, 0, -0.012, 0.004)); drumX(b, M.white, 0.028, 0.06, 0.05, 0.1, -0.08, { seg: 10 }); shell(b, M.white, 1, 4, (u, v) => [0.02 + u * 0.06, 0.1 + Math.sin(v * 2.2) * 0.07, -0.055 - v * 0.02 + v * v * -0.06], 0.0004); };
export const desk_fan: PropFn = (b, o = {}) => {
  const y = 0.28; cy(b, M.grey, 0.085, 0.075, 0.03, 0, 0, 0, { seg: 12 }); rod(b, M.chrome, [0, 0.03, 0], [0, y - 0.04, -0.03], 0.012); b.sphere(M.grey, [0.05, 0.05, 0.07], [0, y, -0.03], { seg: 8, rings: 5 });
  for (const z of [0.012, 0.075]) torus(b, M.chrome, z > 0.05 ? 0.11 : 0.14, 0.0025, [0, y, z], { rot: [PI / 2, 0, 0], seg: 16, tube: 3 }); torus(b, M.chrome, 0.15, 0.003, [0, y, 0.045], { rot: [PI / 2, 0, 0], seg: 18, tube: 4 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = Math.cos(a), s = Math.sin(a); b.tube(M.chrome, [[c * 0.02, y + s * 0.02, 0.09], [c * 0.11, y + s * 0.11, 0.078], [c * 0.15, y + s * 0.15, 0.045], [c * 0.13, y + s * 0.13, 0.008], [c * 0.04, y + s * 0.04, -0.002]], 0.0014, { seg: 3 }); }
  drumZ(b, M.chrome, 0.022, 0.008, 0, y, 0.092, { seg: 10 });
  if (!o.noblades) for (let i = 0; i < 4; i++) b.at([0, y, 0.045], [0, 0, i * PI / 2], () => surf(b, M.grey + '#two', 3, 1, (u, v) => [0.02 + u * 0.11, (v - 0.5) * (0.03 + u * 0.06), (v - 0.5) * 0.03 * (1 - u * 0.4)]));
};
export const radio_transistor: PropFn = (b) => { bx(b, M.black, 0.26, 0.16, 0.07, 0, 0, 0, { bevel: 0.006 }); frame(b, M.silver, 0.25, 0.15, 0.006, 0.006, 0, 0.005, 0.035); bx(b, M.speaker, 0.12, 0.1, 0.002, -0.055, 0.03, 0.036, { skip: 'nz' }); bx(b, M.white, 0.1, 0.03, 0.002, 0.065, 0.1, 0.036, { skip: 'nz' }); bx(b, M.red, 0.002, 0.028, 0.002, 0.08, 0.101, 0.038); for (const x of [0.04, 0.09]) drumZ(b, M.silver, 0.015, 0.012, x, 0.055, 0.041, { seg: 10 }); b.tube(M.black, [[-0.12, 0.155, 0], [-0.115, 0.19, 0], [0.115, 0.19, 0], [0.12, 0.155, 0]], 0.006, { seg: 5 }); rod(b, M.chrome, [0.115, 0.15, -0.03], [0.2, 0.42, -0.06], 0.0025, { seg: 4 }); };
export const tape_recorder: PropFn = (b, o = {}) => { // portable reel-to-reel
  bx(b, { all: M.black, py: M.grey }, 0.36, 0.11, 0.33, 0, 0, 0, { bevel: 0.006 });
  for (const s of [-1, 1]) reel(b, [s * 0.088, 0.116, -0.055], 0.078, [0, 0, 0], s < 0 ? 0.9 : 0.5);
  bx(b, M.blackS, 0.11, 0.022, 0.045, 0, 0.11, 0.05, { bevel: 0.006 }); for (let i = 0; i < 6; i++) bx(b, i === 1 ? M.red : M.blackS, 0.026, 0.014, 0.024, -0.085 + i * 0.032, 0.11, 0.115, { bevel: 0.002 });
  bx(b, M.white, 0.05, 0.004, 0.03, 0.13, 0.11, 0.06); for (const x of [0.12, 0.15]) cy(b, M.silver, 0.011, 0.01, 0.014, x, 0.11, 0.12, { seg: 8 });
  if (o.handle !== false) b.tube(M.black, [[-0.09, 0.055, 0.165], [-0.085, 0.06, 0.2], [0.085, 0.06, 0.2], [0.09, 0.055, 0.165]], 0.007, { seg: 5 });
};
/** Tape reel lying flat (axis Y in its own frame). `full` 0..1. */
export function reel(b: MeshBuilder, pos: V3, r: number, rot: V3, full = 0.8, m: string = M.silver) {
  b.at(pos, rot, () => {
    cy(b, M.tape, r * (0.35 + 0.58 * full), r * (0.35 + 0.58 * full), r * 0.08, 0, 0.001, 0, { seg: 16, caps: 'top' });
    for (const y of [0, r * 0.09]) { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.push([0, y, 0], [0, a, 0]); const pts: V2[] = [[r * 0.2, r * 0.13]]; for (let k = 0; k <= 4; k++) { const t = -0.42 + k * 0.21; pts.push([Math.cos(t) * r, -Math.sin(t) * r]); } pts.push([r * 0.2, -r * 0.13]); b.poly(m + (m.includes('#two') ? '' : '#two'), pts.map(([x, z]) => [x, 0.0015, z] as V3)); b.pop(); } torus(b, m, r * 0.97, r * 0.03, [0, y + 0.001, 0], { seg: 18, tube: 4 }); }
    cy(b, m, r * 0.3, r * 0.3, r * 0.12, 0, 0, 0, { seg: 10 }); cy(b, M.black, r * 0.1, r * 0.08, r * 0.1, 0, r * 0.11, 0, { seg: 6 });
  });
}
export const walkie_talkie: PropFn = (b, o = {}) => { const go = () => { bx(b, M.black, 0.075, 0.21, 0.042, 0, 0, 0, { bevel: 0.006 }); bx(b, M.speaker, 0.056, 0.06, 0.002, 0, 0.115, 0.0215, { skip: 'nz' }); bx(b, M.silver, 0.055, 0.012, 0.002, 0, 0.09, 0.0215, { skip: 'nz' }); rod(b, M.black, [0.024, 0.21, 0], [0.024, 0.37, 0], 0.007, { r1: 0.004 }); for (const x of [-0.026, -0.006]) cy(b, M.black, 0.009, 0.008, 0.016, x, 0.21, 0, { seg: 8 }); bx(b, M.red, 0.008, 0.045, 0.018, -0.04, 0.12, 0, { bevel: 0.002 }); }; if (o.lying) b.at([0, 0.021, 0.1], [-PI / 2, 0, 0], go); else go(); };
export const torch: PropFn = (b, o = {}) => { b.push([0, 0.026, 0], [0, o.rot ?? 0.3, 0]); drumZ(b, M.iron, 0.018, 0.17, 0, -0.006, -0.05, { seg: 8 }); b.cyl(M.iron, 0.018, 0.027, 0.03, [0, -0.002, 0.05], { rot: [PI / 2, 0, 0], seg: 10 }); drumZ(b, M.iron, 0.027, 0.03, 0, -0.002, 0.08, { seg: 10 }); drumZ(b, o.on ? M.warm : M.chrome, 0.023, 0.002, 0, -0.002, 0.096, { seg: 10 }); bx(b, M.red, 0.01, 0.006, 0.02, 0, 0.01, 0); b.pop(); };
export const clipboard: PropFn = (b, o = {}) => { const g = () => { bx(b, M.board, 0.23, 0.004, 0.33); flat(b, M.psheet, 0.21, 0.297, 0, 0.0052, 0.008, 0.01); bx(b, M.silver, 0.09, 0.012, 0.03, 0, 0.004, -0.148, { bevel: 0.003 }); }; if (o.wall) b.at([0, 0.165, 0.004], [PI / 2, 0, 0], g); else g(); };
export const briefcase: PropFn = (b, o = {}) => {
  const g = () => { bx(b, o.mat ?? M.leather, 0.46, 0.34, 0.11, 0, 0, 0, { bevel: 0.012 }); bx(b, M.brass, 0.465, 0.345, 0.004, 0, -0.0025, 0.012, { }); b.tube(M.black, [[-0.06, 0.335, 0], [-0.055, 0.375, 0], [0.055, 0.375, 0], [0.06, 0.335, 0]], 0.009, { seg: 6 }); for (const s of [-1, 1]) bx(b, M.brass, 0.045, 0.02, 0.012, s * 0.15, 0.33, 0.014, { bevel: 0.003 }); };
  if (o.lying) b.at([0, 0.055, 0.17], [-PI / 2, 0, 0], g); else g();
};
export const cardboard_box: PropFn = (b, o = {}) => {
  const w = o.w ?? 0.45, h = o.h ?? 0.32, d = o.d ?? 0.35, m = M.card, r = rngOf(o);
  if (o.open) {
    bx(b, m, w, h, d, 0, 0, 0, { skip: 'py' }); b.push([0, h / 2 + 0.01, 0]); for (const [a, L] of [[0, d], [PI / 2, w], [PI, d], [-PI / 2, w]]) { b.push([0, 0, 0], [0, a, 0]); const D = (a % PI === 0 ? d : w) / 2 - 0.006, W = (a % PI === 0 ? w : d) / 2; void L; b.quad(m, [W, -h / 2, -D], [-W, -h / 2, -D], [-W, h / 2, -D], [W, h / 2, -D].map((q) => q) as V3, { tint: 0.75, normal: [0, 0, 1] }); b.pop(); } b.pop();
    for (const s of [-1, 1]) { b.at([s * w / 2, h, 0], [0, 0, s * r.range(-0.9, -0.3)], () => bx(b, m, 0.004, d * 0.48, d, 0, 0, 0)); b.at([0, h, s * d / 2], [s * r.range(0.4, 1.1), 0, 0], () => bx(b, m, w, d * 0.45, 0.004)); }
    flat(b, M.psheet, w * 0.8, d * 0.8, 0, h * 0.7, 0, 0.1, { tint: 0.8 }); bx(b, M.folder, w * 0.7, 0.05, d * 0.6, 0, h * 0.7 - 0.02, 0, { rot: [0, 0.2, 0.12] });
  } else { bx(b, m, w, h, d, 0, 0, 0, { bevel: 0.004 }); bx(b, M.cream, 0.05, 0.001, d, 0, h, 0, { tint: 0.8 }); for (const s of [1, -1]) bx(b, M.cream, 0.05, h * 0.25, 0.001, 0, h * 0.75, s * d / 2, { tint: 0.8 }); pic(b, M.white, 0.1, 0.07, w * 0.25, h * 0.55, d / 2 + 0.001); }
  if (h > 0.25) col(b, w, h, d, 0, 0, 0, { surface: 'fabric', bullet: false });
};
export const newspaper: PropFn = (b, o = {}) => { const r = rngOf(o); for (let i = 0; i < 3; i++) b.at([r.range(-0.01, 0.01), i * 0.004, r.range(-0.01, 0.01)], [0, r.range(-0.08, 0.08), 0], () => { bx(b, M.pedge, 0.3, 0.004, 0.4, 0, 0, 0, { skip: 'py' }); flat(b, M.news, 0.3, 0.4, 0, 0.004, 0); }); };
export const bottle: PropFn = (b, o = {}) => { // o.kind wine|spirit|beer, o.fallen
  const k = o.kind ?? 'wine', m = o.mat ?? (k === 'spirit' ? M.brass : M.bottle), [r, h, sh, n] = k === 'wine' ? [0.037, 0.3, 0.19, 0.014] : k === 'beer' ? [0.031, 0.23, 0.13, 0.012] : [0.042, 0.27, 0.19, 0.015];
  const go = () => { b.lathe(m, [[0.0001, 0.002], [r * 0.9, 0], [r, 0.008], [r, sh], [r * 0.8, sh + 0.02], [n, sh + 0.045], [n, h], [n * 0.9, h + 0.002], [0.0001, h + 0.002]], [0, 0, 0], { seg: 10, tess: 9 }); surf(b, k === 'wine' ? 'wine_label' : M.white, 5, 1, (u, v) => { const a = -(u - 0.5) * 2.2 + PI / 2; return [Math.cos(a) * (r + 0.0008), sh * 0.25 + v * sh * 0.55, Math.sin(a) * (r + 0.0008)]; }, { uv: 'fit' }); cy(b, o.open ? M.dark : k === 'wine' ? M.red : M.black, n + 0.001, n + 0.001, o.open ? 0.012 : 0.05, 0, h - (o.open ? 0.012 : 0.048), 0, { seg: 8 }); };
  if (o.fallen) b.at([-0.14, r, 0], [0.4, 0, -PI / 2], go); else go();
};
export const wine_glass: PropFn = (b, o = {}) => { const g = M.glassTwo; b.lathe(M.chrome, [[0.033, 0.001], [0.03, 0.003], [0.005, 0.007], [0.004, 0.085]], [0, 0, 0], { seg: 8, tess: 9 }); b.lathe(g, [[0.004, 0.085], [0.03, 0.105], [0.036, 0.135], [0.03, 0.18]], [0, 0, 0], { seg: 10, tess: 9, tint: 1.3 }); if (o.fill !== 0) b.lathe(o.wine ?? M.red, [[0.004, 0.086], [0.028, 0.105], [0.034, 0.125], [0.0001, 0.125]], [0, 0, 0], { seg: 8, tess: 9, tint: 0.55 }); };
export const tumbler: PropFn = (b, o = {}) => { b.lathe(M.glassTwo, [[0.0001, 0.002], [0.034, 0.002], [0.038, 0.085]], [0, 0, 0], { seg: 9, tess: 9, tint: 1.3 }); if (o.fill !== 0) cy(b, 'brass#spec0.5', 0.031, 0.033, 0.03, 0, 0.01, 0, { seg: 8, tint: 0.8 }); };
export const plate: PropFn = (b, o = {}) => { const r = o.r ?? 0.13; b.lathe(M.whiteS, [[0.0001, 0.004], [r * 0.6, 0.004], [r * 0.68, 0.012], [r, 0.02], [r, 0.023], [r * 0.99, 0.024]].slice(2) as V2[], [0, 0, 0], { seg: 14, tess: 9 }); b.lathe(M.whiteS, [[r, 0.023], [r * 0.7, 0.014], [r * 0.64, 0.009], [0.0001, 0.008]], [0, 0, 0], { seg: 14, tess: 9 }); };
/** Knife right, forks left of a plate centred at the origin. */
export const cutlery: PropFn = (b) => { for (const [x, k] of [[-0.165, 0], [-0.19, 0], [0.165, 1], [0.19, 2]]) { bx(b, M.chrome, 0.009, 0.004, 0.11, x, 0, 0.045); if (k === 1) bx(b, M.chrome, 0.018, 0.003, 0.1, x, 0, -0.058); else if (k === 2) soft(b, M.chrome, [0.036, 0.008, 0.055], [x, 0.004, -0.035], { seg: 6, rings: 3 }); else { bx(b, M.chrome, 0.022, 0.003, 0.03, x, 0, -0.024); for (const s of [-1, 0, 1]) bx(b, M.chrome, 0.004, 0.003, 0.045, x + s * 0.0085, 0, -0.06); } } };
export const book_stack: PropFn = (b, o = {}) => { const r = rngOf(o); let y = 0; for (let i = o.n ?? 4; i--;) { const t = r.range(0.02, 0.05); book(b, r, o.old ? 'book_old' : 'books', r.range(-0.015, 0.015), y, r.range(-0.015, 0.015), r.range(0.2, 0.26), t, r.range(0.15, 0.19), r.range(-0.3, 0.3)); y += t; } };
export const first_aid_kit: PropFn = (b, o = {}) => { b.push([0, 0, 0.055]); bx(b, M.white, 0.32, 0.24, 0.11, 0, 0, 0, { bevel: 0.012 }); bx(b, M.red, 0.12, 0.036, 0.002, 0, 0.102, 0.056, { skip: 'nz' }); bx(b, M.red, 0.036, 0.12, 0.003, 0, 0.06, 0.056, { skip: 'nz' }); pull(b, M.silver, 0, 0.225, 0.055, 0.08); b.pop(); void o; };
export const helmet: PropFn = (b, o = {}) => { b.lathe(o.mat ?? M.green, [[0.155, 0.0], [0.15, 0.02], [0.128, 0.05], [0.122, 0.09], [0.1, 0.135], [0.06, 0.16], [0.0001, 0.168]], [0, 0, 0], { seg: 12, tess: 9 }); b.lathe(M.black, [[0.0001, 0.12], [0.1, 0.06], [0.155, 0.0]].reverse() as V2[], [0, 0, 0], { seg: 12, inside: true, tint: 0.5, tess: 9 }); };
export const holdall: PropFn = (b, o = {}) => { soft(b, o.mat ?? M.cloth, [0.62, 0.3, 0.3], [0, 0.15, 0], { e: 0.6, seg: 14, rings: 6, noise: (p) => 0.05 * Math.sin(p[0] * 9 + p[1] * 5) }); for (const s of [-1, 1]) { b.tube(M.black, [[-0.13, 0.12, s * 0.15], [-0.12, 0.27, s * 0.11], [-0.07, 0.36, s * 0.03], [0.07, 0.35, s * 0.04], [0.12, 0.27, s * 0.11], [0.13, 0.12, s * 0.15]], 0.011, { seg: 5 }); } b.tube(M.silver, [[-0.26, 0.24, 0], [-0.1, 0.298, 0], [0.1, 0.298, 0], [0.26, 0.24, 0]], 0.005, { seg: 4 }); };
export const toolbox: PropFn = (b, o = {}) => { const m = plastic(o, 'red'); bx(b, m, 0.48, 0.18, 0.2, 0, 0, 0, { bevel: 0.005 }); exX(b, m, [[0.1, 0], [0.1, 0.03], [0.05, 0.065], [-0.05, 0.065], [-0.1, 0.03], [-0.1, 0]], 0.482, [0, 0.182, 0]); b.tube(M.chrome, [[-0.12, 0.245, 0], [-0.12, 0.285, 0], [0.12, 0.285, 0], [0.12, 0.245, 0]], 0.007, { seg: 5 }); for (const s of [-1, 1]) bx(b, M.silver, 0.04, 0.05, 0.008, s * 0.15, 0.155, 0.102, { bevel: 0.002 }); };
export const jerry_can: PropFn = (b, o = {}) => { const m = plastic(o, 'green'); bx(b, m, 0.345, 0.4, 0.165, 0, 0, 0, { bevel: 0.03 }); for (const s of [1, -1]) for (const q of [1, -1]) b.at([0, 0.2, s * 0.083], [0, 0, q * 0.72], () => bx(b, m, 0.34, 0.03, 0.008, 0, -0.015, 0, { tint: 1.15 })); for (const z of [-0.045, 0, 0.045]) b.tube(m, [[-0.1, 0.39, z], [-0.09, 0.45, z], [0.06, 0.45, z], [0.07, 0.39, z]], 0.011, { seg: 5 }); b.at([0.125, 0.4, 0], [0, 0, -0.7], () => { cy(b, m, 0.03, 0.03, 0.05, 0, 0, 0, { seg: 8 }); bx(b, M.steel, 0.075, 0.014, 0.05, 0, 0.05, 0); }); };
export const coffee_maker: PropFn = (b) => { exX(b, M.blackS, [[0.12, 0], [0.12, 0.03], [-0.02, 0.035], [-0.03, 0.24], [0.1, 0.25], [0.1, 0.33], [-0.12, 0.33], [-0.12, 0]], 0.19); cy(b, M.silver, 0.065, 0.065, 0.004, 0, 0.031, 0.045, { seg: 12 }); b.lathe(M.glassTwo, [[0.05, 0.036], [0.066, 0.06], [0.066, 0.1], [0.045, 0.15], [0.05, 0.17]], [0, 0, 0.045], { seg: 12, tint: 1.2 }); cy(b, M.dark, 0.05, 0.062, 0.06, 0, 0.038, 0.045, { seg: 10, tint: 0.6 }); b.tube(M.black, [[0, 0.16, 0.09], [0, 0.155, 0.14], [0, 0.08, 0.135], [0, 0.07, 0.108]], 0.007, { seg: 5 }); bx(b, M.red + '#glow', 0.02, 0.012, 0.003, 0.06, 0.01, 0.12); };
export const cassette_player: PropFn = (b) => { bx(b, M.black, 0.16, 0.05, 0.26, 0, 0, 0, { bevel: 0.006 }); bx(b, M.speaker, 0.13, 0.002, 0.08, 0, 0.05, -0.07); bx(b, M.silver, 0.12, 0.004, 0.075, 0, 0.049, 0.02, { bevel: 0.001 }); for (let i = 0; i < 5; i++) bx(b, i ? M.silver : M.red, 0.02, 0.012, 0.022, -0.052 + i * 0.026, 0.044, 0.112, { bevel: 0.002 }); };
export const gas_mask: PropFn = (b) => { b.sphere(M.black, [0.08, 0.11, 0.075], [0, 0.1, 0], { seg: 10, rings: 6 }); for (const s of [-1, 1]) { b.at([s * 0.037, 0.13, 0.058], [0, s * 0.35, 0], () => { drumZ(b, M.silver, 0.033, 0.012, 0, 0, 0, { seg: 12 }); drumZ(b, M.screenOff, 0.027, 0.003, 0, 0, 0.008, { seg: 12 }); }); } drumZ(b, M.green, 0.042, 0.06, 0, 0.055, 0.1, { seg: 12 }); for (const s of [-1, 1]) b.tube(M.cloth, [[s * 0.07, 0.15, 0.02], [s * 0.09, 0.16, -0.05], [0, 0.14, -0.1]], 0.008, { seg: 4 }); };
export const ammo_loose: PropFn = (b, o = {}) => { const r = rngOf(o); for (let i = o.n ?? 9; i--;) { const x = r.range(-0.08, 0.08), z = r.range(-0.06, 0.06); if (r.chance(0.5)) { cy(b, M.brass, 0.005, 0.005, 0.02, x, 0, z, { seg: 6 }); b.sphere('brass#spec0.3', [0.0045, 0.009, 0.0045], [x, 0.02, z], { seg: 6, rings: 3, tint: 0.7 }); } else b.at([x, 0.005, z], [0, r.range(0, TAU), 0], () => rod(b, M.brass, [-0.01, 0, 0], [0.016, 0, 0], 0.005, { seg: 6 })); } };
export const playing_cards: PropFn = (b, o = {}) => { const r = rngOf(o); bx(b, M.pedge, 0.063, 0.014, 0.088, 0.12, 0, 0, { rot: [0, 0.2, 0] }); for (let i = 0; i < 9; i++) flat(b, i % 3 ? M.white : M.red, 0.063, 0.088, r.range(-0.12, 0.05), 0.001 + i * 0.0007, r.range(-0.1, 0.1), r.range(0, TAU)); };
export const keys_ring: PropFn = (b) => { torus(b, M.chrome, 0.016, 0.0015, [0, 0.002, 0], { seg: 10, tube: 3 }); for (let i = 0; i < 4; i++) b.at([0, 0.001 + i * 0.001, 0], [0, i * 0.4 - 0.5, 0], () => { cy(b, i % 2 ? M.brass : M.silver, 0.011, 0.011, 0.002, 0.03, 0, 0, { seg: 8 }); bx(b, i % 2 ? M.brass : M.silver, 0.035, 0.002, 0.006, 0.055, 0, 0); }); };
void sag; void exY; void exZ; void bend; void bookRow; void knob; void front;
