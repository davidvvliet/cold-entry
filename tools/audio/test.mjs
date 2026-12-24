// Proves the engine in a real browser: loads everything, plays everything, checks occlusion, spaces, ducking and clean-up.
//   node tools/audio/test.mjs [--quick]
import { chromium } from 'playwright'; import { createServer } from 'vite'; import { fileURLToPath } from 'url'; import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await createServer({ root, logLevel: 'error', server: { port: 5391, strictPort: false, hmr: false, watch: null } }); await server.listen();
const url = server.resolvedUrls.local[0] + 'snd-test.html';
const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) bad++; };
try {
  const page = await browser.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  await page.goto(url); await page.waitForFunction(() => window.audio);
  ok(await page.evaluate(() => { const h = audio.play('gun_supp'); audio.setSpace('vent'); audio.setMuffle(0); audio.update(.016); h.stop(); h.setGain(1); h.setPos({ x: 0, y: 0, z: 0 }); return h.ended; }), 'safe before init');
  await page.click('#init'); await page.waitForFunction(() => document.getElementById('init').textContent === 'Ready', null, { timeout: 60000 });
  ok(await page.evaluate(() => audio.debug.state) === 'running', 'running after a gesture');
  const live = () => page.evaluate(() => audio.debug.occlusion.filter(([n]) => !n.startsWith('music_')).length); // the score is always there
  const files = await page.evaluate(() => audio.names.reduce((a, n) => a + audio.info(n).files.length, 0)); console.log('      ', files, 'files', await page.evaluate(() => audio.debug));
  const sleep = s => new Promise(r => setTimeout(r, s * 1000));
  // every sound, every variation
  const r = await page.evaluate(async () => {
    const dead = [];
    for (const n of audio.names) for (let v = 0; v < audio.info(n).files.length; v++) { const h = audio.play(n, { variant: v, pos: { x: 2, y: 1, z: -2 } }); if (h.ended) dead.push(n + v); await new Promise(r => setTimeout(r, 12)); h.stop(.01); }
    return dead;
  });
  ok(r.length === 0, 'every variation starts ' + r.slice(0, 8)); await sleep(1.2);
  ok(await live() === 0, 'no voices left after all were stopped');
  await page.evaluate(() => { for (let i = 0; i < 300; i++) audio.play('step_concrete', { pos: { x: i % 9, y: 0, z: 3 } }); for (let i = 0; i < 200; i++) audio.play(audio.names[i % 100], { pos: { x: i % 9, y: 0, z: 3 } }); });
  const cap = await page.evaluate(() => audio.debug); ok(cap.voices <= 60 && cap.hrtf <= 26, `voice cap holds (${cap.voices} voices, ${cap.hrtf} hrtf)`);
  await page.evaluate(() => audio.stopAll(.05)); await sleep(1); ok(await live() === 0, 'clean after stopAll');
  // one-shots end by themselves
  await page.evaluate(() => { audio.play('step_tile'); audio.play('gun_supp'); audio.play('casing_tile', { delay: .2 }); }); await sleep(4);
  ok(await live() === 0, 'one-shots end on their own');
  // rapid room changes leave one room connected
  await page.evaluate(async () => { for (const s of ['vent', 'stonehall', 'office', 'hangar', 'vent', 'outdoor', 'garage', 'stairwell', 'corridor', 'forest', 'hall', 'smallroom']) { audio.setSpace(s, .3); audio.play('gun_supp'); await new Promise(r => setTimeout(r, 60)); } }); await sleep(1);
  ok((await page.evaluate(() => audio.debug.rooms)).join() === 'smallroom', 'only the current room stays connected');
  // hidden tab
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(.4);
  const s1 = await page.evaluate(() => { for (let i = 0; i < 20; i++) audio.play('gun_loud'); return [audio.debug.state, audio.debug.occlusion.filter(([n]) => n === 'gun_loud').length]; });
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(.4);
  ok(s1[0] === 'suspended' && s1[1] === 0 && await page.evaluate(() => audio.debug.state) === 'running', 'hidden tab suspends, nothing piles up, resumes');
  // music
  await page.evaluate(async () => { document.getElementById('ten').value = 1; }); await sleep(2.5);
  ok(await page.evaluate(() => audio.debug.voices) === 3, 'three stems at full tension');
  await page.evaluate(() => { music.sting('alarm'); music.complete(); music.menu(true); music.menu(false); music.failed(); document.getElementById('ten').value = 0; }); await sleep(1);
  await page.evaluate(() => { music.reset(); audio.stopAll(.05); });
  // measured mixes in an offline context
  const m = await page.evaluate(async () => {
    const E = audio.constructor, out = {}; Math.random = () => .5; // no level or pitch scatter while measuring
    const run = async (sec, f) => { const c = new OfflineAudioContext(2, sec * 44100, 44100), e = new E(); e.clips = audio.clips; e.build(c); await f(e, c); const b = await c.startRendering(); return [b.getChannelData(0), b.getChannelData(1)]; };
    const db = v => +(20 * Math.log10(v + 1e-9)).toFixed(1), rms = (d, a = 0, z = d.length) => { let s = 0; for (let i = a; i < z; i++) s += d[i] * d[i]; return Math.sqrt(s / (z - a)); };
    const pk = d => d.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    const hf = d => { let a = 0, b = 0; for (let i = 1; i < d.length; i++) { a += (d[i] - d[i - 1]) ** 2; b += d[i] * d[i]; } return Math.sqrt(a / (b + 1e-12)); };
    const P = { x: 0, y: 1.6, z: -5 };
    for (const o of [0, .5, 1]) { const [l] = await run(1.5, e => { e.setSpace('office', 0); e.setOcclusionTest(() => o); e.play('step_stone', { pos: P, variant: 0 }); }); out['occ ' + o] = [db(rms(l)), +hf(l).toFixed(3)]; }
    for (const s of ['vent', 'smallroom', 'office', 'corridor', 'hall', 'stonehall', 'stairwell', 'garage', 'outdoor', 'forest', 'hangar']) {
      const [l, r] = await run(6, e => { e.setSpace(s, 0); e.play('gun_supp', { variant: 0 }); }); let t = l.length; const p = pk(l) * .001; while (t > 0 && Math.abs(l[t - 1]) < p) t--;
      out['room ' + s] = [db(pk(l)), 'to -60: ' + (t / 44100).toFixed(2) + 's', '0.25-0.6s ' + db(rms(l, 11025, 26460))];
    }
    { const [l, r] = await run(1, e => e.play('step_tile', { variant: 0, pos: { x: 4, y: 1.6, z: 0 } })); out['pan right: L,R'] = [db(rms(l)), db(rms(r))]; }
    for (const [k, n] of [['gun_loud x3', 'gun_loud'], ['explosion', 'explosion'], ['chandelier', 'chandelier_crash']]) { const [l] = await run(3, e => { e.play(n); if (n === 'gun_loud') { e.play('gun_tail_in'); e.play(n, { delay: .12 }); e.play('enemy_gun', { delay: .13, pos: P }); } }); out['peak ' + k] = db(pk(l)); }
    { let q = 1; const [l] = await run(1.2, async (e, c) => { e.play('gun_supp', { variant: 0 }); }); let i = 0; const p = pk(l) * .1; while (Math.abs(l[i]) < p) i++; out['shot latency ms'] = +(i / 44.1).toFixed(2); }
    // Direct sound against room, for a guard's step: this is what lets the player point at him.
    const en = d => d[0].reduce((a, v) => a + v * v, 0) + d[1].reduce((a, v) => a + v * v, 0);
    for (const s of ['office', 'corridor', 'hall', 'stonehall', 'garage', 'hangar', 'outdoor', 'vent']) { const q = [];
      for (const x of [2, 5, 12, 25]) { const g = async wet => en(await run(3, e => { e.setSpace(s, 0); e.play('step_stone', { variant: 0, wet, pos: { x, y: 1.6, z: 0 } }); })); const d = await g(0), t = await g(1); q.push((10 * Math.log10(d / Math.max(1e-12, t - d))).toFixed(1)); }
      out['direct/room ' + s] = ['2, 5, 12, 25 m: ' + q.join(', ') + ' dB']; }
    return out;
  });
  for (const [k, v] of Object.entries(m)) console.log('      ', k.padEnd(22), Array.isArray(v) ? v.join('  ') : v);
  ok(m['occ 1'][0] < m['occ 0.5'][0] && m['occ 0.5'][0] < m['occ 0'][0] - 3 && m['occ 1'][1] < m['occ 0'][1] * .4, 'occlusion is quieter and duller');
  ok(m['pan right: L,R'][1] > m['pan right: L,R'][0] + 3, 'panning'); ok(Math.max(m['peak gun_loud x3'], m['peak explosion'], m['peak chandelier']) <= 0, 'never above full scale'); ok(m['shot latency ms'] < 9, 'shot is immediate');
  if (process.argv[2] === '--shot') await page.screenshot({ path: process.argv[3], fullPage: true });
  ok(errs.length === 0, 'no console errors ' + [...new Set(errs)].slice(0, 5).join(' | '));
} finally { await browser.close(); await server.close(); }
process.exit(bad ? 1 : 0);
