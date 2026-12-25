// node tools/test-refused.mjs <address of the finished game> [folder for pictures of failures]   The website refuses EVERY file the first time it is asked for (503), the page itself excepted. Venice in classic and Thunder in the realistic picture must open all the same.
import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2, { first: true }); const [url, out = 'shots'] = process.argv.slice(2); let bad = 0;
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--enable-unsafe-webgpu'] }), dog = setTimeout(() => { console.log('gave up after 5 minutes'); process.exitCode = 1; br.close(); }, 300000);
try { for (const [m, real] of [['m10_thirdact', false], ['m2_thunder', true]]) {
  const cx = await br.newContext({ viewport: { width: 1280, height: 720 } }), pg = await cx.newPage(), seen = new Set(), ok = new Set(); let refused = 0;
  await pg.route('**/*', async (r) => {
    const u = r.request().url().replace(/[?#].*/, ''); if (r.request().resourceType() === 'document' || !u.startsWith(url)) return r.continue();
    if (seen.has(u)) { ok.add(u); return r.continue(); } seen.add(u); refused++; await r.fulfill({ status: 503, body: 'busy' });
  });
  const t = Date.now(); await pg.goto(`${url}?auto=${m}`); await pg.waitForFunction('window.ce && window.ready', null, { timeout: 120000 }).catch(() => 0); await pg.waitForTimeout(1500);
  if (real) { await pg.keyboard.press('h'); await pg.waitForFunction("window.ce?.pipe.drawn === 'real' || window.ce?.picture.error", null, { timeout: 120000 }).catch(() => 0); }
  const s = await pg.evaluate(() => ({ drawn: window.ce?.pipe.drawn, says: window.ce?.picture.error || '' })), never = [...seen].filter((u) => !ok.has(u)).map((u) => u.replace(url, ''));
  const good = s.drawn === (real ? 'real' : 'classic') && !s.says && !never.length; if (!good) { bad++; await pg.screenshot({ path: `${out}/refused_${m}.png` }).catch(() => 0); }
  console.log(good ? 'ok  ' : 'BAD ', m, JSON.stringify(s), `${refused} files refused once, ${((Date.now() - t) / 1000).toFixed(0)} s`, never.length ? `${never.length} never asked again: ` + never.slice(0, 8).join(' ') : ''); await cx.close();
} } finally { clearTimeout(dog); await br.close(); } if (bad) process.exitCode = 1;
