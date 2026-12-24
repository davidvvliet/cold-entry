// The score. Three looping stems of unequal length (so they never line up twice) are faded by one tension value,
// plus one-shot cues. Rule: if you notice the music, it is too loud. At rest there is only room tone and a breath of sub.
import { audio } from './audio';
import type { Handle } from './audio';

/** Level of each stem against tension 0..1. */
const STEMS: { name: string; curve: (x: number) => number }[] = [
  { name: 'music_bed_low', curve: x => .28 + .72 * Math.min(1, x * 1.6) },
  { name: 'music_bed_mid', curve: x => smooth(.18, .75, x) },
  { name: 'music_bed_high', curve: x => smooth(.58, 1, x) },
];
function smooth(a: number, b: number, x: number): number { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

class Music {
  private want = 0;
  private now = 0;
  private lastT = -1;
  private stems: ({ h: Handle; g: number } | null)[] = [null, null, null];
  private menuH: Handle | null = null;
  private cue: Handle | null = null;
  private hold = 0;
  private lastSting = -99;
  private quiet = false;

  /** Call every frame. Tension rises in about a second and drains over about nine: dread should linger. */
  setTension(x: number): void {
    this.want = Math.min(1, Math.max(0, x || 0));
    if (!audio.ctx || this.menuH) return;
    const t = audio.ctx.currentTime, dt = this.lastT < 0 ? 0 : Math.min(.25, t - this.lastT); this.lastT = t;
    if (dt === 0 && this.stems[0]) return;
    this.now += (this.want - this.now) * (1 - Math.exp(-dt / (this.want > this.now ? .45 : 4)));
    // After a sting or an ending the beds stay out of the way; once the ending cue is over they may return (a restart).
    if (this.quiet && (!this.cue || this.cue.ended)) this.quiet = false;
    const duck = this.quiet ? 0 : t < this.hold ? .25 : 1;
    STEMS.forEach((s, i) => {
      const g = s.curve(this.now) * duck, cur = this.stems[i];
      if (g < .004) { if (cur) { cur.h.stop(2.5); this.stems[i] = null; } return; }
      if (!cur || cur.h.ended) { this.stems[i] = { h: audio.play(s.name, { gain: g, fadeIn: 3 }), g }; return; }
      if (Math.abs(cur.g - g) > .012 || (g < .02 && cur.g !== g)) { cur.h.setGain(g, .35); cur.g = g; }
    });
  }

  /** 'spotted': cold and thin, someone has seen something. 'alarm': the floor drops out. */
  sting(kind: 'spotted' | 'alarm'): void {
    const t = audio.ctx?.currentTime ?? 0;
    if (kind === 'spotted' && t - this.lastSting < 6) return; // it only works if it is rare
    this.lastSting = t; this.hold = t + (kind === 'alarm' ? 2.6 : 1.2);
    this.cue?.stop(.4); this.cue = audio.play(kind === 'alarm' ? 'music_alarm' : 'music_spotted');
  }
  menu(on: boolean): void {
    if (on) { if (!this.menuH || this.menuH.ended) { this.stopStems(2); this.quiet = false; this.menuH = audio.play('music_menu', { fadeIn: 4 }); if (this.menuH.ended) this.menuH = null; } }
    else { this.menuH?.stop(2.5); this.menuH = null; this.now = this.want; this.quiet = false; this.cue?.stop(1.5); this.cue = null; }
  }
  complete(): void { this.end('music_complete'); }
  failed(): void { this.end('music_failed'); }
  /** Silence everything and forget the last mission: call on restart. */
  reset(): void { this.stopStems(.6); this.cue?.stop(.6); this.cue = null; this.now = this.want = 0; this.quiet = false; this.hold = 0; this.lastSting = -99; }

  private end(name: string): void { this.cue?.stop(.6); this.stopStems(1.8); this.quiet = true; this.cue = audio.play(name); }
  private stopStems(fade: number): void { this.stems.forEach((s, i) => { s?.h.stop(fade); this.stems[i] = null; }); }
}
export const music = new Music();
