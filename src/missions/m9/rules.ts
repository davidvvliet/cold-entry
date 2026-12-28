/** What the player can do on the rig, and how it ends. */
import { leave } from './lifeboat';
import * as THREE from 'three';
import type { Game } from '../../game';
import type { V3 } from '../../core/mesh';
import { rng } from '../../core/rng';
import { Gas } from './gas';
import { freeCrew } from './people';
import { A, B, BOAT, C, CHAIN, CHAIN2, CHARGES, D, DAMPER, DET, EXTRACT, FLARE, H, INTAKE, K, S, U, VALVE } from './plan';
import { Ways } from './ways';
import { Controls, type Control } from './controls';

/** The rules of a running game, for its robot. */
export const RULES = new WeakMap<Game, Rules>();
export class Rules {
  gas: Gas; ways: Ways; armed = 0;
  constructor(public g: Game) {
    RULES.set(g, this); this.gas = new Gas(g); this.ways = new Ways(g); this.charges(); this.controls(); this.box(); this.crew(); this.end(); this.wind();
    g.masking = (p) => { const r = this.gas.room(p), o = g.level.volAt(p)?.o; if (r === 'pump' || r === 'gen') return 0.68; if (r === 'moon' || r === 'shake' || r === 'pits') return 0.5; if (r === 'fan') return 0.55; if (r === 'cine') return 0.35; if (o?.sky) return p.y > 24 ? 0.85 : 0.6; return r === 'cora' ? 0.35 : 0; };
  }
  get clear() { return CHARGES.every((c) => !this.gas.s.live[c.id]); }
  get done() { return this.clear && !!this.g.vars.leads && !!this.g.vars.crew; }
  private save(k: string) { const g = this.g; if (g.vars['cp_' + k]) return; g.vars['cp_' + k] = true; g.after(0.5, () => { if (!g.alarmed && !this.ways.busy) g.saveCheckpoint(); }); }

