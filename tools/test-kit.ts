// See test-kit.sh.
import * as THREE from 'three';
import type { Game, Snapshot } from '../src/game';
import type { Input } from '../src/core/input';
import type { Action } from '../src/core/keys';
export function run(g: Game, inp: Input): string {
  const A = g.arms, out: string[] = []; let bad = 0; const ok = (c: boolean, s: string) => { out.push((c ? '  ok   ' : '  FAIL ') + s); if (!c) bad++; }, go = (sec: number) => { for (let i = 0; i < sec * 120; i++) g.step(1 / 120); }, key = (a: Action, hold = 0.05) => { inp.press(a); inp.held.add(a); go(hold); inp.held.delete(a); };
  const G = g as unknown as { hurtPlayer(): void; fail(): void; busy: number; pickUp(l: unknown): void; restore(s: Snapshot): void; saveCheckpoint(): void; checkpoint: Snapshot }; G.hurtPlayer = () => { /* not here */ }; G.fail = () => { /* not here */ };
  go(1.5); ok(g.view.weapon === 'pistol' && !A.long && A.back?.name === 'ferrant' && A.back.roundsTotal === 12, `he sets out with the pistol in hand and ${A.back?.roundsTotal} cartridges behind him`);
  key('long'); go(1); ok(g.view.weapon === 'pistol', 'the key for a captured gun does not bring it');
  let noise = 0; const heard = g.noise.bind(g); g.noise = ((p: THREE.Vector3, r: number, k: never, ...x: never[]) => { if (k === 'shot') noise = r; return heard(p, r, k, ...x); }) as typeof g.noise;
  key('shotgun'); let t = 0; while ((g.view.weapon !== 'long' || G.busy > 0) && t < 6) { go(0.05); t += 0.05; } ok(g.gun === A.shotgun && !A.back, `the key brings it, ready after ${t.toFixed(2)} s`); go(3);
  const s0 = g.stats.shots; key('fire'); go(0.6); ok(g.stats.shots === s0 + 1 && A.shotgun!.roundsTotal === 11, 'one shot, one cartridge'); ok(noise > 9 && noise < 64, `heard ${noise} m`);
  // a captured gun in his hands, the shotgun behind him
  const foe = g.npcs.find((q) => !q.dead && ['mp5', 'akms', 'uzi', 'skorpion', 'aks74u', 'p1'].includes(q.weapon))!; foe.die('chest', 0); go(3); const d = foe.model.loose!.getWorldPosition(new THREE.Vector3()), o = d.clone().setY(d.y + 0.7); const l = A.look(o, d.clone().sub(o).normalize(), -9); ok(!!l, `a ${foe.weapon} within reach`);
  if (l) { G.pickUp(l); go(2.5); ok(A.captured?.name === foe.weapon && A.back?.name === 'ferrant' && !A.floor.length, 'he takes it, the shotgun goes on his back, nothing is laid down'); key('shotgun'); go(4); ok(A.long?.name === 'ferrant' && !A.back && A.floor.length === 1 && A.floor[0].load.name === foe.weapon, 'the shotgun again: the captured one lies on the floor'); }
  const save = () => { for (const q of g.npcs) if (!q.dead) q.mode = 'routine'; /* nothing is saved while they look for him */ G.saveCheckpoint(); return structuredClone(G.checkpoint); };
  const twelve = A.shotgun!.roundsTotal;
  // laid down and taken up
  key('shotgun', 0.9); go(1.5); const lying = A.floor.find((q) => q.load.name === 'ferrant'); ok(!A.shotgun && !!lying && g.view.weapon === 'pistol', 'key held: it lies at his feet, the pistol is in his hand'); key('shotgun'); go(1); ok(g.view.weapon === 'pistol', 'and the key does nothing without it');
  let snap = save(); G.restore(snap); go(0.5); ok(!A.shotgun && A.floor.some((q) => q.load.name === 'ferrant'), 'saved and loaded while it lies there: it still does');
  const again = A.floor.find((q) => q.load.name === 'ferrant'); if (again) { G.pickUp(again); go(3); ok(A.long?.name === 'ferrant' && A.long.roundsTotal === twelve, `taken up again with its ${twelve} cartridges`); }
  key('reload'); go(0.95); snap = save(); const was = A.shotgun!.roundsTotal; G.restore(snap); go(8); ok(g.gun === A.shotgun && A.shotgun!.roundsTotal === was, `saved in the middle of loading: ${was} cartridges, still in his hands`);
  key('pistol'); go(1.2); snap = save(); delete (snap.arms as { back?: unknown }).back; snap.arms!.long = null; G.restore(snap); go(0.3); ok(A.back?.roundsTotal === 12, 'a save from before he had one: he has it, full'); delete snap.arms; G.restore(snap); go(0.3); ok(A.back?.roundsTotal === 12, 'and one from before there were captured guns');
  const st = g.player.step.bind(g.player); g.player.step = ((...a: Parameters<typeof st>) => { st(...a); g.player.inVent = true; }) as typeof g.player.step; key('shotgun'); go(1.5); ok(g.view.weapon === 'pistol', 'in a duct it stays on his back'); key('next'); go(1); ok(g.view.weapon !== 'long', 'and the wheel passes it by'); g.player.step = st as typeof g.player.step;
  return out.join('\n') + '\n' + (bad ? `${bad} wrong` : 'all good');
}
