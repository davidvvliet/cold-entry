// npx tsx tools/test-brake.ts   Night Express, the guard's valve on the tail platform: pulls it at every quarter of a second of the whole line and sees whether one can then jump.
// He has to have two seconds in a row below 9 m/s, off a bridge and out of a tunnel, before 11.3 s after the pull: then Kolb is there. Where the valve lets itself be pulled that must always be so.
import { BORDER, BRIDGES, NOSE, X, afterValve, boreAt, dist, speedAt } from '../src/missions/m6/plan';
const x = X(7, 14), over = (s: number) => BRIDGES.some((b) => { const d = NOSE + s - x; return d > dist(b.at) - 4 && d < dist(b.at + b.dur) + 4; });
/** as World.braking() */ const slow = (h: number) => (h < 2 ? 1 : h < 11 ? 1 - 0.7 * (h - 2) / 9 : h < 27 ? 0.3 : h < 40 ? 0.3 + 0.7 * (h - 27) / 13 : 1);
let pulls = 0, no = 0, bad = 0, before = 0, wait = 0, longest = 0; const D = 0.05;
for (let t = 0; t < BORDER; t += 0.25) {
  const v0 = speedAt(t), s0 = dist(t); if (v0 <= 9 || boreAt(x, s0)) { wait = 0; continue; } pulls++;
  let c = t, s = s0, run = 0, ok = false; for (let h = 0; h < 11.3 && !ok; h += D) { const k = slow(h), v = speedAt(c) * k; s += v * D; c += D * k; run = v < 9 && !over(s) && !boreAt(x, s) ? run + D : 0; ok = run >= 2; }
  if (!ok) before++; if (afterValve(x, s0, v0)) { no++; wait += 0.25; longest = Math.max(longest, wait); } else { wait = 0; if (!ok) { bad++; if (bad < 6) console.log(`at ${t} s it can be pulled, but nobody can jump`); } }
}
console.log(`${pulls} moments; without the rule ${before} of them are a trap; the valve refuses ${no}, ${longest} s in a row at most; ${bad} traps left`); process.exit(bad ? 1 : 0);
