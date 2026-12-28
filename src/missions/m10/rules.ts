/** What the player can do in the house, and how the evening ends. */
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { Belong, SAY, stow, type Wear } from './belong';
import { B, BLANKS, C, CLOAKS, CLOAKS2, COAT, CUE, DESK, GLASSES, G_, GONDOLA, JACKETS, LINE, LOCKER, MIC, S, STOOL, TABLE, TAILS, TRAP, TRAY, U, box, clock } from './plan';
import { bowed, rowed } from './end';
import { Stagecraft } from './stagecraft';

export type How = 'pistol' | 'sun' | 'drink' | 'shot' | 'hands';
export interface Goals { score?: boolean; box?: boolean; live?: boolean; tray?: boolean; dosed?: boolean; served?: number; how?: How; dead?: number; found?: boolean; fell?: boolean; cp?: string[]; ashore?: boolean; /** struck the thunder sheet on the cue */ thunder?: boolean; /** has the flyman's opera glasses */ glasses?: boolean; /** the second list, from his coat */ list?: boolean; /** what is said in box 14 */ heard?: boolean; /** when his shadow was called away */ called?: number; /** when the whole house heard a shot: see shot.ts */ shot?: number }
/** Wardrobe places: where one reaches for the clothes, and what hangs there at first. */
const PLACES: Record<string, { at: V3; has: Wear }> = { locker: { at: [LOCKER[0] + 0.25, C + 1.15, LOCKER[2]], has: 'stagehand' }, tails: { at: [TAILS[0], TAILS[1] + 1.2, TAILS[2] - 0.1], has: 'tails' }, jackets: { at: [JACKETS[0], C + 1.3, JACKETS[2] + 0.1], has: 'waiter' }, cloaks: { at: [CLOAKS[0] - 0.36, C + 1.25, CLOAKS[2]], has: 'domino' }, cloaks2: { at: [CLOAKS2[0] + 0.36, B + 1.25, CLOAKS2[2]], has: 'domino' } };
export const place = (id: string): V3 => PLACES[id].at;
export const RULES = new WeakMap<Game, Rules>();
/** Benches, an empty seat in box 4, the stool at the rail, and the frame of the winch, where one waits for the next noise. */
const RESTS: V3[] = [[-13.9, C, -15.4], [-11.4, U, -4.6], [4.8, U, -11.2], [-13.9, B, -17.9], [box(4, 0.5)[0], B, box(4, 0.5)[1]], STOOL, [-2.6, G_, 8.4]];
/** Things nobody may see him do. */
const SLY = new Set(['blanks', 'load', 'line', 'dose', 'coat', 'mic']);
const OUT = 'Get out: the gondola at the water gate, or in cloak and mask with the chorus when they take their bows.';

