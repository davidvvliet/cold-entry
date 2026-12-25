// node ~/Developer/cold-entry/tools/far-sim.mjs m10_opera/pistol [mission/route ...] [--skill hard,normal,expert] [--seeds 1-5] [--args "--notes --trace a,b"] [--out folder]
// Robot runs on the PC (5 to 10 s of a core each), away from the crowded Mac. Call it INSIDE your worktree: it sends the state as it lies there, committed or not (src, tools, public/bake), waits and prints the table.
// Way: a commit beside your branch -> private repo, refs/heads/sim/<id>; the PC answers with refs/heads/simres/<id> (result.txt, logs/*.txt). Your branch, index and files stay untouched.
import { execFileSync } from 'node:child_process'; import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path';
const a = process.argv.slice(2), runs = [], opt = { skill: 'hard', seeds: '1' }; for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? (opt[a[i].slice(2)] = a[++i]) : runs.push(a[i]);
console.log('NOT IN USE: the PC does not listen for jobs until David has allowed it there. Send your request to the main session instead: branch and commit, mission/route, difficulties, seeds, extra arguments.'); process.exit(2);
if (!runs.length) { console.log('which mission/route?'); process.exit(2); }
const tmp = mkdtempSync(join(tmpdir(), 'far-')), env = { ...process.env, GIT_INDEX_FILE: join(tmp, 'index') }, big = { maxBuffer: 1 << 28 };
const git = (args, e = process.env) => execFileSync('git', args, { env: e, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...big }).trim();
process.chdir(git(['rev-parse', '--show-toplevel']));
const id = `${git(['rev-parse', '--abbrev-ref', 'HEAD']).replace(/[^\w-]/g, '-')}-${Date.now().toString(36)}`, seeds = opt.seeds.split(',').flatMap((s) => { const [x, y] = s.split('-').map(Number); return Array.from({ length: (y ?? x) - x + 1 }, (_, i) => x + i); });
git(['read-tree', 'HEAD'], env); git(['add', '-A', '--', 'src', 'tools', 'public/bake'], env);
const job = { runs, skill: opt.skill.split(','), seeds, args: opt.args ?? '' }, commit = git(['commit-tree', git(['write-tree'], env), '-p', 'HEAD', '-m', JSON.stringify(job)]);
git(['push', '-q', 'work', `${commit}:refs/heads/sim/${id}`]); const t0 = Date.now(); console.log(`${id}: ${runs.length * job.skill.length * seeds.length} runs sent`);
for (;;) {
  await new Promise((r) => setTimeout(r, 4000)); let there = ''; try { there = git(['ls-remote', 'work', `refs/heads/simres/${id}`]); } catch { /* no network for a moment */ }
  if (there) break; if (Date.now() - t0 > 40 * 60e3) { console.log('no answer after 40 minutes: is the PC awake? Nothing is known about these runs.'); process.exit(3); }
}
git(['fetch', '-q', 'work', `refs/heads/simres/${id}:refs/simres/${id}`]); const show = (f) => git(['show', `refs/simres/${id}:${f}`]);
console.log(show('result.txt')); if (opt.out) for (const f of git(['ls-tree', '-r', '--name-only', `refs/simres/${id}`]).split('\n')) { mkdirSync(dirname(join(opt.out, f)), { recursive: true }); writeFileSync(join(opt.out, f), show(f)); }
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s; logs: git show refs/simres/${id}:logs/<name>.txt`);
