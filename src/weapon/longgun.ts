import { GUN, type GunName } from './guns';
import { Pistol, clamp01, smooth, type ActionKind, type Jam, type PistolContext, type PistolInput, type PistolState } from './pistol';
import { rng as sharedRng, type Rng } from '../core/rng';

/**
 * A gun taken from a guard, as a machine. It aims, sways and settles like the pistol and has its own works: bolt, magazine, selector, recoil.
 * Pure simulation; nothing here is ever shown as a number.
 */
export type { GunName };
export type Mode = 'auto' | 'semi';
/** Seconds. Magazine changes: hand on it and out, old one away, new one to hand, home. */
export interface Times {
  /** one that still has rounds goes in the pouch */ tac: { out: number; stow: number; fresh: number; in: number; ready: number; dur: number };
  /** chamber empty: the old one is let fall, and the bolt is worked. `back` before `drop` where the handle is hung up first */ emp: { grab: number; back: number; drop: number; fresh: number; in: number; close: number; ready: number; dur: number };
  chk: { minBack: number; back: number; tail: number }; cock: { grab: number; back: number; rel: number; ready: number; dur: number }; press: { grab: number; open: number; close: number; ready: number; dur: number };
}
export interface Work {
  /** what a soldier calls it */ name: string; /** fires from a closed bolt, or with the bolt running forward */ bolt: 'closed' | 'open'; /** the bolt stays back on an empty magazine */ stays: boolean; modes: Mode[];
  /** metres an unsuppressed shot carries (the pistol without its suppressor: 75) */ loud: number; /** 0 as the pistol; 1 goes on through a man, a steel door, a cupboard */ pen: 0 | 1; /** wound against the pistol's */ harm: number;
  /** a blow instead of the springs: seconds to its height and back again, degrees the muzzle rises against the view, the view rises, turns aside and leans, and what of the view stays up and aside until he brings it back */ blow?: { rise: number; back: number; muzzle: number; head: number; side: number; roll: number; stay: number; aside: number };
  /** degrees: muzzle flip of one shot, climb that stays while he keeps firing, sideways walk */ flip: number; climb: number; side: number; /** knock on the head */ punch: number;
  up: number; down: number; lag: number; sway: number; /** how often it chokes, against the pistol */ jams: number; /** seconds the bolt needs to fall, open bolt only */ fall: number; t: Times;
  /** shot: how many pellets, and across how many metres they spread per metre (nearly all of them) */ pellets?: { n: number; spread: number; /** wound of one pellet against the pistol's bullet: [up to so many metres, so much], in between evenly; after the last as `far`, which halves by twenty-five metres */ harm: [number, number][]; far: number; /** nearer than this it goes on through an arm into the body, with this share, for at three metres more than half of them meet the arms he holds his gun with */ near: number; through: number; /** who is hit nearer than so many metres and still stands does not shoot for so many seconds */ stun: [number, number] }; /** silenced: another sound than a guard's */ sound?: string; /** how it settles after a shot, as in `Pistol.settle` */ settle?: { muzzle: number; head: number; climb: number }; /** seconds the bolt takes there and back, where that is not the whole time between two shots */ cycle?: number;
}
const T_HK: Times = { tac: { out: 0.52, stow: 1.12, fresh: 1.44, in: 2.02, ready: 2.24, dur: 2.7 }, emp: { grab: 0.3, back: 0.46, drop: 0.98, fresh: 1.56, in: 2.14, close: 2.56, ready: 2.64, dur: 3.05 }, chk: { minBack: 1.35, back: 0.62, tail: 0.5 }, cock: { grab: 0.3, back: 0.44, rel: 0.53, ready: 0.63, dur: 1.0 }, press: { grab: 0.32, open: 0.48, close: 1.02, ready: 1.12, dur: 1.45 } };
/** Magazine rocks out past its catch and in again nose first; the handle is on the right, so the hand goes over the top. The bolt does not stay: it is worked after the new magazine is in. */
const T_AK: Times = { tac: { out: 0.6, stow: 1.3, fresh: 1.62, in: 2.34, ready: 2.58, dur: 3.05 }, emp: { drop: 0.62, fresh: 1.3, in: 2.02, grab: 2.5, back: 2.66, close: 2.74, ready: 2.88, dur: 3.35 }, chk: { minBack: 1.45, back: 0.74, tail: 0.55 }, cock: { grab: 0.38, back: 0.54, rel: 0.62, ready: 0.74, dur: 1.14 }, press: { grab: 0.4, open: 0.58, close: 1.14, ready: 1.26, dur: 1.64 } };
/** Short and straight, a knob on either side, and the bolt waits open on the empty magazine. */
const T_SK: Times = { tac: { out: 0.5, stow: 1.08, fresh: 1.38, in: 1.94, ready: 2.14, dur: 2.58 }, emp: { drop: 0.5, fresh: 1.1, in: 1.66, grab: 2.04, back: 2.16, close: 2.26, ready: 2.36, dur: 2.78 }, chk: { minBack: 1.3, back: 0.6, tail: 0.5 }, cock: { grab: 0.32, back: 0.45, rel: 0.53, ready: 0.63, dur: 1.0 }, press: { grab: 0.34, open: 0.5, close: 1.04, ready: 1.14, dur: 1.48 } };
/** Magazine in the grip, long and heavy, hand finds hand. The knob on top stays where the bolt is caught. */
const T_UZI: Times = { tac: { out: 0.56, stow: 1.2, fresh: 1.52, in: 2.16, ready: 2.38, dur: 2.84 }, emp: { drop: 0.56, fresh: 1.2, in: 1.84, grab: 2.26, back: 2.42, close: 2.5, ready: 2.6, dur: 3.05 }, chk: { minBack: 1.4, back: 0.66, tail: 0.5 }, cock: { grab: 0.32, back: 0.48, rel: 0.56, ready: 0.66, dur: 1.04 }, press: { grab: 0.34, open: 0.5, close: 1.02, ready: 1.12, dur: 1.46 } };
/** The catch is at the heel of the butt: the left hand has to pull the magazine out, it never falls by itself. */
const T_P1: Times = { tac: { out: 0.52, stow: 1.06, fresh: 1.36, in: 1.9, ready: 2.08, dur: 2.46 }, emp: { drop: 0.52, fresh: 1.06, in: 1.6, grab: 1.96, back: 2.06, close: 2.14, ready: 2.22, dur: 2.6 }, chk: { minBack: 1.3, back: 0.6, tail: 0.46 }, cock: { grab: 0.3, back: 0.42, rel: 0.5, ready: 0.58, dur: 0.92 }, press: { grab: 0.32, open: 0.47, close: 1.0, ready: 1.1, dur: 1.4 } };
/** A tube under the barrel, so nothing comes out in one piece: how it is filled is in tubegun.ts. The handle is on the right, long arms work slowly. */
const T_FE: Times = { tac: { out: 0.5, stow: 0, fresh: 0, in: 0, ready: 0, dur: 0 }, emp: { drop: 0, fresh: 0, in: 0, grab: 0, back: 0, close: 0, ready: 0, dur: 0 }, chk: { minBack: 1.05, back: 0.12, tail: 0.5 }, cock: { grab: 0.42, back: 0.6, rel: 0.7, ready: 0.84, dur: 1.3 }, press: { grab: 0.44, open: 0.66, close: 1.3, ready: 1.44, dur: 1.86 } };
export const WORK: Record<GunName, Work> = {
  mp5: { name: 'MP5', bolt: 'closed', stays: false, modes: ['auto', 'semi'], loud: 82, pen: 0, harm: 1.05, flip: 0.5, climb: 0.2, side: 0.16, punch: 0.2, up: 0.27, down: 0.22, lag: 1.25, sway: 1.1, jams: 0.5, fall: 0, t: T_HK },
  akms: { name: 'AKMS', bolt: 'closed', stays: false, modes: ['auto', 'semi'], loud: 125, pen: 1, harm: 2.1, flip: 1.25, climb: 0.62, side: 0.5, punch: 0.5, up: 0.36, down: 0.27, lag: 1.6, sway: 1.35, jams: 0.2, fall: 0, t: T_AK },
  aks74u: { name: 'AKS-74U', bolt: 'closed', stays: false, modes: ['auto', 'semi'], loud: 130, pen: 1, harm: 1.6, flip: 0.75, climb: 0.34, side: 0.32, punch: 0.36, up: 0.29, down: 0.23, lag: 1.3, sway: 1.15, jams: 0.3, fall: 0, t: T_AK },
  skorpion: { name: 'Skorpion', bolt: 'closed', stays: true, modes: ['auto', 'semi'], loud: 64, pen: 0, harm: 0.75, flip: 0.95, climb: 0.34, side: 0.5, punch: 0.3, up: 0.2, down: 0.17, lag: 1.05, sway: 1.2, jams: 1, fall: 0, t: T_SK },
  uzi: { name: 'Uzi', bolt: 'open', stays: false, modes: ['auto', 'semi'], loud: 82, pen: 0, harm: 1.05, flip: 0.55, climb: 0.22, side: 0.22, punch: 0.22, up: 0.3, down: 0.24, lag: 1.45, sway: 1.25, jams: 0.5, fall: 0.042, t: T_UZI },
  p1: { name: 'P1', bolt: 'closed', stays: true, modes: ['semi'], loud: 75, pen: 0, harm: 1, flip: 4.3, climb: 0.42, side: 0.5, punch: 1.05, up: 0.18, down: 0.16, lag: 1, sway: 1.05, jams: 1.1, fall: 0, t: T_P1 },
  /* loud: halfway, by ratio, between the pistol with its silencer (9) and the quietest gun without one (64). harm: one pellet of nine, and what a door leaves of it; what it does by distance stands in `pellets`, measured with tools/range.ts. spread: an inch a yard is the rule for a plain barrel, measured loads lie at or under it */
  ferrant: { name: 'Ferrant 12', bolt: 'closed', stays: true, modes: ['semi'], loud: 24, pen: 0, harm: 0.36, flip: 5.4, climb: 2.2, side: 0.9, punch: 1.9, up: 0.44, down: 0.34, lag: 2.1, sway: 1.5, jams: 0.25, fall: 0, t: T_FE, pellets: { n: 9, spread: 0.025, harm: [[4, 0.5], [8, 0.45], [12, 0.4], [15, 0.2925]], far: 0.36, near: 14, through: 0.8, stun: [8, 1.5] }, sound: 'gun_ferrant', settle: { muzzle: 13, head: 10, climb: 0.42 }, cycle: 0.15, blow: { rise: 0.042, back: 0.46, muzzle: 10.6, head: 3.5, side: 1.1, roll: 1.6, stay: 1.3, aside: 0.45 } },
};
export const HOLD = 0.27;
/** Where the bolt stands at rest when a cartridge or case is in its way. */
const STUCK = { stovepipe: 0.42, ftf: 0.36, press: 0.3 };
const FIRE_BUFFER = 0.09, D = Math.PI / 180;
/** Sideways walk of the muzzle in a burst. */
const WALK = [0.2, 0.5, 0.1, -0.5, -0.9, -0.2, 0.6, 1, 0.4, -0.6, -0.8, 0.3, 0.7, -0.4];

