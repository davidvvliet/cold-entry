// node tools/turn.mjs <program> [arguments …]   Any heavy job (Python, sharp, encoders, over about 500 MB) waits its turn in the same queue as Blender and the light bakes, and takes its children with it when it is stopped.
import { spawn } from 'node:child_process'; import { slot } from './slot.mjs';
const [cmd, ...args] = process.argv.slice(2); if (!cmd) { console.log('node tools/turn.mjs <program> [arguments]'); process.exit(2); }
await slot('real', 1); const p = spawn(cmd, args, { stdio: 'inherit', detached: true }), stop = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop); p.on('error', (e) => { console.log(e.message); process.exit(1); }); p.on('exit', (code, sig) => process.exit(sig ? 1 : code ?? 1));
