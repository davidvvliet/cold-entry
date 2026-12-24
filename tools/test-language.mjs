// node tools/test-language.mjs   `by` in materials.json: another set of pictures per mission, and what happens when it is missing. Uses made-up entries, so no Russian or English files are needed.
import { gpuErrors, refused } from './gpu-errors.mjs'; import { chromium } from 'playwright'; import { slot } from './slot.mjs'; await slot('browser', 2); let bad = 0; const ok = (c, s) => { console.log(c ? 'ok   ' : 'FAIL ', s); if (!c) bad++; };
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 640, height: 360 } }), asked = []; const errs = gpuErrors(pg); pg.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); pg.on('request', (r) => { if (r.url().includes('/hd/tex/')) asked.push(r.url().split('/tex/')[1].split('?')[0]); });
  await pg.route('**/hd/materials.json*', async (r) => { const q = await r.fetch(), j = await q.json(), S = j.sign_restricted; j.zz_ru = { ...j.sign_exit, size: 9, bump: 0.1 }; j.zz_gone = { ...S, map: 'zz_not_there.ktx2' }; S.by = { t0_test: 'zz_ru', two: 'zz_gone', three: 'zz_no_entry' }; S.bump = 0.77; await r.fulfill({ response: q, json: j }); });
  await pg.goto(`http://localhost:${process.env.PORT ?? 5200}/cold-entry/?auto=t0_test&manual=1&classic=1`); await pg.waitForFunction('window.ready', null, { timeout: 120000 });
  const s = await pg.evaluate(async () => {
    const { picture, setPicture, pipe } = window.ce; picture.instant = true; await setPicture('real'); if (picture.error) return { error: picture.error }; const L = pipe.real.lib, at = L.mission, T = pipe.real.twins, o = {}, twin = () => T.get({ tex: 'sign_restricted', key: 'x' }, false); let first = null;
    for (const m of [at, 'two', 'three', 'four', at]) { L.mission = m; const q = L.get('sign_restricted'), t = twin(); await q.ready; const k = m === at && first ? 'again' : m; o[k] = { name: q.name, hd: q.hd, size: q.size, bump: q.entry.bump, w: q.map.image?.width, id: q.map.uuid, xy: q.normalXY, twin: t.mat.uuid }; first ??= m; } return { at, ...o };
  });
  if (s.error) throw new Error(s.error); const R = s.t0_test, ask = (f) => asked.includes(f);
  ok(s.at === 't0_test', 'the library knows the mission: ' + s.at); ok(ask('sign_exit.ktx2') && ask('sign_exit_n.ktx2') && ask('sign_exit_o.ktx2'), 'colour, relief and roughness come from the other entry'); ok(R.name === 'sign_restricted' && R.size === s.four.size && R.bump === 0.77, `name, size and strength stay those of the original: ${R.name} ${R.size} ${R.bump}`);
  ok(ask('zz_not_there.ktx2') && s.two.hd && ask('sign_restricted.ktx2'), 'missing files: the usual set'); ok(s.three.hd && s.three.id === s.four.id, 'missing entry: the usual set'); ok(R.id !== s.four.id && R.twin !== s.four.twin, 'another mission does not keep the wrong language'); ok(R.id === s.again.id && R.twin === s.again.twin, 'coming back uses what is loaded');
  if (refused(errs)) bad++;
} finally { await br.close(); } process.exit(bad ? 1 : 0);