/** What a captured gun is, wherever it lies: enough to pick it up again. */
export interface GunLoad { name: GunName; /** rounds in the magazine in it; null: none */ mag: number | null; /** the one spare, if the man had it */ spare: number[]; chambered: boolean; semi?: boolean }

export class LongGun extends Pistol {
  name!: GunName; mode: Mode = 'auto';
  /** cocking handle, 0 forward .. 1 back; the bolt itself is `slide` */ handle = 0;
  /** handle hung up in its notch (MP5) */ hung = false;
  /** the trigger has been held since it last fired */ protected pulling = false; protected due = 0; protected falling = -1;
  constructor(l: GunLoad, jams: number, rng: Rng = sharedRng) { super({ mags: [], chambered: false, suppressor: 'none', jams }, rng); this.load(l); }

  get w(): Work { return WORK[this.name]; }
  protected get open() { return this.w.bolt === 'open'; }
  protected get period() { return this.name === 'p1' ? 0.135 : 60 / GUN[this.name].rpm; }
  load(l: GunLoad) {
    this.name = l.name; Object.assign(this.feel, { up: this.w.up, down: this.w.down, lag: this.w.lag, sway: this.w.sway }); Object.assign(this.settle, this.w.settle ?? { muzzle: 25, head: 17, climb: 0.17 }); this.mode = l.semi || this.w.modes[0] === 'semi' ? 'semi' : 'auto'; this.handle = 0; this.hung = false; this.pulling = false; this.due = 0; this.falling = -1;
    this.magIn = l.mag; this.pouch = l.spare.filter((n) => n > 0); this.chamber = l.chambered && !this.open ? 'live' : null; this.hammer = l.chambered ? 1 : 0; this.slide = this.rest();
  }
  /** As it would lie on the floor now. */
  unload(): GunLoad { return { name: this.name, mag: this.magIn ?? this.hand, spare: this.pouch.slice(0, 1), chambered: this.open ? this.hammer > 0.5 : this.chamber === 'live', semi: this.mode === 'semi' }; }
  override restore(s: unknown) { super.restore(s); }

