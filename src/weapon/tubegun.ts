import { GUN } from './guns';
import { HOLD, LongGun, type GunLoad } from './longgun';
import { clamp01, type PistolInput } from './pistol';
import type { Rng } from '../core/rng';

/**
 * A shotgun with a tube under its barrel. `magIn` is what is in the tube, `pouch` the loose cartridges in his pocket (one number), `hand` the one in his fingers.
 * Everything else, aim, bolt, jams, chamber check, is the other long guns' (longgun.ts).
 */
/** Seconds. From below: the gun turned over and the hand to the pocket, then again and again a cartridge fetched, set against the gate, pushed home. */
export const FEED = {
  /** the hand is at the pocket */ start: 0.42, /** one cartridge after the other */ each: 0.86, /** within one: out of the pocket, its nose at the gate, home, thumb out again */ take: 0.1, nose: 0.46, home: 0.66, off: 0.74, /** back to the fore-end */ end: 0.46,
  /** empty: cartridge in his fingers, over the port, let fall into it, on the handle, bolt let go, hand away */ port: { take: 0.42, over: 0.86, drop: 1.0, grab: 1.24, rel: 1.4, ready: 1.52, dur: 1.86 },
  /** called back: he can fire again */ quit: { ready: 0.24, bare: 0.12, dur: 0.42 },
};
export class TubeGun extends LongGun {
  get tube() { return GUN[this.name].rounds; }
  get loose() { return this.pouch[0] ?? 0; }
  override get suppressed() { return true; }
  override load(l: GunLoad) { super.load({ ...l, spare: [l.spare.reduce((a, b) => a + b, 0)] }); this.magIn = Math.min(this.tube, l.mag ?? 0); if (!l.chambered && !this.magIn) { this.locked = true; this.slide = this.handle = 1; } }
  override unload(): GunLoad { return { name: this.name, mag: this.magIn ?? 0, spare: [this.loose + (this.hand ?? 0)].filter(Boolean), chambered: this.chamber === 'live' }; }
  private fetch() { if (this.hand || !this.loose) return; this.pouch = [this.loose - 1].filter(Boolean); this.hand = 1; }
  private pocket() { if (this.hand) this.pouch = [this.loose + 1]; this.hand = null; }
  private call(bare: boolean) { this.pocket(); this.start('quit', bare ? FEED.quit.bare : FEED.quit.ready, FEED.quit.dur); this.fireBuf = 0.4; this.snd('cloth', 0.5); }

  protected override press() {
    const a = this.action; if (a?.kind === 'port' && a.t >= FEED.port.drop) { this.fireBuf = 1; return; } // it lies in the port already: he closes the bolt on it and fires
    if (a?.kind === 'port') { this.pocket(); this.snd('gun_dry', 0.15); this.start('quit', FEED.quit.ready, FEED.quit.dur); return; }
    if (a?.kind === 'feed' || a?.kind === 'magcheck') { if (this.charged) this.call(!this.hand); return; } // the shot goes first: what is in his fingers goes back into the pocket, the hand back to the wood
    super.press();
  }
  protected override begin(k: 'reload' | 'rack' | 'check' | 'lock') {
    if (k !== 'reload') { super.begin(k); return; } this.pulling = false; this.fireBuf = 0; this.snd('cloth', 0.7);
    if (this.locked && this.loose && !this.magIn) this.start('port', Infinity, FEED.port.dur); else this.start('feed', Infinity, Infinity);
  }
  protected override stepAction(dt: number, i: PistolInput) {
    const a = this.action; if (!a || !['feed', 'port', 'quit', 'magcheck'].includes(a.kind)) { super.stepAction(dt, i); return; } const p = a.t; a.t += dt; const t = a.t, at = (x: number) => p < x && t >= x, T = this.w.t;
    switch (a.kind) {
      case 'feed': {
        // held, or nothing to put in: he only feels how full it is
        if (at(HOLD) && (i.reloadHeld || !this.loose || (this.magIn ?? 0) >= this.tube)) { a.kind = 'magcheck'; break; }
        if (a.backAt < Infinity) { if (t >= a.dur) { this.action = null; if (!this.charged && !this.jam && !this.locked && this.magIn) super.begin('rack'); } break; }
        if (t > HOLD + 0.1 && this.actBuf?.k === 'reload') { this.actBuf = null; a.pull = 1; } // the key again: enough after this one
        const s = FEED.start + a.done * FEED.each; if (at(s + FEED.take)) { this.fetch(); this.snd('ferrant_take', 0.8); } if (at(s + FEED.nose)) this.snd('ferrant_nose', 0.8);
        if (at(s + FEED.home)) { if (this.hand) { this.hand = null; this.magIn = (this.magIn ?? 0) + 1; } this.snd('ferrant_shell'); }
        if (at(s + FEED.off)) { a.done++; if (!this.loose || this.magIn! >= this.tube || a.pull) { a.backAt = t; a.readyAt = t + FEED.end * 0.55; a.dur = t + FEED.end; } }
        break;
      }
      case 'magcheck': if (at(T.tac.out + 0.2)) this.snd('ferrant_gate', 0.6); if (a.backAt === Infinity && t >= T.chk.minBack && !i.reloadHeld) { a.backAt = t; a.readyAt = t + 0.3; a.dur = t + T.chk.back + T.chk.tail; this.snd('ferrant_gate', 0.4); } else if (a.backAt < Infinity && t >= a.dur) this.action = null; break;
      case 'port': {
        const q = FEED.port; if (at(q.take)) { this.fetch(); this.snd('ferrant_take', 0.8); } if (at(q.drop)) { this.hand = null; this.chamber = 'live'; this.hammer = 1; this.snd('ferrant_drop', 0.9); } if (at(q.grab)) this.snd('ferrant_grab', 0.6);
        if (at(q.rel)) { this.locked = false; a.done = 1; a.readyAt = q.ready; this.snd('ferrant_close'); } this.slide = this.handle = t < q.rel ? 1 : clamp01(1 - (t - q.rel) / 0.05);
        if (t >= a.dur) { this.action = null; if (this.loose && this.fireBuf <= 0) { this.start('feed', Infinity, Infinity); this.action!.t = this.action!.since = HOLD + 0.001; } } return; // and on from below, until he has enough
      }
      case 'quit': if (t >= a.dur) this.action = null; break;
    }
    this.slide = this.handle = this.rest();
  }
  /** Bolt let go of on a cartridge: heavier than a small gun's. */
  protected override letGo() { const e = this.events, n = e.length; super.letGo(); for (const q of e.slice(n)) if (q.type === 'sound' && q.name === 'gun_slide_fwd') q.name = 'ferrant_close'; }
}
/** Whatever long gun this is, as a machine. */
export const longGun = (l: GunLoad, jams: number, rng?: Rng): LongGun => (l.name === 'ferrant' ? new TubeGun(l, jams, rng) : new LongGun(l, jams, rng));
