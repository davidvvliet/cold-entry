/**
 * The one rule of this house: a man is noticed when he is out of place.
 *
 * Three things have to fit: what he wears, where he is, and what he does. If they fit, nobody reacts, however close. If one does not, suspicion grows as it does everywhere else in the game,
 * only slower, and it ends in a question before it ends in shots. Every costume has somebody who knows its wearers and sees through it from close by.
 */
import { place, short } from '../../cause';
import * as THREE from 'three';
import type { Game } from '../../game';
import type { Npc, Stop } from '../../actors/npc';
import { CUE, HZ } from './plan';

export type Wear = 'kit' | 'stagehand' | 'tails' | 'waiter' | 'domino';
export type Why = 'place' | 'known' | 'wanted' | 'run' | 'crouch' | 'gun' | 'drag' | 'tamper';
export const SAY: Record<Wear, string> = { kit: 'a black kit', stagehand: 'a stagehand\'s overall', tails: 'tails', waiter: 'a waiter\'s jacket', domino: 'cloak and mask' };
/** For the note at the alarm: what he has seen. */ const SEEN: Record<Why, string> = { place: 'saw you in %, where nobody in it has any business,', known: 'knew that you are not one of the men in %', wanted: 'knew you again, in %,', run: 'saw you running', crouch: 'saw you creeping', gun: 'saw the weapon in your hand', drag: 'saw you with a body', tamper: 'saw what your hands were doing' };
const K: Record<Why, number> = { place: 0.42, known: 0.6, wanted: 0.7, run: 0.45, crouch: 0.45, gun: 1.6, drag: 1.7, tamper: 0.8 };
const SOFT: Why[] = ['place', 'known', 'run', 'crouch', 'tamper', 'wanted'];
interface Look { why?: Why; wear?: Wear; at: number; ask: number; asked: number; told: number; /** when he shouted */ halt: number }
type Inner = { sight(): number; lookAround(): void; hear(p: THREE.Vector3, d: number, r: number, k: string, from?: Npc): void; goAlert(saw: boolean): void; calmPose: boolean; path: unknown[] };

export class Belong {
  s: { on: Wear; wanted: Partial<Record<Wear, number>>; spent: Wear[]; left: Record<string, Wear>; /** seen by the whole house once already */ stage?: boolean };
  /** who knows whom */ knows = new Map<string, Wear>(); private looks = new Map<string, Look>(); private away = new Set<string>(); private last = 'water gate'; /** set by the rules */ skips: (() => void)[] = []; curtainUp = () => false; tray = () => false; tampering = () => false;
  constructor(public g: Game) {
    this.s = (g.vars.wear ??= { on: 'kit', wanted: {}, spent: [], left: {} }) as Belong['s']; this.dress(); let on = 0;
    // in this house doors stand open all evening: nobody wonders at one
    g.every(0.1, () => { if (g.odd.length) g.odd = g.odd.filter((o) => !(o.ignore as { d?: unknown } | undefined)?.d); }, 0);
    // two thousand witnesses: whoever stands in the light without a part is seen by all of them
    g.every(0.25, () => { if (g.over || g.alarmed) return; on = this.area() === 'stage' && this.curtainUp() && !this.black && this.fits() ? on + 0.25 : 0; if (on === 0.75) g.tell('You are on the open stage. Off, now.'); if (on <= (g.skill.easy ? 7.5 : 5)) return; on = 0; if (this.s.stage || g.skill.expert) { g.alarm('Two thousand people saw you on the stage.', g.player.pos, true); return; } this.s.stage = true; this.hunt(); });
  }
  get t() { return this.g.time; }
  get black() { return this.t >= CUE.black && this.t < CUE.aria; }
  get interval() { return this.t < CUE.dark; }
  /** The masked ball needs a crowd of masks behind the scenes from the change of scene to the last bow. */
  get ball() { return this.t >= CUE.change && this.t < CUE.calls; }