  override get suppressed() { return false; }
  override get suppressor() { return 'none' as const; }
  /** ready to fire as far as the works go */ get charged() { return this.open ? this.hammer > 0.5 && !this.jam : this.chamber === 'live' && !this.jam && !this.locked; }
  override get state(): PistolState { return this.action ? this.action.kind : this.jam ?? (this.locked ? 'empty' : this.open ? (this.hammer > 0.5 && this.magIn ? 'ready' : 'dry') : this.chamber === 'live' && this.hammer > 0.5 ? 'ready' : this.chamber === 'case' ? 'spent' : 'dry'); }
  override get canFire() { return this.charged && this.hammer > 0.5 && this.cycle < 0 && this.falling < 0 && this.clock >= this.due - 1e-6 && this.lower < 0.2 && (!this.action || this.action.t >= this.action.readyAt); }

  override force(j: Jam) {
    if (this.action || this.locked) return; if (j !== 'dud' && !this.magIn) return; if (this.chamber === 'case') this.chamber = null;
    if (j === 'ftf') { if (this.chamber !== 'live') { this.magIn!--; this.chamber = 'live'; } this.ftfStage = 0; } if (j === 'stovepipe') { if (this.chamber === 'live') this.magIn!++; this.chamber = 'case'; } if (j === 'dud') { this.chamber = 'dud'; this.hammer = 0; } this.jam = j; this.clean = 0; this.slide = this.rest();
  }