export class Rules {
  rule: Belong; stage: Stagecraft; v: Goals;
  /** the thunder sheet: last shaken, and last shaken out of time */ private shaken = -99; private struck = -99;
  constructor(public g: Game) {
    RULES.set(g, this); if (!g.restoring) stow(g, true); this.v = (g.vars.goals ??= {}) as Goals; this.rule = new Belong(g); this.stage = new Stagecraft(g); const r = this.rule, v = this.v;
    r.curtainUp = () => this.stage.open; r.tray = () => !!v.tray || (v.served !== undefined && g.time - v.served < 15); /* he has just served: nobody wonders at a waiter who walks out of the box with empty hands */ r.tampering = () => { const h = (g as unknown as { holding: { id: string } | null }).holding; return (!!h && SLY.has(h.id)) || g.time - this.struck < 3; };
    this.calls(); this.goals(); this.clothes(); this.ways(); this.rest(); this.end(); this.closer();
  }
  /** The stage door of the back stair falls shut by itself, softly: left open, its leaf stands in the way from the desk, or before a flight of the stair. */
  private closer() { const g = this.g, at = new THREE.Vector3(-12.1, S + 1, -7.6); let t = 0; g.every(0.25, () => { const d = g.door('st_s'); if (!d || d.target < 0.5) { t = 0; return; } const near = (p: THREE.Vector3) => Math.abs(p.y - S) < 1.5 && Math.hypot(p.x - at.x, p.z - at.z) < 1.5; t = near(g.player.pos) || g.npcs.some((n) => near(n.pos)) ? 0 : t + 0.25; if (t < 1) return; g.closeDoor(d, g.npcs[0]); d.speed = 1.1; }); }
  /** The loudspeaker behind the scenes: how long until the tenor fires. Who sits in front hears nothing of it. */
  private calls() { const g = this.g; for (const [m, w] of [[5, 'Five minutes'], [3, 'Three minutes'], [1, 'One minute']] as const) { const t = CUE.shot - m * 60; if (t > g.time) g.after(t - g.time, () => { if (g.over || g.alarmed || this.v.shot !== undefined || ['foyer', 'salon', 'box corridor', 'parterre', 'box', 'box 14', 'pantry', 'serving', 'cloakroom', 'canal', 'drain'].includes(this.rule.area())) return; g.sound('radio_squelch', undefined, 0.5); g.tell(`Loudspeaker, to the tenor: "Signor Moroni. ${w} to the shot."`); }); } }
  get done() { return !!this.v.how; }
  // ---- clothes ---------------------------------------------------------------------------------------------------
  private clothes() {
    const g = this.g, r = this.rule; for (const [id, p] of Object.entries(PLACES)) { const has = () => r.s.left[id] ?? p.has; let seen = false; const word = () => (r.s.spent.includes(has()) ? 'look at ' : 'put on ') + (has() === 'kit' ? 'your own black kit' : SAY[has()]), when = () => has() !== r.s.on, tick = (f: number) => { if (f < 0.05) seen = false; if (!seen && r.seen()) seen = true; }, put = () => {
      const to = has(); if (r.s.spent.includes(to)) { g.note(`You have been seen in ${SAY[to]} once this evening. Not a second time.`); return; } this.v.tray = false; r.change(to, id); if (seen) { r.s.wanted[to] = g.time + (g.skill.expert ? 1e6 : 90); g.lastNote = { text: 'Somebody saw you change. For a while the guards will know you in these clothes.', at: g.time }; } else this.cp('wear_' + to); };
      g.interact({ id: 'wear_' + id, pos: p.at, r: 0.45, hold: 2.4, holdSound: 'cloth', once: false, word, when, tick, use: put }); if (id === 'locker') /* the overalls that hang beside the lockers in full view */ g.interact({ id: 'wear_rail', pos: [-14.2, C + 1.15, -16.75], r: 0.62, hold: 2.4, holdSound: 'cloth', once: false, word, when, tick, use: put }); }
  }
  /** A checkpoint, once for each occasion. */
  private cp(what: string) { const l = (this.v.cp ??= []); if (l.includes(what) || this.v.shot !== undefined) return; l.push(what); this.g.after(0.6, () => { if (!this.g.alarmed && !this.g.over) this.g.saveCheckpoint(); }); }

