/** What the player can do in the house, and how the evening ends. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { Belong, SAY, stow, type Wear } from './belong';
import { B, BLANKS, C, CLOAKS, CLOAKS2, CUE, DESK, GONDOLA, JACKETS, LINE, LOCKER, S, TABLE, TAILS, TRAP, TRAY, U, box, clock } from './plan';
import { Stagecraft } from './stagecraft';

export type How = 'pistol' | 'sun' | 'drink' | 'shot' | 'hands';
export interface Goals { score?: boolean; box?: boolean; live?: boolean; tray?: boolean; dosed?: boolean; served?: number; how?: How; dead?: number; found?: boolean; fell?: boolean; cp?: string[]; ashore?: boolean }
/** Wardrobe places: where one reaches for the clothes, and what hangs there at first. */
const PLACES: Record<string, { at: V3; has: Wear }> = { locker: { at: [LOCKER[0] + 0.25, C + 1.15, LOCKER[2]], has: 'stagehand' }, tails: { at: [TAILS[0], TAILS[1] + 1.2, TAILS[2] - 0.1], has: 'tails' }, jackets: { at: [JACKETS[0], C + 1.3, JACKETS[2] + 0.1], has: 'waiter' }, cloaks: { at: [CLOAKS[0] - 0.36, C + 1.25, CLOAKS[2]], has: 'domino' }, cloaks2: { at: [CLOAKS2[0] + 0.36, B + 1.25, CLOAKS2[2]], has: 'domino' } };
export const place = (id: string): V3 => PLACES[id].at;
export const RULES = new WeakMap<Game, Rules>();
/** Benches, and an empty seat in box 4. */
const RESTS: V3[] = [[-13.9, C, -15.4], [-11.4, U, -4.6], [4.8, U, -11.2], [-13.9, B, -17.9], [box(4, 0.5)[0], B, box(4, 0.5)[1]]];
/** Things nobody may see him do. */
const SLY = new Set(['blanks', 'load', 'line', 'dose']);
const OUT = 'Get out: the gondola at the water gate, or in cloak and mask with the chorus when they take their bows.';

export class Rules {
  rule: Belong; stage: Stagecraft; v: Goals;
  constructor(public g: Game) {
    RULES.set(g, this); if (!g.restoring) stow(g, true); this.v = (g.vars.goals ??= {}) as Goals; this.rule = new Belong(g); this.stage = new Stagecraft(g); const r = this.rule, v = this.v;
    r.curtainUp = () => this.stage.open; r.tray = () => !!v.tray || (v.served !== undefined && g.time - v.served < 15); /* he has just served: nobody wonders at a waiter who walks out of the box with empty hands */ r.tampering = () => { const h = (g as unknown as { holding: { id: string } | null }).holding; return !!h && SLY.has(h.id); };
    this.goals(); this.clothes(); this.ways(); this.rest(); this.end();
  }
  get done() { return !!this.v.how; }
  // ---- clothes ---------------------------------------------------------------------------------------------------
  private clothes() {
    const g = this.g, r = this.rule; for (const [id, p] of Object.entries(PLACES)) { const has = () => r.s.left[id] ?? p.has; let seen = false; g.interact({ id: 'wear_' + id, pos: p.at, r: 0.45, hold: 2.4, once: false, word: () => 'put on ' + SAY[has()], when: () => has() !== r.s.on && !r.s.spent.includes(has()), tick: (f) => { if (f < 0.05) seen = false; if (!seen && r.seen()) seen = true; }, use: () => {
      const to = has(); this.v.tray = false; r.change(to, id); if (seen) { r.s.wanted[to] = g.time + (g.skill.expert ? 1e6 : 90); g.lastNote = { text: 'Somebody saw you change. For a while the guards will know you in these clothes.', at: g.time }; } else this.cp('wear_' + to); } }); }
  }
  /** A checkpoint, once for each occasion. */
  private cp(what: string) { const l = (this.v.cp ??= []); if (l.includes(what)) return; l.push(what); this.g.after(0.6, () => { if (!this.g.alarmed && !this.g.over) this.g.saveCheckpoint(); }); }