  // ---- where he is, and whether that is right --------------------------------------------------------------------
  area(p: THREE.Vector3 = this.g.player.pos): string {
    const own = p === this.g.player.pos, n = this.g.level.volAt(p.clone().setY(p.y + 0.5))?.o.name; let a = n ?? (own ? this.last : '');
    if (a === 'stage') a = p.y > 5 ? 'flies' : Math.abs(p.x) < 5.4 && p.z > -11.3 ? 'stage' : 'wings';
    if (a === 'auditorium') a = p.y < 1.5 ? 'parterre' : this.box(p) === 14 ? 'box 14' : 'box';
    if (own) this.last = a; return a;
  }
  private box(p: THREE.Vector3) { if (p.z < HZ) return 0; return Math.floor(Math.atan2(p.z - HZ, -p.x) / (Math.PI / 10)) + 6; }
  allowed(w: Wear, a: string): boolean {
    switch (w) {
      case 'stagehand': return ['water gate', 'dock', 'wings', 'back stair', 'flies', 'gridiron', 'winch room', 'understage', 'trap room', 'arms store', 'instruments', 'band room', 'pit corridor', 'wardrobe'].includes(a) || (a === 'stage' && (!this.curtainUp() || this.black));
      case 'tails': return ['band room', 'instruments', 'understage', 'pit corridor', 'pit', 'back stair', 'wings', 'pass stair'].includes(a) || (this.interval && ['foyer', 'salon', 'box corridor'].includes(a));
      case 'waiter': return ['pantry', 'serving', 'salon', 'foyer', 'cloakroom', 'box corridor'].includes(a) || ((a === 'box 14' || a === 'box') && this.tray());
      case 'domino': return ['foyer', 'salon', 'box corridor', 'parterre', 'box'].includes(a) || (this.ball && ['stage', 'wings', 'pass stair', 'dock', 'back stair', 'wardrobe', 'water gate'].includes(a)) || (this.t >= CUE.curtain && a === 'water gate');
      default: return false;
    }
  }
  /** What is wrong with him, for anybody at all. Nothing: undefined. */
  fits(): Why | undefined {
    const g = this.g, p = g.player; if (g.drag) return 'drag'; if (armed(g)) return 'gun'; if (this.tampering()) return 'tamper'; if (!this.allowed(this.s.on, this.area())) return 'place'; if (p.speed > 2.9) return 'run'; if (p.crouchT > 0.5 && !p.mantle) return 'crouch'; return undefined;
  }
  /** What is wrong with him in the eyes of this one. */
  judge(n: Npc): Why | undefined {
    const w = this.s.on, d = n.pos.distanceTo(this.g.player.pos), a = this.fits(); if (a) return a; if (this.knows.get(n.id) === w && d < this.reach && !this.passes(n)) return 'known';
    if (n.hostile && (this.s.wanted[w] ?? 0) > this.t && d < 9) return 'wanted'; return undefined;
  }
  /** Somebody who comes through a door in the middle of the evening looks at nobody yet: from the moment he could know him the man in his way has a few seconds to step aside. */
  glance: { id: string; len: number; from: number } | null = null;
  private passes(n: Npc) { const q = this.glance; if (q?.id !== n.id) return false; q.from ||= this.t; return this.t - q.from < q.len; }
  /** How near somebody who knows better has to be. */
  get reach() { return this.g.skill.expert ? 6.5 : this.g.skill.easy ? 3.4 : 4.6; }