  // ---- four ways, and the fifth with bare hands ---------------------------------------------------------------------
  private goals() {
    const g = this.g, o = { optional: true }; g.objective('kill', 'General Sarkany must not leave the opera house.'); g.objective('o_pistol', 'The tenor\'s pistol: the blanks are kept under the stage, the pistol on the prop table', o); g.objective('o_sun', 'The gilded sun hangs over the throne, on a line in the west gallery', o); g.objective('o_drink', 'His champagne, in the interval or in the box', o); g.objective('o_shot', 'From above the chandelier one can see into box 14', o); g.objective('o_list', 'The names he has not sold yet: a list in his overcoat, in the cloakroom', o);
  }
  onThrone() { const n = this.g.get('sarkany')!; return n.alive && Math.hypot(n.pos.x - TRAP[0], n.pos.z - TRAP[2]) < 0.9 && Math.abs(n.pos.y - S) < 0.5; }
  private ways() {
    const g = this.g, v = this.v, him = () => g.get('sarkany')!, end = (how: How, kind: 'chest' | 'fall') => { v.how = how; const n = him(); n.d.tag = 'ignore'; n.die(kind, 0); };
    // the stage manager's book
    let page = 0; g.interact({ id: 'score', word: () => (page ? 'read on' : 'read the score'), pos: [DESK[0], S + 1.1, DESK[2]], r: 0.4, hold: 0.8, once: false, use: () => {
      v.score = true; if (page++ % 2) { g.note(`The book, next page. Thunder ${[...new Set(CUE.thunder.map(clock))].join(', ')}. In between the stage manager fetches the soprano. ${clock(CUE.black)} dark. ${clock(CUE.trap)} trap. ${clock(CUE.curtain)} curtain, bows.`); return; }
      g.note(`${clock(CUE.ball)} masked ball, the guest of honour on the throne. ${clock(CUE.shot)} the tenor fires at him, blanks. From ${clock(CUE.zen)} the pistol lies alone on the prop table. From the west gallery one sees it all.`);
    } });
    // the thunder sheet: on the cue nobody wonders, and the noise covers more seconds; at any other time everybody behind the scenes comes to see who that was
    const SHEET: [number, number, number] = [-10.8, S + 1.35, -9.4]; g.interact({ id: 'thunder', word: 'shake the thunder sheet', pos: SHEET, r: 0.4, hold: 0.5, once: false, when: () => g.time - this.shaken > 6, use: () => {
      const t = this.shaken = g.time, cue = CUE.thunder.some((q) => t > q - 1.5 && t < q + 3); g.sound('thunder_near', SHEET, 0.8, { ref: 4 }); if (cue) { this.stage.thunder = t; if (!v.thunder) g.tell('On the cue. As long as it rolls, nobody hears a thing.'); v.thunder = true; return; }
      this.struck = t; this.g.noise(new THREE.Vector3(...SHEET), 24, 'odd'); g.tell('That thunder is in nobody\'s score. They will come and look.');
    } });
    // from the rail to the throne it is thirteen metres: with the flyman's glasses one sees his face
    const lend = () => { g.glasses = 3; this.stage.glasses.visible = false; }; if (v.glasses) lend(); g.interact({ id: 'glasses', word: 'take the opera glasses', pos: GLASSES, r: 0.4, hold: 0.3, once: false, los: false, when: () => !v.glasses, use: () => { v.glasses = true; lend(); g.note('The flyman\'s opera glasses. Stand still with empty hands and hold {ads}.'); } });
    // 1. the prop pistol: live rounds among the blanks, before he loads; or straight into the pistol, while he smokes
    g.interact({ id: 'blanks', word: 'put your own rounds among the blanks', pos: [BLANKS[0], BLANKS[1] + 0.95, BLANKS[2]], r: 0.4, hold: 2.6, when: () => !v.live && g.time < CUE.check + 40, use: () => { v.box = v.live = true; g.complete('o_pistol'); g.sound('gun_mag_in', BLANKS, 0.4); g.note('Three of your rounds lie on top of the blanks. The prop master will load them himself.'); this.cp('live'); } });
    g.interact({ id: 'load', word: 'load the pistol with your own rounds', pos: [TABLE[0], S + 0.92, TABLE[2]], r: 0.4, hold: 3.2, when: () => !v.live && g.time > CUE.check + 40 && g.time < CUE.take + 8, use: () => { v.live = true; g.complete('o_pistol'); g.sound('gun_mag_in', TABLE, 0.4); g.note(`The tenor fires at ${clock(CUE.shot)}, half a minute after he has taken it.`); this.cp('live'); } });
    const at = (t: number, fn: () => void) => { if (t > g.time) g.after(t - g.time, () => { if (!g.over) fn(); }); };
    // the pistol: at his hip from the prop table on, raised at the throne two seconds before the cue
    { const at_ = new THREE.Vector3(TRAP[0], S + 1.2, TRAP[2] - 0.15); let m = g.get('moroni'); g.every(0.1, () => { m ??= g.get('moroni'); if (!m?.alive) return; m.model.actor('p1'); const t = g.time; m.model.stageGun(t > CUE.take + 9 && t < CUE.curtain + 3); m.aimAtStage = t > CUE.shot - 2.4 && t < CUE.shot + 1.6 && m.mode === 'routine' ? at_ : null; }, 0); }
    // on the throne the follow spot and the lantern meet on his face: skin keeps its form there, or it burns out to a white mask
    g.every(0.2, () => { const n = him(); if (!n) return; const k = Math.hypot(n.pos.x - TRAP[0], n.pos.z - TRAP[2]) < 1.6 && Math.abs(n.pos.y - S) < 1 && g.time > CUE.throne - 5 ? 0.6 : 0; for (const m of n.model.mats) if (/^(head|hair)_/.test(m.uniforms.map?.value?.name ?? '')) m.uniforms.uSoft.value = k; }, 0);
    at(CUE.shot, () => { const m = g.get('moroni'); if (!m?.alive || g.alarmed || v.shot !== undefined || m.mode !== 'routine') return; g.stageShot(m); if (v.live && this.onThrone()) { /* he sinks forward out of the throne, to the side of the west gallery, into the light: from there one sees all of it */ him().model.over = [-0.85, 0.5]; end('pistol', 'chest'); } });
    // 2. the sun
    g.interact({ id: 'line', word: 'let the line go', pos: [LINE[0], LINE[1] + 1.0, LINE[2]], r: 0.45, hold: 2.2, noise: 3, when: () => !v.fell && g.time > CUE.throne && g.time < CUE.trap, use: () => { v.fell = true; this.stage.drop(); g.sound('chain_snap', LINE, 0.7); g.after(1.05, () => { g.sound('chandelier_crash', [0, 0.5, -6], 1, { ref: 8 }); if (this.onThrone()) { g.complete('o_sun'); end('sun', 'fall'); } g.after(0.5, () => g.sound('crowd_gasp', [0, 2, 8], 1, { ref: 10 })); }); } });
    // 3. the drink
    g.interact({ id: 'dose', word: 'put your drops in a glass', pos: [TRAY[0], B + 1.0, TRAY[2]], r: 0.4, hold: 1.8, when: () => !v.dosed, use: () => { v.dosed = true; g.sound('wine_pour', TRAY, 0.5); g.note('Your drops take three quarters of a minute. Bring him the glass on the tray.'); } });
    g.interact({ id: 'tray', word: () => (v.tray ? 'put the tray down' : 'take the tray'), pos: [TRAY[0] - 0.75, B + 1.0, TRAY[2]], r: 0.34, once: false, when: () => this.rule.s.on === 'waiter', use: () => { v.tray = !v.tray; g.sound('glass_clink', undefined, 0.6); if (v.tray) this.cp('tray'); } });
    const chest = new THREE.Vector3(0, -50, 0); g.every(0.1, () => { const n = him(); if (n?.alive) n.model.chestPos(chest); else chest.y = -50; });
    g.interact({ id: 'serve', word: 'serve the champagne', pos: chest, r: 0.7, hold: 0.7, los: false, when: () => !!v.tray && !!v.dosed && !v.served && him().alive && him().state.speed < 0.2, use: () => { v.served = g.time; v.tray = false; g.sound('glass_clink', chest, 0.8); sip(); this.cp('served'); } });
    const sip = () => { g.after(Math.max(0.5, (v.served ?? 0) + 45 - g.time), () => { if (g.over || !him().alive) return; g.complete('o_drink'); end('drink', 'chest'); }); }; if (v.served && !v.how) sip();
    // meanwhile: the list in his coat, what he says in his box, and a telephone call for the man who never leaves him
    g.interact({ id: 'coat', word: 'search his overcoat', pos: COAT, r: 0.45, hold: 3, when: () => !v.list, use: () => { v.list = true; g.sound('cloth', COAT, 0.8); g.complete('o_list'); g.tell('A sheet in his own hand: eleven names, and a price beside each. Nobody will buy it now.'); this.cp('list'); } });
    g.interact({ id: 'mic', word: 'call Racz to the telephone', pos: MIC, r: 0.32, hold: 1.2, when: () => !v.called && g.time > CUE.dark && g.time < CUE.trap && (g.get('livia')?.pos.distanceTo(new THREE.Vector3(...MIC)) ?? 9) > 2.4, use: () => { const n = g.get('racz'); if (!n?.alive || n.mode !== 'routine') return; v.called = g.time; g.sound('radio_squelch', MIC, 0.7); g.tell('Loudspeaker: "Signor Racz, please. Telephone for you, in the scenery dock."'); this.rule.errand(n, [{ p: 'r_phone', wait: 75 }]); } });
    let ear = 0; g.every(0.25, () => { if (v.heard || g.over || g.alarmed) return; const p = g.player.pos, n = him(); ear = n.alive && n.state.pose === 'sit' && this.rule.area() === 'box corridor' && Math.hypot(p.x - 9.95, p.z - 14.1) < 2.3 && !this.rule.fits() ? ear + 0.25 : 0; if (ear < 6) return; v.heard = true; g.note(`Through the door of box 14: "Two glasses, says my doctor, no more. My heart. The list stays in my coat until the boat. Racz, when I come down through the floor, you wait below."`); });
    // 4. and 5.: whoever does it himself
    g.on('kill', (x) => { const n = x as { id: string; deathBy: string }; if (n.id !== 'sarkany' || g.restoring) return; v.how ??= n.deathBy === 'choke' ? 'hands' : 'shot'; if (v.how === 'shot') g.complete('o_shot'); this.dead(); }); if (this.done) g.objective('out', OUT);
  }
  private dead() {
    const g = this.g, v = this.v; v.dead = g.time; g.complete('kill'); g.objective('out', OUT);
    g.tell({ pistol: 'The house applauds. Nobody has seen yet that he will not get up. Go before they do.', sun: 'They think the line gave way. Go before somebody looks at it.', drink: 'He has gone to sleep over his glass, as far as anybody can see. Go.', shot: 'It is done. They will miss him at the change of scene at the latest.', hands: 'It is done. Go.' }[v.how!]); this.cp('dead');
    // sooner or later somebody looks at him
    g.after(v.how === 'pistol' || v.how === 'sun' ? 58 : g.time < CUE.dark ? 25 : Math.max(30, CUE.leave - g.time), () => this.discover());
  }
  private discover() { const g = this.g, v = this.v; if (g.over || v.found) return; v.found = true; const n = g.get('sarkany')!; if ((v.how === 'drink' || v.how === 'sun') && !g.skill.expert) { g.tell('They have found him. A doctor is with him, and nobody thinks of murder yet.'); g.sound('scream_far', n.pos, 0.6); return; } g.alarm('They found the general dead.', n.pos.clone()); }