  // ---- four ways, and the fifth with bare hands ---------------------------------------------------------------------
  private goals() {
    const g = this.g, o = { optional: true }; g.objective('kill', 'General Sarkany must not leave the opera house.'); g.objective('o_pistol', 'The tenor\'s pistol: the blanks are kept under the stage, the pistol on the prop table', o); g.objective('o_sun', 'The gilded sun hangs over the throne, on a line in the west gallery', o); g.objective('o_drink', 'His champagne, in the interval or in the box', o); g.objective('o_shot', 'From above the chandelier one can see into box 14', o);
  }
  onThrone() { const n = this.g.get('sarkany')!; return n.alive && Math.hypot(n.pos.x - TRAP[0], n.pos.z - TRAP[2]) < 0.9 && Math.abs(n.pos.y - S) < 0.5; }
  private ways() {
    const g = this.g, v = this.v, him = () => g.get('sarkany')!, end = (how: How, kind: 'chest' | 'fall') => { v.how = how; const n = him(); n.d.tag = 'ignore'; n.die(kind, 0); };
    // the stage manager's book
    g.interact({ id: 'score', word: 'read the score', pos: [DESK[0], S + 1.1, DESK[2]], r: 0.4, hold: 0.8, use: () => { v.score = true; g.note(`The stage manager's book. ${clock(CUE.dark)} act three, storm. ${[...new Set(CUE.thunder.map(clock))].join(', ')} thunder. ${clock(CUE.black)} dark. ${clock(CUE.change)} change of scene: Zen loads the pistol; the guest of honour is brought down. ${clock(CUE.ball)} masked ball, he sits on the throne. ${clock(CUE.shot)} the tenor fires. ${clock(CUE.trap)} trap. ${clock(CUE.curtain)} curtain, bows.`); } });
    // 1. the prop pistol: live rounds among the blanks, before he loads; or straight into the pistol, while he smokes
    g.interact({ id: 'blanks', word: 'put your own rounds among the blanks', pos: [BLANKS[0], BLANKS[1] + 0.95, BLANKS[2]], r: 0.4, hold: 2.6, when: () => !v.live && g.time < CUE.check + 40, use: () => { v.box = v.live = true; g.complete('o_pistol'); g.sound('gun_mag_in', BLANKS, 0.4); g.note('Three of your rounds lie on top of the blanks. Zen will load them himself, at the change of scene.'); this.cp('live'); } });
    g.interact({ id: 'load', word: 'load the pistol with your own rounds', pos: [TABLE[0], S + 0.92, TABLE[2]], r: 0.4, hold: 3.2, when: () => !v.live && g.time > CUE.check + 40 && g.time < CUE.take + 8, use: () => { v.live = true; g.complete('o_pistol'); g.sound('gun_mag_in', TABLE, 0.4); g.note(`The tenor will take it at ${clock(CUE.take)} and fire at ${clock(CUE.shot)}.`); this.cp('live'); } });
    const at = (t: number, fn: () => void) => { if (t > g.time) g.after(t - g.time, () => { if (!g.over) fn(); }); };
    at(CUE.shot, () => { const m = g.get('moroni'); if (!m?.alive || g.alarmed || m.mode !== 'routine') return; g.sound('enemy_p1', m.pos, 1, { ref: 6 }); if (v.live && this.onThrone()) end('pistol', 'chest'); });
    // 2. the sun
    g.interact({ id: 'line', word: 'let the line go', pos: [LINE[0], LINE[1] + 1.0, LINE[2]], r: 0.45, hold: 2.2, noise: 3, when: () => !v.fell && g.time > CUE.throne && g.time < CUE.trap, use: () => { v.fell = true; this.stage.drop(); g.sound('chain_snap', LINE, 0.7); g.after(1.05, () => { g.sound('chandelier_crash', [0, 0.5, -6], 1, { ref: 8 }); if (this.onThrone()) { g.complete('o_sun'); end('sun', 'fall'); } g.after(0.5, () => g.sound('crowd_gasp', [0, 2, 8], 1, { ref: 10 })); }); } });
    // 3. the drink
    g.interact({ id: 'dose', word: 'put the drops in a glass', pos: [TRAY[0], B + 1.0, TRAY[2]], r: 0.4, hold: 1.8, when: () => !v.dosed, use: () => { v.dosed = true; g.sound('wine_pour', TRAY, 0.5); g.note('The drops take three quarters of a minute. Bring him the glass on the tray.'); } });
    g.interact({ id: 'tray', word: () => (v.tray ? 'put the tray down' : 'take the tray'), pos: [TRAY[0] - 0.75, B + 1.0, TRAY[2]], r: 0.34, once: false, when: () => this.rule.s.on === 'waiter', use: () => { v.tray = !v.tray; g.sound('glass_clink', undefined, 0.6); if (v.tray) this.cp('tray'); } });
    const chest = new THREE.Vector3(0, -50, 0); g.every(0.1, () => { const n = him(); if (n?.alive) n.model.chestPos(chest); else chest.y = -50; });
    g.interact({ id: 'serve', word: 'serve the champagne', pos: chest, r: 0.7, hold: 0.7, los: false, when: () => !!v.tray && !!v.dosed && !v.served && him().alive && him().state.speed < 0.2, use: () => { v.served = g.time; v.tray = false; g.sound('glass_clink', chest, 0.8); sip(); this.cp('served'); } });
    const sip = () => { g.after(Math.max(0.5, (v.served ?? 0) + 45 - g.time), () => { if (g.over || !him().alive) return; g.complete('o_drink'); end('drink', 'chest'); }); }; if (v.served && !v.how) sip();
    // 4. and 5.: whoever does it himself
    g.on('kill', (x) => { const n = x as { id: string; deathBy: string }; if (n.id !== 'sarkany' || g.restoring) return; v.how ??= n.deathBy === 'choke' ? 'hands' : 'shot'; if (v.how === 'shot') g.complete('o_shot'); this.dead(); }); if (this.done) g.objective('out', OUT);
  }
  private dead() {
    const g = this.g, v = this.v; v.dead = g.time; g.complete('kill'); g.objective('out', OUT);
    g.note({ pistol: 'The house applauds. Nobody has seen yet that he will not get up. Go before they do.', sun: 'They think the line gave way. Go before somebody looks at it.', drink: 'He has gone to sleep over his glass, as far as anybody can see. Go.', shot: 'It is done. They will miss him at the change of scene at the latest.', hands: 'It is done. Go.' }[v.how!]); this.cp('dead');
    // sooner or later somebody looks at him
    g.after(v.how === 'pistol' || v.how === 'sun' ? 58 : g.time < CUE.dark ? 25 : Math.max(30, CUE.leave - g.time), () => this.discover());
  }
  private discover() { const g = this.g, v = this.v; if (g.over || v.found) return; v.found = true; const n = g.get('sarkany')!; if ((v.how === 'drink' || v.how === 'sun') && !g.skill.expert) { g.note('They have found him. A doctor is with him, and nobody thinks of murder yet.'); g.sound('scream_far', n.pos, 0.6); return; } g.alarm('They found the general dead.', n.pos.clone()); }

