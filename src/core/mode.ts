import { again } from './again';
import type * as THREE from 'three';
import type { Pipeline } from './pipeline';

export type PictureMode = 'classic' | 'real';
/** 'ultra' draws every pixel of the screen: for a strong graphics card of its own */
export type Quality = 'ultra' | 'high' | 'medium' | 'low';
/** auto: high, and ultra by itself while the machine is seen to have the room */ export type Wish = Quality | 'auto';

/** The realistic picture, as the rest of the game sees it. The code behind it (src/core/hd) is only fetched when asked for. */
export interface RealView {
  readonly canvas: HTMLCanvasElement;
  /** Fetch what this scene needs and compile its shaders. */
  prepare(world: THREE.Scene, view: THREE.Scene | undefined, progress: (f: number, what: string) => void): Promise<void>;
  /** Is this scene prepared? */
  knows(world: THREE.Scene): boolean;
  render(world: THREE.Scene, cam: THREE.Camera, view?: THREE.Scene, viewCam?: THREE.Camera): void;
  resize(w: number, h: number, dpr: number): void;
  setQuality(q: Wish): void; /** the step drawn now */ readonly quality: Quality;
  /** The classic picture is drawn from here on. */
  hidden(): void;
  /** A jump in time or place: forget earlier frames. */
  cut(): void;
}

/**
 * Switches between the two pictures. The game underneath is never told: only `Pipeline.render` looks at the mode.
 * While the screen is dark for a switch, `hold` asks the frame loop to pass no time, so nobody is shot in the dark.
 */
export class ModeSwitch {
  hold = false; progress = 0; what = ''; error = ''; busy = false; private want: PictureMode = 'classic'; private run: Promise<void> | null = null;
  scenes: () => { world: THREE.Scene; view?: THREE.Scene } | null = () => null;
  /** Draws the first pictures from where he stands, while the screen is still dark. */ first: () => Promise<void> = async () => {};
  constructor(private pipe: Pipeline) {}
  get mode() { return this.pipe.mode; }
  /** Resolves when the picture asked for is on screen, or `error` says why it cannot be. */
  set(m: PictureMode, quality: Wish = 'high'): Promise<void> { this.want = m; this.quality = quality; return this.run ??= this.go().finally(() => { this.run = null; }); }
  quality: Wish = 'high';
  private async go() {
    const p = this.pipe; this.error = '';
    while (p.mode !== this.want) {
      const to = this.want; this.busy = this.hold = true; this.progress = 0; this.what = '';
      try {
        await this.fade(0);
        if (to === 'real') {
          if (!p.real) { this.what = 'the realistic picture'; const { createRealView } = await again(/./, () => import('./hd/index')); p.real = await createRealView(p, (f, w) => { this.progress = f * 0.3; this.what = w; }); }
          p.real.setQuality(this.quality); const s = this.scenes(); if (s) await p.real.prepare(s.world, s.view, (f, w) => { this.progress = 0.3 + f * 0.7; this.what = w; }); p.real.cut();
        }
        p.setMode(to); if (to === 'real') await this.first();
      } catch (e) { this.fail(e); }
      this.busy = false; await this.fade(1); this.hold = false;
    }
  }
  /** Get the scene of a mission that is still loading ready, behind the loading screen. */
  async ready(world: THREE.Scene, view: THREE.Scene | undefined, progress: (f: number, what: string) => void) {
    if (this.pipe.mode !== 'real' || !this.pipe.real) return; this.error = '';
    try { await this.pipe.real.prepare(world, view, progress); this.pipe.real.cut(); } catch (e) { this.fail(e); }
  }
  private fail(e: unknown) {
    if (e instanceof NotReady) { this.error = e.message; this.pipe.setMode('real'); return; } // only this mission: the wish for realistic stands
    console.warn('realistic picture:', e); this.error = e instanceof Unsupported ? e.message : 'The realistic picture could not start: ' + String((e as Error)?.message ?? e); this.want = 'classic'; this.pipe.setMode('classic'); }
  private fade(to: number) {
    if (this.instant) { this.pipe.modeFade = to; return Promise.resolve(); }
    return new Promise<void>((res) => { const from = this.pipe.modeFade, t0 = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - t0) / 140); this.pipe.modeFade = from + (to - from) * k; if (k < 1) setTimeout(f, 8); else res(); }; f(); });
  }
  /** automated tests switch without the fade */ instant = false;
}
/** Thrown with a plain sentence for the player when this machine cannot show the realistic picture. */
export class Unsupported extends Error {}
/** Only this mission has no realistic version yet. */
export class NotReady extends Unsupported {}