  override step(dt: number, i: PistolInput, c: PistolContext) {
    if (!i.fireHeld) this.pulling = false; else if (this.pulling && this.mode === 'auto' && this.charged && !this.action && !c.busy) this.fireBuf = Math.max(this.fireBuf, dt * 1.5);
    super.step(dt, i, c);
  }

  protected override press() {
    const a = this.action; if (a) {
      if ((a.kind === 'reload' || a.kind === 'magcheck') && a.done === 0 && a.t < this.w.t.tac.out - 0.12 && this.charged) { this.action = null; this.fireBuf = 0.25; this.due = Math.max(this.due, this.clock + 0.06); return; }
      this.fireBuf = FIRE_BUFFER; return;
    }
    if (this.cycle >= 0 || this.falling >= 0) { this.fireBuf = FIRE_BUFFER; return; } if (this.jam || this.locked) { this.snd('gun_dry', 0.3); return; }
    if (this.open ? this.hammer < 0.5 : this.chamber !== 'live' || this.hammer < 0.5) { if (this.hammer > 0.5) { this.hammer = 0; this.snd('gun_dry'); } else this.snd('gun_dry', 0.15); return; }
    this.fireBuf = this.lower >= 0.2 ? 0.25 : FIRE_BUFFER;
  }

  /** The trigger lets something go: the hammer, or the whole bolt. */
  protected override fire(c: PistolContext) { this.fireBuf = 0; if (this.action) this.action = null; this.pulling = true; if (this.open) { this.falling = 0; this.fallCtx = c; } else this.bang(c); }
  private fallCtx: PistolContext | null = null;

