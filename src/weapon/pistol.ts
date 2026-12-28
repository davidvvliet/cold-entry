import { rng as sharedRng, type Rng } from '../core/rng';

/**
 * The service pistol as a machine: rounds, springs, dirt and hands. Pure simulation, no rendering.
 * Everything the view shows (slide, hammer, bore direction) is decided here, so what you see is what fires.
 */
export interface PistolInput { firePressed: boolean; fireHeld: boolean; ads: boolean; reloadPressed: boolean; reloadHeld: boolean; rackPressed: boolean; checkPressed: boolean; /** throw the slide lock: a shot with no slide noise, but every round is then worked by hand */ lockPressed?: boolean }
export interface PistolContext {
  /** horizontal speed, m/s */ speed: number; crouched: boolean; grounded: boolean; /** -1..1 */ lean: number;
  /** view rotation this step, radians (yaw, pitch) */ lookDX: number; lookDY: number;
  /** hands are doing something else: gun is down and cannot fire */ busy: boolean;
  /** 0..1 */ cold: number; /** 0..1 */ dirt: number; expert: boolean;
  /** 0..1 how close the muzzle is to a wall; the gun comes back to low ready. Pulling the trigger raises it. */ wall?: number;
}
export interface PistolOptions { /** first entry is the magazine in the gun, the rest are in the pouch */ mags: number[]; chambered: boolean; suppressor: 'good' | 'worn' | 'ruined' | 'none'; /** multiplier, 0 disables */ jams: number }
export type PistolEvent =
  | { type: 'sound'; name: string; gain?: number; delay?: number; rate?: number }
  | { type: 'fire'; loudness: number; /** shot: two numbers a pellet, metres off the line at one metre (right, up) */ pellets?: number[] }
  | { type: 'eject'; live: boolean }
  | { type: 'state'; state: string };
export type Jam = 'stovepipe' | 'dud' | 'ftf';
export type ActionKind = 'reload' | 'reloadEmpty' | 'magcheck' | 'rack' | 'release' | 'presscheck' | 'slidelock' | /* a tube magazine (tubegun.ts): cartridges one by one from below; the first one through the port; the hand called back */ 'first' | 'calm' | 'feed' | 'port' | 'quit' | /* only for show (longView.ts) */ 'slap' | 'turn';
/** 'spent': fired with the slide locked, the case is still in the chamber. 'dry': closed on nothing. */
export type PistolState = 'ready' | 'empty' | 'dry' | 'spent' | Jam | ActionKind;
export interface Action {
  kind: ActionKind; /** seconds since it began */ t: number; /** it goes on from another one: the moment on this one's clock when it took over */ since?: number; dur: number; /** from here on the trigger works again */ readyAt: number;
  /** magcheck: moment the magazine starts back up; Infinity while it is held out */ backAt: number; done: number;
  /** a round hung up on the ramp: the first pull or the second; the hand stays at the slide in between */ pull?: 1 | 2;
}

const D = Math.PI / 180;
export const MAG_SIZE = 13;
/** Shared timeline, seconds. The view model keys its hands to these. */
export const T = {
  hold: 0.27, magOut: 0.3,
  tac: { stow: 0.78, fresh: 0.98, magIn: 1.42, ready: 1.52, dur: 1.86 },
  emp: { drop: 0.13, fresh: 0.5, magIn: 0.98, slide: 1.27, ready: 1.33, dur: 1.68 },
  chk: { minBack: 0.95, back: 0.42, tail: 0.42 },
  rack: { grab: 0.2, back: 0.3, rel: 0.38, ready: 0.48, dur: 0.8, /** the first of two pulls: the hand stays up */ again: 0.56 },
  rel: { hit: 0.14, ready: 0.2, dur: 0.42 },
  lock: { flip: 0.13, ready: 0.18, dur: 0.36 },
  press: { grab: 0.22, open: 0.34, close: 0.86, ready: 0.92, dur: 1.26 },
};
/** Slide cycle, seconds: back, held at the rear, forward. */
const CYC_BACK = 0.02, CYC_HOLD = 0.03, CYC_END = 0.078;
/** Slide cycle plus trigger reset: the gun cannot be fired faster than this. */
export const MIN_SHOT = 0.128;
/** A can that has stood this long has air in it, and the first shot burns it. */
const POP_AFTER = 20;
const FIRE_BUFFER = 0.09, ACT_BUFFER = 0.3;
/** Slide rest positions, 0 closed .. 1 fully back. */
export const REST = { locked: 0.92, stovepipe: 0.4, ftf: 0.36, press: 0.47 };
/** Horizontal walk of the muzzle in a fast string, degrees. Learnable: up, right, right, left, left... */
const PATTERN = [0.05, -0.35, -0.5, 0.35, 0.75, 0.45, -0.4, -0.85, -0.3, 0.55, 0.7, -0.25, -0.5];

