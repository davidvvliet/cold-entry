// Steps every movement of the hands at 120 Hz, alone and broken off at five points, and fails when knife, gun or a hand jumps. PORT=5201 node tools/test-hands.mjs [-v]
import { chromium } from 'playwright'; import { slot } from './slot.mjs';
await slot('browser', 2); const br = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--mute-audio'] }), v = process.argv.includes('-v'); let bad = 0, n = 0;
try {
  const pg = await br.newPage({ viewport: { width: 320, height: 180 } }); await pg.goto(`http://localhost:${process.env.PORT ?? 5173}/cold-entry/gun-test.html?bare`); await pg.waitForFunction('window.ready', null, { timeout: 60000 });
  // the most one frame may add to or take from the way of the frame before, in mm: a hard stop of a fast hand stays below it. Climbing may take more: the first hand has to be on the edge after 0.1 s, wherever it was; so may a change of weapon that is itself broken off, which the game never does
  const run = async (label, o) => { const r = await pg.evaluate((q) => window.trace(q), o); n++; const worst = Math.max(...r.rows.map((x) => x[1])), no = worst > (/climb|over|: pistol,|: knife,/.test(label) ? 26 : 20) || !(worst >= 0); if (no) bad++; if (no || v) console.log(no ? 'BAD ' : 'ok  ', label.padEnd(38), ['weapon', 'right', 'left'].map((k, i) => `${k} way ${r.rows[i][0]} jump ${r.rows[i][1]}@${r.rows[i][2]} turn ${r.rows[i][3]}`).join(' | '), `${r.ms} ms`); };
  const len = { slash: 0.42, stab: 0.85, knifeKill: 0.95, inspect: 3.5, interact: 0.5, climb: 1.1, over: 1.4, takedown: 0.95, throw: 0.45, knife: 0.45, pistol: 0.55, reload: 1.9, presscheck: 1.2, interactHeld: 2.1, drag: 0.5, holster: 0.4 };
  const sets = { knife: ['slash', 'stab', 'knifeKill', 'inspect', 'interact', 'climb', 'over', 'takedown', 'throw', 'pistol', 'drag', 'holster'], pistol: ['inspect', 'interact', 'interactHeld', 'climb', 'over', 'takedown', 'throw', 'knife', 'drag', 'holster', 'reload', 'presscheck'] };
  const next = { slash: ['slash', 'stab'], stab: ['slash'], knifeKill: ['stab'], inspect: ['inspectEnd', 'interact', 'climb'], interact: ['climb', 'inspect'], interactHeld: ['interactEnd'], climb: ['interact'], over: ['inspect'], takedown: ['interact'], throw: ['inspect'], knife: ['pistol', 'slash'], pistol: ['knife', 'interact'], drag: ['dragEnd'], holster: ['draw'], reload: ['interact'], presscheck: ['climb'] };
  for (const [weapon, list] of Object.entries(sets)) for (const d of list) {
    await run(`${weapon}: ${d}`, { do: d, weapon, to: len[d] + 0.6 });
    for (const then of [...next[d], ...(d === 'inspect' && weapon === 'pistol' ? ['fire', 'reload'] : [])]) for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) await run(`${weapon}: ${d}, ${Math.round(k * 100)}% ${then}`, { do: d, weapon, cut: len[d] * k, then, to: len[d] * k + 1 });
  }
} finally { await br.close(); }
console.log(bad ? `${bad} of ${n} jump` : `all ${n} without a jump`); process.exitCode = bad ? 1 : 0;
