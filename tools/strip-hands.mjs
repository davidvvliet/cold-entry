// Every 1/30 s of a movement, from the player's eye and from beside the hands, on two sheets. PORT=5201 node tools/strip-hands.mjs <out without ending> '{"do":"inspect"}' <from> <to> [--hd] [--fov 95] [--side turn,height,metres,x,y,z,fov] [--at 0.1,0.2 these moments only] [--cols 6] [--per 30] [--w 320] [--dark: the realistic one in a dim room]
// Several in one browser, one after the other: --jobs file, one line each, written as above.
import { readFileSync } from 'node:fs'; import { chromium } from 'playwright'; import sharp from 'sharp'; import { slot } from './slot.mjs';
const argv = process.argv.slice(2), jobs = argv[0] === '--jobs' ? readFileSync(argv[1], 'utf8').split('\n').filter((l) => l.trim()).map((l) => l.match(/'[^']*'|\S+/g).map((x) => x.replace(/^'|'$/g, ''))) : [argv];
await slot('browser', 2); const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try { for (const a of jobs) try { await sheet(a); } catch (e) { console.log('FAILED', a[0], String(e.message).slice(0, 300)); process.exitCode = 1; } } finally { await br.close(); }
async function sheet(a) {
  const opt = (n, d) => (a.includes('--' + n) ? a[a.indexOf('--' + n) + 1] : d), hd = a.includes('--hd'), [out, what, from, to] = a, W = +opt('w', 320), H = Math.round(W * 9 / 16), cols = +opt('cols', 6), per = +opt('per', 30), ask = JSON.parse(what);
  const side = opt('side', '-1.15,0.12,0.75,-0.03,-0.06,-0.32,34').split(',').map(Number), at = opt('at') ? opt('at').split(',').map(Number) : []; if (!at.length) for (let k = 0; +from + k / per <= +to + 1e-6; k++) at.push(+from + k / per);
  const pg = await br.newPage({ viewport: { width: Math.max(480, W), height: Math.max(270, H) } }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message)); await pg.goto(`http://localhost:${process.env.PORT ?? 5199}/cold-entry/gun-test.html?bare${hd ? '&hd' : '&look=' + opt('look', 'crisp')}${opt('light') ? '&light=' + opt('light') : ''}${a.includes('--dark') ? '&dark' : ''}`); await pg.waitForFunction('window.ready', null, { timeout: 90000 });
  if (hd && ask.long) await pg.evaluate((g) => window.held(g), ask.long); const pics = await pg.evaluate((o) => window.pose(o), { ...ask, at, side, fov: +opt('fov', 72) });
  for (const [k, n] of [[0, 'eye'], [1, 'side']]) {
    const mine = pics.filter((_, i) => i % 2 === k), tile = await Promise.all(mine.map(async (u, i) => ({ input: await sharp(Buffer.from(u.split(',')[1], 'base64')).resize(W, H, { fit: 'cover' }).composite([{ input: Buffer.from(`<svg width="60" height="18"><rect width="44" height="16" fill="#000a"/><text x="3" y="13" font-size="12" font-family="monospace" fill="#fff">${at[i].toFixed(2)}</text></svg>`), left: 0, top: 0 }]).png().toBuffer(), left: (i % cols) * W, top: Math.floor(i / cols) * H })));
    await sharp({ create: { width: W * cols, height: H * Math.ceil(mine.length / cols), channels: 3, background: '#000' } }).composite(tile).png().toFile(`${out}-${n}.png`); console.log(`${out}-${n}.png`);
  }
  await pg.close();
}