  // ---- how the people of the house take it -------------------------------------------------------------------------
  install(n: Npc, knows?: Wear) {
    if (knows) this.knows.set(n.id, knows); const g = this.g, e = n as unknown as Inner, see = e.sight.bind(n), look = e.lookAround.bind(n), hear = e.hear.bind(n), alert = e.goAlert.bind(n), q: Look = { at: -99, ask: 0, asked: -99, told: -99, halt: -99 }; this.looks.set(n.id, q);
    e.sight = () => {
      const base = see(); if (base <= 0) return 0; const hunting = n.mode === 'alert' || n.mode === 'search', why = this.judge(n);
      if (hunting && (q.wear === this.s.on || why)) { q.wear = this.s.on; q.at = g.time; return base; } if (!why) { n.seesPlayer = false; return 0; }
      q.why = why; q.wear = this.s.on; q.at = g.time; if (SOFT.includes(why) && g.time < q.ask) return n.sus > 0.8 ? 0 : base * 0.3; this.tell(n, why); return base * K[why] * (n.d.civilian ? 0.8 : 1) * (this.s.on === 'domino' && why !== 'gun' && why !== 'drag' ? 0.7 : 1) /* a face behind a mask takes longer */ * (why === 'place' && this.s.on === 'kit' ? 2.4 : 1);
    };
    e.lookAround = () => { const s = g.shadowSpots; if (!this.fits()) g.shadowSpots = []; look(); g.shadowSpots = s; };
    e.hear = (p, d, r, k, from) => { if ((k === 'step' || k === 'door' || k === 'clink') && !this.fits()) return; hear(p, d, r, k, from); };
    e.goAlert = (saw) => {
      if (saw && q.why && SOFT.includes(q.why) && !g.alarmed) {
        if (n.d.civilian) { this.report(n, q); return; }
        // first a question. Who answers it by going where he belongs, or by standing up straight, has heard the last of it
        if (g.time - q.asked > 25) { q.asked = g.time; q.ask = g.time + (g.skill.easy ? 7 : g.skill.expert ? 2.6 : 4); n.sus = 0.75; n.mode = 'routine'; n.investigate(g.player.pos.clone(), 'see', true); g.say(n, 'guard_notice', 1); g.stats.noticed++; this.explain(n, q.why, true); return; }
        this.s.wanted[this.s.on] = g.time + (g.skill.expert ? 1e6 : 120);
        // then he comes for him. Not a shot yet: out of his sight, into other clothes, and he has lost him
        if (!g.skill.expert && g.time - q.halt > 60) { q.halt = g.time; q.ask = g.time + (g.skill.easy ? 7 : 4.5); n.sus = 0.75; n.mode = 'routine'; n.investigate(g.player.pos.clone(), 'see', true); g.say(n, 'guard_notice', 1); g.lastNote = { text: `"Stop!" He is coming for the man in ${SAY[this.s.on]}. Get out of his sight and change.`, at: g.time }; return; }
      }
      if (saw && q.why && !g.alarmed) n.why ??= `${short(n)} ${SEEN[q.why].replace('%', SAY[this.s.on])}${place(g, g.player.pos)}`; alert(saw);
    };
  }
  /** The whole house has seen him: the two nearest guards come for a man in these clothes, and for nobody else. */
  private hunt() {
    const g = this.g, w = this.s.on, p = g.player.pos.clone(); this.s.wanted[w] = g.time + 180; g.sound('crowd_gasp', [0, 2, 8], 0.8, { ref: 10 }); g.stats.noticed++;
    for (const n of g.npcs.filter((n) => n.alive && n.hostile && n.mode === 'routine').sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p)).slice(0, 2)) n.investigate(p, 'see', true);
    g.note(`Two thousand people have seen you. They are coming for a man in ${SAY[w]}. Away from the stage, and into other clothes. There is no second time.`);
  }
  /** One of the staff is sure: he goes and tells the next guard. */
  private report(n: Npc, q: Look) {
    const g = this.g; n.sus = 0.4; this.led.get(n.id)?.off?.(); if (g.time - q.told < 30 || this.away.has(n.id)) return; q.told = g.time; const at = g.player.pos.clone(), wear = this.s.on; let best: Npc | null = null, bd = 1e9; for (const o of g.npcs) { if (!o.alive || !o.hostile || o.mode === 'alert' || Math.abs(o.pos.y - n.pos.y) > 5) continue; const d = o.pos.distanceTo(n.pos); if (d < bd) { bd = d; best = o; } } if (!best) return;
    const to = best; this.explain(n, q.why!, false); g.stats.noticed++; g.emit('notice', n); this.errand(n, [{ p: [to.pos.x, to.pos.y, to.pos.z], wait: 2.5, on: () => { if (!to.alive || !n.alive) return; this.s.wanted[wear] = g.time + (g.skill.expert ? 1e6 : g.skill.easy ? 60 : 120); to.investigate(at, 'odd', true); g.say(to, 'guard_notice', 0.8); if (g.skill.easy) g.note(`They are looking for a man in ${SAY[wear]}. Change your clothes.`); } }]);
  }
  /** Something else to do; afterwards he goes back to his round. */
  errand(n: Npc, stops: Stop[]) {
    if (this.away.has(n.id) || !n.alive) return; const e = n as unknown as Inner, r = n.d.route, s = n.stop, set = (x: Stop[], i: number) => { n.d.route = x; n.stop = i; e.calmPose = false; e.path = []; n.state.pose = 'stand'; if (n.mode !== 'routine') n.resume(); };
    this.away.add(n.id); set([...stops, { p: stops[stops.length - 1].p, wait: 0, on: () => { this.away.delete(n.id); set(r, Math.min(s, r.length - 1)); } }], 0);
  }
  /** Takes him off his round until `release`. `off` is called when something else comes between: he has seen the wrong man and goes to tell a guard. */
  lead(n: Npc, stops: Stop[], off?: () => void) { if (!this.led.has(n.id)) this.led.set(n.id, { r: n.d.route, s: n.stop, off }); this.away.add(n.id); this.send(n, stops, 0); }
  release(n: Npc) { const q = this.led.get(n.id); if (!q) return; this.led.delete(n.id); this.away.delete(n.id); if (n.alive) this.send(n, q.r, Math.min(q.s, q.r.length - 1)); }
  private led = new Map<string, { r: Stop[]; s: number; off?: () => void }>();
  private send(n: Npc, x: Stop[], i: number) { const e = n as unknown as Inner; n.d.route = x; n.stop = i; e.calmPose = false; e.path = []; n.state.pose = 'stand'; }
  busy(n: Npc) { return this.away.has(n.id); }
  /** Somebody else decides where he goes from now on: no timetable, no errand. */
  hold(n: Npc) { this.away.add(n.id); }
  /** on the page about his clothes */ private get note() { return (this.g.vars.dressed as string) ?? ''; } private set note(t: string) { this.g.vars.dressed = t; }
  private lastTold = '';
  private tell(n: Npc, why: Why) { if (this.g.skill.easy && n.sus > 0.12) this.explain(n, why, false); }
  /** Normal says why somebody stares; every level says it when he is asked. */
  private explain(n: Npc, why: Why, loud: boolean) {
    const g = this.g, who = n.d.name ?? 'Somebody', w = SAY[this.s.on], key = why + this.area() + this.s.on + (why === 'known' ? n.id : ''); if (!loud && (key === this.lastTold || !g.skill.easy)) return; this.lastTold = key;
    const text: Record<Why, string> = { place: `${who}: nobody in ${w} has any business here.`, known: `${who} knows every man in ${w}, and does not know you. Keep away from ${FEMALE.has(n.id) ? 'her' : 'him'}.`, wanted: `${who} has been told about a man in ${w}.`, run: 'People turn round when somebody runs. Hold {walk} and walk.', crouch: 'A man who creeps about is a man with something to hide. Stand up.', gun: 'Put the weapon away.', drag: 'Not in front of witnesses.', tamper: `${who} is watching your hands.` };
    g.lastNote = { text: text[why], at: g.time };
  }

  // ---- changing clothes --------------------------------------------------------------------------------------------
  /** Somebody who has a clear view of him, near enough to care. */
  seen() { const p = this.g.player, c = p.chest(new THREE.Vector3()); return this.g.npcs.some((n) => n.alive && n.pos.distanceTo(p.pos) < 14 && Math.cos(Math.atan2(-(p.pos.x - n.pos.x), -(p.pos.z - n.pos.z)) - n.yaw) > 0.1 && this.g.level.physics.clear('sight', n.head(new THREE.Vector3()), c)); }
  change(to: Wear, place: string) {
    const g = this.g, was = this.s.on; this.s.left[place] = was; this.s.on = to; if (g.skill.expert && was !== 'kit') this.s.spent.push(was); this.dress(); g.sound('cloth', undefined, 1);
    g.lastNote = { text: { kit: 'Your own kit. Nobody here wears anything like it.', stagehand: 'A stagehand\'s overall. You belong behind the scenes: dock, wings, stairs, flies, under the stage. The foreman, Bassan, knows his men.', tails: 'Tails. You belong with the orchestra, and in the interval at the bar. The inspector, Corti, counts his musicians.', waiter: 'A waiter\'s jacket. You belong in pantry, foyer, cloakroom, salon and box corridor, in a box only with a tray. The maitre, Orsini, knows his waiters.', domino: 'Cloak and mask. You are a guest: foyer, salon, boxes, and in the masked ball even the stage. A mask makes people slower to be sure. The Contessa has greeted every guest.' }[to], at: g.time };
    if (g.skill.expert && was !== 'kit') g.lastNote.text += ` You will not wear ${SAY[was]} again tonight.`;
    /* what he wore before is no longer true on the page; who can see through this one stands there in red */ g.notebook.notes = g.notebook.notes.filter((t) => t !== this.note); if (g.skill.easy) g.notebook.addNote(this.note = g.lastNote.text); g.notebook.dirty = true;
  }
  /** Sleeves and gloves. */
  private dress() { const v = this.g.view as unknown as { dress?: (n: string | null) => void }; v.dress?.({ kit: 'kit', stagehand: 'overall', tails: 'tails', waiter: 'waiter', domino: 'cloak' }[this.s.on]); }
}
export const FEMALE = new Set(['livia', 'ines', 'nella', 'contessa', 'pia', 'adria']);

// ---- the weapon in or out of sight: the hands agent's g.stow where it exists, until then noGun ---------------------------
type Stow = { stow?: (on: boolean) => number; stowed?: boolean };
export const armed = (g: Game): boolean => { const s = g as unknown as Stow; return s.stow ? !s.stowed : !g.noGun; };
export const stow = (g: Game, on: boolean) => { const s = g as unknown as Stow; if (s.stow) s.stow(on); else g.noGun = on; };
