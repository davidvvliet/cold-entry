// node tools/hands-strip.mjs <out folder> <name> '{"do":"slash","weapon":"knife","at":[0,0.05,...]}' [<name> '{...}' ...]  [--hd] [--size 960x540] [--cols 4] [--query "&light=1"]
// Picture strips of what the hands do (gun-test.html): one sheet per animation, frames at the given seconds. PORT picks the dev server.
import { chromium } from 'playwright'; import sharp from 'sharp'; import { mkdirSync } from 'node:fs'; import { slot } from './slot.mjs'; await slot('browser', 2);
const a = process.argv.slice(2), opt = {}, pos = []; for (let i = 0; i < a.length; i++) a[i] === '--hd' ? (opt.hd = 1) : a[i].startsWith('--') ? (opt[a[i].slice(2)] = a[++i]) : pos.push(a[i]);
const [W, H] = (opt.size ?? '960x540').split('x').map(Number), [dir, ...jobs] = pos, cols = +(opt.cols ?? 4); mkdirSync(dir, { recursive: true });
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: W, height: H } }); pg.on('console', (m) => { if (m.type() === 'error') console.log('[error]', m.text().slice(0, 600)); }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await pg.goto(`http://localhost:${process.env.PORT ?? 5199}/cold-entry/gun-test.html?bare${opt.hd ? '&hd' : ''}${opt.query ?? ''}`); await pg.waitForFunction('window.ready', null, { timeout: 60000 });
  for (let i = 0; i < jobs.length; i += 2) {
    const o = JSON.parse(jobs[i + 1]), n = o.n ?? 12; o.at ??= Array.from({ length: n }, (_, k) => (o.from ?? 0) + ((o.to ?? 1) - (o.from ?? 0)) * k / (n - 1)); const im = await pg.evaluate((o) => window.pose(o), o), w = Math.round(+(opt.width ?? 1920) / cols), h = Math.round(w * H / W);
    const cells = await Promise.all(im.map(async (u, k) => sharp(Buffer.from(u.split(',')[1], 'base64')).resize({ width: w, height: h, fit: 'fill' }).composite([{ input: Buffer.from(`<svg width="90" height="22"><rect width="90" height="22" fill="#000a"/><text x="5" y="16" font-family="Menlo" font-size="13" fill="#fff">${o.at[k].toFixed(3)} s</text></svg>`), left: 0, top: 0 }]).png().toBuffer()));
    await sharp({ create: { width: w * cols, height: h * Math.ceil(im.length / cols), channels: 3, background: '#000' } }).composite(cells.map((c, k) => ({ input: c, left: (k % cols) * w, top: Math.floor(k / cols) * h }))).png().toFile(`${dir}/${jobs[i]}.png`); console.log(`${dir}/${jobs[i]}.png`);
  }
} finally { await br.close(); }