  private charges() {
    const g = this.g, live = this.gas.s.live; g.objective('charges', 'Make the four charges safe: blowout preventer, mud pump, fuel tank, derrick.'); g.objective('det', 'Pull the leads off the detonator in the control room.'); g.objective('crew', 'Get the crew out of the cinema.');
    for (const c of CHARGES) {
      const swap = () => { g.level.removeDyn('ch_' + c.id); g.level.addDyn('safe_' + c.id, 'm9_charge', c.pos, c.yaw, { live: false }, false); }; if (!live[c.id]) { swap(); continue; }
      g.interact({ id: 'ch_' + c.id, word: 'pull the detonator', pos: c.pos, r: 0.36, hold: g.skill.expert ? 2.6 : 1.8, holdSound: 'lock_pick', noise: 1.6, use: () => { live[c.id] = false; swap(); g.sound('switch', c.pos, 0.6); const left = CHARGES.filter((q) => live[q.id]).map((q) => q.name), n = left.length; /* one line that is replaced by the next */ g.notebook.notes = g.notebook.notes.filter((q) => !q.startsWith('The charge on the ')); if (n) g.note(`The charge on the ${c.name} is safe. Still live: ${left.join(', ')}.`); else { g.complete('charges'); g.tell('All four charges are safe.'); } this.check(); this.save('ch_' + c.id); } });
    }
  }
  /** Hand wheels and levers that move the gas. */
  private controls() {
    const g = this.g, s = this.gas.s, stands = (id: Control) => (id === 'intake' ? s.intake === 'sea' : id === 'damper' ? s.damper === 'quarters' : !!s[id]), hung = new Controls(g, stands, () => this.ways.slide);
    const at = (id: Control, pos: V3, word: () => string, use: () => void, hold = 0.7, sound = 'switch') => { const h = hung.use(id); g.interact({ id, pos, r: 0.24, once: false, hold, word, noise: 1.4, tick: h.tick, grip: h.grip, ball: id !== 'leak' && id !== 'flare', use: () => { use(); h.done(); g.sound(sound, pos, 0.9); g.vars.touched = true; } }); };
    at('extract', EXTRACT, () => (s.extract ? 'stop the extract fan' : 'start the extract fan'), () => { s.extract = !s.extract; }); at('intake', INTAKE, () => (s.intake === 'sea' ? 'take the air from the mud pits' : 'take the air from the sea'), () => { s.intake = s.intake === 'sea' ? 'pits' : 'sea'; });
    at('damper', DAMPER, () => (s.damper === 'quarters' ? 'turn the air to the control room' : 'turn the air to the quarters'), () => { s.damper = s.damper === 'quarters' ? 'control' : 'quarters'; }, 0.9, 'vent_creak');
    at('leak', VALVE, () => (s.leak ? 'close the degasser valve' : 'open the degasser valve'), () => { s.leak = !s.leak; if (!s.leak) g.note('The valve is shut. Nothing more comes up; what is in the rooms will thin out.'); }, 2.6, 'valve_turn');
    at('flare', FLARE, () => (s.flare ? 'close the flare line' : 'open the flare line'), () => { s.flare = !s.flare; this.flame(); g.note(s.flare ? 'The flare burns again.' : 'The flare is out: dark decks, and all the gas goes into the rig.'); }, 2.6, 'valve_turn'); this.flame();
  }
  /** Expert: some time after five minutes the gale goes round. A minute before, the flare begins to swing. */
  private wind() {
    const g = this.g, s = this.gas.s; if (!g.skill.expert) return; const at = (g.vars.turnAt ??= Math.round(rng.range(300, 420))) as number;
    g.every(0.5, () => { const k = Math.min(1, Math.max(0, (g.time - at + 60) / 60)); g.vars.swing = k; if (k > 0 && !g.vars.told) { g.vars.told = true; g.tell('The flare is swinging. The wind is going round.'); } if (k >= 1 && !s.turned) { s.turned = true; g.note('The wind blows from the east now. What was clean is not.'); } });
  }
  private flame() { this.g.level.setLight('flare', this.gas.s.flare); }
  private box() {
    const g = this.g, off = () => { g.level.removeDyn('exploder'); g.level.addDyn('exploder0', 'm9_exploder', [DET[0], C + 0.76, DET[2]], 0, { leads: false }, false); }; if (g.vars.leads) off();
    else g.interact({ id: 'leads', word: 'pull off the leads', pos: [DET[0], DET[1] + 0.1, DET[2] + 0.05], r: 0.36, hold: 1.3, noise: 1.2, use: () => { g.vars.leads = true; off(); g.complete('det'); g.tell('The leads are off the box. He can push as long as he likes.'); this.check(); this.save('leads'); } });
    // after an alarm he goes to the box; in gas he does not dare to push
    const wait = g.skill.easy ? 90 : g.skill.expert ? 45 : 60; /* from the pump room, the far end of the machine deck, a robot that makes no mistake needs 36 */
    g.on('alarm', (e) => { const why = String(e ?? '').trim(); /* what gave him away, or he learns nothing from it */ if (g.vars.leads || this.clear) { if (why) g.tell(why); return; } this.armed = g.time + wait; g.siren('alarm_siren', [27, B + 3, 20], 0.7, 40); g.tell(`${why ? why + ' ' : ''}Maddern is going to the box. ${wait} seconds.`); });
    // and he really goes: unless he has the player before his eyes he runs back to the desk and stays there; with gas in the room he waits on the terrace
    g.every(0.25, () => {
      const m = g.get('maddern'); if (!this.armed || g.over || g.vars.leads || this.clear || !m?.alive || (m.mode !== 'alert' && m.mode !== 'search') || g.time - m.lastSeenT < 1.5) return; m.ordered = true;
      const to = this.gas.s.c.ctrl >= 0.35 ? g.where('m_terr') : new THREE.Vector3(DET[0], C, DET[2] + 0.8), e = m as unknown as { path: unknown[]; mode: string };
      if (m.lastSeen.distanceToSquared(to) > 0.01) e.path = []; m.lastSeen.copy(to); m.poi.copy(to); e.mode = 'alert';
    });
    g.every(0.5, () => { if (!this.armed || g.over || g.vars.leads || g.time < this.armed) return; const m = g.get('maddern'); if (!m?.alive || this.clear) { this.armed = 0; return; } if (this.gas.at(m.pos) >= 0.35 || this.gas.s.c.ctrl >= 0.35) return; if (m.pos.distanceTo(new THREE.Vector3(DET[0], C, DET[2])) > 9) { this.armed = g.time + 4; return; } g.sound('explosion', undefined, 1); g.fail(`${(g.vars.alarmReason as string | undefined) ?? ''} After the alarm Maddern got to the box and pushed the handle. Its leads were still on.`.trim()); });
  }
  /** The men's route network: nobody walks through the chained door until the crew does, and nobody cuts the corner of the north door. */
  private ways_() {
    const g = this.g, nav = g.level.nav; let kept: number[][] | null = null, open = false;
    g.every(0.2, () => {
      if (!nav.x.length) return; if (!kept) { kept = nav.links; open = true; } const want = !!g.vars.crew; if (open === want && nav.links !== kept) return; open = want;
      const east = (n: number) => nav.x[n] > 38.9, at = (n: number) => Math.abs(nav.y[n] - B) < 0.5 && Math.abs(nav.x[n] - 38.9) < 0.8 && Math.abs(nav.z[n] - 6.3) < 1, corner = (n: number) => Math.abs(nav.y[n] - B) < 0.5 && nav.z[n] > 1.5 && nav.z[n] < 2.6 && Math.abs(Math.abs(nav.x[n] - 31) - 0.6) < 0.24;
      nav.links = kept.map((l, n) => (corner(n) ? [] : l.filter((m) => !corner(m) && (open || !(at(n) && at(m) && east(n) !== east(m))))));
    });
  }
  private crew() {
    this.ways_(); const g = this.g, door = g.door('d_emerg'); const free = () => { door.locked = false; if (!g.vars.crew) return; freeCrew(g); };
    g.interact({ id: 'chain', word: 'take the chain off', pos: CHAIN, r: 0.4, hold: 2.4, holdSound: 'chain_hoist', noise: 2.5, when: () => !g.vars.chain, use: () => { g.vars.chain = true; free(); g.sound('chain_snap', CHAIN, 0.6); } }); if (g.vars.chain) free();
    g.interact({ id: 'chain2', word: 'take the chain off', pos: CHAIN2, r: 0.4, hold: 2.4, holdSound: 'chain_hoist', noise: 2.5, when: () => !g.vars.chain, use: () => { g.vars.chain = true; free(); g.sound('chain_snap', CHAIN2, 0.6); tell(); } });
    const tell = () => { if (g.vars.crew) return; const d = g.get('dunne'); if (!g.vars.chain || (d?.alive && this.gas.room(d.pos) === 'cine')) return; g.vars.crew = true; g.complete('crew'); g.tell('The crew is on its way to the lifeboat.'); g.openDoor(door, true, null, true); freeCrew(g); this.check(); this.save('crew'); };
    g.interact({ id: 'tell', word: 'send them to the boat', pos: [35.2, B + 1.0, 6.0], r: 1.2, hold: 0.6, once: false, when: () => !g.vars.crew, use: () => { if (!g.vars.chain) { g.note('Their way out is the steel door to the lifeboat. There is a chain on it.'); return; } tell(); if (!g.vars.crew) g.tell('Not while the man with the gun is in here.'); } });
    g.on('door', (x) => { if (x === door && door.locked) g.tell('A chain holds the steel door shut.'); }); if (g.vars.crew) free(); g.every(0.7, () => { if (!g.vars.crew && g.vars.chain && door.isOpen) tell(); });
  }
  private check() { if (this.done && !this.g.vars.leave) { this.g.vars.leave = true; this.g.objective('out', 'Leave with the crew in the lifeboat, east side of the weather deck.'); this.g.tell('That was all of it. To the lifeboat.'); } }
  private end() {
    const g = this.g; if (g.vars.leave) g.objective('out', 'Leave with the crew in the lifeboat, east side of the weather deck.');
    g.interact({ id: 'boat', word: 'into the boat and let go', pos: BOAT, r: 0.75, hold: 1.2, once: false, when: () => this.done, use: () => { g.complete('out'); g.sound('hoist_release', BOAT, 1); leave(g, 'Fifteen metres of air, and then only the sea.'); } });
    const zone = (k: string, a: V3, b: V3) => g.zone(a, b, () => this.save(k), { when: () => !this.ways.busy }); zone('spider', [5, S - 0.3, 5], [23, S + 2, 23]); zone('fan', [33, A - 0.2, 1], [36.4, A + 2, 9]); zone('duct', [28, U - 0.2, 9.4], [33.2, U + 1, 10.6]); zone('drill', [7, D - 0.2, 7], [21, D + 2, 21]); zone('heli', [27, H - 0.3, -3], [41, H + 2, 11]); void K;
  }
}
