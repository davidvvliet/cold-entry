// Room impulse responses, generated in code. Each is a stereo pair built from
//   1. early reflections: image sources of a real box (width, height, length), heard by two ears 0.18 m apart,
//      losing level and treble at every bounce;
//   2. a late tail: noise in seven bands, each with its own decay time, swelling in as the reflections thicken;
//   3. for ducts and hangars, the ring of the sheet metal itself.
export type Space = 'vent' | 'smallroom' | 'office' | 'corridor' | 'hall' | 'stonehall' | 'stairwell' | 'garage' | 'outdoor' | 'forest' | 'hangar';

interface Room {
  /** Box in metres: width, height, length. Zero for open air. */
  box: [number, number, number];
  /** Reflection kept per bounce, and the low-pass (Hz) of one bounce. */
  keep: number; soft: number;
  /** Decay time to -60 dB at 80, 200, 500, 1200, 3000, 6500 and 12000 Hz. */
  t60: [number, number, number, number, number, number, number];
  /** Tail level against the early part, and seconds before it has built up. */
  tail: number; build: number;
  /** Overall return level, and how much of it close sounds (own hands, own feet) get. */
  wet: number; near: number;
  /** Discrete far echoes: [seconds, gain, low-pass Hz]. */
  echo?: [number, number, number][];
  /** Ringing metal: number of modes, lowest and highest Hz, seconds, gain. */
  metal?: [number, number, number, number, number];
}

export const SPACES: Record<Space, Room> = {
  // A one-metre steel duct: dense flutter, boxy resonance, ringing walls, almost no size.
  vent: { box: [1, 1, 11], keep: .9, soft: 7500, t60: [.5, .62, .6, .5, .34, .2, .1], tail: .5, build: .012, wet: .95, near: 1, metal: [54, 165, 3400, .42, .55] },
  smallroom: { box: [3.2, 2.6, 4], keep: .68, soft: 5200, t60: [.42, .4, .36, .32, .28, .22, .15], tail: .5, build: .014, wet: .36, near: .7 },
  // Carpet and ceiling tiles: short, dull.
  office: { box: [9, 2.8, 14], keep: .5, soft: 3600, t60: [.62, .52, .42, .36, .31, .25, .16], tail: .5, build: .025, wet: .3, near: .55 },
  // Two hard parallel walls: flutter.
  corridor: { box: [2, 2.6, 26], keep: .8, soft: 6200, t60: [.95, 1.0, .95, .85, .7, .48, .26], tail: .5, build: .03, wet: .46, near: .7 },
  hall: { box: [14, 7, 24], keep: .74, soft: 5600, t60: [1.9, 1.75, 1.6, 1.4, 1.1, .75, .38], tail: .75, build: .05, wet: .5, near: .55 },
  // Bare stone, high vault: long, dark, slow to bloom.
  stonehall: { box: [18, 15, 42], keep: .87, soft: 6000, t60: [4.6, 4.7, 4.4, 3.7, 2.5, 1.35, .6], tail: 1.05, build: .085, wet: .62, near: .5 },
  stairwell: { box: [3.4, 19, 5.6], keep: .87, soft: 7200, t60: [2.4, 2.7, 2.7, 2.4, 1.8, 1.05, .5], tail: .8, build: .03, wet: .62, near: .75 },
  garage: { box: [34, 2.7, 46], keep: .85, soft: 6000, t60: [3.0, 2.8, 2.4, 2.0, 1.4, .82, .4], tail: .85, build: .05, wet: .58, near: .6 },
  // Open ground with buildings somewhere: no room at all, only slap-back.
  outdoor: { box: [0, 0, 0], keep: 0, soft: 0, t60: [1.3, 1.2, 1.0, .8, .5, .3, .15], tail: .2, build: .16, wet: .34, near: .3, echo: [[.0062, .5, 9000], [.118, .3, 2400], [.171, .22, 2000], [.262, .2, 1500], [.41, .13, 1000], [.63, .09, 700]] },
  forest: { box: [0, 0, 0], keep: 0, soft: 0, t60: [1.0, 1.3, 1.5, 1.3, .8, .4, .15], tail: .34, build: .12, wet: .28, near: .25, echo: [[.006, .35, 5000], [.052, .2, 2600], [.083, .19, 2300], [.137, .16, 1900], [.21, .11, 1300], [.36, .07, 900]] },
  // Submarine pen: enormous, wet concrete, steel.
  hangar: { box: [38, 19, 95], keep: .89, soft: 5200, t60: [6.6, 6.2, 5.4, 4.2, 2.7, 1.35, .55], tail: 1.1, build: .13, wet: .6, near: .5, echo: [[.21, .22, 2200], [.33, .16, 1700]], metal: [26, 58, 900, 1.6, .12] },
};
export const SPACE_NAMES = Object.keys(SPACES) as Space[];