  /** Nobody has to stand about: in places where a man may sit, time runs until the next cue, or until somebody looks at him twice. */
  private rest() {
    const g = this.g, next = () => [CUE.dark, CUE.black, CUE.leave, CUE.change, CUE.zen, CUE.shot, CUE.curtain].map((t) => t - 7).find((t) => t > g.time + 4); let until = 0; const at = new THREE.Vector3(), stop = () => { until = 0; g.timeScale = 1; };
    for (const [i, p] of RESTS.entries()) g.interact({ id: 'rest' + i, word: () => `wait until ${clock(next()! + 7)}`, pos: [p[0], p[1] + 0.5, p[2]], r: 0.5, hold: 0.5, once: false, los: false, when: () => !until && next() !== undefined && !g.alarmed && !this.rule.fits(), use: () => { until = next()!; at.copy(g.player.pos); g.timeScale = 6; } });
    g.every(1 / 30, () => { if (until && (g.time >= until || g.alarmed || g.over || at.distanceTo(g.player.pos) > 0.12 || g.npcs.some((n) => n.alive && n.sus > 0.12))) stop(); }, 0);
  }

  // ---- how it ends ---------------------------------------------------------------------------------------------------
  private end() {
    const g = this.g, way = () => ({ pistol: 'The tenor bowed three times before anybody looked at the throne.', sun: 'The house blamed the ropes, and the ropes said nothing.', drink: 'The doctor wrote: heart. The champagne was excellent.', shot: 'They looked for the marksman in every box and never looked up.', hands: 'He left the opera before the end.' }[this.v.how!]);
    g.interact({ id: 'gondola', word: 'step into the gondola', pos: [GONDOLA[0], C + 0.35, -20.75], r: 0.8, hold: 1.2, los: false, when: () => this.done, use: () => { g.sound('water_splash', GONDOLA, 0.5); g.complete('out'); g.after(0.8, () => g.win(way())); } });
    g.interact({ id: 'bow', word: 'take a bow', pos: [0, S + 1.0, -0.4], r: 1.6, hold: 1.6, los: false, when: () => this.done && this.rule.s.on === 'domino' && g.time > CUE.curtain + 8 && g.time < CUE.calls && g.player.pos.y < 1, use: () => { g.complete('out'); g.after(1.4, () => g.win(way() + ' You bowed with the chorus and left with the audience.')); } });
    if (CUE.boat > g.time) g.after(CUE.boat - g.time, () => { if (!this.done && !g.over) g.fail(`${clock(CUE.boat)}. The general stepped into his boat and went home.`); });
    g.zone([-11, -2.5, -24], [-2, -1.9, -20.4], () => { g.sound('water_splash', undefined, 0.8); g.noise(g.player.pos, 8, 'odd'); }, { once: false });
  }
}
