// The guns he takes from the guards, in the realistic picture: not fetched at the start, fetched when their owner falls, and nothing new to compile then or when he picks one up.
//   PORT=5200 node tools/test-capture.mjs [mission] [guns, comma separated]     also prints what the mission loads at the start, and compares memory after playing it twice
import { chromium } from 'playwright';
import { statSync, writeFileSync } from 'node:fs';
import { slot } from './slot.mjs';
const [id = 'm3_embassy', guns = 'mp5,akms', list = ''] = process.argv.slice(2), port = process.env.PORT ?? 5200, root = new URL('../public/', import.meta.url).pathname; await slot('browser', 2);
const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--mute-audio'] });
try {
  const pg = await br.newPage({ viewport: { width: 960, height: 540 } }), asked = new Set(); pg.on('pageerror', (e) => console.log(String(e))); pg.on('console', (m) => { if (/hd gun|failed|missing|invalid|error/i.test(m.text())) console.log('  page:', m.text().slice(0, 300)); });
  pg.on('request', (r) => { const p = new URL(r.url()).pathname, i = p.indexOf('/hd/'); if (i >= 0 && !p.includes('/core/hd/')) asked.add(p.slice(i + 1)); });
  await pg.goto(`http://localhost:${port}/cold-entry/?auto=${id}&manual=1&classic=1${process.env.STREAM ? "&stream=1" : ""}`); await pg.waitForFunction('window.ready', null, { timeout: 150000 });
  await pg.evaluate(async () => { window.ce.picture.instant = true; await window.ce.setPicture('real'); }); await pg.waitForTimeout(3000);
  const by = {}; let sum = 0; const lines = []; for (const f of asked) { let n = 0; try { n = statSync(root + f).size; } catch { console.log('  no file', f); } sum += n; lines.push(`${n} ${f}`); const k = f.split('/')[1]; by[k] = (by[k] ?? 0) + n / 1e6; }
  console.log(`${id}: ${asked.size} files, ${(sum / 1e6).toFixed(1)} MB at the start (${Object.entries(by).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(', ')}); of his captured guns: ${[...asked].filter((f) => f.includes('/held_')).length}`); if (list) writeFileSync(list, lines.sort((a, b) => parseInt(b) - parseInt(a)).join('\n'));
  const play = () => pg.evaluate(async (guns) => {
    const { pipe, DT } = window.ce, g = window.ce.game, R = pipe.real, N = R.r._nodes, dev = R.r.backend.device, out = [], at = { pipes: 0, code: 0, things: 0 }, undo = []; g.noGun = g.paused = false; g.hurtPlayer = () => {}; g.fail = () => {};
    { const f = N.getForRender; N.getForRender = function (o, ...x) { const had = !!N.get(o).nodeBuilderState, size = N.nodeBuilderCache.size, s = f.call(this, o, ...x); if (!had) { at.things++; if (N.nodeBuilderCache.size > size) at.code++; } return s; }; undo.push(() => { delete N.getForRender; }); }
    for (const k of ['createRenderPipeline', 'createRenderPipelineAsync']) { const f = dev[k]; dev[k] = function (d) { at.pipes++; return f.call(this, d); }; undo.push(() => { delete dev[k]; }); }
    const parts = (n) => R.gun.w.group.children.filter((o) => o.name.startsWith(`hd_held:${n}:`)).length, frames = async (n, until) => { const ms = []; for (let i = 0; i < n && !(until && until()); i++) { const a = performance.now(); g.step(DT); g.step(DT); g.draw(1 / 60, 1); const cpu = performance.now() - a; await dev.queue.onSubmittedWorkDone(); ms.push([cpu, performance.now() - a]); await new Promise((r) => setTimeout(r, 4)); } return ms; };
    const top = (l, k) => Math.max(0, ...l.map((x) => x[k])).toFixed(1), mid = (l) => [...l.map((x) => x[1])].sort((a, b) => a - b)[l.length >> 1]?.toFixed(1), tell = (what, l) => { out.push(`  ${what}: ${l.length} frames, median ${mid(l)} ms, worst ${top(l, 1)} ms (script ${top(l, 0)}); new pipelines ${at.pipes}, code ${at.code}, things first drawn ${at.things}`); const p = { ...at }; at.pipes = at.code = at.things = 0; return p; };
    let bad = 0; tell('settling', await frames(120)); tell('standing', await frames(120));
    for (const n of guns) {
      const m = g.npcs.find((q) => !q.dead && q.weapon === n); if (!m) { out.push(`  nobody carries ${n}`); bad++; continue; } if (parts(n)) { out.push(`  ${n} was there already`); bad++; }
      m.die('chest', 0); const t = performance.now(), a = await frames(900, () => parts(n) > 0); out.push(`  ${n}: ${parts(n)} parts there ${(performance.now() - t).toFixed(0)} ms after he fell`); if (!parts(n)) bad++; const b = await frames(60), p1 = tell('until all of it was on the card', [...a, ...b]);
      const f = m.pos; g.player.place(f.clone(), m.yaw); await frames(3); const l = g.arms.look(f.clone().setY(f.y + 0.6), m.model.loose.getWorldPosition(f.clone()).sub(f.clone().setY(f.y + 0.6)).normalize(), -9); at.things = 0; if (!l) { out.push('  not within reach'); bad++; continue; }
      g.pickUp(l); const c = await frames(150), seen = R.gun.w.group.children.filter((o) => o.visible && o.name.startsWith(`hd_held:${n}:`)).length, p2 = tell(`taken up, ${seen} realistic parts in his hands`, c); if (!seen || p1.pipes + p1.code + p2.pipes + p2.code) bad++;
    }
    for (const u of undo) u(); return { out, bad };
  }, guns.split(','));
  const memory = () => pg.evaluate(async () => { const R = window.ce.pipe.real, i = R.r.info.memory; window.gc?.(); return { textures: i.textures, geometries: i.geometries, held: R.gun.w.group.children.filter((o) => o.name.startsWith('hd_held:')).length, things: R.r._objects._renderObjects?.size ?? 0 }; });
  const m0 = await memory(); let bad = 0; for (const round of [1, 2]) { const r = await play(); bad += r.bad; console.log(`round ${round}\n` + r.out.join('\n')); if (round === 1 && process.env.SHOT) await pg.screenshot({ path: process.env.SHOT }); await pg.evaluate((id) => window.ce.play(id), id); await pg.waitForTimeout(1500); console.log('  after loading it again:', JSON.stringify(await memory()), 'at first:', JSON.stringify(m0)); }
  console.log(bad ? `NOT GOOD: ${bad}` : 'good'); process.exitCode = bad ? 1 : 0;
} finally { await br.close(); }
