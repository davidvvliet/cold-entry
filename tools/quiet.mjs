// node tools/quiet.mjs <minutes> <program> [arguments]   Runs a measurement alone: goes to the head of every queue of slot.mjs, waits until running jobs have ended (nothing is stopped), runs the program with all places held, and gives them back when it ends, or after <minutes>.
// The program's own slot() calls pass at once (CE_QUIET). One measurement at a time; keep it as short as it can be, everybody else waits.
import { spawn, execSync } from 'node:child_process'; import { loadavg } from 'node:os'; import { slot } from './slot.mjs';
const [min, cmd, ...args] = process.argv.slice(2), limit = +min; if (!(limit > 0 && limit <= 60) || !cmd) { console.log('node tools/quiet.mjs <minutes, up to 60> <program> [arguments]'); process.exit(2); }
const t0 = Date.now(), mem = () => execSync('memory_pressure').toString().match(/percentage: (\d+)/)[1];
await slot('quiet', 1); await Promise.all([slot('real', 1, { first: true }), slot('bake', 1, { first: true }), ...[0, 1].map((i) => slot('paint', 2, { first: true, key: `paint#${i}` })), slot('small', 1, { first: true }), ...[0, 1].map((i) => slot('browser', 2, { first: true, key: `browser#${i}` })), ...[0, 1, 2].map((i) => slot('sim', 3, { first: true, key: `sim#${i}` }))]);
console.log(`quiet after ${Math.round((Date.now() - t0) / 1000)} s; load ${loadavg()[0].toFixed(1)}, ${mem()} % memory free`); await new Promise((r) => setTimeout(r, 15000));
const p = spawn(cmd, args, { stdio: 'inherit', detached: true, env: { ...process.env, CE_QUIET: '1' } }), end = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { /* ended */ } };
process.on('exit', end); const late = setTimeout(() => { console.log(`stopped: longer than ${limit} minutes`); process.exit(3); }, limit * 60000);
p.on('error', (e) => { console.log(String(e)); process.exit(1); }); p.on('exit', (c) => { clearTimeout(late); console.log(`load at the end ${loadavg()[0].toFixed(1)}, ${mem()} % memory free`); process.exit(c ?? 1); });
