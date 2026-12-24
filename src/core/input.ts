/** Keyboard, mouse and gamepad. Look deltas are consumed per rendered frame; presses are latched until the simulation reads them. */
export type Action = 'fire' | 'ads' | 'reload' | 'rack' | 'check' | 'lock' | 'use' | 'takedown' | 'throw' | 'jump' | 'crouch' | 'walk' | 'leanL' | 'leanR' | 'notebook' | 'pause';
const KEYS: Record<string, Action> = {
  KeyR: 'reload', KeyX: 'rack', KeyT: 'check', KeyB: 'lock', KeyF: 'use', KeyV: 'takedown', KeyG: 'throw', Space: 'jump', KeyC: 'crouch', ControlLeft: 'crouch', ShiftLeft: 'walk', ShiftRight: 'walk',
  KeyQ: 'leanL', KeyE: 'leanR', Tab: 'notebook', Escape: 'pause', KeyP: 'pause',
};
export const settings = { sens: 1, invert: false, look: 'ps2' as 'ps1' | 'ps2' | 'crisp', volume: 0.9, fov: 72, brightness: 1, picture: 'classic' as 'classic' | 'real', quality: 'high' as 'high' | 'medium' | 'low', dot: true, toggleAds: false, toggleCrouch: true, bob: 1 };
try { Object.assign(settings, JSON.parse(localStorage.getItem('ce.settings') ?? '{}')); } catch { /* fresh */ }
export const saveSettings = () => { try { localStorage.setItem('ce.settings', JSON.stringify(settings)); } catch { /* private mode */ } };

export class Input {
  held = new Set<Action>(); private pressed = new Set<Action>(); private mv = { f: false, b: false, l: false, r: false };
  dx = 0; dy = 0; locked = false; crouchOn = false; pad = { x: 0, y: 0, lx: 0, ly: 0 }; onUnlock: () => void = () => {}; onPause: () => void = () => {};
  /** scripted control for automated playtests */ script: { f: number; s: number } | null = null;
  constructor(private el: HTMLElement) {
    const set = (a: Action, d: boolean) => { if (d) { if (!this.held.has(a)) this.press(a); this.held.add(a); } else this.held.delete(a); };
    addEventListener('keydown', (e) => {
      if (!this.locked) return; if (e.metaKey) return; const a = KEYS[e.code]; if (a || e.code.startsWith('Arrow') || 'KeyWKeyAKeySKeyD'.includes(e.code)) e.preventDefault(); if (e.repeat) return;
      if (e.code === 'KeyC') { this.crouchOn = !this.crouchOn; return; } if (e.code === 'ControlLeft') { set('crouch', true); return; }
      if (a === 'pause') { this.onPause(); return; } if (a) set(a, true); this.move(e.code, true);
    });
    addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (e.code !== 'KeyC' && a) set(a, false); this.move(e.code, false); });
    addEventListener('mousedown', (e) => { if (!this.locked) return; if (e.button === 0) set('fire', true); if (e.button === 2) { if (settings.toggleAds) { if (this.held.has('ads')) this.held.delete('ads'); else set('ads', true); } else set('ads', true); } });
    addEventListener('mouseup', (e) => { if (e.button === 0) set('fire', false); if (e.button === 2 && !settings.toggleAds) set('ads', false); });
    addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('mousemove', (e) => { if (!this.locked) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; this.dx += e.movementX; this.dy += e.movementY; });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === this.el; if (was && !this.locked) { this.clear(); this.onUnlock(); } });
    addEventListener('blur', () => this.clear());
  }
  private move(c: string, d: boolean) { if (c === 'KeyW' || c === 'ArrowUp') this.mv.f = d; if (c === 'KeyS' || c === 'ArrowDown') this.mv.b = d; if (c === 'KeyA' || c === 'ArrowLeft') this.mv.l = d; if (c === 'KeyD' || c === 'ArrowRight') this.mv.r = d; }
  clear() { this.held.clear(); this.pressed.clear(); this.mv = { f: false, b: false, l: false, r: false }; this.dx = this.dy = 0; }
  async lock() { try { await (this.el as HTMLElement & { requestPointerLock(o?: object): Promise<void> }).requestPointerLock({ unadjustedMovement: true }); } catch { try { await this.el.requestPointerLock(); } catch { /* user must click again */ } } }
  press(a: Action) { this.pressed.add(a); }
  take(a: Action) { const h = this.pressed.has(a); this.pressed.delete(a); return h; }
  peek(a: Action) { return this.pressed.has(a); }
  get crouch() { return this.crouchOn || this.held.has('crouch'); }
  axis(): { f: number; s: number } { if (this.script) return this.script; let f = +this.mv.f - +this.mv.b + -this.pad.y, s = +this.mv.r - +this.mv.l + this.pad.x; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } return { f, s }; }
  private pb: boolean[] = [];
  pollPad(dt: number) {
    const p = navigator.getGamepads?.().find((g) => g && g.mapping === 'standard'); if (!p) { this.pad.x = this.pad.y = 0; return; }
    const dz = (x: number) => (Math.abs(x) < 0.14 ? 0 : (Math.abs(x) - 0.14) / 0.86 * Math.sign(x)); this.pad.x = dz(p.axes[0]); this.pad.y = dz(p.axes[1]);
    const c = (x: number) => dz(x) * Math.abs(dz(x)) * 1500 * dt; this.dx += c(p.axes[2]); this.dy += c(p.axes[3]) * 0.75;
    const map: [number, Action][] = [[7, 'fire'], [6, 'ads'], [2, 'reload'], [3, 'rack'], [0, 'jump'], [4, 'leanL'], [5, 'leanR'], [11, 'takedown'], [12, 'check'], [13, 'throw'], [8, 'notebook'], [10, 'walk']];
    for (const [i, a] of map) { const d = !!p.buttons[i]?.pressed; if (d && !this.pb[i]) this.press(a); if (d) this.held.add(a); else if (this.pb[i]) this.held.delete(a); this.pb[i] = d; }
    const u = !!p.buttons[14]?.pressed || !!p.buttons[15]?.pressed; if (u && !this.pb[14]) this.press('use'); this.pb[14] = u;
    const cr = !!p.buttons[1]?.pressed; if (cr && !this.pb[1]) this.crouchOn = !this.crouchOn; this.pb[1] = cr;
    const st = !!p.buttons[9]?.pressed; if (st && !this.pb[9]) this.onPause(); this.pb[9] = st;
  }
}
