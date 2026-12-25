// Machine-wide limit on heavy jobs (headless browsers, bakes), shared by everyone working in this checkout. First come, first served.
// Kinds: 'sim' (3, robots without a browser), 'browser' (2), 'bake' (1, old-school light bakes), 'real' (1, realistic light bakes and Blender).
import { tmpdir } from 'node:os'; import { mkdirSync, writeFileSync, readFileSync, unlinkSync, readdirSync } from 'node:fs';
const dir = process.platform === 'win32' ? `${tmpdir()}/cold-entry-slots` : '/private/tmp/cold-entry-slots'; mkdirSync(dir, { recursive: true });
const alive = (p) => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const rm = (f) => { try { unlinkSync(f); } catch { /* gone */ } };
const mineNow = new Map(); // a program that asks again while it still holds a place keeps that place, so it cannot wait for itself
/** n = how many places of this kind the machine has, not how many you want. Returns a function that gives the place back. */
export async function slot(kind, n, { first: ahead = !!process.env.CE_FIRST, key = kind } = {}) {
  if (process.env.CE_QUIET) return () => {}; // tools/quiet.mjs already holds every place for this program
  if (mineNow.has(key)) return mineNow.get(key);
  const q = `${dir}/${kind}.queue`, mine = `${ahead ? '000000000000001' : String(Date.now()).padStart(15, '0')}-${process.pid}${key === kind ? '' : `-${key.split('#')[1]}`}`; mkdirSync(q, { recursive: true }); writeFileSync(`${q}/${mine}`, '');
  let held = null; const free = () => { mineNow.delete(key); rm(`${q}/${mine}`); if (held) { try { if (readFileSync(held, 'utf8') === String(process.pid)) unlinkSync(held); } catch { /* gone */ } held = null; } };
  process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
  for (let first = true; ; first = false) {
    const line = readdirSync(q).sort().filter((t) => { const ok = alive(+t.split('-')[1]); if (!ok) rm(`${q}/${t}`); return ok; }), place = line.indexOf(mine);
    // only as many as there are slots may try, oldest first
    if (place < n) for (let i = 0; i < n; i++) { const f = `${dir}/${kind}${i}`; try { writeFileSync(f, String(process.pid), { flag: 'wx' }); held = f; mineNow.set(key, free); rm(`${q}/${mine}`); return free; } catch { try { const p = +readFileSync(f, 'utf8'); if (p && !alive(p)) unlinkSync(f); } catch { /* raced */ } } }
    if (first) console.log(`(waiting for a free ${kind} slot, ${Math.max(0, place)} ahead in the queue)`); await new Promise((r) => setTimeout(r, 500 + Math.random() * 300));
  }
}