export class Pistol {
  events: PistolEvent[] = [];
  /** 0 hip .. 1 sights, eased; use it for the world camera's zoom as well */ ads = 0;
  /** true bore direction relative to the camera's forward, radians. Positive pitch is up, positive yaw is left. */
  aimOffset = { pitch: 0, yaw: 0 };
  /** add to the camera; recovers to zero by itself */
  viewPunch = { pitch: 0, yaw: 0, roll: 0 };

  /** 0 closed .. 1 fully back */ slide = 0;
  /** 0 down .. 1 cocked */ hammer = 1;
  /** 0 out .. 1 pulled */ trigger = 0;
  /** 0 up and usable .. 1 gun lowered (walls, busy hands) */ lower = 0; /** it has been all the way down since it was last raised */ private sunk = false;
  /** walk cycle, radians; one foot falls every PI */ footPhase = 0;
  /** 0..1 how disturbed the shooter is by his own feet */ motion = 0;
  action: Action | null = null;
  /** rounds in the seated magazine; null when the well is empty */ magIn: number | null = null;
  /** the magazine in the left hand, if any */ hand: number | null = null;
  pouch: number[] = [];
  chamber: null | 'live' | 'dud' | 'case' = null;
  jam: Jam | null = null;
  locked = false;
  /** slide lock engaged: quiet, single shots */ lockOn = false;
  /** spent cases kept in the support hand */ caught = 0;
  /** the last shot was a first-round pop */ lastPop = false;
  /** failure to feed: how many racks it has had */ ftfStage = 0;
  /** suppressor wear, 0 new .. 1 shot out */ wear = 0;
  /** counters the view watches */ shots = 0; ejects = 0; lastEjectLive = false;
  /** magazine that was last let fall, for the view */ dropped = 0;
  clock = 0;

  protected o!: PistolOptions; protected rng: Rng;
  protected adsV = 0; protected cycle = -1; protected cycleEnd: 'close' | 'lock' | 'stovepipe' | 'ftf' = 'close';
  protected fireBuf = 0; protected actBuf: { k: 'reload' | 'rack' | 'check' | 'lock'; t: number } | null = null;
  protected slow = 1; protected since = 99; protected string = 0; protected strain = 0; protected clean = 0; protected holdOver = 0; protected hot = 0;
  protected rp = 0; protected rpv = 0; protected ry = 0; protected ryv = 0; protected climb = 0; protected climbY = 0;
  protected vp = [0, 0, 0]; protected vv = [0, 0, 0]; /** muzzle lag from turning, radians */ lagX = 0; lagY = 0; /** 0..1 off the ground */ air = 0; protected aimTime = 0; protected lastState = '';

  /** how the thing handles: seconds up to the sights and down again; drag of the muzzle in a turn; unsteadiness */ readonly feel = { up: 0.18, down: 0.16, lag: 1, sway: 1 };
  /** how a shot dies away: springs of muzzle and head (1/s, higher is quicker), seconds of the climb. Heavy guns come back slowly. */ readonly settle = { muzzle: 25, head: 17, climb: 0.17 };

  constructor(o: PistolOptions, rng: Rng = sharedRng) { this.rng = rng; this.reset(o); }

