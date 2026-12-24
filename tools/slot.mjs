// Machine-wide limit on heavy jobs (headless browsers, bakes), shared by everyone working in this checkout.
import { mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
const dir = '/private/tmp/cold-entry-slots'; mkdirSync(dir, { recursive: true });
const alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
export async function slot(kind, n) {
  for (let first = true; ; first = false) {
    for (let i = 0; i < n; i++) { const f = `${dir}/${kind}${i}`; try { writeFileSync(f, String(process.pid), { flag: 'wx' }); const free = () => { try { if (readFileSync(f, 'utf8') === String(process.pid)) unlinkSync(f); } catch { /* gone */ } }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); }); return free; } catch { try { if (!alive(+readFileSync(f, 'utf8'))) unlinkSync(f); } catch { /* raced */ } } }
    if (first) console.log(`(waiting for a free ${kind} slot)`); await new Promise((r) => setTimeout(r, 700 + Math.random() * 600));
  }
}
