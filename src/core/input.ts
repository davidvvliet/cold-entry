/** Keyboard, mouse and gamepad. Look deltas are consumed per rendered frame; presses are latched until the simulation reads them. */
import { actionOf, loadKeys, ownKeys, type Action } from './keys';
export type { Action };
/** Outside full screen a page cannot keep Ctrl+W on Windows and Linux: crouching forward would close the tab. */
export const MAC = /Mac|iP(hone|ad)/.test(navigator.platform);
export const settings = { full: !MAC, /** in the units of Counter-Strike: 0.022 degrees for each count of the mouse, times this */ sens: 1.75, unit: 'cs', invert: false, look: 'ps2' as 'ps1' | 'ps2' | 'crisp', volume: 0.9, music: 1, fov: 72, brightness: 1, picture: 'classic' as 'classic' | 'real', quality: 'high' as 'high' | 'medium' | 'low', /** the step above high; kept beside `quality`, so that settings of either age work in games of either age */ ultra: 'auto' as 'auto' | 'on' | 'off', dot: true, toggleAds: false, toggleCrouch: true, bob: 1, level: 'hard' as 'normal' | 'hard' | 'expert' };
try { const o = JSON.parse(localStorage.getItem('ce.settings') ?? '{}'); loadKeys(o.keys); delete o.keys; if (o.unit !== 'cs') delete o.sens; /* kept from before the change of units */ Object.assign(settings, o); if ((settings.quality as string) === 'ultra') { settings.quality = 'high'; settings.ultra = 'on'; } } catch { /* fresh */ }
export const saveSettings = () => { try { localStorage.setItem('ce.settings', JSON.stringify({ ...settings, keys: ownKeys() })); } catch { /* private mode */ } };

/** What to draw the realistic picture in. A Mac never takes ultra by itself. */
export const wish = () => settings.quality !== 'high' || settings.ultra === 'off' ? settings.quality : settings.ultra === 'on' ? 'ultra' as const : MAC ? 'high' as const : 'auto' as const;
/** The next step in the settings page: (auto,) ultra, high, medium, low. */
export const nextStep = () => { const l = MAC ? ['high', 'medium', 'low', 'ultra'] : ['auto', 'ultra', 'high', 'medium', 'low'], to = l[(l.indexOf(wish()) + 1) % l.length]; settings.quality = to === 'medium' || to === 'low' ? to : 'high'; settings.ultra = to === 'ultra' ? 'on' : to === 'high' && !MAC ? 'off' : 'auto'; };