  /** Nobody has to stand about: in places where a man may sit, time runs until the next cue, or until somebody looks at him twice. */
  private rest() {
    const g = this.g, /* from the stool in the gallery it is two steps to the rail, from the wardrobe a cloak and one stair; from everywhere else he still has to walk */ ball = (i: number) => CUE.shot - (i === 5 ? 42 : i === 3 ? 48 : 62), late = (i: number) => (this.v.live || (i === 5 && this.v.score)) /* the stool looks down on the throne: whoever knows from the book what will happen there may wait for it */ && !this.done && this.v.served === undefined && g.time < ball(i) - 8, next = (i: number) => i === 6 ? [...CUE.thunder, CUE.applause].map((t) => t - 7).find((t) => t > g.time + 4) : late(i) ? ball(i) : [CUE.dark, CUE.fetch, CUE.black, CUE.leave, CUE.change, CUE.zen, CUE.shot, CUE.curtain].map((t) => t - 7).find((t) => t > g.time + 4); let until = 0; const at = new THREE.Vector3(), stop = () => { until = 0; g.timeScale = 1; };
    for (const [i, p] of RESTS.entries()) g.interact({ id: 'rest' + i, word: () => i === 6 ? (next(i)! > CUE.black ? 'wait for the applause' : 'wait for the thunder') : late(i) ? 'wait for the masked ball' : next(i) === CUE.fetch - 7 ? 'wait until the soprano is fetched' : next(i) === CUE.shot - 7 ? 'wait for the shot' : `wait until ${clock(next(i)! + 7)}`, pos: [p[0], p[1] + 0.5, p[2]], r: 0.5, hold: 0.5, once: false, los: false, when: () => !until && next(i) !== undefined && !(i === 5 && !this.done && g.time > ball(5) - 8 && g.time < CUE.shot + 6) /* from the stool he sees the best moment of the evening: nobody waits past it */ && !g.alarmed && !this.rule.fits(), use: () => { const to = next(i)!; if (!this.done && this.v.served === undefined && to - g.time > 14) { this.skip(to, i === 5); return; } until = to; at.copy(g.player.pos); g.timeScale = 6; } });
    g.every(1 / 30, () => { if (until && (g.time >= until || g.alarmed || g.over || at.distanceTo(g.player.pos) > 0.12 || g.npcs.some((n) => n.alive && n.sus > 0.12))) stop(); }, 0);
  }