  reset(o: PistolOptions) {
    this.o = { ...o, mags: o.mags.slice() };
    this.magIn = o.mags.length ? o.mags[0] : null; this.pouch = o.mags.slice(1); this.hand = null;
    this.chamber = o.chambered ? 'live' : null; this.jam = null; this.locked = false; this.ftfStage = 0;
    this.wear = o.suppressor === 'worn' ? 0.55 : 0;
    this.action = null; this.slide = 0; this.hammer = 1; this.trigger = 0; this.ads = this.adsV = 0; this.lower = 0;
    this.cycle = -1; this.fireBuf = 0; this.actBuf = null; this.since = 99; this.slow = 1; this.lockOn = false; this.caught = 0; this.lastPop = false; this.string = 0; this.strain = 0; this.clean = 0; this.holdOver = 0; this.hot = 0;
    this.rp = this.rpv = this.ry = this.ryv = this.climb = this.climbY = this.lagX = this.lagY = this.air = this.motion = this.aimTime = 0;
    this.vp = [0, 0, 0]; this.vv = [0, 0, 0]; this.aimOffset.pitch = this.aimOffset.yaw = 0; this.viewPunch.pitch = this.viewPunch.yaw = this.viewPunch.roll = 0;
    this.shots = this.ejects = this.dropped = 0; this.clock = 0; this.events.length = 0; this.lastState = '';
  }