export class Input {
  held = new Set<Action>(); private pressed = new Set<Action>(); private codes = new Set<string>();
  dx = 0; dy = 0; locked = false; /** any key or button went down, whatever it is for: ends the last look */ struck = false; crouchOn = false; pad = { x: 0, y: 0, lx: 0, ly: 0 }; onUnlock: () => void = () => {}; onPause: () => void = () => {};
  /** scripted control for automated playtests */ script: { f: number; s: number } | null = null;
  constructor(private el: HTMLElement) {
    /** A key or mouse button goes down or up. True when it means something. */
    const on = (code: string, down: boolean): boolean => {
      const a = actionOf(code); if (down) this.codes.add(code); else this.codes.delete(code); if (!a) return false;
      if (a === 'crouch') { if (down) this.crouchOn = !this.crouchOn; return true; } if (a === 'pause') { if (down) this.onPause(); return true; }
      if (a === 'ads' && settings.toggleAds) { if (down) { if (this.held.has('ads')) this.held.delete('ads'); else { this.press('ads'); this.held.add('ads'); } } return true; }
      if (down) { if (!this.held.has(a)) this.press(a); this.held.add(a); } else if (![...this.codes].some((c) => actionOf(c) === a)) this.held.delete(a); return true;
    };
    addEventListener('keydown', (e) => { if (!this.locked || e.metaKey) return; if (e.code === 'Escape') { this.onPause(); return; } if (actionOf(e.code)) e.preventDefault(); if (!e.repeat) { this.struck = true; on(e.code, true); } });
    addEventListener('keyup', (e) => { on(e.code, false); });
    addEventListener('mousedown', (e) => { if (e.button > 2) e.preventDefault(); if (this.locked) { this.struck = true; on('Mouse' + e.button, true); } });
    addEventListener('mouseup', (e) => { if (e.button > 2) e.preventDefault(); on('Mouse' + e.button, false); });
    /* the buttons at the side would turn the browser's pages */ for (const t of ['auxclick', 'pointerdown', 'pointerup']) addEventListener(t, (e) => { if ((e as MouseEvent).button > 2) e.preventDefault(); });
    /* one turn of the wheel or one stroke on a touchpad is one press, however long it runs on */ let rolled = -1e9; addEventListener('wheel', (e) => { if (!this.locked) return; e.preventDefault(); const t = performance.now(), fresh = t - rolled > 140; rolled = t; if (!fresh || Math.abs(e.deltaY) < 1) return; const c = e.deltaY < 0 ? 'WheelUp' : 'WheelDown'; on(c, true); on(c, false); }, { passive: false });
    addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('mousemove', (e) => { if (!this.locked) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; this.dx += e.movementX; this.dy += e.movementY; });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === this.el; if (was && !this.locked) { this.clear(); this.onUnlock(); } });
    addEventListener('blur', () => this.clear());
  }
  clear() { this.held.clear(); this.pressed.clear(); this.codes.clear(); this.dx = this.dy = 0; }
  async lock() { try { await (this.el as HTMLElement & { requestPointerLock(o?: object): Promise<void> }).requestPointerLock({ unadjustedMovement: true }); } catch { try { await this.el.requestPointerLock(); } catch { /* user must click again */ } } }
  press(a: Action) { this.pressed.add(a); }
  take(a: Action) { const h = this.pressed.has(a); this.pressed.delete(a); return h; }
  peek(a: Action) { return this.pressed.has(a); }
  get crouch() { return this.crouchOn || this.held.has('duck'); }
  /** Which way he leans, -1 left to 1 right: the buttons at the side, or the one key together with left and right. */
  get lean(): number { const h = (a: Action) => +this.held.has(a); return Math.sign(h('leanR') - h('leanL') + h('lean') * (h('right') - h('left'))); }
  private leaned = new Set<Action>();
  axis(): { f: number; s: number } { if (this.script) return this.script; /* he stands while he leans with the key, and a side key that is still down afterwards does not walk him out of his corner: it has to be pressed again */ for (const a of ['left', 'right'] as Action[]) if (!this.held.has(a)) this.leaned.delete(a); else if (this.held.has('lean')) this.leaned.add(a);
    if (this.held.has('lean')) return { f: 0, s: 0 }; const h = (a: Action) => +(this.held.has(a) && !this.leaned.has(a)); let f = h('forward') - h('back') - this.pad.y, s = h('right') - h('left') + this.pad.x; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } return { f, s }; }
  private pb: boolean[] = [];
  pollPad(dt: number) {
    const p = navigator.getGamepads?.().find((g) => g && g.mapping === 'standard'); if (!p) { this.pad.x = this.pad.y = 0; return; }
    const dz = (x: number) => (Math.abs(x) < 0.14 ? 0 : (Math.abs(x) - 0.14) / 0.86 * Math.sign(x)); this.pad.x = dz(p.axes[0]); this.pad.y = dz(p.axes[1]);
    const c = (x: number) => dz(x) * Math.abs(dz(x)) * 2455 * dt; this.dx += c(p.axes[2]); this.dy += c(p.axes[3]) * 0.75;
    const map: [number, Action][] = [[7, 'fire'], [6, 'ads'], [2, 'reload'], [3, 'rack'], [0, 'jump'], [4, 'leanL'], [5, 'leanR'], [11, 'takedown'], [12, 'check'], [13, 'throw'], [8, 'notebook'], [10, 'walk']];
    for (const [i, a] of map) { const d = !!p.buttons[i]?.pressed; if (d && !this.pb[i]) { this.struck = true; this.press(a); } if (d) this.held.add(a); else if (this.pb[i]) this.held.delete(a); this.pb[i] = d; }
    const u = !!p.buttons[14]?.pressed || !!p.buttons[15]?.pressed; if (u && !this.pb[14]) this.press('use'); this.pb[14] = u;
    const cr = !!p.buttons[1]?.pressed; if (cr && !this.pb[1]) this.crouchOn = !this.crouchOn; this.pb[1] = cr;
    const st = !!p.buttons[9]?.pressed; if (st && !this.pb[9]) this.onPause(); this.pb[9] = st;
  }
}