  protected bang(c: PistolContext) {
    const W = this.w, r = this.rng, gap = this.since, P = this.period, rBad = r.next(), rKind = r.next(), rDud = r.next(), n1 = r.next() * 2 - 1, n2 = r.next() * 2 - 1, n3 = r.next() * 2 - 1;
    this.string = gap < 0.42 ? this.string + 1 : 0; const odds = this.o.jams * W.jams * (c.expert ? 1.35 : 1), free = this.clean >= 6; this.due = (this.clock - this.due - W.fall < 0.02 ? this.due : this.clock - W.fall) + P; this.since = 0;
    if (free && rDud < odds * (0.0016 + 0.003 * c.cold)) { this.chamber = 'dud'; this.jam = 'dud'; this.hammer = 0; this.clean = 0; this.pulling = false; this.snd('gun_dry'); this.slide = 0; return; }
    this.hot = Math.min(1, this.hot + 0.09); this.clean++; this.shots++; this.chamber = null; this.hammer = 0;
    this.snd(W.sound ?? 'enemy_' + this.name); this.events.push({ type: 'fire', loudness: W.loud, ...(W.pellets ? { pellets: this.scatter(W.pellets) } : {}) });
    this.cycle = 0; this.slow = 1; this.cycleEnd = !this.open && this.magIn === 0 && W.stays ? 'lock' : 'close';
    if (this.magIn && free) { const p = odds * (0.002 + 0.008 * c.cold + 0.014 * c.dirt); if (rBad < p) { this.cycleEnd = rKind > 0.55 ? 'ftf' : 'stovepipe'; this.clean = 0; } }
    const k = Math.min(this.string, 8), brace = (c.crouched ? 0.84 : 1) * (1 - 0.3 * this.ads) * D, w = this.settle.muzzle, h = this.settle.head, up = W.flip * (1 + 0.25 * n1) * (this.string ? 0.85 : 1.15) * brace, side = W.side * (WALK[this.string % WALK.length] + 0.45 * n2) * brace;
    if (W.blow) { const b = W.blow, a = 1 - 0.45 * this.ads, c_ = c.crouched ? 0.86 : 1, m = (1 + 0.12 * n1) * c_ * D, s = n2 < -0.55 ? -1 : 1; /* mostly to the right, away from the shoulder it pushes */ this.blows.push({ t: 0, up: b.muzzle * a * m, head: b.head * (1 - 0.18 * this.ads) * m, side: -s * b.side * (0.75 + 0.5 * Math.abs(n2)) * c_ * D, roll: -s * b.roll * (0.8 + 0.4 * Math.abs(n3)) * c_ * D, stay: b.stay * a * m, aside: -s * b.aside * (0.7 + 0.6 * Math.abs(n2)) * a * c_ * D }); return; }
    this.rpv += up * w * Math.E; this.ryv += side * w * Math.E; this.climb += W.climb * (1 + 0.06 * k) * brace; this.climbY += side * 0.45;
    this.vv[0] += W.punch * brace * h * Math.E; this.vv[1] += side * 0.25 * h * Math.E; this.vv[2] += n3 * 0.35 * W.punch * D * h * Math.E;
  }
  private blows: { t: number; up: number; head: number; side: number; roll: number; stay: number; aside: number }[] = [];
  /** A strike in a few hundredths, then the whole weight comes down again; shots on top of one another add up. */
  protected override struck(dt: number) {
    const b = this.w.blow; this.shove = 0; if (!b || !this.blows.length) return; const rise = (t: number) => (t >= b.rise ? 1 : Math.sin(clamp01(t / b.rise) * Math.PI / 2));
    for (const q of this.blows) {
      const r0 = rise(q.t); q.t += dt; const r1 = rise(q.t), u = clamp01((q.t - b.rise) / b.back), k = r1 * (1 - u) * (1 - u) * (1 + 2 * u), v = clamp01((q.t - b.rise * 0.8) / (b.back * 0.8)), z = r1 * (1 - v) * (1 - v) * (1 + 2 * v);
      this.aimOffset.pitch += q.up * k; this.aimOffset.yaw += q.side * 0.6 * k; this.viewPunch.pitch += q.head * k; this.viewPunch.yaw += q.side * k; this.viewPunch.roll += q.roll * k; this.shove += z; this.drift.pitch += q.stay * (r1 - r0); this.drift.yaw += q.aside * (r1 - r0);
    }
    this.shove = Math.min(1.35, this.shove); this.blows = this.blows.filter((q) => q.t < b.rise + b.back);
  }
  /** Where the pellets go, from the gun's own dice: a round cloud, thicker in the middle. Nine of them lie across about 3.8 times their scatter. */
  private scatter(p: { n: number; spread: number }) { const o: number[] = []; for (let i = 0; i < p.n; i++) { const a = this.rng.next() * Math.PI * 2, l = Math.min(2.4, Math.sqrt(-2 * Math.log(1 - this.rng.next() * 0.999))) * p.spread / 3.8; o.push(Math.cos(a) * l, Math.sin(a) * l); } return o; }

