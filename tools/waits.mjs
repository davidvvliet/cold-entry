// What was a long frame waiting for? Two things a trace of the browser cannot say: which program had the graphics chip meanwhile, and whether the processors were taken.
//   const w = watch(); ... w.stop(); w.during(from, to) with times as Date.now() gives them. macOS only; elsewhere it says so and knows only about the processors.
//   node tools/waits.mjs [seconds]   says who uses the graphics chip now
import { execFile } from 'node:child_process';
const ask = () => new Promise((ok) => execFile('ioreg', ['-r', '-c', 'AGXDeviceUserClient', '-l', '-w0'], { maxBuffer: 1 << 24 }, (e, out) => ok(e ? '' : out)));
/** graphics time so far in ms, by program */ const read = (s) => { const by = new Map(); for (const q of s.split('+-o ').slice(1)) { const who = /"IOUserClientCreator" = "pid (\d+), ([^"]*)"/.exec(q); if (!who) continue; let n = 0; for (const m of q.matchAll(/"accumulatedGPUTime"=(\d+)/g)) n += +m[1] / 1e6; const k = `${who[2]} (${who[1]})`; by.set(k, (by.get(k) ?? 0) + n); } return by; };
export function watch(every = 80) {
  const S = [], late = []; let on = true, due = performance.now() + 5; const t0 = performance.timeOrigin;
  const beat = setInterval(() => { const n = performance.now(); if (n - due > 4) late.push([t0 + due, n - due]); due = n + 5; }, 5);
  const done = (async () => { while (on) { const a = Date.now(), s = await ask(); S.push([(a + Date.now()) / 2, read(s)]); await new Promise((r) => setTimeout(r, every)); } })();
  return { /** how even the frames were while others used the chip little or much: frames as [from, to], own = the pid whose drawing is ours. Stretches between two readings, sorted by the others' share */ table(frames, own) {
      const B = [[0, 0.1], [0.1, 0.3], [0.3, 0.6], [0.6, 9]].map(([a, b]) => ({ a, b, n: 0, ms: 0, frames: 0, sum: 0, worst: 0, over50: 0, over100: 0 }));
      for (let i = 1; i < S.length; i++) { const [t0, x] = S[i - 1], [t1, y] = S[i], F = frames.filter(([, to]) => to > t0 && to <= t1); if (!F.length) continue; let n = 0; for (const [k, v] of y) if (!k.endsWith(`(${own})`)) n += Math.max(0, v - (x.get(k) ?? v)); const q = B.find((z) => n / (t1 - t0) < z.b); q.n++; q.ms += t1 - t0; for (const [p, r] of F) { const d = r - p; q.frames++; q.sum += d; q.worst = Math.max(q.worst, d); q.over50 += +(d > 50); q.over100 += +(d > 100); } }
      return B.filter((q) => q.n).map((q) => `others under ${q.b > 1 ? 'full' : (q.b * 100).toFixed(0) + ' %'}${q.a ? ` (from ${(q.a * 100).toFixed(0)} %)` : ''}: ${(q.ms / 1000).toFixed(1)} s, ${q.frames} frames of ${(q.sum / q.frames).toFixed(1)} ms on average, worst ${q.worst.toFixed(0)}, over 50 ms ${q.over50}, over 100 ms ${q.over100}`); },
    stop: async () => { on = false; clearInterval(beat); await done; }, during(from, to) {
    const i = Math.max(0, S.findLastIndex((s) => s[0] <= from)), j = S.findIndex((s) => s[0] >= to), a = S[i], b = S[j < 0 ? S.length - 1 : j]; if (!a || !b || a === b) return { over: 0, by: [], late: 0 };
    return { /** the stretch between two readings that the frame lies in, ms */ over: b[0] - a[0], by: [...b[1]].map(([k, v]) => [k, v - (a[1].get(k) ?? 0)]).filter((x) => x[1] > 1).sort((x, y) => y[1] - x[1]), /** how long this program, which does nothing, was not let run at worst */ late: Math.max(0, ...late.filter(([t, d]) => t < to && t + d > from).map((x) => x[1])) }; } };
}
if (process.argv[1]?.endsWith('waits.mjs')) { const w = watch(), t = Date.now(), s = +(process.argv[2] ?? 2); await new Promise((r) => setTimeout(r, s * 1000)); const e = Date.now(); await w.stop(); const d = w.during(t + 200, e - 200); console.log(`${d.over.toFixed(0)} ms: ${d.by.map(([k, v]) => `${k} ${(v / d.over * 100).toFixed(0)} %`).join(', ') || 'nobody'}; kept from running at worst ${d.late.toFixed(0)} ms`); }
