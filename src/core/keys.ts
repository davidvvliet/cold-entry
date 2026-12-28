/** Which key does what. The defaults are here, changes are kept with the settings, and every text that names a key asks `keyText`. */
export type Action = 'forward' | 'back' | 'left' | 'right' | 'walk' | 'crouch' | 'duck' | 'jump' | 'lean' | 'leanL' | 'leanR' | 'fire' | 'ads' | 'reload' | 'rack' | 'lock' | 'check' | 'inspect' | 'long' | 'pistol' | 'knife' | 'shotgun' | 'swap' | 'next' | 'prev' | 'use' | 'takedown' | 'throw' | 'notebook' | 'picture' | 'pause';
/** Keys by their place on the board (KeyboardEvent.code), mouse buttons as Mouse0 to Mouse4: Mouse3 and Mouse4 are the two at the side, printed 4 and 5. */
export const DEFAULTS: Record<Action, string[]> = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], walk: ['ShiftLeft', 'ShiftRight'], crouch: ['KeyC'], duck: ['ControlLeft'], jump: ['Space'], /** held, the keys for left and right lean him instead of walking him */ lean: ['KeyZ'], leanL: ['Mouse4'], leanR: ['Mouse3'],
  fire: ['Mouse0'], ads: ['Mouse2'], reload: ['KeyR'], rack: ['KeyX'], lock: ['KeyB'], check: ['KeyT'], inspect: ['KeyF'], long: ['Digit1'], pistol: ['Digit2'], knife: ['Digit3'], shotgun: ['Digit4'], swap: ['KeyQ'], next: ['WheelDown'], prev: ['WheelUp'],
  use: ['KeyE'], takedown: ['KeyV'], throw: ['KeyG'], notebook: ['Tab'], picture: ['KeyH'], pause: ['KeyP'],
};
/** The controls page: first what nobody can do without, then the rest, each in two columns. */
export const FIRST: [Action, string][] = [
  ['walk', 'slow, hardly a sound (hold)'], ['crouch', 'crouch, stand up'], ['jump', 'climb, jump'], ['use', 'use, open, take, drag'], ['notebook', 'notebook (hold)'],
  ['fire', 'fire, cut'], ['ads', 'aim, stab'], ['reload', 'reload'], ['takedown', 'takedown from behind'], ['lean', 'lean left, right (hold)'], ['throw', 'throw a coin'],
];
export const LIST: [Action, string][] = [
  ['forward', 'forward'], ['back', 'back'], ['left', 'left'], ['right', 'right'], ['duck', 'crouch (hold)'], ['leanL', 'lean left'], ['leanR', 'lean right'], ['rack', 'rack: clears a jam'], ['check', 'one in the chamber?'], ['lock', 'lock slide, single shots'],
  ['pistol', 'pistol'], ['knife', 'knife'], ['shotgun', 'shotgun (hold: lay it down)'], ['long', 'captured gun'], ['swap', 'the last weapon'], ['next', 'next weapon'], ['prev', 'weapon before'], ['inspect', 'look at the weapon'], ['picture', 'realistic mode on, off'], ['pause', 'pause (and ESC)'],
];
let own: Partial<Record<Action, string[]>> = {}; let byCode = new Map<string, Action>();
const build = () => { byCode = new Map(); for (const a of Object.keys(DEFAULTS) as Action[]) for (const c of keysOf(a)) byCode.set(c, a); };
/** A key he has given to something himself is his: a default that came later does not take it back. */
export const keysOf = (a: Action): string[] => own[a] ?? DEFAULTS[a].filter((c) => !Object.values(own).some((l) => l.includes(c)));
export const actionOf = (code: string): Action | undefined => byCode.get(code);
/** What was changed, for the settings; unknown or broken entries from a file are dropped. */
export const ownKeys = () => own;
export function loadKeys(o: unknown) { own = {}; if (o && typeof o === 'object') for (const [a, l] of Object.entries(o)) if (a in DEFAULTS && Array.isArray(l)) own[a as Action] = l.filter((c) => typeof c === 'string').slice(0, 3); build(); }
/** This key does this from now on, and nothing else any more. */
export function bind(a: Action, code: string) { for (const b of Object.keys(DEFAULTS) as Action[]) if (b !== a && keysOf(b).includes(code)) own[b] = keysOf(b).filter((c) => c !== code); own[a] = [code]; build(); }
export function resetKeys() { own = {}; build(); }
const NAMES: Record<string, string> = { Space: 'SPACE', Tab: 'TAB', Enter: 'ENTER', Backspace: 'BACKSPACE', CapsLock: 'CAPS', ShiftLeft: 'SHIFT', ShiftRight: 'RIGHT SHIFT', ControlLeft: 'CTRL', ControlRight: 'RIGHT CTRL', AltLeft: 'ALT', AltRight: 'RIGHT ALT', ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Mouse0: 'LEFT MOUSE', Mouse1: 'MIDDLE MOUSE', Mouse2: 'RIGHT MOUSE', Mouse3: 'MOUSE 4', Mouse4: 'MOUSE 5', WheelUp: 'WHEEL UP', WheelDown: 'WHEEL DOWN', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' };
let layout: { get(c: string): string | undefined } | null = null;
/** On other keyboards the same place carries another letter: ask the browser where it can tell. */
void (navigator as Navigator & { keyboard?: { getLayoutMap?(): Promise<{ get(c: string): string | undefined }> } }).keyboard?.getLayoutMap?.().then((m) => { layout = m; }, () => {});
export const codeName = (c: string): string => NAMES[c] ?? (/^(Key|Digit)/.test(c) ? (layout?.get(c) ?? c.replace(/^(Key|Digit)/, '')).toUpperCase() : c.replace('Numpad', 'NUM ').toUpperCase());
export const keyName = (a: Action): string => { const l = keysOf(a); return l.length ? codeName(l[0]) : 'NO KEY'; };
/** For the controls page: both keys where they fit. */
export const keyLabel = (a: Action): string => { const t = keysOf(a).slice(0, 2).map(codeName).join(' / '); return a === 'lean' && t.length ? `${keyName(a)} + ${keyName('left')} / ${keyName('right')}` : t.length > 13 ? keyName(a) : t; };
let rank = 1;
/** On which level the texts are read: the numbers in them differ. */
export const reads = (level: 'normal' | 'hard' | 'expert') => { rank = level === 'normal' ? 0 : level === 'hard' ? 1 : 2; };
/** Puts the player's own keys into a text: "{use}" becomes "E". And what differs by level, as "{110|90|70}": Normal, Hard, Expert. */
export const keyText = (t: string): string => t.replace(/\{([^{}|]*)\|([^{}|]*)\|([^{}|]*)\}/g, (_m, ...q) => q[rank]).replace(/\{(\w+)\}/g, (m, a) => (a in DEFAULTS ? keyName(a as Action) : m));
build();