  /** The evening jumps ahead: the clock, and with it everybody who lives by the clock. The picture comes back out of black. */
  private skip(to: number, sees = false) {
    const g = this.g as unknown as { time: number; timers: { t: number; every: number; dead: boolean }[]; pipe: { fade: number } }, by = to - g.time; if (by <= 0) return;
    for (const t of g.timers) { if (t.every) t.t += by; else if (t.t < to) t.dead = true; } g.time = to; for (const f of this.rule.skips) f();
    // black, and what one hears of a change of scene: hands, the curtain, a bell; then the picture comes back by itself
    const dark = this.g.time + 2.6, k = this.g.every(1 / 60, () => { if (this.g.time < dark) g.pipe.fade = 0; else k.dead = true; }, 0); this.g.sound('crowd_applause', [0, 2, 8], 0.8, { ref: 10 }); this.g.sound('chain_hoist', [6, 5, -0.6], 0.5, { ref: 6 }); this.g.after(1.7, () => this.g.sound('bell_church', [0, 4.6, 24], 0.2, { ref: 8 })); this.g.note(this.v.live ? `The masked ball. In about ${Math.round((CUE.shot - to) / 10) * 10} seconds the tenor fires. ${sees ? 'From the rail, one step north of the stool, one looks straight down on the throne.' : 'From the west gallery, up the back stair, one looks straight down on the throne.'}` : `${clock(to)}.`);
  }

