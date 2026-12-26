#!/usr/bin/env node
// node tools/ways/chance.mjs <out folder> [mission[:way,way] …] [--seeds H1-4,N1-2,E1-20] [--jobs 3] [--again] [--table]   The normal check of the robots: every way with several seeds on every level, because on Expert the dice (glances, recoil, who starts where) differ from game to game; on Hard and Normal mostly the robot's own pauses do. One seed is one evening and proves little.
// Without missions: everything in tools/ways/all.txt. What is already in <out>/results.jsonl is not played again, so a stopped run goes on where it was; --again plays the named ones anew (after a change), the newest result counts. --table only prints. At the end: won of how many, and why the others were lost.
// Two passes save time: first --seeds H2-3,N2,E1-10 for everything, then the full number only for the weak ways. Every result is written the moment its run ends. --jobs 1 for one at a time.
// Enough is every one on Hard and Normal, 8 of 10 on Expert. Starts nothing below 27 % free memory; tools/slot.mjs allows three simulations on the whole machine. Ends its own runs when it is stopped.
import { spawn, execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { readFileSync, appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
process.chdir(fileURLToPath(new URL('../..', import.meta.url))); const a = process.argv.slice(2), has = (k) => a.includes('--' + k), opt = (k, d) => (has(k) ? a[a.indexOf('--' + k) + 1] : d), out = a[0];
if (!out || out.startsWith('--')) { console.log('chance.mjs <out folder> [mission[:way,way] …] [--seeds H1-4,N1-2,E1-20] [--jobs 3] [--again] [--table]'); process.exit(2); } mkdirSync(out, { recursive: true });
const NEED = { H: 1, N: 1, E: 0.8 }, FLAG = { H: [], N: ['--normal'], E: ['--expert'] }, NAME = { H: 'Hard', N: 'Normal', E: 'Expert' }, file = `${out}/results.jsonl`;
const all = readFileSync('tools/ways/all.txt', 'utf8').trim().split('\n').map((l) => l.trim().split(/\s+/)).map(([m, ...w]) => ({ m, w })), named = a.slice(1).filter((q, i, l) => /^m\d/.test(q) && l[i - 1] !== '--seeds');
const ways = (named.length ? named.map((q) => { const [m, w] = q.split(':'), e = all.find((x) => x.m === m || x.m.split('_')[0] === m); if (!e) throw new Error(`no mission ${m} in all.txt`); return { m: e.m, w: w ? w.split(',') : e.w }; }) : all).flatMap(({ m, w }) => w.map((x) => ({ m, w: x })));
const seeds = opt('seeds', 'H1-4,N1-2,E1-20').split(',').map((q) => { const [, l, f, t] = /^([HNE])(\d+)(?:-(\d+))?$/.exec(q) ?? []; if (!l) throw new Error(`--seeds ${q}?`); return { l, n: Array.from({ length: +(t ?? f) - +f + 1 }, (_, i) => +f + i) }; });
const read = () => { const r = new Map(); if (existsSync(file)) for (const l of readFileSync(file, 'utf8').split('\n')) if (l) try { const q = JSON.parse(l); r.set(`${q.m} ${q.w} ${q.l} ${q.s}`, q); } catch { /* the line that was being written when the power went */ } return r; };
const free = () => { try { return +/(\d+)%/.exec(execSync('memory_pressure -Q', { stdio: ['ignore', 'pipe', 'ignore'] }).toString())[1]; } catch { return 99; } }, sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)), commit = execSync('git describe --always --dirty').toString().trim();
const kids = new Set(), stop = () => { for (const k of kids) k.kill('SIGTERM'); process.exit(1); }; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, stop);
const run = (j) => new Promise((done) => {
  let t = ''; const win = process.platform === 'win32', k = spawn(win ? process.execPath : 'nice', [...(win ? [] : ['-n', '5', process.execPath]), '--import', 'tsx', 'tools/sim.ts', j.m, '--route', j.w, ...FLAG[j.l], '--seed', String(j.s), '--max', '1500', '--notes'], { stdio: ['ignore', 'pipe', 'pipe'] }); kids.add(k); k.stdout.on('data', (d) => (t += d)); k.stderr.on('data', (d) => (t += d));
  k.on('close', () => { kids.delete(k); writeFileSync(`${out}/${j.m}_${j.w}_${j.l}${j.s}.log`, t); const g = (r) => r.exec(t)?.[1]; if (!/"won": (true|false)/.test(t)) { console.log(`no result from ${j.m} ${j.w} ${j.l}${j.s}: ${t.trim().split('\n').pop().slice(0, 200)}`); done(); return; } /* stopped or broken: not written down, so it is played again next time */ const time = g(/"time": ([\d.]+)/); appendFileSync(file, JSON.stringify({ ...j, won: /"won": true/.test(t), time: time ? Math.round(+time) : null, why: g(/"reason": "(.*)"/) ?? t.trim().split('\n').pop().slice(0, 160), baked: /baked true/.test(t), commit }) + '\n'); done(); });
});
if (!has('table')) {
  const had = read(), jobs = ways.flatMap((w) => seeds.flatMap(({ l, n }) => n.map((s) => ({ ...w, l, s })))).filter((j) => has('again') || !had.has(`${j.m} ${j.w} ${j.l} ${j.s}`)); console.log(`${jobs.length} runs`);
  await Promise.all(Array.from({ length: Math.min(3, +opt('jobs', '3')) }, async (_, i) => { await sleep(i * 3); for (let j; (j = jobs.shift()); ) { while (free() < 27) await sleep(5 + Math.random() * 5); await run(j); } }));
}
const r = read(); let bad = 0; console.log('| Mission | Way | Level | Won | Why lost (seed) |\n|---|---|---|---|---|');
for (const { m, w } of ways) for (const { l, n } of seeds) {
  const q = n.map((s) => r.get(`${m} ${w} ${l} ${s}`)).filter(Boolean); if (!q.length) continue; const won = q.filter((x) => x.won).length, ok = won / q.length >= NEED[l] - 1e-9 && q.length === n.length && q.every((x) => x.baked), lost = q.filter((x) => !x.won); if (!ok) bad++;
  console.log(`| ${m} | ${w} | ${NAME[l]} | ${ok ? '' : '**'}${won} of ${q.length}${ok ? '' : '**'}${q.length < n.length ? ` (${n.length} planned)` : ''}${q.every((x) => x.baked) ? '' : ' UNLIT'} | ${lost.map((x) => `${x.s}: ${x.why} (${x.time ?? '?'} s)`).join('; ')} |`);
}
console.log(bad ? `${bad} below the mark` : 'all at or above the mark'); process.exit(bad ? 1 : 0);
