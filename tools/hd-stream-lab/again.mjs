// node tools/serve.mjs . node tools/hd-stream-lab/again.mjs <mission> <times>   What stays on the graphics card when a mission is loaded again and again: every picture that was made in an earlier turn and never given back.
import { chromium } from 'playwright'; import { slot } from '../slot.mjs';
const [id = 'm3_embassy', times = 4] = process.argv.slice(2); await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio', '--js-flags=--expose-gc'] });
try { const pg = await br.newPage({ viewport: { width: 960, height: 540 } }); pg.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 200)));
  await pg.goto(`http://localhost:${process.env.PORT}/cold-entry/?auto=${id}&manual=1&classic=1${process.env.STREAM ? '&stream=1' : ''}`); await pg.waitForFunction('window.ready && window.ce', null, { timeout: 300000 }); await pg.evaluate(async () => { window.ce.picture.instant = true; await window.ce.setPicture('real'); }); await pg.waitForTimeout(4000);
  const mode = await pg.evaluate(() => { const R = window.ce.pipe.real, I = R.r.info, T = window.TT = new Map(), G = window.GG = new Map(); let turn = 0; window.nextTurn = () => ++turn;
    const wrap = (o, k, f) => { const w = o[k]; if (!w) return; o[k] = function (...a) { f(...a); return w.apply(this, a); }; };
    wrap(I, 'createTexture', (t) => T.set(t, [turn, new Error().stack.split('\n').slice(3, 9).map((l) => l.trim().replace(/\(?http.*\/(src|node_modules)/, '').slice(0, 90)).join(' < ')])); wrap(I, 'destroyTexture', (t) => T.delete(t));
    return [window.ce.pipe.drawn, typeof I.createTexture]; }); console.log(mode.join(' '));
  for (let i = 0; i < +times; i++) { await pg.evaluate((id) => { window.nextTurn(); return window.ce.play(id); }, id); await pg.waitForTimeout(6000);
    const q = await pg.evaluate(() => { window.gc?.(); const i = window.ce.pipe.real.r.info.memory, by = {}; for (const [t, [n]] of window.TT) { const w = t.image, k = `turn ${n} ${t.name || '-'} ${t.constructor.name} ${w?.width}x${w?.height}x${w?.depth ?? 1} f${t.format} ty${t.type} ${t.isRenderTargetTexture ? 'target' : ''}`; by[k] = (by[k] ?? 0) + 1; } return { t: i.textures, g: i.geometries, by }; });
    console.log(`again ${i + 1}: ${q.t} textures, ${q.g} geometries`); if (i === +times - 1) for (const [k, n] of Object.entries(q.by).sort((a, b) => b[1] - a[1])) if (!k.startsWith(`turn ${times} `)) console.log('  ', n, k); }
} finally { await br.close(); }