  // ---- how it ends ---------------------------------------------------------------------------------------------------
  private end() {
    const g = this.g, way = () => ({ pistol: 'The tenor bowed three times before anybody looked at the throne.', sun: 'The house blamed the ropes, and the ropes said nothing.', drink: 'The doctor wrote: heart. The champagne was excellent.', shot: 'They looked for the marksman in every box and never looked up.', hands: 'He left the opera before the end.' }[this.v.how!] + (this.v.list ? ' The second list never found a buyer.' : ' The second list, in his overcoat: not taken.'));
    g.interact({ id: 'gondola', word: 'step into the gondola', pos: [GONDOLA[0], C + 0.35, -20.75], r: 0.8, hold: 1.2, los: false, when: () => this.done, use: () => { g.sound('water_splash', GONDOLA, 0.5); g.complete('out'); rowed(g, this.v.how!, g.alarmed || !!this.v.found || this.v.shot !== undefined, way()); } });
    // whoever waits behind the scenes as a mask is sent on with the others
    if (g.time < CUE.trap + 5) g.after(CUE.trap + 5 - g.time, () => { if (!g.over && !g.alarmed && this.v.shot === undefined && this.done && this.rule.s.on === 'domino' && ['stage', 'wings'].includes(this.rule.area())) g.tell('The stage manager, from the wing: "All masks to the front! When the curtain is down, three bows, and smile."'); });
    g.interact({ id: 'bow', word: 'take a bow', pos: [0, S + 1.0, -0.4], r: 1.6, hold: 1.6, los: false, when: () => this.done && this.rule.s.on === 'domino' && this.v.shot === undefined && g.time > CUE.curtain + 4 && g.time < CUE.calls && g.player.pos.y < 1, use: () => { g.complete('out'); bowed(g, way() + ' You bowed with the chorus and left with the audience.'); } });
    if (CUE.boat > g.time) g.after(CUE.boat - g.time, () => { if (!this.done && !g.over) g.fail(`${clock(CUE.boat)}. The general was still alive when his boat came, and he went home in it.`); });
    g.zone([-11, -2.5, -24], [-2, -1.9, -20.4], () => { g.sound('water_splash', undefined, 0.8); g.noise(g.player.pos, 8, 'odd'); }, { once: false });
  }
}