  /** Plain snapshot for checkpoints: everything but the random generator and undelivered events. */
  save(): unknown {
    const s: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(this)) if (k !== 'rng' && k !== 'events') s[k] = v;
    // Infinity (a magazine being looked at) survives structured cloning
    return structuredClone(s);
  }
  restore(s: unknown): void { Object.assign(this, structuredClone(s)); this.events.length = 0; this.lastState = ''; }

  /** What the gun is doing, or the condition it is in when nothing is happening to it. */
  get state(): PistolState {
    if (this.action) return this.action.kind;
    if (this.jam) return this.jam;
    if (this.locked) return 'empty';
    return this.chamber === 'live' ? 'ready' : this.chamber === 'case' ? 'spent' : 'dry';
  }
  /** Cartridges still on the man: chamber, gun, hand and pouch. */
  get roundsTotal() {
    return (this.chamber === 'live' || this.chamber === 'dud' ? 1 : 0) + (this.magIn ?? 0) + (this.hand ?? 0) + this.pouch.reduce((a, b) => a + b, 0);
  }
  get suppressed(): boolean { return this.o.suppressor === 'good' || this.o.suppressor === 'worn'; }
  get suppressor(): PistolOptions['suppressor'] { return this.o.suppressor; }
  /** 0..1 warmth of the barrel after recent fire, for smoke */ get heat() { return this.hot; }
  /** true when a trigger press would fire this instant */
  get canFire(): boolean { return this.chamber === 'live' && !this.jam && !this.locked && this.cycle < 0 && this.since >= MIN_SHOT && this.lower < 0.2 && (!this.action || this.action.t >= this.action.readyAt); }

  /** Force a malfunction (test page, scripted moments). */
  force(j: Jam) {
    if (this.action || this.locked) return;
    if (j !== 'dud' && (!this.magIn || this.lockOn)) return;
    if (this.chamber === 'case') this.chamber = null;
    if (j === 'ftf') { if (this.chamber !== 'live') { this.magIn!--; this.chamber = 'live'; } this.slide = REST.ftf; this.ftfStage = 0; }
    if (j === 'stovepipe') { if (this.chamber === 'live') this.magIn!++; this.chamber = 'case'; this.slide = REST.stovepipe; }
    if (j === 'dud') { if (this.chamber !== 'live') return; this.chamber = 'dud'; this.hammer = 0; }
    this.jam = j; this.clean = 0;
  }

  protected snd(name: string, gain?: number, delay?: number) { this.events.push({ type: 'sound', name, ...(gain !== undefined ? { gain } : {}), ...(delay !== undefined ? { delay } : {}) }); }

  step(dt: number, i: PistolInput, c: PistolContext) {
    this.clock += dt; this.since += dt;
    this.fireBuf = Math.max(0, this.fireBuf - dt);
    if (this.actBuf && (this.actBuf.t -= dt) <= 0) this.actBuf = null;

    if (i.reloadPressed) this.actBuf = { k: 'reload', t: ACT_BUFFER };
    else if (i.rackPressed) this.actBuf = { k: 'rack', t: ACT_BUFFER };
    else if (i.lockPressed) this.actBuf = { k: 'lock', t: ACT_BUFFER };
    else if (i.checkPressed) this.actBuf = { k: 'check', t: ACT_BUFFER };

    this.stepAction(dt, i);
    this.stepCycle(dt);
    if (i.firePressed) this.press();
    if (this.actBuf && !this.action && this.cycle < 0 && !c.busy) { const k = this.actBuf.k; this.actBuf = null; this.begin(k); }

    // gun down when hands are busy or a wall is in the way; the trigger brings it up
    if (this.fireBuf > 0 || i.firePressed) this.holdOver = 0.7; else this.holdOver = Math.max(0, this.holdOver - dt);
    const wall = this.holdOver > 0 || i.ads ? 0 : clamp01(c.wall ?? 0);
    const down = c.busy ? 1 : wall, was = this.lower;
    this.lower = toward(this.lower, down, dt / (down < this.lower ? 0.11 : 0.2));
    if (c.busy && was === 0 && down === 1) this.snd('gun_lower', 0.6);
    // it sounds when it is really on its way up: between two holds of a climb the hand is free for a single step, and it goes down again
    if (this.lower === 1) this.sunk = true; else if (this.sunk && !c.busy && down === 0 && this.lower < 0.6) { this.sunk = false; this.snd('gun_raise', 0.6); }

    this.trigger = toward(this.trigger, i.fireHeld || this.since < 0.05 ? 1 : 0, dt / (i.fireHeld ? 0.018 : 0.06));
    this.strain *= Math.exp(-dt / 1.3); this.hot *= Math.exp(-dt / 3.5);
    this.stepAim(dt, i, c);
    // last, so that at the moment of the event the bore is still where the player saw it
    if (this.fireBuf > 0 && this.canFire) this.fire(c);
    const s = this.state;
    if (s !== this.lastState) { this.lastState = s; this.events.push({ type: 'state', state: s }); }
  }

  protected press() {
    const a = this.action;
    if (a) {
      // second thoughts before the magazine has moved: come straight back up
      if ((a.kind === 'reload' || a.kind === 'magcheck') && a.done === 0 && a.t < T.magOut - 0.06 && this.chamber === 'live' && !this.jam) { this.action = null; this.fireBuf = 0.2; this.since = Math.min(this.since, MIN_SHOT - 0.09); return; }
      this.fireBuf = FIRE_BUFFER; return;
    }
    if (this.cycle >= 0) { this.fireBuf = FIRE_BUFFER; return; }
    if (this.jam || this.locked) { this.snd('gun_dry', 0.3); return; } // dead trigger
    if (this.chamber !== 'live') {
      // a fallen hammer gives no click: that silence is how you tell it from a dud
      if (this.hammer > 0.5) { this.hammer = 0; this.snd('gun_dry'); } else this.snd('gun_dry', 0.3);
      return;
    }
    this.fireBuf = this.lower >= 0.2 ? 0.2 : FIRE_BUFFER;
  }

  protected fire(c: PistolContext) {
    this.fireBuf = 0;
    if (this.action) this.action = null;
    const r = this.rng, gap = this.since;
    // Always the same number of draws a shot, so a seed replays exactly.
    const rBad = r.next(), rKind = r.next(), rDud = r.next(), n1 = r.next() * 2 - 1, n2 = r.next() * 2 - 1, n3 = r.next() * 2 - 1;
    this.string = gap < 0.42 ? this.string + 1 : 0;
    const odds = this.o.jams * (c.expert ? 1.35 : 1), free = this.clean >= 6;
    this.since = 0;
    if (free && rDud < odds * (0.0018 + 0.004 * c.cold)) { // firing pin falls, nothing happens
      this.chamber = 'dud'; this.jam = 'dud'; this.hammer = 0; this.clean = 0; this.snd('gun_dry'); return;
    }
    this.strain = Math.min(1.2, this.strain + 0.24 * clamp01(1 - (gap - MIN_SHOT) / 0.5) + 0.015);
    this.hot = Math.min(1, this.hot + 0.16);
    this.clean++; this.shots++; this.chamber = null; this.hammer = 0;

    let loud = this.o.suppressor === 'none' ? 75 : this.o.suppressor === 'ruined' ? 70 : 9 + 7 * smooth(clamp01(this.wear));
    const quiet = this.suppressed, pop = this.lastPop = quiet && gap > POP_AFTER;
    if (quiet) {
      if (pop) loud *= 1.25;
      if (this.lockOn) loud *= 0.5;
      this.snd(this.lockOn ? 'gun_supp_locked' : pop ? 'gun_supp_pop' : this.wear < 0.5 ? 'gun_supp' : 'gun_supp_worn', this.lockOn && pop ? 1.25 : undefined); this.wear = Math.min(1, this.wear + 1 / 42);
    } else { if (this.lockOn) loud *= 0.92; this.snd('gun_loud'); }
    this.events.push({ type: 'fire', loudness: loud });

    // what the slide will do
    this.cycle = 0; this.cycleEnd = 'close'; this.slow = 1 + 0.4 * c.cold;
    if (this.lockOn) { this.cycle = -1; this.chamber = 'case'; } // breech stays shut on the case
    else if (this.magIn === 0) this.cycleEnd = 'lock';
    else if (this.magIn && free) {
      const p = odds * (0.0025 + 0.05 * this.strain * this.strain + 0.012 * c.cold + 0.022 * c.dirt), contact = (c.wall ?? 0) > 0.85 ? 0.16 * odds : 0; // muzzle shoved back against something: out of battery
      if (rBad < p + contact) { this.cycleEnd = rBad >= p || rKind > 0.6 - 0.35 * c.cold ? 'ftf' : 'stovepipe'; this.clean = 0; }
    }

    // recoil: a sharp flip that settles, plus a slower climb that builds if you do not let it
    const a = this.ads, brace = (c.crouched ? 0.86 : 1) * (1 - 0.24 * a) * (this.suppressed || this.o.suppressor === 'ruined' ? 1 : 1.35) * (this.lockOn ? 0.88 : 1), k = Math.min(this.string, 6);
    const w = 25, up = (3.3 + 0.12 * k + 0.2 * n1) * brace * D, side = (PATTERN[Math.min(this.string, 40) % PATTERN.length] + 0.16 * n2 * (this.string ? 1 : 0.4)) * brace * D;
    this.rpv += up * w * Math.E; this.ryv += side * w * Math.E;
    this.climb += (0.34 + 0.07 * k) * brace * D; this.climbY += side * 0.4;
    this.vv[0] += (0.85 + 0.06 * k) * brace * D * 17 * Math.E; this.vv[1] += side * 0.35 * 17 * Math.E; this.vv[2] += (n3 * 0.45 + (this.string & 1 ? 0.3 : -0.3)) * D * 17 * Math.E;
  }

  /** A blow of its own on top of the springs (the shotgun's). */ protected struck(_dt: number) { /* none */ }
  /** 0..1: how far it is pushed back into the shoulder by such a blow; what of it stays for him to bring back, radians, taken by the game */ shove = 0; readonly drift = { pitch: 0, yaw: 0 };

  protected stepCycle(dt: number) {
    if (this.cycle < 0) return;
    const p = this.cycle; this.cycle += dt / this.slow; const t = this.cycle;
    if (p < CYC_BACK && t >= CYC_BACK) {
      this.hammer = 1;
      if (this.cycleEnd !== 'stovepipe') { this.ejects++; this.lastEjectLive = false; this.events.push({ type: 'eject', live: false }); }
    }
    const end = this.cycleEnd === 'lock' ? REST.locked : this.cycleEnd === 'stovepipe' ? REST.stovepipe : this.cycleEnd === 'ftf' ? REST.ftf : 0;
    this.slide = t < CYC_BACK ? t / CYC_BACK : t < CYC_HOLD ? 1 : 1 - (1 - end) * Math.min(1, (t - CYC_HOLD) / (CYC_END - CYC_HOLD) / (1 - end * 0.6));
    if (t < CYC_END) return;
    this.cycle = -1; this.slide = end;
    switch (this.cycleEnd) {
      case 'close': if (this.magIn) { this.magIn--; this.chamber = 'live'; } break;
      case 'lock': this.locked = true; this.snd('gun_slide_back', 0.35); break;
      case 'stovepipe': this.chamber = 'case'; this.jam = 'stovepipe'; this.snd('gun_jam'); break;
      case 'ftf': this.magIn!--; this.chamber = 'live'; this.jam = 'ftf'; this.ftfStage = 0; this.snd('gun_jam'); break;
    }
  }

  protected start(kind: ActionKind, readyAt: number, dur: number) { this.action = { kind, t: 0, dur, readyAt, backAt: Infinity, done: 0 }; }

  /** the hands want to know which of two pulls this is */
  protected pulls() { if (this.action?.kind === 'rack' && this.jam === 'ftf') this.action.pull = this.ftfStage ? 2 : 1; }

  protected bestSpare() { let b = -1; this.pouch.forEach((n, k) => { if (n > 0 && (b < 0 || n > this.pouch[b])) b = k; }); return b; }

  protected begin(k: 'reload' | 'rack' | 'check' | 'lock') {
    if (k === 'lock') { if (this.locked || this.jam) { this.snd('gun_dry', 0.2); return; } this.start('slidelock', T.lock.ready, T.lock.dur); return; }
    if (k === 'rack') { this.locked ? this.start('release', T.rel.ready, T.rel.dur) : this.start('rack', T.rack.ready, T.rack.dur); this.pulls(); if (this.action?.pull === 1) this.action.dur = T.rack.again; this.snd('cloth', 0.35); return; }
    if (k === 'check') { this.start('presscheck', T.press.ready, T.press.dur); this.snd('cloth', 0.3); return; }
    const spare = this.bestSpare();
    if (this.magIn === null && spare < 0) return;
    if (this.locked && !this.magIn && spare >= 0) { this.start('reloadEmpty', T.emp.ready, T.emp.dur); this.snd('cloth', 0.6); return; }
    // Same first movement for a swap and for a look at the witness holes: the key's release decides.
    this.start('reload', T.tac.ready, T.tac.dur); this.snd('cloth', 0.6);
  }

  protected stepAction(dt: number, i: PistolInput) {
    const a = this.action; if (!a) return;
    const p = a.t; a.t += dt; const t = a.t, at = (x: number) => p < x && t >= x;
    switch (a.kind) {
      case 'reload': {
        if (at(T.hold)) {
          const b = this.bestSpare();
          if (this.magIn !== null && (i.reloadHeld || b < 0 || this.pouch[b] <= this.magIn)) { a.kind = 'magcheck'; a.readyAt = a.dur = Infinity; break; }
        }
        if (at(T.magOut)) { a.done = 1; if (this.magIn !== null) { this.hand = this.magIn; this.magIn = null; this.snd('gun_mag_out'); } }
        if (at(T.tac.stow)) { if (this.hand) this.pouch.push(this.hand); this.hand = null; this.snd('cloth', 0.8); }
        if (at(T.tac.fresh)) this.takeSpare();
        if (at(T.tac.magIn)) this.seat();
        break;
      }
      case 'reloadEmpty':
        if (at(T.emp.drop)) { a.done = 1; this.magIn = null; this.dropped++; this.snd('gun_mag_out'); this.snd('gun_mag_drop', 0.8, 0.46); }
        if (at(T.emp.fresh)) { this.takeSpare(); this.snd('cloth', 0.8); }
        if (at(T.emp.magIn)) this.seat();
        if (at(T.emp.slide)) this.closeSlide();
        break;
      case 'magcheck':
        if (at(T.magOut)) { a.done = 1; if (this.magIn !== null) { this.hand = this.magIn; this.magIn = null; this.snd('gun_mag_out'); } }
        if (a.backAt === Infinity && t >= T.chk.minBack && !i.reloadHeld) { a.backAt = t; a.readyAt = t + T.chk.back + 0.08; a.dur = t + T.chk.back + T.chk.tail; }
        if (a.backAt < Infinity && at(a.backAt + T.chk.back)) this.seat();
        break;
      case 'rack':
        if (at(T.rack.grab)) this.snd('gun_slide_back');
        if (at(T.rack.back)) this.slideBack();
        if (at(T.rack.rel)) this.closeSlide();
        break;
      case 'slidelock': if (at(T.lock.flip)) { this.lockOn = !this.lockOn; this.snd('gun_slide_lock'); } break;
      case 'release': if (at(T.rel.hit)) this.closeSlide(); break;
      case 'presscheck':
        if (at(T.press.grab)) this.snd('gun_presscheck');
        break;
    }
    this.slide = this.actionSlide(a);
    if (t >= a.dur) {
      this.action = null;
      // a fresh magazine under an empty chamber: load it, as anyone would
      if (a.kind === 'reload' && !this.chamber && !this.jam && !this.locked && this.magIn) this.begin('rack');
      else if (a.kind === 'rack' && this.jam) this.begin('rack'); // a round hung up on the ramp takes two pulls: one press of the key does both
    }
  }

  protected restSlide() { return this.locked ? REST.locked : this.jam === 'stovepipe' ? REST.stovepipe : this.jam === 'ftf' ? REST.ftf - this.ftfStage * 0.08 : 0; }
  protected actionSlide(a: Action) {
    const t = a.t, r = this.restSlide();
    if (a.kind === 'rack') {
      if (t < T.rack.grab) return r;
      if (t < T.rack.rel) return r + (1 - r) * smooth(clamp01((t - T.rack.grab) / (T.rack.back - T.rack.grab)));
      return r + (1 - r) * clamp01(1 - (t - T.rack.rel) / 0.05);
    }
    if (a.kind === 'release') { return t < T.rel.hit ? r : r + (REST.locked - r) * clamp01(1 - (t - T.rel.hit) / 0.05); }
    if (a.kind === 'reloadEmpty') { return t < T.emp.slide ? REST.locked : r + (REST.locked - r) * clamp01(1 - (t - T.emp.slide) / 0.05); }
    if (a.kind === 'presscheck' && r === 0) return REST.press * smooth(clamp01((t - T.press.grab) / (T.press.open - T.press.grab))) * (1 - smooth(clamp01((t - T.press.close) / 0.07)));
    return r;
  }

  protected takeSpare() { const b = this.bestSpare(); if (b >= 0) { this.hand = this.pouch.splice(b, 1)[0]; } }
  protected seat() { if (this.hand !== null) { this.magIn = this.hand; this.hand = null; this.snd('gun_mag_in'); } this.pouch = this.pouch.filter((n) => n > 0); }

  /** Slide pulled fully to the rear by hand: whatever is in the chamber comes out. */
  protected slideBack() {
    this.hammer = 1; this.locked = false;
    if (this.jam === 'ftf' && this.ftfStage === 0) { this.ftfStage = 1; return; } // still hung up; again
    if (this.chamber === 'case' && !this.jam) { this.chamber = null; this.caught++; this.snd('cloth', 0.3); } // drawn out into the palm
    else if (this.chamber) { const live = this.chamber !== 'case'; this.chamber = null; this.ejects++; this.lastEjectLive = live; this.events.push({ type: 'eject', live }); }
    this.jam = null; this.ftfStage = 0;
  }
  protected closeSlide() {
    if (this.jam) { this.snd('gun_jam', 0.8); return; }
    if (this.magIn === 0) { if (!this.locked) this.snd('gun_slide_back', 0.4); else this.snd('gun_dry', 0.3); this.locked = true; return; } // the follower holds it open
    this.locked = false; this.snd('gun_slide_fwd');
    if (this.magIn) { this.magIn--; this.chamber = 'live'; }
  }

  protected stepAim(dt: number, i: PistolInput, c: PistolContext) {
    const want = i.ads && !c.busy && (!this.action || this.action.t > this.action.readyAt) ? 1 : 0;
    { // speed up, then brake to arrive exactly on the sights; changing his mind half way costs no jerk
      const A = 4 / (want ? this.feel.up : this.feel.down) ** 2, d = want - this.ads, dir = Math.sign(d) || -Math.sign(this.adsV);
      if (Math.abs(d) < 0.004 && Math.abs(this.adsV) < 1.6) { this.ads = want; this.adsV = 0; } else {
        this.adsV += (this.adsV * dir > 0 && this.adsV ** 2 >= 2 * A * Math.abs(d) ? -dir : dir) * A * dt; this.ads = clamp01(this.ads + this.adsV * dt);
      }
    }
    const a = this.ads;

    // feet
    const sp = c.grounded ? c.speed : 0;
    this.motion += (clamp01(sp / 4.6) - this.motion) * (1 - Math.exp(-dt / (sp > 0.2 ? 0.09 : 0.12)));
    if (sp > 0.15) this.footPhase += dt * Math.PI * (c.crouched ? 1.25 + sp * 0.42 : 1.15 + sp * 0.36);
    this.air += ((c.grounded ? 0 : 1) - this.air) * (1 - Math.exp(-dt / (c.grounded ? 0.16 : 0.05)));

    // fast turns drag the muzzle behind
    const lim = (1.7 - 1.25 * a) * this.feel.lag * D;
    this.lagX = clampAbs((this.lagX - c.lookDX * (0.11 - 0.08 * a) * this.feel.lag) * Math.exp(-dt / 0.06), lim);
    this.lagY = clampAbs((this.lagY - c.lookDY * (0.09 - 0.065 * a) * this.feel.lag) * Math.exp(-dt / 0.06), lim * 0.8);

    // breath and hands
    this.aimTime = want ? this.aimTime + dt : 0;
    const still = (1 - this.motion) * (1 - this.air), t = this.clock, tired = 1 + 0.6 * clamp01((this.aimTime - 5) / 6);
    const calm = (c.crouched ? 0.62 : 1) * (1 + 0.15 * +c.expert) * tired * this.feel.sway;
    const amp = (0.34 * (1 - a) + 0.045 * a) * calm * D;
    let p = amp * (0.75 * Math.sin(t * 1.55) + 0.3 * Math.sin(t * 2.93 + 1.1)), y = amp * (0.6 * Math.sin(t * 0.83 + 0.6) + 0.35 * Math.sin(t * 2.21 + 2.4));
    const shiver = c.cold * (0.035 + 0.03 * (1 - a)) * D * (0.6 + 0.4 * Math.sin(t * 0.7));
    p += shiver * Math.sin(t * 43); y += shiver * Math.sin(t * 37 + 1);
    // stepping
    const m = this.motion * (c.crouched ? 0.7 : 1) * (0.95 * (1 - a) + 0.42 * a) * D, f = this.footPhase;
    p += m * (0.62 * Math.sin(f * 2 + 0.5) + 0.2 * Math.sin(f * 3.1)); y += m * (0.95 * Math.sin(f) + 0.2 * Math.sin(f * 2.3 + 1));
    const w = this.air * (1.5 * (1 - a) + 0.9 * a) * D;
    p += w * (0.6 + Math.sin(t * 7.3) * 0.5); y += w * Math.sin(t * 5.1 + 0.4) * 0.8;
    void still;

    // recoil springs, critically damped (exact step, so the frame rate does not matter)
    [this.rp, this.rpv] = spring(this.rp, this.rpv, this.settle.muzzle, dt); [this.ry, this.ryv] = spring(this.ry, this.ryv, this.settle.muzzle, dt);
    const rec = Math.exp(-dt / (this.since < 0.12 ? 1.2 : this.settle.climb)); this.climb *= rec; this.climbY *= rec;
    for (let k = 0; k < 3; k++) [this.vp[k], this.vv[k]] = spring(this.vp[k], this.vv[k], this.settle.head, dt);
    this.viewPunch.pitch = this.vp[0]; this.viewPunch.yaw = this.vp[1]; this.viewPunch.roll = this.vp[2];

    this.aimOffset.pitch = p + this.lagY + this.rp + this.climb;
    this.aimOffset.yaw = y + this.lagX + this.ry + this.climbY; this.struck(dt);
  }
}

export function spring(x: number, v: number, w: number, dt: number): [number, number] {
  const e = Math.exp(-w * dt), k = v + w * x; return [(x + k * dt) * e, (v - k * w * dt) * e];
}
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const clampAbs = (x: number, m: number) => Math.max(-m, Math.min(m, x));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const toward = (x: number, to: number, d: number) => (x < to ? Math.min(to, x + d) : Math.max(to, x - d));