  protected override stepCycle(dt: number) {
    if (this.falling >= 0) { // the bolt is on its way
      this.falling += dt; this.slide = clamp01(1 - (this.falling / this.w.fall) ** 1.6); if (this.falling < this.w.fall) return; this.falling = -1; this.slide = 0;
      if (this.magIn) { this.magIn--; this.chamber = 'live'; this.rpv -= 0.12 * D * 25 * Math.E; this.bang(this.fallCtx!); } else { this.hammer = 0; this.pulling = false; this.snd('gun_slide_fwd', 0.7, undefined, 0.86); } // nothing there: a heavy click
      return;
    }
    if (this.cycle < 0) return; const P = this.w.cycle ?? this.period, B = Math.min(0.03, P * 0.3), E = this.open ? B : P * 0.72, p = this.cycle; this.cycle += dt; const t = this.cycle, stuck = this.cycleEnd === 'stovepipe' ? STUCK.stovepipe : this.cycleEnd === 'ftf' ? STUCK.ftf : this.cycleEnd === 'lock' ? 1 : 0;
    if (p < B && t >= B) { this.hammer = 1; if (this.cycleEnd !== 'stovepipe') { this.ejects++; this.lastEjectLive = false; this.events.push({ type: 'eject', live: false }); } }
    this.slide = t < B ? t / B : this.open && !stuck ? 1 : t < B * 1.5 ? 1 : 1 - (1 - stuck) * clamp01((t - B * 1.5) / (E - B * 1.5) / (1 - stuck * 0.6)); if (t < E) return;
    this.cycle = -1; switch (this.cycleEnd) {
      case 'close': this.slide = this.open ? 1 : 0; if (this.open) break; if (this.magIn) { this.magIn--; this.chamber = 'live'; } else if (this.pulling && this.mode === 'auto') { this.hammer = 0; this.pulling = false; this.snd('gun_dry', 0.8, P); } break;
      case 'lock': this.locked = true; this.slide = 1; this.snd('gun_slide_back', 0.35); break;
      case 'stovepipe': this.chamber = 'case'; this.jam = 'stovepipe'; this.pulling = false; this.snd('gun_jam'); break;
      case 'ftf': this.magIn!--; this.chamber = 'live'; this.jam = 'ftf'; this.ftfStage = 0; this.pulling = false; this.snd('gun_jam'); break;
    }
    if (this.mode === 'semi') this.pulling = false;
  }

  protected override begin(k: 'reload' | 'rack' | 'check' | 'lock') {
    const T = this.w.t; this.pulling = false; this.fireBuf = 0;
    if (k === 'lock') { if (this.w.modes.length > 1) this.start('slidelock', 0.16, 0.34); return; }
    if (k === 'rack') { this.start(this.locked ? 'release' : 'rack', T.cock.ready, T.cock.dur); this.pulls(); this.snd('cloth', 0.4); return; }
    if (k === 'check') { this.start('presscheck', T.press.ready, T.press.dur); this.snd('cloth', 0.35); return; }
    const spare = this.bestSpare(); if (this.magIn === null && spare < 0) return; this.snd('cloth', 0.7);
    if (!this.magIn && !this.charged && spare >= 0 && this.magIn !== null) this.start('reloadEmpty', T.emp.ready, T.emp.dur); else this.start('reload', T.tac.ready, T.tac.dur);
  }