const CENTRES = [80, 200, 500, 1200, 3000, 6500, 12000];
const cache = new Map<string, AudioBuffer>();

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Add an impulse at a fractional sample, softened by `n` one-pole passes at fc. */
function tap(y: Float32Array, sr: number, t: number, g: number, fc: number): void {
  const s = t * sr, i = s | 0, f = s - i;
  const a = 1 - Math.exp(-2 * Math.PI * Math.min(fc, sr * .45) / sr);
  let v0 = g * (1 - f) * a, v1 = g * f * a, z = 0;
  for (let k = i, m = Math.min(y.length, i + 400); k < m; k++) { z = z * (1 - a) + v0; v0 = v1; v1 = 0; y[k] += z; if (k > i + 3 && Math.abs(z) < 1e-6) break; }
}

export function buildImpulse(ctx: BaseAudioContext, name: Space): AudioBuffer {
  const sr = ctx.sampleRate, key = name + sr, hit = cache.get(key); if (hit) return hit;
  const r = SPACES[name], [W, H, L] = r.box, open = W === 0;
  const longest = Math.max(...r.t60), n = Math.ceil(sr * Math.min(7, longest * 1.05 + .15));
  const buf = ctx.createBuffer(2, n, sr);
  let seed = 7; for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;

  const early = [new Float32Array(n), new Float32Array(n)], late = [new Float32Array(n), new Float32Array(n)];
  // --- 1. early
  if (!open) {
    const rnd = rng(seed);
    // Listener and source are both off-centre, or the reflections would pile up on the same samples.
    const ex = W * .43, ey = Math.min(1.6, H * .55), ez = L * .37, sx = W * .61, sy = Math.min(1.35, H * .4), sz = ez + Math.min(1.1, L * .08);
    const reach = name === 'vent' ? .3 : Math.min(.32, .05 + Math.cbrt(W * H * L) * .02);
    const order = name === 'vent' ? 34 : 9, oz = name === 'vent' ? 3 : order;
    const d0 = Math.hypot(sx - ex, sy - ey, sz - ez);
    for (let ix = -order; ix <= order; ix++) for (let iy = -order; iy <= order; iy++) for (let iz = -oz; iz <= oz; iz++) {
      const b = Math.abs(ix) + Math.abs(iy) + Math.abs(iz); if (!b || b > order + 3) continue;
      const jit = 1 + (rnd() - .5) * .03; // walls are not perfect mirrors
      const px = (ix & 1 ? (ix + 1) * W - sx : ix * W + sx), py = (iy & 1 ? (iy + 1) * H - sy : iy * H + sy), pz = (iz & 1 ? (iz + 1) * L - sz : iz * L + sz);
      for (let c = 0; c < 2; c++) {
        const d = Math.hypot(px - (ex + (c ? .09 : -.09)), py - ey, pz - ez) * jit, t = (d - d0) / 343;
        if (t <= 0 || t > reach) continue;
        const side = (px - ex) / Math.max(d, .1) * (c ? 1 : -1); // head shadow
        const g = Math.pow(r.keep, b) * (d0 + .6) / (d + .6) * (1 + .35 * side) * (rnd() < .5 && b > 2 ? -1 : 1);
        tap(early[c], sr, t, g, r.soft / Math.sqrt(b) * (1 + .3 * side));
      }
    }
  }
  if (r.echo) for (const [t, g, fc] of r.echo) for (let c = 0; c < 2; c++) {
    // A far facade is a smear of many small returns, not one click.
    const rnd = rng(seed + c * 77 + (t * 1e4 | 0)), k = open ? 26 : 14;
    for (let i = 0; i < k; i++) { const u = rnd(); tap(early[c], sr, t * (1 + (c ? .012 : -.012)) + u * u * (.004 + t * .09), g * (rnd() * 1.6 - .5) * (1 - u * .7) / Math.sqrt(k) * 2, fc * (.7 + rnd() * .6)); }
  }
  // --- 2. late
  for (let c = 0; c < 2; c++) {
    const rnd = rng(seed ^ (c ? 0x9e3779b9 : 0x51ed270b)), y = late[c];
    for (let b = 0; b < 7; b++) {
      const f = CENTRES[b]; if (f > sr * .44) continue;
      const q = .9, w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
      const lvl = [1.0, 1.0, .95, .85, .62, .4, .2][b] * Math.sqrt(400 / (f * .9 + 120)) * 3; // even energy per octave, then darker on top
      const k = Math.pow(10, -3 / (r.t60[b] * sr)), rise = 1 - Math.exp(-1 / (r.build * .45 * sr));
      let env = 1, bld = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      const end = Math.min(n, Math.ceil(r.t60[b] * 1.15 * sr));
      for (let i = 0; i < end; i++) {
        const x = rnd() * 2 - 1, o = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = o;
        bld += (1 - bld) * rise; env *= k; y[i] += o * env * bld * lvl;
      }
    }
  }
  // --- 3. metal
  if (r.metal) {
    const [k, lo, hi, sec, g] = r.metal, rnd = rng(seed + 5), m = Math.min(n, Math.ceil(sec * 1.6 * sr)), y = [new Float32Array(m), new Float32Array(m)];
    for (let j = 0; j < k; j++) {
      const f = lo * Math.pow(hi / lo, (j + rnd()) / k), d = sec * Math.pow(lo / f, .33) * (.6 + rnd() * .8), dk = Math.pow(10, -3 / (d * sr));
      for (let c = 0; c < 2; c++) {
        const w = 2 * Math.PI * f / sr, cs = 2 * Math.cos(w), ph = rnd() * 6.28; let a = Math.sin(ph), b = Math.sin(ph - w), e = (.4 + rnd()) * Math.pow(lo / f, .25);
        for (let i = 0; i < m; i++) { y[c][i] += a * e; const t = cs * a - b; b = a; a = t; e *= dk; if (e < 1e-5) break; }
      }
    }
    const e = energy(y), ref = energy(early) || 1;
    for (let c = 0; c < 2; c++) for (let i = 0; i < m; i++) early[c][i] += y[c][i] * g * Math.sqrt(ref / e) * Math.min(1, i / (sr * .002));
  }
  // --- balance, then unit energy, so `wet` means the same in every room
  const ee = energy(early) || 1, el = energy(late) || 1, tg = r.tail * Math.sqrt(ee / el);
  const out = [buf.getChannelData(0), buf.getChannelData(1)];
  for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] = early[c][i] + late[c][i] * tg;
  // Nothing below 45 Hz in a room return: it only eats headroom.
  for (let c = 0; c < 2; c++) { const a = Math.exp(-2 * Math.PI * 45 / sr); let x1 = 0, y1 = 0; const o = out[c]; for (let i = 0; i < n; i++) { const x = o[i]; y1 = a * (y1 + x - x1); x1 = x; o[i] = y1; } }
  const k = 1 / Math.sqrt(energy(out) / 2), fadeN = Math.min(n, Math.floor(sr * .05));
  for (let c = 0; c < 2; c++) { const o = out[c]; for (let i = 0; i < n; i++) o[i] *= k; for (let i = 0; i < fadeN; i++) o[n - 1 - i] *= i / fadeN; }
  cache.set(key, buf); return buf;
}
function energy(y: ArrayLike<number>[]): number { let s = 0; for (const a of y) for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return s; }
