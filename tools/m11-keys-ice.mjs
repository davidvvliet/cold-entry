/** The last look on the ice as a player sees it, with its two lines: node tools/m11-keys.mjs <out dir> --script ice --query at=crate --seconds 60. The landing is called, not played: the way there is in m11-keys-end.mjs. */
export default async ({ pg, shot }) => {
  await pg.evaluate(() => { const g = window.ce.game, T = globalThis.t1; g.noGun = true; T.end.jump(); T.end.pulled = 2; T.air.canopy = 2; T.end.land(750); });
  const text = () => pg.evaluate(() => ({ t: window.ce.game.ending?.t ?? -1, say: window.ce.game.ending?.text ?? '' })); let was = '';
  for (let i = 0; i < 400; i++) { const q = await text(); if (q.say !== was) { was = q.say; console.log(`${q.t.toFixed(1)} s "${q.say}"`); if (q.say) { await pg.waitForTimeout(700); await shot('ice'); } } if (q.t < 0 || (await pg.evaluate(() => !!window.ce.game.over))) break; await pg.waitForTimeout(80); }
  await pg.waitForTimeout(2500); await shot('page'); console.log('RESULT', await pg.evaluate(() => window.ce.game.over?.reason ?? 'not over'));
};
