// Starting Blender on a Mac or a Windows PC: where it is, low priority, how much memory it takes, and whether the machine is free for it.
// BLENDER = path of the program, if it is not in its usual place.
import { spawn, execFile, execFileSync } from 'node:child_process'; import { existsSync, readdirSync, readFileSync } from 'node:fs'; import os from 'node:os';
export const WIN = process.platform === 'win32';
const ps = (cmd) => ['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd]];
export function blender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  if (!WIN) return '/Applications/Blender.app/Contents/MacOS/Blender';
  const d = `${process.env.ProgramFiles}\\Blender Foundation`, v = existsSync(d) ? readdirSync(d).filter((n) => existsSync(`${d}\\${n}\\blender.exe`)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : [];
  if (!v.length) throw new Error('Blender not found, set BLENDER to the path of blender.exe'); return `${d}\\${v.at(-1)}\\blender.exe`;
}
/** Low priority unless nice is false. On Windows node ends its children with itself, also when it is stopped hard. */
export function start(args, { nice = true, ...opt } = {}) {
  if (!WIN) return nice ? spawn('nice', ['-n', '10', blender(), ...args], opt) : spawn(blender(), args, opt);
  const p = spawn(blender(), args, { windowsHide: true, ...opt }); if (nice && p.pid) try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* already gone */ } return p;
}
/** Calls told(MB) after one second and then every four with the memory the process holds, squeezed and swapped pages included (Windows: private bytes, the highest so far). Returns the function that ends it. */
export function memory(pid, told) {
  if (WIN) {
    const q = spawn(...ps(`while ($p = Get-Process -Id ${pid} -ErrorAction SilentlyContinue) { [math]::Round([math]::Max($p.PeakPagedMemorySize64, $p.PrivateMemorySize64) / 1MB); Start-Sleep -Milliseconds 1500 }`), { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }); let buf = '';
    q.stdout.on('data', (d) => { const l = (buf += d).split(/\r?\n/); buf = l.pop(); for (const x of l) if (+x) told(+x); }); q.on('error', (e) => console.log('memory is not watched:', e.message)); return () => q.kill();
  }
  const look = () => execFile('top', ['-l', '1', '-pid', String(pid), '-stats', 'pid,mem'], (e, o) => { const m = /(\d+)([KMG])[+-]?\s*$/.exec((o ?? '').trim()); if (m) told(+m[1] * { K: 1 / 1024, M: 1, G: 1024 }[m[2]]); }), first = setTimeout(look, 1000), t = setInterval(look, 4000); return () => { clearTimeout(first); clearInterval(t); };
}
/** Why no Blender may start now, or '' when it may. The PC is also David's for playing: no job beside a game (Steam says which one runs; HDP_GAMES names more programs), or below HDP_FREE gigabytes of free memory (5). Training may run beside a small piece: David's robot queue there stops itself below 1.5 GB, and 5 less a piece's limit of 2, or 3.3 less the 1.3 of a small one (KIND=small), leaves it room. If Windows cannot be asked, the answer is no. */
export function taken() {
  if (!WIN) {                                                                                // the rule of guard.mjs: the training step 'eyes', or a time agreed for today
    try { const [h, m] = readFileSync('/private/tmp/cold-entry-slots/heavy-until', 'utf8').trim().split(':').map(Number), d = new Date(), left = h * 60 + m - d.getHours() * 60 - d.getMinutes(); if (left > 0 && left < 720) return 'the machine is promised to a training run until a set time'; } catch { /* nothing agreed */ }
    try { return /^\S*python\S*\s(?:\S+\s)*?-m eorl\.cube\.eyes/im.test(execFileSync('ps', ['-axo', 'command='], { maxBuffer: 1 << 26 }).toString()) ? 'a training run has the memory' : ''; } catch { return ''; }
  }
  const least = +(process.env.HDP_FREE ?? (process.env.KIND === 'small' ? 4.7 : 6)), free = os.freemem() / 2 ** 30; if (free < least) return `only ${free.toFixed(1)} GB of memory free, ${least} wanted`;
  const names = ['cs2.exe', ...(process.env.HDP_GAMES ?? '').split(',')].map((s) => s.trim().toLowerCase()).filter(Boolean);
  try {
    const [id, ...all] = execFileSync(...ps(`$ErrorActionPreference = 'Stop'; $k = 'HKCU:\\Software\\Valve\\Steam'; if (Test-Path $k) { [int](Get-ItemProperty $k).RunningAppID } else { 0 }; Get-CimInstance Win32_Process | ForEach-Object { $_.Name }`), { maxBuffer: 1 << 26, timeout: 30000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split(/\r?\n/);
    if (+id) return `a game is running (Steam ${+id})`;
    for (const l of all) { const n = l.trim(); if (names.includes(n.toLowerCase())) return `a game is running (${n})`; }
    return all.length > 5 ? '' : 'the list of programs is empty';
  } catch (e) { return `cannot tell whether the PC is free (${e.code ?? e.message})`; }
}
/** Waits until the PC is free. Does nothing on the Mac, where only the props step aside for a training run. */
export async function untilFree() { if (WIN) for (let last = ''; ; ) { const w = taken(); if (!w) return; if (w.replace(/[\d.]+ GB/, '') !== last) { last = w.replace(/[\d.]+ GB/, ''); console.log(`(waiting: ${w})`); } await new Promise((r) => setTimeout(r, 15000)); } }
