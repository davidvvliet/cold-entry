// Runs the people build in Blender, one heavy job at a time on this machine: node run.mjs <outfit or head names | all>
// MH_SRC: unpacked sources, CHAR_OUT: folder for the unpacked results
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { slot } from '../../../tools/slot.mjs';
const free = await slot('bake', 1), here = fileURLToPath(new URL('.', import.meta.url));
const p = spawn(process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender', ['-t', '3', '-b', '--python-exit-code', '1', '--python', here + 'build.py', '--', ...process.argv.slice(2)], { stdio: ['ignore', 'pipe', 'pipe'] });
const stop = () => { try { p.kill('SIGKILL'); } catch { /* gone */ } }; process.on('exit', stop); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { stop(); process.exit(1); });
let rest = ''; const say = (d) => { const l = (rest + d).split('\n'); rest = l.pop(); for (const x of l) if (/^BUILT|Error|error|File |assert/.test(x)) console.log(x); }; p.stdout.on('data', say); p.stderr.on('data', say);
p.on('close', (c) => { free(); process.exit(c ?? 1); });