  protected override stepAction(dt: number, i: PistolInput) {
    const a = this.action, T = this.w.t; if (!a) { this.handle = this.w.bolt === 'open' || this.name === 'mp5' ? 0 : this.slide; return; } const p = a.t; a.t += dt; const t = a.t, at = (x: number) => p < x && t >= x;
    switch (a.kind) {
      case 'reload':
        if (at(HOLD)) { const b = this.bestSpare(); if (this.magIn !== null && (i.reloadHeld || b < 0 || this.pouch[b] <= this.magIn)) { a.kind = 'magcheck'; a.readyAt = a.dur = Infinity; break; } }
        if (at(T.tac.out)) this.magOut(a); if (at(T.tac.stow)) { if (this.hand) this.pouch.push(this.hand); this.hand = null; this.snd('cloth', 0.9); } if (at(T.tac.fresh)) this.takeSpare(); if (at(T.tac.in)) this.seat(); break;
      case 'magcheck':
        if (at(T.tac.out)) this.magOut(a); if (a.backAt === Infinity && t >= T.chk.minBack && !i.reloadHeld) { a.backAt = t; a.readyAt = t + T.chk.back + 0.2; a.dur = t + T.chk.back + T.chk.tail; } if (a.backAt < Infinity && at(a.backAt + T.chk.back)) this.seat(); break;
      case 'reloadEmpty': {
        const q = T.emp; if (at(q.grab)) this.snd('gun_slide_back', 0.9, undefined, 0.84); if (at(q.back)) { this.boltBack(); if (q.back < q.drop) { this.hung = true; this.snd('gun_slide_lock', 0.7); } }
        if (at(q.drop)) { a.done = 1; this.magIn = null; this.dropped++; this.snd('gun_mag_out', 1, undefined, 0.88); this.snd('gun_mag_drop', 1, 0.5); } if (at(q.fresh)) { this.takeSpare(); this.snd('cloth', 0.9); } if (at(q.in)) this.seat(); if (at(q.close)) this.letGo(); break;
      }
      case 'rack': case 'release': { const q = T.cock; if (at(q.grab)) this.snd('gun_slide_back', 0.9, undefined, 0.84); if (at(q.back)) this.boltBack(); if (at(q.rel)) this.letGo(); break; }
      case 'slidelock': if (at(0.12)) { this.mode = this.mode === 'auto' ? 'semi' : 'auto'; this.snd('gun_slide_lock', 0.6, undefined, 1.15); } break;
      case 'presscheck': if (at(T.press.grab)) this.snd('gun_presscheck', 0.9, undefined, 0.9); break;
    }
    this.move(a); if (t >= a.dur) { this.action = null; this.handle = this.name === 'mp5' || this.open ? 0 : this.slide; if (a.kind === 'reload' && !this.charged && !this.jam && this.magIn || a.kind === 'rack' && this.jam) this.begin('rack'); }
  }
  private magOut(a: NonNullable<Pistol['action']>) { a.done = 1; if (this.magIn !== null) { this.hand = this.magIn; this.magIn = null; this.snd('gun_mag_out', 1, undefined, 0.88); } }
  /** Where bolt and handle stand during hand work. */
  protected move(a: NonNullable<Pistol['action']>) {
    const T = this.w.t, r = this.rest(), own = !this.open && this.name !== 'mp5', way = (g: number, b: number, rel: number) => { const h = a.t < g ? 0 : a.t < rel ? smooth(clamp01((a.t - g) / (b - g))) : clamp01(1 - (a.t - rel) / 0.045); return h; }; let h = 0, s = r;
    if (a.kind === 'rack' || a.kind === 'release') { h = way(T.cock.grab, T.cock.back, T.cock.rel); s = this.open ? Math.max(r, h) : r + (1 - r) * h; }
    else if (a.kind === 'reloadEmpty') { h = way(T.emp.grab, T.emp.back, T.emp.close); s = this.open ? Math.max(r, h) : r + (1 - r) * h; }
    else if (a.kind === 'presscheck' && !this.open && r === 0) { h = STUCK.press * smooth(clamp01((a.t - T.press.grab) / (T.press.open - T.press.grab))) * (1 - smooth(clamp01((a.t - T.press.close) / 0.09))); s = h; }
    this.slide = s; this.handle = own ? s : h;
  }
  protected rest() { return this.locked ? 1 : this.jam === 'stovepipe' ? STUCK.stovepipe : this.jam === 'ftf' ? STUCK.ftf - this.ftfStage * 0.08 : this.open && this.hammer > 0.5 ? 1 : 0; }
  protected boltBack() {
    this.hammer = 1; this.locked = false; if (this.jam === 'ftf' && this.ftfStage === 0) { this.ftfStage = 1; return; }
    if (this.chamber) { const live = this.chamber !== 'case'; this.chamber = null; this.ejects++; this.lastEjectLive = live; this.events.push({ type: 'eject', live }); } this.jam = null; this.ftfStage = 0;
  }
  protected letGo() {
    this.hung = false; if (this.jam) { this.snd('gun_jam', 0.8); return; } if (this.open) { this.snd('gun_slide_lock', 0.6); return; }
    if (this.w.stays && this.magIn === 0) { this.locked = true; this.snd('gun_slide_back', 0.4); return; } this.snd('gun_slide_fwd', 1, undefined, 0.88); if (this.magIn) { this.magIn--; this.chamber = 'live'; }
  }
  protected override snd(name: string, gain?: number, delay?: number, rate?: number) { this.events.push({ type: 'sound', name, ...(gain !== undefined ? { gain } : {}), ...(delay !== undefined ? { delay } : {}), ...(rate !== undefined ? { rate } : {}) }); }
}
export type { ActionKind };
